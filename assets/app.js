  (function () {
  const pagePath = window.location.pathname;
  // Published article HTML stays byte-identical to its editorial receipt.
  for (const link of document.querySelectorAll('#primary-navigation a[href="/episodes.html"], .footer-links a[href="/episodes.html"]')) {
    link.remove();
  }
  // Historical article verification includes the saved HTML. Add shared Money
  // navigation at render time so those verified files keep their original bytes.
  for (const [selector, placement] of [
    ['#primary-navigation a[href="/news.html"]', 'navigation'],
    ['.footer-links a[href="/about.html"]', 'footer']
  ]) {
    const anchor = document.querySelector(selector);
    if (anchor && !anchor.parentElement.querySelector('[data-money-entry]')) {
      const entry = document.createElement('a');
      entry.href = '/money/';
      entry.dataset.moneyEntry = placement;
      entry.textContent = 'CUAI Money';
      anchor.after(entry);
    }
  }
  for (const anchor of document.querySelectorAll('#primary-navigation [data-money-entry], .footer-links [data-money-entry]')) {
    if (anchor.parentElement.querySelector('a[href="/local/"]')) continue;
    const entry = document.createElement('a');
    entry.href = '/local/';
    entry.dataset.localEntry = anchor.dataset.moneyEntry;
    entry.textContent = 'CUAI Local';
    anchor.after(entry);
  }
  const isNewsArticle = pagePath.startsWith('/news/');
  const isInsightArticle = pagePath.startsWith('/insight-');
  if (isNewsArticle || isInsightArticle) {
    document.body.classList.add('page-article');
  }
  if (isNewsArticle) {
    document.body.classList.add('page-news-article');
  } else if (isInsightArticle) {
    document.body.classList.add('page-insight-article');
  }


  const caiBannerExperiment = {
    // Temporary owner-requested pause. Keep variants, assets and attribution intact.
    enabled: false,
    id: 'cai_current_readiness_2026_09',
    storageKey: 'cuai_cai_banner_variant_2026_09',
    campaign: 'cai_current_readiness_sep2026',
    variants: [
      {
        id: 'v1a_current_training',
        headline: 'AI training should move as fast as AI does.',
        detail: 'Current, credit-union-specific practice for new models, emerging risks, and the decisions teams face now.',
        cta: 'See current training'
      },
      {
        id: 'v1b_current_readiness',
        headline: 'Prepare your credit union for what changed in AI this week.',
        detail: 'Build durable judgment, then keep it current as models, regulation, and industry practice evolve.',
        cta: 'Explore current readiness'
      }
    ]
  };

  const chooseCaiBannerVariant = () => {
    try {
      const stored = window.localStorage.getItem(caiBannerExperiment.storageKey);
      const match = caiBannerExperiment.variants.find((variant) => variant.id === stored);
      if (match) return match;
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      const selected = caiBannerExperiment.variants[values[0] % caiBannerExperiment.variants.length];
      window.localStorage.setItem(caiBannerExperiment.storageKey, selected.id);
      return selected;
    } catch {
      return caiBannerExperiment.variants[Math.floor(Math.random() * caiBannerExperiment.variants.length)];
    }
  };

  const instituteBannerMarkup = (variant, placement) => {
    const destination = new URL('https://www.cooperativeaiinstitute.com/early-access-guide');
    destination.search = new URLSearchParams({
      utm_source: 'creditunionainews',
      utm_medium: 'site_banner',
      utm_campaign: caiBannerExperiment.campaign,
      utm_content: `${placement}_${variant.id}`
    }).toString();
    return `
      <div class="container institute-banner-inner">
        <div class="institute-banner-copy">
          <span class="institute-banner-kicker">Sponsored · Cooperative AI Institute</span>
          <p><strong>${variant.headline}</strong><span>${variant.detail}</span></p>
          <a class="institute-banner-cta" href="${destination.href}">${variant.cta} <span aria-hidden="true">→</span></a>
        </div>
      </div>
    `;
  };

  const createInstituteBanner = (variant, placement, compact = false) => {
    const banner = document.createElement('aside');
    banner.className = `institute-banner institute-banner--sponsored${compact ? ' institute-banner--compact' : ''}`;
    banner.dataset.caiBannerExperiment = caiBannerExperiment.id;
    banner.dataset.caiBannerVariant = variant.id;
    banner.dataset.caiBannerPlacement = placement;
    banner.setAttribute('aria-label', `Sponsored: Cooperative AI Institute — ${placement.replaceAll('_', ' ')}`);
    banner.innerHTML = instituteBannerMarkup(variant, placement);
    return banner;
  };

  const addInstituteBanners = () => {
    if (!caiBannerExperiment.enabled) return;
    if (document.querySelector('.institute-banner')) return;
    const header = document.querySelector('header');
    if (!header) return;
    const variant = chooseCaiBannerVariant();
    header.insertAdjacentElement('afterend', createInstituteBanner(variant, 'sitewide_header'));

    const isExperimentSurface =
      document.body.classList.contains('page-home') ||
      isNewsArticle ||
      isInsightArticle ||
      ['/news.html', '/insights.html'].includes(pagePath);
    if (!isExperimentSurface) return;
    const secondaryAnchor = document.body.classList.contains('page-home')
      ? document.querySelector('.latest-alert-section')
      : document.querySelector('.article-body') || document.querySelector('main > section:first-of-type');
    secondaryAnchor?.insertAdjacentElement('afterend', createInstituteBanner(variant, 'contextual_followup', true));
  };
  addInstituteBanners();

  const alertsData = [
    {"slug":"halopsa-keep-unauthenticated-features-off","label":"Third-party technology risk","headline":"Halo advises customers to keep unauthenticated features disabled","summary":"For credit unions using Halo, the near-term decision is whether a vendor-managed feature or integration should stay disabled while the company continues security work. In its December 31 status update, Halo said it was still seeing widespread automated scanning and that anonymous and unauthenticated functionality remained disabled while it hardened the service. The vendor recommended single sign-on or multifactor authentication for support agents. It also asked customers to review connected applications and remove unused ones. A credit union that depends on an affected self-service workflow can confirm with its provider which functions are off and arrange a temporary support channel. CISA gives federal agencies a January 3, 2027 remediation date for CVE-2026-160777. The vendor’s ongoing restriction is the immediate reason for other affected operators to make the access and continuity checks now.","impact":"Credit union IT teams and service providers using HaloPSA · Ask the Halo operator to keep unused unauthenticated features disabled, require single sign-on or multifactor authentication for agents, and check whether integrations still need their current access. · Halo says anonymous and unauthenticated functionality remains disabled while hardening continues. CISA lists January 3, 2027 as the federal remediation date for the separate HaloPSA catalog entry.","sourceName":"Halo Service Solutions","sourceUrl":"https://status.haloservicesolutions.com/","date":"2026-12-31","publishedAt":"2027-01-02T11:11:06Z","publicationEvidence":"https://creditunionainews.com/alerts/#halopsa-keep-unauthenticated-features-off"},
    {"slug":"papercut-december-29-upgrade","label":"Security operations","headline":"PaperCut asks NG and MF operators to install another security update","summary":"The vendor’s December 31 update to its bulletin covers NG and MF, including systems patched earlier in the month. PaperCut directs operators on the 26 branch through 26.0.7 to install 26.0.8. Operators staying on the 25 branch can install 25.0.15 for the issues in this bulletin. PaperCut recommends 26.0.8 or later for Linux and macOS because 25.0.15 omits the Print Provider fixes from the December 10 bulletin. Operators on 24 or earlier should check the upgrade requirements for 26.0.8. PaperCut Hive, Pocket, Mobility Print and Print Deploy are outside the December 29 bulletin. Ask the team or provider operating the print server to confirm the installed build and review the configuration changes in the checklist. CISA lists January 2 for federal remediation of CVE-2026-160619. For credit unions with an affected installation, the vendor’s instruction to update supplies the immediate trigger.","impact":"Credit unions and service providers running PaperCut NG or MF · Confirm the installed NG/MF build and follow PaperCut’s upgrade checklist for that branch. · PaperCut calls for affected deployments to update as soon as possible. January 2 is CISA’s federal remediation date.","sourceName":"PaperCut","sourceUrl":"https://www.papercut.com/kb/Main/papercut-ng-mf-security-bulletin-29-dec-2026/","date":"2026-12-31","publishedAt":"2027-01-01T11:12:30Z","publicationEvidence":"https://creditunionainews.com/alerts/#papercut-december-29-upgrade"},
    {"slug":"usda-retires-form-3555-21","label":"Mortgage origination","headline":"USDA drops Form RD 3555-21 from rural mortgage commitment requests","summary":"Lenders in USDA’s Single Family Housing Guaranteed Loan Program can remove the retired form from their conditional commitment checklist immediately. USDA Rural Development says lenders no longer need to complete or submit Form RD 3555-21 when requesting a conditional commitment. The December 28 notice identifies the retired document as the Request for Single Family Housing Loan Guarantee. Procedure Notice 665 removes references to the form from the program handbook, including the guidance on informing applicants and obtaining credit. Lenders reviewing their documentation should distinguish removal of that form from the separate requirements governing the loan package.","impact":"Credit unions originating USDA-guaranteed single-family housing loans · Remove Form RD 3555-21 from the conditional commitment request checklist. · USDA made the change effective immediately on December 28.","sourceName":"USDA Rural Development","sourceUrl":"https://content.govdelivery.com/accounts/USDARD/bulletins/437ce2f","date":"2026-12-28","publishedAt":"2026-12-31T10:03:02Z","publicationEvidence":"https://creditunionainews.com/alerts/#usda-retires-form-3555-21"},
    {"slug":"fincen-fi-portal-restored-january-8","label":"BSA filing operations","headline":"FinCEN reopens FI Portal ahead of January 8 filing deadline","summary":"FinCEN restored its FI Portal on December 30. Affected filers have until January 8 for covered reports originally due November 18 through January 7. FinCEN says it notified affected filers directly about the extension for responses to section 314(a) requests, geographic targeting orders and Foreign Financial Agency requirements submitted through the FI Portal. Credit unions participating in section 314(b) information sharing should also submit an annual registration by January 8 if it came due while the portal was unavailable. FinCEN’s separate order for institutions using Secure Data Transfer Mode sets a December 30 filing deadline for covered reports.","impact":"Credit union compliance teams handling FI Portal requests or section 314(b) registrations · Check the institution’s FinCEN notice and submit covered FI Portal reports and any affected annual registration by January 8. · The applicable filing date is January 8, 2027.","sourceName":"Financial Crimes Enforcement Network","sourceUrl":"https://www.fincen.gov/sites/default/files/100/FAQs-Regarding-Service-Disruption.pdf","date":"2026-12-30","publishedAt":"2026-12-30T22:03:35Z","publicationEvidence":"https://creditunionainews.com/alerts/#fincen-fi-portal-restored-january-8","notice":{"kind":"deadline","date":"2027-01-08","checkedOn":"2026-12-30","audience":"Credit union compliance teams handling FI Portal requests or section 314(b) registrations","action":"Check the institution’s FinCEN notice and submit covered FI Portal reports and any affected annual registration by January 8."}},
    {"slug":"fha-january-case-credit-score-method","label":"Mortgage underwriting","headline":"FHA lenders must match credit score models across borrowers on the same loan","summary":"For FHA forward mortgages that require a minimum decision credit score, the change applies to case numbers assigned on or after January 1, 2027. Lenders may submit one or more accepted model types, using the same types for all borrowers on that loan. HUD’s October 8 mortgagee letter adds FICO 10T and VantageScore 4.0 alongside Classic FICO. Lenders can continue using a single accepted model. FHA retains its tri-merge credit report requirement and its existing minimum score thresholds. Within each model, use the middle of three differing scores, the lower of two differing scores, or the sole score reported. Take the lowest of those model selections for each borrower, then the lowest borrower-level score among borrowers with scores. FHA addresses borrowers without scores separately.","impact":"Credit union underwriting teams originating FHA-insured forward mortgages · Use consistent model types for all borrowers and retain the report covering every model submitted to TOTAL. · The change applies to FHA case numbers assigned on or after January 1, 2027.","sourceName":"U.S. Department of Housing and Urban Development","sourceUrl":"https://www.hud.gov/sites/default/files/hudclips/documents/2026-11hsgml.pdf","date":"2026-10-08","publishedAt":"2026-12-30T20:10:05Z","publicationEvidence":"https://creditunionainews.com/alerts/#fha-january-case-credit-score-method"},
    {"slug":"fannie-mae-january-2027-conforming-delivery-limits","label":"Mortgage delivery","headline":"Fannie Mae sellers must use the pool issue date to select year-end loan limits","summary":"A January 1 mortgage-backed securities pool uses the 2027 limits even if delivered in December. For whole loans, Fannie Mae uses the delivery date. Fannie Mae directs sellers to use the 2027 limits for January 1 mortgage-backed securities pools, including loans delivered into those pools in December. A December 1 pool stays under the 2026 limits. For whole loans delivered through December 31 in Purchase Requested status, the 2026 limits still apply. When checking eligibility, compare the original loan amount with the applicable limit for that property’s location and unit count.","impact":"Credit unions selling conventional single-family loans to Fannie Mae · Check the pool issue date or whole-loan delivery date before selecting the applicable county and unit-count limit. · The 2027 limits apply to whole loans delivered from January 1 and pools with issue dates from January 1.","sourceName":"Fannie Mae","sourceUrl":"https://singlefamily.fanniemae.com/news-events/lender-letter-ll-2026-10-confirmation-conforming-loan-limit-values-2027","date":"2026-11-24","publishedAt":"2026-12-29T20:15:40Z","publicationEvidence":"https://creditunionainews.com/alerts/#fannie-mae-january-2027-conforming-delivery-limits"},
    {"slug":"cuanswers-1098-vli-december-31-collateral-cutoff","label":"Lending operations","headline":"CU*Answers sets December 31 cutoff for vehicle collateral on 1098-VLI forms","summary":"CU*Answers captures vehicle collateral on December 31. Before the snapshot, check vehicle identification numbers and clear duplicate records. For closed loans, run the batch update in Tool #1210 before December 31. CU*Answers says CBX captures collateral in its December historical files. A later collateral edit will not appear on the 2026 form. On January 1, the system creates tax records for loans with eligible collateral flagged at year-end. From January 1 through January 6, staff can review tax records in Tool #1014 and use Tool #899 to add a missing record or adjust an amount. January 6 is the deadline for adjustments before forms are printed.","impact":"Lending operations and tax reporting teams using CBX for Form 1098-VLI · Check eligible vehicle records before year-end, then review the generated tax records from January 1 through January 6. · The collateral cutoff is December 31, 2026.","sourceName":"CU*Answers · Year-End Bulletin and 1098-VLI FAQ","sourceUrl":"https://www.cuanswers.com/2026/12/2026-year-end-bulletin-1098-faq/","date":"2026-12-16","publishedAt":"2026-12-28T20:24:11Z","publicationEvidence":"https://creditunionainews.com/alerts/#cuanswers-1098-vli-december-31-collateral-cutoff","notice":{"kind":"deadline","date":"2026-12-31","checkedOn":"2026-12-28","audience":"Lending operations and tax reporting teams using CBX for Form 1098-VLI","action":"Check eligible vehicle records before year-end, then review the generated tax records from January 1 through January 6."}},
    {"slug":"fedcash-richmond-december-29-ordering","label":"Cash operations","headline":"Richmond Fed cash orders for December 30 carrier release are due December 29","summary":"The Richmond Fed’s New Year schedule moves the order date to Tuesday, December 29, for cash scheduled for release to a carrier on Wednesday, December 30. For a regular Thursday, December 31 order, the Richmond Fed lists Wednesday, December 30 as the last order day and Thursday, December 31 for release to the carrier. For a regular Friday, January 1 order, the last order day is Thursday, December 31. Release to the carrier is scheduled for Monday, January 4. The published dates describe release to the carrier, which can differ from delivery to a branch.","impact":"Credit union cash operations teams served by the Richmond Fed’s Richmond, Baltimore or Charlotte offices · Check the regular order day and submit the order by the corresponding holiday order date. · The first listed order deadline is December 29, 2026.","sourceName":"Federal Reserve Financial Services · Richmond holiday ordering schedule","sourceUrl":"https://www.frbservices.org/about/holiday-schedules/2026-richmond-schedule/","date":"2026-02-11","publishedAt":"2026-12-28T20:24:11Z","publicationEvidence":"https://creditunionainews.com/alerts/#fedcash-richmond-december-29-ordering","notice":{"kind":"deadline","date":"2026-12-29","checkedOn":"2026-12-28","audience":"Credit union cash operations teams served by the Richmond Fed’s Richmond, Baltimore or Charlotte offices","action":"Check the regular order day and submit the order by the corresponding holiday order date."}},
    {"slug":"cuanswers-december-28-sage-direct-statement-inserts","label":"Member statements","headline":"December 28 is the Sage Direct deadline for year-end statement inserts","summary":"CU*Answers says inserts for December statements must reach Sage Direct by December 28, including any special inserts requested by an auditor. The CU*Answers year-end guide sets December 28 as the delivery date for statement inserts at Sage Direct. Credit unions using a different statement printer should follow that printer’s instructions. When a credit union uses year-end statements as substitute 1099-INT forms, the guide directs it to leave the insert instructions blank. Sage supplies the tax instructions, and the credit union cannot include marketing inserts such as newsletters.","impact":"Statement operations teams at CU*Answers online credit unions using Sage Direct · Confirm delivery of any permitted December inserts with the statement team today. · The issuer lists December 28, 2026, without a cutoff hour.","sourceName":"CU*Answers · Year-End Processing Guide for Online Credit Unions, pp. 24 and 43","sourceUrl":"https://www.cuanswers.com/wp-content/uploads/YearEndGuideOnline.pdf","date":"2026-12-14","publishedAt":"2026-12-28T20:04:43Z","publicationEvidence":"https://creditunionainews.com/alerts/#cuanswers-december-28-sage-direct-statement-inserts","notice":{"kind":"deadline","date":"2026-12-28","checkedOn":"2026-12-28","audience":"Statement operations teams at CU*Answers online credit unions using Sage Direct","action":"Confirm delivery of any permitted December inserts with the statement team today."}},
    {"slug":"nacha-iat-contact-registration-january-1","label":"ACH operations","headline":"Nacha requires international ACH contacts in its registry starting January 1","summary":"Credit unions that participate in the ACH Network must register a contact for handling international ACH transactions starting January 1, 2027. Participating institutions can list a primary and a secondary contact, with each person’s name, title, email address and phone number. They can instead list a department email address and working phone number. The listed email and phone must be monitored and answered during normal business hours for inquiries from other financial institutions.","impact":"ACH operations teams at participating credit unions · Check the international ACH transaction entry in Nacha’s ACH Contact Registry and add the required contact details. · The registration requirement takes effect January 1, 2027.","sourceName":"Nacha","sourceUrl":"https://www.nacha.org/rules/registration-iat-contacts-ach-contact-registry","date":"2026-08-14","publishedAt":"2026-12-27T20:10:22Z","publicationEvidence":"https://creditunionainews.com/alerts/#nacha-iat-contact-registration-january-1"},
    {"slug":"ncua-mbl-transition-rule-january-4","label":"Commercial lending","headline":"Comments on NCUA’s commercial lending transition rule are due January 4","summary":"NCUA is accepting comments on the removal of a transition provision in its commercial lending regulation. Section 723.9 dealt with certain credit unions operating under NCUA-approved waivers or supervisory actions when the agency changed its commercial lending framework in 2016. The interim final rule took effect November 4, 2026. January 4 is the comment deadline.","impact":"Credit union commercial lending and compliance teams considering a comment · Use the Regulations.gov link on NCUA’s event page and allow time for NCUA to receive the submission by January 4. · Comments must be received by January 4, 2027.","sourceName":"National Credit Union Administration","sourceUrl":"https://ncua.gov/news/events/2027/comments-mbl-interim-final-rule-due-january-4","date":"2026-11-05","publishedAt":"2026-12-27T20:10:22Z","publicationEvidence":"https://creditunionainews.com/alerts/#ncua-mbl-transition-rule-january-4","notice":{"kind":"deadline","date":"2027-01-04","checkedOn":"2026-12-27","audience":"Credit union commercial lending and compliance teams considering a comment","action":"Use the Regulations.gov link on NCUA’s event page and allow time for NCUA to receive the submission by January 4."}},
    {"slug":"fedcash-new-york-new-year-2027-order-cutoff","label":"Cash operations","headline":"New York Fed cash orders placed before noon December 31 qualify for January 4 pickup","summary":"The New York Fed lists Tuesday, January 5, for orders placed after noon Eastern on New Year&#39;s Eve. The schedule applies to armored-carrier pickup at the New York Fed. Credit unions should confirm their carrier&#39;s delivery date separately.","impact":"Credit unions that order currency from the New York Fed · Place the order before noon Eastern on December 31 for Monday pickup. · Noon Eastern on Thursday, December 31, 2026.","sourceName":"Federal Reserve Financial Services","sourceUrl":"https://www.frbservices.org/about/holiday-schedules/2027-new-years-day-holiday-instructions/","date":"2026-12-14","publishedAt":"2026-12-27T20:10:22Z","publicationEvidence":"https://creditunionainews.com/alerts/#fedcash-new-york-new-year-2027-order-cutoff","notice":{"kind":"deadline","date":"2026-12-31","checkedOn":"2026-12-26","audience":"Credit unions that order currency from the New York Fed","action":"Place the order before noon Eastern on December 31 for Monday pickup.","endsAt":"2026-12-31T12:00:00-05:00","timeLabel":"Before noon Eastern"}},
    {"slug":"movable-type-december-security-update-websites","label":"Website security","headline":"Check credit union websites running Movable Type for the December security update","summary":"Six Apart issued security updates for Movable Type and Movable Type Premium on December 22. JPCERT advises operators of affected versions to apply the necessary security updates as soon as possible. The notice covers the publishing software used to manage a website. If a vendor manages the site, ask whether it runs an affected version and request confirmation of the update.","impact":"Credit union website owners and their hosting providers using Movable Type · Check the installed edition and version, then update affected installations to a fixed version listed by Six Apart. · Act as soon as possible if the website runs an affected version.","sourceName":"Six Apart","sourceUrl":"https://www.sixapart.jp/movabletype/news/2026/12/22-1100.html","date":"2026-12-22","publishedAt":"2026-12-26T20:29:14Z","publicationEvidence":"https://creditunionainews.com/alerts/#movable-type-december-security-update-websites"},
    {"slug":"fedcash-philadelphia-atlanta-new-year-ordering","label":"Cash operations","headline":"Philadelphia Fed cash customers with Tuesday orders need to order Monday","summary":"The Philadelphia and Atlanta Fed offices have separate cash-order schedules for New Year&#39;s week. In Philadelphia, orders normally placed December 29, 30 or 31 move to December 28, 29 or 30, respectively. The Philadelphia Fed lists December 29, 30 and 31 as the respective armored-carrier payout dates. In Atlanta, a normal December 31 order moves to December 30 for payout to the carrier on December 31. Carrier payout is separate from delivery to the credit union.","impact":"Credit unions ordering currency through the Philadelphia or Atlanta Fed office · Match the normal ordering day to the holiday ordering day for your office. · The first remaining Philadelphia ordering change falls Monday, December 28.","sourceName":"Federal Reserve Financial Services","sourceUrl":"https://www.frbservices.org/about/holiday-schedules/2027-philadelphia-schedule/","date":"2026-12-14","publishedAt":"2026-12-26T20:29:14Z","publicationEvidence":"https://creditunionainews.com/alerts/#fedcash-philadelphia-atlanta-new-year-ordering","notice":{"kind":"deadline","date":"2026-12-28","checkedOn":"2026-12-26","audience":"Credit unions ordering currency through the Philadelphia or Atlanta Fed office","action":"Match the normal ordering day to the holiday ordering day for your office."}},
    {"slug":"cisa-december-22-servicenow-apple-remediation","label":"Security","headline":"Check ServiceNow fixes and managed Apple devices after CISA flags two vulnerabilities","summary":"CISA added both issues to its known exploited vulnerabilities catalog on December 22. Credit unions that use the ServiceNow AI Platform should confirm with their service owner that the fix for CVE-2026-138442 is in place. ServiceNow says it updated hosted instances and supplied the update to partners and self-hosted customers. It reported limited exploitation before remediation. For managed iPhones and iPads, check which devices are covered by Apple’s December 21 security release and verify installation of the applicable update. Apple lists the MobileBackup fix for CVE-2026-145459 in iOS 27.3.1 and iPadOS 27.3.1. Apple reports possible exploitation against specific individuals on versions of iOS earlier than 27.3. CISA lists December 25 for both entries under its federal remediation directive. That date applies to covered federal agencies. For credit unions, the catalog additions are a prompt to verify fixes now and follow up on any device or instance whose update status is unknown.","impact":"Credit union technology teams managing Apple mobile devices or ServiceNow instances · Verify the applicable vendor update with the device or platform owner. · CISA added both vulnerabilities on December 22. The December 25 remediation date applies to covered federal agencies.","sourceName":"Cybersecurity and Infrastructure Security Agency","sourceUrl":"https://github.com/cisagov/kev-data/commit/cbb262cd85b256a90e9f7a5069b80e313d6bdeb5","date":"2026-12-22","publishedAt":"2026-12-22T20:16:18Z","publicationEvidence":"https://creditunionainews.com/alerts/#cisa-december-22-servicenow-apple-remediation"},
    {"slug":"fedcash-philadelphia-atlanta-december-23-ordering","label":"Cash operations","headline":"Philadelphia and Atlanta Fed cash customers have December 23 ordering dates","summary":"The Wednesday ordering date applies to different customers at the two Reserve Banks. For Philadelphia Fed cash customers that normally order on Friday, December 25, the holiday ordering day is Wednesday, December 23. The Philadelphia Fed lists Thursday, December 24 for payout to armored carriers. For Atlanta Fed cash customers that normally order on Thursday, December 24, the order moves to Wednesday, December 23, with carrier payout on December 24. Customers that normally order on Friday, December 25 instead order on Thursday, December 24, with carrier payout on Monday, December 28. Both calendars give the day the Reserve Bank pays out cash to the armored carrier. Credit unions should confirm their own delivery arrangements with the carrier.","impact":"Credit unions ordering cash through the Philadelphia or Atlanta Fed · Match your usual ordering day to your Reserve Bank’s holiday calendar and confirm delivery with your armored carrier. · The first ordering date covered here is Wednesday, December 23. Neither calendar specifies a cutoff time.","sourceName":"Federal Reserve Financial Services","sourceUrl":"https://www.frbservices.org/about/holiday-schedules/2026-philadelphia-schedule/","date":"2026-01-30","publishedAt":"2026-12-22T20:04:38Z","publicationEvidence":"https://creditunionainews.com/alerts/#fedcash-philadelphia-atlanta-december-23-ordering","notice":{"kind":"deadline","date":"2026-12-23","checkedOn":"2026-12-22","audience":"Credit unions ordering cash through the Philadelphia or Atlanta Fed","action":"Match your usual ordering day to your Reserve Bank’s holiday calendar and confirm delivery with your armored carrier.","timeLabel":"Time not specified","evidenceUrl":"https://www.frbservices.org/about/holiday-schedules/2026-atlanta-schedule/"}},
    {"slug":"ncua-cdrlf-december-22-application-opening","label":"Grant applications","headline":"NCUA opens its credit union grant application window at noon Eastern December 22","summary":"Low-income-designated credit unions can prepare applications for the 2026 Community Development Revolving Loan Fund. NCUA says its CyberGrants portal will start accepting applications at noon Eastern on December 22. The agency expects approximately $3.465 million to be available. Credit unions can apply under as many as two initiatives but can receive only one award. The agency’s December 21 announcement and its notice of funding opportunity give different February closing dates. Applicants should check the current application guidance before relying on a closing date.","impact":"Low-income-designated credit unions · Check eligibility and the current application guidelines before submitting through CyberGrants. · Applications open at noon Eastern December 22, 2026.","sourceName":"National Credit Union Administration","sourceUrl":"https://ncua.gov/newsroom/press-release/2026/ncua-awards-347-million-through-expanded-cdrlf-grants-december-2026","date":"2026-12-21","publishedAt":"2026-12-22T10:14:29Z","publicationEvidence":"https://creditunionainews.com/alerts/#ncua-cdrlf-december-22-application-opening"},
    {"slug":"cuanswers-edoc-answerbook-member-notifications","label":"Incident response","headline":"CU*Answers says affected credit unions received member information through AnswerBook tickets","summary":"CU*Answers says it has notified all affected clients and provided each credit union with information identifying members who may have been affected. CU*Answers said December 21 that documents being viewed by staff or members in CU*Spy could have been visible to an unauthorized party before the affected servers were taken offline. The provider says it installed updated software and that the investigation continues. Each credit union is responsible for its own member and regulatory notifications. CU*Answers says the information it provided should support those filings.","impact":"Credit unions notified by CU*Answers about the eDOC incident · Review the secure AnswerBook ticket and assess which member and regulatory notifications your credit union needs to make. · Receipt of the credit union’s incident notification and AnswerBook ticket.","sourceName":"CU*Answers","sourceUrl":"https://www.cuanswers.com/2026/12/edoc-security-incident-questions-and-answers-for-credit-unions/","date":"2026-12-21","publishedAt":"2026-12-21T22:02:38Z","publicationEvidence":"https://creditunionainews.com/alerts/#cuanswers-edoc-answerbook-member-notifications"},
    {"slug":"fedcash-new-york-christmas-currency-orders","label":"Cash operations","headline":"New York Fed cash orders placed before noon December 24 qualify for Monday pickup","summary":"For New York office customers, orders placed after noon Eastern on Christmas Eve will be ready Tuesday, December 29. The Federal Reserve Bank of New York lists Monday, December 28, as the armored-carrier pickup date for currency and coin orders placed before noon Eastern on Thursday, December 24. Orders placed after noon will be ready Tuesday, December 29. The instructions specify pickup from the Reserve Bank. Credit unions should check holiday delivery arrangements with their armored carrier.","impact":"Credit unions ordering cash through the New York Fed office · Place orders before noon Eastern December 24 for Monday pickup and confirm delivery with your carrier. · The cutoff for Monday pickup is before noon Eastern on December 24.","sourceName":"Federal Reserve Financial Services","sourceUrl":"https://www.frbservices.org/about/holiday-schedules/2026-christmas-day-holiday-instructions/","date":"2026-12-11","publishedAt":"2026-12-21T20:08:59Z","publicationEvidence":"https://creditunionainews.com/alerts/#fedcash-new-york-christmas-currency-orders","notice":{"kind":"deadline","date":"2026-12-24","checkedOn":"2026-12-21","audience":"Credit unions ordering cash through the New York Fed office","action":"Place orders before noon Eastern December 24 for Monday pickup and confirm delivery with your carrier.","endsAt":"2026-12-24T12:00:00-05:00","timeLabel":"Before noon Eastern"}},
    {"slug":"acronis-cpanel-december-backup-plugin","label":"Technology operations","headline":"Ask your web host to check its Acronis backup plugin","summary":"The vendor gives separate instructions by version. Credit unions whose hosting provider runs the Linux Acronis Backup plugin for cPanel &amp; WHM should ask the provider to verify its installed version and build against Acronis advisory SEC-12765 and the linked update instructions for its version. Acronis reported targeted attacks, and CISA added the vulnerability to its catalog on December 18.","impact":"Credit union web teams and hosting providers · Verify the installed version and build with the hosting provider. · The vendor reports active exploitation.","sourceName":"Acronis","sourceUrl":"https://security-advisory.acronis.com/advisories/SEC-12765","date":"2026-12-17","publishedAt":"2026-12-19T20:17:31Z","publicationEvidence":"https://creditunionainews.com/alerts/#acronis-cpanel-december-backup-plugin"},
    {"slug":"mitel-micollab-december-active-exploitation","label":"Technology operations","headline":"Check Mitel collaboration systems after reports of active exploitation","summary":"Mitel has issued updates for affected voice and collaboration systems. Credit unions using MiCollab or MiVoice Business Solution Virtual Instance should ask their communications provider to confirm installation of Mitel’s security updates. Mitel reports active exploitation and recommends prompt action, particularly for systems reachable from untrusted networks.","impact":"Credit union telecom teams · Verify the applicable updates with the telecom provider. · The vendor reports active exploitation.","sourceName":"Mitel","sourceUrl":"https://www.mitel.com/support/security-advisories/mitel-product-security-advisory-misa-2026-0015","date":"2026-12-17","publishedAt":"2026-12-19T20:17:31Z","publicationEvidence":"https://creditunionainews.com/alerts/#mitel-micollab-december-active-exploitation"},
    {"slug":"routeone-january-application-vendor-fee","label":"Indirect lending","headline":"RouteOne application vendor fee rises to $3.36 on January 1","summary":"CU*Answers says the RouteOne vendor fee will rise eight cents per credit application on January 1, 2027. The vendor fee increases from $3.28 to $3.36 per application. CU*Answers announced the change in September and reminded clients in its December lending update. At 1,000 applications, the change adds $80 to the vendor fee. Use the number of applications when estimating the increase, including applications that do not result in funded loans.","impact":"Credit unions using the CU*Answers RouteOne integration · Update January volume forecasts and check the vendor fee on the first affected invoice. · The new price takes effect January 1, 2027, including for current users.","sourceName":"CU*Answers","sourceUrl":"https://www.cuanswers.com/2026/09/arriving-january-2027-price-increase-routeone-integration-credit-applications/","date":"2026-09-30","publishedAt":"2026-12-18T20:09:48Z","publicationEvidence":"https://creditunionainews.com/alerts/#routeone-january-application-vendor-fee"},
    {"slug":"ofac-dec17-venezuela-entry-removal","label":"Sanctions screening","headline":"OFAC removes one Venezuela entry from its sanctions list","summary":"OFAC removed Daniella Desiree Cabello Contreras from the Specially Designated Nationals List on December 17. OFAC identified one individual in its Venezuela-related removal. A screening system using an older file can continue to flag that entry. Check the identity and the basis for any existing restriction before resolving a match. The notice addresses one designation and does not clear other parties or restrictions.","impact":"Credit union sanctions compliance teams · Verify the deletion in your screening system and review alerts tied to that entry. · The December 17 removal changes how that specific list entry should be screened.","sourceName":"OFAC","sourceUrl":"https://ofac.treasury.gov/recent-actions/20261217","date":"2026-12-17","publishedAt":"2026-12-18T20:09:48Z","publicationEvidence":"https://creditunionainews.com/alerts/#ofac-dec17-venezuela-entry-removal"},
    {"slug":"ofac-dec18-list-and-license-changes","label":"Sanctions screening","headline":"Check December 18 sanctions-list changes and transaction licenses","summary":"OFAC updated its sanctions list on December 18 and issued licenses concerning specific transactions. OFAC announced additions, updates and removals across several sanctions programs. Check that the latest list reached both the credit union and any screening provider. The same notice links to an Iran-related wind-down license involving U M Khona and Co. and a Russia-related license concerning Lukoil International GmbH. Review the applicable text before relying on either authorization.","impact":"Credit union sanctions and payments teams · Refresh screening data and check the current license terms for any affected transaction. · The December 18 list and license changes are the trigger for review.","sourceName":"OFAC","sourceUrl":"https://ofac.treasury.gov/recent-actions/20261218","date":"2026-12-18","publishedAt":"2026-12-18T20:09:48Z","publicationEvidence":"https://creditunionainews.com/alerts/#ofac-dec18-list-and-license-changes"},
    {"slug":"veeam-provider-console-december-kev","label":"Backup operations","headline":"Check the Veeam console build at your backup provider","summary":"CISA added two Veeam Service Provider Console flaws to its exploited-vulnerability catalog on December 16. The product to check is the provider’s management console. Credit unions that outsource backup management can ask the provider whether it runs Veeam Service Provider Console and which build is in service. CISA lists CVE-2026-58072 and CVE-2026-58073 separately. Both point to the same Veeam advisory. Veeam identifies 9.3.0.35057 as the first build containing the fixes. Obtain the installed build and, if remediation is still pending, the owner and completion plan. A version number for a different Veeam product does not establish the status of this console.","impact":"Credit union backup administrators and managed service providers · Ask the service owner to verify the installed console build against Veeam KB4893. · CISA’s December 16 catalog additions prompt this review.","sourceName":"Veeam","sourceUrl":"https://www.veeam.com/kb4893","date":"2026-08-04","publishedAt":"2026-12-17T20:09:00Z","publicationEvidence":"https://creditunionainews.com/alerts/#veeam-provider-console-december-kev"},
    {"slug":"drupal-json-api-dec17-active-exploitation","label":"Website security","headline":"Drupal site owners should check whether JSON:API is enabled","summary":"A Drupal security advisory reports active exploitation of a data-access flaw. Credit unions with Drupal websites can narrow the review to installations that have the affected module. Drupal says an access check in the core JSON:API module can expose restricted data. Its December 16 advisory says sites without the module installed are unaffected by this issue. Ask the website operator to confirm the installed core version and module status. Apply the supported security update for the affected branch. Drupal identifies uninstalling the module as a temporary option for sites unable to update immediately.","impact":"Credit union web teams and their Drupal hosting providers · Confirm module status and obtain evidence of the applicable core update or temporary removal. · Drupal reports exploitation in the wild.","sourceName":"Drupal Security Team","sourceUrl":"https://www.drupal.org/sa-core-2026-020","date":"2026-12-16","publishedAt":"2026-12-17T20:09:00Z","publicationEvidence":"https://creditunionainews.com/alerts/#drupal-json-api-dec17-active-exploitation"},
    {"slug":"barracuda-esg-dec17-active-exploitation","label":"Email security","headline":"Check the patch on Barracuda email gateways after confirmed attacks","summary":"Credit unions running Barracuda Email Security Gateway appliances can check the firmware and patch record now, including at a managed email provider. Barracuda identified attacks on a limited number of Email Security Gateway appliances. Its December 16 advisory identifies patch BNSF-40690 for firmware branches 9.2.x through 9.4.x. For version 9.1.x and earlier, the vendor directs customers to upgrade to 9.4.0.033. Patching closes this vulnerability but does not undo changes already made to an appliance. If the team sees signs of compromise, follow the vendor’s incident guidance. The November patches cover separate flaws.","impact":"Credit union email administrators and managed email providers · Verify firmware and patch BNSF-40690 against the vendor advisory, and investigate signs of prior compromise. · Confirmed exploitation is the reason to check now.","sourceName":"Barracuda Networks","sourceUrl":"https://trust.barracuda.com/security/cve-2026-151754","date":"2026-12-16","publishedAt":"2026-12-17T20:09:00Z","publicationEvidence":"https://creditunionainews.com/alerts/#barracuda-esg-dec17-active-exploitation"},
    {"slug":"fannie-january-foreclosure-sale-timeframes","label":"Mortgage servicing","headline":"Fannie Mae changes foreclosure time frames for January 1 and later sales","summary":"Fannie Mae is changing the time it allows to complete routine foreclosures in 11 jurisdictions. Servicers need the sale date to select the correct schedule. Fannie Mae increased the time allowed in New Jersey and Wisconsin and shortened it in nine other jurisdictions, including Texas and Pennsylvania. Its December 16 announcement leaves the remaining jurisdictions unchanged. Apply the revised exhibit when the foreclosure sale occurs on or after January 1, 2027. A sale before January 1 stays on the previous schedule, even if the file is reviewed later.","impact":"Credit unions servicing Fannie Mae mortgages · Check the jurisdiction and sale date against the applicable Fannie Mae exhibit. · The new time frames apply to foreclosure sales dated January 1, 2027, or later.","sourceName":"Fannie Mae","sourceUrl":"https://singlefamily.fanniemae.com/media/48586/display","date":"2026-12-16","publishedAt":"2026-12-16T20:09:28Z","publicationEvidence":"https://creditunionainews.com/alerts/#fannie-january-foreclosure-sale-timeframes"},
    {"slug":"ofac-dec16-sanctions-screening","label":"Sanctions screening","headline":"OFAC adds and removes sanctions entries in its December 16 update","summary":"The Treasury update changes which names appear on the U.S. sanctions list. Credit unions can check that their screening systems picked up both sides of the change. The Office of Foreign Assets Control added individuals and entities in a counter-narcotics action. The same December 16 notice lists removals under counter-narcotics and North Korea sanctions. For a payment or account under review, compare the identifiers in the current list with the record that triggered the match. A name removed under one entry alone does not establish whether a transaction is permissible.","impact":"Credit union sanctions and payment operations teams · Confirm the screening feed includes today’s additions and removals before resolving a potential match. · The December 16 list update is the trigger for review.","sourceName":"Office of Foreign Assets Control","sourceUrl":"https://ofac.treasury.gov/recent-actions/20261216","date":"2026-12-16","publishedAt":"2026-12-16T20:09:28Z","publicationEvidence":"https://creditunionainews.com/alerts/#ofac-dec16-sanctions-screening"},
    {"slug":"bcfsa-final-residential-mortgage-filing","label":"Regulatory reporting","headline":"B.C. credit unions have one final residential mortgage report to file","summary":"B.C.’s regulator will retire the aggregate mortgage return on January 1. The December 31 reporting period still requires a final submission. British Columbia credit unions must submit their last Residential Mortgage Loans Report for the period ending December 31, 2026. The B.C. Financial Services Authority says the superintendent’s repeal takes effect January 1, 2027, and the final return is due February 1. The separate Loan Data Report took effect June 1, 2026. It collects quarterly information on individual loans and leases and replaces the residential mortgage totals gathered by the retiring return. A team retiring the old report from its calendar should first assign the December close and final submission.","impact":"Finance and risk teams at British Columbia credit unions · Assign the December 31 close and file the final residential mortgage return by February 1, 2027. · The repeal takes effect January 1, 2027. The final return for December 31 is due February 1, 2027. The regulator gives no time of day.","sourceName":"BC Financial Services Authority","sourceUrl":"https://www.bcfsa.ca/media/5536/download#page=1","date":"2026-12-15","publishedAt":"2026-12-16T10:09:10Z","publicationEvidence":"https://creditunionainews.com/alerts/#bcfsa-final-residential-mortgage-filing"},
    {"slug":"ofac-december-15-scam-compound-designations","label":"Sanctions screening","headline":"Treasury adds two people and six companies to its sanctions list","summary":"The December 15 designations target businesses and individuals tied to Southeast Asian scam compounds. Credit union sanctions teams have new names and aliases to check. OFAC added two individuals and six companies to its Specially Designated Nationals List on December 15. The entries include Laos Mobile Communications Sole Co Ltd. OFAC lists BIC Security as an alias for ZD Security Co., Ltd. Confirm that the screening provider has loaded the December 15 entries, including the aliases. If a payment or account produces a potential match, compare the identifying details in OFAC’s entry and escalate it under the credit union’s sanctions procedures. A shared name alone does not establish a match.","impact":"Credit union sanctions, wire and payments teams · Verify the December 15 list update in the screening system and review potential matches against OFAC’s identifiers. · The trigger is OFAC’s addition of the names to the sanctions list on December 15.","sourceName":"U.S. Treasury Office of Foreign Assets Control","sourceUrl":"https://ofac.treasury.gov/recent-actions/20261215","date":"2026-12-15","publishedAt":"2026-12-15T20:04:24Z","publicationEvidence":"https://creditunionainews.com/alerts/#ofac-december-15-scam-compound-designations"},
    {"slug":"fincen-sdtm-filings-resume","label":"BSA filing operations","headline":"FinCEN reopens SDTM filing after updates for participating institutions","summary":"Institutions using Secure Direct Transfer Mode can resume BSA submissions after applying the updates FinCEN sent through its official channels. FinCEN’s BSA E-Filing portal now says Secure Direct Transfer Mode is available. Participating filers may resume sending BSA reports after applying the updates described in FinCEN’s December 8 email and December 14 BSA E-Filing Secure Messaging communication. The restoration concerns the transfer service. FinCEN’s November 24 order separately sets December 30 as the deadline for covered reports otherwise due November 18 through December 29 for institutions that used SDTM as of November 18.","impact":"Credit unions and filing providers that submit Bank Secrecy Act reports through Secure Direct Transfer Mode · Check the December 14 message in the official BSA E-Filing mailbox and apply FinCEN’s updates before resuming SDTM submissions. · The service is available now. Apply the updates before the next SDTM submission.","sourceName":"FinCEN BSA E-Filing System","sourceUrl":"https://bsaefiling.fincen.gov/","date":"2026-12-14","publishedAt":"2026-12-15T10:36:17Z","publicationEvidence":"https://creditunionainews.com/alerts/#fincen-sdtm-filings-resume"},
    {"slug":"cuanswers-2027-maco-license-election","label":"Technology operations","headline":"CU*Answers asks MACO clients to choose 2027 licensing before December 18","summary":"Participating credit unions can prepay for a set number of users or settle their license count at year-end. CU*Answers asks participating credit unions to place their 2027 MACO order before Friday, December 18. Its December 14 client notice lists a prepayment price of $2 per user. The notice gives no cutoff hour. Under prepayment, CU*Answers bills overages in the month the user count exceeds the prepaid amount. Under year-end settlement, it uses the December 31 user count. The notice does not quote the year-end unit price.","impact":"Credit unions participating in CU*Answers MACO · Choose a licensing option and submit the order before Friday, December 18. · The issuer requests orders before December 18 and gives no cutoff hour.","sourceName":"CU*Answers","sourceUrl":"https://www.cuanswers.com/2026/12/its-time-to-make-your-2027-maco-decisions-2/","date":"2026-12-14","publishedAt":"2026-12-14T20:16:33Z","publicationEvidence":"https://creditunionainews.com/alerts/#cuanswers-2027-maco-license-election"},
    {"slug":"cisa-vite-dec11-known-exploited","label":"Security","headline":"Check network-exposed Vite development servers before Monday’s federal deadline","summary":"CISA added a Vite vulnerability to its exploited catalogue on December 11. Its December 14 remediation deadline applies to covered federal agencies. CISA lists December 14 as the federal remediation date for CVE-2026-140097. The Vite maintainers identify affected versions and publish the fixed releases for each supported branch. Development environments exposed to the network warrant a prompt version check. Ask the owner of each affected development environment, including vendors operating one on your behalf, to identify its installed release and confirm the applicable vendor fix. A production website built with Vite does not, by itself, establish that an affected development server is exposed.","impact":"credit union technology teams and hosted development providers · Check affected development servers against the vendor advisory, apply its fix and confirm completion with the service owner. · Check now for affected network-exposed development servers. CISA lists December 14, 2026 for covered federal agencies, without a clock time.","sourceName":"CISA · Known Exploited Vulnerabilities Catalog","sourceUrl":"https://github.com/cisagov/kev-data/blob/develop/known_exploited_vulnerabilities.json","date":"2026-12-11","publishedAt":"2026-12-13T10:24:51Z","publicationEvidence":"https://creditunionainews.com/alerts/#cisa-vite-dec11-known-exploited","notice":{"kind":"deadline","date":"2026-12-14","checkedOn":"2026-12-13","audience":"credit union technology teams and hosted development providers","action":"Check affected development servers against the vendor advisory, apply its fix and confirm completion with the service owner."}},
    {
      "label": "ACH / Fraud and disputes",
      "headline": "Nacha first-party fraud consultation closes December 11",
      "summary": "Nacha is seeking feedback from ACH Network participants by Friday, December 11, 2026, on first-party fraud mitigants and a proposed clarification of an RDFI’s obligation to promptly recredit an account after receiving a Written Statement of Unauthorized Debit. The proposal would not require recredit before Regulation E provisional-credit timing and would not change return timing or current obligations.",
      "impact": "Credit-union ACH operations, disputes and compliance teams should review the survey and proposed rule language together, gather input from impacted areas, and decide whether to comment by December 11. Keep current recredit, investigation and return processes in place unless and until a final rule requires a change.",
      "sourceName": "Nacha",
      "sourceUrl": "https://www.nacha.org/rules/request-informationrequest-comment-first-party-fraud-topics",
      "date": "Oct 8, 2026",
      "publishedAt": "2026-12-03T21:18:22.194Z",
      "publicationCommit": "3781132a066a66df2f1d904067f9b96c67f348c4",
      "publicationDeployment": "dpl_9H7w3KirQcwzFHgpWEhUaKAU72Gq",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7392656448",
      notice: {"kind": "deadline", "date": "2026-12-11", "checkedOn": "2026-12-12", "audience": "ACH Network participants", "action": "Submit comments on the proposed first-party fraud changes."},
      "slug": "nacha-first-party-fraud-consultation-december-11"
    },
    {
      "label": "Payments / ACH operations",
      "headline": "FedGlobal ACH return processing ends December 11",
      "summary": "Federal Reserve Financial Services stopped accepting FedGlobal ACH forward items to Mexico and Panama on November 20, 2026, and will process return items through December 11. The final notice says the listed dates are final; the IAT Output Sort function is not affected.",
      "impact": "Credit-union payments and treasury teams that used FedGlobal ACH should inventory unresolved return items now, confirm the final acceptance window with their processor or correspondent because the Federal Reserve notice gives no hour, and settle or escalate exceptions before the service closes.",
      "sourceName": "Federal Reserve Financial Services — Operating Circular 4 amendments (effective Dec 11)",
      "sourceUrl": "https://www.frbservices.org/wp-content/uploads/12112026-operating-circular-4-summary-of-changes.pdf",
      "date": "Dec 11, 2026",
      "publishedAt": "2026-12-03T15:46:27.331Z",
      "publicationDeployment": "dpl_21em6y9ZNqRYxKYVRjSuYx24wz5f",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7383768748",
      notice: {"kind": "service", "date": "2026-12-11", "audience": "FedGlobal ACH participants with Mexico or Panama returns", "action": "Final processing date for return items."},
      "slug": "fedglobal-ach-return-processing-december-11"
    },
    {
      "label": "Payments / Check operations",
      "headline": "December 4 is the final day for Foreign and Canadian Check forward items",
      "summary": "Federal Reserve Financial Services will accept Foreign and Canadian Check Services forward items only through Friday, December 4, 2026. Return items will continue through April 2, 2027. The final notice says the listed dates are final.",
      "impact": "Credit-union check-operations and payments teams that still use the service should identify outstanding forward items, route them before the cutoff, update procedures and vendor instructions for the discontinued forward service, and preserve the separate return-item process through April 2.",
      "sourceName": "Federal Reserve Financial Services",
      "sourceUrl": "https://www.frbservices.org/news/communications/final-notice-fedglobal-ach-payments-foreign-canadian-check-services-discontinuing/",
      "date": "Oct 27, 2026",
      "publishedAt": "2026-12-02T00:26:25.399Z",
      "publicationDeployment": "dpl_3xKrYnkgprmSRiz5FL2so3tZ1tgr",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7330575976",
      notice: {"kind": "service", "date": "2026-12-04", "checkedOn": "2026-12-12", "audience": "Foreign and Canadian Check Services users", "action": "Final acceptance date for forward items. The separate processing date for returns is April 2, 2027."},
      "slug": "fed-foreign-canadian-check-forward-items-december-4"
    },
    {
      "label": "Payments security / Compliance",
      "headline": "FedLine assurance materials are due December 31",
      "summary": "Institutions and service providers that use FedLine Solutions must complete the annual Security and Resiliency Assurance Program self-assessment and submit the required attestation by December 31, 2026. Federal Reserve Financial Services says the materials were emailed to End User Authorization Contacts and the annual program is required under Operating Circular 5.",
      "impact": "Credit-union payments, security and compliance owners should confirm that the current End User Authorization Contacts received the packet, assign the assessment owner and accountable signer, complete any required independent review, retain assessment and remediation evidence under the institution’s policy, and submit the signed attestation before year-end.",
      "sourceName": "Federal Reserve Financial Services",
      "sourceUrl": "https://www.frbservices.org/news/fed360/issues/deadline-assurance-program-materials-due-dec-31/",
      "date": "Nov 19, 2026",
      "publishedAt": "2026-12-02T00:26:25.399Z",
      "publicationDeployment": "dpl_3xKrYnkgprmSRiz5FL2so3tZ1tgr",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7330575976",
      notice: {"kind": "deadline", "date": "2026-12-31", "checkedOn": "2026-12-12", "audience": "Institutions and service providers using FedLine Solutions", "action": "Complete the annual self-assessment and submit the attestation."},
      "slug": "fedline-assurance-program-attestation-december-31"
    },
    {
      "label": "Member service / Digital operations",
      "headline": "CU*Answers warns of possible lending and deposit interruptions on December 2",
      "summary": "Credit unions on the CU*Answers Online, Self-Processor, CUaxis and Site-Four networks may see brief interruptions during an integrations test from 7:30 to 8:30 a.m. Eastern on Wednesday, December 2. The affected services include lending, remote deposit capture and instant card issuance.",
      "impact": "Brief opening-shift staff on which services to check. If a member reports an interruption during the window, confirm the service status and escalate persistent issues to CU*Answers Client Services.",
      "sourceName": "CU*Answers",
      "sourceUrl": "https://www.cuanswers.com/2026/11/reminder-ha-rollover-for-integrationsweb-occurring-12-2-26/",
      "date": "Nov 30, 2026",
      "publishedAt": "2026-12-01T03:26:01.404Z",
      "publicationDeployment": "dpl_Dcei855kNoXaYnVJTM2JjsFgzrFq",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7299050539",
      notice: {"kind": "service", "date": "2026-12-02", "endsAt": "2026-12-02T08:30:00-05:00", "timeLabel": "7:30–8:30 a.m. Eastern", "audience": "Affected CU*Answers lending, card and deposit teams", "action": "Scheduled integrations test."},
      "slug": "cuanswers-december-2-lending-deposit-service-window"
    },
    {
      "label": "Audit / Member statements",
      "headline": "December 4 is the setup deadline for Sage Direct audit mailings",
      "summary": "Self-processing credit unions that use Sage Direct to print statements and plan an auditor’s member-account verification mailing with December statements must contact the printer by Friday, December 4, to start setup. CU*Answers gives the instructions on page 23 of its year-end guide.",
      "impact": "Ask the auditor and statement team whether a December mailing is planned. If it is, contact Sage Direct this week and confirm any special handling. Credit unions using another printer should check that vendor’s instructions.",
      "sourceName": "CU*Answers year-end guide for self-processing credit unions, p. 23",
      "sourceUrl": "https://www.cuanswers.com/wp-content/uploads/YearEndGuideSelfProcessing.pdf#page=25",
      "date": "Nov 3, 2026",
      "publishedAt": "2026-12-01T03:26:01.404Z",
      "publicationDeployment": "dpl_Dcei855kNoXaYnVJTM2JjsFgzrFq",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7299050539",
      notice: {"kind": "deadline", "date": "2026-12-04", "audience": "Self-processing credit unions using Sage Direct for the December audit mailing", "action": "Contact the statement printer to begin setup."},
      "slug": "sage-direct-december-4-audit-mailing-setup"
    },
    {
      "label": "Payments / Service availability",
      "headline": "December 16 test may briefly interrupt RTP and FedNow connections for CU*Answers clients",
      "summary": "CU*Answers plans to switch its instant-payments connections to secondary systems between 7 and 8 a.m. Eastern on Wednesday, December 16. Its credit union clients may experience brief interruptions during the switch.",
      "impact": "Put this window on the payments team’s support calendar and assign someone to monitor both connections that morning. Before retrying a transfer with an uncertain status, follow the credit union’s payment-status procedure.",
      "sourceName": "CU*Answers",
      "sourceUpdatedAt": "2026-12-08",
      "sourceUrl": "https://www.cuanswers.com/2026/12/rescheduled-ha-rollover-for-rtp-and-fednow-instant-payments/",
      "date": "Nov 30, 2026",
      "publishedAt": "2026-12-01T03:26:01.404Z",
      "publicationDeployment": "dpl_Dcei855kNoXaYnVJTM2JjsFgzrFq",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7299050539",
      notice: {"kind": "service", "date": "2026-12-16", "endsAt": "2026-12-16T08:00:00-05:00", "checkedOn": "2026-12-14", "change": "Update, December 14, 2026. CU*Answers announced on December 8 that it had moved the exercise from December 9 to December 16.", "timeLabel": "7–8 a.m. Eastern", "audience": "CU*Answers clients using the affected RTP or FedNow connections", "action": "Scheduled instant-payments connectivity test."},
      "slug": "cuanswers-december-9-rtp-fednow-connectivity-test"
    },
    {
      label: 'BSA / Filing Operations',
      headline: 'FinCEN Extends SDTM Filing Deadlines After Service Disruption',
      summary:
        'FinCEN issued temporary, limited relief on November 24 for financial institutions that used Secure Data Transfer Mode to submit Bank Secrecy Act reports as of November 18. Reports otherwise due from November 18 through December 29 must instead be filed by December 30. The order says the relief responds to a service disruption and does not suspend other BSA/AML obligations, including ongoing monitoring for suspicious transactions.',
      impact:
        'Credit-union BSA/AML, compliance and filing-operations teams should confirm whether their institution used SDTM on November 18, inventory affected reports due from November 18 through December 29, document the revised December 30 filing deadline, preserve ongoing monitoring and escalation, and use FinCEN’s unaffected hotline when suspicious-activity information must reach law enforcement urgently.',
      sourceName: 'Financial Crimes Enforcement Network',
      sourceUrl:
        'https://www.fincen.gov/news/news-releases/temporary-limited-exceptive-relief-certain-bank-secrecy-act-corporate-transparency-act-submissions/',
      date: 'Nov 24, 2026',
      publishedAt: '2026-11-25T20:53:34.953Z',
      publicationDeployment: 'dpl_F9VbC9EyPnHLWMWPpALqi8Rn5TfZ',
      publicationEvidence: 'https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7174367834',
      notice: {"kind": "deadline", "date": "2026-12-30", "checkedOn": "2026-12-12", "audience": "Institutions using SDTM for BSA filings on Nov. 18", "action": "Submit covered reports that would have been due Nov. 18 through Dec. 29.", "change": "FinCEN moved the covered filing dates to Dec. 30 under order FIN-2026-R002."},
      slug: 'fincen-sdtm-filing-relief-service-disruption-november-2026'
    },
    {
      label: 'BSA / Sanctions',
      headline: 'FinCEN Maps $14.7 Billion in Potential Iranian Shadow-Banking Activity',
      summary:
        'FinCEN said on November 23 that Bank Secrecy Act reporting identified approximately $14.7 billion in financial activity from January 2025 through August 2026 potentially linked to Iranian shadow banking. The analysis describes recurring cross-border routes and front-company indicators, including opaque ownership, limited public business presence, recent incorporation, wires inconsistent with the stated business and missing source-of-funds information. FinCEN says BSA reports are investigative leads, not proof that a transaction or party is illicit.',
      impact:
        'Credit-union BSA/AML, sanctions, payments, wire, fraud and vendor teams should compare current monitoring and escalation logic with the listed account, entity and transaction characteristics; verify higher-risk matches against current FinCEN advisories and OFAC lists; preserve source-of-funds, ownership and disposition evidence; and avoid treating a jurisdiction, company profile or large transfer by itself as proof of illegal activity.',
      sourceName: 'Financial Crimes Enforcement Network',
      sourceUrl:
        'https://www.fincen.gov/news/news-releases/treasury-identifies-nearly-15-billion-potential-iranian-shadow-banking/',
      date: 'Nov 23, 2026',
      publishedAt: '2026-11-23T20:32:01.561Z',
      publicationDeployment: 'dpl_Aea8X8fgBTVHiyrZSooJaLDHKYwP',
      publicationEvidence: 'https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7113234169',
      slug: 'fincen-iranian-shadow-banking-trends-november-2026'
    },
    {
      label: 'Sanctions / Cyber Fraud',
      headline: 'OFAC Blocks Cyber-Scam Operators and Two Companies',
      summary:
        'The U.S. Treasury said on November 19 that the Office of Foreign Assets Control designated three individuals involved in operating or facilitating Southeast Asian cyber-scam centers and two companies owned or controlled by one of them. Treasury said the compounds targeted Americans and Europeans with virtual-currency investment scams and that armed-group facilitators protected scam activity. Property and interests in property of the designated persons in the United States or in U.S. persons’ possession or control are blocked and must be reported to OFAC; entities owned 50 percent or more by blocked persons are also blocked.',
      impact:
        'Credit-union sanctions, BSA/AML, payments, fraud, digital-asset and vendor-management teams should confirm current screening-list ingestion, review direct and indirect exposure including OFAC’s 50-percent ownership rule, block and report property when required, and preserve match, escalation and disposition evidence. Treat the designations as an immediate sanctions-control event, not as proof that any credit union or member was involved in the cited scams.',
      sourceName: 'U.S. Department of the Treasury / Office of Foreign Assets Control',
      sourceUrl:
        'https://home.treasury.gov/news/press-releases/sb0695',
      date: 'Nov 19, 2026',
      publishedAt: '2026-11-19T20:29:35.843Z',
      publicationDeployment: 'dpl_3aNoQpxHf8cZY8nv4zz7XbiW3es1',
      publicationEvidence: 'https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-7021368695',
      slug: 'ofac-cyber-scam-operators-november-2026'
    },
    {
      label: 'BSA / Customer Due Diligence',
      headline: 'FinCEN Proposes Changes to Beneficial-Owner Checks',
      summary:
        'FinCEN proposed changes on November 17 to the Customer Due Diligence Rule. The proposal would codify relief from repeating beneficial-owner identification and verification at every new account opening, require refreshed checks when facts call existing information into question or risk-based procedures warrant them, specify identifying information to collect and permit additional information when risk indicators or supervisory concerns justify it. An Individual Tax Identification Number would not substitute for a Social Security number under the proposal. The comment deadline will be 60 days after Federal Register publication; the transmitted proposal is not yet the official Federal Register text.',
      impact:
        'Credit-union BSA/AML, legal, account-opening and operations teams should compare current legal-entity onboarding, refresh triggers, identifying-number rules and third-party data use with the proposal; identify implementation and member-impact questions for the public comment period; and avoid changing controls until the official Federal Register text and any final rule are reviewed.',
      sourceName: 'Financial Crimes Enforcement Network',
      sourceUrl:
        'https://www.fincen.gov/news/news-releases/fincen-issues-proposed-rule-strengthen-customer-due-diligence-requirements-covered-financial-institutions',
      date: 'Nov 17, 2026',
      publishedAt: '2026-11-17T20:59:02.388Z',
      publicationDeployment: 'dpl_HomdToh9N3NdDBpZLJsk4YZSzRqx',
      publicationEvidence: 'https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-6960856432',
      notice: {"kind": "deadline", "date": "2027-01-19", "checkedOn": "2026-12-12", "audience": "Institutions covered by the Customer Due Diligence Rule", "action": "Submit comments on the proposed beneficial-owner checks under docket FINCEN-2026-0298.", "change": "The November 19 Federal Register notice gives the calendar date for comments.", "evidenceUrl": "https://www.govinfo.gov/content/pkg/FR-2026-11-19/html/2026-23614.htm"},
      slug: 'fincen-beneficial-owner-customer-due-diligence-proposal'
    },
    {
      "label": "Cybersecurity / Vendors",
      "headline": "ScreenConnect Incident Prompts Urgent Client and Vendor Checks",
      "summary": "Source update, November 16: ConnectWise says its ScreenConnect investigation is complete, but protective actions remain required. It reports continued activity targeting on-premises environments where the identified third-party extensions remain enabled and ScreenConnect is not updated. On-premises partners should disable the listed extensions and update ScreenConnect; all partners should verify every technician client runs version 26.6.5 or later. Updating the server alone does not establish client protection. Investigation completion does not mean individual customer environments are unaffected, and software updates or disabled extensions do not remove an existing compromise.",
      "impact": "Credit-union IT, security and vendor-management teams should confirm extension status and technician-client versions with managed-service providers, assess endpoint exposure, and investigate suspected compromise through separate trusted security tools. Client updates and disabled extensions do not remove an existing compromise.",
      "sourceName": "ConnectWise",
      "sourceUrl": "https://www.connectwise.com/company/trust/advisories",
      "date": "Nov 12, 2026",
      "sourceUpdatedAt": "2026-11-16T20:00:00Z",
      "slug": "screenconnect-incident-client-vendor-checks-november-2026",
      "publishedAt": "2026-11-12T23:52:30.661Z",
      "publicationDeployment": "dpl_At5kB4ubqc34s8EfexVn927ntDVA",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-6839436157"
    },
    {
      "label": "Cybersecurity / Infrastructure",
      "headline": "Check Point Discloses Exploited Gateway Attack Chain; Hotfix Urged",
      "summary": "Check Point disclosed on November 12 that attackers chained PHP2Shell with a separate privilege-escalation flaw to compromise unpatched Security Gateways. The observed attacks ran from October 30 through November 4. The vendor recommends installing its November Jumbo Hotfix on Management Servers and Security Gateways. Internet-facing Mobile Access deployments warrant priority review. Credit unions using these products should confirm patch status with their IT teams or providers and review the published compromise indicators. The new disclosure concerns the exploited gateway chain; PHP2Shell fixes had already been available.",
      "impact": "Credit-union security and infrastructure teams using affected Check Point products should verify the vendor-recommended hotfix, prioritize internet-facing Mobile Access systems and investigate relevant compromise indicators. A patch-status check alone does not establish that an earlier intrusion is absent.",
      "sourceName": "Check Point",
      "sourceUrl": "https://blog.checkpoint.com/security/security-advisory-active-exploitation-of-php2shell-and-local-privilege-escalation/",
      "date": "Nov 12, 2026",
      "slug": "check-point-exploited-gateway-chain-november-2026",
      "publishedAt": "2026-11-12T23:52:30.661Z",
      "publicationDeployment": "dpl_At5kB4ubqc34s8EfexVn927ntDVA",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-6839436157"
    },
    {
      "label": "Cybersecurity / Digital Services",
      "headline": "Apache Releases Fix for Critical HTTP/2 Remote-Code-Execution Flaw",
      "summary": "Apache released HTTP Server 2.4.71 on November 11 to fix three vulnerabilities, including a critical flaw in its HTTP/2 module that can permit remote code execution. CVE-2026-119618 affects HTTP Server versions 2.4.55 through 2.4.70; separately distributed mod_h2 releases 2.0.8 through 2.0.42 are also affected. Credit unions should ask hosting and digital-service providers to identify exposed installations and confirm remediation, while internal teams prioritize affected public-facing servers. Apache’s notice identifies the critical risk and fixed release but does not report active exploitation.",
      "impact": "Credit-union technology and vendor-management teams should identify affected Apache installations, prioritize remediation of exposed services and obtain patch evidence from hosting and digital-service providers. Teams using separately distributed mod_h2 should check that component’s affected range as well.",
      "sourceName": "Apache HTTP Server Project",
      "sourceUrl": "https://httpd.apache.org/security/vulnerabilities_24.html",
      "date": "Nov 11, 2026",
      "slug": "apache-http-server-critical-http2-fix-november-2026",
      "publishedAt": "2026-11-12T23:52:30.661Z",
      "publicationDeployment": "dpl_At5kB4ubqc34s8EfexVn927ntDVA",
      "publicationEvidence": "https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-6839436157"
    },
    {
      label: 'BSA / Payments',
      headline: 'FinCEN Orders Financial Institutions to Block MEXC Global Transfers',
      summary:
        'FinCEN said on November 6 that it issued an order finding MEXC Global, including covered subsidiaries, branches, offices and successor entities outside the United States, to be a primary money-laundering concern in connection with Russian illicit finance. The public-inspection notice is scheduled for Federal Register publication on November 10, and the prohibition takes effect 30 days after publication.',
      impact:
        'Credit-union BSA/AML, sanctions, wire, payment, fraud and digital-asset teams should identify direct and indirect MEXC Global exposure; confirm that intermediaries, vendors and screening controls can block prohibited transfers by the effective date; preserve current suspicious-activity and OFAC procedures; and retain escalation and testing evidence. The order is not yet effective, so teams should verify the final Federal Register publication date before changing transaction controls.',
      sourceName: 'Financial Crimes Enforcement Network',
      sourceUrl:
        'https://www.fincen.gov/news/news-releases/operation-economic-outcast-severs-mexc-globals-access-us-financial-system',
      date: 'Nov 6, 2026', // Original source date, separate from CUAI publication.
      publishedAt: '2026-11-09T20:35:32.856Z',
      publicationDeployment: 'dpl_CY1jytSuXLQnC1FyVA3eGksRqjYm',
      publicationEvidence: 'https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-6750832840',
      slug: 'fincen-mexc-global-transfer-prohibition'
    },
    {
      label: 'AI Supervision',
      headline: 'OCC Gives Examiners a Framework for AI and Agentic-System Risk',
      summary:
        'The OCC said on November 4 that its new examiner framework for advanced and agentic AI focuses supervisory work on a use case’s potential consequences, transfer of agency and human oversight. The agency says the guide does not create enforceable standards, prescriptive requirements or new supervisory expectations for banks.',
      impact:
        'This is not an NCUA rule and does not apply directly to credit unions. Credit-union board, risk, technology, compliance and vendor-management teams can use it as a comparative signal: inventory higher-consequence and agentic use cases, document transferred authority and human oversight, scale controls to potential failure or misuse, and monitor NCUA and state regulators rather than treating the OCC guide as a current requirement.',
      sourceName: 'Office of the Comptroller of the Currency',
      sourceUrl:
        'https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-54.html',
      date: 'Nov 4, 2026',
      // Original closeout confirms the publication day; no exact instant inferred.
      publishedAt: '2026-11-05',
      publicationDeployment: 'dpl_2NYr49LwpdAgirKq2KZB1GRUi9La',
      publicationEvidence: 'https://github.com/thomaschurchadams-eng/work-feel/issues/160#issuecomment-6668435577',
      slug: 'occ-ai-agentic-system-supervisory-framework'
    },
    {
      label: 'NCUA Deregulation',
      headline: 'NCUA Finalizes PPP and Lien Changes, Removes Obsolete Lending Rule',
      summary:
        'The NCUA said on November 3 that it is removing an obsolete commercial-lending transition rule, making permanent the regulatory treatment of Paycheck Protection Program loans adopted during the pandemic, and deleting a redundant definition from the federal-credit-union statutory-lien rule. The three documents are scheduled for Federal Register publication on November 4.',
      impact:
        'Credit-union commercial-lending, finance, capital, compliance and legal teams should map the changes to 12 CFR 723.9, Parts 702 and 723, and 12 CFR 701.39; confirm that procedures and regulatory references distinguish the removed transition provision from still-applicable lending controls; retain current statutory-lien legal checks; and review the final Federal Register text before changing policy or system rules.',
      sourceName: 'National Credit Union Administration',
      sourceUrl:
        'https://ncua.gov/newsroom/press-release/2026/ncua-announces-fourteenth-round-deregulation-proposals',
      date: 'Nov 3, 2026',
      slug: 'ncua-fourteenth-deregulation-lending-ppp-statutory-lien'
    },
    {
      label: 'Interest Rates',
      headline: 'Fed Holds Rates at 3.75%–4%; Two Officials Favor an Increase',
      summary:
        'The Federal Open Market Committee said on October 28 that it kept the federal funds target range at 3.75% to 4%. The Board also kept the interest rate paid on reserve balances at 3.90% and the primary credit rate at 4%. Two Committee members voted against the decision because they preferred a quarter-point increase.',
      impact:
        'Credit-union finance, ALM, lending and deposit teams should keep the current policy-rate range in their base case, refresh deposit-pricing, loan-yield, funding and liquidity sensitivities for a possible higher-for-longer path, and tie any product-rate or balance-sheet action to approved thresholds rather than treating the split vote as a rate change.',
      sourceName: 'Federal Reserve Board',
      sourceUrl:
        'https://www.federalreserve.gov/newsevents/pressreleases/monetary20261028a.htm',
      date: 'Oct 28, 2026',
      slug: 'federal-reserve-holds-rates-october-2026'
    },
    {
      label: 'Deregulation Proposals',
      headline: 'NCUA Proposes Reserve, Charter-Conversion and Share-Notice Changes',
      summary:
        'The NCUA said on October 20 that its thirteenth deregulation round includes three proposals: remove the special-reserve requirement for certain nonconforming investments at federally insured state-chartered credit unions; remove an outdated federal rule on maintaining federal share insurance after a federal-to-state charter conversion because the process is already addressed in the Chartering and Field of Membership Manual; and allow more flexibility in how federally insured credit unions deliver share-insurance notices that currently require hard-copy materials.',
      impact:
        'Finance, compliance, legal and member-communications teams should map current controls to 12 CFR 741.3(a), 741.7 and 745.13; identify potential reserve-accounting, charter-conversion and notice-delivery changes; preserve current requirements while the proposals are pending; and decide whether operational cost, member access or implementation concerns warrant comment by 11:59 p.m. Eastern on December 21.',
      sourceName: 'National Credit Union Administration',
      sourceUrl:
        'https://ncua.gov/newsroom/press-release/2026/ncua-announces-thirteenth-round-deregulation-proposals',
      date: 'Oct 20, 2026',
      notice: {"kind": "deadline", "date": "2026-12-21", "endsAt": "2026-12-21T23:59:00-05:00", "timeLabel": "11:59 p.m. Eastern", "checkedOn": "2026-12-14", "change": "Correction, December 14, 2026. The deadline for the 13th round is December 21. The earlier text gave December 14, the deadline for the 12th round.", "audience": "Credit union finance, compliance and member communications teams", "action": "Submit comments on the proposed reserve, charter-conversion or share-notice rule using the relevant docket.", "evidenceUrl": "https://ncua.gov/news/events/2026/comments-deregulation-project-proposals-due-december-21"},
      slug: 'ncua-thirteenth-deregulation-reserve-conversion-share-notice'
    },
    {
      label: 'Disaster Recovery Grants',
      headline: 'NCUA Offers Up to $15,000 in Disaster-Recovery Grants',
      summary:
        'The NCUA said on October 15 that low-income-designated credit unions affected by hurricanes, flooding and other severe weather can apply for grants through the Community Development Revolving Loan Fund Newly Chartered and Urgent Need program. Eligible credit unions can receive up to $15,000 to repair disaster damage, replace equipment needed to restore member services or provide financial services to affected members.',
      impact:
        'Eligible credit unions should confirm the program requirements and allowable uses, document the damage or member-service recovery need, identify the responsible finance and operations owners, and apply as soon after the emergency as possible. The NCUA said there is no application deadline, but prompt filing supports timely disbursement; institutions should use the agency guidelines rather than assume every recovery expense qualifies.',
      sourceName: 'National Credit Union Administration',
      sourceUrl:
        'https://ncua.gov/newsroom/press-release/2026/grant-funds-available-low-income-credit-unions-affected-hurricanes',
      date: 'Oct 15, 2026',
      slug: 'ncua-disaster-recovery-grants-low-income-credit-unions'
    },
    {
      label: 'NCUA Rule Proposals',
      headline: 'NCUA Proposes Changes to Bond, Incidental-Power and CLF Rules',
      summary:
        'The NCUA announced three proposed rule changes on October 14. The package would simplify fidelity-bond requirements while retaining adequate-coverage and approved-form safeguards; clarify that federal credit unions may apply directly to the Board for approval of an unrecognized incidental power without first obtaining an advisory opinion; and modernize Central Liquidity Facility membership, reporting and capital-stock subscription provisions.',
      impact:
        'Credit-union compliance, legal, insurance, treasury and liquidity teams should compare the proposals with current bond purchasing and renewal controls, incidental-powers approval paths, and CLF membership, reporting and capital-stock procedures. Existing requirements remain in force while the rules are proposed; institutions should review the Federal Register notices after publication and decide whether operational burden, clarity or implementation concerns warrant comment.',
      sourceName: 'National Credit Union Administration',
      sourceUrl:
        'https://ncua.gov/newsroom/press-release/2026/ncua-announces-twelfth-round-deregulation-proposals',
      date: 'Oct 14, 2026',
      slug: 'ncua-proposes-bond-incidental-powers-clf-rule-changes'
    },
    {
      label: 'Stablecoin Reporting',
      headline: 'NCUA Proposes Stablecoin Activity Reporting on Form 5300',
      summary:
        'The NCUA published an October 9 proposal to revise Form 5300 by adding a new Schedule J for payment-stablecoin activity. The schedule would add 26 accounts: eight for custody of permitted payment stablecoin issuer reserve assets, nine for cryptographic-key custody and control, five for direct exposure to permitted issuers, and four for payment stablecoins held on a credit union’s balance sheet. The revisions are proposed to take effect with the March 31, 2027 report date, and the agency requested public comment.',
      impact:
        'Credit unions with stablecoin custody, key-control, issuer-exposure or balance-sheet activity should inventory the proposed fields, identify authoritative data sources and owners, and test whether records can support quarterly reporting. Compliance, finance, operations and information-security teams should review definitions and data lineage together; institutions may also assess whether a comment on clarity, burden or implementation is warranted during the 60-day comment period.',
      sourceName: 'Federal Register',
      sourceUrl:
        'https://www.federalregister.gov/d/2026-20729',
      date: 'Oct 9, 2026',
      slug: 'ncua-proposes-stablecoin-activity-reporting-form-5300'
    },
    {
      label: 'Agentic Cyberattack',
      headline: 'CrowdStrike Finds ARTEX AI Agent in South Korean Financial-Sector Attacks',
      summary:
        'CrowdStrike said on October 7 that it identified infrastructure associated with a campaign against South Korean financial organizations that resulted in exfiltrated data. Open directories contained Claude Code session histories, ARTEX configuration files and memory files, giving investigators direct evidence that a threat actor used an open-source agentic penetration-testing tool alongside large language models. CrowdStrike assessed with moderate confidence that the unattributed actor was likely Chinese-speaking and financially motivated; it said the number of affected organizations remained unconfirmed.',
      impact:
        'Credit-union security teams should review internet-facing and third-party loan, application and employee-support portals for unauthorized access, preserve and examine relevant logs, and add AI-agent-assisted reconnaissance and exploitation to threat-hunting and incident-response scenarios. Use CrowdStrike’s published observables and MITRE ATT&CK mappings where applicable, while avoiding unsupported attribution or any assumption that a U.S. credit union was compromised.',
      sourceName: 'CrowdStrike',
      sourceUrl:
        'https://www.crowdstrike.com/en-us/blog/unknown-threat-actor-uses-artex-to-target-south-korean-finance/',
      date: 'Oct 8, 2026',
      slug: 'crowdstrike-artex-ai-agent-south-korean-finance-attacks'
    },
    {
      label: 'Digital Asset AML',
      headline: 'FinCEN Withdraws Two Proposed Digital-Asset Rules',
      summary:
        'The Financial Crimes Enforcement Network said on October 5 that it withdrew two proposals affecting convertible virtual currency: one would have imposed recordkeeping, verification and reporting requirements on certain transactions involving unhosted wallets, and the other would have imposed a special measure on convertible-virtual-currency mixing. FinCEN said it considered public comments and withdrew the proposals as part of the administration’s deregulatory agenda and effort to make digital-asset rules fit for purpose.',
      impact:
        'Credit unions and digital-asset partners should update regulatory inventories and implementation roadmaps to identify both proposals as withdrawn, remove build or reporting tasks based only on the proposed text, and preserve controls required by current law and risk. Existing BSA/AML, customer-identification, sanctions, suspicious-activity and transaction-monitoring obligations still apply; compliance and legal owners should approve any roadmap change rather than treating withdrawal of a proposal as removal of current duties.',
      sourceName: 'Financial Crimes Enforcement Network',
      sourceUrl:
        'https://www.fincen.gov/news/news-releases/fincen-announces-withdrawals-proposed-digital-asset-related-rules',
      date: 'Oct 5, 2026',
      slug: 'fincen-withdraws-proposed-digital-asset-rules'
    },
    {
      label: 'Credit Union Liquidation',
      headline: 'NCUA Liquidates Jackson Area FCU; Five Star Assumes Member Shares',
      summary:
        'The National Credit Union Administration said on September 30 that Five Star Credit Union purchased some assets and assumed the share accounts of Jackson Area Federal Credit Union before NCUA liquidated the institution. NCUA said Jackson Area was insolvent, had violated federal law and rules including operating in an unsafe and unsound manner, and had no prospect of restoring viable operations. The credit union served 15,704 members and reported about $60 million in assets; NCUA said transferring members should experience no service interruption and insured accounts remain protected.',
      impact:
        'Credit-union boards, supervisory committees, executives and internal-audit teams should treat the liquidation as a safety-and-soundness and governance signal: independently reconcile external account and call-report evidence, test management-override and high-risk-transfer controls, verify escalation authority, and keep continuity and member-communication plans ready for a rapid assumption or resolution. This is an institution-specific liquidation, not a new rule or evidence of system-wide distress.',
      sourceName: 'National Credit Union Administration',
      sourceUrl:
        'https://ncua.gov/newsroom/press-release/2026/jackson-area-federal-credit-union-closes-five-star-credit-union-assumes-members-and-shares',
      date: 'Sep 30, 2026',
      slug: 'ncua-liquidates-jackson-area-fcu-five-star-assumes-shares'
    },
    {
      label: 'Agent Security',
      headline: 'Reuters Reports FTC Probe of OpenAI, Anthropic and METR Over Agentic-AI Security Risks',
      summary:
        'Reuters, following an initial New York Post report and citing a senior FTC official, reported on September 30 that the Federal Trade Commission is conducting an industry-wide probe into Anthropic, OpenAI and other AI labs over potential consumer risks from agentic AI. Reuters said the FTC plans formal information demands and executive testimony, and described the inquiry as the first U.S. enforcement action focused on rogue AI agents; the named organizations did not immediately comment.',
      impact:
        'Credit unions evaluating autonomous agents should treat the probe as a vendor-risk and accountability signal: require clear tool and data boundaries, complete agent activity logs, rapid incident disclosure, containment and kill-switch procedures, and contract terms covering audit access and responsibility for unauthorized actions. This is not a new credit-union rule or a finding that any named company violated the law.',
      sourceName: 'Reuters (New York Post first reported)',
      sourceUrl:
        'https://www.reuters.com/business/ftc-opens-probe-into-ai-giants-including-anthropic-openai-new-york-post-reports-2026-09-30/',
      date: 'Sep 30, 2026',
      slug: 'ftc-agentic-ai-security-probe-openai-anthropic-metr'
    },
    {
      label: 'AI Fraud',
      headline: 'Reuters Reports €95 Million AI Impersonation Fraud at Intesa Private-Banking Arm',
      summary:
        'Reuters reported on September 25 that fraudsters used WhatsApp and an AI-cloned voice to impersonate senior figures and induce Fideuram, Intesa Sanpaolo’s private-banking arm, to transfer €95 million to overseas accounts. Reuters said roughly €53 million was recovered and about €36 million remained missing; Intesa Sanpaolo and Fideuram declined to comment.',
      impact:
        'Credit unions should treat urgent payment instructions delivered through messaging or voice as untrusted until independently verified, require dual authorization and an out-of-band callback for exceptional or high-value transfers, and make rapid freeze, recall and escalation procedures part of treasury and fraud playbooks. This is a reported Italian-bank fraud case, not a U.S. credit-union incident.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/legal/government/ai-messaging-scam-costs-italys-top-bank-intesa-millions-sources-say-2026-09-25/',
      date: 'Sep 25, 2026',
      slug: 'intesa-fideuram-ai-impersonation-transfer-fraud'
    },
    {
      label: 'Third-Party Risk',
      headline: 'Regulators Propose New Third-Party Risk Guidance for Credit Unions',
      summary:
        '<strong>Correction, December 16, 2026.</strong> The agencies extended the public comment period from November 16 to December 16, 2026. <a href="https://www.federalregister.gov/documents/full_text/html/2026/11/18/2026-23416.html">91 FR 74279</a>.<br><br><strong>Original reporting, September 11, 2026.</strong> Federal banking and credit-union regulators proposed principles-based guidance on September 11 to help banks and credit unions tailor third-party risk management to the risks of individual relationships. The proposal is non-binding, and comments are due 60 days after Federal Register publication.',
      impact:
        'Credit unions should compare current vendor and AI/technology-provider due diligence, monitoring, concentration and exit controls with the proposal, focusing effort on the relationships that can cause the most harm. Because the guidance is proposed rather than final, vendor-management, technology, legal and compliance teams should track the Federal Register notice and treat the framework as a comment-and-readiness signal, not a new binding requirement.',
      sourceName: 'FDIC / Federal Reserve / NCUA / OCC',
      sourceUrl:
        'https://www.occ.treas.gov/news-issuances/news-releases/2026/nr-ia-2026-77.html',
      date: 'Sep 11, 2026',
      slug: 'regulators-propose-third-party-risk-guidance-credit-unions'
    },
    {
      label: 'AI Governance',
      headline: 'America’s Credit Unions Releases a 50-State AI Law Guide',
      summary:
        'America’s Credit Unions released a state-by-state AI law resource on August 31 covering current and upcoming laws that may affect credit unions, with statute links, effective dates, requirements, prohibitions and identified credit-union impacts.',
      impact:
        'Credit-union compliance, legal and AI-governance teams should use the guide to map applicable state requirements by operating footprint, assign owners and effective dates, and verify vendor and internal AI controls against the underlying statutes before implementation. The overview is a tracking aid, not a substitute for institution-specific legal review.',
      sourceName: 'America’s Credit Unions',
      sourceUrl:
        'https://www.americascreditunions.org/news-media/news/now-available-resource-covers-ai-laws-all-50-states',
      date: 'Sep 1, 2026',
      slug: 'americas-credit-unions-50-state-ai-law-guide'
    },
    {
      label: 'Instant Payments',
      headline: 'Kansas City Fed Counts 588 Small Credit Unions on FedNow',
      summary:
        'The Federal Reserve Bank of Kansas City reported on July 21 that 588 credit unions with less than $10 billion in assets had adopted FedNow as of July 2026. That represents 13.6% of small credit unions, while the number participating grew 46.3% from a year earlier.',
      impact:
        'Credit unions that are not live on FedNow should benchmark their roadmap against the growing peer group and decide whether to begin with receive-only or both send and receive. Readiness reviews should cover core connectivity, 24/7 fraud monitoring and exception handling, liquidity, member authentication, transaction limits, staffing and specific member or business-payment use cases.',
      sourceName: 'Federal Reserve Bank of Kansas City',
      sourceUrl:
        'https://www.kansascityfed.org/banking/community-banking-bulletins/highlight-smaller-institutions-embrace-faster-payments-with-fednow/',
      date: 'Jul 23, 2026',
      slug: 'kansas-city-fed-small-credit-union-fednow-adoption'
    },
    {
      label: 'AI Governance',
      headline: 'Glia Adds Topic-Level Response Controls to Its Banking AI Agent',
      summary:
        'Glia announced on July 21 three response modes for its Glia Banker voice and digital AI agent. The vendor says financial institutions can assign different levels of response flexibility by task or topic, ranging from approved wording to responses composed from institution-designated content.',
      impact:
        'Credit unions evaluating the controls should map each member-service topic to a risk tier, keep high-stakes actions and regulated disclosures tightly constrained, and test grounding, escalation, logs and prompt-injection defenses in every mode. Glia’s security and performance statements are vendor claims and should be validated through contracts, testing and ongoing monitoring.',
      sourceName: 'Glia',
      sourceUrl:
        'https://www.glia.com/news/glia-banker-response-modes',
      date: 'Jul 23, 2026',
      slug: 'glia-topic-level-ai-response-controls'
    },
    {
      label: 'Fraud Prevention',
      headline: 'Credit Union Groups Launch August Check-Fraud Campaign',
      summary:
        'America’s Credit Unions said on July 22 that it and the American Association of Credit Union Leagues are supporting an America Saves campaign beginning August 3. The four-week program provides credit unions with consumer education materials on check-fraud types, detection and victim response.',
      impact:
        'Credit unions can use the August materials as a member-education layer, but should connect the campaign to operational controls: review deposit holds and exception rules, train frontline staff on altered and counterfeit checks, reinforce positive-pay options for business members, publish clear reporting steps and track whether campaign traffic changes fraud reports or losses.',
      sourceName: 'America’s Credit Unions',
      sourceUrl:
        'https://www.americascreditunions.org/news-media/news/new-campaign-launch-aims-stop-check-fraud-it-starts',
      date: 'Jul 23, 2026',
      slug: 'credit-union-groups-august-check-fraud-campaign'
    },
    {
      label: 'Member Service',
      headline: 'OpenAI Launches Presence as BBVA Explores Banking Voice Support',
      summary:
        'OpenAI launched Presence on July 22 through a limited general-availability program for eligible enterprise customers. The product supports voice and chat agents that can use approved company systems, take permitted actions and escalate to people; BBVA Mexico is a design partner exploring AI-powered voice support for everyday banking needs.',
      impact:
        'Credit unions evaluating voice agents should require strong caller verification that does not rely on voice alone, least-privilege system access, explicit approval boundaries, complete action logs and reliable staff handoffs. Pilots should also test accuracy, accessibility, complaint handling, data retention and change controls; BBVA\'s exploration is not evidence of production performance or credit-union readiness.',
      sourceName: 'OpenAI',
      sourceUrl:
        'https://openai.com/index/introducing-openai-presence/',
      date: 'Jul 22, 2026',
      slug: 'openai-presence-bbva-banking-voice-support'
    },
    {
      label: 'AI Governance',
      headline: 'OpenAI Adds BNY and Nubank Chiefs to Its Boards',
      summary:
        'OpenAI announced on July 21 that BNY Chairman and CEO Robin Vince and Nubank founder, Chairman and CEO David Vélez joined the boards of both the OpenAI Foundation and OpenAI Group PBC. OpenAI said the appointments add financial-services, technology and institutional-governance experience to its oversight.',
      impact:
        'Credit-union boards and vendor-management teams should treat the appointments as a strategic signal, not evidence of a new banking product. When assessing OpenAI-based services, continue to require institution-specific controls for data use, model changes, resilience, human oversight and accountability rather than assuming financial-sector representation on the vendor\'s boards resolves those risks.',
      sourceName: 'OpenAI',
      sourceUrl:
        'https://openai.com/index/david-velez-robin-vince-join-openai-boards/',
      date: 'Jul 22, 2026',
      slug: 'openai-adds-bny-nubank-chiefs-boards'
    },
    {
      label: 'Core & Digital Banking',
      headline: 'Intellect Launches AI-First Suite for Credit Unions and Mutuals',
      summary:
        'Intellect Design Arena announced on July 20 a global Credit Union Solution Suite that combines core banking, AI-powered lending and digital engagement on its composable eMACH.ai platform. The company says the managed SaaS offering can support phased modernization and draws on its work with more than 90 credit unions.',
      impact:
        'Credit unions evaluating the suite should separate the vendor\'s performance claims from verified results and require references for comparable institutions. Due diligence should test migration sequencing, data portability, model governance, lending explanations and fair-lending controls, fraud-model validation, accessibility, service levels, integration ownership and exit costs across the bundled components.',
      sourceName: 'Intellect Design Arena',
      sourceUrl:
        'https://www.intellectdesign.com/media/intellect-design-arena-launches-credit-union-solution-suite-purpose-built-for-credit-unions-and-mutuals-globally/',
      date: 'Jul 22, 2026',
      slug: 'intellect-ai-first-credit-union-solution-suite'
    },
    {
      label: 'Payments & Cards',
      headline: 'Samsung Launches U.S. Galaxy Card With Barclays and Visa',
      summary:
        'Samsung launched its first U.S. co-branded credit card with Barclays on July 20. The Visa-network Galaxy Card lets applicants open and manage the account, review spending and redeem rewards through Samsung Wallet, extending the device maker\'s role in the U.S. payments relationship.',
      impact:
        'Credit-union card and digital teams should benchmark the wallet-native application, servicing and rewards journey against their own mobile experience. Partnership reviews should also examine who controls member data and the primary interface, how authentication and disputes work across the issuer, network and wallet, and whether rewards economics support sustainable acquisition rather than short-term switching.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/business/finance/samsung-launches-first-us-credit-card-with-barclays-signals-ambitions-deeper-2026-07-20/',
      date: 'Jul 22, 2026',
      slug: 'samsung-galaxy-card-barclays-visa-us'
    },
    {
      label: 'Cybersecurity',
      headline: 'FIS Tests Anthropic Mythos 5 on Its Own Financial Infrastructure',
      summary:
        'FIS announced on July 17 that it joined Anthropic\'s Project Glasswing and is testing Mythos 5 to scan and evaluate its own systems for software vulnerabilities. FIS said the defensive-security initiative is separate from its commercial deployment of Anthropic AI agents.',
      impact:
        'Credit unions that rely on FIS should ask which products and hosted environments are in scope, how discovered vulnerabilities are validated and prioritized, and when clients will be notified of findings that affect them. Vendor oversight should also cover human review of model findings, remediation service levels, audit evidence, incident escalation and compensating controls when fixes cannot be deployed immediately.',
      sourceName: 'FIS',
      sourceUrl:
        'https://www.fisglobal.com/about-us/media-room/press-release/2026/fis-and-anthropic-extend-partnership-on-trusted-ai-for-financial-services',
      date: 'Jul 20, 2026',
      slug: 'fis-tests-anthropic-mythos-5-financial-infrastructure'
    },
    {
      label: 'Member Experience',
      headline: 'Visa Opens AI Financial Assistant Pilot to U.S. Issuers in August',
      summary:
        'Visa announced on July 14 that its AI Financial Assistant will be available to U.S. financial institutions for pilot in August. The white-label service brings personalized spending insights and natural-language guidance into issuer apps and can support actions such as locking a card or setting alerts.',
      impact:
        'Credit unions should ask Visa and digital-banking providers about pilot eligibility, pricing, integration responsibilities and the data used to ground recommendations. Before launch, define which actions require step-up authentication, test response accuracy and accessibility, preserve staff escalation paths, and monitor complaints, enrollment, task completion and member outcomes.',
      sourceName: 'Visa',
      sourceUrl:
        'https://investor.visa.com/news/news-details/2026/Visa-Introduces-AI-Financial-Assistant-Helping-Banks-Guide-Customers-from-Insight-to-Action/default.aspx',
      date: 'Jul 18, 2026',
      slug: 'visa-ai-financial-assistant-us-issuer-pilot'
    },
    {
      label: 'Lending Technology',
      headline: 'Fuse Launches Free AI-Generated Application Portal for Credit Unions',
      summary:
        'Fuse announced on July 14 that the base version of its AI-generated point-of-sale and account-opening portal is free for credit unions, with optional automation features priced per application. Fuse said the system uses a credit union’s website to generate a branded, mobile-first application portal.',
      impact:
        'The pricing model gives credit unions a lower-commitment way to test a member application experience, but “free” should not shorten due diligence. Teams should validate security, accessibility, data ownership, fair-lending and adverse-action workflows, integration and support costs, service levels, exit rights, and the per-application economics of every optional feature before production use.',
      sourceName: 'Fuse via Business Wire',
      sourceUrl:
        'https://www.businesswire.com/news/home/20260714196885/en/The-first-AI-generated-POS-built-for-Credit-Unions-costs-nothing-to-run-and-nothing-to-own',
      date: 'Jul 18, 2026',
      slug: 'fuse-free-ai-generated-credit-union-application-portal'
    },
    {
      label: 'Data & Access',
      headline: 'Grasshopper Becomes First Bank Listed in Anthropic’s MCP Directory',
      summary:
        'Grasshopper Bank announced on July 14 that it became the first bank listed in Anthropic’s MCP Directory. Business clients can discover its Narmi-built connector inside Claude and authorize read-only access to account and transaction data through OAuth 2.0 without sharing banking credentials.',
      impact:
        'Credit unions evaluating AI data connectors should treat them as a new digital-banking access channel: define permitted data, consent and revocation flows, token duration, logging, rate limits and third-party incident duties. Initial access should remain read-only, with clear member-facing explanations and monitoring for unusual queries, data leakage and unauthorized connections.',
      sourceName: 'Grasshopper Bank',
      sourceUrl:
        'https://www.grasshopper.bank/who-we-are/blog/grasshopper-becomes-the-first-bank-listed-in-anthropics-mcp-directory/',
      date: 'Jul 18, 2026',
      slug: 'grasshopper-first-bank-anthropic-mcp-directory'
    },

    {
      label: 'Identity & Fraud',
      headline: 'Fourthline and Veridas Agree to Merge AI Identity and Compliance Platforms',
      summary:
        'Fourthline and Veridas announced on July 16 that they signed an agreement to merge, combining KYC and AML orchestration with biometric authentication and anti-fraud technology under a single AI architecture. The transaction is expected to close in the second half of 2026, subject to regulatory approvals and customary conditions.',
      impact:
        'Credit unions using either provider, or evaluating consolidated identity platforms, should request the integration roadmap, model and data migration plans, service-level commitments and notice rights before renewing. Due diligence should also test whether combining onboarding, authentication and AML functions creates concentration risk, and require continuity, audit and exit provisions during the phased integration.',
      sourceName: 'Veridas',
      sourceUrl:
        'https://veridas.com/en/veridas-and-fourthline-join-forces/',
      date: 'Jul 17, 2026',
      slug: 'fourthline-veridas-merge-ai-identity-compliance'
    },
    {
      label: 'Lending',
      headline: 'ConnectOne Deploys nCino AI Agents Across Commercial Lending',
      summary:
        'nCino announced on July 14 that ConnectOne Bank is deploying its Banking Advisor in production and two custom AI agents across commercial-lending workflows. The agents are designed to support document retrieval and relationship-management tasks while the bank builds additional skills on nCino’s Agentic Operating System.',
      impact:
        'Credit unions considering lending agents should define which documents and systems each agent may access, require human approval for credit decisions and member communications, and measure accuracy, exceptions and time saved by workflow. Vendor contracts should address agent configuration ownership, audit logs, model changes, data retention and rollback if production performance deteriorates.',
      sourceName: 'nCino via GlobeNewswire',
      sourceUrl:
        'https://www.globenewswire.com/news-release/2026/07/14/3326739/0/en/connectone-bank-is-building-the-future-of-commercial-lending-on-ncino-s-agentic-operating-system.html',
      date: 'Jul 17, 2026',
      slug: 'connectone-ncino-ai-agents-commercial-lending'
    },
    {
      label: 'Cybersecurity',
      headline: 'White House Forms AI Cybersecurity Coordination Group for Critical Services',
      summary:
        'Reuters reported on July 14 that the White House established a group bringing AI developers together with essential-service providers to share vulnerabilities found by advanced AI systems and coordinate responses. The effort covers critical services including financial institutions and follows a June directive involving Treasury and other federal agencies.',
      impact:
        'Credit unions should ask core, cloud and cybersecurity vendors how intelligence from the new coordination channel will reach customers, who owns remediation and what notification timelines apply. Incident plans should include rapid validation and patching of AI-discovered vulnerabilities, compensating controls for legacy systems and evidence-sharing obligations across third parties.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/technology/us-launch-ai-cybersecurity-coordination-group-white-house-says-2026-07-14/',
      date: 'Jul 17, 2026',
      slug: 'white-house-ai-cybersecurity-coordination-group'
    },

    {
      label: 'Lending',
      headline: 'Clutch Makes Credit-Union Lending Automation System Generally Available',
      summary:
        'Clutch announced on July 15 that its Lending Automation System is generally available after two years of development with credit-union partners. The platform combines digital application capture, AI-powered decisioning based on each credit union’s policies and member relationship data, and staff workflows for applications requiring human judgment.',
      impact:
        'Credit unions evaluating lending automation should require vendors to document policy configuration, data lineage, model validation, adverse-action reasoning, fair-lending testing and staff override controls. A phased rollout should compare approval quality, exceptions, member complaints and processing time before expanding automated decisioning.',
      sourceName: 'Clutch via PR Newswire',
      sourceUrl:
        'https://www.prnewswire.com/news-releases/clutch-launches-lending-automation-system-las-the-first-automated-lending-platform-built-exclusively-for-credit-unions-302825880.html',
      date: 'Jul 16, 2026',
      slug: 'clutch-lending-automation-system-general-availability'
    },
    {
      label: 'Identity & Fraud',
      headline: 'Alloy Puts Agentic AI Into Production Across Identity and Fraud Workflows',
      summary:
        'Alloy said on July 15 that it launched an AI Assistant for risk and compliance work and placed agentic AI solutions into production across the customer lifecycle, from application through login, transactions and account changes. The company also reported that more than 900 financial institutions and fintechs now use its platform.',
      impact:
        'Credit unions should ask identity and fraud vendors which recommendations or actions are automated, where staff approval remains mandatory and how every decision is logged. Contracts and monitoring should address model-change notices, false-positive and false-negative performance, data retention, authentication friction and rapid rollback when member impact rises.',
      sourceName: 'Alloy',
      sourceUrl:
        'https://www.alloy.com/about/press/alloy-h1-momentum',
      date: 'Jul 16, 2026',
      slug: 'alloy-agentic-ai-identity-fraud-production'
    },
    {
      label: 'Workforce',
      headline: 'Bank of America Reports 300-Plus Approved AI Use Cases and 400,000 Daily Prompts',
      summary:
        'American Banker reported on July 15 that Bank of America executives disclosed more than 300 approved AI use cases and over 400,000 employee prompts per day during the bank’s second-quarter earnings call. Executives said the tools support client-meeting preparation, software development, service and other employee workflows.',
      impact:
        'Credit unions can use the disclosure as a measurement benchmark: track active users, approved use cases, cycle time, error and override rates, service quality and business outcomes rather than counting licenses or pilots. Scaling should be paired with role-based training, prompt and data controls, named workflow owners and periodic review of whether each use still produces value.',
      sourceName: 'American Banker',
      sourceUrl:
        'https://www.americanbanker.com/news/bank-of-americas-moynihan-touts-good-economics-of-ai',
      date: 'Jul 16, 2026',
      slug: 'bank-of-america-ai-use-cases-daily-prompts'
    },

    {
      label: 'Payments',
      headline: 'Thredd Joins Visa Agentic Ready Program; Zilch Set as Early Issuer',
      summary:
        'Thredd announced on July 15 that it joined Visa’s Agentic Ready program, enabling European issuers to support AI-agent-initiated payments without rebuilding their payment infrastructure; Zilch will be among the first issuers on the platform to enable the capability.',
      impact:
        'Credit unions should ask card processors and network partners when agent-initiated transaction indicators, cardholder-consent evidence, authentication controls and dispute data will enter their roadmaps. Before enabling the channel, update fraud rules and test how authorization, revocation, chargebacks and member complaints will work when an AI agent initiates the purchase.',
      sourceName: 'Business Wire',
      sourceUrl:
        'https://www.businesswire.com/news/home/20260715738845/en/Thredd-Joins-The-Visa-Agentic-Ready-Programme-Bringing-Agent-Network-Readiness-To-Issuers-Across-Europe-Starting-With-Zilch',
      date: 'Jul 15, 2026',
      slug: 'thredd-visa-agentic-ready-zilch'
    },
    {
      label: 'Fraud & AML',
      headline: 'Unit21 Adds TRM Labs Blockchain Signals to AI-Native Financial-Crime Workflows',
      summary:
        'Unit21 announced on July 14 that TRM Labs wallet-screening and transaction-monitoring intelligence is now integrated into Unit21’s AI agents, rules and investigation workflows, bringing crypto and fiat risk signals into one financial-crime operations environment.',
      impact:
        'Credit unions with digital-asset exposure or fintech partners should assess whether fraud and AML systems connect activity across payment rails instead of reviewing crypto and fiat separately. Vendor reviews should require data-lineage documentation, explainable alert and case histories, human approval for filings or account actions, and clear responsibility for tuning models and thresholds.',
      sourceName: 'Unit21',
      sourceUrl:
        'https://www.unit21.ai/blog/trm-labs-unit21-on-chain-risk-native-to-your-investigation-workflow',
      date: 'Jul 15, 2026',
      slug: 'unit21-trm-labs-ai-financial-crime-workflows'
    },
    {
      label: 'Regulation',
      headline: 'Fed Vice Chair Backs Risk-Proportionate AI Supervision for Smaller Banks',
      summary:
        'In a July 14 speech, Federal Reserve Vice Chair for Supervision Michelle Bowman said financial institutions should use existing risk-management frameworks with controls tailored to each AI application, and that lower-risk uses should receive a calibrated supervisory approach that does not disadvantage smaller banks.',
      impact:
        'Although the remarks address banks rather than create a new credit-union rule, credit unions can operationalize the same principle by inventorying AI uses, assigning risk tiers and documenting stronger testing, monitoring and human review for lending or other member-impacting decisions. Vendor evidence and board reporting should scale with the use case’s legal, model and member risk.',
      sourceName: 'Federal Reserve Board',
      sourceUrl:
        'https://www.federalreserve.gov/newsevents/speech/bowman20260714a.htm',
      date: 'Jul 15, 2026',
      slug: 'fed-bowman-risk-proportionate-ai-supervision'
    },

    {
      label: 'Cybersecurity',
      headline: 'Canadian Regulator Warns Frontier AI Is Shrinking Banks’ Cyber Response Window',
      summary:
        'Reuters reported on July 13 that Canada’s Office of the Superintendent of Financial Institutions warned major banks and insurers that frontier AI models could accelerate cyberattacks and leave less time to find and fix vulnerabilities in legacy systems.',
      impact:
        'Credit unions should shorten patching and vendor-notification timelines for internet-facing and legacy systems, document which providers monitor frontier-model capabilities, and tabletop an AI-assisted exploitation scenario. Core, cloud and cybersecurity contracts should define rapid escalation, evidence sharing and responsibility when the threat window suddenly contracts.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/world/canada-regulator-cited-anthropics-claude-mythos-warning-banks-cyber-risks-email-2026-07-13/',
      date: 'Jul 14, 2026',
      slug: 'canada-osfi-frontier-ai-cyber-response-window'
    },
    {
      label: 'Identity',
      headline: 'ITU Launches Trust and Identity Standards Work for AI Agents',
      summary:
        'The International Telecommunication Union launched a focus group on July 9 to develop identity, trust, interoperability and continuous-assurance frameworks for autonomous AI agents, including agents that execute financial transactions.',
      impact:
        'Credit unions should ask payments, digital-banking and identity vendors how an agent’s identity and delegated authority will be authenticated, logged, limited and revoked. New contracts should require traceable agent credentials, human control points and evidence that unauthorized agent actions can be stopped and investigated.',
      sourceName: 'International Telecommunication Union',
      sourceUrl:
        'https://www.itu.int/en/mediacentre/Pages/PR-2026-07-09-focus-group-agentic-AI.aspx',
      date: 'Jul 14, 2026',
      slug: 'itu-trust-identity-standards-ai-agents'
    },
    {
      label: 'Operations',
      headline: 'FCA Reports AI-Assisted Triage Cut Low-Risk Case Processing to Six Minutes',
      summary:
        'In a July 8 speech, the UK Financial Conduct Authority said its use of data, AI and improved systems reduced average processing time for its lowest-risk supervisory cases from four hours to six minutes and cut their share of the supervisory caseload by 38%.',
      impact:
        'Credit unions can apply the same pattern to compliance and operations queues: use AI to assemble evidence and rank lower-risk cases while keeping policy thresholds, exceptions and final accountability with people. Any pilot should track false negatives, overrides, processing time and member impact before broader automation.',
      sourceName: 'Financial Conduct Authority',
      sourceUrl:
        'https://www.fca.org.uk/news/speeches/showing-our-workings-solving-growth-risk-and-trust',
      date: 'Jul 14, 2026',
      slug: 'fca-ai-data-low-risk-case-triage'
    },
    {
      label: 'Operations',
      headline: 'Wall Street Banks Move AI Agents Into Daily Operations',
      summary:
        'Major banks are expanding agentic AI assistants across wealth management, client vetting, trading and treasury, with Morgan Stanley preparing client-facing tests and BNY assigning digital workers login credentials and human managers.',
      impact:
        'Credit unions should require every AI agent to have a named human owner, least-privilege system access, logged actions and explicit approval boundaries before a vendor can move from staff assistance to transactions or member-facing work. Contract reviews should also define incident reporting, audit access and responsibility for agent errors.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/business/finance/wall-street-banks-ramp-up-digital-assistants-bid-to-win-productivity-race-2026-07-13/',
      date: 'Jul 13, 2026',
      slug: 'wall-street-banks-agentic-ai-daily-operations'
    },
    {
      label: 'Third-Party Risk',
      headline: 'UK Places Four Cloud Giants Under Direct Financial Oversight',
      summary:
        'HM Treasury designated Microsoft, Google Cloud, AWS and Oracle as critical third parties to the financial sector, bringing their systemic services under joint oversight by the Bank of England, Prudential Regulation Authority and Financial Conduct Authority from July 13.',
      impact:
        'Because many fraud, analytics and generative-AI products depend on these cloud platforms, credit unions should map cloud concentration across vendors and strengthen resilience clauses, recovery objectives, audit rights and exit plans. The UK move is a practical benchmark for third-party oversight even where U.S. rules are less prescriptive.',
      sourceName: 'HM Treasury',
      sourceUrl:
        'https://www.gov.uk/government/news/uk-financial-system-strengthened-with-new-safeguards-for-major-technology-providers',
      date: 'Jul 10, 2026',
      slug: 'uk-cloud-giants-critical-financial-third-parties'
    },
    {
      label: 'Cybersecurity',
      headline: 'ECB Gives Banks Deadline for AI Cyber-Defense Plans',
      summary:
        'The European Central Bank gave euro-zone banks until October 31 to prepare plans for AI-enabled cyber threats, prioritizing internet-facing systems, third-party and open-source components, faster vulnerability remediation, monitoring and recovery.',
      impact:
        'Credit unions should treat this as an examiner-readiness signal: inventory exposed assets and AI dependencies, set patching and vendor-notification service levels, and test a scenario in which AI accelerates exploitation of a shared provider. Fraud, cyber and core contracts should state who monitors emerging model capabilities and who acts when risk changes.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/legal/litigation/ecb-tells-banks-draw-up-plans-against-ai-attacks-amid-disruption-fears-2026-07-07/',
      date: 'Jul 7, 2026',
      slug: 'ecb-ai-cyber-defense-plans-deadline'
    },
    {
      label: 'Operations',
      headline: 'Nationwide Expands AWS Partnership to Deepen AI Use',
      summary:
        'Nationwide Building Society has expanded its strategic partnership with Amazon Web Services to deploy AI-powered tools — from contact center assist to analytics — across service operations and member interactions.',
      impact:
        'This highlights how financial institutions are operationalizing cloud + AI to enhance member service, fraud detection/analytics, and staff productivity. Credit unions should assess vendor roadmaps and contract terms around AI integration (especially cloud dependencies), and consider pilot programs for contact center AI and real-time analytics to modernize member experience. (Levers: a, d, f)',
      sourceName: 'Computer Weekly',
      sourceUrl:
        'https://www.computerweekly.com/news/366637853/Nationwide-expands-Amazon-Web-Services-partnership-to-delve-deeper-into-AI',
      date: 'Jan 28, 2026',
      slug: 'nationwide-expands-aws-partnership-ai-use'
    },
    {
      label: 'Payments',
      headline: 'Mastercard Tests AI Shopping Assistant with Banks',
      summary:
        'Mastercard conducted an “agentic transaction” trial in Australia where an AI assistant completed purchases on behalf of consumers in partnership with local banks, highlighting both convenience gains and security/verification challenges.',
      impact:
        'As “AI shopping assistants” and agentic payments emerge, credit unions need to anticipate payments logic, fraud detection, and member authorization workflows evolving. These experiments underscore the need to adapt fraud/AML systems and contact center protocols to handle autonomous payment agents securely — especially around transaction transparency and identity verification. (Levers: a, c, d)',
      sourceName: 'news.com.au',
      sourceUrl:
        'https://www.news.com.au/finance/money/spending/game-changer-new-way-aussies-can-shop-using-ai/news-story/9392028e7b317a21654eca56a69cfb20',
      date: 'Jan 28, 2026',
      slug: 'mastercard-tests-ai-shopping-assistant-banks'
    },
    {
      label: 'AI Governance',
      headline: 'UK Regulator Kicks Off AI Retail Finance Review',
      summary:
        'The UK’s Financial Conduct Authority has launched the Mills Review to assess how advanced AI technologies — including agentic systems — might reshape competition, consumer outcomes, and market structure in retail finance through mid-2026. The review does not impose new rules yet but sets expectations about future regulatory direction.',
      impact:
        'This forward-looking regulatory scrutiny signals rising expectations around AI governance, compliance documentation, and risk controls. Credit unions should ensure vendor contracts and internal model risk frameworks — especially for fraud detection, member servicing bots, and automated decisioning — are well-documented and explainable ahead of future U.S. examiner attention. (Levers: b, f)',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/sustainability/boards-policy-regulation/uk-regulator-kicks-off-review-impact-ai-retail-finance-2026-01-27/',
      date: 'Jan 27, 2026',
      slug: 'uk-regulator-ai-retail-finance-review'
    },
    {
      label: 'Fraud',
      headline: 'Civic Identity Apps, Tokenisation, & AI to Revolutionise Fraud & Security Globally',
      summary:
        'Juniper Research’s new “Fraud & Security Tech Horizon” report identifies civic identity apps, tokenisation, and AI as the leading fraud/security technologies expected to have significant impact in 2026, with standardised digital identity wallets and risk-based fraud automation rising sharply.',
      impact:
        'Expect vendor roadmaps and contract terms for fraud monitoring, KYC/onboarding, and identity platforms to shift toward tokenised identity and adaptive AI scoring. CUs should prioritize evaluation of third-party digital ID solutions and demand roadmap transparency on how vendors will meet evolving standards and compliance expectations tied to emerging digital identity ecosystems. (Levers: a, f)',
      sourceName: 'Juniper Research via GlobeNewswire / Yahoo Finance',
      sourceUrl:
        'https://www.juniperresearch.com/press/civic-identity-apps-tokenisation-ai-revolutionisse-fraud-security/',
      date: 'Jan 26, 2026',
      slug: 'civic-identity-apps-tokenisation-ai-revolutionise-fraud-security'
    },
    {
      label: 'AI Governance',
      headline: 'Deploying AI in Financial Services in the UK: FCA and Data Protection Considerations',
      summary:
        'A legal briefing highlights increasing integration of AI across UK financial institutions — from risk management and fraud detection to customer service — and emphasizes the need for regulated entities to align AI deployments with current UK financial supervision, data protection, and vendor governance frameworks.',
      impact:
        'This signals regulator expectations around AI risk controls, vendor governance, and privacy safeguards are tightening globally. CUs should ready model risk documentation, clarify data governance and vendor oversight policies, and ensure third-party AI systems (fraud scoring, automated servicing, analytics) have compliant data protection frameworks to satisfy examiners and reduce legal exposure. (Levers: b, f)',
      sourceName: 'Kennedys Law / legal briefing',
      sourceUrl:
        'https://www.kennedyslaw.com/en/thought-leadership/article/2026/deploying-ai-in-financial-services-in-the-uk-fca-and-data-protection-considerations',
      date: 'Jan 26, 2026',
      slug: 'uk-fca-data-protection-ai-deployment-considerations'
    },
    {
      label: 'AI Strategy',
      headline: 'Financial Services Set for Hiring Spree for AI Experts in 2026',
      summary:
        'British banks and financial firms are accelerating recruitment of AI, behavioral science, and ethical AI specialists after a slow 2025 hiring environment, with many planning to expand teams in 2026 to manage AI risk, governance, and product development.',
      impact:
        'CU leadership should anticipate staffing and skills gaps as demand for AI governance, model risk, and fraud/AML automation talent grows. Strategic planning should include training, re-skilling, or partnerships to strengthen internal capabilities in AI risk oversight, model validation, and secure implementation of AI-enabled member services. (Levers: e, b)',
      sourceName: 'City A.M.',
      sourceUrl:
        'https://www.cityam.com/financial-services-on-hiring-spree-for-ai-experts-in-2026/',
      date: 'Jan 26, 2026',
      slug: 'financial-services-ai-hiring-spree-2026'
    },
    {
      label: 'AI Governance',
      headline: 'South Korea launches landmark AI law with rules for high-impact uses including finance',
      summary:
        'South Korea implemented a comprehensive AI regulation framework (the AI Basic Act), including requirements like human oversight for high-impact AI (including finance) and labeling of generative AI outputs, with a grace period before penalties apply.',
      impact:
        'This is an early “template” regulation: human oversight + labeling + accountability for high-impact AI. CU executives should treat this as a preview of where governance is going: formal AI inventories, role-based approvals, monitoring, and clear disclosure controls. It also strengthens the case to require vendors (core/digital banking/fraud/ID) to provide auditable evidence of oversight and model controls. (Levers: (b) governance/model risk controls; (f) third-party risk management; (a) vendor roadmap/packaging)',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/world/asia-pacific/south-korea-launches-landmark-laws-regulate-ai-startups-warn-compliance-burdens-2026-01-22/',
      date: 'Jan 22, 2026',
      slug: 'south-korea-ai-basic-act-high-impact-uses'
    },
    {
      label: 'Payments',
      headline: 'PayPal frames the “AI shopping protocol” moment: identity and fraud controls become the rails',
      summary:
        'PayPal published a newsroom post positioning the emerging “AI shopping protocol” trend around trust, verified identity, fraud protection, and payment authorization as AI agents increasingly mediate checkout and purchases.',
      impact:
        'This is a payments/identity roadmap tell: agentic checkout will be packaged as identity + authorization + risk scoring. Credit unions should push card and digital wallet partners on (1) how delegated/agent authority is validated, (2) what new fraud signals are shared back to issuers, and (3) how dispute evidence changes when “the agent did it.” Expect this to show up as new pricing tiers, risk products, and contract language. (Levers: (a) payments/vendor roadmap & contract terms; (c) fraud/disputes workflows; (f) third-party risk)',
      sourceName: 'PayPal Newsroom (primary company statement)',
      sourceUrl:
        'https://newsroom.paypal-corp.com/2026-01-22-Making-Sense-of-the-AI-Shopping-Protocol-Moment',
      date: 'Jan 22, 2026',
      slug: 'paypal-ai-shopping-protocol-identity-fraud-controls'
    },
    {
      label: 'Fraud',
      headline: 'ABA highlights WEF/Accenture warning: AI is “supercharging” cybercrime and fraud',
      summary:
        'An ABA Banking Journal summary of the World Economic Forum/Accenture Global Cybersecurity Outlook flags AI as accelerating the cybersecurity arms race and cyber-enabled fraud as a leading trend for 2026.',
      impact:
        'Treat this as a staffing + operating model signal: fraud teams will need new playbooks for deepfakes, synthetic identity, and AI-driven social engineering. CUs should update member protection workflows (IDV step-ups, call center verification, dispute intake scripts) and renegotiate fraud/ID vendor commitments around model refresh cadence, explainability, and fraud-loss KPIs. (Levers: (c) fraud/identity/member protection workflows; (e) staffing/training; (a) vendor packaging/terms)',
      sourceName: 'ABA Banking Journal',
      sourceUrl:
        'https://bankingjournal.aba.com/2026/01/survey-ai-fraud-among-top-cybersecurity-trends-for-2026/',
      date: 'Jan 21, 2026',
      slug: 'aba-wef-accenture-ai-supercharging-cybercrime-fraud'
    },
    {
      label: 'Payments',
      headline: 'Mastercard pushes standards for AI-driven “agentic commerce”',
      summary:
        'Mastercard announced it is working with major tech partners to define how AI agents will initiate and complete payments on behalf of consumers in “agentic commerce” scenarios, emphasizing identity, trust, and secure interactions at scale.',
      impact:
        'This is an early payments vendor roadmap signal. As AI agents become capable of initiating and authorizing member purchases, CUs need to prepare for changes in authentication patterns, fraud risk, and dispute workflows. Expect questions in card/processing contracts about agent identity verification, liability splits when an AI initiates a transaction, and updated chargeback evidence requirements. (Levers: (a) core/digital banking & payments roadmap; (c) fraud/identity/dispute workflows)',
      sourceName: 'Axios',
      sourceUrl: 'https://www.axios.com/2026/01/20/mastercard-ai-checkout-agentic-commerce',
      date: 'Jan 20, 2026',
      slug: 'mastercard-standards-agentic-commerce'
    },
    {
      label: 'AI Governance',
      headline: 'UK lawmakers urge regulators to adopt AI stress tests for financial services',
      summary:
        'A UK parliamentary committee urged UK financial regulators to conduct AI-specific stress tests and provide clearer guidance for firms using AI, warning that the current “wait-and-see” approach could leave consumers and markets exposed to risks from unregulated or opaque AI use.',
      impact:
        'This development signals a regulatory expectations shift toward proactive governance and model oversight. Credit unions should strengthen AI governance frameworks, incorporating scenario-based testing for bias, correlated decisioning, model drift, and operational risk. Consider documenting third-party model testing scripts and downturn scenarios as part of examiner-ready submissions. (Levers: (b) examiner/regulatory expectations & governance; (f) data governance/third-party risk management)',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/sustainability/boards-policy-regulation/britain-needs-ai-stress-tests-financial-services-lawmakers-say-2026-01-20/',
      date: 'Jan 20, 2026',
      slug: 'uk-lawmakers-ai-stress-tests-financial-services'
    },
    {
      label: 'AI Strategy',
      headline: 'Citi reveals 4,000-person internal AI workforce program',
      summary:
        'Business Insider reports that Citi has built an internal AI workforce of approximately 4,000 employees participating in a decentralized “AI Champions and Accelerators” program that embeds AI tools and training across business units.',
      impact:
        'This is a staffing, skills, and operating model signal: integration of AI into roles at scale is emerging as a competitive advantage. Credit unions should consider similar peer-to-peer training models (AI ambassadors or “AI fluency champions”) to accelerate adoption across risk, compliance, operations, and technology teams. Build internal AI competency pathways and certification standards to match rising vendor expectations on usage and controls. (Levers: (e) staffing & training; (b) governance controls)',
      sourceName: 'Business Insider',
      sourceUrl: 'https://www.businessinsider.com/citi-bank-ai-accelerators-volunteers-2025-12',
      date: 'Jan 20, 2026',
      slug: 'citi-internal-ai-workforce-program'
    },
    {
      label: 'Fraud',
      headline: 'Revolut introduces new security measure aimed at impersonation scams',
      summary:
        'Revolut rolled out a new security feature to reduce impersonation scams, responding to rising fraud where criminals pose as the bank or trusted parties.',
      impact:
        'Expect the scam/fraud bar to rise fast. This directly affects member protection workflows: call center authentication, outbound communications, scam warnings, and reimbursement pressure. CU leaders should ask their vendors (core/digital banking + call center + fraud) about: real-time “scam signals,” step-up authentication triggers, verified call features, and how alerts are tuned to avoid warning fatigue. This also impacts examiner posture—scams are becoming a controls + governance issue, not just fraud losses.',
      sourceName: 'Finextra',
      sourceUrl: 'https://www.finextra.com/newsarticle/47134/revolut-to-tackle-impersonation-scams',
      date: 'Jan 13, 2026',
      slug: 'revolut-security-measure-impersonation-scams'
    },
    {
      label: 'Payments',
      headline: 'FIS launches AI transaction platform for “agentic commerce” with Mastercard + Visa',
      summary:
        'FIS announced an AI transaction platform designed to let banks participate in “agentic commerce,” where AI agents initiate and complete purchases. FIS says the offering will help issuers stay “top of wallet” while adding fraud protections, and is being developed in partnership with Mastercard and Visa.',
      impact:
        'This is a vendor roadmap signal that agent-driven transactions are moving from concept to packaging. CU execs should expect card and digital banking vendors to introduce new add-ons (and pricing tiers) around AI-mediated checkout, plus new risk controls for “non-human initiated” transactions. Start pushing vendors now on: liability model, dispute handling, tokenization defaults, and how agent transactions will be labeled in authorization + statements (this will hit member trust + Reg E workflows).',
      sourceName: 'FIS',
      sourceUrl:
        'https://www.fisglobal.com/about-us/media-room/press-release/2026/fis-launches-industry-first-ai-transaction-platform-to-help-banks-lead',
      date: 'Jan 12, 2026',
      slug: 'fis-agentic-commerce-transaction-platform'
    },
    {
      label: 'AI Governance',
      headline: 'NIST asks for public input on securing AI agents',
      summary:
        'NIST is seeking public input on how to better secure agentic AI systems, citing expanding use and risk. The focus is on managing security gaps as AI agents begin acting autonomously in sensitive environments.',
      impact:
        'This is a regulatory-expectations early warning. Within 6–18 months, examiners will increasingly ask: “What controls do you have for agent-like behavior in vendor tools?” If your contact center, digital banking, fraud case management, or employee copilots can take actions (not just suggest), you’ll need policy + model risk treatment: access control boundaries, audit logging, human-in-the-loop requirements, incident response playbooks, and third-party risk language that explicitly covers “AI agents.”',
      sourceName: 'BankInfoSecurity (reporting on NIST)',
      sourceUrl:
        'https://www.bankinfosecurity.com/nist-calls-for-public-to-help-better-secure-ai-agents-a-30500',
      date: 'Jan 12, 2026',
      slug: 'nist-public-input-securing-ai-agents'
    },
    {
      label: 'AI Strategy',
      headline: 'UK Financial Services Hiring Rises on AI and Data Demand',
      summary:
        'Financial institutions in the UK increased hiring for AI, data, and compliance roles as firms accelerate technology adoption despite broader economic uncertainty.',
      impact:
        'Rising competition for AI and data talent will push credit unions toward greater reliance on vendors, managed services, and automation, increasing the importance of third-party risk management and clear ownership of AI-enabled processes.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/sustainability/boards-policy-regulation/demand-ai-tech-experts-pushes-uk-financial-sector-vacancies-up-12-recruiter-says-2026-01-12/',
      date: 'Jan 12, 2026',
      slug: 'uk-financial-services-ai-data-hiring-demand'
    },
    {
      label: 'AI Strategy',
      headline: 'TCS Revenue Beat Signals Continued Enterprise AI Spend',
      summary:
        'Tata Consultancy Services reported slightly stronger-than-expected quarterly revenue, driven in part by sustained enterprise demand for AI and digital transformation projects.',
      impact:
        'Continued AI investment by large service providers signals that core processors and systems integrators will increasingly bundle AI capabilities into standard offerings, affecting pricing, contract structures, and expectations around AI governance.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/world/india/indias-tcs-beats-quarterly-revenue-estimate-2026-01-12/',
      date: 'Jan 12, 2026',
      slug: 'tcs-revenue-beat-enterprise-ai-spend'
    },
    {
      label: 'Fraud',
      headline: 'Financial Regulators Highlight AI as Key Tool in Fraud Prevention',
      summary:
        'Financial authorities emphasized the growing role of artificial intelligence in detecting mule accounts and complex digital fraud patterns at a major banking technology forum.',
      impact:
        'Regulatory emphasis on AI-driven fraud controls raises expectations that credit unions can explain how AI is used in fraud detection, how outcomes are monitored, and how models are governed within existing compliance frameworks.',
      sourceName: 'The Economic Times',
      sourceUrl:
        'https://m.economictimes.com/news/economy/policy/financial-services-secretary-flags-digital-risks-says-ai-key-to-tackling-mule-accounts/articleshow/126442892.cms',
      date: 'Jan 11, 2026',
      slug: 'regulators-ai-fraud-prevention-tool'
    },
    {
      label: 'Fraud',
      headline: 'FBI Warns AI Is Helping Criminals Circumvent Identity Verification Systems',
      summary:
        'The FBI’s Internet Crime Complaint Center reports that sophisticated fraud rings are using AI to generate realistic fake IDs, social-media personas, and manipulated video content that can fool customer identification programs (CIP) and biometric systems.',
      impact:
        'This alert highlights a rapidly evolving threat vector. Credit unions must consider whether current CIP and identity-proofing tools are resilient against AI-assisted impersonation and fraudulent documentation.',
      sourceName: 'The Financial Brand',
      sourceUrl:
        'https://thefinancialbrand.com/news/banking-technology/ai-id-fraud-bank-194966',
      date: 'Jan 9, 2026',
      slug: 'fbi-ai-identity-verification-circumvention'
    },
    {
      label: 'AI Governance',
      headline: 'NCUA Expands AI Resource Hub to Support Member Services and Fraud Tools',
      summary:
        'The National Credit Union Administration (NCUA) has released an expanded AI Resource Hub providing guidance for credit unions considering or using AI for member services, fraud detection, and operational automation. The hub includes tools and recommended practices to help institutions evaluate AI use cases and governance.',
      impact:
        'The NCUA’s updated hub signals that regulators are actively supporting AI awareness and readiness, making governance and risk frameworks around AI even more critical.',
      sourceName: 'Consumer Financial Services Law Monitor (based on NCUA update)',
      sourceUrl:
        'https://www.consumerfinancialserviceslawmonitor.com/2026/01/ncua-issues-updated-ai-resource-hub/',
      date: 'Jan 7, 2026',
      slug: 'ncua-ai-resource-hub-expanded'
    },
    {
      label: 'AI Governance',
      headline: 'JPMorgan Chase to Replace External Proxy Advisors With In-House AI Voting Tool',
      summary:
        'JPMorgan Chase’s asset and wealth management division will stop using external proxy advisory firms and instead roll out an AI-powered internal voting platform called Proxy IQ in the U.S. beginning April 1, 2026.',
      impact:
        'For credit unions, the shift shows how large institutions are embedding AI into governance decisions, raising expectations for oversight, auditability, and benchmark standards that community institutions may need to meet as they adopt similar tools.',
      sourceName: 'Business Insider',
      sourceUrl:
        'https://www.businessinsider.com/jpmorgan-ditches-proxy-adivsory-firms-for-ai-shareholder-votes-memo-2026-1',
      date: 'Jan 7, 2026',
      slug: 'jpmorgan-ai-proxy-voting-tool'
    },
    {
      label: 'AI Strategy',
      headline: 'Bridgewater’s Ray Dalio Says AI Boom Has Entered Early Bubble Phase',
      summary:
        'Bridgewater Associates founder Ray Dalio warned that the rapid growth of AI-related stocks may represent an early bubble phase, with valuations driven more by speculation than sustainable fundamentals. His commentary highlights broader concerns about AI investment excess even as markets price in continued AI-led growth.',
      impact:
        'Rising enthusiasm and capital flows into AI may drive expectations around adoption and performance. Credit unions should benchmark investment decisions against value creation rather than hype, ensuring governance and risk frameworks keep pace with strategic AI spending.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/business/ai-boom-is-early-bubble-phase-bridgewater-founder-ray-dalio-says-2026-01-05/',
      date: 'Jan 5, 2026',
      slug: 'ray-dalio-ai-bubble-phase'
    },
    {
      label: 'Payments',
      headline: 'Fintech Vendors Use CES to Signal Next Phase of AI-Driven Payments and Authentication',
      summary:
        'At CES this week, major payments and fintech vendors highlighted AI-enabled authentication, real-time risk scoring, and agent-assisted transaction flows as near-term capabilities rather than long-range concepts. The focus shifted away from consumer novelty toward institutional-grade controls around authorization, fraud prevention, and payment integrity.',
      impact:
        'For credit unions, this underscores that AI-enhanced payment security is becoming table stakes. Governance, fraud controls, and member protections need to advance in lockstep with vendor roadmaps to meet rising expectations for authentication and transaction integrity.',
      sourceName: 'CES 2026 vendor briefings',
      sourceUrl: 'https://www.ces.tech/',
      date: 'Jan 6, 2026',
      slug: 'ces-fintech-ai-payments-authentication'
    },
    {
      label: 'Payments',
      headline: 'Visa Signals AI Checkout Could Soon Go Mainstream',
      summary:
        'Visa says autonomous, AI-initiated payment transactions have been completed successfully in hundreds of secure tests across its network, indicating a shift toward AI agent-enabled commerce at checkout that could reshape procurement flows.',
      impact:
        'As autonomous AI payment capabilities emerge, credit unions should anticipate new authentication and fraud risk vectors and consider how these capabilities might affect member transactions, risk controls, and digital product strategies.',
      sourceName: 'Digital Commerce 360 (reporting on Visa)',
      sourceUrl: 'https://www.digitalcommerce360.com/2025/12/29/visa-signals-ai-checkout-could-soon-go-mainstream/',
      date: 'Dec 29, 2025',
      slug: 'visa-ai-checkout-mainstream'
    },
    {
      label: 'AI Governance',
      headline: 'FCA Warns Banks as Agentic AI Nears Consumer Rollout',
      summary:
        'Britain’s Financial Conduct Authority cautions that the rapid adoption of agentic AI—which can act autonomously—poses new risks as banks prepare to launch customer-facing pilots, and it plans to extend oversight using existing compliance frameworks.',
      impact:
        'Credit unions evaluating or piloting advanced AI should watch evolving regulatory expectations around autonomous AI, especially for consumer-facing use cases, governance, and consumer protection obligations.',
      sourceName: 'CeFPro (based on FCA commentary)',
      sourceUrl: 'https://connect.cefpro.com/article/view/fca-warns-banks-as-agentic-ai-nears-consumer-rollout',
      date: 'Dec 23, 2025',
      slug: 'fca-agentic-ai-consumer-rollout-warning'
    },
    {
      label: 'Fraud',
      headline: 'ANZ, Westpac Shift AI Focus to Cybersecurity and Scam Detection',
      summary:
        'Leading Australian banks including ANZ and Westpac are redirecting AI investments toward real-time behavioral biometrics and risk scoring to detect scams and fraud before transactions complete, treating AI as a proactive defense layer.',
      impact:
        'Credit unions should consider similar risk-centric AI deployments—not just efficiency projects—to strengthen fraud defenses and protect members as attackers increasingly use sophisticated tools.',
      sourceName: 'The Australian',
      sourceUrl:
        'https://www.theaustralian.com.au/business/technology/inside-the-highstakes-race-to-use-artificial-intelligence-for-combating-australias-fraud-crisis/news-story/82ea858653749bcecc78690aca454ecb',
      date: 'Dec 26, 2025',
      slug: 'anz-westpac-ai-cybersecurity-scam-detection'
    },
    {
      label: 'Payments',
      headline: 'Fed seeks feedback on limited “payment accounts” for some firms',
      summary:
        'The Federal Reserve is seeking public comment on a proposal to create limited “payment accounts” for select non-bank financial firms, offering access to Fed payment services for clearing and settling transactions without full bank privileges.',
      impact:
        'Expanded access to core Fed payment infrastructure may influence how credit unions partner with fintechs for settlement and payments workflows, necessitating operational and compliance evaluations.',
      sourceName: 'Reuters',
      sourceUrl:
        'https://www.reuters.com/sustainability/boards-policy-regulation/fed-seeks-feedback-limited-payment-accounts-some-firms-2025-12-19/',
      date: 'Dec 19, 2025',
      slug: 'fed-feedback-limited-payment-accounts'
    },
    {
      label: 'Agentic AI',
      headline: 'AWS and Microsoft present agentic AI’s business case for banking tech',
      summary:
        'Commentary from AWS and Microsoft highlights how agentic AI — systems that coordinate multiple AI components — is advancing practical use in financial services to accelerate risk, compliance, and analytic workflows at scale.',
      impact:
        'As agentic AI gains traction in regulated settings, credit unions should prepare governance and risk frameworks to evaluate similar technologies for member-facing and internal operations.',
      sourceName: 'PYMNTS',
      sourceUrl:
        'https://www.pymnts.com/artificial-intelligence-2/2025/aws-and-microsoft-present-agentic-ais-banking-business-case/',
      date: 'Dec 22, 2025',
      slug: 'aws-microsoft-agentic-ai-banking-business-case'
    },
    {
      label: 'Agentic AI',
      headline: 'Major banks prepare customer-facing agentic AI trials amid regulatory scrutiny',
      summary:
        'Reuters reports that British banks such as NatWest, Lloyds and Starling are working with the Financial Conduct Authority (FCA) to pilot agentic AI systems capable of planning and acting autonomously — a shift from back-office use that raises new governance and stability concerns.',
      impact:
        'As autonomous AI moves closer to consumer finance applications, credit unions should monitor evolving governance expectations and risk frameworks emerging from regulator-bank dialogues.',
      sourceName: 'Reuters',
      sourceUrl: 'https://www.reuters.com/markets/funds/agentic-ai-race-by-british-banks-raises-new-risks-regulator-2025-12-17/',
      date: 'Dec 17, 2025',
      slug: 'agentic-ai-customer-facing-trials-fca',
      link: 'https://www.reuters.com/markets/funds/agentic-ai-race-by-british-banks-raises-new-risks-regulator-2025-12-17/'
    },
    {
      label: 'Fraud',
      headline: 'AI fraud detection firm Informed.IQ secures $63M investment to expand services',
      summary:
        'Invictus Growth Partners has invested $63 million in Informed.IQ, a provider of AI-powered fraud detection and loan verification services used by major lenders; the funding will support expansion into mortgage and consumer lending fraud markets.',
      impact:
        'Advanced AI for fraud prevention affects risk models and vendor decisions for credit unions evaluating next-gen detection tools in lending and compliance workflows.',
      sourceName: 'AInvest/Reuters',
      sourceUrl:
        'https://www.tradingview.com/news/reuters.com%2C2025%3Anewsml_FWN3XM0BP%3A0-informed-iq-secures-63-million-from-invictus-growth-partners/',
      date: 'Dec 16, 2025',
      slug: 'informed-iq-63m-funding-fraud-expansion',
      link:
        'https://www.tradingview.com/news/reuters.com%2C2025%3Anewsml_FWN3XM0BP%3A0-informed-iq-secures-63-million-from-invictus-growth-partners/'
    },
    {
      label: 'Infrastructure',
      headline: 'AI infrastructure services become foundational for financial services computing',
      summary:
        'Recent industry analysis highlights that AI infrastructure services — spanning data orchestration, accelerators and lifecycle management platforms — are evolving from niche add-ons to central components of enterprise computing stacks in banking and financial services.',
      impact:
        'As financial institutions deepen AI use, infrastructure choices increasingly influence cost, scalability and governance decisions for all AI initiatives credit unions may consider.',
      sourceName: 'RTInsights',
      sourceUrl: 'https://www.rtinsights.com/ai-infrastructure-services-banking-and-financial-services-new-foundation-for-computing/',
      date: 'Dec 16, 2025',
      slug: 'ai-infrastructure-foundational-financial-services',
      link: 'https://www.rtinsights.com/ai-infrastructure-services-banking-and-financial-services-new-foundation-for-computing/'
    },
    {
      label: 'AI Governance',
      headline: 'Trump signs executive order aiming to limit state AI regulations',
      summary:
        'President Donald Trump signed an executive order directing federal agencies to challenge certain state AI laws and reduce a patchwork of state regulation.',
      impact:
        'Credit unions operating across multiple states may need to adjust AI governance and vendor oversight as the federal and state regulatory environment shifts.',
      sourceName: 'AP News',
      sourceUrl: 'https://apnews.com/article/9cb4dd1bc249e404260b3dc233217388',
      date: 'Dec 16, 2025',
      slug: 'trump-executive-order-ai-regulation',
      link: 'https://apnews.com/article/9cb4dd1bc249e404260b3dc233217388'
    },
    {
      label: 'Lending',
      headline: 'Banks face pressure from fintechs and agentic AI as credit products evolve',
      summary:
        'PYMNTS reports growing pressure on banks from fintechs and new agentic AI capabilities as consumers expect flexible credit delivered in real time.',
      impact:
        'Credit unions should watch how agentic AI changes underwriting, repayment flexibility, and servicing expectations, and stress test risk controls before adopting similar models.',
      sourceName: 'PYMNTS',
      sourceUrl: 'https://www.pymnts.com/news/payment-methods/2025/credit-is-being-rewritten-and-banks-are-running-out-of-time-says-thredd-ceo/',
      date: 'Dec 17, 2025',
      slug: 'agentic-ai-credit-product-pressure',
      link: 'https://www.pymnts.com/news/payment-methods/2025/credit-is-being-rewritten-and-banks-are-running-out-of-time-says-thredd-ceo/'
    },
    {
      label: 'Member Experience',
      headline: 'Member Loyalty Group launches AI tool to help credit unions respond to member feedback faster',
      summary:
        'Member Loyalty Group announced an AI powered feature that helps credit unions generate faster, more consistent replies to member feedback.',
      impact:
        'This is a practical near term automation use case for member experience teams, but it should be paired with clear tone guidelines, approvals, and auditability.',
      sourceName: 'Business Wire',
      sourceUrl:
        'https://www.businesswire.com/news/home/20251216488272/en/Member-Loyalty-Group-Introduces-AI-Powered-Solution-to-Help-Credit-Unions-Close-the-Feedback-Loop-Faster-More-Effectively',
      date: 'Dec 16, 2025',
      slug: 'member-loyalty-group-ai-feedback-tool',
      link:
        'https://www.businesswire.com/news/home/20251216488272/en/Member-Loyalty-Group-Introduces-AI-Powered-Solution-to-Help-Credit-Unions-Close-the-Feedback-Loop-Faster-More-Effectively'
    },
    {
      label: 'AI Governance',
      headline: 'NCUA publishes AI resource center for credit unions',
      summary: 'NCUA launched examiner guidance covering model validation, vendor oversight, and documentation expectations.',
      impact: 'Clarifies the governance and evidence examiners expect for AI deployments.',
      sourceName: 'NCUA',
      sourceUrl: 'https://ncua.gov/newsroom',
      date: 'Jan 9, 2025',
      slug: 'ncua-ai-resource-center',
      link: '/news/ncua-ai-resource-center.html'
    },
    {
      label: 'Fraud',
      headline: 'Visa and Mastercard sync AI fraud defenses across issuers',
      summary: 'Network providers are coordinating AI-driven risk signals to cut false positives and stop coordinated card fraud faster.',
      impact: 'Expect higher fraud-blocking accuracy without adding friction for members.',
      sourceName: 'PaymentsDive',
      sourceUrl: 'https://www.paymentsdive.com/',
      date: 'Jan 7, 2025',
      slug: 'visa-mastercard-ai-fraud-network',
      link: '/news/visa-mastercard-ai-fraud.html'
    },
    {
      label: 'Operations',
      headline: 'Jack Henry adds AI agent handoffs to digital banking suite',
      summary: 'The core provider is rolling out AI copilots for frontline staff and member chat with automated CRM summaries.',
      impact: 'Smoother support workflows with less manual note-taking and shorter handle times.',
      sourceName: 'Jack Henry',
      sourceUrl: 'https://jackhenry.com/',
      date: 'Jan 6, 2025',
      slug: 'jack-henry-ai-agent-suite',
      link: '/news/jack-henry-ai-features.html'
    },
    {
      label: 'Member Experience',
      headline: 'Fintechs raise expectations for AI-first service journeys',
      summary: 'New entrants are marketing AI-led onboarding, proactive nudges, and multilingual support as default experiences.',
      impact: 'Raises the bar for self-service speed and personalization to retain digital-first members.',
      sourceName: 'Finextra',
      sourceUrl: 'https://www.finextra.com/',
      date: 'Jan 3, 2025',
      slug: 'fintechs-raise-ai-support',
      link: '/news/fintechs-raise-expectations.html'
    },
    {
      label: 'Payments',
      headline: 'FedNow real-time growth pressures staffing and alerts',
      summary: 'Rising instant-payment volume is driving demand for automated fraud holds and 24/7 exception handling.',
      impact: 'Teams need AI-assisted monitoring and member notifications to meet round-the-clock expectations.',
      sourceName: 'Federal Reserve',
      sourceUrl: 'https://www.frbservices.org/',
      date: 'Dec 20, 2024',
      slug: 'fednow-instant-payments-growth',
      link: '/news/fednow-instant-payments-growth.html'
    },
    {
      label: 'OpenAI',
      headline: 'OpenAI board withdraws lawsuit; no GPT-5 release timeline yet',
      summary: 'The board signaled a reset by dropping litigation while safety reviews continue.',
      impact: 'Signals a pause on major model releases while oversight questions are resolved.',
      sourceName: 'OpenAI',
      sourceUrl: 'https://openai.com/',
      date: 'Dec 19, 2024',
      slug: 'openai-board-withdraws-lawsuit',
      link: '/news/ai-governance-board-expectations.html'
    },
    {
      label: 'Member Insights',
      headline: 'Search data shows members want AI for tailored support and budgeting',
      summary: 'Members increasingly search for AI-driven financial coaching, budgeting help, and tailored advice.',
      impact: 'Credit unions need personalized nudges and guidance to stay competitive with AI-native experiences.',
      sourceName: 'Google Trends',
      sourceUrl: 'https://trends.google.com/',
      date: 'Dec 18, 2024',
      slug: 'ai-member-tailored-support',
      link: '/news/ai-personalization-digital-banking.html'
    },
    {
      label: 'Fraud',
      headline: 'Members say AI fraud protection is a must-have benefit',
      summary: 'Heightened scams are raising expectations for real-time anomaly detection, proactive alerts, and frictionless remediation.',
      impact: 'Strong AI fraud controls are becoming table stakes for member trust.',
      sourceName: 'CU Today',
      sourceUrl: 'https://www.cutoday.info/',
      date: 'Dec 12, 2024',
      slug: 'ai-fraud-protection-necessity',
      link: '/news/ai-powered-fraud-tools.html'
    }
  ];

  // Maintained by the weekday operating cycle. Items expire automatically after seven days.
  const homepageWatchState = {
    reviewedAt: '2026-11-16T15:28:16-05:00',
    items: []
  };


  // Date-only sources use UTC midnight: no source publication time is inferred.
  // Only an evidenced CUAI publication instant can qualify for freshness.
  const parseAlertDate = (entry) => {
    const raw = entry?.date || entry?.timestamp || '';
    if (typeof raw !== 'string' || !raw.trim()) return null;
    const value = raw.trim();
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const writtenDate = /^[A-Za-z]{3,9} \d{1,2}, \d{4}$/.test(value);
    const parsed = new Date(dateOnly ? `${value}T00:00:00Z` : writtenDate ? `${value} 00:00:00 GMT` : value);
    if (Number.isNaN(parsed.getTime())) return null;
    if (dateOnly && parsed.toISOString().slice(0, 10) !== value) return null;
    return parsed;
  };

  const getAlertPublication = (item, now = Date.now()) => {
    if (typeof item.publicationEvidence !== 'string' || !/^https:\/\//.test(item.publicationEvidence)) return null;
    const value = item.publishedAt;
    if (typeof value !== 'string') return null;
    const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
    const instant = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value);
    if (!dayOnly && !instant) return null;
    // Reject impossible calendar dates before Date can silently normalize them.
    if (!parseAlertDate({ date: value.slice(0, 10) })) return null;
    const date = parseAlertDate({ date: value });
    if (!date || date.getTime() > now) return null;
    return { date, precision: instant ? 'instant' : 'day' };
  };

  const formatAlertDate = (date, timeZone) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone });

  // One reader-facing date. Unknown history uses a clearly labeled source date,
  // never a fabricated CUAI date; freshness still requires publication evidence.
  const renderAlertDates = (item) => {
    const published = getAlertPublication(item);
    if (published) return `<span class="alert-dates"><span class="alert-date">Published <time datetime="${published.precision === 'instant' ? published.date.toISOString() : item.publishedAt}">${formatAlertDate(published.date, published.precision === 'instant' ? 'America/New_York' : 'UTC')}</time></span></span>`;
    const source = parseAlertDate(item);
    return source ? `<span class="alert-dates"><span class="alert-date">Source date <time datetime="${source.toISOString().slice(0, 10)}">${formatAlertDate(source, 'UTC')}</time></span></span>` : '';
  };

  // Keep a different source date with the attribution, not beside the headline.
  const renderAlertSourceDate = (item) => {
    const source = parseAlertDate(item);
    const published = getAlertPublication(item);
    const sourceUpdate = parseAlertDate({ date: item.sourceUpdatedAt });
    // A rolling source may change after our original publication. Label that
    // explicitly without changing CUAI chronology or publication freshness.
    if (sourceUpdate && source && sourceUpdate > source && sourceUpdate.getTime() <= Date.now()) {
      return ` <span class="alert-source-date">(source updated <time datetime="${sourceUpdate.toISOString()}">${formatAlertDate(sourceUpdate, 'UTC')}</time>)</span>`;
    }
    if (!source || !published) return '';
    const label = formatAlertDate(source, 'UTC');
    if (label === formatAlertDate(published.date, published.precision === 'instant' ? 'America/New_York' : 'UTC')) return '';
    return ` <span class="alert-source-date">(source dated <time datetime="${source.toISOString().slice(0, 10)}">${label}</time>)</span>`;
  };

  const getFreshHomepageWatchItems = () => {
    const reviewedAt = parseAlertDate({ date: homepageWatchState.reviewedAt });
    if (!reviewedAt) return [];
    const ageMs = Date.now() - reviewedAt.getTime();
    if (ageMs < 0 || ageMs > 7 * 24 * 60 * 60 * 1000) return [];
    return Array.isArray(homepageWatchState.items)
      ? homepageWatchState.items
          .filter((item) => item && item.href && item.label)
          .slice(0, 3)
      : [];
  };


  const prepareAlerts = (alerts, cutoff = null, now = Date.now()) => {
    const seenUrls = new Set();
    const seenHeadlines = new Set();

    return alerts
      .map((alert) => ({ ...alert, sourceDate: parseAlertDate(alert), publication: getAlertPublication(alert, now) }))
      .filter(({ sourceDate, publication }) => (sourceDate || publication) && (!cutoff || (publication?.precision === 'instant' && publication.date.getTime() >= cutoff.getTime())))
      // Verified publication dates first. Unknown history stays searchable below,
      // ordered by its labeled source date, without inventing a posting date.
      .sort((a, b) => a.publication && b.publication ? b.publication.date - a.publication.date : a.publication ? -1 : b.publication ? 1 : b.sourceDate - a.sourceDate)
      .filter((alert) => {
        const urlKey = alert.sourceUrl?.trim().toLowerCase();
        const headlineKey = alert.headline?.trim().toLowerCase();
        const isDuplicate = (urlKey && seenUrls.has(urlKey)) || (headlineKey && seenHeadlines.has(headlineKey));

        if (isDuplicate) return false;

        if (urlKey) seenUrls.add(urlKey);
        if (headlineKey) seenHeadlines.add(headlineKey);
        return true;
      })
      .map(({ sourceDate, publication, ...rest }) => rest);
  };

  const getRecentAlerts = (alerts, days = 14) => {
    const now = Date.now();
    const cutoff = new Date(now - days * 24 * 60 * 60 * 1000);
    return prepareAlerts(alerts, cutoff, now);
  };

  // The archive is searchable in full; ticker and homepage retain their freshness windows.
  const easternDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York' });
  const hourMs = 60 * 60 * 1000;
  // Without an issuer time zone, the printed date can span UTC+14 through UTC-12.
  // During that interval ask the reader to check the cutoff instead of inventing an hour.
  const cutoffBounds = (n) => {
    if (n.endsAt) return [Date.parse(n.endsAt)];
    const midnight = Date.parse(n.date+'T00:00:00Z');
    return [midnight - 14 * hourMs, midnight + 36 * hourMs];
  };
  const noticeStatus = (item, now = Date.now()) => {
    const n = item.notice;
    if (!n) return 'archive';
    const bounds = cutoffBounds(n);
    if (now >= bounds[bounds.length - 1]) return 'passed';
    if (n.kind === 'service') return 'service';
    if (!n.checkedOn || n.checkedOn > easternDay.format(new Date(now))) return 'listed';
    return !n.endsAt && now >= bounds[0] ? 'confirm' : 'upcoming';
  };
  const noticeLabels = {archive: 'Archived notice', upcoming: 'Upcoming deadline', confirm: 'Confirm cutoff with issuer',
    listed: 'Date in notice', service: 'Service window', passed: 'Date passed'};
  const orderByDeadline = (items, now = Date.now()) => {
    const rank = { upcoming: 0, confirm: 0, listed: 1, service: 2, passed: 3, archive: 3 };
    return items.slice().sort((a, b) => {
      const first = rank[noticeStatus(a, now)], second = rank[noticeStatus(b, now)];
      return first - second || (first < 3 ? a.notice.date.localeCompare(b.notice.date) : 0);
    });
  };
  const noticeDetails = (item) => {
    const n = item.notice;
    if (!n) return '';
    const date = formatAlertDate(new Date(n.date+'T12:00:00Z'), 'UTC');
    const review = n.checkedOn ? ' · Notice checked '+formatAlertDate(new Date(n.checkedOn+'T12:00:00Z'), 'UTC') : '';
    return `<p><strong>${n.audience}</strong> · ${n.action}</p>
      <p class="alert-meta"><strong>${n.kind === 'service' ? 'Service date' : 'Deadline'}</strong> <time datetime="${n.date}">${date}</time> · ${n.timeLabel || 'Time not specified'}${review}</p>
      ${n.change ? '<p>'+n.change+'</p>' : ''}
      ${n.evidenceUrl ? '<p><a href="'+n.evidenceUrl+'">Official deadline notice</a></p>' : ''}`;
  };
  const archiveAlerts = orderByDeadline(prepareAlerts(alertsData));
  const preparedAlerts = getRecentAlerts(alertsData);
  let recentHomepageAlerts = getRecentAlerts(alertsData, 3);
  let homepageAlerts = orderByDeadline(recentHomepageAlerts.filter(item => noticeStatus(item) !== 'passed'));
  let tickerAlerts = homepageAlerts; // Homepage and ticker both feature only the last 72 hours.

  const renderAlertsTicker = () => {
    const header = document.querySelector('.site-header');
    if (!header || !tickerAlerts.length || document.querySelector('#alerts-ticker')) return;

    const ticker = document.createElement('section');
    ticker.id = 'alerts-ticker';
    ticker.className = 'ticker-bar';
    ticker.setAttribute('aria-label', 'Recently published credit union alerts');
    ticker.innerHTML = `
      <div class="container ticker-track">
        <a class="ticker-label" href="/alerts/">Alerts</a>
        <div class="ticker-window">
          <div class="ticker-strip">
            ${tickerAlerts.map((item) => `
              <a class="ticker-item" href="/alerts/#${item.slug}">
                <span class="ticker-pill">${item.label}</span>
                <span class="ticker-text">${item.headline}</span>
              </a>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    header.insertAdjacentElement('afterend', ticker);
  };

  renderAlertsTicker();

  const renderLatestHomepageAlert = () => {
    const container = document.querySelector('#latest-alert');
    if (!container) return;

    const item = homepageAlerts[0];
    if (!item) {
      const recency = recentHomepageAlerts.length ? 'Recent notices are in the archive.' : 'No new Alerts in the past 72 hours.';
      const watchItems = getFreshHomepageWatchItems();
      if (watchItems.length) {
        container.innerHTML = `
          <div class="latest-alert-header">
            <div><p class="eyebrow">What to watch</p></div>
            <a class="btn btn-outline" href="/alerts/">View all Alerts</a>
          </div>
          <h2 id="latest-alert-heading">Current decisions for credit-union teams</h2>
          <p class="latest-alert-summary">${recency} <a href="/alerts/?view=upcoming">Check upcoming deadlines</a>.</p>
          <div class="latest-alert-actions">${watchItems.map((watch) => `<a class="link" href="${watch.href}">${watch.label} →</a>`).join('')}</div>
        `;
      } else {
        container.innerHTML = `
          <div class="latest-alert-header">
            <div><p class="eyebrow">Practical resource</p></div>
            <a class="btn btn-outline" href="/alerts/">View all Alerts</a>
          </div>
          <h2 id="latest-alert-heading">A practical tool for the next AI vendor decision</h2>
          <p class="latest-alert-summary">${recency} <a href="/alerts/?view=upcoming">Check upcoming deadlines</a>.</p>
          <div class="latest-alert-actions"><a class="link" href="/news/ai-vendor-due-diligence-checklist-credit-unions.html">Use the AI vendor due-diligence checklist →</a></div>
        `;
      }
      return;
    }

    container.innerHTML = `
      <div class="latest-alert-header">
        <div>
          <p class="eyebrow">Latest credit union alert</p>
          <div class="meta"><span class="tag">${item.label}</span><span class="tag tag-secondary">Alert</span><span class="latest-alert-date">${renderAlertDates(item)}</span></div>
        </div>
        <a class="btn btn-outline" href="/alerts/">View all Alerts</a>
      </div>
      <h2 id="latest-alert-heading">${item.headline}</h2>
      ${noticeDetails(item)}
      <p class="latest-alert-summary">${item.summary}</p>
      <p class="latest-alert-impact"><strong>What this means for credit unions:</strong> ${item.impact}</p>
      <div class="latest-alert-actions">
        <a class="link" href="/alerts/#${item.slug}">Read the Alert →</a>
        <a class="link" href="${item.sourceUrl}" target="_blank" rel="noopener">Source: ${item.sourceName} ↗</a>${renderAlertSourceDate(item)}
      </div>
    `;
  };

  renderLatestHomepageAlert();

  const normalizePath = (path) => path.replace(/\/index\.html$/, '/').replace(/\/$/, '') || '/';

  // Artwork is an editorial choice. Missing or failed images remain text-only;
  // never substitute unrelated stock/placeholder art or rewrite authored URLs.
  const prepareCardImages = () => {
    document.querySelectorAll('.grid.cards-3 .card').forEach(card => {
      const images = [...card.querySelectorAll('img')];
      const updateCard = () => {
        const hasArtwork = images.some(image => !image.hidden);
        card.classList.toggle('card--text-only', !hasArtwork);
        card.dataset.artworkState = hasArtwork ? 'authored' : images.length ? 'unavailable' : 'none';
      };
      images.forEach(image => {
        const wrapper = image.closest('.card-image');
        const fail = () => {
          image.hidden = true;
          if (wrapper && !wrapper.querySelector('img:not([hidden])')) wrapper.hidden = true;
          updateCard();
        };
        image.addEventListener('error', fail);
        image.addEventListener('load', () => {
          if (!image.naturalWidth) return;
          image.hidden = false;
          if (wrapper) wrapper.hidden = false;
          updateCard();
        });
        // Cached failures can precede listener setup. A lazy image not yet
        // requested is incomplete and must keep its authored space until load.
        if (image.complete && !image.naturalWidth) fail();
      });
      updateCard();
    });
  };

  prepareCardImages();

  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (navToggle && navLinks) {
    const setMenu = (open) => {
      navLinks.classList.toggle('open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    };
    navToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));
    navLinks.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setMenu(false); });
    document.addEventListener('click', (event) => {
      if (!navLinks.classList.contains('open')) return;
      if (!navLinks.contains(event.target) && !navToggle.contains(event.target)) setMenu(false);
    });
  }

  const currentPath = normalizePath(window.location.pathname);
  document.querySelectorAll('.nav-links a').forEach((link) => {
    const linkPath = normalizePath(new URL(link.getAttribute('href'), window.location.origin).pathname);
    const active = linkPath === currentPath
      || (currentPath.startsWith('/news/') && linkPath === '/news.html')
      || (currentPath.startsWith('/insight-') && linkPath === '/insights.html')
      || (currentPath.startsWith('/intelligence/') && linkPath === '/intelligence');
    if (active) link.classList.add('active');
  });

  const newsletterForm = document.querySelector('#newsletter-form');
  const signupTableBody = document.querySelector('#signup-table-body');
  const signupEmptyState = document.querySelector('#signup-empty');
  const exportSignupsBtn = document.querySelector('#export-signups');
  const clearSignupsBtn = document.querySelector('#clear-signups');
  const SIGNUP_KEY = 'cuai_newsletter_signups';

  const loadSignups = () => {
    try {
      const raw = localStorage.getItem(SIGNUP_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.error('Unable to read newsletter signups from localStorage', err);
      return [];
    }
  };

  const saveSignups = (entries) => {
    try {
      localStorage.setItem(SIGNUP_KEY, JSON.stringify(entries));
    } catch (err) {
      console.error('Unable to store newsletter signups', err);
    }
  };

  const addSignup = (entry) => {
    const current = loadSignups();
    current.push(entry);
    saveSignups(current);
  };

  const clearSignups = () => {
    localStorage.removeItem(SIGNUP_KEY);
  };

  const formatTimestamp = (date) => {
    try {
      return new Intl.DateTimeFormat('en', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      }).format(date);
    } catch (err) {
      return date.toISOString();
    }
  };

  const renderSignupTable = () => {
    if (!signupTableBody) return;
    const entries = loadSignups().sort((a, b) => {
      const aDate = new Date(a.isoTimestamp || a.timestamp || 0);
      const bDate = new Date(b.isoTimestamp || b.timestamp || 0);
      return bDate - aDate;
    });

    if (signupEmptyState) {
      signupEmptyState.style.display = entries.length ? 'none' : 'block';
    }

    if (!entries.length) {
      signupTableBody.innerHTML = '';
      return;
    }

    signupTableBody.innerHTML = entries
      .map(
        (entry) => `
          <tr>
            <td>${entry.email}</td>
            <td>${entry.firstName || ''}</td>
            <td>${entry.timestamp || ''}</td>
          </tr>
        `
      )
      .join('');
  };

  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = newsletterForm.querySelector('#email')?.value?.trim() || '';
      const firstName = newsletterForm.querySelector('#firstName')?.value?.trim() || '';
      const status = newsletterForm.querySelector('.status');

      const now = new Date();
      // An email request is not provider-confirmed enrollment. Do not store new personal data locally.

      if (status) {
        status.textContent = 'Email request opened. Send it in your email app; your subscription is not confirmed.';
        status.style.display = 'block';
      }

      const subject = 'Subscribe to Weekly AI Briefing';
      const bodyLines = ['Please add me to the CreditUnionAI News Weekly AI Briefing list.'];

      const mailtoHref = `mailto:info@creditunionainews.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
        bodyLines.join('\n')
      )}`;

      window.location.href = mailtoHref;

      newsletterForm.reset();
    });
  }

  const sponsorshipForm = document.querySelector('#sponsorship-form');

  if (sponsorshipForm) {
    sponsorshipForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const formData = new FormData(sponsorshipForm);
      const name = (formData.get('name') || '').toString().trim();
      const organization = (formData.get('organization') || '').toString().trim();
      const role = (formData.get('role') || '').toString().trim();
      const email = (formData.get('email') || '').toString().trim();
      const interest = (formData.get('interest') || '').toString().trim();
      const message = (formData.get('message') || '').toString().trim();

      const bodyLines = [
        'Sponsorship inquiry for CreditUnionAI News',
        name ? `Name: ${name}` : '',
        organization ? `Organization: ${organization}` : '',
        role ? `Role: ${role}` : '',
        email ? `Email: ${email}` : '',
        interest ? `Partnership interest: ${interest}` : '',
        message ? `Message / goals: ${message}` : ''
      ].filter(Boolean);

      const mailtoHref = `mailto:info@creditunionainews.com?subject=${encodeURIComponent(
        'Sponsorship inquiry'
      )}&body=${encodeURIComponent(bodyLines.join('\n'))}`;

      window.location.href = mailtoHref;
    });
  }

  if (signupTableBody) {
    renderSignupTable();
  }

  if (exportSignupsBtn) {
    exportSignupsBtn.addEventListener('click', () => {
      const entries = loadSignups();
      if (!entries.length) return;
      const header = 'Email,First Name,Saved At\n';
      const csvCell = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
      const rows = entries
        .map(entry => [entry.email, entry.firstName, entry.timestamp].map(csvCell).join(','))
        .join('\n');
      const blob = new Blob([header + rows], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'creditunionai-saved-email-requests.csv';
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  if (clearSignupsBtn) {
    clearSignupsBtn.addEventListener('click', () => {
      clearSignups();
      renderSignupTable();
    });
  }


  const alertsList = document.querySelector('#alerts-list');
  const alertSearch = document.querySelector('#alert-search');
  const alertRecentOnly = document.querySelector('#alert-recent-only');
  const alertView = document.querySelector('#alert-view');
  if (alertView) {
    const view = new URLSearchParams(window.location.search).get('view');
    if (['upcoming', 'service', 'passed'].includes(view)) alertView.value = view;
  }
  const alertCount = document.querySelector('#alert-count');
  const alertsMore = document.querySelector('#alerts-more');
  const showMoreAlerts = document.querySelector('#show-more-alerts');
  let alertLimit = 12;

  const renderAlerts = () => {
    if (!alertsList) return;
    const query = (alertSearch?.value || '').trim().toLowerCase();
    const recentOnly = alertRecentOnly?.checked || false;
    const ordered = orderByDeadline(recentOnly ? getRecentAlerts(archiveAlerts) : archiveAlerts);
    const view = alertView?.value || 'all';
    const scope = ordered.filter(item => {
      const status = noticeStatus(item);
      if (view === 'upcoming') return status === 'upcoming' || status === 'confirm';
      return view === 'all' || view === status;
    });
    const filtered = scope.filter((item) => !query || [item.label, item.headline, item.summary, item.impact, item.sourceName, item.notice?.audience, item.notice?.action].join(' ').toLowerCase().includes(query));
    const visible = filtered.slice(0, alertLimit);
    if (alertCount) {
      const noun = filtered.length === 1 ? 'alert' : 'alerts';
      const matches = query ? `${filtered.length} matching ${noun}` : `${filtered.length} ${noun}`;
      const total = !query && !recentOnly && view === 'all' ? `${matches} in archive` : `${matches}${recentOnly ? ' published in last 14 days' : ''} · ${archiveAlerts.length} in archive`;
      alertCount.textContent = `${total} · Showing ${visible.length}`;
    }
    if (!filtered.length) {
      const emptyTitle = !query && !recentOnly && view === 'upcoming' ? 'No verified upcoming deadlines.'
        : !query && !recentOnly && view === 'service' ? 'No upcoming service windows.' : 'No matching alerts.';
      alertsList.innerHTML = `<article class="card alert-card" aria-live="polite"><div class="alert-content"><h3 class="card-title">${emptyTitle}</h3><p>${recentOnly ? 'Try turning off Published in last 14 days to search the full archive, or use a broader topic or vendor name.' : 'Try another topic or choose All notices.'}</p></div></article>`;
    } else {
      alertsList.innerHTML = visible.map((item) => {
        const status = noticeStatus(item);
        const original = `<p class="alert-summary">${item.summary}</p><p class="alert-impact"><span class="muted-label">What this means for credit unions:</span> ${item.impact || ''}</p>`;
        const reporting = status === 'passed' ? `<details><summary>Original reporting</summary>${original}</details>` : original;
        const badge = status === 'archive' && getRecentAlerts([item]).length ? 'Notice' : noticeLabels[status];
        return `<article class="card alert-card" id="${item.slug}">
          <div class="meta"><span class="tag">${item.label}</span><span class="tag tag-secondary">${badge}</span></div>
          <div class="alert-content"><h3 class="card-title">${item.headline}</h3>${noticeDetails(item)}${reporting}<p class="alert-meta">${renderAlertDates(item)} <span class="alert-source"><span class="muted-label">Source:</span> <a href="${item.sourceUrl}" target="_blank" rel="noopener noreferrer">${item.sourceName}</a>${renderAlertSourceDate(item)}</span></p></div>
        </article>`;
      }).join('');
    }
    if (alertsMore) alertsMore.hidden = visible.length >= filtered.length;
  };

  alertSearch?.addEventListener('input', () => { alertLimit = 12; renderAlerts(); });
  alertRecentOnly?.addEventListener('change', () => { alertLimit = 12; renderAlerts(); });
  const saveAlertView = () => {
    const url = new URL(window.location.href);
    if (alertView.value === 'all') url.searchParams.delete('view');
    else url.searchParams.set('view', alertView.value);
    window.history.replaceState(null, '', url);
  };
  alertView?.addEventListener('change', () => { alertLimit = 12; saveAlertView(); renderAlerts(); });
  showMoreAlerts?.addEventListener('click', () => { alertLimit += 12; renderAlerts(); });

  const revealLinkedAlert = () => {
    if (!alertsList) return false;
    let slug;
    try { slug = decodeURIComponent(window.location.hash.slice(1)); } catch { return false; }
    const index = orderByDeadline(archiveAlerts).findIndex((item) => item.slug === slug);
    if (index < 0) return false;
    // A direct alert link takes precedence over a previous search or date filter.
    if (alertView && alertView.value !== 'all') { alertView.value = 'all'; saveAlertView(); }
    if (alertSearch) alertSearch.value = '';
    if (alertRecentOnly) alertRecentOnly.checked = false;
    alertLimit = Math.max(12, Math.ceil((index + 1) / 12) * 12);
    renderAlerts();
    window.requestAnimationFrame(() => {
      const target = document.getElementById(slug);
      if (!target) return;
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    });
    return true;
  };
  if (alertsList) window.addEventListener('hashchange', revealLinkedAlert);
  if (!revealLinkedAlert()) renderAlerts();


  // Refresh only when a displayed date or publication window changes. One timer
  // handles suspended tabs too, with pageshow/focus covering a restored page.
  if (typeof window.setTimeout === 'function' && (alertsList || document.querySelector('#latest-alert') || tickerAlerts.length)) {
    let nextRefresh = 0;
    let refreshTimer;
    const scheduleAlertRefresh = () => {
      const now = Date.now();
      if (nextRefresh !== 0 && now >= nextRefresh) {
        recentHomepageAlerts = getRecentAlerts(alertsData, 3);
        homepageAlerts = orderByDeadline(recentHomepageAlerts.filter(item => noticeStatus(item) !== 'passed'));
        tickerAlerts = homepageAlerts;
        document.querySelector('#alerts-ticker')?.remove();
        renderAlertsTicker();
        renderLatestHomepageAlert();
        renderAlerts();
      }
      const boundaries = archiveAlerts.flatMap(item => {
        const publication = getAlertPublication(item, now);
        const dates = item.notice ? cutoffBounds(item.notice) : [];
        if (publication?.precision === 'instant') {
          for (const days of [3, 14]) dates.push(publication.date.getTime() + days * 24 * hourMs + 1);
        }
        return dates;
      }).filter(at => at > now);
      nextRefresh = Math.min(...boundaries);
      window.clearTimeout(refreshTimer);
      if (Number.isFinite(nextRefresh)) refreshTimer = window.setTimeout(scheduleAlertRefresh, Math.min(nextRefresh-now, 2147483647));
    };
    scheduleAlertRefresh();
    window.addEventListener('pageshow', scheduleAlertRefresh);
    window.addEventListener('focus', scheduleAlertRefresh);
  }
  // End of the Alerts archive.

  const addArticleNewsletterCta = () => {
    if (!document.body.classList.contains('page-article')) return;
    const main = document.querySelector('main');
    const body = main?.querySelector('.article-body');
    if (!body) return;

    // Place the first reported fact ahead of artwork in both visual and reading order.
    const lead = body.querySelector(':scope > p');
    const hero = main.querySelector('.article-hero');
    if (lead && hero && (hero.compareDocumentPosition(lead) & Node.DOCUMENT_POSITION_FOLLOWING)) {
      lead.after(hero.closest('figure') || hero);
    }

    const related = main.querySelector('.related-coverage');

    // Promote the article's own citations, keeping the original inline links.
    if (!main.querySelector('[data-story-evidence]')) {
      const evidence = document.createElement('section');
      evidence.className = 'story-evidence';
      evidence.dataset.storyEvidence = '';
      const hasSourceList = [...body.querySelectorAll('h2,h3,h4,strong')].some(node =>
        /^(?:sources?|sources? and (?:links|notes)|source documents)\s*[:.]?$/i.test(node.textContent.trim()));
      const sources = new Map();
      if (!hasSourceList) {
        for (const link of body.querySelectorAll('a[href]')) {
          const url = new URL(link.href, document.baseURI);
          const label = link.textContent.trim();
          if (url.protocol !== 'https:' || !label || /^(?:www\.)?creditunionainews\.com$/i.test(url.hostname)) continue;
          if (link.closest('aside,.article-cta,.related-coverage,[data-house-surface]')) continue;
          if (!sources.has(url.href)) sources.set(url.href, label);
        }
      }
      if (sources.size) {
        const title = document.createElement('h2');
        title.className = 'section-title';
        title.textContent = sources.size === 1 ? 'Source' : 'Sources';
        const list = document.createElement('ul');
        for (const [url, label] of sources) {
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = url;
          link.textContent = label;
          item.append(link);
          list.append(item);
        }
        evidence.append(title, list);
      }
      const correction = document.createElement('a');
      correction.href = '/corrections.html#report-a-correction';
      correction.textContent = 'Report a correction';
      evidence.append(correction);
      if (related && body.contains(related)) related.before(evidence);
      else body.after(evidence);
    }

    // Older editions used several different briefing promos in and after the body.
    for (const promo of main.querySelectorAll('.article-newsletter-cta,.article-cta,.newsletter-cta')) {
      if (promo.hasAttribute('data-reading-reminder')) continue;
      const links = [...promo.querySelectorAll('a[href]')];
      if (links.length && links.every(link => /^\/(?:newsletter|subscribe)(?:-log)?\.html$/.test(new URL(link.href).pathname))) promo.remove();
    }
    // Three archived reports have a standalone briefing link outside a promo.
    for (const link of body.querySelectorAll('p > a[href]:only-child')) {
      if (new URL(link.href).pathname !== '/newsletter.html') continue;
      const paragraph = link.parentElement;
      if (paragraph.textContent.trim() === link.textContent.trim()) paragraph.remove();
    }
    if (!main.querySelector('[data-reading-reminder]')) {
      const reminder = document.createElement('p');
      reminder.className = 'article-newsletter-cta story-return';
      reminder.dataset.readingReminder = '';
      const link = document.createElement('a');
      link.href = '/newsletter.html#reminder-title';
      link.textContent = 'Set a reading reminder';
      reminder.append(link);
      (related || main.querySelector('[data-story-evidence]')).after(reminder);
    }
  };

  addArticleNewsletterCta();

  // One shared, restrained footer placement on every public site-shell page.
  const renderHouseCampaign = () => {
    const footer = document.querySelector('footer.footer');
    if (!footer || document.querySelector('.cuai-house-campaign')) return;
    const invitation = document.createElement('aside');
    invitation.className = 'cuai-house-campaign';
    invitation.setAttribute('aria-label', 'CUAI reader value and sponsorship invitation');
    invitation.innerHTML = `
      <div class="container cuai-house-campaign-grid">
        <div data-house-surface="reader" data-house-placement="site-footer">
          <p class="eyebrow">From CreditUnionAI News</p>
          <h2>Follow CUAI on LinkedIn</h2>
          <p>Find our latest reporting on AI, lending and payments in your feed.</p>
          <a class="link" data-linkedin-placement="footer_reader" href="https://www.linkedin.com/company/creditunionai-news/" target="_blank" rel="noopener noreferrer">Follow CUAI on LinkedIn →</a>
        </div>
        <div class="cuai-house-commercial" data-house-surface="sponsor" data-house-placement="site-footer">
          <p class="eyebrow">Sponsorship invitation · CUAI house promotion</p>
          <h3>Reach a credit-union-focused audience with a clearly labeled, useful story.</h3>
          <p>Discuss a defined website sponsorship. <a data-house-link="sponsor" href="/sponsorships/">See the scope and editorial safeguards.</a></p>
          <a class="cuai-campaign-email" data-house-link="inquiry" href="mailto:info@creditunionainews.com?subject=CUAI%20sponsorship%20inquiry">info@creditunionainews.com</a>
        </div>
      </div>`;
    footer.before(invitation);
  };
  renderHouseCampaign();

  // Table Lore is an owned game, independent of reporting and paid sponsorship.
  function renderTableLore(sendEvent) {
    const home = document.body.classList.contains('page-home');
    const article = document.body.classList.contains('page-article') && !pagePath.endsWith('/article-template.html');
    if ((!home && !article) || document.querySelector('[data-table-lore]')) return;
    const anchor = document.querySelector('main > :last-child');
    if (!anchor) return;
    const placement = home ? 'homepage_card' : 'article_end_card';
    const surface = home ? 'home' : 'article';
    const href = 'https://pineview-table-lore.vercel.app/?view=host&utm_source=cuai&utm_medium=owned&utm_campaign=thanksgiving_2026&utm_content=' + placement;
    const card = document.createElement('aside');
    card.className = 'table-lore table-lore--' + surface;
    card.dataset.tableLore = placement;
    card.setAttribute('aria-labelledby', 'table-lore-question');
    card.innerHTML = `
      <div class="tl-card">
        <div class="tl-brand"><span class="tl-mark" aria-hidden="true">✳</span>Entertainment · Table Lore, a game from Pineview AI</div>
        <h2 id="table-lore-question">Who packed a toaster for a camping trip?</h2>
        <p class="tl-clue">Maya packed the tent. Grandad insisted on travelling light. Pat takes breakfast very seriously.</p>
        <div class="tl-answers" role="group" aria-labelledby="table-lore-question">
          <button type="button">Aunt Maya</button><button type="button">Grandad</button><button type="button">Uncle Pat</button>
        </div>
        <div class="tl-reveal" hidden>
          <p class="tl-story" tabindex="-1">It was Uncle Pat. He even remembered the extension cord. The nearest socket was five miles away.</p>
          <div class="tl-actions"><a class="tl-host">Make a game for my table</a><button class="tl-copy" type="button">Copy link for later</button></div>
          <p class="tl-price">First round free. Then $12 once for the whole table.</p>
          <p class="tl-feedback" role="status" aria-live="polite"></p>
          <input class="tl-manual" type="url" aria-label="Public Table Lore link to copy" readonly hidden>
        </div>
      </div>`;
    anchor.after(card);
    const host = card.querySelector('.tl-host');
    host.href = href;
    const evergreenAt = Date.parse('2026-11-30T00:00:00-05:00'); // midnight in New York
    function refreshLabel() {
      host.textContent = Date.now() < evergreenAt ? 'Make a game for my Thanksgiving table' : 'Make a game for my table';
    }
    const remaining = evergreenAt - Date.now();
    if (remaining > 0 && remaining <= 2147483647) window.setTimeout(refreshLabel, remaining);
    document.addEventListener('visibilitychange', refreshLabel);
    refreshLabel();
    const track = action => {
      // Preview deployments must never count as readers. sendEvent also excludes internal/automated traffic.
      if (!['creditunionainews.com', 'www.creditunionainews.com'].includes(window.location.hostname)) return;
      sendEvent('cuai_table_lore_' + action + '_' + surface, { campaign_id: 'thanksgiving_2026', placement, variant: 'v1' });
    };
    if (typeof IntersectionObserver === 'function') {
      let inView = false, counted = false;
      const recordView = () => {
        if (counted || !inView || document.visibilityState !== 'visible') return;
        counted = true;
        track('view');
        observer.disconnect();
        document.removeEventListener('visibilitychange', recordView);
      };
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.target === card.querySelector('.tl-card')) {
          inView = entry.isIntersecting && entry.intersectionRatio >= 0.5; recordView();
        }
      }, { threshold: [0, 0.5] });
      observer.observe(card.querySelector('.tl-card'));
      document.addEventListener('visibilitychange', recordView);
    }
    let guessed = false;
    const choices = [...card.querySelectorAll('.tl-answers button')];
    for (const choice of choices) choice.addEventListener('click', () => {
      if (guessed) return;
      guessed = true;
      track('first_guess');
      choice.classList.add('tl-chosen');
      for (const button of choices) button.disabled = true;
      refreshLabel();
      card.querySelector('.tl-reveal').hidden = false;
      card.querySelector('.tl-story').focus({ preventScroll: true });
    });
    host.addEventListener('click', () => track('host_cta'));
    const feedback = card.querySelector('.tl-feedback');
    card.querySelector('.tl-copy').addEventListener('click', async () => {
      const manual = card.querySelector('.tl-manual');
      try {
        await navigator.clipboard.writeText(href);
        manual.hidden = true;
        feedback.textContent = 'Link copied.';
        track('copy_link');
      } catch {
        feedback.textContent = 'Select and copy this link:';
        manual.value = href; manual.hidden = false; manual.focus(); manual.select();
      }
    });
  }

  // Privacy-safe publication analytics. Never include email addresses, names, or article text.
  const initPublicationAnalytics = () => {
    const sendEvent = (name, params = {}) => {
      // Private previews and known internal/automated checks are never reader demand.
      let internal = navigator.webdriver === true || window.CUAIInternalTraffic === true || ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
      try { internal ||= window.localStorage.getItem('cuai_internal_traffic') === 'true'; } catch { /* explicit and automated markers still apply */ }
      if (internal || typeof window.gtag !== 'function') return false;
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== '')
      );
      window.gtag('event', name, { ...cleanParams, measurement_version: 'publication-v2' });
      return true;
    };

    const body = document.body;
    if (['creditunionainews.com', 'www.creditunionainews.com'].includes(window.location.hostname)) {
      document.querySelectorAll('a[data-money-entry]').forEach(link => {
        const placement = () => link.dataset.moneyEntry === 'navigation'
          ? (window.matchMedia('(max-width: 1199px)').matches ? 'mobile_menu' : 'header')
          : link.dataset.moneyEntry;
        link.addEventListener('click', () => sendEvent('money_entry_click', { placement: placement() }));
        if (link.dataset.moneyEntry === 'home' && typeof IntersectionObserver === 'function') {
          const observer = new IntersectionObserver(entries => {
            if (document.visibilityState === 'visible' && entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
              if (sendEvent('money_entry_view', { placement: 'home' })) observer.disconnect();
            }
          }, { threshold: 0.5 });
          observer.observe(link);
        }
      });
    }
    // Follow intent is not a confirmed LinkedIn follow. Fixed dimensions only, no identifiers.
    const viewedFollowPlacements = new Set();
    const followPageType = document.body.classList.contains('page-home') ? 'home' :
      document.body.classList.contains('page-article') ? 'article' : 'other';
    document.querySelectorAll('[data-linkedin-placement]').forEach(link => {
      const placement = () => link.dataset.linkedinPlacement === 'navigation'
        ? (window.matchMedia('(max-width: 1199px)').matches ? 'mobile_menu' : 'header')
        : link.dataset.linkedinPlacement;
      const params = () => ({ placement: placement(), page_type: followPageType, variant: 'follow-v1' });
      link.addEventListener('click', () => sendEvent('linkedin_follow_cta_click', params()));
      if (typeof IntersectionObserver === 'function') {
        const observer = new IntersectionObserver(entries => {
          for (const entry of entries) {
            if (!entry.isIntersecting || entry.intersectionRatio < 0.5 || document.visibilityState === 'hidden') continue;
            const key = placement();
            if (!viewedFollowPlacements.has(key) && sendEvent('linkedin_follow_cta_view', params())) viewedFollowPlacements.add(key);
          }
        }, { threshold: [0.5] });
        observer.observe(link);
      }
    });

    // House promotion remains distinct from CAI ads and independent editorial.
    document.querySelectorAll('[data-house-surface]').forEach(surface => {
      const message = surface.dataset.houseSurface;
      const placement = surface.dataset.housePlacement;
      if (!['reader', 'sponsor'].includes(message) || !['home-hero', 'home-bottom', 'news-bottom', 'insights-bottom', 'sponsorship-hero', 'site-footer'].includes(placement)) return;
      const fixed = { campaign_id: 'cuai-reader-sponsor-2026-11', message_id: message, placement };
      if (typeof IntersectionObserver === 'function') {
        const observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.5)) {
            sendEvent('cuai_house_view', fixed);
            observer.disconnect();
          }
        }, { threshold: [0.5] });
        observer.observe(surface);
      }
      surface.querySelectorAll('[data-house-link]').forEach(link => {
        let clicked = false;
        link.addEventListener('click', () => {
          if (clicked) return;
          clicked = true;
          sendEvent('cuai_house_click', fixed);
        });
      });
    });
    let inquirySent = false;
    // Classify the audience selected for this email draft, including a change after arrival.
    const sponsorGroups = new Map([
      ['news', 'CUAI News'],
      ['money', 'CUAI Money'],
      ['local', 'CUAI Local'],
      ['atlanta', 'CUAI Local · Atlanta'],
      ['dfw', 'CUAI Local · Dallas–Fort Worth'],
      ['portland', 'CUAI Local · Portland'],
      ['multiple', 'CUAI Local · Multiple markets']
    ]);
    document.querySelectorAll('[data-house-link="inquiry"]').forEach(link => {
      link.addEventListener('click', () => {
        if (inquirySent) return;
        inquirySent = true;
        const location = link.closest?.('[data-house-placement]')?.dataset.housePlacement;
        const placement = location === 'site-footer' ? 'site-footer' : 'sponsorship-page';
        const params = { campaign_id: 'cuai-reader-sponsor-2026-11', placement };
        const group = sponsorGroups.get(link.dataset.sponsorAudience);
        if (group) params.content_group = 'Sponsorship inquiry · ' + group;
        sendEvent('cuai_sponsor_inquiry_intent', params);
      });
    });

    const path = window.location.pathname;
    const articleBody = document.querySelector('.article-body');
    const isArticle = Boolean(articleBody);
    const section =
      body.dataset.section ||
      (path.startsWith('/news/') ? 'news' : path.startsWith('/insight-') ? 'insights' : 'site');
    const tags = Array.from(document.querySelectorAll('.article-tags .tag'))
      .map((tag) => tag.textContent.trim())
      .filter(Boolean)
      .slice(0, 5)
      .join('|');
    const canonical = document.querySelector('link[rel="canonical"]')?.href || window.location.href;
    const title = document.querySelector('h1')?.textContent?.trim() || document.title;
    const dimensions = {
      content_section: section,
      content_title: title.slice(0, 100),
      content_path: path,
      canonical_url: canonical,
      editorial_function: body.dataset.editorialFunction || 'unclassified',
      technology: body.dataset.technology || 'unclassified',
      content_format: body.dataset.contentFormat || (isArticle ? 'article' : 'page'),
      audience: body.dataset.audience || 'all',
      maturity: body.dataset.maturity || 'unclassified',
      article_tags: tags || 'untagged'
    };

    const bannerImpressions = new Set();
    const bannerCellEventName = (kind, placement, variantId) => {
      const placementCode = placement === 'sitewide_header' ? 'hdr' : 'ctx';
      const variantCode = variantId.startsWith('v1a_') ? 'v1a' : 'v1b';
      return `cai_bn_${kind}_${placementCode}_${variantCode}`;
    };
    const recordBannerImpression = (banner) => {
      const experimentId = banner.dataset.caiBannerExperiment || 'unassigned';
      const variantId = banner.dataset.caiBannerVariant || 'unassigned';
      const placement = banner.dataset.caiBannerPlacement || 'unassigned';
      const impressionKey = `${experimentId}:${variantId}:${placement}`;
      if (bannerImpressions.has(impressionKey)) return;
      bannerImpressions.add(impressionKey);
      const impressionEvent = {
        ...dimensions,
        experiment_id: experimentId,
        variant_id: variantId,
        banner_location: placement,
        campaign: caiBannerExperiment.campaign
      };
      sendEvent(bannerCellEventName('imp', placement, variantId), impressionEvent);
      sendEvent('cai_banner_impression', impressionEvent);
    };

    const instituteBanners = Array.from(document.querySelectorAll('.institute-banner'));
    if ('IntersectionObserver' in window) {
      const bannerObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.5) return;
          recordBannerImpression(entry.target);
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.5 });
      instituteBanners.forEach((banner) => bannerObserver.observe(banner));
    }

    if (isArticle) {
      sendEvent('article_view', dimensions);

      let activeSeconds = 0;
      let engagementSent = false;
      window.setInterval(() => {
        if (document.visibilityState !== 'visible') return;
        activeSeconds += 1;
        if (!engagementSent && activeSeconds >= 30) {
          engagementSent = true;
          sendEvent('engaged_reader', { ...dimensions, engagement_seconds: 30 });
        }
      }, 1000);

      const sentDepths = new Set();
      const recordDepth = () => {
        const available = document.documentElement.scrollHeight - window.innerHeight;
        if (available <= 0) return;
        const percent = Math.round((window.scrollY / available) * 100);
        [25, 50, 75, 90].forEach((depth) => {
          if (percent >= depth && !sentDepths.has(depth)) {
            sentDepths.add(depth);
            sendEvent('scroll_depth', { ...dimensions, percent_scrolled: depth });
          }
        });
      };
      window.addEventListener('scroll', recordDepth, { passive: true });
      recordDepth();
    }

    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (!link) return;
      if (link.closest('[data-table-lore]')) return; // dedicated owned-game events, never an editorial source click
      const url = new URL(link.href, window.location.href);
      const label = (link.textContent || link.getAttribute('aria-label') || '').trim().slice(0, 80);
      const sameHost = url.hostname === window.location.hostname;
      const inArticle = Boolean(link.closest('.article-body'));
      const inRelated = Boolean(link.closest('.related-coverage'));
      const isSubscribe = url.protocol === 'mailto:' && /subscribe/i.test(url.search + label);
      if (sameHost && /\/(newsletter|subscribe)\.html$/.test(url.pathname)) {
        sendEvent('briefing_open', { ...dimensions, link_location: inArticle ? 'article' : 'site' });
      }

      if (isSubscribe) {
        sendEvent('newsletter_intent', {
          ...dimensions,
          link_location: inArticle ? 'article' : 'site',
          link_label: label
        });
      }
      const instituteBanner = link.closest('.institute-banner');
      const inInstituteBanner = Boolean(instituteBanner);
      if (inInstituteBanner && url.hostname.endsWith('cooperativeaiinstitute.com')) {
        const experimentId = instituteBanner.dataset.caiBannerExperiment || 'unassigned';
        const variantId = instituteBanner.dataset.caiBannerVariant || 'unassigned';
        const placement = instituteBanner.dataset.caiBannerPlacement || 'unassigned';
        const shouldWaitForAnalytics =
          event.button === 0 &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey &&
          !link.target;
        let navigationCompleted = false;
        const continueNavigation = () => {
          if (navigationCompleted) return;
          navigationCompleted = true;
          window.location.assign(url.href);
        };
        const bannerEvent = {
          ...dimensions,
          experiment_id: experimentId,
          variant_id: variantId,
          campaign: caiBannerExperiment.campaign,
          banner_location: placement,
          destination_path: url.pathname,
          link_label: label
        };

        if (shouldWaitForAnalytics && typeof window.gtag === 'function') {
          event.preventDefault();
          window.setTimeout(continueNavigation, 500);
        }
        sendEvent(bannerCellEventName('click', placement, variantId), bannerEvent);
        sendEvent('cai_banner_click', {
          ...bannerEvent,
          ...(shouldWaitForAnalytics
            ? { event_callback: continueNavigation, event_timeout: 400 }
            : {})
        });
      }
      if (inRelated && sameHost) {
        sendEvent('related_content_click', {
          ...dimensions,
          destination_path: url.pathname,
          link_label: label
        });
      } else if (!sameHost && url.protocol.startsWith('http') && !link.hasAttribute('data-linkedin-placement')) {
        sendEvent(inArticle ? 'source_click' : 'outbound_click', {
          ...dimensions,
          destination_host: url.hostname,
          link_label: label
        });
      }
    });

    renderTableLore(sendEvent);
  };

  // Historical articles retain the HTML verified at publication. Their response policy
  // disables the old inline config; reuse the tag already in that HTML after applying
  // the same visitor checks that protect the current article templates.
  const archivedReader = /^\/(?:news\/|insight-)/.test(pagePath);
  const directTag = archivedReader && document.querySelector('script[src="https://www.googletagmanager.com/gtag/js?id=G-RF6EFK06G5"]');
  const alreadyConfigured = directTag && window.dataLayer?.some(command => command?.[0] === 'config' && command[1] === 'G-RF6EFK06G5');
  if (directTag && !window.CUAIMeasurementConfigured && !alreadyConfigured) {
    const bootstrap = document.createElement('script');
    bootstrap.src = '/assets/measurement-bootstrap.js';
    bootstrap.dataset.existingGoogleTag = 'true';
    bootstrap.onload = initPublicationAnalytics;
    bootstrap.onerror = initPublicationAnalytics;
    document.head.appendChild(bootstrap);
  } else {
    initPublicationAnalytics();
  }

})();
