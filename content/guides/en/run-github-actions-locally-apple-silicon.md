---
order: 2
category: "Local Workflow"
title: "How to Run a GitHub Actions Workflow Locally on Apple Silicon Without Pushing"
headline: "Run GitHub Actions Locally on Apple Silicon"
description: "Complete clean-machine guide to running a GitHub Actions workflow locally on Apple Silicon macOS with LIRCI v0.7.0: Homebrew install, GPG-verified Lima VM init, building a minimal worker image, selective --job api-tests run, and explicit trust boundaries."
keywords:
  - "run github actions locally apple silicon"
  - "github actions without docker desktop mac"
  - "lirci compat run selective job"
  - "local github actions lima vm"
  - "github actions subset apple silicon"
summary: "Go from a clean Apple Silicon Mac to a passing selective GitHub Actions run without `git push` or Docker Desktop — covering Homebrew installation, creating the parent directory for `--lima-home`, GPG-pinned Lima VM onboarding, building a concrete minimal worker image inside the VM, running `api-demo` (`--job api-tests`), and respecting the trusted-code boundary."
updatedAt: "2026-12-21"
readingTime: "8 min"
prerequisites:
  - "Apple Silicon Mac (arm64 macOS)"
  - "Homebrew, GnuPG (`brew install gnupg`), and `jq` (`brew install jq`)"
  - "A trusted local Git repository with a supported GitHub Actions workflow"
relatedDocs:
  - label: "Getting Started"
    href: "/docs/getting-started"
  - label: "Workflows & --job Review"
    href: "/docs/workflows"
  - label: "Trust Model & Limits"
    href: "/docs/trust-and-limits"
---

## What you will build in 5 minutes

Instead of pushing speculative commits to GitHub and waiting in hosted queues, this guide takes you from a clean Apple Silicon Mac to a verified local run of a GitHub Actions workflow:

1. Install LIRCI v0.7.0 via Homebrew (with explicit formula trust).
2. Provision a hardened, per-project ARM64 Ubuntu 24.04 Lima VM with GPG-verified image checksums.
3. Build a minimal Alpine worker image inside the VM and create a self-contained `api-demo` repository.
4. Plan, run, and inspect the selective `--job api-tests` subgraph against an exact local Git commit without `git push`.

## 1. Install LIRCI, GnuPG, and `jq`

Run from a native `arm64` shell on Apple Silicon macOS. Homebrew installs Git and Lima 2.3+ alongside LIRCI — **Docker Desktop is not required**.

```sh
brew tap artgurianov/tap
brew trust --formula artgurianov/tap/lirci
brew install artgurianov/tap/lirci
brew install gnupg jq
lirci --version
```

## 2. Provision a dedicated Lima VM with pinned GPG verification

1. Choose a versioned Ubuntu 24.04 ARM64 release directory under `https://cloud-images.ubuntu.com/releases/noble/release-YYYYMMDD/` and download `SHA256SUMS` and `SHA256SUMS.gpg` from that exact directory.
2. Follow [Canonical: Verify Ubuntu Cloud Image Checksums](https://ubuntu.com/docs/public-images/public-images-how-to/verify-image-checksum/) to import Canonical's **Ubuntu Cloud Image Builder** signing key and confirm its 40-hex fingerprint (`gpg --fingerprint`).
3. Create the **parent** directory of `$LIMA_DIR` (LIRCI creates `$LIMA_DIR` itself with mode `0700` and refuses to overwrite an existing `$LIMA_DIR`, so the parent directory must exist while `$LIMA_DIR` itself must not), then run `lirci vm init`:

```sh
export LIMA_DIR="$HOME/.config/api-demo-ci/lima"
export CANONICAL_FINGERPRINT="REPLACE_WITH_VERIFIED_40_HEX_FINGERPRINT"
export UBUNTU_RELEASE_DIR="releases/noble/release-YYYYMMDD"

mkdir -p -m 700 "$(dirname "$LIMA_DIR")"

lirci --lima-home "$LIMA_DIR" vm init \
  --profile rosetta \
  --from-ubuntu-sums /path/to/SHA256SUMS \
  --verify-gpg /path/to/SHA256SUMS.gpg \
  --gpg-fingerprint "$CANONICAL_FINGERPRINT" \
  --release-dir "$UBUNTU_RELEASE_DIR" \
  --start
```

Verify the provisioned VM before executing any workflow:

```sh
lirci --lima-home "$LIMA_DIR" vm status
lirci --lima-home "$LIMA_DIR" doctor --json
```

Confirm that `doctor --json` reports `"host_loopback": false` and `"amd64_binfmt": "rosetta"` (or `"qemu"` if you chose `--profile standard`). Passing a distinct `--lima-home` per repository keeps VM instances, locks, and guest Docker daemons isolated across projects.

## 3. Build a minimal worker image inside the VM and create `api-demo`

LIRCI intentionally parses a documented, fail-closed subset of GitHub Actions YAML:
- **Supported:** `jobs.<id>.needs`, `strategy.matrix` (`fail-fast`), `if:` expressions (`always()`, `success()`, `failure()`, `cancelled()`, `needs.<id>.result`, `needs.<id>.outputs.*`), `env`, `GITHUB_OUTPUT` / `GITHUB_PATH`, `actions/checkout`, `actions/upload-artifact` / `actions/download-artifact`, and digest-pinned `services` (PostgreSQL, Redis, MongoDB, etc.).
- **Refused explicitly:** unsupported triggers, arbitrary third-party Marketplace actions, unpinned mutable service image tags, or syntax outside the parser grammar.

First, build a tiny local worker image inside the VM's guest Docker daemon containing `bash`, `git`, `python3`, and `py3-yaml`, and capture its exact image ID:

```sh
export ALPINE_PIN="docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab"

export API_WORKER_ID=$(LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- /bin/bash --noprofile --norc -euo pipefail -c "
cat <<'EOF' | sudo -n docker build -q -t lirci-api-worker:local - >/dev/null
FROM ${ALPINE_PIN}
RUN apk add --no-cache bash git python3 py3-yaml
EOF
sudo -n docker image inspect lirci-api-worker:local --format '{{.Id}}'
")

printf 'Worker image ID: %s\n' "$API_WORKER_ID"
```

Now create the runnable `api-demo` repository with a two-job workflow (`api-tests` and `lint`), the reviewed adapter (`scripts/ci-local/lirci.json`) pointing to `$API_WORKER_ID`, and the optional `lirci.yml` manifest:

```sh
mkdir -p api-demo/.github/workflows api-demo/scripts/ci-local
cd api-demo

cat > .github/workflows/ci.yml <<'YAML'
name: Local API CI
on:
  pull_request: {}
jobs:
  api-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run API smoke check
        run: python3 -c "assert 2 + 2 == 4; print('api-tests ok')"

  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Check syntax
        run: echo "lint ok"
YAML

jq -n --arg worker "$API_WORKER_ID" '{
  schema: 1,
  workflow: ".github/workflows/ci.yml",
  tools: {},
  worker_image: $worker,
  service_images: {},
  resource_label: "ci.local-owner",
  repository: "example/api-demo",
  guest_docker: false,
  cache: "",
  reuse: []
}' > scripts/ci-local/lirci.json

cat > lirci.yml <<'YAML'
schema: 1
adapter: scripts/ci-local/lirci.json
profiles:
  default:
    parallel: 2
  fast:
    parallel: 4
YAML
```

Validate `lirci.yml` locally before committing, then create a reviewed baseline commit (`launcher`) and a feature commit (`HEAD`):

```sh
lirci config validate --manifest lirci.yml

git init -b main
git add .github scripts lirci.yml
git commit -m "chore: add reviewed workflow, adapter, and lirci.yml"

printf 'print("hello")\n' > app.py
git add app.py
git commit -m "feat: add app module"
```

## 4. Plan, run, and inspect `--job api-tests` without `git push`

LIRCI always executes **committed Git objects** — uncommitted working-tree edits are ignored so every receipt maps to an exact SHA:

```sh
base=$(git rev-parse HEAD~1)
head=$(git rev-parse HEAD)
launcher="$base" # independently reviewed commit containing lirci.yml & adapter

# 1. Inspect the selective subgraph (selects only api-tests; skips unrelated lint)
lirci --lima-home "$LIMA_DIR" compat plan \
  --repo . --head "$head" --base "$base" --launcher "$launcher" \
  --manifest lirci.yml --job api-tests

# 2. Execute only that subgraph into a fresh private output directory
mkdir -p -m 700 .local-ci
out=$(mktemp -d .local-ci/review.XXXXXX) && rmdir "$out"

lirci --lima-home "$LIMA_DIR" compat run \
  --repo . --head "$head" --base "$base" --launcher "$launcher" \
  --manifest lirci.yml --job api-tests \
  --out "$out" --trusted-code
```

Exit codes are strictly structured:
- **`0`**: all selected jobs passed.
- **`1`**: one or more workload jobs failed (receipt and per-job logs written to `$out`).
- **`2`**: refusal (unsupported syntax, invalid selection, `IDENTITY_MISMATCH`) or infrastructure error.

Inspect the receipt offline at any time:

```sh
lirci --lima-home "$LIMA_DIR" compat inspect \
  --repo . --head "$head" --base "$base" --launcher "$launcher" \
  --manifest lirci.yml --job api-tests --receipt "$out"
```

Verified `compat inspect` excerpt from a native run of this exact `api-demo` fixture (LIRCI v0.7.0, job execution time `907 ms` in the receipt):

```json
{
  "receipt": {
    "schema": 1,
    "complete": true,
    "results": [
      {
        "job": "api-tests",
        "status": "pass",
        "code": 0,
        "elapsed_ms": 907,
        "reused_from": null
      }
    ]
  }
}
```

## 5. Respect the trusted-code boundary

LIRCI is engineered for **trusted code only**:

- The `--trusted-code` flag confirms you have reviewed the commit, workflow, and build dependencies.
- Jobs inside a project share the dedicated Lima VM and its guest rootful Docker daemon; LIRCI is **not** a sandbox for untrusted external pull requests from public forks.
- Diagnostic `compat run --job` speeds up local iteration, while formal attestation (`lirci attest run`) always evaluates the complete `required_jobs` set defined in your private policy.

Next steps: read [Getting Started](/en/docs/getting-started) for the 5-job public synthetic demo shipped inside the LIRCI repository, or [Workflows & --job Review](/en/docs/workflows) for full adapter schema details.
