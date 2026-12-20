import type { AppLocale } from "@/i18n/routing";

export interface FaqItem {
  id: string;
  q: Record<AppLocale, string>;
  a: Record<AppLocale, string>;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "what-is-lirci",
    q: {
      en: "What is LIRCI and who is it built for?",
      ru: "Что такое LIRCI и для кого он создан?",
    },
    a: {
      en: "LIRCI (Local, Isolated, Resumable CI) is an open-source Apache-2.0 CI runner for Apple Silicon macOS. It executes a supported subset of GitHub Actions workflows against an exact local Git commit inside a dedicated Lima Linux VM, produces SHA-256 local receipts, and lets you resume failed runs without re-executing verified jobs. It is designed for engineers and AI-assisted workflows running heavy test suites on private repositories who want to use their Mac's compute instead of burning cloud CI minutes.",
      ru: "LIRCI (Local, Isolated, Resumable CI) — это open-source CI-раннер под лицензией Apache-2.0 для Mac на Apple Silicon. Он запускает поддерживаемое подмножество GitHub Actions workflow на точном локальном Git-коммите внутри выделенной Lima Linux VM, формирует локальные SHA-256 квитанции и позволяет возобновлять упавшие прогоны без повторения проверенных jobs. Инструмент создан для инженеров и AI-assisted разработки с большим объёмом тестов в приватных репозиториях.",
    },
  },
  {
    id: "vs-github-actions-rerun",
    q: {
      en: "GitHub Actions already has “Re-run failed jobs” and caching. How is LIRCI different?",
      ru: "В GitHub Actions уже есть «Re-run failed jobs» и кэширование. В чём отличие LIRCI?",
    },
    a: {
      en: "GitHub Actions can indeed re-run failed jobs on a pushed commit and cache dependencies. The difference is where execution happens and how reuse is verified: GitHub re-runs still run in the cloud, consume billed minutes on private repositories, and require pushing to GitHub. LIRCI runs 100% locally on your Apple Silicon Mac at zero cloud cost, isolates each job in a dedicated Lima VM with ephemeral PostgreSQL/Redis services, and in Attested Resume (schema 2) only reuses jobs whose explicit input allowlist, commit SHA, workflow digest, VM generation, and max age pass offline cryptographic verification.",
      ru: "В GitHub Actions действительно есть перезапуск упавших jobs и кэш зависимостей. Разница в месте исполнения и модели проверки: перезапуски в GitHub всё равно идут в облаке, расходуют лимиты приватного репозитория и требуют пуша. LIRCI работает 100% локально на вашем Apple Silicon Mac за $0 облачных минут, изолирует jobs в выделенной Lima VM с эфемерными PostgreSQL/Redis, а в режиме Attested Resume (schema 2) переиспользует только те jobs, чьи явный allowlist входов, SHA коммита, digest workflow, поколение VM и срок годности прошли офлайн-проверку.",
    },
  },
  {
    id: "untrusted-prs",
    q: {
      en: "Can I use LIRCI to run untrusted pull requests from public forks?",
      ru: "Можно ли запускать через LIRCI недоверенные pull request из публичных форков?",
    },
    a: {
      en: "No. LIRCI is explicitly built for trusted code only and requires passing --trusted-code. Workflows can control the guest Docker daemon inside the dedicated Lima VM, and jobs within one VM share that guest daemon and cache. Never run untrusted external PRs or place production credentials inside a LIRCI VM — use ephemeral cloud CI runners for untrusted forks.",
      ru: "Нет. LIRCI явно предназначен только для доверенного кода и требует флага --trusted-code. Workflow может управлять гостевым Docker-демоном внутри выделенной Lima VM, а jobs внутри одной VM разделяют этот демон и кэш. Не запускайте недоверенные внешние PR и не храните production-секреты в VM LIRCI — для публичных форков используйте эфемерный облачный CI.",
    },
  },
  {
    id: "platforms-and-rosetta",
    q: {
      en: "Does LIRCI support Linux AMD64 Docker builds on Apple Silicon?",
      ru: "Поддерживает ли LIRCI сборку Linux AMD64 Docker-образов на Apple Silicon?",
    },
    a: {
      en: "Yes. LIRCI ships an optional Rosetta Lima VM profile (vm/lima-rosetta.yaml.in) that mounts Apple's read-only Rosetta translator at /mnt/lima-rosetta via virtiofs and registers the AMD64 binfmt interpreter inside the ARM64 Ubuntu guest while keeping all other host shares disabled and blocking guest access to macOS loopback (hostLoopback: false).",
      ru: "Да. В LIRCI входит опциональный Rosetta-профиль Lima VM (vm/lima-rosetta.yaml.in): он монтирует read-only транслятор Apple Rosetta в /mnt/lima-rosetta через virtiofs и регистрирует AMD64 binfmt внутри ARM64 Ubuntu, оставляя все остальные хост-шары отключёнными и блокируя доступ гостя к loopback macOS (hostLoopback: false).",
    },
  },
  {
    id: "selective-review",
    q: {
      en: "How does selective Review (--job) work in v0.6.0?",
      ru: "Как работает выборочный Review (--job) в v0.6.0?",
    },
    a: {
      en: "In v0.6.0 you can pass repeatable --job JOB flags to lirci compat plan, run, inspect, and resume. LIRCI validates the full workflow first, selects all expanded matrix cases of the requested job groups, pulls in transitive needs automatically, and binds the resulting graph into plan_sha256. Attestation always evaluates the complete policy-required graph so selective Review can never weaken merge or release verification.",
      ru: "В v0.6.0 в lirci compat plan, run, inspect и resume можно передавать повторяемый флаг --job JOB. LIRCI сначала валидирует весь workflow, выбирает все развёрнутые кейсы матрицы запрошенных групп, автоматически подтягивает транзитивные needs и включает итоговый граф в plan_sha256. При этом Attest всегда проверяет полный обязательный граф из политики — выборочный Review не ослабляет финальный допуск.",
    },
  },
  {
    id: "providers-and-enforce",
    q: {
      en: "Which Git providers are supported, and is required merge-gate enforcement ready?",
      ru: "Какие Git-провайдеры поддерживаются и готов ли обязательный merge-gate (Enforce)?",
    },
    a: {
      en: "The core runner and offline attestation require no hosting account at all. Optional Advisory publication supports GitHub Checks (works on GitHub Free via a GitHub App), GitLab.com external commit statuses, and Bitbucket Cloud build statuses. Required merge-gate enforcement remains explicitly experimental in v0.6.0 — LIRCI publishes advisory decisions unless wrapped by your own trusted host controller.",
      ru: "Ядро раннера и офлайн-аттестация вообще не требуют облачного аккаунта. Опциональная Advisory-публикация поддерживает GitHub Checks (работает даже на GitHub Free через GitHub App), внешние статусы коммитов GitLab.com и build statuses Bitbucket Cloud. Обязательный merge-gate (Enforce) в v0.6.0 остаётся экспериментальным — LIRCI публикует advisory-решения, если поверх него не подключён ваш доверенный хостовый контроллер.",
    },
  },
];
