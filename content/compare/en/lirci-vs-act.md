---
order: 1
competitor: "nektos/act"
competitorCategory: "Local GitHub Actions Runner"
title: "LIRCI vs nektos/act: Local GitHub Actions on Apple Silicon (2026)"
headline: "LIRCI vs nektos/act"
description: "Detailed engineering comparison of LIRCI v0.7.0 and nektos/act for running GitHub Actions locally on Apple Silicon: Lima VM isolation, Attested Resume vs --reuse, Rosetta AMD64, and MCP agent workflows."
keywords:
  - "nektos act alternative"
  - "lirci vs act"
  - "run github actions locally mac apple silicon"
  - "act reuse container vs attested resume"
  - "local github actions lima vm"
tldr: "Choose nektos/act if you need cross-platform (Linux/Windows/macOS) quick ad-hoc testing of broad GitHub Actions YAML on Docker Desktop. Choose LIRCI on Apple Silicon if you want a managed per-project Lima Linux VM (without host project mounts), policy-verified Attested Resume across database matrices, and a native MCP server for AI coding agents."
updatedAt: "2026-12-21"
readingTime: "7 min"
quickFacts:
  - axis: "Primary runtime"
    lirci: "Managed per-project Lima ARM64 Ubuntu VM (hostLoopback: false)"
    competitor: "Host Docker daemon (Docker Desktop / Colima / OrbStack)"
  - axis: "Host OS support"
    lirci: "Apple Silicon macOS only (Lima 2.3+)"
    competitor: "macOS, Linux, and Windows"
  - axis: "Job reuse & resume"
    lirci: "Policy-verified Attested Resume (SHA-256 receipts + SQLite ledger)"
    competitor: "Mutable container reuse (--reuse) without offline provenance"
  - axis: "GitHub Actions YAML"
    lirci: "Bounded subset (unsupported syntax refused explicitly)"
    competitor: "Broad subset with community actions & custom runner images"
  - axis: "AI coding agent integration"
    lirci: "Built-in stdlib MCP server (lirci mcp) with fail-closed allowlists"
    competitor: "CLI only (no built-in MCP server)"
  - axis: "AMD64 on Apple Silicon"
    lirci: "Persistent read-only Rosetta binfmt (/etc/binfmt.d/rosetta.conf)"
    competitor: "Relies on host Docker engine emulation settings"
faq:
  - q: "Is LIRCI a drop-in replacement for nektos/act?"
    a: "No. nektos/act aims for broad GitHub Actions compatibility across Linux, Windows, and macOS using your existing Docker daemon. LIRCI intentionally supports a bounded workflow subset on Apple Silicon inside a dedicated per-project Lima VM, trading breadth for verifiable SHA-256 receipts, policy-checked Attested Resume, and native MCP agent workflows."
  - q: "How is LIRCI Attested Resume different from act --reuse?"
    a: "act --reuse keeps the underlying Docker container mutable between invocations so dependencies stay on disk, which is convenient for fast local loops but gives no guarantee of clean state or exact commit identity. LIRCI Attested Resume verifies exact commit SHA, base SHA, workflow digest, normalized plan digest, runner digest, backend fingerprint, VM recovery generation, input allowlists, and max job age before reusing a sealed passing job — and always runs failed or downstream jobs in fresh ephemeral environments."
  - q: "Does LIRCI require Docker Desktop like nektos/act often does on macOS?"
    a: "No. LIRCI provisions and verifies its own plain-mode ARM64 Ubuntu 24.04 Lima VM with rootful Docker inside the guest, disabled host loopback (hostLoopback: false), and no project or home-directory mounts. You do not need a Docker Desktop license."
  - q: "Can AI agents like Codex, Claude Code, or OpenCode control LIRCI directly?"
    a: "Yes. Starting in v0.7.0, LIRCI ships a zero-dependency stdlib MCP server (lirci mcp) that is read-only and fail-closed by default, letting agents inspect plans, read secret-scrubbed failure logs, run read-only attest preflight, and (when opted in with --allow-execution and operator allowlists) execute selective --job runs and resume."
sources:
  - label: "nektos/act GitHub repository & documentation"
    url: "https://github.com/nektos/act"
  - label: "nektos/act user guide"
    url: "https://nektosact.com/"
  - label: "LIRCI Trust Model & Limits"
    url: "https://github.com/ArtGurianov/lirci/blob/v0.7.0/docs/TRUST.md"
  - label: "LIRCI MCP Server Reference"
    url: "https://github.com/ArtGurianov/lirci/blob/v0.7.0/docs/MCP.md"
---

## Why engineers compare LIRCI and nektos/act

If you search for how to run GitHub Actions locally on macOS, **nektos/act** is usually the first tool you try. It reads `.github/workflows/*.yml`, maps jobs onto local Docker containers, and lets you iterate without pushing commits to GitHub.

When your workflows grow from quick lint scripts into multi-shard PostgreSQL integration suites, `linux/amd64` Docker builds, and frequent AI-agent test loops, two friction points show up quickly with container-only local runners:

1. **Host Docker coupling:** On macOS, `act` depends on whatever Docker runtime you already maintain (Docker Desktop, Colima, OrbStack), typically bind-mounting your working tree directly into job containers.
2. **Mutable state instead of verifiable resume:** `act --reuse` speeds up retries by keeping mutable containers alive, but it cannot prove which commit SHA, policy, or dependency outputs produced a passing result.

**LIRCI** approaches the same local CI problem from a different architectural baseline: a managed per-project Lima Linux VM, exact Git-commit snapshots, content-addressed SHA-256 receipts, policy-verified Attested Resume, and a built-in MCP server (`lirci mcp`).

## Architecture: Host Docker vs. Managed Per-Project Lima VM

| Dimension | LIRCI v0.7.0 | nektos/act |
| --- | --- | --- |
| **Execution boundary** | Dedicated plain-mode Lima ARM64 Ubuntu VM per project (`--lima-home`) | Local Docker containers on the host Docker daemon |
| **Source delivery** | Exact Git commit snapshot/bundle (uncommitted working tree ignored) | Bind-mounted working directory (or `--bind=false` copy) |
| **Host filesystem exposure** | No project or home mounts; `networkOpts.hostLoopback: false` | Depends on host Docker engine & mount flags |
| **Test services (PostgreSQL/Redis)** | Ephemeral job-scoped internal guest Docker networks, torn down before sealing | Service containers on host Docker (manual cleanup on edge failures) |
| **AMD64 builds on Apple Silicon** | Built-in persistent Rosetta binfmt profile (`/etc/binfmt.d/rosetta.conf`) | Depends on host Docker QEMU/Rosetta configuration |
| **Onboarding** | `lirci vm init --profile rosetta --verify-gpg ... --start` | `brew install act` + existing Docker runtime |

**Where nektos/act wins on ergonomics:** Getting your first `act` job running takes seconds if you already have Docker Desktop running, and `act` works on Linux and Windows as well as macOS.

**Where LIRCI wins on repeatability:** Every LIRCI run executes against a committed Git SHA inside an isolated project VM with no host loopback access and no Docker Desktop dependency. Passing `--lima-home /abs/private/path` keeps separate VMs, locks, and guest Docker daemons for each repository.

## Job Reuse: `act --reuse` vs. LIRCI Attested Resume

Both tools help you avoid repeating work after a failure, but they make fundamentally different guarantees:

- **`act --reuse`** preserves containers on disk between invocations so packages and build caches survive. If a previous run left stray database rows, temp files, or modified environment state behind, the next run inherits that drift silently.
- **LIRCI Attested Resume (schema 2)** stores sealed job receipts and content-addressed logs in an operator-owned SQLite ledger. Before skipping a previously passing job on `lirci attest resume --parent <sha256>`, LIRCI verifies:
  1. Exact candidate `head_sha` and `base_sha`
  2. Policy SHA-256 and `resume.inputs` allowlist bound to `protected_paths`
  3. Normalized workflow `plan_sha256` and `runner_sha256`
  4. Verified VM `backend_sha256` and active VM recovery generation
  5. Upstream dependency provenance and `max_job_age_seconds`

Before committing to a long resumed run, `lirci attest preflight --parent <sha256>` forecasts the exact `reusable_jobs` and `execute_jobs` in read-only mode without writing to SQLite or consuming authorization:

```sh
lirci --lima-home "$lima_home" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Failed jobs and any downstream dependents always run fresh in new ephemeral containers. In practice, that lets LIRCI reuse passing PostgreSQL shards (52%–80% of jobs in measured scenarios) without carrying over mutable container state.

## AI Coding Agent Loops: Built-In MCP Server

When an AI coding agent (Codex, Claude Code, OpenCode, or Cursor) runs tests via raw shell commands, it often dumps tens of kilobytes of noisy output into context or re-runs an entire pipeline to debug one failing shard.

LIRCI v0.7.0 includes a zero-dependency stdlib MCP server (`lirci mcp`):

- **Read-only and fail-closed by default:** Agents can call `lirci_doctor`, `lirci_config_show`, `lirci_compat_plan` (including selective `--job` subgraphs), `lirci_compat_inspect`, `lirci_job_log` (bounded, best-effort secret-scrubbed log tails), and advisory `lirci_attest_preflight`.
- **Operator-controlled execution opt-in:** Diagnostic `lirci_compat_run` and `lirci_compat_resume` require starting the server with `--allow-execution`, `--allowed-repo`/`--default-repo`, and `--allowed-root`.
- **Clear trust boundary:** Attestation mutation (`attest run/resume/verify`) and status publishing (`publish-check`) are never exposed via MCP.

`nektos/act` has no built-in MCP server; agents invoke it as an unconstrained shell command.

## Honest Trade-Offs and Limitations

Neither tool is strictly superior across every environment:

- **Choose nektos/act** if your team uses Linux or Windows laptops, relies on a wide catalog of third-party GitHub Marketplace actions, or wants zero-VM ad-hoc workflow debugging on top of Docker Desktop.
- **Choose LIRCI** if you build on Apple Silicon macOS, run heavy database or AMD64 container suites on private repositories, want verifiable job-level resume instead of mutable container reuse, or want your AI coding agents to plan, diagnose, and resume CI safely through MCP.
- **Remember LIRCI's boundaries:** LIRCI is Apple Silicon only, requires trusted code (`--trusted-code`, never untrusted public fork PRs), supports a bounded GitHub Actions YAML subset (refusing unsupported syntax explicitly), and keeps required merge-gate enforcement experimental.
