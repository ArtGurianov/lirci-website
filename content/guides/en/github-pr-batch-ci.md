---
order: 0
category: "Batch CI"
title: "Batch CI for GitHub PRs: timing 11 changes including retries"
headline: "Batch CI for 11 PRs, including retries"
description: "11 PRs, two batches and four Attest runs. Account for failed builds, rebuilds and a separate Batch Review when estimating time saved on sequential CI."
keywords: ["batch CI", "GitHub PR batching", "integration PR CI", "local CI Apple Silicon", "migration history CI"]
summary: "Two of four attempts failed. It took 1h 48m 40s to get both integration candidates through Attest. See how the timing was measured and how to budget a separate diagnostic Review."
updatedAt: "2026-12-25"
readingTime: "5 min"
prerequisites: ["Git 2.43 or later; gh authenticated for the same GitHub.com repository", "LIRCI v0.8.0, a dedicated Lima VM and a reviewed launcher"]
relatedDocs:
  - label: "Batch CI reference"
    href: "/docs/batch-ci"
  - label: "Attested Resume"
    href: "/docs/attested-resume"
---

## When to group changes

Suppose PR A changes a contract and PR B updates its callers. Test the state you intend to merge. B could fix a regression in A, so a passing batch cannot tell you whether A would work on its own. If you need to ship or roll back A independently, test that state too.

A migration check in our first pilot caught a change to an already recorded migration. We rebuilt the branch so the migration appeared once with its final checksum. The final files were identical, but only the rebuilt history passed the existing guard.

## How long did 11 PRs take?

On a private project we prepared two integration PRs by hand, with one final commit per member. Each new integration SHA went straight through full Attest. These timings describe integration CI. They do not measure the runtime of the diagnostic `lirci batch review` command.

| Batch | Attempt | Outcome | Time (mm:ss) |
| --- | --- | --- | ---: |
| 2 PRs | 1 | All 13 jobs passed | 36:44 |
| 9 PRs | 1 | Lint and Commerce test failures | 21:29 |
| 9 PRs | 2 | SSR build could not import a staff module | 21:04 |
| 9 PRs | 3 | All 13 jobs passed | 21:23 |

**The four runs took 1h 40m 40s in total.** Both failed attempts are included and account for 42m 33s. Every attempt executed all 13 jobs from scratch, with zero job reuse across candidates.

**The first Attest start to the last successful exit took 1h 48m 40s.** The gaps added about eight minutes for fixes, branch rebuilds, GitHub checks and starting the next attempt. We used local controller timestamps. The interval excludes assembly before the first run and merging after the last. Summing the duration of parallel jobs gives a different measure, 290.2 job-minutes.

## Where the estimated 4h 36m comes from

At an assumed 35 minutes per PR, 11 sequential runs on one runner would take 385 minutes, or 6h 25m. Subtract the entire observed interval, including retries, for an **estimated saving of 4h 36m 20s**. We did not run those 11 candidates individually as a control. Shorter standalone checks or more parallel runners can narrow the difference in elapsed time.

## What if you also need Batch Review?

In a separate two-PR pilot, we stopped the first diagnostic run after a migration-history failure at about 15 minutes. Batch Review took about 38 minutes on the rebuilt candidate, followed by a separate 34-minute Attest. Both successful runs executed all 13 jobs from scratch. Including the gaps, about 1h 46m elapsed from the first Review start until Attest finished. Retries and two rounds of verification cost more than the modeled 70 minutes for two sequential runs.

For a simple example, four separate 30-minute checks take 120 minutes on one runner. If you only need diagnostics, a single 30-minute Batch Review uses 75% fewer minutes. A separate 30-minute Attest brings the total to 60 minutes, a 50% reduction. Both examples assume no preparation time and no retries. Neither percentage predicts wall time on a parallel queue.

## Measure your own queue

Use the [Batch Review commands](/en/docs/batch-ci) to verify membership and recheck freshness. Record start and finish times, including fixes between attempts. Compare the same job coverage, concurrency and approval requirements. If refs change, rebuild the integration candidate and test the new SHA.
