// Lot AL · applique les modifications de données à une racine donnée. Usage : node apply-data.mjs <racine> [--gen]
import {readFileSync, writeFileSync} from 'node:fs';
const root = process.argv[2], file = root + '/app/game/data/islesBibleWorldV1.json';
let lines = readFileSync(file, 'utf8').split('\n');
const lineOf = id => { const i = lines.findIndex(line => line.includes(`{"id": "${id}"`)); if (i < 0) throw new Error('lieu introuvable : ' + id); return i; };
const swap = (id, from, to) => { const i = lineOf(id); if (lines[i].includes(from)) lines[i] = lines[i].replace(from, to); else if (!lines[i].includes(to)) throw new Error(id + ' : ' + from); };
// Volées de paliers : côté de départ en degrés (voir `stair` de IslesBiblePlaceV1).
const STAIRS = {'1N.4-roue': 0, '1N.6-grue-ouest': 0, '1S.1-antenne': 0, '1S.2-ecran': 0, '3.2-forage': 0, '4.1-hale': 0, '4.5-campanile': 0, '4.6-refuge': 0,
  '5.3-cheminee-grande': 0, '5.4-cheminee-vieille': 0, '12.3-colonnes': 0, 'NV.1-statue': 0, 'BR.1-balise': 0};
for (const [id, side] of Object.entries(STAIRS)) { const i = lineOf(id); if (!lines[i].includes('"stair"')) lines[i] = lines[i].replace(/("h": [0-9.]+)/, `$1, "stair": ${side}`); }
{ const i = lineOf('3.2-conduite'); if (!lines[i].includes('"stair"')) lines[i] = lines[i].replace(/("h": [0-9.]+)/, '$1, "stair": 90, "rise": 2'); }
// Règle et légende.
{ const i = lines.findIndex(line => line.includes('"mound": {"rampHalfDegrees"')); if (!lines[i].includes('"stair"')) lines[i] = lines[i].replace(/("mound": \{[^}]*\})/, '$1,\n  "stair": {"riseMeters": 6, "kind": "wall"}'); }
{ const i = lines.findIndex(line => line.startsWith(' "note": ')); const add = ' `stair` (lot AL) = volée de paliers gravissable qui s’enroule autour du fût (mât, roue, cheminée) ou dans le pourtour du lieu, depuis le côté donné en degrés (0 = +u, 90 = +v), un palier par tuile, `rules.stair.riseMeters` entre deux paliers (`rise` pour ce lieu).';
  if (!lines[i].includes('`stair`')) lines[i] = lines[i].replace(' Lu par app/game/isles/islesBibleWorldZonesV1.ts.', add + ' Lu par app/game/isles/islesBibleWorldZonesV1.ts.'); if (!lines[i].includes('`stair`')) throw new Error('note'); }
// Sorties : du toit au sol praticable le plus proche (mesuré).
swap('4.3-arena', '"light": "windows", "point": "transport", ', '"light": "windows", ');
if (!lines.some(line => line.includes('"4.3-parvis"'))) lines.splice(lineOf('4.3-arena') + 1, 0, '   {"id": "4.3-parvis", "name": "Parvis sud de la gare centrale", "sub": "Calder Arena", "shape": "marker", "at": [90, -25], "size": [12, 12], "existing": true, "point": "transport"},');
swap('5.3-camions', '"h": 16, "point": "transport"', '"h": 16');
if (!lines.some(line => line.includes('"5.3-cour"'))) lines.splice(lineOf('5.3-camions') + 1, 0, '   {"id": "5.3-cour", "name": "Cour de chargement de l’usine de camions", "sub": "Usine de camions", "shape": "marker", "at": [-210, 80], "size": [12, 12], "existing": true, "point": "transport"},');
// Zone 10.4 : ses quatre lieux étaient marqués `sea` alors qu’ils tombent sur la caye (ancre au centre, rivage à 300 m) : la zone ne tenait aucune terre (portée 0)
// et rien n’était cherché à plus de 4 tuiles de l’ancre. Le guet, mât planté dans le sable, est à terre : sa portée couvre les trois autres lieux.
{ const i = lineOf('10.4-guet'); lines[i] = lines[i].replace('"sea": true, ', ''); }
writeFileSync(file, lines.join('\n'));
JSON.parse(lines.join('\n'));
if (process.argv.includes('--gen')) {
  const gen = root + '/app/game/isles/islesArchipelagoGenV1.ts', text = readFileSync(gen, 'utf8');
  const from = `      const reach = onLand ? bible.reach[anchor.zone.id] : bible.seaReach?.[anchor.zone.id] ?? bible.reach[anchor.zone.id];`;
  const to = `      // On land too a place marked \`sea\` is looked for out to the sea reach (ISLES-LOT-AL): a pontoon whose zone is anchored
      // inland, or that straddles the shore, was cut at the land reach of its zone (0 when every place is at sea: zone 10.4).
      const land = bible.reach[anchor.zone.id], reach = onLand ? (land === undefined ? undefined : Math.max(land, bible.seaReach?.[anchor.zone.id] ?? 0)) : bible.seaReach?.[anchor.zone.id] ?? land;`;
  if (!text.includes(to)) { if (!text.includes(from)) throw new Error('gen'); writeFileSync(gen, text.replace(from, () => to)); }
}
console.log('données appliquées à', root);
// rm-canyon : la ligne droite 1S.1 → 1S.6 est fermée par les canyons (mesuré) ; par Dustwater (où arrive rm-ligne) et la Route 9, elle se fait à pied.
{ const ld = root + '/app/game/data/islesLevelDesignV1.json', text = readFileSync(ld, 'utf8'), from = '"id": "rm-canyon", "type": "sentier", "zones": ["1S.1", "1S.6"]', to = '"id": "rm-canyon", "type": "sentier", "zones": ["1S.1", "1S.3", "1S.2", "1S.6"]';
  if (!text.includes(to)) { if (!text.includes(from)) throw new Error('rm-canyon'); writeFileSync(ld, text.replace(from, to)); } }
