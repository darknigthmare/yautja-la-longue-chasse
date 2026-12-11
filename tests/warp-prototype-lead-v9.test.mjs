import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const lead = source.load("app/game/systems/warpPrototypeLeadV9.ts");
const owner = "2026-12-10T12:00:00.000Z";
const context = { ownerCreatedAt: owner, hullInstanceId: "hull:prototype-lead-v9",
  blooded: true, personalShip: true, adjutant: true };
const clone = value => JSON.parse(JSON.stringify(value));
const act = (state, intent, ctx = context) =>
  lead.actWarpPrototypeLeadV9(state, ctx, { ...intent, expectedRevision: state?.revision ?? 0 });
const ok = result => { assert.equal(result.accepted, true, result.message); return result.state; };
const start = () => ok(act(undefined, { type: "start" }));
function walk(state, target) {
  while (state.position !== target) {
    const next = ok(act(state, { type: "walk", direction: state.position < target ? 1 : -1 }));
    assert.equal(lead.isWarpPrototypeLeadSuccessorV9(state, next, context), true);
    assert.equal(lead.inspectWarpPrototypeLeadV9(next, owner).status, "valid");
    state = next;
  }
  return state;
}
function observed() {
  let state = start();
  for (const post of lead.WARP_PROTOTYPE_LEAD_POSTS_V9) {
    state = walk(state, post.position);
    state = ok(act(state, { type: "observe", postId: post.id }));
  }
  return state;
}
function reported() {
  return ok(act(walk(observed(), 0), { type: "report", conclusion: "trace-prototype" }));
}

test("an absent archive is read without creating a visit or exposing an unread clue", () => {
  for (const raw of [undefined, null]) {
    const read = lead.inspectWarpPrototypeLeadV9(raw, owner);
    assert.equal(read.status, "absent"); assert.equal(read.state, null);
    const view = lead.warpPrototypeLeadViewV9(read.state);
    assert.deepEqual(view.observations, []); assert.equal(view.conclusion, null); assert.equal(view.canReport, false);
  }
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(undefined, undefined, context), true);
});

test("opening requires the actual campaign, rank, nomination, hull and an available activity", () => {
  for (const changed of [{ ownerCreatedAt: "" }, { blooded: false }, { adjutant: false },
    { personalShip: false }, { hullInstanceId: null }, { hullInstanceId: "" },
    { blockedReason: "Chronique close" }]) {
    const denied = act(undefined, { type: "start" }, { ...context, ...changed });
    assert.equal(denied.accepted, false, JSON.stringify(changed));
  }
  assert.equal(act(undefined, { type: "observe", postId: "signal" }).accepted, false);
  assert.equal(start().position, 0);
});

test("observations require the next physical post and cannot teleport the hunter", () => {
  const state = start(), before = JSON.stringify(state);
  assert.equal(act(state, { type: "observe", postId: "signal" }).accepted, false);
  assert.equal(act(state, { type: "observe", postId: "relay" }).accepted, false);
  assert.equal(lead.actWarpPrototypeLeadV9(state, context,
    { type: "observe", postId: "signal", expectedRevision: state.revision, at: 3 }).accepted, false);
  assert.equal(JSON.stringify(state), before);
  const near = walk(state, 2), read = ok(act(near, { type: "observe", postId: "signal" }));
  assert.equal(read.position, 2); assert.equal(read.observations.length, 1);
  assert.equal(lead.warpPrototypeLeadViewV9(read).observations.length, 1);
  assert.equal(lead.warpPrototypeLeadViewV9(read).nextPost.id, "register");
});

test("each confirmed walk advances once, respects the ends and resumes from JSON", () => {
  let state = start();
  assert.equal(act(state, { type: "walk", direction: -1 }).accepted, false);
  state = walk(state, 16);
  assert.equal(state.walked, 16);
  assert.equal(act(state, { type: "walk", direction: 1 }).accepted, false);
  state = lead.inspectWarpPrototypeLeadV9(clone(state), owner).state;
  assert.ok(state); assert.equal(state.position, 16);
  state = walk(state, 7); assert.equal(state.walked, 25); assert.equal(state.position, 7);
  assert.equal(state.facing, -1);
});

test("the entire lead is walked, read, returned and reported without changing its evidence", () => {
  const field = observed(), fieldBefore = JSON.stringify(field);
  assert.equal(field.position, 13); assert.deepEqual(field.observations, ["signal", "register", "relay"]);
  assert.equal(act(field, { type: "report", conclusion: "trace-prototype" }).accepted, false);
  const returned = walk(field, 0);
  assert.equal(returned.walked, 26); assert.equal(lead.warpPrototypeLeadViewV9(returned).canReport, true);
  const final = ok(act(returned, { type: "report", conclusion: "trace-prototype" }));
  assert.equal(final.status, "reported"); assert.equal(final.walked, 26); assert.equal(final.position, 0);
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(returned, final, context), true);
  assert.equal(lead.inspectWarpPrototypeLeadV9(clone(final), owner).status, "valid");
  assert.match(lead.warpPrototypeLeadViewV9(final).conclusion, /n’établissent ni le pilote ni sa position actuelle/);
  assert.equal(JSON.stringify(field), fieldBefore);
});

test("the dialogue refuses an unobserved accusation and an uncollected module", () => {
  const returned = walk(observed(), 0), before = JSON.stringify(returned);
  const accusation = act(returned, { type: "report", conclusion: "identity-confirmed" });
  assert.equal(accusation.accepted, false); assert.match(accusation.message, /ne montre le pilote/);
  const recovered = act(returned, { type: "report", conclusion: "module-recovered" });
  assert.equal(recovered.accepted, false); assert.match(recovered.message, /Aucune pièce/);
  assert.equal(JSON.stringify(returned), before);
  assert.equal(act(returned, { type: "report", conclusion: "trace-prototype" }).accepted, true);
});

test("returning too early never creates a conclusion", () => {
  let state = walk(start(), 3); state = ok(act(state, { type: "observe", postId: "signal" }));
  state = walk(state, 0);
  assert.equal(act(state, { type: "report", conclusion: "trace-prototype" }).accepted, false);
  assert.equal(lead.warpPrototypeLeadViewV9(state).conclusion, null);
});

test("a lost acknowledgement reuses the exact last command without duplicating a step", () => {
  const initial = start(), command = { type: "walk", direction: 1, expectedRevision: initial.revision };
  const advanced = ok(lead.actWarpPrototypeLeadV9(initial, context, command));
  const replay = lead.actWarpPrototypeLeadV9(advanced, context, command);
  assert.equal(replay.accepted, true); assert.equal(replay.changed, false); assert.deepEqual(replay.state, advanced);
  assert.equal(lead.actWarpPrototypeLeadV9(advanced, context,
    { ...command, direction: -1 }).accepted, false);
  const later = ok(act(advanced, { type: "walk", direction: 1 }));
  assert.equal(lead.actWarpPrototypeLeadV9(later, context, command).accepted, false);
});

test("a stale writer cannot remove, roll back, skip steps or rebind the lead", () => {
  const initial = start(), one = walk(initial, 1), two = walk(one, 2);
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(undefined, initial, context), true);
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(initial, two, context), false);
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(two, one, context), false);
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(two, undefined, context), false);
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(undefined, reported(), context), false);
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(initial, one, { ...context, hullInstanceId: "different-hull" }), false);
  assert.equal(act(initial, { type: "walk", direction: 1 }, { ...context, hullInstanceId: "different-hull" }).accepted, false);
});

test("incompatible archives remain protected instead of becoming a new investigation", () => {
  for (const [changed, status] of [
    [{ version: 10 }, "future-version"], [{ ownerCreatedAt: "2026-12-09T12:00:00.000Z" }, "invalid-save"],
    [{ observations: ["relay"] }, "invalid-save"], [{ position: 13 }, "invalid-save"],
    [{ reported: true }, "invalid-save"], [{ lastCommand: { type: "start", expectedRevision: 7 } }, "invalid-save"],
  ]) {
    const raw = { ...start(), ...changed }, before = JSON.stringify(raw);
    assert.equal(lead.inspectWarpPrototypeLeadV9(raw, owner).status, status);
    assert.equal(act(raw, { type: "start" }).accepted, false);
    assert.equal(lead.isWarpPrototypeLeadSuccessorV9(raw, start(), context), false);
    assert.equal(JSON.stringify(raw), before);
  }
});

test("a record cannot claim a return without the walked distance or with a forged last act", () => {
  const complete = reported();
  for (const mutate of [
    copy => { copy.walked = 0; },
    copy => { copy.position = 16; },
    copy => { copy.lastCommand.conclusion = "identity-confirmed"; },
    copy => { copy.observations = ["signal", "relay", "register"]; },
    copy => { copy.lastCommand = { type: "walk", direction: 1, expectedRevision: copy.revision - 1 }; },
  ]) {
    const raw = clone(complete); mutate(raw);
    assert.equal(lead.inspectWarpPrototypeLeadV9(raw, owner).status, "invalid-save");
  }
});

test("the confirmed dossier stays readable during an unrelated gate without changing facts", () => {
  const final = reported(), blocked = { ...context, blockedReason: "Un voyage est engagé." };
  assert.equal(lead.isWarpPrototypeLeadSuccessorV9(final, clone(final), blocked), true);
  assert.equal(act(final, { type: "walk", direction: 1 }, blocked).accepted, false);
  const view = lead.warpPrototypeLeadViewV9(final);
  assert.equal(view.observations.length, 3); assert.ok(view.conclusion);
  view.observations[0].reading = "mutated view only";
  assert.notEqual(lead.warpPrototypeLeadViewV9(final).observations[0].reading, "mutated view only");
});

test("a completed report cannot restart, move or create a second conclusion", () => {
  const final = reported();
  for (const intent of [{ type: "start" }, { type: "walk", direction: 1 },
    { type: "observe", postId: "signal" }, { type: "report", conclusion: "trace-prototype" }])
    assert.equal(act(final, intent).accepted, false);
  const retry = lead.actWarpPrototypeLeadV9(final, context, final.lastCommand);
  assert.equal(retry.accepted, true); assert.equal(retry.changed, false);
});
