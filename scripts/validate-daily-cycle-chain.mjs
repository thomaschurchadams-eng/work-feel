import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { validateDailyCyclePreservation } from './validate-daily-cycle-preservation.mjs';
import reader from '../lib/read-git-blob.cjs';

const acceptedBaseline = 'aa43cf2782628289bd927c480799ba15b45af4be';
const statePath = 'automation/daily-cycle-state.json';
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value) && !/^0+$/.test(value);

// Every CLI invocation starts empty. The ordering test suite can reuse successful
// immutable edges within one process running the same code and rules. No external
// input can supply a success receipt or move the reviewed history anchor.
export function createChainValidator() {
  const verified = new Set();
  return function validate({ cwd, eventName, revision, before }) {
    const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    const ancestor = (base, head) => {
      try { git('merge-base', '--is-ancestor', base, head); return true; }
      catch { return false; }
    };
    if (!['push', 'schedule', 'workflow_dispatch', 'pull_request'].includes(eventName)) throw Error('unsupported or missing event');
    let head;
    if (eventName === 'pull_request') {
      if (!sha(revision)) throw Error('explicit canonical review revision required');
      head = revision;
    } else {
      if (revision) throw Error('explicit canonical revision is only supported for pull_request review');
      try { head = git('rev-parse', 'HEAD'); } catch { throw Error('checked-out revision unavailable'); }
    }
    if (!sha(head) || !ancestor(acceptedBaseline, head)) throw Error('reviewed baseline is unavailable or is not an ancestor');
    if (eventName === 'push' && (!sha(before) || !ancestor(acceptedBaseline, before) || !ancestor(before, head))) throw Error('valid pre-push main boundary unavailable');

    const recent = new Map();
    const readState = refPath => {
      if (!recent.has(refPath)) {
        if (recent.size === 3) recent.delete(recent.keys().next().value);
        recent.set(refPath, reader.readGitBlob(refPath, { cwd }));
      }
      return recent.get(refPath);
    };
    const check = (base, candidate) => {
      const key = base + '/' + candidate;
      if (verified.has(key)) return;
      try { validateDailyCyclePreservation(statePath, base, candidate, readState, cwd); }
      catch (error) { throw Error(base + ' -> ' + candidate + ': ' + error.message); }
      verified.add(key);
    };
    let revisions;
    try { revisions = git('rev-list', '--first-parent', '--reverse', acceptedBaseline + '..' + head, '--', statePath).split('\n').filter(Boolean); }
    catch { throw Error('state transition history unavailable'); }
    let previous = acceptedBaseline;
    for (const next of revisions) { check(previous, next); previous = next; }
    check(previous, head);
    if (eventName === 'push') check(before, head);
    return 'daily-cycle chain passed: ' + revisions.length + ' state transitions since reviewed baseline; event=' + eventName;
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    console.log(createChainValidator()({ eventName: process.env.GITHUB_EVENT_NAME, revision: process.argv[2], before: process.env.CUAI_PUSH_BEFORE }));
  } catch (error) {
    console.error('daily-cycle chain validation failed: ' + error.message);
    process.exitCode = 1;
  }
}
