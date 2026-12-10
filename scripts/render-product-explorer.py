#!/usr/bin/env python3
"""Render a private, offline screening view from a pinned derived catalogue.

No network, model calls, publication or mutation of source records. The sample
is evidence to inspect, not an audited adoption dataset or a commercial offer.
"""
import argparse
import hashlib
import html
import json
import os
from pathlib import Path
import tempfile
from urllib.parse import urlsplit

STAGES = ('announcement', 'selection', 'demonstration', 'pilot', 'deployment',
          'measured-outcome', 'context-only', 'unknown')


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def esc(value):
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False)
    return html.escape(str(value if value is not None else 'Unknown'), quote=True)


def safe_url(value):
    if not isinstance(value, str):
        return None
    try:
        p = urlsplit(value)
        if p.scheme not in ('https', 'http') or not p.hostname or p.username or p.password:
            return None
        if any(ord(c) < 32 for c in value):
            return None
        return value
    except ValueError:
        return None


def admit_sample(sample_raw, manifest_raw, expected_manifest_sha):
    if len(expected_manifest_sha or '') != 64 or digest(manifest_raw) != expected_manifest_sha:
        raise ValueError('Manifest does not match the admitted SHA-256')
    manifest = json.loads(manifest_raw)
    if manifest.get('sample', {}).get('sha256') != digest(sample_raw):
        raise ValueError('Sample bytes differ from the admitted manifest')
    sample = json.loads(sample_raw)
    if sample.get('source_binding') != manifest.get('source_binding'):
        raise ValueError('Sample and manifest source bindings differ')
    ids = [r.get('catalogue_id') for r in sample.get('records', [])]
    expected_ids = [r.get('catalogue_id') for r in manifest.get('records', [])]
    if ids != expected_ids or len(ids) != manifest.get('sample', {}).get('records'):
        raise ValueError('Sample identity inventory differs from the manifest')
    return sample


def validate(sample, catalogue_raw):
    catalogue = json.loads(catalogue_raw)
    binding = sample.get('source_binding', {})
    if binding.get('catalogue_sha256') != digest(catalogue_raw):
        raise ValueError('Catalogue bytes do not match the sample binding')
    if binding.get('source_revision') != catalogue.get('sourceRevision'):
        raise ValueError('Source revision does not match the catalogue')
    available = {r['id']: r for r in catalogue['catalogue']['records']}
    records = sample.get('records')
    if not isinstance(records, list) or not records:
        raise ValueError('A nonempty screening sample is required')
    ids = set()
    for r in records:
        cid = r.get('catalogue_id')
        if cid not in available or cid in ids:
            raise ValueError('Sample contains an unknown or repeated catalogue identity')
        ids.add(cid)
        if r.get('stage') not in STAGES:
            raise ValueError('Invalid recorded-stage label')
        if r.get('verification_status') != 'metadata-only':
            raise ValueError('This screening renderer accepts metadata-only records; source audits are separate evidence')
        if available[cid].get('heldFromPromotion') and not r.get('hold', {}).get('active'):
            raise ValueError('Sample dropped an existing attribution hold')
    return records


def link(url, label):
    url = safe_url(url)
    return ('<a href="' + esc(url) + '" rel="noopener noreferrer">' + esc(label) + '</a>') if url else esc(label)


def render(sample, catalogue_raw):
    records = validate(sample, catalogue_raw)
    cards = []
    for r in records:
        held = bool(r.get('hold', {}).get('active'))
        title = r.get('title') or r['catalogue_id']
        sources = []
        for n, entry in enumerate(r.get('source_urls_recorded', []), 1):
            url = entry.get('url') if isinstance(entry, dict) else entry
            sources.append('<li>' + link(url, url or f'Source {n} unavailable') + '</li>')
        source_list = '<ul>' + ''.join(sources) + '</ul>' if sources else '<p>No original source URL recorded in this sample.</p>'
        limitations = r.get('limitations', [])
        if isinstance(limitations, str):
            limitations = [limitations]
        basis = r.get('stage_basis', {})
        pointer = basis.get('source_pointer') or {}
        description = basis.get('short_explanation') or 'Stage is unknown until supporting evidence is checked.'
        tags = r.get('technologies', []) + r.get('functions', [])
        search = ' '.join([str(title), str(r['catalogue_id']), *map(str, tags),
                           str(r.get('stage_scope', '')), str(description),
                           str(basis.get('supporting_text_recorded', '')),
                           str(r.get('evidence_attribution', '')), *map(str, limitations)]).lower()
        status = 'Original source reviewed' if r['verification_status'] == 'original-source-reviewed' else 'Original source review pending'
        badge = '<span class="badge hold">Attribution hold</span>' if held else ''
        cards.append(f'''<article class="record" data-search="{esc(search)}" data-stage="{esc(r['stage'])}" data-verification="{esc(r['verification_status'])}" data-held="{str(held).lower()}">
<div class="eyebrow">{esc(r.get('publication', 'CUAI'))} {badge}</div>
<h2>{link(r.get('article_url'), title)}</h2>
<p class="stage">Recorded stage: <strong>{esc(r['stage'].replace('-', ' ').title())}</strong>{' — '+esc(r.get('stage_qualifier')) if r.get('stage_qualifier') else ''}</p>
<p class="status">{esc(status)} · Scope: {esc(r.get('stage_scope', 'unknown'))}</p>
<p class="status">Recorded source date: {esc(r.get('source_date_recorded'))} · CUAI publication: {esc(r.get('publication_date_recorded'))}</p>
<p>{esc(description)}</p>
<p class="tags">{esc(' · '.join(map(str, tags)))}</p>
<details><summary>Evidence and limitations</summary>
<p>{esc(r.get('evidence_attribution', 'Attribution not established'))}</p>
{source_list}<ul>{''.join('<li>'+esc(x)+'</li>' for x in limitations)}</ul>
{'<p class="hold-text">Hold: '+esc(r.get('hold', {}).get('reason'))+'</p>' if held else ''}
<p class="identity">Reference: {esc(r['catalogue_id'])}<br>Evidence path: {esc(pointer.get('repository_path'))}<br>Field: {esc(pointer.get('field'))}<br>Related evidence group: {esc(r.get('duplicate_group'))}<br>Relationship: {esc(r.get('relationship_case'))}</p>
</details></article>''')
    options = ''.join('<option value="'+s+'">'+esc(s.replace('-', ' ').title())+'</option>' for s in STAGES)
    count = len(records)
    reviewed = sum(r['verification_status'] == 'original-source-reviewed' for r in records)
    held_count = sum(bool(r.get('hold', {}).get('active')) for r in records)
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>CUAI Technology Adoption Explorer</title>
<style>
:root{{--ink:#14263a;--muted:#526273;--line:#d9e1e9;--paper:#f3f6f9;--accent:#116c61}}*{{box-sizing:border-box}}body{{margin:0;background:var(--paper);color:var(--ink);font:16px/1.55 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}}main{{max-width:1180px;margin:auto;padding:36px 24px 60px}}header{{max-width:850px}}.kicker{{color:var(--accent);font-weight:750;letter-spacing:.12em;text-transform:uppercase;font-size:12px}}h1{{font-size:clamp(30px,5vw,46px);line-height:1.13;letter-spacing:-.03em;margin:14px 0}}.intro{{font-size:18px;color:var(--muted)}}.stats{{display:flex;flex-wrap:wrap;gap:12px 28px;margin:24px 0}}.stats b{{font-size:24px}}.stats span{{display:block;color:var(--muted);font-size:13px}}.controls{{display:grid;grid-template-columns:2fr 1fr 1.3fr auto;gap:14px;align-items:end;background:white;padding:20px;border:1px solid var(--line);border-radius:12px;margin:24px 0 12px}}label{{display:block;font-size:13px;font-weight:650;margin-bottom:6px}}input,select,button{{width:100%;font:inherit;padding:10px;border:1px solid #aebbc8;border-radius:6px;background:white;color:var(--ink)}}button{{cursor:pointer;background:var(--ink);color:white;padding:11px 18px}}input:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible,summary:focus-visible{{outline:3px solid #58b8a9;outline-offset:3px}}#results{{color:var(--muted);font-size:14px;margin:12px 2px 20px}}.grid{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}}.record{{background:white;border:1px solid var(--line);border-radius:12px;padding:24px;min-width:0}}.record[hidden]{{display:none}}.eyebrow{{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}}h2{{font-size:21px;line-height:1.3;margin:12px 0}}a{{color:#125c76;text-decoration-thickness:1px;text-underline-offset:3px;overflow-wrap:anywhere}}h2 a{{color:var(--ink)}}.stage{{margin:16px 0 2px}}.status,.tags{{font-size:13px;color:var(--muted)}}.tags{{margin-top:18px}}.badge{{display:inline-block;font-size:11px;border-radius:20px;padding:3px 8px;margin-left:6px}}.hold{{background:#fff0d7;color:#754c05}}details{{border-top:1px solid var(--line);padding-top:12px;margin-top:18px}}summary{{cursor:pointer;font-weight:650;font-size:14px}}details p,details li{{font-size:13px}}details ul{{padding-left:20px}}.identity{{color:var(--muted);overflow-wrap:anywhere}}.hold-text{{font-weight:650;color:#754c05}}footer{{margin-top:30px;color:var(--muted);font-size:13px}}#empty{{padding:30px;background:white;border:1px solid var(--line);border-radius:10px}}@media(max-width:760px){{main{{padding:24px 16px}}.controls,.grid{{grid-template-columns:1fr}}.record{{padding:20px}}}}@media print{{.controls{{display:none}}.grid{{display:block}}.record{{break-inside:avoid;margin-bottom:16px}}details>*{{display:block}}}}
</style></head><body><main>
<header><div class="kicker">CUAI · Private research pilot</div><h1>Technology Adoption Explorer</h1>
<p class="intro">Find relevant developments, inspect their evidence, and distinguish announcements from demonstrated outcomes.</p>
<p>These are selected screening records from CUAI’s archive, including references to the same development. A recorded stage describes the available evidence; it does not establish current adoption or market prevalence.</p></header>
<div class="stats"><div><b>{count}</b><span>Screening records</span></div><div><b>{reviewed}</b><span>Original sources reviewed in this sample</span></div><div><b>{held_count}</b><span>Attribution holds preserved</span></div></div>
<section class="controls" aria-label="Filter screening records"><div><label for="query">Search the archive sample</label><input id="query" type="search" placeholder="Institution, vendor, topic or title"></div><div><label for="stage">Recorded stage</label><select id="stage"><option value="">All stages</option>{options}</select></div><div><label for="verified">Source review</label><select id="verified"><option value="">All records</option><option value="metadata-only">Review pending</option><option value="original-source-reviewed">Original source reviewed</option></select></div><button id="reset" type="button">Clear filters</button></section>
<p id="results" role="status" aria-live="polite">Showing {count} of {count} screening records.</p>
<p id="empty" hidden>No records match these filters. Missing evidence does not establish that a technology has not been adopted.</p>
<section class="grid" aria-label="Screening records">{''.join(cards)}</section>
<footer><p>Private evaluation sample. Commercial reuse rights are unassessed. Source-review and independent accuracy targets remain separate from this browsing prototype.</p><details><summary>Sample provenance</summary><p>Catalogue SHA-256: {esc(sample['source_binding']['catalogue_sha256'])}<br>Source revision: {esc(sample['source_binding']['source_revision'])}<br>Sample identifier: {esc(sample.get('product_id','PD-001'))}</p></details></footer>
</main><script>
'use strict';
const records=Array.from(document.querySelectorAll('.record'));
const query=document.getElementById('query'),stage=document.getElementById('stage'),verified=document.getElementById('verified');
function matches(row,q,s,v){{return (!q||row.search.includes(q))&&(!s||row.stage===s)&&(!v||row.verification===v);}}
function filterRecords(){{const q=query.value.trim().toLowerCase();let count=0;for(const r of records){{const show=matches(r.dataset,q,stage.value,verified.value);r.hidden=!show;if(show)count++;}}document.getElementById('results').textContent=`Showing ${{count}} of ${{records.length}} screening records.`;document.getElementById('empty').hidden=count!==0;}}
for(const control of [query,stage,verified]) control.addEventListener('input',filterRecords);
document.getElementById('reset').addEventListener('click',()=>{{query.value='';stage.value='';verified.value='';filterRecords();query.focus();}});
</script></body></html>'''


def write_private(output, text, inputs, expected=None):
    output = Path(output).absolute()
    repo = Path(__file__).resolve().parent.parent
    resolved = output.resolve()
    if resolved.is_relative_to(repo):
        raise ValueError('Private output must be outside the repository')
    if output.is_symlink():
        raise ValueError('Refusing symbolic-link output')
    for src in inputs:
        src = Path(src).resolve()
        if src == resolved or (output.exists() and os.path.samefile(src, output)):
            raise ValueError('Output aliases an input')
    output.parent.mkdir(parents=True, exist_ok=True)
    lock = output.with_name(output.name + '.lock')
    lockfd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    temp = None
    try:
        os.close(lockfd)
        raw = text.encode('utf-8')
        if output.exists():
            old = output.read_bytes()
            if old == raw:
                return {'status': 'unchanged', 'sha256': digest(raw)}
            if expected is None or digest(old) != expected:
                raise ValueError('Existing output needs its current expected SHA-256')
        elif expected is not None:
            raise ValueError('Expected output is missing')
        fd, temp = tempfile.mkstemp(prefix='.' + output.name + '-', dir=output.parent)
        with os.fdopen(fd, 'wb') as stream:
            stream.write(raw)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, output)
        temp = None
        return {'status': 'created-or-updated', 'sha256': digest(raw)}
    finally:
        if temp is not None:
            Path(temp).unlink(missing_ok=True)
        lock.unlink(missing_ok=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--sample', required=True)
    p.add_argument('--catalogue', required=True)
    p.add_argument('--manifest', required=True)
    p.add_argument('--expected-manifest-sha', required=True,
                   help='Previously admitted digest from the independent owner receipt; never infer it from a changed manifest')
    p.add_argument('--output', required=True)
    p.add_argument('--expected-output-sha')
    args = p.parse_args()
    sample = admit_sample(Path(args.sample).read_bytes(), Path(args.manifest).read_bytes(), args.expected_manifest_sha)
    document = render(sample, Path(args.catalogue).read_bytes())
    print(json.dumps(write_private(args.output, document, [args.sample, args.catalogue, args.manifest], args.expected_output_sha)))


if __name__ == '__main__':
    main()
