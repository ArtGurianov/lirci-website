import type { AppLocale } from "@/i18n/routing";

export interface ChangelogRelease {
  version: string;
  tag: string;
  summary: Record<AppLocale, string>;
  highlights: Record<AppLocale, string[]>;
}

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: "0.6.0",
    tag: "v0.6.0",
    summary: {
      en: "Selective --job Review for compat workflows and isolated per-project Lima directories.",
      ru: "Выборочный --job Review для compat workflow и изолированные каталоги Lima на проект.",
    },
    highlights: {
      en: [
        "Added repeatable --job JOB selection on lirci compat plan, run, inspect, and resume with automatic matrix expansion and transitive needs.",
        "Added --lima-home /absolute/private/path before subcommands to keep separate VM instances, locks, and guest Docker daemons per project.",
        "Shipped Lima 2.3+ templates with networkOpts.hostLoopback: false and doctor reporting for host_loopback.",
        "Preserved full policy-required workflow evaluation for attestation.",
      ],
      ru: [
        "Добавлен повторяемый флаг --job JOB для lirci compat plan, run, inspect и resume с авто-раскрытием матриц и транзитивных needs.",
        "Добавлен глобальный флаг --lima-home /absolute/private/path для раздельных VM, блокировок и Docker-демонов на проект.",
        "Обновлены шаблоны Lima 2.3+ с networkOpts.hostLoopback: false и проверкой host_loopback в doctor.",
        "Для аттестации сохранён строгий прогон полного обязательного графа из политики.",
      ],
    },
  },
  {
    version: "0.5.0",
    tag: "v0.5.0",
    summary: {
      en: "Reviewed project manifests (lirci.yml), JSON Schema IDE autocomplete, and CLI profile resolution.",
      ru: "Проектные манифесты lirci.yml, JSON Schema для IDE и профили исполнения.",
    },
    highlights: {
      en: [
        "Added versioned lirci.yml manifest read strictly from the reviewed launcher commit, plus lirci config validate and config show --resolved.",
        "Published schemas/lirci.schema.json for VS Code YAML Language Server autocomplete.",
        "Added manifest and profile support across all four compat commands while preserving explicit CLI flags.",
      ],
      ru: [
        "Добавлен версионируемый манифест lirci.yml (читается строго из проверенного launcher-коммита), а также команды lirci config validate и config show --resolved.",
        "Добавлена схема schemas/lirci.schema.json для автодополнения в редакторах.",
        "Поддержка --manifest и --profile во всех командах compat с сохранением явных флагов CLI.",
      ],
    },
  },
  {
    version: "0.4.0",
    tag: "v0.4.0",
    summary: {
      en: "Reviewed compat workflow adapters, disposable job-scoped test services, resource cache warming, and Rosetta AMD64 profile.",
      ru: "Compat-адаптеры проектных workflow, эфемерные тестовые сервисы, прогрев кэша и профиль Rosetta AMD64.",
    },
    highlights: {
      en: [
        "Added lirci compat runner supporting conditional jobs, matrix expansion, job outputs, and host-verified artifact handoffs.",
        "Added ephemeral job-scoped container networks for digest-pinned PostgreSQL, Redis, and other test services.",
        "Added lirci cache status/warm for immutable OCI images and Playwright toolchains via lirci.resources.yml.",
        "Added opt-in read-only Rosetta Lima profile (vm/lima-rosetta.yaml.in) for linux/amd64 container builds on Apple Silicon.",
      ],
      ru: [
        "Добавлен движок lirci compat с поддержкой условных jobs, матриц, job outputs и проверяемой передачи артефактов.",
        "Добавлены изолированные сети уровня job для закреплённых по digest сервисов PostgreSQL, Redis и др.",
        "Добавлены команды lirci cache status/warm для прогрева образов и Playwright из lirci.resources.yml.",
        "Добавлен опциональный read-only профиль Rosetta (vm/lima-rosetta.yaml.in) для сборок linux/amd64 на Apple Silicon.",
      ],
    },
  },
  {
    version: "0.3.0",
    tag: "v0.3.0",
    summary: {
      en: "Attested Resume (schema 2), SQLite provenance ledger, and Advisory publishing to GitLab.com and Bitbucket Cloud.",
      ru: "Attested Resume (schema 2), SQLite-реестр provenance и Advisory-публикация в GitLab.com и Bitbucket Cloud.",
    },
    highlights: {
      en: [
        "Introduced schema 2 offline policies with sealed SQLite provenance, resume.inputs allowlists, max_depth, max_job_age_seconds, and VM recovery-generation binding.",
        "Extended lirci publish-check to support GitLab.com external commit statuses and Bitbucket Cloud build statuses alongside GitHub Checks.",
      ],
      ru: [
        "Введены офлайн-политики schema 2 с SQLite-реестром, allowlist resume.inputs, max_depth, max_job_age_seconds и привязкой к поколению VM.",
        "Расширена команда lirci publish-check для внешних статусов GitLab.com и Bitbucket Cloud в дополнение к GitHub Checks.",
      ],
    },
  },
  {
    version: "0.2.0",
    tag: "v0.2.0",
    summary: {
      en: "Homebrew distribution, offline fresh-run attestation (schema 1), and Advisory GitHub Checks.",
      ru: "Установка через Homebrew, офлайн-аттестация schema 1 и Advisory GitHub Checks.",
    },
    highlights: {
      en: [
        "Published Homebrew formula in artgurianov/tap with synthetic 5-job demo workflow.",
        "Added lirci attest run/verify (schema 1) and Advisory GitHub App Checks publisher.",
      ],
      ru: [
        "Опубликована формула Homebrew в artgurianov/tap и синтетическое демо из 5 jobs.",
        "Добавлены lirci attest run/verify (schema 1) и Advisory-публикация через GitHub App Checks.",
      ],
    },
  },
];
