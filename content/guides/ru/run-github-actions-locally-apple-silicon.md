---
order: 2
category: "Локальный workflow"
title: "Как запустить GitHub Actions workflow локально на Apple Silicon без git push"
headline: "Локальный запуск GitHub Actions на Apple Silicon"
description: "Пошаговый гайд по локальному запуску GitHub Actions на Mac Apple Silicon с LIRCI v0.7.0: установка через Homebrew, Lima VM с пиннованным GPG, адаптер, выборочный --job и модель доверия."
keywords:
  - "запустить github actions локально apple silicon"
  - "github actions без docker desktop mac"
  - "lirci compat run выборочный job"
  - "локальный github actions lima vm"
  - "подмножество github actions yaml"
summary: "Полный путь от чистой установки на Apple Silicon Mac до первого выборочного запуска GitHub Actions без git push и Docker Desktop: Homebrew, пиннованная GPG-верификация Lima VM, адаптер и lirci.yml, поддерживаемое подмножество YAML и границы доверенного кода."
updatedAt: "2026-12-21"
readingTime: "7 мин"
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

Вместо отправки черновых коммитов в remote и ожидания облачных раннеров, пройдём полный цикл локального запуска проверенного GitHub Actions workflow на Apple Silicon Mac:

1. Установим LIRCI v0.7.0 через Homebrew с явным подтверждением доверия формуле.
2. Поднимем выделенную ARM64 Ubuntu 24.04 Lima VM с проверкой GPG-подписи образа Canonical.
3. Подключим компактный адаптер (`scripts/ci-local/lirci.json`) и опциональный `lirci.yml`.
4. Спланируем и выполним выборочный `--job` подграф на точном локальном коммите без `git push`.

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

Скачайте версионированные `SHA256SUMS` и `SHA256SUMS.gpg` из каталога `https://cloud-images.ubuntu.com/releases/noble/release-YYYYMMDD/`, импортируйте ключ Canonical Ubuntu Cloud Image Builder (или передайте изолированный `--gpg-keyring`) и запустите `lirci vm init` с обязательным `--gpg-fingerprint`:

```sh
export LIMA_DIR="$HOME/.config/my-project-ci/lima"

lirci --lima-home "$LIMA_DIR" vm init \
  --profile rosetta \
  --from-ubuntu-sums /path/to/SHA256SUMS \
  --verify-gpg /path/to/SHA256SUMS.gpg \
  --gpg-fingerprint <CANONICAL_40_HEX_FINGERPRINT> \
  --release-dir releases/noble/release-YYYYMMDD \
  --start
```

Проверьте готовность VM до запуска jobs:

```sh
lirci --lima-home "$LIMA_DIR" vm status
lirci --lima-home "$LIMA_DIR" doctor --json
```

Убедитесь, что `doctor --json` возвращает `"host_loopback": false` и `"amd64_binfmt": "rosetta"` (либо `"qemu"` для `--profile standard`). Отдельный `--lima-home` на проект изолирует VM, блокировки и гостевые Docker-демоны между репозиториями.

## 3. Подмножество YAML и роль адаптера

LIRCI осознанно **не эмулирует** весь GitHub Actions Marketplace. Парсер поддерживает документированное fail-closed подмножество:

- **Поддерживается:** `jobs.<id>.needs`, `strategy.matrix` (`fail-fast`), выражения `if:` (`always()`, `success()`, `failure()`, `cancelled()`, `needs.<id>.result`, `needs.<id>.outputs.*`), `env`, `GITHUB_OUTPUT` / `GITHUB_PATH`, `actions/checkout`, `actions/upload-artifact` / `actions/download-artifact` и закреплённые по digest `services` (PostgreSQL, Redis, MongoDB и др.).
- **Явно отклоняется:** неподдерживаемые триггеры, произвольные сторонние Marketplace actions, незакреплённые теги сервисных образов и синтаксис вне грамматики. LIRCI отказывает до запуска контейнеров, без тихого расхождения поведения.

Чтобы связать `.github/workflows/ci.yml` с закреплёнными образами, не меняя сам workflow, LIRCI читает из проверенного `--launcher` коммита:

1. **`scripts/ci-local/lirci.json` (адаптер):** путь к workflow, закреплённый `worker_image` (`sha256:...`), `service_images`, `guest_docker`, VM-локальный `cache` и группы `reuse`.
2. **`lirci.yml` (опциональный манифест):** путь к адаптеру и профили параллелизма (`parallel: 1`, `2` или `4`).

```yaml
# yaml-language-server: $schema=./schemas/lirci.schema.json
schema: 1
adapter: scripts/ci-local/lirci.json
profiles:
  default:
    parallel: 2
  fast:
    parallel: 4
```

Проверьте синтаксис перед коммитом: `lirci config validate`.

## 4. Планирование и выборочный `--job` запуск без `git push`

LIRCI всегда работает по **закоммиченным Git-объектам** (незакоммиченные правки в working tree игнорируются):

```sh
base=$(git merge-base main HEAD)
head=$(git rev-parse HEAD)
launcher="$base" # независимо проверенный коммит с lirci.yml и адаптером

# 1. План выборочного подграфа (раскрывает матрицы и транзитивные needs)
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

Коды выхода строго определены: `0` — успех, `1` — отказ тестов (квитанция и логи в `$out`), `2` — отказ политики/валидации (`IDENTITY_MISMATCH`, неподдерживаемый синтаксис) или инфраструктурная ошибка. Офлайн-проверка квитанции: `lirci compat inspect ... --receipt "$out"`.

## 5. Граница доверенного кода

- Флаг `--trusted-code` подтверждает, что вы проверили коммит, workflow и зависимости.
- Jobs внутри проекта делят выделенную Lima VM и гостевой rootful Docker-демон — LIRCI **не является** песочницей для недоверенных PR из публичных форков.
- Выборочный `compat run --job` ускоряет диагностику, тогда как `lirci attest run` всегда проверяет полный список `required_jobs` из политики.

Дальше: [Быстрый старт](/ru/docs/getting-started) (5-job синтетическое демо) и [Workflow и --job Review](/ru/docs/workflows).
