// ISLES-VERTICALITE : perchoirs réels par type de lieu, prises du chasseur, regard vers le haut ; jamais chez les enfants.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesArchipelagoGenV1";
export * from "./app/game/isles/islesPropsV1";
export * from "./app/game/isles/islesMapV1";
export * from "./app/game/isles/islesMovementV1";
export * from "./app/game/isles/islesLieuxMobilierV1";
export * from "./app/game/isles/islesVerticaliteV1";
export {ISLES_FEATURE_RADIUS_V1} from "./app/game/isles/islesArchipelagoFeaturesV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const A = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = async name => JSON.parse(await readFile('app/game/data/' + name + '.json', 'utf8'));
const data = await json('islesVerticaliteV1'), lieux = await json('islesLieuxMobilierV1'), base = await json('islesLivingWorldV1');
const source = await json('islesArchipelagoV1'), tuning = await json('islesTuningV1');
const living = {...A.islesLieuxLivingV1(base, lieux), verticalite: data};
const world = A.createArchipelagoWorldV1(source, 900, living);
const {map} = world, movement = tuning.movement, cloak = tuning.cloak;
const propAt = (tx, tz) => map.sample(tx, tz).prop, heightAt = (tx, tz) => A.heightAtV1(map, tx, tz);

/** Every perch anchor within `half` tiles of a site, found through the generated tiles. */
function perchesAround(site, half) {
  const [cx, cz] = A.tileAtV1(map, site.x, site.z), found = [];
  const props = new Set(Object.values(data.structures).map(spec => spec.prop));
  for (let tz = cz - half; tz <= cz + half; tz++) for (let tx = cx - half; tx <= cx + half; tx++) {
    const t = world.tileAt(tx, tz);
    if (props.has(t.prop)) found.push({tx, tz, tile: t, id: Object.entries(data.structures).find(([, spec]) => spec.prop === t.prop)[0]});
  }
  return found;
}
const sitesOf = stamp => world.sites.filter(site => site.stamp === stamp);

test('données : hauteurs réelles, lieux cohérents, aucun lieu d’enfants, objets stockés et dessinés', () => {
  const banned = new Set(data.interdits.stamps);
  for (const kid of ['school', 'park', 'beach', 'waterpark', 'zoo', 'fair']) assert.ok(banned.has(kid), kid + ' interdit');
  for (const [id, spec] of Object.entries(data.structures)) {
    assert.ok(spec.reel.why && spec.hauteur >= spec.reel.min && spec.hauteur <= spec.reel.max, id + ' : hauteur hors du réel');
    for (const stamp of spec.stamps) assert.ok(!banned.has(stamp), id + ' dans un lieu interdit : ' + stamp);
    assert.ok(A.ISLES_VERTICALITE_PROP_KINDS_V1.includes(spec.prop), id + ' : objet non stocké');
    assert.ok(A.islesPropIndexV1(spec.prop) > 0 && A.islesPropIndexV1(spec.prop) < 256);
    // Le dessin tient sur la colonne : le haut du dessin (garde-corps, cabine) ne dépasse pas de plus de 2,5 m le sommet où l’on se tient.
    const top = Math.max(...spec.parts.map(part => (part.at?.[1] ?? 0) + part.size[1]));
    assert.ok(top >= spec.hauteur - 0.01 && top <= spec.hauteur + (spec.dessinAuDessus?.metres ?? 2.5), id + ' : dessin ' + top + ' pour ' + spec.hauteur + ' m');
    assert.ok(!spec.sols.some(kind => ['building', 'wall', 'roof', 'pillar', 'water', 'ford', 'crate'].includes(kind)), id);
  }
  // Les anciens index ne bougent pas.
  assert.equal(A.islesPropIndexV1('school-desk'), A.ISLES_PROP_KINDS_V1.length + 1);
  assert.equal(A.islesPropIndexV1('manhole'), A.ISLES_PROP_KINDS_V1.length + A.ISLES_INTERIOR_PROP_KINDS_V1.length + 1);
  const shapes = A.islesVerticalitePropShapesV1(data);
  assert.deepEqual(shapes[data.marqueur].parts, []);
});

test('monde généré : chaque type de perchoir existe, entier, sur un sol libre, à sa hauteur, avec un accès', () => {
  const plan = {'chateau-eau': ['farm', 'ranch', 'town', 'village'], grue: ['construction', 'port'], mirador: ['lodge', 'camp', 'sawmill'], panneau: ['mall', 'parking', 'industrial']};
  const counts = {};
  for (const [id, stamps] of Object.entries(plan)) for (const stamp of stamps) for (const site of sitesOf(stamp)) {
    for (const perch of perchesAround(site, 160)) {
      if (perch.id !== id) continue;
      counts[id] = (counts[id] ?? 0) + 1;
      const spec = data.structures[id], r = spec.rayonTuiles, t = perch.tile;
      assert.equal(t.kind, 'crate');
      assert.ok(Math.abs(t.height - t.base - spec.hauteur) < 1e-6, id + ' hauteur');
      for (let dz = -r - 1; dz <= r + 1; dz++) for (let dx = -r - 1; dx <= r + 1; dx++) {
        const n = world.tileAt(perch.tx + dx, perch.tz + dz), inside = Math.abs(dx) <= r && Math.abs(dz) <= r;
        if (inside) { assert.equal(n.kind, 'crate'); assert.equal(n.height, t.height); if (dx || dz) assert.equal(n.prop, data.marqueur); }
        // L’anneau autour est un sol libre au même niveau : on arrive au pied et on en repart.
        else { assert.ok(n.height === n.base && n.kind !== 'crate' && Math.abs(n.base - t.base) < 0.01, id + ' anneau ' + n.kind); assert.ok(!(n.mark === 3 || n.mark === 4), id + ' sur une chaussée'); }
      }
    }
  }
  console.log('# perchoirs trouvés', JSON.stringify(counts));
  for (const id of Object.keys(plan)) assert.ok(counts[id] > 0, id + ' absent du monde');
});

test('aucun perchoir dans un lieu d’enfants ni dans un lieu interdit', () => {
  for (const stamp of data.interdits.stamps) for (const site of sitesOf(stamp)) {
    const [cx, cz] = A.tileAtV1(map, site.x, site.z), r = Math.min(A.ISLES_FEATURE_RADIUS_V1[stamp] ?? 150, 150);
    for (let tz = cz - r; tz <= cz + r; tz += 1) for (let tx = cx - r; tx <= cx + r; tx += 1) {
      if (Math.hypot(tx - cx, tz - cz) > r * 0.8) continue;
      const prop = world.tileAt(tx, tz).prop;
      assert.ok(!A.ISLES_VERTICALITE_PROP_KINDS_V1.includes(prop), stamp + ' ' + site.id + ' : ' + prop);
    }
  }
});

/** Walks the hunter into the perch from the ring until he stops climbing; returns the actor. */
function climbInto(perch, climbMax) {
  const t = map.tileMeters, spec = data.structures[perch.id], r = spec.rayonTuiles;
  const startX = (perch.tx + 0.5) * t, startZ = (perch.tz - r - 1 + 0.5) * t;
  let actor = A.createIslesActorV1(map, startX, startZ, cloak), top = 0;
  for (let i = 0; i < 1200; i++) {
    const m = {...movement, climbMaxHeight: climbMax(actor)};
    actor = A.stepIslesActorV1(actor, {moveX: 0, moveZ: 1, run: false, jump: false, cloak: false}, map, m, cloak, 0.05).actor;
    top = Math.max(top, actor.y);
    if (!actor.climbing && actor.grounded && actor.y > perch.tile.base + 1) break;
  }
  return {actor, top};
}

test('prises : le treillis se gravit jusqu’au sommet, le mirador sans aide ; perché, hors d’atteinte des lames', () => {
  const firstOf = (id, stamps) => { for (const stamp of stamps) for (const site of sitesOf(stamp)) { const p = perchesAround(site, 160).find(item => item.id === id); if (p) return p; } return null; };
  const tower = firstOf('chateau-eau', ['farm', 'ranch', 'town', 'village']), crane = firstOf('grue', ['construction', 'port']), stand = firstOf('mirador', ['lodge', 'camp', 'sawmill']);
  const withHolds = actor => A.islesVerticaliteClimbMaxV1(data, propAt, heightAt, actor, movement.climbMaxHeight);
  for (const perch of [tower, crane]) {
    // Sans les prises du treillis, le chasseur bute au pied (plus de 12 m) ; avec, il atteint le sommet.
    const bare = climbInto(perch, () => movement.climbMaxHeight);
    assert.ok(bare.top < perch.tile.base + 1, perch.id + ' gravi sans prise');
    const held = climbInto(perch, withHolds);
    assert.ok(Math.abs(held.actor.y - perch.tile.height) < 0.05 && held.actor.grounded, perch.id + ' : ' + held.actor.y + ' au lieu de ' + perch.tile.height);
    const perched = A.islesVerticalitePercheV1(data, heightAt, held.actor);
    assert.ok(perched.perche && perched.hauteur >= data.structures[perch.id].hauteur - 0.5, JSON.stringify(perched));
    // meleeReachUp vaut 2,5 m (islesPeopleV1.ts, réglages par défaut) : le seuil de perchoir le dépasse.
    assert.ok(data.perche.minAuDessusMetres > 2.5 && perched.hauteur > 2.5, 'hors d’atteinte d’une lame');
  }
  const low = climbInto(stand, () => movement.climbMaxHeight);
  assert.ok(Math.abs(low.actor.y - stand.tile.height) < 0.05, 'le mirador se gravit sans aide');
  assert.ok(A.islesVerticalitePercheV1(data, heightAt, low.actor).perche);
  // Loin de tout perchoir, la prise ordinaire ne change pas.
  assert.equal(A.islesVerticaliteClimbMaxV1(data, propAt, heightAt, {x: (tower.tx + 40) * 2, y: 0, z: (tower.tz + 40) * 2}, 12), 12);
  assert.equal(A.islesVerticaliteClimbMaxV1(data, null, heightAt, {x: 0, y: 0, z: 0}, 12), 12);
});

test('regard vers le haut : un passant calme voit moins loin un chasseur perché ; au sol, rien ne change', () => {
  const rule = data.regardHaut;
  assert.equal(A.islesVerticaliteRegardFactorV1(rule, 1.6, 0, 5, false), 1, 'au sol');
  assert.equal(A.islesVerticaliteRegardFactorV1(rule, 1.6, 20, 10, false), rule.calme);
  assert.equal(A.islesVerticaliteRegardFactorV1(rule, 1.6, 20, 10, true), rule.alerte);
  // De loin, un perchoir reste dans le champ ordinaire (angle faible).
  assert.equal(A.islesVerticaliteRegardFactorV1(rule, 1.6, 20, 200, false), 1);
  assert.equal(A.islesVerticaliteRegardFactorV1(undefined, 1.6, 20, 10, false), 1);
  assert.ok(rule.calme < rule.alerte && rule.alerte <= 1);
});

test('route de toits : en ville basse, les toits voisins se rejoignent d’un bond', () => {
  // Bond maximal (islesLeapV268 : 18 m/s, 14 m/s vers le haut, gravité du jeu) : portée à hauteur égale.
  const reach = 18 * 2 * 14 / movement.gravity;
  const site = sitesOf('town')[0], [cx, cz] = A.tileAtV1(map, site.x, site.z);
  let roofs = 0, linked = 0;
  for (let tz = cz - 40; tz <= cz + 40; tz += 3) for (let tx = cx - 40; tx <= cx + 40; tx += 3) {
    const t = world.tileAt(tx, tz);
    if (t.kind !== 'building' || t.height - t.base > movement.climbMaxHeight) continue;
    roofs++;
    // Du bord du toit, à travers la rue, jusqu’au toit suivant : un écart que le bond franchit, vers un toit pas plus haut
    // que le bond ne le permet (ou que l’on gravit ensuite).
    let found = false;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let k = 1;
      while (k < 40 && world.tileAt(tx + dx * k, tz + dz * k).kind === 'building') k++;
      let gap = 0;
      while (gap < 20 && world.tileAt(tx + dx * (k + gap), tz + dz * (k + gap)).kind !== 'building') gap++;
      const n = world.tileAt(tx + dx * (k + gap), tz + dz * (k + gap));
      if (gap >= 1 && gap * map.tileMeters <= reach && n.kind === 'building' && n.height - n.base <= movement.climbMaxHeight) found = true;
    }
    if (found) linked++;
  }
  console.log('# toits échantillonnés', roofs, 'reliés', linked);
  assert.ok(roofs > 20 && linked / roofs > 0.5, roofs + ' ' + linked);
});
