---
order: 0
competitor: "GitHub Merge Queue, GitLab Merge Trains and Mergify"
competitorCategory: "Pre-merge orchestration"
title: "Local Batch CI vs Merge Queues and Merge Trains"
headline: "Local Batch CI vs provider-managed merge queues"
description: "Compare how LIRCI Batch Review, GitHub Merge Queue, GitLab Merge Trains, and Mergify assemble candidates, schedule CI, and land related pull requests."
keywords: ["batch CI vs merge queue", "GitHub merge group builds", "Mergify batches", "GitLab merge trains", "local PR batch CI"]
tldr: "LIRCI runs one diagnostic workflow locally for an operator-prepared integration PR. GitHub and GitLab manage speculative candidates through their provider queues. Mergify can test and land a batch of several PRs in one CI workflow."
updatedAt: "2026-12-25"
readingTime: "5 min"
quickFacts:
  - axis: "Candidate selection"
    lirci: "Operator prepares an integration PR and binds it to a manifest."
    competitor: "The queue creates candidates from its current order and batching rules."
  - axis: "Execution"
    lirci: "A dedicated local Lima VM on Apple Silicon."
    competitor: "The configured CI provider runs the queue's checks."
  - axis: "Landing"
    lirci: "Diagnostic report for the exact candidate; separate project approval and Attest."
    competitor: "The queue applies provider or configured merge rules."
faq:
  - q: "Do GitHub merge limits turn several CI builds into a single build?"
    a: "GitHub documents that merge limits change which ready groups land together. The limits do not combine merge_group builds."
  - q: "Does Mergify support one CI workflow for several PRs?"
    a: "Yes. Mergify creates batch branches, normally opens draft PRs for them, runs your configured checks, and can split a failing batch."
sources:
  - label: "GitHub Docs — managing a merge queue"
    url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue"
  - label: "GitLab Docs — merge trains"
    url: "https://docs.gitlab.com/ci/pipelines/merge_trains/"
  - label: "Mergify Docs — merge queue batches"
    url: "https://docs.mergify.com/merge-queue/batches/"
---

## What each mechanism checks

| Workflow | How CI work is scheduled | Who decides what lands |
| --- | --- | --- |
| LIRCI Batch Review (GitHub.com) | One local diagnostic workflow for an operator-prepared integration PR and its history | The project qualifies and approves the exact integration candidate |
| GitHub Merge Queue | A check runs for a synthetic merge group that includes the latest base and preceding queued changes. Merge limits leave build grouping as-is | GitHub applies branch protection and queue rules |
| GitLab Merge Trains | Each merge request has a speculative pipeline that includes changes ahead of it. GitLab may recreate later pipelines when an earlier request leaves the train | GitLab applies train and merge rules |
| Mergify batches | A batch branch can carry several PRs through one check run. Mergify can split a batch if a check fails | Mergify applies queue rules and the chosen landing strategy |

## Queue requirements and limits

**GitHub Merge Queue.** The queue is available for organization-owned public repositories and for private repositories owned by organizations on GitHub Enterprise Cloud. Required Actions workflows need a `merge_group` trigger. Merge limits control how many ready changes land together. They do not combine CI builds. Branch protection patterns containing `*` are unsupported.

**GitLab Merge Trains.** Premium or Ultimate, a GitLab repository, merge request pipelines and enabled merged results pipelines are required. For A, B and C, the train tests A, A+B and A+B+C against the target in parallel. If B drops out, GitLab starts another pipeline for A+C.

**LIRCI Batch Review.** In v0.8.0, Batch reads GitHub.com only. Prepare one integration PR from 2–12 trusted PRs in one repository, with up to 128 source commits. The project controls required checks, status publication and the merge. Advisory publishing to GitLab.com and Bitbucket Cloud is a separate feature.

## Pick the unit of delivery first

Use a provider queue when you need continuous, centrally enforced landing. Use LIRCI Batch Review when trusted changes already form one delivery unit and the team wants to run its supported Linux workflow on a Mac. LIRCI records the checked integration SHA, base and member history. The same project can still use hosted CI for independent jobs or untrusted code.

The [Batch CI guide](/en/guides/github-pr-batch-ci) shows how to verify an integration candidate and compare measured retry time with a sequential estimate.
