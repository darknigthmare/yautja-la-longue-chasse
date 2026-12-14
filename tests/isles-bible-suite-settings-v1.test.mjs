import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBibleSuiteSettingsV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));

test('the difficulty table matches the Bible §5', () => {
  const {normal, realisme, hardcore} = S.ISLES_DIFFICULTIES_V1;
  assert.deepEqual([normal.alertRiseMultiplier, realisme.alertRiseMultiplier, hardcore.alertRiseMultiplier], [1, 1.25, 1.5]);
  assert.deepEqual([normal.alertLoseSeconds, realisme.alertLoseSeconds, hardcore.alertLoseSeconds], [30, 60, 90]);
  assert.deepEqual([normal.humanSightMultiplier, realisme.humanSightMultiplier, hardcore.humanSightMultiplier], [1, 1.25, 1.25]);
  assert.equal(hardcore.death.unexposedTrophiesLost, true);
  assert.equal(hardcore.death.reputationLevelsLost, 1);
  assert.equal(normal.death.unexposedTrophiesLost, false);
  assert.deepEqual([normal.contamination.label, realisme.contamination.label, hardcore.contamination.label], ['lente', 'moyenne', 'rapide']);
  assert.equal(normal.marks.automatic, true);
  assert.equal(hardcore.marks.showUncertain, false);
  assert.equal(S.islesAltarContractHonourV1(normal, 0), 50);
  assert.equal(S.islesAltarContractHonourV1(hardcore, 1), 200);
  assert.equal(S.islesAltarContractHonourV1(hardcore, 9), 200);
});

test('Normal and Réalisme change at any time; Hardcore only at creation and never after', () => {
  const normal = S.createIslesDifficultyChoiceV1('normal');
  const up = S.changeIslesDifficultyV1(normal, 'realisme');
  assert.equal(up.ok, true);
  assert.equal(S.changeIslesDifficultyV1(up.choice, 'normal').choice.id, 'normal');
  const toHard = S.changeIslesDifficultyV1(normal, 'hardcore');
  assert.equal(toHard.ok, false);
  assert.ok(toHard.reason);
  const hard = S.createIslesDifficultyChoiceV1('hardcore');
  assert.equal(hard.lockedAtCreation, true);
  assert.equal(S.changeIslesDifficultyV1(hard, 'normal').ok, false);
});

test('online, the host decides free hunt; competitive and reverse use the fixed difficulty', () => {
  const own = S.createIslesDifficultyChoiceV1('hardcore');
  assert.equal(S.islesEffectiveDifficultyV1(own, {online: false, mode: 'free', isHost: true}).id, 'hardcore');
  assert.equal(S.islesEffectiveDifficultyV1(own, {online: true, mode: 'free', isHost: false, hostDifficulty: 'realisme'}).id, 'realisme');
  assert.equal(S.islesEffectiveDifficultyV1(own, {online: true, mode: 'free', isHost: true}).id, 'hardcore');
  assert.equal(S.islesEffectiveDifficultyV1(own, {online: true, mode: 'reverse', isHost: true}).id, S.ISLES_FIXED_ONLINE_DIFFICULTY_V1);
  assert.equal(S.islesEffectiveDifficultyV1(own, {online: true, mode: 'free', isHost: false}).id, 'normal');
});

test('palettes: thermal ramps get lighter, every marker keeps its shape across modes', () => {
  for (const [mode, ramp] of Object.entries(S.ISLES_THERMAL_PALETTES_V1)) {
    const l = ramp.map(S.islesRelativeLuminanceV1);
    for (let i = 1; i < l.length; i++) assert.ok(l[i] > l[i - 1], mode + ' stop ' + i);
  }
  const base = S.islesMarkerPaletteV1('standard');
  for (const mode of ['protanopie', 'deuteranopie', 'tritanopie', 'monochrome']) {
    const p = S.islesMarkerPaletteV1(mode);
    for (const kind of Object.keys(base)) {
      assert.equal(p[kind].shape, base[kind].shape);
      assert.match(p[kind].color, /^#[0-9a-f]{6}$/);
    }
  }
  assert.equal(new Set(Object.values(base).map(s => s.shape)).size, Object.keys(base).length, 'shapes are distinct');
  assert.equal(base['non-combattant'].label, 'Jamais une proie');
});

test('effects, text size, timing windows and line duration', () => {
  const a = {...S.DEFAULT_ISLES_ACCESSIBILITY_V1, effects: S.ISLES_REDUCED_EFFECTS_V1, textSize: 'grand', longWindowsSolo: true};
  assert.equal(S.islesEffectAmountV1(a, 'shake', 8), 0);
  assert.equal(S.islesEffectAmountV1(a, 'flashes', 1), 0.25);
  assert.equal(S.islesTextScaleV1(a), 1.25);
  assert.equal(S.islesTimingWindowMultiplierV1(a, false), 1.5);
  assert.equal(S.islesTimingWindowMultiplierV1(a, true), 1);
  assert.equal(S.islesLineSecondsV1('court'), 3);
  assert.equal(S.islesLineSecondsV1('x'.repeat(150)), 10);
});

test('default bindings mirror the current Isles keys and have no conflict', () => {
  const b = S.defaultIslesBindingsV1();
  assert.deepEqual(S.validateIslesBindingsV1(b), []);
  assert.deepEqual(b.keyboard.melee, ['KeyE', 'KeyJ']);
  assert.equal(b.gamepad.jump, 0);
  assert.equal(b.gamepad.pause, 9);
  assert.equal(b.gamepad.leap, 12);
  assert.deepEqual(S.islesKeyboardLogicalCodesV1('KeyJ', b), ['KeyE']);
  assert.deepEqual(S.islesKeyboardLogicalCodesV1('ArrowUp', b), ['ArrowUp']);
  // KeyY belongs to two contexts that never overlap; both read the same logical code.
  assert.deepEqual(S.islesKeyboardLogicalCodesV1('KeyY', b), ['KeyY']);
});

test('rebinding swaps instead of leaving an action without a key; reserved keys are refused', () => {
  const b = S.defaultIslesBindingsV1();
  const r = S.rebindIslesKeyV1(b, 'cloak', 'KeyF');
  assert.equal(r.ok, true);
  assert.equal(r.swappedWith, 'weapon');
  assert.deepEqual(r.bindings.keyboard.cloak, ['KeyF']);
  assert.deepEqual(r.bindings.keyboard.weapon, ['KeyC']);
  assert.deepEqual(S.validateIslesBindingsV1(r.bindings), []);
  assert.deepEqual(S.islesKeyboardLogicalCodesV1('KeyF', r.bindings), ['KeyC']);
  assert.equal(S.rebindIslesKeyV1(b, 'jump', 'Escape').ok, false);
  assert.equal(S.rebindIslesKeyV1(b, 'jump', 'ArrowUp').ok, false);
  // Pause keeps Escape: a new pause key goes in the second slot.
  assert.deepEqual(S.rebindIslesKeyV1(b, 'pause', 'KeyP').bindings.keyboard.pause, ['Escape', 'KeyP']);
  // A moved default key no longer triggers its old action.
  const moved = S.rebindIslesKeyV1(b, 'map', 'F2').bindings;
  assert.deepEqual(S.islesKeyboardLogicalCodesV1('KeyM', moved), []);
  assert.deepEqual(S.islesKeyboardLogicalCodesV1('F2', moved), ['KeyM']);
  assert.equal(S.islesActionKeyLabelV1(moved, 'map'), 'F2');
});

test('validation reports conflicts, missing keys and reserved keys', () => {
  const b = S.defaultIslesBindingsV1();
  const conflict = {...b, keyboard: {...b.keyboard, cloak: ['KeyF']}};
  assert.ok(S.validateIslesBindingsV1(conflict).some(i => i.kind === 'conflict' && i.actions.includes('weapon')));
  const missing = {...b, keyboard: {...b.keyboard, interact: []}};
  assert.ok(S.validateIslesBindingsV1(missing).some(i => i.kind === 'missing'));
  const reserved = {...b, keyboard: {...b.keyboard, jump: ['Tab']}};
  assert.ok(S.validateIslesBindingsV1(reserved).some(i => i.kind === 'reserved'));
  const pad = {...b, gamepad: {...b.gamepad, cloak: 0}};
  assert.ok(S.validateIslesBindingsV1(pad).some(i => i.kind === 'conflict' && i.device === 'gamepad'));
});

test('gamepad rebinding swaps buttons and the pad snapshot maps to logical codes', () => {
  const b = S.defaultIslesBindingsV1();
  const r = S.rebindIslesPadV1(b, 'trophy', 1);
  assert.equal(r.swappedWith, 'interact');
  assert.equal(r.bindings.gamepad.trophy, 1);
  assert.equal(r.bindings.gamepad.interact, null);
  assert.equal(S.rebindIslesPadV1(b, 'pause', null).ok, false);
  assert.equal(S.rebindIslesPadV1(b, 'jump', 16).ok, false);
  const buttons = Array.from({length: 16}, (_, i) => ({pressed: i === 1, value: 0}));
  const codes = S.islesGamepadLogicalCodesV1({axes: [-0.9, 0.5], buttons}, r.bindings);
  assert.deepEqual([...codes].sort(), ['KeyA', 'KeyS', 'KeyT']);
  assert.equal(S.islesActionKeyLabelV1(r.bindings, 'trophy', 'gamepad'), 'B');
});

test('settings normalize and serialize; tampering cannot unlock Hardcore or keep conflicts', () => {
  const s = S.createIslesSuiteSettingsV1('hardcore');
  const custom = {...s, accessibility: {...s.accessibility, colorMode: 'tritanopie', subtitles: false, effects: {shake: 0, flashes: 0.5, blur: 0}},
    onboarding: {guidedHunt: false, tips: true}, bindings: S.rebindIslesKeyV1(s.bindings, 'cloak', 'KeyF').bindings};
  const back = S.normalizeIslesSuiteSettingsV1(JSON.parse(JSON.stringify(S.serializeIslesSuiteSettingsV1(custom))));
  assert.deepEqual(back, S.normalizeIslesSuiteSettingsV1(custom));
  assert.equal(back.accessibility.colorMode, 'tritanopie');
  assert.equal(back.onboarding.guidedHunt, false);
  assert.deepEqual(back.bindings.keyboard.cloak, ['KeyF']);
  assert.equal(S.normalizeIslesSuiteSettingsV1({version: 1, difficulty: {id: 'hardcore', lockedAtCreation: false}}).difficulty.lockedAtCreation, true);
  assert.equal(S.normalizeIslesSuiteSettingsV1({version: 1, difficulty: {id: 'normal', lockedAtCreation: true}}).difficulty.lockedAtCreation, false);
  const broken = S.normalizeIslesSuiteSettingsV1({version: 1, accessibility: {textSize: 'énorme', effects: {shake: 7}},
    bindings: {keyboard: {cloak: ['KeyF']}, gamepad: {jump: 99}}});
  assert.equal(broken.accessibility.textSize, 'normal');
  assert.equal(broken.accessibility.effects.shake, 1);
  assert.deepEqual(broken.bindings, S.defaultIslesBindingsV1());
  assert.deepEqual(S.normalizeIslesSuiteSettingsV1('junk'), S.createIslesSuiteSettingsV1());
});

const press = (down, axes = [0, 0, 0, 0]) => ({axes, buttons: Array.from({length: 16}, (_, i) => ({pressed: down.includes(i), value: 0}))});

test('gamepad alone: the 13 actions without a button get an LB chord (combat) or a radial entry (menus)', () => {
  const b = S.defaultIslesBindingsV1();
  assert.deepEqual(S.islesPadUnreachableActionsV1(b), []);
  assert.deepEqual(S.validateIslesBindingsV1(b), []);
  for (const id of ['run', 'parry', 'dodge', 'trophy', 'technique', 'rotateCamera', 'zoom']) {
    assert.equal(b.gamepad[id], null, id);
    assert.equal(b.gamepadChords[id].modifier, S.ISLES_PAD_MODIFIER_V1, id);
  }
  assert.deepEqual(b.radial.entries.map(e => e.action), ['map', 'field', 'squad', 'callShip', 'acceptDuel', 'selfDestruct']);
  assert.deepEqual(b.radial.open, {modifier: 4, button: 8});
  assert.equal(S.islesActionKeyLabelV1(b, 'dodge', 'gamepad'), 'LB + B');
  assert.equal(S.islesActionKeyLabelV1(b, 'map', 'gamepad'), 'Menu radial (LB + Select)');
  assert.equal(S.islesActionKeyLabelV1(b, 'jump', 'gamepad'), 'A');
  assert.deepEqual(S.islesPadRadialEntriesV1(b, 'libre').map(e => e.action), ['map', 'field', 'squad', 'callShip']);
  assert.deepEqual(S.islesPadRadialEntriesV1(b, 'inversee').map(e => e.action), ['map', 'field', 'squad', 'acceptDuel', 'selfDestruct']);
  // Without chords in the bindings (older saves), only the 16 buttons reach actions.
  assert.ok(S.islesPadUnreachableActionsV1({keyboard: b.keyboard, gamepad: b.gamepad}).includes('run'));
});

test('validation accepts modifier chords and refuses malformed or duplicated ones; rebinding a chord swaps', () => {
  const b = S.defaultIslesBindingsV1();
  const dup = {...b, gamepadChords: {...b.gamepadChords, parry: {modifier: 4, button: 1}}};
  assert.ok(S.validateIslesBindingsV1(dup).some(i => i.kind === 'conflict' && i.actions.includes('parry') && i.actions.includes('dodge')));
  assert.ok(S.validateIslesBindingsV1({...b, gamepadChords: {...b.gamepadChords, run: {modifier: 4, button: 4}}}).some(i => i.kind === 'invalid'));
  assert.ok(S.validateIslesBindingsV1({...b, gamepadChords: {...b.gamepadChords, run: {modifier: 4, button: 8}}}).some(i => i.kind === 'conflict'),
    'the radial opener is not a free chord');
  assert.ok(S.validateIslesBindingsV1({...b, radial: {open: b.radial.open, entries: [{action: 'map'}, {action: 'map'}]}}).some(i => i.kind === 'invalid'));
  const r = S.rebindIslesPadChordV1(b, 'parry', {modifier: 4, button: 1});
  assert.equal(r.ok, true);
  assert.equal(r.swappedWith, 'dodge');
  assert.deepEqual(r.bindings.gamepadChords.dodge, {modifier: 4, button: 2});
  assert.deepEqual(S.validateIslesBindingsV1(r.bindings), []);
  assert.equal(S.rebindIslesPadChordV1(b, 'run', {modifier: 4, button: 8}).ok, false);
  assert.equal(S.rebindIslesPadChordV1(b, 'run', {modifier: 2, button: 2}).ok, false);
  // Chords survive a save; a broken chord set falls back to the defaults.
  const s = {...S.createIslesSuiteSettingsV1(), bindings: r.bindings};
  const back = S.normalizeIslesSuiteSettingsV1(JSON.parse(JSON.stringify(S.serializeIslesSuiteSettingsV1(s))));
  assert.deepEqual(back.bindings.gamepadChords.parry, {modifier: 4, button: 1});
  assert.deepEqual(S.normalizeIslesBindingsV1({gamepadChords: {run: {modifier: 4, button: 1}}}).gamepadChords, b.gamepadChords);
  assert.deepEqual(S.normalizeIslesBindingsV1({}).radial, b.radial);
});

test('the LB layer: chords replace the button, a tap of LB still scans; the radial menu picks with the right stick', () => {
  const b = S.defaultIslesBindingsV1();
  // Stateless: LB + B = dodge (AltLeft) instead of interact (KeyG) and without scan (KeyN).
  assert.deepEqual([...S.islesGamepadLogicalCodesV1(press([4, 1]), b)], ['AltLeft']);
  assert.deepEqual([...S.islesGamepadLogicalCodesV1(press([1]), b)], ['KeyG']);
  // Stateful: holding LB sends nothing; a short tap sends Scan once; a long hold or a chord does not.
  let st = S.createIslesPadLayerStateV1(), out;
  out = S.stepIslesGamepadV1(st, press([4]), b, 0.1); st = out.state;
  assert.equal(out.codes.size, 0);
  out = S.stepIslesGamepadV1(st, press([]), b, 0.1); st = out.state;
  assert.deepEqual([...out.codes], ['KeyN']);
  for (let i = 0; i < 4; i++) { out = S.stepIslesGamepadV1(st, press([4]), b, 0.1); st = out.state; }
  assert.equal(S.stepIslesGamepadV1(st, press([]), b, 0.1).codes.size, 0);
  st = S.createIslesPadLayerStateV1();
  out = S.stepIslesGamepadV1(st, press([4, 0]), b, 0.05); st = out.state;
  assert.deepEqual([...out.codes], ['ShiftLeft']);
  assert.equal(S.stepIslesGamepadV1(st, press([]), b, 0.05).codes.size, 0);
  // Radial: LB + Select open; right stick to the right (entry 1 of 4 in free hunt: Terrain); release fires it.
  st = S.createIslesPadLayerStateV1();
  out = S.stepIslesGamepadV1(st, press([4, 8]), b, 0.05); st = out.state;
  assert.equal(out.radial.entries.length, 4);
  assert.equal(out.codes.has('KeyU'), false, 'Select does not change weapon while the menu is open');
  out = S.stepIslesGamepadV1(st, press([4, 8], [0, 0, 1, 0]), b, 0.05); st = out.state;
  assert.equal(out.radial.pick, 1);
  out = S.stepIslesGamepadV1(st, press([]), b, 0.05);
  assert.deepEqual([...out.codes], ['KeyI']);
  assert.equal(out.radial, null);
  assert.equal(out.state.radialOpen, false);
});

test('a Hardcore player in a non-Hardcore host session plays the host rules; their own Hardcore save is not at stake', () => {
  const own = S.createIslesDifficultyChoiceV1('hardcore');
  const guest = {online: true, mode: 'free', isHost: false, hostDifficulty: 'normal'};
  assert.equal(S.islesEffectiveDifficultyV1(own, guest).id, 'normal');
  assert.equal(S.islesEffectiveDifficultyV1(own, guest).death.unexposedTrophiesLost, false);
  assert.equal(S.islesHardcoreSaveAtStakeV1(own, guest), false);
  assert.equal(S.islesHardcoreSaveAtStakeV1(own, {online: false, mode: 'free', isHost: true}), true);
  assert.equal(S.islesHardcoreSaveAtStakeV1(own, {online: true, mode: 'free', isHost: true}), true);
  assert.equal(S.islesHardcoreSaveAtStakeV1(own, {online: true, mode: 'reverse', isHost: true}), false);
  assert.equal(S.islesHardcoreSaveAtStakeV1(S.createIslesDifficultyChoiceV1('normal'), {online: false, mode: 'free', isHost: true}), false);
  assert.equal(own.lockedAtCreation, true);
});
