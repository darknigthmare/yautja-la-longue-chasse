// ISLES-LOT-D · LD8 (météo jouable sur le terrain) et GD8 (cycle des saisons en jeu).
// Design : docs/ISLES_DECISIONS_DESIGN_20261215.md. Données : app/game/data/islesMeteoSaisonsV1.json.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesMeteoSaisonsV1"; export * as W from "./app/game/isles/islesWeatherV1"; export * as S from "./app/game/isles/islesSaveV1";`,
  resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const M = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesMeteoSaisonsV1.json', 'utf8'));
const living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
const archipelago = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8'));

const SEED = archipelago.seed;
const PER_SEASON = rules.cycle.secondsPerSeason;
const ORDER = rules.cycle.order;
const BLOCK_HOURS = living.weatherRules.blockHours;
/** Échantillon des statistiques de météo par saison. */
const BLOCKS = 3000;

function memoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {getItem: key => map.has(key) ? map.get(key) : null, setItem: (key, value) => map.set(key, value)};
}

test('GD8 : quatre saisons d’environ deux heures de jeu, dans l’ordre, en boucle', () => {
  assert.deepEqual(ORDER, ['printemps', 'ete', 'automne', 'hiver']);
  assert.equal(PER_SEASON, 7200);
  for (const id of ORDER) assert.ok(rules.seasons[id], id);
  const at = s => M.islesSaisonAtV1(rules, s);
  assert.equal(at(0).id, 'printemps');
  assert.equal(at(PER_SEASON - 1).id, 'printemps');
  assert.equal(at(PER_SEASON).id, 'ete');
  assert.equal(at(PER_SEASON * 2).id, 'automne');
  assert.equal(at(PER_SEASON * 3).id, 'hiver');
  assert.equal(at(PER_SEASON * 4).id, 'printemps');
  assert.equal(at(PER_SEASON * 4).cycle, 1);
  const mid = at(PER_SEASON * 1.5);
  assert.equal(mid.progress, 0.5);
  assert.equal(mid.secondsLeft, PER_SEASON / 2);
  assert.equal(mid.next, 'automne');
  assert.equal(mid.label, 'été');
});

test('GD8 : un temps de jeu invalide donne le début du printemps, jamais une erreur', () => {
  for (const bad of [-5, NaN, Infinity, undefined, null, '12']) {
    const s = M.islesSaisonAtV1(rules, bad);
    assert.equal(s.id, 'printemps');
    assert.equal(s.cycle, 0);
  }
});

test('GD8 : la saison pèse sur la météo probable (plus de neige en hiver, plus de canicule en été)', () => {
  const share = (season, climate, types) => {
    const seasonal = M.islesSaisonMeteoRulesV1(living, rules, season);
    let hits = 0;
    for (let b = 0; b < BLOCKS; b++) if (types.includes(M.W.islesWeatherAtV1(seasonal, climate, b * BLOCK_HOURS + 1, SEED).type)) hits++;
    return hits / BLOCKS;
  };
  assert.ok(share('hiver', 'tempéré froid', ['neige']) > share('ete', 'tempéré froid', ['neige']) * 3);
  assert.ok(share('ete', 'méditerranéen', ['canicule']) > share('hiver', 'méditerranéen', ['canicule']));
  assert.equal(share('hiver', 'méditerranéen', ['canicule']), 0);
  assert.ok(share('automne', 'océanique frais', ['brouillard']) > share('ete', 'océanique frais', ['brouillard']));
});

test('GD8 : les règles de météo saisonnières ne modifient pas les données d’origine et restent déterministes', () => {
  const before = JSON.stringify(living.weatherRules.climates);
  const a = M.islesSaisonMeteoRulesV1(living, rules, 'hiver'), b = M.islesSaisonMeteoRulesV1(living, rules, 'hiver');
  assert.equal(JSON.stringify(living.weatherRules.climates), before);
  assert.deepEqual(a.weatherRules.climates, b.weatherRules.climates);
  for (let h = 0; h < 200; h += 7) assert.deepEqual(M.W.islesWeatherAtV1(a, 'polaire', h, SEED), M.W.islesWeatherAtV1(b, 'polaire', h, SEED));
  // Une saison inconnue rend les règles telles quelles.
  assert.equal(M.islesSaisonMeteoRulesV1(living, rules, 'inconnue'), living);
});

test('GD8 : la limite des neiges descend en hiver, monte en été ; une île sans neige le reste', () => {
  const cold = living.weatherRules.altitude.coldAbove;
  assert.equal(M.islesSaisonSnowLineV1(rules, 'hiver', undefined, cold), cold + rules.seasons.hiver.snowLineOffset);
  assert.ok(M.islesSaisonSnowLineV1(rules, 'hiver', 1000, cold) < 1000);
  assert.ok(M.islesSaisonSnowLineV1(rules, 'ete', 1000, cold) > 1000);
  assert.equal(M.islesSaisonSnowLineV1(rules, 'hiver', null, cold), null);
  // Une colline de 800 m reçoit la neige en hiver, pas en été (même bloc pluvieux).
  const options = s => ({altitude: 800, snowLine: M.islesSaisonSnowLineV1(rules, s, undefined, cold), forceType: null});
  const hours = (() => { for (let b = 0; b < 2000; b++) if (M.W.islesWeatherAtV1(living, 'tempéré', b * BLOCK_HOURS + 1, SEED).type === 'pluie') return b * BLOCK_HOURS + 1; return -1; })();
  assert.ok(hours >= 0);
  assert.equal(M.W.islesWeatherAtV1(living, 'tempéré', hours, SEED, options('hiver')).type, 'neige');
  assert.equal(M.W.islesWeatherAtV1(living, 'tempéré', hours, SEED, options('ete')).type, 'pluie');
});

test('GD8 : la faune active suit la saison, de façon déterministe par groupe', () => {
  const groups = Array.from({length: 400}, (_, i) => ({key: '3:4:' + i, species: 'serpent'}));
  const present = (season, cls, cycle = 0) => groups.filter(g => M.islesSaisonFaunePresenteV1(rules, season, {key: g.key, species: g.species, cls, cycle})).length;
  assert.equal(present('ete', 'venimeux'), groups.length);
  const winter = present('hiver', 'venimeux');
  assert.ok(winter > 0 && winter < groups.length * 0.35, String(winter));
  assert.equal(present('hiver', 'venimeux'), winter);
  assert.equal(present('hiver', 'apex'), groups.length);
  // Une classe ou une saison inconnue ne retire rien.
  assert.equal(present('hiver', undefined), groups.length);
  assert.equal(present('inconnue', 'venimeux'), groups.length);
});

test('GD8 : la règle de faune saisonnière s’ajoute au filtre de population existant sans le remplacer', () => {
  const base = {species: {vipere: {class: 'venimeux'}, cerf: {class: 'gros gibier'}}, presentV1: g => g.key !== 'interdit'};
  const r = M.islesSaisonFaunaRulesV1(base, rules, M.islesSaisonAtV1(rules, PER_SEASON * 3 + 10), id => base.species[id]?.class);
  assert.equal(r.presentV1({key: 'interdit', species: 'cerf'}), false);
  assert.equal(r.presentV1({key: 'a', species: 'cerf'}), true);
  assert.equal(base.presentV1({key: 'a', species: 'cerf'}), true);
  const vipers = Array.from({length: 200}, (_, i) => r.presentV1({key: 'k' + i, species: 'vipere'})).filter(Boolean).length;
  assert.ok(vipers < 80, String(vipers));
});

test('GD8 : la teinte du paysage est celle de la saison et glisse vers la suivante à la fin', () => {
  const t0 = M.islesSaisonTeinteV1(rules, M.islesSaisonAtV1(rules, 10));
  assert.deepEqual([t0.r, t0.g, t0.b, t0.alpha], [...rules.seasons.printemps.tint.rgb, rules.seasons.printemps.tint.alpha]);
  const end = M.islesSaisonTeinteV1(rules, M.islesSaisonAtV1(rules, PER_SEASON - 1));
  const summer = rules.seasons.ete.tint.rgb;
  assert.ok(Math.abs(end.r - summer[0]) <= 1 && Math.abs(end.g - summer[1]) <= 1);
  const mid = M.islesSaisonTeinteV1(rules, M.islesSaisonAtV1(rules, PER_SEASON - rules.cycle.transitionSeconds / 2));
  assert.ok(mid.r > t0.r && mid.r < summer[0]);
  assert.match(M.islesSaisonTeinteCssV1(t0), /^rgb\(\d+ \d+ \d+ \/ 0\.\d+\)$/);
});

test('LD8 : la pluie détrempe le sol, le temps clair l’assèche ; l’orage prolongé met les gués en crue', () => {
  const sol = (types, fraction = 1) => M.islesSolV1(rules, types, fraction);
  assert.deepEqual(sol([]), {wetness: 0, snow: 0});
  const wet = sol(['pluie', 'pluie']);
  assert.ok(wet.wetness >= rules.ground.mud.from);
  assert.ok(sol(['pluie', 'pluie', 'clair', 'clair', 'canicule']).wetness < rules.ground.mud.from);
  const storm = sol(['orage', 'orage', 'orage', 'tempete']);
  assert.ok(storm.wetness >= rules.ground.flood.from);
  for (const s of [wet, storm]) { assert.ok(s.wetness <= 1 && s.wetness >= 0); assert.ok(s.snow <= 1 && s.snow >= 0); }
  // Le bloc en cours compte au prorata : à son début il ne change rien.
  assert.deepEqual(sol(['clair', 'pluie'], 0), sol(['clair']));
  assert.ok(sol(['clair', 'pluie'], 0.5).wetness < sol(['clair', 'pluie'], 1).wetness);
});

test('LD8 : la neige forme un manteau qui fond sous la pluie et au soleil', () => {
  const s = M.islesSolV1(rules, ['neige', 'neige'], 1);
  assert.ok(s.snow >= rules.ground.snowCover.from);
  assert.ok(M.islesSolV1(rules, ['neige', 'neige', 'pluie', 'pluie', 'canicule'], 1).snow < rules.ground.snowCover.from);
});

test('LD8 : effets jouables du sol selon la tuile (boue, crue, neige) et sol sec neutre', () => {
  const dry = M.islesSolEffetV1(rules, {wetness: 0, snow: 0}, 'grass');
  assert.deepEqual(dry, {state: 'sec', moveFactor: 1, trackSurface: 'grass', label: ''});
  const mud = M.islesSolEffetV1(rules, {wetness: 0.6, snow: 0}, 'grass');
  assert.equal(mud.state, 'boue');
  assert.equal(mud.moveFactor, rules.ground.mud.moveFactor);
  assert.equal(mud.trackSurface, 'mud');
  // La route ne s’embourbe pas, le gué non plus tant qu’il n’est pas en crue.
  assert.equal(M.islesSolEffetV1(rules, {wetness: 0.6, snow: 0}, 'road').state, 'sec');
  assert.equal(M.islesSolEffetV1(rules, {wetness: 0.6, snow: 0}, 'ford').state, 'sec');
  const flood = M.islesSolEffetV1(rules, {wetness: 0.9, snow: 0}, 'ford');
  assert.equal(flood.state, 'crue');
  assert.ok(flood.moveFactor < mud.moveFactor);
  assert.equal(flood.trackSurface, 'water');
  const snow = M.islesSolEffetV1(rules, {wetness: 0.9, snow: 0.5}, 'road');
  assert.equal(snow.state, 'neige');
  assert.equal(snow.trackSurface, 'snow');
  // L’eau profonde et les murs ne changent pas.
  assert.equal(M.islesSolEffetV1(rules, {wetness: 1, snow: 1}, 'water').state, 'sec');
  assert.equal(M.islesSolEffetV1(rules, {wetness: 1, snow: 1}, undefined).moveFactor, 1);
});

test('LD8 : la boue et la neige gardent les empreintes plus longtemps que le sol sec (données des traces)', async () => {
  const eco = JSON.parse(await readFile('app/game/data/islesEcosystemV1.json', 'utf8'));
  const keep = surface => eco.tracks.surfaces[surface] ?? eco.tracks.surfaces.default;
  for (const tile of rules.ground.mud.surfaces) assert.ok(keep(rules.ground.mud.trackSurface) > keep(tile), tile);
  for (const tile of rules.ground.snowCover.surfaces) assert.ok(keep(rules.ground.snowCover.trackSurface) > keep(tile), tile);
  assert.equal(keep(rules.ground.flood.trackSurface), 0);
});

test('LD8 : le sol d’une île se tire de la météo des derniers blocs, le même pour tous', () => {
  const at = h => M.W.islesWeatherAtV1(living, 'tempéré froid', h, SEED).type;
  const a = M.islesSolHistoriqueV1(rules, at, 300.5, BLOCK_HOURS), b = M.islesSolHistoriqueV1(rules, at, 300.5, BLOCK_HOURS);
  assert.deepEqual(a, b);
  assert.equal(a.types.length, rules.ground.lookbackBlocks + 1);
  assert.equal(a.block, Math.floor(300.5 / BLOCK_HOURS));
  assert.ok(a.fraction >= 0 && a.fraction < 1);
  // L’historique compte bien les blocs passés, le dernier étant le bloc en cours.
  assert.equal(a.types.at(-1), at(a.block * BLOCK_HOURS));
  // Avant le début de la partie, il n’y a pas d’historique négatif.
  assert.equal(M.islesSolHistoriqueV1(rules, at, 1, BLOCK_HOURS).types.length, 1);
});

test('GD8 : le profil garde la saison (champ additif) et lit les anciennes sauvegardes', () => {
  assert.deepEqual(M.normalizeIslesSaisonsSaveV1({seconds: 9000.5}), {seconds: 9000.5});
  for (const bad of [null, undefined, 3, 'x', [], {seconds: -1}, {seconds: NaN}, {seconds: '5'}]) assert.equal(M.normalizeIslesSaisonsSaveV1(bad), null);
  const old = M.S.migrateIslesProfileV1({version: 1, honor: 12});
  assert.equal(old.saisonsV1, undefined);
  assert.equal(old.honor, 12);
  const storage = memoryStorage();
  const profile = M.S.defaultIslesProfileV1();
  profile.saisonsV1 = {seconds: PER_SEASON * 3 + 42};
  assert.equal(M.S.saveIslesProfileV1(storage, profile), true);
  const loaded = M.S.loadIslesProfileV1(storage).profile;
  assert.deepEqual(loaded.saisonsV1, {seconds: PER_SEASON * 3 + 42});
  assert.equal(M.islesSaisonAtV1(rules, loaded.saisonsV1.seconds).id, 'hiver');
  // Une valeur abîmée est oubliée sans perdre le reste du profil.
  const damaged = M.S.migrateIslesProfileV1({version: 1, honor: 7, saisonsV1: {seconds: 'abc'}});
  assert.equal(damaged.saisonsV1, undefined);
  assert.equal(damaged.honor, 7);
});
