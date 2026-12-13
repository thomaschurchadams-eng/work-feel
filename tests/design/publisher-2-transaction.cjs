// Run the exact edition validator against ephemeral git objects without a remote.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
module.exports = async function transaction(compile,news,urgent,edition,at,image,bytes) {
  const {checkEdition}=await import('../../scripts/check-publisher-2.mjs');
  const root=process.cwd();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'edition-review-'));
  const write=(file,data)=>{
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,data);
  };
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
  const commit=()=>{
    git('add','--','.');
    git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','-q','-m','Temporary local review');
    return git('rev-parse','HEAD');
  };
  try {
    process.chdir(dir);
    git('init','-q');
    const inputs=['index.html','news.html','sitemap.xml','sitemap.txt','news-sitemap.xml','assets/app.js',
        'templates/site/header.html','templates/site/footer.html','automation/publisher-2-ledger.json',
        'automation/coverage-ledger.json','automation/seo-policy.json','automation/analytics-measurement.json',
        'scripts/validate-news-package.mjs','scripts/validate-seo-package.mjs','scripts/validate-analytics.mjs',
        ...news[0].related.map(link=>link.path.slice(1)),
        ...JSON.parse(fs.readFileSync(path.join(root,'automation/publisher-2-ledger.json'),'utf8')).stories
          .filter(story=>story.desk==='News' && new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York'}).format(new Date(story.original))===edition)
          .map(story=>story.path.slice(1))];
    for(const file of inputs)write(file,fs.readFileSync(path.join(root,file)));
    let base=commit();
    for(const items of [[urgent],news]){
      const changes=compile({base,at,edition,items},file=>fs.readFileSync(file,'utf8'));
      for(const [file,data] of Object.entries(changes))write(file,data);
      if(items===news)write(image,bytes);
      const head=commit();
      const files=git('diff','--name-status','--no-renames',base,head).split('\n').map(line=>{
        const [code,path]=line.split('\t');
        return {path,status:code==='A'?'added':'modified'};
      });
      checkEdition({base,head,mergeBase:base,files});
      assert.throws(()=>checkEdition({base,head,mergeBase:head,files}),/Website changed/);
      assert.throws(()=>checkEdition({base,head,mergeBase:base,files:[...files,{path:'money/index.html'}]}),/Unexpected/);
      base=head;
    }
    console.log('Verified Alert and ten-story Git changes with stale-base and unrelated-desk rejection.');
  } finally {
    process.chdir(root);
    fs.rmSync(dir,{force:true,recursive:true});
  }
};
