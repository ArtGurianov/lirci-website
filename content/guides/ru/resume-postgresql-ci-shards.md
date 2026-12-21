---
order: 1
category: "Attested Resume"
title: "Как возобновить PostgreSQL CI после сбоя одного шарда без повтора успешных шардов"
headline: "Возобновление PostgreSQL CI после сбоя шарда"
description: "Практический разбор синтетического 4-шардового PostgreSQL workflow и зависимого job упаковки в LIRCI v0.7.0: контролируемый сбой, read-only attest preflight, 3 reuse, повтор в свежей БД и верификация на том же SHA."
keywords:
  - "возобновить postgresql ci после сбоя шарда"
  - "attested resume ci"
  - "lirci attest preflight"
  - "перезапуск упавшего шарда тестов без повтора остальных"
  - "локальная матрица postgresql ci apple silicon"
summary: "Запускаем 4-шардовую матрицу PostgreSQL с зависимым job упаковки в LIRCI v0.7.0, воспроизводим сбой 3-го шарда, заранее проверяем прогноз через read-only attest preflight и возобновляем прогон на том же SHA: 3 шарда переиспользуются из SQLite-реестра, 3-й шард перепроходит в свежем контейнере PostgreSQL, а ранее заблокированный packaging выполняется заново."
updatedAt: "2026-12-21"
readingTime: "8 мин"
prerequisites:
  - "Mac на Apple Silicon с установленным LIRCI v0.7.0 через Homebrew"
  - "Выделенная Lima VM, прошедшая `lirci doctor --json`"
  - "Приватный каталог контроллера (`mode 0700`) вне репозитория"
relatedDocs:
  - label: "Справочник Attested Resume"
    href: "/docs/attested-resume"
  - label: "Тестовые сервисы и кэш ресурсов"
    href: "/docs/services-and-cache"
  - label: "Модель доверия и ограничения"
    href: "/docs/trust-and-limits"
---

## Почему сбой одного PostgreSQL-шарда обходится дороже всего

Когда бэкенд-сьют делит 160 интеграционных тестовых файлов на четыре шарда PostgreSQL и кормит результатами зависимый job `package`, один случайный таймаут или блокировка в 3-м шарде обычно оставляет два плохих варианта:

- **Перезапустить всё с нуля:** снова потратить 15–30 минут на три кластера PostgreSQL, которые уже прошли на том же коммите.
- **Прогнать один шард вручную:** потерять единую квитанцию, подтверждающую, что все четыре шарда и упаковка прошли на одном SHA.

**LIRCI Attested Resume (schema 2)** запечатывает каждый результат в SQLite-реестр оператора и перед переиспользованием на том же SHA сверяет политику, allowlist входов, runtime и поколение VM.

## 1. Синтетический 4-шардовый PostgreSQL workflow + job упаковки

Ниже — минимальный воспроизводимый workflow с четырьмя закреплёнными по digest PostgreSQL-шардами (`shard: [1, 2, 3, 4]`) и зависимым job `package` (`needs: [pg-tests]`). Каждый шард получает свою эфемерную внутреннюю Docker-сеть и одноразовый контейнер PostgreSQL — без общей БД и без проброса портов на хост.

```yaml
name: Synthetic PostgreSQL Shards + Package
on: pull_request
jobs:
  pg-tests:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: ["1", "2", "3", "4"]
    services:
      postgres:
        image: postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811
        env:
          POSTGRES_HOST_AUTH_METHOD: trust
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd="pg_isready -h 127.0.0.1 -U postgres"
          --health-interval=2s
          --health-timeout=2s
          --health-retries=30
    steps:
      - name: Run shard suite
        run: bash scripts/ci/run-pg-shard.sh "${{ matrix.shard }}" 4

  package:
    runs-on: ubuntu-latest
    needs: [pg-tests]
    steps:
      - name: Build verified release archive
        run: bash scripts/ci/package-artifact.sh
```

Детерминированное разбиение файлов в `scripts/ci/run-pg-shard.sh` гарантирует полное покрытие без дублей и пропусков:

```sh
#!/usr/bin/env bash
set -euo pipefail
shard="$1"
total="$2"

mapfile -t all_files < <(find tests/pg -name '*.test.sql' | LC_ALL=C sort)
shard_files=()
for i in "${!all_files[@]}"; do
  if (( (i % total) + 1 == shard )); then
    shard_files+=("${all_files[$i]}")
  fi
done

printf 'shard=%s files=%s total=%s\n' "$shard" "${#shard_files[@]}" "${#all_files[@]}"
for f in "${shard_files[@]}"; do
  psql -h 127.0.0.1 -U postgres -d app_test -v ON_ERROR_STOP=1 -f "$f"
done
```

## 2. Явное закрепление входов в политике schema 2

LIRCI не угадывает, какие jobs допустимо переиспользовать. Адаптер (`scripts/ci-local/lirci.json`) объявляет кандидатов (`"reuse": ["pg-tests"]`), а приватная политика schema 2 привязывает каждый раскрытый шард к проверенным `protected_paths`:

```json
{
  "schema": 2,
  "required_jobs": [
    "pg-tests--1",
    "pg-tests--2",
    "pg-tests--3",
    "pg-tests--4",
    "package"
  ],
  "resume": {
    "max_depth": 3,
    "max_bytes": 16777216,
    "max_job_age_seconds": 3600,
    "inputs": {
      "pg-tests--1": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"],
      "pg-tests--2": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"],
      "pg-tests--3": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"],
      "pg-tests--4": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"]
    }
  }
}
```

Job `package` намеренно не включён в `resume.inputs` — упаковка должна выполняться заново после успешного прохождения всех четырёх шардов.

## 3. Первая попытка: 3-й шард падает, 1/2/4 проходят, `package` заблокирован

При контролируемом сбое 3-го шарда (exit `42`) флаг `fail-fast: false` позволяет остальным трём шардам завершиться, и LIRCI запечатывает полную квитанцию частичного отказа (exit `1`):

```sh
lirci --lima-home "$lima_home" attest run \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --trusted-code --parallel 2 > "$control/attempt1.json" || true

parent_sha=$(jq -er .receipt_sha256 "$control/attempt1.json")
```

В результате:
- `pg-tests--1`, `pg-tests--2`, `pg-tests--4` — **`pass`** (логи и метаданные запечатаны в `intents.sqlite3`).
- `pg-tests--3` — **`fail`** (exit `42`).
- `package` — **`blocked`** (не стартовал из-за `needs: [pg-tests]`).
- Все эфемерные контейнеры PostgreSQL и внутренние Docker-сети удалены до запечатывания.

## 4. Read-only `attest preflight` перед возобновлением

До запуска `resume` выполняем `lirci attest preflight --parent "$parent_sha"`. Команда работает в режиме **advisory** (`"advisory_only": true`): открывает `intents.sqlite3` только на чтение (`PRAGMA query_only = ON`), не создаёт `-wal`/`-shm` и не расходует авторизацию:

```sh
lirci --lima-home "$lima_home" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Ключевой фрагмент ответа:

```json
{
  "schema": 2,
  "advisory_only": true,
  "ready": true,
  "blockers": [],
  "warnings": [],
  "parent": {
    "requested": "<parent_sha>",
    "status": "compatible",
    "reason": null,
    "reusable_jobs": ["pg-tests--1", "pg-tests--2", "pg-tests--4"],
    "execute_jobs": ["pg-tests--3", "package"]
  }
}
```

Ещё до старта контейнеров видно, что 3 шарда переиспользуются, а заново выполнятся ровно 2 job: `pg-tests--3` и ранее заблокированный `package`.

## 5. Возобновление на том же SHA и верификация решения

После устранения транзиентной причины сбоя (на том же commit SHA и в том же поколении VM) запускаем `attest resume` и `attest verify`:

```sh
lirci --lima-home "$lima_home" attest resume \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha" \
  --trusted-code --parallel 2 > "$control/attempt2.json"

req_id=$(jq -er .request_id "$control/attempt2.json")

lirci --lima-home "$lima_home" attest verify \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --request "$req_id"
```

Итоговое решение `attest verify`:

```json
{
  "schema": 2,
  "decision": "eligible",
  "failed_jobs": [],
  "provenance": {
    "mode": "resume",
    "parent_receipt_sha256": "<parent_sha>",
    "reused": ["pg-tests--1", "pg-tests--2", "pg-tests--4"],
    "executed": ["pg-tests--3", "package"]
  }
}
```

- **Свежая БД при повторе:** `pg-tests--3` получает абсолютно новый контейнер PostgreSQL и новую внутреннюю Docker-сеть — никакого наследования мутабельных данных из 1-й попытки.
- **Заблокированная упаковка выполняется заново:** после прохождения 3-го шарда `package` собирает итоговый артефакт.
- **1:1 паритет с preflight:** `provenance.reused` и `provenance.executed` точно совпадают с прогнозом `attest preflight`.

> **Важная граница:** Attested Resume работает в рамках **совместимого commit SHA и идентичности исполнения**. Если исправление 3-го шарда потребовало правки кода и нового коммита — нужен свежий `attest run` (а на этапе отладки — быстрый выборочный `lirci compat run --job pg-tests`).
