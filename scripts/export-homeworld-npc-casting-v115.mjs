import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {homeworldQaModelV64} from './homeworld-qa-model-v64.mjs';
import {loadBrowserEvidenceV115, browserEvidenceColumnsV115, browserEvidenceQaRowsV115} from './homeworld-npc-browser-evidence-v115.mjs';

const root = process.cwd();
const readJson = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const readText = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const api = homeworldQaModelV64(root, ['homeworldNpcVariantsV84.ts', 'homeworldNpcCastingV115.ts', 'homeworldClanCastingV115.ts']);
const cast = readJson('app/game/data/homeworldNpcCastV115.json').cast;
const history = readJson('tests/fixtures/homeworld-npc-assignments-before-v115.json');
const options = readJson('docs/homeworld-clan-source-options-v115.json').options;
const variantManifest = readJson('app/game/data/homeworldNpcVariantsV84.json');
const clanManifest = readJson('app/game/data/homeworldClanCastingV115.json');
const publicLife = readJson('app/game/data/homeworldPublicLifeV112.json');
const variantById = new Map(variantManifest.variants.map(variant => [variant.id, variant]));
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
assert.match(sourceCommit, /^[a-f0-9]{40}$/);
const registryQaUrl = 'https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/46867448041';
const registryQaCommit = '10a650e1030200dd5a605152711ca4e381d85a12';
const loreReference = 'docs/campagne/BIBLE_DE_CAMPAGNE.md; docs/campagne/planetes-tribus/TRIBUS.md';
const existingById = new Map(api.HOMEWORLD_NPC_CAST_V84.map(actor => [actor.id, actor]));

assert.equal(cast.length, 50);
assert.equal(api.HOMEWORLD_NPC_SUPPLEMENTAL_CAST_V115.length, 50);
assert.equal(new Set(cast.map(actor => actor.id)).size, 50);
assert.equal(options.length, 190);
assert.equal(new Set(options.map(option => option.sourceId)).size, 190);
assert.equal(new Set(options.map(option => option.sha256)).size, 190);
assert.equal(api.HOMEWORLD_CLAN_NPC_SOURCES_V115.length, 10);
assert.equal(variantManifest.variants.length, 640);
assert.equal(api.HOMEWORLD_NPC_VARIANT_CATALOGUE_V84.rejected.length, 0);
assert.equal(api.HOMEWORLD_NPC_SUPPLEMENTAL_CATALOGUE_V115.rejected.length, 0);
assert.equal(api.HOMEWORLD_CLAN_CASTING_CATALOGUE_V115.rejected.length, 0);

const villageModule = 'app/game/systems/homeworldVillageServiceNpcsV115.ts';
const capitalModule = 'app/game/systems/homeworldCapitalPopulationV115.ts';
const regionScene = 'app/game/HomeworldRegionV68.tsx';
const worldScene = 'app/game/HomeworldWorldSceneV77.tsx';
const civilianScene = 'app/game/HomeworldCivilianV72.tsx';
const regionCode = readText(regionScene).replace(/\s+/g, '');
const worldCode = readText(worldScene);
const civilianCode = readText(civilianScene);
const nativeVariantConnected = readText('app/game/HomeworldNpcSpriteV84.tsx').includes('homeworldNpcVariantV115');
const nativeClanConnected = readText('app/game/HomeworldClanNpcSpriteV115.tsx').includes('homeworldClanNpcSourceV115');
const villageApi = fs.existsSync(path.join(root, villageModule))
  ? homeworldQaModelV64(root, ['homeworldVillageServiceNpcsV115.ts']) : null;
const capitalApi = fs.existsSync(path.join(root, capitalModule))
  ? homeworldQaModelV64(root, ['homeworldCapitalPopulationV115.ts', 'homeworldUrbanPopulationV78.ts']) : null;
const villageById = new Map([
  ...(villageApi?.HOMEWORLD_VILLAGE_SERVICE_NPCS_V115 ?? []),
  ...(villageApi?.HOMEWORLD_VILLAGE_SPECIALISTS_V115 ?? []),
].map(actor => [actor.id, actor]));
const capitalById = new Map((capitalApi?.HOMEWORLD_CAPITAL_POSTS_V115 ?? []).map(actor => [actor.id, actor]));
const capitalActorIds = new Set((capitalApi?.HOMEWORLD_URBAN_EXTRAS_V78 ?? []).map(actor => actor.id));
const regionApi = homeworldQaModelV64(root, ['homeworldRegionsV68.ts']);
const regions = regionApi.HOMEWORLD_REGIONS_V68;
const buildingNames = {hall: 'Hall du clan', forge: 'Forge', clinic: 'Maison des soins', archive: 'Archives'};
const publicSourceUrl = src => src
  ? 'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/' + sourceCommit + '/public' + src : '';

function sceneBinding(actor) {
  const local = villageById.get(actor.id) ?? capitalById.get(actor.id);
  if (!local) return {status: 'pending-scene-module', local: null};
  const sourceRole = local.variantRole ?? local.role;
  const host = actor.source === 'village-interior-host-v115';
  const sceneWired = actor.regionId === 'capital'
    ? capitalActorIds.has(actor.id) && worldCode.includes('homeworldCapitalVariantRoleV115')
      && civilianCode.includes('variantRole')
    : host
      ? regionCode.includes('drawSupplementalNpc(serviceHost)') && regionCode.includes('data-region-service-host')
      : regionCode.includes('HOMEWORLD_VILLAGE_SPECIALISTS_V115') && regionCode.includes('data-region-specialist');
  if (sourceRole !== actor.role || (local.regionId && local.regionId !== actor.regionId)
    || (actor.clanId && local.clanId !== actor.clanId)) {
    return {status: 'scene-identity-or-role-mismatch', local};
  }
  const wired = sceneWired && nativeVariantConnected && (!host || nativeClanConnected);
  return {status: wired ? 'code-mounted' : 'renderer-wiring-not-confirmed', local};
}

const newActors = cast.map(actor => {
  const fallback = api.homeworldNpcVariantV115(actor.id);
  assert(fallback, actor.id + ' requires its exact V84 profession');
  assert.equal(fallback.role, actor.role);
  const native = api.homeworldClanNpcSourceV115(actor.id, actor.regionId);
  const selected = native ?? variantById.get(fallback.id);
  assert(selected);
  assert.match(selected.sha256, /^[a-f0-9]{64}$/);
  const mount = sceneBinding(actor);
  const local = mount.local;
  const village = regions[actor.regionId];
  const origin = actor.originCommunity ?? village?.clan ?? actor.clanId ?? '';
  const place = actor.regionId === 'capital'
    ? 'Capitale / ' + (local?.districtId ?? actor.groupId)
    : (village?.village ?? actor.regionId) + ' / ' + (buildingNames[actor.buildingId] ?? 'Poste professionnel extérieur');
  return {
    npcId: actor.id, displayName: local?.displayName ?? local?.label ?? actor.occupation ?? actor.role,
    regionId: actor.regionId, location: place, levelId: local?.levelId ?? (actor.buildingId ? 'interior:' + actor.buildingId : 'village'),
    positionX: local?.point?.x ?? null, positionY: local?.point?.y ?? null,
    approachX: local?.approach?.x ?? null, approachY: local?.approach?.y ?? null,
    clanId: actor.clanId ?? '', tribeId: actor.tribeId ?? '', originCommunity: origin,
    presenceStatus: actor.presenceStatus ?? 'local-civic-host', role: actor.role, groupId: actor.groupId,
    sourceId: selected.id, sourcePath: selected.src, sourceSha256: selected.sha256,
    sourceUrl: publicSourceUrl(selected.src), sourceKind: native ? 'clans-v5-native-static' : 'v84-native-static',
    sourceRole: native?.sourceRole ?? actor.role, fallbackSourceId: fallback.id, fallbackSourcePath: fallback.src,
    motionStatus: selected.motionStatus, identityStatus: actor.identityStatus,
    loreStatus: 'original-project; canonical-1-to-1-not-certified', loreReference: actor.loreReference ?? loreReference,
    sceneRegistry: actor.regionId === 'capital' ? capitalModule : villageModule,
    scenePath: actor.regionId === 'capital' ? worldScene : regionScene,
    integrationStatus: mount.status,
    technicalQa: 'registry-contracts-passed-on-' + registryQaCommit.slice(0, 7),
    technicalQaEvidence: registryQaUrl,
    pixelQa: native ? 'sha256-and-alpha16-passed-on-' + registryQaCommit.slice(0, 7) : 'native-sha256-recorded; recheck-in-scene-QA',
    browserQa: 'not-recorded-by-this-export', humanArtReview: 'not-recorded',
    canonicalFidelity: 'not-certified-1-to-1',
  };
});

const historical = history.assignments.map(previous => {
  const actor = existingById.get(previous.id);
  assert(actor, previous.id);
  const variant = api.homeworldNpcVariantV115(previous.id);
  assert.equal(variant?.id ?? null, previous.variantId, previous.id + ' changed since the frozen baseline');
  const source = variant ? variantById.get(variant.id) : null;
  const post = capitalById.get(previous.id);
  return {
    npcId: previous.id, regionId: actor.groupId === 'city' ? 'capital' : actor.groupId.replace(/^region:/, ''),
    role: actor.role, groupId: actor.groupId, occupation: actor.occupation ?? '',
    location: post ? 'Capitale / ' + post.districtId : '', levelId: post?.levelId ?? '',
    positionX: post?.point?.x ?? null, positionY: post?.point?.y ?? null,
    workstationStatus: post ? 'existing-actor-post-updated-v115' : 'no-relocation-recorded-by-this-export',
    workstationIntegrationStatus: post ? capitalActorIds.has(previous.id) && nativeVariantConnected
      ? 'code-mounted' : 'not-in-compiled-urban-population' : 'not-reassigned-by-v115',
    sourceId: variant?.id ?? '', sourcePath: variant?.src ?? '', sourceSha256: source?.sha256 ?? '',
    sourceUrl: publicSourceUrl(variant?.src), frozenVariantId: previous.variantId ?? '',
    historicalAllocationUnchanged: true,
    integrationStatus: 'historical-allocation-preserved',
    motionStatus: variant?.motionStatus ?? 'original-narrative-source-preserved',
    motionPolicy: 'mobile-actors-retain-native-cycle; static-source-only-when-authorized',
    loreStatus: 'historical-identity-status-unchanged; no-canonical-recertification',
    technicalQa: 'current-assignment-matches-frozen-baseline',
    browserQa: 'not-recorded-by-this-export', humanArtReview: 'not-recorded',
  };
});
assert.equal(historical.length, 444);

const clanOptions = options.map(option => ({
  sourceId: option.sourceId, identityId: option.identityId, clanId: option.clanId, regionId: option.regionId,
  sourceRole: option.sourceRole, lifeStage: option.lifeStage, sourcePath: option.src,
  archivePath: option.sourcePath, sourceSha256: option.sha256, sourceUrl: publicSourceUrl(option.src),
  sourceWidth: option.sourceWidth, sourceHeight: option.sourceHeight,
  sourceArchive: 'YAUTJA_V5_10_CLANS_190_PNJ.zip', identityStatus: option.identityStatus,
  optionStatus: option.status, reason: option.reason, npcId: option.npcId ?? '',
  integrationStatus: option.npcId ? newActors.find(actor => actor.npcId === option.npcId)?.integrationStatus ?? 'binding-missing' : 'reserved-option-no-actor-bound',
  motionStatus: option.motionStatus, canonicalFidelity: option.canonicalFidelity,
  technicalQa: option.npcId ? 'source-sha256-and-alpha16-passed-on-' + registryQaCommit.slice(0, 7) : 'catalogue-identity-and-sha256-matched; no-runtime-cast',
  browserQa: 'not-recorded-by-this-export', humanArtReview: 'not-recorded',
}));
assert.equal(clanOptions.filter(option => option.npcId).length, 10);
assert.equal(clanOptions.filter(option => !option.npcId).length, 180);

const rules = [
  {id: 'R01', scope: 'historical-444', rule: 'Keep every historical actor ID, role and original V84 assignment; protect both narrative bodies.', status: 'current-allocations-verified', evidence: 'tests/fixtures/homeworld-npc-assignments-before-v115.json'},
  {id: 'R02', scope: 'library-640', rule: '640 static files are 32 families of 20 variants, not 640 named inhabitants.', status: 'inventory-distinct-from-population', evidence: 'app/game/data/homeworldNpcVariantsV84.json'},
  {id: 'R03', scope: 'clan-options-190', rule: '190 original project casting options: ten selected own-clan hall appearances and 180 reserved options.', status: 'ten-bound; one-hall-per-clan', evidence: 'docs/homeworld-clan-source-options-v115.json'},
  {id: 'R04', scope: 'native-motion', rule: 'Moving actors keep native walking cycles, including pauses on routes; a single pose is never a walk cycle.', status: 'renderer-contract; browser-not-certified-by-export', evidence: 'app/game/HomeworldNpcSpriteV84.tsx'},
  {id: 'R05', scope: 'clan-identity', rule: 'A drawing labelled clan chief gives no canonical person, royal rank, player reward or authority by default; no loyal Bad Blood casting.', status: 'explicit-actor-and-own-clan-bindings', evidence: 'app/game/systems/homeworldClanCastingV115.ts'},
  {id: 'R06', scope: 'native-anchors', rule: 'Preserve source PNG bytes and full canvas. Alpha16 is measured; centre of feet and body top are visual estimates, indicative tolerance ±12 source pixels.', status: 'technical-metrology; art-review-not-promoted', evidence: 'docs/qa/homeworld-clan-casting-v115-visual-anchors.json'},
  {id: 'R07', scope: 'community-origins', rule: 'Capital SLUMS court differs from thermal-caves enclave. Caldera and Watchers professionals are visitors; their origin hubs remain separate authored work.', status: 'original-project-context-explicit', evidence: 'docs/campagne/planetes-tribus/RACCORD_EXISTANT.json'},
  {id: 'R08', scope: 'public-life-v112', rule: 'Seven public-life actors already render outside the V84 cast; retain their native motion and do not count them as seven new V115 actors.', status: 'separate-existing-population', evidence: 'app/game/systems/homeworldPublicLifeV112.ts'},
  {id: 'R09', scope: 'existing-watch-and-ship', rule: 'Ten existing regional V86 watchers and six existing clan-ship crew are not new inhabitants in this lot; retain their current identities.', status: 'existing-actors-not-duplicated', evidence: 'docs/homeworld-npc-casting-v115.md'},
  {id: 'R10', scope: 'canonical-fidelity', rule: 'The ten cultural clans and new civic actors are original project material; no canonical 1:1 certification is inferred from filenames, poses or QA passes.', status: 'not-certified-1-to-1', evidence: loreReference},
];
const mountedActors = newActors.filter(actor => actor.integrationStatus === 'code-mounted').length;
const historicalPosts = historical.filter(actor => actor.workstationStatus === 'existing-actor-post-updated-v115');
const mountedHistoricalPosts = historicalPosts.filter(actor => actor.workstationIntegrationStatus === 'code-mounted').length;
const qa = [
  {id: 'registry-contracts', level: 'automated-rules', status: 'passed', scope: registryQaCommit, evidence: registryQaUrl, limits: '16 tests, strict types and lint for registry modules; scene/browser behavior is a separate qualification.'},
  {id: 'source-pixels-10', level: 'native-pixels', status: 'passed', scope: 'ten-selected-V5-PNGs', evidence: registryQaUrl, limits: 'Original SHA256, dimensions and alpha16; anatomical X/top remain visual estimates, without human art approval.'},
  {id: 'scene-mounting', level: 'static-code-inspection', status: mountedActors === 50 ? 'passed' : 'pending', scope: sourceCommit, evidence: villageModule + '; ' + capitalModule, limits: mountedActors + '/50 IDs found with matching profession/region and renderer wiring; static code evidence does not certify browser behavior.'},
  {id: 'historical-workstations', level: 'static-code-inspection', status: historicalPosts.length === 4 && mountedHistoricalPosts === 4 ? 'passed' : 'pending', scope: sourceCommit, evidence: capitalModule, limits: mountedHistoricalPosts + '/4 existing animal-workstation IDs retained in the compiled urban population; no new actors counted.'},
  {id: 'browser', level: 'browser', status: 'not-recorded', scope: 'V115-scenes', evidence: '', limits: 'This export does not infer a browser pass from a registry or static renderer check.'},
  {id: 'human-art', level: 'human-art-review', status: 'not-recorded', scope: 'source-art-and-world-placement', evidence: '', limits: 'Technical alpha/socket checks and agent visual inspection are not a recorded human approval.'},
  {id: 'canonical-1-to-1', level: 'canonical-fidelity', status: 'not-certified', scope: 'original-project-clans-and-civic-actors', evidence: loreReference, limits: 'Original lore expansions remain declared original; no source claims full canonical certification.'},
];
const report = {
  schemaVersion: 1, sourceCommit, generatedFor: '2026-12-02',
  summary: {
    historicalActors: 444, historicalAllocationsUnchanged: historical.length,
    newActors: 50, codeMountedNewActors: mountedActors, pendingSceneActors: 50 - mountedActors,
    historicalWorkstationPosts: historicalPosts.length, codeMountedHistoricalWorkstations: mountedHistoricalPosts,
    clanOptions: 190, activeClanBindings: 10, reservedClanOptions: 180,
    v84VariantFiles: variantManifest.variants.length, v84RoleFamilies: api.HOMEWORLD_NPC_VARIANT_ROLES_V84.length,
    existingPublicActorsOutsideV84: publicLife.inhabitants.length,
    registryQaSourceCommit: registryQaCommit, registryQaUrl,
    browserQa: 'not-recorded-by-this-export', humanArtReview: 'not-recorded', canonicalFidelity: 'not-certified-1-to-1',
    sourceOptionsIndex: clanManifest.sourceOptionsIndex,
  },
  newActors, clanOptions, historical, rules, qa,
};

const args = process.argv.slice(2);
let output = 'production/INTEGRATION_PNJ_20261202.json', stdout = false, requireMounted = false, browserEvidenceManifest = null;
for (let index = 0; index < args.length; index++) {
  if (args[index] === '--json-stdout') stdout = true;
  else if (args[index] === '--require-mounted') requireMounted = true;
  else if (args[index] === '--browser-evidence' && args[index + 1]) browserEvidenceManifest = args[++index];
  else if (args[index] === '--output' && args[index + 1]) output = args[++index];
  else throw new Error('Unsupported or incomplete argument: ' + args[index]);
}
if (requireMounted) {
  assert.equal(mountedActors, 50, 'All 50 scene bindings must be assembled before final integration export');
  assert.equal(historicalPosts.length, 4, 'All four existing animal-workstation records must remain present');
  assert.equal(mountedHistoricalPosts, 4, 'All four existing animal-workstation IDs must remain in the compiled urban population');
}
if (browserEvidenceManifest) {
  const evidenceActors = [...newActors, ...historical].map(actor => ({
    ...actor, fallbackSourceSha256: variantById.get(actor.fallbackSourceId)?.sha256 ?? '',
  }));
  const records = loadBrowserEvidenceV115({root, manifestFile: browserEvidenceManifest, actors: evidenceActors});
  for (const actor of [...newActors, ...historical]) {
    Object.assign(actor, browserEvidenceColumnsV115(records, actor.npcId));
  }
  for (const option of clanOptions) if (option.npcId) {
    Object.assign(option, browserEvidenceColumnsV115(records, option.npcId));
  }
  qa.push(...browserEvidenceQaRowsV115(records));
  const pending = newActors.filter(actor => actor.browserQa === 'pending-scenarios-at-recorded-source').length;
  Object.assign(report.summary, {
    browserQa: 'individual-scenario-evidence-recorded; no-global-pass-inferred',
    browserEvidenceManifest,
    browserQaPassedNewActors: newActors.filter(actor => actor.browserQa === 'passed-scenarios-at-recorded-source').length,
    browserQaPendingNewActors: pending,
    browserQaUnrecordedNewActors: newActors.filter(actor => actor.browserQa === 'not-recorded-by-this-export').length,
    browserQaPassedHistoricalActors: historical.filter(actor => actor.browserQa === 'passed-scenarios-at-recorded-source').length,
  });
  const browser = qa.find(row => row.id === 'browser');
  Object.assign(browser, {
    status: 'individual-scenario-evidence-recorded', scope: 'Source commits and each scenario retained in the following QA rows',
    evidence: browserEvidenceManifest,
    limits: pending + ' new actors still have an incomplete supplied scenario; no overall report pass, production, human-art or canonical approval inferred.',
  });
}
const text = JSON.stringify(report, null, 2) + '\n';
if (stdout) process.stdout.write(text);
else {
  fs.mkdirSync(path.dirname(path.resolve(root, output)), {recursive: true});
  fs.writeFileSync(path.resolve(root, output), text);
  console.log(JSON.stringify({output, ...report.summary}));
}
