#!/usr/bin/env node
/**
 * The Isles V1 · audit of the built world against the rulebook (islesBuiltRulebookV1) on the real map of the archipelago
 * (story ISLES-VIE-B, tranche 3). For every town-like zone: the props of the tiles become placements (turned as the scene
 * turns them), the streets read by islesTrafficMapV1 become roads, and the validator lists what breaks a rule.
 * Also: the furniture each kind of place expects that the prop lists of the world do not offer (islesBuiltPlaceGapsV1).
 * Usage : node scripts/audit-isles-built-v1.mjs [--json out.json] [--half 60] [--sites 4.1,4.3]
 * It reads only; it prints counts by rule and a few examples.
 */
import {readFile, writeFile} from 'node:fs/promises';
import {build} from 'esbuild';

const option = (name, fallback) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : fallback; };
const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesBuiltRulebookV1";
export {islesBuiltPlaceGapsV1} from "./app/game/isles/islesBuiltPlacesV1";
export {islesTrafficGraphFromMapV1} from "./app/game/isles/islesTrafficMapV1";
export {islesPropFacingV1} from "./app/game/isles/islesPropsV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {tileAtV1} from "./app/game/isles/islesMapV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => readFile('app/game/data/' + name, 'utf8').then(JSON.parse);
const [archipelago, living, rulebook, places, traffic] = await Promise.all(['islesArchipelagoV1.json', 'islesLivingWorldV1.json', 'islesBuiltRulebookV1.json', 'islesBuiltPlacesV1.json', 'islesTrafficV1.json'].map(json));
const world = F.createArchipelagoWorldV1(archipelago, 900, living), map = world.map, tile = map.tileMeters;
const half = Number(option('--half', 60));
const TOWN = new Set(['city', 'town', 'village', 'suburb', 'industrial', 'port', 'mall', 'parking', 'campus', 'school', 'resort', 'harbor', 'marina']);
const wanted = option('--sites', '') ? option('--sites', '').split(',') : null;
const sites = world.sites.filter(site => wanted ? wanted.includes(site.id) : TOWN.has(site.stamp));

/** The ground under a prop, in the words of the rulebook. */
// The map has no quay nor yard tiles: a harbour's hard ground (rock, paving) is its quay, the paving of a works zone its
// yard, a parking zone's paving its car park. Written here once, so that the rulebook keeps the words of real life.
const QUAYS = new Set(['port', 'harbor', 'marina', 'pier']), YARDS = new Set(['industrial', 'refinery', 'military-base', 'geothermal', 'polar-station']);
const supportOf = (t, stamp) => {
  if (t.kind === 'road' && (t.mark ?? 0) >= 2) return 'carriageway';
  if (QUAYS.has(stamp) && (t.kind === 'rock' || t.kind === 'road')) return 'quay';
  if (YARDS.has(stamp) && t.kind === 'road') return 'yard';
  if (stamp === 'parking' && t.kind === 'road') return 'parking';
  if (t.kind === 'road') return t.mark === 1 ? 'walk' : 'square';
  return rulebook.supports.includes(t.kind) ? t.kind : 'yard';
};
const hash = (x, z) => { let h = Math.imul(x, 73856093) ^ Math.imul(z, 19349663); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const total = {}, examples = {}, perSite = [];
for (const site of sites) {
  const [cx, cz] = F.tileAtV1(map, site.x, site.z), placements = [];
  for (let z = cz - half; z <= cz + half; z++) for (let x = cx - half; x <= cx + half; x++) {
    const t = world.tileAt(x, z);
    if (!t.prop || !rulebook.objects[t.prop]) continue;
    const yaw = F.islesPropFacingV1(living.props.facing, (tx, tz) => world.tileAt(tx, tz), x, z, t.prop, hash(x, z), true);
    placements.push({...F.islesBuiltTilePlacementV1(t.prop, x, z, yaw, tile, supportOf(t, site.stamp)), place: site.stamp});
  }
  const graph = F.islesTrafficGraphFromMapV1({tileMeters: tile, sample: (x, z) => world.tileAt(x, z)}, {tx0: cx - half, tz0: cz - half, tx1: cx + half, tz1: cz + half}, traffic.road);
  const node = new Map(graph.nodes.map(n => [n.id, n]));
  const roads = graph.segments.map(s => ({id: s.id, points: [[node.get(s.a).x, node.get(s.a).z], [node.get(s.b).x, node.get(s.b).z]], width: s.width, lit: s.major}));
  const issues = F.islesBuiltValidateV1(rulebook, placements, {roads});
  const byRule = {};
  for (const issue of issues) {
    byRule[issue.rule] = (byRule[issue.rule] ?? 0) + 1; total[issue.rule] = (total[issue.rule] ?? 0) + 1;
    const key = issue.rule + ':' + issue.kind;
    if (!examples[key]) examples[key] = {site: site.id, count: 0, message: issue.message};
    examples[key].count++;
  }
  perSite.push({site: site.id, stamp: site.stamp, placements: placements.length, roads: roads.length, issues: issues.length, byRule});
}
const gaps = F.islesBuiltPlaceGapsV1(places, living.props.stamps, ['lamp', 'traffic-light', ...living.props.walk.props]);
const report = {sites: perSite.length, placements: perSite.reduce((n, s) => n + s.placements, 0), issues: Object.values(total).reduce((a, b) => a + b, 0), byRule: total,
  top: Object.entries(examples).sort((a, b) => b[1].count - a[1].count).slice(0, 25).map(([key, value]) => ({key, ...value})), perSite,
  gaps: {places: Object.keys(gaps).length, objects: Object.values(gaps).flat().length, list: gaps}};
console.log(JSON.stringify({sites: report.sites, placements: report.placements, issues: report.issues, byRule: report.byRule, gaps: {places: report.gaps.places, objects: report.gaps.objects}}, null, 1));
for (const item of report.top) console.log(String(item.count).padStart(6), item.key, '·', item.site, '·', item.message);
if (option('--json', '')) await writeFile(option('--json', ''), JSON.stringify(report, null, 2) + '\n');
