import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';
import { Box3, Color, DoubleSide, Raycaster, Triangle, Vector3 } from 'three';

const { outputFiles } = await build({
  stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
    export { createShip, createHunter, setShipFlying, landingConfiguration } from './app/game/spee/models';
    export { PilotSeat } from './app/game/spee/PilotSeat';
    export { RescueWinch } from './app/game/spee/RetrievalRig';
    export { WELL_Z } from './app/game/spee/planetFrame';
    export { flagshipHulls } from './app/game/systems/flagshipHulls';
    export { cannonMouths } from './app/game/spee/flagshipFlight';
  ` }, bundle: true, format: 'iife', globalName: 'ships', platform: 'node', write: false,
});
const { createShip, createHunter, setShipFlying, landingConfiguration, PilotSeat, RescueWinch, WELL_Z, flagshipHulls, cannonMouths } =
  runInThisContext(outputFiles[0].text + '\nships', { filename: 'spee-flagship-ships.js' });

// Préordre avec arité : même hiérarchie, attributs binaires (index compris), matériaux
// hors UUID aléatoires, puis trois poses successives sur le même exemplaire.
function fingerprint(ship) {
  const hash = createHash('sha256');
  const add = value => hash.update(JSON.stringify(value) + '\n');
  ship.traverse(node => {
    add([node.type, node.name, node.children.length]);
    if (!node.isMesh) return;
    const g = node.geometry;
    add([g.type, g.groups, g.drawRange]);
    for (const [key, a] of Object.entries({ index: g.index, ...g.attributes })) {
      if (!a) continue;
      add([key, a.itemSize, a.normalized, a.count, a.array.constructor.name]);
      hash.update(a.array);
    }
    const material = node.material.toJSON();
    delete material.uuid;
    add(material);
  });
  for (const h of [0, .5, 28]) {
    if (h) setShipFlying(ship, true, false, true, landingConfiguration(h), 1.25);
    ship.updateMatrixWorld(true);
    ship.traverse(node => add([node.visible, node.matrix.elements, node.matrixWorld.elements]));
  }
  return hash.digest('hex');
}

// Un passage de chaque côté de la verrière transparente, comme WebGLRenderer.
// Les pièces déployées en vol haut ont leur propre budget, plus bas.
function budget(ship, visibleOnly) {
  const extra = deployedMeshes(ship);
  let triangles = 0, calls = 0;
  ship[visibleOnly ? 'traverseVisible' : 'traverse'](node => {
    if (!node.isMesh || extra.has(node)) return;
    const { geometry: g, material: m } = node;
    assert.ok(!Array.isArray(m) && !node.isInstancedMesh);
    const passes = m.transparent && m.side === DoubleSide && !m.forceSinglePass ? 2 : 1;
    calls += passes;
    triangles += (g.index ?? g.attributes.position).count / 3 * passes;
  });
  return { triangles, calls };
}

// Calculées AVANT modification sur main 24ca69db7ef0f5746a10eb00ab4d1adc500c6d35,
// app/game/spee/models.ts (blob b848827f62f641c3f93b62dec0d5f846ac2650e3).
// Empreintes reprises quand les arêtes des blocs ont été chanfreinées (Panels.block) ; arêtes vives, elles étaient inchangées.
test('sans fiche, skiff de référence à l’identique, avec ou sans baie', () => {
  const normal = '85b30519d0cec35755835fe28e4f37e45d7bba577227c94c54ee87613f87400c';
  assert.equal(fingerprint(createShip()), normal);
  assert.equal(fingerprint(createShip(false, undefined)), normal);
  assert.equal(fingerprint(createShip(true)), 'c1a080492fd8b5c57d5520b8b2c791bad2df1239f804904bdba94c8a14357207');
});

// Lame de quille, tambour, ailes et berceau : repliés près du sol, hors gabarit en vol.
function deployedMeshes(ship) {
  return new Set(ship.getObjectByName('flight-parts')?.getObjectsByProperty('isMesh', true));
}

function meshes(ship) {
  const extra = deployedMeshes(ship);
  ship.updateMatrixWorld(true);
  const result = [];
  ship.traverseVisible(node => { if (node.isMesh && !extra.has(node)) result.push(node); });
  return result;
}

function vertices(mesh, visit) {
  const { position, color } = mesh.geometry.attributes;
  const v = new Vector3();
  for (let i = 0; i < position.count; i++) {
    visit(v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld), color, i);
  }
}

const near = (a, b, delta = 1e-5) => assert.ok(Math.abs(a - b) < delta, `${a} ≠ ${b} (±${delta})`);
const down = new Vector3(0, -1, 0), back = new Vector3(0, 0, 1);
const hulls = flagshipHulls();
const helmet = new Box3().setFromObject(createHunter(true), true).max.y;

// Tester les faces, pas seulement les sommets : une plaque peut enjamber tout le vide.
function assertVoid(surfaces, gap) {
  const face = new Triangle();
  for (const m of surfaces) {
    const g = m.geometry;
    const read = (v, i) => v.fromBufferAttribute(g.attributes.position, g.index ? g.index.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let i = 0; i < (g.index ?? g.attributes.position).count; i += 3) {
      read(face.a, i); read(face.b, i + 1); read(face.c, i + 2);
      if (gap.intersectsTriangle(face)) assert.fail(`${m.parent.name} : ${face.a.toArray()} dans le passage jusqu’à ${gap.max.y} m`);
    }
  }
}

for (const spec of hulls) {
  const { label, anchors, dimensions: { beam, length, height } } = spec;
  test(`${label} · enveloppe visible, patins et sorties moteur aux ancres`, t => {
    for (const recovery of [false, true]) {
      const ship = createShip(recovery, spec);
      const part = name => ship.getObjectByName(name);
      for (const name of ['landing-gear', 'boarding-ramp', 'pilot-cushion', 'pilot-backrest', 'aft-hatch', 'in-flight']) {
        assert.ok(part(name)?.isGroup && part(name).children.length, name);
      }
      for (const s of [-1, 1]) assert.equal(!!part('belly-door' + s), recovery);
      assert.equal(part('aft-hatch').children.length, 2);
      const rotors = part('in-flight').children;
      assert.equal(rotors.length, anchors.thrusters.length);
      assert.ok(part('landing-gear').visible);
      const contacts = [];
      for (const mesh of meshes(part('landing-gear'))) vertices(mesh, v => {
        assert.ok(v.y >= -1e-6);
        if (v.y < 1e-6) contacts.push(v.clone());
      });
      for (const pad of anchors.landingPads) {
        const foot = contacts.filter(v => Math.hypot(v.x - pad.x, v.z - pad.z) < .65);
        assert.ok(foot.length >= 4);
        const mid = new Box3().setFromPoints(foot).getCenter(new Vector3());
        near(mid.x, pad.x); near(mid.z, pad.z); near(mid.y, pad.y + height / 2);
      }
      for (const flying of [false, true]) {
        setShipFlying(ship, flying, false, true, undefined, 1.21);
        const box = new Box3();
        // Longueur coque, pas la passerelle de 3 m déployée sur le quai.
        for (const m of meshes(ship)) if (m.parent !== part('boarding-ramp')) vertices(m, v => box.expandByPoint(v));
        const size = box.getSize(new Vector3());
        if (!recovery) t.diagnostic(`${flying ? 'vol' : 'sol'} ${[size.z, size.x, size.y].map(n => n.toFixed(3)).join(' × ')} m`);
        // 3 cm pour biseaux et balises en plan ; en hauteur, 16 cm couvrent
        // aussi la garde au sol du ventre lorsque les patins sont escamotés.
        near(size.x, beam, .03); near(size.z, length, .03); near(size.y, height, .16);
        near(box.min.z, spec.silhouette.sections[0].z, .03);
        near(box.min.x + box.max.x, 0);
        assert.ok(box.min.y >= -1e-6 && box.max.y < height + .03);
        if (!flying) near(box.min.y, 0);
        // Même en comptant les pièces cachées, rien ne dépasse une fois rangé.
        else {
          ship.getObjectByName('flight-parts')?.removeFromParent();
          near(new Box3().setFromObject(ship, true).getSize(new Vector3()).z, length, .03);
        }
      }
      const ink = new Color(rotors[0].userData.thruster), tint = new Color();
      for (const [i, point] of anchors.thrusters.entries()) {
        const anchor = new Vector3(point.x, point.y + height / 2, point.z);
        const fan = rotors[i];
        near(fan.getWorldPosition(new Vector3()).distanceTo(anchor), 0);
        near(fan.rotation.z, i % 2 ? 1.21 : -1.21);
        const axis = i < 2 ? back : down;
        near(fan.getWorldDirection(new Vector3()).distanceTo(axis), 0);
        // Une couronne physique lumineuse autour de la sortie, pas un marqueur vide.
        const rim = new Set();
        for (const m of meshes(ship)) if (m.material.isMeshBasicMaterial) vertices(m, (v, attr, j) => {
          v.sub(anchor);
          if (tint.fromBufferAttribute(attr, j).getHex() !== ink.getHex() || Math.abs(v.dot(axis)) > .035) return;
          const radial = i < 2 ? v.y : v.z;
          if (v.length() < 1.7 && Math.abs(v.x) > .12 && Math.abs(radial) > .12) rim.add(`${Math.sign(v.x)},${Math.sign(radial)}`);
        });
        assert.equal(rim.size, 4, `lèvre ${i}`);
      }
    }
  });

  test(`${label} · les sections bornent aussi les appendices et leurs carénages`, t => {
    const ship = createShip(true, spec), sections = spec.silhouette.sections;
    const worst = [0, 0, 0], points = [];
    for (const h of [0, .12, .5, 11, 16, 21, 26]) {
      setShipFlying(ship, h > 0, false, true, landingConfiguration(h), .31);
      for (const m of meshes(ship)) {
        // Le train rejoint le quai et la rampe sort du gabarit.
        if (['boarding-ramp', 'landing-gear'].includes(m.parent.name)) continue;
        vertices(m, v => {
          let i = 1;
          while (i < sections.length - 1 && sections[i].z < v.z) i++;
          const a = sections[i - 1], b = sections[i];
          const t = (v.z - a.z) / (b.z - a.z);
          const at = key => a[key] * (1 - t) + b[key] * t;
          const errors = [Math.abs(v.x) - at('halfWidth'), v.y - height / 2 - at('top'), at('bottom') - v.y + height / 2];
          errors.forEach((d, j) => {
            if (d > worst[j]) {
              worst[j] = d;
              points[j] = [m.parent.name, ...v.toArray().map(n => n.toFixed(3))];
            }
          });
        });
      }
    }
    t.diagnostic(`dépassements latéral / haut / bas ${worst.map(d => d.toFixed(3))} m`);
    assert.ok(worst.every(d => d < .03), points.join(' / '));
  });

  test(`${label} · rampe, sas, siège et puits praticables`, () => {
    const ship = createShip(true, spec), seat = new PilotSeat(ship);
    const ramp = ship.getObjectByName('boarding-ramp'), hatch = ship.getObjectByName('aft-hatch');
    const fans = ship.getObjectByName('in-flight');
    const ray = new Raycaster();
    function solid() {
      const surfaces = meshes(ship).filter(m => !m.material.transparent);
      for (const m of surfaces) m.material.side = DoubleSide;
      return surfaces;
    }
    const aft = () => ray.intersectObjects(solid(), false).length;
    setShipFlying(ship, true);
    assert.ok(fans.visible && hatch.visible && !ramp.visible && !ship.getObjectByName('landing-gear').visible);
    ray.set(new Vector3(.2, 1.58, 1), back);
    assert.ok(aft());
    setShipFlying(ship, true, true, false);
    assert.ok(!fans.visible && !hatch.visible);
    assert.equal(aft(), 0);
    setShipFlying(ship, true, false, true, { gear: 1, ramp: .8, door: .5 });
    assert.ok(ramp.visible && ramp.rotation.x < 0 && hatch.visible);
    near(hatch.children[0].position.x, -1.207 / 2);
    near(hatch.children[1].position.x, 1.207 / 2);
    setShipFlying(ship, false);
    assert.ok(!fans.visible && !hatch.visible && ramp.visible);
    near(ramp.localToWorld(new Vector3()).distanceTo(new Vector3(0, 1, 4)), 0);
    near(ramp.localToWorld(new Vector3(0, -1, 3)).distanceTo(new Vector3(0, 0, 7)), 0);
    if (spec.silhouette.features.includes('rotating-side-thrusters')) {
      for (const pod of ship.getObjectByName('vector-mounts').children) near(pod.rotation.x, Math.PI / 2);
    }
    // La pose de repos ne doit pas ressembler à une benne ouverte. Le toit
    // couvre l'allée, y compris au-dessus de la rampe de Wolf. Il ne libère
    // le casque qu'à l'approche du pilote, puis revient à sa place.
    const covered = () => {
      const skin = solid();
      for (const z of [.875, 1.82, Math.min(4, anchors.aftHatch.z) - .34]) for (const x of [-.24, .24]) {
        ray.set(new Vector3(x, height + 1, z), down);
        assert.ok(ray.intersectObjects(skin, false)[0]?.point.y > .66 * height, `toit en ${x}, ${z}`);
      }
    };
    covered();
    seat.update(true, false, 1, 0, 0, 0);
    assertVoid(meshes(ship), new Box3(new Vector3(-.83, 1.04, .64), new Vector3(.83, 1.021 + helmet, 4)));
    seat.update(false, false, 1, 0, 0, 0, 0, 0);
    assert.ok(ship.getObjectByName('pilot-backrest').scale.y < .14);
    assert.ok(ship.getObjectByName('pilot-cushion').scale.y < .04);
    const parts = solid();
    // Largeur de hangarBlocked et hauteur réelle de la combinaison sur le pont.
    assertVoid(meshes(ship), new Box3(new Vector3(-.83, 1.04, .64), new Vector3(.83, 1.021 + helmet, 4)));
    for (const x of [-.81, 0, .81]) {
      for (const y of [1.045, 1.65, 2.12, 2.86, 3.065]) {
        ray.set(new Vector3(x, y, .64), back);
        assert.equal(ray.intersectObjects(parts, false).length, 0, `passage à x=${x}, y=${y}`);
      }
      for (let z = .68; z < 7; z += .13) {
        const floor = Math.min(1, (7 - z) / 3);
        ray.set(new Vector3(x, floor + .1, z), down);
        const hit = ray.intersectObjects(parts, false)[0];
        assert.ok(hit, `plancher à x=${x}, z=${z}`);
        near(hit.point.y, floor, .03);
      }
    }
    seat.update(true, true, 1, 0, 0, 0);
    covered();
    for (const x of [-.16, 0, .16]) {
      ray.set(new Vector3(0, 2.67, 0), new Vector3(x, 0, -1).normalize());
      assert.equal(aft(), 0, 'ligne de visée');
    }
    const winch = new RescueWinch(ship);
    for (const lift of [0, 13, 0]) {
      winch.update({ onFoot: true, recall: { lift, cable: 0, seat: 0 } }, ship, ship);
      for (const x of [-.61, 0, .61]) for (const z of [-.79, 0, .79]) {
        ray.set(new Vector3(x, 1.08, WELL_Z + z), down);
        ray.far = 1.1;
        assert.equal(aft() > 0, lift === 0, 'ouverture ventrale');
      }
    }
  });
}

test('une section et une palette modifiées en mémoire changent les sommets, à identifiant constant', () => {
  const sample = structuredClone(hulls.find(s => s.silhouette.features.includes('open-u')));
  const station = sample.silhouette.sections[1];
  station.halfWidth -= .35;
  sample.palette.plate = '#135ace';
  sample.palette.glow = '#b63d8a';
  const paint = new Set(), color = new Color();
  let width = 0;
  for (const mesh of meshes(createShip(false, sample))) vertices(mesh, (v, attr, i) => {
    if (Math.abs(v.z - station.z) < 1e-5) width = Math.max(width, v.x);
    if (attr) paint.add(color.fromBufferAttribute(attr, i).getHex());
  });
  near(width, station.halfWidth);
  for (const value of Object.values(sample.palette)) assert.ok(paint.has(new Color(value).getHex()), value);
});

test('les pièces de vol restent dans le gabarit au sol et ne sortent qu’une fois les patins rentrés', t => {
  for (const spec of hulls) {
    const ship = createShip(false, spec), root = ship.getObjectByName('flight-parts'), { height, beam } = spec.dimensions;
    const film = { 'classic-predator-spaceship': ['keel-blade'], 'feral-spaceship': ['crown-drum', 'horned-wings', 'square-burners', 'lower-cradle'] }[spec.id];
    assert.deepEqual(root?.children.map(n => n.name), film);
    if (!root) continue;
    const box = () => { ship.updateMatrixWorld(true); return new Box3().setFromObject(root, true); };
    setShipFlying(ship, false);
    assert.equal(root.visible, false);
    const shut = box();
    assert.ok(shut.min.y > 0 && shut.max.y < height && shut.max.x < beam / 2, spec.label);
    setShipFlying(ship, true, false, true, landingConfiguration(7), 0);
    assert.equal(root.visible, false, 'patins sortis');
    setShipFlying(ship, true);
    const open = box();
    assert.ok(root.visible && open.min.y < -.4 && open.max.y - open.min.y > shut.max.y - shut.min.y + 1.4);
    const set = deployedMeshes(ship);
    let triangles = 0;
    for (const m of set) triangles += (m.geometry.index ?? m.geometry.attributes.position).count / 3;
    t.diagnostic(`${spec.label} ${triangles} triangles, ${set.size} appels`);
    assert.ok(triangles < 6000 && set.size <= 8);
  }
});

test('deux canons à plasma par coque, bouches dans le gabarit et ouvertes vers l’avant', () => {
  for (const spec of hulls) {
    const ship = createShip(false, spec), [x, y, z] = cannonMouths[spec.id];
    setShipFlying(ship, true);
    const skin = meshes(ship);
    for (const m of skin) m.material.side = DoubleSide;
    for (const s of [-1, 1]) {
      const ahead = new Raycaster(new Vector3(s * x, y, z - .02), new Vector3(0, 0, -1));
      assert.equal(ahead.intersectObjects(skin, false).length, 0, spec.label + ' : tir masqué');
      const core = new Raycaster(new Vector3(s * x + .011, y + .017, z - .02), back).intersectObjects(skin, false)[0];
      assert.ok(core.distance < .1 && core.object.material.isMeshBasicMaterial, spec.label + ' : bouche');
    }
  }
});

test('Kwei · aucun triangle, même caché, dans le U en avant de la baie', () => {
  const spec = hulls.find(s => s.silhouette.features.includes('open-u'));
  const gap = new Box3(new Vector3(-1.48, -1, -10), new Vector3(1.48, 6, spec.anchors.cockpitViewport.z - .001));
  for (const flying of [false, true]) {
    const ship = createShip(true, spec);
    setShipFlying(ship, flying);
    ship.updateMatrixWorld(true);
    assertVoid(ship.getObjectsByProperty('isMesh', true), gap);
    for (const s of [-1, 1]) {
      const ray = new Raycaster(new Vector3(4.5 * s, 6, -7.64), down);
      assert.ok(ray.intersectObjects(meshes(ship), false).length, 'pointe avant');
    }
  }
});

test('les creux et les volumes caractéristiques sont dans la géométrie', () => {
  for (const spec of hulls) {
    const ship = createShip(false, spec);
    setShipFlying(ship, true);
    const skin = meshes(ship);
    for (const m of skin) m.material.side = DoubleSide;
    const fromAbove = (x, z) => new Raycaster(new Vector3(x, 8, z), down).intersectObjects(skin, false);
    const features = spec.silhouette.features;
    const glass = ship.getObjectByName('cockpit-viewport');
    assert.ok(glass.isMesh && glass.material.transparent);
    assert.ok(new Box3().setFromObject(glass, true).getSize(new Vector3()).z < 1.1);
    for (const s of [-1, 1]) {
      if (features.includes('downturned-blade-wings')) {
        assert.ok(fromAbove(2.62 * s, 1.82)[0]?.point.y < 1.65, 'aile tombante');
        assert.ok(fromAbove(3.29 * s, 2.57).length, 'retour de la faux');
        assert.equal(fromAbove(2.62 * s, 2.57).length, 0, 'échancrure');
      } else if (features.includes('curved-nose-petals')) {
        assert.ok(fromAbove(.95 * s, -3.43).length, 'mandibule');
        assert.equal(fromAbove(.53 * s, -3.43).length, 0, 'griffe détachée du rostre');
        assert.ok(fromAbove(1.93 * s, .48).length, 'aile-lame');
      } else if (features.includes('rotating-side-thrusters')) {
        const pod = new Box3().setFromObject(ship.getObjectByName('vector-nozzle' + s), true);
        assert.ok(Math.min(...pod.getSize(new Vector3()).toArray()) > 2, 'volume de la nacelle');
        assert.equal(fromAbove(3.13 * s, 1.64).length, 0, 'corps plus étroit que les nacelles');
      } else if (features.includes('open-u')) {
        const arm = fromAbove(4.5 * s, -3.17);
        assert.ok(arm[0].point.y - arm.at(-1).point.y > 1.55, 'branche blindée');
      }
    }
  }
});

test('quatre silhouettes en plan distinctes même après normalisation du gabarit', t => {
  const masks = hulls.map(spec => {
    const ship = createShip(false, spec);
    setShipFlying(ship, true);
    const skin = meshes(ship), { length, beam } = spec.dimensions;
    const mask = [], ray = new Raycaster();
    for (let row = 0; row < 32; row++) for (let col = 0; col < 18; col++) {
      const z = spec.silhouette.sections[0].z + length * (row + .5) / 32;
      ray.set(new Vector3(beam * (col + .5) / 36, 8, z), down);
      mask.push(ray.intersectObjects(skin, false).length > 0);
    }
    return mask;
  });
  for (const [i, a] of masks.entries()) for (let j = 0; j < i; j++) {
    const diff = a.filter((v, k) => v !== masks[j][k]).length / a.length;
    t.diagnostic(`${i}/${j} · ${(100 * diff).toFixed(1)} % de pixels différents`);
    assert.ok(diff > .07);
  }
});

test('budget skiff : ≤ 2,5 × les triangles et 1,5 × les appels, tous les joints et chaque pose visible', t => {
  function counts(ship) {
    const total = budget(ship, false), landed = budget(ship, true);
    setShipFlying(ship, true);
    const flight = budget(ship, true);
    setShipFlying(ship, true, true, false);
    const open = budget(ship, true);
    setShipFlying(ship, true, false, true, landingConfiguration(.5), .8);
    const moving = budget(ship, true);
    return [total, landed, flight, open, moving];
  }
  for (const recovery of [false, true]) {
    const skiff = counts(createShip(recovery));
    for (const spec of [undefined, ...hulls]) {
      const stats = counts(createShip(recovery, spec));
      t.diagnostic(`${spec?.label ?? 'Skiff'} ${recovery ? 'avec' : 'sans'} baie · total, sol, vol, sas ouvert sans poussée, transition : ` +
        stats.map(m => `${m.triangles} tri / ${m.calls} appels`).join(' ; '));
      for (const [i, values] of stats.entries()) {
        assert.ok(values.triangles <= 2.5 * skiff[i].triangles, 'triangles');
        assert.ok(values.calls <= 1.5 * skiff[i].calls, 'appels');
      }
    }
  }
});
