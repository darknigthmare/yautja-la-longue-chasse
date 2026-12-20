// Lot AE · la grille de level design en jeu (docs/campagne/ISLES_LOT_AE_GRILLE_EN_JEU_20261219.md).
// Perchoirs (embuscade d’en haut), points d’alarme (cinq niveaux d’alerte), traversées discrètes, extraction (vaisseau et
// repaires). Tout vient des données : les valeurs attendues sont lues dans les JSON, jamais recopiées.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLevelDesignV1";
export * from "./app/game/isles/islesLevelDesignPlayV1";
export * from "./app/game/isles/islesLevelDesignPlayHostV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {createIslesPeopleV1, islesPeopleAlertV1, islesPeopleTrespassV1} from "./app/game/isles/islesPeopleV1";
export {islesTraverseeWeatherV1, islesTraverseeSpeedV1} from "./app/game/isles/islesTraverseeV1";
export {callIslesHunterShipV1, createIslesHunterTravelV1} from "./app/game/isles/islesHunterTravelV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesLevelDesignPlayV1'), GRID_RULES = json('islesLevelDesignV1'), TRAVEL = json('islesHunterTravelV1'), BIBLE = json('islesBibleWorldV1');
const VERTICALITE = json('islesVerticaliteV1'), LIVING = json('islesLivingWorldV1'), CORDON = json('islesCordonV1'), SOURCE = json('islesArchipelagoV1');
const INPUTS = F.islesLevelDesignPlayInputsV1(), GRID = F.islesLevelDesignGridV1(GRID_RULES, INPUTS);
const WORLD = F.createArchipelagoWorldV1(SOURCE), SITES = WORLD.sites.map(site => ({id: site.id, x: site.x, z: site.z}));
const POINTS = F.islesLevelDesignPlayPointsV1(RULES, GRID_RULES, INPUTS, {sites: SITES, places: BIBLE.zones, travel: TRAVEL});
const ISLANDS = F.islesLevelDesignIslandsV1(INPUTS.source).map(island => island.id);
const point = id => { const found = POINTS.find(item => item.id === id); assert.ok(found, id + ' : point de la grille'); return found; };
const T = RULES.tileMeters;
/** A flat ground at 0 with a square top of `top` metres, `half` metres wide, centred on (x, z). */
const tower = (x, z, top, half = 3) => (tx, tz) => Math.abs((tx + 0.5) * T - x) <= half && Math.abs((tz + 0.5) * T - z) <= half ? top : 0;
/** The hunter standing at (x, y, z), on the surface, by day. */
const hunter = (x, y, z, over = {}) => ({x, y, z, grounded: true, swimming: false, sousTerre: false, nuit: false, perche: y >= VERTICALITE.perche.minAuDessusMetres,
  heightAt: tower(x, z, y), sabotages: [], ...over});
const here = input => F.islesLevelDesignPlayHereV1(RULES, GRID_RULES, POINTS, input);

test('les réglages du jeu de la grille tiennent aux données qu’ils prolongent', () => {
  assert.equal(RULES.tileMeters, VERTICALITE.tileMeters, 'même tuile que la verticalité');
  assert.equal(RULES.perchoir.sousTerre, GRID_RULES.regles.canopeeSousTerre.valeur, 'pas de perchoir sous terre : la règle de la grille');
  assert.ok(RULES.perchoir.vue > 0 && RULES.perchoir.vue < 1 && RULES.perchoir.frappe.degats > 1 && RULES.perchoir.partHauteur > 0 && RULES.perchoir.partHauteur <= 1);
  assert.ok(RULES.alarme.cran >= 1 && RULES.alarme.avertirMetres > RULES.alarme.rayonMetres);
  for (const type of Object.keys(GRID_RULES.traversee.types)) assert.ok(RULES.traversee.types[type], type + ' : type de traversée écrit sans réglage');
  for (const [id, spec] of Object.entries(RULES.traversee.types)) {
    assert.ok(spec.vitesse >= 1 && spec.vue > 0 && spec.vue <= 1 && spec.bruit >= 0 && spec.bruit < 1 && spec.odeur > 0 && spec.odeur <= 1, id);
    assert.ok(spec.why.length > 20, id + ' : la raison des valeurs est dite');
  }
  for (const id of RULES.traversee.existants) assert.ok(INPUTS.traversee.couloirs[id], id + ' : couloir du terrain');
  for (const [alarm, sabotage] of Object.entries(RULES.alarme.sabotages)) { point(alarm); assert.ok(CORDON.sabotages[sabotage], sabotage + ' : sabotage du cordon'); }
  for (const alarm of Object.keys(RULES.alarme.crans)) point(alarm);
  // The key shown is the one of the existing command.
  const binding = new RegExp('id: "' + RULES.extraction.commande + '"[^}]*logical: "Key(\\w)"').exec(readFileSync('app/game/isles/islesBibleSuiteSettingsV1.ts', 'utf8'));
  assert.equal(binding?.[1], RULES.extraction.touche, 'la touche affichée est celle de la commande existante');
});

test('chaque entrée de la grille des quinze îles se place dans le monde généré', () => {
  assert.equal(ISLANDS.length, 15);
  for (const id of ISLANDS) for (const rubrique of ['perchoirs', 'alarmes', 'traversees', 'extraction']) {
    const placed = POINTS.filter(item => item.island === id && item.rubrique === rubrique);
    assert.deepEqual(placed.map(item => item.id).sort(), GRID[id][rubrique].map(entry => entry.id).sort(), id + ' ' + rubrique);
    for (const item of placed) {
      assert.ok(Number.isFinite(item.x) && Number.isFinite(item.z) && item.rayon > 0, id + ' ' + item.id);
      assert.ok(item.x >= 0 && item.z >= 0 && item.x <= WORLD.map.width * WORLD.map.tileMeters && item.z <= WORLD.surfaceDepth * WORLD.map.tileMeters, id + ' ' + item.id + ' : dans le monde');
      assert.ok(item.joue || item.raison, id + ' ' + item.id + ' : sans effet, la raison est dite');
    }
  }
  // Each island keeps at least one playable entry under each heading.
  for (const id of ISLANDS) for (const rubrique of ['perchoirs', 'alarmes', 'extraction'])
    assert.ok(POINTS.some(item => item.island === id && item.rubrique === rubrique && (item.joue || rubrique === 'alarmes')), id + ' ' + rubrique);
});

test('aucun perchoir placé dans un lieu d’enfants, de culte ou de patrimoine', () => {
  const banned = new Set([...VERTICALITE.interdits.stamps, ...(VERTICALITE.interdits.enfants ?? [])]);
  for (const item of POINTS.filter(entry => entry.rubrique === 'perchoirs')) {
    const stamp = F.islesLevelDesignZonesV1(INPUTS, item.island).find(zone => zone.id === item.zone)?.stamp ?? '';
    assert.ok(!banned.has(stamp), item.id + ' : ' + stamp);
  }
});

test('perchoir : tenu dans son emprise et à sa hauteur, lâché hors d’elle, trop bas, en l’air ou à la nage', () => {
  const perch = point('hc-corniche-haut'), need = F.islesLevelDesignPlayPerchNeedV1(RULES, GRID_RULES, perch.hauteurMetres);
  assert.equal(need, perch.hauteurMetres * RULES.perchoir.partHauteur);
  assert.equal(F.islesLevelDesignPlayPerchNeedV1(RULES, GRID_RULES, 1), GRID_RULES.perchoir.minMetres, 'jamais sous le seuil de la grille');
  const on = here(hunter(perch.x, perch.hauteurMetres, perch.z));
  assert.equal(on.perchoir?.id, perch.id);
  assert.equal(on.perchoir.hauteur, perch.hauteurMetres);
  assert.equal(on.perchoir.domine, perch.domine);
  assert.equal(here(hunter(perch.x, need, perch.z)).perchoir?.id, perch.id, 'à la hauteur demandée');
  assert.equal(here(hunter(perch.x, need - 0.5, perch.z)).perchoir, null, 'trop bas');
  assert.equal(here(hunter(perch.x, 0, perch.z)).perchoir, null, 'au sol');
  // On a plateau as wide as the rings, the feet are not above the ground around: no perch.
  assert.equal(here(hunter(perch.x, perch.hauteurMetres, perch.z, {heightAt: () => perch.hauteurMetres})).perchoir, null, 'plateau : pas de vide dessous');
  const outside = perch.demi ? perch.demi[1] + 2 : perch.rayon + 2;
  assert.equal(here(hunter(perch.x, perch.hauteurMetres, perch.z + outside)).perchoir, null, 'hors de l’emprise');
  assert.equal(here(hunter(perch.x, perch.hauteurMetres, perch.z, {grounded: false})).perchoir, null, 'en l’air');
  assert.equal(here(hunter(perch.x, perch.hauteurMetres, perch.z, {swimming: true})).perchoir, null, 'à la nage');
});

test('perchoir : jamais sous terre', () => {
  const perch = point('hc-corniche-haut');
  assert.equal(here(hunter(perch.x, perch.hauteurMetres, perch.z, {sousTerre: true})).perchoir, null);
  for (const item of POINTS.filter(entry => entry.rubrique === 'perchoirs' && !entry.procedural))
    assert.equal(here(hunter(item.x, item.hauteurMetres, item.z, {sousTerre: true})).perchoir, null, item.id);
});

test('perchoir : une structure de la verticalité compte quand la grille de l’île la nomme', () => {
  const [id, spec] = Object.entries(VERTICALITE.structures).find(([key]) => POINTS.some(item => item.procedural === key));
  const structureAt = () => ({id, label: spec.label, hauteur: spec.hauteur});
  const on = here(hunter(5, spec.hauteur, 5, {structureAt}));
  assert.equal(on.perchoir?.id, 'structure-' + id);
  assert.equal(here(hunter(5, spec.hauteur, 5, {structureAt, perche: false})).perchoir, null, 'pas perché au sens de la verticalité');
  assert.equal(here(hunter(5, spec.hauteur, 5, {structureAt: () => ({id: 'inconnue', label: 'x', hauteur: spec.hauteur})})).perchoir, null, 'structure hors de la grille');
  assert.equal(here(hunter(5, spec.hauteur, 5, {structureAt, sousTerre: true})).perchoir, null);
});

test('perchoir : la vue des gens baisse, la lecture du Bio-mask s’élargit', () => {
  const perch = point('hc-corniche-haut'), on = here(hunter(perch.x, perch.hauteurMetres, perch.z)), off = here(hunter(perch.x, 0, perch.z));
  const weather = {humanSight: 1, noiseCover: 0, scentFactor: 1};
  const seen = F.islesTraverseeWeatherV1(weather, F.islesLevelDesignPlayCouloirV1(RULES, null, on));
  assert.equal(seen.humanSight, RULES.perchoir.vue);
  assert.equal(seen.noiseCover, 0);
  assert.equal(F.islesTraverseeSpeedV1(F.islesLevelDesignPlayCouloirV1(RULES, null, on)), 1);
  // A corridor of the terrain held at the same time keeps its own factors; the perch scales its sight.
  const canopy = {id: 'canopee', couloir: INPUTS.traversee.couloirs.canopee};
  assert.equal(F.islesTraverseeWeatherV1(weather, F.islesLevelDesignPlayCouloirV1(RULES, canopy, on)).humanSight, canopy.couloir.vue * RULES.perchoir.vue);
  assert.equal(F.islesLevelDesignPlayCouloirV1(RULES, canopy, off), canopy, 'hors perchoir, le couloir du terrain est rendu tel quel');
  assert.equal(F.islesLevelDesignPlayCouloirV1(RULES, null, {perchoir: null, traversee: null, alarme: null, extraction: null}), null);
  const L = RULES.perchoir.lecture;
  assert.equal(F.islesLevelDesignPlayReadingV1(RULES, on), Math.min(L.maxMetres, L.baseMetres + perch.hauteurMetres * L.parMetre));
  assert.ok(F.islesLevelDesignPlayReadingV1(RULES, on) > L.baseMetres);
  assert.equal(F.islesLevelDesignPlayReadingV1(RULES, off), undefined);
  assert.equal(F.islesLevelDesignPlayReadingV1(RULES, {...on, perchoir: {...on.perchoir, hauteur: 1000}}), L.maxMetres);
});

test('embuscade : la première frappe d’en haut porte plus fort, une seule fois, sur une proie qui ne voit pas le chasseur', () => {
  const perch = point('hc-corniche-haut'), on = here(hunter(perch.x, perch.hauteurMetres, perch.z)), off = here(hunter(perch.x, 0, perch.z)), FR = RULES.perchoir.frappe;
  let state = F.createIslesLevelDesignPlayV1();
  assert.equal(F.islesLevelDesignPlayStrikeV1(RULES, state, {seconds: 0, victimSeeing: false, byHunter: true}).degats, 1, 'sans perchoir, rien');
  state = F.stepIslesLevelDesignPlayV1(RULES, state, on, 100);
  assert.equal(F.islesLevelDesignPlayStrikeReadyV1(state, 100), true);
  assert.equal(F.islesLevelDesignPlayStrikeV1(RULES, state, {seconds: 100, victimSeeing: true, byHunter: true}).degats, 1, 'la proie le voit : pas d’embuscade');
  assert.equal(F.islesLevelDesignPlayStrikeV1(RULES, state, {seconds: 100, victimSeeing: false, byHunter: false}).degats, 1, 'le coup d’un compagnon ne compte pas');
  const blow = F.islesLevelDesignPlayStrikeV1(RULES, state, {seconds: 100, victimSeeing: false, byHunter: true});
  assert.equal(blow.degats, FR.degats);
  assert.equal(blow.unseen, FR.sansTemoin ? true : undefined);
  assert.equal(blow.perchoir, perch.id);
  state = F.stepIslesLevelDesignPlayV1(RULES, blow.state, on, 101);
  assert.equal(F.islesLevelDesignPlayStrikeV1(RULES, state, {seconds: 101, victimSeeing: false, byHunter: true}).degats, 1, 'une seule fois');
  state = F.stepIslesLevelDesignPlayV1(RULES, state, on, 100 + FR.rearmeSecondes);
  assert.equal(F.islesLevelDesignPlayStrikeV1(RULES, state, {seconds: 100 + FR.rearmeSecondes, victimSeeing: false, byHunter: true}).degats, FR.degats, 'réarmée');
  // Leaving the perch: the ambush holds the time of a leap, then falls.
  let left = F.stepIslesLevelDesignPlayV1(RULES, F.stepIslesLevelDesignPlayV1(RULES, F.createIslesLevelDesignPlayV1(), on, 200), off, 200 + FR.delaiSecondes);
  assert.equal(F.islesLevelDesignPlayStrikeV1(RULES, left, {seconds: 200 + FR.delaiSecondes, victimSeeing: false, byHunter: true}).degats, FR.degats, 'pendant le bond');
  left = F.stepIslesLevelDesignPlayV1(RULES, left, off, 200 + FR.delaiSecondes + 0.5);
  assert.equal(left.embuscade, null);
  assert.equal(F.islesLevelDesignPlayStrikeV1(RULES, left, {seconds: 200 + FR.delaiSecondes + 0.5, victimSeeing: false, byHunter: true}).degats, 1, 'trop tard');
});

test('alarme : vu dans son rayon, l’alerte monte par les cinq niveaux existants', () => {
  const alarm = point('hc-chenil'), peopleRules = LIVING.people, max = peopleRules.alert.max, A = RULES.alarme;
  assert.equal(max, 5);
  assert.equal(alarm.joue, true);
  const inside = here(hunter(alarm.x + 5, 0, alarm.z));
  assert.equal(inside.alarme?.id, alarm.id);
  assert.equal(inside.alarme.dedans, true);
  let people = F.createIslesPeopleV1(7), state = F.createIslesLevelDesignPlayV1(), seconds = 50;
  const ring = (at, detected) => {
    const rung = F.islesLevelDesignPlayAlarmV1(RULES, state, at, {seconds, detected, level: F.islesPeopleAlertV1(people).level, max});
    state = rung.state;
    if (rung.level !== null) people = F.islesPeopleTrespassV1(people, peopleRules, rung.level, alarm.x, alarm.z);
    return rung;
  };
  assert.equal(ring(inside, false).level, null, 'pas vu : rien');
  assert.equal(F.islesPeopleAlertV1(people).level, 0);
  const first = ring(inside, true);
  assert.equal(first.level, A.cran);
  assert.match(first.text, /alerte 1$/);
  assert.equal(F.islesPeopleAlertV1(people).level, A.cran);
  assert.equal(F.islesPeopleAlertV1(people).x, alarm.x, 'l’alerte est centrée où elle a sonné');
  seconds += A.delaiSecondes - 1;
  assert.equal(ring(inside, true).level, null, 'pas deux fois dans le délai');
  for (let level = 2 * A.cran; level <= max; level += A.cran) { seconds += A.delaiSecondes; assert.equal(ring(inside, true).level, level); assert.equal(F.islesPeopleAlertV1(people).level, level); }
  seconds += A.delaiSecondes;
  assert.equal(ring(inside, true).level, null, 'jamais au-dessus du maximum');
  assert.equal(F.islesPeopleAlertV1(people).level, max);
  // Near, not inside: a warning and nothing else.
  const near = here(hunter(alarm.x + alarm.rayon + 10, 0, alarm.z));
  assert.equal(near.alarme?.dedans, false);
  state = F.createIslesLevelDesignPlayV1();
  assert.equal(F.islesLevelDesignPlayAlarmV1(RULES, state, near, {seconds: 0, detected: true, level: 0, max}).level, null, 'hors du rayon');
  assert.equal(here(hunter(alarm.x + A.avertirMetres + 5, 0, alarm.z)).alarme?.id === alarm.id, false, 'plus loin que la distance d’annonce');
  // The bank of Calder rises by its own step.
  const bank = point('ca-banque');
  assert.equal(F.islesLevelDesignPlayAlarmV1(RULES, state, here(hunter(bank.x, 0, bank.z)), {seconds: 0, detected: true, level: 1, max}).level, 1 + A.crans['ca-banque']);
});

test('alarme : sabotée, de jour pour un projecteur, ou tenue par une règle propre, elle ne sonne pas', () => {
  const buoys = point('sh-bouees'), sabotage = RULES.alarme.sabotages['sh-bouees'];
  assert.equal(buoys.sabotage, sabotage);
  assert.equal(here(hunter(buoys.x, 0, buoys.z)).alarme?.id, buoys.id);
  assert.notEqual(here(hunter(buoys.x, 0, buoys.z, {sabotages: [sabotage]})).alarme?.id, buoys.id, 'relais saboté : les bouées se taisent');
  const light = POINTS.find(item => item.rubrique === 'alarmes' && item.origine === 'monde');
  assert.ok(light && light.nuitSeulement, 'un projecteur du monde');
  assert.notEqual(here(hunter(light.x, 0, light.z)).alarme?.id, light.id, 'de jour');
  assert.equal(here(hunter(light.x, 0, light.z, {nuit: true})).alarme?.id, light.id, 'de nuit');
  for (const zone of POINTS.filter(item => item.rubrique === 'alarmes' && item.origine === 'vivant')) {
    assert.equal(zone.joue, false, zone.id);
    assert.ok(LIVING.people.restricted.zones[zone.zone] !== undefined, zone.id + ' : la zone interdite garde sa règle');
    assert.notEqual(here(hunter(zone.x, 0, zone.z, {nuit: true})).alarme?.id, zone.id);
  }
});

test('traversée : un trajet écrit couvre le bruit et la vue par un couloir existant', () => {
  const route = point('hc-corniche'), spec = RULES.traversee.types[route.type];
  assert.equal(route.type, 'sentier');
  assert.equal(route.forme, 'ligne');
  const [a, b] = route.ligne, mid = {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2}, length = Math.hypot(b.x - a.x, b.z - a.z);
  // Perpendicular offset: inside the half width, then outside it.
  const side = d => ({x: mid.x - (b.z - a.z) / length * d, z: mid.z + (b.x - a.x) / length * d});
  const inside = side(RULES.traversee.demiLargeurMetres - 1), outside = side(RULES.traversee.demiLargeurMetres + 5);
  const on = here(hunter(inside.x, 0, inside.z));
  assert.equal(on.traversee?.id, route.id);
  assert.equal(here(hunter(outside.x, 0, outside.z)).traversee?.id === route.id, false, 'hors du couloir');
  const couloir = F.islesLevelDesignPlayCouloirV1(RULES, null, on), weather = F.islesTraverseeWeatherV1({humanSight: 1, noiseCover: 0.2, scentFactor: 1}, couloir);
  assert.equal(weather.humanSight, spec.vue);
  assert.ok(Math.abs(weather.noiseCover - (1 - 0.8 * (1 - spec.bruit))) < 1e-9);
  assert.equal(weather.scentFactor, spec.odeur);
  assert.equal(F.islesTraverseeSpeedV1(couloir), spec.vitesse);
  // A corridor of the terrain wins over the written route.
  const stream = {id: 'riviere', couloir: INPUTS.traversee.couloirs.riviere};
  assert.equal(F.islesLevelDesignPlayCouloirV1(RULES, stream, on), stream);
  assert.equal(here(hunter(inside.x, 0, inside.z, {sousTerre: true})).traversee, null, 'pas sous terre');
  // A swim holds only when swimming; a line of roofs only when standing high.
  const swim = point('hc-lagon'), sm = swim.ligne ? {x: (swim.ligne[0].x + swim.ligne[1].x) / 2, z: (swim.ligne[0].z + swim.ligne[1].z) / 2} : swim;
  assert.equal(here(hunter(sm.x, 0, sm.z)).traversee?.id === swim.id, false);
  assert.equal(here(hunter(sm.x, 0, sm.z, {swimming: true})).traversee?.id, swim.id);
  const roofs = POINTS.find(item => item.rubrique === 'traversees' && item.type === 'toits');
  assert.equal(here(hunter(roofs.x, 0, roofs.z)).traversee?.id === roofs.id, false);
  assert.equal(here(hunter(roofs.x, 12, roofs.z)).traversee?.id, roofs.id);
  // What the terrain or another system already plays is placed but not played twice.
  for (const item of POINTS.filter(entry => entry.rubrique === 'traversees')) {
    if (RULES.traversee.existants.includes(item.type) || item.type === 'lien' || item.type === 'souterrain') assert.equal(item.joue, false, item.id);
    else assert.equal(item.joue, true, item.id);
  }
});

test('extraction : chaque sortie mène à un voyage qui existe', () => {
  const lairs = new Map(TRAVEL.lairs.map(lair => [lair.id, lair])), places = new Map(Object.values(BIBLE.zones).flatMap(zone => zone.places.map(place => [place.id, place])));
  const exits = POINTS.filter(item => item.rubrique === 'extraction');
  assert.ok(exits.length >= ISLANDS.length);
  for (const exit of exits) {
    const cible = exit.cible;
    assert.ok(cible, exit.id);
    if (cible.genre === 'repaire') { assert.equal(lairs.get(cible.lair)?.island, exit.island, exit.id); assert.equal(cible.ship, lairs.get(cible.lair).ship); }
    else if (cible.genre === 'voie') { assert.equal(places.get(cible.point)?.point, 'transport', exit.id); assert.equal(cible.vaisseau, !TRAVEL.forbiddenIslands.includes(exit.island)); }
    else if (cible.genre === 'vaisseau') {
      assert.equal(cible.commande, RULES.extraction.commande);
      assert.ok(!TRAVEL.forbiddenIslands.includes(exit.island), exit.id);
      // The existing call accepts there: open sky, no alert, a lair discovered where the ship lands.
      const lair = TRAVEL.lairs.find(item => item.ship && !TRAVEL.forbiddenIslands.includes(item.island));
      const called = F.callIslesHunterShipV1(F.createIslesHunterTravelV1(), TRAVEL, {timeSeconds: 0, x: exit.x, z: exit.z, island: exit.island, openSky: true, alert: 0, busy: false, lairTier: 1}, [lair.id]);
      assert.equal(called.accepted, true, exit.id + ' : ' + called.message);
    } else { assert.ok(TRAVEL.forbiddenIslands.includes(exit.island), exit.id); assert.ok(cible.lair === null || lairs.get(cible.lair)?.island === exit.island, exit.id); }
    const at = here(hunter(exit.x, 0, exit.z));
    assert.ok(at.extraction, exit.id + ' : la sortie se lit sur place');
    assert.equal(here(hunter(exit.x, 0, exit.z, {sousTerre: true})).extraction, null, exit.id + ' : pas sous terre');
  }
  // Halcyon Cay: the boat (ship call), the swim, the lair where the ship does not land.
  assert.equal(point('hc-bateau').cible.genre, 'vaisseau');
  assert.deepEqual(point('halcyon-aven').cible, {genre: 'repaire', lair: 'halcyon-aven', ship: false});
});

test('ligne du HUD : une seule, la plus pressante, en français', () => {
  const context = {maskWorn: true, alert: 0, maxAlert: TRAVEL.call.maxAlert, strikeReady: true, lairName: id => TRAVEL.lairs.find(lair => lair.id === id)?.name ?? id};
  const line = (at, over = {}) => F.islesLevelDesignPlayLineV1(RULES, at, {...context, ...over});
  const perch = point('hc-corniche-haut'), on = here(hunter(perch.x, perch.hauteurMetres, perch.z));
  assert.equal(line(on), 'Perchoir · Corniche nord · 18 m · vue sur ' + perch.domine + ' · embuscade prête');
  assert.equal(line(on, {maskWorn: false, strikeReady: false}), 'Perchoir · Corniche nord · 18 m · vue sur ' + perch.domine, 'le perchoir se lit sans masque');
  const exit = point('hc-bateau'), atExit = here(hunter(exit.x, 0, exit.z));
  assert.equal(line(atExit), 'Extraction · ' + exit.label + ' · ' + RULES.extraction.touche + ' : appeler le vaisseau');
  assert.match(line(atExit, {alert: TRAVEL.call.maxAlert + 1}), /perdez l’alerte/);
  const lair = point('halcyon-aven');
  assert.match(line(here(hunter(lair.x, 0, lair.z))), /repaire · le vaisseau ne s’y pose pas$/);
  const alarm = point('hc-chenil'), inAlarm = here(hunter(alarm.x, 0, alarm.z));
  assert.match(line(inAlarm), /^Bio-mask · alarme · Chiens du chenil · être vu ici monte l’alerte de 1$/);
  assert.equal(line({...inAlarm, extraction: null, perchoir: null, traversee: null}, {maskWorn: false}), null, 'l’alarme est une lecture du masque');
  const near = here(hunter(alarm.x + alarm.rayon + 20, 0, alarm.z));
  assert.match(line({...near, traversee: null, extraction: null, perchoir: null}), /^Bio-mask · alarme à \d+ m · Chiens du chenil$/);
  assert.equal(line({perchoir: null, traversee: null, alarme: null, extraction: null}), null);
  for (const spec of Object.values(RULES.traversee.types)) if (spec.etat !== 'aucun') assert.match(spec.indice, /^Bio-mask · /);
});

test('carte : perchoirs situés et sorties de l’île, sans les structures que le monde pose', () => {
  const marks = F.islesLevelDesignPlayMarksV1(POINTS, 'halcyon-cay');
  assert.ok(marks.some(mark => mark.label === 'Perchoir · Corniche nord (18 m)' && mark.tone === 'site'));
  assert.ok(marks.some(mark => mark.label.startsWith('Extraction · ') && mark.tone === 'lair'));
  assert.ok(!marks.some(mark => /château d’eau/.test(mark.label)));
  assert.deepEqual(F.islesLevelDesignPlayMarksV1(POINTS, null), []);
});

test('hôte : il lie la grille à l’alerte, au couloir et à la frappe', () => {
  const host = F.createIslesLevelDesignPlayHostV1(SITES), perch = point('hc-corniche-haut'), alarm = point('hc-chenil');
  assert.equal(host.points.length, POINTS.length);
  const step = (x, y, z, seconds, over = {}) => host.step({actor: {x, y, z, grounded: true, swimming: false}, seconds, inside: false, nuit: false, heightAt: tower(x, z, y), propAt: null, couloir: null, ...over});
  const couloir = step(perch.x, perch.hauteurMetres, perch.z, 10);
  assert.equal(couloir?.couloir.vue, RULES.perchoir.vue);
  assert.equal(host.etat().embuscade, perch.id);
  assert.ok(host.lecture() > RULES.perchoir.lecture.baseMetres);
  assert.match(host.ligne(false, 10), /^Perchoir · Corniche nord · 18 m/);
  const blow = host.frappe(10, false, true);
  assert.equal(blow.degats, RULES.perchoir.frappe.degats);
  assert.match(blow.text, /^Embuscade d’en haut · Corniche nord$/);
  assert.equal(host.frappe(11, false, true).degats, 1);
  assert.equal(step(perch.x, perch.hauteurMetres, perch.z, 12, {inside: true}), null, 'sous terre : ni perchoir ni couloir');
  // Seen inside the alarm: the alert of the people rises.
  step(alarm.x, 0, alarm.z, 30);
  const people = F.createIslesPeopleV1(3), seen = {...people, people: [{id: 'garde', dead: false, seeing: true}]};
  assert.equal(host.alarm(people, LIVING.people, 30).text, null, 'personne ne le voit');
  const rung = host.alarm(seen, LIVING.people, 30);
  assert.equal(F.islesPeopleAlertV1(rung.people).level, RULES.alarme.cran);
  assert.match(rung.text, /Chiens du chenil · alerte 1/);
  assert.ok(host.marques(perch.x, perch.z).some(mark => mark.label.startsWith('Perchoir · Corniche nord')));
});
