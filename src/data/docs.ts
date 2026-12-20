import type { AppLocale } from "@/i18n/routing";

export interface DocSection {
  id: string;
  heading: Record<AppLocale, string>;
  paragraphs?: Record<AppLocale, string[]>;
  bullets?: Record<AppLocale, string[]>;
  code?: {
    label?: string;
    language: string;
    snippet: string;
  };
  callout?: {
    tone: "amber" | "emerald" | "crimson";
    title: Record<AppLocale, string>;
    body: Record<AppLocale, string>;
  };
}

export interface DocPage {
  slug: string;
  order: number;
  category: Record<AppLocale, string>;
  title: Record<AppLocale, string>;
  description: Record<AppLocale, string>;
  sections: DocSection[];
}

export const DOC_PAGES: DocPage[] = [
  {
    slug: "getting-started",
    order: 1,
    category: { en: "Quickstart", ru: "Быстрый старт" },
    title: {
      en: "Getting Started on Apple Silicon",
      ru: "Быстрый старт на Apple Silicon",
    },
    description: {
      en: "Install LIRCI v0.6.0 with Homebrew, verify and pin an Ubuntu 24.04 ARM64 cloud image in a dedicated Lima VM, and run your first resumable workflow.",
      ru: "Установите LIRCI v0.6.0 через Homebrew, закрепите проверенный образ Ubuntu 24.04 ARM64 в выделенной Lima VM и запустите первый возобновляемый workflow.",
    },
    sections: [
      {
        id: "install",
        heading: { en: "Install with Homebrew", ru: "Установка через Homebrew" },
        paragraphs: {
          en: [
            "Run these commands from a native arm64 shell on Apple Silicon macOS. Homebrew installs Git, Lima, and the pinned LIRCI CLI automatically.",
          ],
          ru: [
            "Выполните команды в нативной arm64-оболочке на Apple Silicon macOS. Homebrew автоматически установит Git, Lima и закреплённый CLI LIRCI.",
          ],
        },
        code: {
          label: "sh · Apple Silicon macOS",
          language: "sh",
          snippet: `brew tap artgurianov/tap
brew trust --formula artgurianov/tap/lirci
brew install artgurianov/tap/lirci
lirci --version
# 0.6.0`,
        },
      },
      {
        id: "pin-ubuntu",
        heading: {
          en: "Verify and provision the dedicated Lima VM",
          ru: "Проверка образа Ubuntu и создание Lima VM",
        },
        paragraphs: {
          en: [
            "LIRCI ships hardened Lima templates that disable host mounts, SSH agent forwarding, and guest access to macOS loopback (networkOpts.hostLoopback: false on Lima 2.3+). Choose a versioned Ubuntu 24.04 ARM64 cloud image under releases/noble, verify its GPG-signed SHA256SUMS, and provision a dedicated private Lima home.",
          ],
          ru: [
            "LIRCI поставляется с защищёнными шаблонами Lima: без хост-маунтов, без проброса SSH-агента и с блокировкой доступа гостя к loopback macOS (networkOpts.hostLoopback: false на Lima 2.3+). Выберите версионированный образ Ubuntu 24.04 ARM64 из releases/noble, проверьте GPG-подпись SHA256SUMS и разверните приватный Lima home.",
          ],
        },
        code: {
          label: "sh · provision dedicated VM",
          language: "sh",
          snippet: `git clone --branch "v$(lirci --version)" --depth 1 https://github.com/ArtGurianov/lirci.git lirci-demo
cd lirci-demo

(
  set -eu
  umask 077
  : "\${image_path:?Set the versioned ARM64 image path}"
  : "\${image_sha256:?Set the verified SHA-256}"
  export LIMA_HOME="$HOME/.local-ci-runner-lima"
  mkdir -m 700 "$LIMA_HOME"
  sed -e "s|@IMMUTABLE_IMAGE_PATH@|$image_path|" \\
      -e "s|@IMAGE_SHA256@|$image_sha256|" \\
      vm/lima.yaml.in > "$LIMA_HOME/local-ci-v01.yaml"
  limactl start --name=local-ci-v01 --tty=false "$LIMA_HOME/local-ci-v01.yaml"
)`,
        },
      },
      {
        id: "rosetta",
        heading: {
          en: "Enable Rosetta for Linux AMD64 Docker builds",
          ru: "Профиль Rosetta для сборок Linux AMD64",
        },
        paragraphs: {
          en: [
            "To build and test linux/amd64 container images on Apple Silicon, use vm/lima-rosetta.yaml.in in the same provisioning step. It mounts Apple's read-only Rosetta translator at /mnt/lima-rosetta via virtiofs, registers the AMD64 binfmt interpreter, and records the translator SHA-256 inside the backend_sha256 fingerprint.",
          ],
          ru: [
            "Для сборки и проверки linux/amd64-образов на Apple Silicon используйте vm/lima-rosetta.yaml.in. Шаблон монтирует read-only транслятор Apple Rosetta в /mnt/lima-rosetta через virtiofs, регистрирует AMD64 binfmt и включает SHA-256 транслятора в отпечаток backend_sha256.",
          ],
        },
      },
      {
        id: "first-run",
        heading: {
          en: "Run, inspect, and resume a workflow",
          ru: "Запуск, инспекция и resume",
        },
        paragraphs: {
          en: [
            "Run doctor first to validate mounts, hostLoopback: false, and the runtime fingerprint. Every attempt writes to a fresh mode-0700 receipt directory. Exit code 0 means pass, 1 means workload failure or partial receipt, and 2 means refusal or infrastructure failure.",
          ],
          ru: [
            "Сначала выполните doctor для проверки монтирований, hostLoopback: false и отпечатка runtime. Каждая попытка пишет в новый приватный каталог (mode 0700). Код 0 — успех, 1 — отказ тестов или частичная квитанция, 2 — отказ политики или инфраструктурная ошибка.",
          ],
        },
        code: {
          label: "sh · run + inspect + resume",
          language: "sh",
          snippet: `lirci doctor --json
sha=$(git rev-parse HEAD)
lirci plan --repo . --sha "$sha" --workflow demo/workflow.yml

mkdir -p -m 700 .local-ci
receipt_root=$(mktemp -d .local-ci/demo.XXXXXX)

lirci run --repo . --sha "$sha" --workflow demo/workflow.yml \\
  --out "$receipt_root/run" --trusted-code --parallel 2

# After fixing a flaky/transient failure on the same commit:
lirci resume --repo . --sha "$sha" --workflow demo/workflow.yml \\
  --receipt "$receipt_root/run" --out "$receipt_root/resumed" --trusted-code --parallel 2`,
        },
      },
    ],
  },
  {
    slug: "workflows",
    order: 2,
    category: { en: "Core Concepts", ru: "Основы" },
    title: {
      en: "Workflows, Project Manifests & Selective --job Review",
      ru: "Workflow, манифесты lirci.yml и выборочный --job Review",
    },
    description: {
      en: "How LIRCI validates GitHub Actions YAML subsets, binds reviewed compat adapters with lirci.yml, and runs selective Review with --job in v0.6.0.",
      ru: "Как LIRCI валидирует подмножество GitHub Actions YAML, связывает проверенные compat-адаптеры через lirci.yml и запускает выборочный Review с --job в v0.6.0.",
    },
    sections: [
      {
        id: "compat-overview",
        heading: {
          en: "Reviewed project workflows (lirci compat)",
          ru: "Проверенные проектные workflow (lirci compat)",
        },
        paragraphs: {
          en: [
            "Real repositories use matrix shards, conditional if: expressions, job outputs, service containers, and artifacts. lirci compat compiles a reviewed project workflow using an explicit JSON adapter stored in scripts/ci-local/lirci.json at an independently reviewed launcher commit.",
            "The workflow parser is deliberately strict: unsupported GitHub Actions syntax is refused before any VM starts rather than silently ignored.",
          ],
          ru: [
            "Реальные репозитории используют матричные шарды, условные выражения if:, job outputs, сервисные контейнеры и артефакты. lirci compat компилирует проверенный workflow через явный JSON-адаптер scripts/ci-local/lirci.json из независимо проверенного launcher-коммита.",
            "Парсер workflow намеренно строгий: неподдерживаемый синтаксис GitHub Actions отклоняется до старта VM, а не пропускается молча.",
          ],
        },
      },
      {
        id: "manifest",
        heading: {
          en: "Project manifest (lirci.yml) & IDE autocomplete",
          ru: "Проектный манифест lirci.yml и автодополнение",
        },
        paragraphs: {
          en: [
            "Declare your adapter path and reusable execution profiles in a versioned root lirci.yml. LIRCI reads the manifest from the exact reviewed launcher commit (never an unreviewed working tree) and enforces a 64 KiB size limit, unique keys, and strict integer parallel slots (1, 2, or 4).",
          ],
          ru: [
            "Опишите путь к адаптеру и профили параллелизма в корневом lirci.yml. LIRCI читает манифест строго из проверенного launcher-коммита (никогда из грязного working tree) и проверяет лимит 64 KiB, уникальность ключей и допустимые значения parallel (1, 2 или 4).",
          ],
        },
        code: {
          label: "yaml · lirci.yml",
          language: "yaml",
          snippet: `# yaml-language-server: $schema=./schemas/lirci.schema.json
schema: 1
adapter: scripts/ci-local/lirci.json
profiles:
  default:
    parallel: 2
  serial:
    parallel: 1`,
        },
      },
      {
        id: "selective-job",
        heading: {
          en: "Selective Review with --job (new in v0.6.0)",
          ru: "Выборочный Review с --job (новое в v0.6.0)",
        },
        paragraphs: {
          en: [
            "Pass repeatable --job JOB flags to lirci compat plan, run, inspect, or resume during fast diagnostic Review. LIRCI validates the full workflow first, selects every expanded case of a matrix job group, automatically includes transitive needs, and binds the effective subgraph into plan_sha256.",
            "Reordering flags or naming an already included prerequisite yields the exact same plan_sha256. Trying to inspect or resume a receipt with a different selection fails closed with IDENTITY_MISMATCH.",
          ],
          ru: [
            "Передавайте повторяемый флаг --job JOB в lirci compat plan, run, inspect и resume для быстрого диагностического Review. LIRCI сначала валидирует полный workflow, включает все развёрнутые кейсы матричной группы, подтягивает транзитивные needs и фиксирует итоговый подграф в plan_sha256.",
            "Перестановка флагов или явное указание зависимости даёт тот же plan_sha256. Попытка выполнить inspect или resume с другой выборкой отклоняется с IDENTITY_MISMATCH.",
          ],
        },
        code: {
          label: "sh · selective diagnostic review",
          language: "sh",
          snippet: `# Inspect the effective subgraph (expands matrix + transitive needs)
lirci compat plan --repo . --head "$head" --base "$base" \\
  --launcher "$reviewed_sha" --manifest lirci.yml \\
  --job commerce-tests

# Run only the selected subgraph
lirci --lima-home "$project_lima_home" compat run \\
  --repo . --head "$head" --base "$base" \\
  --launcher "$reviewed_sha" --manifest lirci.yml \\
  --job commerce-tests --out "$run_dir" --trusted-code`,
        },
        callout: {
          tone: "amber",
          title: {
            en: "Attestation always evaluates the full policy graph",
            ru: "Аттестация всегда проверяет полный граф из политики",
          },
          body: {
            en: "The --job flag exists strictly on diagnostic compat commands. lirci attest run and attest resume never accept partial job selection.",
            ru: "Флаг --job доступен только в диагностических командах compat. lirci attest run и attest resume никогда не принимают частичную выборку.",
          },
        },
      },
    ],
  },
  {
    slug: "attested-resume",
    order: 3,
    category: { en: "Verification & Resume", ru: "Верификация и Resume" },
    title: {
      en: "Attested Resume & Sealed Provenance",
      ru: "Attested Resume и запечатанный provenance",
    },
    description: {
      en: "Reuse verified passing jobs under an explicit schema 2 offline policy backed by an operator-owned SQLite ledger and VM recovery-generation binding.",
      ru: "Переиспользуйте проверенные успешные jobs по явной офлайн-политике schema 2 с операторским SQLite-реестром и привязкой к поколению VM.",
    },
    sections: [
      {
        id: "schema-2-policy",
        heading: {
          en: "Schema 2 offline policy & input allowlist",
          ru: "Офлайн-политика schema 2 и allowlist входов",
        },
        paragraphs: {
          en: [
            "Attested resume extends offline policy evaluation with sealed job evidence and an explicit --parent receipt digest. Every job permitted for reuse must be listed in resume.inputs, and every listed file path must be pinned in protected_paths.",
            "Jobs omitted from resume.inputs — such as packaging steps or steps with mutable external dependencies — always re-execute fresh, along with any downstream dependents of re-executed prerequisites.",
          ],
          ru: [
            "Attested resume расширяет офлайн-аттестацию запечатанными доказательствами и явным --parent digest. Каждая job, допущенная к переиспользованию, должна быть объявлена в resume.inputs, а все перечисленные файлы — закреплены в protected_paths.",
            "Jobs, отсутствующие в resume.inputs (например, упаковка артефактов или шаги с изменяемыми внешними зависимостями), всегда выполняются заново вместе с зависимыми от них шагами.",
          ],
        },
        code: {
          label: "json · schema 2 resume section",
          language: "json",
          snippet: `{
  "schema": 2,
  "max_age_seconds": 7200,
  "resume": {
    "max_depth": 3,
    "max_bytes": 67108864,
    "max_job_age_seconds": 7200,
    "inputs": {
      "commerce-tests--01": [".github/workflows/ci.yml", "scripts/ci-local/media-requirements.txt"],
      "commerce-tests--02": [".github/workflows/ci.yml", "scripts/ci-local/media-requirements.txt"],
      "commerce-tests--03": [".github/workflows/ci.yml", "scripts/ci-local/media-requirements.txt"],
      "commerce-tests--04": [".github/workflows/ci.yml", "scripts/ci-local/media-requirements.txt"]
    }
  }
}`,
        },
      },
      {
        id: "lifecycle",
        heading: {
          en: "Run → Seal → Resume → Verify lifecycle",
          ru: "Цикл Run → Seal → Resume → Verify",
        },
        bullets: {
          en: [
            "1. lirci attest run --trusted-code executes the full graph. A complete run with test failures exits 1 and seals a parent receipt in SQLite. An interrupted run produces no seal.",
            "2. lirci attest resume --trusted-code --parent <receipt_sha256> verifies the entire parent chain, restores eligible passing jobs with original logs/outputs, and executes failed jobs and their dependents fresh.",
            "3. lirci attest verify --request <request_id> issues a one-time eligible or refused decision. Replaying an already decided request is refused with RUN_INTENT_REPLAY.",
            "4. lirci attest evidence --request <request_id> inspects the sealed chain read-only without consuming the one-time verification decision.",
          ],
          ru: [
            "1. lirci attest run --trusted-code запускает полный граф. Завершённый прогон с отказом тестов возвращает 1 и запечатывает родительскую квитанцию в SQLite. Прерванный прогон не запечатывается.",
            "2. lirci attest resume --trusted-code --parent <receipt_sha256> проверяет всю родительскую цепочку, восстанавливает допущенные успешные jobs с исходными логами и заново выполняет упавшие и зависимые jobs.",
            "3. lirci attest verify --request <request_id> однократно выдаёт решение eligible или refused. Повторный verify по тому же запросу отклоняется с RUN_INTENT_REPLAY.",
            "4. lirci attest evidence --request <request_id> читает запечатанную цепочку без расходования одноразового решения.",
          ],
        },
      },
      {
        id: "generation-binding",
        heading: {
          en: "VM recovery-generation binding",
          ru: "Привязка к поколению восстановления VM",
        },
        paragraphs: {
          en: [
            "The controller binds reusable evidence to a recovery generation derived from the dedicated Lima VM's host disk identity, live boot ID, and verified runtime fingerprint. A clean VM restart starts a new generation; an interrupted run marks the VM dirty until recreated and requalified.",
          ],
          ru: [
            "Контроллер привязывает переиспользуемые доказательства к поколению восстановления, вычисленному из идентификатора диска выделенной VM, boot ID и отпечатка runtime. Перезапуск VM открывает новое поколение, а прерванный прогон помечает VM как dirty до пересоздания.",
          ],
        },
      },
    ],
  },
  {
    slug: "services-and-cache",
    order: 4,
    category: { en: "Runtime", ru: "Среда исполнения" },
    title: {
      en: "Ephemeral Test Services & Resource Cache",
      ru: "Эфемерные тестовые сервисы и кэш ресурсов",
    },
    description: {
      en: "Run digest-pinned PostgreSQL, Redis, or MongoDB containers in job-scoped internal networks and pre-warm immutable guest images with lirci cache.",
      ru: "Запускайте закреплённые по digest контейнеры PostgreSQL, Redis или MongoDB в изолированных сетях уровня job и прогревайте образы через lirci cache.",
    },
    sections: [
      {
        id: "test-services",
        heading: {
          en: "Job-scoped container networks",
          ru: "Изолированные сети уровня job",
        },
        paragraphs: {
          en: [
            "Each executed matrix case gets its own internal guest Docker network and fresh service containers with readiness probes. Service containers receive no Docker socket, no published host ports, and no persistent volumes. Every container and anonymous volume is destroyed before the job receipt is recorded.",
          ],
          ru: [
            "Каждый кейс матрицы получает собственную внутреннюю Docker-сеть и свежие сервисные контейнеры с readiness-проверками. Контейнеры не имеют Docker-сокета, проброшенных портов и постоянных томов. После завершения все контейнеры и анонимные тома удаляются до записи квитанции.",
          ],
        },
        code: {
          label: "yaml · digest-pinned service container",
          language: "yaml",
          snippet: `jobs:
  integration:
    runs-on: ubuntu-latest
    container:
      image: "docker.io/acme/test-tools@sha256:<runner-manifest-digest>"
      platform: linux/arm64
    services:
      db:
        image: "docker.io/library/postgres@sha256:<postgres-manifest-digest>"
        env:
          POSTGRES_PASSWORD: "synthetic-ci-password"
        ready:
          command: ["pg_isready", "-h", "127.0.0.1", "-U", "postgres"]
          timeout-seconds: 30
    steps:
      - run: bash scripts/test-integration.sh db`,
        },
      },
      {
        id: "resource-cache",
        heading: {
          en: "Warming immutable images (lirci.resources.yml)",
          ru: "Прогрев неизменяемых образов (lirci.resources.yml)",
        },
        paragraphs: {
          en: [
            "Declare digest-pinned database images and Playwright toolchains in lirci.resources.yml and warm them inside the dedicated Lima Docker engine before running jobs. Container jobs run with pull disabled (--pull=never) so every execution uses the exact verified image.",
          ],
          ru: [
            "Опишите закреплённые по digest образы БД и Playwright в lirci.resources.yml и прогрейте их в гостевом Docker-движке до запуска jobs. Контейнерные jobs запускаются без скачивания (--pull=never), гарантируя точный проверенный образ.",
          ],
        },
        code: {
          label: "sh · inspect and warm cache",
          language: "sh",
          snippet: `lirci --lima-home "$project_lima_home" cache status --profile default
lirci --lima-home "$project_lima_home" cache warm --profile default`,
        },
      },
    ],
  },
  {
    slug: "trust-and-limits",
    order: 5,
    category: { en: "Security", ru: "Безопасность" },
    title: {
      en: "Trust Model, Multi-VM Isolation & Limits",
      ru: "Модель доверия, мульти-VM изоляция и ограничения",
    },
    description: {
      en: "What LIRCI receipts prove, how dedicated Lima directories isolate projects, interrupted-VM recovery, and explicit operational limits.",
      ru: "Что доказывают квитанции LIRCI, как отдельные каталоги Lima изолируют проекты, восстановление после сбоев и явные границы применимости.",
    },
    sections: [
      {
        id: "trust-boundaries",
        heading: {
          en: "What LIRCI isolates — and what it does not",
          ru: "Что LIRCI изолирует, а что нет",
        },
        bullets: {
          en: [
            "Trusted code only: operators explicitly pass --trusted-code. Workflows can control the guest rootful Docker daemon; never run untrusted public fork PRs in a LIRCI VM.",
            "No host folder mounts, no SSH agent forwarding, no host Docker socket, and hostLoopback: false on Lima 2.3+ templates.",
            "Separate --lima-home directories give each project its own VM instance, runner.lock, runtime generation, and Docker daemon.",
            "Host-authored receipts: the guest never chooses host paths; the host caps logs at 4 MiB per job (256 MiB source archive), writes mode-0600 files, and hashes everything itself.",
          ],
          ru: [
            "Только доверенный код: оператор явно передаёт --trusted-code. Workflow может управлять rootful Docker внутри VM — никогда не запускайте недоверенные PR из форков локально.",
            "Без монтирования хостовых папок, без SSH agent forwarding, без хостового Docker-сокета и с hostLoopback: false в шаблонах для Lima 2.3+.",
            "Отдельный --lima-home даёт каждому проекту собственный экземпляр VM, runner.lock, поколение runtime и Docker-демон.",
            "Квитанции формирует хост: гость не выбирает имена файлов; хост ограничивает логи 4 MiB на job (256 MiB на исходники), пишет файлы с правами 0600 и сам считает все SHA-256.",
          ],
        },
      },
      {
        id: "interrupted-recovery",
        heading: {
          en: "Interrupted VM recovery",
          ru: "Восстановление после прерванного прогона",
        },
        paragraphs: {
          en: [
            "If transport, teardown, log budget, or timeout fails uncertainly, LIRCI writes an interrupted marker inside the private Lima directory and refuses future runs until the operator stops, deletes, and recreates the VM from the pinned template. Normal application test failures never trigger this refusal.",
          ],
          ru: [
            "При неопределённом сбое транспорта, очистки, лимита логов или таймаута LIRCI записывает маркер interrupted в приватный каталог Lima и блокирует следующие запуски, пока оператор не остановит, не удалит и не пересоздаст VM из закреплённого шаблона. Обычные падения тестов этот маркер не выставляют.",
          ],
        },
        callout: {
          tone: "crimson",
          title: {
            en: "Never clear the interrupted marker manually",
            ru: "Никогда не удаляйте маркер interrupted вручную",
          },
          body: {
            en: "Clearing the marker without recreating the VM could leave rogue containers running. Recreate the dedicated instance and start a fresh run.",
            ru: "Снятие маркера без пересоздания VM может оставить активные фоновые контейнеры. Пересоздайте выделенный инстанс и начните свежий прогон.",
          },
        },
      },
    ],
  },
  {
    slug: "publishing",
    order: 6,
    category: { en: "Integrations", ru: "Интеграции" },
    title: {
      en: "Advisory Publishing (GitHub, GitLab & Bitbucket)",
      ru: "Advisory-публикация (GitHub, GitLab и Bitbucket)",
    },
    description: {
      en: "Publish optional verified CI decisions to GitHub Checks (works on GitHub Free), GitLab.com external commit statuses, and Bitbucket Cloud build statuses.",
      ru: "Публикуйте опциональные проверенные решения в GitHub Checks (работает на GitHub Free), внешние статусы GitLab.com и build statuses Bitbucket Cloud.",
    },
    sections: [
      {
        id: "github-checks",
        heading: {
          en: "GitHub App Checks (works on GitHub Free)",
          ru: "GitHub App Checks (работает на GitHub Free)",
        },
        paragraphs: {
          en: [
            "Register a GitHub App with Checks: write, Pull requests: read, and Contents: read (no webhooks or branch-admin permissions needed). Keep its private PEM key at mode 0600 outside the checkout and VM. lirci publish-check reopens schema 2 provenance, verifies current head, base, and policy digest, and posts an advisory check run.",
          ],
          ru: [
            "Зарегистрируйте GitHub App с правами Checks: write, Pull requests: read и Contents: read (вебхуки и права администрирования веток не требуются). Храните приватный PEM-ключ с правами 0600 вне репозитория и VM. lirci publish-check перепроверяет schema 2 provenance, актуальные head/base и digest политики, затем публикует advisory check run.",
          ],
        },
        code: {
          label: "sh · publish advisory check",
          language: "sh",
          snippet: `lirci publish-check \\
  --config "$operator/publisher.json" \\
  --key "$operator/app.pem" \\
  --state "$controller_state" \\
  --request "$request_id"`,
        },
      },
      {
        id: "gitlab-bitbucket",
        heading: {
          en: "GitLab.com & Bitbucket Cloud",
          ru: "GitLab.com и Bitbucket Cloud",
        },
        paragraphs: {
          en: [
            "Schema 2 policies support repository.provider set to gitlab or bitbucket for private same-repository merge/pull requests. Pass a mode-0600 repository-scoped token via --key; retries reconcile lost responses safely without duplicating statuses.",
          ],
          ru: [
            "Политики schema 2 поддерживают repository.provider: gitlab и bitbucket для приватных запросов внутри одного репозитория. Передавайте токен с правами 0600 через --key; повторы безопасно сверяют потерянные ответы без дублирования статусов.",
          ],
        },
        callout: {
          tone: "emerald",
          title: {
            en: "Advisory by default; Enforce remains experimental",
            ru: "Advisory по умолчанию; Enforce остаётся экспериментальным",
          },
          body: {
            en: "LIRCI never alters branch protection rules. If you need required merge-gate enforcement, wrap LIRCI inside a trusted host controller that binds exact PR state and operator policy.",
            ru: "LIRCI не меняет настройки branch protection. Если нужен обязательный merge-gate, используйте доверенный хостовый контроллер поверх LIRCI с проверкой состояния PR и политики.",
          },
        },
      },
    ],
  },
];

export function getDocBySlug(slug: string): DocPage | undefined {
  return DOC_PAGES.find((page) => page.slug === slug);
}
