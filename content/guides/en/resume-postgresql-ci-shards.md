---
order: 1
category: "Attested Resume"
title: "How to Resume PostgreSQL CI After One Shard Fails Without Re-Running Passing Shards"
headline: "Resume PostgreSQL CI After One Shard Fails"
description: "End-to-end native walkthrough of a 4-shard PostgreSQL workflow plus a downstream packaging job on LIRCI v0.7.0: building the worker image, pulling pinned Postgres, schema 2 policy generation, controlled shard 03 failure via /cache volume, read-only attest preflight, 3 reused shards, 1 fresh PostgreSQL retry, and eligible verification."
keywords:
  - "resume failed postgresql ci shards"
  - "attested resume ci"
  - "lirci attest preflight"
  - "rerun failed database shard without repeating passing tests"
  - "local postgresql matrix ci apple silicon"
summary: "Build and run a self-contained 4-shard PostgreSQL matrix (`pg-tests--01`..`pg-tests--04`) plus a dependent `package` job natively on LIRCI v0.7.0 — preloading real worker and PostgreSQL images, injecting a controlled failure in shard 03 via the VM-local `/cache` volume, verifying reuse with read-only `attest preflight`, and recovering on the exact same SHA with 3 reused shards, a fresh PostgreSQL retry for shard 03, and a verified `eligible` decision."
updatedAt: "2026-12-21"
readingTime: "10 min"
prerequisites:
  - "Apple Silicon Mac with LIRCI v0.7.0 installed via Homebrew (`brew install artgurianov/tap/lirci`)"
  - "Dedicated Lima VM initialized at `$LIMA_DIR` and passing `lirci --lima-home \"$LIMA_DIR\" doctor --json`"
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

## 1. Preload PostgreSQL and build the worker image inside your Lima VM

Every command in this guide was executed end-to-end on LIRCI v0.7.0 inside an isolated Lima VM (`local-ci-v01`). First, pull the digest-pinned PostgreSQL image and build a tiny Alpine worker image containing `bash`, `git`, `python3`, `py3-yaml`, `socat`, and `postgresql-client` inside the guest Docker daemon:

```sh
export LIMA_DIR="$HOME/.config/pg-demo-ci/lima"
export ALPINE_PIN="docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab"
export POSTGRES_PIN="docker.io/library/postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811"

export PG_WORKER_ID=$(LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- /bin/bash --noprofile --norc -euo pipefail -c "
sudo -n docker pull -q ${POSTGRES_PIN} >/dev/null
cat <<'EOF' | sudo -n docker build -q -t lirci-pg-worker:local - >/dev/null
FROM ${ALPINE_PIN}
RUN apk add --no-cache bash git python3 py3-yaml socat postgresql-client
EOF
sudo -n docker image inspect lirci-pg-worker:local --format '{{.Id}}'
")

printf 'Worker image ID: %s\n' "$PG_WORKER_ID"
```

## 2. Create the runnable 4-shard PostgreSQL fixture

Note three strict rules enforced by LIRCI v0.7.0:
- In `services.postgres.options`, pass space-separated Docker flags (`--health-cmd "..." --health-interval 2s`), **not** `=`-joined flags.
- Expanding `matrix.shard: ["01", "02", "03", "04"]` produces exact job IDs `pg-tests--01`, `pg-tests--02`, `pg-tests--03`, and `pg-tests--04` (plus `package`).
- Setting `"cache": "lirci-pg-demo-cache"` in `scripts/ci-local/lirci.json` mounts the VM-local Docker named volume `lirci-pg-demo-cache` at `/cache` inside each worker container — giving us a clean, reproducible way to toggle a controlled shard `03` failure without changing the candidate Git commit.

Create the repository directory and `.github/workflows/ci.yml`:

```sh
mkdir -p pg-demo/.github/workflows pg-demo/scripts/ci pg-demo/scripts/ci-local pg-demo/tests/pg
cd pg-demo
```

```yaml
# .github/workflows/ci.yml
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

Add the shard script (`scripts/ci/run-pg-shard.sh`), packaging script (`scripts/ci/package-artifact.sh`), 8 synthetic SQL test files (`tests/pg/01-check.test.sql`..`08-check.test.sql`), and the reviewed adapter (`scripts/ci-local/lirci.json`) referencing the real `$PG_WORKER_ID` and `$POSTGRES_PIN`:

```sh
cat > scripts/ci/run-pg-shard.sh <<'SH'
#!/usr/bin/env bash
set -euo pipefail
shard="$1"
total="$2"

# Controlled failure hook stored in the VM-local cache volume mounted at /cache
if [[ "$shard" == "03" && -f /cache/fail-shard-03 ]]; then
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

jq -n --arg worker "$PG_WORKER_ID" --arg pg "$POSTGRES_PIN" '{
  schema: 1,
  workflow: ".github/workflows/ci.yml",
  tools: {},
  worker_image: $worker,
  service_images: {
    "postgres@sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811": $pg
  },
  resource_label: "ci.local-owner",
  repository: "example/pg-demo",
  guest_docker: false,
  cache: "lirci-pg-demo-cache",
  reuse: ["pg-tests"]
}' > scripts/ci-local/lirci.json
```

Commit the reviewed launcher baseline (`base`) and create a candidate commit (`head`) on top:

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

## 3. Generate a complete, valid schema 2 `policy.json` and `candidate.json`

LIRCI's policy validator enforces the full schema 2 contract (`POLICY_SCHEMA`). Every path listed in `resume.inputs` must also appear in `protected_paths`. Note that `package` is listed in `required_jobs` but **intentionally omitted** from `resume.inputs`, so packaging always runs fresh once all four shards pass.

> **Production note:** In production, do **not** read mutable test-gating flags from a shared `/cache` volume inside jobs admitted to `resume.inputs`. Here, `/cache/fail-shard-03` exists strictly to reproduce a controlled transient failure in shard `03` on a synthetic demo.

```sh
umask 077
control=$(mktemp -d)
mkdir -m 700 "$control/state"

plan_json=$(lirci --lima-home "$LIMA_DIR" compat plan \
  --repo . --head "$head" --base "$base" --launcher "$base" \
  --adapter scripts/ci-local/lirci.json --event pull_request --base-ref main)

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

## 4. Inject the controlled failure into `/cache`, run Attempt 1, then clear the marker

Create `/cache/fail-shard-03` inside the `lirci-pg-demo-cache` Docker volume so the `pg-tests--03` worker container sees it at runtime, execute Attempt 1 (`attest run`), and then remove the marker:

```sh
# 1. Inject controlled failure marker into the Docker named volume mounted at /cache
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker --host unix:///run/docker.sock run --rm \
  -v lirci-pg-demo-cache:/cache "$PG_WORKER_ID" \
  touch /cache/fail-shard-03

# 2. Attempt 1: shard 03 fails, shards 01/02/04 pass against real Postgres, package stays blocked
run_exit=0
lirci --lima-home "$LIMA_DIR" attest run \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --trusted-code --parallel 2 > "$control/attempt1.json" || run_exit=$?

test "$run_exit" -eq 1
parent_sha=$(jq -er .receipt_sha256 "$control/attempt1.json")

# 3. Clear the marker from /cache before resuming
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker --host unix:///run/docker.sock run --rm \
  -v lirci-pg-demo-cache:/cache "$PG_WORKER_ID" \
  rm -f /cache/fail-shard-03
```

Because `fail-fast: false` is set, Attempt 1 seals a complete failure receipt (exit `1`):
- `pg-tests--01`, `pg-tests--02`, `pg-tests--04`: **`pass`** (`code: 0`, SQL executed against fresh per-shard PostgreSQL containers).
- `pg-tests--03`: **`fail`** (step exited `42` after detecting `/cache/fail-shard-03`).
- `package`: **`blocked`** (`code: null`, never started because `needs: [pg-tests]` was not satisfied).
- Every ephemeral PostgreSQL container and internal Docker network is removed before sealing.

## 5. Run read-only `attest preflight --parent` before resuming

Forecast reuse before launching any containers. Preflight is **advisory only** (`"advisory_only": true`): it opens `intents.sqlite3` read-only with `PRAGMA query_only = ON`, writes no rows, creates no `-wal`/`-shm` files, and consumes no RunIntent:

```sh
lirci --lima-home "$LIMA_DIR" attest preflight \
  --repo . \
  --policy "$control/policy.json" \
  --candidate "$control/candidate.json" \
  --state "$control/state" \
  --parent "$parent_sha"
```

Actual `attest preflight --parent` output from a native run of this exact fixture on LIRCI v0.7.0 (digests will differ on your run):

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
  },
  "vm": {
    "checked": true,
    "backend_sha256_match": true,
    "host_loopback": false,
    "amd64_binfmt": "rosetta",
    "generation_closed": false
  },
  "parent": {
    "requested": "bb0289a72f7ac2fdedbd13868f012fbbc05288641ea61cc77e861c4e403eb106",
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

## 6. Resume on the exact same SHA and verify the sealed `eligible` decision

Execute `attest resume --parent "$parent_sha"` and verify the new request:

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

Actual `attest verify` decision excerpt from the native run of this fixture on LIRCI v0.7.0:

```json
{
  "schema": 2,
  "decision": "eligible",
  "failed_jobs": [],
  "request_id": "7a07bbbfbe3c4283bd9bf201eac79b86",
  "receipt_sha256": "7824ffbf62d8ed8cf1ff394c240e5c4640a14dcba2566c3bba172b203fd4ab83",
  "provenance": {
    "mode": "resume",
    "attempt": "368f198f5f1f48c09146e9f09328d4d9",
    "parent_receipt_sha256": "bb0289a72f7ac2fdedbd13868f012fbbc05288641ea61cc77e861c4e403eb106",
    "executed": [
      "package",
      "pg-tests--03"
    ],
    "reused": [
      "pg-tests--01",
      "pg-tests--02",
      "pg-tests--04"
    ]
  }
}
```

- **Fresh PostgreSQL on retry:** `pg-tests--03` does **not** touch any leftover container or data directory from attempt 1 — LIRCI spins up a brand-new internal Docker network and fresh PostgreSQL container for shard `03`, executes its assigned SQL files, and removes the database container before sealing.
- **Blocked downstream runs cleanly:** Because `package` depends on all four shards and was previously `blocked`, it executes fresh once `pg-tests--03` passes, writes `dist/release.txt`, prints its SHA-256 checksum, and completes the attested attempt.
- **Exact parity:** `provenance.reused` and `provenance.executed` match the `attest preflight` forecast 1:1, with zero leftover containers in the VM.

> **Important boundary:** Attested Resume operates on a **compatible commit SHA and execution identity**. If fixing shard `03` required editing application or test code and creating a new commit SHA, start a fresh `attest run` (or run a fast diagnostic `lirci compat run --job pg-tests` while iterating).
