import type { AppLocale } from "@/i18n/routing";

export interface DocSection {
  id: string;
  heading: Record<AppLocale, string>;
  paragraphs?: Record<AppLocale, string[]>;
  bullets?: Record<AppLocale, string[]>;
  links?: { label: Record<AppLocale, string>; href: string }[];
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
    slug: "batch-ci",
    order: 0,
    category: { en: "Batch CI", ru: "Пакетный CI" },
    title: { en: "GitHub PR Batch CI on Apple Silicon", ru: "Пакетный CI для GitHub PR на Apple Silicon" },
    description: {
      en: "Verify and run one local CI workflow for an exact integration PR assembled from several trusted GitHub pull requests.",
      ru: "Проверьте точный интеграционный PR из нескольких доверенных pull request и запустите для него один локальный CI.",
    },
    sections: [
      {
        id: "prepare",
        heading: { en: "Prepare the integration candidate", ru: "Подготовьте интеграционный кандидат" },
        paragraphs: {
          en: [
            "LIRCI v0.8.0 Batch Review requires Git 2.43 or later, authenticated gh with read access to GitHub.com, a dedicated Lima VM and trusted member code. Fetch the complete history of the candidate and member refs.",
            "Prepare an open same-repository integration PR with its own head SHA. LIRCI accepts verified linear replays, an exact preserved stack with an empty final marker, or the explicit --squash-last form for the final PR of an already based stack. For that squash, the candidate parent must be the exact preceding PR head and the candidate tree must equal the last source PR tree.",
          ],
          ru: [
            "Для Batch Review в LIRCI v0.8.0 нужны Git 2.43 или новее, аутентифицированный gh с правом чтения GitHub.com, выделенная Lima VM и доверенный код участников. Загрузите полную историю кандидата и исходных веток.",
            "Подготовьте открытый интеграционный PR в том же репозитории с собственным HEAD. LIRCI поддерживает проверяемый линейный перенос, точное сохранение стека с пустым завершающим коммитом и явный --squash-last для последнего PR уже актуального стека. Для такого squash родитель должен совпасть с HEAD предыдущего PR, а дерево — с деревом последнего исходного PR.",
          ],
        },
      },
      {
        id: "plan-and-review",
        heading: { en: "Generate the manifest and run one diagnostic workflow", ru: "Сформируйте манифест и запустите один диагностический workflow" },
        code: {
          language: "sh",
          snippet: `umask 077
batch_dir=$(mktemp -d)
lirci batch plan --repo . --github-repo owner/project --integration-pr 42 \\
  --pr 17 --pr 23 > "$batch_dir/batch.json"
lirci --lima-home "$lima_home" batch review --repo . \\
  --batch-file "$batch_dir/batch.json" --launcher "$reviewed_launcher_sha" \\
  --manifest lirci.yml --trusted-code --out "$batch_dir/receipt" \\
  > "$batch_dir/review.json"`,
        },
        paragraphs: {
          en: ["Review all code and dependencies before granting --trusted-code. The report binds the receipt to the manifest and gives the diagnostic result and freshness separately. Use batch plan --batch-file to recheck the package when you need a current snapshot. A compatible diagnostic retry can use --resume with a new output directory."],
          ru: ["Проверьте код и зависимости перед передачей --trusted-code. Отчёт связывает квитанцию с манифестом и отдельно показывает результат диагностики и актуальность. Повторно сверяйте пакет через batch plan --batch-file. Совместимый диагностический повтор поддерживает --resume с новым каталогом результата."],
        },
      },
      {
        id: "land",
        heading: { en: "Qualify the integration commit for landing", ru: "Квалифицируйте интеграционный коммит перед посадкой" },
        paragraphs: {
          en: ["Batch Review stays diagnostic. Its result belongs to the integration head and base, with source PRs listed as members. Use the project's ordinary full Attest and approval process for that exact candidate before landing. History-sensitive checks run against the resulting candidate history, including intermediate commits."],
          ru: ["Batch Review даёт диагностику интеграционного HEAD на зафиксированной базе и перечисляет участников. Перед посадкой выполните обычный полный Attest проекта и получите допуск для этого кандидата. Проверки, чувствительные к истории, работают по итоговой истории кандидата, включая промежуточные коммиты."],
        },
        links: [{ label: { en: "Upstream Batch Review specification", ru: "Спецификация Batch Review в репозитории" }, href: "https://github.com/ArtGurianov/lirci/blob/v0.8.0/docs/BATCH-REVIEW.md" }],
      },
    ],
  },
  {
    slug: "getting-started",
    order: 1,
    category: { en: "Quickstart", ru: "Быстрый старт" },
    title: {
      en: "Getting Started on Apple Silicon",
      ru: "Быстрый старт на Apple Silicon",
    },
    description: {
      en: "Four concrete steps: install LIRCI, provision a pinned Ubuntu 24.04 Lima VM, run and inspect your first 5-job workflow, and recover from a controlled failure with resume.",
      ru: "Четыре конкретных шага: установка LIRCI, создание Lima VM с проверенным образом Ubuntu 24.04, первый прогон с inspect и управляемое восстановление через resume.",
    },
    sections: [
      {
        id: "install",
        heading: {
          en: "1. Install LIRCI and prerequisites",
          ru: "1. Установка LIRCI и зависимостей",
        },
        paragraphs: {
          en: [
            "Run these commands from a native arm64 shell on Apple Silicon macOS. Homebrew installs Git and Lima 2.3+ alongside LIRCI. You also need GnuPG (brew install gnupg) to verify the signed Ubuntu cloud image manifest.",
          ],
          ru: [
            "Выполните команды в нативной arm64-оболочке на Apple Silicon macOS. Homebrew установит Git и Lima 2.3+ вместе с LIRCI. Также потребуется GnuPG (brew install gnupg) для проверки подписи образа Ubuntu.",
          ],
        },
        code: {
          label: "sh · Apple Silicon macOS",
          language: "sh",
          snippet: `brew tap artgurianov/tap
brew trust --formula artgurianov/tap/lirci
brew install artgurianov/tap/lirci
brew install gnupg
lirci --version`,
        },
      },
      {
        id: "pin-ubuntu",
        heading: {
          en: "2. Verify Ubuntu and provision the dedicated Lima VM",
          ru: "2. Проверка Ubuntu и создание выделенной Lima VM",
        },
        paragraphs: {
          en: [
            "Clone the matching release tag to get the demo workflow and hardened Lima templates (plain mode, no project or home-directory mounts, no SSH agent forwarding, and networkOpts.hostLoopback: false on Lima 2.3+).",
            "Choose a versioned Ubuntu 24.04 ARM64 cloud image under releases/noble (for example releases/noble/release-YYYYMMDD/ubuntu-24.04-server-cloudimg-arm64.img), download its SHA256SUMS and SHA256SUMS.gpg from the same directory, verify the signature against Canonical's signing key, and export image_path and image_sha256 before starting the VM.",
          ],
          ru: [
            "Клонируйте соответствующий релизный тег, чтобы получить демо-workflow и защищённые шаблоны Lima (plain mode, без монтирования проекта и домашнего каталога, без SSH agent forwarding и с networkOpts.hostLoopback: false на Lima 2.3+).",
            "Выберите версионированный образ Ubuntu 24.04 ARM64 в каталоге releases/noble (например, releases/noble/release-YYYYMMDD/ubuntu-24.04-server-cloudimg-arm64.img), скачайте SHA256SUMS и SHA256SUMS.gpg из того же каталога, проверьте подпись ключом Canonical и задайте переменные image_path и image_sha256 перед стартом VM.",
          ],
        },
        links: [
          {
            label: {
              en: "Canonical: Verify Ubuntu Cloud Image Checksums",
              ru: "Canonical: проверка контрольных сумм Ubuntu Cloud Image",
            },
            href: "https://ubuntu.com/docs/public-images/public-images-how-to/verify-image-checksum/",
          },
          {
            label: {
              en: "Lima network configuration (hostLoopback)",
              ru: "Документация Lima: настройка сети (hostLoopback)",
            },
            href: "https://lima-vm.io/docs/config/network/user/",
          },
        ],
        code: {
          label: "sh · guided VM onboarding (v0.7.0+)",
          language: "sh",
          snippet: `# Export Canonical's verified 40-hex Ubuntu Cloud Image Builder fingerprint first:
export CANONICAL_FINGERPRINT="REPLACE_WITH_VERIFIED_40_HEX_FINGERPRINT"

# Verify Canonical's SHA256SUMS against the pinned GPG fingerprint and start the VM:
lirci vm init \\
  --profile rosetta \\
  --from-ubuntu-sums /path/to/SHA256SUMS \\
  --verify-gpg /path/to/SHA256SUMS.gpg \\
  --gpg-fingerprint "$CANONICAL_FINGERPRINT" \\
  --release-dir releases/noble/release-YYYYMMDD \\
  --start

# Inspect VM configuration, host_loopback, and amd64_binfmt (persisted across reboots):
lirci vm status
lirci doctor --json

# Clone the release tag for the 5-job demo workflow:
git clone --branch "v$(lirci --version)" --depth 1 https://github.com/ArtGurianov/lirci.git lirci-demo
cd lirci-demo`,
        },
      },
      {
        id: "first-run",
        heading: {
          en: "3. Run and inspect your first 5-job workflow",
          ru: "3. Запуск и инспекция первого workflow из 5 jobs",
        },
        paragraphs: {
          en: [
            "Verify the VM with lirci doctor first, then plan, run, and inspect the 5-job demo workflow (which exercises PostgreSQL and AMD64 container jobs). Every run writes to a fresh mode-0700 directory. Exit 0 means pass, 1 means workload failure or partial receipt, and 2 means policy refusal or infrastructure error.",
          ],
          ru: [
            "Сначала проверьте VM через lirci doctor, затем выполните plan, run и inspect для 5-job демо-workflow (с PostgreSQL и AMD64-контейнерами). Каждый запуск пишет в новый приватный каталог (mode 0700). Код 0 — успех, 1 — отказ тестов или частичная квитанция, 2 — отказ политики или инфраструктурная ошибка.",
          ],
        },
        code: {
          label: "sh · plan, run, and inspect",
          language: "sh",
          snippet: `(
  set -eu
  lirci doctor --json
  sha=$(git rev-parse HEAD)
  lirci plan --repo . --sha "$sha" --workflow demo/workflow.yml

  mkdir -p -m 700 .local-ci
  receipt_root=$(mktemp -d .local-ci/demo.XXXXXX)

  lirci run --repo . --sha "$sha" --workflow demo/workflow.yml \\
    --out "$receipt_root/run" --trusted-code --parallel 2

  lirci inspect --repo . --sha "$sha" --workflow demo/workflow.yml \\
    --receipt "$receipt_root/run"
  printf 'Receipt directory: %s\\n' "$receipt_root/run"
)`,
        },
      },
      {
        id: "controlled-resume",
        heading: {
          en: "4. Recover from a controlled failure with resume",
          ru: "4. Управляемый сбой и восстановление через resume",
        },
        paragraphs: {
          en: [
            "Trigger a deterministic failure in the demo's smoke job (exit code 42) while the other four jobs pass. After clearing the fault flag, run lirci resume on the exact same commit: four passing jobs are reused from the verified receipt and only smoke executes again.",
          ],
          ru: [
            "Вызовите детерминированный сбой в job smoke (код 42), пока остальные четыре jobs проходят успешно. После снятия флага сбоя запустите lirci resume на том же коммите: четыре успешные jobs переиспользуются из проверенной квитанции, а заново выполнится только smoke.",
          ],
        },
        code: {
          label: "sh · deterministic fault → resume",
          language: "sh",
          snippet: `(
  set -eu
  export LIMA_HOME="$HOME/.local-ci-runner-lima"
  sha=$(git rev-parse HEAD)
  mkdir -p -m 700 .local-ci
  receipt_root=$(mktemp -d .local-ci/resume.XXXXXX)

  # Inject a synthetic failure in the demo smoke job (exits 42)
  limactl shell --workdir=/tmp local-ci-v01 -- sudo -n mkdir -p /var/lib/local-ci-demo
  limactl shell --workdir=/tmp local-ci-v01 -- sudo -n touch /var/lib/local-ci-demo/fail-on-purpose

  run_exit=0
  lirci run --repo . --sha "$sha" --workflow demo/workflow.yml \\
    --out "$receipt_root/first" --trusted-code --parallel 2 || run_exit=$?

  limactl shell --workdir=/tmp local-ci-v01 -- sudo -n rm /var/lib/local-ci-demo/fail-on-purpose
  test "$run_exit" -eq 1

  # Resume reuses 4 verified passing jobs and reruns only smoke
  lirci resume --repo . --sha "$sha" --workflow demo/workflow.yml \\
    --receipt "$receipt_root/first" --out "$receipt_root/resumed" --trusted-code --parallel 2

  lirci inspect --repo . --sha "$sha" --workflow demo/workflow.yml \\
    --receipt "$receipt_root/resumed" --json
)`,
        },
      },
      {
        id: "rosetta",
        heading: {
          en: "Optional: Rosetta profile for Linux AMD64 builds",
          ru: "Опционально: профиль Rosetta для сборок Linux AMD64",
        },
        paragraphs: {
          en: [
            "To build and run linux/amd64 container images on Apple Silicon, substitute vm/lima-rosetta.yaml.in in step 2. It mounts only Apple's read-only Rosetta runtime at /mnt/lima-rosetta via virtiofs, registers the AMD64 binfmt interpreter, and records the translator SHA-256 in backend_sha256.",
          ],
          ru: [
            "Для сборки и запуска linux/amd64-контейнеров на Apple Silicon используйте vm/lima-rosetta.yaml.in на шаге 2. Шаблон монтирует только read-only транслятор Apple Rosetta в /mnt/lima-rosetta через virtiofs, регистрирует AMD64 binfmt и включает SHA-256 транслятора в backend_sha256.",
          ],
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
      en: "Integrate your own repository: how LIRCI validates GitHub Actions YAML subsets, binds reviewed compat adapters with lirci.yml, and runs selective Review with --job.",
      ru: "Интеграция своего репозитория: валидация подмножества GitHub Actions YAML, compat-адаптеры через lirci.yml и выборочный Review с --job.",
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
          en: "Selective Review with --job",
          ru: "Выборочный Review с --job",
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
      en: "End-to-end schema 2 offline policy, candidate snapshot, sealed SQLite ledger, and exact attest run → resume → verify commands.",
      ru: "Полный пример офлайн-политики schema 2, candidate.json, SQLite-реестра и точных команд attest run → resume → verify.",
    },
    sections: [
      {
        id: "schema-2-policy",
        heading: {
          en: "Complete schema 2 policy & candidate snapshot",
          ru: "Полная политика schema 2 и снимок candidate.json",
        },
        paragraphs: {
          en: [
            "Attested resume stores content-addressed receipts and logs in an operator-owned SQLite ledger (--state), kept strictly outside the candidate repository at mode 0700. Every job allowed for reuse must appear in resume.inputs, and every listed path must be pinned in protected_paths.",
            "Record workflow, normalized plan, and runner digests from lirci plan, and backend_sha256 from lirci doctor --json.",
          ],
          ru: [
            "Attested resume хранит content-addressed квитанции и логи в операторском SQLite-реестре (--state), строго вне репозитория кандидата с правами 0700. Каждая допущенная к переиспользованию job объявляется в resume.inputs, а все перечисленные файлы закрепляются в protected_paths.",
            "Возьмите digests workflow, plan и runner из lirci plan, а backend_sha256 — из lirci doctor --json.",
          ],
        },
        code: {
          label: "json · $control/policy.json (schema 2)",
          language: "json",
          snippet: `{
  "schema": 2,
  "repository": { "provider": "github", "id": 123456789, "target_branch": "main" },
  "workflow": {
    "path": "demo/workflow.yml",
    "sha256": "<workflow-sha256-from-plan>",
    "plan_sha256": "<plan-sha256-from-plan>"
  },
  "execution": {
    "runner_sha256": "<runner-sha256-from-plan>",
    "backend_sha256": "<backend-sha256-from-doctor>"
  },
  "required_jobs": ["lint", "postgres", "image--core", "image--extra", "smoke"],
  "protected_paths": {
    "demo/smoke.sh": "<sha256>",
    "demo/images.lock": "<sha256>",
    "demo/Dockerfile": "<sha256>"
  },
  "max_age_seconds": 900,
  "resume": {
    "max_depth": 3,
    "max_bytes": 16777216,
    "max_job_age_seconds": 900,
    "inputs": {
      "lint": [],
      "postgres": ["demo/images.lock"],
      "image--core": ["demo/images.lock"],
      "image--extra": ["demo/images.lock"]
    }
  }
}`,
        },
      },
      {
        id: "candidate-and-cli",
        heading: {
          en: "Full Run → Resume → Verify walkthrough",
          ru: "Полная последовательность Run → Resume → Verify",
        },
        paragraphs: {
          en: [
            "Save the observed commit metadata in $control/candidate.json (mode 0600), run attest run, resume from the sealed receipt_sha256 after a test failure, and issue a single one-time decision via attest verify. Use attest evidence to inspect the sealed chain read-only without consuming the one-time decision.",
          ],
          ru: [
            "Сохраните снимок коммита в $control/candidate.json (права 0600), выполните attest run, возобновите прогон по запечатанному receipt_sha256 после сбоя и получите одноразовое решение через attest verify. Для чтения цепочки без расходования одноразового решения используйте attest evidence.",
          ],
        },
        code: {
          label: "sh · complete attested resume flow",
          language: "sh",
          snippet: `umask 077
control=$(mktemp -d)
mkdir -m 700 "$control/state"

cat > "$control/candidate.json" <<JSON
{
  "schema": 1,
  "repository_id": 123456789,
  "target_branch": "main",
  "pull_request": 42,
  "head_sha": "$head_sha",
  "base_sha": "$base_sha",
  "observed_at": $(date +%s)
}
JSON

# 0. Advisory read-only preflight before running (zero SQLite writes)
lirci --lima-home "$lima_home" attest preflight \\
  --repo "$candidate_repo" --policy "$control/policy.json" \\
  --candidate "$control/candidate.json" --state "$control/state"

# 1. Initial attempt (if smoke fails, exits 1 and seals receipt_sha256)
lirci --lima-home "$lima_home" attest run \\
  --repo "$candidate_repo" --policy "$control/policy.json" \\
  --candidate "$control/candidate.json" --state "$control/state" \\
  --trusted-code --parallel 2 > "$control/first.json" || true

parent_sha=$(jq -er .receipt_sha256 "$control/first.json")

# 1b. Forecast exact reusable_jobs vs execute_jobs before resuming (read-only)
lirci --lima-home "$lima_home" attest preflight \\
  --repo "$candidate_repo" --policy "$control/policy.json" \\
  --candidate "$control/candidate.json" --state "$control/state" \\
  --parent "$parent_sha"

# 2. Policy-verified resume from the sealed parent
lirci --lima-home "$lima_home" attest resume \\
  --repo "$candidate_repo" --policy "$control/policy.json" \\
  --candidate "$control/candidate.json" --state "$control/state" \\
  --parent "$parent_sha" --trusted-code --parallel 2 > "$control/resumed.json"

request_id=$(jq -er .request_id "$control/resumed.json")

# 3. Read-only inspection (does not consume verify) + one-time decision
lirci attest evidence \\
  --repo "$candidate_repo" --policy "$control/policy.json" \\
  --candidate "$control/candidate.json" --state "$control/state" \\
  --request "$request_id"

lirci attest verify \\
  --repo "$candidate_repo" --policy "$control/policy.json" \\
  --candidate "$control/candidate.json" --state "$control/state" \\
  --request "$request_id"`,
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
      en: "What LIRCI receipts prove, how per-project Lima directories isolate workloads, interrupted-VM recovery, and explicit security boundaries.",
      ru: "Что доказывают квитанции LIRCI, как каталоги Lima изолируют проекты, восстановление после сбоев и явные границы безопасности.",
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
            "Trusted code only: operators explicitly pass --trusted-code. Jobs within one project share that project's dedicated Lima VM and rootful guest Docker daemon — they are not security-isolated from one another. LIRCI is not a sandbox for untrusted PRs.",
            "No project or home-directory mounts, no SSH agent forwarding, no host Docker socket, and hostLoopback: false on Lima 2.3+ templates. The optional Rosetta profile mounts only Apple's read-only runtime at /mnt/lima-rosetta via virtiofs.",
            "Separate --lima-home directories give each project its own VM instance, runner.lock, runtime recovery state, and guest Docker daemon; the controller SQLite ledger is selected separately via --state.",
            "Content-addressed receipts with policy-verified provenance: the host caps logs at 4 MiB per job (256 MiB source archive), writes mode-0600 files, and hashes everything itself. Receipts detect accidental drift and incompatibility — they are not independent hardware attestation.",
          ],
          ru: [
            "Только доверенный код: оператор явно передаёт --trusted-code. Jobs одного проекта разделяют выделенную Lima VM и rootful Docker-демон — они не изолированы друг от друга как недоверенный код. LIRCI не является песочницей для недоверенных PR.",
            "Без монтирования папок проекта и домашнего каталога, без SSH agent forwarding, без хостового Docker-сокета и с hostLoopback: false на Lima 2.3+. Опциональный профиль Rosetta монтирует только read-only runtime Apple в /mnt/lima-rosetta через virtiofs.",
            "Отдельный --lima-home даёт проекту собственный инстанс VM, runner.lock, состояние восстановления runtime и Docker-демон; SQLite-реестр контроллера задаётся отдельно через --state.",
            "Content-addressed квитанции с policy-verified provenance: хост ограничивает логи 4 MiB на job (256 MiB на архив исходников), пишет файлы с правами 0600 и сам считает SHA-256. Квитанции защищают от случайного дрейфа и несовместимости, но не являются независимой аппаратной аттестацией.",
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
  {
    slug: "mcp-server",
    order: 7,
    category: { en: "AI Agents", ru: "AI-агенты" },
    title: {
      en: "MCP Server for AI Coding Agents",
      ru: "MCP-сервер для AI-агентов",
    },
    description: {
      en: "Connect Codex, Claude Code, OpenCode, or Cursor to LIRCI over stdio JSON-RPC 2.0 with fail-closed operator allowlists, secret scrubbing, and opt-in diagnostic resume.",
      ru: "Подключайте Codex, Claude Code, OpenCode или Cursor к LIRCI по stdio JSON-RPC 2.0 с операторскими allowlist, маскировкой секретов и опциональным диагностическим resume.",
    },
    sections: [
      {
        id: "mcp-trust-boundary",
        heading: {
          en: "Operator-controlled trust boundary",
          ru: "Граница доверия под контролем оператора",
        },
        paragraphs: {
          en: [
            "lirci mcp ships as a zero-dependency stdlib JSON-RPC 2.0 server supporting both NDJSON and byte-exact Content-Length framing (MCP 2024-11-05, 2025-03-26, and 2025-06-18). By default it runs read-only and fails closed unless scoped by operator --allowed-repo/--default-repo and --allowed-root flags.",
            "Attestation mutation (attest run/resume/verify) and status publishing (publish-check) are intentionally excluded from MCP so coding agents can diagnose failures and resume diagnostic runs without gaining merge-gate authority.",
          ],
          ru: [
            "lirci mcp работает как stdlib JSON-RPC 2.0 сервер без сторонних зависимостей с поддержкой NDJSON и байтового Content-Length framing (MCP 2024-11-05, 2025-03-26 и 2025-06-18). По умолчанию сервер работает в режиме read-only и закрыт (fail-closed) без операторских флагов --allowed-repo/--default-repo и --allowed-root.",
            "Мутация аттестации (attest run/resume/verify) и публикация статусов (publish-check) намеренно не выставлены в MCP: AI-агент может диагностировать сбои и возобновлять диагностические прогоны, но не выдаёт решения о допуске к merge.",
          ],
        },
        bullets: {
          en: [
            "Default read-only tools: lirci_doctor, lirci_config_show, lirci_compat_plan, lirci_compat_inspect, lirci_job_log, and advisory lirci_attest_preflight.",
            "Opt-in diagnostic execution tools: lirci_compat_run and lirci_compat_resume require starting the server with --allow-execution plus explicit --allowed-repo and --allowed-root.",
            "Use the CLI for batch plan and batch review. The v0.8.0 MCP tool list remains scoped to single-candidate diagnostics and read-only preflight.",
            "Path validation uses FD-anchored O_DIRECTORY | O_NOFOLLOW traversal and refuses path traversal (..), symlinks, and paths inside --lima-home.",
            "Best-effort regex scrubbing masks common token and PEM private-key patterns across all MCP responses and errors (defense-in-depth; never echo production secrets in CI logs).",
          ],
          ru: [
            "Read-only инструменты по умолчанию: lirci_doctor, lirci_config_show, lirci_compat_plan, lirci_compat_inspect, lirci_job_log и advisory lirci_attest_preflight.",
            "Опциональное исполнение: lirci_compat_run и lirci_compat_resume требуют запуска сервера с --allow-execution плюс явными --allowed-repo и --allowed-root.",
            "Запускайте batch plan и batch review через CLI. MCP в v0.8.0 работает с диагностикой одного кандидата и preflight только для чтения.",
            "Проверка путей выполняется через FD-anchored O_DIRECTORY | O_NOFOLLOW и отклоняет path traversal (..), симлинки и пути внутри --lima-home.",
            "Best-effort маскировка скрывает типичные токены и PEM-ключи во всех ответах и ошибках MCP (defense-in-depth; не печатайте продовые секреты в логах CI).",
          ],
        },
        callout: {
          tone: "amber",
          title: {
            en: "trusted_code=true from a model is not independent operator approval",
            ru: "trusted_code=true от модели — не независимое подтверждение оператора",
          },
          body: {
            en: "Real access control rests on operator server flags (--allow-execution, --allowed-repo, --allowed-root, --execution-timeout). MCP tool annotations are informational client hints only.",
            ru: "Реальный контроль доступа задаётся операторскими флагами сервера (--allow-execution, --allowed-repo, --allowed-root, --execution-timeout). Аннотации MCP носят только информационный характер.",
          },
        },
      },
      {
        id: "mcp-client-config",
        heading: {
          en: "Client configuration (Claude Code, OpenCode, Codex, Cursor)",
          ru: "Конфигурация клиента (Claude Code, OpenCode, Codex, Cursor)",
        },
        paragraphs: {
          en: [
            "Keep --lima-home separate from --allowed-root. Start in read-only mode, or add --allow-execution for trusted local repositories where you want your coding agent to run selective --job workflows and resume failed runs.",
          ],
          ru: [
            "Держите --lima-home отдельно от --allowed-root. Начните с режима read-only или добавьте --allow-execution для доверенных локальных репозиториев, где агент может запускать выборочные --job прогоны и выполнять resume.",
          ],
        },
        code: {
          label: "json · MCP server config (diagnostic execution enabled)",
          language: "json",
          snippet: `{
  "mcpServers": {
    "lirci": {
      "command": "/opt/homebrew/bin/lirci",
      "args": [
        "--lima-home", "/Users/you/.config/my-project-ci/lima",
        "mcp",
        "--allow-execution",
        "--default-repo", "/Users/you/Projects/my-project",
        "--allowed-root", "/Users/you/.config/my-project-ci/receipts",
        "--execution-timeout", "1800"
      ]
    }
  }
}`,
        },
      },
    ],
  },
];

export function getDocBySlug(slug: string): DocPage | undefined {
  return DOC_PAGES.find((page) => page.slug === slug);
}
