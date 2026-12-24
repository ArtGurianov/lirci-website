import type { AppLocale } from "@/i18n/routing";

export interface FaqItem {
  id: string;
  q: Record<AppLocale, string>;
  a: Record<AppLocale, string>;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "batch-ci",
    q: {
      en: "How do I run one CI workflow for several GitHub pull requests?",
      ru: "Как запустить один CI-прогон для нескольких pull request в GitHub?",
    },
    a: {
      en: "Prepare a same-repository integration PR, run lirci batch plan with the member PR numbers in order, and pass the manifest to lirci batch review. The workflow runs locally on the exact integration commit and LIRCI checks the GitHub refs again afterwards. The report applies to the combined candidate. A project can separately attest and land that candidate using its own approval policy.",
      ru: "Соберите интеграционный PR в том же репозитории, передайте номера участников по порядку в lirci batch plan и запустите lirci batch review с полученным манифестом. Workflow выполняется локально на точном интеграционном коммите. После прогона LIRCI повторно сверяет ссылки GitHub. Результат относится к пакету, для его посадки можно отдельно выполнить аттестацию по правилам проекта.",
    },
  },
  {
    id: "what-is-lirci",
    q: {
      en: "What is LIRCI and who is it built for?",
      ru: "Что такое LIRCI и для кого он создан?",
    },
    a: {
      en: "LIRCI (Local, Isolated, Resumable CI) is an open-source Apache-2.0 CI runner for Apple Silicon macOS. It executes a supported subset of GitHub Actions workflows against an exact local Git commit inside a dedicated per-project Lima Linux VM, records content-addressed SHA-256 receipts, and lets you resume failed runs without re-executing policy-verified jobs. It is built for engineers and AI-assisted workflows running heavy test suites on private repositories who want to use their Mac's compute instead of burning cloud CI minutes.",
      ru: "LIRCI (Local, Isolated, Resumable CI) — это open-source CI-раннер под лицензией Apache-2.0 для Mac на Apple Silicon. Он запускает поддерживаемое подмножество GitHub Actions workflow на точном локальном Git-коммите внутри выделенной на проект Lima Linux VM, записывает content-addressed SHA-256 квитанции и позволяет возобновлять упавшие прогоны без повторения проверенных политикой jobs. Инструмент создан для инженеров и AI-assisted разработки с тяжёлыми тестами в приватных репозиториях.",
    },
  },
  {
    id: "vs-github-actions-rerun",
    q: {
      en: "GitHub Actions already has “Re-run failed jobs” and caching. How is LIRCI different?",
      ru: "В GitHub Actions уже есть «Re-run failed jobs» и кэширование. В чём отличие LIRCI?",
    },
    a: {
      en: "GitHub Actions can indeed re-run failed jobs on a pushed commit and cache dependencies. The difference is where execution happens and how reuse is checked: GitHub re-runs still run in the cloud, consume billed minutes on private repositories, and require pushing to GitHub. LIRCI runs locally on your Apple Silicon Mac with no Git hosting account required and $0 cloud minutes. Jobs run inside your dedicated project Lima VM (with per-job internal networks and disposable storage for test services), and in Attested Resume (schema 2) LIRCI only reuses jobs whose explicit input allowlist, commit SHA, workflow digest, VM generation, and max age pass offline policy verification.",
      ru: "В GitHub Actions действительно есть перезапуск упавших jobs и кэш зависимостей. Разница в месте исполнения и модели проверки: перезапуски в GitHub всё равно идут в облаке, расходуют лимиты приватного репозитория и требуют пуша. LIRCI работает локально на вашем Apple Silicon Mac без обязательного хостинг-аккаунта и за $0 облачных минут. Jobs выполняются в выделенной на проект Lima VM (с отдельными сетями и эфемерным хранилищем для тестовых сервисов), а в Attested Resume (schema 2) LIRCI переиспользует только jobs, чьи allowlist входов, SHA коммита, digest workflow, поколение VM и срок годности прошли офлайн-проверку политики.",
    },
  },
  {
    id: "untrusted-prs",
    q: {
      en: "Is LIRCI a sandbox for untrusted pull requests from public forks?",
      ru: "Является ли LIRCI песочницей для недоверенных pull request из публичных форков?",
    },
    a: {
      en: "No. LIRCI is explicitly built for trusted code only and requires passing --trusted-code. Jobs within a project share the dedicated Lima VM and its rootful guest Docker daemon — they are not security-isolated from one another, and receipts are not independent hardware attestation. Never run untrusted external PRs or store production credentials inside a LIRCI VM; use ephemeral cloud CI runners for untrusted forks.",
      ru: "Нет. LIRCI явно предназначен только для доверенного кода и требует флага --trusted-code. Jobs внутри одного проекта разделяют выделенную Lima VM и её rootful Docker-демон — они не изолированы друг от друга как недоверенный код, а квитанции не являются независимой аппаратной аттестацией. Никогда не запускайте недоверенные внешние PR и не храните production-секреты в VM LIRCI — для публичных форков используйте эфемерный облачный CI.",
    },
  },
  {
    id: "platforms-and-rosetta",
    q: {
      en: "Does LIRCI support Linux AMD64 Docker builds on Apple Silicon?",
      ru: "Поддерживает ли LIRCI сборку Linux AMD64 Docker-образов на Apple Silicon?",
    },
    a: {
      en: "Yes. LIRCI ships an optional Rosetta Lima VM profile (vm/lima-rosetta.yaml.in) that mounts only Apple's read-only Rosetta runtime at /mnt/lima-rosetta via virtiofs and registers the AMD64 binfmt interpreter inside the ARM64 Ubuntu guest, while keeping project and home-directory mounts disabled and blocking guest access to macOS loopback (hostLoopback: false).",
      ru: "Да. В LIRCI входит опциональный Rosetta-профиль Lima VM (vm/lima-rosetta.yaml.in): он монтирует только read-only транслятор Apple Rosetta в /mnt/lima-rosetta через virtiofs и регистрирует AMD64 binfmt внутри ARM64 Ubuntu, оставляя монтирование папок проекта и домашнего каталога отключённым и блокируя доступ гостя к loopback macOS (hostLoopback: false).",
    },
  },
  {
    id: "selective-review",
    q: {
      en: "How does selective Review (--job) work?",
      ru: "Как работает выборочный Review (--job)?",
    },
    a: {
      en: "You can pass repeatable --job JOB flags to lirci compat plan, run, inspect, and resume. LIRCI validates the full workflow first, selects all expanded matrix cases of the requested job groups, pulls in transitive needs automatically, and binds the resulting graph into plan_sha256. Attestation always evaluates the complete policy-required graph so selective Review can never weaken merge or release verification.",
      ru: "В lirci compat plan, run, inspect и resume можно передавать повторяемый флаг --job JOB. LIRCI сначала валидирует весь workflow, выбирает все развёрнутые кейсы матрицы запрошенных групп, автоматически подтягивает транзитивные needs и включает итоговый граф в plan_sha256. При этом Attest всегда проверяет полный обязательный граф из политики — выборочный Review не ослабляет финальный допуск.",
    },
  },
  {
    id: "providers-and-enforce",
    q: {
      en: "Which Git providers are supported, and is required merge-gate enforcement ready?",
      ru: "Какие Git-провайдеры поддерживаются и готов ли обязательный merge-gate (Enforce)?",
    },
    a: {
      en: "Local execution and offline policy verification require no Git hosting account at all. Optional Advisory publication supports GitHub Checks (works on GitHub Free via a GitHub App), GitLab.com external commit statuses, and Bitbucket Cloud build statuses. Required merge-gate enforcement remains explicitly experimental — LIRCI publishes advisory decisions unless wrapped by your own trusted host controller.",
      ru: "Локальный запуск и офлайн-верификация политики вообще не требуют хостинг-аккаунта. Опциональная Advisory-публикация поддерживает GitHub Checks (работает даже на GitHub Free через GitHub App), внешние статусы коммитов GitLab.com и build statuses Bitbucket Cloud. Обязательный merge-gate (Enforce) остаётся экспериментальным — LIRCI публикует advisory-решения, если поверх него не подключён ваш доверенный хостовый контроллер.",
    },
  },
];
