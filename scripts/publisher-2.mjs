'use strict';
// Build a static website change set. This module has no credentials or network client.
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
const origin = 'https://creditunionainews.com';
const batchPath = 'automation/publisher-2-batch.json';
const ledgerPath = 'automation/publisher-2-ledger.json';
const coveragePath = 'automation/coverage-ledger.json';
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const day = at => new Intl.DateTimeFormat('sv-SE', {timeZone:'America/New_York'}).format(new Date(at));
const dateLabel = at => new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'long',day:'numeric'}).format(new Date(at));
function checkText(value) {
  assert.ok(typeof value === 'string' && value.trim() && !value.includes('\0'), 'Missing public copy');
}
function checkedURL(value) {
  const url = new URL(value);
  assert.ok(url.protocol === 'https:' && !url.username && !url.password, 'Invalid source link');
  for (const key of [...url.searchParams.keys()]) if (/^(utm_|gclid$|fbclid$)/i.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  return url.origin + url.pathname.replace(/\/$/,'') + url.search;
}
function inject(text, marker, addition) {
  assert.equal(text.split(marker).length,2,'Missing or ambiguous insertion point '+marker);
  return text.replace(marker, () => marker + addition);
}
function checkItem(item, at) {
  assert.ok(slug.test(item.id) && slug.test(item.event) && item.id && item.event);
  assert.ok(['News','Alert'].includes(item.desk));
  assert.match(item.reviewed, /^[a-f0-9]{64}$/);
  for (const value of [item.headline,item.deck,item.audience,item.takeaway,item.beat]) checkText(value);
  assert.ok(Array.isArray(item.paragraphs) && item.paragraphs.length >= 2);
  item.paragraphs.forEach(checkText);
  assert.ok(Array.isArray(item.sources) && item.sources.length);
  for (const source of item.sources) {
    checkedURL(source.url);
    checkText(source.publisher);
    assert.match(source.date,/^\d{4}-\d\d-\d\d$/);
    assert.equal(new Date(source.date).toISOString().slice(0,10),source.date);
    assert.ok(source.date <= day(at),'Future source');
  }
  if (item.desk === 'Alert') {
    checkText(item.action);
    checkText(item.urgency);
    if (item.timing) {
      const n = item.timing;
      assert.ok(Object.keys(n).every(key=>['kind','date','checkedOn','endsAt','timeLabel','change','sourceIndex'].includes(key)),'Unknown notice field');
      assert.ok(['deadline','service'].includes(n.kind),'Invalid notice type');
      for (const key of ['timeLabel','change']) if (n[key] !== undefined) checkText(n[key]);
      for (const date of [n.date,n.checkedOn]) {
        assert.match(date,/^\d{4}-\d{2}-\d{2}$/);
        assert.equal(new Date(date).toISOString().slice(0,10),date);
      }
      const sourceIndex = n.sourceIndex ?? 0;
      assert.ok(Number.isInteger(sourceIndex) && sourceIndex >= 0 && sourceIndex < item.sources.length,'Unknown timing source');
      assert.ok(n.checkedOn <= day(at) && n.checkedOn >= item.sources[sourceIndex].date,'Invalid notice review date');
      if (n.endsAt) {
        assert.match(n.endsAt,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/);
        assert.ok(Number.isFinite(Date.parse(n.endsAt)) && n.endsAt.startsWith(n.date+'T'),'Invalid cutoff');
        checkText(n.timeLabel);
      }
    }
    return;
  }
  assert.equal(item.path,'/news/'+item.id+'.html');
  assert.ok(item.description.length>=50 && item.description.length<=160);
  assert.ok(item.headline.length>=25 && item.headline.length<=110);
  assert.ok(Array.isArray(item.topics) && item.topics.length);
  item.topics.forEach(checkText);
  assert.ok(new Set(item.related.map(x=>x.path)).size>=2);
  for (const link of item.related) {
    assert.match(link.path,/^\/(?:news\/|insight-)[a-z0-9-]+\.html$/);
    assert.notEqual(link.path,item.path);
    checkText(link.anchor);
  }
  for (const key of ['data-section','data-editorial-function','data-technology','data-content-format','data-audience','data-maturity']) {
    assert.match(item.attributes[key] || '',slug);
  }
  assert.equal(item.attributes['data-section'],'news');
  if (item.image) {
    assert.match(item.image.sha256,/^[a-f0-9]{64}$/);
    for (const name of ['alt','credit','caption']) checkText(item.image[name]);
  }
}
function imagePath(item) {
  return item.image ? '/assets/'+item.id+'-'+item.image.sha256.slice(0,16)+'.webp' : '/assets/download.png';
}
// Both public entry points use one ordered edition. Corrections keep their place
// and original date. A refill extends that date instead of replacing its lead.
function frontStory(story, kind) {
  const lead = kind === 'lead';
  const heading = lead ? 'h1' : 'h2';
  const title = lead ? ' class="page-title" id="edition-heading"' :
    ' class="'+(kind==='card' ? 'section-title card-title' : 'section-title')+'"';
  const image = story.visual ? '<img class="edition-art" width="1200" height="630" '+
    (lead ? 'fetchpriority="high"' : 'loading="lazy"')+' decoding="async" src="'+
    esc(story.visual.src)+'" alt="'+esc(story.visual.alt)+'">' : '';
  return '<article class="edition-'+kind+'" data-edition-target="read-'+esc(story.id)+'">'+image+
    '<div class="edition-copy"><p class="edition-beat">'+esc(story.beat)+'</p><'+heading+title+'>'+
    '<a href="'+esc(story.path)+'">'+esc(story.headline)+'</a></'+heading+'>'+
    '<p class="edition-deck">'+esc(story.deck)+'</p></div></article>';
}

function fullStory(story, read) {
  // Reuse exactly the published copy, including notices, source dates, artwork credits and related links.
  const html = read(story.path.slice(1));
  assert.equal(digest(html),story.pageHash,'Edition reader differs from canonical '+story.path);
  const article = html.match(/<article class="article-shell"[^>]*>([^]*?)<\/article>/)?.[1];
  assert.ok(article,'Missing canonical article '+story.path);
  const start = article.indexOf('</header>');
  const end = article.indexOf('<p class="article-newsletter-cta');
  assert.ok(start >= 0 && end > start,'Missing canonical reading region '+story.path);
  const body = article.slice(start + '</header>'.length,end)
    .replaceAll('related-heading','related-'+story.id)
    .replaceAll('<h2','<h3').replaceAll('</h2>','</h3>')
    .replaceAll('<img class="article-hero"','<img loading="lazy" decoding="async" class="article-hero"');
  return '<article class="edition-full" id="read-'+esc(story.id)+'" tabindex="-1" data-revision="'+story.revision+'">'+
    '<a class="edition-back" href="#daily-edition">Back to the edition</a><header><p class="edition-beat">'+
    esc(story.beat)+'</p><h2 class="section-title">'+esc(story.headline)+'</h2><p>By CreditUnionAI News Staff · <time datetime="'+
    esc(story.original)+'">'+dateLabel(story.original)+'</time></p></header>'+body+
    '<p><a class="edition-canonical" href="'+esc(story.path)+'">Open published article</a></p></article>';
}

export function renderEdition(rows, date, read) {
  assert.ok(rows.length && new Set(rows.map(s=>s.path)).size===rows.length);
  const support = rows.slice(1,3);
  const cards = rows.slice(3);
  return '<section id="daily-edition" class="cuai-edition" aria-labelledby="edition-heading">'+
    '<div class="edition-date"><time datetime="'+date+'">'+
    new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',dateStyle:'full'}).format(new Date(date+'T12:00:00Z'))+
    '</time><span>'+rows.length+' News '+(rows.length===1?'story':'stories')+'</span></div>'+
    '<div class="edition-upper">'+frontStory(rows[0],'lead')+
    (support.length?'<div class="edition-side">'+support.map(s=>frontStory(s,'support')).join('')+'</div>':'')+'</div>'+
    (cards.length?'<h2 class="edition-section-heading section-title">More in this edition</h2><div class="edition-grid">'+
      cards.map(s=>frontStory(s,'card')).join('')+'</div>':'')+'</section>'+
    '<details class="edition-reader" id="complete-edition"><summary>Read the complete edition</summary>'+
    rows.map(s=>fullStory(s,read)).join('')+'</details><script defer src="/assets/publisher-2-reader.js"></script>';
}

// Keep the homepage AI beat current using the same published News records and dates as the archive.
const reportsOnAI = title => /\b(?:AI|artificial intelligence|machine learning)\b/i.test(title || '');
function refreshAIBeat(home, stories, records) {
  const region = /<!-- ai-beat:start -->[^]*?<!-- ai-beat:end -->/;
  if (!region.test(home)) return home;
  const byPath = new Map(records.map(record => [record.path, record]));
  const rows = stories.filter(story => story.section === 'news' && /^\/news\/[a-z0-9-]+\.html$/.test(story.url)
    && /^\d{4}-\d{2}-\d{2}$/.test(story.publishedAt) && reportsOnAI(story.title));
  rows.sort((left, right) => right.publishedAt.localeCompare(left.publishedAt));
  if (!rows.length) return home;
  const seen = new Set();
  const unique = [];
  for (const row of rows) {
    if (seen.has(row.url)) continue;
    seen.add(row.url);
    unique.push(row);
    if (unique.length === 2) break;
  }
  const cards = unique.map(story => {
    const current = byPath.get(story.url);
    const date = '<time datetime="'+story.publishedAt+'">'+dateLabel(story.publishedAt+'T12:00:00Z')+'</time>';
    return '<article><p>'+date+'</p><h3><a href="'+esc(story.url)+'">'+esc(story.title)+'</a></h3>'+
      (current?.deck ? '<p>'+esc(current.deck)+'</p>' : '')+'</article>';
  });
  return home.replace(region, () => '<!-- ai-beat:start --><div class="tracking-grid">'+cards.join('')+'</div><!-- ai-beat:end -->');
}

function card(item, original) {
  const image = item.image ? '<div class="card-image"><img loading="lazy" decoding="async" src="'+imagePath(item)+'" alt="'+esc(item.image.alt)+'"></div>' : '';
  const topics = [item.attributes['data-editorial-function']];
  if (item.topics.some(topic => /\b(?:AI|artificial intelligence|machine learning)\b/i.test(topic))) topics.push('artificial-intelligence');
  return '<article class="card" data-publisher-story="'+item.id+'" data-archive-topics="'+esc(topics.join(' '))+'" data-tags="reporting '+esc(item.attributes['data-editorial-function'])+'">'+image+
    '<span class="label-tag label-reporting">Reporting</span><div class="meta"><span class="tag">'+esc(item.beat)+'</span></div>'+
    '<time class="story-date" datetime="'+day(original)+'">'+dateLabel(original)+'</time>'+
    '<h3 class="card-title"><a href="'+esc(item.path)+'">'+esc(item.headline)+'</a></h3><p>'+esc(item.deck)+'</p></article>';
}
function page(item, record, read) {
  const url = origin+item.path;
  const imageUrl = origin+imagePath(item);
  const published = record.original;
  const modified = record.modified;
  const schema = {'@context':'https://schema.org','@type':'NewsArticle',headline:item.headline,description:item.description,
    image:imageUrl,datePublished:published,dateModified:modified,
    author:{'@type':'Organization',name:'CreditUnionAI News Staff',url:origin+'/about.html'},
    publisher:{'@type':'Organization',name:'CreditUnionAI News',logo:{'@type':'ImageObject',url:origin+'/assets/download.png'}},
    mainEntityOfPage:{'@type':'WebPage','@id':url},articleSection:'News',keywords:item.topics};
  const metadata = {'og:title':item.headline,'og:description':item.description,'og:type':'article','og:url':url,'og:image':imageUrl,
    'twitter:card':'summary_large_image','twitter:title':item.headline,'twitter:description':item.description,'twitter:image':imageUrl,
    'article:published_time':published,'article:modified_time':modified,'article:section':'News'};
  const meta = Object.entries(metadata).map(([name,value])=>'<meta '+(name.startsWith('twitter:')?'name':'property')+'="'+name+'" content="'+esc(value)+'">').join('\n');
  const attrs = Object.entries(item.attributes).map(([key,value])=>{
    assert.match(key,/^data-[a-z-]+$/);
    return key+'="'+esc(value)+'"';
  }).join(' ');
  const sources = item.sources.map(s=>'<li><a href="'+esc(s.url)+'">'+esc(s.publisher)+'</a> · <time datetime="'+s.date+'">'+s.date+'</time></li>').join('');
  const notices = record.corrections.map(c=>'<aside class="correction-notice"><strong>Correction · '+esc(dateLabel(c.at))+'</strong><p>'+esc(c.notice)+'</p></aside>').join('');
  const related = item.related.map(link=>'<li><a href="'+link.path+'">'+esc(link.anchor)+'</a></li>').join('');
  const picture = item.image ? '<figure><img class="article-hero" src="'+imagePath(item)+'" alt="'+esc(item.image.alt)+'"><figcaption>'+esc(item.image.caption)+' · '+esc(item.image.credit)+'</figcaption></figure>' : '';
  return [
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    '<title>'+esc(item.headline)+'</title><meta name="description" content="'+esc(item.description)+'"><link rel="canonical" href="'+url+'">',
    meta,'<script type="application/ld+json">'+JSON.stringify(schema).replaceAll('<','\\u003c')+'</script>',
    '<link rel="stylesheet" href="/assets/styles.css"><link rel="stylesheet" href="/assets/publisher-2.css"><script src="/assets/measurement-bootstrap.js"></script></head>',
    '<body '+attrs+'><a class="skip-link" href="#main-content">Skip to content</a>',read('templates/site/header.html').trim(),
    '<main id="main-content" tabindex="-1"><section class="section"><div class="container"><article class="article-shell" data-story-id="'+item.id+'" data-revision="'+record.revision+'">',
    '<header class="article-header"><a class="link" href="/news.html">← Back to News</a><p class="tag">'+esc(item.beat)+'</p>',
    '<h1 class="page-title">'+esc(item.headline)+'</h1><time class="article-date" datetime="'+day(published)+'">'+dateLabel(published)+'</time>',
    '<p class="article-byline">By CreditUnionAI News Staff</p></header>',notices,'<p class="article-summary">'+esc(item.deck)+'</p>',
    '<div class="article-body">','<p>'+esc(item.paragraphs[0])+'</p>',picture,...item.paragraphs.slice(1).map(p=>'<p>'+esc(p)+'</p>'),
    '<aside><strong>For '+esc(item.audience)+'</strong><p>'+esc(item.takeaway)+'</p></aside>',
    '<h2 class="section-title">Sources</h2><ul>'+sources+'</ul></div>',
    '<section class="story-evidence" data-story-evidence><a href="/corrections.html#report-a-correction">Report a correction</a></section>',
    '<section class="related-coverage" aria-labelledby="related-heading"><h2 id="related-heading" class="section-title">Related coverage</h2><ul>'+related+'</ul></section>',
    '<p class="article-newsletter-cta story-return" data-reading-reminder><a href="/newsletter.html#reminder-title">Set a reading reminder</a></p>',
    '</article></div></section></main>',read('templates/site/footer.html').trim(),'<script src="/assets/app.js"></script></body></html>',''
  ].join('\n');
}
function alertLine(item,record) {
  const source = item.sources[0];
  const notices = record.corrections.map(c=>'Correction '+dateLabel(c.at)+'. '+c.notice).join(' ');
  const row = {slug:item.id,label:esc(item.beat),headline:esc(item.headline),
    summary:esc([item.deck,...item.paragraphs,notices].filter(Boolean).join(' ')),
    impact:esc([item.audience,item.action,item.urgency].join(' · ')),
    sourceName:esc(source.publisher),sourceUrl:esc(source.url),date:source.date,
    publishedAt:record.original,publicationEvidence:origin+record.path};
  if (item.timing) {
    const {kind,date,checkedOn,endsAt,timeLabel,change,sourceIndex} = item.timing;
    row.notice = {kind,date,checkedOn,audience:esc(item.audience),action:esc(item.action)};
    if (endsAt) row.notice.endsAt=endsAt;
    if (timeLabel) row.notice.timeLabel=esc(timeLabel);
    if (change) row.notice.change=esc(change);
    if (sourceIndex > 0) row.notice.evidenceUrl=esc(item.sources[sourceIndex].url);
  }
  return '    '+JSON.stringify(row)+',';
}
function compile(batch, read) {
  assert.match(batch.base,/^[0-9a-f]{40}$/);
  assert.match(batch.at,/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/);
  assert.equal(day(batch.at),batch.edition);
  assert.ok(Array.isArray(batch.items) && batch.items.length);
  const files = {};
  assert.ok(batch.items.every(item=>item.desk===batch.items[0].desk),"Release Alerts separately");
  const ledger = JSON.parse(read(ledgerPath));
  assert.equal(ledger.writer,'publisher-2');
  const coverage = batch.items[0].desk==='News' ? JSON.parse(read(coveragePath)) : {articles:[]};
  const known = new Set(coverage.articles.map(a=>a.sourceUrl).filter(u=>/^https:\/\//.test(u)).map(checkedURL));
  const events = new Set(coverage.articles.flatMap(a=>[a.eventKey,a.id]).filter(Boolean));
  const seen = new Set();
  const news = [];
  for (const item of batch.items) {
    checkItem(item,batch.at);
    assert.ok(!seen.has(item.id),'Repeated story');
    seen.add(item.id);
    const old = ledger.stories.find(s=>s.id===item.id);
    const route = item.desk==='News'?item.path:'/alerts/#'+item.id;
    const primary = checkedURL(item.sources[0].url);
    if (old) {
      assert.equal(old.desk,item.desk);
      assert.equal(old.revision,item.parent,'Stale correction');
      assert.equal(route,old.path);
      assert.equal(old.event,item.event);
      assert.equal(old.source,primary);
      assert.ok(Date.parse(batch.at)>Date.parse(old.modified));
      if(item.artworkOnly===true){
        assert.ok(item.desk==='News' && item.image && !item.notice,'Artwork requires a News image');
        assert.equal(item.reviewed,old.reviewed,'Artwork cannot change reviewed copy');
        assert.notEqual(imagePath(item),old.visual?.src,'Artwork already applied');
      }else{
        assert.notEqual(old.reviewed,item.reviewed);
        checkText(item.notice);
      }
    } else {
      assert.ok(!item.artworkOnly && !item.parent && !item.notice && !events.has(item.event) && !events.has(item.id),'Existing development');
      assert.ok(!known.has(primary) && !ledger.stories.some(x=>x.source===primary || x.event===item.event || x.path===route),'Source or identity already recorded');
      if(item.desk==='Alert' && ledger.stories.filter(s=>s.desk==='Alert' && day(s.original)===batch.edition).length>=6){
        assert.equal(item.exception?.trigger,item.urgency);
        assert.ok(item.sources.some(s=>s.url===item.exception?.source));
        checkText(item.exception.reason);
      }
    }
    const record = {id:item.id,desk:item.desk,event:item.event,path:route,source:primary,headline:item.headline,
      original:old?.original || batch.at,modified:batch.at,revision:(old?.revision || 0)+1,reviewed:item.reviewed,
      corrections:old && !item.artworkOnly ? [...old.corrections,{at:batch.at,notice:item.notice}] : (old?.corrections ?? [])};
    if(old) ledger.stories[ledger.stories.indexOf(old)] = record;
    else ledger.stories.push(record);
    if(item.desk==='Alert'){
      const app = files['assets/app.js'] || read('assets/app.js');
      const line = alertLine(item,record);
      if(old){
        assert.ok(app.includes(old.alertLine),'Alert changed under correction');
        files['assets/app.js'] = app.replace(old.alertLine,()=>line);
      }else{
        assert.ok(!app.includes('"'+item.id+'"') && !app.includes("'"+item.id+"'") && !app.includes(primary),'Alert already in archive');
        files['assets/app.js'] = inject(app,'  const alertsData = [','\n'+line);
      }
      record.alertLine=line;
      continue;
    }
    if(old) assert.equal(digest(read(route.slice(1))),old.pageHash,'Existing article changed under correction');
    const markup = page(item,record,read);
    if(item.artworkOnly){
      // Compare with the deployed article at its original timestamps and revision.
      // Only the figure and the three specific image metadata fields may differ.
      function withoutArtwork(html){
        return html.replace(/^<figure><img class="article-hero" [^\n]*?<\/figure>$/m,'')
          .replace(/(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(">)/g,'$1$2')
          .replace(/("image":")[^"]*(","datePublished":)/,'$1$2');
      }
      assert.equal(digest(withoutArtwork(page(item,old,read))),digest(withoutArtwork(read(route.slice(1)))),
        'Artwork would change the published article');
    }
    record.pageHash=digest(markup);
    record.card=card(item,record.original);
    record.deck=item.deck;
    record.beat=item.beat;
    if(item.image)record.visual={src:imagePath(item),alt:item.image.alt,caption:item.image.caption};
    files[route.slice(1)] = markup;
    news.push({item,record,old});
  }
  if(news.length){
    const additions = news.filter(x=>!x.old);
    for (const [name,marker] of [['index.html','<div class="grid cards-3 home-news-grid">'],['news.html','<div class="grid cards-3">']]) {
      let text = read(name);
      for (const {old,record} of news.filter(x=>x.old)){
        assert.equal(text.split(old.card).length,2,'Missing prior listing');
        text=text.replace(old.card,()=>record.card);
      }
      if(additions.length) text=inject(text,marker,'\n'+additions.map(x=>x.record.card).join('\n'));
      {
        const rows=ledger.stories.filter(s=>s.desk==='News');
        const latest=rows.map(s=>day(s.original)).sort().pop();
        const toc=renderEdition(rows.filter(s=>day(s.original)===latest),latest,file=>files[file] ?? read(file));
        const region=/<!-- edition:start -->[^]*?<!-- edition:end -->/g;
        assert.equal(text.match(region)?.length,1,'Missing daily edition list');
        text=text.replace(region,()=>'<!-- edition:start -->'+toc+'<!-- edition:end -->');
      }
      if(text!==read(name)) files[name]=text;
    }
    const rows=additions.map(({item,record})=>({id:item.id,eventKey:item.event,section:'news',title:item.headline,url:item.path,
      publishedAt:day(record.original),sourceUrl:item.sources[0].url,sourcePublishedAt:item.sources[0].date,beat:item.beat,
      functions:[item.attributes['data-editorial-function']],technologies:[item.attributes['data-technology']],
      format:item.attributes['data-content-format'],audience:item.attributes['data-audience'],maturity:item.attributes['data-maturity'],
      internalLinkTargets:item.related.map(x=>x.path)}));
    for(const {old,record} of news.filter(x=>x.old)){
      const row=coverage.articles.find(a=>a.id===record.id);
      assert.ok(row && row.url===record.path);
      row.title=record.headline;
    }
    coverage.articles.unshift(...rows);
    if (files['index.html'] && news.some(({record,old})=>reportsOnAI(record.headline)||reportsOnAI(old?.headline))) {
      files['index.html']=refreshAIBeat(files['index.html'],coverage.articles,ledger.stories);
    }
    files[coveragePath]=json(coverage);
    let general=read('sitemap.xml');
    let map=read('news-sitemap.xml');
    const text=read('sitemap.txt');
    for (const {item,old,record} of news){
      const loc='<loc>'+origin+item.path+'</loc>';
      if(!old) assert.ok(!general.includes(loc) && !text.includes(origin+item.path+'\n'),'Canonical already published');
      general=general.replace(/<url>[^]*?<\/url>/g,row=>row.includes(loc)?'':row);
      map=map.replace(/<url>[^]*?<\/url>/g,row=>row.includes(loc)?'':row);
    }
    const fresh=map.replace(/<url>[^]*?<\/url>/g,row=>{
      const stamp=row.match(/<news:publication_date>([^<]+)</)?.[1];
      return stamp && Date.parse(batch.at)-Date.parse(stamp)>=48*3600000?'':row;
    });
    const insertRows=(xml,entries)=>xml.replace(/<urlset[^>]*>/,tag=>tag+'\n'+entries.join('\n'));
    files['sitemap.xml']=insertRows(general,news.map(({item})=>'  <url><loc>'+origin+item.path+'</loc><lastmod>'+batch.edition+'</lastmod></url>'));
    files['news-sitemap.xml']=insertRows(fresh,news.filter(x=>Date.parse(batch.at)-Date.parse(x.record.original)<48*3600000).map(({item,record})=>
      '  <url><loc>'+origin+item.path+'</loc><news:news><news:publication><news:name>CreditUnionAI News</news:name><news:language>en</news:language></news:publication><news:publication_date>'+record.original+'</news:publication_date><news:title>'+esc(item.headline)+'</news:title></news:news></url>'));
    if(additions.length)files['sitemap.txt']=additions.map(x=>origin+x.item.path+'\n').join('')+text;
  }
  files[ledgerPath]=json(ledger);
  files[batchPath]=json(batch);
  for(const name of Object.keys(files)) if(name !== batchPath && !name.startsWith('news/') && read(name)===files[name]) delete files[name];
  return files;
}
export {compile,digest,imagePath,ledgerPath,batchPath};
