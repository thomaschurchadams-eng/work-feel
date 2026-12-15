// Keep curated coverage usable offline. Supplement it with newer published News.
(() => {
  const rules = {
    payments: /\b(ach|fednow|nacha|(?:digital|instant|consumer|retail|cross.border|real.time|card|mobile|faster|business) payments?|payment (?:networks?|rails?|systems?|processing|fraud|disputes?|providers?|services?|operations)|stablecoins?|interbank settlement|digital wallets?|card networks?|wire transfers?)\b/i,
    'core-digital-banking': /\b(core (banking|conversion|platform|processor)|digital (banking|onboarding)|mobile banking|online banking|account opening)\b/i,
    'vendors-partners': /\b(vendors?|third.party risk|fintech partnerships?|selects? .{1,50} (for|to)|technology providers?)\b/i,
    'lending-ai': /\b(underwrit\w+|origination|loan decision\w*|credit scoring|automated .{0,30}loans?|hardship repayments?|collections automation)\b/i,
    'fraud-security-ai': /\b(fraud\w*|scams?|identity theft|cybersecurity|phishing|ransomware|authentication|account takeover)\b/i,
    'operations-ai': /\b(workflows?|automation|automated processing|document processing|case management|ai.assisted)\b/i,
    'compliance-governance': /\b(compliance|regulatory|regulation [a-z]|enforcement action|supervisory|governance|rulemaking|final rule|suspicious activity reports?)\b/i,
    'member-experience-ai': /\b(member (experience|service|outreach|engagement)|personalization|virtual assistants?|chatbots?|contact cent(?:er|re)s?|digital onboarding|video tellers?)\b/i,
    'ai-agents-automation': /\b(agentic|ai agents?|digital workers?|automation|ai workflows?|automated workflows?)\b/i,
    'ai-fraud-identity': /\b(identity (verification|checks?|proofing)|biometrics?|authentication|deepfakes?|fraud (signals?|detection)|synthetic identit\w+)\b/i,
    'generative-ai': /\b(generative ai|genai|chatgpt|copilot|llms?|language models?|ai.assisted drafting|ai.generated|claude|gpt-\d)\b/i,
    'ai-governance-risk': s => /\b(ai|artificial intelligence|models?)\b/i.test(s) && /\b(oversight|risk|governance|dependencies|controls?|audit|policy|guidance|validation)\b/i.test(s),
    'ai-personalization-service': /\b(personali[sz]ation|virtual assistants?|chatbots?|conversational ai|ai (interpretation|translation|assistants?|voice)|personalized offers?)\b/i
  };
  const id = document.currentScript.dataset.topic;
  const match = rules[id];
  const grid = document.querySelector('main .card-grid');
  if (!match || !grid) return;

  async function refresh() {
    const response = await fetch('/news.html', {cache: 'no-cache'});
    if (!response.ok) return;
    // Template contents stay inert, including archive thumbnails and scripts.
    const archive = document.createElement('template');
    archive.innerHTML = await response.text();
    const cards = [...grid.querySelectorAll('article.card')];
    const seen = new Set(cards.map(card => card.querySelector('h2 a').pathname));
    const latest = cards[0].querySelector('time').dateTime;
    const label = document.querySelector('main h1').textContent;
    const additions = [];
    for (const story of archive.content.querySelectorAll('article[data-archive-topics]')) {
      const link = story.querySelector('h3 a');
      const path = link?.getAttribute('href');
      const date = story.querySelector('time')?.dateTime;
      const summary = story.querySelector('p')?.textContent;
      if (!/^\/news\/[a-z0-9-]+\.html$/.test(path) || seen.has(path) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < latest || !summary) continue;
      const subject = link.textContent + ' ' + summary;
      if (!(typeof match === 'function' ? match(subject) : match.test(subject))) continue;
      const card = cards[0].cloneNode(true);
      card.querySelector('.label-tag').textContent = label + ' · News';
      card.querySelector('time').replaceWith(story.querySelector('time').cloneNode(true));
      const anchor = card.querySelector('h2 a');
      anchor.href = path;
      anchor.textContent = link.textContent;
      card.querySelector('p').textContent = summary;
      seen.add(path);
      additions.push({date, card});
    }
    additions.sort((a,b) => b.date.localeCompare(a.date));
    grid.prepend(...additions.slice(0,12).map(item => item.card));
  }
  refresh().catch(error => console.warn('Showing saved topic coverage', error));
})();
