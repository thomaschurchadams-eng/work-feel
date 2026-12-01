'use strict';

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

async function reconcileReleaseBranch({liveSha, mainSha, read, advance}) {
  const site = await planSiteDeployment({deployed: liveSha, candidate: mainSha, read});
  if (site.action !== 'deploy') return site;

  const releasePath = 'git/ref/heads/' + releaseBranch;
  const release = await read(releasePath);
  const releaseSha = release.object?.sha;
  if (release.ref !== 'refs/heads/' + releaseBranch || release.object.type !== 'commit' ||
      !exactSha.test(releaseSha)) throw new Error('Production release branch is unavailable');

  // A state update after an article merge must still release the exact content commit.
  let target = mainSha;
  while (target !== liveSha && target !== releaseSha) {
    const commit = await read('git/commits/' + target);
    const parent = commit.parents?.[0]?.sha;
    if (commit.sha !== target || !exactSha.test(parent)) throw new Error('Missing first-parent history');
    const lastChange = await planSiteDeployment({deployed: parent, candidate: target, read});
    if (lastChange.action === 'hold') return lastChange;
    if (lastChange.action === 'deploy') break;
    target = parent;
  }
  if (target === liveSha) return {action: 'skip', reason: 'Content revision already live'};
  if (target === releaseSha) {
    return {action: 'waiting', target, reason: 'Release already requested; verify it on the public domain'};
  }

  // Leave an in-flight deployment or deliberate rollback with its original release owner.
  if (releaseSha !== liveSha) {
    const cleared = await read('compare/' + releaseSha + '...' + liveSha);
    if (cleared.status !== 'ahead' || cleared.merge_base_commit?.sha !== releaseSha) {
      return {action: 'waiting', target: releaseSha, reason: 'Previous release has not been verified live'};
    }
  }
  return advanceIfFresh({mainSha, releaseSha, target, read, advance});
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

module.exports = {planSiteDeployment, reconcileReleaseBranch, selectiveDeploymentEnabled, proveReleaseBranch};
