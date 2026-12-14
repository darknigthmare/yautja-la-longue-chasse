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
/** Emprise d’un perchoir en tuiles autour de son ancre (bornes incluses) : `emprise` des données, sinon le carré de `rayonTuiles`. */
const footprintOf = spec => spec.emprise ? {x: spec.emprise.x, z: spec.emprise.z} : {x: [-spec.rayonTuiles, spec.rayonTuiles], z: [-spec.rayonTuiles, spec.rayonTuiles]};
/** Hauteur de la colonne (au-dessus du sol) de la tuile (dx, dz) de l’emprise : `hauteur`, ou celle d’une `colonnes` qui la couvre. */
const columnOf = (spec, dx, dz) => (spec.colonnes ?? []).find(c => dx >= c.x[0] && dx <= c.x[1] && dz >= c.z[0] && dz <= c.z[1])?.hauteur ?? spec.hauteur;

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
    const {x: fx, z: fz} = footprintOf(spec);
    let summit = 0;
    for (let dz = fz[0]; dz <= fz[1]; dz++) for (let dx = fx[0]; dx <= fx[1]; dx++) summit = Math.max(summit, columnOf(spec, dx, dz));
    assert.ok(top >= spec.hauteur - 0.01 && top <= summit + 2.5, id + ' : dessin ' + top + ' pour ' + summit + ' m');
    assert.ok(!spec.sols.some(kind => ['building', 'wall', 'roof', 'pillar', 'water', 'ford', 'crate'].includes(kind)), id);
  }
  // Les anciens index ne bougent pas.
  assert.equal(A.islesPropIndexV1('school-desk'), A.ISLES_PROP_KINDS_V1.length + 1);
  assert.equal(A.islesPropIndexV1('manhole'), A.ISLES_PROP_KINDS_V1.length + A.ISLES_INTERIOR_PROP_KINDS_V1.length + 1);
  const shapes = A.islesVerticalitePropShapesV1(data);
  assert.deepEqual(shapes[data.marqueur].parts, []);
});

test('panneau « 4 × 3 » : affiche de 4 m × 3 m sur la passerelle, dessin tenu dans l’emprise, colonnes pleines sous l’affiche', () => {
  const spec = data.structures.panneau, t = data.tileMeters, {x: fx, z: fz} = footprintOf(spec), slack = 0.15;
  // L’affiche est nommée dans le dessin, à ses dimensions réelles, son bas au niveau de la passerelle.
  const affiches = spec.parts.filter(part => part.role === 'affiche');
  assert.ok(affiches.length >= 1, 'aucune affiche nommée');
  for (const part of affiches) {
    assert.ok(Math.abs(part.size[0] - 4) < 0.05 && Math.abs(part.size[1] - 3) < 0.05, 'affiche ' + part.size);
    assert.ok(Math.abs((part.at?.[1] ?? 0) - spec.hauteur) < 0.05, 'le bas de l’affiche est à la passerelle');
  }
  // L’emprise est au moins aussi large que l’affiche, et le prop n’est pas tourné au hasard (le dessin suit l’emprise).
  assert.ok((fx[1] - fx[0] + 1) * t >= 4 && (fz[1] - fz[0] + 1) * t >= 4, 'emprise trop petite');
  assert.equal(typeof spec.orientationDeg, 'number', 'orientation fixe');
  // Chaque pièce tient dans l’emprise, et aucune ne flotte au-dessus des colonnes qu’elle couvre de plus d’un garde-corps
  // (1,2 m) ; l’affiche est entièrement dans des colonnes qui montent jusqu’à son sommet : on ne la traverse pas.
  const x0 = (fx[0] - 0.5) * t, x1 = (fx[1] + 0.5) * t, z0 = (fz[0] - 0.5) * t, z1 = (fz[1] + 0.5) * t;
  for (const part of spec.parts) {
    const [sx, sy, sz] = part.size, [ox, oy, oz] = part.at ?? [0, 0, 0];
    const px0 = ox - sx / 2, px1 = ox + sx / 2, pz0 = oz - sz / 2, pz1 = oz + sz / 2;
    assert.ok(px0 >= x0 - slack && px1 <= x1 + slack && pz0 >= z0 - slack && pz1 <= z1 + slack, 'pièce hors de l’emprise ' + JSON.stringify(part));
    const tiles = [];
    for (let dz = fz[0]; dz <= fz[1]; dz++) for (let dx = fx[0]; dx <= fx[1]; dx++) {
      const cx0 = (dx - 0.5) * t, cx1 = (dx + 0.5) * t, cz0 = (dz - 0.5) * t, cz1 = (dz + 0.5) * t;
      if (Math.min(px1, cx1) - Math.max(px0, cx0) > 0.01 && Math.min(pz1, cz1) - Math.max(pz0, cz0) > 0.01) tiles.push(columnOf(spec, dx, dz));
    }
    assert.ok(tiles.length, 'pièce sans colonne ' + JSON.stringify(part));
    assert.ok(oy + sy <= Math.min(...tiles) + 1.2, 'pièce qui flotte ' + JSON.stringify(part));
    if (part.role === 'affiche') assert.ok(Math.min(...tiles) >= oy + sy - 0.01, 'l’affiche dépasse sa colonne : on la traverse');
  }
  // Une passerelle où se tenir : des colonnes à la hauteur du sommet déclaré, devant l’affiche.
  let walk = 0;
  for (let dz = fz[0]; dz <= fz[1]; dz++) for (let dx = fx[0]; dx <= fx[1]; dx++) if (columnOf(spec, dx, dz) === spec.hauteur) walk++;
  assert.ok(walk >= 2, 'passerelle de ' + walk + ' tuiles');
});

test('monde généré : chaque type de perchoir existe, entier, sur un sol libre, à sa hauteur, avec un accès', () => {
  const plan = {'chateau-eau': ['farm', 'ranch', 'town', 'village'], grue: ['construction', 'port'], mirador: ['lodge', 'camp', 'sawmill'], panneau: ['mall', 'parking', 'industrial']};
  const counts = {};
  for (const [id, stamps] of Object.entries(plan)) for (const stamp of stamps) for (const site of sitesOf(stamp)) {
    for (const perch of perchesAround(site, 160)) {
      if (perch.id !== id) continue;
      counts[id] = (counts[id] ?? 0) + 1;
      const spec = data.structures[id], {x: fx, z: fz} = footprintOf(spec), t = perch.tile;
      assert.equal(t.kind, 'crate');
      assert.ok(Math.abs(t.height - t.base - columnOf(spec, 0, 0)) < 1e-6, id + ' hauteur');
      for (let dz = fz[0] - 1; dz <= fz[1] + 1; dz++) for (let dx = fx[0] - 1; dx <= fx[1] + 1; dx++) {
        const n = world.tileAt(perch.tx + dx, perch.tz + dz), inside = dx >= fx[0] && dx <= fx[1] && dz >= fz[0] && dz <= fz[1];
        if (inside) { assert.equal(n.kind, 'crate'); assert.ok(Math.abs(n.height - t.base - columnOf(spec, dx, dz)) < 1e-6, id + ' colonne ' + dx + ',' + dz); if (dx || dz) assert.equal(n.prop, data.marqueur); }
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
  const t = map.tileMeters, spec = data.structures[perch.id], {z: fz} = footprintOf(spec);
  const startX = (perch.tx + 0.5) * t, startZ = (perch.tz + fz[0] - 1 + 0.5) * t;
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

test('panneau : on grimpe sur la passerelle, on s’y tient, on ne traverse ni l’affiche ni le portique', () => {
  const spec = data.structures.panneau, {x: fx, z: fz} = footprintOf(spec), t = map.tileMeters;
  let board = null;
  for (const stamp of spec.stamps) { for (const site of sitesOf(stamp)) { board = perchesAround(site, 160).find(item => item.id === 'panneau'); if (board) break; } if (board) break; }
  assert.ok(board, 'aucun panneau dans le monde');
  const withHolds = actor => A.islesVerticaliteClimbMaxV1(data, propAt, heightAt, actor, movement.climbMaxHeight);
  // Le dessin est posé comme l’emprise : orientation fixe portée par la tuile (la scène la lit avant tout tirage au hasard).
  assert.ok(Math.abs((board.tile.facing ?? NaN) - spec.orientationDeg * Math.PI / 180) < 0.03, 'orientation du panneau ' + board.tile.facing);
  const angle = board.tile.facing ?? 0, cos = Math.cos(angle), sin = Math.sin(angle);
  const affiches = spec.parts.filter(part => part.role === 'affiche').map(part => {
    const [sx, sy, sz] = part.size, [ox, oy, oz] = part.at ?? [0, 0, 0];
    return {cx: (board.tx + 0.5) * t + ox * cos + oz * sin, cz: (board.tz + 0.5) * t - ox * sin + oz * cos, hx: sx / 2, hz: sz / 2, y0: board.tile.base + oy, y1: board.tile.base + oy + sy};
  });
  /** Le corps n’est jamais dans une colonne du panneau au-dessous de son sommet, ni dans l’affiche dessinée. */
  const solid = (actor, what) => {
    for (const box of affiches) {
      // Repère de l’affiche (rotation inverse de celle de la scène).
      const rx = actor.x - box.cx, rz = actor.z - box.cz, lx = rx * cos - rz * sin, lz = rx * sin + rz * cos;
      const inside = Math.abs(lx) <= box.hx + movement.radius && Math.abs(lz) <= box.hz + movement.radius - 0.05 && actor.y < box.y1 - 0.05 && actor.y + movement.bodyHeight > box.y0 + 0.05;
      assert.ok(!inside, what + ' : à travers l’affiche dessinée (' + lx.toFixed(2) + ', ' + lz.toFixed(2) + ', y ' + actor.y.toFixed(2) + ')');
    }
    const tx = Math.floor(actor.x / t), tz = Math.floor(actor.z / t), dx = tx - board.tx, dz = tz - board.tz;
    if (dx < fx[0] || dx > fx[1] || dz < fz[0] || dz > fz[1]) return;
    assert.ok(actor.y >= board.tile.base + columnOf(spec, dx, dz) - 0.05, what + ' : dans la colonne ' + dx + ',' + dz + ' à ' + actor.y.toFixed(2));
  };
  // Par l’avant : le chasseur grimpe et s’arrête debout sur la passerelle.
  let actor = A.createIslesActorV1(map, (board.tx + 0.5) * t, (board.tz + fz[0] - 1 + 0.5) * t, cloak);
  for (let i = 0; i < 1200; i++) {
    actor = A.stepIslesActorV1(actor, {moveX: 0, moveZ: 1, run: false, jump: false, cloak: false}, map, {...movement, climbMaxHeight: withHolds(actor)}, cloak, 0.05).actor;
    solid(actor, 'montée');
    if (!actor.climbing && actor.grounded && actor.y > board.tile.base + 1) break;
  }
  assert.ok(Math.abs(actor.y - board.tile.base - spec.hauteur) < 0.05 && actor.grounded, 'passerelle à ' + (actor.y - board.tile.base));
  const onWalk = Math.floor(actor.z / t) - board.tz;
  assert.ok(columnOf(spec, Math.floor(actor.x / t) - board.tx, onWalk) === spec.hauteur, 'debout ailleurs que sur la passerelle');
  assert.ok(A.islesVerticalitePercheV1(data, heightAt, actor).perche, 'perché sur la passerelle');
  // Le long de la passerelle, au pied de l’affiche : on reste debout à sa hauteur, sans entrer dans l’affiche.
  for (let i = 0; i < 40; i++) {
    actor = A.stepIslesActorV1(actor, {moveX: 1, moveZ: 0.2, run: false, jump: false, cloak: false}, map, {...movement, climbMaxHeight: 0}, cloak, 0.05).actor;
    solid(actor, 'passerelle');
  }
  // Au sol, de côté, à hauteur de l’affiche : le portique arrête le chasseur.
  const side = {...movement, climbMaxHeight: 0};
  actor = A.createIslesActorV1(map, (board.tx + fx[0] - 1 + 0.5) * t, (board.tz + fz[1] + 0.5) * t, cloak);
  for (let i = 0; i < 200; i++) {
    actor = A.stepIslesActorV1(actor, {moveX: 1, moveZ: 0, run: false, jump: false, cloak: false}, map, side, cloak, 0.05).actor;
    solid(actor, 'au sol');
  }
  assert.ok(actor.x < (board.tx + fx[0]) * t, 'traversé à ' + actor.x);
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
