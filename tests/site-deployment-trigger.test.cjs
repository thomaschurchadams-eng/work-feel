'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {mkdtempSync, writeFileSync, mkdirSync, rmSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join, dirname} = require('node:path');
const {execFileSync} = require('node:child_process');
const {planSiteDeployment, reconcileReleaseBranch, selectiveDeploymentEnabled, proveReleaseBranch, pendingArticleReceipt} = require('../scripts/plan-site-deployment.cjs');

test('release the reviewed content revision while later publishing checkpoints advance main', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'cuai-release-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], {encoding: 'utf8'}).trimEnd();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Release Test');
  git('config', 'user.email', 'release@example.invalid');
  const commit = (file, content) => {
    mkdirSync(dirname(join(dir, file)), {recursive: true});
    writeFileSync(join(dir, file), content);
    git('add', '--', file);
    git('commit', '-qm', file);
    return git('rev-parse', 'HEAD');
  };
  const progress = 'automation/daily-cycle-state.json';
  const newsSlot = {slot:1, url:'https://creditunionainews.com/news/story.html', status:'validated'};
  const state = (slot, update) => JSON.stringify({current:{date:'2026-12-01',regularPublicationSlots:[slot],update},history:[]});
  const live = commit(progress, state(newsSlot, 1));
  const checkpoint = commit(progress, state(newsSlot, 2));
  const merge = (branch, file, content) => {
    git('switch', '-qc', branch);
    commit(file, content);
    git('switch', '-q', 'main');
    git('merge', '--no-ff', '-qm', branch, branch);
    return git('rev-parse', 'HEAD');
  };
  const news = merge('news-owner', 'news/story.html', 'news');
  const newer = commit(progress, '3');
  const money = merge('money-owner', 'money/edition/index.html', 'money');
  const ref = (branch, sha) => ({ref: 'refs/heads/' + branch, object: {type: 'commit', sha}});
  let onMain = newer;
  let release = live;
  const moves = [];
  async function read(path) {
    if (path === 'git/ref/heads/main') return ref('main', onMain);
    if (path === 'git/ref/heads/cuai-site-release') return ref('cuai-site-release', release);
    if (path.startsWith('compare/')) {
      const [a,b] = path.slice(8).split('...');
      const base = git('merge-base', a, b);
      return {status: base === a ? 'ahead' : 'behind', merge_base_commit: {sha: base}};
    }
    const [kind, resource, sha] = path.split('/');
    assert.equal(kind, 'git');
    if (resource === 'commits') {
      const parents = git('show', '-s', '--format=%P', sha);
      return {sha, tree: {sha: git('rev-parse', sha + '^{tree}')}, parents: parents ? parents.split(' ').map(sha => ({sha})) : []};
    }
    assert.equal(resource, 'trees');
    const tree = git('ls-tree', '-z', sha).split('\0').filter(Boolean).map(line => {
      const [info, path] = line.split('\t');
      const [mode, type, sha] = info.split(' ');
      return {mode,type,sha,path};
    });
    return {sha, tree, truncated: false};
  }
  const advance = async (branch, target) => {
    assert.equal(branch, 'cuai-site-release');
    moves.push(target);
    release = target;
    return ref(branch, target);
  };
  const run = (liveSha, mainSha, pendingReceipt = () => false) =>
    reconcileReleaseBranch({liveSha, mainSha, read, advance, pendingReceipt});

  assert.equal(selectiveDeploymentEnabled({git:{deploymentEnabled:{'ops-review/selective-deployment':false}}}), false);
  assert.equal(selectiveDeploymentEnabled({git:{deploymentEnabled:{main:false,'cuai-site-release':true}}}), true);
  assert.equal((await run(live, checkpoint)).action, 'skip');
  assert.deepEqual(await run(live, newer), {action:'requested', target:news, reason:'Await actual production readback'});
  assert.equal((await run(live, newer)).action, 'waiting');
  assert.equal((await run(news, newer)).action, 'skip');
  onMain = money;
  assert.equal((await run(live, money)).action, 'waiting');
  assert.equal((await run(news, money)).target, money);
  assert.deepEqual(moves, [news, money]);
  assert.equal((await run(money, news)).action, 'hold');
  release = news;
  onMain = checkpoint;
  assert.equal((await run(news, money)).action, 'hold');
  assert.deepEqual(moves, [news, money]);

  const probe = (liveSha, mainSha) => proveReleaseBranch({liveSha, mainSha, read, advance});
  release = live;
  onMain = news;
  assert.equal((await probe(live, news)).action, 'hold');
  assert.equal((await probe(news, news)).target, news);
  assert.equal((await probe(news, news)).action, 'skip');
  release = money;
  assert.equal((await probe(news, news)).action, 'hold');
  assert.deepEqual(moves, [news, money, news]);

  release = live;
  let attempted = 0;
  const lostAck = async (branch, target) => {
    attempted++;
    release = target;
    throw new Error('reply lost');
  };
  assert.equal((await proveReleaseBranch({liveSha:news,mainSha:news,read,advance:lostAck})).target, news);
  assert.equal(attempted, 1);
  release = live;
  await assert.rejects(proveReleaseBranch({liveSha:news,mainSha:news,read,advance:async()=>{throw new Error('forbidden');}}), /not confirmed/);
  assert.equal(release, live);

  const truncated = async path => path.startsWith('git/trees/') ? {sha:path.split('/').pop(),truncated:true,tree:[]} : read(path);
  await assert.rejects(planSiteDeployment({deployed:live,candidate:news,read:truncated}), /incomplete/);
  const rule = commit('automation/publishing-rules.json', '{}');
  assert.equal((await planSiteDeployment({deployed:money,candidate:rule,read})).action, 'deploy');

  // Two publishers can both merge before the first operations run observes main.
  const lastCheckpoint = commit(progress, '4');
  onMain = lastCheckpoint;
  release = live;
  moves.length = 0;
  assert.equal((await run(live, onMain)).target, news);
  assert.equal((await run(live, onMain)).action, 'waiting');
  assert.equal((await run(news, onMain)).target, money);
  assert.equal((await run(money, onMain)).target, rule);
  assert.equal((await run(rule, onMain)).action, 'skip');
  assert.deepEqual(moves, [news, money, rule]);

  // Releasing an intermediate edit after its owner reverted it requires reconciliation.
  const edit = commit('news/story.html', 'withdrawn edit');
  onMain = commit('news/story.html', 'news');
  release = rule;
  assert.equal((await run(rule, onMain)).action, 'hold');
  assert.equal(moves.includes(edit), false);

  // Exercise the production receipt reader on a real News merge. A closeout
  // push wakes the existing main workflow even when Money merged in between.
  const checkReceipt = (liveSha, mainSha) => pendingArticleReceipt(liveSha, mainSha, {cwd:dir});
  release = news;
  onMain = commit(progress, state(newsSlot, 5));
  moves.length = 0;
  assert.equal((await run(news, onMain, checkReceipt)).action, 'waiting');
  const receipt = {...newsSlot, status:'live-verified', productionCommit:money, verifiedAt:'2026-12-01T12:00:00Z'};
  onMain = commit(progress, state(receipt, 6));
  assert.equal((await run(news, onMain, checkReceipt)).action, 'waiting');
  assert.deepEqual(moves, []);
  onMain = commit(progress, state({...receipt, productionCommit:news}, 7));
  assert.equal((await run(news, onMain, checkReceipt)).target, money);
  assert.deepEqual(moves, [money]);
});
