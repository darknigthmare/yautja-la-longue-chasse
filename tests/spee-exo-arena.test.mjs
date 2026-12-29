/** The arena: an open world, a career of eighteen evenings, a training ring, and no honour. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const root = f => new URL('../' + f, import.meta.url), json = f => JSON.parse(readFileSync(root(f), 'utf8'));
const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(root('app/game/spee/')), contents: `
  export {stepExo} from './exoSurface'; export * from './guestPath'; export {EightArms} from './EightArms'; export {GuestFerry} from './GuestFerry';
  export {CaptiveHallView} from './CaptiveHallView'; export {GuestActors} from './GuestActors';
  export {PerspectiveCamera, Vector3} from 'three';
  export {createSpeeState,isSpeeState} from './simulation'; export {migrateSpeeState} from './storage';
  export * from './exoReserve'; export * from './exoPyramid'; export * from './roofView'; export * from './exoArena'; export * from './exoArenaSession'; export * from './reserveDrop'; export {entryPoses} from './arenaGestures';
  export {makeTerrain, rangeTo} from './exoTerrain'; export {starSystem, stellarPositions, STAR_SYSTEMS} from './starCatalog'; export {validSpace} from './space'; export {RIVALS} from './yautjaRoster';`},
  bundle: true, write: false, platform: 'node', format: 'esm'});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {ARENA, ARENA_EVENTS, ARENA_RIVALS, countryOf, openBout, stepArena, newArena, flat, arenaTuning} = api, k = countryOf(ARENA.body), jd = 2461398.5, site = {lat: 43.7, lon: 7.4}, dt = 1 / 40;
const reg = more => ({...newArena(), ...more}), input = (at, more) => ({at: k.point(at[0], at[1]), heading: 0, pitch: 0, radius: k.radius, dodging: false, veiled: false, still: true, holding: false, reachM: 0, arc: 0, damage: 0, unfair: false, parried: false, stunned: false, health: 100, full: 100, high: 0, ...more});
/** Runs until the blades may speak. */
const ready = (order, r = reg()) => { const b = openBout(k, r, order); for (let i = 0; i < 400 && b.phase !== 'fight'; i++) stepArena(k, b, dt, input([-7.5, 0])); assert.equal(b.phase, 'fight'); return b; };
/** A steady fighter: goes to the nearest, turns the blow aside, and answers. */
function play(b, {parry = true, damage = 34, seconds = 400} = {}) {
  let at = [-7.5, 0], health = 100, n = 0;
  for (; n < seconds * 40 && b.phase !== 'won' && b.phase !== 'lost'; n++) {
    const list = api.standing(b), f = list.sort((p, q) => { const a = flat(k, p.at), c = flat(k, q.at); return Math.hypot(a.x - at[0], a.z - at[1]) - Math.hypot(c.x - at[0], c.z - at[1]); })[0], q = f ? flat(k, f.at) : {x: 5, z: 0};
    const heading = Math.atan2(q.x - at[0], at[1] - q.z), d = Math.hypot(q.x - at[0], q.z - at[1]), hot = api.trapAt(b), burn = hot && Math.hypot(at[0] - hot.x, at[1] - hot.z) < hot.r + .5;
    if (b.phase === 'fight' && f) {
      const v = .15, u = burn ? [at[0] - hot.x, at[1] - hot.z] : d > 2.4 ? [q.x - at[0], q.z - at[1]] : [0, 0], l = Math.hypot(...u) || 1; const to = [at[0] + u[0] / l * v, at[1] + u[1] / l * v]; if (Math.hypot(...to) < 19) at = to;
    }
    const open = f && (f.mode === 'recover' || f.mode === 'reel') && n % 24 === 0 && d < 3.4;
    const {harm} = stepArena(k, b, dt, input(at, {heading, health, parried: parry && f?.mode === 'strike' && d < 3.2, ...open ? {weapon: 'blade', reachM: 3, arc: 1, damage} : {}}));
    for (const h of harm) health -= h.damage; assert.ok(health >= 1, 'le dernier souffle reste');
  }
  return {health, seconds: n / 40};
}

test('la Fosse est un pays ouvert à part, sous une lune énorme, au soleil bas', () => {
  assert.equal(api.RESERVES.length, 5); assert.ok(!api.STAR_SYSTEMS.some(s => s.id === api.RESERVE_ID));
  const log = api.arenaLog(site, jd); assert.ok(log && api.validSpace(log)); assert.equal(log.exo.body, ARENA.body); assert.ok(log.exo.onFoot);
  const s = api.starSystem(api.RESERVE_ID), at = api.stellarPositions(s, log.interstellar.time), b = at.get(ARENA.body), m = at.get(ARENA.moon.id), d = Math.hypot(m.x - b.x, m.y - b.y, m.z - b.z) - ARENA.radius;
  const wide = 2 * Math.asin(ARENA.moon.radius / d) * 180 / Math.PI; assert.ok(wide > 14 && wide < 26, 'lune de ' + wide.toFixed(1) + '°');
  const v = q => { const p = at.get(q), w = [p.x - b.x, p.y - b.y, p.z - b.z], l = Math.hypot(...w); return w.map(c => c / l); }, [m1, s1] = [v(ARENA.moon.id), v(s.suns[0].id)], apart = Math.acos(m1[0] * s1[0] + m1[1] * s1[1] + m1[2] * s1[2]) * 180 / Math.PI; assert.ok(apart > 60, 'lune à ' + apart.toFixed(0) + '° du soleil');
});
test('le sable est plat, les gradins ferment le cercle, deux portes seulement le percent', () => {
  for (let a = 0; a < 360; a += 3) {
    const t = a * Math.PI / 180, p = r => k.top(r * Math.sin(t), -r * Math.cos(t)); assert.equal(p(18), 0, 'sable à ' + a);
    const gate = Math.min(Math.abs(a - 90), Math.abs(a - 270)) < 4; if (gate) for (const r of [22, 26, 30, 34]) assert.equal(p(r), 0, 'porte ' + a + ' à ' + r); else if (Math.min(Math.abs(a - 90), Math.abs(a - 270)) > 9) { assert.ok(p(22.7) > 3, 'mur ' + a); assert.ok(p(33.4) > 9, 'rempart ' + a); }
  }
  const low = [...Array(40)].map((_, i) => k.floor(17 * Math.sin(i), 17 * Math.cos(i))); assert.ok(Math.max(...low) - Math.min(...low) < .6);
  for (const [x, z] of [ARENA.council, ARENA.ship, ARENA.drops[0].at]) assert.equal(k.top(x, z), 0);
  const {at, r} = arenaTuning.training; for (let i = 0; i < 24; i++) assert.equal(k.top(at[0] + r * Math.sin(i), at[1] + r * Math.cos(i)), 0);
});
test('les trente combattants, leurs rangs et leurs écoles sont ceux de la carrière 2D', () => {
  const plate = json('app/game/data/pitCampaignRivals.json'); assert.equal(ARENA_RIVALS.length, 30);
  plate.forEach((p, i) => { const r = ARENA_RIVALS[i]; assert.deepEqual([r.id, r.name, r.tier + 1, r.style], [p.id, p.name, p.tier, p.style]); assert.ok(api.RIVALS.some(v => v.id === r.id)); assert.ok(api.entryPoses[r.gesture]); });
  assert.equal(ARENA_EVENTS.length, 18); assert.deepEqual(ARENA_EVENTS.map(e => e.kind).slice(9, 12), ['duel', 'melee', 'champion']); assert.equal(new Set(ARENA_EVENTS.flatMap(e => e.rivals)).size, 30);
  for (const r of ARENA_RIVALS) for (const kind of ['duel', 'champion', 'melee']) { const s = api.rivalStats(r, kind); assert.ok(s.damage >= 10 && s.damage <= 31, r.id + ' reste parable : ' + s.damage); assert.ok(s.tell >= 14 && s.recover >= 24 && s.hp > 90, r.id); }
});
test('chacun entre par la porte, fait son geste, puis le duel commence', () => {
  const b = openBout(k, reg(), {kind: 'event', id: 'rang-1-duel'}), f = b.foes[0]; assert.ok(flat(k, f.at).x > 18);
  const seen = new Set(); for (let i = 0; i < 400 && b.phase !== 'fight'; i++) { stepArena(k, b, dt, input([-7.5, 0])); seen.add(b.phase + '/' + f.mode); }
  assert.ok(seen.has('enter/close') && seen.has('gesture/swear')); assert.ok(flat(k, f.at).x < 7); assert.equal(f.oath, 'sworn'); assert.ok(f.masked);
});
test('toute la carrière se gagne à la lame, dans l’ordre, avec un titre par rang', () => {
  let r = reg(); assert.equal(openBout(k, r, {kind: 'event', id: 'rang-1-relais'}), null);
  for (const e of ARENA_EVENTS) {
    const b = openBout(k, r, {kind: 'event', id: e.id}), run = play(b); assert.equal(b.phase, 'won', e.id + ' ' + b.lostBy + ' ' + JSON.stringify(run)); const s = api.settle(r, b); r = s.register; assert.ok(s.reward); assert.equal(!!s.title, e.kind === 'champion');
  }
  assert.equal(r.won, 18); assert.equal(api.arenaTitle(r), 'Champion de la Fosse'); assert.deepEqual(api.readArena(JSON.stringify(r)), r);
  const again = ready({kind: 'event', id: 'rang-1-duel'}, r); play(again); assert.equal(api.settle(r, again).reward, null); assert.equal(api.settle(r, again).register.won, 18);
});
test('sans parade ni esquive, un maître vous met à terre, et la soirée seule est à refaire', () => {
  const b = openBout(k, reg({won: 17}), {kind: 'event', id: 'rang-6-champion'}); play(b, {parry: false, damage: 8}); assert.equal(b.phase, 'lost'); assert.equal(api.settle(reg({won: 17}), b).register.won, 17);
});
test('en mêlée, un seul frappe à la fois ; au relais, la suite attend que le premier soit sorti du duel', () => {
  const b = ready({kind: 'event', id: 'rang-4-relais'}, reg({won: 10})); assert.equal(b.foes.length, 3); let most = 0;
  for (let i = 0; i < 1600; i++) { stepArena(k, b, dt, input([0, 0], {dodging: true})); most = Math.max(most, b.foes.filter(f => f.mode === 'tell' || f.mode === 'strike').length); for (const f of b.foes) { const q = flat(k, f.at); assert.ok(Math.hypot(q.x, q.z) <= arenaTuning.ringM + .1); } }
  assert.equal(most, 1); assert.ok(!b.trap, 'pas de grille en mêlée');
  const relay = ready({kind: 'event', id: 'rang-1-relais'}, reg({won: 1})); relay.foes[0].hp = 1; for (let i = 0; i < 200 && relay.phase === 'fight'; i++) { const f = relay.foes[0], q = flat(k, f.at); stepArena(k, relay, dt, input([q.x - 2, q.z], {heading: Math.PI / 2, weapon: 'blade', damage: 60, reachM: 3, arc: 1})); }
  assert.equal(relay.phase, 'between'); for (let i = 0; i < 40 * 5; i++) stepArena(k, relay, dt, input([-7.5, 0])); assert.equal(relay.stage, 1); assert.equal(api.standing(relay).length, 1);
});
test('un tir ou le voile est une faute, la seconde disqualifie ; quitter le cercle perd le combat', () => {
  const b = ready({kind: 'event', id: 'rang-1-duel'}); stepArena(k, b, dt, input([-7.5, 0], {unfair: true})); assert.equal(b.phase, 'fight'); stepArena(k, b, dt, input([-7.5, 0], {unfair: true})); assert.equal(b.lostBy, 'law');
  const c = ready({kind: 'event', id: 'rang-1-duel'}); for (let i = 0; i < 130; i++) stepArena(k, c, dt, input([-24, 0])); assert.equal(c.lostBy, 'ring');
});
test('la grille prévient, brûle le disque, épargne celui qui en sort et n’épargne pas l’adversaire', () => {
  const b = ready({kind: 'event', id: 'rang-1-duel'}), [x, z] = arenaTuning.trap.spots[0]; let burnt = 0, warned = false, foe = false;
  for (let i = 0; i < 40 * 14; i++) { const hot = api.trapAt(b); warned ||= hot?.state === 'warn'; if (hot?.state === 'fire') { b.foes[0].at = k.point(hot.x, hot.z); const hp = b.foes[0].hp; const {harm} = stepArena(k, b, dt, input([x, z])); burnt += harm.filter(h => h.id === 'grille').length; foe ||= b.foes[0].hp < hp; continue; } stepArena(k, b, dt, input([x, z], {dodging: true})); }
  assert.ok(warned && burnt >= 2 && foe);
});
test('le sable écoulé donne le cercle à celui qui tient le mieux', () => {
  for (const [hp, phase] of [[.5, 'won'], [1, 'lost']]) { const b = ready({kind: 'event', id: 'rang-1-duel'}); b.foes[0].hp = b.foes[0].full * hp; b.clock = 98.9 * 40; for (let i = 0; i < 10; i++) stepArena(k, b, dt, input([-15, 0], {health: 80, dodging: true})); assert.equal(b.phase, phase); }
});
test('les cinq leçons du cercle d’entraînement se gagnent et ne blessent presque pas', () => {
  const [x, z] = arenaTuning.training.at;
  for (const id of ['parry', 'dodge', 'heavy', 'riposte']) {
    const b = openBout(k, reg(), {kind: 'lesson', id}); let at = [x, z + 4];
    for (let i = 0; i < 40 * 90 && b.phase !== 'won'; i++) {
      const f = b.foes[0], q = flat(k, f.at), d = Math.hypot(q.x - at[0], q.z - at[1]), heading = Math.atan2(q.x - at[0], at[1] - q.z); if (b.phase === 'fight' && d > 2.6) at = [at[0] + (q.x - at[0]) / d * .15, at[1] + (q.z - at[1]) / d * .15];
      const hit = id === 'heavy' ? f.mode === 'circle' && i % 60 === 0 : id === 'riposte' && (f.mode === 'recover' || f.mode === 'reel') && i % 20 === 0;
      const {harm} = stepArena(k, b, dt, input(at, {heading, dodging: id === 'dodge' && f.mode === 'strike', parried: id === 'parry' && f.mode === 'strike', ...hit ? {weapon: 'blade', reachM: 4, arc: 1, damage: id === 'heavy' ? 68 : 32} : {}})); assert.ok(harm.every(h => h.damage <= 10));
    }
    assert.equal(b.phase, 'won', id); assert.deepEqual(api.settle(reg(), b).register.lessons, [id]); assert.equal(api.settle(reg(), b).reward, null);
  }
  const b = ready({kind: 'lesson', id: 'aim'}); arenaTuning.training.targets.forEach(([u, v]) => { const heading = Math.atan2(u - x, z + 5 - v), i = api.hitTarget(k, b, {at: k.point(x, z + 5), heading}, 58); assert.ok(i >= 0); api.strikeTarget(b, i); assert.equal(api.hitTarget(k, b, {at: k.point(x, z + 5), heading}, 58), -1); });
  stepArena(k, b, dt, input([x, z + 5], {unfair: true})); assert.equal(b.phase, 'won');
});
test('un duel libre demande un rival battu, une série un rang tenu', () => {
  assert.equal(openBout(k, reg(), {kind: 'free', id: 'campaign-sekh'}), null); assert.ok(openBout(k, reg({won: 1}), {kind: 'free', id: 'campaign-sekh'})); assert.equal(openBout(k, reg({won: 2}), {kind: 'series', tier: 0}), null); assert.equal(openBout(k, reg({won: 3}), {kind: 'series', tier: 0}).line.rivals.length, 5);
});
test('le registre refuse ce qu’il ne connaît pas et n’écrase rien', () => {
  for (const bad of ['{', '{"version":2}', JSON.stringify(reg({won: 19})), JSON.stringify(reg({won: 1.5})), JSON.stringify(reg({series: [2]})), JSON.stringify(reg({lessons: ['vol']})), JSON.stringify({...reg(), honour: 3})]) assert.equal(api.readArena(bad), null, bad);
  const map = new Map([[api.ARENA_KEY, '{"version":9}']]), store = {getItem: q => map.get(q) ?? null, setItem: (q, v) => map.set(q, v)}, s = new api.ExoArenaSession(store); assert.ok(s.warning); s.register = reg({won: 2}); s.persist(); assert.equal(map.get(api.ARENA_KEY), '{"version":9}');
});
test('la session appelle au bord de la pierre, joue la soirée, l’écrit et soigne avant et après', () => {
  const map = new Map(), store = {getItem: q => map.get(q) ?? null, setItem: (q, v) => map.set(q, v)}, s = new api.ExoArenaSession(store), log = api.arenaLog(site, jd);
  assert.ok(!s.hears(log)); assert.ok(s.readout(log).stone.distance > 60); Object.assign(log.exo, k.point(...ARENA.council)); assert.ok(s.hears(log)); assert.ok(!s.begin(log, {kind: 'event', id: 'rang-2-duel'})); assert.ok(s.begin(log, {kind: 'event', id: 'rang-1-duel'})); assert.ok(api.validSpace(log)); assert.ok(s.takeCare() && !s.takeCare());
  const now = {events: [], dodging: true, veiled: false, health: 90, full: 100, high: 0}; for (let i = 0; i < 40 * 7; i++) s.step(log, dt, now); assert.equal(s.readout(log).bout.phase, 'fight'); assert.equal(s.readout(log).bout.foes.length, 1); assert.ok(!s.hears(log));
  s.bout.foes[0].hp = 0; s.bout.foes[0].mode = 'down'; for (let i = 0; i < 40 * 5 && s.bout; i++) s.step(log, dt, now); assert.ok(s.result.won && s.result.reward && s.care); s.persist(); assert.equal(JSON.parse(map.get(api.ARENA_KEY)).won, 1); assert.ok(!('honour' in JSON.parse(map.get(api.ARENA_KEY))));
});
test('la nef des captifs : un toit qui abrite, une allée libre, chaque dormeur à sa vitre', () => {
  const {CAPTIVES, captiveBy} = api, racks = ARENA.works.filter(w => w.kind === 'pods');
  for (let x = -200; x <= -150; x += 5) { if (Math.abs(x + 187) > 4) assert.equal(k.top(x, 52), 0, 'allée ' + x); assert.equal(k.roof(x, 52), 1); }
  assert.equal(k.roof(-140, 52), 0); assert.equal(k.roof(0, 0), 0); assert.equal(k.top(-159.5, 59.8), 0, 'la chambre rouge reste ouverte sur l’allée');
  const levels = [-200, -180, -160].map(x => k.floor(x, 52)); assert.ok(Math.max(...levels) - Math.min(...levels) < .05, 'sol plat');
  // A sleeper of flesh stands in a bay that its rack keeps empty.
  for (const c of CAPTIVES.filter(c => c.body)) assert.ok(racks.some(w => { const s = w.turn === 180 ? -1 : 1, u = (c.at[0] - w.at[0]) * s, bay = Math.round(u / 2.5 + 1.5); return Math.abs(u - (bay - 1.5) * 2.5) < .01 && bay >= 0 && bay < 4 && w.form >> bay & 1 && Math.abs((c.at[1] - w.at[1]) * s - 1.88) < .01; }), c.id);
  assert.equal(racks.reduce((n, w) => n + [0, 1, 2, 3].filter(i => w.form >> i & 1).length, 0), 4);
  assert.equal(new Set(CAPTIVES.map(c => c.id)).size, 5); assert.equal(captiveBy(-155.25, 47.5).id, 'skene'); assert.equal(captiveBy(-176, 52), null); assert.equal(captiveBy(-198, 52).id, 'bete');
  const said = JSON.stringify(CAPTIVES); assert.ok(!/predator|yautja|dutch|naru|harrigan/i.test(said));
});

test('la pyramide : un sol plat, un escalier qu’on gravit, des salles qui se tiennent', () => {
  const {pyramid, pyramidRoom} = api, p = k.tomb, top = (u, v) => p.top(p.at[0] + u, p.at[1] + v), ground = [[-50, -50], [50, -50], [50, 50], [-50, 50], [0, 0]].map(([u, v]) => k.height(p.at[0] + u, p.at[1] + v, 1, 1));
  assert.ok(Math.max(...ground) - Math.min(...ground) < .01, 'fondation plate');
  let last = 0; for (let v = 57; v >= 0; v -= .5) { const h = top(0, v); assert.ok(h >= last && h - last < .6, 'escalier à ' + v); last = h; } assert.equal(last, pyramid.highM);
  // From the open air to every room, on foot, with every slab up.
  const open = new Set(), key = (u, v) => u + ',' + v, queue = [[-22, 58]]; open.add(key(-22, 58));
  while (queue.length) { const [u, v] = queue.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = [u + a * .5, v + b * .5]; if (Math.abs(q[0]) > 40 || Math.abs(q[1]) > 60 || q[1] > 58 || open.has(key(...q)) || top(...q) > .3 || top(u + a * .25, v + b * .25) > .3) continue; open.add(key(...q)); queue.push(q); } }
  const seen = new Set([...open].map(q => pyramidRoom(...q.split(',').map(Number))?.id)); for (const r of pyramid.rooms) assert.ok(seen.has(r.id), r.id);
  assert.equal(k.roof(p.at[0] - 19, p.at[1] + 3), 1); assert.equal(k.roof(p.at[0], p.at[1]), 0); assert.equal(k.roof(p.at[0] - 22, p.at[1] + 40), 0);
  // The stone never covers a room higher than what stands over it.
  for (const r of pyramid.rooms) { const [a, b, c, d] = r.box, far = Math.max(-a, -b, c, r.id === 'porche' ? 0 : d); assert.ok(api.pyramidFace(far) > r.high + 1, r.id); }
  for (const g of k.grove) assert.ok(!p.covers(...g.at)); assert.ok(!/predator|yautja|weyland|bouvet/i.test(JSON.stringify(pyramid.rooms)));
});
test('les murs de la pyramide : une issue reste toujours, personne n’est écrasé, le sceau les calme', () => {
  const {pyramid} = api, p = k.tomb, s = new api.ExoArenaSession({getItem: () => null, setItem() {}}), log = api.arenaLog(site, jd), put = (u, v) => Object.assign(log.exo, k.point(p.at[0] + u, p.at[1] + v)), now = {events: [], dodging: false, veiled: false, health: 100, full: 100, high: 0}, wait = t => { for (let i = 0; i < t * 10; i++) s.step(log, .1, now); };
  s.reset(); put(-22, 20); assert.ok(!s.touch(log)); assert.equal(s.readout(log).pyramid.id, 'porche');
  const [u, v] = pyramid.sarcophagus.at; put(u, v + 3); assert.ok(s.readout(log).pyramid.seal); assert.ok(s.touch(log)); assert.ok(s.drain().some(c => c.type === 'stone')); wait(5);
  assert.deepEqual([...p.gates], [0, 1, 0].map((x, i) => +api.gateShut(i, 0))); for (const state of [0, 1]) assert.ok([0, 1].some(i => !api.gateShut(i, state)), 'un couloir reste ouvert');
  // Under a slab at the moment it should fall: it waits, then falls behind the hunter.
  const [a, b, c, d] = pyramid.gates[0].box; put((a + c) / 2, (b + d) / 2); const shut = [0, 1].find(q => api.gateShut(0, q)); wait(pyramid.shift.everyS * (shut + 2) + 6 - s.shift.clock); assert.ok(api.gateShut(0, s.shift.state)); assert.equal(p.gates[0], 0, 'la dalle attend'); assert.equal(k.top(p.at[0] + (a + c) / 2, p.at[1] + (b + d) / 2), 0);
  put((a + c) / 2 + 6, (b + d) / 2); wait(5); assert.equal(p.gates[0], 1); assert.ok(k.top(p.at[0] + (a + c) / 2, p.at[1] + (b + d) / 2) > 5);
  put(u, v + 3); assert.ok(s.touch(log)); wait(5); assert.deepEqual([...p.gates], [0, 0, 0]); assert.equal(s.readout(log).pyramid.moving, false); s.reset();
});

test('sous un toit la vue recule jusqu’au mur, sans jamais passer derrière', () => {
  const wall = (x, y, z) => z > 2 && z < 2.4, far = api.stepBack({x: 0, y: 2, z: 0}, {x: 0, y: 3, z: 5}, wall); assert.ok(far * 5 < 2 - .2 && far * 5 > 1.2);
  assert.equal(api.stepBack({x: 0, y: 2, z: 0}, {x: 0, y: 3, z: 1.2}, wall), 1); assert.equal(api.stepBack({x: 0, y: 2, z: 0}, {x: 0, y: 2, z: 5}, () => true), 0);
  const {pyramid} = api, p = k.tomb; for (const r of pyramid.rooms) assert.equal(p.ceiling(p.at[0] + (r.box[0] + r.box[2]) / 2, p.at[1] + (r.box[1] + r.box[3]) / 2), r.high); assert.equal(p.ceiling(0, 0), Infinity); assert.equal(k.ceiling(0, 0), Infinity); assert.ok(k.ceiling(-176, 52) < 20);
});

const guestFixture=()=>{
  const state=api.createSpeeState(),s=new api.ExoArenaSession(null),log=api.arenaLog(site,jd);
  Object.assign(state,{space:log,phase:'space',insertion:'ship',third:false});
  s.bind(state);
  const land=api.makeTerrain(api.starSystem(log.interstellar.systemId).bodies.find(b=>b.id===ARENA.body),[],log.interstellar.systemId);
  const stay=(x,z)=>{
    const at=k.point(x,z);
    Object.assign(log.exo,at,{floor:land.footing(at)});
  };
  const tick=(t=dt)=>s.step(log,t,{events:[],dodging:true,veiled:false,health:100,full:100,high:0});
  const follow=()=>{
    const v=s.guests.active;
    let last=api.guestPlace(v),i=0;
    while(++i<1500&&['road','leave'].includes(v.stage)){
      assert.ok(api.validGuests(s.guests));
      stay(last.x,last.z+2.6);tick(.1);
      const p=api.guestPlace(v);
      assert.ok(api.gap(p,last)<=.411,'le guide parcourt le trajet sans saut');
      assert.ok(k.top(p.x,p.z)<.1,'passage libre');
      last=p;
    }
    assert.ok(i<1500);
  };
  return {state,s,log,stay,tick,follow,land};
};

test('Cinq réveils et cinq libérations possibles, sans jamais imposer le combat',()=>{
  const {s,log,state,stay,tick,follow}=guestFixture();
  const saved=()=>api.migrateSpeeState(JSON.parse(JSON.stringify(state)));
  stay(-199,52);assert.ok(!s.guest(log),'bête sous garde avant les quatre départs');
  for(const id of api.guestIds){
    const who=api.person(id),[x,z]=who.at;
    stay(id==='bete'?x+4.4:x,z+(id==='bete'?0:who.turn?2.8:-2.8));
    assert.equal(s.readout(log).guest.stage,'sleep');assert.ok(s.guest(log));
    assert.ok(!s.guest(log));assert.ok(!s.begin(log,{kind:'guest',id}));
    tick(2);
    assert.deepEqual(saved().guests,s.guests);
    tick(5);assert.equal(s.guests.active.stage,'ask');assert.ok(s.guest(log,true));
    const v=s.guests.active;
    assert.equal(v.stage,'leave');stay(-110,30);tick(1);
    assert.equal(v.paused,true);assert.equal(v.metres,0);
    assert.equal(saved().guests.active.paused,true);
    follow();assert.equal(v.stage,'quay');assert.ok(s.guest(log));
    tick(3.2);assert.equal(api.released(s.guests,id),false);
    assert.equal(saved().guests.active.stage,'aboard');
    tick(api.embark);assert.equal(s.guests.active,null);assert.ok(api.released(s.guests,id));
    assert.equal(saved().guests.free,s.guests.free);
    stay(id==='bete'?x+4.4:x,z+(id==='bete'?0:who.turn?2.8:-2.8));
    assert.ok(!s.guest(log));assert.equal(s.readout(log).guest.stage,'empty');
  }
  assert.equal(s.guests.free,31);assert.equal(s.guests.wins,0);
  assert.deepEqual(s.register,api.newArena());
  s.bind(api.createSpeeState());assert.equal(s.guests.free,0);
  s.bind(saved());assert.equal(s.guests.free,31);
});

test('Chaque volontaire rejoint le cercle à pied, défend son style puis repart sans trophée',()=>{
  const {s,log,state,stay,tick,follow}=guestFixture(),styles=new Set();
  for(const id of api.guestIds){
    const c=api.person(id);
    stay(id==='bete'?-199:c.at[0],id==='bete'?52:c.at[1]+(c.turn?2.8:-2.8));
    assert.ok(s.guest(log));tick(7);assert.ok(s.guest(log));assert.equal(s.guests.active.stage,'road');
    assert.ok(!s.begin(log,{kind:'guest',id}));
    follow();assert.equal(s.guests.active.stage,'gate');
    stay(-12,0);const snapshot=structuredClone(log.exo);
    assert.ok(s.guest(log));assert.deepEqual(log.exo,snapshot);
    const b=s.bout,f=b.foes[0];
    assert.equal(f.id,id);assert.ok(!f.masked);styles.add(f.stats.reach);
    assert.equal(b.line.kind,'guest');assert.ok(!b.line.first);
    assert.ok(Math.abs(flat(k,f.at).x+6.3)<.001);assert.ok(api.validGuests(state.guests));
    const {seconds}=play(b,{damage:46});assert.ok(seconds<400);
    assert.equal(b.phase,'won',id);
    assert.equal(api.settle(s.register,b).reward,null);
    for(let i=0;i<320&&s.bout;i++)tick();
    assert.equal(s.bout,null);assert.equal(s.result,null);
    const at=api.guestPlace(s.guests.active);
    assert.ok(s.guests.wins&api.sealOf(id));assert.equal(s.guests.active.stage,'after');
    assert.ok(api.gap(at,flat(k,f.at))<.1);
    stay(at.x,at.z+1.5);assert.ok(s.guest(log));
    follow();assert.ok(s.guest(log));tick(30);
  }
  assert.equal(styles.size,5);assert.equal(state.guests.wins,31);
  assert.deepEqual(s.register,api.newArena());
});

test('Un échec n’enferme personne. Le registre par partie refuse toute étape impossible',()=>{
  const {s,log,state,stay,tick,follow}=guestFixture();
  stay(-155.25,47.5);s.guest(log);tick(6);s.guest(log);follow();stay(-9,0);
  assert.ok(s.guest(log));stay(24,0);
  for(let i=0;i<600&&s.bout;i++)tick();
  assert.equal(s.guests.active.stage,'after');assert.equal(s.guests.falls,1);
  assert.ok(!s.guests.wins);
  const p=api.guestPlace(s.guests.active);
  stay(p.x,p.z+1);assert.ok(s.guest(log,true));
  assert.equal(s.guests.active.stage,'gate');
  assert.ok(api.gap(p,api.guestPlace(s.guests.active))<1e-6);
  assert.ok(api.isSpeeState(state));
  const errors=[
    g=>g.version++,g=>{g.free=16;},g=>{g.free=1;},g=>{g.wins=4;},g=>{g.active.stage='clan';},
    g=>{g.active.id='absent';},g=>{g.active.origin.x=120;},g=>{g.active.extra=false;},
    g=>{g.active.metres=900;},g=>{g.active.time=-.2;},g=>{g.active.paused=true;},
  ];
  for(const corrupt of errors){
    const bad=structuredClone(state);corrupt(bad.guests);assert.equal(api.isSpeeState(bad),false,String(corrupt));
    assert.throws(()=>api.migrateSpeeState(bad));
  }
});

test('Le corps de la Nef suit le parcours, quatre vitres et la cage se lèvent, les huit bras gardent leur portée',()=>{
  const {s,log}=guestFixture(),view=new api.CaptiveHallView(),actors=new api.GuestActors(),scene=s.scene(log);
  const camera=new api.PerspectiveCamera(),frame={
    dt:1/60,time:3,camera,at:p=>{const {x,z}=flat(k,p);return new api.Vector3(x,0,z);},
    yaw:(p,h)=>h,places:new Map(),feet:new api.Vector3(),vision:'normal',
  };
  camera.position.set(-177,2,52);view.update(k,frame,false,s.guests);
  assert.deepEqual(view.byWindow.filter(Boolean).sort(),[...api.guestIds].sort());
  actors.update(scene,frame,false);
  assert.equal(actors.people.size,4);
  const rig=actors.animal.root.children[0];
  assert.ok(rig.isSkinnedMesh);assert.equal(rig.skeleton.bones.length,17);
  const weights=rig.geometry.getAttribute('skinWeight');
  for(let i=0;i<weights.count;i+=71){
    assert.ok(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)<1e-6);
  }
  for(const id of api.guestIds){
    assert.ok(api.wake(scene.guests,id));const v=scene.guests.active;
    api.advance(scene.guests,api.guestPlace(v),4);
    view.update(k,frame,false,scene.guests);actors.update(scene,frame,false);
    assert.ok(view.panes.instanceMatrix.array[view.byWindow.indexOf(id)*16+5]<.01);
    api.advance(scene.guests,api.guestPlace(v),2);api.accept(v,true);
    const body=id==='bete'?actors.animal.root:actors.people.get(id).body;
    for(let i=0;i<180&&v.stage==='leave';i++){
      const actor=api.guestPlace(v);
      camera.position.set(actor.x,1.8,actor.z+4);
      api.advance(scene.guests,actor,.35);actors.update(scene,frame,false);
      assert.ok(body.visible);const p=api.guestPlace(v);
      assert.ok(Math.hypot(body.position.x-p.x,body.position.z-p.z)<.001);
    }
    assert.equal(v.stage,'quay');assert.ok(actors.tender.root.visible);
    api.accept(v);api.advance(scene.guests,api.guestPlace(v),8.6);
    actors.update(scene,frame,false);assert.ok(actors.tender.root.position.y>1);
    assert.equal(actors.tender.exhausts.filter(m=>m.visible).length,4);
    api.advance(scene.guests,api.guestPlace(v),2.1);actors.update(scene,frame,false);
    assert.equal(actors.tender.exhausts.filter(m=>m.visible).length,6);
    for(const thruster of actors.tender.exhausts){
      const thrust=new api.Vector3(0,1,0).applyQuaternion(thruster.quaternion);
      assert.ok(thrust.y<-.999||thrust.z>.999);
    }
    api.advance(scene.guests,api.guestPlace(v),10);actors.update(scene,frame,false);
    assert.ok(!body.visible);assert.ok(!actors.tender.root.visible);
  }
  for(const lod of actors.animal.skins)if(lod)for(const link of lod.arms){
    assert.ok(Math.abs(link.root.quaternion.length()-1)<1e-6);
    assert.ok(Math.abs(link.knee.quaternion.length()-1)<1e-6);
  }
  view.dispose();actors.dispose();
});

test('Quai de secours · train posé, attente au-dessus du joueur et coque solide pendant le chargement',()=>{
  const {s,log,stay,land,tick,follow}=guestFixture(),pad=api.transportPad;
  for(const z of [-13,-6.28,5.63,9.3,14.55])for(const x of [-7,-4.85,0,4.85,7]){
    const p=k.point(pad.x+x,pad.z+z);
    assert.ok(Math.abs(land.footing(p)-ARENA.level)<.01);
  }
  api.wake(s.guests,'skene');tick(api.thaw+.2);
  const v=s.guests.active;
  api.accept(v,true);stay(pad.x,pad.z);tick(9);
  assert.equal(v.time,5.5);assert.equal(v.paused,true);
  assert.match(api.guestReport(s.guests,pad,0).message,/stationnaire/);
  follow();assert.equal(v.stage,'quay');
  stay(pad.x,pad.z+16);
  const c={forward:1,right:0,lift:0,pitch:0,yaw:0,sprint:false};
  log.exo.heading=0;log.exo.motion=0;
  api.stepExo(log,c,1.3,undefined,undefined,v);
  let p=flat(k,log.exo);
  assert.ok(p.z>=pad.z+14.45&&p.z<pad.z+15);
  api.accept(v);tick(10);api.stepExo(log,c,.8,undefined,undefined,v);
  p=flat(k,log.exo);
  assert.ok(p.z<pad.z+14);
});
