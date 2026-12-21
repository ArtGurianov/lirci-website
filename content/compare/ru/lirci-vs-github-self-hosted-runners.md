---
order: 3
competitor: "GitHub Self-Hosted Runners"
competitorCategory: "Собственные раннеры GitHub"
title: "LIRCI против GitHub Self-Hosted Runners: своё железо без привязки к GitHub (2026)"
headline: "LIRCI против GitHub Self-Hosted Runners"
description: "Сравнение LIRCI v0.7.0 и GitHub Self-Hosted Runners на Apple Silicon: запуск без push, встроенная изоляция Lima VM, офлайн Attested Resume, независимость от провайдера и MCP."
keywords:
  - "альтернатива github self hosted runner"
  - "github self hosted runner mac apple silicon"
  - "lirci против self hosted runner"
  - "локальный ci без github runner"
  - "офлайн верификация ci mac"
tldr: "Если нужна 100% нативная совместимость GitHub Actions и централизованный control plane GitHub на вашем парке серверов — выбирайте GitHub Self-Hosted Runners. Выбирайте LIRCI на Apple Silicon, если нужны локальный запуск без push, встроенная изолированная Lima Linux VM на проект, офлайн policy-verified Attested Resume, нативный MCP и независимость от GitHub."
updatedAt: "2026-12-21"
readingTime: "6 мин"
quickFacts:
  - axis: "Запуск прогонов"
    lirci: "Локальный CLI или MCP на точном коммите (без git push)"
    competitor: "Триггер от событий GitHub через постоянно работающий демон раннера"
  - axis: "Изоляция на macOS"
    lirci: "Встроенная plain Lima VM на проект (hostLoopback: false, без хост-маунтов)"
    competitor: "Запуск прямо на хосте macOS, если не настраивать внешние VM/ARC"
  - axis: "Control plane"
    lirci: "100% локально и независимо от провайдера (опциональный Advisory publish)"
    competitor: "Жёсткая привязка к control plane GitHub Actions"
  - axis: "Офлайн resume и доказательства"
    lirci: "Встроенный SQLite-реестр, SHA-256 квитанции и attest preflight"
    competitor: "Зависит от онлайнового GitHub Re-run failed jobs"
  - axis: "Совместимость GHA YAML"
    lirci: "Документированное подмножество (fail-closed)"
    competitor: "Полный нативный бинарник actions/runner"
  - axis: "Интеграция с AI-агентами"
    lirci: "Встроенный stdlib MCP-сервер (lirci mcp)"
    competitor: "Нет локального MCP (агенту нужно пушить и опрашивать GitHub)"
faq:
  - q: "Почему просто не поставить GitHub Self-Hosted Runner на свой Mac вместо LIRCI?"
    a: "Self-hosted runner на Mac всё равно требует git push для каждого запуска, исполняет задачи прямо на хосте macOS (не Linux!), остаётся привязанным к control plane GitHub и не даёт ни локального MCP-сервера, ни офлайн-реестра SHA-256 квитанций. LIRCI даёт запуск без push в управляемой Linux VM с проверяемым resume."
  - q: "Оставляет ли LIRCI фоновый демон, опрашивающий GitHub?"
    a: "Нет. LIRCI запускается только по явной команде оператора из CLI или через stdio MCP. Фонового демона, подключённого к внешнему провайдеру, нет."
  - q: "Как LIRCI изолирует проекты по сравнению с одним self-hosted runner на Mac?"
    a: "Один self-hosted runner делит состояние хоста между прогонами, если не поднимать эфемерные раннеры вручную. LIRCI создаёт отдельный приватный --lima-home для каждого проекта со своей plain-mode Ubuntu VM, блокировкой, Docker-демоном и эфемерными сетями уровня job."
  - q: "Когда GitHub Self-Hosted Runner действительно лучше?"
    a: "Когда у вас выделенный Linux/Kubernetes парк серверов (ARC) на команду, нужна 100% совместимость со всем GitHub Marketplace и штатные обязательные проверки GitHub."
sources:
  - label: "GitHub Docs: About self-hosted runners"
    url: "https://docs.github.com/en/actions/concepts/runners/self-hosted-runners"
  - label: "GitHub Docs: Безопасность self-hosted runners"
    url: "https://docs.github.com/en/actions/reference/security/secure-use"
  - label: "Быстрый старт LIRCI и настройка Lima VM на проект"
    url: "https://github.com/ArtGurianov/lirci/blob/v0.7.0/docs/getting-started.md"
---

## Главный контр-аргумент: «А почему просто не поставить Self-Hosted Runner?»

Когда локальный CI пытаются продать исключительно как «способ сэкономить на облачных минутах», опытный инженер справедливо отвечает:

> *«Зачем новый инструмент, если можно просто поставить GitHub Self-Hosted Runner на своё железо?»*

Именно поэтому LIRCI **не позиционируется** просто как «дешёвый CI». Self-hosted runner решает вопрос стоимости минут, но оставляет нерешёнными четыре задачи локальной разработки на Apple Silicon:

1. **Всё равно нужен `git push`** на каждый запуск — локально и офлайн пайплайн не прогнать.
2. **Нет встроенной Linux VM-изоляции на macOS:** `actions/runner` на Mac исполняет задачи прямо на хосте macOS (не в Linux!), имея доступ к файлам и localhost, если вручную не обвязывать его VM.
3. **Зависимость от control plane GitHub:** если GitHub недоступен или проект переехал на GitLab/Bitbucket, раннер не работает.
4. **Нет локального MCP и офлайн-реестра доказательств:** AI-агенты не могут планировать подграфы, читать локальные квитанции и запускать `attest preflight` без хождения через API GitHub.

## Архитектурное сравнение

| Критерий | LIRCI v0.7.0 | GitHub Self-Hosted Runner (`actions/runner`) |
| --- | --- | --- |
| **Linux на Mac Apple Silicon** | Встроенная Lima ARM64 Ubuntu VM + постоянная Rosetta AMD64 | Нативный macOS-раннер; для Linux нужна внешняя настройка VM/Docker |
| **Изоляция по умолчанию** | Plain VM, без хост-маунтов, `hostLoopback: false`, эфемерные сети | Общий хост, если не поднимать эфемерные VM / Kubernetes ARC |
| **Итерации без `git push`** | Встроено (`lirci compat run --job ...`) | Штатно нет (триггер только через вебхуки GitHub) |
| **Независимость от провайдера** | Работает и верифицируется офлайн; опциональный publish в GH/GL/BB | Только GitHub Actions |
| **Provenance и resume** | SQLite-реестр, SHA-256 квитанции, `attest preflight`, `attest resume` | Онлайн GitHub *Re-run failed jobs* |
| **MCP для AI-агентов** | Встроенный stdlib `lirci mcp` с операторскими allowlists | Штатно нет |
| **Широта синтаксиса GHA** | Документированное подмножество (fail-closed) | Полная нативная совместимость |

## Изоляция на рабочем Mac за одну команду

Поднять эфемерные Linux VM для `actions/runner` на рабочем MacBook — отдельный инфраструктурный проект. В LIRCI v0.7.0 это сведено к одной воспроизводимой команде с пиннованной проверкой GPG-подписи Canonical:

```sh
export LIMA_DIR="$HOME/.config/my-project-ci/lima"
export CANONICAL_FINGERPRINT="REPLACE_WITH_VERIFIED_40_HEX_FINGERPRINT"
mkdir -p -m 700 "$(dirname "$LIMA_DIR")"

lirci --lima-home "$LIMA_DIR" vm init \
  --profile rosetta \
  --from-ubuntu-sums /path/to/SHA256SUMS \
  --verify-gpg /path/to/SHA256SUMS.gpg \
  --gpg-fingerprint "$CANONICAL_FINGERPRINT" \
  --release-dir releases/noble/release-YYYYMMDD \
  --start
```

## Общая граница модели доверия

Сама документация GitHub предупреждает: **self-hosted runners нельзя использовать для публичных репозиториев** с недоверенными PR. У LIRCI та же честная граница — **только доверенный код (`--trusted-code`)**. Для внешних форков используйте эфемерные облачные VM.

## Итог

- **Выбирайте GitHub Self-Hosted Runners**, если у вас выделенные Linux-серверы или Kubernetes (ARC) на команду, нужна 100% нативная совместимость GHA и штатный merge-gate GitHub.
- **Выбирайте LIRCI**, если вы гоняете Linux CI прямо на Apple Silicon Mac без `git push`, хотите встроенную изоляцию Lima VM и Rosetta AMD64 на проект, офлайн-проверяемый Attested Resume и нативную интеграцию с AI-агентами через MCP.
