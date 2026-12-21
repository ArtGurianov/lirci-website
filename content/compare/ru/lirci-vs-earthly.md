---
order: 5
competitor: "Earthly"
competitorCategory: "Контейнерная система сборки (в архиве)"
title: "LIRCI против Earthly: альтернатива для локального CI в 2026 году после архивации Earthly"
headline: "LIRCI против Earthly"
description: "Ищете замену Earthly в 2026 году? Сравнение архивированного Earthly (Earthfile) и LIRCI v0.7.0 на Apple Silicon: активная разработка под Apache-2.0, GitHub Actions YAML, Lima VM, Attested Resume и MCP."
keywords:
  - "альтернатива earthly 2026"
  - "замена earthly ci"
  - "lirci против earthly"
  - "earthly архив чем заменить mac"
  - "локальный контейнерный ci apple silicon"
tldr: "Открытый репозиторий Earthly переведён в архив, а Earthly Cloud закрыт — строить новые пайплайны на Earthfile рискованно. Если вы работаете на Apple Silicon и ищете активно поддерживаемый локальный CI без проприетарного DSL, LIRCI v0.7.0 предлагает Apache-2.0, стандартный GitHub Actions YAML, управляемую Lima VM, Attested Resume и нативный MCP."
updatedAt: "2026-12-21"
readingTime: "6 мин"
quickFacts:
  - axis: "Статус проекта (2026)"
    lirci: "Активный open-source проект (v0.7.0, Apache-2.0)"
    competitor: "Репозиторий в архиве / Earthly Cloud закрыт"
  - axis: "Синтаксис пайплайна"
    lirci: "Документированное подмножество GitHub Actions YAML"
    competitor: "Собственный DSL Earthfile (гибрид Dockerfile + Makefile)"
  - axis: "Изоляция среды"
    lirci: "Управляемая Lima Linux VM на проект + постоянная Rosetta AMD64"
    competitor: "Демон earthly-buildkitd поверх хостового Docker"
  - axis: "Resume и доказательства"
    lirci: "Attested Resume (SHA-256 квитанции, SQLite-реестр, attest preflight)"
    competitor: "Кэш слоёв BuildKit (без офлайн-реестра политики)"
  - axis: "Поддержка ОС хоста"
    lirci: "Только Apple Silicon macOS (Lima 2.3+)"
    competitor: "Ранее Linux, macOS и Windows"
  - axis: "Поддержка AI-агентов"
    lirci: "Встроенный stdlib MCP-сервер (lirci mcp)"
    competitor: "Отсутствует"
faq:
  - q: "Почему команды ищут замену Earthly в 2026 году?"
    a: "Earthly задал стандарт повторяемых локальных сборок через Earthfile, но компания закрыла Earthly Cloud и перевела открытый репозиторий earthly/earthly в архив. Командам нужны активно развиваемые альтернативы."
  - q: "Если мы использовали Earthly на Linux или Windows, подойдёт ли LIRCI?"
    a: "Только если локальный CI запускается на Apple Silicon macOS (требуется Lima 2.3+). Для команд на Linux и Windows лучшими кроссплатформенными заменами Earthly будут Dagger или Docker Buildx Bake."
  - q: "Как LIRCI заменяет принцип Earthly «работает локально = работает в CI»?"
    a: "Вместо собственного DSL поверх BuildKit, LIRCI исполняет проверенный GitHub Actions YAML в выделенной ARM64 Ubuntu 24.04 Lima VM с точным снимком Git-коммита, закреплёнными по digest образами, эфемерными сетями PostgreSQL/Redis и SHA-256 квитанциями."
  - q: "Есть ли у LIRCI платный облачный тариф вроде Earthly Satellites?"
    a: "Нет. LIRCI полностью открыт под Apache-2.0 без облачной подписки и без вендор-лока."
sources:
  - label: "Репозиторий earthly/earthly на GitHub (архивный статус)"
    url: "https://github.com/earthly/earthly"
  - label: "Релиз и архитектура LIRCI v0.7.0"
    url: "https://github.com/ArtGurianov/lirci/releases/tag/v0.7.0"
---

## Что случилось с Earthly — и чего действительно не хватает инженерам

**Earthly** полюбился разработчикам за понятную идею: отлаживать CI десятью коммитами `fix ci` в удалённой ветке — мучение. Совместив цели Makefile с кэшированием слоёв BuildKit (`Earthfile`), Earthly сделал локальные сборки воспроизводимыми.

После закрытия Earthly Cloud и архивации `earthly/earthly` команды выбирают между **Dagger** (программируемые SDK на собственном Dagger Engine), **Docker Buildx Bake** (чистые сборки образов), **nektos/act** (ad-hoc локальный GHA) и **LIRCI** (для Apple Silicon с управляемой Linux VM и проверяемым переиспользованием jobs).

## Сравнение

| Критерий | LIRCI v0.7.0 | Earthly (в архиве) |
| --- | --- | --- |
| **Поддержка** | Активный Apache-2.0 (`v0.7.0`) | Репозиторий архивирован; Earthly Cloud закрыт |
| **Язык пайплайна** | Стандартный GitHub Actions YAML (подмножество) | Проприетарный DSL `Earthfile` |
| **Среда Linux на Mac** | Встроенная Lima ARM64 Ubuntu VM + Rosetta AMD64 (`lirci vm init`) | Требовал хостовый Docker Desktop / Colima + `earthly-buildkitd` |
| **Интеграционные тесты с БД** | Эфемерные Docker-сети уровня job для PostgreSQL/Redis | `WITH DOCKER` (вложенный Docker в BuildKit — тяжёлый и хрупкий на Mac) |
| **Resume и аудит** | Attested Resume + `attest preflight` + SQLite-реестр | Только кэш слоёв BuildKit |
| **Публикация статусов** | Встроена (GitHub, GitLab.com, Bitbucket Cloud) | Штатно нет |
| **AI-агенты** | Нативный stdlib MCP-сервер (`lirci mcp`) | Нет |

## Чем LIRCI удобнее Earthly на Apple Silicon

1. **Без кастомного DSL:** не нужно поддерживать `Earthfile` параллельно с `.github/workflows/*.yml` и рисковать повторной миграцией.
2. **Чистые эфемерные БД вместо `WITH DOCKER`:** LIRCI запускает выделенный rootful Docker внутри проектной Lima VM, поднимая изолированные сети для закреплённых PostgreSQL/Redis на каждый кейс матрицы и удаляя их до запечатывания квитанции.
3. **Проверяемый resume и MCP:** `lirci attest preflight` + `attest resume` восстанавливают успешные БД-шарды по политике, а `lirci mcp` позволяет AI-агентам самостоятельно диагностировать сбои и возобновлять прогоны.

## Когда LIRCI не подойдёт вместо Earthly

- Если команда работает на **Linux или Windows** — выбирайте **Dagger** или **Docker Buildx Bake** (LIRCI работает только на Apple Silicon macOS).
- Если Earthly нужен был именно ради **послойного кэширования компиляции между произвольными коммитами**, а не интеграционных БД-матриц — **Dagger** или **Bazel/Nix** дадут более тонкую гранулярность кэша.
