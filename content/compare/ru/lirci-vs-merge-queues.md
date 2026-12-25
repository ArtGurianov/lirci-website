---
order: 0
competitor: "GitHub Merge Queue, GitLab Merge Trains и Mergify"
competitorCategory: "Оркестрация перед слиянием"
title: "Пакетный CI на Mac, merge queue и merge trains"
headline: "Пакетный CI и очереди слияния"
description: "Как LIRCI Batch Review, GitHub Merge Queue, GitLab Merge Trains и Mergify собирают кандидатов, запускают CI и вливают связанные pull request."
keywords: ["пакетный CI", "GitHub merge queue", "GitLab merge trains", "Mergify batches", "локальный CI для PR"]
tldr: "LIRCI выполняет один диагностический workflow локально для подготовленного интеграционного PR. GitHub и GitLab управляют кандидатами через очереди, а Mergify может провести несколько PR одним прогоном."
updatedAt: "2026-12-25"
readingTime: "5 мин"
quickFacts:
  - axis: "Выбор кандидата"
    lirci: "Оператор готовит integration PR и связывает его с манифестом."
    competitor: "Очередь генерирует кандидатов по текущему порядку и правилам группировки."
  - axis: "Исполнение"
    lirci: "Выделенная локальная Lima VM на Apple Silicon."
    competitor: "Проверки очереди запускает настроенный CI."
  - axis: "Посадка"
    lirci: "Диагностическая квитанция на кандидат, затем проектные Attest и допуск."
    competitor: "Очередь применяет правила провайдера или настроенную политику."
faq:
  - q: "Объединяют ли merge limits GitHub несколько CI-сборок?"
    a: "Нет. По документации GitHub лимиты влияют на объединение готовых групп при посадке, а сборки merge_group запускаются по своим правилам."
  - q: "Может ли Mergify проверить несколько PR одним прогоном?"
    a: "Да. Mergify создаёт ветку пакета, обычно открывает черновик PR, запускает проверки и может разделить упавший пакет."
sources:
  - label: "GitHub Docs — управление merge queue"
    url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue"
  - label: "GitLab Docs — merge trains"
    url: "https://docs.gitlab.com/ci/pipelines/merge_trains/"
  - label: "Mergify Docs — пакеты merge queue"
    url: "https://docs.mergify.com/merge-queue/batches/"
---

## Что проверяет каждый инструмент

| Инструмент | Как запускается CI | Кто управляет посадкой |
| --- | --- | --- |
| LIRCI Batch Review (GitHub.com) | Один локальный диагностический workflow для подготовленного интеграционного PR и его истории | Проект проверяет точный кандидат и даёт допуск |
| GitHub Merge Queue | Проверки синтетической merge group включают текущую базу и предыдущие изменения очереди. Merge limits действуют на посадку готовых групп | GitHub применяет правила очереди и защиты ветки |
| GitLab Merge Trains | У каждого merge request есть собственный pipeline с изменениями перед ним. Поздние проверки могут быть пересозданы при выходе участников из очереди | GitLab применяет правила merge train |
| Mergify batches | Ветка пакета может объединить несколько PR в одном прогоне. Упавший пакет можно разделить | Mergify применяет политику очереди и выбранную схему посадки |

## Ограничения очередей

**GitHub Merge Queue.** Доступна публичным репозиториям организаций и приватным репозиториям организаций с GitHub Enterprise Cloud. Для обязательных проверок Actions нужен триггер `merge_group`. Лимит группы задаёт, сколько готовых PR можно влить вместе. Запуски CI он не объединяет. Правило защиты ветки с маской `*` несовместимо с очередью.

**GitLab Merge Trains.** Нужен тариф Premium или Ultimate, репозиторий в GitLab, настроенные merge request pipelines и включённые merged results pipelines. Для A, B и C GitLab параллельно проверяет A, A+B и A+B+C поверх целевой ветки. Если B выпадает, для C заново проверяется сочетание A+C.

**LIRCI Batch Review.** В v0.8.0 команда читает только GitHub.com. Подготовьте интеграционный PR из 2–12 доверенных PR одного репозитория, до 128 исходных коммитов. Обязательные проверки, публикацию статусов и слияние контролирует проект. Поддержка публикации Advisory в GitLab.com и Bitbucket Cloud относится к отдельной команде.

## Выберите единицу поставки

Очередь провайдера подходит для непрерывной централизованной посадки. LIRCI Batch Review подходит команде, которая собирает связанные доверенные изменения в один кандидат и проверяет поддерживаемый Linux-workflow на Mac. LIRCI фиксирует точный SHA, базу и историю участников. При этом проект может сохранить облачный CI для независимых проверок и недоверенных изменений.

В [гайде по пакетному CI](/ru/guides/github-pr-batch-ci) показано, как проверить интеграционный кандидат и учесть время повторов на примере очереди из 11 PR.
