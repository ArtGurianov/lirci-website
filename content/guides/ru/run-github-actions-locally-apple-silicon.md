---
order: 2
category: "Локальный workflow"
title: "Как запустить GitHub Actions workflow локально на Apple Silicon без git push"
headline: "Локальный запуск GitHub Actions на Apple Silicon"
description: "Пошаговый гайд по локальному запуску GitHub Actions на Mac Apple Silicon с LIRCI v0.7.0: установка через Homebrew, Lima VM с пиннованным GPG, готовая фикстура репозитория (`api-tests`), выборочный --job и модель доверия."
keywords:
  - "запустить github actions локально apple silicon"
  - "github actions без docker desktop mac"
  - "lirci compat run выборочный job"
  - "локальный github actions lima vm"
  - "подмножество github actions yaml"
summary: "Полный путь от чистой установки на Apple Silicon Mac до первого выборочного запуска GitHub Actions без `git push` и Docker Desktop: Homebrew, пиннованная GPG-верификация Lima VM, готовая минимальная фикстура репозитория с `api-tests` (`ci.yml`, адаптер, `lirci.yml`), поддерживаемое подмножество YAML и границы доверенного кода."
updatedAt: "2026-12-21"
readingTime: "8 мин"
prerequisites:
  - "Mac на Apple Silicon (arm64 macOS)"
  - "Homebrew и GnuPG (`brew install gnupg`)"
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

Вместо отправки черновых коммитов в remote и ожидания облачных раннеров пройдём полный цикл локального запуска проверенного GitHub Actions workflow на Apple Silicon Mac:

1. Установим LIRCI v0.7.0 через Homebrew с явным подтверждением доверия формуле.
2. Поднимем выделенную ARM64 Ubuntu 24.04 Lima VM с проверкой GPG-подписи образа Canonical.
3. Создадим минимальный самодостаточный репозиторий с `.github/workflows/ci.yml`, `scripts/ci-local/lirci.json` и `lirci.yml`.
4. Спланируем и выполним выборочный подграф `--job api-tests` на точном локальном коммите без `git push`.

## 1. Установка LIRCI и GnuPG

Выполните команды в нативной `arm64`-оболочке. Homebrew сам установит Git и Lima 2.3+ — **Docker Desktop не нужен**.

```sh
brew tap artgurianov/tap
brew trust --formula artgurianov/tap/lirci
brew install artgurianov/tap/lirci
brew install gnupg
lirci --version
```

## 2. Инициализация выделенной Lima VM с пиннованным GPG

1. Выберите версионированный каталог Ubuntu 24.04 ARM64 под `https://cloud-images.ubuntu.com/releases/noble/release-YYYYMMDD/` и скачайте оттуда `SHA256SUMS` и `SHA256SUMS.gpg`.
2. По официальной инструкции [Canonical: Verify Ubuntu Cloud Image Checksums](https://ubuntu.com/docs/public-images/public-images-how-to/verify-image-checksum/) импортируйте ключ **Ubuntu Cloud Image Builder** и подтвердите его 40-символьный hex-отпечаток (`gpg --fingerprint`).
3. Задайте проверенный отпечаток в переменной `CANONICAL_FINGERPRINT` и выполните `lirci vm init` (при необходимости добавьте `--gpg-keyring /path/to/canonical.gpg` для проверки по изолированному keyring):

```sh
export LIMA_DIR="$HOME/.config/api-demo-ci/lima"
export CANONICAL_FINGERPRINT="REPLACE_WITH_VERIFIED_40_HEX_FINGERPRINT"
export UBUNTU_RELEASE_DIR="releases/noble/release-YYYYMMDD"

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

## 3. Подмножество YAML и минимальная фикстура репозитория `api-demo`

LIRCI осознанно **не эмулирует** весь GitHub Actions Marketplace. Парсер поддерживает документированное fail-closed подмножество:

- **Поддерживается:** `jobs.<id>.needs`, `strategy.matrix` (`fail-fast`), выражения `if:` (`always()`, `success()`, `failure()`, `cancelled()`, `needs.<id>.result`, `needs.<id>.outputs.*`), `env`, `GITHUB_OUTPUT` / `GITHUB_PATH`, `actions/checkout`, `actions/upload-artifact` / `actions/download-artifact` и закреплённые по digest `services` (PostgreSQL, Redis, MongoDB и др.).
- **Явно отклоняется:** неподдерживаемые триггеры, произвольные сторонние Marketplace actions, незакреплённые теги сервисных образов и синтаксис вне грамматики. LIRCI отказывает до запуска контейнеров, без тихого расхождения поведения.

Создайте минимальный запускаемый репозиторий `api-demo` с двумя jobs (`api-tests` и `lint`), адаптером `scripts/ci-local/lirci.json` и манифестом `lirci.yml`. Замените `worker_image` на digest worker-образа (с `bash`, `git`, `python3` и PyYAML), предзагруженного в вашей Lima VM:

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

cat > scripts/ci-local/lirci.json <<'JSON'
{
  "schema": 1,
  "workflow": ".github/workflows/ci.yml",
  "tools": {},
  "worker_image": "sha256:4444444444444444444444444444444444444444444444444444444444444444",
  "service_images": {},
  "resource_label": "ci.local-owner",
  "repository": "example/api-demo",
  "guest_docker": false,
  "cache": "",
  "reuse": []
}
JSON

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

## 4. Планирование и выборочный запуск `--job api-tests` без `git push`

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

## 5. Граница доверенного кода

- Флаг `--trusted-code` подтверждает, что вы проверили коммит, workflow и зависимости.
- Jobs внутри проекта делят выделенную Lima VM и гостевой rootful Docker-демон — LIRCI **не является** песочницей для недоверенных PR из публичных форков.
- Выборочный `compat run --job` ускоряет диагностику, тогда как `lirci attest run` всегда проверяет полный список `required_jobs` из политики.

Дальше: [Быстрый старт](/ru/docs/getting-started) (5-job синтетическое демо из репозитория LIRCI) и [Workflow и --job Review](/ru/docs/workflows).
