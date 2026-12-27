import assert from 'node:assert/strict';
import test from 'node:test';
import {api} from './spee-exo-fixture.mjs';

const {war, battle: W, rangeTo, travel, starSystem, makeTerrain} = api, dt = 1 / 60, radius = 5e6;
const site = {lat: 12, lon: -50, heading: .4}, KINDS = ['assault', 'front', 'stealth', 'raid', 'escort', 'extraction', 'canyon', 'duel'];
const open = (kind, more = {}) => W.openBattle({kind, threat: 1, clan: 'Maisons du Givre', region: 'Korthas', chief: 'Vohl-Taar', site, radius, seed: 'essai/' + kind, ...more});
const input = (b, me, more = {}) => ({at: me.at, heading: me.heading, pitch: 0, radius, dodging: false, veiled: false, still: false, holding: false, reachM: 0, arc: 0, damage: 0, unfair: false, parried: false, stunned: false, health: 100, takes: 0, open: () => true, clear: () => true, ...more});
const start = b => ({at: W.battlePoint(b, war.warData.layouts[b.kind].drop), heading: b.site.heading});

/** A steady hunter: walks to the next goal, dodges what is announced, cuts what is open. */
function play(kind, {seconds = 900, tough = 1, ...more} = {}) {
  const b = open(kind, more), me = start(b); let health = 100, next = 0, dodge = 0; const seen = new Set();
  for (let t = 0; t < seconds && !b.over; t += dt) {
    const foes = W.upright(b).filter(f => f.awake), close = foes.map(f => ({f, ...rangeTo(me.at, f.at, radius)})).sort((p, q) => p.distance - q.distance)[0];
    let goal = close && close.distance < 30 ? close.f.at : W.battleGoal(b, me.at)?.at;
    // In front of the sled, as far as the road is safe.
    if (b.sled && b.sled.state !== 'done' && !(close && close.distance < 30) && W.battleStep(b).id !== 'scan') { const s = W.battleFlat(b, b.sled.at); goal = W.battlePoint(b, [s.x, s.z - 14]); }
    else if (!goal) goal = b.site;
    const hold = b.marks.find(m => m.kind === 'hold' && !m.done); if (hold && !(close && close.distance < 24) && (!b.sled || b.sled.state === 'done') && W.battleStep(b).id !== 'scan') goal = hold.at;
    const way = rangeTo(me.at, goal, radius), stop = goal === close?.f.at ? 1.9 : 1;
    me.heading = way.bearing; if (way.distance > stop) { const p = travel(me.at, way.bearing, Math.min(7 * dt, way.distance - stop), radius); if (!W.battleSolid(b, p)) me.at = p; else me.at = travel(me.at, way.bearing + 1.4, 7 * dt, radius); }
    if (close && (close.f.mode === 'tell' && close.f.until - close.f.tick < 5 || close.f.mode === 'strike') && t > dodge + .9) dodge = t + .4;
    const cut = close && close.distance < 3 && t >= next && !['tell', 'strike'].includes(close.f.mode); if (cut) next = t + .5;
    const r = W.stepBattle(b, dt, input(b, me, {dodging: t < dodge, holding: W.battleStep(b).id === 'recover', still: way.distance < stop + .2, health, ...cut ? {weapon: 'blade', reachM: 3, arc: .9, damage: 58} : {}}));
    for (const h of r.harm) health -= h.damage * tough; health = Math.min(100, health + dt * 1.5); for (const c of r.cues) seen.add(c.type);
    assert.ok(foes.length <= 13, 'trop d’adversaires');
  }
  return {b, health, seen};
}

test('la campagne de la 2D reste seul juge : déclaration, points, résultat, relecture stricte', () => {
  let r = war.declareWar(war.newConquest(), 'maisons-du-givre', 77, 1000);
  assert.equal(r.campaigns.length, 1); assert.equal(war.declareWar(r, 'maisons-du-givre', 5, 2000), r, 'une guerre à la fois par clan');
  const c = war.campaignOf(r, 'maisons-du-givre'), p = c.regions.find(q => !q.capital).points[0], chief = c.regions.find(q => q.capital).points[0];
  assert.match(war.warIssue(c, chief.id), /chef/); assert.equal(war.warIssue(c, p.id), null);
  const won = war.warResult(r, 'maisons-du-givre', p.id, 'victory', 3000); assert.ok(won.accepted);
  assert.equal(war.pointOf(war.campaignOf(won.register, 'maisons-du-givre'), p.id).point.status, 'done');
  assert.equal(war.warResult(won.register, 'maisons-du-givre', p.id, 'victory', 4000).accepted, false);
  assert.deepEqual(war.readConquest(JSON.stringify(won.register)), won.register);
  for (const bad of ['{', '{"version":2,"campaigns":[]}', JSON.stringify({...won.register, more: 1}), JSON.stringify({version: 1, campaigns: [c, c]})]) assert.equal(war.readConquest(bad), null);
  // The whole war: every region, then the chief.
  r = won.register; for (const q of c.regions.filter(q => !q.capital).flatMap(q => q.points)) r = war.warResult(r, 'maisons-du-givre', q.id, 'victory', 5000).register;
  r = war.warResult(r, 'maisons-du-givre', chief.id, 'victory', 6000).register; assert.equal(war.campaignOf(r, 'maisons-du-givre').status, 'victory');
  assert.equal(war.campaignOf(war.declareWar(r, 'maisons-du-givre', 9, 7000), 'maisons-du-givre').status, 'active');
});

test('chaque mode de la 2D a sa bataille, chaque clan son vrai monde, sans nom de la franchise', () => {
  for (const {id, name} of war.WAR_CLANS) {
    assert.doesNotMatch(name, /predator|yautja/i);
    for (const entropy of [1, 99, 123456]) {
      const r = war.declareWar(war.newConquest(), id, entropy, 1), c = r.campaigns[0], w = war.warWorld(c), body = starSystem(w.system).bodies.find(b => b.id === w.body);
      assert.equal(body.kind, 'planet'); assert.deepEqual(war.warWorld(c), w);
      for (const p of c.regions.flatMap(q => q.points)) { assert.ok(war.battleKind(p), p.modeId); assert.doesNotMatch(war.warMode(p), /V1|2D|RTS|Pit/); assert.ok(Math.abs(war.pointPlace(p).lat) <= 74 && Math.abs(war.pointPlace(p).lon) <= 180); }
      assert.doesNotMatch(war.warWords(c.log[0].text, id), /predator/i);
    }
  }
});

test('le lieu d’un point est ferme, au sec, toujours le même', () => {
  const c = war.declareWar(war.newConquest(), 'peuple-des-citernes', 4, 1).campaigns[0], w = war.warWorld(c), body = starSystem(w.system).bodies.find(b => b.id === w.body), t = makeTerrain(body, [], w.system);
  for (const p of c.regions.flatMap(q => q.points).slice(0, 5)) {
    const kind = war.battleKind(p) === 'siege' ? 'assault' : war.battleKind(p), s = war.warSite(w, p, kind, t);
    assert.deepEqual(war.warSite(w, p, kind, t), s); assert.ok(rangeTo(war.pointPlace(p), s, t.radius).distance < 6000);
    assert.ok(Math.abs(t.sample(W.battlePoint({site: s, radius: t.radius}, war.warData.layouts[kind].drop)) - t.sample(s)) < 45);
  }
});

test('les nombres des vagues et des objectifs sont ceux de la 2D', () => {
  const b = open('assault'); assert.deepEqual(b.steps.map(s => [s.id, s.count]), [['scan', 2], ['hunt', 6], ['boss', 1], ['extract', 1]]); assert.equal(b.foes.length, 6);
  assert.equal(open('raid', {threat: 3}).deadline, 480); assert.equal(open('escort').sled.health, 100); assert.equal(open('extraction').still.length, 6); assert.equal(open('stealth').allies.length, 0);
});

for (const kind of KINDS) test('bataille gagnable : ' + kind, () => {
  const {b, seen} = play(kind, {tough: kind === 'stealth' ? .5 : .35});
  assert.equal(b.over, 'victory', kind + ' ' + b.why + ' ' + JSON.stringify({step: b.step, count: b.count, sled: b.sled?.state, foes: W.upright(b).length, t: b.tick / 40}));
  assert.ok(seen.has('victory'));
});

test('ce qui perd : la chute et la relève ; ce qui replie : l’alarme et partir', () => {
  const idle = (kind, me, seconds, more = {}, set = {}) => { const b = Object.assign(open(kind), set), at = me(b); let harm = 0; for (let t = 0; t < seconds && !b.over; t += dt) for (const h of W.stepBattle(b, dt, input(b, at, more)).harm) harm += h.damage; return {b, harm}; };
  const drop = b => start(b);
  assert.equal(idle('raid', drop, 601).b.over, 'defeat');
  const gone = idle('front', b => ({at: W.battlePoint(b, [0, 400]), heading: 0}), 1).b; assert.equal(gone.over, 'retreat');
  const fallen = idle('assault', b => ({at: W.battlePoint(b, [0, 10]), heading: 0}), 60, {health: 12}); assert.equal(fallen.b.over, 'defeat'); assert.ok(fallen.harm < 12, 'jamais le dernier souffle');
  const alarm = idle('stealth', b => ({at: W.battlePoint(b, [-24, 30]), heading: 0}), 60, {dodging: true}).b; assert.equal(alarm.over, 'retreat'); assert.match(alarm.why, /bouclé/);
});

test('le convoi brûle et les blessés tombent quand le combat reste sur eux', () => {
  const b = open('escort'); for (const f of b.foes) { f.awake = true; f.mode = 'reel'; f.until = 1e9; f.at = b.sled.at; } const far = {at: W.battlePoint(b, [40, 100]), heading: 0};
  for (let t = 0; t < 40 && !b.over; t += dt) W.stepBattle(b, dt, input(b, far, {health: 1e6, dodging: true})); assert.equal(b.over, 'defeat'); assert.equal(b.sled.health, 0);
  const e = open('extraction'); e.step = 1; const m = e.marks.find(q => q.kind === 'hold'), me = {at: m.at, heading: 0};
  for (let n = 0; n < 3 && !e.over; n++) { m.k = 0; for (let t = 0; t < 7 && !e.over; t += dt) { m.k = Math.min(m.k, .5); for (const f of W.upright(e)) { f.awake = true; f.at = travel(m.at, 1, 8, radius); } W.stepBattle(e, dt, input(e, me, {dodging: true})); } }
  assert.equal(e.over, 'defeat'); assert.equal(e.casualties, 3);
});

test('sous le voile et de loin, les veilleurs ne donnent pas l’alerte', () => {
  const b = open('stealth'), at = W.battlePoint(b, [-24, 52]); for (let t = 0; t < 20; t += dt) W.stepBattle(b, dt, input(b, {at, heading: b.site.heading}, {veiled: true, still: true}));
  assert.ok(b.foes.every(f => !f.awake)); assert.equal(b.alarm.on, false); assert.ok(b.marks[0].done, 'relevé à distance');
});

test('le duel du chef : lames seules, visage visible', () => {
  const b = open('duel'), me = {at: W.battlePoint(b, [0, -2]), heading: b.site.heading}; for (let t = 0; t < 3; t += dt) W.stepBattle(b, dt, input(b, me));
  assert.ok(b.foes[0].awake); W.stepBattle(b, dt, input(b, me, {unfair: true})); assert.equal(b.over, 'defeat');
});

test('la chasse du territoire se juge sur le registre de chasse', () => {
  const b = open('hunt', {takes: 2}), me = start(b); W.stepBattle(b, dt, input(b, me, {takes: 2})); assert.equal(b.over, null); W.stepBattle(b, dt, input(b, me, {takes: 3})); assert.equal(b.over, 'victory');
});

test('les alliés ne prennent pas le dernier souffle du chef adverse', () => {
  const b = open('assault'); b.step = 2; const me = {at: W.battlePoint(b, [0, -12]), heading: 0}; for (const f of b.foes) f.fell = 0;
  for (let t = 0; t < 90 && !b.over; t += dt) W.stepBattle(b, dt, input(b, me, {dodging: true}));
  const f = b.foes.find(q => q.role === 'boss'); assert.ok(f && f.hp > 0 && f.fell === undefined);
});

/** A shelf in memory, and a session that has declared war on the people of the cisterns. */
function campaign(raw = null) {
  const shelf = {raw, writes: 0}, s = new api.ExoWarSession({getItem: () => shelf.raw, setItem: (_, v) => { shelf.raw = v; shelf.writes++; }});
  return {s, shelf, declared: s.declare('peuple-des-citernes', 28, 1000)};
}
const still = {events: [], dodging: false, veiled: false, holding: false, health: 100, takes: 0};
const orderOf = (s, kind) => { const c = war.campaignOf(s.register, 'peuple-des-citernes'), p = c.regions.filter(q => !q.capital).flatMap(q => q.points).find(q => war.battleKind(q) === kind && !war.warIssue(c, q.id)); return p && {clan: 'peuple-des-citernes', point: p.id}; };

test('la bataille s’ouvre à pied sur le vrai sol du monde de la guerre, pour chaque sorte de point', () => {
  const {s} = campaign(); let seen = 0;
  for (const kind of [...KINDS, 'hunt']) {
    const order = orderOf(s, kind); if (!order) continue; seen++;
    const ready = s.prepare(order, () => 0); assert.ok(ready, kind); assert.deepEqual(s.prepare(order, () => 0).place, ready.place, 'toujours le même lieu');
    const log = api.warLog(ready.world, ready.place, {lat: 10, lon: 20}, 2451000.5); assert.ok(log, kind); s.begin(order, ready);
    assert.equal(log.exo.body, ready.world.body); assert.ok(log.exo.onFoot); assert.ok(!W.battleSolid(ready.battle, log.exo), 'dépôt libre');
    for (let i = 0; i < 30; i++) s.step(log, 1 / 60, still);
    const r = s.readout(log); assert.equal(r.kind, kind); assert.equal(r.over, null); assert.ok(r.label.length > 3); assert.ok(kind === 'hunt' || r.goal && r.goal.distance < 330, kind);
  }
  assert.ok(seen >= 5, 'sortes ouvertes : ' + seen);
});

test('le résultat d’une bataille ne s’applique qu’une fois ; partir est un repli', () => {
  const {s, shelf} = campaign(), order = orderOf(s, 'assault'), ready = s.prepare(order, () => 0), log = api.warLog(ready.world, ready.place, {lat: 10, lon: 20}, 2451000.5);
  s.begin(order, ready); s.step(log, 1 / 60, still); assert.ok(s.retreat(log)); assert.equal(s.retreat(log), false); assert.equal(s.battle.over, 'retreat');
  assert.ok(s.settle(order, s.battle.over, 2000, s.battle)); const point = () => war.pointOf(war.campaignOf(s.register, order.clan), order.point).point; assert.notEqual(point().status, 'done');
  assert.ok(s.settle(order, 'victory', 3000, null)); assert.equal(point().status, 'done'); const {raw, writes} = shelf;
  assert.equal(s.settle(order, 'victory', 4000, null), null); assert.equal(s.prepare(order, () => 0), null); assert.deepEqual([shelf.raw, shelf.writes], [raw, writes]);
  assert.deepEqual(new api.ExoWarSession({getItem: () => raw, setItem() {}}).register, s.register);
});

test('un registre de conquête illisible est gardé tel quel', () => {
  const {s, shelf, declared} = campaign('{"version":9}'); assert.equal(declared, false); assert.match(s.warning, /conservé/); s.persist(); assert.deepEqual([shelf.raw, shelf.writes], ['{"version":9}', 0]);
  // Written over by a later version while this one plays: nothing of it is lost.
  const b = campaign(); b.shelf.raw = '{"version":9}'; b.s.persist(); assert.equal(b.shelf.raw, '{"version":9}');
});
