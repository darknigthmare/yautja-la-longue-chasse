import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBuiltVolumesV1";
export * from "./app/game/isles/islesBuiltInteriorsV1";
export * from "./app/game/isles/islesUndergroundInteriorsV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesBuiltVolumesV1.json', 'utf8'));
const inside = JSON.parse(await readFile('app/game/data/islesBuiltInteriorsV1.json', 'utf8'));

const TYPES = Object.keys(rules.types), SEEDS = [1, 7, 42, 1999, 20261213];
/** A site turned off the axes: buildings are oriented, never snapped to the tiles. */
const OBLIQUE = 0.6, SITE = {x: 120, z: -40, yaw: OBLIQUE};
const EPS = 1e-6, SAMPLE_STEP = 0.25;
const make = (type, seed, more = {}) => F.islesBuiltBuildingV1(rules, type, {...SITE, seed, ...more});
const every = fn => { for (const type of TYPES) for (const seed of SEEDS) fn(make(type, seed), type, seed); };

/** Signed volume of a mesh (divergence theorem): positive when its faces look outward. */
function meshVolume({positions, indices}) {
  let six = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => positions.slice(indices[i + k] * 3, indices[i + k] * 3 + 3));
    six += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  return six / 6;
}
/** A closed surface: every edge is walked once each way. */
function assertClosed({indices}, where) {
  const edges = new Map();
  for (let i = 0; i < indices.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = indices[i + k], b = indices[i + (k + 1) % 3];
    edges.set(a + '>' + b, (edges.get(a + '>' + b) ?? 0) + 1);
  }
  for (const [edge, count] of edges) {
    const [a, b] = edge.split('>');
    assert.equal(count, 1, where + ' : arête ' + edge + ' parcourue ' + count + ' fois');
    assert.equal(edges.get(b + '>' + a), 1, where + ' : arête ' + edge + ' sans retour');
  }
}
const solid = (shape, more = {}) => ({shape, role: 'roof', part: 'essai', x: 10, y: 5, z: -20, w: 12, h: 3, d: 8, yaw: OBLIQUE, ...more});

test('les données décrivent chaque type : gabarit, toits connus, portes, parties', () => {
  assert.ok(TYPES.length >= 40, 'au moins quarante types de bâtiments');
  assert.deepEqual([...rules.roofKinds].sort(), ['dome', 'flat', 'gable', 'hip', 'shed', 'terrace']);
  for (const [id, type] of Object.entries(rules.types)) {
    assert.ok(type.label && type.width[0] <= type.width[1] && type.depth[0] <= type.depth[1] && type.floors[0] >= 1, id);
    for (const roofs of [type.roofs, ...(type.parts ?? []).map(part => part.roofs)]) {
      assert.ok(Object.keys(roofs).length, id + ' a un toit');
      for (const roof of Object.keys(roofs)) assert.ok(rules.roofKinds.includes(roof), id + ' : toit inconnu ' + roof);
    }
    assert.ok(type.doors.min >= 1, id + ' a au moins une porte');
    assert.ok(type.basement >= 0 && type.basement <= 1, id);
    for (const part of type.parts ?? []) assert.ok(part.floors || part.height, id + ' · ' + part.part + ' a une hauteur');
  }
  for (const roof of rules.roofKinds) assert.ok(Object.values(rules.types).some(type => roof in type.roofs), 'le toit ' + roof + ' est porté par un type');
});

test('un bâtiment est déterministe et change avec la graine', () => {
  every((building, type, seed) => assert.deepEqual(make(type, seed), building, type));
  for (const type of TYPES) {
    const shapes = new Set(Array.from({length: 24}, (_, seed) => JSON.stringify(make(type, seed).solids.map(s => [s.shape, s.part, s.w, s.h, s.d]))));
    assert.ok(shapes.size >= 6, type + ' : volumes variés selon la graine (' + shapes.size + ')');
  }
  const roofs = new Set(Array.from({length: 60}, (_, seed) => make('school', seed).roof));
  assert.deepEqual([...roofs].sort(), Object.keys(rules.types.school.roofs).sort(), 'tous les toits prévus sortent');
});

test('les dimensions tirées restent dans le gabarit du type et le corps est orienté sur son site', () => {
  every((building, type) => {
    const rule = rules.types[type], body = building.solids[0];
    assert.ok(building.width >= rule.width[0] - EPS && building.width <= rule.width[1] + EPS, type + ' largeur');
    assert.ok(building.depth >= rule.depth[0] - EPS && building.depth <= rule.depth[1] + EPS, type + ' profondeur');
    assert.ok(building.floors >= rule.floors[0] && building.floors <= rule.floors[1], type + ' niveaux');
    assert.equal(body.part, 'corps');
    assert.equal(body.yaw, OBLIQUE, 'le corps garde l\'angle du site');
    assert.ok(Math.abs(body.h - building.floors * building.floorMeters) < 0.01);
    assert.ok(building.top >= building.height, type + ' : le faîte est au-dessus des murs');
    for (const s of building.solids) assert.ok(s.w > 0 && s.h > 0 && s.d > 0 && [s.x, s.y, s.z, s.yaw].every(Number.isFinite), type + ' · ' + s.part);
  });
});

test('chaque forme de toit sort quand on la demande, avec ses solides', () => {
  const big = {width: 20, depth: 12, floors: 2};
  const roofOf = roof => make('apartment', 3, {...big, roof}).solids.filter(s => s.part === 'corps' && s.role !== 'body');
  assert.deepEqual(roofOf('gable').map(s => s.shape), ['gable']);
  assert.deepEqual(roofOf('hip').map(s => s.shape), ['hip']);
  assert.deepEqual(roofOf('shed').map(s => s.shape), ['shed']);
  assert.deepEqual(roofOf('dome').map(s => s.shape), ['dome']);
  const flat = roofOf('flat'), terrace = roofOf('terrace');
  assert.equal(flat.filter(s => s.role === 'parapet').length, 4, 'un acrotère sur les quatre côtés');
  assert.equal(terrace.filter(s => s.role === 'parapet').length, 4);
  assert.equal(terrace.filter(s => s.role === 'cabin').length, 1, 'une terrasse a son édicule d\'escalier');
  assert.ok(terrace[0].h > flat[0].h, 'le garde-corps d\'une terrasse est plus haut qu\'un acrotère');
  // The ridge follows the longer side: a body deeper than wide turns its roof a quarter.
  const deep = make('apartment', 3, {width: 10, depth: 24, floors: 2, roof: 'gable'}).solids.find(s => s.shape === 'gable');
  assert.ok(Math.abs(deep.yaw - (OBLIQUE + Math.PI / 2)) < EPS && deep.w === 24 && deep.d === 10);
});

test('fini les toits en escalier : la pente d\'un toit est continue et régulière', () => {
  for (const roof of ['gable', 'hip', 'shed', 'dome']) {
    const building = make('apartment', 5, {width: 20, depth: 12, floors: 2, roof});
    const slab = building.height, roofSolid = building.solids.find(s => s.shape === roof);
    // Across the body, from the street wall to the back wall, on the middle of the front.
    const heights = [];
    for (let lz = -5.9; lz <= 5.9 + EPS; lz += SAMPLE_STEP) {
      const p = F.islesBuiltToWorldV1(building.x, building.z, building.yaw, 0, lz);
      heights.push(F.islesBuiltSolidTopV1(roofSolid, p.x, p.z));
    }
    assert.ok(heights.every(h => h !== null && h >= slab - EPS), roof + ' : le toit couvre le corps');
    const steps = heights.slice(1).map((h, i) => Math.abs(h - heights[i]));
    const slope = roofSolid.h / (roof === 'shed' ? roofSolid.d : roofSolid.d / 2);
    if (roof !== 'dome') {
      assert.ok(Math.max(...steps) <= slope * SAMPLE_STEP + 1e-3, roof + ' : aucune marche plus haute que la pente (' + Math.max(...steps).toFixed(3) + ')');
      assert.ok(new Set(heights.map(h => h.toFixed(3))).size >= heights.length / 2 - 1, roof + ' : la hauteur change à chaque pas, pas par paliers');
    } else assert.ok(Math.max(...steps.slice(2, -2)) < 0.5, 'le dôme monte sans ressaut');
    assert.ok(Math.abs(Math.max(...heights) - (slab + roofSolid.h)) < slope * SAMPLE_STEP + 1e-3, roof + ' : le faîte est atteint');
  }
  // Two slopes: the same height on both sides of the ridge, and the gable end is a wall (no hip).
  const gable = solid('gable'), at = (lx, lz) => { const p = F.islesBuiltToWorldV1(gable.x, gable.z, gable.yaw, lx, lz); return F.islesBuiltSolidTopV1(gable, p.x, p.z); };
  assert.ok(Math.abs(at(0, 2) - at(0, -2)) < EPS && Math.abs(at(5.9, 0) - (gable.y + gable.h)) < EPS);
  const hip = solid('hip'), hipAt = (lx, lz) => { const p = F.islesBuiltToWorldV1(hip.x, hip.z, hip.yaw, lx, lz); return F.islesBuiltSolidTopV1(hip, p.x, p.z); };
  assert.ok(hipAt(5.9, 0) < hip.y + 0.2 && Math.abs(hipAt(0, 0) - (hip.y + hip.h)) < EPS, 'quatre pans : la croupe descend au pignon');
  assert.equal(F.islesBuiltSolidTopV1(gable, gable.x + 50, gable.z), null);
});

test('les maillages sont fermés, tournés vers l\'extérieur et du bon volume', () => {
  const box = solid('box'), volume = shape => meshVolume(F.islesBuiltSolidMeshV1(solid(shape)));
  for (const shape of ['box', 'gable', 'hip', 'shed', 'dome']) assertClosed(F.islesBuiltSolidMeshV1(solid(shape)), shape);
  const whd = box.w * box.h * box.d;
  assert.ok(Math.abs(volume('box') - whd) < 1e-6);
  assert.ok(Math.abs(volume('gable') - whd / 2) < 1e-6);
  assert.ok(Math.abs(volume('shed') - whd / 2) < 1e-6);
  assert.ok(Math.abs(volume('hip') - box.h * box.d * (2 * box.w + (box.w - box.d)) / 6) < 1e-6);
  const dome = meshVolume(F.islesBuiltSolidMeshV1(solid('dome'), {segments: 48, rings: 24})), ideal = 2 / 3 * Math.PI * (box.w / 2) * (box.d / 2) * box.h;
  assert.ok(Math.abs(dome - ideal) / ideal < 0.02, 'dôme : ' + dome.toFixed(1) + ' pour ' + ideal.toFixed(1));
  // A pyramid (square hip) keeps a closed mesh.
  assertClosed(F.islesBuiltSolidMeshV1(solid('hip', {w: 8})), 'pyramide');
  every((building, type) => {
    const meshes = F.islesBuiltMeshesV1(rules, building);
    assert.equal(meshes.length, building.solids.length);
    for (const mesh of meshes) {
      assert.ok(mesh.positions.every(Number.isFinite) && mesh.indices.every(i => i < mesh.positions.length / 3), type);
      assert.ok(meshVolume(mesh) > 0, type + ' · ' + mesh.solid.part + ' : faces vers l\'extérieur');
    }
  });
});

test('la hauteur au-dessus d\'un point suit les volumes ; les tuiles gardent les murs', () => {
  every((building, type) => {
    assert.equal(F.islesBuiltHeightAtV1(building, building.x + 500, building.z), null);
    const centre = F.islesBuiltHeightAtV1(building, building.x, building.z);
    assert.ok(centre >= building.y + building.height - EPS && centre <= building.y + building.top + EPS, type + ' : ' + centre);
    const prints = F.islesBuiltFootprintsV1(building);
    assert.equal(prints[0].part, 'corps');
    const tiles = F.islesBuiltTilesV1(building, 2), keys = new Set(tiles.map(t => t.tx + ':' + t.tz));
    assert.equal(keys.size, tiles.length, 'aucune tuile en double');
    const area = prints[0].w * prints[0].d;
    assert.ok(tiles.length * 4 >= area * 0.7, type + ' : les tuiles couvrent le corps');
    for (const tile of tiles) assert.ok(prints.some(rect => F.islesBuiltRectHasV1(rect, tile.tx * 2 + 1, tile.tz * 2 + 1)), type);
  });
  const a = {x: 0, z: 0, w: 10, d: 6, yaw: 0}, b = {x: 9, z: 0, w: 6, d: 6, yaw: Math.PI / 4};
  assert.equal(F.islesBuiltRectsOverlapV1(a, b), true);
  assert.equal(F.islesBuiltRectsOverlapV1(a, {...b, x: 10.5}), false);
  assert.equal(F.islesBuiltRectsOverlapV1(a, {...b, x: 10.5}, 2), true, 'la marge élargit le premier rectangle');
});

test('les portes suivent la règle du type ; un motel a une porte par chambre et par niveau', () => {
  every((building, type) => {
    assert.deepEqual(F.islesBuiltDoorIssuesV1(rules, building), [], type);
    const prints = F.islesBuiltFootprintsV1(building).filter(rect => rect.part !== 'corps' && rect.h >= rules.defaults.door.height);
    for (const door of building.doors) {
      // Half a metre out of the wall, the door place is clear of every wing.
      const out = {x: door.x + Math.sin(door.yaw) * 0.5, z: door.z + Math.cos(door.yaw) * 0.5};
      assert.ok(!prints.some(rect => F.islesBuiltRectHasV1(rect, out.x, out.z)), type + ' : porte murée par ' + JSON.stringify(prints.map(p => p.part)));
      assert.ok(!F.islesBuiltRectHasV1(F.islesBuiltFootprintsV1(building)[0], out.x, out.z), type + ' : la porte ouvre vers l\'extérieur');
    }
  });
  for (const seed of SEEDS) {
    const motel = make('motel', seed), front = motel.doors.filter(door => door.side === 'front');
    assert.ok(front.length >= rules.types.motel.doors.min, 'motel : ' + front.length + ' portes');
    assert.ok(front.length >= Math.floor(motel.width * 0.6 / rules.types.motel.doors.unitMeters) * motel.floors, 'une porte par chambre');
    if (motel.floors === 2) assert.equal(front.filter(door => door.floor === 1).length, front.filter(door => door.floor === 0).length, 'autant de portes à l\'étage');
  }
  // The known fault: a motel with too few doors is reported.
  const motel = make('motel', 11), short = {...motel, doors: motel.doors.slice(0, 2)};
  const issues = F.islesBuiltDoorIssuesV1(rules, short);
  assert.ok(issues.some(issue => /porte\(s\) sur rue/.test(issue)), issues.join(' | '));
  assert.ok(F.islesBuiltDoorIssuesV1(rules, {...motel, doors: []}).some(issue => /aucune porte/.test(issue)));
  assert.throws(() => make('inconnu', 1), /inconnu/);
});

test('TOUS les bâtiments ont un intérieur : un type d\'intérieur par type de volume, aux pièces meublées connues', () => {
  assert.deepEqual(Object.keys(inside.types).sort(), [...TYPES].sort());
  for (const [id, type] of Object.entries(inside.types)) {
    assert.ok(['corridor', 'hall', 'row'].includes(type.plan), id);
    assert.ok(inside.halls[type.hallFurniture ?? type.hall], id + ' : mobilier de salle ' + type.hall);
    for (const kind of [...type.ground, ...type.upper, ...type.basement, ...(type.repeat ? [type.repeat] : [])]) assert.ok(inside.furniture[kind], id + ' : pièce sans mobilier ' + kind);
  }
});

test('chaque intérieur se visite en entier à pied : pièces, portes, étages et sous-sol', () => {
  let basements = 0, multi = 0;
  every((building, type, seed) => {
    const plan = F.islesBuiltInteriorV1(inside, building), where = type + ' #' + seed;
    assert.deepEqual(F.islesBuiltInteriorV1(inside, building), plan, where + ' déterministe');
    assert.deepEqual(F.islesBuiltInteriorIssuesV1(inside, plan), [], where);
    assert.ok(plan.size[0] <= 400 && plan.size[1] <= 400, where + ' tient dans son emplacement : ' + plan.size);
    const wanted = (inside.types[type].levels ?? building.floors) + (building.basement ? 1 : 0);
    assert.equal(plan.levels.length + plan.capped, wanted, where + ' : tous les niveaux');
    assert.equal(plan.capped, 0, where + ' : aucun étage laissé de côté');
    assert.equal(plan.stairs.length, plan.levels.length - 1, where + ' : un escalier entre deux niveaux');
    assert.equal(plan.levels.some(level => level.level === -1), building.basement, where + ' : sous-sol');
    if (building.basement) basements++;
    if (plan.levels.length > 2) multi++;
    for (const op of plan.ops) {
      assert.ok(op.r[0] >= 1 && op.r[1] >= 1 && op.r[2] <= plan.size[0] - 2 && op.r[3] <= plan.size[1] - 2 && op.r[0] <= op.r[2] && op.r[1] <= op.r[3], where + ' : ' + op.n + ' ' + op.r);
      if (op.to !== undefined) {
        const length = op.dir === 'e' ? op.r[2] - op.r[0] : op.r[3] - op.r[1];
        assert.ok(Math.abs(op.to - op.h) / length <= inside.stepRise + EPS, where + ' : marches de ' + inside.stepRise + ' m au plus');
      }
    }
    for (const room of plan.rooms) assert.ok(room.r[2] >= room.r[0] && room.r[3] >= room.r[1], where + ' · ' + room.name);
  });
  assert.ok(basements > 20 && multi > 20, 'des sous-sols (' + basements + ') et des étages (' + multi + ')');
});

test('le programme du type est respecté : classes d\'école, chambres de motel, lits d\'hôpital', () => {
  const kinds = (type, seed, more) => F.islesBuiltInteriorV1(inside, make(type, seed, more)).rooms.map(room => room.kind);
  for (const seed of SEEDS) {
    assert.ok(kinds('school', seed).filter(kind => kind === 'classe').length >= 2, 'une école a ses classes');
    assert.ok(kinds('hospital', seed).includes('chambre de soins'), 'un hôpital a ses chambres');
    const motel = make('motel', seed), plan = F.islesBuiltInteriorV1(inside, motel), rooms = plan.rooms.filter(room => room.kind === 'chambre de motel');
    assert.ok(rooms.length >= 4 * motel.floors, 'motel : ' + rooms.length + ' chambres');
    assert.ok(rooms.every(room => room.door), 'chaque chambre a sa porte');
    assert.equal(plan.rooms.filter(room => room.kind === 'réception').length, 1);
    assert.ok(kinds('house', seed).includes('lobby') && kinds('church', seed).includes('nef'));
  }
  const plan = F.islesBuiltInteriorV1(inside, make('school', 4));
  assert.ok(plan.ops.some(op => op.k === 'crate' && op.n === 'pupitres'), 'du mobilier dans les pièces');
  assert.ok(new Set(SEEDS.map(seed => JSON.stringify(F.islesBuiltInteriorV1(inside, make('school', seed, {width: 40, depth: 12, floors: 2})).rooms.map(room => [room.name, room.r])))).size > 1, 'le plan change avec la graine');
});

test('l\'intérieur devient un lieu « interior » lu par le générateur de tuiles existant', () => {
  const building = make('town-hall', 9), site = {id: 'calder-mairie', island: 'calder', zone: '4.1', offset: [12, -6]};
  const place = F.islesBuiltInteriorPlaceV1(inside, building, site), plan = F.islesBuiltInteriorV1(inside, building);
  assert.equal(place.kind, 'interior');
  assert.deepEqual(place.size, plan.size);
  assert.deepEqual(place.entrances, [{zone: '4.1', offset: [12, -6], label: 'Porte · hôtel de ville'}]);
  assert.equal(place.label, 'Hôtel de ville');
  const spawn = F.islesUndergroundInteriorsTileV1(place, place.spawn[0], place.spawn[1], 0);
  assert.deepEqual([spawn.kind, spawn.height], ['road', 0], 'on entre au rez-de-chaussée');
  assert.equal(F.islesUndergroundInteriorsTileV1(place, 0, 0, 0)?.kind ?? 'rock', 'rock', 'le roc autour du plan');
  const kindsSeen = new Set();
  for (let v = 0; v < place.size[1]; v++) for (let u = 0; u < place.size[0]; u++) kindsSeen.add(F.islesUndergroundInteriorsTileV1(place, u, v, 0)?.kind);
  assert.ok(kindsSeen.has('wall') && kindsSeen.has('crate') && kindsSeen.has('road'));
});
