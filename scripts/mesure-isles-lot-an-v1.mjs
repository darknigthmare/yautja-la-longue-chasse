/**
 * Lot AN · mesures (docs/campagne/ISLES_LOT_AN_ILOTS_VOLEES_20261220.md) — observations, pas un verdict.
 *   node scripts/mesure-isles-lot-an-v1.mjs tours            d’où viennent les cinq perchoirs sans accès du lot AL : les tuiles hautes autour de l’ancre
 *   node scripts/mesure-isles-lot-an-v1.mjs effet [ref]      tuiles changées par zone entre la révision git `ref` (HEAD sinon) et les fichiers présents
 * L’effet compare genre, hauteur et accessoire (`prop`) de chaque tuile dans un carré de (portée en mer + 60 m) autour de chaque ancre de la bible,
 * et autour des ancres des zones `--zones` données en plus (zones de l’archipel hors de la bible).
 */
import {build} from 'esbuild';
import {islesPerchAuditDataV1, islesPerchAuditJsonV1} from './audit-isles-perchoirs-v1.mjs';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBibleWorldZonesV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const data = islesPerchAuditDataV1(), T = data.source.tileMeters;
/** Le monde du jeu pour une bible donnée (comme l’audit). */
export const worldOf = bible => F.createArchipelagoWorldV1(data.source, 600, {...data.living, floraBelts: data.nature.flora, farmland: data.nature.farmland}, undefined, F.islesBibleGeneratorV1(bible, data.source.seed, T));
const mode = process.argv[2];

if (mode === 'tours') {
  const world = worldOf(data.bible);
  // Les cinq perchoirs : zone de la grille, tampon du lieu nommé, genre et hauteur minimale de ce qui les tient.
  const lands = [...data.source.islands, data.source.chain];
  for (const [perch, zone, kind, min] of [['hp-tour', '2.2', 'pillar', 15], ['em-tours', '3.2', 'pillar', 20], ['eb-parking', '6.6', 'building', 14], ['hl-phare', '7.4', 'pillar', 30], ['sh-phare', '10.5', 'pillar', 30]]) {
    const site = world.sites.find(item => item.id === zone), sheet = lands.flatMap(land => land.zones).find(item => item.id === zone);
    const users = lands.flatMap(land => land.zones.filter(item => item.stamp === sheet.stamp).map(item => item.id));
    const ax = Math.floor(site.x / T), az = Math.floor(site.z / T), R = 150;
    let n = 0, u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; const heights = new Set();
    const base = world.tileAt(ax + 12, az + 12).height;
    for (let dv = -R; dv <= R; dv++) for (let du = -R; du <= R; du++) {
      const tile = world.tileAt(ax + du, az + dv);
      if (tile.kind !== kind || tile.height - base < min) continue;
      n++; heights.add(Math.round((tile.height - base) * 10) / 10); u0 = Math.min(u0, du); u1 = Math.max(u1, du); v0 = Math.min(v0, dv); v1 = Math.max(v1, dv);
    }
    console.log(JSON.stringify({perch, zone, stamp: sheet.stamp, angle: sheet.angle ?? 0, zonesDuTampon: users, dansLaBible: zone in data.bible.zones, ancre: [site.x, site.z], ancreSurGrille: [site.x / T, site.z / T],
      tuilesHautes: n, tuilesDeAParRapportALAncre: {u: [u0, u1], v: [v0, v1]}, hauteursAuDessusDuSol: [...heights]}));
  }
} else if (mode === 'effet') {
  const ref = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 'HEAD', extra = (process.argv.find(arg => arg.startsWith('--zones=')) ?? '--zones=').slice(8).split(',').filter(Boolean);
  const old = islesPerchAuditJsonV1('islesBibleWorldV1', ref);
  // Le code d’avant n’est pas rechargé : la bible d’avant est rendue par le code présent (les options neuves y sont absentes).
  const before = worldOf(old), after = worldOf(data.bible), changed = {}; let compared = 0;
  const zones = [...new Set([...Object.keys(data.bible.zones), ...extra])];
  for (const id of zones) {
    const site = after.sites.find(item => item.id === id); if (!site) continue;
    const zone = data.bible.zones[id], reach = (zone ? F.islesBibleZoneSeaReachV1(zone, T) : 150) + 30, ax = Math.floor(site.x / T), az = Math.floor(site.z / T);
    for (let dv = -reach; dv <= reach; dv++) for (let du = -reach; du <= reach; du++) {
      const a = before.tileAt(ax + du, az + dv), b = after.tileAt(ax + du, az + dv); compared++;
      if (a.kind !== b.kind || a.height !== b.height || a.prop !== b.prop) { const c = changed[id] ??= {tuiles: 0, genres: {}}; c.tuiles++; const k = a.kind + '→' + b.kind + (b.prop ? '+' + b.prop : ''); c.genres[k] = (c.genres[k] ?? 0) + 1; }
    }
  }
  console.log(JSON.stringify({ref, zones: zones.length, comparees: compared, changees: Object.values(changed).reduce((sum, c) => sum + c.tuiles, 0), parZone: changed}, null, 1));
} else console.log('usage : node scripts/mesure-isles-lot-an-v1.mjs tours | effet [ref] [--zones=2.2,6.6,10.5,5.9]');
