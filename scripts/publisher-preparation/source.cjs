'use strict';
const fs = require('node:fs');
const path = require('node:path');
const registryPath = path.resolve(__dirname, '../../automation/source-registry.json');

function permitted(url, domains) {
  return url.protocol === 'https:' && !url.username && !url.password && (!url.port || url.port === '443')
    && domains.some(domain => url.hostname === domain || url.hostname.endsWith('.' + domain));
}

async function sourceReview(lead, { request = fetch, domains } = {}) {
  const base = { id:lead.candidateId, eventKey:lead.eventKey, inventoryDate:lead.sourcePublishedAt,
    frozenSource:lead.sourceUrl, sources:[lead.sourceUrl] };
  try {
    if (!domains) domains = JSON.parse(fs.readFileSync(registryPath, 'utf8')).beats.flatMap(beat => beat.domains || []);
    let url = new URL(lead.sourceUrl);
    const signal = AbortSignal.timeout(12000);
    for (let redirects=0; redirects<=3; redirects++) {
      if (!permitted(url, domains)) throw Error('use the publisher browser for this source host');
      const response = await request(url, { redirect:'manual', signal, headers:{ Accept:'text/html, application/xhtml+xml' } });
      if ([301,302,303,307,308].includes(response.status)) {
        await response.body?.cancel();
        const location = response.headers.get('location');
        if (!location) throw Error('redirect has no destination');
        url = new URL(location, url);
        continue;
      }
      if (!response.ok || !/html/i.test(response.headers.get('content-type') || '')) {
        await response.body?.cancel();
        throw Error('source requires a publisher read (HTTP ' + response.status + ')');
      }
      const reader = response.body.getReader();
      const chunks = [];
      let length = 0;
      try {
        while (length < 192 * 1024) {
          const item = await reader.read();
          if (item.done) break;
          const bytes = item.value.subarray(0, 192 * 1024 - length);
          chunks.push(Buffer.from(bytes)); length += bytes.length;
        }
      } finally { await reader.cancel(); }
      const html = Buffer.concat(chunks).toString('utf8');
      const title = (html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '')
        .replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,180);
      if (!title || /access denied|just a moment|checking your browser|verify you are human/i.test(title)) throw Error('source requires a publisher browser read');
      return {...base, decision:'needs-editorial-review', observedUrl:url.href, sourceTitle:title,
        summary:'Primary page retrieved. Check its date, event, attribution and reader significance before any admission.'};
    }
    throw Error('redirect limit');
  } catch (err) {
    return {...base, decision:'needs-source-read', summary:String(err.message).slice(0,220)};
  }
}
module.exports = { sourceReview };
