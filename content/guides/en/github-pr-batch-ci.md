---
order: 0
category: "Batch CI"
title: "How to Run One Local CI Workflow for Several GitHub PRs"
headline: "Batch CI for GitHub pull requests"
description: "Build a verifiable manifest for an integration PR, review its exact Git history on Apple Silicon, and estimate CI savings without attributing the result to individual PRs."
keywords: ["batch CI", "GitHub PR batching", "integration PR CI", "local CI Apple Silicon", "migration history CI"]
summary: "Run the full diagnostic workflow once when related GitHub PRs will land as one integration commit. Verify membership, order, and history, then decide separately whether the candidate qualifies for landing."
updatedAt: "2026-12-24"
readingTime: "5 min"
prerequisites: ["Git 2.43 or later; gh authenticated for the same GitHub.com repository", "LIRCI v0.8.0, a dedicated Lima VM and a reviewed launcher"]
relatedDocs:
  - label: "Batch CI reference"
    href: "/docs/batch-ci"
  - label: "Attested Resume"
    href: "/docs/attested-resume"
---

## What is batch CI?

Batch CI checks several related pull requests as one candidate. If A changes a contract and B updates its callers, the combined state is the one you want to test when A and B will land together. Choose a separate candidate for each state you plan to land independently.

## Why commit history belongs in the manifest

Two candidates can have the same final tree and still produce different results for a migration-history check. For example, a migration can be introduced with one checksum and changed in a later commit. Each file in the final tree can match while an append-only validator correctly rejects the intermediate rewrite. Keep the approved history or explicitly build and review a new history for the candidate you will land.

## Run and interpret the batch

Create an integration PR with its own HEAD and fetch the source refs. Generate the manifest with `lirci batch plan --github-repo owner/project --integration-pr 42 --pr 17 --pr 23`. Save it in a private directory. Use `lirci batch review --batch-file` with that manifest, the reviewed launcher, an output directory, and explicit local execution approval. The [command reference](/en/docs/batch-ci) shows the complete invocation.

The report covers the integration SHA and its pinned base. Member SHAs describe the contents of the package. Before landing, verify current identities and run the project's ordinary full Attest when required. An earlier diagnostic receipt can remain useful as a record of what ran, even after the batch becomes stale.

## Estimate savings and track the outcome

An illustrative queue has four coordinated PRs and one runner. Four separate 30-minute CI runs take 120 runner-minutes. One 30-minute integration run takes 30 runner-minutes, a 75% reduction in that example. The example assumes equal durations and excludes preparation, CI failures and retries. With parallel runners, elapsed time can differ substantially from runner-minutes.

In one private-project pilot, two PRs shared one successful 13-job diagnostic run with zero reused jobs. The exact candidate then passed a separate fresh Attest. That result verifies the workflow on one candidate and supplies no measured percentage speedup.

Track runner-minutes, time from ready-to-test to the final result, how often the base or members move, and how long it takes to isolate a red batch. Count both Review and Attest when your project requires both.
