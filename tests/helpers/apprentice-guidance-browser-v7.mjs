import assert from 'node:assert/strict';
import { apprenticeTrialQaV5, apprenticeTrialBrowserGlobalsV5 } from './apprentice-trial-v5-fixture.mjs';
import { apprenticeTwentyFixtureV7, withApprenticeSpawnSeedV7, APPRENTICE_SPAWN_SEED_V7 } from './apprentice-twenty-v7.mjs';

/** Freeze observed moments from the native CPU controller. No actor, damage,
 * trial counter, witness or rule is assigned for a desired screenshot. */
export async function apprenticeGuidanceBrowserCasesV7() {
  const restore = apprenticeTrialBrowserGlobalsV5();
  try {
    const qa = await apprenticeTrialQaV5({ modules: ['app/game/systems/apprenticeTrialGuidanceV7.ts'] });
    const project = qa.load('app/game/systems/apprenticeTrialGuidanceV7.ts').apprenticeTrialFieldGuidanceV7;
    const cases = new Map(), seenCodes = new Set(), seenCombat = new Set();
    const clone = value => JSON.parse(JSON.stringify(value));
    const person = body => ({ id: body.id ?? 'mentor', x: body.x, y: body.y, width: body.width,
      height: body.height, health: body.health, maxHealth: body.maxHealth,
      grounded: body.grounded, status: body.status ?? null, order: body.order ?? null });
    const take = (id, label, t, guidance) => {
      if (cases.has(id)) return;
      cases.set(id, { id, label, guidance: clone(guidance), observed: {
        apprenticeId: t.f.id, missionId: t.mission.id, runId: t.runId, elapsed: t.state.elapsed,
        pupil: person(t.pupil), witness: person(t.witness), mentor: person(t.state.player),
        mentorMedicomps: t.state.player.medicomps, mentorTreatment: clone(t.state.player.medicompTreatment ?? null),
        opponent: { ...person(t.enemy), archetype: t.enemy.archetype, alive: t.enemy.alive, active: t.enemy.active },
        nativeTrial: clone(t.state.insertion.apprenticeTrialV5),
      } });
    };
    const observe = t => {
      const input = { player: t.state.player, world: t.state.world, enemies: t.state.enemies,
        enemyBrains: t.state.aiBrains, covers: t.state.world.covers.filter(cover => !t.state.brokenPillarIds.has(cover.id)) };
      const guidance = project(t.state.insertion, input);
      assert.ok(guidance, 'native admitted trial always supplies its read-only guidance');
      seenCodes.add(guidance.code); if (guidance.combat) seenCombat.add(guidance.combat);
      if (guidance.code === 'observe-before-strike' && guidance.readout.value > .2 && guidance.readout.value < guidance.readout.target)
        take('observe', 'Observer avant de frapper', t, guidance);
      if (guidance.code === 'place-witness' && guidance.witness.state === 'out-of-sight')
        take('witness', 'Rapprocher le témoin', t, guidance);
      // Another live priority (for example the witness) may legitimately be
      // the heading while the independent contact diagnostic names the body.
      if (guidance.combat?.includes('coupe sa trajectoire') || guidance.combat?.includes('coupe la trajectoire'))
        take('contact', 'Libérer la trajectoire', t, guidance);
      if (guidance.code === 'care-needed' && guidance.care)
        take('care', 'Préserver le retour', t, guidance);
      if (guidance.code === 'return-together' && guidance.readout.ready)
        take('ready', 'Revenir ensemble', t, guidance);
    };
    for (const id of ['apprentice-velka', 'apprentice-rhaak', 'apprentice-korr']) {
      withApprenticeSpawnSeedV7(() => {
        const fixture = apprenticeTwentyFixtureV7(qa, id), t = fixture.admitted();
        const frame = t.frame;
        t.frame = (...args) => { frame(...args); observe(t); };
        fixture.perform(t); observe(t);
      });
      if (cases.size === 5) break;
    }
    const ordered = ['observe', 'witness', 'contact', 'care', 'ready'];
    assert.deepEqual(ordered.filter(id => !cases.has(id)), [],
      `Every screenshot comes from observed native frames; seen codes: ${[...seenCodes].join(', ')}; combat: ${[...seenCombat].join(' / ')}`);
    return { version: 1, seed: APPRENTICE_SPAWN_SEED_V7,
      scope: 'Read-only guidance projection sampled immediately after actual HuntCanvas CPU frames, then frozen for rendering.',
      admissions: ['V5 campaign formation and recruitment preconditions retained', 'Existing clear arena and initial spawns admitted before the observed loop',
        'Original mission opponent and maximum health retained', 'The existing fixture may admit 45 percent prior damage attributed to the mentor',
        'All subsequent movements, strikes, tactical orders and care use the existing native frame loop',
        'No objective completion, extraction or ceremony is played by the browser HUD host'],
      observedCodes: [...seenCodes], cases: ordered.map(id => cases.get(id)) };
  } finally { restore(); }
}
