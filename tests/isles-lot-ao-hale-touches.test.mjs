// Lot AO (Story ISLES-LOT-AO) · le combat de Hale (I-MP-08) : la priorité de la touche G entre l'action de la mission en
// cours et les actions d'ambiance, le choix final qui n'est jamais fait à la place du joueur, le registre des dégâts reçus.
// Module : app/game/isles/islesInteractPriorityV1.ts (valeurs : islesInteractPriorityV1.json). Doc :
// docs/campagne/ISLES_LOT_AO_HALE_TOUCHES_20261220.md. Valeurs lues dans les JSON ; aucun hasard, aucune horloge.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInteractPriorityV1";
export * from "./app/game/isles/islesBossV1";
export * from "./app/game/isles/islesMissionsV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesInteractPriorityV1'), BOSSES = json('islesBossesV1'), MISSIONS = json('islesMissionsV1');
const MODE = readFileSync('app/game/IslesModeV1.tsx', 'utf8');
const HALE = BOSSES.bosses.hale, MISSION = MISSIONS.list.find(mission => mission.id === HALE.mission);
const CLUE = MISSION.steps.findIndex(step => step.kind === 'clue'), BOSS = MISSION.steps.findIndex(step => step.kind === 'boss'), CHOICE = MISSION.steps.findIndex(step => step.kind === 'choice');
// The centres of the zones of the mission, set apart for the test (the real ones come from the generated world).
const ZONES = {[MISSION.steps[CLUE].zone]: {x: 1000, z: 2000}, [MISSION.steps[BOSS].zone]: {x: 3000, z: 2000}};
const zoneAt = id => ZONES[id] ?? null;
const STATION = ZONES[MISSION.steps[CLUE].zone], GLACIER = ZONES[MISSION.steps[BOSS].zone];
const state = step => ({...F.createIslesMissionStateV1(), id: MISSION.id, step});
const claim = (step, hunter, extra = {}) => F.islesInteractMissionClaimV1(MISSIONS, {fallen: false, boss: null, mission: MISSION, state: state(step),
  hunter: {x: hunter.x, y: 0, z: hunter.z}, inside: null, zoneAt, ...extra});
const READ_RADIUS = Math.max(MISSION.steps[CLUE].radius, MISSIONS.interactRadius);
const STEP_SECONDS = 0.05;
/** Hale brought down by blade blows given through the rules of the fight (shoulder gun first, then the body). */
function haleDown() {
  let boss = F.createIslesBossV1(BOSSES, 'hale', {x: GLACIER.x, y: 0, z: GLACIER.z}, 7);
  const hunter = {x: GLACIER.x + 1, y: 0, z: GLACIER.z}, seen = [];
  for (let i = 0; i < 400 && boss.status === 'fighting'; i++) {
    const target = F.islesBossHitTargetV1(HALE.parts, boss.parts, 'blade');
    const out = F.stepIslesBossV1(BOSSES, boss, {hunter, cloaked: false, moving: false, hits: [{damage: HALE.parts[0].health / 5, weapon: 'blade', ...(target ? {target} : {})}]}, STEP_SECONDS);
    boss = out.state; seen.push(...out.events.map(event => event.type));
  }
  return {boss, hunter, seen};
}
const missionCtx = (hunter, extra = {}) => ({hunter: {x: hunter.x, y: 0, z: hunter.z}, islandId: MISSION.island, night: false, interact: false, interactHeld: false,
  dt: STEP_SECONDS, zoneAt, killed: [], civilianHurt: false, alert: 0, reported: false, ...extra});

test('données : la mission passe avant l’ambiance ; véhicule et épreuve cèdent ; pas d’épreuve pendant un combat de boss', () => {
  assert.equal(RULES.missionBeforeAmbient, true);
  assert.deepEqual(RULES.ambientYields, {vehicle: true, trial: true});
  assert.equal(RULES.trialDuringBossFight, false);
  assert.ok(RULES.damageSources.includes('boss') && RULES.damageSources.includes('froid') && RULES.damageSources.length >= 3);
  assert.ok(CLUE >= 0 && BOSS > CLUE && CHOICE === BOSS + 1, 'I-MP-08 : indice, boss, puis choix');
});

test('salle radio (I-MP-08) : au point de l’indice, la mission réclame G ; hors du rayon de lecture, non', () => {
  assert.equal(claim(CLUE, STATION), 'missionStep');
  assert.equal(claim(CLUE, {x: STATION.x + READ_RADIUS - 0.5, z: STATION.z}), 'missionStep');
  assert.equal(claim(CLUE, {x: STATION.x + READ_RADIUS + 0.5, z: STATION.z}), null);
  assert.equal(claim(BOSS, GLACIER), null, 'le pas « boss » ne se joue pas avec G');
  assert.equal(claim(CLUE, STATION, {fallen: true}), null, 'chasseur à terre : rien');
  assert.equal(claim(CLUE, STATION, {mission: undefined}), null);
});

test('la réclamation suit exactement la lecture de stepIslesMissionV1 (même rayon)', () => {
  for (const offset of [0, READ_RADIUS - 0.01, READ_RADIUS + 0.01, 3 * READ_RADIUS]) {
    const hunter = {x: STATION.x, z: STATION.z + offset};
    const read = F.stepIslesMissionV1(MISSIONS, state(CLUE), 9, {}, missionCtx(hunter, {interact: true})).state.step > CLUE;
    assert.equal(claim(CLUE, hunter) === 'missionStep', read, 'à ' + offset + ' m');
  }
});

test('priorité : une action de mission à portée fait céder le véhicule ; sans elle, le véhicule garde G', () => {
  assert.deepEqual(F.islesInteractAmbientV1(RULES, 'missionStep', false), {vehicle: false, trial: false});
  assert.deepEqual(F.islesInteractAmbientV1(RULES, 'bossChoice', true), {vehicle: false, trial: false});
  assert.deepEqual(F.islesInteractAmbientV1(RULES, null, false), {vehicle: true, trial: true});
  // The rule before lot AO (the defect): the vehicle took G even at the point of the step.
  assert.deepEqual(F.islesInteractAmbientV1({...RULES, missionBeforeAmbient: false}, 'missionStep', true), {vehicle: true, trial: true});
});

test('combat de boss : aucune épreuve d’ambiance ne démarre ; le véhicule reste permis tant que rien de la mission n’est à portée', () => {
  assert.deepEqual(F.islesInteractAmbientV1(RULES, null, true), {vehicle: true, trial: false});
  assert.equal(F.islesInteractAmbientV1({...RULES, trialDuringBossFight: true}, null, true).trial, true);
});

test('Hale à terre : G est réclamé par le choix final ; pas pour Mara (sa vue), pas pour un chasseur tombé', () => {
  const {boss, seen} = haleDown();
  assert.equal(boss.status, 'awaitingChoice');
  assert.ok(seen.includes('choiceAwaited') && seen.includes('partDestroyed'));
  const at = {x: boss.x + 1, z: boss.z};
  assert.equal(claim(CHOICE, at, {boss: {status: boss.status, choiceByInteract: true}}), 'bossChoice');
  assert.equal(claim(CHOICE, at, {boss: {status: boss.status, choiceByInteract: false}}), null);
  assert.equal(claim(CHOICE, at, {boss: {status: boss.status, choiceByInteract: true}, fallen: true}), null);
  assert.equal(claim(CHOICE, at, {boss: {status: 'fighting', choiceByInteract: true}}), null);
  // Relevé loin de Hale après une chute : G ne fait pas le choix à distance et reste libre pour un véhicule (revue de la PR #410).
  assert.equal(claim(CHOICE, at, {boss: {status: boss.status, choiceByInteract: true, away: true}}), null);
});

test('défaut 1 : relevé loin de Hale après une chute, le chasseur ne « le laisse pas au froid » ; la mission reste ouverte', () => {
  const {boss} = haleDown();
  const lair = {x: boss.x + 10 * HALE.choice.leaveMeters, y: 0, z: boss.z};
  // Before lot AO (input without `carriedAway`): the distance alone made the choice.
  const before = F.stepIslesBossV1(BOSSES, boss, {hunter: lair, cloaked: false, moving: false, hits: []}, STEP_SECONDS);
  assert.equal(before.state.choice, 'cold', 'la règle de distance, gardée pour qui s’éloigne à pied');
  // Lot AO: the mode says the hunter was carried there.
  let carried = true, waiting = boss, mission = state(CHOICE);
  for (let i = 0; i < 40; i++) {
    carried = F.islesBossChoiceCarriedAwayV1(carried, Math.hypot(lair.x - waiting.x, lair.z - waiting.z), HALE.choice.leaveMeters);
    const out = F.stepIslesBossV1(BOSSES, waiting, {hunter: lair, cloaked: false, moving: false, hits: [], carriedAway: carried}, STEP_SECONDS);
    waiting = out.state;
    assert.ok(!out.events.some(event => event.type === 'choice'));
    const stepped = F.stepIslesMissionV1(MISSIONS, mission, 9, {}, missionCtx(lair, {bossDefeated: ['hale'], choice: waiting.choice ?? undefined}));
    mission = stepped.state;
    assert.ok(!stepped.events.some(event => event.type === 'done'), 'aucune mission close sans choix');
  }
  assert.equal(waiting.status, 'awaitingChoice'); assert.equal(waiting.choice, null); assert.equal(mission.id, MISSION.id);
});

test('défaut 1 : revenu près de Hale, le chasseur retrouve ses trois fins (G, puis le froid s’il repart à pied)', () => {
  const {boss} = haleDown();
  const far = HALE.choice.leaveMeters + 20, close = HALE.choice.leaveMeters - 20;
  assert.equal(F.islesBossChoiceCarriedAwayV1(true, far, HALE.choice.leaveMeters), true);
  assert.equal(F.islesBossChoiceCarriedAwayV1(true, close, HALE.choice.leaveMeters), false, 'revenu : il n’est plus « porté »');
  assert.equal(F.islesBossChoiceCarriedAwayV1(false, far, HALE.choice.leaveMeters), false, 'jamais porté : la distance compte');
  const walked = F.stepIslesBossV1(BOSSES, boss, {hunter: {x: boss.x + far, y: 0, z: boss.z}, cloaked: false, moving: true, hits: [], carriedAway: false}, STEP_SECONDS);
  assert.equal(walked.state.choice, 'cold');
  const argos = F.islesBossChoiceV1(BOSSES, boss, 'argos');
  assert.equal(argos.state.status, 'resolved'); assert.ok(argos.effects.codex.length > 0);
  const done = F.stepIslesMissionV1(MISSIONS, state(CHOICE), 9, {}, missionCtx({x: boss.x, z: boss.z}, {bossDefeated: ['hale'], choice: 'argos'}));
  assert.ok(done.events.some(event => event.type === 'done' && event.choice === 'argos'), 'la mission se clôt par le choix, et seulement par lui');
});

test('règle écrite, inchangée : un coup porté à Hale à terre l’achève (la recette ne doit plus frapper une fois Hale à terre)', () => {
  const {boss, hunter} = haleDown();
  const out = F.stepIslesBossV1(BOSSES, boss, {hunter, cloaked: false, moving: false, hits: [{damage: 1, weapon: 'blade'}]}, STEP_SECONDS);
  assert.equal(out.state.choice, 'finish');
  assert.equal(BOSSES.bosses.hale.choice.options.finish.fault, true);
});

test('lame en phase « Le chasseur » : le coup va à l’arme d’épaule à plein, le corps ne prend rien tant qu’elle tient', () => {
  const boss = F.createIslesBossV1(BOSSES, 'hale', {x: 0, y: 0, z: 0}, 7);
  assert.equal(F.islesBossHitTargetV1(HALE.parts, boss.parts, 'blade'), HALE.parts[0].id);
  assert.equal(HALE.parts[0].damageTaken.blade, 1);
  const blow = 30, out = F.stepIslesBossV1(BOSSES, boss, {hunter: {x: 1, y: 0, z: 0}, cloaked: false, moving: false, hits: [{damage: blow, weapon: 'blade', target: HALE.parts[0].id}]}, STEP_SECONDS);
  assert.equal(HALE.parts[0].health - out.state.parts[HALE.parts[0].id], blow); assert.equal(out.state.health, HALE.health);
});

test('registre des dégâts reçus : par source, le reste attribué à la dernière source ; les parts somment à 1', () => {
  const ledger = F.createIslesDamageLedgerV1(RULES), rest = RULES.damageSources.at(-1);
  assert.equal(F.recordIslesDamageV1(ledger, 'boss', 28), 28);
  F.recordIslesDamageV1(ledger, 'froid', 4); F.recordIslesDamageV1(ledger, 'froid', 0); F.recordIslesDamageV1(ledger, 'inconnue', 8);
  // Lot AP : le registre nomme plus de sources ; celles que rien n'a touchées restent à zéro.
  assert.deepEqual(Object.fromEntries(Object.entries(ledger.by).filter(([, amount]) => amount > 0)), {boss: 28, froid: 4, [rest]: 8}); assert.equal(ledger.total, 40);
  const shares = F.islesDamageSharesV1(ledger, 100);
  assert.equal(shares.boss.amount, 28); assert.equal(shares[rest].amount, 68);
  assert.ok(Math.abs(Object.values(shares).reduce((sum, item) => sum + item.share, 0) - 1) < 1e-9);
  assert.equal(F.islesDamageSharesV1(F.createIslesDamageLedgerV1(RULES), 0).boss.share, 0);
});

test('branchement dans le mode : le véhicule cède à la mission, l’épreuve au combat, le relèvement ne choisit pas', () => {
  assert.match(MODE, /islesInteractAmbientV1\(interactPriorityRules, gClaim, gBossFight\)\.vehicle \? undefined : living\.vehicles\.find/);
  assert.match(MODE, /interact: gFree && gTrial, (trialOffered: gTrial, )?holding: held\("KeyG"\)/);
  assert.match(MODE, /if \(living\.boss\?\.status === "awaitingChoice"\) bossChoiceCarriedAway = true;/);
  assert.match(MODE, /carriedAway: \(bossChoiceCarriedAway = islesBossChoiceCarriedAwayV1\(/);
  assert.match(MODE, /b\.status === "awaitingChoice" && gFree && !bossChoiceCarriedAway/);
  assert.match(MODE, /choiceByInteract: living\.boss\.boss !== grayCampaign\.mara\.boss\.id, away: bossChoiceCarriedAway\}/);
  assert.match(MODE, /recordIslesDamageV1\(damageLedger, ?"boss"/); assert.match(MODE, /recordIslesDamageV1\(damageLedger, "froid"/);
  // The written rule is kept: a fight lost while Hale still fights starts again from its first phase.
  assert.match(MODE, /if \(living\.boss && living\.boss\.status === "fighting"\) living\.boss = null;/);
});
