import type { AppLocale } from "@/i18n/routing";
import { LIRCI_VERSION } from "@/lib/site";

export type CompetitorCategory = "local" | "engine" | "cloud";

export type CapabilityTone = "yes" | "partial" | "no";

export interface CapabilityCell {
  label: Record<AppLocale, string>;
  tone: CapabilityTone;
}

export interface CapabilityAxisRow {
  id: string;
  capability: Record<AppLocale, string>;
  lirci: CapabilityCell;
  act: CapabilityCell;
  ghaCloud: CapabilityCell;
  ghaSelfHosted: CapabilityCell;
  dagger: CapabilityCell;
}

export const CAPABILITY_AXES: CapabilityAxisRow[] = [
  {
    id: "pr-batch",
    capability: {
      en: "PR batch checks",
      ru: "Пакетная проверка PR",
    },
    lirci: {
      label: { en: "GitHub.com only · diagnostic Batch Review", ru: "Только GitHub.com · диагностика пакета" },
      tone: "yes",
    },
    act: { label: { en: "Operator assembles the checkout", ru: "Ветку собирает оператор" }, tone: "partial" },
    ghaCloud: { label: { en: "Merge Queue · requires merge_group", ru: "Merge Queue · нужен merge_group" }, tone: "yes" },
    ghaSelfHosted: { label: { en: "Runs configured merge_group jobs", ru: "Выполняет настроенные задания merge_group" }, tone: "yes" },
    dagger: { label: { en: "Caller supplies the source", ru: "Исходники задаёт вызывающий пайплайн" }, tone: "partial" },
  },
  {
    id: "local-no-push",
    capability: {
      en: "Local execution without pushing",
      ru: "Локальное исполнение без push",
    },
    lirci: { label: { en: "Local runs; Batch needs GitHub.com refs", ru: "Локально; для Batch нужны ветки на GitHub.com" }, tone: "yes" },
    act: { label: { en: "Yes", ru: "Да" }, tone: "yes" },
    ghaCloud: { label: { en: "No", ru: "Нет" }, tone: "no" },
    ghaSelfHosted: {
      label: { en: "Not built-in", ru: "Штатно нет" },
      tone: "no",
    },
    dagger: { label: { en: "Yes", ru: "Да" }, tone: "yes" },
  },
  {
    id: "provider-independence",
    capability: {
      en: "Git provider independence",
      ru: "Независимость от Git-провайдера",
    },
    lirci: { label: { en: "Yes", ru: "Да" }, tone: "yes" },
    act: { label: { en: "Partial", ru: "Частично" }, tone: "partial" },
    ghaCloud: { label: { en: "No (GitHub)", ru: "Нет (GitHub)" }, tone: "no" },
    ghaSelfHosted: {
      label: { en: "No (GitHub)", ru: "Нет (GitHub)" },
      tone: "no",
    },
    dagger: { label: { en: "Yes", ru: "Да" }, tone: "yes" },
  },
  {
    id: "job-reuse",
    capability: {
      en: "Job-level result reuse",
      ru: "Переиспользование результатов jobs",
    },
    lirci: { label: { en: "Yes", ru: "Да" }, tone: "yes" },
    act: {
      label: { en: "Mutable --reuse only", ru: "Не аналог attested resume" },
      tone: "partial",
    },
    ghaCloud: {
      label: { en: "Yes (re-run failed)", ru: "Да (re-run failed)" },
      tone: "yes",
    },
    ghaSelfHosted: {
      label: { en: "Yes (via GitHub)", ru: "Да (через GitHub)" },
      tone: "yes",
    },
    dagger: {
      label: { en: "Via operation cache", ru: "Через кэш операций" },
      tone: "partial",
    },
  },
  {
    id: "offline-policy-provenance",
    capability: {
      en: "Offline policy-verified provenance for reused results",
      ru: "Офлайн-верификация происхождения переиспользованных результатов по политике",
    },
    lirci: { label: { en: "Built-in", ru: "Да (встроено)" }, tone: "yes" },
    act: { label: { en: "No built-in", ru: "Нет штатного" }, tone: "no" },
    ghaCloud: { label: { en: "No built-in", ru: "Нет штатного" }, tone: "no" },
    ghaSelfHosted: {
      label: { en: "No built-in", ru: "Нет штатного" },
      tone: "no",
    },
    dagger: { label: { en: "No built-in", ru: "Нет штатного" }, tone: "no" },
  },
  {
    id: "gha-yaml",
    capability: {
      en: "Reuse existing GitHub Actions YAML",
      ru: "Использование существующего GitHub Actions YAML",
    },
    lirci: {
      label: { en: "Yes (subset)", ru: "Да (подмножество)" },
      tone: "partial",
    },
    act: { label: { en: "Yes (broad subset)", ru: "Да" }, tone: "yes" },
    ghaCloud: { label: { en: "Native", ru: "Нативно" }, tone: "yes" },
    ghaSelfHosted: { label: { en: "Native", ru: "Нативно" }, tone: "yes" },
    dagger: {
      label: { en: "Requires SDK rewrite", ru: "Требуется адаптация" },
      tone: "no",
    },
  },
  {
    id: "managed-vm",
    capability: {
      en: "Managed per-project Lima VM isolation",
      ru: "Управляемая проектная Lima VM",
    },
    lirci: { label: { en: "Built-in", ru: "Встроено" }, tone: "yes" },
    act: {
      label: { en: "External setup", ru: "Внешняя настройка" },
      tone: "no",
    },
    ghaCloud: {
      label: { en: "Cloud ephemeral VM", ru: "Облачная VM" },
      tone: "yes",
    },
    ghaSelfHosted: {
      label: { en: "External setup", ru: "Внешняя настройка" },
      tone: "no",
    },
    dagger: {
      label: { en: "External setup", ru: "Внешняя настройка" },
      tone: "no",
    },
  },
  {
    id: "multi-provider-publish",
    capability: {
      en: "Publish Advisory results across Git providers",
      ru: "Публикация результатов в разные Git-провайдеры",
    },
    lirci: {
      label: { en: "Built-in (GH/GL/BB)", ru: "Встроено (GH/GL/BB)" },
      tone: "yes",
    },
    act: {
      label: { en: "External integration", ru: "Внешняя интеграция" },
      tone: "no",
    },
    ghaCloud: { label: { en: "GitHub only", ru: "Только GitHub" }, tone: "no" },
    ghaSelfHosted: {
      label: { en: "GitHub only", ru: "Только GitHub" },
      tone: "no",
    },
    dagger: {
      label: { en: "External integration", ru: "Внешняя интеграция" },
      tone: "no",
    },
  },
  {
    id: "cross-platform",
    capability: {
      en: "Cross-platform host OS support",
      ru: "Кроссплатформенность (Linux / Win / Mac)",
    },
    lirci: {
      label: { en: "Limited (Apple Silicon)", ru: "Ограничена (Apple Silicon)" },
      tone: "partial",
    },
    act: { label: { en: "Broad", ru: "Широкая" }, tone: "yes" },
    ghaCloud: { label: { en: "Broad", ru: "Широкая" }, tone: "yes" },
    ghaSelfHosted: { label: { en: "Broad", ru: "Широкая" }, tone: "yes" },
    dagger: { label: { en: "Broad", ru: "Широкая" }, tone: "yes" },
  },
];

export interface CompetitorRow {
  id: string;
  name: string;
  url: string;
  sourceLabel: string;
  sourceUrl: string;
  category: CompetitorCategory;
  highlight?: boolean;
  status: Record<AppLocale, string>;
  statusTone: "active" | "deprecated" | "warning";
  pricing: Record<AppLocale, string>;
  isolation: Record<AppLocale, string>;
  workflow: Record<AppLocale, string>;
  resumability: Record<AppLocale, string>;
  offlineAndProviders: Record<AppLocale, string>;
  appleSiliconAmd64: Record<AppLocale, string>;
  honestStrength: Record<AppLocale, string>;
}

export const COMPARISON_VERIFIED_DATE: Record<AppLocale, string> = {
  en: "Facts & pricing verified December 2026",
  ru: "Факты и тарифы проверены в декабре 2026",
};

export const COMPETITORS: CompetitorRow[] = [
  {
    id: "lirci",
    name: "LIRCI",
    url: "https://github.com/ArtGurianov/lirci",
    sourceLabel: "LIRCI Trust & Evidence",
    sourceUrl: `https://github.com/ArtGurianov/lirci/blob/v${LIRCI_VERSION}/docs/TRUST.md`,
    category: "local",
    highlight: true,
    status: {
      en: `Active (v${LIRCI_VERSION})`,
      ru: `Активен (v${LIRCI_VERSION})`,
    },
    statusTone: "active",
    pricing: {
      en: "Apache-2.0 · $0 cloud minutes (runs on your Mac)",
      ru: "Apache-2.0 · $0 облачных минут (работает на вашем Mac)",
    },
    isolation: {
      en: "Dedicated Lima Linux VM per project (hostLoopback: false; no project/home mounts; optional read-only Rosetta mount); per-job networks for test services",
      ru: "Выделенная Lima Linux VM на проект (hostLoopback: false; без монтирования проекта/хоста; опциональный read-only Rosetta); отдельные сети для тестовых сервисов",
    },
    workflow: {
      en: "Supported GitHub Actions YAML subset + reviewed compat adapters & --job selective Review",
      ru: "Поддерживаемое подмножество GitHub Actions YAML + compat-адаптеры и выборочный --job Review",
    },
    resumability: {
      en: "Content-addressed local receipts + policy-verified attested resume on exact commit SHA (input allowlist, depth & age limits)",
      ru: "Content-addressed локальные квитанции + attested resume по политике на точном SHA (allowlist входов, глубина и TTL)",
    },
    offlineAndProviders: {
      en: "No Git hosting account required for local runs & offline verification · Optional Advisory publish to GitHub, GitLab.com & Bitbucket Cloud",
      ru: "Локальный запуск и офлайн-проверка без хостинг-аккаунта · Опциональный Advisory-вывод в GitHub, GitLab.com и Bitbucket Cloud",
    },
    appleSiliconAmd64: {
      en: "Native Apple Silicon + built-in read-only Rosetta 2 profile for linux/amd64 Docker builds",
      ru: "Нативный Apple Silicon + встроенный read-only профиль Rosetta 2 для сборок Docker linux/amd64",
    },
    honestStrength: {
      en: "Best fit for verifiable local job reuse on Apple Silicon; trusted code only, Enforce experimental",
      ru: "Оптимален для проверяемого локального переиспользования jobs на Apple Silicon; только доверенный код, Enforce экспериментальный",
    },
  },
  {
    id: "act",
    name: "nektos/act",
    url: "https://github.com/nektos/act",
    sourceLabel: "nektos/act docs",
    sourceUrl: "https://nektosact.com",
    category: "local",
    status: { en: "Active", ru: "Активен" },
    statusTone: "active",
    pricing: { en: "MIT · $0 cloud minutes", ru: "MIT · $0 облачных минут" },
    isolation: {
      en: "Host Docker daemon containers (mounts host socket by default; shares host Docker VM)",
      ru: "Контейнеры хостового Docker (по умолчанию пробрасывает сокет хоста; общая Docker VM)",
    },
    workflow: {
      en: "GitHub Actions YAML subset (broad syntax emulation; services & large images often need tuning)",
      ru: "Подмножество GitHub Actions YAML (широкая эмуляция; services и тяжёлые образы часто требуют настройки)",
    },
    resumability: {
      en: "Manual single-job targeting (-j) & mutable --reuse containers; no receipts or provenance checks",
      ru: "Ручной запуск одной job (-j) и мутабельный --reuse контейнеров; без квитанций и проверки происхождения",
    },
    offlineAndProviders: {
      en: "Local once images/actions cached · GitHub Actions YAML only",
      ru: "Локально после кэширования образов · Только формат GitHub Actions",
    },
    appleSiliconAmd64: {
      en: "Manual --container-architecture linux/amd64 via host Docker Desktop / Colima emulation",
      ru: "Ручной флаг --container-architecture linux/amd64 через эмуляцию хостового Docker",
    },
    honestStrength: {
      en: "Beats LIRCI on quick first run, cross-platform support (Linux/Win/Mac), and broader GHA syntax emulation",
      ru: "Превосходит LIRCI по простоте первого запуска, кроссплатформенности (Linux/Win/Mac) и широте GHA-синтаксиса",
    },
  },
  {
    id: "dagger",
    name: "Dagger",
    url: "https://dagger.io",
    sourceLabel: "Dagger docs",
    sourceUrl: "https://docs.dagger.io",
    category: "engine",
    status: { en: "Active", ru: "Активен" },
    statusTone: "active",
    pricing: {
      en: "Apache-2.0 core ($0 local) · Dagger Cloud $0–$200+/mo",
      ru: "Apache-2.0 ядро ($0 локально) · Dagger Cloud $0–$200+/мес",
    },
    isolation: {
      en: "Custom Dagger Engine container (v0.21+) running on host Docker / Podman / Colima",
      ru: "Собственный движок Dagger (с v0.21+) в контейнере поверх хостового Docker / Podman / Colima",
    },
    workflow: {
      en: "Custom programmable SDKs (Go, TypeScript, Python, etc.) — requires rewriting YAML pipelines",
      ru: "Собственные SDK (Go, TypeScript, Python и др.) — требует переписать YAML-пайплайны в код",
    },
    resumability: {
      en: "Content-addressed DAG operation cache in Dagger Engine; no GHA YAML receipts or offline attestation policies",
      ru: "Content-addressed кэш операций DAG в Dagger Engine; без GHA YAML-квитанций и офлайн-политик аттестации",
    },
    offlineAndProviders: {
      en: "Local parity once cached · Provider-agnostic (runs inside any CI)",
      ru: "Локальный паритет при кэше · Провайдеро-независимый (запускается в любом CI)",
    },
    appleSiliconAmd64: {
      en: "Multi-platform container calls via host container runtime binfmt (QEMU / Rosetta)",
      ru: "Мультиплатформенные вызовы через binfmt хостового Docker (QEMU / Rosetta)",
    },
    honestStrength: {
      en: "Beats LIRCI on step-level caching granularity, typed SDKs, cross-platform reach, and module ecosystem",
      ru: "Превосходит LIRCI по гранулярности кэша операций, типизированным SDK, кроссплатформенности и экосистеме",
    },
  },
  {
    id: "earthly",
    name: "Earthly (EarthBuild)",
    url: "https://github.com/EarthBuild/earthbuild",
    sourceLabel: "EarthBuild fork",
    sourceUrl: "https://github.com/EarthBuild/earthbuild",
    category: "engine",
    status: {
      en: "Vendor unmaintained (Jul 2025) · Community fork",
      ru: "Вендор закрыл поддержку (июль 2025) · Форк EarthBuild",
    },
    statusTone: "warning",
    pricing: {
      en: "MPL-2.0 · Earthly Cloud shut down Jul 2025",
      ru: "MPL-2.0 · Earthly Cloud закрыт в июле 2025",
    },
    isolation: {
      en: "BuildKit daemon container (earthly-buildkitd) on host Docker / Podman",
      ru: "Контейнер BuildKit (earthly-buildkitd) поверх хостового Docker / Podman",
    },
    workflow: {
      en: "Custom Earthfile DSL (Dockerfile + Makefile hybrid) — not GitHub Actions YAML",
      ru: "Собственный DSL Earthfile (гибрид Dockerfile + Makefile) — не совместим с GitHub Actions YAML",
    },
    resumability: {
      en: "BuildKit target & layer caching; no content-addressed job receipts or policy-verified resume",
      ru: "Кэш слоёв и таргетов BuildKit; без квитанций уровня job и policy-verified resume",
    },
    offlineAndProviders: {
      en: "Local once cached · Provider-agnostic across remote CIs",
      ru: "Локально при кэше · Работает поверх любого удалённого CI",
    },
    appleSiliconAmd64: {
      en: "Supports --platform=linux/amd64 via host BuildKit + QEMU/Rosetta",
      ru: "Поддержка --platform=linux/amd64 через хостовый BuildKit + QEMU/Rosetta",
    },
    honestStrength: {
      en: "Cross-platform; clean Dockerfile+Makefile ergonomics if adopting the community fork",
      ru: "Кроссплатформенность; удобный синтаксис Dockerfile+Makefile при использовании форка EarthBuild",
    },
  },
  {
    id: "github-actions",
    name: "GitHub Actions (Cloud)",
    url: "https://github.com/features/actions",
    sourceLabel: "GitHub Actions billing",
    sourceUrl: "https://docs.github.com/en/actions/concepts/billing-and-usage",
    category: "cloud",
    status: { en: "Active (Standard)", ru: "Активен (стандарт)" },
    statusTone: "active",
    pricing: {
      en: "Proprietary · $12–$300/mo allowance, then $0.006/min (2-core Linux, 2026 rates)",
      ru: "Проприетарный · Лимит $12–$300/мес, далее $0.006/мин (2-core Linux, тарифы 2026)",
    },
    isolation: {
      en: "Standard hosted VM per job; restrict secrets and token permissions for fork PRs",
      ru: "Отдельная VM для каждого задания на стандартном раннере. Ограничьте доступ форков к секретам и токенам.",
    },
    workflow: {
      en: "100% native GitHub Actions YAML + full Marketplace, OIDC & Environments",
      ru: "100% нативный GitHub Actions YAML + весь Marketplace, OIDC и Environments",
    },
    resumability: {
      en: "Supports cloud “Re-run failed jobs” on same pushed SHA (30d / 50x cap; bills new minutes)",
      ru: "Есть облачный «Re-run failed jobs» на том же запушенном SHA (лимит 30д / 50 раз; списывает минуты)",
    },
    offlineAndProviders: {
      en: "Cloud-only (no local execution) · GitHub only",
      ru: "Только облако (нет локального запуска) · Только GitHub",
    },
    appleSiliconAmd64: {
      en: "Native cloud linux/amd64, linux/arm64, Windows & macOS runners",
      ru: "Нативные облачные раннеры linux/amd64, linux/arm64, Windows и macOS",
    },
    honestStrength: {
      en: "Beats LIRCI on native merge gates, distributed cloud fleet, Marketplace, and untrusted PR isolation",
      ru: "Превосходит LIRCI по нативным merge gates, распределённым раннерам, Marketplace и изоляции недоверенных PR",
    },
  },
  {
    id: "gha-self-hosted",
    name: "GHA Self-Hosted Runner",
    url: "https://github.com/actions/runner",
    sourceLabel: "actions/runner",
    sourceUrl: "https://docs.github.com/en/actions/hosting-your-own-runners",
    category: "cloud",
    status: { en: "Active", ru: "Активен" },
    statusTone: "active",
    pricing: {
      en: "MIT · $0 GitHub fee (2026 platform fee postponed) + your own hardware/VM",
      ru: "MIT · $0 комиссии GitHub (сбор 2026 отложен) + своё железо/сервер",
    },
    isolation: {
      en: "Persistent host process by default; ephemeral VM isolation requires DIY (ARC / Tart / Lima)",
      ru: "Постоянный процесс на хосте по умолчанию; эфемерные VM требуют своей обвязки (ARC / Tart / Lima)",
    },
    workflow: {
      en: "100% native GitHub Actions YAML (depends on tools preinstalled on runner)",
      ru: "100% нативный GitHub Actions YAML (зависит от окружения раннера)",
    },
    resumability: {
      en: "Inherits GitHub cloud “Re-run failed jobs” (same pushed SHA; no local offline receipts)",
      ru: "Наследует облачный «Re-run failed jobs» GitHub (без локальных офлайн-квитанций)",
    },
    offlineAndProviders: {
      en: "Requires live GitHub cloud connection · GitHub only",
      ru: "Требует постоянного подключения к GitHub · Только GitHub",
    },
    appleSiliconAmd64: {
      en: "DIY setup if provisioning Lima + Rosetta + ephemeral reset on Apple Silicon",
      ru: "Самостоятельная сборка Lima + Rosetta + сброса состояния на Apple Silicon",
    },
    honestStrength: {
      en: "Beats LIRCI on full GHA workflow compatibility and native GitHub PR gate integration",
      ru: "Превосходит LIRCI по полной совместимости существующих GHA workflows и нативным PR-гейтам GitHub",
    },
  },
  {
    id: "cloud-runners",
    name: "RunsOn / Blacksmith / Depot",
    url: "https://runs-on.com",
    sourceLabel: "RunsOn / Blacksmith / Depot",
    sourceUrl: "https://runs-on.com/pricing/",
    category: "cloud",
    status: { en: "Active", ru: "Активны" },
    statusTone: "active",
    pricing: {
      en: "Proprietary · ~$0.001–$0.004/min (+ AWS Spot or SaaS plan)",
      ru: "Проприетарные · ~$0.001–$0.004/мин (+ AWS Spot или тариф SaaS)",
    },
    isolation: {
      en: "Ephemeral AWS EC2 / Firecracker microVMs per job",
      ru: "Эфемерные AWS EC2 / Firecracker microVM на каждую job",
    },
    workflow: {
      en: "100% drop-in GitHub Actions YAML (runs-on swap)",
      ru: "100% drop-in GitHub Actions YAML (достаточно поменять runs-on)",
    },
    resumability: {
      en: "Standard GitHub cloud re-run; Depot adds persistent remote BuildKit cache",
      ru: "Стандартный облачный перезапуск GitHub; Depot добавляет удалённый кэш BuildKit",
    },
    offlineAndProviders: {
      en: "Cloud-only · GitHub Actions focused (Depot CLI also builds images anywhere)",
      ru: "Только облако · Ориентированы на GitHub Actions (Depot CLI также собирает образы везде)",
    },
    appleSiliconAmd64: {
      en: "Native cloud x86_64 & ARM64 VMs with fast NVMe/remote Docker cache",
      ru: "Нативные облачные x86_64 и ARM64 VM с быстрым NVMe/удалённым кэшем Docker",
    },
    honestStrength: {
      en: "Team-scale cloud speed & 2–6x cost savings vs GitHub-hosted with zero local compute load",
      ru: "Командная скорость в облаке и экономия 2–6x к тарифам GitHub без нагрузки на ноутбук",
    },
  },
  {
    id: "gitlab-circleci-local",
    name: "gitlab-runner exec / CircleCI Local",
    url: "https://gitlab.com/gitlab-org/gitlab-runner",
    sourceLabel: "GitLab Runner 17.0 removal",
    sourceUrl: "https://gitlab.com/gitlab-org/gitlab-runner/-/merge_requests/4740",
    category: "local",
    status: {
      en: "Removed (GitLab 17.0 / CircleCI CLI v1)",
      ru: "Удалены (GitLab 17.0 / CircleCI CLI v1)",
    },
    statusTone: "deprecated",
    pricing: {
      en: "MIT · Discontinued for local execution",
      ru: "MIT · Локальный запуск снят с поддержки",
    },
    isolation: {
      en: "Legacy single-job host Docker containers only",
      ru: "Исторически только одиночные контейнеры хостового Docker",
    },
    workflow: {
      en: "Vendor-locked YAML (.gitlab-ci.yml / .circleci/config.yml)",
      ru: "Привязка к одному провайдеру (.gitlab-ci.yml / .circleci/config.yml)",
    },
    resumability: {
      en: "None (no multi-job DAG orchestration or resume)",
      ru: "Нет (не поддерживали многошаговый DAG и resume)",
    },
    offlineAndProviders: {
      en: "No longer supported in current releases",
      ru: "Не поддерживается в актуальных релизах",
    },
    appleSiliconAmd64: {
      en: "Deprecated / frequent drift vs remote runners",
      ru: "Устарело / частые расхождения с облачными раннерами",
    },
    honestStrength: {
      en: "Clear signal of why dedicated local CI matters: cloud CI vendors abandoned first-party local runners",
      ru: "Наглядный сигнал рынка: облачные CI-вендоры отказались от поддержки собственных локальных раннеров",
    },
  },
];
