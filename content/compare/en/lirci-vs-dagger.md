---
order: 4
competitor: "Dagger"
competitorCategory: "Programmable Container Build Engine"
title: "LIRCI vs Dagger: Existing GitHub Actions YAML & Attested Resume vs Programmable SDKs (2026)"
headline: "LIRCI vs Dagger"
description: "Compare LIRCI v0.7.0 and Dagger for local CI and AI-assisted development: reusing GitHub Actions YAML vs Go/TypeScript/Python SDKs, Dagger Engine caching vs policy-verified Attested Resume, and Lima VM isolation."
keywords:
  - "dagger ci alternative"
  - "lirci vs dagger"
  - "dagger vs github actions yaml locally"
  - "dagger cache vs attested resume"
  - "local ci without rewriting pipelines"
tldr: "Choose Dagger if you want fine-grained DAG operation caching, cross-platform (Linux/macOS/Windows) pipelines written in Go/TypeScript/Python, and a mature module ecosystem. Choose LIRCI on Apple Silicon if you want to keep existing GitHub Actions YAML without an SDK rewrite, run inside a managed per-project Lima VM, and verify reused jobs offline with Attested Resume."
updatedAt: "2026-12-21"
readingTime: "7 min"
quickFacts:
  - axis: "Pipeline definition"
    lirci: "Existing GitHub Actions YAML subset + optional lirci.yml manifest"
    competitor: "Programmable SDKs (Go, TypeScript, Python, PHP, Java) & Dagger Modules"
  - axis: "Caching vs. Resume"
    lirci: "Policy-verified Attested Resume (SQLite provenance + offline verifier)"
    competitor: "Fine-grained Dagger Engine operation & layer caching (local + Dagger Cloud)"
  - axis: "Runtime isolation"
    lirci: "Built-in per-project plain Lima VM (no host mounts, hostLoopback: false)"
    competitor: "Custom Dagger Engine (v0.21+) running on your host container runtime"
  - axis: "Host OS support"
    lirci: "Apple Silicon macOS only (Lima 2.3+)"
    competitor: "macOS, Linux, and Windows"
  - axis: "Provider publishing"
    lirci: "Built-in Advisory publish to GitHub, GitLab.com, and Bitbucket Cloud"
    competitor: "External CI integration (runs inside GitHub Actions, GitLab CI, etc.)"
  - axis: "AI agent interface"
    lirci: "Built-in stdlib MCP server (lirci mcp) with fail-closed allowlists"
    competitor: "Dagger Agentic SDK & CLI workflows"
faq:
  - q: "Why does LIRCI use GitHub Actions YAML instead of a programmable SDK like Dagger?"
    a: "Rewriting multi-service CI pipelines into a custom SDK takes significant migration effort and creates a second pipeline format to maintain. LIRCI lets teams keep their reviewed GitHub Actions YAML (within a documented, fail-closed subset) and execute it locally inside a dedicated Lima VM with verifiable receipts."
  - q: "Does Dagger have stronger caching granularity than LIRCI?"
    a: "Yes. Dagger runs on its own Dagger Engine (replacing BuildKit as of v0.21) and caches individual filesystem operations, layers, and function calls across arbitrary commits. LIRCI operates at the job level within a compatible commit identity — but adds something operation caching does not provide out of the box: offline policy-verified provenance proving exact commit SHA, policy digest, input allowlists, and VM generation for every reused job."
  - q: "Can LIRCI and Dagger be compared on ecosystem maturity?"
    a: "Dagger has a much larger community, cross-platform support (Linux/Windows/macOS), and reusable modules. LIRCI is intentionally narrower and smaller: zero third-party runtime dependencies beyond PyYAML, designed specifically for Apple Silicon local CI with verifiable job provenance."
  - q: "Do I need Dagger Cloud or a SaaS account to use LIRCI?"
    a: "No. LIRCI is 100% Apache-2.0 with no cloud SaaS dependency, no telemetry, and no hosted cache tier."
sources:
  - label: "Dagger official documentation"
    url: "https://docs.dagger.io/"
  - label: "Dagger GitHub repository"
    url: "https://github.com/dagger/dagger"
  - label: "Dagger v0.21 (Theseus) custom engine changelog"
    url: "https://dagger.io/changelog/theseus/"
  - label: "LIRCI Attested Resume & Provenance Specification"
    url: "https://github.com/ArtGurianov/lirci/blob/v0.7.0/docs/ATTESTED-RESUME.md"
---

## Two philosophies of local-first CI

Both **Dagger** and **LIRCI** reject the idea that your CI pipeline should be locked inside a cloud CI vendor's servers. Both let you run Linux containerized pipelines locally without pushing commits.

From that shared premise, they take very different architectural paths:

- **Dagger** replaces CI YAML with programmable container pipelines written in Go, TypeScript, or Python, executing every operation as a content-addressed DAG inside its custom Dagger Engine (v0.21+).
- **LIRCI** keeps a documented subset of **existing GitHub Actions YAML**, wraps execution in a hardened per-project **Lima Linux VM** on Apple Silicon, and adds an **offline policy-verified Attested Resume** ledger plus a fail-closed **MCP server**.

## Technical Comparison

| Dimension | LIRCI v0.7.0 | Dagger |
| --- | --- | --- |
| **Authoring format** | Existing GitHub Actions YAML subset (`workflow.yml` + `lirci.yml`) | Dagger SDK (Go, TypeScript, Python, etc.) + `dagger.json` |
| **Caching / reuse model** | Job-level Attested Resume on compatible commit identity with offline policy verification | Fine-grained Dagger Engine step/layer caching across commits |
| **Provenance & policy gate** | Built-in schema 2 SQLite ledger, `attest preflight`, `attest verify` | No built-in offline merge-policy receipt verifier |
| **VM isolation on macOS** | Built-in managed Lima VM per project (`vm init`, `hostLoopback: false`) | Uses your existing Docker / Podman / OrbStack / Lima runtime |
| **Cross-platform hosts** | Apple Silicon macOS only | Linux, macOS, and Windows |
| **Advisory Git publishing** | Built-in (`lirci publish-check` for GitHub, GitLab.com, Bitbucket) | External CI wrapper |
| **Agent integration** | Stdlib `lirci mcp` (read-only default, `--allow-execution` + allowlists) | Dagger LLM / agentic modules & CLI |

## Where Dagger Clearly Beats LIRCI

If your requirements include any of the following, Dagger is the stronger tool today:

1. **Cross-commit incremental caching:** Dagger Engine caches individual operations and layers even when unrelated source files change between commits. Today LIRCI's Attested Resume validates reuse within a compatible commit identity (safe cross-commit reuse is a future research track).
2. **Linux and Windows developer machines:** Dagger runs natively on Linux CI servers and developer workstations across all major operating systems. LIRCI targets Apple Silicon macOS specifically.
3. **Reusable pipeline modules in real programming languages:** If your team actively dislikes YAML and wants typed functions, unit-tested CI logic, and a mature open-source module ecosystem, Dagger excels.

## Where LIRCI Wins

### 1. Zero SDK rewrite for existing GitHub Actions workflows
With LIRCI, you do not rewrite your PostgreSQL test shards, Playwright suites, or Docker builds into a Go/TypeScript SDK. You keep your reviewed GitHub Actions YAML, add a small project adapter (`scripts/ci-local/lirci.json`) and optional `lirci.yml` manifest, and run full or selective `--job` subgraphs immediately.

### 2. Policy-verified provenance, not just a warm cache
Operation caching answers *"has this input hash been computed before?"* LIRCI Attested Resume answers a stricter audit question: *"can we prove offline that this sealed job result matches the exact candidate SHA, base SHA, policy digest, normalized plan, runtime fingerprint, VM recovery generation, input allowlist, and TTL?"*

That distinction matters when you want local CI results to carry structured, verifiable evidence before publishing Advisory checks to GitHub, GitLab.com, or Bitbucket Cloud.

### 3. Batteries-included VM isolation + `lirci mcp`
LIRCI manages the hardened Lima VM lifecycle itself (`lirci vm init --profile rosetta --verify-gpg --gpg-fingerprint ... --start`) and ships a read-only-by-default MCP server so Codex, Claude Code, or OpenCode can diagnose failures and resume jobs without gaining arbitrary shell or attestation-mutation authority.

## Bottom Line

Choose **Dagger** for cross-platform programmable pipelines and step-level cross-commit caching. Choose **LIRCI** on Apple Silicon when you want to keep GitHub Actions YAML, isolate each project inside its own hardened Lima VM, verify job reuse offline with Attested Resume, and connect AI coding agents through a bounded MCP server.
