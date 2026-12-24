export const DOC_RELATED_GUIDES: Record<string, string[]> = {
  "batch-ci": ["github-pr-batch-ci"],
  "getting-started": [
    "run-github-actions-locally-apple-silicon",
    "lima-rosetta-exec-format-error",
  ],
  workflows: [
    "github-pr-batch-ci",
    "run-github-actions-locally-apple-silicon",
    "resume-postgresql-ci-shards",
  ],
  "attested-resume": [
    "resume-postgresql-ci-shards",
    "why-resume-reused-nothing",
  ],
  "services-and-cache": [
    "resume-postgresql-ci-shards",
    "why-resume-reused-nothing",
    "lima-rosetta-exec-format-error",
  ],
  "trust-and-limits": [
    "why-resume-reused-nothing",
    "connect-codex-claude-code-local-ci-mcp",
  ],
  publishing: [
    "resume-postgresql-ci-shards",
    "run-github-actions-locally-apple-silicon",
  ],
  "mcp-server": [
    "connect-codex-claude-code-local-ci-mcp",
    "run-github-actions-locally-apple-silicon",
  ],
};

export const DOC_RELATED_COMPARISONS: Record<string, string[]> = {
  "batch-ci": ["lirci-vs-merge-queues", "lirci-vs-github-actions"],
  "getting-started": ["lirci-vs-act", "lirci-vs-github-actions"],
  workflows: ["lirci-vs-github-actions", "lirci-vs-act"],
  "attested-resume": ["lirci-vs-dagger", "lirci-vs-github-actions"],
  "services-and-cache": ["lirci-vs-earthly", "lirci-vs-dagger"],
  "trust-and-limits": ["lirci-vs-github-self-hosted-runners", "lirci-vs-act"],
  publishing: [
    "lirci-vs-github-actions",
    "lirci-vs-runs-on-blacksmith-depot",
  ],
  "mcp-server": [
    "lirci-vs-github-actions",
    "lirci-vs-runs-on-blacksmith-depot",
  ],
};

export const COMPARE_RELATED_GUIDES: Record<string, string[]> = {
  "lirci-vs-merge-queues": ["github-pr-batch-ci"],
  "lirci-vs-act": [
    "run-github-actions-locally-apple-silicon",
    "lima-rosetta-exec-format-error",
    "resume-postgresql-ci-shards",
  ],
  "lirci-vs-github-actions": [
    "github-pr-batch-ci",
    "run-github-actions-locally-apple-silicon",
    "resume-postgresql-ci-shards",
    "connect-codex-claude-code-local-ci-mcp",
  ],
  "lirci-vs-github-self-hosted-runners": [
    "run-github-actions-locally-apple-silicon",
    "lima-rosetta-exec-format-error",
    "why-resume-reused-nothing",
  ],
  "lirci-vs-dagger": [
    "resume-postgresql-ci-shards",
    "why-resume-reused-nothing",
    "connect-codex-claude-code-local-ci-mcp",
  ],
  "lirci-vs-earthly": [
    "run-github-actions-locally-apple-silicon",
    "lima-rosetta-exec-format-error",
    "resume-postgresql-ci-shards",
  ],
  "lirci-vs-runs-on-blacksmith-depot": [
    "connect-codex-claude-code-local-ci-mcp",
    "resume-postgresql-ci-shards",
    "why-resume-reused-nothing",
  ],
};

export const GUIDE_RELATED_COMPARISONS: Record<string, string[]> = {
  "github-pr-batch-ci": ["lirci-vs-merge-queues", "lirci-vs-github-actions"],
  "resume-postgresql-ci-shards": ["lirci-vs-dagger", "lirci-vs-github-actions"],
  "run-github-actions-locally-apple-silicon": [
    "lirci-vs-act",
    "lirci-vs-github-actions",
  ],
  "lima-rosetta-exec-format-error": ["lirci-vs-act", "lirci-vs-earthly"],
  "connect-codex-claude-code-local-ci-mcp": [
    "lirci-vs-github-actions",
    "lirci-vs-runs-on-blacksmith-depot",
  ],
  "why-resume-reused-nothing": [
    "lirci-vs-dagger",
    "lirci-vs-github-self-hosted-runners",
  ],
};
