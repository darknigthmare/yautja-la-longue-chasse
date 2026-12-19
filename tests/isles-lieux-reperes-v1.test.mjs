// ISLES-LOT-A : répartition réaliste des lieux (LD1), entailles d'affût vues au Bio-mask (LD3), intérieur généré des
// bâtiments non faits main (LD4), repères contextuels sans marqueur permanent (LD10).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLieuxReperesV1";
export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesBuiltInteriorsV1";
export * from "./app/game/isles/islesTerrainPlacesV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export * from "./app/game/isles/islesLieuxMondeV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const data = await json('islesLieuxReperesV1'), source = await json('islesArchipelagoV1'), livingBase = await json('islesLivingWorldV1');
const interiors = await json('islesBuiltInteriorsV1'), volumes = await json('islesBuiltVolumesV1'), places = await json('islesBuiltPlacesV1');
const verticalite = await json('islesVerticaliteV1'), nature = await json('islesTerrainNatureV1');
const lieux = await json('islesLieuxMobilierV1'), monde = await json('islesLieuxMondeV1');
const modeSource = await readFile('app/game/IslesModeV1.tsx', 'utf8');
const BIOMASK = data.visionsBioMask, SEED = source.seed;

// --- LD1 · répartition -----------------------------------------------------------------------------------------------

test('LD1 : bourgs sur les routes ou les côtes, fermes isolées, forêts et marais presque vides (monde généré)', () => {
  const living = A.islesLieuxMondeLivingV1(A.islesLieuxLivingV1(livingBase, lieux), monde);
  const world = A.createArchipelagoWorldV1(source, 64, living);
  const ecarts = A.islesLieuxRepartitionV1(data.repartition, source, world.roads(), living.props.islands);
  assert.deepEqual(ecarts.filter(item => !item.ok), [], 'écarts de répartition');
  // Chaque règle a bien été mesurée : au moins un bourg, une ferme et une île de nature.
  for (const regle of ['bourg', 'ferme', 'nature']) assert.ok(ecarts.some(item => item.regle === regle), 'règle non mesurée : ' + regle);
});
test('LD1 : la règle signale une ferme collée à un bourg, un bourg perdu loin de tout et une forêt encombrée', () => {
  const fake = {scale: 1, islands: [{id: 'test', biome: 'marais', outline: [[0, 0], [10, 0], [10, 10], [0, 10]], zones: [
    {id: 't.1', name: 'Bourg', at: [5, 5], stamp: 'town'},
    {id: 't.2', name: 'Ferme', at: [5.2, 5], stamp: 'farm'}]}], chain: {id: 'c', islets: [], zones: []}, islets: []};
  const ecarts = A.islesLieuxRepartitionV1(data.repartition, fake, [], {test: {wildDensity: data.repartition.nature.wildDensityMax * 3}});
  const bad = ecarts.filter(item => !item.ok).map(item => item.regle + ':' + item.id);
  assert.ok(bad.includes('ferme:t.2'), 'ferme non isolée non signalée : ' + bad);
  assert.ok(bad.includes('bourg:t.1'), 'bourg loin des côtes sans route non signalé : ' + bad);
  assert.ok(bad.includes('nature:test'), 'marais encombré non signalé : ' + bad);
});

// --- LD3 · entailles d'affût -------------------------------------------------------------------------------------------

const rules = data.entailles, interdits = verticalite.interdits.stamps;
const affut = {id: 'perchoir:100:200', x: 200, z: 400, stamp: 'lodge'};

test('LD3 : coutume originale, discrète, documentée dans les données', () => {
  assert.match(rules.coutume, /entaille/i);
  assert.ok(rules.parAffut >= 1 && rules.parAffut <= 4, 'quelques marques par affût, pas un balisage');
  assert.ok(rules.porteeMetres <= 25, 'vues de près seulement');
  for (const vision of rules.visions) assert.ok(BIOMASK.includes(vision));
  assert.ok(!rules.visions.includes('normal'));
});

test('LD3 : marques déterministes, autour de l\'affût, tournées vers lui', () => {
  const a = A.islesEntaillesV1(rules, affut, SEED, interdits), b = A.islesEntaillesV1(rules, affut, SEED, interdits);
  assert.deepEqual(a, b);
  assert.equal(a.length, rules.parAffut);
  assert.notDeepEqual(a, A.islesEntaillesV1(rules, affut, SEED + 1, interdits), 'la graine change les marques');
  for (const mark of a) {
    const d = Math.hypot(mark.x - affut.x, mark.z - affut.z);
    assert.ok(d >= rules.distanceMetres[0] - 1e-6 && d <= rules.distanceMetres[1] + 1e-6, 'distance ' + d);
    assert.ok(mark.hauteur >= rules.hauteurMetres[0] && mark.hauteur <= rules.hauteurMetres[1]);
    // La marque pointe vers l'affût : son cap regarde l'affût.
    const toward = Math.atan2(affut.x - mark.x, affut.z - mark.z);
    assert.ok(Math.abs(Math.atan2(Math.sin(toward - mark.yaw), Math.cos(toward - mark.yaw))) < 1e-6);
    assert.equal(mark.traits.length, rules.traits);
    const longest = mark.traits.reduce((best, trait) => trait.longueur > best.longueur ? trait : best);
    assert.equal(longest.offset, Math.max(...mark.traits.map(trait => trait.offset)), 'le trait le plus long est du côté de l\'affût');
    assert.ok(mark.age >= rules.ageAns[0] && mark.age <= rules.ageAns[1], 'entailles anciennes');
  }
});

test('LD3 : un support (arbre, roche) est préféré quand il y en a un', () => {
  const marks = A.islesEntaillesV1(rules, affut, SEED, interdits, x => x > affut.x);
  for (const mark of marks) assert.ok(mark.x > affut.x);
});

test('lot Q : sans support, une entaille ne tombe jamais sur un sol interdit (rue, rail, bâtiment)', () => {
  const allowed = x => x < affut.x;
  const marks = A.islesEntaillesV1(rules, affut, SEED, interdits, () => false, allowed);
  assert.ok(marks.length > 0, 'les entailles restent posées quand un sol permis existe');
  for (const mark of marks) assert.ok(allowed(mark.x, mark.z), 'jamais sur un sol interdit');
  assert.deepEqual(A.islesEntaillesV1(rules, affut, SEED, interdits, () => false, () => false), [], 'aucune entaille sans sol permis');
});

test('LD3 : jamais près d\'un lieu d\'enfants', () => {
  for (const stamp of interdits) assert.deepEqual(A.islesEntaillesV1(rules, {...affut, stamp}, SEED, interdits), []);
});

test('LD3 : visibles uniquement au Bio-mask, et de près', () => {
  const marks = A.islesEntaillesV1(rules, affut, SEED, interdits), at = marks[0];
  assert.deepEqual(A.islesEntaillesVisiblesV1(rules, marks, {maskWorn: false, vision: 'thermal', x: at.x, z: at.z}), []);
  assert.deepEqual(A.islesEntaillesVisiblesV1(rules, marks, {maskWorn: true, vision: 'normal', x: at.x, z: at.z}), []);
  assert.ok(A.islesEntaillesVisiblesV1(rules, marks, {maskWorn: true, vision: rules.visions[0], x: at.x, z: at.z}).includes(at));
  assert.deepEqual(A.islesEntaillesVisiblesV1(rules, marks, {maskWorn: true, vision: rules.visions[0], x: at.x + rules.porteeMetres + 30, z: at.z}).filter(m => m === at), []);
});

test('LD3 : les affûts de chasse du monde réel portent leurs marques, sauf chez les enfants', () => {
  const grounds = A.islesTerrainHuntingGroundsV1(nature.huntingGrounds, source);
  const stampOf = new Map([...source.islands, source.chain].flatMap(island => island.zones.map(zone => [zone.id, zone.stamp])));
  const affuts = A.islesAffutsDeChasseV1(grounds, id => stampOf.get(id) ?? null);
  assert.equal(affuts.length, grounds.length);
  let marked = 0;
  for (const item of affuts) { const marks = A.islesEntaillesV1(rules, item, SEED, interdits); if (marks.length) marked++; else assert.ok(interdits.includes(item.stamp)); }
  assert.ok(marked > grounds.length / 2);
});

// --- LD4 · intérieurs générés --------------------------------------------------------------------------------------------

test('LD4 : un bâtiment non fait main reçoit un intérieur cohérent avec son lieu, déterministe pour sa graine, tout accessible', () => {
  let varied = 0;
  for (const [stamp, place] of Object.entries(places.places)) {
    if (!place.buildings.length) continue;
    const types = new Set(place.buildings.map(item => item.type));
    for (const [tx, tz] of [[10, 20], [311, 47], [-5, 902]]) {
      const a = A.islesInterieurGenereV1(data.interieurs, interiors, volumes, places, {stamp, tx, tz, seed: SEED});
      const b = A.islesInterieurGenereV1(data.interieurs, interiors, volumes, places, {stamp, tx, tz, seed: SEED});
      assert.deepEqual(a, b, 'déterministe : ' + stamp);
      assert.ok(types.has(a.type), stamp + ' → ' + a.type);
      assert.deepEqual(A.islesBuiltInteriorIssuesV1(interiors, a.plan), [], stamp + ' ' + a.type);
      const other = A.islesInterieurGenereV1(data.interieurs, interiors, volumes, places, {stamp, tx, tz, seed: SEED + 7});
      if (JSON.stringify(other.plan.ops) !== JSON.stringify(a.plan.ops)) varied++;
    }
  }
  assert.ok(varied > 10, 'la graine fait varier l\'aménagement');
});

test('LD4 : hors de tout lieu, un bâtiment isolé reçoit un intérieur de bâtiment isolé', () => {
  const a = A.islesInterieurGenereV1(data.interieurs, interiors, volumes, places, {stamp: null, tx: 4, tz: 9, seed: SEED});
  assert.ok(data.interieurs.horsLieu.includes(a.type));
});

test('LD4 : un bâtiment fait main garde son intérieur ; le lieu généré est prêt pour le registre', () => {
  const site = interiors.sites[0];
  assert.deepEqual(A.islesInterieurGenereV1(data.interieurs, interiors, volumes, places, {stamp: 'school', tx: 1, tz: 1, seed: SEED, faitMain: site.id}), {faitMain: site.id});
  const place = A.islesInterieurPlaceGenereV1(data.interieurs, interiors, volumes, places, {stamp: 'farm', tx: 12, tz: 34, seed: SEED},
    {island: 'hollowpine', zone: '2.7', offset: [0, 0]});
  assert.equal(place.kind, 'interior');
  assert.equal(place.id, 'interieur-genere:12:34');
  assert.ok(place.layout.ops.length > 0);
});

// --- LD10 · repères contextuels -----------------------------------------------------------------------------------------

test('LD10 : aucun repère n\'est permanent', () => {
  for (const [kind, rule] of Object.entries(data.reperes.regles)) {
    assert.ok(rule.bioMask || rule.contexte, kind + ' : ni Bio-mask ni contexte');
    if (rule.bioMask) {
      assert.equal(A.islesRepereVisibleV1(data, kind, {maskWorn: false, vision: 'thermal', distance: 0}), false, kind);
      assert.equal(A.islesRepereVisibleV1(data, kind, {maskWorn: true, vision: 'normal', distance: 0}), false, kind);
      assert.equal(A.islesRepereVisibleV1(data, kind, {maskWorn: true, vision: BIOMASK[0], distance: 0}), true, kind);
      if (rule.porteeMetres) assert.equal(A.islesRepereVisibleV1(data, kind, {maskWorn: true, vision: BIOMASK[0], distance: rule.porteeMetres + 1}), false, kind);
    }
  }
  assert.equal(A.islesRepereVisibleV1(data, 'inconnu', {maskWorn: true, vision: BIOMASK[0], distance: 0}), false, 'un repère inconnu ne s\'affiche pas');
});

test('LD10 : les repères de la chasse libre passent par la règle contextuelle (source)', () => {
  for (const id of ['fragment-', 'trace-', 'radio', 'trial-start', 'lair', 'drop-']) {
    const line = modeSource.split('\n').find(text => text.includes('id: "' + id + '"') || text.includes('id: "' + id + '" +'));
    assert.ok(line, 'repère introuvable : ' + id);
    assert.match(line, /repere\(/, 'repère permanent : ' + id);
  }
  // Pistes et entailles : seulement en vision Bio-mask.
  assert.match(modeSource, /if\(maskWorn&&vision!=="normal"\)for\(const track of field\.tracks\)/);
  assert.match(modeSource, /islesEntaillesVisiblesV1\(/);
});

// --- ISLES-LOT-Q · LD4 branché sur le monde ---------------------------------------------------------------------------

test('LOT-Q : les zones bâties sans intérieur fait main reçoivent un intérieur généré, déterministe ; le fait main garde la priorité', () => {
  const zones = [...source.islands, source.chain].flatMap(island => island.zones.map(zone => ({...zone, island: island.id})));
  const handMade = new Set(interiors.sites.map(site => site.zone));
  const a = A.islesInterieursGenresDuMondeV1(data.interieurs, interiors, volumes, places, zones, handMade, SEED);
  const b = A.islesInterieursGenresDuMondeV1(data.interieurs, interiors, volumes, places, zones, handMade, SEED);
  assert.deepEqual(a, b, 'déterministe');
  assert.ok(a.length > 10, 'des intérieurs générés : ' + a.length);
  for (const place of a) {
    assert.ok(place.id.startsWith('interieur-genere:'));
    assert.equal(place.kind, 'interior');
    assert.ok(!handMade.has(place.zone), 'zone faite main laissée : ' + place.zone);
    assert.ok(places.places[zones.find(zone => zone.id === place.zone).stamp].buildings.length > 0);
  }
  assert.equal(new Set(a.map(place => place.id)).size, a.length, 'ids uniques');
  const builtZones = zones.filter(zone => places.places[zone.stamp]?.buildings.length && !handMade.has(zone.id)).length;
  assert.equal(a.length, builtZones);
  // Branché dans le mode : la liste des lieux du monde les reçoit, et leur porte est cherchée sur la vraie carte.
  assert.match(modeSource, /islesInterieursGenresDuMondeV1\(/);
  assert.match(modeSource, /islesPorteInterieurGenereV1\(/);
});

test('LOT-Q : la porte d\'un intérieur généré est la tuile praticable la plus proche contre un bâtiment', () => {
  const building = (x, z) => x >= 5 && x <= 7 && z >= 5 && z <= 7;
  const walk = (x, z) => !building(x, z);
  const door = A.islesPorteInterieurGenereV1(walk, building, 0, 0, 20);
  assert.ok(door);
  assert.ok(building(door[0] + 1, door[1]) || building(door[0], door[1] + 1));
  assert.equal(A.islesPorteInterieurGenereV1(walk, () => false, 0, 0, 5), null);
});
