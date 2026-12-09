import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const source = homeworldSceneSsrV78();
const api = source.load('app/game/systems/reserveHuntWorldsV2.ts');
const worlds = api.RESERVE_HUNT_WORLDS_V2;
const metrics = api.RESERVE_TERRAIN_METRICS_V2;
const sq = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const sceneFor = (world, id) => world.scenes.find(scene => scene.id === id);

/** Independent flood fill on the physical floor, with the actor envelope.
 * It verifies usable space inside scenes, beyond abstract graph connectivity. */
function floorReachable(scene, start, radius) {
  const step = 20;
  const cols = Math.floor((scene.width - radius * 2) / step) + 1;
  const rows = Math.floor((scene.height - radius * 2) / step) + 1;
  const point = index => ({ x: radius + (index % cols) * step, y: radius + Math.floor(index / cols) * step });
  const clear = point => api.reserveScenePointClearV2(scene, point, radius);
  const visible = (from, to) => {
    const count = Math.ceil(sq(from, to) / 8);
    for (let n = 0; n <= count; n += 1) {
      const mix = count ? n / count : 0;
      if (!clear({ x: from.x + (to.x - from.x) * mix, y: from.y + (to.y - from.y) * mix })) return false;
    }
    return true;
  };
  const nearby = value => {
    const cx = Math.round((value.x - radius) / step), cy = Math.round((value.y - radius) / step), candidates = [];
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      const x = cx + dx, y = cy + dy;
      if (x >= 0 && x < cols && y >= 0 && y < rows && visible(value, point(y * cols + x))) candidates.push(y * cols + x);
    }
    return candidates;
  };
  const queue = nearby(start), seen = new Set(queue);
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const id = queue[cursor], x = id % cols, y = Math.floor(id / cols);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nx = x + dx, ny = y + dy, next = ny * cols + nx;
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || seen.has(next)) continue;
      if (clear(point(next))) { seen.add(next); queue.push(next); }
    }
  }
  return value => nearby(value).some(index => seen.has(index));
}
function mainRoute(world) {
  const queue = [[world.entrySceneId]], seen = new Set([world.entrySceneId]);
  for (const path of queue) {
    const last = path.at(-1);
    if (last === world.escape.sceneId) return path;
    for (const portal of sceneFor(world, last).portals) {
      if (portal.route !== 'main' || seen.has(portal.targetSceneId)) continue;
      seen.add(portal.targetSceneId); queue.push([...path, portal.targetSceneId]);
    }
  }
  return null;
}

for (const world of worlds) {
  test(`${world.name} : sept secteurs avec rythme, points physiques et identités stables`, () => {
    assert.equal(world.scenes.length, 7);
    assert.equal(world.scenes.filter(scene => scene.mode === 'isometric').length, 3);
    assert.equal(world.scenes.filter(scene => scene.mode === 'side').length, 2);
    assert.equal(world.scenes.filter(scene => scene.mode === 'belt').length, 2);
    assert.equal(world.scenes.filter(scene => scene.role === 'deep').length, 1);
    assert.equal(sceneFor(world, world.entrySceneId).role, 'landing');
    assert.equal(world.extraction.sceneId, world.entrySceneId);
    assert.equal(sceneFor(world, world.escape.sceneId).role, 'deep');
    assert.deepEqual(world.dropZones.map(drop => drop.id), ['near', 'center', 'far']);
    assert.equal(new Set(world.dropZones.map(drop => drop.sceneId)).size, 3);
    const route = mainRoute(world);
    assert(route, 'une route principale rejoint le fond de réserve');
    assert.deepEqual(route.map(id => sceneFor(world, id).mode), ['isometric', 'side', 'belt', 'isometric', 'side', 'belt', 'isometric']);
    assert(sceneFor(world, route[3]).intensity < sceneFor(world, route[2]).intensity, 'pause spatiale entre deux séquences tendues');
    for (const location of [world.extraction, world.escape, ...world.dropZones]) {
      const scene = sceneFor(world, location.sceneId);
      assert(scene, `${location.sceneId} existe`);
      assert(api.reserveScenePointClearV2(scene, location, metrics.mountRadius), `point libre : ${location.sceneId}`);
      assert(!scene.hazards.some(rect => api.reservePointInRectV2(location, rect, 40)), 'aucune dépose dans un danger');
      assert(scene.portals.every(portal => sq(portal, location) > 160), 'dépose/objectif distinct d’une entrée de scène');
    }
    assert(sceneFor(world, world.escape.sceneId).portals.every(portal => sq(portal, world.escape) > 250), 'la fuite ne se déclenche pas sur le seuil d’arrivée');
  });

  test(`${world.name} : sorties réciproques, boucles et contournements montables`, () => {
    let links = 0;
    for (const scene of world.scenes) {
      assert(api.reserveSceneRouteV2(world, world.entrySceneId, scene.id), `accès à pied ${scene.id}`);
      assert(api.reserveSceneRouteV2(world, scene.id, world.entrySceneId), `retour ${scene.id}`);
      assert(scene.portals.length >= 2, 'aucun secteur ne piège le joueur dans un cul-de-sac');
      for (const portal of scene.portals) {
        links += 1;
        const target = sceneFor(world, portal.targetSceneId);
        assert(target, `destination ${portal.targetSceneId}`);
        const reciprocal = target.portals.find(other => other.id === portal.targetPortalId);
        assert(reciprocal, `sortie réciproque ${portal.id}`);
        assert.equal(reciprocal.targetSceneId, scene.id);
        assert.equal(reciprocal.targetPortalId, portal.id);
        assert.equal(reciprocal.clearance, portal.clearance);
        assert.equal(reciprocal.route, portal.route);
        assert.equal(portal.label, target.name);
        const radius = portal.clearance === 'wide' ? metrics.mountRadius : metrics.actorRadius;
        assert(api.reserveScenePointClearV2(scene, portal, radius), `seuil dégagé ${portal.id}`);
        assert(api.reserveScenePointClearV2(scene, portal.spawn, radius), `arrivée dégagée ${portal.id}`);
        assert(sq(portal, portal.spawn) > portal.radius, 'arrivée hors déclencheur du retour');
        assert(sq(portal, portal.spawn) < 165, 'arrivée toujours près de la porte physique');
      }
      if (scene.mode === 'side') {
        assert.equal(scene.portals.length, 2);
        assert(scene.portals.every(portal => portal.clearance === 'footOnly'));
        const [start, end] = scene.portals.map(portal => portal.targetSceneId);
        assert(api.reserveSceneRouteV2(world, start, end, true), `voie large contournant ${scene.name}`);
      } else {
        assert(api.reserveSceneRouteV2(world, world.entrySceneId, scene.id, true), `accès montable ${scene.id}`);
        assert(api.reserveSceneRouteV2(world, scene.id, world.entrySceneId, true), `retour montable ${scene.id}`);
      }
    }
    assert(links / 2 >= world.scenes.length + 2, 'plusieurs boucles réelles dans le graphe');
    for (const drop of world.dropZones) assert(api.reserveSceneRouteV2(world, world.entrySceneId, drop.sceneId, true));
  });

  test(`${world.name} : volumes bornés et approches praticables pour chaque gabarit`, () => {
    for (const scene of world.scenes) {
      assert.equal(scene.worldId, world.id);
      assert(scene.width > 700 && scene.height >= 240);
      assert(scene.props.length >= 6, 'composition de décor spécifique au secteur');
      assert.equal(new Set(scene.portals.map(portal => portal.id)).size, scene.portals.length);
      for (const list of [scene.obstacles, scene.surfaces, scene.hazards]) for (const rect of list) {
        assert(rect.width > 0 && rect.height > 0, `dimensions de ${rect.id}`);
        assert(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= scene.width && rect.y + rect.height <= scene.height, `${scene.id}/${rect.id} dans le sol`);
      }
      for (const radius of scene.mode === 'side' ? [metrics.actorRadius] : [metrics.actorRadius, metrics.mountRadius]) {
        assert(api.reserveScenePointClearV2(scene, scene.spawn, radius), `spawn libre ${scene.id}`);
        const reachable = floorReachable(scene, scene.spawn, radius);
        const points = [
          ...scene.portals.filter(portal => radius !== metrics.mountRadius || portal.clearance === 'wide').flatMap(portal => [portal, portal.spawn]),
          ...[world.extraction, world.escape, ...world.dropZones].filter(point => point.sceneId === scene.id),
        ];
        for (const point of points) assert(reachable(point), `approche réellement ouverte ${scene.id} (${point.x},${point.y}) rayon ${radius}`);
      }
    }
  });
}

test('la topologie et la géométrie des quatre réserves ne sont pas des recolorations', () => {
  assert.deepEqual(worlds.map(world => world.id), ['vharuun', 'avar-kesh', 'khar-duun', 'iskhel']);
  assert.equal(new Set(worlds.flatMap(world => world.scenes.map(scene => scene.id))).size, 28);
  const geometry = worlds.map(world => JSON.stringify(world.scenes.map(scene => ({
    mode: scene.mode, width: scene.width, height: scene.height,
    boxes: scene.obstacles.map(({ x, y, width, height }) => [x, y, width, height]),
    platforms: scene.platforms.map(({ x, width, z }) => [x, width, z]),
    portalPositions: scene.portals.map(({ x, y }) => [x, y]),
  }))));
  assert.equal(new Set(geometry).size, 4);
  const topologies = worlds.map(world => world.scenes.map(scene => scene.portals.map(portal => world.scenes.findIndex(candidate => candidate.id === portal.targetSceneId)).sort().join(',')).join('|'));
  assert.equal(new Set(topologies).size, 4);
  assert.equal(api.reserveHuntWorldV2('unknown'), undefined);
  assert.equal(api.reserveHuntSceneV2(worlds[0].id, 'iskhel-lake'), undefined);
  assert.equal(api.reserveSceneRouteV2(worlds[0], 'unknown', worlds[0].entrySceneId), null);
});

test('les projections partagent les mêmes pieds au sol et séparent réellement leurs axes', () => {
  const modes = new Map(worlds[0].scenes.map(scene => [scene.mode, scene]));
  for (const [mode, scene] of modes) {
    const base = api.reserveSceneProjectV2(scene, { x: 220, y: 160 });
    const raised = api.reserveSceneProjectV2(scene, { x: 220, y: 160 }, 85);
    assert.equal(raised.x, base.x);
    assert.equal(raised.y, base.y - 85);
    assert.equal(raised.depth, base.depth, 'l’altitude ne réordonne pas les pieds au sol');
    const dx = api.reserveSceneProjectV2(scene, { x: 320, y: 160 });
    const dy = api.reserveSceneProjectV2(scene, { x: 220, y: 260 });
    if (mode === 'isometric') {
      assert(dx.x > base.x && dx.y > base.y);
      assert(dy.x < base.x && dy.y > base.y);
    } else if (mode === 'belt') {
      assert.equal(dx.y, base.y);
      assert.equal(dy.x, base.x);
      assert(dy.y > base.y && dy.depth > base.depth);
    } else {
      assert.equal(dy.x, base.x); assert.equal(dy.y, base.y);
      assert.equal(base.y, metrics.sideFloorScreenY);
    }
  }
  for (const scene of worlds.flatMap(world => world.scenes)) {
    const bounds = api.reserveSceneBoundsV2(scene);
    for (const point of [{ x: 0, y: 0 }, { x: scene.width, y: 0 }, { x: 0, y: scene.height }, { x: scene.width, y: scene.height }]) {
      const projected = api.reserveSceneProjectV2(scene, point);
      assert(projected.x >= 0 && projected.x <= bounds.width && projected.y >= 0 && projected.y <= bounds.height);
    }
  }
});

test('trous, paliers et ancrages d’art correspondent aux métriques du contrôleur', () => {
  const physics = source.load('app/game/systems/reserveHuntSimulationV2.ts').RESERVE_HYBRID_PHYSICS_V2;
  const apex = physics.jumpVelocity ** 2 / (2 * physics.gravity);
  const sameHeightReach = physics.walkSpeed * 2 * physics.jumpVelocity / physics.gravity;
  assert(metrics.safeJumpGap < sameHeightReach * .7, 'marge sur le saut depuis le sol');
  assert(metrics.stepHeight < apex * .7, 'paliers confortables');
  for (const scene of worlds.flatMap(world => world.scenes)) {
    if (scene.mode !== 'side') { assert.equal(scene.platforms.length, 0); assert.equal(scene.gaps.length, 0); continue; }
    assert.equal(scene.spawn.y, metrics.sideLaneY);
    assert(scene.gaps.length >= 1 && scene.platforms.length >= 4);
    for (const gap of scene.gaps) {
      assert(gap.width <= metrics.safeJumpGap && gap.width >= 80);
      assert(gap.x > 200 && gap.x + gap.width < scene.width - 200, 'prise d’élan et sortie stables');
      assert(!scene.portals.some(portal => portal.spawn.x > gap.x - 34 && portal.spawn.x < gap.x + gap.width + 34));
    }
    for (let i = 0; i < scene.platforms.length; i += 1) {
      const platform = scene.platforms[i], previous = scene.platforms[i - 1];
      assert(platform.oneWay);
      assert(platform.x > 0 && platform.x + platform.width < scene.width);
      assert(platform.width >= 160);
      const deltaHeight = platform.z - (previous?.z ?? 0);
      assert(deltaHeight <= metrics.stepHeight);
      if (previous && deltaHeight >= 0) {
        const flight = (physics.jumpVelocity + Math.sqrt(physics.jumpVelocity ** 2 - 2 * physics.gravity * deltaHeight)) / physics.gravity;
        const reach = physics.walkSpeed * flight;
        assert(platform.x - previous.x - previous.width < reach * .8, 'réception haute possible sans saut au pixel');
      }
      const prop = scene.props.find(prop => prop.id === platform.id);
      assert(prop, 'art natif attaché à chaque surface');
      assert.equal(prop.width, platform.width);
      assert.equal(prop.x, platform.x + platform.width / 2);
      assert.equal(prop.z + prop.height, platform.z, 'bord haut de l’art aligné au collider');
    }
  }
});

test('les chemins de décor sont des ressources natives suivies dans le dépôt', () => {
  const arts = [...new Set(worlds.flatMap(world => world.scenes.flatMap(scene => [scene.background, ...scene.props.map(prop => prop.art)])))];
  const tracked = new Set(execFileSync('git', ['ls-files', '--', ...arts.map(art => `public${art}`)], { encoding: 'utf8' }).trim().split('\n'));
  assert(arts.length >= 40);
  for (const art of arts) {
    assert(art.startsWith('/game/'));
    assert(tracked.has(`public${art}`), `ressource native ${art}`);
  }
});

test('la navigation réelle rejoint chaque entrée physique avec une enveloppe libre', () => {
  const navigate = source.load('app/game/systems/reserveHuntSimulationV2.ts').reserveHybridPathV2;
  for (const world of worlds) for (const scene of world.scenes) {
    for (const radius of scene.mode === 'side' ? [metrics.actorRadius] : [metrics.actorRadius, metrics.mountRadius]) {
      const portals = scene.portals.filter(portal => radius !== metrics.mountRadius || portal.clearance === 'wide');
      const starts = [scene.spawn, ...portals.map(portal => portal.spawn)];
      const destinations = [...portals, ...[world.extraction, world.escape, ...world.dropZones].filter(point => point.sceneId === scene.id)];
      for (const start of starts) for (const destination of destinations) {
        const route = navigate(scene, start, destination, radius);
        assert(route.length > 0, `navigation ${scene.id} de ${start.x},${start.y} à ${destination.x},${destination.y} rayon ${radius}`);
        assert(sq(route.at(-1), destination) < .01, 'le chemin atteint le point demandé');
        let before = start;
        for (const point of route) {
          const count = Math.ceil(sq(before, point) / 8);
          for (let n = 0; n <= count; n += 1) {
            const mix = count ? n / count : 0;
            const sample = { x: before.x + (point.x - before.x) * mix, y: before.y + (point.y - before.y) * mix };
            assert(api.reserveScenePointClearV2(scene, sample, radius), `enveloppe libre sur le chemin ${scene.id}`);
          }
          before = point;
        }
      }
    }
  }
});
