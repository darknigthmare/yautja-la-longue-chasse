import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { build, stop } from 'esbuild';
import { approachCanopyForCarryV262, walkCanopyActorV262,
  idleCanopyInputV262 as idle } from './helpers/canopy-carry-route-v262.mjs';

const bundle = await build({ stdin: { resolveDir: process.cwd(), loader: 'ts', contents: `
export * as E from './app/game/systems/homeworldCanopyCarryEquipmentV265';
export * as OLD from './app/game/systems/homeworldCanopyCarryEquipmentV262';
export * as G from './app/game/systems/homeworldCanopyCarryGuidanceV265';
export * as N from './app/game/systems/homeworldNavigationCacheV263';
export * as W from './app/game/systems/homeworldOpenWorldV225';
export * as C from './app/game/systems/homeworldCanopyCarryV262';
export * as I from './app/game/systems/homeworldInstancesV241';
export * as V from './app/game/userHunterVariants';
export * as F from './app/game/hunterFeralBackpackV253';
export * as S from './app/game/hunterGoldenAngelScabbardV252';
export * as M from './app/game/hunterOfficialModularPartsV250';
export * as O from './app/game/hunterOfficialVariantsV181';
export { HUNTER_BACKPACKS_V180 } from './app/game/hunterCustomizationV180';
export { DEFAULT_HUNTER_APPEARANCE, normalizeHunterAppearanceV146 } from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, minify: true, logLevel: 'silent' });
stop();
const loaded = { exports: {} };
new Function('module', 'exports', 'require', bundle.outputFiles[0].text)(loaded, loaded.exports, createRequire(import.meta.url));
const { E, OLD, G, N, W, C, I, V, F, S, M, O, HUNTER_BACKPACKS_V180,
  DEFAULT_HUNTER_APPEARANCE, normalizeHunterAppearanceV146 } = loaded.exports;
const base = structuredClone(DEFAULT_HUNTER_APPEARANCE);
const diagnostic = appearance => E.canopyCarryEquipmentV265(appearance);
const archiveId = 'dos-necajungle-jungle-hunter-backpack-amovible';
const archived = { ...base, officialSelectionsV181: { dos: archiveId } };
const setup = { worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238,
  canopyCarryVersion: 262, canopyFlightVersion: 264, canopyEquipmentVersionV265: 265,
  canopyCarryBackBlockedV262: false, instancesVersion: 241,
  companions: [], convoy: null, expeditions: [], rulesVersion: 2, companionMotionVersion: 246 };

function frozen(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value); for (const child of Object.values(value)) frozen(child);
  }
  return value;
}

test('a retained Jungle Hunter dorsal reference has no active pack and no longer blocks V265', () => {
  const reference = O.officialVariantByIdV181(archiveId);
  assert.equal(reference.integration, 'reference-a-illustrer');
  assert.equal(OLD.canopyCarryBackBlockedV262(archived), true, 'historical resolver deliberately preserved');
  const result = diagnostic(archived);
  assert.equal(result.blocked, false); assert.deepEqual(result.blockers, []);
  assert.deepEqual(result.rememberedReferences, [{ id: archiveId, label: reference.label }]);
  const applied = O.applyHunterOfficialVariantV181(base, archiveId);
  assert.equal(diagnostic(applied).blocked, false, 'the real workshop action also has no active dorsal layer');
});

test('isolated dorsal references never become invented equipment; the connected Feral selection is the exception', t => {
  const references = O.HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181.filter(item => item.slot === 'dos');
  let remembered = 0;
  for (const reference of references) {
    const appearance = { ...base, officialSelectionsV181: { dos: reference.id } };
    const result = diagnostic(appearance);
    if (reference.id === F.FERAL_BACKPACK_V253.referenceId) {
      assert.equal(result.blocked, true); assert.equal(result.rememberedReferences.length, 0);
    } else {
      assert.equal(result.blocked, false, reference.id);
      assert.deepEqual(result.rememberedReferences, [{ id: reference.id, label: reference.label }]);
      remembered++;
    }
  }
  assert.ok(remembered > 10); t.diagnostic(`${remembered} retained references plus the connected Feral backpack`);
});

test('all four explicitly selected V180 packs remain reserved with their real catalogue names', () => {
  for (const pack of HUNTER_BACKPACKS_V180) {
    const result = diagnostic({ ...base, backpackIdV180: pack.id });
    assert.equal(result.blocked, pack.id !== 'none');
    assert.deepEqual(result.blockers, pack.id === 'none' ? [] : [{ kind: 'backpack', id: pack.id, label: pack.label }]);
  }
});

test('malformed V180 pack ids are discarded by the real appearance normalizer before either departure policy', () => {
  const raw = { ...base, backpackIdV180: 'invalid-pack-id-for-normalization-test' };
  assert.equal(OLD.canopyCarryBackBlockedV262(raw), true, 'the historical raw predicate accepts any nonempty id');
  assert.equal(diagnostic(raw).blocked, false, 'V265 reserves the four actual catalogue selections');
  const normalized = normalizeHunterAppearanceV146(raw);
  assert.equal(normalized.backpackIdV180, undefined);
  assert.equal(OLD.canopyCarryBackBlockedV262(normalized), false);
  assert.equal(diagnostic(normalized).blocked, false);
  assert.equal(raw.backpackIdV180, 'invalid-pack-id-for-normalization-test');
});

test('selected modular backpacks block; actual removal releases only that module without deleting its reference', t => {
  let equipped = 0;
  for (const variant of V.USER_HUNTER_VARIANTS) {
    const selected = V.selectUserHunterVariant(base, variant.id);
    const pack = V.userHunterVariantParts(selected).find(part => part.slot === 'backpack');
    if (!pack) continue;
    equipped++;
    assert.deepEqual(diagnostic(selected).blockers, [{ kind: 'module', id: pack.id, label: pack.name }]);
    const removed = V.selectUserHunterPart(selected, 'backpack', null);
    assert.equal(diagnostic(removed).blocked, false, variant.id);
    assert.ok(V.userHunterVariantParts(selected).some(part => part.id === pack.id), 'the prior appearance is intact');
  }
  assert.ok(equipped > 2); t.diagnostic(`${equipped} actual modular backpacks`);
  const link = M.HUNTER_OFFICIAL_MODULAR_PART_LINKS_V250.find(link => link.officialSlot === 'dos-ornement');
  const selected = M.applyHunterOfficialModularPartV250(base, link.referenceId);
  assert.equal(diagnostic(selected).blocked, true); assert.deepEqual(diagnostic(selected).rememberedReferences, []);
  const removed = V.selectUserHunterPart(selected, 'backpack', null);
  assert.equal(removed.officialSelectionsV181['dos-ornement'], link.referenceId);
  assert.equal(diagnostic(removed).blocked, false);
  assert.equal(diagnostic(removed).rememberedReferences[0].id, link.referenceId);
});

test('the connected Feral source replaces the displayed modular pack without double counting or mutation', () => {
  const variant = V.USER_HUNTER_VARIANTS.find(variant => V.userHunterVariantParts(V.selectUserHunterVariant(base, variant.id))
    .some(part => part.slot === 'backpack'));
  const modular = V.selectUserHunterVariant(base, variant.id);
  const selected = F.selectFeralBackpackV253(modular, F.FERAL_BACKPACK_V253.referenceId);
  const before = JSON.stringify(selected); frozen(selected);
  const result = diagnostic(selected);
  assert.deepEqual(result.blockers, [{ kind: 'backpack', id: F.FERAL_BACKPACK_V253.source.assetId, label: F.FERAL_BACKPACK_V253.label }]);
  assert.deepEqual(result.rememberedReferences, []);
  assert.equal(JSON.stringify(selected), before);
  assert.equal(typeof globalThis.Image, 'undefined', 'no image decoder exists in this test process');
  assert.equal(result.blocked, true, 'image loading is not a departure policy input');
});

test('a remembered sword does not equip its sheath; the equipped Golden Angel assembly blocks exactly once', () => {
  const appearance = S.selectGoldenAngelScabbardV252(base, S.GOLDEN_ANGEL_SCABBARD_V252.referenceId);
  const memory = E.canopyCarryEquipmentV265(appearance, []);
  assert.equal(memory.blocked, false); assert.equal(memory.rememberedReferences[0].id, S.GOLDEN_ANGEL_SCABBARD_V252.referenceId);
  const equipped = E.canopyCarryEquipmentV265(appearance, ['sword', 'sword']);
  assert.equal(equipped.blocked, true); assert.equal(equipped.blockers.length, 1);
  assert.equal(equipped.blockers[0].kind, 'scabbard'); assert.equal(equipped.blockers[0].id, S.GOLDEN_ANGEL_SCABBARD_V252.sheath.assetId);
  assert.equal(equipped.rememberedReferences.length, 0);
});

test('real dorsal bows block, compact hip weapons stay available, and duplicate loadout entries add no duplicate reason', () => {
  assert.equal(E.canopyCarryEquipmentV265(base, ['combistick', 'smart-disc']).blocked, false);
  const bow = E.canopyCarryEquipmentV265(base, ['yautja-bow', 'yautja-bow', 'smart-disc']);
  assert.equal(bow.blocked, true); assert.equal(bow.blockers.length, 1);
  assert.equal(bow.blockers[0].kind, 'weapon'); assert.equal(bow.blockers[0].id, 'yautja-bow');
  assert.match(bow.blockers[0].label, /[Aa]rc|[Bb]ow/);
});

test('both explicit Clan Leader shoulder sockets keep their one attachment without inventing a second dorsal weapon', () => {
  for (const [referenceId, mount] of [
    ['v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche', 'shoulder-left'],
    ['v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite', 'shoulder-right'],
  ]) {
    const appearance = O.applyHunterOfficialVariantV181(base, referenceId, 'clan-leader-tentacle-neca');
    assert.equal(appearance.clanLeaderTentacleMountV265, mount);
    assert.equal(E.canopyCarryEquipmentV265(appearance, ['whip']).blocked, false);
    const withBow = E.canopyCarryEquipmentV265(appearance, ['whip', 'yautja-bow']);
    assert.equal(withBow.blockers.length, 1); assert.equal(withBow.blockers[0].id, 'yautja-bow');
  }
});

test('a dorsal blocker and unrelated archive references coexist without modifying saved appearance or weapons', () => {
  const appearance = frozen({ ...archived, backpackIdV180: 'field-pack' });
  const weapons = frozen(['yautja-bow', 'combistick']);
  const before = JSON.stringify({ appearance, weapons });
  const result = E.canopyCarryEquipmentV265(appearance, weapons);
  assert.equal(result.blocked, true); assert.equal(result.blockers.length, 2);
  assert.equal(result.rememberedReferences[0].id, archiveId);
  assert.equal(JSON.stringify({ appearance, weapons }), before);
});

test('only opted-in V265 guidance reports the carried footprint restriction', () => {
  const record = approachCanopyForCarryV262(W, C, setup, { energy: 67, condition: 83 });
  assert.equal(G.canopyCarryGuidanceV265(record.state, 265), null);
  record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 73);
  assert.equal(G.canopyCarryGuidanceV265(record.state), null);
  assert.equal(G.canopyCarryGuidanceV265(record.state, 264), null);
  const before = JSON.stringify(record.state), guidance = G.canopyCarryGuidanceV265(record.state, 265);
  assert.equal(guidance.carried, true); assert.equal(guidance.restricted, true);
  assert.match(guidance.message, /ne garantit pas/); assert.match(guidance.message, /extérieur.*seuil/);
  assert.equal(JSON.stringify(record.state), before);
});

test('V265 pickup and placement invalidate advisory guidance; all historical four-argument cache behavior stays unchanged', () => {
  const record = approachCanopyForCarryV262(W, C, setup, { energy: 67, condition: 83 });
  const target = { x: record.state.x + 150, y: record.state.y, label: 'Destination conservée' };
  const old = N.advanceNavigationCacheV263(N.EMPTY_NAVIGATION_CACHE_V263, record.state, target, false);
  const current = N.advanceNavigationCacheV263(N.EMPTY_NAVIGATION_CACHE_V263, record.state, target, false, 265);
  assert.deepEqual(current.route, old.route, 'V265 changes no path planning');
  record.step({ ...idle, toggleCanopyCarryV262: true });
  const carried = N.advanceNavigationCacheV263(current, record.state, target, false, 265);
  assert.notEqual(carried, current); assert.match(carried.origin.key, /:carry265:1$/);
  assert.equal(N.advanceNavigationCacheV263(old, record.state, target, false), old);
  assert.equal(N.advanceNavigationCacheV263(carried, record.state, target, false, 265), carried);
  record.step(idle, 73); record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 73);
  assert.equal(C.canopyIsCarriedV262(record.state), false);
  const before = JSON.stringify(record.state);
  const placed = N.advanceNavigationCacheV263(carried, record.state, target, false, 265);
  assert.notEqual(placed, carried); assert.match(placed.origin.key, /:carry265:0$/);
  assert.equal(N.advanceNavigationCacheV263(old, record.state, target, false), old);
  assert.equal(JSON.stringify(record.state), before);
  assert.equal(N.advanceNavigationCacheV263(placed, record.state, null, false, 265), N.EMPTY_NAVIGATION_CACHE_V263);
  assert.equal(N.advanceNavigationCacheV263(placed, record.state, target, true, 265), N.EMPTY_NAVIGATION_CACHE_V263);
});

test('recorded walking reaches a real threshold, refuses the carried pack, then places, enters, exits and retrieves the same resource', t => {
  const start = { energy: 67, condition: 83 }, record = approachCanopyForCarryV262(W, C, setup, start);
  const entrance = I.instanceEntrancesV241().find(item => item.kind === 'capital');
  const resource = W.traversalTransportResourcesV238(record.state);
  const originalStep = record.step, transitions = [];
  let observedTicks = 0, exteriorDistance = 0, interiorDistance = 0, largestLocalStep = 0;
  record.step = (input = idle, count = 1) => {
    for (let index = 0; index < count; index++) {
      const previous = record.state, fromZone = previous.instancesV241.activeZoneId;
      originalStep(input);
      const next = record.state, toZone = next.instancesV241.activeZoneId;
      assert.equal(Number(next.mode === 'vehicle') + Number(!!next.mobilityV238.parked) + Number(!!next.canopyCarryV262.carried), 1);
      if (fromZone !== toZone) {
        assert.equal(input.interact, true, 'only a real portal interaction changes coordinate systems');
        transitions.push({ tick: next.tick, from: fromZone, to: toZone });
      } else {
        const moved = Math.hypot(next.x - previous.x, next.y - previous.y);
        largestLocalStep = Math.max(largestLocalStep, moved);
        assert.ok(moved <= 12.01, 'no test teleports: movement or the existing <=12-unit checked pickup adjustment');
        if (fromZone) interiorDistance += moved; else exteriorDistance += moved;
      }
      assert.deepEqual(W.traversalTransportResourcesV238(next), resource, 'walking and portals never spend or duplicate parked transport resources');
      observedTicks++;
    }
    return record.state;
  };
  record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 73);
  walkCanopyActorV262(record, entrance.approach);
  walkCanopyActorV262(record, entrance);
  assert.ok(Math.hypot(record.state.x - entrance.x, record.state.y - entrance.y) < 4);
  const denied = I.instanceInteractionV241(record.state);
  assert.equal(denied.entrance.id, entrance.id); assert.equal(denied.ready, false);
  assert.match(denied.reason, /Pose le Canopy/);
  record.step({ ...idle, interact: true });
  assert.equal(record.state.instancesV241.activeZoneId, null); assert.match(record.state.log, /Pose le Canopy/);
  record.step(idle);
  const placement = C.canopyCarryActionV262(record.state);
  assert.equal(placement.available, true, placement.reason);
  record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 73);
  const parked = structuredClone(record.state.mobilityV238.parked);
  assert.equal(parked.x, placement.ground.x); assert.equal(parked.y, placement.ground.y);
  assert.equal(I.instanceInteractionV241(record.state).ready, true);
  const entrySegments = structuredClone(record.segments);
  assert.deepEqual(W.replayOpenTravelV227('canopy_glider', start, setup, entrySegments), record.state);
  record.step({ ...idle, interact: true });
  assert.equal(record.state.instancesV241.activeZoneId, entrance.zoneId);
  const returnedFrom = structuredClone(record.state.instancesV241.returnPoint);
  assert.deepEqual(record.state.mobilityV238.parked, parked);
  record.step(idle);
  const exit = I.activeInstanceZoneV241(record.state).portals.find(portal => portal.kind === 'exit');
  walkCanopyActorV262(record, exit);
  assert.equal(I.instanceInteractionV241(record.state).ready, true);
  record.step({ ...idle, interact: true }); record.step(idle);
  assert.equal(record.state.instancesV241.activeZoneId, null);
  assert.equal(record.state.x, returnedFrom.x); assert.equal(record.state.y, returnedFrom.y);
  assert.deepEqual(record.state.mobilityV238.parked, parked);
  const pickup = C.canopyCarryActionV262(record.state);
  assert.equal(pickup.available, true, pickup.reason); assert.equal(pickup.action, 'lift');
  record.step({ ...idle, toggleCanopyCarryV262: true }); record.step(idle, 73);
  assert.equal(C.canopyIsCarriedV262(record.state), true);
  assert.deepEqual(record.state.canopyCarryV262.carried, parked);
  assert.deepEqual(W.replayOpenTravelV227('canopy_glider', start, setup, JSON.parse(JSON.stringify(record.segments))), record.state);
  const historicalSetup = { ...setup }; delete historicalSetup.canopyEquipmentVersionV265;
  assert.deepEqual(W.replayOpenTravelV227('canopy_glider', start, historicalSetup, record.segments), record.state,
    'the opt-in departure policy changes no physical state when the recorded boolean agrees');
  assert.equal(transitions.length, 2); assert.ok(exteriorDistance > 900); assert.ok(interiorDistance > 200);
  t.diagnostic(JSON.stringify({ entranceId: entrance.id, ticksFromDeparture: record.state.tick,
    observedTicks, compressedSegments: record.segments.length, exteriorDistance, interiorDistance,
    largestLocalStep, transitions, replayBeforeEntry: true, replayAfterRetrieval: true, physicalStateMatchesHistorical: true }));
});

test('the six frozen V262/V263/V264 carry, flight and presentation sources remain byte-identical', () => {
  const baseline = JSON.parse(readFileSync('production/freeroam-continuation-v265/equipment/verification/baseline.json', 'utf8'));
  const unchanged = baseline.files.filter(file => file.role === 'legacy-unchanged');
  assert.equal(unchanged.length, 6);
  for (const file of unchanged) {
    const bytes = readFileSync(file.path);
    assert.equal(bytes.length, file.bytes, file.path);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256, file.path);
  }
});
