---
order: 5
competitor: "Earthly"
competitorCategory: "Containerized Build System (Archived)"
title: "LIRCI vs Earthly: A 2026 Local CI Alternative After Earthly's Archival"
headline: "LIRCI vs Earthly"
description: "Looking for an Earthly alternative in 2026? Compare archived Earthly (Earthfile) with LIRCI v0.7.0 on Apple Silicon: active Apache-2.0 maintenance, GitHub Actions YAML, Lima VM isolation, Attested Resume, and MCP."
keywords:
  - "earthly alternative 2026"
  - "earthly ci replacement"
  - "lirci vs earthly"
  - "earthly archived alternative mac"
  - "local containerized ci apple silicon"
tldr: "Earthly's open-source repository was archived and Earthly Cloud was sunset — making it risky for new pipelines. If you are on Apple Silicon looking for a local-first, reproducible containerized CI tool without adopting a proprietary build DSL, LIRCI v0.7.0 offers active Apache-2.0 maintenance, standard GitHub Actions YAML, managed Lima VM isolation, Attested Resume, and native MCP."
updatedAt: "2026-12-21"
readingTime: "6 min"
quickFacts:
  - axis: "Project status (2026)"
    lirci: "Active open-source project (v0.7.0, Apache-2.0)"
    competitor: "Open-source repo archived / Earthly Cloud sunset"
  - axis: "Pipeline syntax"
    lirci: "Documented GitHub Actions YAML subset"
    competitor: "Custom Earthfile DSL (Dockerfile + Makefile hybrid)"
  - axis: "Runtime isolation"
    lirci: "Managed per-project Lima Linux VM + persistent Rosetta AMD64"
    competitor: "BuildKit daemon (earthly-buildkitd) on host Docker runtime"
  - axis: "Resume & evidence"
    lirci: "Attested Resume (SHA-256 receipts, SQLite ledger, attest preflight)"
    competitor: "BuildKit layer caching (no offline policy provenance ledger)"
  - axis: "Host OS support"
    lirci: "Apple Silicon macOS only (Lima 2.3+)"
    competitor: "Previously Linux, macOS, and Windows"
  - axis: "AI agent support"
    lirci: "Built-in stdlib MCP server (lirci mcp)"
    competitor: "None"
faq:
  - q: "Why are teams looking for an Earthly alternative in 2026?"
    a: "Earthly pioneered repeatable local-equals-CI container builds with Earthfile, but the project pivoted away from Earthly Cloud and archived the open-source earthly/earthly repository. Teams maintaining CI pipelines now need actively maintained local-first alternatives."
  - q: "If I used Earthly on Linux or Windows, should I migrate to LIRCI?"
    a: "Only if your local CI runs on Apple Silicon macOS. LIRCI is currently Apple Silicon macOS only (requiring Lima 2.3+). For Linux/Windows teams migrating off Earthly, Dagger or standard Docker Buildx + BuildKit bake are stronger cross-platform replacements."
  - q: "How does LIRCI reproduce Earthly's 'works locally, works in CI' guarantee?"
    a: "Instead of running inside a custom BuildKit DSL, LIRCI runs your reviewed GitHub Actions YAML inside a dedicated ARM64 Ubuntu 24.04 Lima VM with exact Git commit snapshots, pinned OCI image digests, ephemeral PostgreSQL/Redis networks, and SHA-256 receipts."
  - q: "Does LIRCI have a paid cloud tier like Earthly Satellites?"
    a: "No. LIRCI is pure open-source Apache-2.0 software with zero hosted SaaS tier or subscription lock-in."
sources:
  - label: "earthly/earthly GitHub repository (archived status)"
    url: "https://github.com/earthly/earthly"
  - label: "LIRCI v0.7.0 Release & Architecture"
    url: "https://github.com/ArtGurianov/lirci/releases/tag/v0.7.0"
---

## What happened to Earthly — and what engineers actually miss

**Earthly** earned genuine developer love because it tackled a painful truth: debugging CI by pushing 15 `fix ci` commits to a remote server is miserable. By blending Makefile targets with Dockerfile-like BuildKit layers (`Earthfile`), Earthly let engineers reproduce builds locally with aggressive layer caching.

With Earthly Cloud sunset and the open-source `earthly/earthly` repository archived, teams evaluating local containerized CI in 2026 face a practical choice: **Dagger** (programmable SDKs on its custom Dagger Engine), **Docker Buildx Bake** (pure container builds), **nektos/act** (ad-hoc local GHA), or **LIRCI** (for Apple Silicon teams wanting managed Linux VM isolation + verifiable job-level resume).

## Side-by-Side Comparison

| Capability | LIRCI v0.7.0 | Earthly (Archived) |
| --- | --- | --- |
| **Maintenance status** | Active Apache-2.0 (`v0.7.0`) | Archived repository; Earthly Cloud discontinued |
| **Workflow language** | Standard GitHub Actions YAML subset | Custom `Earthfile` DSL |
| **Local Linux environment on Mac** | Built-in Lima ARM64 Ubuntu VM + Rosetta AMD64 (`lirci vm init`) | Required host Docker Desktop / Colima + `earthly-buildkitd` |
| **Stateful DB test matrices** | First-class ephemeral job-scoped PostgreSQL/Redis networks | `WITH DOCKER` (nested Docker inside BuildKit, notoriously heavy) |
| **Reuse & auditability** | Policy-verified Attested Resume + `attest preflight` + SQLite ledger | BuildKit layer cache only |
| **Advisory Git check publishing** | Built-in for GitHub, GitLab.com, Bitbucket Cloud | Not built-in |
| **AI agent workflow** | Native stdlib MCP server (`lirci mcp`) | None |

## Where LIRCI Improves on Earthly's Workflow for Apple Silicon

### 1. No custom DSL lock-in
One of Earthly's biggest friction points was maintaining `Earthfile` alongside `.github/workflows/*.yml`. When Earthly wound down, teams had to rewrite their `Earthfile` targets back into standard CI or Dagger. LIRCI consumes your existing reviewed GitHub Actions YAML subset directly.

### 2. Clean ephemeral PostgreSQL/Redis test services (no `WITH DOCKER` pain)
Earthly's `WITH DOCKER` directive worked for integration tests, but running nested Docker-in-BuildKit on macOS was fragile and slow. LIRCI runs a dedicated rootful Docker daemon inside a plain per-project Lima VM, spinning up isolated internal networks for digest-pinned PostgreSQL, Redis, or MongoDB containers per matrix case and tearing them down cleanly before sealing each job receipt.

### 3. Policy-verified resume + native MCP for AI agents
With `lirci attest preflight` and `lirci attest resume`, failed integration suites recover by reusing verified database shards under an explicit schema 2 policy. And with `lirci mcp`, AI coding agents can plan selective `--job` subgraphs, inspect scrubbed failure logs, and resume failed diagnostic runs directly on your Mac.

## When NOT to Choose LIRCI as an Earthly Replacement

Be realistic about host OS and build granularity:
- If your team develops on **Linux or Windows** or runs builds inside Linux CI servers, look at **Dagger** or **Docker Buildx Bake** instead — LIRCI is Apple Silicon macOS only.
- If you primarily used Earthly for **layer-cached artifact compilation across arbitrary commits** (rather than multi-job integration test suites), **Dagger** or **Bazel/Nix** will give finer-grained cross-commit caching than LIRCI's current same-identity resume model.
