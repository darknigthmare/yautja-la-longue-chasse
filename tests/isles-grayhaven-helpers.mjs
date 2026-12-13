// Shared by the tests of Grayhaven: bundles a module of the game in memory, reads the data, and gives the zone centres.
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

export const load = async (...files) => {
  const bundled = await build({stdin: {contents: files.map(file => 'export * from "./' + file + '";').join('\n'), resolveDir: process.cwd(), loader: 'ts'},
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
  return import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
};
export const json = async file => JSON.parse(await readFile(file, 'utf8'));
export const A = await json('app/game/data/islesArchipelagoV1.json');
export const LIVING = await json('app/game/data/islesLivingWorldV1.json');
const W = await load('app/game/isles/islesArchipelagoGenV1', 'app/game/isles/islesMapV1');
/** The world of the archipelago (lazy: tiles are computed when asked). */
export const WORLD = W.createArchipelagoWorldV1(A, 900, LIVING);
export const TILE = WORLD.map.tileMeters;
const DRY = new Set(['sand', 'grass', 'mud', 'road', 'rock', 'savanna', 'snow', 'dirt']);
/** Centre of a zone, as the mode gives it. */
export const zoneAt = id => { const site = WORLD.sites.find(item => item.id === id); return site ? {x: site.x, z: site.z} : null; };
export const spot = s => { const c = zoneAt(s.zone); return {x: c.x + s.offset[0], z: c.z + s.offset[1]}; };
/** Dry walkable ground, not a one-tile islet, on the island named. */
export const dryOn = (x, z, island) => {
  const tx = Math.floor(x / TILE), tz = Math.floor(z / TILE);
  if (!W.isWalkableV1(WORLD.map, tx, tz) || WORLD.placeAt(x, z)?.islandId !== island) return false;
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (!DRY.has(WORLD.tileAt(tx + dx, tz + dz).kind)) return false;
  return true;
};
/** Every {zone, offset} found anywhere in a piece of data. */
export const spotsIn = (value, out = []) => {
  if (Array.isArray(value)) value.forEach(item => spotsIn(item, out));
  else if (value && typeof value === 'object') {
    if (typeof value.zone === 'string' && Array.isArray(value.offset)) out.push(value);
    Object.values(value).forEach(item => spotsIn(item, out));
  }
  return out;
};
export const islandOfZone = id => [...A.islands, ...A.islets].find(island => island.zones.some(zone => zone.id === id))?.id;
