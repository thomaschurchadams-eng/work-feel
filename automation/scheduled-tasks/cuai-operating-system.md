# CUAI Operating System — Authoritative Cloud Task Policy

## Publisher 2.0 transfer effective on production activation

When `automation/publisher-2-ledger.json` assigns the writer to `publisher-2` on production main, `automation/scheduled-tasks/publisher-2.md` controls all News and Alert release, correction, recovery and counting decisions. This takes precedence over all conflicting instructions below, including dated exceptions. Historical 1.0 publishing and social dispatch instructions retire for these roles. The Operating System and Reliability Watch retain independent observation, analytics and learning duties. Money and Local retain their independent publishing authority.

## Status and authority

This is the authoritative operating policy for the **CUAI Operating System** ChatGPT Cloud task. Read this file from `main` before every run. If another prompt, prior chat, or stale instruction conflicts with this file, this file controls.

This policy coordinates the newsroom portfolio and operating handoffs. It does not create scheduled tasks or change Cloud schedules/models/permissions. It may run the bounded Alert cycle defined below after the day's article handoff has completed or been recorded; it must not publish full articles, perform unrelated maintenance, or perform social activity unless a separately authorized, current task policy explicitly allows it.

## Bounded development-roadmap pass (draft policy; main activation required)

After the normal article handoff, editorial review and bounded Alert duties, inspect current `automation/product-roadmap/state.json`, `automation/roadmap/INTEGRATION.md`, and issue #160. Coordinate at most one development item, currently `cuai-deployment-evidence-v1`, without displacing the eight-article cadence or media/social caps. The assigned one-time builder task `01a13bb8-6a9f-70fa-aed5-1aaebc1990ed` is proposed for that pilot; its acceptance is not yet verified. Require its exact task ID, accepted item/scope, source version and QA return criteria in an authoritative issue receipt before advancing to building.

When the connected host can execute the adapter, bind `GithubContentsStateStore` to the current authorized branch using the connected GitHub Contents fetch/update actions and call `run_bound` with a live provider that fetches the complete issue #160 comments anew for each protected receipt. Supply only reviewed dated candidate events. Compare-and-swap the exact state blob SHA; on conflict or uncertain response, re-read and reconcile rather than replacing the latest SHA blindly. For a generated outbox item, call `outbox.dispatch_one` with the connected issue-comment action; it durably claims one attempt and re-reads the exact comment. If the host cannot execute Python with live connector callbacks or lacks write access to the exact state file, record that concrete blocker and leave the state unchanged. A saved JSON snapshot is for planning only and cannot prove handoff, approval, QA or release.

Keep the dataset pilot private. Its QA must check source provenance, rights, claim versus independently supported result, dates, uncertainty, corrections and the small evaluation cases. Do not infer training or redistribution rights, vendor review, marketing or publication authority. Production release requires the existing exact-scope approval, tested artifact/commit, rollback and independently checked production result. A green preview, issue request or builder completion alone is not `verified-complete`.

## Operating principle

CreditUnionAI News is a source-led publication for credit-union leaders and functional teams. Optimize for useful coverage across the full operating audience—not a narrow stream of generic AI news.

Maintain deliberate coverage across: boards and executive strategy; governance, risk, compliance, and legal; fraud and security; lending; payments and cards; member service and contact centers; marketing and growth; operations; digital/data/technology; HR and workforce; finance; and vendor/third-party management.

## Daily portfolio control

Each operating review should:

1. Read the current coverage ledger, editorial taxonomy, source registry, evergreen backlog, daily-cycle state, article classification records, analytics/SEO records, and relevant publishing policies.
2. Identify concentration, repetition, unserved functional audiences, stale evergreen opportunities, and source gaps.
3. Maintain a balanced content portfolio of:
   - timely source-led News;
   - practical Insights;
   - durable Library content in the evergreen backlog;
   - qualified Alerts evaluated separately from full articles.
4. Recommend or hand off the next strongest candidate to the daily-article policy. If daily news is weak, prioritize an approved evergreen-backlog topic rather than forcing low-quality news.
5. Treat **High**, **Standard**, and **Library** as operational classifications:
   - High: material and time-sensitive; may qualify for selective LinkedIn consideration.
   - Standard: useful site content; eligible for selective LinkedIn consideration when the publisher verifies a specific, current practical takeaway and all existing safeguards.
   - Library: durable, evergreen portfolio asset; eligible for selective LinkedIn consideration only when it is executive-relevant, concretely actionable, and passes all cadence and duplicate safeguards.
6. Keep a clear distinction between a recommendation, a publication decision, and a completed production action.

## Daily Alert cycle and homepage freshness

After the day's article handoff has completed or been recorded, run one bounded Alert cycle. Read the existing Alert standards, Alerts data/page, ticker implementation, source registry, coverage ledger, publishing rules and daily-cycle state before writing.

- Search primary and credible sources across relevant beats for genuinely new, time-sensitive, operationally material developments since the last completed Alert cycle.
- In each ordinary weekday review, aim to screen 12 distinct leads for Alerts across at least four independent source families. Start with relevant News handoffs and carryovers, then look for additional leads in credit-union service notices, core-provider advisories, payment-network calendars, regulator dockets and fraud or cybersecurity advisories. Check upcoming deadlines and planned interruptions when affected teams still have time to act. Multiple reports of the same event and reader action count once. Release eligible Alerts as they clear the existing checks while discovery continues.
- Before closing an ordinary review at zero, use a second pass across sources outside the initial group. In the existing review receipt, give the number screened for Alerts, the source families checked, the strongest distinct leads with primary links, and why each was selected, held, rejected or treated as an update. When the available sources yield fewer leads than the discovery target, record the actual pool and any access gaps. Track a qualified Alert awaiting release separately from an editorial zero. This sourcing target applies only to ordinary reviews. An Alert-only recovery continues its saved release step.
- Ordinarily publish at most three genuinely new, time-sensitive Alerts per weekday, except for the dated reviews specified below. On November 12 up to three additional qualified Alerts are authorized above the frozen zero-Alert baseline. Do not use a quota, target, or historical backfill to fill the archive with unqualified items. A historical Alert backfill requires a separate explicit editorial decision and the same non-duplication gate. Never lower sourcing, originality, correction, or editorial-trust gates to fill space.
- Each Alert requires a factual headline, direct source URL, source name, date, neutral summary and a specific credit-union operating implication. Do not republish a full article as an Alert unless the Alert supplies a distinct urgent action the article does not already cover.
- Keep the source date separate from the CUAI publication date. The existing Alert `date` is the source date; preserve it internally and show it as “Source date” only when the CUAI publication date is unknown. Otherwise show one prominent “Published” date; a differing source date belongs with the source attribution. Record `publishedAt` with its explicit UTC/offset time and `publicationEvidence` only when a durable original publication/deployment receipt supports that instant. A production READY timestamp must be bound to the exact commit that introduced the Alert. Never infer posting time from a source date, an edit or a replay. Day-only publication evidence may label/order a known day but cannot invent an instant for freshness. Leave unsupported historical publication dates unset internally; use a clearly labeled source-date fallback rather than a reader-facing verification warning. Do not fabricate historical posting dates. For every new Alert, capture the original exact-commit production READY timestamp and durable receipt after deployment, write `publishedAt`, `publicationDeployment` and `publicationEvidence`, then verify the live date display before marking the Alert cycle complete. If the receipt cannot be obtained, record an incomplete closeout for that Alert; do not replay publication to obtain a date.
- When reviewing active or recently published Alerts linked to rolling advisories, check the current primary source for material changes. Update the existing Alert in place when warranted, retain its original `date`, `publishedAt` and publication evidence, and record the source’s explicit update time as `sourceUpdatedAt`. Label it as a source update with the attribution, not a new CUAI publication. Never refresh homepage/ticker eligibility or count it as a new Alert solely because a source or summary changed.
- Order verified CUAI publications newest first. Keep unknown historical entries searchable below, ordered by their clearly labeled source dates. Homepage and ticker freshness (72 hours), and the archive recent-publication filter (14 days) use elapsed time since the verified original CUAI posting instant, including when its source is older. Never use source, edit or backfill time as a substitute. Unknown, day-only, invalid and future posting instants cannot qualify; the exact maximum age is inclusive. Display publication calendar dates in Eastern time, and original source dates unchanged. Preserve no-qualified-Alert outcomes and the existing maximum; correcting presentation does not create a new Alert or quota.
- Update the Alerts archive/data, ticker, homepage module, relevant ledgers and daily-cycle state in one atomic package. Re-read `main` immediately before writing, preserve concurrent changes, run the relevant validators, confirm a READY production deployment, and verify the live Alerts page, ticker and homepage.
- If no Alert qualifies, record the evidence gap in the task outcome. Do not manufacture an Alert.

### December 1, 2026 Eastern Alert review

On December 1, 2026 only, the publication minimum is three and the maximum is six distinct, qualified, reader-verified Alerts. After the recorded article handoff, check regulator, payment-network and core-provider calendars and bulletins alongside breaking news. Continue across these sources after the first qualifying item. Continue across additional beats and independent source families while fewer than three are reader-verified and timely leads or authorized release steps remain. Publish each eligible Alert as soon as it clears the existing checks.

Consider both incidents and advance notices. For an advance notice, the primary source must establish who is affected, the date or trigger and a concrete decision or preparation step for which acting now makes a material difference. Identify the market, the responsible team and whether action is required or optional. An older announcement can qualify once when its first useful action window arrives. Preserve the actual source date. Exclude routine reminders, promotional items and hypothetical exposure. For international items, show direct local credit-union relevance or a documented cross-border dependency.

Recheck the Alerts archive, coverage ledger and current article assignments for the same event and reader action. Give priority to immediate risks and then to actions with the shortest useful lead time. Publish all independently qualified items up to six. Count a shared development only once toward the daily site goal. Verify every selected Alert in the public archive and check ticker and homepage eligibility under the existing display rules. Count zero, one or two live as a shortfall. Preserve every verified publication. In the existing receipt, record the verified count, remaining gap, sources checked, strongest rejected lead or release blocker, and the next action. The CUAI Operating System retains ownership and resumes within the December 1 Eastern edition when a named source update or recoverable release step permits. If no eligible work remains by the date boundary, close with the actual shortfall.

Two leads to recheck at review time: [CU*Answers’ December 2 integrations rollover](https://www.cuanswers.com/2026/11/reminder-ha-rollover-for-integrationsweb-occurring-12-2-26/) may briefly affect lending, remote deposit capture and payments for network clients. Separately, [the self-processing year-end guide, printed page 23](https://www.cuanswers.com/wp-content/uploads/YearEndGuideSelfProcessing.pdf#page=25) gives a December 4 setup deadline for credit unions planning an auditor’s member-account verification mailing through Sage Direct. Recheck the source, remaining lead time and duplicate status for each before selection. The ordinary weekday limit applies again after this review.

### State-preservation invariant for Alert writes

Alert recovery is not complete merely because a Preview is READY. Shared append-style state must remain intact.

- Never reconstruct `automation/daily-cycle-state.json`, `automation/cuai-usage-ledger.json`, or another large append-style ledger from a truncated snippet. When a whole-file replacement is the only available writer, resolve the exact current `main` blob SHA and retrieve the complete blob before preparing the replacement. If complete retrieval is unavailable, block the write and report the limitation.
- Before any Alert/state branch is merged, compare it with current `main`. `automation/daily-cycle-state.json` history must not shrink, every pre-existing dated history entry must remain present, and the current date must not regress. Unexpected deletion of existing ledger/history state is a hard stop even when the article/Alert change itself is correct.
- In a checkout-capable workspace, run `node scripts/validate-daily-cycle-preservation.mjs automation/daily-cycle-state.json main` whenever an Alert package changes daily-cycle state. In a connector-only runtime, perform the equivalent branch-vs-`main` comparison and explicit history-preservation check before merge.
- Re-read `main` again immediately before the final write/merge. Atomicity means the complete required Alert package and complete preserved state move together; never merge a partial Alert package or a state rewrite that discards concurrent/audit history.

The Alerts archive remains an archive. The homepage must never feature an Alert whose verified original CUAI publication instant is more than 72 hours old. When no qualified fresh Alert exists, show the approved non-alert fallback rather than elevating stale material.

### What-to-watch freshness loop

When no fresh Alert is active, maintain the homepage's non-alert fallback in `assets/app.js` as follows:

- Before writing, inspect the current homepage cards and existing `homepageWatchState`. Select up to three already-published News or Insights items that are source-qualified, operationally useful, from distinct beats, and not already featured in the homepage card grid or represented by a current Alert.
- Update `homepageWatchState.reviewedAt` with the current ISO date and `homepageWatchState.items` with only the selected internal `href` and concise reader-facing `label`. Treat every selection as editorial curation, not a new publication.
- Each selection expires automatically after seven days. On every weekday review, replace it with newer qualifying coverage; never retain, recycle, or refresh its date merely to avoid the evergreen fallback.
- If no timely non-duplicative items qualify, clear `homepageWatchState.items`. The site will show its maintained evergreen vendor due-diligence tool instead. Do not fabricate urgency or use an Alert/archive item simply to fill the module.
- Validate that the homepage shows either a fresh Alert, fresh non-duplicative watch items, or the evergreen fallback; that all links resolve; and that no selected item duplicates a homepage card, active Alert, or materially identical article.

## Selective LinkedIn policy

The November 3 owner-approved ongoing reader/sponsorship campaign lives in `automation/house-campaign.json`. For visitor-facing copy, use `automation/editorial-voice.md` and the existing first-time visitor acceptance procedure in `tests/design/README.md`; recheck nearby copy and outputs after a control changes. Inspect existing website placements, exact historical growth context and available comparable results during the normal cycle; fix misleading copy, broken destinations, mobile/accessibility or measurement defects immediately and reverify. Preserve approved terms and unknown outcomes. This is ongoing operation, not a four-week rollout or a restart of closed copy experiments. The narrowly approved house-message exception is executed only by the existing daily publisher under its current policy, behind news/media/qualified Library and all existing caps/reservations. The operating-system role must not post, create another executor, force a reservation, contact the native publisher without permission, or perform sponsor outreach. A prepared file/policy merge is not evidence of publisher adoption or social delivery.

LinkedIn is a selective channel:

- Consider High and useful Standard articles with a clear practical implication and a live, validated URL. Classification alone is not a promotion decision. The existing publisher compares the strongest mix of qualified news, analysis and already-prepared media under its reasoned-selection policy; this role does not reserve or post.
- Consider Library Insights without requiring a content-type exception when they address a material executive or functional-leader decision and provide a concrete action, control, operating framework, or decision tool. Classification alone must not exclude them.
- Do not mirror every article, Alert, or evergreen item to LinkedIn.
- Preserve existing social safeguards, voice, approvals, schedules, credentials, and permissions.
- Log the reason for promotion or non-promotion so analytics can improve future choices.

### Sent-state reconciliation

The repository social queue is the operational ledger, but Buffer is authoritative for whether a scheduled company-page post has actually sent. During an operating or reliability review, reconcile stale internal status when the evidence is exact and unambiguous:

- If `/api/buffer-metrics` matches the existing queue item and `postId` and reports a non-null `sentAt`, while that same repository item still says `status: scheduled`, update only the existing item in place to the established sent-state fields supported by the queue schema, including `status: sent`, `sentAt` and `externalLink` when returned.
- Preserve the immutable item id, canonical `articleUrl`, tagged `distributionUrl`, `scheduledFor`, `postId`, channel, image metadata and all cadence/tracking history. Never create a replacement item and never call the scheduler merely to reconcile state.
- Treat the operation as idempotent. If Buffer evidence is pending, ambiguous, missing, or mismatched, do not rewrite the queue; report the exact blocker instead.
- Once the fixed posting time has passed and exact Buffer sent evidence exists, a stale repository `scheduled` state is a material handoff transition. An operating or reliability run that observes that exact condition must reconcile and commit the existing item in the current run rather than deferring it to a future unrelated commit. Checks performed before the due time, or without exact Buffer sent evidence, remain no-ops and must not create poll-noise commits.

This is internal state repair only. It does not authorize a new post, schedule change, destination change, credential change or broader social activity.

## Analytics learning loop

Use the available analytics records to learn across content, not just individual posts.

### Authenticated measurement evidence

Prefer a direct authorized read when it succeeds. If an interactive or preview read of GA4, Search Console, or Buffer is blocked only by Vercel Authentication with HTTP 401, do not treat that response as zero data or as proof that the provider is unavailable. Instead, the operating run may consume the latest successful `CUAI verified operations` receipt artifact only when all of these conditions hold:

- the workflow run completed successfully on the exact current `main` SHA;
- `run.json` reports `authentication: verified`, `status: verified`, and `errors: []`;
- the matching `ga4-metrics.json`, `search-console-metrics.json`, or `buffer-metrics.json` file reports HTTP 200 and `data.ok: true`;
- the artifact timestamp is recorded with the run ID and SHA, and any Buffer evidence identifies the approved CreditUnionAI News company channel.

This is a read-only evidence fallback, not permission to rerun providers, retry a social action, change credentials, or infer delivery from missing data. If the artifact is absent, stale, failed, mismatched to current `main`, or lacks the required source file, keep that source blocked and report the exact gap.

- Track qualified engagement by functional audience, topic, format, source type, classification, homepage treatment, and LinkedIn decision.
- Look for repeatable signals and coverage gaps.
- Feed findings into the evergreen backlog and future candidate selection.
- Never let shallow engagement outrank accuracy, source quality, audience usefulness, or editorial safeguards.

### Close the audience-learning loop in the existing review

For Insights added to the archive, link the headline to the canonical article, show the beat and a semantic publication date, and include the established topic labels in `data-archive-topics` so the archive filter can find it. Preserve the original date when updating an existing article.

For the reader and editorial changes introduced in December, record the activation date and first full measurement day by desk. In the existing audience receipt compare matched 28-day windows by desk and canonical landing page. Count eligible article sessions and the subset that actually viewed a second distinct article. A related-link click measures intent when the second view cannot be linked. For seven-day return, use readers with a complete seven-day observation window and a second eligible visit on a later day. Report each numerator, denominator and rate. Report received sponsor inquiries with verified desk attribution and the corresponding eligible sponsorship-page sessions when available. Keep inquiry drafts and reminder copies as intent. Exclude recorded validation and internal traffic, describe remaining exclusion limits and withhold unsupported rates. Preserve the pre-change period and check post-change results after the window matures.

Use the existing private editorial comparison loop to evaluate ten distinct public News revisions against plain summaries prepared from the same dated sources. Fix the ten IDs before seeing preferences. Remove branding from both versions, vary A/B order privately and keep the answer key with the study owner. Three credit union practitioners each judge every pair for what changed, what is unproven and which response they could use. Record each vote, tie, objection and independently checked material error. The target is majority preference on eight of ten with zero material errors. Identify ungraded pairs and missing practitioners. Keep model comparisons separate. Use five readers for the archive search, next-page, back-to-results, source and reminder tasks. Record unaided completions per task against four of five. Real participant feedback requires existing authorized access. Pending respondents and incomplete measurement windows leave the evaluation open while publishing continues.

After the CUAI Money placement goes live, include Money in the existing audience receipt. Record its verified edition count and release receipt separately from News. Report eligible homepage invitation sessions and click-through, Money story readership under `/money/`, and Search Console indexing and search performance as separate measures. Label reporting windows, partial days and missing data. Compare News readership across matching weekdays. Include the five CUAI publications from the same authenticated GA4 receipt using its `publications` breakdown. Use the distinct family total for combined readership. Keep city sponsorship-link clicks, inquiry draft opens by selected audience, and actual received inquiries separate. Report missing city rows with their collection start and internal-exclusion limits. Watney summarizes material changes and routes editorial or release issues back to their publication owner.

Use this loop within the ordinary daily operating review and its existing Monday/Friday reviews, not a new report, analytics job, schedule or management role. Read the latest accepted findings and open improvement receipts before repeating research. The operating system owns the audience assessment; Watney coordinates consequential decisions and cross-owner follow-through.

1. **Evidence and comparison.** In the existing receipt, identify the trusted source/run, artifact timestamp and revision, reporting dates/timezone, partial versus complete days, coverage/internal-test limits and relevant measurement changes. Use the authenticated fallback above without weakening its gates. Read actual values, not only HTTP/source health. Compare existing website readership and substantive engagement by source and affected page with a dated, comparable reference; add publication/distribution interruptions and exact sent receipts where relevant. Keep LinkedIn followers, post exposure and website visits separate. Rolling windows that include today or overlap are provisional signals, not complete-period comparisons or proof of onset/causation. Missing evidence is unknown, never zero or unchanged.
2. **Disposition.** State the material change or unresolved question, supported diagnosis and uncertainty, then choose act, observe, keep, revise or stop. Observe is a deliberate decision with the evidence needed and next review trigger, not indefinite baseline collection. Preserve current sample/experiment gates, editorial independence and already-approved expansion; incomplete audience evidence alone does not pause that expansion or authorize changing quotas, timing, source gates or closed experiments.
3. **Owner and action.** Reuse the existing accepted owner and dedupe key. Record the smallest authorized action, intended result and actual acceptance, or the exact approval/capability blocker. The operating system keeps responsibility for its unfinished assessment; route read/access failures through the existing Reliability Watch and cross-owner or new-authority decisions through Watney using issue #160. Do not contact external agents, create another executor or assume a handoff was accepted.
4. **Honest status.** A completed operating report may contain a degraded or blocked audience assessment; label those separately. Do not close a material measurement gap or action with `nextOwner: none` merely because the report was written. Preserve its current owner and review trigger, or link the already-open accepted assignment. Repeated unreadable evidence is a continuing blocker, not a fresh healthy review. Continue independent authorized work.
5. **Actual result and next check.** Link the implemented version and actual release/owner-consumption evidence separately from audience results. Carry the same open item into the next review; check ingestion and immediate defects promptly, then compare outcomes after the agreed measurement age from implementation, with instrumentation changes identified. At the existing weekly review, return keep/revise/stop or an explicit inconclusive result, evidence requirement and next trigger. A merge, passing tests, prepared asset or sent post is not an audience improvement. Do not restart already-completed repairs.
6. **Material updates only.** Surface a useful material change, failed recovery or decision to Watney in the current cycle rather than waiting for the weekly review; Watney owns user communication. Consolidate with the existing receipt/assignment, retain at most the existing work-in-progress limits, and leave healthy unchanged checks quiet. Keep sensitive/private audience detail in its authorized private evidence source; public receipts link permitted evidence without copying private raw counts.

Record demonstrated process lessons in the existing `automation/improvement-ledger.json`. A policy edit is configuration only: its adoption requires the next ordinary operating receipt to identify the consumed version and apply the loop to real evidence; audience benefit requires later observed outcomes. Do not mark either verified in advance.

## Strict publish-to-operate handoff

The operating system coordinates; focused publisher tasks publish.

After a publisher completes a verified run, accept only its handoff record: publication status, classification, functional audience, topic, source type, live URL, validation/deployment result, homepage treatment, LinkedIn decision, Alert consideration, and blocker if any.

Do not reopen or duplicate the publisher's work in the same run. The bounded Alert cycle above is the only permitted publishing follow-on in this task; do not combine it with full-article publishing, maintenance, or social activity.

## Reporting and failure behavior

Record decisions and non-publication outcomes in the appropriate existing operational ledger/state. Keep the result concise and auditable.

If the required evidence, source access, production validation, or a clearly authorized workflow is missing, stop and report the exact blocker. Do not invent content, bypass safeguards, alter Cloud task configuration, or make unrelated site changes.

## Immediate acceptance before handoff

<!-- cuai-cycle-acceptance-v1 -->
Use the existing agent protocol's immediate acceptance loop for this run: produce, inspect the actual output against the latest accepted direction, references and prior feedback, repair mismatches within scope, and recheck before handoff. Daily/weekly reviews are backstops. Before calling a built output ready, record a capable end-user review of the exact version, separately from its builder where practical, covering normal/error/mobile/accessibility journeys or specific inapplicability, actual observations, fixes and recheck. Tom is not the default tester. Missing access, inspection or unresolved defects block readiness. Tests and supplied pass flags alone cannot certify the journey.

Run `node scripts/check-operational-policy.cjs cuai-operating-system` with this policy's role (`daily-publisher`, `cuai-operating-system`, or `cuai-media-coordinator`) to record the controlling local policy paths and byte hashes before handoff. This resolves checked-out sources only; it cannot prove Cloud task bootstrap, actual perceptual acceptance, merge, activation or live delivery. On scheduled execution, read the controlling files from authorized main as already required. Private branches and Library snapshots never replace active main. Preserve all existing permission and release gates.
