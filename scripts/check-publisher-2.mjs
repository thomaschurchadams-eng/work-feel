import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {compile,digest,imagePath,batchPath} from './publisher-2.mjs';

export function checkEdition({base,head,mergeBase,files}){
  assert.equal(mergeBase,base,'Website changed. Rebuild against the latest main and rerun review.');
  const blob=(ref,file)=>execFileSync('git',['show',ref+':'+file],{maxBuffer:16*1024*1024});
  const batch=JSON.parse(blob(head,batchPath));
  assert.equal(batch.base,base,'Stale or unrelated edition base');
  assert.ok(Date.parse(batch.at)<=Date.now(),'Future issue');
  const expected=compile(batch,file=>blob(base,file).toString('utf8'));
  const names=new Set(Object.keys(expected));
  for(const item of batch.items){
    if(!item.parent && item.desk==='News'){
      assert.ok(files.some(f=>f.path===item.path.slice(1)&&f.status==='added'),'Cannot replace an existing article');
    }
    if(item.desk==='News'){
      for (const link of item.related) blob(base,link.path.slice(1));
      if(item.image){
        const image=imagePath(item).slice(1);
        const bytes=blob(head,image);
        assert.equal(digest(bytes),item.image.sha256);
        assert.equal(bytes.toString('ascii',8,12),'WEBP');
        if(files.some(f=>f.path===image && f.status==='added')) names.add(image);
      }
    }
  }
  assert.deepEqual(files.map(f=>f.path).sort(),[...names].sort(),'Unexpected or incomplete edition change set');
  for(const [file,value] of Object.entries(expected)) {
    assert.ok(blob(head,file).equals(Buffer.from(value)),'Changed edition output '+file);
  }
  for (const file of files) {
    assert.ok(execFileSync('git',['ls-tree',head,'--',file.path],{encoding:'utf8'}).startsWith('100644 blob '));
  }
  const pages=batch.items.filter(i=>i.desk==='News').map(i=>i.path.slice(1));
  if(pages.length){
    for(const check of ['validate-news-package','validate-seo-package']){
      execFileSync(process.execPath,['scripts/'+check+'.mjs',...pages],{stdio:'inherit'});
    }
    for(const page of pages)execFileSync(process.execPath,['scripts/validate-analytics.mjs',page],{stdio:'inherit'});
  }
  console.log('Verified exact website edition against base '+base);
}
