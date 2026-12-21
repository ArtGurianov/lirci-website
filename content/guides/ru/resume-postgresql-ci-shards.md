---
order: 1
category: "Attested Resume"
title: "Как возобновить PostgreSQL CI после сбоя одного шарда без повтора успешных шардов"
headline: "Возобновление PostgreSQL CI после сбоя шарда"
description: "Полная запускаемая синтетическая 4-шардовая PostgreSQL-фикстура с job упаковки в LIRCI v0.7.0: валидный адаптер, генератор политики schema 2, контролируемый сбой, read-only attest preflight, 3 reuse, повтор в свежей БД и верификация на том же SHA."
keywords:
  - "возобновить postgresql ci после сбоя шарда"
  - "attested resume ci"
  - "lirci attest preflight"
  - "перезапуск упавшего шарда тестов без повтора остальных"
  - "локальная матрица postgresql ci apple silicon"
summary: "Собираем самодостаточную 4-шардовую матрицу PostgreSQL (`pg-tests--01`..`pg-tests--04`) с зависимым job `package` в LIRCI v0.7.0, генерируем валидную политику schema 2, воспроизводим сбой 3-го шарда, сверяем прогноз через read-only `attest preflight` и возобновляем прогон на том же SHA: 3 шарда переиспользуются, `pg-tests--03` перепроходит в свежем контейнере PostgreSQL, а `package` выполняется заново."
updatedAt: "2026-12-21"
readingTime: "9 мин"
prerequisites:
  - "Mac на Apple Silicon с установленным LIRCI v0.7.0 через Homebrew (`brew install artgurianov/tap/lirci`)"
  - "Выделенная Lima VM, прошедшая `lirci doctor --json`, с предзагруженными образами worker и `postgres`"
  - "Приватный каталог контроллера (`mode 0700`) вне репозитория и утилита `jq`"
relatedDocs:
  - label: "Справочник Attested Resume"
    href: "/docs/attested-resume"
  - label: "Тестовые сервисы и кэш ресурсов"
    href: "/docs/services-and-cache"
  - label: "Модель доверия и ограничения"
    href: "/docs/trust-and-limits"
---

## Почему сбой одного PostgreSQL-шарда обходится дороже всего

Когда бэкенд-сьют делит интеграционные тесты на четыре шарда PostgreSQL и передаёт результат зависимому job `package`, один случайный таймаут или блокировка в шарде `03` обычно оставляет два плохих варианта:

- **Перезапустить всё с нуля:** снова потратить 15–30 минут на три кластера PostgreSQL, которые уже прошли на том же коммите.
- **Прогнать один шард вручную:** потерять единую квитанцию, подтверждающую, что все четыре шарда и упаковка прошли на одном SHA.

**LIRCI Attested Resume (schema 2)** запечатывает каждый результат в SQLite-реестр оператора и перед переиспользованием на том же SHA сверяет политику, allowlist входов, runtime и поколение VM.

## 1. Запускаемая синтетическая 4-шардовая фикстура PostgreSQL

Все файлы ниже проверены компилятором и валидатором политики LIRCI v0.7.0 (`lirci compat plan` и `lirci attest preflight`). Обратите внимание на два строгих требования парсера:

- В `services.postgres.options` флаги Docker передаются через пробел (`--health-cmd "..." --health-interval 2s`), **а не** через `=` (`COMPAT_UNSUPPORTED`).
- Матрица `shard: ["01", "02", "03", "04"]` раскрывается в точные идентификаторы `pg-tests--01`, `pg-tests--02`, `pg-tests--03` и `pg-tests--04` (плюс зависимый `package`).

Создайте `.github/workflows/ci.yml`:

```yaml
name: Synthetic PostgreSQL Shards + Package
on:
  pull_request: {}
jobs:
  pg-tests:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: ["01", "02", "03", "04"]
    services:
      postgres:
        image: postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811
        env:
          POSTGRES_HOST_AUTH_METHOD: trust
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -h 127.0.0.1 -U postgres"
          --health-interval 2s
          --health-timeout 2s
          --health-retries 30
    steps:
      - uses: actions/checkout@v4
      - name: Run shard suite
        run: bash scripts/ci/run-pg-shard.sh "${{ matrix.shard }}" 4

  package:
    runs-on: ubuntu-latest
    needs: [pg-tests]
    steps:
      - uses: actions/checkout@v4
      - name: Build verified release archive
        run: bash scripts/ci/package-artifact.sh
```

Добавьте скрипт шардирования (`scripts/ci/run-pg-shard.sh`), скрипт упаковки (`scripts/ci/package-artifact.sh`) и 8 синтетических SQL-тестов (`tests/pg/01-check.test.sql` .. `08-check.test.sql`). Детерминированное разбиение гарантирует покрытие без дублей и пропусков:

```sh
mkdir -p .github/workflows scripts/ci scripts/ci-local tests/pg

cat > scripts/ci/run-pg-shard.sh <<'SH'
#!/usr/bin/env bash
set -euo pipefail
shard="$1"
total="$2"

# Контролируемый сбой на шарде 03 для демонстрации Attested Resume
if [[ "$shard" == "03" && -f /var/lib/lirci-pg-demo/fail-shard-03 ]]; then
  echo "Controlled failure triggered on shard 03" >&2
  exit 42
fi

mapfile -t all_files < <(find tests/pg -name '*.test.sql' | LC_ALL=C sort)
shard_files=()
for i in "${!all_files[@]}"; do
  if (( (i % total) + 1 == 10#$shard )); then
    shard_files+=("${all_files[$i]}")
  fi
done

printf 'shard=%s files=%s total=%s\n' "$shard" "${#shard_files[@]}" "${#all_files[@]}"
for f in "${shard_files[@]}"; do
  psql -h 127.0.0.1 -U postgres -d app_test -v ON_ERROR_STOP=1 -f "$f"
done
SH
chmod +x scripts/ci/run-pg-shard.sh

cat > scripts/ci/package-artifact.sh <<'SH'
#!/usr/bin/env bash
set -euo pipefail
mkdir -p dist
printf 'verified-pg-demo-bundle\n' > dist/release.txt
sha256sum dist/release.txt
SH
chmod +x scripts/ci/package-artifact.sh

for n in 01 02 03 04 05 06 07 08; do
  printf 'SELECT %d AS ok;\n' "$((10#$n))" > "tests/pg/${n}-check.test.sql"
done
```

Добавьте адаптер (`scripts/ci-local/lirci.json`). Подставьте вместо демонстрационных `sha256:...` реальные ID вашего worker-образа (с `bash`, `git`, `python3` + PyYAML, `socat`, `psql`) и предзагруженного образа PostgreSQL внутри Lima VM:

```json
{
  "schema": 1,
  "workflow": ".github/workflows/ci.yml",
  "tools": {},
  "worker_image": "sha256:1111111111111111111111111111111111111111111111111111111111111111",
  "service_images": {
    "postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811": "sha256:2222222222222222222222222222222222222222222222222222222222222222"
  },
  "resource_label": "ci.local-owner",
  "repository": "example/pg-demo",
  "guest_docker": false,
  "cache": "",
  "reuse": ["pg-tests"]
}
```

Зафиксируйте базовый проверенный коммит (`launcher`) и коммит-кандидат:

```sh
git init -b main
git add .github scripts tests
git commit -m "chore: reviewed PostgreSQL shard workflow and adapter"
base=$(git rev-parse HEAD)

printf '# pg-demo candidate\n' > README.md
git add README.md
git commit -m "docs: candidate commit"
head=$(git rev-parse HEAD)
```

## 2. Генерация полной валидной политики schema 2 и `candidate.json`

Валидатор политики LIRCI проверяет полную схему (`POLICY_SCHEMA`): `repository`, `workflow`, `compat`, `execution`, `required_jobs`, `protected_paths`, `max_age_seconds` и `resume`. Каждый путь из `resume.inputs` обязан присутствовать в `protected_paths`.

Job `package` включён в `required_jobs`, но **намеренно исключён** из `resume.inputs`, чтобы упаковка всегда выполнялась заново после прохождения всех четырёх шардов.

Сгенерируйте оба файла прямо из `lirci compat plan` и `lirci doctor --json` в приватный каталог `mode 0700` вне репозитория:

```sh
umask 077
control=$(mktemp -d)
mkdir -m 700 "$control/state"
export LIMA_DIR="$HOME/.config/pg-demo-ci/lima"

plan_json=$(lirci --lima-home "$LIMA_DIR" compat plan \
  --repo . --head "$head" --base "$base" --launcher "$base" \
  --adapter scripts/ci-local/lirci.json --event pull_request --base-ref main)

# Считайте проверенный backend_sha256 из работающей Lima VM
backend_sha=$(lirci --lima-home "$LIMA_DIR" doctor --json | jq -er .backend_sha256)
shard_sha=$(shasum -a 256 scripts/ci/run-pg-shard.sh | awk '{print $1}')
pkg_sha=$(shasum -a 256 scripts/ci/package-artifact.sh | awk '{print $1}')

jq -n \
  --arg launcher "$base" \
  --arg workflow_sha "$(printf '%s' "$plan_json" | jq -er .identity_without_runtime.workflow_sha256)" \
  --arg plan_sha "$(printf '%s' "$plan_json" | jq -er .identity_without_runtime.plan_sha256)" \
  --arg runner_sha "$(printf '%s' "$plan_json" | jq -er .identity_without_runtime.runner_sha256)" \
  --arg backend_sha "$backend_sha" \
  --arg shard_sha "$shard_sha" \
  --arg pkg_sha "$pkg_sha" \
  '{
    schema: 2,
    repository: { provider: "github", id: 123456789, target_branch: "main" },
    workflow: { path: ".github/workflows/ci.yml", sha256: $workflow_sha, plan_sha256: $plan_sha },
    compat: { launcher: $launcher, adapter: "scripts/ci-local/lirci.json" },
    execution: { runner_sha256: $runner_sha, backend_sha256: $backend_sha },
    required_jobs: ["pg-tests--01", "pg-tests--02", "pg-tests--03", "pg-tests--04", "package"],
    protected_paths: {
      "scripts/ci/run-pg-shard.sh": $shard_sha,
      "scripts/ci/package-artifact.sh": $pkg_sha
    },
    max_age_seconds: 900,
    resume: {
      max_depth: 3,
      max_bytes: 16777216,
      max_job_age_seconds: 3600,
      inputs: {
        "pg-tests--01": ["scripts/ci/run-pg-shard.sh"],
        "pg-tests--02": ["scripts/ci/run-pg-shard.sh"],
        "pg-tests--03": ["scripts/ci/run-pg-shard.sh"],
        "pg-tests--04": ["scripts/ci/run-pg-shard.sh"]
      }
    }
  }' > "$control/policy.json"

jq -n \
  --arg head "$head" \
  --arg base "$base" \
  --argjson now "$(date +%s)" \
  '{
    schema: 1,
    repository_id: 123456789,
    target_branch: "main",
    pull_request: 42,
    head_sha: $head,
    base_sha: $base,
    observed_at: $now
  }' > "$control/candidate.json"
```

Проверьте политику и план сразу через `attest preflight` (добавьте `--offline`, если хотите проверить схему политики и плана до запуска VM):

```sh
lirci --lima-home "$LIMA_DIR" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state"
```

Фактический вывод `attest preflight` (проверен на LIRCI v0.7.0 на этой фикстуре):

```json
{
  "schema": 2,
  "advisory_only": true,
  "ready": true,
  "blockers": [],
  "warnings": [],
  "jobs": [
    "pg-tests--01",
    "pg-tests--02",
    "pg-tests--03",
    "pg-tests--04",
    "package"
  ],
  "reuse": {
    "configured_jobs": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--03",
      "pg-tests--04"
    ],
    "adapter_reusable_jobs": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--03",
      "pg-tests--04"
    ],
    "unconfigured_adapter_jobs": []
  }
}
```

## 3. Первая попытка: шард `03` падает, `01`/`02`/`04` проходят, `package` заблокирован

При сбое `pg-tests--03` (код `42`) флаг `fail-fast: false` позволяет остальным трём шардам завершиться, и LIRCI запечатывает полную квитанцию частичного отказа (exit `1`):

```sh
run_exit=0
lirci --lima-home "$LIMA_DIR" attest run \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --trusted-code --parallel 2 > "$control/attempt1.json" || run_exit=$?

test "$run_exit" -eq 1
parent_sha=$(jq -er .receipt_sha256 "$control/attempt1.json")
```

В результате:
- `pg-tests--01`, `pg-tests--02`, `pg-tests--04` — **`pass`** (логи и метаданные запечатаны в `intents.sqlite3`).
- `pg-tests--03` — **`fail`** (exit `42`).
- `package` — **`blocked`** (не стартовал из-за `needs: [pg-tests]`).
- Все эфемерные контейнеры PostgreSQL и внутренние Docker-сети удалены до запечатывания.

## 4. Read-only `attest preflight --parent` перед возобновлением

До запуска `resume` проверяем прогноз через `lirci attest preflight --parent "$parent_sha"`. Команда работает в режиме **advisory** (`"advisory_only": true`): открывает `intents.sqlite3` только на чтение (`PRAGMA query_only = ON`), не создаёт `-wal`/`-shm` и не расходует RunIntent:

```sh
lirci --lima-home "$LIMA_DIR" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Ожидаемый блок `parent` в ответе preflight (по контракту schema 2 в LIRCI v0.7.0):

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
    "reusable_jobs": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--04"
    ],
    "execute_jobs": [
      "pg-tests--03",
      "package"
    ]
  }
}
```

Ещё до старта контейнеров видно, что 3 шарда переиспользуются, а заново выполнятся ровно 2 job: `pg-tests--03` и ранее заблокированный `package`.

## 5. Возобновление на том же SHA и верификация решения

После устранения транзиентной причины сбоя (на том же commit SHA и в том же поколении VM) запускаем `attest resume` и `attest verify`:

```sh
lirci --lima-home "$LIMA_DIR" attest resume \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha" \
  --trusted-code --parallel 2 > "$control/attempt2.json"

req_id=$(jq -er .request_id "$control/attempt2.json")

lirci --lima-home "$LIMA_DIR" attest verify \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --request "$req_id"
```

Ключевые поля решения `attest verify` (контракт schema 2 в LIRCI v0.7.0):

```json
{
  "schema": 2,
  "decision": "eligible",
  "failed_jobs": [],
  "request_id": "<req_id>",
  "receipt_sha256": "<attempt2_receipt_sha>",
  "provenance": {
    "attempt": "<attempt_id>",
    "mode": "resume",
    "parent_receipt_sha256": "<parent_sha>",
    "reused": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--04"
    ],
    "executed": [
      "pg-tests--03",
      "package"
    ]
  }
}
```

- **Свежая БД при повторе:** `pg-tests--03` получает абсолютно новый контейнер PostgreSQL и новую внутреннюю Docker-сеть — никакого наследования мутабельных данных из 1-й попытки.
- **Заблокированная упаковка выполняется заново:** после прохождения шарда `03` job `package` собирает итоговый артефакт.
- **1:1 паритет с preflight:** `provenance.reused` и `provenance.executed` точно совпадают с прогнозом `attest preflight`.

> **Важная граница:** Attested Resume работает в рамках **совместимого commit SHA и идентичности исполнения**. Если исправление шарда `03` потребовало правки кода и нового коммита — нужен свежий `attest run` (а на этапе отладки — быстрый выборочный `lirci compat run --job pg-tests`).
