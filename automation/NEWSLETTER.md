# Weekly briefing automation

Every Friday, the standard newsroom run creates a CreditUnionAI Weekly Briefing web edition after the week's eligible content is complete.

1. Read `automation/newsletter-rules.json`, the coverage ledger, recent News, Insights and Alerts, and `automation/newsletter-state.json`.
2. Select one lead story, three to five additional stories and two to four important alerts. Cover at least three credit-union functions and two technologies.
3. Synthesize the week; do not paste article summaries together.
4. Publish from `templates/newsletter-edition.html` at `/newsletter/YYYY-MM-DD.html`.
5. Update `sitemap.xml`, `sitemap.txt` and `automation/newsletter-state.json`.
6. Validate links, dates, sources, selection variety and HTML.
7. Publish the web edition even when no email provider is connected. Never say it was emailed or delivered unless the provider confirms it.

The reader-facing `/newsletter.html` page directs visitors to CUAI News and CUAI Money and offers a link-only reminder. Weekly edition updates leave that page with its existing reading and reminder controls.
