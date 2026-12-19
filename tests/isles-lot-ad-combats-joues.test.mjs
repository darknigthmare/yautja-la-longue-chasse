// Lot AD · les chaînes que les lots X et AB n'avaient pas jouées au combat, jouées ici avec les vrais moteurs et les vraies
// données, coup par coup, sans poser un seul drapeau à la main : CH-12 (les sabotages du cordon), la fin de l'arc Hale
// (mission I-MP-08, combat à la lame puis à l'arme, les trois fins), le jugement de Vash'Tar (I-GH-08 puis l'autel) et le
// siège d'Ironhook (cinq étapes, Petrov compris). Chaque chaîne finit par le chapitre du fil de chasse qu'elle doit clore.
// Doc : docs/campagne/ISLES_LOT_AD_MANQUANTS_20261219.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBossV1";
export * from "./app/game/isles/islesMissionsV1";
export * from "./app/game/isles/islesCordonV1";
export * from "./app/game/isles/islesFilDeChasseV1";
export * from "./app/game/isles/islesStoryScenesV2";
export * from "./app/game/isles/islesGrayhavenCampaignV1";
export * from "./app/game/isles/islesBibleSuiteSiegeV1";
export {islesSiegeBossRulesV1} from "./app/game/isles/islesSiegeIronhookV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const K = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const BOSSES = json('islesBossesV1'), MISSIONS = json('islesMissionsV1'), CORDON = json('islesCordonV1'), FIL = json('islesFilDeChasseV1');
const SCENES = json('islesStoryScenesV2'), GRAY = json('islesGrayhavenCampaignV1'), SIEGE_BOSS = json('islesSiegeIronhookV1');
const PLAYER = json('islesFreeHuntV1').player, SIM = json('islesStoryV2').bossSim, SIEGE = K.ISLES_SUITE_SIEGE_RULES_V1;

// ——— Le banc : un monde fait de centres de zones, un chasseur qui marche, frappe et tire comme celui du jeu ———
const DT = SIM.dt, SEED = 1, MAX_SECONDS = SIM.maxSeconds, ZONE_SPACING = 5000, DIX_PRIMES = FIL.chapitres.find(c => c.id === 'CH-15').fini[0].primesMin;
const zones = new Map();
/** Le centre d'une zone : chaque zone demandée reçoit un point à elle, loin des autres (toujours le même dans un test). */
const zoneAt = id => { if (!zones.has(id)) zones.set(id, {x: (zones.size + 1) * ZONE_SPACING, z: (zones.size + 1) * ZONE_SPACING}); return zones.get(id); };
const ctx = (hunter, extra = {}) => ({hunter: {y: 0, ...hunter}, islandId: '', night: false, interact: false, interactHeld: false, dt: DT, zoneAt,
  killed: [], civilianHurt: false, alert: 0, reported: false, ...extra});
const progression = (extra = {}) => ({missions: {}, flags: [], cordonStage: 1, primes: [], ...extra});
const chapitreFini = (id, p) => FIL.chapitres.find(c => c.id === id).fini.some(cond =>
  K.islesFilChapitreV1({...FIL, chapitres: [{...FIL.chapitres.find(c => c.id === id), fini: [cond]}]}, p).chapitre === null);
const primes = n => Array.from({length: n}, (_, i) => 'prime-' + i);

/** Un combat de boss joué coup par coup : le chasseur court vers la distance de son arme, frappe (E) ou tire (F) à la cadence
 * du jeu, et chaque coup vise ce que le jeu viserait (islesBossHitTargetV1). Sans hasard côté chasseur : tous les coups portent. */
function fight(rules, bossId, weapon, at = {x: 0, y: 0, z: 0}) {
  const def = rules.bosses[bossId], blade = weapon === 'blade';
  const reach = blade ? PLAYER.strikeRange : SIM.profiles.adroit.plasmaKeepMeters, damage = blade ? PLAYER.strikeDamage : PLAYER.plasmaDamage;
  const every = blade ? PLAYER.strikeSeconds : Math.max(PLAYER.plasmaSeconds, PLAYER.plasmaHeat / PLAYER.plasmaCoolPerSecond);
  let boss = K.createIslesBossV1(rules, bossId, at, SEED), wait = 0, blows = 0, taken = 0, seconds = 0;
  const hunter = {x: at.x + SIM.startMeters, y: at.y, z: at.z}, events = [], parts = [];
  for (; seconds < MAX_SECONDS && boss.status === 'fighting'; seconds += DT) {
    const dx = hunter.x - boss.x, dz = hunter.z - boss.z, away = Math.hypot(dx, dz) || 1e-6, wanted = reach * 0.8;
    if (Math.abs(away - wanted) > 0.05) { const stride = Math.min(SIM.hunter.speed * DT, Math.abs(away - wanted)) * (away > wanted ? -1 : 1); hunter.x += dx / away * stride; hunter.z += dz / away * stride; }
    wait = Math.max(0, wait - DT);
    const hits = [];
    if (Math.hypot(hunter.x - boss.x, hunter.z - boss.z) <= reach && wait <= 0) {
      const target = K.islesBossHitTargetV1(def.parts, boss.parts, weapon);
      hits.push({damage, weapon, ...(target ? {target} : {})}); parts.push(target ?? 'body'); wait = every; blows += 1;
    }
    const out = K.stepIslesBossV1(rules, boss, {hunter: {...hunter}, cloaked: true, moving: true, hits}, DT);
    boss = out.state; taken += out.hunterDamage; events.push(...out.events);
  }
  return {boss, hunter, blows, taken, seconds, events, parts};
}

// ——— CH-12 · le cordon ———

test('CH-12 : les trois sabotages se font G maintenu, dans l’ordre des brèches, et le cordon s’ouvre étape par étape', () => {
  const gates = CORDON.stages.filter(stage => stage.opens?.sabotage), reputation = Math.max(...CORDON.stages.map(stage => stage.opens?.reputation ?? 0));
  let save = null, held = K.createIslesCordonSabotageV1();
  const stageOf = (missions = {}) => K.islesCordonStageV1(CORDON, {reputation, missions, cordon: save}).stage;
  const pointOf = id => K.islesCordonSabotagePointV1(CORDON, id);
  assert.ok(gates.length >= 2, 'la donnée a des brèches à saboter');
  for (const gate of gates) {
    const id = gate.opens.sabotage, rule = CORDON.sabotages[id], before = stageOf();
    assert.equal(before, gate.stage - 1, id + ' : la brèche d’avant est ouverte');
    assert.ok(K.islesCordonSabotagesOpenV1(CORDON, before, save?.sabotages ?? []).includes(id), id + ' est accessible à l’étape ' + before);
    const hunter = pointOf(id);
    // G relâché à mi-course : tout est à refaire.
    for (let t = 0; t < rule.seconds / 2; t += DT) held = K.stepIslesCordonSabotageV1(CORDON, held, {stage: before, done: save?.sabotages ?? [], hunter, held: true, dt: DT, pointOf}).state;
    held = K.stepIslesCordonSabotageV1(CORDON, held, {stage: before, done: save?.sabotages ?? [], hunter, held: false, dt: DT, pointOf}).state;
    assert.equal(held.seconds, 0, 'relâcher G remet le sabotage à zéro');
    let done = null, seconds = 0;
    for (; seconds < rule.seconds * 2 && !done; seconds += DT) {
      const out = K.stepIslesCordonSabotageV1(CORDON, held, {stage: before, done: save?.sabotages ?? [], hunter, held: true, dt: DT, pointOf});
      held = out.state; done = out.done;
    }
    assert.equal(done, id);
    assert.ok(seconds >= rule.seconds - DT && seconds <= rule.seconds + DT, 'le sabotage dure ses ' + rule.seconds + ' s');
    save = K.islesCordonSaveV1(save, {sabotage: id});
    assert.equal(stageOf(), gate.stage, id + ' ouvre l’étape ' + gate.stage);
    save = K.islesCordonSaveV1(save, {stage: stageOf()});
  }
  // Les deux dernières brèches sont des missions de l'arc Hale : le radar d'Ember, puis Hale lui-même.
  const byMission = CORDON.stages.filter(stage => stage.opens?.mission).map(stage => stage.opens.mission);
  const missions = {};
  for (const id of byMission) { assert.ok(!chapitreFini('CH-12', progression({cordonStage: stageOf(missions)})), 'CH-12 tient avant ' + id); missions[id] = 'done'; }
  const stage = stageOf(missions);
  assert.ok(stage >= FIL.chapitres.find(c => c.id === 'CH-12').fini[0].cordonMin);
  assert.ok(chapitreFini('CH-12', progression({cordonStage: stage})), 'CH-12 se clôt par les sabotages et les deux missions');
});

// ——— La fin de l'arc Hale (I-MP-08) ———

/** I-MP-08 jouée jusqu'au choix : la station, la salle radio (G), le combat du glacier avec `weapon`, puis `choice`. */
function playHale(weapon, choice) {
  const mission = MISSIONS.list.find(item => item.id === 'I-MP-08'), rules = {...MISSIONS, list: [mission]}, log = [];
  let state = K.createIslesMissionStateV1(), honor = 0;
  const step = (hunter, extra = {}) => { const out = K.stepIslesMissionV1(rules, state, 0, {[mission.opens.after]: 'done'}, ctx(hunter, {islandId: mission.island, ...extra})); state = out.state; honor += out.honor; log.push(...out.events); return out; };
  const station = zoneAt(mission.steps[0].zone);
  step(station);                                 // la mission démarre et la station est atteinte
  assert.equal(state.step, 1);
  step(station, {interact: true});               // G dans la salle radio
  assert.equal(state.step, 2, 'la salle radio fouillée, Hale attend sur le glacier');
  const arena = K.islesMissionBossV1(rules, state), glacier = zoneAt(arena.zone);
  assert.equal(arena.boss, 'hale');
  const fought = fight(BOSSES, 'hale', weapon, {x: glacier.x + arena.offset[0], y: 0, z: glacier.z + arena.offset[1]});
  step(fought.hunter, {bossDefeated: fought.boss.status === 'awaitingChoice' ? ['hale'] : []});
  const ended = choice ? K.islesBossChoiceV1(BOSSES, fought.boss, choice) : {state: fought.boss, effects: null};
  if (ended.effects) step(fought.hunter, {choice});
  return {fought, state, honor, log, effects: ended.effects, boss: ended.state};
}

for (const weapon of ['blade', 'plasma']) {
  test('Hale, ' + (weapon === 'blade' ? 'à la lame (E)' : 'à l’arme (F)') + ' : l’arme d’épaule cède, l’armure tombe, le vieil homme attend le choix', () => {
    const {fought, state} = playHale(weapon, null), hale = BOSSES.bosses.hale, gun = hale.parts[0];
    assert.equal(fought.boss.status, 'awaitingChoice', 'le combat va au bout en ' + Math.round(fought.seconds) + ' s');
    assert.deepEqual(fought.events.filter(event => event.type === 'phase').map(event => event.id), hale.phases.map(phase => phase.id));
    assert.ok(fought.events.some(event => event.type === 'partDestroyed' && event.part === gun.id));
    // Les premiers coups vont à l'arme d'épaule (la donnée la dit sensible à la lame comme au plasma), les suivants au corps.
    const onGun = fought.parts.filter(part => part === gun.id).length;
    assert.equal(onGun, Math.ceil(gun.health / ((weapon === 'blade' ? PLAYER.strikeDamage : PLAYER.plasmaDamage) * gun.damageTaken[weapon])));
    assert.ok(fought.parts.slice(0, onGun).every(part => part === gun.id) && fought.parts.slice(onGun).every(part => part === 'body'));
    assert.equal(fought.boss.health, hale.health * hale.phases[hale.phases.length - 1].holdHealth, 'Hale ne meurt pas au combat');
    assert.ok(fought.taken > 0, 'Hale blesse');
    assert.equal(state.step, 3, 'la mission attend le choix');
  });
}

test('les trois fins de Hale closent I-MP-08, jouent « Les trois fins » et posent `haleArcEnded` (CH-07) ; ARGOS abat le cordon (CH-12)', () => {
  const scene = SCENES.scenes.find(item => item.id === 'I-SC-10'), rules = {...SCENES, scenes: [scene]};
  for (const choice of Object.keys(BOSSES.bosses.hale.choice.options)) {
    const played = playHale('blade', choice), option = BOSSES.bosses.hale.choice.options[choice];
    assert.equal(played.boss.status, 'resolved');
    assert.equal(played.state.id, null, choice + ' : la mission est finie');
    const done = played.log.find(event => event.type === 'done');
    assert.deepEqual([done.mission, done.choice], ['I-MP-08', choice]);
    assert.deepEqual(played.effects.flags, [...BOSSES.bosses.hale.choice.reward.flags, ...option.flags]);
    assert.equal(played.effects.fault, option.fault);
    // La scène des trois fins : elle part du choix, attend le retour à l'autel, puis pose le drapeau de fin d'arc.
    let scenes = K.createIslesStoryScenesStateV2(), flags = [];
    const feed = (events, dt) => { const out = K.stepIslesStoryScenesV2(rules, scenes, events, dt); scenes = out.state; for (const event of out.events) if (event.type === 'sceneEnded') flags.push(...event.flags); };
    feed([{type: 'choice', boss: 'hale', choice}], DT);
    const beats = scene.variants[choice].beats, wait = beats.find(beat => beat.kind === 'await');
    for (const beat of beats) {
      if (beat.kind === 'await') { assert.deepEqual(flags, [], 'pas de fin d’arc avant le retour à l’autel'); feed([{type: 'at', anchor: wait.until.anchor, meters: wait.until.withinMeters}], DT); }
      else feed([], beat.seconds);
    }
    feed([], DT);
    assert.deepEqual(flags, scene.outcome.flags, choice);
    assert.ok(chapitreFini('CH-07', progression({flags})), 'CH-07 clos par la fin ' + choice);
    // Le cordon : seule la fin ARGOS le fait tomber d'un coup ; la mission faite ouvre de toute façon sa brèche.
    const save = K.islesCordonSaveV1(null, {flags: played.effects.flags});
    const stage = K.islesCordonStageV1(CORDON, {reputation: 0, missions: {}, cordon: save}).stage;
    assert.equal(stage >= CORDON.flags.cordonDown, choice === 'argos', choice);
    assert.equal(chapitreFini('CH-12', progression({flags: played.effects.flags, cordonStage: stage})), choice === 'argos');
  }
});

// ——— Le jugement de Vash'Tar (I-GH-08, puis l'autel) ———

/** I-GH-08 jouée par ses quatre pas, puis la scène de l'autel jusqu'à l'attente de la parole du chasseur. */
function playJudgement() {
  const last = GRAY.missions.list.find(item => item.id === GRAY.judgement.after), before = Object.fromEntries(GRAY.missions.list.filter(item => item.id !== last.id).map(item => [item.id, 'done']));
  let state = {...K.createIslesGrayhavenV1(), done: before}, honor = 0;
  const log = [], done = {[GRAY.opens.after]: 'done'};
  const step = (hunter, extra = {}) => { const out = K.stepIslesGrayhavenV1(GRAY, state, GRAY.opens.reputation, done, {...ctx(hunter, {islandId: last.island, ...extra}), contamination: 0}); state = out.state; honor += out.honor; log.push(...out.events); };
  const route = GRAY.ext[last.id].gates['0'].routes[0], hole = K.islesGrayhavenSpotPointV1(route, zoneAt), wall = zoneAt(last.steps[0].zone), altar = zoneAt(GRAY.judgement.altar);
  step(wall);                                                   // la mission démarre au pied du mur, en alerte
  assert.equal(state.mission.id, last.id);
  step(hole);                                                   // le trou des charognards
  assert.equal(state.routes[last.id], route.id);
  step({x: hole.x + last.steps[1].meters + ZONE_SPACING, z: hole.z}); // loin de Grayhaven
  step(altar);                                                  // l'autel de Verdant
  step(altar, {interact: true});                                // le masque posé sur la pierre
  return {state, honor, log, altar, last};
}

test('I-GH-08 jouée ouvre le jugement ; Sœur-de-Pierre dit ses quatre répliques, puis l’autel attend', () => {
  const {state, honor, log, altar, last} = playJudgement();
  assert.equal(state.phase, 'judgement');
  assert.equal(honor, last.reward.honor);
  assert.ok(log.some(event => event.type === 'judgementOpen' && event.scene === GRAY.judgement.scene));
  assert.ok(state.flags.includes('grayhavenEnded'));
  assert.ok(chapitreFini('CH-08', progression({flags: state.flags})), 'CH-08 clos par le retour');
  // Hors du rayon de l'autel, la scène attend ; une parole dite trop tôt ne compte pas.
  let scene = state;
  const far = K.stepIslesGrayhavenJudgementV1(GRAY, scene, {hunter: {x: altar.x + GRAY.judgement.radius + 1, z: altar.z}, zoneAt, dt: DT});
  assert.deepEqual([far.state.judgement.beat, far.events.length], [-1, 0]);
  assert.equal(K.islesGrayhavenSentenceV1(GRAY, scene, 'keep').verdict, null);
  const said = [];
  let awaited = null;
  const total = GRAY.judgement.beats.reduce((sum, beat) => sum + beat.seconds, 0);
  for (let t = 0; t <= total * 2 && !awaited; t += DT) {
    const out = K.stepIslesGrayhavenJudgementV1(GRAY, scene, {hunter: altar, zoneAt, dt: DT});
    scene = out.state;
    for (const event of out.events) if (event.type === 'line') said.push(event.text); else awaited = event;
  }
  assert.deepEqual(said, GRAY.judgement.beats.map(beat => beat.text));
  assert.deepEqual(awaited.options.map(option => option.id).sort(), Object.keys(GRAY.judgement.options).sort());
});

test('la parole du chasseur pose les drapeaux de Vash’Tar ; avec la prime de l’Effaceur, CH-14 se clôt ; le procès de Hale suit la fin ARGOS', () => {
  const ch14 = FIL.chapitres.find(c => c.id === 'CH-14').fini[0];
  for (const sentence of Object.keys(GRAY.judgement.options)) for (const haleChoice of Object.keys(BOSSES.bosses.hale.choice.options)) {
    let {state, altar} = playJudgement();
    while (!state.judgement.awaiting) state = K.stepIslesGrayhavenJudgementV1(GRAY, state, {hunter: altar, zoneAt, dt: DT, skip: true}).state;
    const out = K.islesGrayhavenSentenceV1(GRAY, state, sentence, haleChoice), option = GRAY.judgement.options[sentence];
    assert.equal(out.state.phase, 'closed');
    for (const flag of [...GRAY.judgement.both.flags, ...option.flags]) assert.ok(out.state.flags.includes(flag), flag);
    assert.equal(out.verdict.radio !== null, haleChoice === GRAY.judgement.haleTrial.whenHaleChoice);
    assert.equal(out.state.flags.includes(GRAY.judgement.haleTrial.flag), haleChoice === GRAY.judgement.haleTrial.whenHaleChoice);
    assert.equal(K.islesGrayhavenShunSecondsV1(GRAY, out.state), option.shunSeconds);
    assert.ok(!chapitreFini('CH-14', progression({flags: out.state.flags})), 'la prime manque encore');
    assert.ok(chapitreFini('CH-14', progression({flags: out.state.flags, primes: ch14.primes})), sentence);
    // Une seconde parole ne change rien : le jugement est clos.
    assert.equal(K.islesGrayhavenSentenceV1(GRAY, out.state, sentence).verdict, null);
  }
});

// ——— Le siège d'Ironhook (I-AN-30) ———

/** Le siège joué seul : chaque étape par ses vrais gestes (G maintenu, gardes pris, vedettes et hélicoptère frappés à l'arme,
 * Petrov combattu à la lame). `careless` : repéré sur la digue, une vedette et l'hélicoptère manqués, une relique laissée. */
function playSiege(careless = false) {
  const bossRules = K.islesSiegeBossRulesV1(BOSSES, SIEGE_BOSS, 1), centre = (zone, offset) => { const at = zoneAt(zone); return {x: at.x + offset[0], z: at.z + offset[1]}; };
  let state = K.createIslesSuiteSiegeV1(SIEGE, {hunters: 1}), reward = null, boss = null, petrov = null, waves = 0, alert = 0;
  const notes = [], lines = [], stagesSeen = [];
  const step = (events = []) => { const out = K.stepIslesSuiteSiegeV1(SIEGE, state, {dt: DT, seed: SEED, events, centre}); state = out.state; notes.push(...out.notes); lines.push(...out.lines);
    waves += out.waves.length; alert = Math.max(alert, out.alertAtLeast); reward = out.reward ?? reward; boss = out.startBoss ?? boss; return out; };
  const stage = () => SIEGE.stages[state.stage];
  for (let guard = 0; guard < MAX_SECONDS / DT && state.status === 'running'; guard++) {
    const s = stage();
    if (stagesSeen[stagesSeen.length - 1] !== s.id) stagesSeen.push(s.id);
    if (s.id === 'digue') {
      const light = s.lights.find(id => !state.lightsCut.includes(id));
      if (light) step([{type: 'hold', target: light, seconds: DT}, ...(careless && !state.spotted ? [{type: 'spotted'}] : [])]);
      else step([{type: 'kill', personType: 'militaire'}]);
    } else if (s.id === 'base') step(state.baseKills < K.islesSuiteSiegeBaseKillsV1(SIEGE, state) && state.stageSeconds % PLAYER.strikeSeconds < DT ? [{type: 'kill', personType: 'militaire'}] : []);
    else if (s.id === 'chantier') {
      const boats = s.boats.filter(b => state.boats[b.id].state === 'moored'), boat = careless ? boats[1] : boats[0];
      step(boat && state.stageSeconds % PLAYER.plasmaSeconds < DT ? [{type: 'boatHit', boat: boat.id, damage: PLAYER.plasmaDamage}] : []);
    } else if (s.id === 'piste') step(!careless && state.stageSeconds % PLAYER.plasmaSeconds < DT ? [{type: 'helicopterHit', damage: PLAYER.plasmaDamage}] : []);
    else {
      if (!petrov) { assert.equal(boss, s.boss, 'le labo lance Petrov'); petrov = fight(bossRules, s.boss, 'blade', {...centre(s.zone, s.offset), y: 0}); for (let t = 0; t < petrov.seconds; t += DT) step(); step([{type: 'bossDown', boss: s.boss}]); }
      const wanted = careless ? s.relics.slice(1) : s.relics, relic = wanted.find(item => !state.relics.includes(item.id));
      if (relic) step([{type: 'hold', target: relic.id, seconds: DT}]);
      else if (careless) break; // une relique laissée : le labo ne se clôt pas
      else step();
    }
  }
  return {state, reward, petrov, notes, lines, stagesSeen, waves, alert};
}

test('le siège se joue de la digue au labo : projecteurs, garnison, vedettes, hélicoptère, Petrov à la lame, reliques', () => {
  const {state, reward, petrov, stagesSeen, waves, alert} = playSiege();
  assert.deepEqual(stagesSeen, SIEGE.stages.map(stage => stage.id));
  assert.equal(state.status, 'won');
  assert.equal(petrov.boss.status, 'defeated', 'Petrov tombe en ' + Math.round(petrov.seconds) + ' s');
  assert.ok(petrov.events.some(event => event.type === 'partDestroyed' && event.part === SIEGE_BOSS.boss.parts[0].id), 'la lame brise le brouilleur');
  assert.ok(waves > 0 && alert >= Math.max(...SIEGE.stages.map(stage => stage.alertFloor)), 'des renforts sont tombés et l’alerte a tenu son plancher');
  assert.deepEqual(reward.medals, {unseenDigue: true, allBoats: true, helicopterDown: true, haddadUnharmed: true});
  assert.equal(reward.honor, SIEGE.reward.honor + SIEGE.reward.bonus.unseenDigue + SIEGE.reward.bonus.allBoats + SIEGE.reward.bonus.helicopterDown);
  assert.deepEqual(reward.items, [SIEGE.reward.ancientWeapon]);
  assert.equal(reward.faults, 0);
  // Le fil : CH-09 par les drapeaux du siège ; CH-15 quand les dix primes, la fin de Hale et le jugement y sont aussi.
  assert.ok(chapitreFini('CH-09', progression({flags: reward.flags})));
  const rest = ['haleArcEnded', ...GRAY.judgement.both.flags];
  assert.ok(!chapitreFini('CH-15', progression({flags: reward.flags, primes: primes(DIX_PRIMES)})));
  assert.ok(chapitreFini('CH-15', progression({flags: [...reward.flags, ...rest], primes: primes(DIX_PRIMES)})), 'La Longue Chasse se clôt');
  assert.equal(K.islesFilDenouementDuV1(FIL, progression({flags: [...reward.flags, ...rest], primes: primes(DIX_PRIMES)})), FIL.denouement.flag, 'le dénouement est dû');
});

test('un siège mal mené ne se gagne pas sans les reliques ; les chasseurs tombés le reprennent à l’étape perdue', () => {
  const sloppy = playSiege(true), labo = SIEGE.stages[SIEGE.stages.length - 1];
  assert.equal(sloppy.state.status, 'running', 'Petrov à terre ne suffit pas : il manque une relique');
  assert.deepEqual([sloppy.state.bossDown, sloppy.state.relics.length], [true, labo.relics.length - 1]);
  assert.ok(sloppy.state.spotted && sloppy.state.helicopter.state === 'airborne' && Object.values(sloppy.state.boats).some(boat => boat.state === 'escaped'));
  const preview = K.islesSuiteSiegeRewardV1(SIEGE, sloppy.state);
  assert.deepEqual([preview.medals.unseenDigue, preview.medals.allBoats, preview.medals.helicopterDown, preview.items.length], [false, false, false, 0]);
  const wiped = K.stepIslesSuiteSiegeV1(SIEGE, sloppy.state, {dt: DT, seed: SEED, events: [{type: 'wipe'}]});
  assert.equal(wiped.state.status, 'failed');
  const again = K.islesSuiteSiegeRetryV1(SIEGE, wiped.state);
  assert.deepEqual([again.status, again.stage, again.relics.length, again.bossDown], ['running', SIEGE.stages.length - 1, 0, false], 'le labo recommence, Petrov debout');
});
