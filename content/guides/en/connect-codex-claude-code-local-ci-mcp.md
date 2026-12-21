---
order: 4
category: "MCP & AI Agents"
title: "How to Connect Codex, Claude Code, or OpenCode to Local CI via MCP"
headline: "Connect Codex, Claude Code, and OpenCode to Local CI via MCP"
description: "Client-specific MCP configuration for Claude Code (.mcp.json / claude mcp add), Codex (codex mcp add / config.toml), and OpenCode (opencode.json) with LIRCI v0.7.0 allowlists, plus the shared diagnostic run and same-SHA resume workflow."
keywords:
  - "mcp server local ci"
  - "connect claude code to local ci"
  - "codex mcp github actions"
  - "opencode mcp lirci"
  - "ai coding agent ci loop"
summary: "Register `lirci mcp` with explicit operator allowlists in Claude Code, Codex, or OpenCode using each client's native configuration format, then walk through both real agent loops: fresh selective `lirci_compat_run` after a new commit vs. `lirci_compat_resume` after a transient same-SHA failure — keeping attestation and status publishing strictly under operator control."
updatedAt: "2026-12-21"
readingTime: "8 min"
prerequisites:
  - "LIRCI v0.7.0 installed via Homebrew (`/opt/homebrew/bin/lirci`)"
  - "A dedicated Lima VM passing `lirci --lima-home \"$LIMA_DIR\" doctor --json`"
  - "Claude Code, Codex, or OpenCode installed locally"
relatedDocs:
  - label: "MCP Server Reference"
    href: "/docs/mcp-server"
  - label: "Workflows & --job Review"
    href: "/docs/workflows"
  - label: "Trust Model & Limits"
    href: "/docs/trust-and-limits"
---

## Why agents perform better with structured MCP tools than raw shell CI

When a coding agent runs tests through an unconstrained shell, three things go wrong:
- It dumps megabytes of raw logs into context (and can echo local tokens or keys).
- It either re-runs the entire repository pipeline on every edit or skips proper isolated containers.
- Giving an agent shell access to your CI controller blurs the line between *diagnostic runs* and *merge-gate attestation*.

`lirci mcp` (introduced in LIRCI v0.7.0) exposes a **zero-dependency stdlib JSON-RPC 2.0 MCP server** over stdio with an explicit operator-controlled trust boundary.

## 1. Operator allowlist rules (applies to every client)

Before registering LIRCI in any client, prepare two separate directories:
- **`--lima-home`**: `/Users/you/.config/my-project-ci/lima` (kept **outside** `--allowed-root`; LIRCI refuses paths inside `--lima-home` with `MCP_PATH_INSIDE_LIMA_HOME`).
- **`--allowed-root`**: `/Users/you/.config/my-project-ci/receipts` (where diagnostic `compat` receipts and logs live).

If `--allow-execution` is passed without both `--allowed-repo`/`--default-repo` and `--allowed-root`, `lirci mcp` fails closed at startup (`MCP_ALLOWLIST_REQUIRED`). Omit `--allow-execution` if you want strictly read-only diagnostics (`doctor`, `plan`, `inspect`, `job_log`, `attest_preflight`).

> **Trust boundary reminder:** Passing `"trusted_code": true` from a model is a call-contract check, **not** independent operator confirmation. Real access control comes from the operator's server flags (`--allow-execution`, `--allowed-repo`, `--allowed-root`, `--execution-timeout`). `attest run`, `attest resume`, `attest verify`, and `publish-check` are intentionally never exposed via MCP.

## 2. Configure your MCP client (native format per client)

### Claude Code (`.mcp.json` or `claude mcp add`)

Reference: [Claude Code MCP documentation](https://code.claude.com/docs/en/mcp).

Option A — register via CLI:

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

Option B — project-level `.mcp.json`:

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

### Codex (`codex mcp add` or `~/.codex/config.toml`)

Reference: [OpenAI Codex MCP documentation](https://developers.openai.com/codex/mcp/).

Option A — register via CLI:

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

Option B — `~/.codex/config.toml`:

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

Reference: [OpenCode MCP servers documentation](https://opencode.ai/docs/mcp-servers/). OpenCode uses `"mcp": { "servers": { ... } }` with `"type": "local"` and a single `"command"` array (servers connect automatically unless `"disabled": true` is set):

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

Verify live stdio connectivity in OpenCode:

```sh
opencode mcp list
# Expected:
# ● ✓ lirci connected
```

## 3. Shared end-to-end agent workflow (both real paths)

Once connected in Claude Code, Codex, or OpenCode, every client calls the exact same LIRCI MCP tools. Assume your agent is iterating on a branch above `main` with a reviewed `launcher` commit.

### Step A: Plan a selective subgraph (read-only)

The agent starts by calling `lirci_compat_plan` with `jobs: ["report"]` to see which upstream `needs` and matrix cases are required without booting any container:

```json
{
  "name": "lirci_compat_plan",
  "arguments": {
    "head": "<head_sha>",
    "base": "<base_sha>",
    "launcher": "<launcher_sha>",
    "manifest": "lirci.yml",
    "jobs": ["report"]
  }
}
```

LIRCI validates the full workflow first, expands transitive dependencies (`["prepare", "check", "report"]`), and returns `plan_sha256` and `reuse` groups.

### Step B: Run and diagnose a failure with bounded, scrubbed logs

The agent invokes `lirci_compat_run` into a new directory under `--allowed-root` (e.g. `/Users/you/.config/my-project-ci/receipts/run-1`). Suppose `prepare` and `check` pass while `report` fails with exit `42`. The tool returns `"exit_code": 1` and per-job statuses with `failed_steps`.

Next, the agent calls `lirci_job_log` for `job_id: "report"` (`tail_lines: 80`, `max_bytes: 16384`):
- LIRCI verifies the receipt offline before reading any log bytes.
- Best-effort regex scrubbing masks common token and PEM private-key patterns across the response (`"redacted": true` when triggered).
- The agent receives only the concise tail it needs to diagnose the failure.

### Step C-1: If the failure required a code fix (new commit SHA) → fresh selective `run`

Because LIRCI binds every receipt to an exact commit SHA, **changing code and making a new commit changes `head_sha`**. Calling `lirci_compat_resume` against the old receipt fails closed with `IDENTITY_MISMATCH`.

Instead, after committing the fix (`<new_head_sha>`), the agent runs a fresh selective `lirci_compat_run` targeting only the affected `--job` group into a new output directory (`run-2`).

### Step C-2: If the failure was a transient issue on the same SHA → `lirci_compat_resume`

When a job failed on the **same commit SHA** due to a transient registry error, flaky service timing, or temporary environment hiccup, the agent keeps the exact same `head`, `base`, `launcher`, and `jobs` selection and calls `lirci_compat_resume`:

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

LIRCI verifies `run-1` offline, reuses eligible passing jobs (`prepare`, `check`), and executes the remaining required jobs (`report` and any previously blocked downstream dependents). Finally, `lirci_compat_inspect` confirms `"exit_code": 0` offline.

## 4. Handoff to operator attestation

Once the diagnostic MCP loop is green, the agent can run read-only `lirci_attest_preflight` (if you also allow-list your controller directory) to check whether your policy, candidate, and VM generation are ready. The actual `lirci attest run`, `attest verify`, and `publish-check` commands remain strictly in the operator's terminal.

See the complete tool table and security flags in the [MCP Server Reference](/en/docs/mcp-server).
