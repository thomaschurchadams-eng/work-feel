# CUAI internal improvement and evidence tools

Status: a bounded private implementation. This source is not a publishing policy,
a new scheduler, an active product release, or evidence of ordinary owner adoption.
The current-main publisher and Operating System policies retain their release gates.

## Purpose and existing owners

Turn existing structured reporting into a reproducible internal evidence asset;
give the current owner a small checker for evidence accompanying proposed model,
tool, workflow and data-product improvements. Reuse the existing improvement ledger,
Intelligence registries, Growth Engine and Evolution Register. Do not establish a
second vendor database, experiment backlog or permanent management role.

The existing Operating System may consume these tools for private portfolio and
product evidence work when its current task explicitly assigns that responsibility.
Watney coordinates wider priorities. Existing publication owners retain public
release. A temporary independent reviewer checks material changes. The builder
cannot certify its own change or alter its authority through these tools.

## Inputs and privacy

Fetch a single current-main commit through existing authorized GitHub access, then
read these exact paths at that commit. Never mix files read at moving main refs:

- `automation/coverage-ledger.json`
- `money/latest/feed.json`
- Retained `money/YYYY-MM-DD/feed.json` files enumerated from the same exact Git tree
- `automation/vendor-registry.json`
- `automation/improvement-ledger.json` (optional evidence-assessment input)

Create a manifest with `sourceRevision`, explicit ISO `observedAt`, and `inputs`.
The input keys are `coverage`, `moneyFeed`, `vendorRegistry`, `improvementLedger`.
For each retained dated Money feed add `moneyHistory_YYYYMMDD`; its
`repositoryPath` must be the exact dated feed path, not the latest-feed alias.
Each supplied input needs its local `path`, byte `sha256`, and `repositoryPath`.
The host must verify that the GitHub responses actually belong to the recorded
commit. A caller-supplied SHA or receipt string does not authenticate itself.

Store generated data outside the deployable repository and on a verified private
owner surface. This public static repository is not private storage. Retain titles,
references, evidence levels and hashes; do not copy original source bodies or images.
Keep the same private asset identity across refreshes. Use its actual version guard
when saving, and preserve the last accepted version when a refresh fails.

The asset is a derived reference catalogue, not canonical reporting, a market-wide
AI adoption index, a current-source check or commercially cleared source material.
Missing data stays missing. News source-publication dates and Money recorded dates
retain different meanings. Vendor attribution holds survive extraction. Money's
permanent student-loan exclusion applies to derivative work; the explicit-term
screen is not a substitute for the publisher's full editorial judgment.

`claimLimit.reference` points to the exact source record and field. Consumers MUST
dereference it from the pinned input before describing deployment, impact or next
actions. A `present` flag alone contains no claim and proves no outcome. Records
without supporting source metadata can help find prior reporting, but cannot be
upgraded to source-complete findings. Local exports are not ingested in v1: their
recorded source date can mean verification date. Add adapters only after source
semantics and product independence have been tested for each market.

## Run and resume

Use the existing Node runtime, with no install or model API dependency:

```sh
node --test tests/evidence-catalogue.test.cjs tests/capability-evidence.test.cjs tests/innermost-loop-runner.test.cjs
node scripts/run-innermost-loop.cjs --manifest /private/inputs.json --output /private/CUAI-Evidence-Catalogue.json
```

For a known existing output, add `--expected-output-sha` with its current SHA-256.
The same inputs and observation timestamp reproduce the same bytes; the runner
returns `unchanged` instead of writing again. Check input digests before refreshing
so an unchanged catalogue does not create an unnecessary saved version.

The runner refuses outputs within its repository, symlinks, input or manifest
aliases, unknown overwrites and stale expected digests. It writes mode 0600,
syncs a temporary file and renames under a sibling exclusive lock. This coordinates
cooperating local runners; it is not a distributed authorization or lease service.
A leftover lock is a blocked/unknown execution state: inspect ownership and outcome
before retrying, never delete another worker's lock automatically. Private remote
save uses the storage provider's version guard separately. On a save timeout, read
the actual current identity/version before retrying; never blindly create a copy.

Unavailable or malformed input is reported independently when possible. A byte
digest mismatch fails the integrity check without replacing the last accepted
asset. No failure in this pass can pause or mutate a publisher, Alert, social queue,
provider account or source ledger. The command contains no network/model calls.

## Retaining historical Money references

The history adapter merges only matching stable Money IDs and canonical article
URLs. A current latest-feed row takes precedence; otherwise the latest validated
dated-feed path supplies the selected row. Every contributing snapshot retains
its own path, row hash and selected state. Different row hashes are explicit
revision differences, not evidence that a claim was corrected or independently
verified. Identity/URL conflicts remain quarantined. An item absent from the latest
feed can therefore remain searchable through its dated source.

Include every retained dated feed discovered at the pinned source revision. This
preserves supplied historical evidence, not a claim of a complete historical archive.
The runner refuses an unavailable declared history input or a refresh that silently
omits a previously ingested dated path; it preserves the prior private asset. If a
source owner retires a historical feed, reconcile its archived source and exact
revision before changing the adapter or its removal policy. Do not relabel an older
snapshot as current evidence. Historical inclusion never implies current liveness,
continued eligibility or new public-release authority.

## Capability evidence, not self-granted authority

The optional `capabilityTrial` object extends an entry in the existing improvement
ledger; legacy entries remain untouched. It records kind, exact incumbent and
candidate versions, actual owner, source reference, input and fixed evaluation
contract digests, available access, resource evidence, rollback, and explicit
absence of new spend/account/permission changes. `currentCapabilityContexts` in
the manifest provides the independently read current versions for each entry ID.

`assessCapability` returns blocked, ready-for-private-trial, keep-baseline, or
ready-for-owner-adoption-review. It never returns deployed or authorized. Tests
must cover representative held-out and failure cases, preserve a measured quality
guardrail, demonstrate a real improvement, and receive a different exact-version
reviewer. The host independently verifies evidence references and current authority.
Comparison completeness cannot prove a receipt is authentic or a model is available.

New models are candidates only after access is verified in the actual execution
surface. A model listed in another session or available through an API is not proof
that a saved ChatGPT task uses it. Configuration, service plans, permissions and
model selection stay under their existing controls. Retain the incumbent on a tie,
regression, missing evidence or unavailable candidate.

## First consuming workflow

The initial private product experiment is an institution watchlist brief: identify
what changed, its recorded source, its stage, and what remains unproven. This advances
CUAI's existing analytics-product hypothesis. It is not a new public launch or
commercial claim. Use the existing audience process for demand signals, and retain
source gaps rather than inferring demand or implementation from article metadata.

Use the ordinary OS receipt for material updates. Record controlling helper commit,
input commit/hashes, asset identity/version, actual query or brief, independent
review, next owner and next trigger. Keep configuration, builder demonstration,
ordinary consuming-owner use, repeated-use adoption and business outcomes distinct.
The existing Evolution Register supplies the applicable adoption criteria; this
tool does not invent a numeric threshold. Do not manufacture tasks for a quiet run.

Rollback is limited to the optional helper/supplement and last private asset version.
It must not revert public content or overwrite canonical source histories. Merge of
this helper into main, if needed, follows the existing repository/release checks and
shared-owner coordination. A branch is support-code provenance only, never a replacement
for current-main editorial or release authority.

## Private product experiment utilities

The existing OS can own a bounded private product experiment when its saved task
explicitly contains Tom's assignment. Product responsibility includes the user
question, evidence, prototype, independent evaluation, actual internal use and a
keep/revise/stop decision. Watney coordinates priorities; temporary specialists
assist. This source does not itself assign work or activate a retired PM role.
Use the existing project record and issue160, with one private resume packet for
the selected experiment. An unavailable optional product never blocks publishing.

`scripts/render-product-explorer.py` uses Python 3 standard library to render an
offline screening view. It verifies an independently admitted manifest digest,
the exact sample bytes, catalogue digest, record inventory and holds. This version
accepts metadata-only records; source audits are separate evaluation evidence.
It preserves outcome qualifications and source gaps, and searches both titles and
recorded evidence. No model, network or provider request is made.

```sh
python3 -m unittest discover -s tests -p test_product_explorer.py -v
python3 scripts/render-product-explorer.py --sample /private/screening-sample.json --catalogue /private/CUAI-Evidence-Catalogue.json --manifest /private/candidate-manifest.json --expected-manifest-sha ADMITTED_DIGEST --output /private/explorer.html
```

Supply the expected current output digest for a changed existing output. Same-byte
replay returns unchanged. The manifest pin must come from the owner's verified
admission record, not from the candidate being evaluated. Integrity checks do not
authenticate the owner or prove source truth. Preserve private-file identities and
use provider version guards on remote saves; never overwrite an uncertain result.

`scripts/product-evaluation/score.py` checks a separately frozen private evaluation
contract, sample/source binding, reference key, independent review and paired
timing. Its tests are synthetic, contain no private questions and can run alone:

```sh
python3 -m unittest discover -s scripts/product-evaluation -p test_score.py -v
python3 scripts/product-evaluation/score.py --contract /private/evaluation/contract.json --dataset /private/screening-sample.json --source-bundle /private/candidate-manifest.json --scaffold-reference --output /private/reference-key.draft.json
```

The evaluator materializes its protected questions and reference template beside
the private contract. Keep them out of builder/tuning context until the candidate
is frozen. Scaffolding makes unfilled expected fields, not reference answers. A
full score additionally requires `--reference`, `--review`, `--timing`,
`--candidate-output` and `--baseline-output`. Missing evidence returns INCOMPLETE;
no performance claim is inferred. Results do not grant adoption or public authority.
The script checks declared review evidence and arithmetic, not semantic truth or
reviewer authentication. The receiving owner must verify those separately.

Actual sample records, research tasks, reference answers, timing evidence and
private artifact locators stay outside this public repository. A fixed sample is
not a representative market dataset. A successful local screening demonstration
is distinct from an audited product comparison, ordinary owner use, repeated
beneficial adoption and evidence of customer demand.
