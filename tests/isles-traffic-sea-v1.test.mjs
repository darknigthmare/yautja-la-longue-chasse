import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesTrafficSeaV1";
export * from "./app/game/isles/islesArchipelagoGenV1";`, resolveDir: process.cwd(), loader: 'ts'},
bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = JSON.parse(await readFile('app/game/data/islesTrafficV1.json', 'utf8')).sea;
const SEED = 20261213, DAYS = 14, FAM = rules.families;

/** An abstract sea: every port on a north coast (z = 0), the open sea to the south, 3 km between two ports. */
const IDS = [...new Set(rules.fleet.flatMap(g => [g.home, g.to]).filter(id => id && id !== 'large'))];
const place = id => IDS.includes(id) ? {x: IDS.indexOf(id) * 3000, z: -50, label: 'port ' + id} : null;
/** Quays 50 m south of their zone: the sea is everything south of z = 0. */
const coast = (x, z) => z >= 0;
const weatherOf = table => ({weatherAt: hours => table[Math.floor(hours / rules.weatherBlockHours) % table.length]});
const CLEAR = weatherOf(['clair']);
const sea = () => S.createIslesSeaV1(rules, place, SEED, coast);
const family = (boats, name) => boats.filter(b => b.family === name);
const quarter = (from, to) => Array.from({length: Math.round((to - from) * 4)}, (_, i) => from + i / 4);

test('tide: a high water every 12 h 25, never below the lowest low water, stronger at spring tide', () => {
  const T = rules.tide, at = h => S.islesTideV1(T, h);
  assert.equal(at(0).phase, 'pleine mer'); assert.equal(at(T.periodHours / 2).phase, 'basse mer');
  assert.equal(at(T.periodHours * 0.25).phase, 'descendante'); assert.equal(at(T.periodHours * 0.75).phase, 'montante');
  assert.ok(Math.abs(at(3).height - at(3 + T.periodHours).height) < 0.05, 'même hauteur une marée plus tard');
  let low = Infinity, high = -Infinity;
  for (let h = 0; h < T.springNeapDays * 24; h += 0.1) { const tide = at(h); low = Math.min(low, tide.height); high = Math.max(high, tide.height); assert.ok(tide.height >= -1e-9); }
  assert.ok(low < 0.05 && Math.abs(high - T.meanRangeMeters * T.springFactor) < 0.05, 'marnage de vive-eau : ' + high.toFixed(2));
  assert.ok(at(T.springNeapDays * 12).range < at(0).range * 0.5, 'morte-eau une semaine après la vive-eau');
  assert.deepEqual(S.islesSeaStateV1(rules, 'tempete'), rules.seaStates.tempete);
  assert.deepEqual(S.islesSeaStateV1(rules, 'inconnu'), {state: 0, visibility: 1});
});

test('ways over the water go round the land, and a port gets its quay on the water', () => {
  // An island of 2 km in the middle of the sea: the way from west to east goes round it.
  const island = (x, z) => !(Math.abs(x - 5000) < 1000 && Math.abs(z - 5000) < 1000);
  const world = {rules, floats: island, cells: new Map()};
  const way = S.islesSeaRouteV1(world, {x: 2000, z: 5000}, {x: 8000, z: 5000}), cell = rules.route.cellMeters;
  assert.ok(way && way.length >= 3 && way.at(-1).s > 6000 && way.at(-1).s < 8600, 'longueur du détour : ' + way?.at(-1).s);
  for (let i = 1; i < way.length; i++) for (let k = 0; k <= 20; k++) {
    const x = way[i - 1].x + (way[i].x - way[i - 1].x) * k / 20, z = way[i - 1].z + (way[i].z - way[i - 1].z) * k / 20;
    assert.ok(island((Math.floor(x / cell) + 0.5) * cell, (Math.floor(z / cell) + 0.5) * cell), 'le trajet reste en mer');
  }
  assert.equal(S.islesSeaRouteV1({rules, floats: (x) => x < 3000 || x > 7000, cells: new Map()}, {x: 2000, z: 5000}, {x: 8000, z: 5000}), null, 'aucun passage');
  assert.equal(S.islesSeaRouteV1({rules, floats: null, cells: new Map()}, {x: 0, z: 0}, {x: 300, z: 400}).at(-1).s, 500);
  const built = sea();
  assert.equal(built.crafts.length, rules.fleet.reduce((sum, g) => sum + g.count, 0), 'toute la flotte est à l’eau');
  for (const port of Object.values(built.ports)) assert.ok(port.z >= 0 && port.landZ < 0 && Math.hypot(port.x - port.landX, port.z - port.landZ) < 700, port.id);
  for (const craft of built.crafts) for (const route of craft.routes) for (const p of route) assert.ok(coast(p.x, p.z), craft.id);
  assert.equal(built.crafts.find(c => c.family === 'garde-côtes').routes.length, FAM['garde-côtes'].sectors);
  assert.throws(() => S.createIslesSeaV1({...rules, fleet: [{id: 'x', boat: 'radeau', count: 1, home: '4.2'}]}, place, 1), /inconnus/);
});

test('the four families keep their hours in fair weather: fishing before dawn, freight day and night, pleasure by daylight, smugglers by night', () => {
  const built = sea(), seen = {}, fishingHours = new Set(), pleasureHours = new Set(), smugglerHours = new Set(), freightHours = new Set();
  const ids = new Set();
  for (const t of quarter(0, DAYS * 24)) {
    const boats = S.islesSeaBoatsAtV1(built, CLEAR, t), hour = Math.floor(t % 24);
    for (const b of boats) {
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.z) && Number.isFinite(b.yaw) && coast(b.x, b.z), b.id + ' à ' + t);
      assert.equal(b.cls, 'mer'); assert.equal(b.stopped, b.speed === 0);
      ids.add(b.id); (seen[b.family] ??= new Set()).add(b.activity);
      if (b.speed > 0 && b.family === 'pêche') fishingHours.add(hour);
      if (b.speed > 0 && b.family === 'plaisance') pleasureHours.add(hour);
      if (b.family === 'contrebande') { smugglerHours.add(hour); assert.equal(b.lights, false, 'une vedette de contrebande navigue feux éteints'); }
      if (b.speed > 0 && b.family === 'fret') freightHours.add(hour);
      if (b.family !== 'contrebande' && (hour < rules.daylightHours[0] || hour >= rules.daylightHours[1])) assert.equal(b.lights, true, 'feux de nuit');
    }
    // Every boat with a home port is somewhere: at sea or at its quay.
    assert.equal(boats.filter(b => b.family !== 'contrebande').length, built.crafts.filter(c => c.family !== 'contrebande').length);
  }
  for (const name of Object.keys(FAM)) assert.ok(seen[name]?.size >= 2, name + ' : ' + [...(seen[name] ?? [])].join(', '));
  assert.ok(seen['pêche'].has('en pêche') && seen['plaisance'].has('au mouillage') && seen['plaisance'].has('escale de promenade') && seen['fret'].has('à quai, manutention')
    && seen['garde-côtes'].has('en surveillance') && seen['contrebande'].has('approche, feux éteints'));
  assert.ok(fishingHours.has(5) && fishingHours.has(6), 'la pêche est en mer avant l’aube');
  assert.ok([...pleasureHours].every(h => h >= rules.daylightHours[0] && h < rules.daylightHours[1]) && pleasureHours.size >= 6, 'plaisance de jour : ' + [...pleasureHours].sort((a, b) => a - b));
  assert.ok(smugglerHours.size > 0 && [...smugglerHours].every(h => h >= 22 || h < 5), 'contrebande de nuit : ' + [...smugglerHours]);
  assert.ok(freightHours.size >= 6 && [...freightHours].some(h => h < 6 || h >= 20) && [...freightHours].some(h => h >= 9 && h < 17), 'le fret navigue de jour comme de nuit');
  // The rest day of the fishermen: nobody fishes on day 6 of the week.
  for (const t of quarter(6 * 24 + 8, 6 * 24 + 24)) assert.ok(family(S.islesSeaBoatsAtV1(built, CLEAR, t), 'pêche').every(b => b.activity === 'à quai'), 'repos des pêcheurs');
  assert.equal(ids.size, built.crafts.length, 'chaque bateau sort au moins une fois en deux semaines');
  // No jump: between two instants a minute apart a boat moves no further than its fastest speed allows.
  let before = new Map();
  for (let t = 0; t < 72; t += 1 / 60) {
    const now = new Map(S.islesSeaBoatsAtV1(built, CLEAR, t).map(b => [b.id, b]));
    for (const [id, b] of now) { const was = before.get(id); if (was) assert.ok(Math.hypot(b.x - was.x, b.z - was.z) <= 60 * 17 + 1, id + ' saute de ' + Math.hypot(b.x - was.x, b.z - was.z).toFixed(0) + ' m à ' + t.toFixed(2)); }
    before = now;
  }
  assert.deepEqual(S.islesSeaBoatsAtV1(sea(), CLEAR, 31.37), S.islesSeaBoatsAtV1(built, CLEAR, 31.37), 'même mer, même heure, mêmes bateaux');
  const one = S.islesSeaBoatsAtV1(built, CLEAR, 10)[0], near = S.islesSeaBoatsAtV1(built, CLEAR, 10, {x: one.x, z: one.z, radius: 800});
  assert.ok(near.some(b => b.id === one.id) && near.every(b => Math.hypot(b.x - one.x, b.z - one.z) <= 800));
});

test('weather: a storm keeps everybody in port, a rough sea keeps fishing and pleasure boats in, and boats come back before the squall', () => {
  const built = sea(), storm = weatherOf(['tempete']), rough = weatherOf(['orage']), fog = weatherOf(['brouillard']);
  for (const t of quarter(0, 72)) {
    assert.ok(S.islesSeaBoatsAtV1(built, storm, t).every(b => b.speed === 0 && b.activity === 'à quai'), 'tempête : tout le monde à quai (' + t + ')');
  }
  const out = (env, name) => { const s = sea(); let n = 0; for (const t of quarter(0, 5 * 24)) n += family(S.islesSeaBoatsAtV1(s, env, t), name).filter(b => b.speed > 0).length; return n; };
  assert.equal(out(rough, 'pêche'), 0); assert.equal(out(rough, 'plaisance'), 0); assert.equal(out(rough, 'contrebande'), 0);
  assert.ok(out(rough, 'fret') > 0 && out(rough, 'garde-côtes') > 0, 'le fret et les garde-côtes sortent par mer forte');
  assert.equal(out(fog, 'plaisance'), 0, 'pas de plaisance dans la brume');
  assert.ok(out(fog, 'pêche') > 0);
  const horns = sea(); let horn = 0;
  for (const t of quarter(0, 48)) horn += S.islesSeaBoatsAtV1(horns, fog, t).filter(b => b.horn).length;
  assert.ok(horn > 0, 'corne de brume');
  // Smugglers like poor visibility: more runs in the rain than under a clear sky.
  const runs = env => { const s = sea(); return S.islesSeaLogV1(s, env, 0, 60 * 24).filter(line => line.type === 'arrivee' && line.boat.startsWith('contrebande')).length
    + S.islesSeaLogV1(s, env, 0, 60 * 24).filter(line => line.type === 'fuite').length; };
  assert.ok(runs(weatherOf(['pluie'])) > runs(CLEAR), 'plus de passages sous la pluie');
  // A squall announced at 9 h: the trawlers that left at 4 h to 6 h are moored again before it breaks.
  const squall = weatherOf(['clair', 'clair', 'clair', 'orage', 'orage', 'clair', 'clair', 'clair']), s = sea();
  let worked = 0;
  for (const t of quarter(0, 24)) for (const b of family(S.islesSeaBoatsAtV1(s, squall, t), 'pêche')) {
    if (b.activity === 'en pêche') worked++;
    if (t >= 9 && t < 15) assert.equal(b.activity, 'à quai', b.id + ' est rentré avant le grain (' + t + ' h)');
  }
  assert.ok(worked > 0, 'ils ont pêché avant le grain');
});

test('tide: a boat waits in the roadstead for the water that carries its draught, and never enters or leaves a port that is too shallow', () => {
  const built = sea(), waits = new Set();
  const env = CLEAR, water = (port, t) => port.depth + S.islesTideV1(rules.tide, t).height;
  let checked = 0;
  for (const craft of built.crafts) {
    const F = FAM[craft.family];
    for (let t = 0; t < DAYS * 24; t += 0.25) {
      const plan = S.islesSeaPlanAtV1(built, env, craft.id, t);
      if (!plan) continue;
      for (const leg of plan.legs) if (/attend la marée/.test(leg.activity) && leg.t1 - leg.t0 > 0.2) waits.add(craft.family);
      if (!F.needsTide) { assert.ok(plan.legs.every(leg => !/marée/.test(leg.activity)), craft.id); continue; }
      // The moment the boat casts off and the moment it enters its home port: the water carries it (or it has waited the longest wait).
      const home = built.ports[craft.home], enter = plan.legs.at(-1);
      for (const [when, waited] of [[plan.start, plan.start % 0.1], [enter.t0, enter.t0 - (plan.legs.at(-2)?.t0 ?? enter.t0)]]) {
        if (waited < rules.tideWaitHours - 0.2) assert.ok(water(home, when) >= craft.spec.draft + rules.underKeelMeters - 1e-9, craft.id + ' passe avec ' + water(home, when).toFixed(2) + ' m d’eau');
        checked++;
      }
      t = plan.end;
    }
  }
  assert.ok(checked > 100 && waits.has('fret'), 'le fret attend la marée en rade : ' + [...waits]);
  // With a tide given by the world (always low), a deep ship waits the longest wait, then goes.
  const dry = {...CLEAR, tideAt: () => 0}, cargo = built.crafts.find(c => c.type === 'porte-conteneurs');
  assert.ok(built.ports[cargo.home].depth < cargo.spec.draft + rules.underKeelMeters);
  const other = sea(); let waited = 0;
  for (let t = 0; t < 96; t += 0.25) waited += S.islesSeaBoatsAtV1(other, dry, t).filter(b => b.id === cargo.id && /attend la marée/.test(b.activity)).length;
  assert.ok(waited > 10, 'attente de la marée : ' + waited);
});

test('coast guard and smugglers: a run that passes within radar range is chased; the smuggler flees to the open sea or is boarded and brought in', () => {
  // A patrol base right beside the cove, radar wide: every run is seen. The go-fast is faster: it gets away to the open sea.
  const wide = {...rules, families: {...FAM, 'garde-côtes': {...FAM['garde-côtes'], radarMeters: 7000}, contrebande: {...FAM.contrebande, runChance: 1}}};
  const built = S.createIslesSeaV1(wide, place, SEED, coast), log = S.islesSeaLogV1(built, CLEAR, 0, 10 * 24), types = new Set(log.map(l => l.type));
  assert.ok(types.has('detection') && types.has('fuite') && types.has('perdu'), [...types].join(', '));
  for (const fled of log.filter(l => l.type === 'fuite')) assert.ok(!log.some(l => l.boat === fled.boat && l.type === 'arrivee' && l.at > fled.at && l.at < fled.at + 6), 'repérée, elle ne finit pas son passage');
  assert.ok(log.every((l, i) => i === 0 || l.at >= log[i - 1].at) && log.every(l => l.text.length > 8));
  const seenAt = log.find(l => l.type === 'detection' && log.some(m => m.type === 'perdu' && m.boat === l.boat && m.at > l.at + 0.05 && m.at < l.at + 1)), acts = new Set();
  assert.ok(seenAt, 'une vraie poursuite a lieu');
  let nearest = Infinity, before = new Map();
  for (let t = seenAt.at; t < seenAt.at + 3; t += 1 / 120) {
    const boats = S.islesSeaBoatsAtV1(built, CLEAR, t), now = new Map(boats.map(b => [b.id, b]));
    const guard = boats.find(b => b.id === seenAt.boat), runner = boats.find(b => b.family === 'contrebande' && /fuite/.test(b.activity));
    if (guard) acts.add(guard.activity);
    if (guard && runner) nearest = Math.min(nearest, Math.hypot(guard.x - runner.x, guard.z - runner.z));
    for (const [id, b] of now) { const was = before.get(id); if (was) assert.ok(Math.hypot(b.x - was.x, b.z - was.z) <= 30 * 17 + 1, id + ' saute pendant la poursuite'); assert.ok(coast(b.x, b.z)); }
    before = now;
  }
  assert.ok(acts.has('en poursuite') && acts.has('rentre de poursuite') && acts.has('à quai'), [...acts].join(', '));
  assert.ok(nearest > FAM['garde-côtes'].catchMeters, 'elle s’échappe');
  // A slow smuggler is caught: boarded, escorted, and moored at the coast guard quay.
  const slow = {...wide, boats: {...rules.boats, 'go-fast': {...rules.boats['go-fast'], workSpeed: 4, speed: 4}}, families: {...wide.families, 'garde-côtes': {...wide.families['garde-côtes'], maxChaseSeconds: 7200}}};
  const caught = S.createIslesSeaV1(slow, place, SEED, coast), story = S.islesSeaLogV1(caught, CLEAR, 0, 10 * 24);
  const boarding = story.find(l => l.type === 'arraisonnement'), seized = story.find(l => l.type === 'saisie');
  assert.ok(boarding && seized && seized.at > boarding.at, story.map(l => l.type).join(' '));
  const moored = S.islesSeaBoatsAtV1(caught, CLEAR, seized.at + 1).find(b => b.id === seized.boat), guard = caught.crafts.find(c => c.id === boarding.boat);
  assert.ok(moored && moored.activity === 'saisie à quai' && moored.stopId === guard.home && moored.speed === 0);
  // Fog blinds the radar: with the real range, fewer runs are detected in fog than in clear weather.
  const real = {...rules, families: {...FAM, contrebande: {...FAM.contrebande, runChance: 1, badWeatherChance: 1}}};
  const count = env => S.islesSeaLogV1(S.createIslesSeaV1(real, place, SEED, coast), env, 0, 40 * 24).filter(l => l.type === 'detection').length;
  assert.ok(count(weatherOf(['brouillard'])) <= count(CLEAR), 'la brume cache la contrebande');
  // No coast guard, no chase: the run goes to the cove and back.
  const alone = S.createIslesSeaV1({...real, fleet: rules.fleet.filter(g => !g.id.startsWith('garde'))}, place, SEED, coast);
  const quiet = S.islesSeaLogV1(alone, CLEAR, 0, 5 * 24);
  assert.ok(quiet.some(l => l.type === 'arrivee' && l.boat.startsWith('contrebande')) && !quiet.some(l => l.type === 'detection'));
});

test('on the real archipelago every port of the data has a quay on the water and the fleet finds its ways at sea', async () => {
  const archipelago = JSON.parse(await readFile('app/game/data/islesArchipelagoV1.json', 'utf8')), living = JSON.parse(await readFile('app/game/data/islesLivingWorldV1.json', 'utf8'));
  const world = S.createArchipelagoWorldV1(archipelago, 900, living), tile = world.map.tileMeters, metres = archipelago.scale * 1000;
  const zones = new Map([...archipelago.islands.flatMap(i => i.zones), ...archipelago.chain.zones, ...archipelago.islets.flatMap(i => i.zones ?? [])].map(z => [z.id, {x: z.at[0] * metres, z: z.at[1] * metres, label: z.name}]));
  for (const rig of archipelago.seaZone.rigs) zones.set('sea:' + rig.id, {x: rig.center[0] * metres, z: rig.center[1] * metres, label: rig.name});
  const floats = (x, z) => world.tileAt(Math.floor(x / tile), Math.floor(z / tile)).kind === 'water';
  for (const id of Object.keys(rules.ports)) if (id !== 'note') assert.ok(zones.has(id), 'le port ' + id + ' est une zone de l’archipel');
  const started = Date.now(), built = S.createIslesSeaV1(rules, id => zones.get(id) ?? null, archipelago.seed, floats), took = Date.now() - started;
  const wanted = rules.fleet.reduce((sum, g) => sum + g.count, 0), missing = rules.fleet.filter(g => !built.crafts.some(c => c.group === g.id)).map(g => g.id);
  assert.deepEqual(missing, [], 'groupes sans trajet en mer');
  assert.equal(built.crafts.length, wanted);
  for (const craft of built.crafts) for (const route of craft.routes) {
    assert.ok(route.at(-1).s > 300, craft.id + ' : trajet de ' + Math.round(route.at(-1).s) + ' m');
    for (const p of route) assert.ok(floats(p.x, p.z), craft.id + ' passe sur la terre');
  }
  const families = new Set(), aground = new Set();
  let samples = 0;
  for (let t = 0; t < 8 * 24; t += 0.5) for (const b of S.islesSeaBoatsAtV1(built, CLEAR, t)) { if (b.speed > 0) families.add(b.family); samples++; if (!floats(b.x, b.z)) aground.add(b.id + ' (' + b.activity + ')'); }
  assert.equal(families.size, 5, [...families].join(', '));
  assert.deepEqual([...aground], [], 'bateaux hors de l’eau sur ' + samples + ' relevés');
  console.log('# mer réelle : ' + built.crafts.length + ' bateaux, ' + Object.keys(built.ports).length + ' ports, construction ' + took + ' ms');
});

test('a sea built a part at a time has the same fleet, ports and ways as one built at once (ISLES-VIE-PERF)', () => {
  // A shore with a cape so that the ways have to be found (A*), not drawn straight.
  const cape = (x, z) => z >= 0 && !(x > 2000 && x < 2600 && z < 1800);
  const whole = S.createIslesSeaV1(rules, place, SEED, cape);
  const builder = S.createIslesSeaBuilderV1(rules, place, SEED, cape);
  let calls = 0, ticks = 0;
  // A clock that moves on at every reading: every call lays out exactly one boat.
  while (!builder.step(0.5, () => ticks++)) calls++;
  assert.ok(calls > 1, 'built over several calls: ' + calls);
  assert.equal(builder.step(0.5), true, 'a complete sea stays complete');
  const shape = sea => JSON.stringify({ports: sea.ports, crafts: sea.crafts});
  assert.equal(shape(builder.sea), shape(whole));
  assert.deepEqual(S.islesSeaBoatsAtV1(builder.sea, CLEAR, 30), S.islesSeaBoatsAtV1(whole, CLEAR, 30));
});
