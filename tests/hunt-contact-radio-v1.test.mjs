import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../app/game/systems/huntContactRadioV1.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2020,
  },
  fileName: "huntContactRadioV1.ts",
  reportDiagnostics: true,
});
assert.deepEqual(
  (compiled.diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error),
  [],
);
const {
  HUNT_CONTACT_RADIO_V1: tuning,
  createHuntContactRadioV1: create,
  cloneHuntContactRadioV1: clone,
  queueHuntContactRadioV1: queue,
  stepHuntContactRadioV1: step,
  acknowledgeHuntContactRadioV1: acknowledge,
  restoreHuntContactRadioV1: restore,
} = await import(
  "data:text/javascript;base64," + Buffer.from(compiled.outputText).toString("base64")
);

const actors = () => [
  { id: "lookout", factionId: "local", x: 0, y: 0, alive: true, active: true, radio: true },
  { id: "post", factionId: "local", x: 120, y: 0, alive: true, active: true, radio: true },
];
const observation = (overrides = {}) => ({
  id: "contact-1", observerId: "lookout", observedAt: 0,
  position: { x: 42, y: -8 }, uncertainty: 26, ...overrides,
});
const saved = state => JSON.parse(JSON.stringify(state));
const pending = (people = actors()) => queue(
  create("run-one", "scene-one"), observation(), ["post"], people,
);
const receiptAck = message => ({
  messageId: message.id, origin: message.origin, recipient: message.recipient,
  revision: message.revision, receivedAt: message.receivedAt,
});

test("the delayed report owns its old observed position and uncertainty", () => {
  const people = actors();
  const point = observation();
  const before = { ...create("run-one", "scene-one"), elapsed: 5 };
  const state = queue(before, point, ["post"], people);
  point.position.x = 999;
  point.uncertainty = 0;
  point.observedAt = 5;
  people[0].x = 300;
  const delivered = step(state, 5.8, people);
  assert.equal(before.messages.length, 0);
  assert.equal(delivered.deliveries.length, 1);
  assert.deepEqual(delivered.deliveries[0].observation, observation());
  assert.equal(delivered.deliveries[0].observation.observedAt, 0);
  assert.equal(delivered.deliveries[0].sentAt, 5);
  assert.deepEqual(delivered.deliveries[0].observation.position, { x: 42, y: -8 });
});

test("a duplicate observation cannot renew the report or improve its precision", () => {
  const people = actors();
  const first = pending(people);
  const later = step(first, 0.3, people).state;
  const retried = queue(later, observation({
    position: { x: 400, y: 9 }, uncertainty: 0, observedAt: 0.3,
  }), ["post", "post"], people);
  assert.equal(retried.messages.length, 1);
  assert.deepEqual(retried.messages[0], first.messages[0]);
});

test("radio requires both equipped available endpoints, faction and local range", () => {
  const cases = [
    ["source unequipped", p => { p[0].radio = false; }],
    ["recipient unequipped", p => { p[1].radio = false; }],
    ["source dead", p => { p[0].alive = false; }],
    ["recipient inactive", p => { p[1].active = false; }],
    ["another faction", p => { p[1].factionId = "elsewhere"; }],
    ["outside range", p => { p[1].x = tuning.radius + 0.001; }],
    ["missing endpoint", p => { p.pop(); }],
  ];
  for (const [name, change] of cases) {
    const people = actors();
    change(people);
    assert.equal(pending(people).messages.length, 0, name);
  }
  const boundary = actors();
  boundary[1].x = tuning.radius;
  assert.equal(pending(boundary).messages.length, 1, "the exact range boundary is usable");
  assert.equal(queue(create("run-one", "scene-one"), observation(),
    ["lookout", "missing"], actors()).messages.length, 0);
});

test("a report is delivered after .8 simulation seconds and acknowledged .4 later", () => {
  const people = actors();
  const first = pending(people);
  const early = step(first, 0.799, people);
  assert.equal(early.deliveries.length, 0);
  assert.equal(early.state.messages[0].receivedAt, null);
  const received = step(early.state, 0.8, people);
  assert.equal(received.deliveries.length, 1);
  assert.equal(received.state.messages[0].receivedAt, 0.8);
  assert.equal(received.state.messages[0].acknowledgedAt, null);
  const beforeAck = step(received.state, 1.199, people);
  assert.equal(beforeAck.deliveries.length, 0);
  assert.equal(beforeAck.state.messages[0].acknowledgedAt, null);
  const confirmed = step(beforeAck.state, 1.2, people);
  assert.equal(confirmed.deliveries.length, 0);
  assert.equal(confirmed.state.messages[0].acknowledgedAt, 1.2);
});

test("an interrupted outgoing link delays the same message instead of creating new evidence", () => {
  const people = actors();
  const first = pending(people);
  const disconnected = actors();
  disconnected[0].radio = false;
  const cut = step(first, 0.5, disconnected);
  assert.equal(cut.deliveries.length, 0);
  assert.equal(cut.state.messages[0].receivedAt, null);
  assert.equal(cut.state.messages[0].dueAt, 1.3);
  const retry = queue(cut.state, observation(), ["post"], people);
  assert.equal(retry.messages.length, 1);
  assert.equal(retry.messages[0].id, first.messages[0].id);
  assert.equal(retry.messages[0].sentAt, 0);
  assert.equal(step(retry, 1.299, people).deliveries.length, 0);
  const received = step(retry, 1.3, people);
  assert.equal(received.deliveries.length, 1);
  assert.equal(received.deliveries[0].observation.observedAt, 0);
});

test("lost acknowledgement and dead origin cannot erase the recipient's received report", () => {
  const received = step(pending(), 0.8, actors());
  const deadOrigin = actors();
  deadOrigin[0].alive = false;
  const cut = step(received.state, 1.2, deadOrigin);
  assert.equal(cut.deliveries.length, 0);
  assert.equal(cut.state.messages[0].acknowledgedAt, null);
  assert.equal(cut.state.messages[0].receivedAt, 0.8);
  assert.deepEqual(cut.state.messages[0].observation, observation());
  const loaded = restore(saved(cut.state), "run-one", "scene-one", [], 1.2);
  assert.ok(loaded, "a received durable report survives endpoints leaving the scene");
  const retried = queue(loaded, observation(), ["post"], actors());
  const later = step(retried, 2, []);
  assert.equal(later.state.messages.length, 1);
  assert.equal(later.deliveries.length, 0);
  assert.deepEqual(later.state.messages[0].observation, observation());
});

test("reconnected return link needs its own delay and never repeats the report delivery", () => {
  const received = step(pending(), 0.8, actors()).state;
  const disconnected = actors();
  disconnected[0].radio = false;
  const cut = step(received, 1.2, disconnected).state;
  assert.equal(step(cut, 1.599, actors()).state.messages[0].acknowledgedAt, null);
  const confirmed = step(cut, 1.6, actors());
  assert.equal(confirmed.state.messages[0].acknowledgedAt, 1.6);
  assert.equal(confirmed.deliveries.length, 0);
});

test("acknowledgements require the exact message, origin, recipient, revision and receipt time", () => {
  const people = actors();
  const received = step(pending(people), 0.8, people).state;
  const earlyAck = receiptAck(received.messages[0]);
  assert.strictEqual(acknowledge(received, earlyAck), received);
  const disconnected = actors();
  disconnected[0].radio = false;
  const waiting = step(received, 1.2, disconnected).state;
  // Isolate identity validation after the scheduled return delay; network availability
  // is exercised by step() separately, while acknowledge() validates a supplied receipt.
  waiting.elapsed = waiting.messages[0].ackDueAt;
  const exact = receiptAck(waiting.messages[0]);
  for (const wrong of [
    { messageId: "other-message" }, { origin: "other-origin" },
    { recipient: "other-post" }, { revision: 2 }, { receivedAt: 0.81 },
  ]) {
    const result = acknowledge(waiting, { ...exact, ...wrong });
    assert.strictEqual(result, waiting);
    assert.equal(result.messages[0].acknowledgedAt, null);
  }
  const confirmed = acknowledge(waiting, exact);
  assert.equal(confirmed.messages[0].acknowledgedAt, waiting.elapsed);
  assert.equal(waiting.messages[0].acknowledgedAt, null);
});

test("an acknowledgement for another real flow cannot confirm an earlier pending report", () => {
  const people = actors();
  const both = queue(pending(people), observation({ id: "contact-two" }), ["post"], people);
  const received = step(both, 0.8, people).state;
  const waiting = step(received, 1.2, people.map(p => ({ ...p, radio: false }))).state;
  waiting.elapsed = waiting.messages[0].ackDueAt;
  const oneConfirmed = acknowledge(waiting, receiptAck(waiting.messages[1]));
  assert.equal(oneConfirmed.messages[0].acknowledgedAt, null);
  assert.equal(oneConfirmed.messages[1].acknowledgedAt, waiting.elapsed);
});

test("clone, deliveries and restored snapshots own their nested observations", () => {
  const first = pending();
  const original = saved(first);
  const copied = clone(first);
  copied.messages[0].observation.position.x = 500;
  assert.deepEqual(first, original);
  const received = step(first, 0.8, actors());
  received.deliveries[0].observation.position.x = 600;
  assert.equal(received.state.messages[0].observation.position.x, 42);
  assert.deepEqual(first, original);
  const input = saved(received.state);
  const loaded = restore(input, "run-one", "scene-one", actors(), 0.8);
  assert.ok(loaded);
  loaded.messages[0].observation.position.x = 700;
  assert.equal(input.messages[0].observation.position.x, 42);
});

test("serialized reception and acknowledged reception each deliver at most once after resume", () => {
  for (const now of [0.8, 1.2]) {
    const state = step(step(pending(), 0.8, actors()).state, now, actors()).state;
    const loaded = restore(saved(state), "run-one", "scene-one", actors(), now);
    assert.ok(loaded);
    const retried = queue(loaded, observation(), ["post"], actors());
    const resumed = step(retried, 2, actors());
    assert.equal(resumed.deliveries.length, 0);
    assert.equal(resumed.state.messages.length, 1);
    assert.equal(resumed.state.messages[0].receivedAt, 0.8);
  }
});

test("legacy absence starts empty at the saved local time while pending requires actual endpoints", () => {
  assert.deepEqual(restore(undefined, "run-one", "scene-one", [], 7),
    { ...create("run-one", "scene-one"), elapsed: 7 });
  const first = pending();
  assert.equal(restore(saved(first), "run-one", "scene-one", [], 0), null);
  const unequipped = actors();
  unequipped[1].radio = false;
  assert.equal(restore(saved(first), "run-one", "scene-one", unequipped, 0), null);
  const loaded = restore(saved(first), "run-one", "scene-one", actors(), 0);
  assert.ok(loaded);
  assert.equal(step(loaded, 0.799, actors()).deliveries.length, 0);
});

test("foreign, future, inconsistent and forged snapshots are refused without changing the candidate", () => {
  const first = pending();
  const cases = [
    s => { s.version = 2; }, s => { s.runId = "another-run"; },
    s => { s.sceneId = "another-scene"; }, s => { s.elapsed = 1; },
    s => { s.unknown = true; }, s => { s.messages.push(saved(s.messages[0])); },
    s => { s.messages[0].observation.observedAt = 1; },
    s => { s.messages[0].observation.position.x = Number.NaN; },
    s => { s.messages[0].observation.uncertainty = -1; },
    s => { s.messages[0].origin = "another-origin"; },
    s => { s.messages[0].receivedAt = 0; },
    s => { s.messages[0].ackDueAt = 0.4; },
    s => { s.messages[0].acknowledgedAt = 0; },
    s => { s.messages[0].dueAt = 0.1; },
  ];
  for (const corrupt of cases) {
    const candidate = saved(first);
    corrupt(candidate);
    const before = structuredClone(candidate);
    assert.equal(restore(candidate, "run-one", "scene-one", actors(), 0), null);
    assert.deepEqual(candidate, before);
  }
  for (const raw of [null, false, [], "radio"]) {
    assert.equal(restore(raw, "run-one", "scene-one", actors(), 0), null);
  }
  assert.equal(restore(undefined, "run-one", "scene-one", [], -1), null);
  assert.equal(restore(undefined, "run-one", "scene-one", [], Number.NaN), null);
});

test("nonfinite or backward local time cannot deliver, acknowledge or mutate pending state", () => {
  const first = step(pending(), 0.2, actors()).state;
  const before = saved(first);
  for (const now of [Number.NaN, Infinity, -1, 0.199]) {
    const result = step(first, now, actors());
    assert.strictEqual(result.state, first);
    assert.deepEqual(result.deliveries, []);
    assert.deepEqual(first, before);
  }
  assert.equal(step(first, first.elapsed, actors()).deliveries.length, 0);
});

test("the 64-report limit refuses excess reports without evicting facts or resetting on resume", () => {
  let state = create("run-one", "scene-one");
  for (let index = 0; index < 64; index += 1) {
    state = queue(state, observation({ id: "incident-" + index }), ["post"], actors());
  }
  assert.equal(tuning.maxMessages, 64);
  assert.equal(state.messages.length, 64);
  const full = saved(state);
  const saturated = queue(state, observation({ id: "overflow" }), ["post"], actors());
  assert.deepEqual(saturated, full);
  const received = step(saturated, 0.8, actors());
  assert.equal(received.deliveries.length, 64);
  const loaded = restore(saved(received.state), "run-one", "scene-one", [], 0.8);
  assert.ok(loaded);
  assert.equal(loaded.messages.length, 64);
  const retry = queue(loaded, observation({ id: "incident-0" }), ["post"], actors());
  const overflow = queue(retry, observation({ id: "overflow" }), ["post"], actors());
  assert.equal(overflow.messages.length, 64);
  assert.equal(step(overflow, 2, actors()).deliveries.length, 0);
  const tooMany = saved(loaded);
  tooMany.messages.push({ ...saved(tooMany.messages[0]), id: "overflow:post",
    observation: observation({ id: "overflow" }) });
  assert.equal(restore(tooMany, "run-one", "scene-one", actors(), 0.8), null);
});

const chain = (size = 7) => Array.from({ length: size }, (_, i) => ({
  ...actors()[0], id: i === 0 ? "lookout" : i === 1 ? "post" : "post-" + i, x: i * 480,
}));

test("the first real receipt forwards once per reachable node for at most four additional hops", () => {
  const people = chain();
  let state = pending(people);
  assert.equal(tuning.maxRelayHops, 4);
  for (let hop = 0; hop <= 4; hop++) {
    const now = (hop + 1) * 0.8;
    const early = step(state, now - 0.001, people);
    assert.deepEqual(early.deliveries, []);
    const received = step(early.state, now, people);
    assert.equal(received.deliveries.length, 1);
    const [message] = received.deliveries;
    assert.equal(message.origin, people[hop].id);
    assert.equal(message.recipient, people[hop + 1].id);
    assert.equal(message.relayHops, hop);
    assert.equal(message.sentAt, hop * 0.8);
    assert.deepEqual(message.observation, observation());
    message.observation.position.x = 999;
    state = restore(saved(received.state), "run-one", "scene-one", people, now);
    assert.ok(state);
    const replay = step(state, now, people);
    assert.deepEqual(replay.state, state);
    assert.deepEqual(replay.deliveries, []);
  }
  const done = step(state, 5, people);
  assert.equal(done.state.messages.length, 5);
  assert.ok(done.state.messages.every(m => m.acknowledgedAt !== null));
  assert.deepEqual(done.deliveries, []);
  assert.ok(!done.state.messages.some(m => m.recipient === "lookout" || m.recipient === "post-6"));
});

test("parallel receivers competing for a shared neighbour cannot duplicate or refine the report", () => {
  const people = chain(3);
  people.push({ ...people[1], id: "other-post" });
  const queued = queue(pending(people), observation(), ["other-post"], people);
  assert.equal(queued.messages.length, 2);
  const a = step(queued, 0.8, people);
  assert.equal(a.deliveries.length, 2);
  assert.equal(a.state.messages.length, 3);
  const b = step(a.state, 1.6, people);
  assert.equal(b.deliveries.length, 1);
  assert.equal(b.deliveries[0].recipient, "post-2");
  assert.deepEqual(b.deliveries[0].observation, observation());
  assert.equal(b.state.messages.length, 3);
  const conflicting = queue(pending(people), observation({ uncertainty: 0 }), ["other-post"], people);
  assert.equal(conflicting.messages.length, 1);
});

test("the relay and its ACK survive the original witness leaving but still need their own link", () => {
  const people = chain(3);
  const first = step(pending(people), 0.8, people);
  const remaining = people.slice(1);
  const broken = remaining.map(a => ({ ...a, active: false }));
  const cut = step(first.state, 1.6, broken);
  assert.deepEqual(cut.deliveries, []);
  const resumed = restore(saved(cut.state), "run-one", "scene-one", remaining, 1.6);
  assert.ok(resumed, "only the pending endpoints still need to exist");
  assert.deepEqual(step(resumed, 2.399, remaining).deliveries, []);
  const second = step(resumed, 2.4, remaining);
  assert.deepEqual(second.deliveries[0].observation, observation());
  const confirmed = step(second.state, 2.8, remaining).state;
  assert.equal(confirmed.messages[0].acknowledgedAt, null);
  assert.equal(confirmed.messages[1].acknowledgedAt, 2.8);
  assert.deepEqual(restore(saved(confirmed), "run-one", "scene-one", [], 2.8), confirmed);
});

test("relay discovery excludes unequipped, unavailable, foreign and distant actors", () => {
  for (const edit of [
    { radio: false }, { active: false }, { alive: false }, { factionId: "other" }, { x: 1020.01 },
  ]) {
    const people = chain(3);
    Object.assign(people[2], edit);
    assert.equal(step(pending(people), 0.8, people).state.messages.length, 1);
  }
  const people = chain(3);
  people[2].x = 1020;
  assert.equal(step(pending(people), 0.8, people).state.messages.length, 2);
});

test("restoration rejects forged relay hops, changed facts and missing or impossible receipts", () => {
  const people = chain(3);
  const forwarded = step(pending(people), 0.8, people).state;
  for (const corrupt of [
    m => { m[1].relayHops = 5; },
    m => { m[1].relayHops = 1.5; },
    m => { m[1].relayHops = 0; },
    m => { delete m[1].relayHops; },
    m => { delete m[0].relayHops; },
    m => { m[1].origin = "lookout"; },
    m => { m[1].observation.position.y++; },
    m => { m[1].observation.uncertainty = 0; },
    m => { m[1].observation.observedAt = 0.1; },
    m => { m[1].sentAt = 0.79; },
    m => { m[0].receivedAt = null; m[0].ackDueAt = null; },
    m => { m[1].recipient = "lookout"; m[1].id = "contact-1:lookout"; },
    m => m.shift(),
    m => m.reverse(),
  ]) {
    const candidate = saved(forwarded);
    corrupt(candidate.messages);
    assert.equal(restore(candidate, "run-one", "scene-one", people, 0.8), null);
  }
});

test("pre-relay checkpoints keep direct-only behavior, even for an in-flight packet", () => {
  const people = chain(3);
  const legacy = saved(pending(people));
  delete legacy.messages[0].relayHops;
  const restored = restore(legacy, "run-one", "scene-one", people, 0);
  assert.deepEqual(restored, legacy);
  const received = step(restored, 0.8, people);
  assert.equal(received.deliveries.length, 1);
  assert.equal(received.state.messages.length, 1);
});

test("saturation never evicts an in-flight original to make space for additional hops", () => {
  const people = chain(3);
  let state = create("run-one", "scene-one");
  for (let i = 0; i < 63; i++) {
    state = queue(state, observation({ id: "event-" + i }), ["post"], people);
  }
  const first = step(state, 0.8, people);
  assert.equal(first.deliveries.length, 63);
  assert.equal(first.state.messages.length, 64);
  assert.equal(first.state.messages[63].recipient, "post-2");
  assert.deepEqual(first.state.messages.slice(0, 63).map(m => m.id), state.messages.map(m => m.id));
  const resumed = restore(saved(first.state), "run-one", "scene-one", people, 0.8);
  assert.ok(resumed);
  assert.equal(step(resumed, 1.6, people).deliveries.length, 1);
});

test("one ACK cannot overwrite the interrupted return delay of another recipient in the same tick", () => {
  const people = actors();
  people.push({ ...people[1], id: "other-post" });
  const queued = queue(pending(people), observation(), ["other-post"], people);
  const receipts = step(queued, 0.8, people).state;
  const cut = step(receipts, 1.2, people.slice(0, 2)).state;
  assert.equal(cut.messages[0].acknowledgedAt, 1.2);
  assert.equal(cut.messages[1].acknowledgedAt, null);
  assert.equal(cut.messages[1].ackDueAt, 1.6);
  assert.equal(step(cut, 1.599, people).state.messages[1].acknowledgedAt, null);
  assert.equal(step(cut, 1.6, people).state.messages[1].acknowledgedAt, 1.6);
});
