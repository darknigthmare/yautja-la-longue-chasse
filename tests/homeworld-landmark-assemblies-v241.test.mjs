import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const loader = homeworldSceneSsrV78();
const A = loader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts');
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const R = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const W = loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const regions = loader.load('app/game/systems/homeworldRegionsV68.ts');
const assemblies = A.homeworldLandmarkAssembliesV241();
const metadata = JSON.parse(fs.readFileSync('app/game/data/homeworldInstanceArtV241.json', 'utf8'));

test('V241: all real cave, clan and capital entrances have distinct composed exteriors with the existing lore identities', () => {
  assert.equal(assemblies.length, 24);
  const entrances = I.instanceEntrancesV241(); assert.equal(entrances.length, 21);
  assert.equal(assemblies.filter(a => a.kind === 'cave').length, 10);
  assert.equal(assemblies.filter(a => a.kind === 'clan-hall').length, 10);
  assert.equal(assemblies.filter(a => a.kind === 'capital').length, 1);
  for (const entrance of entrances) {
    const matches = assemblies.filter(a => a.entranceId === entrance.id); assert.equal(matches.length, 1);
    const assembly = matches[0];
    assert.deepEqual(assembly.entrance, { x: entrance.x, y: entrance.y });
    assert.deepEqual(assembly.approach, entrance.approach);
    assert.equal(assembly.zoneId, entrance.zoneId); assert.equal(assembly.label, entrance.label);
    assert.equal(assembly.clan, entrance.clan); assert.equal(assembly.region, entrance.region);
    if (assembly.kind === 'clan-hall') {
      assert.equal(assembly.label, regions.HOMEWORLD_REGIONS_V68[assembly.region].village);
      assert.equal(assembly.clan, regions.HOMEWORLD_REGIONS_V68[assembly.region].clan);
    }
    assert.ok(assembly.pieces.length >= 13);
    assert.ok(new Set(assembly.pieces.map(p => p.src)).size >= 7, 'a landmark is an assembly of different pieces, not one whole-village image');
  }
});

test('V241: the three capital services retain their exact historical approach positions and do not invent an interior', () => {
  const existing = W.capitalPlacesForV231({ worldVersion: 231 });
  const services = assemblies.filter(a => a.kind === 'service'); assert.equal(services.length, 3);
  for (const service of services) {
    const point = existing[service.sourceId]; assert.ok(point);
    assert.deepEqual(service.entrance, { x: point.x, y: point.y });
    assert.equal(service.label, point.label);
    assert.equal(service.entranceId, null); assert.equal(service.zoneId, null);
    assert.ok(service.pieces.length >= 8);
  }
});

test('V241: real sprite files and measured pivots define every rendered image, with independent feet and canopy layers', () => {
  const pieces = assemblies.flatMap(a => a.pieces), ids = new Set(pieces.map(p => p.id));
  assert.equal(ids.size, pieces.length);
  for (const assembly of assemblies) {
    assert.ok(assembly.pieces.some(p => p.layer === 'ground' && p.footprint === null));
    assert.ok(assembly.pieces.some(p => p.layer === 'canopy' && p.footprint === null));
    assert.ok(assembly.pieces.some(p => p.layer === 'solid' && p.footprint));
    assert.equal(assembly.loreStatus, 'game-original-yautja-inspired');
  }
  for (const piece of pieces) {
    const asset = metadata.assets[piece.assetId]; assert.ok(asset);
    assert.equal(piece.src, asset.src); assert.ok(fs.existsSync(path.join(process.cwd(), 'public', asset.src)));
    assert.deepEqual(piece.pivot, { x: asset.pivotX, y: asset.pivotY });
    assert.equal(piece.height, piece.width * asset.sourceHeight / asset.sourceWidth);
    assert.ok(piece.width > 0 && piece.height > 0);
    assert.ok(piece.pivot.x >= 0 && piece.pivot.x <= 1 && piece.pivot.y >= 0 && piece.pivot.y <= 1);
    assert.notEqual(piece.artisticStatus, 'validated');
  }
});

test('V241: solid footprints block point and swept movement while every actual entrance keeps its 140-unit forecourt open', () => {
  const pieces = assemblies.flatMap(a => a.pieces).filter(p => p.footprint);
  for (const piece of pieces) {
    const rect = A.landmarkPieceFootprintV241(piece), center = { x: piece.x, y: piece.y - piece.footprint.depth / 2 };
    assert.ok(A.homeworldLandmarkCollisionV241(center, 20));
    assert.ok(A.homeworldLandmarkCollisionV241({ x: rect.right + 45, y: center.y }, 20,
      { x: rect.left - 45, y: center.y }), 'a long move may not tunnel through masonry');
  }
  for (const assembly of assemblies) {
    assert.equal(A.homeworldLandmarkCollisionV241(assembly.entrance, 120), false, assembly.id);
    assert.equal(A.homeworldLandmarkCollisionV241(assembly.entrance, 20, assembly.approach), false, assembly.id + ' / full approach');
    for (let k = 0; k < 16; k++) {
      const point = { x: assembly.entrance.x + Math.cos(k * Math.PI / 8) * 100,
        y: assembly.entrance.y + Math.sin(k * Math.PI / 8) * 100 };
      assert.equal(A.homeworldLandmarkCollisionV241(point, 20, assembly.entrance), false, assembly.id);
    }
  }
  assert.equal(A.homeworldLandmarkCollisionV241({ x: NaN, y: 0 }), true);
  assert.equal(A.homeworldLandmarkCollisionV241({ x: 0, y: 0 }, -1), true);
});

test('V241: assembling the settlements never blocks a V237 road, trail, mount pass or natural corridor', () => {
  for (const route of R.roadNetworkRoutesV237()) for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1], b = route.points[i], length = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(length / 200));
    let previous = a;
    for (let n = 0; n <= steps; n++) {
      const point = { x: a.x + (b.x - a.x) * n / steps, y: a.y + (b.y - a.y) * n / steps };
      assert.equal(A.homeworldLandmarkCollisionV241(point, 24, previous), false, route.id);
      previous = point;
    }
  }
});

test('V241: all physical feet stay on safe ground, in their named region, without overlapping another solid', () => {
  const T = loader.load('app/game/systems/homeworldTerrainV231.ts');
  const pieces = assemblies.flatMap(assembly => assembly.pieces.filter(piece => piece.footprint).map(piece => ({ assembly, piece })));
  for (let i = 0; i < pieces.length; i++) {
    const { piece, assembly } = pieces[i], rect = A.landmarkPieceFootprintV241(piece);
    const center = { x: piece.x, y: piece.y - piece.footprint.depth / 2 };
    assert.equal(T.terrainCollisionV231(center, Math.hypot(piece.footprint.width / 2, piece.footprint.depth / 2) + 8), false,
      'foundations have real terrain support; procedural dressing hidden within a solid is not a doorway');
    assert.equal(R.sampleRoadTerrainV237(center).damage, 0);
    if (assembly.region) assert.equal(T.terrainRegionV231(center), assembly.region);
    for (let j = 0; j < i; j++) {
      const other = A.landmarkPieceFootprintV241(pieces[j].piece);
      assert.equal(rect.left < other.right && rect.right > other.left && rect.top < other.bottom && rect.bottom > other.top, false,
        piece.id + ' / ' + pieces[j].piece.id);
    }
  }
});

test('V241: structural pairs keep their reference alignment and raised headers independently of their collision feet', () => {
  for (const assembly of assemblies.filter(a => a.kind !== 'service')) {
    const cave = assembly.kind === 'cave', scale = assembly.kind === 'capital' ? 1.15 : 1;
    const left = assembly.pieces.find(p => p.assetId === (cave ? 'entrance-left' : 'gate-left'));
    const right = assembly.pieces.find(p => p.assetId === (cave ? 'entrance-right' : 'gate-right'));
    const header = assembly.pieces.find(p => p.assetId === (cave ? 'entrance-lintel' : 'gate-lintel'));
    assert.equal(left.groupId, right.groupId); assert.equal(header.groupId, left.groupId);
    assert.ok(Math.abs((left.x + right.x) / 2 - header.x) < 1e-8);
    assert.ok(Math.abs(header.x - assembly.entrance.x) < 1e-8, 'the painted doorway stays on its actual interaction socket');
    assert.ok(Math.abs(header.y - assembly.entrance.y + (cave ? 165 : 135) * scale) < 1e-8);
    assert.ok(Math.abs(left.y - right.y) < 1e-8);
    assert.ok(Math.abs(header.y - left.y + (cave ? 40 : 15) * scale) < 1e-8);
    assert.equal(header.footprint, null); assert.ok(header.elevationOffset > 200);
    assert.equal(left.elevationOffset, 0); assert.equal(right.elevationOffset, 0);
    assert.ok(Math.abs(right.x - left.x - (cave ? 450 : 420) * scale) < 1e-8);
  }
});

test('V241: regional arrangements use distinct props and remain immutable, bounded and deterministically repeatable', () => {
  const byRegion = region => assemblies.find(a => a.kind === 'clan-hall' && a.region === region);
  assert.ok(byRegion('glass-desert').pieces.filter(p => p.assetId === 'cistern').length >= 2);
  assert.ok(byRegion('thermal-caves').pieces.some(p => p.assetId === 'thermal-vent'));
  assert.ok(byRegion('first-city-ruins').pieces.filter(p => p.assetId === 'memory-stele').length >= 3);
  assert.equal(A.homeworldLandmarkAssembliesV241(), assemblies);
  const otherLoader = homeworldSceneSsrV78();
  const again = otherLoader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts').homeworldLandmarkAssembliesV241();
  assert.deepEqual(again, assemblies);
  assert.ok(Object.isFrozen(assemblies));
  for (const assembly of assemblies) {
    assert.ok(Object.isFrozen(assembly) && Object.isFrozen(assembly.pieces));
    assert.ok(assembly.bounds.width > 0 && assembly.bounds.height > 0);
    assert.ok(A.homeworldLandmarkAssembliesInBoundsV241({ x: assembly.anchor.x - 1, y: assembly.anchor.y - 1, width: 2, height: 2 }).includes(assembly));
    for (const piece of assembly.pieces) assert.ok(Object.isFrozen(piece) && Object.isFrozen(piece.pivot));
  }
  assert.deepEqual(A.homeworldLandmarkAssembliesInBoundsV241({ x: NaN, y: 0, width: 1, height: 1 }), []);
});
