// The Isles · les quatre modes des notes en partie solo sur une île réelle (islesNoteModePlayV1.ts).
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesNoteModePlayV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {islesUndergroundPlacesV1} from "./app/game/isles/islesUndergroundRegistryV1";
export {islesUndergroundEntrancesV1} from "./app/game/isles/islesUndergroundV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const P = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const source = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const world = P.createArchipelagoWorldV1(source, 900, living, P.islesUndergroundPlacesV1());
const siteById = id => { const site = world.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
const entrances = world.underground ? P.islesUndergroundEntrancesV1(world.underground, siteById) : [];
const SEED = 20261213, STEP = 0.25;
const spec = (mode, islandId = 'halcyon-cay', more = {}) => ({settings: {mode, islandId, difficulty: 'initie', ...more}, seed: SEED, world, islands: source.islands, scale: source.scale, entrances});

test('le menu liste les quatre modes des notes, leurs difficultés et les lots de la Réserve', () => {
  const menu = P.islesNoteModeMenuV1();
  assert.deepEqual(menu.modes.map(item => item.id), ['infection-control', 'xeno-invasion', 'battle-royale', 'reserve-hunt']);
  assert.ok(menu.difficulties.length >= 3 && menu.lots.length >= 1);
});

test('le monde des modes est un carré praticable de l’île réelle, avec des lieux', () => {
  const session = P.createIslesNoteModeSessionV1(spec('infection-control'));
  const b = session.world.bounds, me = P.islesNoteModeHunterV1(session);
  assert.ok(b.maxX - b.minX <= 900 + 1e-6 && b.maxZ - b.minZ <= 900 + 1e-6);
  assert.ok(session.world.walkable(me.x, me.z), 'le chasseur part sur le praticable');
  assert.ok(session.world.sites.length > 0);
  assert.equal(world.placeAt(me.x, me.z)?.islandId, 'halcyon-cay');
});

for (const mode of ['infection-control', 'xeno-invasion', 'battle-royale', 'reserve-hunt']) {
  test(`${mode} : la partie solo avance avec les touches et finit par une vraie fin`, () => {
    const session = P.createIslesNoteModeSessionV1(spec(mode));
    const me = P.islesNoteModeHunterV1(session), from = {x: me.x, z: me.z};
    // On saute tout de suite en Bataille royale, puis on marche et on frappe ce qui passe à portée.
    for (let t = 0; t < 4; t += STEP) P.stepIslesNoteModeSessionV1(session, STEP, {dx: 1, dz: 0.3, act: true});
    if (mode !== 'battle-royale') assert.notDeepEqual({x: me.x, z: me.z}, from, 'le chasseur a marché');
    let limit = 0;
    while (!session.state.outcome && limit++ < 40000) {
      const target = P.islesNoteModeTargetsV1(session).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0];
      const dx = target ? target.x - me.x : 0, dz = target ? target.z - me.z : 0;
      P.stepIslesNoteModeSessionV1(session, STEP, {dx, dz, blade: true, plasma: true, act: true});
    }
    const hud = P.islesNoteModeHudV1(session), view = P.islesNoteModeViewV1(session);
    assert.ok(session.state.outcome, 'la partie a une fin');
    assert.ok(hud.outcome && hud.outcome.text.length > 0 && hud.title.includes('Halcyon Cay'));
    assert.ok(Array.isArray(view.bodies) && view.bounds);
  });
}

test('une arme ne frappe qu’à sa portée et attend sa cadence', () => {
  // Invasion : les défenseurs des foyers sont frappables dès le départ (la Réserve retient les coups pendant l'avance).
  const session = P.createIslesNoteModeSessionV1(spec('xeno-invasion'));
  for (const unit of session.state.units) { unit.x += 500; }
  for (const focus of session.state.foci) { focus.x += 500; }
  P.stepIslesNoteModeSessionV1(session, STEP, {dx: 0, dz: 0, blade: true});
  assert.equal(session.cooldowns.lame, 0, 'rien à portée : la lame reste prête');
  const me = P.islesNoteModeHunterV1(session), prey = session.state.units.find(unit => unit.alive);
  prey.x = me.x + 1; prey.z = me.z;
  const before = prey.health;
  P.stepIslesNoteModeSessionV1(session, STEP, {dx: 0, dz: 0, blade: true});
  assert.ok(session.cooldowns.lame > 0 && (prey.health < before || !prey.alive));
});
