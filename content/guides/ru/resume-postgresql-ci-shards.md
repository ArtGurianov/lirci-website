---
order: 1
category: "Attested Resume"
title: "Как возобновить PostgreSQL CI после сбоя одного шарда без повтора успешных шардов"
headline: "Возобновление PostgreSQL CI после сбоя шарда"
description: "Сквозной нативный разбор 4-шардовой PostgreSQL-фикстуры с job упаковки на LIRCI v0.7.0: сборка worker-образа, pinned Postgres, генератор политики schema 2, контролируемый сбой шарда 03 через /cache volume, read-only attest preflight, 3 reuse, повтор в свежей БД и решение eligible."
keywords:
  - "возобновить postgresql ci после сбоя шарда"
  - "attested resume ci"
  - "lirci attest preflight"
  - "перезапуск упавшего шарда тестов без повтора остальных"
  - "локальная матрица postgresql ci apple silicon"
summary: "Собираем и нативно прогоняем 4-шардовую матрицу PostgreSQL (`pg-tests--01`..`pg-tests--04`) с зависимым job `package` на LIRCI v0.7.0 — предзагружаем реальные образы worker и PostgreSQL, воспроизводим контролируемый сбой шарда 03 через VM-локальный volume `/cache`, сверяем прогноз в read-only `attest preflight` и получаем решение `eligible` с 3 reuse и свежим повтором шарда 03."
updatedAt: "2026-12-21"
readingTime: "10 мин"
prerequisites:
  - "Mac на Apple Silicon с установленным LIRCI v0.7.0 через Homebrew (`brew install artgurianov/tap/lirci`)"
  - "Выделенная Lima VM в `$LIMA_DIR`, прошедшая `lirci --lima-home \"$LIMA_DIR\" doctor --json`"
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

## 1. Предзагрузка PostgreSQL и сборка worker-образа внутри Lima VM

Все команды ниже пройдены нативно end-to-end на LIRCI v0.7.0 в изолированной Lima VM (`local-ci-v01`). Сначала загрузите закреплённый по digest образ PostgreSQL и соберите компактный Alpine worker-образ с `bash`, `git`, `python3`, `py3-yaml`, `socat` и `postgresql-client` внутри гостевого Docker:

```sh
export LIMA_DIR="$HOME/.config/pg-demo-ci/lima"
export ALPINE_PIN="docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab"
export POSTGRES_PIN="docker.io/library/postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811"

export PG_WORKER_ID=$(LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- /bin/bash --noprofile --norc -euo pipefail -c "
sudo -n docker pull -q ${POSTGRES_PIN} >/dev/null
cat <<'EOF' | sudo -n docker build -q -t lirci-pg-worker:local - >/dev/null
FROM ${ALPINE_PIN}
RUN apk add --no-cache bash git python3 py3-yaml socat postgresql-client
EOF
sudo -n docker image inspect lirci-pg-worker:local --format '{{.Id}}'
")

printf 'Worker image ID: %s\n' "$PG_WORKER_ID"
```

## 2. Создание запускаемой 4-шардовой фикстуры PostgreSQL

Учтите три строгих правила LIRCI v0.7.0:
- В `services.postgres.options` флаги Docker передаются через пробел (`--health-cmd "..." --health-interval 2s`), **а не** через `=`.
- Матрица `shard: ["01", "02", "03", "04"]` раскрывается в точные идентификаторы `pg-tests--01`, `pg-tests--02`, `pg-tests--03` и `pg-tests--04` (плюс `package`).
- Поле `"cache": "lirci-pg-demo-cache"` в `scripts/ci-local/lirci.json` монтирует VM-локальный Docker named volume `lirci-pg-demo-cache` в `/cache` каждого worker-контейнера — это позволяет чисто и воспроизводимо включать и снимать контролируемый сбой шарда `03` без изменения коммита.

Создайте каталог репозитория и `.github/workflows/ci.yml`:

```sh
mkdir -p pg-demo/.github/workflows pg-demo/scripts/ci pg-demo/scripts/ci-local pg-demo/tests/pg
cd pg-demo
```

```yaml
# .github/workflows/ci.yml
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

Добавьте скрипт шардирования (`scripts/ci/run-pg-shard.sh`), скрипт упаковки (`scripts/ci/package-artifact.sh`), 8 синтетических SQL-тестов (`tests/pg/01-check.test.sql`..`08-check.test.sql`) и адаптер (`scripts/ci-local/lirci.json`) с реальными `$PG_WORKER_ID` и `$POSTGRES_PIN`:

```sh
cat > scripts/ci/run-pg-shard.sh <<'SH'
#!/usr/bin/env bash
set -euo pipefail
shard="$1"
total="$2"

# Контролируемый сбой через VM-локальный cache volume, смонтированный в /cache
if [[ "$shard" == "03" && -f /cache/fail-shard-03 ]]; then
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

jq -n --arg worker "$PG_WORKER_ID" --arg pg "$POSTGRES_PIN" '{
  schema: 1,
  workflow: ".github/workflows/ci.yml",
  tools: {},
  worker_image: $worker,
  service_images: {
    "postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811": $pg
  },
  resource_label: "ci.local-owner",
  repository: "example/pg-demo",
  guest_docker: false,
  cache: "lirci-pg-demo-cache",
  reuse: ["pg-tests"]
}' > scripts/ci-local/lirci.json
```

Зафиксируйте базовый проверенный коммит (`base`) и коммит-кандидат (`head`):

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

## 3. Генерация полной валидной политики schema 2 и `candidate.json`

Валидатор политики LIRCI проверяет полную схему schema 2 (`POLICY_SCHEMA`). Каждый путь из `resume.inputs` обязан присутствовать в `protected_paths`. Job `package` включён в `required_jobs`, но **намеренно исключён** из `resume.inputs`, чтобы упаковка всегда выполнялась заново после всех четырёх шардов.

> **Важно для продакшена:** в реальных проектах **не читайте** мутабельные флаги управления тестами из общего `/cache` внутри jobs, допущенных в `resume.inputs`. Здесь `/cache/fail-shard-03` используется исключительно для воспроизведения контролируемого транзиентного сбоя в синтетическом демо.

```sh
umask 077
control=$(mktemp -d)
mkdir -m 700 "$control/state"

plan_json=$(lirci --lima-home "$LIMA_DIR" compat plan \
  --repo . --head "$head" --base "$base" --launcher "$base" \
  --adapter scripts/ci-local/lirci.json --event pull_request --base-ref main)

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

## 4. Включаем сбой в `/cache`, запускаем попытку 1 и снимаем маркер

Создаём `/cache/fail-shard-03` внутри Docker-тома `lirci-pg-demo-cache`, чтобы worker шарда `03` увидел его во время выполнения, прогоняем попытку 1 (`attest run`) и затем удаляем маркер:

```sh
# 1. Включаем контролируемый сбой в Docker named volume, смонтированном в /cache
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker --host unix:///run/docker.sock run --rm \
  -v lirci-pg-demo-cache:/cache "$PG_WORKER_ID" \
  touch /cache/fail-shard-03

# 2. Попытка 1: шард 03 падает, 01/02/04 проходят в реальном Postgres, package заблокирован
run_exit=0
lirci --lima-home "$LIMA_DIR" attest run \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --trusted-code --parallel 2 > "$control/attempt1.json" || run_exit=$?

test "$run_exit" -eq 1
parent_sha=$(jq -er .receipt_sha256 "$control/attempt1.json")

# 3. Удаляем маркер сбоя из /cache перед возобновлением
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker --host unix:///run/docker.sock run --rm \
  -v lirci-pg-demo-cache:/cache "$PG_WORKER_ID" \
  rm -f /cache/fail-shard-03
```

Благодаря `fail-fast: false` попытка 1 запечатывает полную квитанцию частичного отказа (exit `1`):
- `pg-tests--01`, `pg-tests--02`, `pg-tests--04` — **`pass`** (`code: 0`, SQL выполнен в свежих контейнерах PostgreSQL).
- `pg-tests--03` — **`fail`** (шаг вернул exit `42`, увидев `/cache/fail-shard-03`).
- `package` — **`blocked`** (`code: null`, не стартовал из-за `needs: [pg-tests]`).
- Все эфемерные контейнеры PostgreSQL и внутренние Docker-сети удаляются до запечатывания.

## 5. Read-only `attest preflight --parent` перед возобновлением

Сверяем прогноз до запуска контейнеров. Preflight работает в режиме **advisory** (`"advisory_only": true`): открывает `intents.sqlite3` только на чтение (`PRAGMA query_only = ON`), не создаёт `-wal`/`-shm` и не расходует RunIntent:

```sh
lirci --lima-home "$LIMA_DIR" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Фактический фрагмент вывода `attest preflight --parent` из нативного прогона этой фикстуры на LIRCI v0.7.0 (конкретные хэши при вашем запуске будут другими):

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
  },
  "vm": {
    "checked": true,
    "backend_sha256_match": true,
    "host_loopback": false,
    "amd64_binfmt": "rosetta",
    "generation_closed": false
  },
  "parent": {
    "requested": "bb0289a72f7ac2fdedbd13868f012fbbc05288641ea61cc77e861c4e403eb106",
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

## 6. Возобновление на том же SHA и верификация решения `eligible`

Запускаем `attest resume --parent "$parent_sha"` и проверяем решение через `attest verify`:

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

Фактический фрагмент решения `attest verify` из нативного прогона этой фикстуры на LIRCI v0.7.0:

```json
{
  "schema": 2,
  "decision": "eligible",
  "failed_jobs": [],
  "request_id": "7a07bbbfbe3c4283bd9bf201eac79b86",
  "receipt_sha256": "7824ffbf62d8ed8cf1ff394c240e5c4640a14dcba2566c3bba172b203fd4ab83",
  "provenance": {
    "mode": "resume",
    "attempt": "368f198f5f1f48c09146e9f09328d4d9",
    "parent_receipt_sha256": "bb0289a72f7ac2fdedbd13868f012fbbc05288641ea61cc77e861c4e403eb106",
    "executed": [
      "package",
      "pg-tests--03"
    ],
    "reused": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--04"
    ]
  }
}
```

- **Свежая БД при повторе:** `pg-tests--03` получает абсолютно новый контейнер PostgreSQL и новую внутреннюю Docker-сеть — без наследования данных из 1-й попытки.
- **Заблокированная упаковка выполняется заново:** после прохождения шарда `03` job `package` выполняется заново, создаёт `dist/release.txt`, печатает его SHA-256 и завершает аттестуемую попытку.
- **1:1 паритет с preflight:** `provenance.reused` и `provenance.executed` точно совпадают с прогнозом `attest preflight`, в VM остаётся `0` лишних контейнеров.

> **Важная граница:** Attested Resume работает в рамках **совместимого commit SHA и идентичности исполнения**. Если исправление шарда `03` потребовало правки кода и нового коммита — нужен свежий `attest run` (а на этапе отладки — быстрый выборочный `lirci compat run --job pg-tests`).
