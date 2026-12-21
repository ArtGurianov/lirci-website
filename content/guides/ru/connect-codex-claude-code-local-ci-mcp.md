---
order: 4
category: "MCP и AI-агенты"
title: "Как подключить Codex, Claude Code или OpenCode к локальному CI через MCP"
headline: "Подключение Codex, Claude Code и OpenCode к локальному CI по MCP"
description: "Нативные конфиги подключения LIRCI v0.7.0 MCP-сервера для Claude Code (.mcp.json / claude mcp add), Codex (codex mcp add / config.toml) и OpenCode (opencode.json) с операторскими allowlists, плюс единый цикл run и resume."
keywords:
  - "mcp сервер локальный ci"
  - "подключить claude code к локальному ci"
  - "codex mcp github actions"
  - "opencode mcp lirci"
  - "ai coding agent ci"
summary: "Подключаем `lirci mcp` с явными операторскими allowlists в нативном формате каждого клиента — Claude Code, Codex и OpenCode — и разбираем общий цикл работы агента: свежий выборочный `lirci_compat_run` после нового коммита и `lirci_compat_resume` после транзиентного сбоя на том же SHA."
updatedAt: "2026-12-21"
readingTime: "8 мин"
prerequisites:
  - "LIRCI v0.7.0, установленный через Homebrew (`/opt/homebrew/bin/lirci`)"
  - "Выделенная Lima VM, прошедшая `lirci --lima-home \"$LIMA_DIR\" doctor --json`"
  - "Локально установленный Claude Code, Codex или OpenCode"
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

В LIRCI v0.7.0 встроен **stdlib JSON-RPC 2.0 MCP-сервер (`lirci mcp`)** поверх stdio — без сторонних зависимостей и с явной операторской границей доверия.

## 1. Операторские allowlists (единое правило для всех клиентов)

До регистрации сервера подготовьте два раздельных каталога:
- **`--lima-home`**: `/Users/you/.config/my-project-ci/lima` — держите **вне** `--allowed-root` (LIRCI принудительно отклоняет пути внутри `--lima-home` с `MCP_PATH_INSIDE_LIMA_HOME`).
- **`--allowed-root`**: `/Users/you/.config/my-project-ci/receipts` — каталог для диагностических квитанций `compat`.

Если запустить `--allow-execution` без обоих списков (`--allowed-repo`/`--default-repo` и `--allowed-root`), сервер откажет на старте (`MCP_ALLOWLIST_REQUIRED`). Уберите `--allow-execution`, если нужен строго read-only режим (`doctor`, `plan`, `inspect`, `job_log`, `attest_preflight`).

> **Граница доверия:** флаг `"trusted_code": true` от LLM — это проверка контракта вызова, **а не** независимое подтверждение оператора. Реальный доступ задаётся флагами запуска сервера (`--allow-execution`, `--allowed-repo`, `--allowed-root`, `--execution-timeout`). `attest run`, `attest resume`, `attest verify` и `publish-check` намеренно не выставлены в MCP.

## 2. Подключение в нативном формате каждого клиента

### Claude Code (`.mcp.json` или `claude mcp add`)

Документация: [Claude Code MCP](https://code.claude.com/docs/en/mcp).

Вариант A — через CLI:

```sh
claude mcp add lirci -- \
  /opt/homebrew/bin/lirci \
  --lima-home /Users/you/.config/my-project-ci/lima \
  mcp \
  --allow-execution \
  --default-repo /Users/you/Projects/my-project \
  --allowed-root /Users/you/.config/my-project-ci/receipts \
  --execution-timeout 1800

claude mcp list
```

Вариант B — файл `.mcp.json` в корне проекта:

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

### Codex (`codex mcp add` или `~/.codex/config.toml`)

Документация: [OpenAI Codex MCP](https://developers.openai.com/codex/mcp/).

Вариант A — через CLI:

```sh
codex mcp add lirci -- \
  /opt/homebrew/bin/lirci \
  --lima-home /Users/you/.config/my-project-ci/lima \
  mcp \
  --allow-execution \
  --default-repo /Users/you/Projects/my-project \
  --allowed-root /Users/you/.config/my-project-ci/receipts \
  --execution-timeout 1800

codex mcp list
```

Вариант B — секция в `~/.codex/config.toml`:

```toml
[mcp_servers.lirci]
command = "/opt/homebrew/bin/lirci"
args = [
  "--lima-home", "/Users/you/.config/my-project-ci/lima",
  "mcp",
  "--allow-execution",
  "--default-repo", "/Users/you/Projects/my-project",
  "--allowed-root", "/Users/you/.config/my-project-ci/receipts",
  "--execution-timeout", "1800"
]
```

### OpenCode (`opencode.json`)

Документация: [OpenCode MCP Servers](https://opencode.ai/docs/mcp-servers/). В OpenCode используется схема `"mcp": { "servers": { ... } }` с `"type": "local"` и единым массивом `"command"` (серверы подключаются автоматически, если не указано `"disabled": true`):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "lirci": {
        "type": "local",
        "command": [
          "/opt/homebrew/bin/lirci",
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
}
```

Проверка подключения по stdio в OpenCode:

```sh
opencode mcp list
# Ожидаемый вывод:
# ● ✓ lirci connected
```

## 3. Общий сквозной сценарий агента: оба реальных пути

После подключения Claude Code, Codex и OpenCode вызывают одинаковый набор инструментов LIRCI MCP.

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

LIRCI проверяет `run-1` офлайн, переиспользует допустимые успешные jobs (`prepare`, `check`) и выполняет оставшиеся необходимые jobs (`report` и ранее заблокированные зависимые). Затем `lirci_compat_inspect` подтверждает `"exit_code": 0`.

## 4. Передача управления оператору

После зелёной диагностики агент может вызвать read-only `lirci_attest_preflight` (если каталог контроллера добавлен в `--allowed-root`), чтобы проверить готовность политики и VM. Сами `lirci attest run`, `attest verify` и `publish-check` остаются строго в терминале оператора.

Полный список инструментов и флагов безопасности — в [справке MCP-сервера](/ru/docs/mcp-server).
