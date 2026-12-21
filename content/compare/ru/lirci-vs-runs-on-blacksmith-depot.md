---
order: 6
competitor: "RunsOn, Blacksmith и Depot"
competitorCategory: "Ускоренные облачные раннеры GitHub"
title: "LIRCI против RunsOn, Blacksmith и Depot: локальный Apple Silicon против быстрых облачных раннеров (2026)"
headline: "LIRCI против RunsOn, Blacksmith и Depot"
description: "Сравнение LIRCI v0.7.0 с ускоренными облачными раннерами GitHub Actions (RunsOn, Blacksmith, Depot): локальный запуск без push и $0 минут против облачного масштабирования и AWS/SaaS."
keywords:
  - "альтернатива blacksmith ci"
  - "альтернатива runs-on"
  - "depot github actions runners против локального ci"
  - "быстрые раннеры github actions или apple silicon"
  - "lirci против blacksmith runs-on"
tldr: "RunsOn, Blacksmith и Depot — drop-in ускорители облачного GitHub Actions для распределённых команд, недоверенных PR и нулевых правок YAML. LIRCI полностью убирает облачные минуты, задержки push-wait и привязку к GitHub для разработчиков на Apple Silicon с приватными репозиториями, добавляя Attested Resume и нативный MCP."
updatedAt: "2026-12-21"
readingTime: "6 мин"
quickFacts:
  - axis: "Где выполняется CI"
    lirci: "Локально на Mac Apple Silicon в выделенной Lima Linux VM"
    competitor: "Облачные VM (ваш AWS EC2 у RunsOn; управляемое облако у Blacksmith и Depot)"
  - axis: "Регулярная стоимость"
    lirci: "$0 (Apache-2.0 на уже купленном железе)"
    competitor: "Облачный compute + лицензия/тариф (дешевле GitHub hosted, но регулярные расходы)"
  - axis: "Запуск без git push"
    lirci: "Да — точные локальные коммиты и выборочный --job Review"
    competitor: "Нет — требуется push коммитов на GitHub"
  - axis: "Замена одной строкой runs-on:"
    lirci: "Нет (документированное подмножество YAML + адаптер)"
    competitor: "Да (100% нативный раннер GitHub Actions)"
  - axis: "Масштаб команды и внешние PR"
    lirci: "Локальная рабочая станция, только доверенный код"
    competitor: "Высокий параллелизм для команд и эфемерная облачная изоляция"
  - axis: "Цикл AI-агентов (MCP)"
    lirci: "Встроенный stdlib MCP-сервер (lirci mcp) с локальными логами и resume"
    competitor: "Только удалённое облачное исполнение"
faq:
  - q: "Чем RunsOn, Blacksmith и Depot отличаются друг от друга?"
    a: "RunsOn поднимает эфемерные раннеры GitHub Actions в вашем собственном AWS-аккаунте (BYOC) за фиксированную лицензию плюс чистую цену EC2. Blacksmith и Depot продают управляемые быстрые облачные раннеры и удалённый кэш BuildKit с поминутной или подписочной оплатой. Все три ускоряют удалённый GitHub Actions заменой runs-on."
  - q: "Когда быстрые облачные раннеры лучше локального LIRCI?"
    a: "Когда у вас распределённая команда с централизованными merge-гейтами, есть недоверенные внешние PR, нужно 50+ параллельных jobs или нельзя менять сложный GitHub Actions workflow."
  - q: "Зачем LIRCI, если RunsOn или Blacksmith уже снижают счёт за GitHub Actions?"
    a: "Даже самые быстрые облачные раннеры требуют git push, сетевых пересылок, регулярной оплаты AWS/SaaS и доступности GitHub — и не дают ни локального MCP-сервера, ни офлайн-реестра SHA-256 Attested Resume. При активной работе AI-агентов на Apple Silicon локальный запуск избавляет от десятков черновых push-коммитов."
  - q: "Можно ли совмещать LIRCI локально и RunsOn/Blacksmith в облаке?"
    a: "Да. LIRCI отлично закрывает быстрые локальные циклы без push (включая работу Codex/Claude Code/OpenCode через MCP) и Attested Resume, а RunsOn/Blacksmith можно оставить как финальный облачный гейт для распределённой команды."
sources:
  - label: "Документация и тарифы RunsOn"
    url: "https://runs-on.com/"
  - label: "Документация Blacksmith"
    url: "https://www.blacksmith.sh/"
  - label: "Документация Depot GitHub Actions Runners"
    url: "https://depot.dev/docs/github-actions/overview"
---

## Быстрые облачные раннеры против переноса вычислений на ваш Mac

Новое поколение ускорителей — **RunsOn** (эфемерные AWS EC2 раннеры в вашем аккаунте), **Blacksmith** (быстрые bare-metal CPU с кэшем на NVMe) и **Depot** (управляемые раннеры + удалённый BuildKit) — доказало, насколько медленными и дорогими стали стандартные раннеры GitHub Actions. Замена одной строки `runs-on:` заметно сокращает время облачных сборок.

**LIRCI** решает другой уровень проблемы. Вместо аренды более быстрых удалённых серверов по событию `git push`, LIRCI исполняет доверенный Linux CI **локально на Apple Silicon Mac** внутри выделенной Lima VM, добавляет **офлайн policy-verified Attested Resume** и открывает **fail-closed MCP-сервер** для локальных AI-агентов.

## Сравнение

| Критерий | LIRCI v0.7.0 | RunsOn | Blacksmith / Depot |
| --- | --- | --- | --- |
| **Где крутится compute** | Локальный Mac Apple Silicon (Lima VM) | Ваш AWS EC2 аккаунт (эфемерные VM) | Управляемая облачная инфраструктура |
| **Модель оплаты** | Бесплатно, Apache-2.0 ($0/мес) | Годовая лицензия + чистый тариф AWS EC2/Spot | Поминутная / подписочная оплата SaaS |
| **Запуск до `git push`** | Да (CLI + `lirci mcp`) | Нет | Нет |
| **Drop-in замена `runs-on:`** | Нет (подмножество YAML + адаптер) | Да (100% раннер GHA) | Да (100% раннер GHA) |
| **Офлайн provenance и resume** | SHA-256 квитанции, SQLite-реестр и `attest preflight` | Онлайн GitHub *Re-run failed jobs* | Онлайн GitHub *Re-run failed jobs* + облачный кэш |
| **Привязка к провайдеру** | Нет (опциональный publish в GH/GL/BB) | GitHub Actions + AWS | GitHub Actions |
| **Командный параллелизм** | Локальный (`--parallel 1/2/4`) | Масштабируется в AWS EC2 | Масштабируется в облаке провайдера |

## Почему локальный Apple Silicon + MCP меняет цикл AI-разработки

Представьте AI-агента, который чинит баг в приватном бэкенде со 150+ интеграционными тестами:
- **С облачными ускорителями:** каждая итерация требует `git push`, срабатывания вебхука, старта/пробуждения облачной VM, передачи логов по сети и регулярных расходов на AWS/SaaS.
- **С LIRCI v0.7.0:** агент подключается к `lirci mcp` локально по stdio, планирует нужный подграф (`lirci_compat_plan`), запускает его в вашей проектной Lima VM и читает ограниченный маскированный хвост лога (`lirci_job_log`). После коммита с исправлением агент запускает свежий выборочный `lirci_compat_run` по затронутому подграфу (поскольку `compat resume` привязан к одному SHA и отклоняет новый коммит с `IDENTITY_MISMATCH`), а при транзиентном сбое на том же SHA — `lirci_compat_resume`, который переиспользует допустимые успешные результаты и выполняет оставшиеся необходимые jobs (упавшую job и её ранее заблокированные зависимые): **без `git push`, без облачных минут и без сетевых очередей.**

## Когда выбирать облачные ускорители

- **RunsOn** — если вы уже живёте в AWS, нужны эфемерные раннеры в собственном VPC со 100% совместимостью GHA и командный масштаб.
- **Blacksmith или Depot** — если хочется ноль настройки AWS, максимальную скорость облачных сборок и штатные merge-гейты GitHub на всю организацию.
- **LIRCI** — если вы разрабатываете на Apple Silicon над доверенными приватными проектами и хотите **$0 облачных минут**, **локальный запуск без push**, **изолированную Lima VM на проект**, **офлайн Attested Resume** и **нативный MCP** для AI-агентов.
