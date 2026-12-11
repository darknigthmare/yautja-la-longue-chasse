import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const E = qa.load('app/game/systems/endgameV213.ts');
const H = qa.load('app/game/systems/earthFieldHunts.ts');
const G = qa.load('app/game/earthDuelNetGestureV7.ts');
const N = qa.load('app/game/hunterNetThrowV7.ts');
const R = qa.load('app/game/hunterRig.ts');
const U = qa.load('app/game/userHunterVariants.ts');
const { mountedGripHandSelections } = qa.load('app/game/mountedGripHands.ts');
const { earthDuelHunterGeometryV6 } = qa.load('app/game/EarthDuelHunterV6.tsx');
const { defaultSave } = qa.load('app/game/save.ts');
const owner = '2026-12-10T00:00:00.000Z';
const save = defaultSave(owner);
const context = { owner, clanLeader: true, reserveCeded: true, honor: 25_000,
  longMemory: false, successor: false, huntedOrigins: ['Terre', 'Nivalis-K', 'Serekh-9'], hasBiomask: true };
const hunt = E.RESERVE_CAPTIVES_V213.cryostalker.hunt;
const counters = { charge: 'parry', guard: 'feint', danger: 'dodge', escape: 'pursue' };
const flags = { suspended: false, reducedMotion: false };
const presentation = { name: 'Chasseur filet V7', appearance: save.appearance,
  loadout: { armorId: 'hunter', weaponIds: ['wristblades', 'combistick'], gearIds: ['motion-sensor'] } };
const neverDispatch = () => assert.fail('Read-only presentation issued a gameplay command');
const act = (state, command) => {
  const result = E.actEndgameV213(state, command, context);
  assert.equal(result.ok, true, result.message);
  return result.state;
};
const start = () => act(null, { type: 'capture-start', captive: 'cryostalker', intakeRules: 'reserve-v2' });
const counter = state => act(state, { type: 'capture', action: counters[H.currentHuntCue(hunt, state.capture.view).kind] });
const strike = state => act(state, { type: 'capture', action: 'strike' });
const witness = state => G.earthDuelNetWitnessV7(hunt, state.capture.view, `${owner}:cryostalker`, state.captureIntakeV1?.active);
const panel = (state, extra = {}) => qa.render('app/game/EndgamePanelV213.tsx', {
  state, ctx: context, disabled: false, onCommand: neverDispatch, playerPresentation: presentation, ...extra,
});
const sample = (event, progress, extra = {}) => ({ enabled: true, event, phase: event ?? 'prepare',
  token: 'test:2', elapsedMs: progress * (G.EARTH_DUEL_NET_DURATION_V7[event] ?? 0), progress,
  active: !!event, suspended: false, reducedMotion: false, secured: false, ...extra });
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-8, `${label}: ${a} / ${b}`);

test('only accepted net actions arm, throw and recover; throw does not require an exchange increment', () => {
  const initial = start(), armed = counter(initial), thrown = strike(armed);
  const bytes = JSON.stringify([initial, armed, thrown]);
  assert.equal(armed.capture.view.exchange, thrown.capture.view.exchange);
  assert.equal(thrown.capture.view.targetHealth, armed.capture.view.targetHealth - 1);
  assert.equal(G.earthDuelNetTransitionV7(witness(initial), witness(armed)), 'arming');
  assert.equal(G.earthDuelNetTransitionV7(witness(armed), witness(thrown)), 'throw');
  const lost = act(armed, { type: 'capture', action: 'dodge' });
  assert.equal(G.earthDuelNetTransitionV7(witness(armed), witness(lost)), 'recover');
  assert.equal(G.earthDuelNetTransitionV7(witness(initial), witness(initial)), null);
  assert.equal(JSON.stringify([initial, armed, thrown]), bytes);
});

test('confirmed ledger replay recognizes coalesced counter+strike and rejects divergence, rollback and another capture', () => {
  const initial = start(), armed = counter(initial), thrown = strike(armed);
  const a = witness(initial), b = witness(armed), c = witness(thrown);
  assert.equal(a.view.opening, false);
  assert.equal(c.view.opening, false);
  assert.equal(G.earthDuelNetTransitionV7(a, c), 'throw', 'the penultimate replay supplies the consumed opening');
  assert.equal(G.earthDuelNetTransitionV7(c, b), null, 'imported older history cannot replay a throw');
  assert.equal(G.earthDuelNetTransitionV7(b, { ...c, actions: ['dodge', 'strike'] }), null, 'confirmed prefix must match');
  assert.equal(G.earthDuelNetTransitionV7(b, { ...c, encounterId: 'another-capture' }), null);
  const invalid = G.earthDuelNetWitnessV7(hunt, thrown.capture.view, 'ignored', {
    ...thrown.captureIntakeV1.active, actions: [],
  });
  assert.equal(invalid.verifiedLedger, false);
  assert.equal(G.earthDuelNetTransitionV7(b, invalid), null);
  assert.equal(G.earthDuelNetTransitionV7(null, c), null);
  assert.equal(G.earthDuelNetTransitionV7(c, null), null);
});

test('legacy accepted view transitions remain conservative and do not infer a coalesced opening', () => {
  const initial = start(), armed = counter(initial), thrown = strike(armed);
  const legacy = state => G.earthDuelNetWitnessV7(hunt, state.capture.view, 'legacy-same-hunt');
  assert.equal(G.earthDuelNetTransitionV7(legacy(initial), legacy(armed)), 'arming');
  assert.equal(G.earthDuelNetTransitionV7(legacy(armed), legacy(thrown)), 'throw');
  assert.equal(G.earthDuelNetTransitionV7(legacy(initial), legacy(thrown)), null, 'no invented historical action without ledger proof');
  assert.equal(G.earthDuelNetTransitionV7(legacy(armed), { ...legacy(thrown),
    view: { ...thrown.capture.view, playerHealth: thrown.capture.view.playerHealth - 1 } }), null);
  assert.equal(G.earthDuelNetWitnessV7({ ...hunt, captureMethod: undefined }, initial.capture.view, 'lethal'), null);
  assert.equal(G.earthDuelNetWitnessV7({ ...hunt, duel: { ...hunt.duel, unarmedAtDecision: true } }, initial.capture.view, 'civil'), null);
});

test('mount, repeated save tokens and appearance refreshes never replay history; observed actions run once', () => {
  const initial = start(), armed = counter(initial), thrown = strike(armed), w = witness(thrown);
  const bytes = JSON.stringify([initial, armed, thrown, w]);
  const resumed = G.createEarthDuelNetPresentationV7(w, flags);
  assert.equal(resumed.getSnapshot().active, false);
  resumed.observe(w, flags);
  resumed.advance(1000);
  assert.equal(resumed.getSnapshot().active, false);
  const store = G.createEarthDuelNetPresentationV7(witness(initial), flags);
  store.observe(w, flags);
  assert.equal(store.getSnapshot().event, 'throw');
  assert.equal(store.getSnapshot().token, `${w.encounterId}:${w.actions.length}`);
  store.advance(40);
  const observed = store.getSnapshot();
  store.observe(structuredClone(w), flags);
  assert.strictEqual(store.getSnapshot(), observed, 'same confirmed token cannot restart feedback');
  for (let i = 0; i < 30; i++) store.advance(40);
  assert.equal(store.getSnapshot().active, false);
  assert.equal(store.getSnapshot().phase, 'prepare');
  store.observe(w, flags);
  assert.equal(store.getSnapshot().active, false);
  assert.equal(JSON.stringify([initial, armed, thrown, w]), bytes, 'presentation is not save mutation');
});

test('pause preserves exact visual time, reduced motion settles immediately, and stalls never catch up', () => {
  const initial = start(), thrown = strike(counter(initial)), w = witness(thrown);
  const store = G.createEarthDuelNetPresentationV7(witness(initial), flags);
  store.observe(w, flags);
  store.advance(40);
  store.observe(w, { ...flags, suspended: true });
  const paused = store.getSnapshot();
  store.advance(60_000);
  assert.strictEqual(store.getSnapshot(), paused);
  store.observe(w, flags);
  store.advance(16);
  assert.equal(store.getSnapshot().elapsedMs, 56);
  store.advance(60_000);
  assert.equal(store.getSnapshot().elapsedMs, 106, 'a visible stall is capped to one small visual step');
  store.advance(NaN);
  store.advance(-10);
  assert.equal(store.getSnapshot().elapsedMs, 106);
  store.observe(w, { ...flags, reducedMotion: true });
  assert.equal(store.getSnapshot().active, false);
  assert.equal(store.getSnapshot().phase, 'prepare');
  store.observe(w, flags);
  store.advance(1000);
  assert.equal(store.getSnapshot().active, false, 'turning reduced motion off does not replay a throw');
  const reduced = G.createEarthDuelNetPresentationV7(witness(initial), { ...flags, reducedMotion: true });
  reduced.observe(w, { ...flags, reducedMotion: true });
  assert.equal(reduced.getSnapshot().active, false);
});

test('the final confirmed tension reaches a living secured pose; release has no throw and no new capture action', () => {
  let state = start(), previous;
  while (state.capture.view.phase === 'duel') { previous = counter(state); state = strike(previous); }
  const w = witness(state);
  assert.equal(w.view.phase, 'decision');
  assert.equal(G.earthDuelNetTransitionV7(witness(previous), w), 'throw');
  const store = G.createEarthDuelNetPresentationV7(witness(previous), flags);
  store.observe(w, flags);
  for (let i = 0; i < 30; i++) store.advance(40);
  assert.equal(store.getSnapshot().phase, 'secured');
  assert.equal(store.getSnapshot().secured, true);
  const bytes = JSON.stringify(state), html = panel(state);
  assert.match(html, /data-earth-duel-net-phase="secured"/);
  assert.match(html, /data-net-secured-line=""/);
  assert.match(html, /data-earth-duel-net="true"/);
  assert.doesNotMatch(html, /data-net-in-flight/);
  assert.equal(E.actEndgameV213(state, { type: 'capture', action: 'finish' }, context).ok, false);
  assert.equal(JSON.stringify(state), bytes);
  const released = act(state, { type: 'capture-release' });
  assert.equal(released.capture, null);
  store.observe(null, flags);
  assert.equal(store.getSnapshot().enabled, false);
  assert.equal(store.getSnapshot().active, false);
});

test('independent shoulder, elbow and wrist rotations move both arms while the root and planted feet stay identical', () => {
  const poses = [sample(null, 1), sample('arming', 1), sample('throw', .18), sample('throw', .44), sample('throw', .68), sample('throw', .9)];
  const frames = poses.map(p => N.solveHunterNetThrowV7(save.appearance, p).frame);
  const fixed = ['root', 'pelvis', 'legBackUpper', 'legBackLower', 'footBack', 'legFrontUpper', 'legFrontLower', 'footFront'];
  for (const bone of fixed) for (const frame of frames) assert.deepEqual(frame.bones[bone], frames[0].bones[bone], bone);
  for (const bone of ['armFrontUpper', 'armFrontLower', 'handFront', 'armBackUpper', 'armBackLower', 'handBack']) {
    const angles = frames.map(frame => Math.atan2(frame.localMatrices[bone].b, frame.localMatrices[bone].a));
    assert.ok(Math.max(...angles) - Math.min(...angles) > .3, `${bone} is articulated independently`);
  }
  const mirrored = N.solveHunterNetThrowV7(save.appearance, poses[3], -1);
  const forward = N.solveHunterNetThrowV7(save.appearance, poses[3], 1);
  near(mirrored.handGrip.x + forward.handGrip.x, R.HUNTER_RIG_CANVAS.width, 'facing mirrors the grip');
  near(mirrored.handGrip.y, forward.handGrip.y, 'facing preserves ground height');
});

test('all native morphologies and modular Rhino use the registered hand contact, same retargeting and common scene transform', () => {
  const appearances = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'].map(bodyMorphId => ({ ...save.appearance, bodyMorphId }));
  appearances.push(U.selectUserHunterVariant(save.appearance, 'series02-rhino-rider'));
  for (const appearance of appearances) {
    const before = JSON.stringify(appearance), geometry = earthDuelHunterGeometryV6(appearance);
    const rig = N.solveHunterNetThrowV7(appearance, sample('throw', .25));
    const rendered = U.retargetUserHunterRigFrame(appearance, rig.frame);
    const hands = mountedGripHandSelections(appearance);
    for (const [bone, point] of [['handFront', rig.handGrip], ['handBack', rig.rearGrip]]) {
      const asset = hands.find(hand => hand.bone === bone)?.asset;
      assert.ok(asset, `${appearance.bodyMorphId} ${bone}: registered contact exists`);
      const expected = R.transformPoint(rendered.bones[bone], asset.contactOffset);
      near(point.x, expected.x, `${bone}: selected art contact x`);
      near(point.y, expected.y, `${bone}: selected art contact y`);
      const scene = N.projectHunterNetPointV7(point, geometry);
      assert.ok(scene.x > 0 && scene.x < 600 && scene.y > 0 && scene.y < 150, 'actual contact stays in the scene');
      near(scene.x, geometry.x + expected.x * geometry.size / 256 * geometry.morphology.widthScale, 'one common body scale');
    }
    assert.equal(JSON.stringify(appearance), before);
  }
});

test('held mesh releases from the registered hand, expands toward the target and only then exposes the captive net', () => {
  const before = N.solveHunterNetThrowV7(save.appearance, sample('throw', .43, { secured: true }));
  assert.equal(before.heldMesh, true, 'the final throw still starts with the net in hand');
  assert.equal(before.flightVisible, false);
  assert.equal(before.showTargetNet, false);
  const released = N.solveHunterNetThrowV7(save.appearance, sample('throw', .44, { secured: true }));
  assert.deepEqual(released.grippingHands, ['handBack']);
  assert.equal(released.heldMesh, false);
  assert.equal(released.flightVisible, true);
  assert.equal(released.flightProgress, 0);
  const flight = N.hunterNetFlightV7(released.releaseGrip, { x: 420, bottom: 150, width: 120, height: 80 }, 0);
  near(flight.x, released.releaseGrip.x, 'flight begins at the original contact');
  near(flight.y, released.releaseGrip.y, 'flight begins at the original contact');
  const end = N.hunterNetFlightV7(released.releaseGrip, { x: 420, bottom: 150, width: 120, height: 80 }, 1);
  near(end.x, 420, 'impact center x'); near(end.y, 110, 'impact center y');
  near(end.width, 120, 'capture width'); near(end.height, 80, 'capture height');
  const arrived = N.solveHunterNetThrowV7(save.appearance, sample('throw', .74, { phase: 'recover', secured: true }));
  assert.equal(arrived.showTargetNet, true);
  assert.equal(arrived.flightProgress, 1);
  assert.equal(N.solveHunterNetThrowV7(save.appearance, sample(null, 1, { phase: 'secured', secured: true })).heldMesh, false);
});

test('Endgame propagates accepted witnesses and the real selected equipment without replaying on initial render', () => {
  for (const [state, phase] of [[start(), 'prepare'], [counter(start()), 'armed']]) {
    const before = JSON.stringify(state), html = panel(state, { ctx: { ...context, hasBiomask: false } });
    assert.match(html, /data-earth-duel-hunter-action-art="native-net-gesture-v7"/);
    assert.match(html, new RegExp(`data-earth-duel-net-phase="${phase}"`));
    assert.match(html, /data-earth-duel-net-active="false"/);
    assert.match(html, /data-rig-pose-source="external-capture-net"/);
    assert.match(html, /data-earth-duel-hunter-stowed="true"/);
    assert.match(html, /data-mask="off"/);
    assert.match(html, /data-equipment-id="combistick"[^>]*data-carry-state="folded"/);
    assert.doesNotMatch(html, /data-rig-slot="weapon-combistick"|data-net-in-flight/);
    assert.match(html, /data-rig-slot="wristblades"[^>]*opacity:0/);
    assert.match(html, /data-rig-slot="gear-motion-sensor"/);
    assert.equal(JSON.stringify(state), before);
  }
});

test('actual unworthy civilians never receive a net or a gesture even when the legacy hunt says captureMethod net', () => {
  const state = act(null, { type: 'capture-start', captive: 'civilian' });
  assert.equal(E.RESERVE_CAPTIVES_V213.civilian.hunt.captureMethod, 'net');
  assert.equal(E.RESERVE_CAPTIVES_V213.civilian.hunt.duel?.unarmedAtDecision, undefined);
  const html = panel(state);
  assert.match(html, /data-earth-duel-surrendered/);
  assert.doesNotMatch(html, /data-earth-duel-net-gesture|data-earth-duel-net="true"|data-net-in-flight/);
  assert.match(html, /data-earth-duel-hunter-action-art="native-hold-net-state-unavailable"/);
});
