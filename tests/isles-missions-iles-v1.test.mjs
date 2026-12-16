// Lot R · missions scénarisées par île (docs/campagne/ISLES_LOT_R_MISSIONS_ILES_20261215.md).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesMissionsV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const BASE = json('app/game/data/islesMissionsV1.json'), ILES = json('app/game/data/islesMissionsIlesV1.json');
const SOURCE = json('app/game/data/islesArchipelagoV1.json'), LIVING = json('app/game/data/islesLivingWorldV1.json');
const BUILT = json('app/game/data/islesBuiltPlacesV1.json'), SAISONS = json('app/game/data/islesMeteoSaisonsV1.json');
const PLACES = ['islesUndergroundInteriorsV1', 'islesUndergroundCavesV1', 'islesUndergroundMetroV1']
  .flatMap(file => json('app/game/data/' + file + '.json').places);
const MIND = json('app/game/data/islesLegendaryMindV1.json');
// Lot W : la proie signature vient de la liste unique du lot C (islesLegendaryMindV1.json).
const RULES = F.islesMissionsWithSignatureV1(F.islesMissionsMergeV1(BASE, ILES), MIND.islands);
const ISLANDS = ['grayhaven', 'redmesa', 'hollowpine', 'ember', 'calder', 'steelwater', 'eastbank', 'highland', 'halcyon-cay', 'verdant',
  'solana', 'saltmarsh', 'frost-isle', 'tallgrass'];
const zonesOf = id => SOURCE.islands.find(island => island.id === id)?.zones.map(zone => zone.id) ?? [];
const TYPES = LIVING.people.types;
const MINORS = Object.keys(TYPES).filter(type => TYPES[type].minor || TYPES[type].child);

test('les données : ids uniques, distincts de I-MP-02 à 08, au moins 2 missions par île des 14', () => {
  const ids = RULES.list.map(mission => mission.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(RULES.list.length, BASE.list.length + ILES.list.length);
  for (const mission of ILES.list) assert.match(mission.id, /^I-IL-[A-Z]{2}-0\d$/);
  for (const island of ISLANDS) assert.ok(ILES.list.filter(mission => mission.island === island).length >= 2, island);
  assert.ok(ILES.list.length >= 28 && ILES.list.length <= 36, String(ILES.list.length));
});

test('les lieux existent : île, zones de l’île, lieux souterrains de l’île, type de lieu construit', () => {
  for (const mission of ILES.list) {
    const zones = zonesOf(mission.island);
    assert.ok(zones.length, mission.id + ' île inconnue');
    assert.ok(zones.includes(mission.discover.zone), mission.id + ' repère hors île');
    for (const step of mission.steps) {
      assert.ok(zones.includes(step.zone), mission.id + ' étape hors île ' + step.zone);
      if (step.place) {
        const place = PLACES.find(item => item.id === step.place);
        assert.ok(place, mission.id + ' lieu inconnu ' + step.place);
        assert.equal(place.island, mission.island, mission.id + ' lieu d’une autre île');
      }
    }
    for (const zone of Object.keys(mission.population ?? {})) assert.ok(zones.includes(zone), mission.id + ' population hors île');
    if (mission.lieu) assert.ok(BUILT.places[mission.lieu] || PLACES.some(place => place.id === mission.lieu), mission.id + ' lieu ' + mission.lieu);
  }
});

test('la chasse : proie signature de la faune de l’île, météo et saisons connues, palier et fil reconnus', () => {
  const weathers = Object.keys(LIVING.weatherTypes), seasons = SAISONS.cycle.order;
  for (const mission of RULES.list.filter(item => item.id.startsWith('I-IL-'))) {
    const fauna = LIVING.islands[mission.island].fauna;
    assert.ok(fauna.includes(mission.signature), mission.id + ' signature ' + mission.signature);
    assert.equal(mission.signature, MIND.islands[mission.island].signature.species, mission.id + ' signature hors lot C');
    for (const step of mission.steps.filter(item => item.kind === 'prey')) assert.ok(fauna.includes(step.species), mission.id + ' proie ' + step.species);
    for (const w of mission.when?.weather ?? []) assert.ok(weathers.includes(w), mission.id + ' météo ' + w);
    for (const s of mission.when?.season ?? []) assert.ok(seasons.includes(s), mission.id + ' saison ' + s);
    assert.ok(['ordinaire', 'grande'].includes(mission.palier));
    if (mission.fil) assert.ok(['argos', 'hale', 'bad-blood'].includes(mission.fil));
    if (mission.opens.after) assert.ok(RULES.list.some(item => item.id === mission.opens.after));
  }
  assert.ok(ILES.list.filter(mission => mission.fil).length >= 18);
  assert.ok(ILES.list.filter(mission => mission.when).length >= 8);
});

test('aucune cible n’est un enfant ni un civil désarmé ; aucune population de mission n’en contient', () => {
  for (const mission of ILES.list) {
    for (const step of mission.steps.filter(item => item.kind === 'target')) {
      assert.ok(TYPES[step.type], mission.id + ' type ' + step.type);
      assert.ok(!MINORS.includes(step.type), mission.id + ' cible mineure');
      assert.equal(TYPES[step.type].armed, true, mission.id + ' cible désarmée ' + step.type);
    }
    for (const zone of Object.values(mission.population ?? {}))
      for (const table of [zone.day ?? {}, zone.night ?? {}]) for (const type of Object.keys(table)) assert.ok(!MINORS.includes(type), mission.id);
    assert.ok(!/enfant|fillette|garçonnet/i.test(JSON.stringify(mission.steps)), mission.id);
  }
});

test('GD10 et GD7 : chaque mission récompense la furtivité ou la lame et punit le massacre ; récompense selon le palier', () => {
  for (const mission of ILES.list) {
    const kinds = mission.objectives.map(objective => objective.kind);
    assert.ok(kinds.includes('unseen') || kinds.includes('blade') || kinds.includes('alertMax'), mission.id + ' ni furtivité ni duel');
    if (mission.steps.some(step => step.kind === 'target')) assert.ok(kinds.includes('noMassacre'), mission.id + ' massacre non puni');
    const [min, max] = mission.palier === 'grande' ? [1400, 2500] : [600, 1500];
    assert.ok(mission.reward.honor >= min && mission.reward.honor <= max, mission.id + ' honneur ' + mission.reward.honor);
  }
  assert.deepEqual(F.islesMissionsGrandesV1(RULES).sort(), ILES.list.filter(m => m.palier === 'grande').map(m => m.id).sort());
});

// --- Déclenchement et réussite d'une mission type --------------------------------------------------------------------
const CENTRES = {'2.1': {x: 1000, z: 1000}, '6.9': {x: 5000, z: 5000}, '2.2': {x: 9000, z: 9000}};
const zoneAt = id => CENTRES[id] ?? null;
const ctx = more => ({hunter: {x: 0, y: 0, z: 0}, islandId: 'hollowpine', night: false, interact: false, interactHeld: false, dt: 0.25, zoneAt,
  killed: [], civilianHurt: false, alert: 0, reported: false, target: null, masked: true, weather: 'clair', season: 'automne', ...more});
const ONLY = id => ({...RULES, list: RULES.list.filter(mission => mission.id === id)});

test('découverte (LD10) : la mission se trouve au repère, masque en vision, avec G — pas avant', () => {
  const rules = ONLY('I-IL-HP-01'), hp = rules.list[0], cue = {x: 1000 + hp.discover.offset[0], y: 0, z: 1000 + hp.discover.offset[1]};
  const idle = F.createIslesMissionStateV1();
  assert.equal(F.stepIslesMissionV1(rules, idle, 5, {}, ctx({hunter: cue})).state.id, null, 'sans G');
  assert.equal(F.stepIslesMissionV1(rules, idle, 5, {}, ctx({hunter: cue, interact: true, masked: false})).state.id, null, 'sans Bio-mask');
  assert.equal(F.stepIslesMissionV1(rules, idle, 5, {}, ctx({hunter: {x: cue.x + 200, y: 0, z: cue.z}, interact: true})).state.id, null, 'trop loin');
  assert.equal(F.stepIslesMissionV1(rules, idle, 0, {}, ctx({hunter: cue, interact: true})).state.id, null, 'rang trop bas');
  const found = F.stepIslesMissionV1(rules, idle, 5, {}, ctx({hunter: cue, interact: true}));
  assert.equal(found.state.id, 'I-IL-HP-01');
  assert.equal(found.state.step, 0, 'le G du repère n’avance pas l’étape');
  assert.deepEqual(found.events.map(event => event.type), ['read', 'started', 'step']);
  assert.equal(found.events[1].discovered, true);
  const cues = F.islesMissionCuesV1(rules, 5, {}, 'hollowpine', zoneAt, 'clair', 'automne');
  assert.equal(cues.length, 1);
  assert.equal(F.islesMissionCuesV1(rules, 5, {'I-IL-HP-01': 'done'}, 'hollowpine', zoneAt, 'clair', 'automne').length, 0);
});

test('LD8 : une mission liée à la saison ne se découvre pas hors saison', () => {
  const rules = ONLY('I-IL-HP-03');
  assert.equal(F.islesMissionCuesV1(rules, 9, {}, 'hollowpine', zoneAt, 'clair', 'ete').length, 0);
  assert.equal(F.islesMissionCuesV1(rules, 9, {}, 'hollowpine', zoneAt, 'neige', 'hiver').length, 1);
});

test('réussite : L’ours de la scierie, piste lue puis ours achevé à la lame, objectifs tenus', () => {
  const rules = ONLY('I-IL-HP-01'), hp = rules.list[0];
  let state = {...F.createIslesMissionStateV1(), id: hp.id};
  const at = {x: 1000, y: 0, z: 1000};
  let out = F.stepIslesMissionV1(rules, state, 5, {}, ctx({hunter: at}));
  assert.equal(out.state.step, 1);
  out = F.stepIslesMissionV1(rules, out.state, 5, {}, ctx({hunter: {x: 1030, y: 0, z: 1030}, interact: true}));
  assert.equal(out.state.step, 2);
  out = F.stepIslesMissionV1(rules, out.state, 5, {}, ctx({preyKilled: [{species: 'loup', weapon: 'blade'}]}));
  assert.equal(out.state.step, 2, 'une autre espèce ne compte pas');
  out = F.stepIslesMissionV1(rules, out.state, 5, {}, ctx({islandId: 'calder', preyKilled: [{species: 'ours-brun', weapon: 'blade'}]}));
  assert.equal(out.state.step, 2, 'une autre île ne compte pas');
  out = F.stepIslesMissionV1(rules, out.state, 5, {}, ctx({preyKilled: [{species: 'ours-brun', weapon: 'blade'}]}));
  const done = out.events.find(event => event.type === 'done');
  assert.ok(done);
  assert.equal(done.kept, 2);
  assert.equal(out.honor, Math.round(hp.reward.honor * (1 + RULES.objectiveBonus * 2)));
  assert.equal(out.state.id, null);
});

test('GD10 : achever au plasma perd l’objectif de la lame ; tuer hors cible au-delà du seuil perd celui du massacre', () => {
  const rules = ONLY('I-IL-HP-01');
  const state = {...F.createIslesMissionStateV1(), id: 'I-IL-HP-01', step: 2};
  const out = F.stepIslesMissionV1(rules, state, 5, {}, ctx({preyKilled: [{species: 'ours-brun', weapon: 'plasma'}]}));
  assert.ok(out.events.some(event => event.type === 'objectiveLost'));
  assert.equal(out.events.find(event => event.type === 'done').kept, 1);
  // Le Bad Blood des collecteurs : aucune mort hors du renégat.
  const eb = ONLY('I-IL-EB-02'), target = F.islesMissionTargetIdV1(eb.list[0], 2);
  let s = {...F.createIslesMissionStateV1(), id: 'I-IL-EB-02', step: 2};
  let r = F.stepIslesMissionV1(eb, s, 9, {}, ctx({islandId: 'eastbank', night: true, killed: [{id: 'p1', type: 'vigile', weapon: 'plasma'}]}));
  assert.ok(r.events.some(event => event.type === 'objectiveLost' && /morts? hors/.test(event.text)));
  s = {...F.createIslesMissionStateV1(), id: 'I-IL-EB-02', step: 2};
  r = F.stepIslesMissionV1(eb, s, 9, {}, ctx({islandId: 'eastbank', night: true, killed: [{id: target, type: 'bad-blood', weapon: 'blade'}]}));
  assert.equal(r.events.find(event => event.type === 'done').kept, eb.list[0].objectives.length);
});

test('compatibilité : les missions sans `discover` démarrent comme avant, et ne sont pas prises par un repère', () => {
  const rules = {...RULES, list: RULES.list.filter(mission => mission.id === 'I-MP-03' || mission.id === 'I-IL-HP-01')};
  const out = F.stepIslesMissionV1(rules, F.createIslesMissionStateV1(), 5, {}, ctx({hunter: {x: 0, y: 0, z: 0}}));
  assert.equal(out.state.id, 'I-MP-03');
  assert.ok(!F.islesMissionCuesV1(rules, 5, {}, 'hollowpine', zoneAt, 'clair', 'automne').some(cue => cue.mission.id === 'I-MP-03'));
});
