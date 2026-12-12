(() => {
  'use strict';
  const audience = document.getElementById('sponsor-audience');
  const market = document.getElementById('sponsor-market');
  const marketField = document.getElementById('sponsor-market-field');
  const note = document.getElementById('sponsor-availability');
  const controls = document.getElementById('sponsor-inquiry-fields');
  const links = Array.from(document.querySelectorAll('main a[data-house-link="inquiry"]'));
  if (!audience || !market || !marketField || !note || !controls || !links.length) return;

  const names = new Map([
    ['news', 'CUAI News'],
    ['money', 'CUAI Money'],
    ['local', 'CUAI Local']
  ]);
  const markets = new Map(Array.from(market.options, option => [option.value, option.textContent]));
  const availability = {
    news: 'Ask about current News placements for credit union and fintech professionals.',
    money: 'Register interest in reaching household money readers. We will confirm available formats and measured reach before proposing a placement.',
    local: 'Register interest in a local audience. We will confirm market availability and measured reach before proposing a placement.'
  };
  const newsSections = ['sponsorship-approach', 'sponsor-news-example', 'sponsor-news-extras']
    .map(id => document.getElementById(id));
  const pilot = document.getElementById('sponsor-pilot');
  const pilotTitle = document.getElementById('sponsor-pilot-title');
  const pilotDescription = document.getElementById('sponsor-pilot-description');
  const mediaKit = links[0].getAttribute('href');
  // Private preview hosts receive a plain path. The browser reads the referral from the fragment.
  const query = new URLSearchParams(window.location.search);
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const params = query.has('publication') ? query : fragment;
  const publication = params.get('publication');
  const requestedMarket = params.get('market');
  audience.value = names.has(publication) ? publication : 'news';
  market.value = markets.has(requestedMarket) ? requestedMarket : '';

  function update() {
    const selected = audience.value;
    const local = selected === 'local';
    marketField.hidden = !local;
    market.disabled = !local;
    const marketName = local && market.value ? markets.get(market.value) : '';
    const desk = marketName || names.get(selected);
    note.textContent = availability[selected];
    for (const section of newsSections) section.hidden = selected !== 'news';
    pilot.hidden = selected === 'news';
    if (!pilot.hidden) {
      pilotTitle.textContent = 'Ask about a pilot with ' + desk;
      pilotDescription.textContent = selected === 'money'
        ? 'Tell us which household money decision your campaign supports. We’ll check available placements and share any verified CUAI Money audience figures.'
        : 'Tell us which community you want to reach and your campaign dates. We’ll confirm local availability and share any verified audience figures for the requested market.';
    }
    let destination = mediaKit;
    if (selected !== 'news') {
      const label = names.get(selected) + (local && market.value ? ' · ' + markets.get(market.value) : '');
      const body = ['I am interested in sponsorship with ' + label + '.', '', 'Organization:', 'Campaign goal:', 'Preferred timing:'].join('\r\n');
      destination = 'mailto:info@creditunionainews.com?subject=' + encodeURIComponent(label + ' sponsorship inquiry') + '&body=' + encodeURIComponent(body);
    }
    for (const link of links) {
      link.href = destination;
      link.dataset.sponsorAudience = local ? (market.value || 'local') : selected;
      link.textContent = selected === 'news' ? 'Request a media kit by email' : 'Ask about a pilot by email';
    }
  }

  audience.addEventListener('change', update);
  market.addEventListener('change', update);
  update();
  controls.hidden = false;
})();
