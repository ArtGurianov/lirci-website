---
order: 1
category: "Attested Resume"
title: "How to Resume PostgreSQL CI After One Shard Fails Without Re-Running Passing Shards"
headline: "Resume PostgreSQL CI After One Shard Fails"
description: "Walkthrough of a synthetic 4-shard PostgreSQL workflow plus a downstream packaging job on LIRCI v0.7.0: controlled failure, read-only attest preflight, 3 reused shards, 1 fresh PostgreSQL retry, and verified packaging on the exact same SHA."
keywords:
  - "resume failed postgresql ci shards"
  - "attested resume ci"
  - "lirci attest preflight"
  - "rerun failed database shard without repeating passing tests"
  - "local postgresql matrix ci apple silicon"
summary: "Run a 4-shard PostgreSQL matrix plus a dependent packaging job on LIRCI v0.7.0, inject a controlled failure in shard 3, forecast reuse with read-only attest preflight, and recover on the same commit SHA by reusing 3 sealed shards while executing shard 3 in a fresh PostgreSQL container and running the previously blocked packaging job."
updatedAt: "2026-12-21"
readingTime: "8 min"
prerequisites:
  - "Apple Silicon Mac with LIRCI v0.7.0 installed via Homebrew"
  - "Dedicated Lima VM initialized and passing `lirci doctor --json`"
  - "Private operator control directory (`mode 0700`) outside the candidate checkout"
relatedDocs:
  - label: "Attested Resume Reference"
    href: "/docs/attested-resume"
  - label: "Test Services & Resource Cache"
    href: "/docs/services-and-cache"
  - label: "Trust Model & Limits"
    href: "/docs/trust-and-limits"
---

## Why sharded PostgreSQL suites hurt the most on a single failure

When a backend suite splits 160 integration test files across four PostgreSQL shards and feeds a downstream `package` job, a single transient timeout or flaky lock in shard 3 normally forces two bad choices:

- **Re-run everything from scratch:** spend another 15–30 minutes re-executing three PostgreSQL clusters that already passed on the exact same commit.
- **Manually re-run one shard locally:** skip formal verification and lose a unified, commit-bound receipt proving all four shards and packaging passed together.

LIRCI's **Attested Resume (schema 2)** solves this by binding every passing job to an operator-owned SQLite provenance ledger and verifying policy, inputs, runtime, and VM generation before reusing results on the same commit SHA.

## 1. Synthetic 4-shard PostgreSQL workflow + dependent packaging job

Below is a minimal, self-contained workflow with four digest-pinned PostgreSQL shards (`shard: [1, 2, 3, 4]`) and a downstream `package` job (`needs: [pg-tests]`). Each shard gets its own ephemeral internal guest Docker network and disposable PostgreSQL container — zero shared database state and zero published host ports.

```yaml
name: Synthetic PostgreSQL Shards + Package
on: pull_request
jobs:
  pg-tests:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: ["1", "2", "3", "4"]
    services:
      postgres:
        image: postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811
        env:
          POSTGRES_HOST_AUTH_METHOD: trust
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd="pg_isready -h 127.0.0.1 -U postgres"
          --health-interval=2s
          --health-timeout=2s
          --health-retries=30
    steps:
      - name: Run shard suite
        run: bash scripts/ci/run-pg-shard.sh "${{ matrix.shard }}" 4

  package:
    runs-on: ubuntu-latest
    needs: [pg-tests]
    steps:
      - name: Build verified release archive
        run: bash scripts/ci/package-artifact.sh
```

Inside `scripts/ci/run-pg-shard.sh`, deterministic file partitioning ensures every test file runs in exactly one shard with zero overlap and zero gaps:

```sh
#!/usr/bin/env bash
set -euo pipefail
shard="$1"
total="$2"

# Deterministic sorted partition across 4 shards (no duplicates, no gaps)
mapfile -t all_files < <(find tests/pg -name '*.test.sql' | LC_ALL=C sort)
shard_files=()
for i in "${!all_files[@]}"; do
  if (( (i % total) + 1 == shard )); then
    shard_files+=("${all_files[$i]}")
  fi
done

printf 'shard=%s files=%s total=%s\n' "$shard" "${#shard_files[@]}" "${#all_files[@]}"
for f in "${shard_files[@]}"; do
  psql -h 127.0.0.1 -U postgres -d app_test -v ON_ERROR_STOP=1 -f "$f"
done
```

## 2. Declare explicit reuse inputs in the schema 2 policy

LIRCI never guesses which jobs are safe to reuse. Your adapter (`scripts/ci-local/lirci.json`) lists candidate reusable groups (`"reuse": ["pg-tests"]`), and your private schema 2 policy explicitly binds each expanded shard to its reviewed `protected_paths`:

```json
{
  "schema": 2,
  "required_jobs": [
    "pg-tests--1",
    "pg-tests--2",
    "pg-tests--3",
    "pg-tests--4",
    "package"
  ],
  "resume": {
    "max_depth": 3,
    "max_bytes": 16777216,
    "max_job_age_seconds": 3600,
    "inputs": {
      "pg-tests--1": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"],
      "pg-tests--2": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"],
      "pg-tests--3": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"],
      "pg-tests--4": [".github/workflows/ci.yml", "scripts/ci/run-pg-shard.sh"]
    }
  }
}
```

Notice that `package` is intentionally omitted from `resume.inputs` — even if it had run previously, we want packaging to execute fresh once all four shards pass.

## 3. Initial attempt: shard 3 fails, shards 1, 2, 4 pass, `package` stays blocked

Suppose shard 3 hits a controlled failure (exit `42`) while shards 1, 2, and 4 pass. Because `fail-fast: false` is set, the other three shards finish cleanly and LIRCI seals a complete failure receipt (exit `1`):

```sh
lirci --lima-home "$lima_home" attest run \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --trusted-code --parallel 2 > "$control/attempt1.json" || true

parent_sha=$(jq -er .receipt_sha256 "$control/attempt1.json")
```

At this point:
- `pg-tests--1`, `pg-tests--2`, `pg-tests--4`: **`pass`** (each with its own content-addressed log digest and completion timestamp sealed in `intents.sqlite3`).
- `pg-tests--3`: **`fail`** (exit `42`).
- `package`: **`blocked`** (never started because `needs: [pg-tests]` was not satisfied).
- Every ephemeral PostgreSQL container and internal Docker network was torn down before sealing.

## 4. Run read-only `attest preflight` before resuming

Before committing to a resumed attempt, run `lirci attest preflight --parent "$parent_sha"`. Preflight is **advisory only** (`"advisory_only": true`): it opens `intents.sqlite3` read-only with `PRAGMA query_only = ON`, never creates `-wal`/`-shm` files, never writes rows, and never consumes authorization.

```sh
lirci --lima-home "$lima_home" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Example preflight output:

```json
{
  "schema": 2,
  "advisory_only": true,
  "ready": true,
  "blockers": [],
  "warnings": [],
  "reuse": {
    "configured_jobs": ["pg-tests--1", "pg-tests--2", "pg-tests--3", "pg-tests--4"],
    "adapter_reusable_jobs": ["pg-tests--1", "pg-tests--2", "pg-tests--3", "pg-tests--4"],
    "unconfigured_adapter_jobs": []
  },
  "parent": {
    "requested": "<parent_sha>",
    "status": "compatible",
    "reason": null,
    "reusable_jobs": ["pg-tests--1", "pg-tests--2", "pg-tests--4"],
    "execute_jobs": ["pg-tests--3", "package"]
  }
}
```

You see **before running a single container** that 3 shards will be reused and exactly 2 jobs (`pg-tests--3` and the previously blocked `package`) will execute.

## 5. Resume on the exact same SHA and verify the sealed decision

After clearing the transient fault (without changing the commit SHA or rebooting the VM), execute `attest resume --parent "$parent_sha"` and verify the new request:

```sh
lirci --lima-home "$lima_home" attest resume \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha" \
  --trusted-code --parallel 2 > "$control/attempt2.json"

req_id=$(jq -er .request_id "$control/attempt2.json")

lirci --lima-home "$lima_home" attest verify \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --request "$req_id"
```

What happens inside `attempt2.json` and `attest verify`:

```json
{
  "schema": 2,
  "decision": "eligible",
  "failed_jobs": [],
  "provenance": {
    "mode": "resume",
    "parent_receipt_sha256": "<parent_sha>",
    "reused": ["pg-tests--1", "pg-tests--2", "pg-tests--4"],
    "executed": ["pg-tests--3", "package"]
  }
}
```

- **Fresh PostgreSQL on retry:** `pg-tests--3` does **not** touch any leftover container or data directory from attempt 1 — LIRCI spins up a brand-new internal Docker network and fresh PostgreSQL container for shard 3, runs all files assigned to shard 3, and removes the database container before sealing.
- **Blocked downstream runs cleanly:** Because `package` depends on all four shards and was previously `blocked`, it executes fresh once `pg-tests--3` passes and seals the final archive.
- **Exact parity:** `provenance.reused` and `provenance.executed` match the `attest preflight` forecast 1:1.

> **Important boundary:** Attested Resume operates on a **compatible commit SHA and execution identity**. If fixing shard 3 required editing application or test code and creating a new commit SHA, start a fresh `attest run` (or run a fast diagnostic `lirci compat run --job pg-tests` first while iterating).
