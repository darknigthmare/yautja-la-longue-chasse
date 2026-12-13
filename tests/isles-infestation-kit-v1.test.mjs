import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationKitV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const K = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const data = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8'));
const ACID = data.acid, FIRE = data.fire, TRACKER = data.tracker;
const NEAR = 1, STEP = 0.1, EPS = 1e-9;
/** Enough killing blows on a large creature to ruin an ordinary blade and breach a light armour. */
const BLOWS = 30;
const cut = (more = {}) => ({weaponId: 'wristblades', contact: 'blade', size: 'humain', killed: false, distance: NEAR, armorId: 'hunter', ...more});
const close = (a, b, message) => assert.ok(Math.abs(a - b) < EPS, (message ?? '') + ' : ' + a + ' ≠ ' + b);

test('les règles exportées sont celles du fichier de données', () => {
  assert.deepEqual(K.ISLES_INFESTATION_KIT_RULES_V1.acid, ACID);
  assert.deepEqual(K.ISLES_INFESTATION_KIT_RULES_V1.fire, FIRE);
  assert.deepEqual(K.ISLES_INFESTATION_KIT_RULES_V1.tracker, TRACKER);
});

test('sang acide : un coup de lame ronge la lame selon la taille et la résistance de l’arme', () => {
  const wear = K.createInfestationWearV1();
  const hit = K.applyInfestationAcidV1(wear, ACID, cut());
  close(hit.bladeLoss, ACID.volume.humain * (1 - ACID.weaponResistance.wristblades), 'perte de la lame');
  close(K.infestationBladeIntegrityV1(hit.state, 'wristblades'), 1 - hit.bladeLoss);
  assert.ok(hit.events.includes('blade-etched'));
  assert.deepEqual(wear, K.createInfestationWearV1(), 'l’état d’entrée n’est pas modifié');
  const big = K.applyInfestationAcidV1(wear, ACID, cut({size: 'reine'}));
  assert.ok(big.bladeLoss > hit.bladeLoss, 'une reine ronge plus');
  const lance = K.applyInfestationAcidV1(wear, ACID, cut({weaponId: 'combistick'}));
  assert.ok(lance.bladeLoss < hit.bladeLoss / 2, 'la lance du rite résiste');
  const unknown = K.applyInfestationAcidV1(wear, ACID, cut({weaponId: 'arme-inconnue', size: 'taille-inconnue'}));
  close(unknown.bladeLoss, ACID.volume.default * (1 - ACID.weaponResistance.default), 'entrées par défaut');
});

test('sang acide : le coup qui tue éclabousse davantage ; un tir à distance ne touche pas le sang', () => {
  const wear = K.createInfestationWearV1();
  const wound = K.applyInfestationAcidV1(wear, ACID, cut()), kill = K.applyInfestationAcidV1(wear, ACID, cut({killed: true}));
  close(kill.bladeLoss, wound.bladeLoss * ACID.killBurst);
  for (const contact of ['projectile', 'status']) {
    const shot = K.applyInfestationAcidV1(wear, ACID, cut({contact, weaponId: 'plasma-caster', killed: true}));
    assert.equal(shot.bladeLoss, 0); assert.equal(shot.armorLoss, 0); assert.equal(shot.state, wear, contact + ' : état inchangé');
  }
  const thrown = K.applyInfestationAcidV1(wear, ACID, cut({contact: 'throw'}));
  close(thrown.bladeLoss, wound.bladeLoss * ACID.contactShare.throw);
  assert.equal(thrown.armorLoss, 0, 'une arme lancée n’expose pas l’armure');
});

test('sang acide : l’armure n’est rongée qu’à bout de bras, selon l’armure portée', () => {
  const wear = K.createInfestationWearV1();
  const near = K.applyInfestationAcidV1(wear, ACID, cut({distance: 0}));
  close(near.armorLoss, ACID.volume.humain * ACID.armor.share * (1 - ACID.armor.resistance.hunter));
  assert.equal(K.applyInfestationAcidV1(wear, ACID, cut({distance: ACID.armor.splashMeters})).armorLoss, 0);
  assert.equal(K.applyInfestationAcidV1(wear, ACID, cut({distance: NaN})).armorLoss, 0);
  const scout = K.applyInfestationAcidV1(wear, ACID, cut({distance: 0, armorId: 'scout'})), heavy = K.applyInfestationAcidV1(wear, ACID, cut({distance: 0, armorId: 'berserker'}));
  assert.ok(scout.armorLoss > near.armorLoss && near.armorLoss > heavy.armorLoss);
  assert.equal(near.hunterDamage, 0, 'armure intacte : rien ne traverse');
});

test('sang acide : lame avertie puis ruinée, armure percée, et l’acide traverse', () => {
  let wear = K.createInfestationWearV1();
  const seen = new Set(), messages = new Set();
  let through = 0;
  for (let blow = 0; blow < BLOWS; blow++) {
    const hit = K.applyInfestationAcidV1(wear, ACID, cut({weaponId: 'sword', size: 'gros', killed: true, distance: 0, armorId: 'scout'}));
    hit.events.forEach(event => seen.add(event)); if (hit.message) messages.add(hit.message);
    through += hit.hunterDamage; wear = hit.state;
  }
  for (const event of ['blade-warning', 'blade-ruined', 'armor-etched', 'armor-breached']) assert.ok(seen.has(event), event);
  assert.ok(through > 0, 'une armure percée laisse passer l’acide');
  assert.equal(K.infestationBladeIntegrityV1(wear, 'sword'), 0);
  assert.ok(wear.armor >= 0);
  assert.equal(K.infestationBladeDamageMultiplierV1(wear, ACID, 'sword'), ACID.blade.ruinedDamageMultiplier);
  assert.equal(K.infestationBladeDamageMultiplierV1(wear, ACID, 'combistick'), 1, 'une lame intacte frappe à plein');
  close(K.infestationArmorDamageMultiplierV1(wear, ACID), 1 + (1 - wear.armor) * ACID.armor.maxExtraDamage);
  assert.equal(K.infestationArmorDamageMultiplierV1(K.createInfestationWearV1(), ACID), 1);
  assert.ok([...messages].every(line => /acide/i.test(line)), 'messages en français');
  // Each threshold is announced once.
  const again = K.applyInfestationAcidV1(wear, ACID, cut({weaponId: 'sword', distance: 0}));
  assert.ok(!again.events.includes('blade-ruined') && !again.events.includes('armor-breached'));
});

test('sang acide : la lame rongée frappe moins fort, de façon monotone ; la forge répare', () => {
  let wear = K.createInfestationWearV1(), last = 1;
  for (let i = 0; i < 10; i++) {
    wear = K.applyInfestationAcidV1(wear, ACID, cut()).state;
    const now = K.infestationBladeDamageMultiplierV1(wear, ACID, 'wristblades');
    assert.ok(now < last && now >= ACID.blade.ruinedDamageMultiplier); last = now;
  }
  const mended = K.repairInfestationWearV1(wear, ACID, 1);
  assert.ok(K.infestationBladeIntegrityV1(mended, 'wristblades') > K.infestationBladeIntegrityV1(wear, 'wristblades'));
  const whole = K.repairInfestationWearV1(wear, ACID, 3600);
  assert.deepEqual(whole, K.createInfestationWearV1(), 'réparation complète : état neuf');
  assert.equal(K.repairInfestationWearV1(wear, ACID, 0), wear);
  assert.equal(K.repairInfestationWearV1(wear, ACID, NaN), wear);
});

test('sang acide : l’usure sauvegardée est relue, une valeur douteuse est refusée', () => {
  const wear = K.applyInfestationAcidV1(K.createInfestationWearV1(), ACID, cut({distance: 0})).state;
  assert.deepEqual(K.normalizeInfestationWearV1(JSON.parse(JSON.stringify(wear))), wear);
  assert.deepEqual(K.normalizeInfestationWearV1({version: 1, blades: {sword: 7}, armor: -3}), {version: 1, blades: {sword: 1}, armor: 0});
  for (const bad of [null, 3, [], {version: 2, blades: {}, armor: 1}, {version: 1, blades: [], armor: 1}, {version: 1, blades: {a: 'x'}, armor: 1}, {version: 1, blades: {}, armor: NaN}])
    assert.equal(K.normalizeInfestationWearV1(bad), null);
});

const flame = (targets, more = {}) => ({dt: STEP, firing: true, x: 0, z: 0, facing: 0, targets, ...more});
const ahead = (kind, meters, more = {}) => ({id: kind + '-' + meters, kind, x: 0, z: meters, ...more});

test('lance-braise : brûle résine, œufs et nids dans le cône, selon les données', () => {
  const tool = K.createInfestationFireToolV1(FIRE);
  assert.equal(tool.fuel, FIRE.fuelSeconds);
  const step = K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 3), ahead('egg', 4), ahead('nest', 5), ahead('creature', 2),
    {id: 'derriere', kind: 'egg', x: 0, z: -3}, {id: 'loin', kind: 'egg', x: 0, z: FIRE.rangeMeters + 2}, {id: 'cote', kind: 'egg', x: 5, z: 1}]));
  const by = Object.fromEntries(step.burns.map(burn => [burn.targetId, burn.amount]));
  close(by['resin-3'], FIRE.damagePerSecond.resin * STEP); close(by['egg-4'], FIRE.damagePerSecond.egg * STEP);
  close(by['nest-5'], FIRE.damagePerSecond.nest * STEP); close(by['creature-2'], FIRE.damagePerSecond.creature * STEP);
  for (const out of ['derriere', 'loin', 'cote']) assert.equal(by[out], undefined, out + ' est hors du cône');
  close(step.state.fuel, FIRE.fuelSeconds - STEP);
  assert.deepEqual(step.events, ['ignite']);
  assert.equal(step.noiseMeters, FIRE.noiseMeters); assert.equal(step.lightMeters, FIRE.lightMeters);
  assert.equal(tool.fuel, FIRE.fuelSeconds, 'état d’entrée intact');
});

test('lance-braise : la pluie et l’eau l’affaiblissent ; un obstacle arrête la flamme', () => {
  const tool = K.createInfestationFireToolV1(FIRE);
  const dry = K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 3)])).burns[0].amount;
  const rain = K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 3)], {raining: true})).burns[0].amount;
  const wet = K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 3, {wet: true})], {raining: true})).burns[0].amount;
  close(rain, dry * FIRE.rainMultiplier); close(wet, dry * FIRE.rainMultiplier * FIRE.wetMultiplier);
  assert.equal(K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 3)], {clear: () => false})).burns.length, 0);
});

test('lance-braise : ne brûle jamais un hôte, un protégé, ni la résine qui retient un hôte', () => {
  const tool = K.createInfestationFireToolV1(FIRE);
  const step = K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 2, {holdsHost: true}), ahead('nest', 3, {holdsHost: true}),
    ahead('host', 2.5), ahead('creature', 3.5, {protected: true}), ahead('civil', 4), ahead('egg', 4.5, {dead: true})]));
  assert.deepEqual(step.burns, []);
  assert.deepEqual(step.spared, ['resin-2', 'nest-3']);
  assert.match(step.message, /hôte/);
});

test('lance-braise : le carburant s’épuise, la flamme s’éteint, le repaire recharge', () => {
  let tool = K.createInfestationFireToolV1(FIRE), total = 0, events = [];
  for (let i = 0; i < FIRE.fuelSeconds / STEP + 20; i++) {
    const step = K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 3)]));
    total += step.burns.reduce((sum, burn) => sum + burn.amount, 0); events.push(...step.events); tool = step.state;
  }
  assert.equal(tool.fuel, 0); assert.equal(tool.burning, false);
  assert.ok(Math.abs(total - FIRE.fuelSeconds * FIRE.damagePerSecond.resin) < 1e-6, 'toute la flamme, pas plus');
  assert.equal(events.filter(event => event === 'ignite').length, 1); assert.equal(events.filter(event => event === 'extinguish').length, 1);
  const empty = K.stepInfestationFireToolV1(tool, FIRE, flame([ahead('resin', 3)]));
  assert.deepEqual(empty.burns, []); assert.match(empty.message, /vide/);
  const locked = K.stepInfestationFireToolV1(K.createInfestationFireToolV1(FIRE), FIRE, flame([ahead('resin', 3)], {locked: true}));
  assert.deepEqual(locked.burns, []); assert.equal(locked.state.fuel, FIRE.fuelSeconds);
  const stop = K.stepInfestationFireToolV1({fuel: 5, burning: true}, FIRE, flame([], {firing: false}));
  assert.deepEqual(stop.events, ['extinguish']); assert.equal(stop.state.fuel, 5);
  const full = K.refuelInfestationFireToolV1(tool, FIRE, 3600);
  assert.equal(full.fuel, FIRE.fuelSeconds);
  close(K.refuelInfestationFireToolV1(tool, FIRE, 1).fuel, FIRE.refuelPerSecond);
});

const run = (state, more = {}) => K.stepInfestationTrackerV1(state, TRACKER, {dt: STEP, maskOnline: true, energy: 100, ...more});

test('pisteur : s’allume avec le masque, envoie une impulsion à chaque période et la paie', () => {
  let state = K.createInfestationTrackerV1();
  assert.equal(run(state).pulsed, false, 'éteint : aucune impulsion');
  const on = run(state, {toggle: true});
  assert.equal(on.state.on, true); assert.equal(on.pulsed, true); assert.equal(on.energyCost, TRACKER.energyPerPulse); assert.equal(on.message, TRACKER.messages.on);
  state = on.state;
  let pulses = 0, cost = 0;
  const seconds = TRACKER.pulseSeconds * 4;
  for (let i = 0; i < Math.round(seconds / STEP); i++) { const step = run(state); pulses += step.pulsed ? 1 : 0; cost += step.energyCost; state = step.state; }
  assert.equal(pulses, 4); close(cost, 4 * TRACKER.energyPerPulse);
  const off = run(state, {toggle: true});
  assert.equal(off.state.on, false); assert.equal(off.pulsed, false); assert.equal(off.message, TRACKER.messages.off);
});

test('pisteur : sans masque en état, brouillé ou sans énergie, il se coupe et le dit', () => {
  const on = run(K.createInfestationTrackerV1(), {toggle: true}).state;
  for (const [more, key] of [[{maskOnline: false}, 'no-mask'], [{jammed: true}, 'jammed']]) {
    const step = run(on, more);
    assert.equal(step.state.on, false); assert.equal(step.pulsed, false); assert.equal(step.message, TRACKER.messages[key]);
    const refused = run(K.createInfestationTrackerV1(), {toggle: true, ...more});
    assert.equal(refused.state.on, false); assert.equal(refused.message, TRACKER.messages[key]);
  }
  const dry = run({on: true, sincePulse: TRACKER.pulseSeconds}, {energy: TRACKER.energyPerPulse / 2});
  assert.equal(dry.state.on, false); assert.equal(dry.energyCost, 0); assert.equal(dry.message, TRACKER.messages['no-energy']);
});

const world = (more = {}) => ({hunter: {x: 0, z: 0}, time: 100, eggs: [], hosts: [], trails: [], ...more});

test('pisteur : œufs à portée, du plus proche au plus lointain, danger près du chasseur', () => {
  const view = K.infestationTrackerViewV1(TRACKER, world({eggs: [
    {id: 'loin', x: TRACKER.ranges.egg + 1, z: 0, state: 'closed'}, {id: 'b', x: 20, z: 0, state: 'closed'}, {id: 'a', x: 0, z: TRACKER.eggDangerMeters - 1, state: 'closed'},
    {id: 'ouvre', x: 30, z: 0, state: 'opening'}, {id: 'vide', x: 2, z: 0, state: 'spent'}]}));
  assert.deepEqual(view.markers.map(marker => marker.id), ['vide', 'a', 'b', 'ouvre']);
  const tones = Object.fromEntries(view.markers.map(marker => [marker.id, marker.tone]));
  assert.deepEqual(tones, {vide: 'spent', a: 'danger', b: 'egg', ouvre: 'danger'});
  assert.equal(view.danger, 2); assert.equal(view.counts.egg, 4);
  assert.match(view.summary, /^Danger/); assert.match(view.summary, /3 œufs/);
  for (const marker of view.markers) { assert.ok(marker.intensity > 0 && marker.intensity <= 1); assert.ok(marker.label.length > 0); }
  assert.ok(view.markers[1].intensity > view.markers[2].intensity, 'plus proche, plus net');
});

test('pisteur : hôtes pris avec leur état ; sous terre la portée se réduit', () => {
  const hosts = [{id: 'porte', x: 10, z: 0, stage: 'carried'}, {id: 'colle', x: 0, z: 20, stage: 'held'}, {id: 'gestation', x: 30, z: 0, stage: 'gestating', progress: 0.4},
    {id: 'fond', x: TRACKER.ranges.host - 1, z: 0, stage: 'held'}];
  const view = K.infestationTrackerViewV1(TRACKER, world({hosts}));
  assert.equal(view.counts.host, 4);
  const bearing = view.markers.find(marker => marker.id === 'gestation');
  assert.equal(bearing.tone, 'urgent'); assert.equal(bearing.progress, 0.4); assert.equal(bearing.label, TRACKER.labels['host-gestating']);
  assert.equal(view.markers.find(marker => marker.id === 'colle').label, TRACKER.labels['host-held']);
  const below = K.infestationTrackerViewV1(TRACKER, world({hosts, underground: true}));
  assert.ok(!below.markers.some(marker => marker.id === 'fond'), 'hors de portée sous terre');
  assert.equal(below.counts.host, 3);
});

test('pisteur : pistes fraîches seulement, avec le sens de la marche', () => {
  const points = [{x: 0, z: 2, at: 100 - TRACKER.trailSeconds - 1}, {x: 0, z: 4, at: 60}, {x: 0, z: 6, at: 80}, {x: 0, z: 8, at: 95}];
  const view = K.infestationTrackerViewV1(TRACKER, world({trails: [{id: 't', points}]}));
  assert.deepEqual(view.markers.map(marker => marker.id), ['t:1', 't:2', 't:3'], 'le point trop vieux a disparu');
  for (const marker of view.markers) close(marker.heading, 0, 'vers +z');
  const fresh = view.markers.find(marker => marker.id === 't:3'), old = view.markers.find(marker => marker.id === 't:1');
  assert.ok((1 - 5 / TRACKER.trailSeconds) > (1 - 40 / TRACKER.trailSeconds) && fresh.intensity > 0 && old.intensity > 0);
  const many = Array.from({length: 40}, (_, i) => ({x: 1, z: i * 0.5, at: 99 - (39 - i) * 0.1}));
  const capped = K.infestationTrackerViewV1(TRACKER, world({trails: [{id: 'long', points: many}]}));
  assert.equal(capped.counts.trail, TRACKER.trailPoints);
  assert.ok(capped.markers.every(marker => Number(marker.id.split(':')[1]) >= 40 - TRACKER.trailPoints), 'les points les plus frais');
});

test('pisteur : le bord de la résine suit le contour des cellules', () => {
  const square = K.infestationTrackerViewV1(TRACKER, world({resin: {cellMeters: 4, cells: [[0, 0]]}}));
  assert.equal(square.counts['resin-edge'], 4, 'une cellule : quatre côtés');
  const pair = K.infestationTrackerViewV1(TRACKER, world({resin: {cellMeters: 4, cells: [[0, 0], [1, 0]]}}));
  assert.equal(pair.counts['resin-edge'], 6, 'le côté commun n’est pas un bord');
  for (const marker of pair.markers) assert.equal(Math.hypot(marker.x2 - marker.x, marker.z2 - marker.z), 4);
  const block = [];
  for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) block.push([x, z]);
  assert.equal(K.infestationTrackerViewV1(TRACKER, world({resin: {cellMeters: 4, cells: block}})).counts['resin-edge'], 12);
  const far = K.infestationTrackerViewV1(TRACKER, world({resin: {cellMeters: 4, cells: [[1000, 1000]]}}));
  assert.equal(far.counts['resin-edge'], 0); assert.equal(far.summary, 'Rien à portée du pisteur.');
});

test('pisteur : le nombre de marqueurs est borné et le résultat ne dépend pas de l’ordre d’entrée', () => {
  const eggs = Array.from({length: 80}, (_, i) => ({id: 'e' + String(i).padStart(2, '0'), x: (i % 9) * 3, z: Math.floor(i / 9) * 3, state: 'closed'}));
  const a = K.infestationTrackerViewV1(TRACKER, world({eggs})), b = K.infestationTrackerViewV1(TRACKER, world({eggs: [...eggs].reverse()}));
  assert.equal(a.counts.egg, TRACKER.maxMarkers.egg);
  assert.deepEqual(a, b);
});

test('vision : les choses de l’infestation ont une signature froide, copiée des données', () => {
  const egg = K.infestationVisionSignatureV1(TRACKER, 'egg');
  assert.deepEqual(egg, TRACKER.signatures.egg); assert.notEqual(egg, K.ISLES_INFESTATION_KIT_RULES_V1.tracker.signatures.egg);
  assert.equal(egg.material, 'xenomorph'); assert.ok(egg.heat < 0.2, 'presque invisible en thermique');
  assert.deepEqual(K.infestationVisionSignatureV1(TRACKER, 'forme-inconnue'), TRACKER.signatures.default);
  assert.equal(K.infestationVisionSignatureV1(TRACKER, 'host').material, 'human');
});
