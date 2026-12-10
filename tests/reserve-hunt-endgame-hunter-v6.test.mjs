import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa = homeworldSceneSsrV78();
const { defaultSave } = qa.load('app/game/save.ts');
const E = qa.load('app/game/systems/endgameV213.ts');
const H = qa.load('app/game/systems/earthFieldHunts.ts');
const { earthDuelHunterGeometryV6, earthDuelHunterPoseV6 } = qa.load('app/game/EarthDuelHunterV6.tsx');
const { HUNTER_RIG_CANVAS } = qa.load('app/game/hunterRig.ts');
const { hunterWorldMorphologyV1 } = qa.load('app/game/hunterWorldMorphologyV1.ts');
const { selectUserHunterVariant, selectUserHunterPart } = qa.load('app/game/userHunterVariants.ts');
const owner = '2026-12-10T00:00:00.000Z';
const save = defaultSave(owner);
const context = { owner, clanLeader: true, reserveCeded: true, honor: 25_000,
  longMemory: false, successor: false, huntedOrigins: ['Terre', 'Nivalis-K', 'Serekh-9'], hasBiomask: true };
const presentation = {
  name: 'Chasseur de recette', appearance: { ...save.appearance, bodyMorphId: 'feral', armorStyleId: 'feral' },
  loadout: { armorId: 'berserker', weaponIds: ['wristblades', 'combistick'], gearIds: ['motion-sensor', 'audio-decoy'] },
  gauntletVariantId: 'city-hunter', heavyWear: { chest: 2, biomask: 1 },
};
const neverDispatch = () => assert.fail('Displaying an encounter cannot issue a command or change a save');
const scene = (extra = {}) => qa.render('app/game/EarthDuelSceneV208.tsx', {
  phase: 'duel', exchange: 1, target: 'Proie de recette', cue: null, opening: false,
  actions: ['strike'], blocked: false, onAction: neverDispatch,
  hasBiomask: true, playerPresentation: presentation, ...extra,
});
const panel = (state, extra = {}) => qa.render('app/game/EndgamePanelV213.tsx', {
  state, ctx: context, disabled: false, onCommand: neverDispatch, playerPresentation: presentation, ...extra,
});
const act = (state, command) => {
  const result = E.actEndgameV213(state, command, context);
  assert.equal(result.ok, true, result.message);
  return result.state;
};
const rig = html => html.match(/<div\b[^>]*data-hunter-rig=""[^>]*>/)?.[0] ?? '';
const slot = (html, name) => html.match(new RegExp(`<[^>]*data-rig-slot="${name}"[^>]*>`))?.[0] ?? '';
const near = (a, b, label) => assert.ok(Math.abs(a - b) < 1e-10, `${label}: ${a} / ${b}`);

test('Endgame uses the supplied hunter, actual kit, gauntlet and wear without editing that presentation', () => {
  const before = JSON.stringify(presentation), html = scene();
  assert.match(html, /data-earth-duel-hunter="native-rig"/);
  assert.doesNotMatch(html, /data-earth-duel-hunter="schematic"/);
  assert.match(rig(html), /data-body-morph="feral"/);
  assert.match(rig(html), /data-armor-equipped="berserker"/);
  assert.match(rig(html), /data-gauntlet-equipped="city-hunter"/);
  assert.match(rig(html), /aria-label="Chasseur de recette · équipement de campagne · biomasque porté"/);
  assert.ok(slot(html, 'gear-motion-sensor'));
  assert.ok(slot(html, 'gear-audio-decoy'));
  assert.ok(slot(html, 'weapon-combistick'));
  assert.match(slot(html, 'wristblades'), /opacity:1/);
  assert.match(html, /data-piece-wear="chest"[^>]*data-wear-level="2"/);
  assert.match(html, /data-piece-wear="biomask"[^>]*data-wear-level="1"/);
  assert.doesNotMatch(html, /data-rig-slot="caster-cannon"/);
  assert.equal(JSON.stringify(presentation), before);

  const changedKit = { ...presentation, loadout: { armorId: 'scout',
    weaponIds: ['smart-disc', 'plasma-caster'], gearIds: ['netgun', 'snare'] } };
  const changed = scene({ playerPresentation: changedKit });
  assert.match(rig(changed), /data-armor-equipped="scout"/);
  assert.ok(slot(changed, 'weapon-smart-disc'));
  assert.ok(slot(changed, 'caster-cannon'));
  assert.ok(slot(changed, 'gear-netgun'));
  assert.ok(slot(changed, 'gear-snare'));
  assert.doesNotMatch(changed, /data-rig-slot="(?:wristblades|weapon-combistick|gear-audio-decoy|gear-motion-sensor)"/);
});

test('worn, removed and unavailable biomasks use the real rig face and never an invented mask', () => {
  assert.match(rig(scene()), /data-mask="jungle"/);
  const removed = scene({ hasBiomask: false });
  assert.match(rig(removed), /data-mask="off"/);
  assert.match(removed, /data-hunter-face-surface="true"/);
  assert.doesNotMatch(removed, /data-rig-slot="mask-jungle"/);
  assert.doesNotMatch(removed, /data-piece-wear="biomask"/);
  const unavailable = scene({ playerPresentation: { ...presentation,
    appearance: { ...presentation.appearance, biomaskId: null } } });
  assert.match(rig(unavailable), /data-mask="off"/);
  assert.match(unavailable, /data-hunter-face-surface="true"/);
  assert.match(unavailable, /data-earth-duel-hunter-mask-worn="false"/);

  const modular = selectUserHunterVariant(save.appearance, 'series02-rhino-rider');
  const masked = scene({ playerPresentation: { ...presentation, appearance: modular } });
  assert.match(rig(masked), /data-user-variant="series02-rhino-rider"/);
  assert.doesNotMatch(rig(masked), /data-mask="off"/);
  const bare = selectUserHunterPart(modular, 'mask', null);
  assert.notEqual(bare.biomaskId, null, 'the legacy mask ID is not the selected modular mask');
  const unmasked = scene({ playerPresentation: { ...presentation, appearance: bare } });
  assert.match(rig(unmasked), /data-mask="off"/);
  assert.match(unmasked, /data-earth-duel-hunter-mask-worn="false"/);
});

test('net captures keep the exact equipped weapon stowed and blades retracted through all encounter phases', () => {
  const before = JSON.stringify(presentation);
  for (const phase of ['duel', 'decision', 'down', 'identified', 'secured', 'honored', 'escaped', 'defeated']) {
    const html = scene({ phase, captureMethod: 'net', opening: true });
    assert.match(rig(html), /data-pose="idle"/);
    assert.match(rig(html), /data-aiming="false"/);
    assert.match(html, /data-earth-duel-hunter-action-art="native-hold-net-state-unavailable"/);
    assert.match(html, /data-equipment-id="combistick"[^>]*data-asset-id="native-combistick-folded"[^>]*data-carry-state="folded"/);
    assert.match(slot(html, 'wristblades'), /opacity:0/);
    assert.doesNotMatch(html, /data-rig-slot="weapon-combistick"/);
    assert.doesNotMatch(html, /data-hunter-laser-beam=/);
  }
  assert.equal(JSON.stringify(presentation), before, 'stowing a weapon is presentation, not an inventory edit');
});

test('the authored hold follows confirmed exchanges; reduced motion and settled states remain still', () => {
  const input = { phase: 'duel', exchange: 3, captureMethod: 'net' }, before = JSON.stringify(input);
  const one = earthDuelHunterPoseV6(input), again = earthDuelHunterPoseV6(input);
  assert.deepEqual(one, again);
  assert.equal(one.pose, 'idle');
  assert.equal(one.stowWeapons, true);
  assert.equal(one.mayReadyBlades, false);
  assert.equal(one.sample, 3 / 8);
  assert.equal(earthDuelHunterPoseV6({ ...input, exchange: 4 }).sample, 4 / 8);
  assert.equal(earthDuelHunterPoseV6({ ...input, reducedMotion: true }).sample, 0);
  for (const exchange of [NaN, Infinity, -1]) assert.equal(earthDuelHunterPoseV6({ ...input, exchange }).sample, 0);
  for (const phase of ['down', 'identified', 'secured', 'honored', 'escaped', 'defeated']) {
    assert.equal(earthDuelHunterPoseV6({ ...input, phase }).sample, 0);
    assert.equal(earthDuelHunterPoseV6({ phase }).stowWeapons, true);
  }
  assert.equal(JSON.stringify(input), before);
  const reduced = scene({ captureMethod: 'net', reducedMotion: true, blocked: true });
  assert.match(reduced, /data-earth-duel-hunter-reduced-motion="true"/);
  assert.match(reduced, /data-earth-duel-hunter-sample="0"/);
  assert.match(reduced, /data-earth-duel-hunter-suspended="true"/);
});

test('all six bodies and the Assassin share one foot registration and preserve their authored world stature', () => {
  const appearances = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'].map(bodyMorphId => ({
    ...save.appearance, bodyMorphId,
  })).concat({ ...save.appearance, bodyMorphId: 'super', bodyBuildIdV180: 'colossal', morphologyProfileIdV185: 'assassin-upgrade-screen' });
  const reference = earthDuelHunterGeometryV6(appearances[0]);
  for (const appearance of appearances) {
    const before = JSON.stringify(appearance), geometry = earthDuelHunterGeometryV6(appearance);
    const scale = hunterWorldMorphologyV1(appearance);
    near(geometry.x + geometry.width / 2, 170, `${appearance.bodyMorphId}: horizontal registration`);
    near(geometry.y + geometry.foot, 150, `${appearance.bodyMorphId}: foot on the existing ground`);
    near(geometry.foot / geometry.height, HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.height, 'native foot pivot');
    near(geometry.height / reference.height, scale.heightScale, 'the scene preserves relative stature');
    near(geometry.width / reference.width, scale.widthScale, 'body and kit share one transform');
    assert.equal(geometry.size, reference.size, 'no per-character camera shrinking');
    assert.ok(geometry.x >= 0 && geometry.x + geometry.width <= 600 && geometry.y >= 0 && geometry.y + geometry.height <= 180,
      'the registered rig canvas fits the scene including the tallest authored body');
    const html = scene({ playerPresentation: { ...presentation, appearance } });
    assert.match(rig(html), /data-rig-framing="none"/);
    assert.doesNotMatch(rig(html), /data-world-morphology-v246=/, 'the native rig does not apply the world scale twice');
    assert.ok(html.includes(`transform:scale(${scale.widthScale}, ${scale.heightScale})`));
    assert.equal(JSON.stringify(appearance), before);
  }
  assert.ok(earthDuelHunterGeometryV6(appearances[6]).height > reference.height * 1.5);
  assert.ok(earthDuelHunterGeometryV6(appearances[5]).height < reference.height * .8);
});

test('real capture progress supplies its exchange, carried mask and nonlethal hold through EndgamePanel', () => {
  let state = act(null, { type: 'capture-start', captive: 'cryostalker', intakeRules: 'reserve-v2' });
  const before = JSON.stringify(state), html = panel(state);
  assert.match(html, /data-endgame-encounter="capture"/);
  assert.match(html, /data-earth-duel-hunter="native-rig"/);
  assert.match(html, /data-earth-duel-hunter-stowed="true"/);
  assert.match(rig(html), /data-mask="jungle"/);
  assert.equal(JSON.stringify(state), before);

  const counters = { charge: 'parry', guard: 'feint', danger: 'dodge', escape: 'pursue' };
  const hunt = E.RESERVE_CAPTIVES_V213.cryostalker.hunt;
  const cue = H.currentHuntCue(hunt, state.capture.view);
  state = act(state, { type: 'capture', action: counters[cue.kind] });
  assert.ok(state.capture.view.exchange > 0);
  const advanced = panel(state, { ctx: { ...context, hasBiomask: false } });
  assert.match(advanced, /data-earth-duel-hunter-action-art="native-net-gesture-v7"/);
  assert.match(advanced, /data-earth-duel-net-phase="armed"/);
  assert.match(advanced, /data-earth-duel-hunter-sample="0"/);
  assert.match(rig(advanced), /data-mask="off"/);
  assert.match(advanced, /data-hunter-face-surface="true"/);
  assert.match(slot(advanced, 'wristblades'), /opacity:0/);
  assert.equal(E.actEndgameV213(state, { type: 'capture', action: 'finish' }, context).ok, false,
    'the visual change grants no lethal capture action');
});

test('defence, arena and Queen Mother fronts also receive the same real player presentation', () => {
  const base = { ...E.emptyEndgameV213(owner), reserve: ['mercenary'], warlord: true };
  const defence = act(base, { type: 'defend-start', territory: E.RESERVE_TERRITORIES_V213[0].id });
  const arena = act(base, { type: 'arena-start', captive: 'mercenary' });
  const queenFront = { ...base, queenMother: { ...base.queenMother, phase: 'fronts', landing: [2, 2, 2],
    front: 0, view: H.createEarthHunt(E.QUEEN_MOTHER_FRONTS_V213[0]) } };
  for (const [type, state] of [['defend', defence], ['arena', arena], ['qm-front', queenFront]]) {
    const before = JSON.stringify(state), html = panel(state, { reducedMotion: true });
    assert.match(html, new RegExp(`data-endgame-encounter="${type}"`));
    assert.match(html, /data-earth-duel-hunter="native-rig"/);
    assert.match(rig(html), /data-body-morph="feral"/);
    assert.match(rig(html), /data-gauntlet-equipped="city-hunter"/);
    assert.match(html, /data-earth-duel-hunter-reduced-motion="true"/);
    assert.equal(JSON.stringify(state), before);
  }
});

test('an unarmed encounter keeps weapons at rest and missing presentation retains the declared schematic limit', () => {
  const civilian = act(null, { type: 'capture-start', captive: 'civilian' });
  const html = panel(civilian);
  assert.equal(civilian.capture.view.phase, 'decision');
  assert.match(html, /data-earth-duel-hunter-stowed="true"/);
  assert.match(slot(html, 'wristblades'), /opacity:0/);
  assert.doesNotMatch(html, /data-rig-slot="weapon-combistick"/);
  const legacy = scene({ playerPresentation: undefined, hasBiomask: false });
  assert.match(legacy, /data-earth-duel-hunter="schematic"/);
  assert.match(legacy, /data-earth-duel-hunter-limit="presentation-not-supplied"/);
  assert.doesNotMatch(legacy, /data-hunter-rig=""|data-earth-duel-biomask/);
});
