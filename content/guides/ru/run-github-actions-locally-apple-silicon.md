---
order: 2
category: "Локальный workflow"
title: "Как запустить GitHub Actions workflow локально на Apple Silicon без git push"
headline: "Локальный запуск GitHub Actions на Apple Silicon"
description: "Полный гайд с чистой машины по локальному запуску GitHub Actions на Mac Apple Silicon с LIRCI v0.7.0: Homebrew, создание родительского каталога и Lima VM с пиннованным GPG, сборка worker-образа, выборочный --job api-tests и модель доверия."
keywords:
  - "запустить github actions локально apple silicon"
  - "github actions без docker desktop mac"
  - "lirci compat run выборочный job"
  - "локальный github actions lima vm"
  - "подмножество github actions yaml"
summary: "Полный путь с чистой машины Apple Silicon до зелёного выборочного прогона GitHub Actions без `git push` и Docker Desktop: Homebrew, создание родительского каталога для `--lima-home`, пиннованная GPG-верификация Lima VM, сборка конкретного минимального worker-образа внутри VM, запуск `api-demo` (`--job api-tests`) и границы доверенного кода."
updatedAt: "2026-12-21"
readingTime: "8 мин"
prerequisites:
  - "Mac на Apple Silicon (arm64 macOS)"
  - "Homebrew, GnuPG (`brew install gnupg`) и `jq` (`brew install jq`)"
  - "Доверенный локальный Git-репозиторий с поддерживаемым GitHub Actions workflow"
relatedDocs:
  - label: "Быстрый старт"
    href: "/docs/getting-started"
  - label: "Workflow и выборочный --job Review"
    href: "/docs/workflows"
  - label: "Модель доверия и ограничения"
    href: "/docs/trust-and-limits"
---

## Что получим за 5 минут

Вместо отправки черновых коммитов в remote и ожидания облачных раннеров пройдём с чистой машины Apple Silicon весь путь до зелёного локального запуска GitHub Actions workflow:

1. Установим LIRCI v0.7.0 через Homebrew с явным подтверждением доверия формуле.
2. Поднимем выделенную ARM64 Ubuntu 24.04 Lima VM с проверкой GPG-подписи образа Canonical.
3. Соберём минимальный Alpine worker-образ внутри VM и создадим самодостаточный репозиторий `api-demo`.
4. Спланируем, запустим и проверим выборочный подграф `--job api-tests` на точном локальном коммите без `git push`.

## 1. Установка LIRCI, GnuPG и `jq`

Выполните команды в нативной `arm64`-оболочке. Homebrew сам установит Git и Lima 2.3+ — **Docker Desktop не нужен**.

```sh
brew tap artgurianov/tap
brew trust --formula artgurianov/tap/lirci
brew install artgurianov/tap/lirci
brew install gnupg jq
lirci --version
```

## 2. Инициализация выделенной Lima VM с пиннованным GPG

1. Выберите версионированный каталог Ubuntu 24.04 ARM64 под `https://cloud-images.ubuntu.com/releases/noble/release-YYYYMMDD/` и скачайте оттуда `SHA256SUMS` и `SHA256SUMS.gpg`.
2. По официальной инструкции [Canonical: Verify Ubuntu Cloud Image Checksums](https://ubuntu.com/docs/public-images/public-images-how-to/verify-image-checksum/) импортируйте ключ **Ubuntu Cloud Image Builder** и подтвердите его 40-символьный hex-отпечаток (`gpg --fingerprint`).
3. Создайте **родительский** каталог для `$LIMA_DIR` (сам `$LIMA_DIR` команда `vm init` создаёт с правами `0700` и отказывает, если он уже существует, а вот родительский каталог должен быть создан заранее), затем выполните `lirci vm init`:

```sh
export LIMA_DIR="$HOME/.config/api-demo-ci/lima"
export CANONICAL_FINGERPRINT="REPLACE_WITH_VERIFIED_40_HEX_FINGERPRINT"
export UBUNTU_RELEASE_DIR="releases/noble/release-YYYYMMDD"

mkdir -p -m 700 "$(dirname "$LIMA_DIR")"

lirci --lima-home "$LIMA_DIR" vm init \
  --profile rosetta \
  --from-ubuntu-sums /path/to/SHA256SUMS \
  --verify-gpg /path/to/SHA256SUMS.gpg \
  --gpg-fingerprint "$CANONICAL_FINGERPRINT" \
  --release-dir "$UBUNTU_RELEASE_DIR" \
  --start
```

Проверьте готовность VM до запуска jobs:

```sh
lirci --lima-home "$LIMA_DIR" vm status
lirci --lima-home "$LIMA_DIR" doctor --json
```

Убедитесь, что `doctor --json` возвращает `"host_loopback": false` и `"amd64_binfmt": "rosetta"` (либо `"qemu"` для `--profile standard`). Отдельный `--lima-home` на проект изолирует VM, блокировки и гостевые Docker-демоны между репозиториями.

## 3. Сборка минимального worker-образа внутри VM и создание `api-demo`

LIRCI осознанно поддерживает документированное fail-closed подмножество GitHub Actions YAML:
- **Поддерживается:** `jobs.<id>.needs`, `strategy.matrix` (`fail-fast`), выражения `if:` (`always()`, `success()`, `failure()`, `cancelled()`, `needs.<id>.result`, `needs.<id>.outputs.*`), `env`, `GITHUB_OUTPUT` / `GITHUB_PATH`, `actions/checkout`, `actions/upload-artifact` / `actions/download-artifact` и закреплённые по digest `services` (PostgreSQL, Redis, MongoDB и др.).
- **Явно отклоняется:** неподдерживаемые триггеры, произвольные сторонние Marketplace actions, незакреплённые теги сервисных образов и синтаксис вне грамматики.

Соберите минимальный локальный worker-образ внутри гостевого Docker (с `bash`, `git`, `python3` и `py3-yaml`) и сохраните его точный image ID:

```sh
export ALPINE_PIN="docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab"

export API_WORKER_ID=$(LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- /bin/bash --noprofile --norc -euo pipefail -c "
cat <<'EOF' | sudo -n docker build -q -t lirci-api-worker:local - >/dev/null
FROM ${ALPINE_PIN}
RUN apk add --no-cache bash git python3 py3-yaml
EOF
sudo -n docker image inspect lirci-api-worker:local --format '{{.Id}}'
")

printf 'Worker image ID: %s\n' "$API_WORKER_ID"
```

Теперь создайте запускаемый репозиторий `api-demo` с двумя jobs (`api-tests` и `lint`), адаптером `scripts/ci-local/lirci.json`, указывающим на `$API_WORKER_ID`, и манифестом `lirci.yml`:

```sh
mkdir -p api-demo/.github/workflows api-demo/scripts/ci-local
cd api-demo

cat > .github/workflows/ci.yml <<'YAML'
name: Local API CI
on:
  pull_request: {}
jobs:
  api-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run API smoke check
        run: python3 -c "assert 2 + 2 == 4; print('api-tests ok')"

  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Check syntax
        run: echo "lint ok"
YAML

jq -n --arg worker "$API_WORKER_ID" '{
  schema: 1,
  workflow: ".github/workflows/ci.yml",
  tools: {},
  worker_image: $worker,
  service_images: {},
  resource_label: "ci.local-owner",
  repository: "example/api-demo",
  guest_docker: false,
  cache: "",
  reuse: []
}' > scripts/ci-local/lirci.json

cat > lirci.yml <<'YAML'
schema: 1
adapter: scripts/ci-local/lirci.json
profiles:
  default:
    parallel: 2
  fast:
    parallel: 4
YAML
```

Проверьте `lirci.yml` до коммита, затем зафиксируйте базовый коммит (`launcher`) и коммит-кандидат (`HEAD`):

```sh
lirci config validate --manifest lirci.yml

git init -b main
git add .github scripts lirci.yml
git commit -m "chore: add reviewed workflow, adapter, and lirci.yml"

printf 'print("hello")\n' > app.py
git add app.py
git commit -m "feat: add app module"
```

## 4. Планирование, запуск и инспекция `--job api-tests` без `git push`

LIRCI всегда работает по **закоммиченным Git-объектам** (незакоммиченные правки в working tree игнорируются):

```sh
base=$(git rev-parse HEAD~1)
head=$(git rev-parse HEAD)
launcher="$base" # независимо проверенный коммит с lirci.yml и адаптером

# 1. План выборочного подграфа (выбирает только api-tests, без lint)
lirci --lima-home "$LIMA_DIR" compat plan \
  --repo . --head "$head" --base "$base" --launcher "$launcher" \
  --manifest lirci.yml --job api-tests

# 2. Запуск только этого подграфа в новый приватный каталог
mkdir -p -m 700 .local-ci
out=$(mktemp -d .local-ci/review.XXXXXX) && rmdir "$out"

lirci --lima-home "$LIMA_DIR" compat run \
  --repo . --head "$head" --base "$base" --launcher "$launcher" \
  --manifest lirci.yml --job api-tests \
  --out "$out" --trusted-code
```

Коды выхода строго определены: `0` — успех, `1` — отказ тестов (квитанция и логи в `$out`), `2` — отказ политики/валидации (`IDENTITY_MISMATCH`, неподдерживаемый синтаксис) или инфраструктурная ошибка. Офлайн-проверка квитанции:

```sh
lirci --lima-home "$LIMA_DIR" compat inspect \
  --repo . --head "$head" --base "$base" --launcher "$launcher" \
  --manifest lirci.yml --job api-tests --receipt "$out"
```

Фрагмент реального вывода `compat inspect` из нативного прогона фикстуры `api-demo` (LIRCI v0.7.0, время выполнения job по квитанции — `907 мс`):

```json
{
  "receipt": {
    "schema": 1,
    "complete": true,
    "results": [
      {
        "job": "api-tests",
        "status": "pass",
        "code": 0,
        "elapsed_ms": 907,
        "reused_from": null
      }
    ]
  }
}
```

## 5. Граница доверенного кода

- Флаг `--trusted-code` подтверждает, что вы проверили коммит, workflow и зависимости.
- Jobs внутри проекта делят выделенную Lima VM и гостевой rootful Docker-демон — LIRCI **не является** песочницей для недоверенных PR из публичных форков.
- Выборочный `compat run --job` ускоряет диагностику, тогда как `lirci attest run` всегда проверяет полный список `required_jobs` из политики.

Дальше: [Быстрый старт](/ru/docs/getting-started) (5-job синтетическое демо из репозитория LIRCI) и [Workflow и --job Review](/ru/docs/workflows).
