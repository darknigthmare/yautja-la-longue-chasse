#!/usr/bin/env node
/** Inventory actual selectable fit keys against one immutable browser receipt.
 * No browser, image generation, calibration writes, or network asset fetching.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const scriptPath = 'scripts/audit-biomask-fit-coverage-v1.mjs';
const defaultReport = 'production/biomask-fit-v1/bare-anatomy/bare-continuation-final-20261210/report-all.json';
const execute = promisify(execFile);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const gitBlob = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const sorted = values => [...new Set(values)].sort();
const git = async args => (await execute('git', args, {
  cwd: root, env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
  encoding: 'buffer', timeout: 30000, maxBuffer: 64 * 1024 * 1024,
})).stdout;
const relative = input => {
  const result = path.relative(root, path.resolve(root, input)).split(path.sep).join('/');
  assert.ok(result && !result.startsWith('../') && !path.isAbsolute(result), 'Path must stay inside the repository: ' + input);
  return result;
};
async function readRegular(file) {
  const absolute = path.resolve(root, relative(file));
  const stat = await fs.lstat(absolute);
  assert.ok(stat.isFile() && !stat.isSymbolicLink(), 'Expected a regular file: ' + file);
  assert.equal(await fs.realpath(absolute), absolute, 'Symlinked evidence path: ' + file);
  return fs.readFile(absolute);
}
async function treeAt(ref) {
  const bytes = await git(['ls-tree', '-r', '-z', ref]);
  return new Map(bytes.toString().split('\0').filter(Boolean).map(line => {
    const [header, file] = line.split('\t');
    return [file, header.split(' ')[2]];
  }));
}
function parseArgs(args) {
  const options = { report: defaultReport, mode: 'stdout', output: null };
  while (args.length) {
    const option = args.shift();
    if (option === '--help') return { help: true };
    assert.ok(['--report', '--write', '--check'].includes(option), 'Unknown option: ' + option);
    const value = args.shift();
    assert.ok(value && !value.startsWith('--'), 'Missing value for ' + option);
    if (option === '--report') options.report = relative(value);
    else {
      assert.equal(options.mode, 'stdout', 'Choose either --write or --check.');
      options.mode = option.slice(2);
      options.output = relative(value);
      assert.match(options.output, /^production\/biomask-fit-v1\/audit-[A-Za-z0-9._-]+$/,
        'Use a separate audit directory; historical browser evidence must stay unchanged.');
    }
  }
  return options;
}

async function runtimeCatalogue() {
  const bundled = await build({
    stdin: { resolveDir: root, loader: 'ts', contents: [
      "export { MASK_OPTIONS } from './app/game/hunterLookOptions.ts';",
      "export { BIOMASK_EDITIONS, EQUIPPABLE_BIOMASK_EDITIONS } from './app/game/biomaskEditions.ts';",
      "export { REFERENCE_BIOMASKS_V62, PRESERVED_BIOMASKS_V62 } from './app/game/biomaskCatalogueV62.ts';",
      "export { Y_A_U_T_J_A_CONCEPT_MASKS_V133 } from './app/game/conceptBiomasksV133.ts';",
      "export { HUNTER_HEAD_FAMILY_V62 } from './app/game/hunterHeadArtV62.ts';",
      "export { hunterMaskRigPath, hunterMaskFitV1 } from './app/game/hunterVisuals.ts';",
      "export { BIOMASK_FIT_CATALOGUE_V1, nativeBiomaskFitKeyV1, modularBiomaskFitKeyV1 } from './app/game/biomaskFitProfilesV1.ts';",
      "export { USER_HUNTER_VARIANTS, USER_HUNTER_PARTS, USER_HUNTER_ACCESSORY_COLLECTIONS, userHunterVariantParts, userHunterBiomaskFitV1 } from './app/game/userHunterVariants.ts';",
      "export { default as sockets } from './app/game/data/biomaskSocket.json';",
    ].join('\n') },
    bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
    metafile: true, logLevel: 'silent',
  });
  const runtime = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
  // esbuild distinguishes attributed JSON imports with a synthetic suffix.
  const inputs = sorted(Object.keys(bundled.metafile.inputs).filter(file => file !== '<stdin>')
    .map(file => relative(file.replace(/ with \{[^}]*\}$/, ''))));
  inputs.push('package-lock.json');
  const sources = await Promise.all(sorted(inputs).map(async file => {
    const bytes = await readRegular(file);
    return { path: file, bytes: bytes.length, sha256: digest(bytes), gitBlob: gitBlob(bytes) };
  }));
  return { runtime, sources };
}

async function verifyEvidence(reportPath, report, currentTree, sourceTree) {
  assert.equal(report.passed, true, 'The supplied browser report did not pass.');
  assert.notEqual(report.qualifiesAnatomyCoverage, false, 'Equipment-contact evidence cannot qualify anatomy-only coverage.');
  assert.notEqual(report.contract?.inspectionMode, 'equipment-contact', 'Supply an anatomy-only browser report, not equipment-contact comparisons.');
  assert.ok(Array.isArray(report.tests) && report.tests.length && report.tests.every(test => test.passed === true));
  for (const field of ['runtimeErrors', 'failedRequests', 'requestFailures']) {
    assert.deepEqual(report[field], [], 'Browser errors in ' + field);
  }
  assert.ok(report.workingSources.length && report.captures.length && report.assets.length && report.layerChecks.length);
  assert.equal(new Set(report.workingSources.map(row => row.path)).size, report.workingSources.length);
  const verifiedSources = await Promise.all(report.workingSources.map(async row => {
    const bytes = await readRegular(row.path);
    assert.equal(digest(bytes), row.sha256,
      'Recorded source changed since browser report ' + report.source + ': ' + row.path +
      '. Supply a matching --report or inspect its original source snapshot.');
    return { path: relative(row.path), sha256: row.sha256 };
  }));
  const captures = new Map();
  for (const row of report.captures) {
    assert.equal(path.basename(row.file), row.file, 'Capture must be local to its report.');
    assert.ok(!captures.has(row.file), 'Duplicate capture: ' + row.file);
    const bytes = await readRegular(path.join(path.dirname(reportPath), row.file));
    assert.equal(digest(bytes), row.sha256, 'Capture checksum mismatch: ' + row.file);
    assert.equal(bytes.length, row.bytes, 'Capture byte count mismatch: ' + row.file);
    assert.equal(row.inspectionMode, 'biomask');
    assert.equal(row.allSelectedLayersLoaded, true);
    captures.set(row.file, row);
  }
  const assets = new Map();
  let originalBytes = 0;
  for (const row of report.assets) {
    assert.match(row.path, /^\/(?:game|assets)\//);
    assert.match(row.blob, /^[a-f0-9]{40}$/);
    assert.ok(!assets.has(row.path), 'Duplicate original asset: ' + row.path);
    const file = relative('public' + row.path);
    assert.equal(sourceTree.get(file), row.blob, 'Asset differs from recorded Git source: ' + file);
    assert.equal(currentTree.get(file), row.blob, 'Asset differs from the current Git tree: ' + file);
    const bytes = await git(['cat-file', 'blob', row.blob]);
    assert.equal(bytes.length, row.bytes, 'Asset byte count mismatch: ' + file);
    assert.equal(gitBlob(bytes), row.blob, 'Corrupt original Git blob: ' + file);
    originalBytes += bytes.length;
    assets.set(row.path, row);
  }
  return { verifiedSources, captures, assets, originalBytes };
}

function collectCases(report, runtime, assets) {
  const nativeIds = new Set(runtime.MASK_OPTIONS.filter(row => row.id).map(row => row.id));
  const parts = new Map(runtime.USER_HUNTER_PARTS.map(row => [row.id, row]));
  const variants = new Set(runtime.USER_HUNTER_VARIANTS.map(row => row.id));
  const cases = new Map(), labels = new Map();
  for (const check of report.layerChecks) {
    assert.ok(!labels.has(check.label), 'Duplicate layer-check label: ' + check.label);
    assert.equal(check.inspectionMode, 'biomask');
    assert.ok(check.images.every(image => image.loaded && assets.has(image.src)), 'Untraced anatomy in ' + check.label);
    assert.equal(check.images.length, 15 + (check.mask ? 1 : 0));
    assert.equal(check.ready.failed, 0);
    assert.equal(check.ready.ready, check.ready.selected);
    if (!check.mask) { labels.set(check.label, { check, key: null }); continue; }
    assert.ok(check.maskFraming?.dom.margin >= 0 && check.maskFraming?.canvas.margin >= 0,
      'Missing or failed mask framing: ' + check.label);
    let key, description;
    if (check.variant) {
      const head = check.layers.find(layer => layer.userPartSlot === 'head');
      const mask = check.layers.find(layer => layer.userPartSlot === 'mask');
      assert.ok(variants.has(check.variant) && head && mask, 'Unknown modular case: ' + check.label);
      assert.equal(parts.get(head.id)?.slot, 'head');
      assert.equal(parts.get(head.id)?.src, head.src);
      assert.equal(parts.get(mask.id)?.slot, 'mask');
      assert.equal(parts.get(mask.id)?.src, mask.src);
      assert.equal(check.mask, mask.id);
      key = runtime.modularBiomaskFitKeyV1(mask.id, head.id, check.variant);
      description = { kind: 'modular', maskId: mask.id, headId: head.id, variantId: check.variant };
    } else {
      assert.ok(nativeIds.has(check.mask), 'Unknown native mask: ' + check.mask);
      assert.ok(Object.hasOwn(runtime.HUNTER_HEAD_FAMILY_V62, check.morph), 'Unknown morph: ' + check.morph);
      assert.ok(['reference', 'legacy-clan'].includes(check.style));
      key = runtime.nativeBiomaskFitKeyV1(check.mask, check.morph, check.style);
      description = { kind: 'native', maskId: check.mask, morph: check.morph, headStyle: check.style };
    }
    const item = cases.get(key) ?? { key, ...description, checkLabels: [], captures: [], poses: [], facings: [], cameras: [] };
    item.checkLabels.push(check.label);
    item.poses.push(check.pose); item.facings.push(check.facing); item.cameras.push(check.camera);
    cases.set(key, item);
    labels.set(check.label, { check, key });
  }
  for (const capture of report.captures) {
    if (!capture.case.mask) continue;
    const sourceCases = capture.sourceScreenshots
      ? capture.sourceScreenshots.map(cell => ({ ...capture.case, morph: cell.morph ?? capture.case.morph,
        pose: cell.pose ?? capture.case.pose, facing: cell.facing ?? capture.case.facing,
        camera: cell.camera ?? capture.case.camera, motionPhase: cell.motionPhase ?? capture.case.motionPhase }))
      : [capture.case];
    for (const sourceCase of sourceCases) {
      const matches = [...labels.values()].filter(({ check }) =>
        (check.variant ?? check.morph) === sourceCase.morph &&
        (check.variant ? 'modular' : check.style) === sourceCase.style &&
        check.mask === sourceCase.mask && check.pose === sourceCase.pose &&
        check.facing === sourceCase.facing && check.camera === sourceCase.camera &&
        (sourceCase.motionPhase === undefined || check.motionPhase === sourceCase.motionPhase));
      const keys = sorted(matches.map(row => row.key).filter(Boolean));
      assert.equal(keys.length, 1, 'Capture lacks one unambiguous recorded fit key: ' + capture.file);
      cases.get(keys[0]).captures.push(capture.file);
    }
  }
  return [...cases.values()].map(item => ({
    ...item, checkLabels: sorted(item.checkLabels), captures: sorted(item.captures),
    poses: sorted(item.poses), facings: sorted(item.facings), cameras: sorted(item.cameras),
  })).sort((a, b) => a.key.localeCompare(b.key));
}

function csv(columns, rows) {
  const cell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
  return [columns, ...rows.map(row => columns.map(key => row[key]))].map(row => row.map(cell).join(',')).join('\n') + '\n';
}
async function audit(options) {
  const reportBytes = await readRegular(options.report), report = JSON.parse(reportBytes);
  assert.match(report.source, /^[a-f0-9]{40}$/, 'A browser report must identify its recorded source commit.');
  const [{ runtime, sources }, currentTree, sourceTree] = await Promise.all([
    runtimeCatalogue(), treeAt('HEAD'), treeAt(report.source),
  ]);
  const evidence = await verifyEvidence(options.report, report, currentTree, sourceTree);
  const recordedSources = new Map(evidence.verifiedSources.map(row => [row.path, row.sha256]));
  const unattestedInputs = sources.filter(row =>
    recordedSources.has(row.path) ? recordedSources.get(row.path) !== row.sha256 : sourceTree.get(row.path) !== row.gitBlob);
  assert.deepEqual(unattestedInputs.map(row => row.path), [],
    'Catalogue inputs differ from both the report source commit and its recorded working hashes. Supply fresh browser evidence.');
  const cases = collectCases(report, runtime, evidence.assets), byKey = new Map(cases.map(item => [item.key, item]));
  const masks = runtime.MASK_OPTIONS.filter(row => row.id), morphs = Object.keys(runtime.HUNTER_HEAD_FAMILY_V62);
  const styles = ['reference', 'legacy-clan'];
  assert.equal(new Set(masks.map(row => row.id)).size, masks.length, 'Duplicate selectable mask IDs.');
  assert.deepEqual(sorted(Object.keys(runtime.sockets.reference)), sorted(morphs));
  assert.deepEqual(sorted(Object.keys(runtime.sockets.clan)), sorted(morphs));
  const editions = new Map(runtime.EQUIPPABLE_BIOMASK_EDITIONS.map(row => [row.key, row]));
  const references = new Set(runtime.REFERENCE_BIOMASKS_V62.map(row => row.id));
  const preserved = new Set(runtime.PRESERVED_BIOMASKS_V62.map(row => row.id));
  const concepts = new Set(runtime.Y_A_U_T_J_A_CONCEPT_MASKS_V133.map(row => row.id));
  const family = id => references.has(id) ? 'reference-v62' : preserved.has(id) ? 'preserved-clan-v62'
    : concepts.has(id) ? 'concept-v133' : editions.has(id) ? 'edition' : id === 'elder' ? 'clan-original' : 'other-native';
  const stateColumns = styles.flatMap(style => morphs.map(morph => style + ':' + morph));
  const nativeRows = masks.map(mask => {
    const row = { family: family(mask.id), model_id: editions.get(mask.id)?.id ?? mask.id,
      edition: editions.get(mask.id)?.edition ?? '', id: mask.id, label: mask.label,
      src: runtime.hunterMaskRigPath(mask.id), initial_fit: 'existing-eye-socket-registration',
      explicit_shared_profiles: 0, browser_observed_pairs: 0, unobserved_pairs: 0 };
    row.source_git_blob = currentTree.get('public' + row.src) ?? '';
    row.source_present_in_git_tree = Boolean(row.source_git_blob);
    const observed = [], shared = [];
    for (const style of styles) for (const morph of morphs) {
      const fit = runtime.hunterMaskFitV1({ biomaskId: mask.id, bodyMorphId: morph, headStyleId: style });
      assert.ok(['inherited', 'catalogue'].includes(fit.status));
      if (fit.status === 'catalogue') shared.push(fit.key);
      const proof = byKey.get(fit.key);
      row[style + ':' + morph] = proof ? 'recorded-browser-case' : 'not-observed-in-report';
      if (proof) observed.push(fit.key);
    }
    row.explicit_shared_profiles = shared.length; row.browser_observed_pairs = observed.length;
    row.unobserved_pairs = morphs.length * styles.length - observed.length;
    row.shared_profile_keys = shared.join(';'); row.browser_observed_keys = observed.join(';');
    return row;
  }).sort((a, b) => a.id.localeCompare(b.id));
  const modularRows = runtime.USER_HUNTER_VARIANTS.map(variant => {
    const appearance = { userVariant: { variantId: variant.id, partOverrides: {} } };
    const parts = runtime.userHunterVariantParts(appearance), head = parts.find(part => part.slot === 'head');
    const mask = parts.find(part => part.slot === 'mask'), fit = runtime.userHunterBiomaskFitV1(appearance);
    assert.ok(head, 'Default preset has no head: ' + variant.id);
    const proof = fit ? byKey.get(fit.key) : null;
    return { variant_id: variant.id, label: variant.name, head_id: head.id, head_src: head.src,
      head_present_in_git_tree: currentTree.has('public' + head.src), head_git_blob: currentTree.get('public' + head.src) ?? '',
      mask_id: mask?.id ?? '', mask_src: mask?.src ?? '',
      mask_present_in_git_tree: mask ? currentTree.has('public' + mask.src) : '',
      mask_git_blob: mask ? currentTree.get('public' + mask.src) ?? '' : '',
      initial_fit: mask ? 'existing-source-bone-registration' : 'no-default-mask',
      explicit_shared_profile: fit?.status === 'catalogue', fit_key: fit?.key ?? '',
      browser_evidence: proof ? 'recorded-browser-case' : mask ? 'not-observed-in-report' : 'no-default-mask',
      proof_labels: proof?.checkLabels.join(';') ?? '', captures: proof?.captures.join(';') ?? '' };
  }).sort((a, b) => a.variant_id.localeCompare(b.variant_id));
  const nativeCases = cases.filter(item => item.kind === 'native'), modularCases = cases.filter(item => item.kind === 'modular');
  const maskParts = runtime.USER_HUNTER_PARTS.filter(part => part.slot === 'mask');
  const headParts = runtime.USER_HUNTER_PARTS.filter(part => part.slot === 'head');
  const missingModularParts = [...headParts, ...maskParts].filter(part => !currentTree.has('public' + part.src))
    .map(part => ({ id: part.id, slot: part.slot, src: part.src })).sort((a, b) => a.id.localeCompare(b.id));
  const uniqueDefaultSources = sorted(modularRows.flatMap(row => [row.head_src, row.mask_src]).filter(Boolean));
  const missingNativePaths = sorted(nativeRows.filter(row => !row.source_git_blob).map(row => row.src));
  const defaultMasked = modularRows.filter(row => row.mask_id), defaultObserved = defaultMasked.filter(row => row.browser_evidence === 'recorded-browser-case');
  const framing = report.layerChecks.filter(row => row.maskFraming).map(row =>
    ({ label: row.label, minimumMarginCssPx: Math.min(row.maskFraming.dom.margin, row.maskFraming.canvas.margin) }));
  const rawShared = JSON.parse(await readRegular('app/game/data/biomaskFitCatalogueV1.json'));
  const initialKeyCount = masks.length * morphs.length * styles.length;
  const coverage = {
    schemaVersion: 1,
    scope: 'Selectable fit inventory and historical browser-case evidence; no new rendering or artistic qualification.',
    generator: { path: scriptPath, sha256: digest(await readRegular(scriptPath)) },
    catalogueSources: { binding: 'Imported source bytes verified against the report commit and its recorded working-source hashes.',
      snapshotSha256: digest(Buffer.from(json(sources))), files: sources },
    evidence: {
      report: { path: options.report, bytes: reportBytes.length, sha256: digest(reportBytes) },
      recordedSourceCommit: report.source, generatedAt: report.generatedAt, runId: report.runId, phase: report.phase,
      sourceBinding: 'The recorded Git commit plus the report working-source SHA-256 values, not a browser run of the audit commit.',
      recordedWorkingSources: evidence.verifiedSources,
      recordedSourcesMatchCheckout: true, catalogueInputsMatchRecordedSnapshot: true,
      browserExecutedByThisAudit: false, currentCommitBrowserQualificationGranted: false,
      integrity: { workingSourcesVerified: evidence.verifiedSources.length, captureHashesAndSizesVerified: evidence.captures.size,
        originalGitBlobsRehashed: evidence.assets.size, originalBytesRehashed: evidence.originalBytes,
        originalAssetsMatchRecordedAndCurrentGitTrees: true },
      passedGroups: report.tests.length, captures: report.captures.length, layerChecks: report.layerChecks.length,
      framedMaskChecks: framing.length, minimumFramingMargin: framing.sort((a, b) => a.minimumMarginCssPx - b.minimumMarginCssPx)[0] ?? null,
      unavailableAssets: report.unavailableAssets.length, skippedCases: report.skippedCases,
    },
    sharedFitCatalogue: {
      path: 'app/game/data/biomaskFitCatalogueV1.json', schemaVersion: rawShared.schemaVersion,
      rawRecords: Object.keys(rawShared.profiles).length, normalizedRecords: Object.keys(runtime.BIOMASK_FIT_CATALOGUE_V1).length,
      keys: Object.keys(runtime.BIOMASK_FIT_CATALOGUE_V1).sort(),
      meaning: 'Explicit shared corrections only. Inherited automatic registration and temporary QA edits are not shared calibrations.',
    },
    native: {
      selectableMaskEntries: masks.length,
      uniqueResolvedSpritePaths: new Set(nativeRows.map(row => row.src)).size,
      uniqueTrackedSpriteGitBlobs: new Set(nativeRows.map(row => row.source_git_blob).filter(Boolean)).size,
      allResolvedSpritePathsPresentInGitTree: missingNativePaths.length === 0,
      distinctAlphaSilhouettesMeasuredByThisAudit: false,
      familyCounts: Object.fromEntries(sorted(nativeRows.map(row => row.family)).map(name => [name, nativeRows.filter(row => row.family === name).length])),
      editionRecords: runtime.BIOMASK_EDITIONS.length, equippableEditionEntries: editions.size,
      uniqueEditionModelIds: new Set(runtime.EQUIPPABLE_BIOMASK_EDITIONS.map(row => row.id)).size,
      bodyMorphs: morphs, headStyles: styles, referenceHeadFamilies: runtime.HUNTER_HEAD_FAMILY_V62,
      distinctReferenceHeadArtworkFamilies: new Set(Object.values(runtime.HUNTER_HEAD_FAMILY_V62)).size,
      possibleFitKeys: initialKeyCount, browserObservedKeys: nativeCases.length, keysNotObservedInReport: initialKeyCount - nativeCases.length,
      maskEntriesObservedInReport: sorted(nativeCases.map(item => item.maskId)),
      loadedMaskEntriesWithoutFitCase: masks.filter(mask => evidence.assets.has(runtime.hunterMaskRigPath(mask.id)) &&
        !nativeCases.some(item => item.maskId === mask.id)).map(mask => mask.id).sort(),
      maskAssetPathsAbsentFromCurrentGitTree: missingNativePaths,
      csv: 'native.csv',
    },
    modular: {
      bodyPresets: runtime.USER_HUNTER_VARIANTS.length, headParts: headParts.length, maskParts: maskParts.length,
      totalParts: runtime.USER_HUNTER_PARTS.length, accessoryCollections: runtime.USER_HUNTER_ACCESSORY_COLLECTIONS.length,
      uniqueHeadSpritePaths: new Set(headParts.map(part => part.src)).size,
      uniqueMaskSpritePaths: new Set(maskParts.map(part => part.src)).size,
      uniqueTrackedHeadSpriteGitBlobs: new Set(headParts.map(part => currentTree.get('public' + part.src)).filter(Boolean)).size,
      uniqueTrackedMaskSpriteGitBlobs: new Set(maskParts.map(part => currentTree.get('public' + part.src)).filter(Boolean)).size,
      uniqueDefaultHeadAndMaskSourcePaths: uniqueDefaultSources.length,
      defaultHeadAndMaskPathsAbsentFromCurrentGitTree: uniqueDefaultSources.filter(src => !currentTree.has('public' + src)),
      allHeadAndMaskPartsPresentInGitTree: missingModularParts.length === 0,
      headAndMaskPartsAbsentFromCurrentGitTree: missingModularParts,
      defaultsWithMask: defaultMasked.length, defaultsWithoutMask: modularRows.length - defaultMasked.length,
      defaultMaskedKeysObservedInReport: defaultObserved.length, defaultMaskedKeysNotObservedInReport: defaultMasked.length - defaultObserved.length,
      browserObservedKeys: modularCases.length,
      theoreticalAddressableKeys: maskParts.length * headParts.length * modularRows.length,
      theoreticalKeyFormula: 'mask parts × head parts × body presets; selectable cross-part combinations, not a count of approved designs.',
      csv: 'modular-defaults.csv',
    },
    recordedCases: cases,
    limits: [
      'The CSV states describe this report only; a recorded case is not an artistic 1:1 approval or a newly shared fit.',
      'Edition entries can share a shell or differ only by finish. They are counted as selectable IDs, not unique sculptures.',
      'Git-tree presence is distinct from a sparse working copy, successful image decoding, alpha correctness and visual approval. Only the supplied report assets are byte-rehashed.',
      'Reference Young and Huntress reuse Classic head artwork while retaining independent fit keys.',
      'The modular Cartesian product is informational; the CSV inventories complete default presets, including those without a separate mask.',
      'Equipment already painted into head or body source images remains present when separate equipment layers are hidden.',
      'Loading an asset or changing a selection without a recorded fit case does not add a covered key.',
      'The supplied report samples poses, facings and animation phases; it does not qualify every animation frame, equipment contact, full GameClient or deployment.',
      'A later source or asset change must pass these integrity checks or be accompanied by a fresh explicitly selected report.',
    ],
  };
  const nativeColumns = ['family', 'model_id', 'edition', 'id', 'label', 'src', 'source_present_in_git_tree', 'source_git_blob', 'initial_fit',
    'explicit_shared_profiles', 'browser_observed_pairs', 'unobserved_pairs', ...stateColumns, 'shared_profile_keys', 'browser_observed_keys'];
  const modularColumns = ['variant_id', 'label', 'head_id', 'head_src', 'head_present_in_git_tree', 'head_git_blob',
    'mask_id', 'mask_src', 'mask_present_in_git_tree', 'mask_git_blob', 'initial_fit',
    'explicit_shared_profile', 'fit_key', 'browser_evidence', 'proof_labels', 'captures'];
  return { coverage, outputs: { 'coverage.json': json(coverage), 'native.csv': csv(nativeColumns, nativeRows),
    'modular-defaults.csv': csv(modularColumns, modularRows) } };
}

const options = parseArgs(process.argv.slice(2));
if (options.help) {
  console.log('Usage: node ' + scriptPath + ' [--report <final-report.json>] [--write|--check production/biomask-fit-v1/audit-<name>]');
} else {
  const result = await audit(options);
  if (options.mode === 'stdout') process.stdout.write(result.outputs['coverage.json']);
  else {
    if (options.mode === 'write') await fs.mkdir(path.resolve(root, options.output), { recursive: true });
    for (const [name, bytes] of Object.entries(result.outputs)) {
      const file = options.output + '/' + name;
      if (options.mode === 'check') assert.equal((await readRegular(file)).toString(), bytes, 'Audit output is stale: ' + file);
      else await fs.writeFile(path.resolve(root, file), bytes);
    }
    console.log(JSON.stringify({ status: options.mode === 'check' ? 'PASS' : 'AUDIT_WRITTEN',
      output: options.output, native: result.coverage.native.possibleFitKeys,
      nativeObserved: result.coverage.native.browserObservedKeys,
      modularDefaults: result.coverage.modular.bodyPresets, modularObserved: result.coverage.modular.browserObservedKeys,
      explicitSharedProfiles: result.coverage.sharedFitCatalogue.normalizedRecords,
      evidenceSource: result.coverage.evidence.recordedSourceCommit }));
  }
}
