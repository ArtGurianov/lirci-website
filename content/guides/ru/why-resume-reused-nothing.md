---
order: 5
category: "Диагностика и архитектура"
title: "Почему `resume` ничего не переиспользовал: диагностика `attest preflight` и три уровня кэширования"
headline: "Почему `resume` ничего не переиспользовал (и как preflight это объясняет)"
description: "Диагностическая таблица всех причин нулевого reuse в LIRCI — смена SHA/base, пустой resume.inputs, TTL, смена поколения VM, повтор зависимости и апгрейд runner_sha256 — плюс разбор трёх слоёв экономии времени: кэш образов, кэш сборки и проверяемый reuse jobs."
keywords:
  - "почему lirci resume ничего не переиспользовал"
  - "диагностика lirci attest preflight"
  - "empty_resume_inputs lirci"
  - "lima_generation_closed восстановление"
  - "кэш образов кэш сборки и проверяемый reuse jobs"
summary: "Как с помощью read-only `lirci attest preflight --parent <sha256>` заранее увидеть причину любого отказа reuse (7 реальных сценариев и точные коды LIRCI v0.7.0) и как на одном примере работают три разных слоя ускорения: кэш образов, кэш сборки и policy-verified Attested Resume."
updatedAt: "2026-12-21"
readingTime: "7 мин"
prerequisites:
  - "LIRCI v0.7.0 (`lirci attest preflight`)"
  - "Политика аттестации schema 2 и приватный каталог состояния контроллера"
relatedDocs:
  - label: "Справочник Attested Resume"
    href: "/docs/attested-resume"
  - label: "Тестовые сервисы и кэш ресурсов"
    href: "/docs/services-and-cache"
  - label: "Модель доверия и ограничения"
    href: "/docs/trust-and-limits"
---

## Не узнавать о нулевом reuse спустя 30 минут прогона

Самая неприятная ситуация в возобновляемом CI — запустить `resume` в расчёте пропустить половину графа и только потом увидеть, что пустой allowlist, сдвинувшийся `main` или перезапуск VM заставили выполнить все jobs заново.

В LIRCI v0.7.0 перед запуском достаточно выполнить read-only `lirci attest preflight`:

```sh
lirci --lima-home "$lima_home" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Команда не пишет в `intents.sqlite3`, не закрывает поколение VM и не расходует RunIntent. Она заранее показывает списки `parent.reusable_jobs`, `parent.execute_jobs`, `warnings` и `blockers`.

## Диагностическая таблица: почему `resume` ничего не переиспользовал

| Причина | Что покажет `attest preflight` | Корректное действие |
| --- | --- | --- |
| **Пустой `resume.inputs` в политике** | `warnings: ["EMPTY_RESUME_INPUTS: ..."]`, `parent.reusable_jobs: []`, `PARENT_HAS_ZERO_REUSABLE_JOBS` | Проверить входы каждой job, закрепить файлы в `protected_paths` и `resume.inputs`, затем выполнить свежий `attest run` (новая политика несовместима со старыми квитанциями) |
| **Часть допустимых в адаптере jobs не указана в политике** | `warnings: ["PARTIAL_RESUME_INPUTS: ..."]`, список в `reuse.unconfigured_adapter_jobs` | Добавить нужные jobs в `policy.resume.inputs` или осознанно оставить их без reuse |
| **Сменился `head_sha` или `base_sha` (например, продвинулся `main`)** | Ненулевой код выхода или `parent.status: "incompatible"` | Обновить candidate после rebase и выполнить свежий `attest run` — квитанции нельзя переносить между разными SHA |
| **Истёк срок годности `max_job_age_seconds`** | Просроченные jobs исчезают из `parent.reusable_jobs` и попадают в `parent.execute_jobs` | Штатное срабатывание TTL: перепройти эти jobs (или увеличить `max_job_age_seconds` до 86 400 с в новой политике) |
| **Перезагрузка VM или прерванный прошлый прогон** | `blockers: ["LIMA_GENERATION_CLOSED"]` и/или `parent.reason: "EVIDENCE_GENERATION_MISMATCH"` | При `LIMA_GENERATION_CLOSED` — пересоздать и перепроверить VM по `TRUST.md`. После чистого ребута VM начинается новое поколение — нужен свежий `attest run` |
| **Повторяется upstream-зависимость** | Зависимые jobs попадают в `parent.execute_jobs`, даже если указаны в `resume.inputs` | Штатное правило: если job `A` выполняется заново (или не входит в allowlist), все зависящие от `A` jobs обязаны выполниться заново |
| **Апгрейд LIRCI (`v0.6.0` → `v0.7.0`) или смена конфига VM** | `POLICY_RUNNER_MISMATCH` или `blockers: ["POLICY_BACKEND_MISMATCH"]` | Подтвердить новый `runner_sha256` / `backend_sha256`, обновить доверенную политику и снять свежий baseline через `attest run` |

## Три разных слоя ускорения: что экономит каждый механизм

Кэш образов, кэш сборки и переиспользование jobs часто смешивают в одну кучу. На одном и том же проекте (например, бэкенд с 4 PostgreSQL-шардами и AMD64 Docker-сборкой) они экономят разные фазы прогона:

| Механизм | Слой в LIRCI | Что именно экономит | Работает между новыми коммитами? | Несёт офлайн-доказательство политики? |
| --- | --- | --- | --- | --- |
| **1. Кэш закреплённых образов и тулчейнов** | `lirci cache warm` (`lirci.resources.yml`) | Убирает скачивание гигабайтных OCI-образов и браузеров Playwright | Да | Digest закреплён в `lirci.resources.yml` и адаптере |
| **2. Кэш сборки и зависимостей** | VM-локальный `adapter.cache` (pnpm/pip/BuildKit слои) | Ускоряет `npm ci`, `pip install` и неизменные слои Dockerfile внутри запускаемой job | Да (best-effort) | Нет — это мутабельный кэш ускорения |
| **3. Проверяемый reuse jobs** | `lirci attest resume` (SQLite-реестр schema 2) | Полностью пропускает поднятие контейнеров и выполнение проверенных jobs (`pg-tests--01`, `pg-tests--02`, `pg-tests--04`) | На совместимом SHA | **Да** — SHA-256 квитанция, policy digest, allowlist входов, поколение VM и TTL |

### Как они складываются в одном рабочем цикле

1. **До первого коммита:** `lirci cache warm` один раз прогревает закреплённый worker-образ, PostgreSQL и Playwright внутри проектной Lima VM.
2. **Во время итераций (коммиты 1 → 2 → 3):** `lirci compat run --job api-tests` опирается на прогретые образы и VM-локальный кэш пакетов, быстро проверяя только затронутый подграф без `git push`.
3. **На финальной аттестации коммита 3:** 3-й шард ловит транзиентный сбой, пока 1/2/4 проходят. `lirci attest preflight --parent <sha>` подтверждает 3 переиспользуемых шарда, а `lirci attest resume --parent <sha>` вообще не поднимает эти 3 кластера PostgreSQL, повторяет 3-й шард в свежей БД, запускает зависимый `package` и запечатывает решение `eligible`.
