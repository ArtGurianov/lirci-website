---
order: 4
category: "MCP и AI-агенты"
title: "Как подключить Codex, Claude Code или OpenCode к локальному CI через MCP"
headline: "Подключение Codex, Claude Code и OpenCode к локальному CI по MCP"
description: "Сквозной сценарий подключения AI-агента к LIRCI v0.7.0 MCP-серверу с операторскими allowlists: выборочный compat run после нового коммита, compat resume после транзиентного сбоя на том же SHA и чтение маскированных логов."
keywords:
  - "mcp сервер локальный ci"
  - "подключить claude code к локальному ci"
  - "codex mcp github actions"
  - "opencode mcp lirci"
  - "ai coding agent ci"
summary: "Настраиваем `lirci mcp` с явными операторскими allowlists (`--default-repo`, `--allowed-root` отдельно от `--lima-home`) и разбираем оба реальных цикла работы агента: свежий выборочный `lirci_compat_run` после нового коммита и `lirci_compat_resume` после транзиентного сбоя на том же SHA — оставляя аттестацию и публикацию строго у оператора."
updatedAt: "2026-12-21"
readingTime: "7 мин"
prerequisites:
  - "LIRCI v0.7.0, установленный через Homebrew (`/opt/homebrew/bin/lirci`)"
  - "Выделенная Lima VM, прошедшая `lirci --lima-home <dir> doctor --json`"
  - "MCP-совместимый агент (Codex, Claude Code, OpenCode, Cursor или Antigravity)"
relatedDocs:
  - label: "Справочник MCP-сервера"
    href: "/docs/mcp-server"
  - label: "Workflow и выборочный --job Review"
    href: "/docs/workflows"
  - label: "Модель доверия и ограничения"
    href: "/docs/trust-and-limits"
---

## Зачем агенту MCP вместо сырого shell-доступа к CI

Когда AI-агент запускает CI обычными shell-командами, возникают три проблемы: в контекст льются мегабайты сырых логов (иногда с токенами), агент перепрогоняет весь пайплайн целиком или обходит изоляцию, а граница между диагностикой и merge-gate размывается.

В LIRCI v0.7.0 встроен **stdlib JSON-RPC 2.0 MCP-сервер (`lirci mcp`)** без сторонних зависимостей и с явной операторской границей доверия.

## 1. Настройка `lirci mcp` с операторскими allowlists

Держите `--lima-home` **вне** `--allowed-root` (LIRCI дополнительно проверяет это и отклоняет пути внутри `--lima-home` с `MCP_PATH_INSIDE_LIMA_HOME`). По умолчанию сервер запускается read-only; для диагностических запусков добавьте `--allow-execution`:

```json
{
  "mcpServers": {
    "lirci": {
      "command": "/opt/homebrew/bin/lirci",
      "args": [
        "--lima-home", "/Users/you/.config/my-project-ci/lima",
        "mcp",
        "--allow-execution",
        "--default-repo", "/Users/you/Projects/my-project",
        "--allowed-root", "/Users/you/.config/my-project-ci/receipts",
        "--execution-timeout", "1800"
      ]
    }
  }
}
```

Если запустить `--allow-execution` без обоих списков (`--allowed-repo`/`--default-repo` и `--allowed-root`), сервер откажет на старте (`MCP_ALLOWLIST_REQUIRED`). Все пути (`receipt`, `out`, `policy`, `candidate`, `state`) проверяются пошагово через `O_DIRECTORY | O_NOFOLLOW` от разрешённого корня.

> **Граница доверия:** флаг `"trusted_code": true` от LLM — это проверка контракта вызова, **а не** независимое подтверждение оператора. Реальный доступ задаётся флагами запуска сервера (`--allow-execution`, `--allowed-repo`, `--allowed-root`, `--execution-timeout`). `attest run`, `attest resume`, `attest verify` и `publish-check` намеренно не выставлены в MCP.

## 2. Проверка подключения реальным MCP-клиентом

Например, в OpenCode добавьте сервер в `opencode.json` и проверьте подключение по stdio:

```sh
opencode mcp list
# Ожидаемый вывод:
# ● ✓ lirci connected
```

## 3. Сквозной сценарий агента: оба реальных пути

### Шаг A: Построить выборочный план (read-only)

Агент вызывает `lirci_compat_plan` с `jobs: ["report"]`, чтобы получить `plan_sha256`, раскрытые матрицы и транзитивные зависимости (`["prepare", "check", "report"]`) без старта контейнеров.

### Шаг B: Запустить и прочитать маскированный хвост лога

Агент вызывает `lirci_compat_run` в новый каталог внутри `--allowed-root` (`.../receipts/run-1`). Допустим, `prepare` и `check` прошли, а `report` упал с кодом `42` (`exit_code: 1`, `failed_steps: ["run"]`).

Агент запрашивает `lirci_job_log` для `job_id: "report"` (`tail_lines: 80`, `max_bytes: 16384`):
- LIRCI сначала офлайн верифицирует квитанцию `run-1`;
- best-effort маскировка скрывает типичные токены и PEM-ключи (`"redacted": true`);
- в контекст агента попадает только компактный хвост ошибки.

### Шаг C-1: Если сбой потребовал правки кода (новый commit SHA) → свежий выборочный `run`

Поскольку квитанция привязана к точному commit SHA, **новый коммит меняет `head_sha`**. Попытка вызвать `lirci_compat_resume` на старую квитанцию завершится отказом `IDENTITY_MISMATCH`. После коммита с исправлением агент запускает свежий выборочный `lirci_compat_run` только по затронутой группе `--job` в новый каталог `run-2`.

### Шаг C-2: Если сбой был транзиентным на том же SHA → `lirci_compat_resume`

При временном сбое сети/registry или флейке сервиса на **том же commit SHA** агент передаёт те же `head`, `base`, `launcher` и `jobs` в `lirci_compat_resume`:

```json
{
  "name": "lirci_compat_resume",
  "arguments": {
    "head": "<head_sha>",
    "base": "<base_sha>",
    "launcher": "<launcher_sha>",
    "manifest": "lirci.yml",
    "jobs": ["report"],
    "receipt": "/Users/you/.config/my-project-ci/receipts/run-1",
    "out": "/Users/you/.config/my-project-ci/receipts/run-2",
    "trusted_code": true
  }
}
```

LIRCI проверяет `run-1` офлайн, переиспользует допустимые успешные jobs (`prepare`, `check`) и выполняет только оставшиеся необходимые jobs (`report` и ранее заблокированные зависимые). Затем `lirci_compat_inspect` подтверждает `"exit_code": 0`.

## 4. Передача управления оператору

После зелёной диагностики агент может вызвать read-only `lirci_attest_preflight` (если каталог контроллера добавлен в `--allowed-root`), чтобы проверить готовность политики и VM. Сами `lirci attest run`, `attest verify` и `publish-check` остаются строго в терминале оператора.

Полный список инструментов и флагов безопасности — в [справке MCP-сервера](/ru/docs/mcp-server).
