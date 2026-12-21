---
order: 1
competitor: "nektos/act"
competitorCategory: "Локальный раннер GitHub Actions"
title: "LIRCI против nektos/act: локальный запуск GitHub Actions на Apple Silicon (2026)"
headline: "LIRCI против nektos/act"
description: "Инженерное сравнение LIRCI v0.7.0 и nektos/act для локального запуска GitHub Actions на Mac Apple Silicon: изоляция в Lima VM, Attested Resume против --reuse, Rosetta AMD64 и MCP-сервер."
keywords:
  - "альтернатива nektos act"
  - "lirci vs act"
  - "локальный запуск github actions mac apple silicon"
  - "act reuse против attested resume"
  - "github actions локально в lima vm"
tldr: "Выбирайте nektos/act, если нужен кроссплатформенный (Linux/Windows/macOS) быстрый запуск широкого набора GitHub Actions YAML поверх Docker Desktop. Выбирайте LIRCI на Apple Silicon, если нужны выделенная Lima Linux VM на проект (без монтирования директории проекта), policy-verified Attested Resume для БД-матриц и нативный MCP-сервер для AI-агентов."
updatedAt: "2026-12-21"
readingTime: "7 мин"
quickFacts:
  - axis: "Среда исполнения"
    lirci: "Управляемая Lima ARM64 Ubuntu VM на проект (hostLoopback: false)"
    competitor: "Хостовый Docker-демон (Docker Desktop / Colima / OrbStack)"
  - axis: "Поддержка ОС хоста"
    lirci: "Только Apple Silicon macOS (Lima 2.3+)"
    competitor: "macOS, Linux и Windows"
  - axis: "Переиспользование и resume"
    lirci: "Policy-verified Attested Resume (SHA-256 квитанции + SQLite-реестр)"
    competitor: "Мутабельный контейнер (--reuse) без офлайн-provenance"
  - axis: "GitHub Actions YAML"
    lirci: "Ограниченное подмножество (неподдерживаемый синтаксис отклоняется явно)"
    competitor: "Широкое подмножество и кастомные образы раннеров"
  - axis: "Интеграция с AI-агентами"
    lirci: "Встроенный stdlib MCP-сервер (lirci mcp) с fail-closed allowlists"
    competitor: "Только CLI (штатного MCP-сервера нет)"
  - axis: "Сборки AMD64 на Apple Silicon"
    lirci: "Постоянный read-only Rosetta binfmt (/etc/binfmt.d/rosetta.conf)"
    competitor: "Зависит от настроек эмуляции хостового Docker"
faq:
  - q: "Является ли LIRCI прямой заменой nektos/act?"
    a: "Нет. nektos/act стремится к максимальной широте поддержки GitHub Actions на Linux, Windows и macOS поверх хостового Docker. LIRCI осознанно поддерживает строгое подмножество workflow на Apple Silicon внутри выделенной Lima VM на проект, обменивая широту на проверяемые SHA-256 квитанции, Attested Resume и нативный MCP-сервер."
  - q: "Чем LIRCI Attested Resume отличается от act --reuse?"
    a: "act --reuse оставляет мутабельный контейнер между запусками, чтобы кэш оставался на диске, но не даёт гарантии чистоты среды и привязки к точному коммиту. LIRCI Attested Resume перед пропуском успешной job сверяет точный commit SHA, base SHA, digest политики, план, runner, runtime, поколение VM, allowlist входов и TTL, а упавшие и зависимые jobs всегда запускает с нуля в новых эфемерных контейнерах."
  - q: "Нужен ли Docker Desktop для LIRCI?"
    a: "Нет. LIRCI поднимает собственную plain-mode ARM64 Ubuntu 24.04 Lima VM с rootful Docker внутри гостя, отключённым hostLoopback и без монтирования папок проекта или домашнего каталога. Лицензия Docker Desktop не требуется."
  - q: "Могут ли AI-агенты (Codex, Claude Code, OpenCode) управлять LIRCI напрямую?"
    a: "Да. Начиная с v0.7.0, LIRCI поставляется со встроенным stdlib MCP-сервером (lirci mcp): read-only и fail-closed по умолчанию, с чтением маскированных логов, read-only attest preflight и опциональным запуском/resume диагностических --job прогонов."
sources:
  - label: "Репозиторий и документация nektos/act"
    url: "https://github.com/nektos/act"
  - label: "Руководство пользователя nektos/act"
    url: "https://nektosact.com/"
  - label: "Модель доверия и ограничения LIRCI"
    url: "https://github.com/ArtGurianov/lirci/blob/v0.7.0/docs/TRUST.md"
  - label: "Документация LIRCI MCP Server"
    url: "https://github.com/ArtGurianov/lirci/blob/v0.7.0/docs/MCP.md"
---

## Почему инженеры сравнивают LIRCI и nektos/act

Когда разработчик на macOS ищет способ запускать GitHub Actions локально без `git push`, первым инструментом почти всегда становится **nektos/act**. Он читает `.github/workflows/*.yml`, поднимает локальные Docker-контейнеры и позволяет быстро отлаживать шаги.

Но когда пайплайн вырастает из простого линтера в многошардовые интеграционные тесты PostgreSQL, сборки `linux/amd64` Docker-образов и частые циклы проверки после AI-агентов, у контейнерного локального раннера проявляются две системные проблемы:

1. **Привязка к хостовому Docker:** на macOS `act` зависит от внешнего Docker-движка (Docker Desktop, Colima, OrbStack) и обычно монтирует рабочую директорию прямо в контейнеры.
2. **Мутабельное состояние вместо проверяемого resume:** `act --reuse` ускоряет повторные запуски за счёт переиспользования мутабельных контейнеров, но не может офлайн доказать, на каком SHA, с какой политикой и какими зависимостями был получен прошлый результат.

**LIRCI** решает задачу иначе: выделенная Lima Linux VM на проект, точный снимок Git-коммита, content-addressed SHA-256 квитанции, policy-verified Attested Resume и встроенный MCP-сервер (`lirci mcp`).

## Архитектура: хостовый Docker vs. управляемая Lima VM на проект

| Критерий | LIRCI v0.7.0 | nektos/act |
| --- | --- | --- |
| **Граница исполнения** | Выделенная plain-mode Lima ARM64 Ubuntu VM на проект (`--lima-home`) | Контейнеры в хостовом Docker-демоне |
| **Передача исходников** | Точный снимок/бандл Git-коммита (незакоммиченный working tree игнорируется) | Монтирование рабочей папки (или копия с `--bind=false`) |
| **Доступ к хосту** | Без монтирования проекта и home; `networkOpts.hostLoopback: false` | Зависит от настроек Docker Desktop и флагов монтирования |
| **Тестовые сервисы (PostgreSQL/Redis)** | Эфемерные внутренние Docker-сети уровня job с удалением до запечатывания | Сервисные контейнеры в хостовом Docker |
| **Сборки AMD64 на Apple Silicon** | Встроенный постоянный Rosetta binfmt (`/etc/binfmt.d/rosetta.conf`) | Зависит от настроек QEMU/Rosetta в хостовом Docker |
| **Первый запуск** | `lirci vm init --profile rosetta --verify-gpg ... --start` | `brew install act` + уже установленный Docker |

**Где сильнее nektos/act:** минимальный порог входа (секунды, если Docker Desktop уже запущен), работа на Linux и Windows и более широкая поддержка нестандартных community actions.

**Где сильнее LIRCI:** повторяемость и изоляция. Каждый запуск привязан к точному Git SHA в отдельной Linux VM без Docker Desktop и без доступа гостя к localhost хоста. Флаг `--lima-home` позволяет держать независимые VM и Docker-демоны для разных проектов.

## Переиспользование jobs: `act --reuse` против LIRCI Attested Resume

Оба инструмента экономят время при перезапусках, но дают принципиально разные инженерные гарантии:

- **`act --reuse`** оставляет контейнеры на диске между запусками. Если предыдущий тест оставил мусор в базе, временные файлы или изменённое состояние — следующий прогон молча его унаследует.
- **LIRCI Attested Resume (schema 2)** хранит запечатанные квитанции и content-addressed логи в SQLite-реестре оператора. Перед переиспользованием успешной job при `lirci attest resume --parent <sha256>` LIRCI проверяет:
  1. Точные `head_sha` и `base_sha` кандидата.
  2. Digest политики и явный allowlist входов `resume.inputs`, привязанный к `protected_paths`.
  3. Нормализованный `plan_sha256` и `runner_sha256`.
  4. Проверенный `backend_sha256` и активное поколение восстановления VM.
  5. Происхождение всех upstream-зависимостей и срок годности `max_job_age_seconds`.

Перед долгим запуском read-only команда `lirci attest preflight --parent <sha256>` заранее показывает точный список `reusable_jobs` и `execute_jobs`, не записывая в SQLite и не расходуя авторизацию:

```sh
lirci --lima-home "$lima_home" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

## Работа с AI-агентами: встроенный MCP-сервер

Когда AI coding agent (Codex, Claude Code, OpenCode, Cursor) запускает тесты сырыми shell-командами, он часто вываливает десятки килобайт логов в контекст или перепрогоняет весь пайплайн ради одной упавшей job.

В LIRCI v0.7.0 встроен stdlib MCP-сервер (`lirci mcp`):
- **Read-only и fail-closed по умолчанию:** `lirci_doctor`, `lirci_config_show`, `lirci_compat_plan` (с выборочным `--job`), `lirci_compat_inspect`, `lirci_job_log` (ограниченный хвост проверенного лога с best-effort маскировкой секретов) и advisory `lirci_attest_preflight`.
- **Опциональное исполнение под контролем оператора:** `lirci_compat_run` и `lirci_compat_resume` требуют явных флагов `--allow-execution`, `--allowed-repo`/`--default-repo` и `--allowed-root`.
- **Чёткая граница доверия:** `attest run/resume/verify` и `publish-check` никогда не выставляются в MCP.

## Честный итог и ограничения

- **Выбирайте nektos/act**, если команда работает на Linux/Windows, использует множество сторонних Marketplace actions или нужен быстрый ad-hoc запуск поверх Docker Desktop.
- **Выбирайте LIRCI**, если вы разрабатываете на Apple Silicon macOS над приватными проектами с тяжёлыми БД-матрицами и AMD64-сборками, хотите проверяемый resume вместо мутабельных контейнеров и подключаете AI-агентов через MCP.
- **Границы LIRCI:** только Apple Silicon macOS, только доверенный код (`--trusted-code`, не для недоверенных PR из публичных форков), ограниченное подмножество GitHub Actions YAML и экспериментальный статус Enforce.
