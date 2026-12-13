import test from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const lead = source.load("app/game/systems/warpPrototypeLeadV9.ts");
const search = source.load("app/game/systems/warpPrototypeSearchV10.ts");
const owner = "2026-12-10T12:00:00.000Z", hull = "hull:prototype-search-v10";
const clone = value => JSON.parse(JSON.stringify(value));
function completeLead(ownerCreatedAt = owner, hullInstanceId = hull, extraWalk = false) {
  const context = { ownerCreatedAt, hullInstanceId, blooded: true, personalShip: true, adjutant: true };
  let state;
  const act = event => {
    const result = lead.actWarpPrototypeLeadV9(state, context, { ...event, expectedRevision: state?.revision ?? 0 });
    assert.equal(result.accepted, true, result.message); state = result.state;
  };
  act({ type: "start" });
  if (extraWalk) { act({ type: "walk", direction: 1 }); act({ type: "walk", direction: -1 }); }
  for (const post of lead.WARP_PROTOTYPE_LEAD_POSTS_V9) {
    while (state.position < post.position) act({ type: "walk", direction: 1 });
    act({ type: "observe", postId: post.id });
  }
  while (state.position > 0) act({ type: "walk", direction: -1 });
  act({ type: "report", conclusion: "trace-prototype" });
  return state;
}
const context = { ownerCreatedAt: owner, hullInstanceId: hull, leadRecord: completeLead(),
  currentSystemId: "system-oseris", shipAvailable: true, councilAllowed: true };
const view = state => search.warpPrototypeSearchViewV10(state ?? null);
const act = (state, event, ctx = context) => search.actWarpPrototypeSearchV10(state, ctx,
  { ...event, expectedRevision: state?.revision ?? 0 });
function step(state, event, ctx = context) {
  const result = act(state, event, ctx);
  assert.equal(result.accepted, true, result.message);
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(state, result.state, ctx), true);
  return result.state;
}
const start = (intent = "council", ctx = context) => step(undefined, { type: "start", intent }, ctx);
function flyUntil(state, condition, limit = 250) {
  for (let count = 0; !condition(view(state)); count++) {
    assert.ok(count < limit, "native flight reached its bounded test deadline");
    state = step(state, { type: "fly", x: 0, y: 0, ticks: 1 });
  }
  return state;
}
function investigation(intent = "council") {
  let state = start(intent);
  state = step(state, { type: "plot", target: "echo" });
  state = flyUntil(state, v => v.canInspectEcho);
  const beforeEcho = clone(state);
  state = step(state, { type: "inspect-echo" });
  const afterEcho = clone(state);
  state = step(state, { type: "plot", target: "beacon" });
  state = flyUntil(state, v => v.canRecoverBeacon);
  const beforeBeacon = clone(state);
  state = step(state, { type: "recover-beacon" });
  const afterBeacon = clone(state);
  state = step(state, { type: "plot", target: "source" });
  while (!view(state).sourceIdentified) {
    state = flyUntil(state, v => v.canSampleSource);
    state = step(state, { type: "sample-source" });
  }
  const identified = clone(state);
  state = flyUntil(state, v => v.canHoldApproach);
  state = step(state, { type: "hold-approach" });
  const armed = clone(state);
  state = flyUntil(state, v => v.approachHeld);
  const held = clone(state);
  state = step(state, { type: "return" });
  const returning = clone(state);
  state = flyUntil(state, v => v.canReport);
  const beforeReport = clone(state);
  state = step(state, { type: "report" });
  return { beforeEcho, afterEcho, beforeBeacon, afterBeacon, identified, armed, held, returning, beforeReport, reported: state };
}
const council = investigation(), independent = investigation("independent");

test("missing archives stay absent and reveal no mobile prototype", () => {
  for (const raw of [undefined, null]) {
    assert.equal(search.inspectWarpPrototypeSearchV10(raw, owner).status, "absent");
    assert.equal(search.warpPrototypeSearchActiveV10(raw, owner), false);
    assert.equal(search.warpPrototypeSearchSourceMatchesV10(raw, context), true);
    assert.equal(view(raw).sourceIdentified, false);
    assert.equal(view(raw).targets.some(target => target.id === "source"), false);
  }
});

test("start needs the real completed OR-7, owner, hull, physical system and available ship", () => {
  const incomplete = lead.actWarpPrototypeLeadV9(undefined, { ownerCreatedAt: owner, hullInstanceId: hull,
    blooded: true, personalShip: true, adjutant: true }, { type: "start", expectedRevision: 0 }).state;
  for (const patch of [{ leadRecord: undefined }, { leadRecord: incomplete }, { ownerCreatedAt: "2026-12-09T12:00:00.000Z" },
    { hullInstanceId: "foreign" }, { hullInstanceId: null }, { currentSystemId: null }, { currentSystemId: "system-nivalis" },
    { shipAvailable: false }, { blockedReason: "Sortie déjà engagée" }]) {
    assert.equal(act(undefined, { type: "start", intent: "council" }, { ...context, ...patch }).accepted, false, JSON.stringify(patch));
  }
  assert.equal(act(undefined, { type: "start", intent: "council" }, { ...context, councilAllowed: false }).accepted, false);
  const allowed = start("independent", { ...context, councilAllowed: false });
  assert.equal(allowed.intent, "independent");
  assert.equal(allowed.sourceLeadRevision, context.leadRecord.revision);
});

test("an active council sortie requires current service rights while receipts and historical reports stay readable", () => {
  const initial = start(), restricted = { ...context, councilAllowed: false };
  assert.ok(search.warpPrototypeSearchAccessV10(restricted, initial));
  assert.equal(act(initial, { type: "fly", x: 0, y: 0, ticks: 1 }, restricted).accepted, false);
  assert.equal(act(initial, { type: "return" }, restricted).accepted, false);
  const next = step(initial, { type: "plot", target: "echo" });
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(initial, next, restricted), false);
  const receipt = search.actWarpPrototypeSearchV10(initial, restricted, initial.lastCommand);
  assert.equal(receipt.accepted, true); assert.equal(receipt.changed, false);
  assert.deepEqual(receipt.state, initial);
  assert.equal(search.inspectWarpPrototypeSearchV10(initial, owner).status, "valid");
  assert.equal(search.warpPrototypeSearchSourceMatchesV10(initial, restricted), true);
  assert.equal(search.warpPrototypeSearchAccessV10(restricted, council.reported), null);
  assert.equal(view(council.reported).outcome, "complete");
  assert.equal(search.warpPrototypeSearchAccessV10(restricted, start("independent", restricted)), null);
});

test("native plotting does not move the ship and bounded input packets cannot inject coordinates", () => {
  const initial = start(), plotted = step(initial, { type: "plot", target: "echo" });
  assert.deepEqual(plotted.flight.position, initial.flight.position); assert.equal(plotted.tick, 0);
  const moved = step(plotted, { type: "fly", x: 0, y: 0, ticks: 1 });
  assert.ok(moved.flight.position.x > initial.flight.position.x); assert.ok(moved.flight.position.y < initial.flight.position.y);
  assert.ok(view(moved).speed > 0); assert.equal(moved.tick, 1);
  for (const bad of [{ type: "fly", x: 9, y: 0, ticks: 1 }, { type: "fly", x: 0, y: 0, ticks: 0 },
    { type: "fly", x: 0, y: 0, ticks: 500 }, { type: "fly", x: 0, y: 0, ticks: 1, dtMs: 9000 },
    { type: "fly", x: 0, y: 0, ticks: 1, position: { x: 79, y: 27 } }]) assert.equal(act(moved, bad).accepted, false);
});

test("braking cancels autopilot and dissipates inertia through a real tick", () => {
  let state = step(start(), { type: "plot", target: "echo" });
  state = step(state, { type: "fly", x: 0, y: 0, ticks: 4 });
  const before = clone(state), stopped = step(state, { type: "brake" });
  assert.equal(stopped.flight.mode, "manual"); assert.equal(stopped.flight.targetId, null);
  assert.ok(view(stopped).speed < view(before).speed);
  assert.notDeepEqual(stopped.flight.position, before.flight.position);
  assert.equal(stopped.tick, before.tick + 1); assert.deepEqual(state, before);
});

test("the false echo and recovered memory are physical observations, not remote menu credits", () => {
  const initial = start();
  for (const type of ["inspect-echo", "recover-beacon", "sample-source", "hold-approach", "report"])
    assert.equal(act(initial, { type }).accepted, false, type);
  assert.equal(act(initial, { type: "plot", target: "source" }).accepted, false);
  assert.equal(act(initial, { type: "plot", target: "beacon" }).accepted, false);
  assert.equal(view(council.afterEcho).echoCleared, true);
  assert.equal(view(council.afterEcho).targets.some(target => target.id === "source"), false);
  assert.equal(view(council.afterBeacon).beaconRecovered, true);
  const contact = view(council.afterBeacon).targets.find(target => target.id === "source");
  assert.ok(contact); assert.equal(contact.observed, false); assert.match(contact.title, /recouper/);
  assert.equal(act(council.afterBeacon, { type: "recover-beacon" }).accepted, false);
});

test("two distinct intentions use different measured corroboration without creating affiliations", () => {
  assert.equal(council.identified.sourceSamples.length, 2);
  assert.equal(independent.identified.sourceSamples.length, 3);
  for (const route of [council, independent]) {
    const samples = route.identified.sourceSamples;
    for (let index = 1; index < samples.length; index++) {
      assert.ok(samples[index].tick - samples[index - 1].tick >= 8);
      assert.ok(Math.hypot(samples[index].playerPosition.x - samples[index - 1].playerPosition.x,
        samples[index].playerPosition.y - samples[index - 1].playerPosition.y) >= 2);
    }
    assert.equal(act(route.identified, { type: "sample-source" }).accepted, false);
    for (const field of ["rank", "affiliation", "badBlood", "mandate", "moduleInstalled", "heritage", "pilotId"])
      assert.equal(Object.hasOwn(route.reported, field), false, field);
  }
});

test("holding requires eight confirmed ticks and a broken approach resets the partial hold", () => {
  let state = council.armed;
  assert.equal(state.holdTicks, 0); assert.equal(state.approachHeld, false);
  state = step(state, { type: "fly", x: 0, y: 0, ticks: 4 });
  assert.equal(state.holdTicks, 4); assert.equal(state.approachHeld, false);
  state = step(state, { type: "fly", x: -1, y: 1, ticks: 2 });
  assert.equal(state.holdTicks, 0); assert.equal(state.approachHeld, false);
  assert.equal(state.flight.mode, "manual");
  assert.equal(council.held.holdTicks, 8); assert.equal(council.held.approachHeld, true);
  assert.ok(council.held.approachReceipt.tick > council.identified.sourceSamples.at(-1).tick);
});

test("pause and archive inspection never advance the moving source or ship", () => {
  const state = clone(council.armed), raw = JSON.stringify(state);
  for (let index = 0; index < 5; index++) {
    const restored = search.inspectWarpPrototypeSearchV10(clone(state), owner).state;
    assert.deepEqual(restored, state); assert.deepEqual(view(restored), view(state));
  }
  assert.equal(JSON.stringify(state), raw);
  const advanced = step(state, { type: "fly", x: 0, y: 0, ticks: 1 });
  assert.notDeepEqual(view(advanced).targets.find(target => target.id === "source").position,
    view(state).targets.find(target => target.id === "source").position);
});

test("the complete report requires the physical return and keeps a historical last contact", () => {
  for (const route of [council, independent]) {
    assert.equal(act(route.held, { type: "report" }).accepted, false);
    assert.deepEqual(route.returning.flight.position, route.held.flight.position);
    assert.equal(act(route.returning, { type: "report" }).accepted, false);
    assert.ok(route.beforeReport.tick > route.returning.tick);
    assert.equal(view(route.beforeReport).atBase, true);
    assert.equal(route.reported.phase, "reported"); assert.equal(route.reported.outcome, "complete");
    assert.equal(search.warpPrototypeSearchActiveV10(route.reported, owner), false);
    assert.deepEqual(route.reported.approachReceipt, route.held.approachReceipt);
    assert.equal(view(route.reported).targets.some(target => target.id === "source"), false);
    assert.match(view(route.reported).hint, /position future.*réacquise/);
    assert.equal(act(route.reported, { type: "start", intent: "council" }).accepted, false);
  }
});

test("a physical withdrawal releases the activity and retains static evidence for an explicit new sortie", () => {
  let state = step(council.afterEcho, { type: "return" });
  state = flyUntil(state, v => v.canReport); state = step(state, { type: "report" });
  assert.equal(state.outcome, "withdrawn"); assert.equal(search.warpPrototypeSearchActiveV10(state, owner), false);
  const previous = clone(state); state = step(state, { type: "start", intent: "independent" });
  assert.equal(state.attempt, 2); assert.equal(state.echoCleared, true); assert.equal(state.beaconRecovered, false);
  assert.equal(state.sourceSamples.length, 0); assert.equal(state.approachHeld, false);
  assert.deepEqual(state.history.slice(0, previous.history.length), previous.history);
  assert.equal(state.tick, previous.tick);
});

test("an exact lost acknowledgement succeeds without repeating motion or report", () => {
  const current = step(start(), { type: "fly", x: 1, y: 0, ticks: 2 }), before = clone(current);
  for (const record of [current, council.reported]) {
    const result = search.actWarpPrototypeSearchV10(record, { ...context, blockedReason: "Lecture seule" }, record.lastCommand);
    assert.equal(result.accepted, true); assert.equal(result.changed, false); assert.deepEqual(result.state, record);
  }
  assert.deepEqual(current, before);
  assert.equal(search.actWarpPrototypeSearchV10(current, context, { type: "fly", x: 1, y: 0, ticks: 1, expectedRevision: 0 }).accepted, false);
});

test("source binding remains immutable and can validate a historical report away from Oseris", () => {
  const elsewhere = { ...context, currentSystemId: "system-nivalis", shipAvailable: false, blockedReason: "Autre activité" };
  assert.equal(search.warpPrototypeSearchSourceMatchesV10(council.reported, elsewhere), true);
  assert.notEqual(search.warpPrototypeSearchAccessV10(elsewhere, council.reported), null);
  for (const patch of [{ hullInstanceId: "another" }, { leadRecord: undefined }, { leadRecord: completeLead(owner, hull, true) },
    { ownerCreatedAt: "2026-12-09T12:00:00.000Z" }])
    assert.equal(search.warpPrototypeSearchSourceMatchesV10(council.reported, { ...context, ...patch }), false);
});

test("future, foreign, malformed and forged snapshots stay protected", () => {
  const valid = council.identified;
  const future = clone(valid); future.version = 11;
  assert.equal(search.inspectWarpPrototypeSearchV10(future, owner).status, "future-version");
  assert.equal(act(future, { type: "return" }).accepted, false);
  const corruptions = [state => { state.ownerCreatedAt = "foreign"; }, state => { state.flight.position.x = 99; },
    state => { state.tick += 1; }, state => { state.sourceSamples[0].sourcePosition.x += 5; },
    state => { state.approachHeld = true; }, state => { state.extra = true; },
    state => { state.history[1].position = { x: 79, y: 27 }; }, state => { state.history[0].expectedRevision = 0; },
    state => { state.lastCommand.expectedRevision -= 1; }, state => { state.outcome = undefined; }];
  for (const corrupt of corruptions) {
    const state = clone(valid); corrupt(state);
    assert.equal(search.inspectWarpPrototypeSearchV10(state, owner).status, "invalid-save");
  }
});

test("reordered JSON keys preserve the exact native archive", () => {
  const reorder = value => Array.isArray(value) ? value.map(reorder) : value && typeof value === "object"
    ? Object.fromEntries(Object.entries(value).reverse().map(([key, item]) => [key, reorder(item)])) : value;
  const raw = reorder(council.reported);
  assert.notEqual(JSON.stringify(raw), JSON.stringify(council.reported));
  const inspected = search.inspectWarpPrototypeSearchV10(raw, owner);
  assert.equal(inspected.status, "valid"); assert.deepEqual(inspected.state, council.reported);
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(council.beforeReport, raw, context), true);
});

test("the guard rejects deletion, rollback, skipped commands and changed source witnesses", () => {
  const started = start(), next = step(started, { type: "plot", target: "echo" });
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(started, next, context), true);
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(next, undefined, context), false);
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(next, started, context), false);
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(started, council.reported, context), false);
  assert.equal(search.isWarpPrototypeSearchSuccessorV10(council.beforeReport, council.reported,
    { ...context, leadRecord: completeLead(owner, hull, true) }), false);
});

test("the content cache rejects in-place mutations and returned copies cannot poison it", () => {
  const raw = clone(council.held), valid = clone(raw);
  assert.equal(search.inspectWarpPrototypeSearchV10(raw, owner).status, "valid");
  raw.flight.position.x += 4;
  assert.equal(search.inspectWarpPrototypeSearchV10(raw, owner).status, "invalid-save");
  const returned = search.inspectWarpPrototypeSearchV10(valid, owner).state;
  returned.flight.position.x = 99; returned.history[0].intent = "independent"; returned.sourceSamples[0].tick = 0;
  assert.deepEqual(search.inspectWarpPrototypeSearchV10(valid, owner).state, valid);
  const malicious = clone(valid); malicious.flight.toJSON = () => valid.flight;
  assert.equal(search.inspectWarpPrototypeSearchV10(malicious, owner).status, "invalid-save");
});

test("cache alternation never transfers the journal or its source between owners", () => {
  const otherOwner = "2026-12-10T13:00:00.000Z", otherHull = "hull:other-search-v10";
  const otherContext = { ...context, ownerCreatedAt: otherOwner, hullInstanceId: otherHull, leadRecord: completeLead(otherOwner, otherHull) };
  const other = start("independent", otherContext);
  for (let index = 0; index < 3; index++) {
    assert.equal(search.inspectWarpPrototypeSearchV10(council.reported, owner).status, "valid");
    assert.equal(search.inspectWarpPrototypeSearchV10(other, otherOwner).status, "valid");
    assert.equal(search.inspectWarpPrototypeSearchV10(council.reported, otherOwner).status, "invalid-save");
    assert.equal(search.warpPrototypeSearchSourceMatchesV10(other, context), false);
  }
});

test("a long idle journal reserves enough native maneuvers for an actual return", t => {
  // A legitimate idle history keeps the launch position and zero velocity.
  // The later outward and return positions are produced only by the engine.
  const raw = clone(start("independent"));
  raw.history.push(...Array.from({ length: 8059 }, () => ({ type: "fly", x: 0, y: 0, ticks: 1 })));
  raw.tick = 8059; raw.revision = 8060;
  raw.lastCommand = { type: "fly", x: 0, y: 0, ticks: 1, expectedRevision: 8059 };
  const durations = [];
  for (let pass = 0; pass < 3; pass++) {
    const time = performance.now();
    assert.equal(search.inspectWarpPrototypeSearchV10(raw, owner).status, "valid");
    durations.push(Number((performance.now() - time).toFixed(3)));
  }
  t.diagnostic(JSON.stringify({ scope: "Node inspection only; not browser FPS", events: raw.history.length,
    bytes: JSON.stringify(raw).length, inspectionMs: durations }));
  let state = step(raw, { type: "plot", target: "echo" });
  for (let i = 0; i < 3; i++) state = step(state, { type: "fly", x: 0, y: 0, ticks: 4 });
  assert.equal(view(state).returnReserve, true); assert.equal(view(state).atBase, false);
  assert.equal(act(state, { type: "fly", x: 1, y: 0, ticks: 1 }).accepted, false);
  assert.equal(act(state, { type: "inspect-echo" }).accepted, false);
  state = step(state, { type: "return" });
  state = flyUntil(state, v => v.canReport, 128); state = step(state, { type: "report" });
  assert.equal(state.outcome, "withdrawn"); assert.ok(state.revision < search.WARP_PROTOTYPE_SEARCH_HISTORY_LIMIT_V10);
  assert.equal(search.warpPrototypeSearchActiveV10(state, owner), false);
});

test("normal-route inspection measurements retain exactly the played report", t => {
  const durations = [];
  for (let pass = 0; pass < 3; pass++) {
    const time = performance.now(), inspected = search.inspectWarpPrototypeSearchV10(council.reported, owner);
    durations.push(Number((performance.now() - time).toFixed(3)));
    assert.equal(inspected.status, "valid"); assert.deepEqual(inspected.state, council.reported);
  }
  t.diagnostic(JSON.stringify({ scope: "Node inspection only; not browser FPS", events: council.reported.history.length,
    bytes: JSON.stringify(council.reported).length, inspectionMs: durations }));
});
