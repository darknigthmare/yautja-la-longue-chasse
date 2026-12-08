import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = build({
  stdin: { contents: `export * from "./app/game/systems/houndLeashV1.ts"; export * from "./app/game/systems/huntingHoundsV147.ts";`, resolveDir: root, loader: "ts" },
  bundle: true, format: "esm", platform: "node", target: "es2022", write: false, logLevel: "silent",
}).then(result => import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64")));

const origin = { x: 0, y: 0 };
const hound = { id: "breche", catalogueId: "original-companion-05", name: "Brèche", condition: "ready", bond: 100, sessionId: null, sessionGain: 0, woundedAt: null, diedAt: null };
const lengthOf = nodes => nodes.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - nodes[i].x, p.y - nodes[i].y), 0);
function tether(m, at = { x: 40, y: 0 }, options = {}) {
  const field = m.createHoundFieldV147(hound, at);
  const result = m.issueHoundLeashV1(field, true, { hand: origin, ...options });
  assert.equal(result.ok, true);
  return result.field;
}
function steps(m, current, n, input = {}) {
  const events = [];
  let field = current;
  for (let i = 0; i < n; i++) {
    const result = m.stepHoundFieldV147(field, { dt: 1 / 60, player: origin, prey: [], leash: { hand: origin }, ...input });
    field = result.field; events.push(...result.events);
  }
  return { field, events };
}

test("Leash clips on at contact, can be released remotely, and changes no campaign value", async () => {
  const m = await bundle;
  const initial = m.createHoundFieldV147(hound, { x: 40, y: 0 });
  const before = structuredClone(initial);
  const attached = m.issueHoundLeashV1(initial, true, { hand: origin });
  assert.equal(attached.ok, true);
  assert.deepEqual(initial, before);
  assert.deepEqual({ ...attached.field, leashV1: undefined }, { ...initial, leashV1: undefined });
  assert.equal(attached.field.leashV1.nodes.length, 25);
  const released = m.issueHoundLeashV1(attached.field, false, { hand: { x: -300, y: 0 } });
  assert.equal(released.ok, true);
  assert.equal(released.field.leashV1.attached, false);
  assert.equal(m.houndLeashLinksV1(released.field.leashV1).length, 0);
  assert.equal(attached.field.leashV1.attached, true);
});

test("Remote, obstructed and invalid-length reattachments are refused", async () => {
  const m = await bundle;
  const field = m.createHoundFieldV147(hound, { x: 90, y: 0 });
  assert.equal(m.issueHoundLeashV1(field, true, { hand: origin }).reason, "too-far");
  const close = { ...field, x: 40 };
  assert.equal(m.issueHoundLeashV1(close, true, { hand: origin, length: 1 }).reason, "invalid-length");
  assert.equal(m.issueHoundLeashV1(close, true, { hand: origin, obstacles: [{ x: 20, y: -30, width: 3, height: 60 }] }).reason, "blocked");
  const attached = tether(m);
  assert.equal(m.issueHoundLeashV1(attached, true, { hand: origin, length: 100 }).reason, "invalid-length");
  assert.equal(m.issueHoundLeashV1(attached, true, { hand: origin }).field, attached);
});

test("Attack stops at chain length before a bite; release permits the same real attack", async () => {
  const m = await bundle;
  const prey = [{ id: "prey", x: 340, y: 0, alive: true }];
  const initial = m.issueHoundOrderV147(tether(m), "attack", 100, "prey").field;
  const constrained = steps(m, initial, 180, { prey });
  assert.ok(constrained.field.x <= m.HOUND_LEASH_V1.length + 0.001);
  assert.ok(constrained.field.x >= m.HOUND_LEASH_V1.length - 0.01);
  assert.equal(constrained.events.filter(e => e.type === "bite").length, 0);
  assert.equal(constrained.field.biteCooldown, 0);
  assert.equal(constrained.field.ordersCompleted, 0);
  const free = m.issueHoundLeashV1(constrained.field, false, { hand: origin }).field;
  const result = steps(m, free, 60, { prey });
  assert.ok(result.events.some(e => e.type === "bite" && e.damage === m.HOUND_FIELD_V147.biteDamage));
});

test("Hunter movement is constrained instead of teleporting the dog to the hunter", async () => {
  const m = await bundle;
  const field = tether(m);
  const before = structuredClone(field);
  const desired = { x: -1000, y: 0 };
  const limited = m.constrainHoundLeashHandV1(field.leashV1, desired);
  assert.equal(limited.blocked, true);
  assert.ok(limited.position.x >= field.x - field.leashV1.length - 0.001);
  assert.deepEqual(field, before);
  const result = m.stepHoundFieldV147(field, { dt: 1 / 60, player: desired, prey: [], leash: { hand: desired } });
  assert.deepEqual(result.leashHand, limited.position);
  assert.ok(Math.hypot(result.field.x - field.x, result.field.y - field.y) <= m.HOUND_APTITUDES_V147.tracker.speed / 60 + 1e-6);
});

test("Thin obstacles stop the dog sweep and prevent a bite through the wall", async () => {
  const m = await bundle;
  const obstacles = [{ x: 65, y: -20, width: 2, height: 40 }];
  const prey = [{ id: "prey", x: 90, y: 0, alive: true }];
  const start = m.issueHoundOrderV147(tether(m), "attack", 100, "prey").field;
  const result = steps(m, start, 50, { dt: 0.1, prey, leash: { hand: origin, obstacles } });
  assert.ok(result.field.x <= 63.001);
  assert.equal(result.events.filter(e => e.type === "bite").length, 0);
  assert.equal(result.field.health, start.health);
});

test("Wrapped chain consumes route length and never draws a link through an obstacle", async () => {
  const m = await bundle;
  const obstacles = [{ x: 45, y: -40, width: 30, height: 80 }];
  const state = m.createHoundLeashV1("breche", origin, { x: 30, y: 0 }, 130);
  const limited = m.constrainHoundLeashCollarV1(state, { x: 30, y: -60 }, { x: 120, y: -60 }, origin, obstacles);
  assert.ok(limited.position.x < 120, "the route round the rectangle is longer than the direct distance");
  let simulated = m.stepHoundLeashV1(state, { dt: 1 / 60, hand: origin, collar: { x: 95, y: 0 }, obstacles });
  for (let i = 0; i < 30; i++) simulated = m.stepHoundLeashV1(simulated, { dt: 1 / 60, hand: origin, collar: { x: 95, y: 0 }, obstacles });
  assert.equal(simulated.obstructed, true);
  assert.equal(simulated.nodes.length, 25);
  for (let i = 1; i < simulated.nodes.length; i++) assert.equal(m.isHoundLeashSegmentClearV1(simulated.nodes[i - 1], simulated.nodes[i], obstacles), true);
  const links = m.houndLeashLinksV1(simulated);
  assert.equal(links.length, 24);
  assert.ok(links.every(link => [link.x, link.y, link.angle, link.length].every(Number.isFinite)));
});

test("Slack falls under gravity, keeps the two anchors and stays within the bounded chain length", async () => {
  const m = await bundle;
  const collar = { x: 70, y: 0 };
  let state = m.createHoundLeashV1("breche", origin, collar, 150);
  for (let i = 0; i < 180; i++) state = m.stepHoundLeashV1(state, { dt: 1 / 60, hand: origin, collar });
  assert.ok(Math.max(...state.nodes.map(n => n.y)) > 40);
  assert.deepEqual({ x: state.nodes[0].x, y: state.nodes[0].y }, origin);
  assert.deepEqual({ x: state.nodes.at(-1).x, y: state.nodes.at(-1).y }, collar);
  assert.ok(lengthOf(state.nodes) <= 150 * 1.15 + 1e-6);
  assert.equal(state.tension, 0);
});

test("Fixed-step chain gives the same state at 60 and 120 Hz for stationary anchors", async () => {
  const m = await bundle;
  const collar = { x: 70, y: 0 };
  const run = rate => {
    let state = m.createHoundLeashV1("breche", origin, collar, 150);
    for (let i = 0; i < rate; i++) state = m.stepHoundLeashV1(state, { dt: 1 / rate, hand: origin, collar });
    return state;
  };
  const slow = run(60), fast = run(120);
  for (let i = 0; i < slow.nodes.length; i++) assert.ok(Math.hypot(slow.nodes[i].x - fast.nodes[i].x, slow.nodes[i].y - fast.nodes[i].y) < 1e-8);
});

test("Pause and invalid deltas cause no movement, bite, mark, cooldown or bond credit", async () => {
  const m = await bundle;
  const field = m.issueHoundOrderV147(tether(m), "attack", 100, "prey").field;
  const prey = [{ id: "prey", alive: true, x: field.x, y: field.y }];
  for (const dt of [0, -1, NaN, Infinity]) {
    const result = m.stepHoundFieldV147(field, { dt, player: origin, prey, leash: { hand: origin } });
    assert.deepEqual(result.field, field); assert.deepEqual(result.events, []);
    assert.deepEqual(m.stepHoundLeashV1(field.leashV1, { dt, hand: { x: 100, y: 0 }, collar: { x: 200, y: 0 } }), field.leashV1);
  }
});

test("Snapshot serializes the whole chain and a resumed step remains deterministic", async () => {
  const m = await bundle;
  const field = steps(m, tether(m), 7).field;
  const snapshot = m.snapshotHoundFieldV147(field);
  const restored = m.restoreHoundFieldV147(JSON.parse(JSON.stringify(snapshot)));
  assert.deepEqual(restored, field);
  assert.deepEqual(steps(m, restored, 19), steps(m, field, 19));
  snapshot.leashV1.nodes[1].x += 2;
  assert.notEqual(snapshot.leashV1.nodes[1].x, field.leashV1.nodes[1].x);
});

test("Malformed, foreign and future tether snapshots are rejected without partial restoration", async () => {
  const m = await bundle;
  const snapshot = m.snapshotHoundFieldV147(tether(m));
  const edit = change => { const raw = structuredClone(snapshot); change(raw); return raw; };
  for (const invalid of [
    edit(raw => { raw.leashV1.houndId = "other"; }),
    edit(raw => { raw.leashV1.version = 2; }),
    edit(raw => { raw.leashV1.nodes.pop(); }),
    edit(raw => { raw.leashV1.nodes[2].x = Infinity; }),
    edit(raw => { raw.leashV1.nodes[0].x += 1; }),
    edit(raw => { raw.leashV1.carrySeconds = 12; }),
    edit(raw => { raw.leashV1.length = 10000; }),
    edit(raw => { raw.version = 2; }),
  ]) assert.equal(m.restoreHoundFieldV147(invalid), null);
});

test("V1/V2 checkpoints still restore the exact free-roaming field shape", async () => {
  const m = await bundle;
  const modern = m.createHoundFieldV147(hound, origin);
  const v2 = { ...m.snapshotHoundFieldV147(modern), version: 2 };
  assert.deepEqual(m.restoreHoundFieldV147(v2), modern);
  const legacy = { ...modern }; delete legacy.aptitude;
  assert.deepEqual(m.restoreHoundFieldV147({ ...legacy, version: 1 }), legacy);
  assert.equal(m.isFutureHoundFieldV147({ version: 4 }), true);
  assert.equal(m.isFutureHoundFieldV147({ version: 3 }), false);
});

test("Wounds force recall while keeping the leash; death releases it without healing", async () => {
  const m = await bundle;
  const initial = tether(m);
  const wounded = m.damageHoundFieldV147(initial, initial.maxHealth * 0.7);
  assert.equal(wounded.wounded, true);
  assert.equal(wounded.order, "recall");
  assert.equal(wounded.leashV1.attached, true);
  assert.ok(steps(m, wounded, 1).field.x < wounded.x);
  const dead = m.damageHoundFieldV147(wounded, 1000);
  assert.equal(dead.dead, true); assert.equal(dead.health, 0); assert.equal(dead.leashV1.attached, false);
  assert.equal(m.issueHoundLeashV1(dead, true, { hand: origin }).reason, "dead");
  assert.deepEqual(m.restoreHoundFieldV147(m.snapshotHoundFieldV147(dead)), dead);
});

test("Invalid or overly dense collision geometry blocks movement instead of ignoring solids", async () => {
  const m = await bundle;
  const state = tether(m).leashV1;
  const invalid = [{ x: 0, y: 0, width: NaN, height: 4 }];
  const dense = Array.from({ length: 33 }, (_, i) => ({ x: i * 5, y: 100, width: 1, height: 1 }));
  for (const obstacles of [invalid, dense]) {
    const result = m.constrainHoundLeashHandV1(state, { x: -4, y: 0 }, obstacles);
    assert.equal(result.blocked, true); assert.deepEqual(result.position, origin);
  }
});

test("A restored attached hound stays constrained even if a historical caller omits leash geometry", async () => {
  const m = await bundle;
  const prey = [{ id: "prey", x: 400, y: 0, alive: true }];
  const attached = m.issueHoundOrderV147(tether(m), "attack", 100, "prey").field;
  const result = steps(m, attached, 120, { prey, leash: undefined });
  assert.ok(result.field.x <= attached.leashV1.length + 0.001);
  assert.equal(result.events.filter(e => e.type === "bite").length, 0);
});

test("Full-body collision correction can reanchor the chain without advancing time or moving the dog", async () => {
  const m = await bundle;
  const field = steps(m, tether(m), 7).field;
  const before = structuredClone(field);
  const actualHand = { x: -5, y: -7 };
  const reanchored = m.reanchorHoundLeashV1(field.leashV1, actualHand, field.leashV1.collar);
  assert.ok(reanchored);
  assert.deepEqual(reanchored.hand, actualHand);
  assert.deepEqual(reanchored.collar, field.leashV1.collar);
  assert.equal(reanchored.carrySeconds, field.leashV1.carrySeconds);
  assert.deepEqual(field, before);
  assert.equal(m.reanchorHoundLeashV1(field.leashV1, actualHand, field.leashV1.collar,
    [{ x: -10, y: -10, width: 10, height: 10 }]), null);
  assert.equal(m.reanchorHoundLeashV1(field.leashV1,
    { x: field.leashV1.collar.x - field.leashV1.length - 1, y: field.leashV1.collar.y }, field.leashV1.collar), null,
  "a new pose cannot silently extend the actual chain length");
});

test("Grounded hand correction keeps the real rig height when idle motion would otherwise stretch a taut chain", async () => {
  const m = await bundle;
  const state = m.createHoundLeashV1("breche", origin, { x: 40, y: 0 });
  state.hand = { x: -179.95, y: -4.69 };
  const desired = { x: -179.95, y: -6.5 };
  const result = m.constrainHoundLeashHandV1(state, desired, [], "horizontal");
  assert.equal(result.blocked, true);
  assert.equal(result.position.y, desired.y);
  assert.ok(result.position.x > desired.x);
  assert.ok(Math.hypot(result.position.x - state.collar.x, result.position.y - state.collar.y) <= state.length + 0.00002);
  const valid = m.reanchorHoundLeashV1(state, result.position, state.collar);
  assert.ok(valid, "the real fixed-height hand must be accepted without extra chain length");
});

test("Length adjustment changes only the chain, keeps both real actors and resumes from the chosen setting", async () => {
  const m = await bundle;
  const initial = steps(m, tether(m), 7).field;
  const before = structuredClone(initial);
  const long = m.resizeHoundLeashV1(initial.leashV1, 360, { hand: initial.leashV1.hand, collar: initial.leashV1.collar });
  assert.equal(long.ok, true);
  assert.equal(long.state.length, 360);
  assert.deepEqual(initial, before);
  assert.deepEqual(long.state.hand, before.leashV1.hand);
  assert.deepEqual(long.state.collar, before.leashV1.collar);
  assert.equal(long.state.carrySeconds, before.leashV1.carrySeconds);
  const adjusted = { ...initial, leashV1: long.state };
  const restored = m.restoreHoundFieldV147(JSON.parse(JSON.stringify(m.snapshotHoundFieldV147(adjusted))));
  assert.deepEqual(restored, adjusted);
  assert.deepEqual(steps(m, restored, 19), steps(m, adjusted, 19));
  const free = m.issueHoundLeashV1(adjusted, false, { hand: origin }).field;
  const clipped = m.issueHoundLeashV1(free, true, { hand: origin });
  assert.equal(clipped.ok, true);
  assert.equal(clipped.field.leashV1.length, 360, "release/reclip keeps the actual length");
});

test("Shortening requires room for the whole obstacle route and refuses without moving the dog or owner", async () => {
  const m = await bundle;
  const obstacles = [{ x: 35, y: -50, width: 10, height: 100 }];
  const collar = { x: 80, y: 0 };
  const initial = m.reanchorHoundLeashV1(m.createHoundLeashV1("breche", origin, { x: 20, y: 0 }), origin, collar, obstacles);
  assert.ok(initial);
  const before = structuredClone(initial);
  const refused = m.resizeHoundLeashV1(initial, 100, { hand: origin, collar, obstacles });
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "too-short", "the 80-unit direct span is not the collision route");
  assert.deepEqual(initial, before);
  const accepted = m.resizeHoundLeashV1(initial, 160, { hand: origin, collar, obstacles });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.state.length, 160);
  assert.deepEqual(accepted.state.hand, origin);
  assert.deepEqual(accepted.state.collar, collar);
  assert.equal(accepted.state.obstructed, true);
  for (let i = 1; i < accepted.state.nodes.length; i++) {
    assert.equal(m.isHoundLeashSegmentClearV1(accepted.state.nodes[i - 1], accepted.state.nodes[i], obstacles), true);
  }
});

test("Length changes reject free, invalid and blocked chains without adding range or combat credit", async () => {
  const m = await bundle;
  const initial = tether(m), before = structuredClone(initial);
  const anchors = { hand: initial.leashV1.hand, collar: initial.leashV1.collar };
  for (const length of [99, 361, NaN, Infinity, -1]) {
    assert.equal(m.resizeHoundLeashV1(initial.leashV1, length, anchors).reason, "invalid-length");
  }
  assert.equal(m.resizeHoundLeashV1({ ...initial.leashV1, attached: false }, 100, anchors).reason, "not-attached");
  assert.equal(m.resizeHoundLeashV1(initial.leashV1, 100, { ...anchors,
    obstacles: [{ x: -10, y: -10, width: 20, height: 20 }] }).reason, "blocked");
  assert.deepEqual(initial, before);
  const resized = m.resizeHoundLeashV1(initial.leashV1, 100, anchors);
  assert.equal(resized.ok, true);
  const field = m.issueHoundOrderV147({ ...initial, leashV1: resized.state }, "attack", 100, "prey").field;
  const constrained = steps(m, field, 90, { prey: [{ id: "prey", x: 150, y: 0, alive: true }] });
  assert.ok(constrained.field.x <= 100.001);
  assert.equal(constrained.events.filter(event => event.type === "bite").length, 0);
  assert.equal(constrained.field.ordersCompleted, 0);
});
