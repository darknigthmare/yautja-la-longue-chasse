// Lot W · relier proies et légendaires (docs/campagne/ISLES_LOT_W_PROIES_LEGENDAIRES_20261216.md).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesMissionsV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const BASE = json('app/game/data/islesMissionsV1.json'), ILES = json('app/game/data/islesMissionsIlesV1.json');
const MIND = json('app/game/data/islesLegendaryMindV1.json'), LIVING = json('app/game/data/islesLivingWorldV1.json');
const STORY = json('app/game/data/islesStoryV2.json'), SOURCE = json('app/game/data/islesArchipelagoV1.json');
const RULES = F.islesMissionsWithSignatureV1(F.islesMissionsMergeV1(BASE, ILES), MIND.islands);
const ISLANDS = ['grayhaven', 'redmesa', 'hollowpine', 'ember', 'calder', 'steelwater', 'eastbank', 'highland', 'halcyon-cay', 'verdant',
  'solana', 'saltmarsh', 'frost-isle', 'tallgrass'];
const LOT_T = STORY.legendaries.list.filter(item => item.lot === 'T');
const ISLAND_LEGENDS = json('app/game/data/islesLegendaryV1.json').legendaries;
/** Un légendaire du monde vivant ou des îles (islesLegendaryV1.json, animaux seulement : ceux que le moteur fait paraître). */
const legendaryOf = id => LIVING.legendaries.find(item => item.id === id) ?? ISLAND_LEGENDS.find(item => item.id === id && item.kind === 'animal');
const legendSteps = RULES.list.flatMap(mission => mission.steps.map((step, index) => ({mission, step, index}))).filter(item => item.step.kind === 'legendary');
const zonesOf = id => SOURCE.islands.find(island => island.id === id)?.zones.map(zone => zone.id) ?? [];

test('une seule liste de proies signature : le lot C couvre les 14 îles, et chaque espèce vit sur son île', () => {
  for (const island of ISLANDS) {
    const item = MIND.islands[island];
    assert.ok(item, island + ' sans proie signature');
    assert.ok(LIVING.islands[island].fauna.includes(item.signature.species), island + ' ' + item.signature.species);
  }
});

test('les missions du lot R ne recopient plus la proie signature ; elles la lisent du lot C', () => {
  for (const mission of ILES.list) assert.equal(mission.signature, undefined, mission.id + ' recopie encore sa signature');
  for (const mission of RULES.list.filter(item => item.id.startsWith('I-IL-')))
    assert.equal(mission.signature, MIND.islands[mission.island].signature.species, mission.id);
});

test('le légendaire de chaque île (lot C) vit sur cette île, et les sept du lot T sont ceux du lot C', () => {
  for (const [island, item] of Object.entries(MIND.islands)) {
    const legend = legendaryOf(item.legendary), story = STORY.legendaries.list.find(entry => entry.id === item.legendary || entry.existing === item.legendary);
    assert.ok(legend || story, island + ' légendaire inconnu ' + item.legendary);
    if (legend) assert.equal(legend.island, island, item.legendary);
  }
  assert.equal(LOT_T.length, 7);
  for (const entry of LOT_T) assert.equal(MIND.islands[entry.island].legendary, entry.existing ?? entry.id, entry.id);
});

test('chaque légendaire du lot T a au moins un crochet : une étape `legendary` d’une mission de son île', () => {
  for (const entry of LOT_T) {
    const id = entry.existing ?? entry.id;
    const hooks = legendSteps.filter(item => item.step.legendary === id);
    assert.ok(hooks.length >= 1, id + ' sans crochet');
    for (const hook of hooks) assert.equal(hook.mission.island, entry.island, id + ' accroché sur une autre île');
  }
});

test('les crochets visent des ids existants, dans les zones de l’île, sans enfant ni jeune, et pas la proie décisive', () => {
  const ids = new Set(), held = STORY.decisivePrey.legendary;
  for (const {mission, step} of legendSteps) {
    const legend = legendaryOf(step.legendary);
    assert.ok(legend, mission.id + ' légendaire inconnu ' + step.legendary);
    assert.equal(legend.island, mission.island, mission.id);
    assert.ok(zonesOf(mission.island).includes(step.zone), mission.id + ' zone ' + step.zone);
    assert.ok(MIND.minds[step.legendary]?.zones.includes(step.zone) ?? true, mission.id + ' hors des territoires de ' + step.legendary);
    assert.ok(!legend.young && !legend.child && !legend.minor, step.legendary + ' doit rester adulte');
    assert.ok(!/enfant|petit|jeune|portée|faon|lionceau/i.test(step.text + (step.read ?? '')), mission.id + ' cible un jeune');
    assert.notEqual(step.legendary, held, 'la proie décisive reste à sa mission du fil');
    assert.ok(!ids.has(step.legendary), step.legendary + ' accroché deux fois');
    ids.add(step.legendary);
    assert.ok(mission.objectives.some(objective => ['blade', 'unseen', 'alertMax'].includes(objective.kind)), mission.id);
  }
  assert.ok(ids.size >= 7);
});

const ctx = over => ({hunter: {x: 0, y: 0, z: 0}, islandId: 'highland', night: false, interact: false, interactHeld: false, dt: 0.1,
  zoneAt: () => ({x: 0, z: 0}), killed: [], civilianHurt: false, alert: 0, reported: false, ...over});

test('l’étape `legendary` : finie par la prise du légendaire, ou s’il a déjà été pris ; la lame compte', () => {
  const mission = RULES.list.find(item => item.id === 'I-IL-HL-01'), rules = {...RULES, list: [mission]};
  const index = mission.steps.findIndex(step => step.kind === 'legendary');
  const state = {...F.createIslesMissionStateV1(), id: mission.id, step: index};
  assert.equal(F.islesMissionLegendaryV1(rules, state), 'seize-cors');
  assert.equal(F.islesMissionLegendaryV1(rules, {...state, step: 0}), null);
  let out = F.stepIslesMissionV1(rules, state, 5, {}, ctx({legendaryKilled: [{id: 'roi-des-glaces', weapon: 'blade'}]}));
  assert.equal(out.state.step, index, 'un autre légendaire ne compte pas');
  out = F.stepIslesMissionV1(rules, state, 5, {}, ctx({legendaryKilled: [{id: 'seize-cors', weapon: 'blade'}]}));
  const done = out.events.find(event => event.type === 'done');
  assert.ok(done);
  assert.equal(done.kept, mission.objectives.length);
  out = F.stepIslesMissionV1(rules, state, 5, {}, ctx({legendaryKilled: [{id: 'seize-cors', weapon: 'plasma'}]}));
  assert.ok(out.events.some(event => event.type === 'objectiveLost'), 'au plasma, l’objectif de la lame est perdu');
  out = F.stepIslesMissionV1(rules, state, 5, {}, ctx({legendariesTaken: ['seize-cors']}));
  assert.ok(out.events.some(event => event.type === 'done'), 'déjà pris : l’étape ne bloque pas');
});
