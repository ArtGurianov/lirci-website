---
order: 4
category: "MCP & AI Agents"
title: "How to Connect Codex, Claude Code, or OpenCode to Local CI via MCP"
headline: "Connect AI Coding Agents to Local CI via MCP"
description: "End-to-end walkthrough of connecting Codex, Claude Code, or OpenCode to LIRCI v0.7.0 MCP server with operator allowlists: selective compat run after code edits, compat resume after transient same-SHA failures, and redacted log inspection."
keywords:
  - "mcp server local ci"
  - "connect claude code to local ci"
  - "codex mcp github actions"
  - "opencode mcp lirci"
  - "ai coding agent ci loop"
summary: "Configure `lirci mcp` with explicit operator allowlists (`--default-repo`, `--allowed-root`, separate from `--lima-home`), then walk through both real agent workflows: fresh selective `lirci_compat_run` after a new commit vs. `lirci_compat_resume` after a transient same-SHA failure — keeping attestation and status publishing strictly under operator control."
updatedAt: "2026-12-21"
readingTime: "7 min"
prerequisites:
  - "LIRCI v0.7.0 installed via Homebrew (`/opt/homebrew/bin/lirci`)"
  - "A dedicated Lima VM passing `lirci --lima-home <dir> doctor --json`"
  - "An MCP-capable coding agent (Codex, Claude Code, OpenCode, Cursor, or Antigravity)"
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

`lirci mcp` (introduced in LIRCI v0.7.0) exposes a **zero-dependency stdlib JSON-RPC 2.0 MCP server** with an explicit operator-controlled trust boundary.

## 1. Configure `lirci mcp` with operator allowlists

Keep your Lima VM home (`--lima-home`) **outside** `--allowed-root` (LIRCI enforces this and refuses paths inside `--lima-home` with `MCP_PATH_INSIDE_LIMA_HOME`). Start in read-only mode if you only want diagnostics, or opt in to diagnostic execution with `--allow-execution`:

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

If `--allow-execution` is passed without both `--allowed-repo`/`--default-repo` and `--allowed-root`, `lirci mcp` fails closed at startup (`MCP_ALLOWLIST_REQUIRED`). All host paths (`receipt`, `out`, `policy`, `candidate`, `state`) are walked segment-by-segment with `O_DIRECTORY | O_NOFOLLOW` from the matched `--allowed-root`.

> **Trust boundary reminder:** Passing `"trusted_code": true` from a model is a call-contract check, **not** independent operator confirmation. Real access control comes from the operator's server flags (`--allow-execution`, `--allowed-repo`, `--allowed-root`, `--execution-timeout`). `attest run`, `attest resume`, `attest verify`, and `publish-check` are intentionally never exposed via MCP.

## 2. Verify the connection from a real MCP client

In OpenCode, for example, configure the server in `opencode.json` and check live stdio connectivity:

```sh
opencode mcp list
# Expected:
# ● ✓ lirci connected
```

## 3. End-to-end agent workflow: both real paths

Assume your agent is iterating on a branch above `main` with a reviewed `launcher` commit.

### Step A: Plan a selective subgraph (read-only)

The agent starts by calling `lirci_compat_plan` with `jobs: ["report"]` to see which upstream `needs` and matrix cases are required without executing anything:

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

Because LIRCI binds every receipt to an exact commit SHA, **changing code and making a new commit changes `head_sha`**. Calling `lirci_compat_resume` against the old receipt would fail closed with `IDENTITY_MISMATCH`.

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

LIRCI verifies `run-1` offline, reuses eligible passing jobs (`prepare`, `check`), and executes only the remaining required jobs (`report` and any previously blocked downstream dependents). Finally, `lirci_compat_inspect` confirms `"exit_code": 0` offline.

## 4. Handoff to operator attestation

Once the diagnostic MCP loop is green, the agent can run read-only `lirci_attest_preflight` (if you also allow-list your controller directory) to check whether your policy, candidate, and VM generation are ready. The actual `lirci attest run` / `attest verify` / `publish-check` commands remain strictly in the operator's terminal.

See the complete tool table and security flags in the [MCP Server Reference](/en/docs/mcp-server).
