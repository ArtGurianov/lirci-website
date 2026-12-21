---
order: 3
category: "Rosetta и Lima"
title: "Почему AMD64-контейнер после перезагрузки Lima падает с `exec format error`"
headline: "Почему AMD64 падает с `exec format error` после рестарта Lima"
description: "Разбираем причину `exec format error` в Lima VM на Apple Silicon после перезагрузки: разница между смонтированной Rosetta и активной регистрацией `binfmt_misc`, диагностика `lirci doctor --json` и реальный AMD64 smoke."
keywords:
  - "exec format error lima rosetta после перезагрузки"
  - "linux/amd64 docker build apple silicon lima"
  - "rosetta binfmt_misc ubuntu lima"
  - "lirci doctor amd64_binfmt"
  - "отдельная lima vm или orbstack docker desktop"
summary: "Разбираем, почему сборка linux/amd64, которая работала сразу после создания VM, ломается с `exec format error` после `limactl stop && limactl start`, как LIRCI v0.7.0 закрепляет монтирование и регистрацию `binfmt_misc` навсегда и как `doctor --json` ловит сбой до старта пайплайна."
updatedAt: "2026-12-21"
readingTime: "6 мин"
prerequisites:
  - "Mac на Apple Silicon с установленной Rosetta 2 (`softwareupdate --install-rosetta`)"
  - "Lima 2.3+ и LIRCI v0.7.0"
relatedDocs:
  - label: "Быстрый старт (профиль Rosetta)"
    href: "/docs/getting-started"
  - label: "Модель доверия и ограничения"
    href: "/docs/trust-and-limits"
---

## Симптом: вчера работало, после рестарта — `exec format error`

Вы подняли ARM64 Ubuntu Lima VM на Apple Silicon с Rosetta, и сборки `linux/amd64` Docker-образов летали. Затем перезагрузили Mac или выполнили `limactl stop && limactl start` — и следующий AMD64-шаг мгновенно упал:

```text
exec /bin/sh: exec format error
```

Самое запутанное: если зайти в VM, `/mnt/lima-rosetta/rosetta` может быть на месте, а `docker buildx` отвечает без ошибок.

## Причина: смонтированная Rosetta ≠ активная регистрация `binfmt_misc`

Чтобы ядро ARM64 Linux запускало `x86_64` ELF-бинарники через Apple Virtualization.framework Rosetta, после **каждой** загрузки VM должны быть активны два слоя:

1. **Read-only virtiofs-монтирование:** `vz-rosetta` должен быть смонтирован в `/mnt/lima-rosetta`.
2. **Активный обработчик ядра `binfmt_misc`:** файл `/proc/sys/fs/binfmt_misc/rosetta` должен существовать, начинаться со строки `enabled`, указывать на `interpreter /mnt/lima-rosetta/rosetta` с `flags: OCF` и не перекрываться конкурирующим `qemu-x86_64`.

В режиме Lima `plain: true` (который LIRCI использует ради отсутствия guest-агента и хост-маунтов) штатная настройка `binfmt` от Lima при рестарте не выполняется. Если скрипт провижининга записал правило только в runtime `/proc/sys/fs/binfmt_misc/register`, не закрепив `/etc/fstab` и `/etc/binfmt.d/rosetta.conf`, **ядро теряет регистрацию сразу после перезагрузки VM**.

## Как LIRCI v0.7.0 предотвращает и диагностирует проблему

### 1. Постоянный `/etc/fstab` + `/etc/binfmt.d/rosetta.conf`

Шаблон `vm/lima-rosetta.yaml.in` (упакован прямо внутрь wheel для `lirci vm init --profile rosetta`) закрепляет оба слоя:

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

### 2. Проверка в `lirci doctor --json` до запуска jobs

`lirci --lima-home "$LIMA_DIR" doctor --json` проверяет `/proc/sys/fs/binfmt_misc/rosetta`, read-only монтирование и хэш `/mnt/lima-rosetta/rosetta`, возвращая `amd64_binfmt`:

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

Если на старой VM регистрация слетела после ребута, `doctor` сразу откажет с понятной диагностикой вместо сбоя посреди 20-минутного прогона:

```text
lirci: LIMA_ROSETTA_BINFMT_DISABLED: register /mnt/lima-rosetta/rosetta in /etc/binfmt.d and restart systemd-binfmt
```

## Проверка AMD64 smoke до и после перезагрузки VM

```sh
# 1. Проверяем doctor и реальный запуск x86_64
lirci --lima-home "$LIMA_DIR" doctor --json | jq '{amd64_binfmt, host_loopback, backend_sha256}'
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker run --rm --platform linux/amd64 \
  docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab \
  uname -m
# Ожидаемый вывод: x86_64

# 2. Перезапускаем VM
LIMA_HOME="$LIMA_DIR" limactl stop local-ci-v01
LIMA_HOME="$LIMA_DIR" limactl start -y local-ci-v01

# 3. Проверяем снова: тот же backend_sha256, amd64_binfmt="rosetta" и x86_64 проходит
lirci --lima-home "$LIMA_DIR" doctor --json | jq '{amd64_binfmt, host_loopback, backend_sha256}'
LIMA_HOME="$LIMA_DIR" limactl shell --workdir=/tmp local-ci-v01 -- \
  sudo -n docker run --rm --platform linux/amd64 \
  docker.io/library/alpine@sha256:bc21487101ae47172509130ee1092cc273a831968d64b617776d1f69c81e42ab \
  uname -m
```

## Зачем отдельная Lima VM, если уже стоит OrbStack или Docker Desktop?

OrbStack и Docker Desktop удобны для повседневной разработки именно потому, что прозрачно пробрасывают домашний каталог, порты хоста, SSH-агент и общий Docker-демон на все проекты.

Для локального CI эти удобства нарушают повторяемость и изоляцию: общий Docker-демон смешивает тома и сети между проектами, а авто-маунты и хостовый loopback позволяют тестам случайно завязаться на локальные `.env` или запущенные на Mac сервисы. Plain Lima VM в LIRCI (`mounts: []`, `networkOpts.hostLoopback: false`, `ssh.forwardAgent: false`, единственный read-only `/mnt/lima-rosetta`) держит границу жёсткой и хэширует конфиг VM + SHA-256 транслятора Rosetta в `backend_sha256`.
