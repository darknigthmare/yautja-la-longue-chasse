import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)),
  contents: "export * from './warSiege'; export * from '../systems/clanWarSiegeV1';"}, bundle: true, format: 'esm', platform: 'node', write: false, loader: {'.json': 'json'}});
const war = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {WarSiegeSession, SIEGE_CONFIG_V1: rules, WAR_KEY, warFigures, readWarRegister, warBlocked, zOf} = war;
const still = {forward: 0, right: 0, lift: 0, yaw: 0, pitch: 0, sprint: false}, ahead = {...still, forward: 1, sprint: true};
const memory = raw => { const data = new Map(raw ? [[WAR_KEY, raw]] : []); return {data, getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v)}; };
const run = (w, seconds, c = still, each = () => {}) => { for (let i = 0; i < seconds * 30 && !w.over; i++) { w.step(typeof c === 'function' ? c(w) : c, 1 / 30); each(w); } };

test('without a hand on it, the field is the siege of the campaign, tick for tick', () => {
  const w = new WarSiegeSession(7, 0, memory()); let judge = war.createSiegeStateV1(7);
  run(w, 30); for (let i = 0; i < w.state.tick; i++) judge = war.stepSiegeV1(judge);
  assert.deepEqual(w.state, judge);
});
test('every living body stands somewhere, apart from the others, and the unarmed are never foes', () => {
  const w = new WarSiegeSession(3, 0, memory());
  for (const i of [1, 2, 3]) { w.act('squad' + i); w.act('advance'); }
  run(w, 70, still, () => {
    const list = warFigures(w.state), ids = new Set(list.map(f => f.id)); assert.equal(ids.size, list.length);
    for (const f of list) assert.ok([f.x, f.y, f.z, f.heading].every(Number.isFinite));
    assert.equal(list.filter(f => f.side === 'unarmed').length, w.state.lanes.reduce((n, l) => n + l.unarmed, 0));
  });
});
test('the wall stops the hunter until its breach is open', () => {
  const w = new WarSiegeSession(3, 0, memory()), z = zOf(rules.field.wallX);
  assert.ok(warBlocked(w.state, 0, z)); assert.ok(warBlocked({...w.state, lanes: w.state.lanes.map(l => ({...l, breached: true}))}, 12, z));
  assert.ok(!warBlocked({...w.state, lanes: w.state.lanes.map(l => ({...l, breached: true}))}, 0, z));
  w.me.x = 0; run(w, 25, ahead); assert.ok(w.me.z > z);
});
test('no light leaves the shoulder towards a sector unread or that shelters the unarmed', () => {
  const w = new WarSiegeSession(3, 0, memory()), lane = w.state.lanes.find(l => l.id === 'chenils');
  assert.ok(lane.unarmed > 0); w.me.x = 30; w.me.z = zOf(45); w.me.pitch = Math.atan2(10, 26);
  assert.ok(w.target()?.id.startsWith('tir-chenils')); w.act('plasma'); assert.equal(w.shots.length, 0);
  w.act('thermal'); w.act('plasma'); assert.equal(w.shots.length, 0); assert.equal(w.state.honour.refusedShots, 1);
  w.state = {...w.state, lanes: w.state.lanes.map(l => ({...l, unarmed: 0}))}; w.act('plasma'); assert.equal(w.shots.length, 1);
});
test('a fallen hunter comes back to the camp, weaker, and nothing is lost', () => {
  const w = new WarSiegeSession(3, 0, memory()); w.me.life = 1; w.me.x = 0; w.me.z = zOf(50);
  run(w, 8); assert.equal(w.me.falls, 1); run(w, 12); assert.equal(w.me.down, 0); assert.ok(w.me.z > 0 && w.me.life >= 60);
});
/** A plain captain: gate first, everybody advances, the hunter follows and strikes. */
function captain(w) {
  for (const [i, q] of w.state.squads.entries()) if (!q.reserve && q.mode === 'camp') { w.picked = i; w.me.x = 0; w.act('lane'); w.act('advance'); }
}
test('the siege can be won, the hunter helps, and one line is written', () => {
  const alone = [], led = [];
  for (let seed = 1; seed <= 12; seed++) for (const help of [false, true]) {
    const store = memory(), w = new WarSiegeSession(seed, 2461398, store); captain(w);
    run(w, 331, me => {
      if (!help) return still;
      const foe = me.figures().filter(f => f.side === 'foe' && !f.y).sort((a, b) => Math.hypot(a.x - me.me.x, a.z - me.me.z) - Math.hypot(b.x - me.me.x, b.z - me.me.z))[0];
      const goal = foe && me.state.lanes.some(l => l.breached) ? foe : {x: 0, z: zOf(57)}; me.me.yaw = Math.atan2(goal.x - me.me.x, -(goal.z - me.me.z));
      me.act('blade'); return Math.hypot(goal.x - me.me.x, goal.z - me.me.z) > 2 ? ahead : still;
    }, me => { if (me.state.breachTime !== null && me.state.time > me.state.breachTime + 24 && !me.state.reserveCommitted) me.act('reserve'); for (const [i, q] of me.state.squads.entries()) if (q.mode === 'hold' && !q.engaged) { me.picked = i; me.act('advance'); } });
    assert.ok(w.over); (help ? led : alone).push(w.state.outcome === 'victory');
    const {sieges} = readWarRegister(store.getItem(WAR_KEY)); assert.equal(sieges.length, 1); assert.equal(sieges[0].outcome, w.state.outcome); assert.equal(w.state.honour.unarmedHarmed, 0);
  }
  const wins = l => l.filter(Boolean).length; console.log('victoires sans le chasseur', wins(alone), 'avec', wins(led), 'sur', alone.length);
  assert.ok(wins(led) >= wins(alone)); assert.ok(wins(led) >= 6);
});
test('a register of another version is read as null and never overwritten', () => {
  for (const raw of ['{', '{"version":2,"sieges":[]}', '{"version":1,"sieges":[{"seed":1}]}', '{"version":1,"sieges":[],"x":1}']) {
    assert.equal(readWarRegister(raw), null); const store = memory(raw), w = new WarSiegeSession(1, 0, store); w.act('retreat'); assert.ok(!w.over); w.act('retreat'); assert.ok(w.over); assert.equal(store.getItem(WAR_KEY), raw);
  }
});
