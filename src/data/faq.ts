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
      en: "Can I run one diagnostic review for multiple GitHub PRs?",
      ru: "Как проверить несколько GitHub PR одним диагностическим прогоном?",
    },
    a: {
      en: "Batch Review v0.8.0 reads 2–12 trusted PRs in one GitHub.com repository, up to 128 source commits. Prepare a separate integration PR, run lirci batch plan and pass the manifest to lirci batch review. A pass covers the integration SHA and its pinned base. Each member has standalone_tested: false. LIRCI checks freshness and leaves required checks, status publication and merging to your project.",
      ru: "Batch Review v0.8.0 поддерживает 2–12 доверенных PR одного репозитория GitHub.com и до 128 исходных коммитов. Подготовьте отдельный интеграционный PR, выполните lirci batch plan и передайте манифест в lirci batch review. PASS относится к общему SHA и зафиксированной базе. У каждого участника стоит standalone_tested: false. LIRCI проверяет актуальность пакета. Обязательные проверки, публикацию статусов и слияние контролирует проект.",
    },
  },
  {
    id: "batch-time",
    q: {
      en: "How much time did batching save after retries?",
      ru: "Сколько времени сэкономили с учётом упавших прогонов?",
    },
    a: {
      en: "For 11 PRs split into two integration candidates, four full Attest runs included two failures. The measured interval was 1h 48m 40s including fixes between runs. Against an assumed 11 sequential checks at 35 minutes each, that is about 4h 36m saved. The queue went straight to Attest. Budget any separate diagnostic Review as additional time.",
      ru: "Для 11 PR в двух пакетах понадобилось четыре полных Attest, включая две неудачные попытки. С исправлениями между запусками прошло 1 ч 48 мин 40 с. При допущении, что 11 отдельных проверок шли бы по очереди по 35 минут, выигрыш составил примерно 4 ч 36 мин. Пакеты прошли сразу Attest. Если нужен отдельный диагностический Review, добавьте его время.",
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
      en: "GitHub Actions can indeed re-run failed jobs on a pushed commit and cache dependencies. The difference is where execution happens and how reuse is checked: GitHub re-runs still run in the cloud, consume billed minutes on private repositories, and require pushing to GitHub. Single-commit checks can run on your Mac without a hosting account. Batch Review needs read access to GitHub.com. Jobs run inside your dedicated project Lima VM (with per-job internal networks and disposable storage for test services), and in Attested Resume (schema 2) LIRCI only reuses jobs whose explicit input allowlist, commit SHA, workflow digest, VM generation, and max age pass offline policy verification.",
      ru: "В GitHub Actions действительно есть перезапуск упавших jobs и кэш зависимостей. Разница в месте исполнения и модели проверки: перезапуски в GitHub всё равно идут в облаке, расходуют лимиты приватного репозитория и требуют пуша. Для проверки одного коммита на Mac аккаунт хостинга не нужен. Batch Review нужен доступ на чтение GitHub.com. Jobs выполняются в выделенной на проект Lima VM (с отдельными сетями и эфемерным хранилищем для тестовых сервисов), а в Attested Resume (schema 2) LIRCI переиспользует только jobs, чьи allowlist входов, SHA коммита, digest workflow, поколение VM и срок годности прошли офлайн-проверку политики.",
    },
  },
  {
    id: "untrusted-prs",
    q: {
      en: "Is LIRCI a sandbox for untrusted pull requests from public forks?",
      ru: "Является ли LIRCI песочницей для недоверенных pull request из публичных форков?",
    },
    a: {
      en: "No. LIRCI is not a security boundary. Run only trusted source and dependencies in a dedicated project VM. Jobs share the VM and its rootful Docker daemon. Review the VM configuration, keep sensitive host directories unmounted and keep credentials, SSH agents and the host Docker socket out of reach. The --trusted-code flag records your decision. It cannot make untrusted code safe.",
      ru: "Нет. LIRCI не служит границей безопасности. Запускайте только доверенный код и проверенные зависимости в выделенной VM проекта. Задания делят VM и Docker с правами root. Проверьте конфигурацию VM, исключите доступ к приватным каталогам хоста, секретам, SSH-агенту и сокету Docker хоста. Флаг --trusted-code фиксирует ваше решение доверять коду.",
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
      en: "Local single-commit workflows and offline verification work without a hosting account. Batch Review v0.8.0 reads GitHub.com only, via authenticated gh. Advisory publishing is separate and supports GitHub Checks, GitLab.com external commit statuses and Bitbucket Cloud build statuses. Required merge enforcement is experimental.",
      ru: "Для локальной проверки одного коммита и офлайн-верификации аккаунт на хостинге не нужен. Batch Review v0.8.0 читает только GitHub.com через авторизованный gh. Отдельная команда публикации рекомендательных статусов поддерживает GitHub Checks, статусы GitLab.com и Bitbucket Cloud. Обязательная блокировка слияния пока экспериментальна.",
    },
  },
];
