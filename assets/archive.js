(() => {
  'use strict';
  const form = document.getElementById('archive-filters');
  if (!form) return;
  const grid = form.parentElement.querySelector('.grid.cards-3');
  const status = document.getElementById('archive-results');
  const nav = document.getElementById('archive-pagination');
  const fields = ['q', 'topic', 'type', 'from', 'until'];
  const size = 20;
  const fold = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cards = Array.from(grid.querySelectorAll(':scope > article'), el => {
    const date = el.querySelector('time[datetime]')?.dateTime || '';
    const tags = el.dataset.tags || '';
    const topics = (el.dataset.archiveTopics || '').split(' ').filter(Boolean);
    const type = el.dataset.articleType || (el.querySelector('.label-analysis') ? 'analysis' : 'reporting');
    return { el, date, type, topics, text: fold([el.textContent, tags.replaceAll('-', ' '), topics.join(' ').replaceAll('-', ' ')].join(' ')) };
  });
  const topicNames = {
    'member-service':'Member service', 'finance-treasury':'Finance and treasury', 'risk-compliance':'Risk and compliance',
    'lending-collections':'Lending and collections', 'vendor-management':'Vendor management', 'board-strategy':'Board strategy',
    'operations':'Operations', 'payments-deposits':'Payments and deposits', 'it-data-cybersecurity':'IT, data and cybersecurity',
    'hr-training':'HR and training', 'marketing-growth':'Marketing and growth', 'artificial-intelligence':'Artificial intelligence',
    'internal-audit-model-risk':'Internal audit and model risk', 'product-digital':'Digital products'
  };
  const topics = [...new Set(cards.flatMap(c => c.topics))].map(key => [key, topicNames[key] || key.replaceAll('-', ' ').replace(/^./, s => s.toUpperCase())]);
  for (const [key, label] of topics.sort((a, b) => a[1].localeCompare(b[1]))) form.elements.topic.add(new Option(label, key));
  function pageLink(url, number) {
    const dest = new URL(url);
    if (number === 1) dest.searchParams.delete('page');
    else dest.searchParams.set('page', number);
    dest.hash = 'archive-results';
    return dest;
  }
  function render() {
    const url = new URL(location.href);
    for (const key of fields) {
      const field = form.elements.namedItem(key);
      if (field) field.value = url.searchParams.get(key) || '';
    }
    const terms = fold(form.elements.q.value).trim().split(/\s+/).filter(Boolean);
    const {topic, from, until} = form.elements;
    const type = form.elements.namedItem('type')?.value;
    const matches = cards.filter(c => {
      if (type && c.type !== type || topic.value && !c.topics.includes(topic.value)) return false;
      if (from.value || until.value) {
        if (!c.date) return false;
        // Month-only dates can answer a range only when the whole month fits.
        const start = c.date.length === 7 ? c.date + '-01' : c.date.slice(0, 10);
        const end = c.date.length === 7 ? new Date(Date.UTC(Number(c.date.slice(0, 4)), Number(c.date.slice(5)), 0)).toISOString().slice(0, 10) : start;
        if (from.value && start < from.value || until.value && end > until.value) return false;
      }
      return terms.every(word => c.text.includes(word));
    });
    const total = matches.length;
    const pages = Math.max(1, Math.ceil(total / size));
    const target = url.hash ? document.getElementById(url.hash.slice(1)) : null;
    const anchor = target ? matches.findIndex(c => c.el === target || c.el.contains(target)) : -1;
    const requested = anchor >= 0 ? Math.floor(anchor / size) + 1 : Number(url.searchParams.get('page'));
    const page = Math.min(pages, Math.max(1, Number.isSafeInteger(requested) ? requested : 1));
    const offset = (page - 1) * size;
    const visible = new Set(matches.slice(offset, offset + size));
    for (const c of cards) c.el.hidden = !visible.has(c);
    status.textContent = total ? 'Showing ' + (offset + 1) + '–' + Math.min(offset + size, total) + ' of ' + total + (total === 1 ? ' story' : ' stories') : 'No matching stories. Try another search or clear the filters.';
    nav.replaceChildren();
    for (const [n, label] of [[page - 1, 'Previous page'], [page + 1, 'Next page']]) {
      if (n < 1 || n > pages) continue;
      const a = document.createElement('a');
      a.href = pageLink(url, n).href;
      a.textContent = label;
      a.rel = n < page ? 'prev' : 'next';
      nav.append(a);
    }
    nav.hidden = !nav.childElementCount;
    form.hidden = false;
    status.hidden = false;
  }
  function navigate(url) {
    if (url.href !== location.href) history.pushState(null, '', url);
    render();
    status.focus();
    status.scrollIntoView({block: 'start'});
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const url = new URL(location.href);
    if (form.elements.from.value && form.elements.until.value && form.elements.from.value > form.elements.until.value) {
      form.elements.until.setCustomValidity('Choose an end date on or after the start date.');
      form.elements.until.reportValidity();
      return;
    }
    for (const key of fields) {
      const value = form.elements.namedItem(key)?.value.trim();
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    navigate(pageLink(url, 1));
  });
  form.addEventListener('input', () => form.elements.until.setCustomValidity(''));
  document.getElementById('archive-clear').addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    form.elements.until.setCustomValidity('');
    const url = new URL(location.href);
    for (const key of fields) url.searchParams.delete(key);
    navigate(pageLink(url, 1));
  });
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(new URL(link.href));
  });
  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', render);
  render();
})();
