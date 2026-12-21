---
order: 3
category: "Rosetta & Lima"
title: "Why AMD64 Containers Fail with `exec format error` After a Lima VM Reboot"
headline: "Fix AMD64 `exec format error` After Lima Reboot"
description: "Diagnose and fix `exec format error` on Apple Silicon Lima VMs after reboot: why mounted `/mnt/lima-rosetta` is not enough, how `/etc/binfmt.d/rosetta.conf` persists registration, and how LIRCI v0.7.0 `doctor --json` catches `LIMA_ROSETTA_BINFMT_DISABLED`."
keywords:
  - "exec format error lima rosetta reboot"
  - "linux/amd64 docker build apple silicon lima"
  - "rosetta binfmt_misc ubuntu lima"
  - "lirci doctor amd64_binfmt"
  - "dedicated lima vm vs orbstack docker desktop"
summary: "Understand why an AMD64 Docker build that worked right after VM provisioning suddenly fails with `exec format error` after `limactl stop && limactl start`, how LIRCI v0.7.0 persists both the virtiofs mount and binfmt_misc registration across reboots, and how `lirci doctor --json` verifies Rosetta before any job runs."
updatedAt: "2026-12-21"
readingTime: "6 min"
prerequisites:
  - "Apple Silicon Mac with macOS Rosetta 2 installed (`softwareupdate --install-rosetta`)"
  - "Lima 2.3+ and LIRCI v0.7.0"
relatedDocs:
  - label: "Getting Started (Rosetta Profile)"
    href: "/docs/getting-started"
  - label: "Trust Model & Limits"
    href: "/docs/trust-and-limits"
---

## The symptom: it worked yesterday, now `exec format error`

You provisioned an ARM64 Ubuntu Lima VM on Apple Silicon with Rosetta enabled. Right after provisioning, your `linux/amd64` Docker builds ran fast and clean. Then you rebooted your Mac or ran `limactl stop && limactl start`, and the next AMD64 container step immediately crashed:

```text
exec /bin/sh: exec format error
```

Even more confusing: if you shell into the VM and inspect `/mnt/lima-rosetta/rosetta`, the Apple translation binary is still there (or mounted), and `docker buildx` is healthy.

## Why this happens: mounted runtime ≠ active `binfmt_misc` registration

Running `x86_64` Linux ELF binaries inside an `aarch64` Linux VM via Apple's Virtualization.framework Rosetta requires **two separate things** inside the guest kernel after every boot:

1. **The read-only virtiofs mount:** `vz-rosetta` must be mounted at `/mnt/lima-rosetta` so the kernel can execute `/mnt/lima-rosetta/rosetta`.
2. **An active `binfmt_misc` handler:** `/proc/sys/fs/binfmt_misc/rosetta` must exist, begin with `enabled`, point to `interpreter /mnt/lima-rosetta/rosetta` with `flags: OCF`, and must not be shadowed by a competing `qemu-x86_64` handler.

In Lima's `plain: true` mode (which LIRCI uses so no guest agent or host mounts run), Lima's default guest-agent binfmt setup does not run on reboot. If a provisioning script only wrote directly to `/proc/sys/fs/binfmt_misc/register` at first boot without persisting `/etc/fstab` and `/etc/binfmt.d/rosetta.conf`, **the kernel drops the registration as soon as the VM restarts**.

## How LIRCI v0.7.0 prevents and detects the failure

### 1. Persistent mount + `systemd-binfmt` registration in `vm/lima-rosetta.yaml.in`

When you provision a Rosetta VM with `lirci vm init --profile rosetta ... --start`, LIRCI's packaged template persists both layers across reboots:

```bash
install -d -m 755 /mnt/lima-rosetta
if ! grep -Fq 'vz-rosetta /mnt/lima-rosetta virtiofs' /etc/fstab; then
  printf 'vz-rosetta /mnt/lima-rosetta virtiofs ro,nofail 0 0\n' >> /etc/fstab
fi
mountpoint -q /mnt/lima-rosetta || mount -t virtiofs -o ro vz-rosetta /mnt/lima-rosetta
test -x /mnt/lima-rosetta/rosetta

install -d -m 755 /etc/binfmt.d
printf '%s\n' ':rosetta:M::\x7fELF\x02\x01\x01\x00\x00\x00\x00\x00\x00\x00\x00\x00\x02\x00\x3e\x00:\xff\xff\xff\xff\xff\xfe\xfe\x00\xff\xff\xff\xff\xff\xff\xff\xff\xfe\xff\xff\xff:/mnt/lima-rosetta/rosetta:OCF' > /etc/binfmt.d/rosetta.conf

handlers=/proc/sys/fs/binfmt_misc
if [ -e "$handlers/qemu-x86_64" ]; then
  echo -1 > "$handlers/qemu-x86_64"
fi
systemctl restart systemd-binfmt
test "$(head -n 1 "$handlers/rosetta")" = enabled
```

### 2. Explicit `doctor --json` probe before any job starts

Running `lirci --lima-home "$LIMA_DIR" doctor --json` probes `/proc/sys/fs/binfmt_misc/rosetta`, verifies the read-only mount, hashes `/mnt/lima-rosetta/rosetta` into `runtime.rosetta_sha256`, and reports `amd64_binfmt`:

```json
{
  "diagnostic_only": true,
  "backend_sha256": "<64-hex-fingerprint>",
  "instance": "local-ci-v01",
  "host_loopback": false,
  "amd64_binfmt": "rosetta",
  "runtime": {
    "arch": "aarch64",
    "rosetta_sha256": "<64-hex-translator-digest>"
  }
}
```

If an older VM template dropped registration after a reboot, `doctor` refuses immediately with a clear error instead of letting a 20-minute pipeline fail halfway through:

```text
lirci: LIMA_ROSETTA_BINFMT_DISABLED: register /mnt/lima-rosetta/rosetta in /etc/binfmt.d and restart systemd-binfmt
```

## Verify AMD64 execution before and after a VM reboot

Run a quick pinned Alpine smoke check, stop and restart the VM, and verify `doctor` and AMD64 execution survive intact:

```sh
# 1. Confirm Rosetta is active and runs x86_64
lirci --lima-home "$LIMA_DIR" doctor --json | jq '{amd64_binfmt, host_loopback, backend_sha256}'
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker run --rm --platform linux/amd64 \
  docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab \
  uname -m
# Expected output: x86_64

# 2. Reboot the VM
LIMA_HOME="$LIMA_DIR" limactl stop local-ci-v01
LIMA_HOME="$LIMA_DIR" limactl start -y local-ci-v01

# 3. Re-verify: same backend_sha256, amd64_binfmt="rosetta", and x86_64 still passes
lirci --lima-home "$LIMA_DIR" doctor --json | jq '{amd64_binfmt, host_loopback, backend_sha256}'
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker run --rm --platform linux/amd64 \
  docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab \
  uname -m
```

## Wait — why use a dedicated Lima VM if I already have OrbStack or Docker Desktop?

OrbStack and Docker Desktop are great for day-to-day local app containers, because they seamlessly share your home directory, host ports, SSH agent, and a single global Docker daemon across everything on your Mac.

For local CI, those same conveniences weaken repeatability and isolation:
- A shared Docker daemon lets images, volumes, and networks from one repo leak into another.
- Automatic host mounts and host loopback bridging mean a test script can accidentally depend on local `.env` files, host databases, or running dev servers.
- LIRCI's plain per-project Lima VM (`mounts: []`, `networkOpts.hostLoopback: false`, `ssh.forwardAgent: false`, optional single read-only `/mnt/lima-rosetta` share) enforces a clean boundary and records the VM config + Rosetta translator SHA-256 directly into `backend_sha256`.
