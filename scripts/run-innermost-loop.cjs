#!/usr/bin/env node
'use strict';

// Local deterministic work only. Connectors and private persistence remain with
// the current authorized ChatGPT owner. No network or provider writes occur here.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { buildCatalogue } = require('../lib/evidence-catalogue.cjs');
const { reviewLedger } = require('../lib/capability-evidence.cjs');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');

function run(args) {
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i];
    if (!['--manifest', '--output', '--expected-output-sha'].includes(key) || !args[i + 1] || options[key]) throw new Error('Usage: --manifest FILE --output PRIVATE_FILE [--expected-output-sha SHA256]');
    options[key] = args[i + 1];
  }
  if (!options['--manifest'] || !options['--output']) throw new Error('Both --manifest and --output are required');
  const manifestPath = fs.realpathSync(options['--manifest']);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest.generatorRevision !== undefined && !/^[a-f0-9]{40}$/.test(manifest.generatorRevision)) throw new Error('generatorRevision must be an exact Git SHA when supplied');
  const repoRoot = fs.realpathSync(path.resolve(__dirname, '..'));
  const output = path.resolve(options['--output']);
  // Require an already-created private destination outside this deployable tree.
  const outputParent = fs.realpathSync(path.dirname(output));
  const insideRepo = p => p === repoRoot || p.startsWith(repoRoot + path.sep);
  if (insideRepo(outputParent)) throw new Error('Internal output must be outside the deployable repository');
  if (fs.existsSync(output) && fs.lstatSync(output).isSymbolicLink()) throw new Error('Output symlinks are not supported');
  const protectedPaths = [manifestPath, ...Object.values(manifest.inputs || {}).filter(x => x && typeof x.path === 'string').map(x => path.resolve(path.dirname(manifestPath), x.path))];
  const resolvedOutput = path.join(outputParent, path.basename(output));
  const outputStat = fs.existsSync(output) ? fs.statSync(output) : null;
  for (const inputPath of protectedPaths) {
    const exists = fs.existsSync(inputPath);
    const resolvedInput = exists ? fs.realpathSync(inputPath) : path.resolve(inputPath);
    const inputStat = exists ? fs.statSync(inputPath) : null;
    if (resolvedOutput === resolvedInput || (outputStat && inputStat && outputStat.dev === inputStat.dev && outputStat.ino === inputStat.ino)) throw new Error('Output must not replace an input or its manifest');
  }
  const snapshots = {};
  const unavailableInputs = [];
  function readInput(name, optional = false) {
    const item = manifest.inputs && manifest.inputs[name];
    if (!item) { if (optional) return null; unavailableInputs.push({ name, reason: 'input-not-supplied' }); return null; }
    if (!item.path || !/^[a-f0-9]{64}$/.test(item.sha256 || '')) throw new Error('Every supplied input needs a path and exact SHA-256: ' + name);
    let bytes;
    try { bytes = fs.readFileSync(path.resolve(path.dirname(manifestPath), item.path)); }
    catch (err) { unavailableInputs.push({ name, reason: 'input-unreadable', code: err.code || 'unknown' }); return null; }
    if (sha(bytes) !== item.sha256) throw new Error('Input digest mismatch: ' + name);
    try {
      const data = JSON.parse(bytes);
      snapshots[name] = { repositoryPath: item.repositoryPath || null, sha256: item.sha256, bytes: bytes.length };
      return data;
    } catch { unavailableInputs.push({ name, reason: 'invalid-json' }); return null; }
  }
  const started = performance.now();
  const historyNames = Object.keys(manifest.inputs || {}).filter(name => name.startsWith('moneyHistory_')).sort();
  const moneyHistory = historyNames.map(name => {
    if (!/^moneyHistory_\d{8}$/.test(name)) throw new Error('Malformed Money history input key: ' + name);
    const item = manifest.inputs[name];
    if (!item.repositoryPath) throw new Error('Money history requires its exact repository path: ' + name);
    const feed = readInput(name);
    if (!feed) throw new Error('Money history input unavailable; preserve prior asset: ' + name);
    return { repositoryPath: item.repositoryPath, feed };
  });
  const catalogue = buildCatalogue({
    coverage: readInput('coverage'), moneyFeed: readInput('moneyFeed'),
    moneyHistory,
    vendorRegistry: readInput('vendorRegistry'),
    sourceRevision: manifest.sourceRevision, observedAt: manifest.observedAt
  });
  if (catalogue.moneyHistoryCoverage.acceptedSnapshots !== historyNames.length) throw new Error('Money history snapshots invalid; preserve prior asset');
  const ledger = readInput('improvementLedger', true);
  const assessments = ledger ? reviewLedger(ledger, manifest.currentCapabilityContexts || {}) : [];
  const sourceDigest = sha(Buffer.from(JSON.stringify(snapshots)));
  const generatorFiles = ['lib/evidence-catalogue.cjs', 'lib/capability-evidence.cjs', 'scripts/run-innermost-loop.cjs'];
  const generatorHashes = Object.fromEntries(generatorFiles.map(p => [p, sha(fs.readFileSync(path.join(repoRoot, p)))]));
  const payload = {
    schemaVersion: 1, kind: 'cuai-internal-evidence-asset',
    sourceRevision: manifest.sourceRevision, sourceDigest,
    generatorVersion: 'cuai-innermost-loop-v1.1',
    generatorProvenance: { repository: 'thomaschurchadams-eng/work-feel', commit: manifest.generatorRevision || null, fileSha256: generatorHashes },
    observedAt: manifest.observedAt,
    provenance: { snapshots, unavailableInputs, originalSourcesReverified: false },
    catalogue, capabilityAssessments: assessments,
    scope: {
      authority: 'private-reference-and-evidence-checks-only',
      publicReleaseAuthorized: false, marketAdoptionIndex: false,
      scheduledConsumptionVerified: false, customerOutcomeVerified: false,
      canonicalImprovementLedger: 'thomaschurchadams-eng/work-feel:automation/improvement-ledger.json',
      moneyHistory: { suppliedDatedFeeds: historyNames.length, completeArchiveVerified: false },
      localMarkets: { atlanta: 'not-ingested', dfw: 'not-ingested', portland: 'not-ingested' }
    }
  };
  const bytes = Buffer.from(JSON.stringify(payload, null, 2) + '\n');
  const existed = fs.existsSync(output);
  const previous = existed ? fs.readFileSync(output) : null;
  const expected = options['--expected-output-sha'];
  if (existed && !expected) throw new Error('Existing output requires --expected-output-sha; never overwrite unknown work');
  if (expected && (!/^[a-f0-9]{64}$/.test(expected) || !previous || sha(previous) !== expected)) throw new Error('Output changed; reread before retrying');
  if (previous) {
    let prior;
    try { prior = JSON.parse(previous); } catch { throw new Error('Existing output is not a valid asset; preserve and inspect it'); }
    const priorPaths = Object.values(prior.provenance?.snapshots || {}).map(x => x.repositoryPath).filter(p => /^money\/\d{4}-\d{2}-\d{2}\/feed\.json$/.test(p || ''));
    const newPaths = new Set(moneyHistory.map(x => x.repositoryPath));
    if (priorPaths.some(p => !newPaths.has(p))) throw new Error('Previously ingested Money history paths are missing; preserve prior asset');
  }
  const unchanged = previous && previous.equals(bytes);
  if (!unchanged) {
    const temp = output + '.tmp-' + crypto.randomUUID();
    const fd = fs.openSync(temp, 'wx', 0o600);
    try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    // Cooperating local runners use a sibling lease plus expected digest.
    // This is not a distributed lock or protection from arbitrary editors.
    const lock = output + '.lock';
    let lockFd;
    try {
      lockFd = fs.openSync(lock, 'wx', 0o600);
      const current = fs.existsSync(output) ? fs.readFileSync(output) : null;
      if ((previous === null) !== (current === null) || (previous && (!current || sha(previous) !== sha(current)))) throw new Error('Output changed during generation');
      fs.renameSync(temp, output);
    } finally {
      if (lockFd !== undefined) { fs.closeSync(lockFd); fs.unlinkSync(lock); }
      if (fs.existsSync(temp)) fs.unlinkSync(temp);
    }
  }
  return { status: unchanged ? 'unchanged' : 'built', sourceRevision: manifest.sourceRevision, sourceDigest, outputSha256: sha(bytes), bytes: bytes.length, elapsedMs: Math.round((performance.now() - started) * 100) / 100, externalCalls: 0, publisherWrites: 0, capabilityAssessments: assessments.length, unavailableInputs };
}

if (require.main === module) {
  try { process.stdout.write(JSON.stringify(run(process.argv.slice(2))) + '\n'); }
  catch (err) { process.stderr.write('CUAI internal pass: ' + err.message + '\n'); process.exitCode = 1; }
}
module.exports = { run };
