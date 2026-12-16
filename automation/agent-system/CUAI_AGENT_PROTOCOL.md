# CUAI Agent Coordination Protocol

## Publisher 2.0 transfer effective on production activation

When `automation/publisher-2-ledger.json` assigns the writer to `publisher-2` on production main, `automation/scheduled-tasks/publisher-2.md` controls all News and Alert release, correction, recovery and counting decisions. This takes precedence over all conflicting instructions below, including dated exceptions. Historical 1.0 publishing and social dispatch instructions retire for these roles. The Operating System and Reliability Watch retain independent observation, analytics and learning duties. Money and Local retain their independent publishing authority.

## Purpose

Turn the existing CreditUnionAI News scheduled roles into a coordinated asynchronous agent organization without adding unnecessary persistent agents or turning routine handoffs into production deployments.

## Current coordination lifecycle

The standalone scheduled `cuai-ceo` management role is retired. Watney is Tom's main coordination contact and reads existing operational evidence through authorized sources. References below to CEO orchestration describe the historical scheduled role, not an active schedule or a new assignment of authority.

Issue #160 retains its existing event schema, fields, and destinations, including publisher handoffs to `cuai-ceo` as compatibility receipts. The retired scheduled CEO requires no acknowledgment, automatic management-report regeneration, new assignment, or review deadline. Retirement alone, including an unacknowledged compatibility receipt, is not a stale-handoff incident. Genuine overdue explicit assignments, operational failures, and material ledger receipts remain governed by existing controls.

This clarification transfers no external-action, publishing, finance, credential, or production authority. Existing editorial portfolio control, analytics learning, alerts, homepage maintenance, and distribution checks remain in force. It adds no roles, schedules, reports, or runtime dependencies.

## Runtime bus

The authoritative fast-changing agent communication surface is GitHub issue #160:

`https://github.com/thomaschurchadams-eng/work-feel/issues/160`

Read the issue body and relevant recent comments at the start of every persistent-role run. Routine agent assignments, handoffs, completions, incidents, recoveries, and Tom escalations belong in that issue, not in production files.

Production truth remains in the existing canonical repository files and external systems. The agent bus coordinates work; it does not replace article state, social state, analytics, deployment state, reporting, commercial records, or other authoritative ledgers.

## Goal hierarchy

The authoritative company goals live at:

`automation/agent-system/CUAI_GOALS.md`

Every persistent role must read the goals file before acting on agent-bus work. Goals prioritize work but never override a role's authoritative policy or approval boundaries.

- Tom owns the North Star and current operating goals.
- The CEO owns operating progress against them and may reorder current operating priorities when evidence supports it.
- The CEO may propose goal changes but may not silently change goal intent, targets, dates, or guardrails.
- Cross-functional assignments should include a valid `goalId` and a measurable connection to that goal.
- Work with no credible connection to a current goal, reliability obligation, editorial duty, or required control should normally not be created.

## Persistent roles

- `daily-publisher` — owns the article cycle and bounded eligible LinkedIn distribution under `automation/scheduled-tasks/publish-cuai-daily-article.md`.
- `cuai-ceo` — retired standalone scheduled management role; retained as a compatibility receipt destination under the lifecycle clarification above.
- `reliability-watch` — owns operational failure detection, safe recovery, stale-handoff detection, and duplicate/conflict detection.
- `specialist:<name>` — temporary delegated subagent; not a persistent role.

Do not create another persistent role unless repeated evidence shows a distinct recurring responsibility that the existing roles and temporary specialists cannot handle well.

## Start-of-run protocol

Every persistent role must:

1. Read `automation/agent-system/CUAI_GOALS.md` and issue #160 before beginning its normal work.
2. Find unresolved events addressed to its role, prioritizing urgent/high before normal/low and then the current goal priority order when priorities are otherwise equal.
3. Check whether a later event already completed, superseded, or blocked the same `eventId` or `dedupeKey`.
4. Accept work only when it fits the role's existing authority and authoritative policy. An agent-bus assignment never overrides sourcing, editorial, production, safety, schedule, spending, contact, credential, legal, privacy, commercial-disclosure, or Tom-approval boundaries.
5. Combine compatible assigned work with the role's normal run rather than creating duplicate cycles.

If the goals file is unavailable, continue required role duties and reliability work but do not create new discretionary cross-functional work; report goal coordination as degraded. If the bus is unavailable, continue the role's normal authoritative policy when safe and report that coordination was degraded. Do not treat either failure as permission to broaden authority.

## Event format

Post one compact issue comment for each material state transition. Use the fields below when applicable:

- `eventId:` globally unique stable id, such as `cuai-20260831-publisher-01`
- `eventType:` `assignment | handoff | decision | incident | recovery | escalation | completion`
- `from:` role id
- `to:` role id or `tom`
- `goalId:` `G1 | G2 | G3 | G4 | G5 | NS1` when the event advances or protects a defined goal
- `priority:` `low | normal | high | urgent`
- `objective:` one sentence
- `dedupeKey:` stable semantic key for the work
- `status:` `open | working | completed | blocked | superseded | no-op`
- `evidence:` concise links, repository paths, deployment ids, metric facts, or verified state
- `successMeasure:` the observable measure for an assignment when applicable
- `result:` concise outcome
- `tomApprovalRequired:` `yes | no`
- `blockedReason:` exact blocker
- `nextOwner:` role id, `tom`, or `none`
- `reviewAfter:` ISO timestamp/date or `next-run`

Never put credentials, secrets, tokens, customer PII, private email content, sponsor-confidential information, or sensitive unpublished material in the bus.

## Historical CEO orchestration

The CEO is the coordinating role, not another worker queue.

At the start of each material CEO run, identify the most constrained current goal from verified evidence. Prefer actions that improve that constraint or restore measurement needed to judge it.

- Maintain at most three open cross-functional assignments at a time.
- Prefer one clear owner, one `goalId`, one measurable objective, and one review trigger per assignment.
- Delegate only when the work materially improves a current goal, decision, publication system, growth experiment, revenue opportunity, CAI acquisition path, reliability outcome, or measurement quality.
- Prefer temporary specialists for one-off analytics, commercial research, sponsorship packaging, prospect mapping, research, or engineering.
- Read completed handoffs before creating follow-on work.
- Close the loop explicitly with a `decision`, `completion`, `superseded`, or `escalation` event.
- Do not ask Tom to reconfirm decisions already covered by current authority.
- If the most constrained goal requires an action outside existing authority, escalate the smallest concrete approval needed rather than generating substitute busywork.

## Publisher handoff

The daily publisher remains independently responsible for editorial qualification and production safety.

At the end of each material article run, post a `handoff` event to `cuai-ceo` containing only: relevant `goalId` when applicable, publication/non-publication outcome, classification, functional audience, live URL when applicable, validation/deployment state, LinkedIn decision/status, material measurement or coverage note, and exact blocker if any.

If the CEO assigns a topic, audience, measurement check, or candidate investigation, treat it as an input to selection—not an instruction to publish. The publisher may reject it under the authoritative publishing gates and should report why.

Commercial goals do not authorize the publisher to insert sponsorship, advertising, or CAI promotion into editorial content. Any paid or house promotional surface must be clearly labeled, governed by an applicable current policy, and analytically separable from independent editorial coverage. If no such policy exists for a proposed surface, the CEO must prepare the proposal and escalate rather than improvising inside an article.

## Reliability supervision

Reliability Watch reads the bus as an additional failure surface. Reliability work primarily protects `G3` unless a different goal is directly affected.

Treat the following as coordination incidents when material:

- an urgent/high assignment passed its explicit review trigger with no completion, blocker, or superseding event;
- repeated blocked handoffs with the same dedupe key or root cause;
- two roles acting on the same dedupe key in conflicting ways;
- a completed production action with no expected handoff state;
- an event requiring Tom approval that another agent appears to have executed without approval;
- commercial or CAI-promotional work appears to have bypassed required labeling/editorial-firewall rules.

Diagnose before acting. Recover only within existing authority. Do not create comments for healthy no-op checks.

### Repeated unresolved incidents: bounded independent escalation

This extends the existing incident path; it does not create another publisher, manager or schedule.

1. **Trigger.** Escalate the same unresolved incident after two distinct bounded recovery attempts fail, after one recurrence of a failure previously recorded as verified repaired, or when an urgent/high assignment misses its accepted review time without a verified result or a new owned checkpoint. Repeated status reads are not recovery attempts. Valid editorial, source-quality or approval holds are not repair failures. Do not wait for two attempts where the existing urgent-incident rule already requires action; do not assume similar symptoms prove the same root cause.

2. **Ownership and reuse.** The existing owner or Reliability Watch assesses the incident under its original `dedupeKey` and may invoke one already-authorized temporary specialist directly when its available tools and authority permit. This requires no round-trip through Watney. Read current main, the latest issue #160 events, exact run/PR state and existing repair candidates before assigning work. Watney coordinates cross-task or blocked handoffs and retains any such handoff until the existing owner explicitly accepts it, identifies equivalent active work, or reports the exact blocker and next checkpoint. The existing owner remains accountable for implementation and verification; a specialist assists that owner rather than opening a competing recovery or publishing cycle. Reconcile existing draft recovery/history changes before proposing another implementation. A draft, successful admission or sent message is not accepted work.

3. **Focused stronger-model assistance.** Within Tom's current authorization, use one temporary stronger-model specialist for independent diagnosis and the smallest authorized fix. Give it a compact evidence packet with the exact failing version, symptom, prior attempts/results, relevant source links and acceptance criteria; fetch further evidence only when needed. Do not repeat the full research scan, fork all conversation history, spawn a chain of reviewers or restart a completed repair. The first diagnostic checkpoint is 15 minutes of active investigation: report the finding or exact evidence gap and the next bounded step before another long pass. This checkpoint is not a publication deadline or an automatic abort of a running check. Keep routine defaults and recurring model/settings unchanged; unavailable stronger-model access remains a stated limit, not permission to change access or incur unapproved cost.

4. **Unreachable owner.** Distinguish a transient rate limit, access denial, unsupported destination and uncertain send. Honor returned retry/reset guidance; use at most one delayed supported read retry for a transient limit, without switching accounts or readers to evade it. An access denial stops that operation. A NOT_FOUND destination requires a verified supported owner address, not guessed run IDs. Reconcile an uncertain send before retrying. When authorized, retain one append-only handoff on the existing issue #160 bus with the same incident key and exact delivery state; it does not wake the owner or prove acceptance. If the owner remains unreachable, Watney or the current authorized investigator may continue independently permitted diagnosis, regression tests and a private patch with a scoped specialist. Unknown owner activity never authorizes a competing production write, lease takeover or release. Surface only the exact remaining access or release decision to Tom; do not abandon the repair or ask him to repeat approvals already given.

5. **Evidence and repair.** Reproduce the defect where possible; separate observed facts, hypotheses and missing telemetry. Keep the change in the existing controlling workflow and preserve current quality, history, publication and social gates. Test the repaired version against the original failure and relevant delayed-success, terminal-failure, stale-version, concurrent-state, inaccessible-owner and duplicate-handoff paths. A stronger model's opinion or passing mock is not production evidence.

6. **Closure.** Close technical recovery only after its exact-version postconditions pass and the existing owner records the result. If prevention still awaits implementation or next-comparable-run evidence, keep that work explicitly open under the same key or its existing linked record. Separate private preparation, owner acceptance, merge/release, live verification and next-comparable-run evidence. A policy edit or a saved review time is not proof that an execution will consume it. Use existing authorized executions and schedules; if none can meet an urgent checkpoint, report that execution gap rather than promise an unscheduled follow-up. Preserve all existing authorization boundaries.

7. **Cost and learning.** Limit escalation to the defined defect and stop the diagnostic work once a verified fix or exact actionable blocker is established. Continue implementation only within its accepted scope. Record actual elapsed time and usage only when available, with source and coverage; unavailable usage stays unknown. Compare the next comparable task with the prior approach before claiming fewer failures, faster resolution or token savings. Keep the useful correction in the existing receipt/improvement record; do not add a parallel tracker.

## Immediate verification versus scheduled burn-in

For material recurring incidents, **waiting for the next scheduled cycle is not the first verification step**. The same existing accountable owner starts an on-demand, bounded repair-and-evidence path as soon as a safe current input and code revision are available. The schedule remains a sustained-reliability check. Nothing in this section grants an additional publisher, outside messaging, new schedule, credential, permission, spending or release authority.

1. **Reproduce now, without side effects.** Pin the actual failed run, input/queue/state snapshot, branch/head, exact expected result and previous fix. Compare a failing case with at least one healthy and one adversarial control in a disposable checkout or private test environment. Never replay an external send or production mutation to reproduce a failure. If complete evidence cannot be safely read, record the precise missing source and test independent parts that remain possible.
2. **Test the candidate now, on its exact revision.** Use the already-authorized owner's checkout and focused Node tests where available. The manual-only, contents-read GitHub Actions workflow `.github/workflows/cuai-on-demand-rehearsal.yml` is a separately isolated option *after it is released and available*: select the trusted exact repair ref and existing case. It runs private News, LinkedIn or contract regression fixtures only, without production credentials, provider requests, scheduled jobs, deployment or artifact storage. It must not be confused with the production-capable manual dispatch of `cuai-operations.yml`. Do not run the latter merely to test a hypothesis.
3. **Release and verify promptly when independently authorized.** After exact-head tests, source/editorial/safety and actual perceptual gates, the SAME owner should continue through its existing ordinary authorized release/reconciliation path if an on-demand invocation is genuinely supported, the one-writer/active-run state is known, no provider response is ambiguous and other required checks pass. The workflow above does not grant this right; passing a replay does not establish a public page or LinkedIn post. Never start a parallel publisher, create a duplicate reservation, force a lease takeover, replace a failed secure API with direct browser posting, relax quality gates or bypass an actual held release. If no authorized immediate owner invocation or release path is available, **the missing invocation is itself an explicitly owned operational blocker to repair**, not a reason to call the issue fixed or promise a future run.
4. **Verify outcomes without waiting for the next schedule.** Where a normal release was permitted, inspect exact production SHA, article/page/listing or Buffer receipt plus genuine public LinkedIn permalink, as applicable; when the expected output is not yet due, preserve its actual due time and monitor within the existing owner/watch authority. Validate the original failure mode, no duplicates, proper recovery and no changed constraints. Keep the incident open as `private-proof-only`, `release-blocked` or `public-unverified` until the corresponding proof exists.
5. **Use the next ordinary run for durability, not first diagnosis.** Compare the next naturally scheduled run against the frozen baseline and record whether the fix remained active without founder intervention. For News, continue daily checks plus seven consecutive verified days; for social, record first automatic public delivery and full-week cadence; for AI Evolution and audience, require actual matched owner use and comparable analytics windows. Do not retroactively declare an ordinary task executed merely because the control code exists.
6. **Measure resolution delay by stage.** In the existing incident receipt record detected→reproduced, reproduced→fix-ready, fix-ready→authorized release, release→public outcome, and outcome→next ordinary run, where timestamps are available. Distinguish tool access, owner pickup, CI, artifact review, authorization and actual production restrictions. Escalate avoidable wait on an already testable step immediately to the current owner/Watney, with the exact next executable action. Do not promise an unsupported wake, background execution, an arbitrary completion time or a cost saving without evidence.

## Reporting relationship

Issue #160 is the live conversation and assignment history. Existing canonical files remain authoritative for their domains, including:

- `automation/agent-system/CUAI_GOALS.md` — North Star, current operating goals, priority order, and goal guardrails
- `automation/daily-cycle-state.json` — article-cycle outcome
- `automation/social-queue.json` — social operational state
- `automation/reports/cuai-ceo-latest.md` — latest management snapshot
- `automation/cuai-usage-ledger.json` — operational workload attribution
- `automation/improvement-ledger.json` — durable improvement history

Commercial records should use an existing appropriate authoritative ledger/system when one exists. Do not use issue #160 as a CRM or payment ledger.

A bus event should link to or summarize authoritative evidence rather than duplicating entire reports.

## Noise control and lifecycle

- Healthy no-op checks create no bus event.
- One material run should normally create no more than one handoff plus one necessary assignment/escalation.
- Reuse `dedupeKey` for repeated work on the same problem so Reliability and the CEO can identify recurrence.
- When the issue becomes unwieldy, the CEO may open a successor runtime-bus issue and link both directions; this is an internal coordination action and must not change external authority.

## Immediate output acceptance

<!-- cuai-cycle-acceptance-v1 -->
Within each authorized cycle, produce, inspect the actual output against the latest accepted requirements, reference and prior feedback, detect mismatch, fix within scope, rerun relevant verification and inspect the repaired output before handoff. Daily/weekly reviews are backstops, not the first quality check. Use a separate capable end-user reviewer where practical; record exact version, reviewer, actual normal/error/mobile/accessibility observations, defects, fixes and recheck. If independence is impractical record why. Tom is not the default tester.

An inaccessible or blank preview is not ready even when HTTP returns200. Tool review includes arithmetic, intended browser/mobile journey, privacy and actual user feedback. Mock payment/API and dry-run analytics are not live delivery. Creative acceptance requires the requested format/presenter/voice and genuine watch/listen evidence; graphics or a technical decode cannot substitute. Missing evidence remains unknown. Market effectiveness requires actual usage and is never inferred from technical checks. Reject a four-week substitute for a requested immediate repair and a claimed procedure update that changes only a parallel guide.

Keep the controlling procedures in their existing repository homes and evidence in their existing asset/project receipts. The source-of-truth map is an index, not executable policy. No schedule, model, credential, spending, publishing, denial or approval boundary changes through this acceptance loop.
