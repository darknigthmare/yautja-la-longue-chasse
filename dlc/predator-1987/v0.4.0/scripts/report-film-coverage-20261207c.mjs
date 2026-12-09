import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {resolve, dirname, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import * as Art from '../src/art-runtime.mjs';
import * as Film from '../src/film-completion.mjs';

// Incremental source audit. Never rewrites historical reports, engine files or image bytes.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), option = args.indexOf('--inventory');
if (args.some(arg => arg.startsWith('--') && arg !== '--inventory')) throw new Error('Supported option: --inventory <path>');
const inventoryPath = option >= 0 ? resolve(process.cwd(), args[option + 1] || '') : resolve(root, 'docs/FILM_COMPLETION_ASSETS_20261207C.json');
const read = path => readFileSync(resolve(root, path));
const json = path => JSON.parse(read(path));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const unique = values => [...new Set(values)].sort();
const clone = value => JSON.parse(JSON.stringify(value));
const countBy = (values, key) => values.reduce((counts, value) => (counts[value[key]] = (counts[value[key]] || 0) + 1, counts), {});
const baselinePath = 'docs/SCENE_COVERAGE_CONTINUATION_20261207B.json';
const sourcePaths = [baselinePath, 'docs/FILM_SCENE_AUDIT_20261205.json', 'src/art-runtime.mjs',
  'src/film-completion.mjs', 'src/browser-engine.js', 'src/art-manifest.json', 'src/game-data.json', 'src/art-sequences.json'];
const snapshots = sourcePaths.map(path => ({path, sha256: hash(read(path))}));
const inventoryBytes = readFileSync(inventoryPath), supplied = JSON.parse(inventoryBytes);
const inputs = Array.isArray(supplied) ? supplied : supplied.assets;
assert.ok(Array.isArray(inputs) && inputs.length, 'An explicit batch inventory is required.');
const baseline = json(baselinePath), audit = json('docs/FILM_SCENE_AUDIT_20261205.json');
const manifest = json('src/art-manifest.json'), data = json('src/game-data.json');
const sequences = manifest.sequences || json('src/art-sequences.json').sequences;
const engine = read('src/browser-engine.js').toString();
const manifestById = new Map(Art.normalizeArtManifest(manifest).map(asset => [asset.id, asset]));
const oldById = new Map(baseline.assetInventory.map(asset => [asset.id, asset]));
const historicalIds = unique(audit.scenes.flatMap(scene => scene.requiredAssetCandidates));
assert.deepEqual(unique(baseline.candidateAliases.map(row => row.candidateId)), historicalIds);
assert.equal(historicalIds.length, 246, 'Do not silently expand the original audit with new concepts.');
const active = id => {
  const item = manifestById.get(id);
  return !!item && item.enabled !== false && item.runtimeUsage !== 'gallery-only' && existsSync(resolve(root, item.path));
};
const entries = new Map([...manifestById].filter(([id]) => active(id)).map(([id, asset]) => {
  const bytes = read(asset.path);
  return [id, {asset, image: {naturalWidth: bytes.readUInt32BE(16), naturalHeight: bytes.readUInt32BE(20)}}];
}));
const SPRITES = {get: id => entries.get(id) || null};
const batch = inputs.map(item => {
  const id = item.id || item.assetId, asset = manifestById.get(id);
  const path = item.nativePath || asset?.path || 'assets/' + id + '.png';
  const provenancePath = item.provenance || 'art-source/' + id + '.json';
  const bytes = read(path), provenance = json(provenancePath), actualSha256 = hash(bytes);
  const references = item.references || provenance.references || [];
  const limitations = unique([item.limitations, provenance.limitations, provenance.notesFr, provenance.filmFidelity]
    .flatMap(value => Array.isArray(value) ? value : typeof value === 'string' ? [value] : []).filter(Boolean));
  assert.equal(bytes.subarray(1, 4).toString(), 'PNG', 'Expected native PNG: ' + id);
  return {id, label: item.label || asset?.label || id, path, provenancePath,
    sha256: actualSha256, inventorySha256: item.sha256 || null, manifestSha256: asset?.sha256 || null,
    hashMatches: (!item.sha256 || item.sha256 === actualSha256) && (!asset?.sha256 || asset.sha256 === actualSha256),
    provenanceSha256: hash(read(provenancePath)), width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20),
    pngColorType: bytes[25], alphaExtremaFromProvenance: provenance.alphaExtrema || (provenance.output?.alphaMin !== undefined ? [provenance.output.alphaMin, provenance.output.alphaMax] : null),
    enabled: active(id), runtimeUsage: asset?.runtimeUsage || item.runtimeUsage || null, manifestPresent: !!asset,
    newlyProducedSinceBaseline: !oldById.has(id), references, limitations: Array.isArray(limitations) ? limitations : [limitations],
    humanValidated: false, canonical1to1Validated: false, frames: item.frames || provenance.frames || 1,
    sourceRouteKeys: [], browserVerifiedByThisTool: false};
});
const batchById = new Map(batch.map(asset => [asset.id, asset]));
const blockedGenerationAttempts = (Array.isArray(supplied) ? [] : supplied.blockedGenerationAttempts || []).map(attempt => {
  assert.equal(attempt.pngProduced, false, 'A blocked attempt must not be counted as a produced PNG.');
  assert.ok(!batchById.has(attempt.id), 'A blocked attempt cannot also be a selected batch asset.');
  const provenanceBytes = read(attempt.provenance), provenance = JSON.parse(provenanceBytes);
  assert.equal(provenance.status, 'generation-blocked');
  assert.equal(provenance.pngProduced, false);
  assert.equal(provenance.retryAttempted, false);
  const provenanceSha256 = hash(provenanceBytes);
  snapshots.push({path: attempt.provenance, sha256: provenanceSha256});
  return {...clone(attempt), provenanceSha256};
});
const campaigns = [data.prologue, ...data.campaigns].filter(Boolean);
const chapters = campaigns.flatMap(campaign => campaign.chapters.map(chapter => ({campaignId: campaign.id, chapter})));
const chapterById = new Map(chapters.map(row => [row.chapter.id, row]));
const locationById = new Map(data.locations.map(location => [location.id, location]));
const chapterStepCount = chapters.reduce((count, row) => count + row.chapter.steps.length, 0);
assert.equal(chapterStepCount, baseline.summary.chapterStepCountInspected, 'Campaign steps changed since candidate8.');
function between(from, to) {
  const start = engine.indexOf(from), end = engine.indexOf(to, start);
  assert.ok(start >= 0 && end > start, 'Missing production source region: ' + from);
  return engine.slice(start, end);
}
const noopContext = () => new Proxy({globalAlpha: 1}, {get(target, key) {
  return key in target ? target[key] : () => undefined;
}});
const routes = [], routeKeys = new Set(), allPlanRows = [], proceduralRoutes = [];
function record(asset, sample, channel, details = {}) {
  const key = sample.sourceStateKey + '|' + channel + '|' + asset;
  if (routeKeys.has(key)) return;
  routeKeys.add(key);
  const row = {assetId: asset, sourceStateKey: sample.sourceStateKey, campaignId: sample.campaignId,
    chapterId: sample.chapterId, stepIndex: sample.stepIndex, cinematicId: sample.cinematicId || null,
    channel, sourceExecuted: true, browserRendered: false, ...details};
  allPlanRows.push(row);
  if (batchById.has(asset)) routes.push(row);
}
const detailSource = between('function drawSceneDetails()', 'function drawCharacterSprite(');
function inspectPlan(sample) {
  const context = chapterById.get(sample.chapterId);
  assert.ok(context, 'Unknown chapter in baseline routing: ' + sample.chapterId);
  const chapter = context.chapter, location = locationById.get(chapter.location);
  const state = {...sample.stateParameters, stepIndex: sample.stepIndex, hasAsset: active,
    assetBounds: id => entries.get(id)?.asset.bounds};
  const base = Art.sceneArtPlan(location, chapter, state);
  const plan = Film.completeFilmArtPlan(base, location, chapter, state);
  for (const link of plan.links || []) proceduralRoutes.push({sourceStateKey: sample.sourceStateKey,
    chapterId: sample.chapterId, stepIndex: sample.stepIndex, cinematicId: sample.cinematicId || null,
    link: clone(link), sourcePlanExecuted: true, browserRendered: false});
  if (plan.background && active(plan.background)) record(plan.background, sample, 'background');
  const grouped = new Map();
  for (const prop of plan.props || []) {
    if (prop.depth === 'detail' || !Art.mayRenderSceneProp(manifestById.get(prop.asset), prop)) continue;
    const previous = grouped.get(prop.asset);
    if (previous) previous.instances++;
    else grouped.set(prop.asset, {instances: 1, placement: prop});
  }
  for (const [asset, value] of grouped) record(asset, sample, 'scene-prop', value);
  // Execute the current detail renderer at each actual interaction position.
  // Merely appearing in a plan does not prove a card survives its group/priority rules.
  for (const x of unique((plan.props || []).filter(prop => prop.depth === 'detail').map(prop => prop.x))) {
    const S = {x}, ctx = noopContext();
    const env = {Art, S, ctx, SPRITES, canvas: {width: 1280, height: 720}, currentArtPlan: () => plan,
      chapter: () => chapter,
      sprite(id, px, py, height, options) {
        if (!active(id)) return false;
        record(id, sample, 'detail-renderer', {interactionX: x, placement: {x: px, y: py, height, ...options}});
        return true;
      }};
    runInNewContext(detailSource + '\nglobalThis.inspect=drawSceneDetails;', env);
    env.inspect();
  }
}
const planSamples = baseline.chapterStepRouting.map(row => ({...row, stateParameters: clone(row.stateParameters)}));
for (const row of chapters.filter(row => row.chapter.id === 'H03')) {
  for (let stepIndex = 0; stepIndex < row.chapter.steps.length; stepIndex++) for (const elapsed of [0, .8, 2.5]) {
    planSamples.push({sourceStateKey: 'H03:' + stepIndex + '@vulture-' + elapsed, campaignId: row.campaignId,
      chapterId: 'H03', stepIndex, stateParameters: {stepIndex, playerX: 1200, vultureFlightElapsed: elapsed}});
  }
}
for (const sample of planSamples) inspectPlan(sample);
for (const sample of baseline.cinematicRouting) inspectPlan(sample);
const reviewSamples = [];
for (const location of data.locations) {
  const chapter = {id: 'REVIEW-' + location.id, location: location.id}, sample = {
    sourceStateKey: chapter.id, chapterId: chapter.id, campaignId: 'review', stepIndex: 0};
  const state = {stepIndex: 0, hasAsset: active, assetBounds: id => entries.get(id)?.asset.bounds};
  const plan = Film.completeFilmArtPlan(Art.sceneArtPlan(location, chapter, state), location, chapter, state);
  reviewSamples.push({locationId: location.id, selectedBatchIds: unique(plan.props.filter(prop => batchById.has(prop.asset) && active(prop.asset)).map(prop => prop.asset))});
}
const actorSource = between('function spawnActors()', 'function stepSatisfied(')
  + between('function laneY(', 'function carriedGroupPlacement(')
  + between('function drawActors()', 'function drawHuman(');
for (const chapterId of ['H05', 'P02']) {
  const {campaignId, chapter} = chapterById.get(chapterId), location = locationById.get(chapter.location);
  for (let stepIndex = 0; stepIndex < chapter.steps.length; stepIndex++) {
    const sample = {sourceStateKey: chapterId + ':' + stepIndex + '@enemy-variants', campaignId, chapterId, stepIndex};
    const S = {campaignId, stepIndex, x: 150, camera: 0, facing: 1, lane: 0, enemies: [], targets: [],
      motionDistance: 0, moving: false, playerAction: null};
    const env = {Art, S, SPRITES, chapter: () => chapter, loc: () => location, worldX: x => x,
      canopySurfaceY: () => 400, isHelicopterScene: () => false, carriedGroupPlacement: () => null,
      targetActorScale: target => target.id === 'jungle-hunter' ? 1 : .9, drawPredator() {}, sprite() {},
      drawHuman(x, y, scale, color, kind, facing) {
        const id = Art.characterArtId(kind, {chapterId, stepIndex}).find(active);
        if (id) record(id, sample, 'actor-renderer', {kind, x, y, scale, facing});
      }};
    runInNewContext(actorSource + '\nglobalThis.spawn=spawnActors;globalThis.inspect=drawActors;', env);
    env.spawn(); env.inspect();
  }
}
const eventSource = between('function damageActor(', 'function update(dt)')
  + between('function drawEffects()', 'function drawThermalOverlay(');
const eventChecks = [];
for (const options of [{}, {kind: 'bullet'}, {amount: 1}, {mode: 'pause'}, {chapterId: 'H08'}]) {
  const chapterId = options.chapterId || 'H05', S = {mode: options.mode || 'play', campaignId: 'human',
    x: 500, facing: 1, kills: 0, effects: [], playerAction: null};
  const sample = {sourceStateKey: chapterId + ':0@grenade-death', chapterId, campaignId: 'human', stepIndex: 0};
  const target = {id: 'g1', kind: 'guerrilla', x: 760, lane: 0, hp: 2, alive: true};
  const env = {S, ctx: noopContext(), chapter: () => ({id: chapterId}), worldX: x => x,
    showToast() {}, charById: () => null, TROPHY_TARGETS: new Set(), progress: {trophies: []}, saveProgress() {},
    sprite(id, x, y, height, options) { if (!active(id)) return false; record(id, sample, 'event-renderer', {x, y, height, ...options}); return true; }};
  runInNewContext(eventSource + '\nglobalThis.damage=damageActor;globalThis.inspect=drawEffects;', env);
  env.damage(target, options.amount || 2, options.kind || 'grenade'); env.inspect();
  eventChecks.push({chapterId, mode: S.mode, kind: options.kind || 'grenade', damage: options.amount || 2,
    airborneEffects: S.effects.filter(effect => effect.type === 'guerrillaAirborne').length});
}
assert.equal(eventChecks[0].airborneEffects, 1);
assert.ok(eventChecks.slice(1).every(row => row.airborneEffects === 0));

// Only these reference-supported aliases change. No fuel, trigger or laser PNG is invented.
const aliasChanges = {
  bottles: [['briefing-bottles'], 'independent_static_candidate', 'Bouteille brune et verre autonomes en vue de détail ; marque et faces masquées non validées.'],
  green_lamp: [['briefing-green-lamp'], 'independent_static_candidate', 'Lanterne à pression autonome, pas une lampe électrique moderne ; détails masqués reconstruits.'],
  ceiling_fan: [['briefing-ceiling-fan'], 'independent_static_candidate', 'Ventilateur autonome fixe en détail ; aucune rotation dessinée.'],
  guerrilla_rifleman: [['guerrilla-straw-hat', 'guerrilla-olive-beret', 'guerrilla-machine-gunner', 'guerrilla-camp-camo'], 'independent_static_candidate', 'Quatre tenues supplémentaires attestées. Corps complets partiellement reconstruits, poses fixes, visages et armes sans validation humaine1:1.'],
  guerrilla_straw_hat: [['guerrilla-straw-hat'], 'independent_static_candidate', 'Chapeau et costume guidés par128/130 ; distinguer la disponibilité du PNG de sa présence dans le beat de reconnaissance.'],
  guerrilla_sentry: [['guerrilla-straw-hat'], 'related_static_substitute', 'Sentinelle attestée dans128/130 ; posture complète reconstruite et route à contrôler par beat.'],
  jungle_trunk_moss: [['jungle-moss-trunk'], 'related_static_substitute', 'Tronc autonome depuis225 ; ne certifie pas la géométrie du tronc du crash.'],
  leaf_cover: [['trap-leaf-cover'], 'independent_static_candidate', 'Feuilles autonomes du piège ; déclencheur, fils et déplacement des feuilles ne sont pas prouvés par ce PNG.'],
  leaf_occluder: [['jungle-heart-leaf'], 'independent_static_candidate', 'Grande feuille guidée par430 ; aucune animation de déformation.'],
  medical_tools: [['medical-oval-instrument-large', 'medical-oval-instrument-small', 'medical-surgical-clamp', 'medical-veterinary-injector'], 'independent_static_candidate', 'Quatre outils isolés visibles en cartes de détail ; prise, manipulation et rangement ne sont pas animés.'],
  healing_tool: [['medical-surgical-clamp', 'medical-veterinary-injector'], 'independent_static_candidate', 'Outils isolés et poses de soin préexistantes ; manipulation articulée complète non réalisée.'],
  hunter_perch: [['medical-tree-perch'], 'independent_static_candidate', 'Couverture partielle : fourche locale attestée par350, coupe basse poursuivie hors écran. Arbre entier, hauteur et faces cachées non validés.'],
  hanging_remains: [['previous-team-hanging-shadow'], 'related_static_substitute', 'Adaptation partielle en ombre distante de trois silhouettes suspendues d’après093. Les détails anatomiques et graphiques du plan ne sont pas reproduits ; aucune correspondance1:1 revendiquée.'],
  trophy_branch: [['previous-team-support-branch'], 'independent_static_candidate', 'Support nu autonome guidé par093, attaché visuellement à l’adaptation en ombre. Géométrie et parties hors cadre reconstruites ; attaches précises non validées.'],
  willys_pickup_pump: [['guerrilla-pickup-on-blocks', 'camp-pump-outflow'], 'related_static_substitute', 'Pickup sur cales, pompe existante et eau autonome. Courroie calculée par le moteur ; transmission réelle et dimensions métriques non validées.'],
  pickup_belt_drive: [['guerrilla-pickup-on-blocks'], 'procedural_placeholder', 'Pickup sur cales relié à la pompe ; courroie à deux brins procédurale, sans animation mécanique dessinée.'],
  water_pump: [['camp-pump-outflow'], 'independent_static_candidate', 'Eau autonome ajoutée à la pompe existante ; route du camp distincte de la reconnaissance distante.'],
  burned_camp: [['camp-helicopter-burned'], 'related_static_substitute', 'Épave incendiée distincte du crash suspendu ; ne représente pas tout le camp détruit.'],
  wet_ground: [['wet-jungle-ground'], 'related_static_substitute', 'Bande de sol humide guidée par la chasse finale ; ne certifie pas le terrain exact du crash initial.'],
  fallen_branches: [['jungle-fallen-branches'], 'related_static_substitute', 'Branches autonomes guidées par548 ; contexte de la chasse finale distinct du trajet vers l’est.'],
  jungle_canopy: [['jungle-canopy'], 'independent_static_candidate', 'Calque de canopée guidé par111/225 ; géométrie hors champ et mouvement non validés.'],
};
const sceneById = new Map(baseline.filmScenes.map(scene => [scene.sceneId, scene]));
const aliases = baseline.candidateAliases.map(previous => {
  const row = {...clone(previous), changedSinceBaseline: false};
  const change = aliasChanges[row.candidateId];
  const additions = change?.[0].filter(id => batchById.get(id)?.enabled && batchById.get(id)?.references.some(ref => ref.url)) || [];
  if (!additions.length) return row;
  row.changedSinceBaseline = true;
  row.aliasAssetIds = unique([...row.aliasAssetIds, ...additions]); row.relation = change[1]; row.remainingWorkFr = change[2];
  row.filePresentAssetIds = row.aliasAssetIds.filter(id => manifestById.has(id) && existsSync(resolve(root, manifestById.get(id).path)));
  row.sourceReadyAssetIds = row.aliasAssetIds.filter(active);
  const scenes = row.sceneIds.map(id => sceneById.get(id));
  const associated = allPlanRows.filter(route => row.aliasAssetIds.includes(route.assetId) && scenes.some(scene =>
    route.cinematicId ? scene.cinematicIds.includes(route.cinematicId) :
      scene.stepKeys.some(key => key.split('@')[0] === route.chapterId + ':' + route.stepIndex)));
  // Historical actor/action evidence is retained only for unchanged old assets.
  const inherited = (previous.selectedInAssociatedSceneAssetIds || []).filter(id => oldById.has(id));
  const replacedPickup = row.aliasAssetIds.includes('guerrilla-pickup-on-blocks');
  row.selectedInAssociatedSceneAssetIds = unique([...inherited.filter(id => !(replacedPickup && id === 'guerrilla-pickup')), ...associated.map(route => route.assetId)]);
  row.selectedInAssociatedSceneStepKeys = unique([...previous.selectedInAssociatedSceneStepKeys,
    ...associated.filter(route => !route.cinematicId).map(route => route.sourceStateKey)]);
  row.selectedInAssociatedSceneCinematicIds = unique([...previous.selectedInAssociatedSceneCinematicIds,
    ...associated.filter(route => route.cinematicId).map(route => route.cinematicId)]);
  row.selectedInAssociatedSceneCinematicSampleKeys = unique([...previous.selectedInAssociatedSceneCinematicSampleKeys,
    ...associated.filter(route => route.cinematicId).map(route => route.sourceStateKey)]);
  row.coverageStatus = row.relation === 'procedural_placeholder' ? 'procedural_partial' :
    row.selectedInAssociatedSceneAssetIds.length ? 'partial_static_or_substitute' : 'available_elsewhere_not_selected_for_this_beat';
  row.addedAliasAssetIds = additions; row.canonical1to1Validated = false; row.animationCompleted = false;
  return row;
});
const wireRoutes = proceduralRoutes.filter(route => route.link.id === 'trap-low-tripwire');
if (wireRoutes.length) {
  const row = aliases.find(row => row.candidateId === 'tripwire');
  const scenes = row.sceneIds.map(id => sceneById.get(id));
  const associated = wireRoutes.filter(route => scenes.some(scene => scene.stepKeys.some(key =>
    key.split('@')[0] === route.chapterId + ':' + route.stepIndex)));
  Object.assign(row, {changedSinceBaseline: true, addedAliasAssetIds: [], relation: 'procedural_placeholder',
    coverageStatus: associated.length ? 'procedural_partial' : 'available_elsewhere_not_selected_for_this_beat',
    relatedProceduralLinkIds: ['trap-low-tripwire'],
    proceduralRouteStepKeys: unique(wireRoutes.map(route => route.sourceStateKey)),
    selectedInAssociatedSceneStepKeys: unique(associated.map(route => route.sourceStateKey)),
    remainingWorkFr: 'Fil bas calculé et attaché aux feuilles du piège de jour, guidé par405. Aucun PNG inventé. Les occurrences historiques du repérage du camp et de la défense de nuit ne sont pas couvertes par ce seul lien de jour.',
    animationCompleted: false, canonical1to1Validated: false});
}
assert.equal(aliases.find(row => row.candidateId === 'fuel_can').coverageStatus, 'unrepresented');
for (const attempt of blockedGenerationAttempts) {
  const row = aliases.find(candidate => candidate.candidateId === attempt.candidateId);
  if (!row) continue;
  row.blockedGenerationAttemptIds = [...(row.blockedGenerationAttemptIds || []), attempt.id];
  row.remainingWorkFr = 'Accessoire attesté partiellement ; tentative de reconstruction bloquée par le générateur. Aucun PNG produit, aucun nouvel essai et aucun alias de fichier absent. La pose exacte et les détails masqués restent non certifiés.';
}
for (const asset of batch) asset.sourceRouteKeys = unique(routes.filter(route => route.assetId === asset.id).map(route => route.sourceStateKey + '|' + route.channel));
const sequenceEvidence = sequences.map(sequence => {
  const old = baseline.motionSequenceRouting.find(row => row.sequence === sequence.id);
  const asset = manifestById.get(sequence.asset);
  return {id: sequence.id, frameCount: sequence.frames.length,
    declarationUnchangedSinceBaseline: !!old && JSON.stringify(old.declared) === JSON.stringify(sequence),
    nativePngUnchangedSinceBaseline: !!asset && hash(read(asset.path)) === oldById.get(sequence.asset)?.sha256,
    validationInheritedFrom: baselinePath, revalidatedFramesByThisTool: false};
});
const missing = aliases.filter(row => row.coverageStatus === 'unrepresented').map(row => row.candidateId);
const changed = aliases.filter(row => row.changedSinceBaseline);
const newlyAvailableElsewhere = aliases.filter(row => baseline.summary.remainingUnrepresentedCandidateIds.includes(row.candidateId)
  && row.coverageStatus === 'available_elsewhere_not_selected_for_this_beat').map(row => row.candidateId);
const newlyRepresented = baseline.summary.remainingUnrepresentedCandidateIds.filter(id => !missing.includes(id) && !newlyAvailableElsewhere.includes(id));
const outside = batch.filter(asset => asset.enabled && !aliases.some(row => row.aliasAssetIds.includes(asset.id))).map(asset => asset.id);
const sourceChanged = snapshots.filter(snapshot => hash(read(snapshot.path)) !== snapshot.sha256).map(snapshot => snapshot.path);
if (hash(readFileSync(inventoryPath)) !== hash(inventoryBytes)) sourceChanged.push(relative(root, inventoryPath));
assert.equal(sourceChanged.length, 0, 'Sources changed during inspection; rerun after integration.');
const summary = {filmSequenceCount: audit.scenes.length, candidateIdCount: aliases.length,
  baselineVersion: baseline.targetDlcVersion, baselinePngCount: baseline.summary.pngFilesPresent,
  baselineActivePngCount: baseline.summary.sourceReadyPngCount, baselineUnrepresentedConceptCount: baseline.summary.remainingUnrepresentedCandidateIds.length,
  newGeneratedPngCount: batch.length, newActiveCandidateCount: batch.filter(asset => asset.enabled).length,
  newBlockedGenerationAttemptCount: blockedGenerationAttempts.length,
  newStudyCount: batch.filter(asset => !asset.enabled).length, totalManifestPngCount: manifestById.size,
  totalActivePngCount: [...manifestById.keys()].filter(active).length,
  newAssetsSelectedInPlayableSourceCount: batch.filter(asset => asset.enabled && asset.sourceRouteKeys.length).length,
  newActiveAssetsWithoutPlayableSourceRoute: batch.filter(asset => asset.enabled && !asset.sourceRouteKeys.length).map(asset => asset.id),
  newAssetsOutsideOriginalCandidateAliases: outside, changedCandidateCount: changed.length,
  newlyRepresentedCandidateIds: newlyRepresented, newlyAvailableElsewhereCandidateIds: newlyAvailableElsewhere,
  remainingUnrepresentedCandidateIds: missing,
  baselineUnrepresentedConceptsStillWithoutAssociatedSceneRepresentation: unique([...missing, ...newlyAvailableElsewhere]),
  candidateRelationCounts: countBy(aliases, 'relation'), candidateCoverageStatusCounts: countBy(aliases, 'coverageStatus'),
  chapterCountIncludingArrival: chapters.length, chapterStepCountInspected: chapterStepCount,
  scenePlanStateSamples: planSamples.length, cinematicPlanStateSamples: baseline.cinematicRouting.length,
  proceduralLinkSamples: proceduralRoutes.length,
  drawnSequencesDeclared: sequences.length, drawnFramesDeclared: sequences.reduce((total, sequence) => total + sequence.frames.length, 0),
  inheritedSequenceEvidenceUnchanged: sequenceEvidence.every(row => row.declarationUnchangedSinceBaseline && row.nativePngUnchangedSinceBaseline),
  hashMismatchIds: batch.filter(asset => !asset.hashMatches).map(asset => asset.id),
  browserInspectionsPerformedByThisTool: 0, humanArtisticValidationCount: 0, canonical1to1ValidatedCount: 0,
  coverageIsCompletionPercentage: false};
const report = {schemaVersion: 3, id: 'predator1987-scene-coverage-continuation-20261207C', film: 'Predator (1987)',
  targetDlcVersion: data.version, snapshotUtc: new Date().toISOString(), timeZone: 'Europe/Paris',
  baselineReport: {path: baselinePath, sha256: snapshots[0].sha256}, sourceAudit: 'docs/FILM_SCENE_AUDIT_20261205.json',
  inventory: {path: relative(root, inventoryPath), sha256: hash(inventoryBytes)},
  builder: {path: relative(root, fileURLToPath(import.meta.url)), sha256: hash(readFileSync(fileURLToPath(import.meta.url)))},
  methodFr: 'Audit incrémental : plans Art.sceneArtPlan + Film.completeFilmArtPlan, exécution du rendu des cartes de détail, variantes des ennemis/observateurs et effet de mort par grenade. États synthétiques et banque d’images à métadonnées ; aucune validation navigateur ou artistique. Les preuves anciennes de corps, mouvements et cinématiques ne sont pas rejouées intégralement.',
  sourceSnapshots: snapshots, sourceChangedDuringInspection: sourceChanged, summary,
  generationBlocks: clone(baseline.generationBlocks), blockedGenerationAttempts,
  batchAssetIds: batch.map(asset => asset.id), assetInventory: batch,
  candidateAliases: aliases, sequenceEvidence, eventChecks, sceneReviewAvailability: reviewSamples,
  newlyRepresentedCandidateIds: newlyRepresented, newAssetsOutsideOriginalCandidateAliases: outside,
  limitationsFr: ['Les246concepts historiques ne constituent pas une liste exhaustive de tous les éléments du film.',
    'Un sprite présent, actif ou sélectionné par le code ne prouve ni son cadrage final à l’écran, ni une conformité1:1.',
    'Les nouveaux objets hors des246concepts sont inventoriés séparément ; ils ne changent pas le dénominateur historique.',
    'fuel_can reste ouvert : l’étude rouge est hors jeu et son identité n’est pas confirmée.',
    'hunter_perch ne représente qu’une fourche locale ; le nouvel alias reste partiel.',
    'Les horloges/trajectoires et liens calculés ne sont pas des animations dessinées supplémentaires.',
    'Le corps projeté est une pose de cascadeur générique ; aucune nouvelle identité ou animation articulée de mort n’est certifiée.',
    'Les quatre refus historiques sont conservés sans nouvelle tentative ni requalification.']};
const routeReport = {id: 'predator1987-film-completion-routes-20261207C', version: data.version,
  sourceSnapshots: snapshots, sourceExecutionOnly: true, browserVerified: false, routes, proceduralRoutes, eventChecks};
const lines = ['# Couverture incrémentale — Predator1987, lotC', '', 'Version : ' + data.version + '.', '',
  '## Résultat mesuré', '', '- ' + batch.length + ' nouveaux PNG : ' + summary.newActiveCandidateCount + ' candidats actifs et ' + summary.newStudyCount + ' étude(s) hors jeu.',
  '- ' + summary.newAssetsSelectedInPlayableSourceCount + ' nouveaux actifs atteints dans les plans/rendus source inspectés.',
  '- ' + aliases.length + ' concepts historiques conservés ; ' + newlyRepresented.length + ' concept(s) auparavant sans asset représenté(s) partiellement ; ' + missing.length + ' restent sans asset spécifique.',
  '- ' + newlyAvailableElsewhere.length + ' concept(s) auparavant absent(s) possède(nt) seulement un raccord dans un autre beat : ' + (newlyAvailableElsewhere.join(', ') || 'aucun') + '.',
  '- ' + outside.length + ' nouveaux actifs sont hors des alias historiques et sont recensés séparément.',
  '- ' + chapterStepCount + ' étapes ; ' + sequences.length + ' séquences dessinées / ' + summary.drawnFramesDeclared + ' images conservées de la candidate8.',
  '- Validation navigateur par cet outil :0. Validation artistique humaine / certification1:1 :0.', '',
  '## Nouveaux actifs', '', '| ID | Statut | Routes source | Références film |', '|---|---|---:|---|',
  ...batch.map(asset => '| ' + asset.id + ' | ' + (asset.enabled ? 'candidat actif' : 'étude hors jeu') + ' | ' + asset.sourceRouteKeys.length + ' | ' +
    asset.references.filter(ref => ref.url).map(ref => ref.url).join('<br>') + ' |'), '',
  'SHA256, limites, dimensions, provenance et routes exactes de chaque fichier : rapports JSON joints de même suffixe20261207C.', '',
  '## Concepts historiques modifiés', '', '| Concept | Nouveaux alias attestés | État |', '|---|---|---|',
  ...changed.map(row => '| ' + row.candidateId + ' | ' + row.addedAliasAssetIds.join(', ') + ' | ' + row.coverageStatus + ' |'), '',
  '## Nouveaux actifs hors de la liste historique', '', outside.join(', ') + '.', '',
  '## Manques historiques encore ouverts', '', missing.join(', ') + '.', '',
  'fuel_can reste ouvert. Le perch médical ne couvre que la fourche visible, et son alias est partiel. Les fils, rayons et déclenchements calculés ne demandent pas un faux PNG pour être comptés.', '',
  '## Tentatives bloquées de cette passe', '',
  blockedGenerationAttempts.length + ' tentative(s) bloquée(s), distincte(s) des quatre refus historiques. Aucun PNG produit, aucun nouvel essai ; aucun ajout au compte des images ni aux alias de fichiers.', '',
  '| ID | Refus observé | Provenance |', '|---|---|---|',
  ...blockedGenerationAttempts.map(attempt => '| ' + attempt.id + ' | ' + attempt.error.code + ', sortie ' + attempt.error.stage + ', catégorie ' + attempt.error.categories.join(', ') + ' | [' + attempt.provenance + '](../' + attempt.provenance + ') |'), '',
  '## Portée de la preuve', '', report.methodFr, '',
  'Les preuves de la candidate8 restent dans ' + baselinePath + ' et ne sont pas réécrites. Les quatre refus de génération historiques y sont conservés. Une sélection par le code ne constitue pas un contrôle visuel dans le navigateur.', '',
  'Un compte de concepts couverts n’est pas un pourcentage d’achèvement et ne certifie pas que tous les éléments du film sont terminés en1:1.', ''];
writeFileSync(resolve(root, 'docs/SCENE_COVERAGE_CONTINUATION_20261207C.json'), JSON.stringify(report, null, 2) + '\n');
writeFileSync(resolve(root, 'docs/FILM_COMPLETION_ROUTES_20261207C.json'), JSON.stringify(routeReport, null, 2) + '\n');
writeFileSync(resolve(root, 'docs/FILM_COMPLETION_COVERAGE_20261207C.md'), lines.join('\n'));
console.log(JSON.stringify(summary, null, 2));
if (summary.hashMismatchIds.length) process.exitCode = 1;
