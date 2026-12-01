'use strict';

const {execFileSync} = require('node:child_process');
const {readGitBlob} = require('../lib/read-git-blob.cjs');
const editionRecord = 'daily-cycle-state.json';
const exactSha = /^[0-9a-f]{40}$/;

function readEntries(tree, expectedSha) {
  if (tree.sha !== expectedSha || tree.truncated !== false || !Array.isArray(tree.tree)) {
    throw new Error('Git tree is incomplete');
  }
  return new Map(tree.tree.map(entry => [entry.path, entry]));
}

function changedEntries(before, after) {
  return [...new Set([...before.keys(), ...after.keys()])].filter(path => {
    const a = before.get(path);
    const b = after.get(path);
    return !a || !b || a.mode !== b.mode || a.type !== b.type || a.sha !== b.sha;
  });
}

// Only the caller can establish that deployed is the revision serving the public domain.
// This function reads Git evidence and returns a decision without creating a deployment.
async function planSiteDeployment({deployed, candidate, read}) {
  if (!exactSha.test(deployed) || !exactSha.test(candidate)) {
    return {action: 'hold', reason: 'Missing an exact revision'};
  }
  if (deployed === candidate) return {action: 'skip', reason: 'Revision already live'};

  const [relation, oldCommit, newCommit] = await Promise.all([
    read('compare/' + deployed + '...' + candidate),
    read('git/commits/' + deployed),
    read('git/commits/' + candidate)
  ]);
  if (relation.status !== 'ahead' || relation.merge_base_commit?.sha !== deployed ||
      oldCommit.sha !== deployed || newCommit.sha !== candidate) {
    return {action: 'hold', reason: 'Reconcile the candidate with the live revision'};
  }

  return compareCommitTrees(oldCommit, newCommit, read);
}

async function compareCommitTrees(oldCommit, newCommit, read) {
  async function trees(left, right) {
    const [a, b] = await Promise.all([read('git/trees/' + left), read('git/trees/' + right)]);
    return [readEntries(a, left), readEntries(b, right)];
  }

  if (oldCommit.tree.sha === newCommit.tree.sha) {
    return {action: 'skip', reason: 'Identical file trees'};
  }
  const [before, after] = await trees(oldCommit.tree.sha, newCommit.tree.sha);
  const rootChanges = changedEntries(before, after);
  if (rootChanges.length !== 1 || rootChanges[0] !== 'automation') {
    return {action: 'deploy', reason: 'Other project files changed'};
  }
  const oldAutomation = before.get('automation');
  const newAutomation = after.get('automation');
  if (oldAutomation?.type !== 'tree' || newAutomation?.type !== 'tree' ||
      oldAutomation.mode !== newAutomation.mode) {
    return {action: 'deploy', reason: 'Automation directory changed'};
  }
  const [oldFiles, newFiles] = await trees(oldAutomation.sha, newAutomation.sha);
  const changes = changedEntries(oldFiles, newFiles);
  const oldRecord = oldFiles.get(editionRecord);
  const newRecord = newFiles.get(editionRecord);
  if (changes.length === 1 && changes[0] === editionRecord &&
      oldRecord?.type === 'blob' && newRecord?.type === 'blob' &&
      oldRecord.mode === '100644' && newRecord.mode === '100644') {
    return {action: 'skip', reason: 'Only the existing publishing progress record changed'};
  }
  return {action: 'deploy', reason: 'Other operational inputs changed'};
}

const releaseBranch = 'cuai-site-release';

function selectiveDeploymentEnabled(config) {
  const branches = config.git?.deploymentEnabled;
  return branches?.main === false && branches?.[releaseBranch] === true;
}

function pendingArticleReceipt(liveSha, mainSha, {cwd} = {}) {
  if (!exactSha.test(liveSha) || !exactSha.test(mainSha)) throw new Error('Missing exact receipt revisions');
  const stateAt = sha => JSON.parse(readGitBlob(sha + ':automation/' + editionRecord, {cwd}));
  const edition = stateAt(liveSha).current;
  const pending = (edition.regularPublicationSlots || []).filter(slot => slot.status === 'validated');
  if (!pending.length) return false;
  const changed = new Set(execFileSync('git', ['diff', '--name-only', '-z', liveSha + '^1', liveSha, '--'], {cwd, encoding:'utf8'}).split('\0'));
  const published = pending.filter(slot => changed.has(new URL(slot.url).pathname.slice(1)));
  if (!published.length) return false;
  const latest = stateAt(mainSha);
  const records = [latest.current, ...(latest.history || [])].filter(record => record.date === edition.date);
  return published.some(slot => !records.some(record => record.regularPublicationSlots?.some(receipt =>
    receipt.slot === slot.slot && receipt.url === slot.url && receipt.status === 'live-verified' &&
    receipt.productionCommit === liveSha && Number.isFinite(Date.parse(receipt.verifiedAt)))));
}

async function reconcileReleaseBranch({liveSha, mainSha, read, advance, pendingReceipt = pendingArticleReceipt}) {
  const site = await planSiteDeployment({deployed: liveSha, candidate: mainSha, read});
  if (site.action === 'hold' || liveSha === mainSha) return site;

  const releasePath = 'git/ref/heads/' + releaseBranch;
  const release = await read(releasePath);
  const releaseSha = release.object?.sha;
  if (release.ref !== 'refs/heads/' + releaseBranch || release.object.type !== 'commit' ||
      !exactSha.test(releaseSha)) throw new Error('Production release branch is unavailable');

  // Leave an in-flight deployment or deliberate rollback with its original release owner.
  if (releaseSha !== liveSha) {
    const cleared = await read('compare/' + releaseSha + '...' + liveSha);
    if (cleared.status !== 'ahead' || cleared.merge_base_commit?.sha !== releaseSha) {
      return {action: 'waiting', target: releaseSha, reason: 'Previous release has not been verified live'};
    }
  }
  // Walk main's first parents, then examine each merge in publishing order.
  // A later News or Money merge cannot stand in for the earlier exact revision.
  const pending = [];
  let sha = mainSha;
  while (sha !== liveSha) {
    const commit = await read('git/commits/' + sha);
    if (commit.sha !== sha) throw new Error('Unexpected first-parent revision');
    pending.push(commit);
    sha = commit.parents?.[0]?.sha;
    if (!exactSha.test(sha)) return {action:'hold', reason:'Live revision is outside main first-parent history'};
  }
  let previous = await read('git/commits/' + liveSha);
  if (previous.sha !== liveSha) throw new Error('Unexpected live revision');
  for (const commit of pending.reverse()) {
    const change = await compareCommitTrees(previous, commit, read);
    if (change.action === 'deploy') {
      if (site.action === 'skip') return {action:'hold', reason:'Pending site changes were reversed; reconcile with the publisher'};
      if (await pendingReceipt(liveSha, mainSha)) {
        return {action:'waiting', target:liveSha, reason:'Await publisher verification for the live article before replacing it'};
      }
      return advanceIfFresh({mainSha, releaseSha, target:commit.sha, read, advance});
    }
    previous = commit;
  }
  return site;
}

async function advanceIfFresh({mainSha, releaseSha, target, read, advance}) {
  const releasePath = 'git/ref/heads/' + releaseBranch;
  const [main, freshRef] = await Promise.all([read('git/ref/heads/main'), read(releasePath)]);
  if (main.object?.sha !== mainSha || freshRef.object?.sha !== releaseSha) {
    return {action: 'hold', reason: 'Publishing advanced while planning'};
  }
  // A non-forced ref update also rejects a concurrent move to a different descendant.
  const matches = ref => ref?.ref === 'refs/heads/' + releaseBranch && ref.object?.sha === target;
  let receipt;
  try {
    receipt = await advance(releaseBranch, target);
  } catch {
    // The ref may have moved even when the write acknowledgement was lost.
  }
  if (!matches(receipt) && !matches(await read(releasePath))) {
    throw new Error('Release ref update was not confirmed; inspect the stored ref before another write');
  }
  return {action: 'requested', target, reason: 'Await actual production readback'};
}

// An explicit pre-cutover dispatch exercises the actual Actions-to-Vercel trigger
// using only a previously published commit. The ordinary main route remains active.
async function proveReleaseBranch({liveSha, mainSha, read, advance}) {
  const plan = await planSiteDeployment({deployed: liveSha, candidate: mainSha, read});
  if (plan.action !== 'skip') return {action: 'hold', reason: 'A public release still needs reconciliation'};
  const ref = await read('git/ref/heads/' + releaseBranch);
  const previous = ref.object?.sha;
  if (ref.ref !== 'refs/heads/' + releaseBranch || ref.object?.type !== 'commit' || !exactSha.test(previous)) {
    throw new Error('Pre-cutover release branch is unavailable');
  }
  if (previous === liveSha) return {action: 'skip', reason: 'Branch already points at the live commit; no proof push occurred'};
  const relation = await read('compare/' + previous + '...' + liveSha);
  if (relation.status !== 'ahead' || relation.merge_base_commit?.sha !== previous) {
    return {action: 'hold', reason: 'Proof would replace an outstanding release'};
  }
  return advanceIfFresh({mainSha, releaseSha: previous, target: liveSha, read, advance});
}

module.exports = {planSiteDeployment, reconcileReleaseBranch, selectiveDeploymentEnabled, proveReleaseBranch, pendingArticleReceipt};
