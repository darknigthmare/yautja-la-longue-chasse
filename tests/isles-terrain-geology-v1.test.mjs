import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesTerrainGeologyV1";
export * from "./app/game/isles/islesTerrainPlacesV1";
export * from "./app/game/isles/islesTerrainWaterV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const nature = JSON.parse(await readFile('app/game/data/islesTerrainNatureV1.json', 'utf8'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const G = nature.geology, H = nature.huntingGrounds, L = nature.landmarks, KM = source.scale * 1000, TINY = 1e-9;
const ISLAND_IDS = [...source.islands.map(island => island.id), source.chain.id];
const lands = F.islesTerrainLandsV1(source);
const landOf = id => lands.find(land => land.id === id);
const formsOf = id => F.islesTerrainLandformsV1(G, source, id);
const formOf = (id, formId) => { const form = formsOf(id).find(item => item.id === formId); assert.ok(form, formId); return form; };
const ALL_ZONES = lands.flatMap(land => land.zones.map(zone => ({...zone, islandId: land.id})));
const peakOf = id => living.relief.islands[id]?.peak;

test('chaque île est dessinée d’après un lieu réel, noté avec ses mesures', () => {
  const places = new Set();
  for (const id of [...ISLAND_IDS, 'ironhook', 'blackrock']) {
    const ref = F.islesTerrainReferenceV1(nature.references, id);
    assert.ok(ref, 'lieu de référence pour ' + id);
    for (const key of ['place', 'country', 'relief', 'coast', 'grid']) assert.ok(typeof ref[key] === 'string' && ref[key].length > 3, id + '.' + key);
    const measures = Object.values(ref.measures);
    assert.ok(measures.length >= 2, id + ' a au moins deux mesures');
    for (const value of measures.flat()) assert.ok(Number.isFinite(value) && value > 0, id + ' : mesure ' + value);
    places.add(ref.place);
  }
  assert.equal(places.size, ISLAND_IDS.length + 2, 'un lieu différent par île');
  assert.equal(F.islesTerrainReferenceV1(nature.references, 'nulle part'), null);
});

test('chaque île a ses formes géologiques, posées sur des zones qui existent', () => {
  const kinds = new Set(), geology = new Set();
  for (const id of ISLAND_IDS) {
    const forms = formsOf(id), land = landOf(id);
    assert.ok(forms.length >= 1 && forms.length === G.forms[id].length, id + ' : ' + forms.length + ' formes sur ' + G.forms[id]?.length);
    for (const form of forms) {
      assert.ok(form.radius > 0 && Number.isFinite(form.x) && Number.isFinite(form.z) && form.label && form.geology, id + '.' + form.id);
      assert.ok(Math.hypot(form.x - land.cx, form.z - land.cz) <= land.radius + form.radius, form.id + ' est sur son île');
      kinds.add(form.form); geology.add(form.geology);
    }
    assert.equal(new Set(forms.map(form => form.id)).size, forms.length);
  }
  for (const kind of ['cone', 'dome', 'mesa', 'ridge', 'trench', 'karst', 'dunes', 'level', 'steps']) assert.ok(kinds.has(kind), 'forme utilisée : ' + kind);
  for (const name of ['volcan', 'karst', 'falaises', 'delta', 'dunes', 'mesa', 'canyon', 'calotte glaciaire']) assert.ok(geology.has(name), 'géologie présente : ' + name);
  assert.deepEqual(F.islesTerrainLandformsV1(G, source, 'île inconnue'), []);
});

test('le relief reste entre la mer et le sommet, et chaque île atteint presque son sommet', () => {
  for (const id of ISLAND_IDS) {
    const forms = formsOf(id), land = landOf(id); let highest = 0;
    for (let z = land.minZ; z <= land.maxZ; z += (land.maxZ - land.minZ) / 90) for (let x = land.minX; x <= land.maxX; x += (land.maxX - land.minX) / 90) {
      const relief = F.islesTerrainReliefV1(G, forms, x, z);
      assert.ok(relief >= 0 && relief <= 1, id + ' : ' + relief);
      highest = Math.max(highest, relief);
    }
    assert.ok(highest > 0.85, id + ' monte à ' + highest + ' de son sommet');
  }
  assert.equal(F.islesTerrainReliefV1(G, [], 0, 0), G.baseShare, 'sans forme : la plaine');
});

test('le volcan a un cratère, la mesa un sommet plat, le canyon et la calanque entaillent le plateau', () => {
  const cone = formOf('ember', 'cone-ember'), ember = formsOf('ember').filter(form => form.form !== 'trench'), at = (forms, x, z) => F.islesTerrainReliefV1(G, forms, x, z);
  const rim = at(ember, cone.x, cone.z - cone.radius * cone.crater), centre = at(ember, cone.x, cone.z);
  assert.ok(Math.abs(rim - 1) < 1e-6, 'la lèvre du cratère est le sommet : ' + rim);
  assert.ok(Math.abs(centre - (1 - cone.craterDepth)) < 1e-6 && centre < rim, 'le fond du cratère est plus bas');
  let previous = rim;
  for (let share = cone.crater + 0.05; share < 1; share += 0.05) { const h = at(ember, cone.x, cone.z - cone.radius * share); assert.ok(h <= previous + TINY, 'la pente descend vers la mer'); previous = h; }

  const red = formsOf('redmesa'), table = formOf('redmesa', 'table-rouge');
  assert.equal(at(red, table.x, table.z), 1); assert.equal(at(red, table.x - table.radius * 0.5, table.z - table.radius * 0.4), 1);
  const edge = at(red, table.x - table.radius * 0.8, table.z) - at(red, table.x - table.radius * 0.98, table.z);
  assert.ok(edge > 0.4, 'le bord de la mesa tombe d’un coup : ' + edge);
  const canyon = formOf('redmesa', 'grand-canyon-sec'), without = red.filter(form => form.id !== canyon.id);
  assert.ok(at(without, canyon.x, canyon.z) - at(red, canyon.x, canyon.z) > 0.05, 'le canyon creuse');
  const side = [canyon.x - canyon.sin * canyon.radius * 1.2, canyon.z + canyon.cos * canyon.radius * 1.2];
  assert.equal(at(red, ...side), at(without, ...side), 'hors du canyon rien ne change');
  assert.equal(F.islesTerrainFormAtV1(red, canyon.x, canyon.z).id, canyon.id);
  assert.equal(F.islesTerrainFormAtV1(red, -1e7, -1e7), null);

  const dunes = formOf('redmesa', 'dunes-rouges'), crests = new Set();
  for (let s = 0; s < dunes.waveMeters * 2; s += dunes.waveMeters / 8) crests.add(at(red, dunes.x + dunes.cos * s, dunes.z + dunes.sin * s).toFixed(4));
  assert.ok(crests.size >= 4, 'les dunes ondulent : ' + crests.size);
  const karst = formOf('verdant', 'karst-autel'), verdant = formsOf('verdant');
  assert.ok(at(verdant, karst.x, karst.z) > at(verdant, karst.x + karst.waveMeters / 4, karst.z) + 0.2, 'une tour de karst domine sa vallée');
  const steps = formOf('solana', 'terrasses'), levels = new Set();
  for (let m = -steps.radius * 0.6; m <= steps.radius * 0.6; m += steps.radius / 40) levels.add(Math.round(at(formsOf('solana'), steps.x, steps.z + m) / steps.step));
  assert.ok(levels.size >= 2, 'les terrasses forment des gradins');
});

test('la terre monte depuis le rivage ; une côte à falaise garde sa hauteur au bord', () => {
  const forms = formsOf('highland'), plateau = formOf('highland', 'plateau-lande');
  const at = options => F.islesTerrainReliefV1(G, forms, plateau.x, plateau.z, options), full = at({});
  assert.equal(at({inlandMeters: 0}), 0);
  assert.ok(at({inlandMeters: G.coastRampMeters / 2}) < full && at({inlandMeters: G.coastRampMeters / 2}) > 0);
  assert.equal(at({inlandMeters: G.coastRampMeters * 2}), full);
  assert.ok(Math.abs(at({inlandMeters: 0, cliffShare: 0.6}) - full * 0.6) < 1e-9);
  assert.ok(at({noise: 1}) >= full && at({noise: 0}) < full && Math.abs(at({noise: 0.5}) - full) < 1e-9);
});

test('la distance au rivage est négative à terre, positive en mer, et nomme l’île la plus proche', () => {
  assert.equal(lands.length, source.islands.length + 1 + source.islets.length);
  let ashore = 0;
  for (const zone of ALL_ZONES) {
    const shore = F.islesTerrainShoreV1(lands, zone.at[0] * KM, zone.at[1] * KM);
    assert.ok(Number.isFinite(shore.meters) && shore.bearing >= 0 && shore.bearing < 360);
    if (shore.meters < 0) { ashore++; assert.equal(shore.land.id, zone.islandId, zone.id); }
    else assert.ok(shore.meters < 900, zone.id + ' est au bord : ' + shore.meters);
  }
  assert.ok(ashore >= ALL_ZONES.length * 0.9, ashore + ' ancres à terre sur ' + ALL_ZONES.length);
  for (const island of source.islands) {
    const [x, z] = island.outline[0];
    assert.ok(Math.abs(F.islesTerrainShoreV1(lands, x * KM, z * KM).meters) < 1e-6, 'un sommet du contour est sur le rivage : ' + island.id);
  }
  const rig = source.seaZone.rigs[0], atSea = F.islesTerrainShoreV1(lands, rig.center[0] * KM, rig.center[1] * KM);
  assert.ok(atSea.meters > 500, 'la plateforme est en mer : ' + atSea.meters);
  const islet = source.islets[0], inside = F.islesTerrainShoreV1(lands, islet.center[0] * KM, islet.center[1] * KM);
  assert.ok(inside.land.id === islet.id && Math.abs(inside.meters + islet.radiusKm * KM) < 1e-6);
});

/** A plateau 60 m high west of column 20, a plain east of it, a canyon 30 m deep across the plateau, a hill on the plain. */
const stage = () => F.islesTerrainFieldV1(48, 40, 10, (ix, iz) => {
  if (ix < 20) return Math.abs(iz - 20) <= 1 ? 30 : 60;
  return 2 + Math.max(0, 40 * (1 - Math.hypot(ix - 36, iz - 12) / 7));
});

test('la verticalité se lit sur le relief : falaises, canyon et belvédères', () => {
  const field = stage(), found = F.islesTerrainVerticalityV1(field, G), cell = (ix, iz) => iz * field.width + ix;
  const tops = new Map(found.cliffs.map(cliff => [cliff.cell, cliff]));
  for (let iz = 0; iz < field.depth; iz++) {
    if (Math.abs(iz - 20) <= 1) continue;
    const cliff = tops.get(cell(19, iz));
    assert.ok(cliff && cliff.dx === 1 && cliff.dz === 0 && Math.abs(cliff.dropMeters - 58) < 1e-9, 'le rebord du plateau est une falaise, rang ' + iz);
  }
  for (const cliff of found.cliffs) assert.ok(cliff.dropMeters >= G.verticality.cliffMeters);
  assert.ok(!tops.has(cell(5, 5)) && !tops.has(cell(40, 30)), 'ni le plateau ni la plaine ne sont des falaises');
  for (let ix = 1; ix < 19; ix++) assert.ok(found.canyons.includes(cell(ix, 20)), 'le fond du canyon, colonne ' + ix);
  assert.ok(!found.canyons.includes(cell(5, 5)) && !found.canyons.includes(cell(40, 30)));
  const hill = found.viewpoints.find(view => view.cell === cell(36, 12));
  assert.ok(hill && Math.abs(hill.height - 42) < 1e-9 && Math.abs(hill.prominence - 40) < 1e-9 && !hill.onCliff, 'le sommet de la colline est un belvédère');
  assert.ok(found.viewpoints.some(view => view.onCliff), 'un belvédère au bord de la falaise');
  assert.ok(found.viewpoints.length <= G.verticality.viewpointMax);
  for (let i = 1; i < found.viewpoints.length; i++) assert.ok(found.viewpoints[i].prominence <= found.viewpoints[i - 1].prominence);
  const flat = F.islesTerrainVerticalityV1(F.islesTerrainFieldV1(20, 20, 10, () => 5), G);
  assert.deepEqual(flat, {cliffs: [], canyons: [], viewpoints: []});
});

test('une ligne de vue passe au-dessus de la plaine et s’arrête derrière la colline', () => {
  const field = stage();
  assert.ok(F.islesTerrainSightlineV1(field, 22, 30, 2, 46, 30, 2), 'plaine dégagée');
  assert.ok(!F.islesTerrainSightlineV1(field, 30, 12, 2, 42, 12, 2), 'la colline cache');
  assert.ok(F.islesTerrainSightlineV1(field, 30, 12, 2, 42, 12, 100), 'une haute tour dépasse de la colline');
  assert.ok(F.islesTerrainSightlineV1(field, 19, 5, 2, 40, 30, 0), 'du haut de la falaise on voit la plaine');
  assert.ok(!F.islesTerrainSightlineV1(field, 40, 30, 2, 5, 5, 0), 'd’en bas on ne voit pas le dessus du plateau');
});

test('deux biomes se fondent sur une bande de transition, sans frontière nette', () => {
  const band = G.transitions.bandMeters, a = 'savane', b = 'marais';
  assert.equal(F.islesTerrainBandMetersV1(G, a, b), band);
  assert.equal(F.islesTerrainBandMetersV1(G, 'jungle', 'mangroves et récifs'), F.islesTerrainBandMetersV1(G, 'mangroves et récifs', 'jungle'));
  assert.notEqual(F.islesTerrainBandMetersV1(G, 'jungle', 'mangroves et récifs'), band);
  let previous = -1;
  for (let m = -band; m <= band; m += band / 20) {
    const mix = F.islesTerrainTransitionV1(G, a, b, m);
    assert.ok(mix.shareB >= previous && mix.shareB >= 0 && mix.shareB <= 1); previous = mix.shareB;
    assert.equal(mix.inBand, Math.abs(m) < band / 2 - TINY, 'dans la bande à ' + m + ' m');
  }
  assert.equal(F.islesTerrainTransitionV1(G, a, b, -band).shareB, 0); assert.equal(F.islesTerrainTransitionV1(G, a, b, band).shareB, 1);
  assert.equal(F.islesTerrainTransitionV1(G, a, b, 0).shareB, 0.5);
  assert.equal(F.islesTerrainTransitionV1(G, a, b, 0, 0.2).biome, b); assert.equal(F.islesTerrainTransitionV1(G, a, b, 0, 0.8).biome, a);
  assert.equal(F.islesTerrainTransitionV1(G, a, b, -band, 0).biome, a); assert.equal(F.islesTerrainTransitionV1(G, a, b, band, 0.999).biome, b);
  // In the band, patches of each biome reach into the other: the share of B among many rolls follows the ramp.
  let picked = 0;
  for (let i = 0; i < 200; i++) if (F.islesTerrainTransitionV1(G, a, b, band / 4, (i + 0.5) / 200).biome === b) picked++;
  assert.ok(picked > 100 && picked < 200, picked + ' tirages sur 200 donnent le second biome');
});

test('chaque zone a son lieu de chasse, et un seul', () => {
  const grounds = F.islesTerrainHuntingGroundsV1(H, source), zoneless = lands.filter(land => !land.zones.length);
  assert.equal(grounds.length, ALL_ZONES.length + zoneless.length + 1);
  assert.equal(new Set(grounds.map(ground => ground.id)).size, grounds.length);
  for (const zone of ALL_ZONES) {
    const ground = F.islesTerrainHuntingGroundV1(grounds, zone.id);
    assert.ok(ground && ground.islandId === zone.islandId, 'lieu de chasse de ' + zone.id);
    assert.ok(H.kinds[ground.kind] && ground.name.endsWith(zone.name) && ground.name.startsWith(H.kinds[ground.kind].label) && ground.use && ground.prey, zone.id);
    assert.ok(ground.cover >= 0 && ground.cover <= 1);
    const far = Math.hypot(ground.x - zone.at[0] * KM, ground.z - zone.at[1] * KM);
    assert.ok(far >= H.ringMeters[0] - 1e-6 && far <= H.ringMeters[1] + 1e-6, zone.id + ' : à ' + far + ' m de l’ancre');
    if (H.byStamp[zone.stamp]) assert.equal(ground.kind, H.byStamp[zone.stamp], zone.id);
  }
  for (const land of zoneless) assert.ok(F.islesTerrainHuntingGroundV1(grounds, land.id), 'îlot ' + land.id);
  assert.equal(F.islesTerrainHuntingGroundV1(grounds, source.seaZone.id).kind, 'tombant');
  assert.equal(F.islesTerrainHuntingGroundV1(grounds, 'zone inconnue'), null);
  assert.ok(new Set(grounds.map(ground => ground.kind)).size >= 12, 'des lieux de chasse variés');
  for (const id of ISLAND_IDS) assert.ok(H.byBiome[landOf(id).biome], 'genres écrits pour le biome ' + landOf(id).biome);
  for (const kinds of Object.values(H.byBiome)) for (const kind of kinds) assert.ok(H.kinds[kind], kind);
  for (const kind of Object.values(H.byStamp)) assert.ok(H.kinds[kind], kind);
  assert.deepEqual(F.islesTerrainHuntingGroundsV1(H, source), grounds, 'même graine, mêmes lieux');
});

test('un lieu de chasse refusé par l’appelant change de cap, puis se rabat sur l’ancre de la zone', () => {
  const free = F.islesTerrainHuntingGroundsV1(H, source), first = free[0];
  const moved = F.islesTerrainHuntingGroundsV1(H, source, (x, z) => !(Math.abs(x - first.x) < 1 && Math.abs(z - first.z) < 1))[0];
  assert.ok(Math.hypot(moved.x - first.x, moved.z - first.z) > H.ringMeters[0] * 0.5, 'le lieu a tourné autour de l’ancre');
  const zone = ALL_ZONES.find(item => item.id === first.zoneId), nowhere = F.islesTerrainHuntingGroundsV1(H, source, () => false)[0];
  assert.ok(Math.abs(nowhere.x - zone.at[0] * KM) < 1e-6 && Math.abs(nowhere.z - zone.at[1] * KM) < 1e-6);
});

test('chaque île a des repères visibles de loin', () => {
  const marks = F.islesTerrainLandmarksV1(L, source, peakOf);
  assert.equal(new Set(marks.map(mark => mark.id)).size, marks.length);
  for (const id of ISLAND_IDS) {
    assert.ok(marks.some(mark => mark.islandId === id), 'repère sur ' + id);
    assert.equal(marks.filter(mark => mark.islandId === id && L.natural[id].some(item => item.id === mark.id)).length, L.natural[id].length, 'les repères naturels de ' + id + ' sont posés');
  }
  for (const mark of marks) assert.ok(mark.label && mark.kind && Number.isFinite(mark.x) && Number.isFinite(mark.z) && mark.top >= mark.base && mark.base >= 0, mark.id);
  for (const rig of source.seaZone.rigs) assert.ok(marks.some(mark => mark.id === 'repere-' + rig.id));
  const hollow = marks.find(mark => mark.id === 'mont-hollow'), lighthouse = marks.find(mark => mark.kind === 'lighthouse');
  assert.equal(hollow.top, living.relief.islands.hollowpine.peak);
  assert.equal(lighthouse.top, L.byStamp.lighthouse.top); assert.ok(lighthouse.lit);
  const raised = F.islesTerrainLandmarksV1(L, source, peakOf, () => 50).find(mark => mark.id === lighthouse.id);
  assert.equal(raised.base, 50); assert.equal(raised.top, 50 + L.byStamp.lighthouse.top);
});

test('un repère se voit d’autant plus loin qu’il est haut, que l’œil est haut et que le temps est clair', () => {
  const marks = F.islesTerrainLandmarksV1(L, source, peakOf), by = id => marks.find(mark => mark.id === id);
  const peak = by('mont-hollow'), tree = by('cypres-doyen'), lighthouse = marks.find(mark => mark.kind === 'lighthouse');
  const range = (mark, view) => F.islesTerrainLandmarkRangeV1(L, mark, view), day = {eyeMeters: 2};
  assert.ok(range(peak, day) > range(tree, day), 'le sommet porte plus loin que l’arbre');
  assert.ok(range(lighthouse, {eyeMeters: 300, night: true}) > range(lighthouse, {eyeMeters: 2, night: true}), 'on voit plus loin d’un belvédère');
  assert.ok(range(peak, {eyeMeters: 2, fog: 0.8}) < range(peak, day) && range(peak, {eyeMeters: 2, fog: 1}) === L.minKm * 1000);
  assert.ok(range(peak, {eyeMeters: 2, night: true}) < range(peak, day), 'la nuit cache un sommet sans lumière');
  assert.ok(range(lighthouse, {eyeMeters: 2, night: true}) > range(tree, {eyeMeters: 2, night: true}), 'un phare porte dans la nuit');
  assert.ok(range(lighthouse, {eyeMeters: 2, night: true}) >= range(lighthouse, day), 'le feu du phare se voit au moins aussi loin la nuit');
  // The horizon: an eye 2 m up sees a 33 m light at 3.57 × (√2 + √33) km.
  assert.ok(Math.abs(range(lighthouse, {eyeMeters: 2, night: true}) - L.horizonKmPerSqrtMeter * (Math.sqrt(2) + Math.sqrt(lighthouse.top)) * 1000) < 1e-6);
  for (const mark of marks) for (const view of [day, {eyeMeters: 0, fog: 1, night: true}]) assert.ok(range(mark, view) > 0 && Number.isFinite(range(mark, view)), mark.id);

  const calder = source.islands.find(island => island.id === 'calder').zones[0], x = calder.at[0] * KM, z = calder.at[1] * KM;
  const clear = F.islesTerrainVisibleLandmarksV1(L, marks, x, z, {eyeMeters: 40}), foggy = F.islesTerrainVisibleLandmarksV1(L, marks, x, z, {eyeMeters: 40, fog: 1});
  assert.ok(clear.some(item => item.mark.id === 'panache-ember'), 'de Calder on voit le panache de l’Ember par temps clair');
  assert.ok(clear.some(item => item.mark.id === 'tours-downtown') && clear.length > foggy.length && !foggy.some(item => item.mark.id === 'panache-ember'));
  for (let i = 1; i < clear.length; i++) assert.ok(clear[i].distance >= clear[i - 1].distance, 'du plus proche au plus lointain');
  for (const item of clear) assert.ok(item.bearing >= 0 && item.bearing < 360);
  const hidden = F.islesTerrainVisibleLandmarksV1(L, marks, x, z, {eyeMeters: 40}, mark => mark.id === 'panache-ember');
  assert.equal(hidden.length, clear.length - 1, 'le relief peut cacher un repère');
});

// ISLES-LOT-Q : l'affût de Maple Hollow était posé dans une rue de la zone résidentielle (recette du lot P).
test('LOT-Q : le lieu de chasse d’une zone habitée est au-delà de ses maisons et de ses rues', () => {
  const grounds = F.islesTerrainHuntingGroundsV1(H, source);
  let checked = 0;
  for (const zone of ALL_ZONES) {
    const least = H.residentialMeters[zone.stamp];
    if (least === undefined) continue;
    const ground = F.islesTerrainHuntingGroundV1(grounds, zone.id), far = Math.hypot(ground.x - zone.at[0] * KM, ground.z - zone.at[1] * KM);
    assert.ok(far >= Math.min(least, H.ringMeters[1]) - 1e-6, zone.id + ' (' + zone.stamp + ') : à ' + far + ' m de l’ancre');
    checked++;
  }
  assert.ok(checked >= 5, checked + ' zones habitées vérifiées');
  assert.ok(ALL_ZONES.some(zone => zone.id === '2.3' && H.residentialMeters[zone.stamp]), 'Maple Hollow est une zone habitée');
});
