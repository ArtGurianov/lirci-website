---
order: 4
competitor: "Dagger"
competitorCategory: "Программируемый контейнерный движок"
title: "LIRCI против Dagger: существующий GitHub Actions YAML и Attested Resume против SDK (2026)"
headline: "LIRCI против Dagger"
description: "Сравнение LIRCI v0.7.0 и Dagger для локального CI: переиспользование GitHub Actions YAML против Go/TypeScript/Python SDK, кэш Dagger Engine против policy-verified Attested Resume и Lima VM."
keywords:
  - "альтернатива dagger ci"
  - "lirci против dagger"
  - "dagger или github actions yaml локально"
  - "dagger кэш против attested resume"
  - "локальный ci без переписывания пайплайнов"
tldr: "Выбирайте Dagger, если нужны гранулярное кэширование операций между коммитами, кроссплатформенные пайплайны на Go/TypeScript/Python и зрелая экосистема модулей. Выбирайте LIRCI на Apple Silicon, если хотите оставить существующий GitHub Actions YAML без переписывания в SDK, получить управляемую Lima VM на проект и офлайн-проверяемый Attested Resume."
updatedAt: "2026-12-21"
readingTime: "7 мин"
quickFacts:
  - axis: "Описание пайплайна"
    lirci: "Существующий GitHub Actions YAML (подмножество) + lirci.yml"
    competitor: "Программируемые SDK (Go, TypeScript, Python, PHP, Java) и Dagger Modules"
  - axis: "Кэширование vs. Resume"
    lirci: "Policy-verified Attested Resume (SQLite provenance + офлайн-верификатор)"
    competitor: "Гранулярный кэш операций и слоёв Dagger Engine (локально + Dagger Cloud)"
  - axis: "Изоляция среды"
    lirci: "Встроенная plain Lima VM на проект (без хост-маунтов, hostLoopback: false)"
    competitor: "Собственный движок Dagger Engine (с v0.21+) поверх хостового контейнерного рантайма"
  - axis: "Поддержка ОС хоста"
    lirci: "Только Apple Silicon macOS (Lima 2.3+)"
    competitor: "macOS, Linux и Windows"
  - axis: "Публикация статусов"
    lirci: "Встроенный Advisory publish в GitHub, GitLab.com и Bitbucket Cloud"
    competitor: "Внешняя CI-интеграция (запуск внутри GitHub Actions, GitLab CI и т.д.)"
  - axis: "Интерфейс AI-агентов"
    lirci: "Встроенный stdlib MCP-сервер (lirci mcp) с fail-closed allowlists"
    competitor: "Dagger Agentic SDK и CLI"
faq:
  - q: "Почему LIRCI использует GitHub Actions YAML, а не программный SDK как Dagger?"
    a: "Переписывание многосервисных CI-пайплайнов на отдельный SDK требует заметных вложений и создаёт второй формат поддержки. LIRCI позволяет оставить проверенный GitHub Actions YAML (в рамках документированного fail-closed подмножества) и исполнять его локально в выделенной Lima VM."
  - q: "Сильнее ли кэширование в Dagger по гранулярности?"
    a: "Да. Начиная с v0.21 Dagger использует собственный движок (вместо BuildKit) и кэширует отдельные операции файловой системы и вызовы функций между произвольными коммитами. LIRCI работает на уровне jobs в рамках совместимого кандидата, но даёт то, чего нет у кэша операций: офлайн-верификацию происхождения результата по политике (SHA, policy digest, allowlist входов, поколение VM)."
  - q: "Нужен ли облачный аккаунт вроде Dagger Cloud для работы LIRCI?"
    a: "Нет. LIRCI полностью открыт под Apache-2.0, без облачного SaaS, телеметрии и платного уровня кэширования."
  - q: "Какая экосистема зрелее?"
    a: "У Dagger значительно больше сообщество, поддержка Linux/Windows/macOS и каталог готовых модулей. LIRCI осознанно компактнее: минимум зависимостей (stdlib + PyYAML), фокус на Apple Silicon и проверяемых CI-доказательствах."
sources:
  - label: "Официальная документация Dagger"
    url: "https://docs.dagger.io/"
  - label: "Репозиторий Dagger на GitHub"
    url: "https://github.com/dagger/dagger"
  - label: "Changelog Dagger v0.21 (Theseus): переход на собственный движок"
    url: "https://dagger.io/changelog/theseus/"
  - label: "Спецификация LIRCI Attested Resume"
    url: "https://github.com/ArtGurianov/lirci/blob/v0.7.0/docs/ATTESTED-RESUME.md"
---

## Две философии local-first CI

И **Dagger**, и **LIRCI** строятся вокруг идеи, что CI не должен быть заперт внутри серверов облачного провайдера. Оба инструмента позволяют запускать Linux-контейнерные пайплайны локально без `git push`.

Дальше их архитектуры расходятся:
- **Dagger** заменяет YAML на программируемые пайплайны на Go, TypeScript или Python поверх собственного Dagger Engine (v0.21+).
- **LIRCI** сохраняет документированное подмножество **существующего GitHub Actions YAML**, изолирует проекты в управляемой **Lima Linux VM** на Apple Silicon и добавляет **офлайн policy-verified Attested Resume** плюс fail-closed **MCP-сервер**.

## Техническое сравнение

| Критерий | LIRCI v0.7.0 | Dagger |
| --- | --- | --- |
| **Формат описания** | Существующий GitHub Actions YAML (`workflow.yml` + `lirci.yml`) | Dagger SDK (Go, TypeScript, Python и др.) + `dagger.json` |
| **Кэширование / reuse** | Уровень job (Attested Resume) на совместимом коммите с офлайн-проверкой политики | Гранулярный кэш шагов и слоёв Dagger Engine между коммитами |
| **Реестр доказательств** | Встроенный SQLite schema 2, `attest preflight`, `attest verify` | Штатного офлайн-верификатора политики нет |
| **Изоляция VM на macOS** | Встроенная управляемая Lima VM на проект (`vm init`, `hostLoopback: false`) | Поверх вашего Docker / Podman / OrbStack / Lima |
| **Кроссплатформенность** | Только Apple Silicon macOS | Linux, macOS и Windows |
| **Advisory-публикация** | Встроена (`lirci publish-check` для GitHub, GitLab.com, Bitbucket) | Внешняя интеграция |
| **Интеграция с AI-агентами** | Stdlib `lirci mcp` (read-only по умолчанию, allowlists) | Dagger Agentic модули и CLI |

## Где Dagger объективно сильнее

1. **Инкрементальное кэширование между коммитами:** Dagger Engine переиспользует слои и операции даже при изменении несвязанных файлов между коммитами. В LIRCI сегодня resume работает в пределах совместимой идентичности коммита (безопасный cross-commit reuse — отдельное P1-исследование).
2. **Linux и Windows:** Dagger работает на любых рабочих станциях и CI-серверах. LIRCI ориентирован на Apple Silicon macOS.
3. **Пайплайны в коде:** если команда принципиально хочет уйти от YAML в пользу типизированных модулей — Dagger для этого создан.

## Где выигрывает LIRCI

1. **Без переписывания GitHub Actions в SDK:** вы сохраняете проверенный YAML, добавляете компактный адаптер (`scripts/ci-local/lirci.json`) и сразу запускаете полный граф или выборочный `--job` Review.
2. **Проверяемое происхождение вместо «тёплого кэша»:** кэш операций отвечает на вопрос «вычислялся ли этот хэш?», а Attested Resume доказывает офлайн, почему прошлый результат допустим в новой авторизованной попытке (SHA, policy digest, план, runtime, поколение VM, allowlist входов и TTL).
3. **Готовая Lima VM и `lirci mcp` из коробки:** одна команда `lirci vm init` поднимает изолированную Linux VM, а `lirci mcp` даёт Codex, Claude Code или OpenCode безопасный доступ к диагностике и resume без прав на мутацию аттестации.

## Итог

Выбирайте **Dagger** ради кроссплатформенных SDK-пайплайнов и гранулярного кэширования между коммитами. Выбирайте **LIRCI** на Apple Silicon, если хотите сохранить GitHub Actions YAML, изолировать каждый проект в своей Lima VM, проверять переиспользование jobs офлайн через Attested Resume и подключить AI-агентов по MCP.
