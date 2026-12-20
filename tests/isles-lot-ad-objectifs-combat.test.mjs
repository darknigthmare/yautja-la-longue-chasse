// Lot AD · les cas que le lot X laissait sans couverture, joués sur les vraies missions des îles (islesMissionsIlesV1.json) et
// de l'arc Hale : l'objectif `blade` perdu au plasma (cible, proie, légendaire), les étapes `hold` et `listen` pendant un
// combat, et les cibles `spare` (épargnées ou non). La découverte au repère et l'ouverture sont couvertes ailleurs
// (tests/isles-missions-iles-v1.test.mjs) : ici chaque mission démarre à l'arrivée du chasseur.
// Doc : docs/campagne/ISLES_LOT_AD_MANQUANTS_20261219.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesMissionsV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const BASE = json('islesMissionsV1'), ILES = json('islesMissionsIlesV1'), ALL = M.islesMissionsMergeV1(BASE, ILES);
const DT = 0.1, ZONE_SPACING = 5000, FAR = 1e5, BYSTANDER = 'garde';
const zones = new Map();
const zoneAt = id => { if (!zones.has(id)) zones.set(id, {x: (zones.size + 1) * ZONE_SPACING, z: (zones.size + 1) * ZONE_SPACING}); return zones.get(id); };

/** Une mission des données, jouée pas à pas. `during(step, kind)` rend ce que le monde ajoute pendant ce pas (morts, alerte,
 * signalement) ; `how` dit comment finir une cible (`blade`, `plasma`, `spare`) ou une proie (`blade`, `plasma`). */
function play(id, {how = 'blade', during = () => ({}), stopAt = Infinity} = {}) {
  const source = ALL.list.find(item => item.id === id);
  const mission = {...source, opens: {}}; delete mission.discover; delete mission.when;
  const rules = {...ALL, list: [mission]}, log = [];
  let state = M.createIslesMissionStateV1(), honor = 0, seconds = 0;
  const weapon = how === 'spare' ? 'blade' : how; // qui épargne la cible prend quand même les bêtes à la lame
  const step = (hunter, extra = {}) => {
    const out = M.stepIslesMissionV1(rules, state, 0, {}, {hunter: {y: 0, ...hunter}, islandId: mission.island, night: true, interact: false, interactHeld: false, dt: DT, zoneAt,
      killed: [], civilianHurt: false, alert: 0, reported: false, ...extra});
    state = out.state; honor += out.honor; log.push(...out.events); seconds += DT; return out;
  };
  for (let index = 0; index < mission.steps.length && index < stopAt; index++) {
    const now = mission.steps[index], started = state.id === null ? M.createIslesMissionStateV1() : state;
    // Un pas dans un lieu souterrain ou intérieur : le chasseur y est (islesUndergroundV1 le dit au jeu par `inside`).
    const at = M.islesMissionPointV1(now, {...started, id: mission.id, step: index}, zoneAt) ?? zoneAt(now.zone);
    const extra = {...(now.place !== undefined ? {inside: now.place, placeAt: () => at} : {}), ...(during(index, now.kind) ?? {})};
    if (now.kind === 'reach') step({...at, y: now.minAltitude ?? 0}, extra);
    else if (now.kind === 'clue') step(at, {interact: true, ...extra});
    else if (now.kind === 'hold' || now.kind === 'listen') { step(at, {interactHeld: true, ...extra}); for (let t = 0; t < now.seconds * 2 && state.step === index && state.id; t += DT) step(at, {interactHeld: true}); }
    else if (now.kind === 'leave') step({x: at.x + FAR, z: at.z}, extra);
    else if (now.kind === 'target') {
      const target = M.islesMissionTargetIdV1(mission, index);
      if (how === 'spare') step(at, {interact: true, target: {id: target, x: at.x, z: at.z, calm: true, dead: false}, ...extra});
      else step(at, {...extra, killed: [...(extra.killed ?? []), {id: target, type: now.type, weapon: how}]});
    } else if (now.kind === 'prey') for (let n = 0; n < (now.count ?? 1); n++) step(at, {preyKilled: [{species: now.species, weapon}], ...(n === 0 ? extra : {})});
    else if (now.kind === 'legendary') step(at, {legendaryKilled: [{id: now.legendary, weapon}], ...extra});
    else throw new Error('étape non jouée ici : ' + now.kind);
  }
  const done = log.find(event => event.type === 'done') ?? null;
  return {mission, state, honor, log, done, lost: log.filter(event => event.type === 'objectiveLost').map(event => event.text), seconds};
}
const withStep = kind => ALL.list.filter(item => item.steps.some(step => step.kind === kind));
const objective = (mission, kind) => mission.objectives.find(item => item.kind === kind);
const expectedHonor = (mission, kept) => Math.round(mission.reward.honor * (1 + ALL.objectiveBonus * kept));

// ——— `blade` perdu au plasma ———

for (const kind of ['target', 'prey', 'legendary']) {
  test('objectif `blade` : ' + kind + ' achevé au plasma, l’objectif est perdu une fois et l’honneur baisse d’un palier ; à la lame il tient', () => {
    const missions = ALL.list.filter(item => objective(item, 'blade') && item.steps.filter(step => ['target', 'prey', 'legendary'].includes(step.kind)).every(step => step.kind === kind && !step.spare)
      && item.steps.some(step => step.kind === kind));
    assert.ok(missions.length > 0, 'au moins une mission `blade` dont la proie est un ' + kind);
    for (const mission of missions) {
      const blade = play(mission.id, {how: 'blade'}), plasma = play(mission.id, {how: 'plasma'}), text = 'Objectif manqué : ' + objective(mission, 'blade').text;
      assert.ok(blade.done && plasma.done, mission.id + ' se finit des deux façons');
      assert.deepEqual(blade.lost, [], mission.id + ' à la lame');
      assert.deepEqual(plasma.lost, [text], mission.id + ' au plasma : perdu une seule fois');
      assert.deepEqual([blade.done.kept, plasma.done.kept], [mission.objectives.length, mission.objectives.length - 1]);
      assert.deepEqual([blade.honor, plasma.honor], [expectedHonor(mission, mission.objectives.length), expectedHonor(mission, mission.objectives.length - 1)]);
      assert.ok(plasma.honor > 0 && plasma.honor < blade.honor, 'le plasma finit la mission, pour moins d’honneur');
    }
  });
}

test('objectif `blade` : seuls la cible, l’espèce ou le légendaire de l’étape comptent ; un mort au plasma à côté ne le perd pas', () => {
  for (const mission of ALL.list.filter(item => objective(item, 'blade') && !item.steps.some(step => step.spare))) {
    const out = play(mission.id, {how: 'blade', during: (index, kind) => ['target', 'prey', 'legendary'].includes(kind)
      ? {killed: [{id: 'autre', type: BYSTANDER, weapon: 'plasma'}], preyKilled: [{species: 'autre-espece', weapon: 'plasma'}], legendaryKilled: [{id: 'autre-legendaire', weapon: 'plasma'}]} : {}});
    assert.ok(!out.lost.includes('Objectif manqué : ' + objective(mission, 'blade').text), mission.id);
  }
});

test('objectif `blade` : la proie d’une étape à plusieurs bêtes le perd dès la première prise au plasma, même si les autres le sont à la lame', () => {
  const several = ALL.list.find(item => objective(item, 'blade') && item.steps.some(step => step.kind === 'prey' && (step.count ?? 1) > 1));
  if (!several) return; // aucune mission à plusieurs bêtes dans la donnée : rien à jouer
  const mission = {...several, opens: {}}; delete mission.discover; delete mission.when;
  const rules = {...ALL, list: [mission]}, index = mission.steps.findIndex(step => step.kind === 'prey'), prey = mission.steps[index];
  let state = {...M.createIslesMissionStateV1(), id: mission.id, step: index};
  const ctx = weapon => ({hunter: {x: 0, y: 0, z: 0}, islandId: mission.island, night: true, interact: false, interactHeld: false, dt: DT, zoneAt, killed: [], civilianHurt: false, alert: 0, reported: false,
    preyKilled: [{species: prey.species, weapon}]});
  const first = M.stepIslesMissionV1(rules, state, 0, {}, ctx('plasma'));
  assert.equal(first.events.filter(event => event.type === 'objectiveLost').length, 1);
  state = first.state;
  for (let n = 1; n < prey.count; n++) { const out = M.stepIslesMissionV1(rules, state, 0, {}, ctx('blade')); state = out.state; assert.equal(out.events.filter(event => event.type === 'objectiveLost').length, 0); }
  assert.ok(state.step > index || state.id === null, 'toutes les bêtes prises, l’étape est passée');
});

// ——— `hold` et `listen` pendant un combat ———

test('étape `hold` en combat : relâcher G pour frapper remet le geste à zéro ; les morts comptent pour le massacre ; être vu se paie, le geste continue', () => {
  const missions = withStep('hold').filter(item => !item.steps.some(step => step.kind === 'boss'));
  assert.ok(missions.length > 0);
  for (const source of missions) {
    const index = source.steps.findIndex(step => step.kind === 'hold'), hold = source.steps[index];
    const before = play(source.id, {stopAt: index}), rules = {...ALL, list: [before.mission]}, at = M.islesMissionPointV1(hold, before.state, zoneAt);
    assert.equal(before.state.step, index, source.id + ' : arrivé au geste');
    const base = {hunter: {...at, y: 0}, islandId: source.island, night: true, interact: false, interactHeld: true, dt: DT, zoneAt, killed: [], civilianHurt: false, alert: 0, reported: false};
    let state = before.state;
    const events = [], step = extra => { const out = M.stepIslesMissionV1(rules, state, 0, {}, {...base, ...extra}); state = out.state; events.push(...out.events); };
    for (let t = 0; t < hold.seconds / 2; t += DT) step({});
    assert.ok(state.seconds > 0 && state.step === index);
    // Un garde arrive : le chasseur lâche G, le prend à la lame, et se fait signaler.
    step({interactHeld: false, killed: [{id: 'garde-1', type: BYSTANDER, weapon: 'blade'}], reported: true});
    assert.deepEqual([state.seconds, state.step, state.kills], [0, index, 1], source.id + ' : le geste est à refaire, le mort est compté');
    assert.equal(events.some(event => event.type === 'objectiveLost' && event.text.includes(objective(source, 'unseen')?.text ?? '\u0000')), !!objective(source, 'unseen'));
    // S'écarter du point ne compte pas non plus.
    step({hunter: {x: at.x + hold.radius + 1, y: 0, z: at.z}});
    assert.equal(state.seconds, 0);
    let seconds = 0;
    for (; seconds < hold.seconds * 2 && state.step === index && state.id; seconds += DT) step({});
    assert.ok(state.step === index + 1 || state.id === null, source.id + ' : le geste tenu d’une traite passe');
    assert.ok(seconds >= hold.seconds - DT && seconds <= hold.seconds + DT, source.id + ' : ' + hold.seconds + ' s pleines, pas moins');
    // Un massacre pendant le geste perd l'objectif quand la mission en a un.
    const massacre = objective(source, 'noMassacre');
    if (massacre) {
      const bloody = play(source.id, {during: (i, kind) => kind === 'hold' ? {killed: Array.from({length: massacre.max + 1}, (_, n) => ({id: 'garde-' + n, type: BYSTANDER, weapon: 'blade'}))} : {}});
      assert.ok(bloody.lost.includes('Objectif manqué : ' + massacre.text), source.id);
      assert.ok(bloody.done, source.id + ' : la mission se finit quand même');
    }
  }
});

test('étape `listen` en combat : se battre dans le rayon n’interrompt pas l’écoute ; en sortir la remet à zéro ; l’alerte et les civils se paient', () => {
  const missions = withStep('listen');
  assert.ok(missions.length > 0);
  for (const source of missions) {
    const index = source.steps.findIndex(step => step.kind === 'listen'), listen = source.steps[index];
    const before = play(source.id, {stopAt: index}), rules = {...ALL, list: [before.mission]}, at = zoneAt(listen.zone);
    const base = {hunter: {...at, y: 0}, islandId: source.island, night: true, interact: false, interactHeld: false, dt: DT, zoneAt, killed: [], civilianHurt: false, alert: 0, reported: false};
    let state = index === 0 ? {...M.createIslesMissionStateV1(), id: source.id} : before.state;
    const events = [], step = extra => { const out = M.stepIslesMissionV1(rules, state, 0, {}, {...base, ...extra}); state = out.state; events.push(...out.events); };
    for (let t = 0; t < listen.seconds / 2; t += DT) step({});
    const heard = state.seconds;
    // Un garde pris à la lame au bord du rayon : l'écoute continue.
    step({hunter: {x: at.x + listen.radius, y: 0, z: at.z}, killed: [{id: 'garde-1', type: BYSTANDER, weapon: 'blade'}]});
    assert.ok(state.seconds > heard && state.kills === 1, source.id + ' : l’écoute tient pendant le combat');
    step({hunter: {x: at.x + listen.radius + 1, y: 0, z: at.z}});
    assert.equal(state.seconds, 0, source.id + ' : sortir du rayon remet l’écoute à zéro');
    for (let t = 0; t < listen.seconds * 2 && state.step === index && state.id; t += DT) step({});
    assert.ok(state.step === index + 1 || state.id === null);
    if (listen.read) assert.ok(events.some(event => event.type === 'read' && event.text === listen.read), source.id + ' : ce qui est entendu est dit');
    for (const [kind, extra] of [['noCivilianHurt', {civilianHurt: true}], ['alertMax', {alert: (objective(source, 'alertMax')?.level ?? 0) + 1}], ['unseen', {reported: true}]]) {
      const wanted = objective(source, kind);
      if (!wanted) continue;
      const out = play(source.id, {during: (i, k) => k === 'listen' ? extra : {}});
      assert.deepEqual(out.lost, ['Objectif manqué : ' + wanted.text], source.id + ' · ' + kind);
      assert.equal(out.honor, expectedHonor(source, source.objectives.length - 1));
    }
  }
});

// ——— Les cibles `spare` ———

test('cible `spare` : épargnée de près quand elle est calme, la mission se finit sans mort, tous objectifs tenus, et le dit', () => {
  const missions = ALL.list.filter(item => item.steps.some(step => step.kind === 'target' && step.spare));
  assert.ok(missions.length >= 2, 'des cibles à épargner dans l’arc Hale et dans les îles');
  for (const mission of missions) {
    const target = mission.steps.find(step => step.kind === 'target' && step.spare), spared = play(mission.id, {how: 'spare'}), killed = play(mission.id, {how: 'blade'});
    assert.ok(spared.done && killed.done, mission.id);
    assert.deepEqual([spared.done.spared, killed.done.spared], [true, false], mission.id);
    assert.deepEqual(spared.lost, [], mission.id + ' : épargner ne coûte aucun objectif');
    assert.equal(spared.honor, expectedHonor(mission, mission.objectives.length));
    assert.ok(spared.honor >= killed.honor, mission.id + ' : épargner ne rapporte jamais moins que tuer');
    if (target.spared) assert.ok(spared.log.some(event => event.type === 'read' && event.text === target.spared), mission.id + ' : la cible épargnée parle');
    assert.ok(!killed.log.some(event => event.type === 'read' && event.text === target.spared));
  }
});

test('cible `spare` : pas d’épargne de loin, ni d’une cible qui se bat, ni d’une cible qu’on n’a pas le droit d’épargner', () => {
  const mission = ALL.list.find(item => item.steps.some(step => step.kind === 'target' && step.spare)), index = mission.steps.findIndex(step => step.kind === 'target' && step.spare);
  const before = play(mission.id, {stopAt: index}), rules = {...ALL, list: [before.mission]}, at = zoneAt(mission.steps[index].zone), id = M.islesMissionTargetIdV1(mission, index);
  const base = {hunter: {...at, y: 0}, islandId: mission.island, night: true, interact: true, interactHeld: false, dt: DT, zoneAt, killed: [], civilianHurt: false, alert: 0, reported: false};
  assert.equal(before.state.step, index, mission.id + ' : arrivé devant la cible');
  const tryIt = (target, hunter = base.hunter) => M.stepIslesMissionV1(rules, before.state, 0, {}, {...base, hunter, target}).state;
  const calm = {id, x: at.x, z: at.z, calm: true, dead: false};
  assert.equal(tryIt({...calm, calm: false}).step, index, 'une cible qui se bat ne s’épargne pas');
  assert.equal(tryIt(calm, {x: at.x + ALL.spareRadius + 0.5, y: 0, z: at.z}).step, index, 'trop loin');
  assert.equal(tryIt({...calm, id: 'quelqu-un-d-autre'}).step, index, 'G près d’un autre ne compte pas');
  assert.equal(M.stepIslesMissionV1(rules, before.state, 0, {}, {...base, interact: false, target: calm}).state.step, index, 'sans G, rien');
  const after = M.stepIslesMissionV1(rules, before.state, 0, {}, {...base, hunter: {x: at.x + ALL.spareRadius, y: 0, z: at.z}, target: calm});
  assert.ok(after.state.spared || after.events.some(event => event.type === 'done' && event.spared), 'à la limite du rayon, calme, avec G : épargnée');
  assert.ok(after.state.step === index + 1 || after.state.id === null);
  // Une cible sans `spare` : G près d'elle, calme, ne fait rien.
  const hard = ALL.list.find(item => item.steps.some(step => step.kind === 'target' && !step.spare)), hardIndex = hard.steps.findIndex(step => step.kind === 'target');
  const hardBefore = play(hard.id, {stopAt: hardIndex}), hardAt = zoneAt(hard.steps[hardIndex].zone);
  assert.equal(hardBefore.state.step, hardIndex, hard.id + ' : arrivé devant la cible');
  const out = M.stepIslesMissionV1({...ALL, list: [hardBefore.mission]}, hardBefore.state, 0, {}, {...base, islandId: hard.island, hunter: {...hardAt, y: 0},
    target: {id: M.islesMissionTargetIdV1(hard, hardIndex), x: hardAt.x, z: hardAt.z, calm: true, dead: false}});
  assert.deepEqual([out.state.step, out.state.spared], [hardIndex, false], hard.id);
});

test('aucune cible à épargner ou à tuer n’est un enfant ; une cible épargnée ne donne ni trophée ni mort au compte du massacre', () => {
  for (const mission of ALL.list) for (const step of mission.steps) if (step.kind === 'target') assert.ok(!/enfant|child|kid/i.test(step.type), mission.id + ' : ' + step.type);
  for (const mission of ALL.list.filter(item => item.steps.some(step => step.kind === 'target' && step.spare))) {
    const spared = play(mission.id, {how: 'spare'});
    assert.ok(!spared.log.some(event => event.type === 'objectiveLost'));
    assert.equal(spared.state.kills ?? 0, 0, mission.id);
  }
});
