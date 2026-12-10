import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveHuntDriverV2 } from './helpers/reserve-hunt-driver-v2.mjs';

const source = homeworldSceneSsrV78();
const saves = source.load('app/game/save.ts');
const reserve = source.load('app/game/systems/reserveHuntV1.ts');
const sim = source.load('app/game/systems/reserveHuntSimulationV1.ts');
const worlds = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const medical = source.load('app/game/systems/playerProstheticsV1.ts');
const bridge = source.load('app/game/systems/reserveHuntMedicalV1.ts');
const OWNER = '2026-12-08T14:00:00.000Z', KEY = 'reserve-medical-test';
const CONTEXT = { shipId: 'game-preserve-ship', personalShipAvailable: true };
const CLINIC = { kind: 'ship', roomId: 'medbay', atTreatmentStation: true };
let serial = 0;

/** Existing wounds are declared fixtures. All reserve damage, terminal results,
 * input batches and campaign writes below use the original production systems. */
function fixture({ mode = 'standard', injured = false } = {}) {
  const save = saves.defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: 'elite', acquiredRankIdV166: 'elite', clanMarks: 10000 };
  if (mode !== 'standard') save.prostheticsV1 = medical.transactPlayerProstheticsV1(undefined, {
    ownerCreatedAt: OWNER, clanMarks: save.profile.clanMarks, isBadBlood: false, presence: CLINIC, now: OWNER,
  }, { id: 'declared-recovery-mode', expectedRevision: 0, action: 'set-mode', mode }).state;
  if (injured) save.prostheticsV1 = medical.recordPlayerSevereInjuryV1(save.prostheticsV1, OWNER, {
    id: 'declared-existing-wound', sessionId: 'declared-previous-hunt', missionId: 'jungle-vey',
    slot: 'left-leg', source: 'severe-incapacitation', severity: 'serious', at: OWNER,
  }, { confirmedSevere: true, protectedEncounter: false }).state;
  const values = new Map();
  const storage = { failPrimary: false,
    getItem: key => values.get(key) ?? null, removeItem: key => values.delete(key),
    setItem(key, value) { if (key === KEY && this.failPrimary) throw new DOMException('QA quota', 'QuotaExceededError'); values.set(key, value); },
  };
  const written = saves.writeSaveWithStatus(save, storage, KEY); assert(written.persisted, written.failure);
  return { save: written.save, storage };
}
function read(game) {
  const parsed = saves.parseSaveImport(game.storage.getItem(KEY)); assert(parsed.save, parsed.failure); return parsed.save;
}
function command(game, payload) {
  return { ...payload, ownerCreatedAt: OWNER, expectedRevision: game.save.reserveHuntV1?.revision ?? 0,
    commandId: `reserve-medical:${++serial}` };
}
function proposal(game, payload) {
  const cmd = command(game, payload), before = JSON.stringify(game.save);
  const result = reserve.runReserveHuntCommand(game.save, cmd, CONTEXT);
  assert(result.ok, result.message); assert.equal(JSON.stringify(game.save), before, 'le réducteur reste pur');
  return { command: cmd, candidate: { ...game.save, ...result.update } };
}
function commit(game, prepared) {
  const written = saves.writeSaveWithStatus(prepared.candidate, game.storage, KEY);
  assert(written.persisted, `${prepared.command.type}: ${written.failure}`);
  game.save = written.save; assert.deepEqual(read(game).reserveHuntV1, written.save.reserveHuntV1);
  return prepared.command;
}
const act = (game, payload) => commit(game, proposal(game, payload));
function launch(game, rules = {}, medicalRules = true) {
  act(game, { type: 'configure', draft: { ...reserve.getReserveHuntView(game.save, CONTEXT).state.draft,
    source: 'wild', preyIds: [], headStartSeconds: 0, equipment: 'unarmed' } });
  return act(game, { type: 'launch', ...rules, ...(medicalRules ? { medicalRules: 'recovery-v1' } : {}) });
}
const terminal = field => ['returned', 'incapacitated'].includes(field.phase);
function advance(game, choose, stop, { limit = 10000, beforeTerminalCommit } = {}) {
  let ticks = 0, last;
  while (!stop(game.save.reserveHuntV1.active) && ticks < limit) {
    let predicted = game.save.reserveHuntV1.active; const frames = [];
    while (frames.length < 120 && ticks < limit && !stop(predicted) && !terminal(predicted)) {
      const input = choose(predicted); frames.push(input); predicted = sim.stepReserveHuntField(predicted, input); ticks++;
    }
    assert(frames.length, 'la simulation produit les prochaines commandes');
    const prepared = proposal(game, { type: 'field-advance', frames });
    if (terminal(predicted)) beforeTerminalCommit?.(prepared);
    last = commit(game, prepared);
    assert.deepEqual(game.save.reserveHuntV1.active, predicted, 'le writer rejoue les mêmes entrées');
  }
  assert(stop(game.save.reserveHuntV1.active), `objectif natif avant ${limit} ticks`);
  return last;
}
function pursuit() {
  const pilot = reserveHuntDriverV2(worlds);
  return field => {
    if (field.phase === 'insertion') return {};
    const target = field.prey[0];
    if (field.hybrid) {
      const targetScene = field.hybrid.actors[target.id].sceneId;
      return targetScene !== field.hybrid.sceneId ? pilot.travel(field, targetScene) : pilot.toward(field, target);
    }
    const gap = target.x - field.player.x;
    return { move: gap > 20 ? 1 : gap < -20 ? -1 : 0 };
  };
}

test('new V1, V2 and canopy departures freeze owner, dossier and bounded mobility; old receipts keep their rules', () => {
  const layouts = [{}, { layout: 'hybrid-v2' },
    { layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v2' }];
  for (const rules of layouts) {
    const game = fixture({ injured: true }), beforeMedical = game.save.prostheticsV1;
    const launched = launch(game, rules), field = game.save.reserveHuntV1.active;
    assert.equal(field.recoveryV1.ownerCreatedAt, OWNER);
    assert.equal(field.recoveryV1.dossierRevision, beforeMedical.revision);
    assert.equal(field.recoveryV1.moveSpeedMultiplier, .94);
    assert.deepEqual(read(game).reserveHuntV1.active.recoveryV1, field.recoveryV1);
    assert.deepEqual(reserve.runReserveHuntCommand(game.save, launched, CONTEXT).update, {});
    const old = fixture({ injured: true }); launch(old, rules, false);
    assert.equal(old.save.reserveHuntV1.active.recoveryV1, undefined);
    assert.equal(read(old).reserveHuntV1.lastCommand.medicalRules, undefined);
  }
});

test('recovery affects fresh walking targets in both views; assisted movement, V2 jumps and dodges retain their reach', () => {
  for (const rules of [{}, { layout: 'hybrid-v2' }]) {
    for (const mode of ['standard', 'assisted']) {
      const game = fixture({ mode, injured: true }); launch(game, rules);
      advance(game, () => ({}), field => field.phase === 'hunt');
      let wounded = game.save.reserveHuntV1.active, reference = structuredClone(wounded); delete reference.recoveryV1;
      const expected = mode === 'assisted' ? 1 : .94;
      for (let frame = 0; frame < 8; frame++) {
        const next = sim.stepReserveHuntField(wounded, { move: 1 }), control = sim.stepReserveHuntField(reference, { move: 1 });
        const actualStep = Math.hypot(next.player.x - wounded.player.x, next.player.y - wounded.player.y);
        const controlStep = Math.hypot(control.player.x - reference.player.x, control.player.y - reference.player.y);
        assert(controlStep > 0);
        assert(Math.abs(actualStep / controlStep - expected) < 1e-8, 'le facteur ne se multiplie pas d’une trame à la suivante');
        wounded = next; reference = control;
      }
      if (rules.layout) for (const action of ['jump', 'dodge']) {
        const start = game.save.reserveHuntV1.active, plain = structuredClone(start); delete plain.recoveryV1;
        const next = sim.stepReserveHuntField(start, { move: 1, [action]: true });
        const control = sim.stepReserveHuntField(plain, { move: 1, [action]: true });
        assert.deepEqual(next.player, control.player, action);
        assert.deepEqual(next.hybrid.player, control.hybrid.player, action);
      }
    }
  }
});

for (const [label, rules] of [['V1', {}], ['V2', { layout: 'hybrid-v2' }]]) {
  test(`${label}: native incapacity, atomic return, failed write, reload and free clinic care share one torso record`, () => {
    const game = fixture({ mode: 'severe' }); launch(game, rules);
    const launched = game.save.reserveHuntV1.active, marks = game.save.profile.clanMarks, honor = game.save.profile.honor;
    const originalMedical = structuredClone(game.save.prostheticsV1);
    let failedOnce = false;
    const lastCommand = advance(game, pursuit(), terminal, { beforeTerminalCommit(prepared) {
      assert.equal(prepared.candidate.reserveHuntV1.active.phase, 'incapacitated');
      const dropped = { ...prepared.candidate, prostheticsV1: game.save.prostheticsV1 };
      assert.equal(saves.writeSaveWithStatus(dropped, game.storage, KEY).persisted, false, 'un bilan sans sa blessure est refusé');
      const forged = structuredClone(prepared.candidate);
      forged.prostheticsV1.traumas.at(-1).slot = 'right-arm';
      assert.equal(saves.writeSaveWithStatus(forged, game.storage, KEY).persisted, false, 'un bras inventé est refusé');
      const bytes = game.storage.getItem(KEY); game.storage.failPrimary = true;
      const failed = saves.writeSaveWithStatus(prepared.candidate, game.storage, KEY);
      assert.equal(failed.failure, 'write-failed'); assert.equal(game.storage.getItem(KEY), bytes);
      assert.deepEqual(game.save.prostheticsV1, originalMedical);
      game.storage.failPrimary = false; failedOnce = true;
    } });
    assert(failedOnce);
    game.save = read(game);
    const dossier = game.save.prostheticsV1, trauma = dossier.traumas[0];
    assert.equal(game.save.reserveHuntV1.active.player.hp, 0);
    assert.equal(dossier.traumas.length, 1); assert.equal(trauma.slot, 'torso'); assert.equal(trauma.severity, 'serious');
    assert.equal(trauma.sessionId, launched.runId); assert.equal(trauma.source, 'severe-incapacitation');
    assert.equal(dossier.limbs.torso.condition, 'disabled');
    assert.equal(Object.values(dossier.limbs).filter(limb => limb.condition === 'missing').length, 0);
    assert.equal(dossier.traditionalistStanding, 0); assert.equal(game.save.profile.clanMarks, marks);
    assert.equal(game.save.profile.honor, honor); assert.equal(game.save.profile.rankId, 'elite');
    assert.deepEqual(reserve.runReserveHuntCommand(game.save, lastCommand, CONTEXT).update, {});
    act(game, { type: 'archive' });
    const care = medical.transactPlayerProstheticsV1(game.save.prostheticsV1, {
      ownerCreatedAt: OWNER, now: game.save.updatedAt, clanMarks: marks, isBadBlood: false, presence: CLINIC,
    }, { id: `return-care-${label}`, expectedRevision: dossier.revision, action: 'restore', slot: 'torso' });
    const written = saves.writeSaveWithStatus({ ...game.save, ...medical.playerProstheticsSavePatchV1(care, game.save.profile) }, game.storage, KEY);
    assert(written.persisted, written.failure); game.save = written.save;
    assert.equal(read(game).prostheticsV1.limbs.torso.condition, 'sound');
    assert.equal(read(game).prostheticsV1.traumas.length, 1);
    assert.equal(read(game).profile.clanMarks, marks);
    assert.equal(medical.playerProstheticsEffectsV1(read(game).prostheticsV1).moveSpeedMultiplier, 1);
  });
}

test('an older native defeat creates no retroactive medical rule or trauma', () => {
  const game = fixture(); launch(game, {}, false);
  advance(game, pursuit(), terminal);
  assert.equal(game.save.reserveHuntV1.active.phase, 'incapacitated');
  assert.equal(read(game).prostheticsV1, undefined);
});

test('a successful native extraction retains the existing dossier unchanged', () => {
  const game = fixture({ injured: true }); launch(game);
  const before = structuredClone(game.save.prostheticsV1);
  advance(game, field => ({ move: field.player.x > 130 ? -1 : field.player.x < 110 ? 1 : 0, extract: true }), terminal);
  assert.equal(game.save.reserveHuntV1.active.phase, 'returned');
  assert.deepEqual(read(game).prostheticsV1, before);
});

test('the writer refuses care during the sortie, a replaced medical snapshot and an unplayed terminal report', () => {
  const game = fixture({ injured: true }); launch(game, { layout: 'hybrid-v2' });
  const before = game.storage.getItem(KEY), frozen = game.save.reserveHuntV1.active.recoveryV1;
  const care = medical.transactPlayerProstheticsV1(game.save.prostheticsV1, {
    ownerCreatedAt: OWNER, now: game.save.updatedAt, clanMarks: game.save.profile.clanMarks, isBadBlood: false, presence: CLINIC,
  }, { id: 'remote-care', expectedRevision: frozen.dossierRevision, action: 'restore', slot: 'left-leg' });
  assert(care.ok);
  assert.equal(saves.writeSaveWithStatus({ ...game.save, ...medical.playerProstheticsSavePatchV1(care, game.save.profile) }, game.storage, KEY).persisted, false);
  const changed = structuredClone(game.save); changed.reserveHuntV1.active.recoveryV1.moveSpeedMultiplier = 1;
  assert.equal(saves.writeSaveWithStatus(changed, game.storage, KEY).persisted, false);
  assert.equal(reserve.runReserveHuntCommand(changed, command(game, { type: 'field-advance', frames: [{}] }), CONTEXT).ok, false);
  const unplayed = structuredClone(game.save); unplayed.reserveHuntV1.active.phase = 'incapacitated'; unplayed.reserveHuntV1.active.player.hp = 0;
  assert.equal(saves.writeSaveWithStatus(unplayed, game.storage, KEY).persisted, false);
  assert.equal(game.storage.getItem(KEY), before);
  assert.equal(bridge.settleReserveHuntMedicalV1(game.save, { ...game.save.reserveHuntV1.active, phase: 'incapacitated', tick: 20 }).ok, false);
  const invalid = structuredClone(game.save.reserveHuntV1.active); invalid.recoveryV1.moveSpeedMultiplier = .2;
  assert.equal(sim.reserveHuntFieldValidV1(invalid), false);
  invalid.recoveryV1 = frozen; invalid.runId = undefined;
  assert.equal(sim.reserveHuntFieldValidV1(invalid), false);
});

test('unknown, foreign or damaged medical files cannot launch the new rules or spend their deployment cost', () => {
  const game = fixture();
  act(game, { type: 'configure', draft: { ...reserve.getReserveHuntView(game.save, CONTEXT).state.draft, source: 'wild', preyIds: [] } });
  const cmd = command(game, { type: 'launch', medicalRules: 'recovery-v1' });
  for (const dossier of [{ version: 2, ownerCreatedAt: OWNER }, { ...medical.emptyPlayerProstheticsV1(OWNER), ownerCreatedAt: '2026-12-09T14:00:00.000Z' }, { version: 1 }]) {
    const input = { ...game.save, prostheticsV1: dossier }, bytes = JSON.stringify(input);
    assert.equal(reserve.runReserveHuntCommand(input, cmd, CONTEXT).ok, false);
    assert.equal(JSON.stringify(input), bytes);
    assert.equal(reserve.getReserveHuntView(input, CONTEXT).medical.available, false);
  }
  assert.equal(reserve.runReserveHuntCommand(game.save, { ...cmd, medicalRules: 'recovery-v99' }, CONTEXT).ok, false);
});
