import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)),
  contents: `export * from './clanDeck'; export * from './vivariumPlan'; export * from './ClanRooms'; export * as T from 'three'; export * from './clanRelief';
    export {hangarBlocked} from './Hangar'; export {atTrophyWall} from './exoTrophies';`},
  bundle: true, format: 'esm', platform: 'node', write: false, loader: {'.json': 'json'}});
const deck = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {clanDeck, clanRoom, clanBlocked, clanRoof, clanPlace, atClanTable, gateOpening, hangarBlocked, T} = deck;

/** Every point a hunter can reach on foot from the hangar, by steps of 40 cm. */
function reached() {
  const step = .4, seen = new Set(), queue = [[0, 18]], key = (x, z) => Math.round(x / step) + ':' + Math.round(z / step);
  let paddock = 0;
  for (seen.add(key(0, 18)); queue.length;) {
    const [x, z] = queue.pop();
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const p = [x + dx, z + dz], k = key(...p);
      if (p[1] < 17 || seen.has(k) || hangarBlocked(...p)) continue;
      if (deck.inVivarium(...p, clanDeck.body)) {
        const [u, v] = p;
        assert.ok((u >= 40 && u <= 94 && v >= 44 && v <= 96) ||
          (u >= 16.20 && u <= 40 + clanDeck.body && v >= 65.7 - clanDeck.body && v <= 69.09));
        assert.ok(!deck.vivariumObstacle(...p, clanDeck.body));
        paddock++;
      }
      seen.add(k); queue.push(p);
    }
  }
  return {at: (x, z) => seen.has(key(x, z)), size: seen.size, paddock};
}

test('from the hangar the hunter walks to every room and never leaves the hull', () => {
  const path = reached();
  for (const [x, z] of [[0, 26], [0, 43], [14, 43], [-18, 43], [-28, 43], [0, 60], [0, 90], [20, 120], [-24, 62], [-32, 62], [24, 62], [30, 62]]) assert.ok(path.at(x, z), `${x}, ${z}`);
  // The added pressure bay is only accessible after a cycle. The two
  // service wings can add at most their footprint to the original hull.
  const {service,plant}=clanDeck;
  const cells=2*Math.ceil((plant.end-service.end)/.4)*Math.ceil((service.back-service.front)/.4);
  assert.ok(path.at(deck.wingStop.x, deck.wingStop.z));
  // The former vacuum at (60, 60) is now the passage between the pens.
  assert.ok(!clanBlocked(60, 60) && path.at(60, 60));
  for (const pen of deck.paddocks) assert.ok(!path.at(pen.x, pen.z));
  assert.ok(path.paddock > 0 && path.size - path.paddock < 32000 + cells, String(path.size));
  for(let z=service.front;z<=service.back;z+=.4){
    for(const x of [-plant.end,plant.end,plant.outer])assert.ok(clanBlocked(x,z)&&!path.at(x,z));
  }
  assert.ok(!path.at(34,62));
  for (const [x, z] of [[4, 24], [-17, 47], [18, 43], [-44, 43], [4, 60], [0, 141], [60, 43], [60, 97], [95, 60], [39, 60]]) assert.ok(clanBlocked(x, z) && !path.at(x, z), `${x}, ${z}`);
});
test('pillars, table, seats and bones are solid', () => {
  for (const p of deck.clanPillars) assert.ok(clanBlocked(p.x, p.z));
  assert.ok(clanBlocked(clanDeck.bridge.table.x, clanDeck.bridge.table.z));
  for (const [x, z] of [...clanDeck.bridge.seats, ...clanDeck.hall.bones]) assert.ok(clanBlocked(x, z));
});
test('the gate opens for whoever comes close, and shuts behind', () => {
  assert.equal(gateOpening({x: 0, z: 10}), 0); assert.equal(gateOpening({x: 0, z: 20}), 1); assert.equal(gateOpening({x: 0, z: 32}), 0);
});
test('each room has a name and a ceiling; the table answers only within reach', () => {
  assert.equal(clanPlace({x: 0, z: 10}), null);
  for (const [x, z, name] of [[0, 40, clanDeck.trophies.name], [-28, 43, clanDeck.bridge.name], [0, 100, clanDeck.hall.name], [0, 60, 'Coursive']]) {
    assert.equal(clanPlace({x, z}), name); assert.ok(clanRoof(x, z) > 2.4);
  }
  assert.ok(atClanTable({x: clanDeck.bridge.table.x + 2, z: clanDeck.bridge.table.z})); assert.ok(!atClanTable({x: -24, z: 43}));
  assert.equal(clanRoom(200, 200), null); assert.ok(!deck.atTrophyWall({x: 6, z: 43}));
});
test('the rooms are finite geometry, add no light, and are not drawn from the hangar', () => {
  const rooms = new deck.ClanRooms(), camera = new T.PerspectiveCamera(60, 1.7, .1, 300);
  let triangles = 0;
  rooms.root.traverse(o => {
    assert.ok(!o.isLight);
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position; for (let i = 0; i < p.array.length; i++) if (!Number.isFinite(p.array[i])) assert.fail(o.name);
    triangles += (o.geometry.index?.count ?? p.count) / 3 * (o.count ?? 1);
  });
  assert.ok(triangles < 700000, String(triangles));
  rooms.update({x: 0, z: 5}, 1, camera, 720); assert.equal(rooms.root.visible, false);
  rooms.update({x: 0, z: 40}, 1, camera, 720); assert.equal(rooms.root.visible, true);
  rooms.dispose(); assert.equal(rooms.root.children.length, 0);
});
test('the carved wall is the same on every visit, and deep enough to read', () => {
  const a = deck.carvedPanel(), b = deck.carvedPanel(); assert.deepEqual(a, b);
  let low = 0, high = 0; for (const v of a) { assert.ok(v >= 0 && v <= 1); if (v < .2) low++; if (v > .5) high++; }
  assert.ok(low / a.length > .05 && high / a.length > .1);
});
