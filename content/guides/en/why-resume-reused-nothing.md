---
order: 5
category: "Diagnostics & Architecture"
title: "Why `lirci resume` Reused Nothing: Preflight Diagnostics & Three Layers of CI Speed"
headline: "Why `resume` Reused Nothing (and How Preflight Explains It)"
description: "Diagnostic table of every reason LIRCI resume skips zero jobs — SHA/base changes, empty resume.inputs, TTL expiry, VM generation changes, upstream reruns, and runner_sha256 upgrades — plus how image cache, build cache, and policy-verified job reuse work together."
keywords:
  - "lirci resume reused nothing"
  - "lirci attest preflight diagnostics"
  - "empty_resume_inputs lirci"
  - "lima_generation_closed recovery"
  - "ci image cache vs build cache vs attested resume"
summary: "Use `lirci attest preflight --parent <sha256>` to diagnose why a resumed attempt would re-run jobs before spending compute — covering all 7 invalidation triggers and contrasting image cache, build cache, and policy-verified job reuse on one concrete example."
updatedAt: "2026-12-21"
readingTime: "7 min"
prerequisites:
  - "LIRCI v0.7.0 (`lirci attest preflight`)"
  - "A schema 2 attestation policy and private controller state directory"
relatedDocs:
  - label: "Attested Resume Reference"
    href: "/docs/attested-resume"
  - label: "Test Services & Resource Cache"
    href: "/docs/services-and-cache"
  - label: "Trust Model & Limits"
    href: "/docs/trust-and-limits"
---

## Never discover zero reuse 30 minutes into a run

The single worst UX failure in resumable CI is starting a resume expecting half the graph to be skipped — only to realize afterward that a missing allowlist entry, a shifted `main` branch, or a VM reboot caused every single job to execute from scratch.

In LIRCI v0.7.0, always run read-only `lirci attest preflight` first:

```sh
lirci --lima-home "$lima_home" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

`attest preflight` never writes to `intents.sqlite3`, never closes the VM recovery generation, and never consumes a RunIntent. It tells you up front which jobs are in `parent.reusable_jobs`, which are in `parent.execute_jobs`, and **exactly why** anything is blocked or warned.

## Diagnostic matrix: why `resume` reused nothing (or fewer jobs than expected)

| Root cause | What `attest preflight` reports | Appropriate action |
| --- | --- | --- |
| **`resume.inputs` is empty in policy** | `warnings: ["EMPTY_RESUME_INPUTS: ..."]`, `parent.reusable_jobs: []`, `warnings: ["PARENT_HAS_ZERO_REUSABLE_JOBS"]` | Review each job's external inputs, add pinned paths to `protected_paths` and `resume.inputs`, then run a fresh `attest run` (changing policy invalidates older seals) |
| **Some adapter-reusable jobs omitted from policy** | `warnings: ["PARTIAL_RESUME_INPUTS: ..."]`, `reuse.unconfigured_adapter_jobs: [...]` | Add the missing jobs to `policy.resume.inputs` if their inputs are deterministic and protected, or keep them omitted intentionally |
| **Candidate `head_sha` or `base_sha` moved (e.g. `main` advanced)** | Non-zero exit or `parent.status: "incompatible"` (identity/candidate mismatch) | Rebase/refresh candidate and run a fresh `attest run` — never reuse a seal across different commit identities |
| **Parent job exceeded `max_job_age_seconds`** | `parent.reusable_jobs` drops expired jobs; remaining jobs move into `parent.execute_jobs` | Expected TTL enforcement. Re-run those jobs (or raise `max_job_age_seconds` in a new policy up to 86,400 s if appropriate) |
| **VM rebooted or previous run interrupted** | `blockers: ["LIMA_GENERATION_CLOSED"]` and/or `parent.reason: "EVIDENCE_GENERATION_MISMATCH"` | On `LIMA_GENERATION_CLOSED`, recreate/requalify the VM per `TRUST.md`. After a clean VM reboot, a new generation starts — run a fresh `attest run` to establish a new baseline |
| **Upstream dependency had to re-execute** | Downstream jobs appear in `parent.execute_jobs` even if listed in `resume.inputs` | Expected by design: if job `A` runs fresh (or is omitted from `resume.inputs`), every job depending on `A` must also run fresh |
| **LIRCI upgraded (e.g. `v0.6.0` → `v0.7.0`) or VM config changed** | `POLICY_RUNNER_MISMATCH` or `blockers: ["POLICY_BACKEND_MISMATCH"]` | Verify the new `runner_sha256` / `backend_sha256`, update the trusted policy, and establish a fresh baseline with `attest run` (do not edit old receipts) |

## Three separate layers of CI speed (and what each one actually saves)

Engineers often lump image caching, build caching, and job reuse into one bucket. On a real Apple Silicon pipeline — say a Node/Python backend with 4 PostgreSQL shards and an AMD64 Docker build — all three mechanisms save completely different parts of wall-clock time:

| Mechanism | LIRCI / Tool Layer | What it saves | Works across new commits? | Carries offline policy provenance? |
| --- | --- | --- | --- | --- |
| **1. Pinned image & toolchain cache** | `lirci cache warm` (`lirci.resources.yml`) | Eliminates multi-gigabyte OCI image and Playwright browser downloads | Yes | Digests pinned in `lirci.resources.yml` and adapter |
| **2. Build & dependency cache** | VM-local `adapter.cache` (pnpm/pip/BuildKit layers) | Speeds up `npm ci`, `pip install`, and unchanged Dockerfile layers inside a running job | Yes (best-effort) | No — mutable acceleration cache only |
| **3. Policy-verified job reuse** | `lirci attest resume` (schema 2 SQLite ledger) | Skips starting containers and running entire verified jobs (`pg-tests--01`, `pg-tests--02`, `pg-tests--04`) | Same compatible commit identity | **Yes** — SHA-256 receipt, policy digest, input allowlist, VM generation, and TTL |

### How they combine on one workflow

1. **Before commit 1:** `lirci cache warm` preloads your digest-pinned worker image, PostgreSQL image, and Playwright browsers into the project's Lima VM once.
2. **During active coding (commits 1 → 2 → 3):** `lirci compat run --job api-tests` uses the preloaded images and VM-local package cache to test only the affected job group in seconds, without `git push`.
3. **During full pre-merge qualification on commit 3:** shard 3 hits a transient failure while shards 1, 2, and 4 pass. `lirci attest preflight --parent <sha>` confirms 3 shards are reusable, and `lirci attest resume --parent <sha>` skips those 3 PostgreSQL clusters completely, retries shard 3 in a fresh database container, runs the downstream `package` job, and seals an `eligible` offline decision.

Using each layer for what it is actually good at keeps local CI fast **without** sacrificing isolation or auditability.
