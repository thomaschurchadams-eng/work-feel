# Analytics measurement

## Approved CUAI house campaign

The November 3 campaign is defined in `house-campaign.json`, independently of the existing CAI promotion. `cuai_house_view` records at least 50% visible once per surface/page load; `cuai_house_click` records the first click per link/page load. Compare clicks and viewable impressions for the same campaign, message, placement and matched dates; these are not unique people or a strict cohort funnel. `cuai_sponsor_inquiry_intent` records one mailto opening per page load, never a sent email, accepted inquiry, booking or sale. No email addresses, message text or organization details enter these event payloads. The shared footer uses the fixed site-footer placement; its visible public email address is not included in event parameters. Inquiry intent deduplicates across all email links in the page. Known local/internal/automated traffic is suppressed by the existing sender and guarded tag bootstrap on the four initially guarded campaign routes. Filter effectiveness and actual collected events still require observed production evidence.

Public historical growth is the approved conservative 176%, CUAI GA4 sessions for September 30–October 29 versus August 31–September 29, 2026, America/New_York. The original October 30 analytics-owner observed-report receipt supports it; it is not a raw export or a fresh GA verification. Underlying counts remain private. Preserve exact dates, processing/internal-exclusion uncertainty and the distinction from unique qualified decision makers or guaranteed reach. Later unmatched CUAI/CAI banner windows cannot update this claim. Each existing review cycle checks actual journeys and comparable evidence, repairs failures immediately and reports unknowns; no new analytics job or schedule is created.

CreditUnionAI News uses GA4 measurement ID `G-RF6EFK06G5` and Vercel Web Analytics. The shared `assets/app.js` layer sends privacy-safe editorial events to GA4 when `gtag` is available.

## Publication requirements

Every new News or Insights article must put the six attributes defined in `automation/analytics-measurement.json` on its `body` element. Values must use IDs from `automation/editorial-taxonomy.json`.

Example:

```html
<body
  data-section="insights"
  data-editorial-function="operations"
  data-technology="agents-automation"
  data-content-format="checklist"
  data-audience="functional-leader"
  data-maturity="practical-now">
```

The tracker infers section and generic defaults for older articles, so existing pages continue to produce events. New articles must not rely on those defaults.

## LinkedIn distribution attribution

Every LinkedIn item must preserve the canonical article URL in `articleUrl` and create a separate `distributionUrl` with exactly these parameters:

- `utm_source=linkedin`
- `utm_medium=organic_social`
- `utm_campaign=cuai_news`
- `utm_content=<immutable social queue item id>`

The LinkedIn copy must use `distributionUrl`, not the untagged canonical URL. Do not add reader identifiers, names, email addresses, free-form text, or other personal data to campaign parameters.

The production scheduler at `/api/buffer-schedule-tracked` rejects queued items with missing, altered, or unapproved UTM parameters. The canonical page remains unchanged for SEO and internal linking.

## CUAI-to-CAI attribution

CAI promotions are clearly labeled sponsored/house surfaces and remain separate from independent editorial performance. The September 2026 experiment shows one message in two locations: the sitewide header and a compact contextual follow-up on the home, News, Insights and article surfaces. A browser receives the same randomly selected message on return visits through a local-storage assignment; no identity or form data is stored.

The two messages test current training against current readiness. Both lead to CAI's live Early Access guide and use `creditunionainews / site_banner / cai_current_readiness_sep2026 / <placement>_<variant id>`. The copy promotes continuously current training and readiness; it does not claim that CAI presently awards a verified formal certification.

A viewable impression is recorded after at least 50 percent of a banner is visible. Browsers that cannot establish viewability omit impressions rather than count unseen banners; their clicks still record. The tracker sends generic `cai_banner_impression` and `cai_banner_click` events plus short cell-specific event names for every placement/message combination listed in `automation/cai-banner-experiment.json`. This makes all four CTRs available through the existing reporting feed without a new GA4 custom dimension. For an ordinary same-tab click, navigation waits for GA4's event callback with a 500 ms fallback; modified and new-tab clicks do not delay the browser because the source page remains open. Downstream CAI sessions, intent and leads require CAI-side evidence and must not be inferred from a CUAI banner click alone.

Run the experiment for at least 14 days and 100 viewable impressions per variant. Declare a message winner only with at least five clicks, a 25 percent or greater relative CTR lift, and at least one independently observed CAI intent event or lead. If results are inconclusive, continue to 250 impressions per variant and retain the clearer message. Stop the experiment for a broken destination, misleading claim, editorial confusion, or a material accessibility or performance regression. Exclude internal verification traffic from customer conclusions.

## Buffer performance feed

The read-only production endpoint `/api/buffer-metrics` returns the prior 28 days of sent CreditUnionAI News LinkedIn posts, normalized Buffer metrics, metric freshness, ledger matching, and separate 7-day and 28-day summaries. It accepts only the exact current Vercel deployment commit and never returns the Buffer API key, account member data, names, email addresses, form values, or reader-level data.

Buffer refreshes post metrics approximately daily. A recent post with no metrics or a null `metricsUpdatedAt` is pending, not a zero-performance post.

## GA4 reporting feed

The read-only endpoint `/api/ga4-metrics?commitSha=<CURRENT_PRODUCTION_COMMIT_SHA>` queries the Google Analytics Data API and returns privacy-safe aggregate 7-day and 28-day views for the CEO/growth loop.

The same private receipt includes `publications` for CUAI News/main site, Money, Atlanta, Dallas–Fort Worth, Portland and their combined reach. The two named rolling windows include today in the property's timezone. Each audience and acquisition report uses a production hostname filter. The Money path on the parent is `/money` or `/money/…`. The rest of the parent, including its shared directory and sponsorship page, is the main site. Use `familyAudience` for total reach. People and sessions can appear in more than one publication, so adding the publication rows overstates reach.

`citySponsorshipEntries` counts clicks from a city reader into sponsorship information. `sponsorshipInquiryIntents` counts openings of the email draft, with the selected audience when available. Legacy or unlabeled inquiries remain unattributed. An inbox receipt or commercial record supplies evidence of an inquiry received, a booking or a sale. Referred views summarize observed navigation between publications without retaining referral URLs. When a city receives only the main origin, News versus Money is unknown. Missing or truncated referrers prevent complete journey counts. Aggregates include source completeness flags. Interpret empty rows, omitted coverage, the local instrumentation start and internal-traffic settings when considering sponsor claims.

It reports:

- site active users, new users, sessions, engaged sessions, engagement rate and page views;
- acquisition by session source, medium and campaign;
- LinkedIn sessions by `utm_content` using GA4's `sessionManualAdContent`, filtered to `linkedin / organic_social / cuai_news`;
- CUAI editorial/conversion event totals (`article_view`, `engaged_reader`, `scroll_depth`, `source_click`, `related_content_click`, `newsletter_intent`, `outbound_click`, CAI banner impressions and clicks, and the two banner message variants);
- page-level views, users, 90% scrolled users and engagement duration;
- Search Console landing-page metrics when the GA4 property has an active Search Console link and the requested fields are available.

The endpoint never returns service-account secrets, client IDs, user IDs, names, email addresses, form values or free-form reader input. It rejects requests that do not supply the exact deployed Git commit SHA.

### Required Vercel environment

The reporting endpoint requires:

- `GA4_PROPERTY_ID` — the numeric GA4 property ID (not the `G-...` measurement ID), and
- either `GA4_SERVICE_ACCOUNT_JSON`, or both `GA4_CLIENT_EMAIL` and `GA4_PRIVATE_KEY`.

The Google Cloud project behind the service account must have the Google Analytics Data API enabled. Add the service-account email to the CUAI GA4 property with read-only Viewer access. Keep credentials only in Vercel environment variables; never commit them to GitHub.

If configuration is absent, `/api/ga4-metrics` returns `ga4_reporting_not_configured` with only the missing configuration categories. If the service account lacks property access, it returns `ga4_property_access_denied`. The CEO must treat either result as a reporting blocker, never as zero traffic.

GA4's built-in `scrolledUsers` metric represents users reaching at least 90% of a page. CUAI's custom 50% scroll event can be counted as `scroll_depth`, but a reliable 50%-versus-90% Data API breakout requires the threshold event parameter to be registered as a GA4 custom dimension.

## Weekly growth review

Analyze the full path:

1. LinkedIn impressions and reach;
2. reactions, comments, shares and engagement rate;
3. LinkedIn clicks and GA4 sessions attributed through the UTM values;
4. article views and engaged-reader rate;
5. 50% and 90% scroll rates;
6. source and related-content clicks;
7. newsletter-intent rate and return visits;
8. clearly labeled CUAI-to-CAI banner clicks and downstream CAI attribution when independently available.

Compare results by editorial function, technology, format, audience, maturity, section, landing page, post format, publication weekday and posting time. Use the 7-day view for operating observations and the 28-day view for directional decisions. Do not change the publishing mix or schedule from one anomalous post; require a reasonable comparable sample or a repeated pattern.

Diagnostic rules:

- High impressions with weak clicks: improve the post hook, headline, visual treatment or relevance signal.
- Strong clicks with weak engaged reading: improve the article opening, promise alignment, structure or page experience.
- Strong reading depth with weak newsletter intent: improve the newsletter proposition and placement.
- Strong reactions but weak traffic: classify primarily as awareness rather than a traffic-winning format.
- Strong LinkedIn and onsite outcomes across comparable posts: increase production around the winning topic, audience and format while preserving editorial diversity.

Also review Vercel visitors, page views, referrers and production health. Recommend schedule or portfolio changes only when the sample is sufficient. Never send or report email addresses, names, form values, or free-form reader input.


## Authenticated source collection — September 5, 2026

The SHA-only URLs above are historical. Production metrics require the trusted GitHub workflow identity described in `SECURE-OPERATIONS.md`. Retrieve the latest `CUAI verified operations` source receipts; do not treat inaccessible live endpoints as zero data or try to expose credentials in a URL.

## Search Console query detail (local review proposal)

The direct `/api/search-console-metrics` response adds `topQueries` (25 rows) and `topQueryPages` (50 query/page pairs) to each existing 7-day and 28-day window. Existing `aggregate` and `topPages` fields remain compatible. It uses the existing service account, readonly scope, trusted workflow identity and exact deployment-commit check. No new permission, provider configuration, or credential is needed by this patch.

Requests explicitly use finalized data in Pacific calendar dates through yesterday. These are requested windows, not proof that yesterday's data is available: Search Console is delayed, not a real-time story feed. Each detail view reports availability, row limits, returned/redacted counts, aggregation type and incomplete coverage. Optional detail failures preserve totals/page reporting and mark detail unavailable. Empty detail rows cannot establish absent demand. Query rows are top rows by clicks; anonymized queries, provider limits and contact-detail exclusions mean they must never be summed to reconstruct totals.

Query text is restricted internal reporting data. Obvious email/phone-like queries and overly long values are omitted as an additional precaution, not a guarantee that all sensitive text can be recognized. Keep responses out of public pages, committed receipts and fixtures containing real queries. Do not infer reader identities or expose credentials. The endpoint retains no-store/noindex headers.

In editorial review, compare 7-day and 28-day query/page evidence for recurring questions or unmet explanations. Treat small samples, missing detail and delayed data as uncertainty. Search evidence can inform candidates within existing mission-fit, sourcing, relevance, freshness and quality rules; it must not mandate an article, rewrite source gates, or change the existing publishing cadence or scheduled prompts.

API behavior reference: https://developers.google.com/webmaster-tools/v1/searchanalytics/query

The operations runner strips each query string from saved Search Console receipts before their existing GitHub Actions artifact upload. Aggregate/page fields, detail metrics and availability evidence remain; `queryTextPersistence` marks the omission. Query text is available only in the authorized endpoint response, not in public pages, client code, logs, or uploaded receipts. The patch does not introduce another privileged query consumer or change scheduled prompts.

## Archived article measurement

News and Insight article HTML is retained byte for byte so earlier publication receipts can still be verified. On these routes the production response policy blocks the historical inline Google configuration. The shared reader script applies the current visitor checks before enabling measurement. An archived page can still download the public Google tag for a marked internal visit without sending an Analytics event. The browser storage marker applies to the origin where the operator sets it. Use intercepted requests for synthetic reader tests and check Google’s authenticated report for actual readership.
