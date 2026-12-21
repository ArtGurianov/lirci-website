---
order: 1
category: "Attested Resume"
title: "How to Resume PostgreSQL CI After One Shard Fails Without Re-Running Passing Shards"
headline: "Resume PostgreSQL CI After One Shard Fails"
description: "Complete runnable synthetic 4-shard PostgreSQL workflow plus a downstream packaging job on LIRCI v0.7.0: valid compat adapter, schema 2 policy generator, controlled failure, read-only attest preflight, 3 reused shards, 1 fresh PostgreSQL retry, and verified packaging on the exact same SHA."
keywords:
  - "resume failed postgresql ci shards"
  - "attested resume ci"
  - "lirci attest preflight"
  - "rerun failed database shard without repeating passing tests"
  - "local postgresql matrix ci apple silicon"
summary: "Build a self-contained 4-shard PostgreSQL matrix (`pg-tests--01`..`pg-tests--04`) plus a dependent `package` job on LIRCI v0.7.0, generate a valid schema 2 policy, inject a controlled failure in shard 03, verify reuse with read-only `attest preflight`, and recover on the exact same SHA by reusing 3 sealed shards while retrying shard 03 in a fresh PostgreSQL container and executing `package`."
updatedAt: "2026-12-21"
readingTime: "9 min"
prerequisites:
  - "Apple Silicon Mac with LIRCI v0.7.0 installed via Homebrew (`brew install artgurianov/tap/lirci`)"
  - "Dedicated Lima VM initialized and passing `lirci doctor --json`, with your worker and `postgres` images preloaded"
  - "Private operator control directory (`mode 0700`) outside the candidate checkout, plus `jq`"
relatedDocs:
  - label: "Attested Resume Reference"
    href: "/docs/attested-resume"
  - label: "Test Services & Resource Cache"
    href: "/docs/services-and-cache"
  - label: "Trust Model & Limits"
    href: "/docs/trust-and-limits"
---

## Why sharded PostgreSQL suites hurt the most on a single failure

When a backend suite splits integration test files across four PostgreSQL shards and feeds a downstream `package` job, a single transient timeout or flaky lock in shard `03` normally forces two bad choices:

- **Re-run everything from scratch:** spend another 15–30 minutes re-executing three PostgreSQL clusters that already passed on the exact same commit.
- **Manually re-run one shard locally:** skip formal verification and lose a unified, commit-bound receipt proving all four shards and packaging passed together.

LIRCI's **Attested Resume (schema 2)** solves this by binding every passing job to an operator-owned SQLite provenance ledger and verifying policy, inputs, runtime, and VM generation before reusing results on the exact same commit SHA.

## 1. Create the runnable 4-shard PostgreSQL synthetic fixture

Everything below is self-contained and verified against LIRCI v0.7.0 (`lirci compat plan` and `lirci attest preflight`). Note two syntax requirements enforced fail-closed by LIRCI's compiler:

- In `services.postgres.options`, pass space-separated Docker flags (`--health-cmd "..." --health-interval 2s`), **not** `=`-joined flags.
- Expanding `matrix.shard: ["01", "02", "03", "04"]` produces exact job IDs `pg-tests--01`, `pg-tests--02`, `pg-tests--03`, and `pg-tests--04` (plus `package`).

First, create `.github/workflows/ci.yml`:

```yaml
name: Synthetic PostgreSQL Shards + Package
on:
  pull_request: {}
jobs:
  pg-tests:
    runs-on: ubuntu-latest
    strategy:
      fail-fast: false
      matrix:
        shard: ["01", "02", "03", "04"]
    services:
      postgres:
        image: postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811
        env:
          POSTGRES_HOST_AUTH_METHOD: trust
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -h 127.0.0.1 -U postgres"
          --health-interval 2s
          --health-timeout 2s
          --health-retries 30
    steps:
      - uses: actions/checkout@v4
      - name: Run shard suite
        run: bash scripts/ci/run-pg-shard.sh "${{ matrix.shard }}" 4

  package:
    runs-on: ubuntu-latest
    needs: [pg-tests]
    steps:
      - uses: actions/checkout@v4
      - name: Build verified release archive
        run: bash scripts/ci/package-artifact.sh
```

Next, add the shard runner (`scripts/ci/run-pg-shard.sh`), packaging script (`scripts/ci/package-artifact.sh`), and 8 synthetic SQL test files (`tests/pg/01-check.test.sql` .. `08-check.test.sql`). Deterministic sorted partitioning ensures every SQL file runs in exactly one shard with zero overlap and zero gaps:

```sh
mkdir -p .github/workflows scripts/ci scripts/ci-local tests/pg

cat > scripts/ci/run-pg-shard.sh <<'SH'
#!/usr/bin/env bash
set -euo pipefail
shard="$1"
total="$2"

# Controlled failure hook for demonstrating Attested Resume on shard 03
if [[ "$shard" == "03" && -f /var/lib/lirci-pg-demo/fail-shard-03 ]]; then
  echo "Controlled failure triggered on shard 03" >&2
  exit 42
fi

mapfile -t all_files < <(find tests/pg -name '*.test.sql' | LC_ALL=C sort)
shard_files=()
for i in "${!all_files[@]}"; do
  if (( (i % total) + 1 == 10#$shard )); then
    shard_files+=("${all_files[$i]}")
  fi
done

printf 'shard=%s files=%s total=%s\n' "$shard" "${#shard_files[@]}" "${#all_files[@]}"
for f in "${shard_files[@]}"; do
  psql -h 127.0.0.1 -U postgres -d app_test -v ON_ERROR_STOP=1 -f "$f"
done
SH
chmod +x scripts/ci/run-pg-shard.sh

cat > scripts/ci/package-artifact.sh <<'SH'
#!/usr/bin/env bash
set -euo pipefail
mkdir -p dist
printf 'verified-pg-demo-bundle\n' > dist/release.txt
sha256sum dist/release.txt
SH
chmod +x scripts/ci/package-artifact.sh

for n in 01 02 03 04 05 06 07 08; do
  printf 'SELECT %d AS ok;\n' "$((10#$n))" > "tests/pg/${n}-check.test.sql"
done
```

Now add the reviewed project adapter (`scripts/ci-local/lirci.json`). Replace the placeholder `sha256:...` image IDs with the exact worker image (containing `bash`, `git`, `python3` with PyYAML, `socat`, and `psql`) and preloaded PostgreSQL image digest from your Lima VM:

```json
{
  "schema": 1,
  "workflow": ".github/workflows/ci.yml",
  "tools": {},
  "worker_image": "sha256:1111111111111111111111111111111111111111111111111111111111111111",
  "service_images": {
    "postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811": "sha256:2222222222222222222222222222222222222222222222222222222222222222"
  },
  "resource_label": "ci.local-owner",
  "repository": "example/pg-demo",
  "guest_docker": false,
  "cache": "",
  "reuse": ["pg-tests"]
}
```

Commit the reviewed launcher baseline and create a candidate commit on top:

```sh
git init -b main
git add .github scripts tests
git commit -m "chore: reviewed PostgreSQL shard workflow and adapter"
base=$(git rev-parse HEAD)

printf '# pg-demo candidate\n' > README.md
git add README.md
git commit -m "docs: candidate commit"
head=$(git rev-parse HEAD)
```

## 2. Generate a complete, valid schema 2 `policy.json` and `candidate.json`

LIRCI's policy validator is strict (`POLICY_SCHEMA`): a schema 2 policy must declare `repository`, `workflow`, `compat`, `execution`, `required_jobs`, `protected_paths`, `max_age_seconds`, and `resume`. Every path listed in `resume.inputs` must also be pinned in `protected_paths`.

Notice that `package` is listed in `required_jobs` but **intentionally omitted** from `resume.inputs`, so packaging always runs fresh once all four shards pass.

Generate both files directly from `lirci compat plan` and `lirci doctor --json` into a private `mode 0700` controller directory outside the repository:

```sh
umask 077
control=$(mktemp -d)
mkdir -m 700 "$control/state"
export LIMA_DIR="$HOME/.config/pg-demo-ci/lima"

plan_json=$(lirci --lima-home "$LIMA_DIR" compat plan \
  --repo . --head "$head" --base "$base" --launcher "$base" \
  --adapter scripts/ci-local/lirci.json --event pull_request --base-ref main)

# Read the verified backend_sha256 from your running Lima VM
backend_sha=$(lirci --lima-home "$LIMA_DIR" doctor --json | jq -er .backend_sha256)
shard_sha=$(shasum -a 256 scripts/ci/run-pg-shard.sh | awk '{print $1}')
pkg_sha=$(shasum -a 256 scripts/ci/package-artifact.sh | awk '{print $1}')

jq -n \
  --arg launcher "$base" \
  --arg workflow_sha "$(printf '%s' "$plan_json" | jq -er .identity_without_runtime.workflow_sha256)" \
  --arg plan_sha "$(printf '%s' "$plan_json" | jq -er .identity_without_runtime.plan_sha256)" \
  --arg runner_sha "$(printf '%s' "$plan_json" | jq -er .identity_without_runtime.runner_sha256)" \
  --arg backend_sha "$backend_sha" \
  --arg shard_sha "$shard_sha" \
  --arg pkg_sha "$pkg_sha" \
  '{
    schema: 2,
    repository: { provider: "github", id: 123456789, target_branch: "main" },
    workflow: { path: ".github/workflows/ci.yml", sha256: $workflow_sha, plan_sha256: $plan_sha },
    compat: { launcher: $launcher, adapter: "scripts/ci-local/lirci.json" },
    execution: { runner_sha256: $runner_sha, backend_sha256: $backend_sha },
    required_jobs: ["pg-tests--01", "pg-tests--02", "pg-tests--03", "pg-tests--04", "package"],
    protected_paths: {
      "scripts/ci/run-pg-shard.sh": $shard_sha,
      "scripts/ci/package-artifact.sh": $pkg_sha
    },
    max_age_seconds: 900,
    resume: {
      max_depth: 3,
      max_bytes: 16777216,
      max_job_age_seconds: 3600,
      inputs: {
        "pg-tests--01": ["scripts/ci/run-pg-shard.sh"],
        "pg-tests--02": ["scripts/ci/run-pg-shard.sh"],
        "pg-tests--03": ["scripts/ci/run-pg-shard.sh"],
        "pg-tests--04": ["scripts/ci/run-pg-shard.sh"]
      }
    }
  }' > "$control/policy.json"

jq -n \
  --arg head "$head" \
  --arg base "$base" \
  --argjson now "$(date +%s)" \
  '{
    schema: 1,
    repository_id: 123456789,
    target_branch: "main",
    pull_request: 42,
    head_sha: $head,
    base_sha: $base,
    observed_at: $now
  }' > "$control/candidate.json"
```

Validate the policy and plan immediately (add `--offline` if you want to check policy and plan schema before starting the VM):

```sh
lirci --lima-home "$LIMA_DIR" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state"
```

Actual `attest preflight` output (verified against LIRCI v0.7.0 on this exact fixture):

```json
{
  "schema": 2,
  "advisory_only": true,
  "ready": true,
  "blockers": [],
  "warnings": [],
  "jobs": [
    "pg-tests--01",
    "pg-tests--02",
    "pg-tests--03",
    "pg-tests--04",
    "package"
  ],
  "reuse": {
    "configured_jobs": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--03",
      "pg-tests--04"
    ],
    "adapter_reusable_jobs": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--03",
      "pg-tests--04"
    ],
    "unconfigured_adapter_jobs": []
  }
}
```

## 3. Initial attempt: shard `03` fails, shards `01`/`02`/`04` pass, `package` stays blocked

Trigger the controlled failure marker inside the VM (note that the worker container only sees it if you bind/trigger inside the guest or simulate a transient external error — in a real run, any non-zero exit in `pg-tests--03` produces the same sealed failure receipt):

```sh
run_exit=0
lirci --lima-home "$LIMA_DIR" attest run \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --trusted-code --parallel 2 > "$control/attempt1.json" || run_exit=$?

test "$run_exit" -eq 1
parent_sha=$(jq -er .receipt_sha256 "$control/attempt1.json")
```

Because `fail-fast: false` is set:
- `pg-tests--01`, `pg-tests--02`, `pg-tests--04`: **`pass`** (each with its content-addressed log digest and completion timestamp sealed in `intents.sqlite3`).
- `pg-tests--03`: **`fail`** (exit `42`).
- `package`: **`blocked`** (never started because `needs: [pg-tests]` was not satisfied).
- Every ephemeral PostgreSQL container and internal Docker network is torn down before sealing.

## 4. Run read-only `attest preflight --parent` before resuming

Before committing to a resumed attempt, forecast reuse with `--parent "$parent_sha"`. Preflight is **advisory only** (`"advisory_only": true`): it opens `intents.sqlite3` read-only with `PRAGMA query_only = ON`, creates no `-wal`/`-shm` files, writes no rows, and consumes no RunIntent:

```sh
lirci --lima-home "$LIMA_DIR" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Expected `parent` block in the preflight JSON (following LIRCI v0.7.0's schema 2 preflight contract):

```json
{
  "schema": 2,
  "advisory_only": true,
  "ready": true,
  "blockers": [],
  "warnings": [],
  "parent": {
    "requested": "<parent_sha>",
    "status": "compatible",
    "reason": null,
    "reusable_jobs": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--04"
    ],
    "execute_jobs": [
      "pg-tests--03",
      "package"
    ]
  }
}
```

Before starting a single container, you have confirmation that 3 shards will be reused and exactly 2 jobs (`pg-tests--03` and the previously blocked `package`) will execute.

## 5. Resume on the exact same SHA and verify the sealed decision

After clearing the transient fault (keeping the exact same commit SHA and VM generation), execute `attest resume --parent "$parent_sha"` and verify the new request:

```sh
lirci --lima-home "$LIMA_DIR" attest resume \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha" \
  --trusted-code --parallel 2 > "$control/attempt2.json"

req_id=$(jq -er .request_id "$control/attempt2.json")

lirci --lima-home "$LIMA_DIR" attest verify \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --request "$req_id"
```

Expected decision excerpt from `attest verify` (matching LIRCI v0.7.0's schema 2 decision object):

```json
{
  "schema": 2,
  "decision": "eligible",
  "failed_jobs": [],
  "request_id": "<req_id>",
  "receipt_sha256": "<attempt2_receipt_sha>",
  "provenance": {
    "attempt": "<attempt_id>",
    "mode": "resume",
    "parent_receipt_sha256": "<parent_sha>",
    "reused": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--04"
    ],
    "executed": [
      "pg-tests--03",
      "package"
    ]
  }
}
```

- **Fresh PostgreSQL on retry:** `pg-tests--03` does **not** touch any leftover container or data directory from attempt 1 — LIRCI spins up a brand-new internal Docker network and fresh PostgreSQL container for shard `03`, executes its assigned SQL files, and removes the database container before sealing.
- **Blocked downstream runs cleanly:** Because `package` depends on all four shards and was previously `blocked`, it executes fresh once `pg-tests--03` passes and seals the final archive.
- **Exact parity:** `provenance.reused` and `provenance.executed` match the `attest preflight` forecast 1:1.

> **Important boundary:** Attested Resume operates on a **compatible commit SHA and execution identity**. If fixing shard `03` required editing application or test code and creating a new commit SHA, start a fresh `attest run` (or run a fast diagnostic `lirci compat run --job pg-tests` while iterating).
