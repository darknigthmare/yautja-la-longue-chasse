// Lot AP (Story ISLES-LOT-AP) · le combat de Hale (I-MP-08) lu jusqu'au bout : la lame à 22 ou 30, le tir F, les dégâts
// reçus par source ; le plan de chasse sur un îlot ; l'invite d'épreuve retirée pendant un combat de boss.
// Doc : docs/campagne/ISLES_LOT_AP_LAME_PLAN_ILOTS_20261220.md. Valeurs lues dans les données ; aucun hasard, aucune horloge.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInteractPriorityV1";
export * from "./app/game/isles/islesLevelDesignV1";
export * from "./app/game/isles/islesLevelDesignPlayV1";
export * from "./app/game/isles/islesLevelDesignPlayMapV1";
export * from "./app/game/isles/islesLevelDesignPlayHostV1";
export * from "./app/game/isles/islesBibleSuiteHostV1";
export * from "./app/game/isles/islesEquipmentV268";
export {ISLES_SUITE_TRIALS_V1} from "./app/game/isles/islesBibleSuiteTrialsV1";
export {WEAPONS, ARMORS} from "./app/game/data";
export {hunterMeleeWeaponFor} from "./app/game/systems/huntSystems";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesInteractPriorityV1'), MAP = json('islesLevelDesignPlayMapV1'), PLAY = json('islesLevelDesignPlayV1'), GRID = json('islesLevelDesignV1');
const SOURCE = json('islesArchipelagoV1'), BIBLE = json('islesBibleWorldV1'), TRAVEL = json('islesHunterTravelV1'), BOSSES = json('islesBossesV1');
const MODE = readFileSync('app/game/IslesModeV1.tsx', 'utf8');
const SITES = F.createArchipelagoWorldV1(SOURCE).sites.map(site => ({id: site.id, x: site.x, z: site.z}));
const INPUTS = F.islesLevelDesignPlayInputsV1(), WORLD = {sites: SITES, places: BIBLE.zones, travel: TRAVEL};
const ISLANDS = F.islesLevelDesignIslandsV1(SOURCE).map(island => island.id);
/** The islets of the Bible world (role `islet`), each land once, in the order of the data. */
const ISLETS = [...new Set(Object.values(BIBLE.zones).filter(zone => zone.role === 'islet').map(zone => zone.island))];
/** The points of the grid of one land, placed by the rule of the grid in play (the one lot AN calls for the islets). */
const pointsOf = land => F.islesLevelDesignPlayIslandPointsV1(PLAY, GRID, INPUTS, WORLD, F.islesLevelDesignIslandV1(GRID, INPUTS, land));
const anchor = zone => SITES.find(site => site.id === zone);

// ---- 1. Le combat de Hale : ce que mesure la recette s'explique par les règles des armes.

test('lame 22 ou 30 : la lance lancée, la frappe revient aux lames de poignet ; ramassée, à la lance (règle écrite, inchangée)', () => {
  const stick = F.WEAPONS.find(weapon => weapon.id === 'combistick'), blades = F.WEAPONS.find(weapon => weapon.id === 'wristblades');
  assert.equal(stick.ammo, 1, 'une seule lance');
  assert.equal(F.hunterMeleeWeaponFor('combistick', stick.ammo), 'combistick');
  assert.equal(F.hunterMeleeWeaponFor('combistick', 0), 'wristblades');
  // Les deux valeurs de la recette (lot AO : 22 puis 30) sont les dégâts de base des deux armes, armure à 1.
  assert.equal(blades.damage, 22); assert.equal(stick.damage, 30);
});

test('tir F, lance en main : un seul lancer ; les F suivants sont refusés faute de munition (ce n’est pas un tir manqué)', () => {
  const loadout = {weaponIds: ['combistick', 'wristblades'], gearIds: [], armorId: F.ARMORS[0].id};
  const equipment = F.createIslesEquipmentV268(loadout);
  const actor = {x: 0, y: 0, z: 0, facing: 0, running: false, grounded: true};
  // Hale à 12 m dans l'axe, immobile, à la hauteur du chasseur (rayon de touche des cibles du mode).
  const hale = {id: 'boss', x: 0, y: 0, z: 12, dead: false, health: 500};
  const step = (more = {}) => F.stepIslesEquipmentV268(equipment, {dt: 1 / 60, actor, loadout, targets: [hale], clear: () => true, visible: () => true, health: 100, maxHealth: 100,
    melee: false, firePressed: false, fireHeld: false, moving: false, ...more});
  const hits = [], fired = [];
  for (let shot = 0; shot < 8; shot++) {
    const first = step({firePressed: true}); fired.push(first.fired.length); hits.push(...first.hits);
    for (let i = 0; i < 90; i++) hits.push(...step().hits);
  }
  assert.deepEqual(fired, [1, 0, 0, 0, 0, 0, 0, 0], 'un lancer, puis sept refus');
  assert.equal(hits.filter(hit => hit.targetId === 'boss' && hit.amount > 0).length, 1);
  assert.equal(hits[0].amount, F.WEAPONS.find(weapon => weapon.id === 'combistick').damage);
  assert.equal(equipment.ammo.combistick, 0);
  assert.match(equipment.message, /munitions insuffisantes/);
  const melee = () => F.islesMeleeWeaponForV283(equipment, loadout.weaponIds[equipment.selected]);
  const spear = equipment.projectiles.find(p => p.dropped && p.weapon === 'combistick');
  assert.ok(spear);
  assert.equal(melee(), 'wristblades');
  step({melee: true});
  assert.equal(equipment.melee.profile?.weaponId, 'wristblades');
  for (let i = 0; i < 90; i++) step();
  actor.x = spear.x; actor.z = spear.z;
  step();
  assert.equal(equipment.ammo.combistick, 1);
  assert.equal(melee(), 'combistick');
  step({melee: true});
  assert.equal(equipment.melee.profile?.weaponId, 'combistick');
});

test('dégâts reçus par source : bêtes, humains, chutes, eau et le reste ont chacun leur ligne ; « autre » reste la dernière', () => {
  const sources = RULES.damageSources;
  for (const name of ['boss', 'froid', 'bete', 'humain', 'chasseur', 'chute', 'eau', 'infestation', 'evenement']) assert.ok(sources.includes(name), name);
  assert.equal(sources.at(-1), 'autre'); assert.equal(new Set(sources).size, sources.length);
  const ledger = F.createIslesDamageLedgerV1(RULES);
  assert.equal(F.recordIslesDamageV1(ledger, 'bete', 18, 'ours-polaire'), 18);
  F.recordIslesDamageV1(ledger, 'bete', 18, 'ours-polaire'); F.recordIslesDamageV1(ledger, 'bete', 6, 'loup'); F.recordIslesDamageV1(ledger, 'boss', 28);
  F.recordIslesDamageV1(ledger, 'bete', 0, 'loup'); F.recordIslesDamageV1(ledger, 'bete', -3, 'loup');
  assert.equal(ledger.by.bete, 42); assert.equal(ledger.by.boss, 28); assert.equal(ledger.total, 70);
  assert.deepEqual(ledger.detail, {'bete:ours-polaire': {amount: 36, hits: 2}, 'bete:loup': {amount: 6, hits: 1}});
  // Le coup rendu est inchangé : le registre compte, il ne change aucune règle.
  assert.equal(F.recordIslesDamageV1(ledger, 'inconnue', 5), 5); assert.equal(ledger.by.autre, 5);
  const shares = F.islesDamageSharesV1(ledger, 100);
  assert.equal(shares.bete.amount, 42); assert.equal(shares.autre.amount, 30, 'le non-vu reste sous « autre »');
  assert.ok(Math.abs(Object.values(shares).reduce((sum, item) => sum + item.share, 0) - 1) < 1e-9);
});

test('branchement dans le mode : chaque perte de vie du chasseur passe par le registre, sans changer la valeur retirée', () => {
  const losses = MODE.split('\n').filter(line => /living\.health\s*-=/.test(line));
  assert.ok(losses.length >= 15, 'lignes « living.health -= » : ' + losses.length);
  for (const line of losses) assert.match(line, /living\.health\s*-=\s*recordIslesDamageV1\(damageLedger,/, line.trim().slice(0, 140));
  assert.match(MODE, /recordIslesDamageV1\(damageLedger, ?"bete", ?hudHitV1\(receiveHunterHitV3\(event\.damage, ?"animal:" ?\+ ?event\.animalId\)/);
  // Valeurs de Hale non touchées (PV, dégâts, portées, délais).
  assert.equal(BOSSES.bosses.hale.health, 600); assert.equal(BOSSES.bosses.hale.choice.leaveMeters, 80);
});

// ---- 2. Le plan de chasse sur un îlot.

test('îlots : chacun a ses zones, son ancre dans le monde et au moins un perchoir posé sur un lieu', () => {
  assert.ok(ISLETS.length >= 5);
  for (const land of ISLETS) {
    assert.ok(!ISLANDS.includes(land), land + ' n’est pas une des quinze îles');
    const zones = F.islesLevelDesignZonesV1(INPUTS, land);
    assert.ok(zones.length > 0 && zones.every(zone => anchor(zone.id)), land + ' : zones ancrées');
    assert.ok(pointsOf(land).some(point => point.rubrique === 'perchoirs' && point.joue && point.precis), land + ' : un perchoir');
  }
});

test('terre d’une zone : les quinze îles, puis toute terre dont la grille est posée en jeu (îlots) ; rien de plus', () => {
  const islandPoints = ISLANDS.flatMap(pointsOf), isletPoints = ISLETS.flatMap(pointsOf);
  const before = F.islesLevelDesignPlayLandOfZoneV1(INPUTS, islandPoints);
  // La règle d'avant le lot (quinze îles) : aucune zone d'îlot n'a de terre, le plan n'y est pas dessiné.
  for (const land of ISLETS) for (const zone of F.islesLevelDesignZonesV1(INPUTS, land)) assert.equal(before.get(zone.id), undefined, zone.id);
  for (const land of ISLANDS) for (const zone of F.islesLevelDesignZonesV1(INPUTS, land)) assert.equal(before.get(zone.id), land);
  const after = F.islesLevelDesignPlayLandOfZoneV1(INPUTS, [...islandPoints, ...isletPoints]);
  for (const land of ISLETS) for (const zone of F.islesLevelDesignZonesV1(INPUTS, land)) assert.equal(after.get(zone.id), land, zone.id);
  for (const land of ISLANDS) for (const zone of F.islesLevelDesignZonesV1(INPUTS, land)) assert.equal(after.get(zone.id), land);
  assert.equal(after.size, before.size + ISLETS.reduce((sum, land) => sum + F.islesLevelDesignZonesV1(INPUTS, land).length, 0));
});

test('plan d’un îlot : le chasseur à son ancre, ses perchoirs sont sur le plan, numérotés et nommés ; ceux des autres terres n’y sont pas', () => {
  const all = [...ISLANDS, ...ISLETS].flatMap(pointsOf), lands = F.islesLevelDesignPlayLandOfZoneV1(INPUTS, all);
  for (const land of ISLETS) {
    const zone = F.islesLevelDesignZonesV1(INPUTS, land)[0], at = anchor(zone.id);
    const island = F.islesLevelDesignPlayLandAtV1(SITES, lands, at.x + 3, at.z - 2);
    assert.equal(island, land);
    const known = F.islesLevelDesignPlayMapKnownV1(MAP, all, island, new Set());
    const plan = F.islesLevelDesignPlayMapV1(MAP, known, {island, ancres: SITES.filter(site => lands.get(site.id) === island), chasseur: {x: at.x + 3, z: at.z - 2}, sabotages: [], nuit: false});
    assert.ok(plan, land); assert.equal(plan.island, land); assert.equal(plan.vide, null);
    const perches = pointsOf(land).filter(point => point.rubrique === 'perchoirs' && point.joue && point.precis && !point.procedural);
    for (const perch of perches) {
      const mark = plan.marques.find(item => item.id === perch.id);
      assert.ok(mark, perch.id + ' sur le plan'); assert.ok(mark.u >= 0 && mark.u <= 1 && mark.v >= 0 && mark.v <= 1);
      assert.ok(plan.proches.some(line => line.id === perch.id && line.texte.includes(perch.label)), perch.id + ' nommé');
    }
    assert.ok(plan.marques.every(mark => all.find(point => point.id === mark.id && point.island === land)), 'aucune marque d’une autre terre');
    assert.ok(plan.chasseur.dedans, 'le chasseur est dans le cadre');
    assert.ok(plan.legende.some(line => line.rubrique === 'perchoirs' && line.nombre === perches.length));
  }
});

test('hôte : sur chaque terre dont il a posé la grille, la carte rend le plan de cette terre ; loin de toute zone connue, la règle d’avant', () => {
  const host = F.createIslesLevelDesignPlayHostV1(SITES);
  const stepAt = at => host.step({actor: {x: at.x, y: 0, z: at.z, grounded: true, swimming: false}, seconds: 0, inside: false, nuit: false, heightAt: () => 0, propAt: null, couloir: null});
  const lands = [...new Set(host.points.map(point => point.island))];
  // Les îlots sont dans la grille de l'hôte dès que les données le disent (`ilots` de islesLevelDesignPlayV1.json, lot AN).
  const hosted = lands.filter(land => ISLETS.includes(land));
  assert.equal(hosted.length > 0, (PLAY.ilots?.roles ?? []).includes('islet'), 'îlots de l’hôte : ' + hosted.join(', '));
  for (const land of lands) {
    const at = anchor(F.islesLevelDesignZonesV1(INPUTS, land)[0].id); stepAt(at);
    const plan = host.carte(false);
    assert.ok(plan, land); assert.equal(plan.island, land);
    for (const point of host.points.filter(item => item.island === land && item.rubrique === 'perchoirs' && item.joue && item.precis && !item.procedural))
      assert.ok(plan.marques.some(mark => mark.id === point.id), point.id);
    assert.deepEqual(host.marques(at.x, at.z).length, F.islesLevelDesignPlayMarksV1(host.points, land).length, land);
  }
  // Une terre sans grille posée : pas de plan (inchangé).
  for (const land of ISLETS.filter(item => !lands.includes(item))) { stepAt(anchor(F.islesLevelDesignZonesV1(INPUTS, land)[0].id)); assert.equal(host.carte(false), null, land); }
  assert.match(readFileSync('app/game/isles/islesLevelDesignPlayHostV1.ts', 'utf8'), /islesLevelDesignPlayLandOfZoneV1\(inputs, points\)/);
});

// ---- 3. L'invite d'épreuve pendant un combat de boss.

const zoneAt = id => { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0; return {x: (h % 997) * 400, z: ((h >> 10) % 997) * 400}; };
const SUITE_ZONES = ['calder', 'frost-isle'].flatMap((island, i) => [0, 1].map(k => ({id: island + '.' + k, island, x: i * 10000 + k * 300, z: 0, radius: 80})));
const TRIAL = F.ISLES_SUITE_TRIALS_V1.trials.find(trial => trial.id === 'toits-de-calder');
const RING = (() => { const a = zoneAt(TRIAL.zone), r = TRIAL.rings[0]; return {x: a.x + r.at[0], y: r.h, z: a.z + r.at[1]}; })();
const suiteInput = (more = {}) => ({dt: 1, nowSeconds: 5000, worldHours: 22, hour: 22, night: true, weather: 'clair', alertOf: () => 0, island: 'calder', zoneAt,
  hunter: {x: RING.x, y: RING.y, z: RING.z, grounded: false, cloaked: false, health: 1}, honor: 0, badBlood: false, reputation: 1, visited: ['calder'],
  discoveredLairs: [], openIslands: ['calder'], missionsDone: {}, storyFlags: [], ...more});
const freshSuite = () => F.createIslesBibleSuiteV1(undefined, {worldSeed: 7, zones: SUITE_ZONES});
const PROMPT = /commencer l’épreuve/;

test('invite d’épreuve : au premier anneau elle s’affiche et G lance l’épreuve (règle gardée quand l’épreuve est permise)', () => {
  for (const offered of [undefined, true]) {
    const extra = offered === undefined ? {} : {trialOffered: offered};
    let r = F.stepIslesBibleSuiteV1(freshSuite(), suiteInput(extra));
    assert.match(r.out.hud.hint ?? '', PROMPT); assert.match(r.out.hud.hint, /Les toits de Calder/);
    r = F.stepIslesBibleSuiteV1(r.state, suiteInput({nowSeconds: 5001, interact: true, ...extra}));
    assert.equal(r.state.run.phase, 'running');
  }
});

test('invite d’épreuve : épreuve refusée (combat de boss), aucune invite et G ne lance rien ; l’anneau de départ reste dessiné', () => {
  let r = F.stepIslesBibleSuiteV1(freshSuite(), suiteInput({trialOffered: false}));
  assert.doesNotMatch(r.out.hud.hint ?? '', PROMPT);
  assert.ok(r.out.render.trialRings.some(item => item.trialId === TRIAL.id && item.start), 'anneau de départ visible');
  r = F.stepIslesBibleSuiteV1(r.state, suiteInput({nowSeconds: 5001, interact: true, trialOffered: false}));
  assert.notEqual(r.state.run.phase, 'running'); assert.doesNotMatch(r.out.hud.hint ?? '', PROMPT);
  assert.ok(!r.out.notes.some(note => /Épreuve/.test(note)));
  // Le combat fini, l'invite revient au pas suivant.
  r = F.stepIslesBibleSuiteV1(r.state, suiteInput({nowSeconds: 5002}));
  assert.match(r.out.hud.hint ?? '', PROMPT);
});

test('invite d’épreuve : une épreuve déjà lancée continue pendant le combat (seul le départ est retiré)', () => {
  let r = F.stepIslesBibleSuiteV1(freshSuite(), suiteInput({interact: true}));
  assert.equal(r.state.run.phase, 'running');
  r = F.stepIslesBibleSuiteV1(r.state, suiteInput({nowSeconds: 5001, trialOffered: false}));
  assert.equal(r.state.run.phase, 'running'); assert.ok(r.out.hud.trial);
});

test('branchement dans le mode : l’invite suit la même règle que la touche (islesInteractAmbientV1)', () => {
  assert.equal(RULES.trialDuringBossFight, false);
  assert.deepEqual(F.islesInteractAmbientV1(RULES, null, true), {vehicle: true, trial: false});
  assert.match(MODE, /interact: gFree && gTrial, trialOffered: gTrial, holding: held\("KeyG"\)/);
});
