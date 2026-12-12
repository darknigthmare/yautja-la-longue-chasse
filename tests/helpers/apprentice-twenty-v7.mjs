import assert from 'node:assert/strict';
import { apprenticeTrialFixtureV5 } from './apprentice-trial-v5-fixture.mjs';

export const APPRENTICE_SPAWN_SEED_V7 = 0x20261210;
/** Freeze the native placement jitter before each scenario. The seed is
 * chosen once for the whole suite, not searched for a successful fight.
 * Production still creates the original enemies with their real statistics. */
export function withApprenticeSpawnSeedV7(run) {
  const previous = Math.random;
  let state = APPRENTICE_SPAWN_SEED_V7;
  Math.random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 0x100000000; };
  try { return run(); } finally { Math.random = previous; }
}

/** Additional native qualification, with the V5 admissions left untouched.
 * These plans issue movement, tactical orders and Medicomp inputs only. They
 * do not assign positions, health, statistics, trial counters or enemy AI.
 * Korr needs a real approach past a ranged opponent; Rhaak needs the mentor
 * to share the risk, leave room for the witness and take his own treatment.
 * This is a bounded fight/extraction recipe, not a whole-map playthrough. */
export function apprenticeTwentyFixtureV7(qa, id) {
  const fixture = apprenticeTrialFixtureV5(qa, { id });
  const native = qa.load('app/game/systems/apprenticeTrialNativeV5.ts');
  const insertion = qa.load('app/game/systems/huntInsertion.ts');
  const trace = [];
  const order = (t, memberId, command) => {
    assert.equal(qa.canvas.commandHuntCompanion(t.state, memberId, command), true,
      `${id}: ${command} is available to ${memberId}`);
    trace.push({ at: t.state.elapsed, memberId, command });
  };
  const frame = (t, held = [], pressed = []) => {
    t.frame(held, pressed);
    if (pressed.includes('heal')) trace.push({ at: t.state.elapsed, command: 'mentor-medicomp',
      health: t.state.player.health, charges: t.state.player.medicomps,
      phase: t.state.player.medicompTreatment?.phase ?? null });
  };
  const moveToward = (body, x) => Math.abs(x - body.x) > 10 ? [x > body.x ? 'right' : 'left'] : [];

  function regroup(t) {
    order(t, id, 'hold'); order(t, t.witness.id, 'hold');
    const centreX = body => body.x + body.width / 2;
    const outward = centreX(t.pupil) + 600 < t.state.world.width ? 1 : -1;
    for (let step = 0; step < 240 && (centreX(t.state.player) - centreX(t.pupil)) * outward < 420; step++)
      frame(t, [outward > 0 ? 'right' : 'left'], step % 45 === 0 ? ['jump'] : []);
    for (let step = 0; step < 120 && !t.state.player.grounded; step++) frame(t);
    assert.ok((centreX(t.state.player) - centreX(t.pupil)) * outward >= 360,
      `${id}: mentor walked clear of the actual companion bodies`);
    order(t, id, 'regroup');
    for (let step = 0; step < 360 && !native.apprenticeTrialNativeReadoutV5(t.state.insertion.apprenticeTrialV5)?.ready; step++) {
      const row = t.state.insertion.apprenticeTrialV5.opponents.find(entry => entry.enemyId === t.enemy.id);
      const meet = row?.regroupDistance >= 160 && Math.abs(centreX(t.state.player) - centreX(t.pupil)) < 150;
      frame(t, meet ? [centreX(t.state.player) > centreX(t.pupil) ? 'left' : 'right'] : []);
    }
  }

  function perform(t) {
    if (!['apprentice-korr', 'apprentice-rhaak'].includes(id))
      return fixture.performNativeTrial(t);
    const rhaak = id === 'apprentice-rhaak';
    let mode = 'engage', healingJustStarted = false;
    order(t, id, 'follow');
    for (let step = 0; step < 4200 && t.enemy.alive && t.state.player.health > 0; step++) {
      if (t.state.aiBrains[t.enemy.id]?.mode === 'flee' && t.witness.order !== 'regroup')
        order(t, t.witness.id, 'regroup');
      if (mode === 'engage' && t.pupil.health < t.pupil.maxHealth * .5 &&
          qa.canvas.commandHuntCompanion(t.state, id, 'aid'))
        trace.push({ at: t.state.elapsed, memberId: id, command: 'aid', charges: t.state.player.medicomps });
      if (rhaak && mode === 'engage' && t.state.player.health < 70 && t.state.player.medicomps > 0) {
        mode = 'retreat'; order(t, id, 'hold');
        trace.push({ at: t.state.elapsed, command: 'mentor-retreat-for-treatment' });
      }
      const melee = insertion.evaluateCompanionMeleeV27(t.state.insertion, t.pupil,
        { player: t.state.player, world: t.state.world, enemies: t.state.enemies, enemyBrains: t.state.aiBrains });
      // Beyond the opponent, the mentor leaves the actual strike corridor
      // free. A regrouping witness needs more room than the close flank.
      const clearWitness = rhaak && (melee.reason === 'ally-in-lane' || t.enemy.health < 10);
      const desired = t.enemy.x + (mode !== 'engage' ? 340 : clearWitness ? 250 : 60);
      let held = moveToward(t.state.player, desired), pressed = !rhaak && step % 45 === 0 ? ['jump'] : [];
      if (mode === 'retreat' && desired - t.state.player.x < 15 && t.state.player.grounded) {
        mode = 'healing'; held = []; pressed = ['heal']; healingJustStarted = true;
      }
      if (mode === 'healing') {
        held = [];
        if (healingJustStarted) healingJustStarted = false;
        else if (!t.state.player.medicompTreatment) { mode = 'engage'; order(t, id, 'follow'); }
        else if (t.state.player.medicompTreatment.interrupted) pressed = ['heal'];
      }
      frame(t, held, pressed);
    }
    assert.equal(t.enemy.alive, false, `${id}: native engagement did not complete`);
    assert.equal(t.enemy.riteClaimantV18, id, `${id}: the actual killer is the apprentice`);
    if (fixture.family === 'regroup') regroup(t);
    const evidence = native.apprenticeTrialEvidenceV5(t.state.insertion.apprenticeTrialV5, t.state.enemies);
    assert.ok(evidence, `${id}: native movement, strikes and witness must provide the evidence`);
    return evidence;
  }
  return { ...fixture, perform, trace };
}
