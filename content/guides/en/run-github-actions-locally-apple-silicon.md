---
order: 2
category: "Local Workflow"
title: "How to Run a GitHub Actions Workflow Locally on Apple Silicon Without Pushing"
headline: "Run GitHub Actions Locally on Apple Silicon"
description: "Step-by-step guide to running a GitHub Actions workflow locally on Apple Silicon macOS with LIRCI v0.7.0: Homebrew install, GPG-verified Lima VM init, adapter setup, selective --job runs, and explicit trust boundaries."
keywords:
  - "run github actions locally apple silicon"
  - "github actions without docker desktop mac"
  - "lirci compat run selective job"
  - "local github actions lima vm"
  - "github actions subset apple silicon"
summary: "Go from a clean Apple Silicon Mac to running a selective GitHub Actions workflow locally without git push or Docker Desktop — covering Homebrew installation, GPG-pinned Lima VM onboarding, the compat adapter and lirci.yml manifest, supported YAML syntax, and the trusted-code boundary."
updatedAt: "2026-12-21"
readingTime: "7 min"
prerequisites:
  - "Apple Silicon Mac (arm64 macOS)"
  - "Homebrew and GnuPG (`brew install gnupg`)"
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

Instead of pushing speculative commits to GitHub and waiting in hosted queues, this guide walks through running a reviewed GitHub Actions workflow **locally on your Apple Silicon Mac**:

1. Install LIRCI v0.7.0 via Homebrew (with explicit formula trust).
2. Provision a hardened, per-project ARM64 Ubuntu 24.04 Lima VM with GPG-verified image checksums.
3. Wire a minimal project adapter (`scripts/ci-local/lirci.json`) and optional `lirci.yml` manifest.
4. Plan and execute a selective `--job` subgraph against an exact local Git commit without `git push`.

## 1. Install LIRCI and GnuPG

Run from a native `arm64` shell on Apple Silicon macOS. Homebrew installs Git and Lima 2.3+ alongside LIRCI — **Docker Desktop is not required**.

```sh
brew tap artgurianov/tap
brew trust --formula artgurianov/tap/lirci
brew install artgurianov/tap/lirci
brew install gnupg
lirci --version
```

## 2. Provision a dedicated Lima VM with pinned GPG verification

Download the versioned `SHA256SUMS` and `SHA256SUMS.gpg` for a release under `https://cloud-images.ubuntu.com/releases/noble/release-YYYYMMDD/`, import Canonical's Ubuntu Cloud Image Builder key (or pass an isolated `--gpg-keyring`), and let `lirci vm init` verify the signature against a pinned 40-hex fingerprint before creating the VM:

```sh
export LIMA_DIR="$HOME/.config/my-project-ci/lima"

lirci --lima-home "$LIMA_DIR" vm init \
  --profile rosetta \
  --from-ubuntu-sums /path/to/SHA256SUMS \
  --verify-gpg /path/to/SHA256SUMS.gpg \
  --gpg-fingerprint <CANONICAL_40_HEX_FINGERPRINT> \
  --release-dir releases/noble/release-YYYYMMDD \
  --start
```

Verify the provisioned VM before executing any workflow:

```sh
lirci --lima-home "$LIMA_DIR" vm status
lirci --lima-home "$LIMA_DIR" doctor --json
```

Confirm that `doctor --json` reports `"host_loopback": false` and `"amd64_binfmt": "rosetta"` (or `"qemu"` if you chose `--profile standard`). Passing a distinct `--lima-home` per repository keeps VM instances, locks, and guest Docker daemons isolated across projects.

## 3. Understand the supported YAML subset and the adapter's role

LIRCI intentionally does **not** emulate every feature of GitHub's cloud runner. It parses a documented, fail-closed subset of GitHub Actions YAML:

- **Supported:** `jobs.<id>.needs`, `strategy.matrix` (`fail-fast`), `if:` expressions (`always()`, `success()`, `failure()`, `cancelled()`, `needs.<id>.result`, `needs.<id>.outputs.*`), `env`, `GITHUB_OUTPUT` / `GITHUB_PATH`, `actions/checkout`, `actions/upload-artifact` / `actions/download-artifact` (host-verified handoffs), and digest-pinned `services` (PostgreSQL, Redis, MongoDB, etc.).
- **Refused explicitly:** unsupported triggers, arbitrary third-party JavaScript/composite Marketplace actions, unpinned mutable service image tags, or syntax outside the parser grammar. Rather than drifting silently, LIRCI refuses the workflow before booting containers.

To map a repository's workflow onto pinned guest images without mutating `.github/workflows/ci.yml`, LIRCI reads two small reviewed files from your `--launcher` commit:

1. **`scripts/ci-local/lirci.json` (adapter):** binds `workflow` path, pinned `worker_image` (`sha256:...`), `service_images`, `guest_docker`, optional VM-local `cache`, and candidate `reuse` job groups.
2. **`lirci.yml` (optional project manifest):** sets the adapter path and named execution profiles (`parallel: 1`, `2`, or `4`).

```yaml
# yaml-language-server: $schema=./schemas/lirci.schema.json
schema: 1
adapter: scripts/ci-local/lirci.json
profiles:
  default:
    parallel: 2
  fast:
    parallel: 4
```

Validate the manifest locally before committing:

```sh
lirci config validate
```

## 4. Plan and run a selective `--job` subgraph without `git push`

LIRCI always executes **committed Git objects** — uncommitted working-tree edits are ignored so every receipt maps to an exact SHA. Suppose your branch has a local commit `HEAD` above `main`:

```sh
base=$(git merge-base main HEAD)
head=$(git rev-parse HEAD)
launcher="$base" # independently reviewed commit containing lirci.yml & adapter

# 1. Inspect the selective subgraph (expands matrix cases & transitive needs)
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

## 5. Respect the trusted-code boundary

LIRCI is engineered for **trusted code only**:

- The `--trusted-code` flag confirms you have reviewed the commit, workflow, and build dependencies.
- Jobs inside a project share the dedicated Lima VM and its guest rootful Docker daemon; LIRCI is **not** a sandbox for untrusted external pull requests from public forks.
- Diagnostic `compat run --job` speeds up local iteration, while formal attestation (`lirci attest run`) always evaluates the complete `required_jobs` set defined in your private policy.

Next steps: read [Getting Started](/en/docs/getting-started) for the 5-job public synthetic demo, or [Workflows & --job Review](/en/docs/workflows) for full adapter schema details.
