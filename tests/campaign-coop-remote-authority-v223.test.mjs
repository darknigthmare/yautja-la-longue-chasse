import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const runtime = homeworldSceneSsrV78();
const N = runtime.load("app/game/systems/campaignCoopNetV223.ts");
const L = runtime.load("app/game/systems/campaignCoopLobby.ts");
const E = runtime.load("app/game/systems/campaignCoopExercise.ts");
const host = { slotId: 1, ownerCreatedAt: "2026-01-01T00:00:00.000Z" };
const remote = { slotId: 1, ownerCreatedAt: "2026-02-02T00:00:00.000Z" };
const hostProof = "a".repeat(64), claimedProof = "b".repeat(64), invitationHash = "d".repeat(64), roomId = "c".repeat(32);
const now = 1_800_000_000_000;
const message = body => JSON.stringify({ v: 1, ...body });
function initial() {
  let room = L.advanceCampaignCoopLobby(null, { type: "open", roomId, owner: host }, hostProof, [host], now).room;
  room = L.advanceCampaignCoopLobby(room, { type: "invite", roomId, invitationHash }, hostProof, [host], now).room;
  return { room, peer: N.newCoopRemotePeerV223() };
}
function hello(state = initial(), owner = remote, proof = claimedProof) {
  return N.hostHandleRemoteV223(state.room, state.peer, message({ seq: state.peer.lastSeq + 1,
    type: "hello", actorProof: proof, owner, hunterName: "Vash" }), [host], now);
}
function command(state, action, owners = [host]) {
  return N.hostHandleRemoteV223(state.room, state.peer, message({ seq: state.peer.lastSeq + 1,
    type: "command", command: { roomId, ...action } }), owners, now);
}
function request(state = hello(), owner = remote, invitation = invitationHash) {
  return command(state, { type: "request", owner, invitationHash: invitation });
}
function local(state, action, owners = [host]) {
  const result = L.advanceCampaignCoopLobby(state.room, { roomId, ...action }, hostProof,
    [...owners, ...L.campaignCoopRemoteCandidatesV223(state.room)], now);
  assert.equal(result.ok, true, result.reason);
  assert.deepEqual(L.parseCampaignCoopLobby(JSON.stringify(result.room)), result.room);
  return { ...state, room: result.room };
}

test("l'hôte émet la preuve distante ; un hello ne peut pas usurper un siège publié", () => {
  const rejected = hello(initial(), remote, hostProof);
  assert.equal(rejected.reply.reason, "identité réservée");
  assert.equal(rejected.peer.actorProof, null);
  let state = request();
  assert.equal(state.reply.reason, null);
  assert.notEqual(state.peer.actorProof, claimedProof);
  assert.notEqual(state.peer.actorProof, hostProof);
  assert.match(state.peer.actorProof, /^[0-9a-f]{64}$/);
  assert.equal(state.room.pending[0].proof, state.peer.actorProof);
  const stolen = hello({ room: state.room, peer: N.newCoopRemotePeerV223() },
    { ...remote, ownerCreatedAt: "2026-03-03T00:00:00.000Z" }, state.peer.actorProof);
  assert.equal(stolen.reply.reason, "identité réservée");
  state = hello(state, { ...remote, ownerCreatedAt: host.ownerCreatedAt });
  assert.equal(state.reply.reason, "identité déjà liée");
});

test("l'instantané distant ne révèle jamais le hash du code d'invitation courant", () => {
  const state = hello();
  assert.equal(state.room.invitationHash, invitationHash);
  assert.equal(N.guestReadSnapshotV223(N.encodeCoopNetMessageV223(state.reply)).room.invitationHash, null);
  assert.equal(JSON.parse(N.campaignCoopSnapshotV223(state.room, 2).room).invitationHash, null);
  const denied = command(state, { type: "request", owner: remote, invitationHash: "e".repeat(64) });
  assert.equal(denied.reply.reason, "invitation");
  assert.equal(request(state).reply.reason, null);
});

test("la frontière refuse toutes les commandes d'hôte et les charges incomplètes", () => {
  const state = hello();
  for (const type of ["open", "invite", "admit", "decline", "close", "exercise-start", "exercise-abandon"]) {
    const raw = message({ seq: 2, type: "command", command: { type, roomId, exerciseId: 1 } });
    assert.equal(N.decodeCoopNetMessageV223(raw), null, type);
    assert.equal(N.hostHandleRemoteV223(state.room, state.peer, raw, [host], now).room, state.room);
  }
  for (const action of [
    { type: "request", roomId },
    { type: "request", roomId, owner: remote, invitationHash: "invalid" },
    { type: "exercise-move", roomId, exerciseId: 1, passage: 0, move: "unexpected" },
    { type: "exercise-move", roomId, exerciseId: 1, passage: 0.5, move: "advance" },
    { type: "leave", roomId: "unknown" },
  ]) assert.equal(N.decodeCoopNetMessageV223(message({ seq: 2, type: "command", command: action })), null);
  const internal = command({ ...state, peer: { ...state.peer, actorProof: hostProof } }, { type: "leave" });
  assert.equal(internal.reply.reason, "host");
});

test("la demande distante persiste jusqu'à l'admission puis joue seulement son poste", () => {
  let state = request();
  assert.deepEqual(L.campaignCoopRemoteCandidatesV223(state.room), [{ slotId: 2, ownerCreatedAt: remote.ownerCreatedAt, hunterName: "Vash" }]);
  state = { ...state, room: L.parseCampaignCoopLobby(JSON.stringify(state.room)) };
  state = local(state, { type: "admit", guest: state.room.pending[0] });
  state = local(state, { type: "invite", invitationHash: "e".repeat(64) });
  assert.equal(state.room.guests.length, 1);
  state = local(state, { type: "exercise-start" });
  const exerciseId = state.room.exercise.id;
  const view = E.campaignCoopExerciseView(state.room.exercise);
  state = command(state, { type: "exercise-move", exerciseId, passage: 0,
    move: view.trackLeft ? "trace-left" : "trace-right" });
  assert.equal(state.reply.reason, null);
  assert.equal(state.room.exercise.journal[0].actor, state.peer.actorProof);
  state = local(state, { type: "exercise-move", exerciseId, passage: 0,
    move: view.anchored ? "take-anchor" : "take-brace" });
  const denied = command(state, { type: "exercise-move", exerciseId, passage: 0, move: "advance" });
  assert.equal(denied.reply.reason, "assignment");
  assert.equal(denied.room, state.room);
  state = local(state, { type: "exercise-move", exerciseId, passage: 0, move: "advance" });
  state = command(state, { type: "leave" });
  assert.equal(state.reply.reason, null);
  assert.equal(state.room.guests.length, 0);
  assert.equal(state.room.exercise.abandoned, true);
  assert.equal(state.peer.seatSlot, 0);
  assert.deepEqual(L.campaignCoopRemoteCandidatesV223(state.room), []);
});

test("un refus d'invitation ne réserve pas un emplacement et ne supprime pas un autre invité", () => {
  let state = hello();
  state = command(state, { type: "request", owner: remote, invitationHash: "e".repeat(64) });
  assert.equal(state.reply.reason, "invitation");
  assert.equal(state.peer.seatSlot, 0);
  const localGuest = { slotId: 2, ownerCreatedAt: "2026-04-04T00:00:00.000Z" };
  const joined = L.advanceCampaignCoopLobby(state.room, { type: "request", roomId, owner: localGuest, invitationHash },
    "f".repeat(64), [host, localGuest], now);
  assert.equal(joined.ok, true);
  state = local({ ...state, room: joined.room }, { type: "admit", guest: joined.room.pending[0] }, [host, localGuest]);
  state = local(state, { type: "invite", invitationHash: "e".repeat(64) }, [host, localGuest]);
  state = command(state, { type: "request", owner: remote, invitationHash: "e".repeat(64) }, [host, localGuest]);
  assert.equal(state.reply.reason, null);
  assert.equal(state.peer.seatSlot, 3);
  assert.equal(state.room.guests[0].ownerCreatedAt, localGuest.ownerCreatedAt);
  assert.deepEqual(L.parseCampaignCoopLobby(JSON.stringify(state.room)), state.room);
});

test("deux connexions ont des preuves distinctes et conservent leurs sièges à tour de rôle", () => {
  let first = request();
  first = local(first, { type: "admit", guest: first.room.pending[0] });
  first = local(first, { type: "invite", invitationHash: "e".repeat(64) });
  const secondOwner = { slotId: 1, ownerCreatedAt: "2026-05-05T00:00:00.000Z" };
  let second = request(hello({ room: first.room, peer: N.newCoopRemotePeerV223() }, secondOwner), secondOwner, "e".repeat(64));
  assert.equal(second.reply.reason, null);
  assert.notEqual(first.peer.actorProof, second.peer.actorProof);
  assert.equal(second.room.guests.length, 1);
  second = local(second, { type: "admit", guest: second.room.pending[0] });
  first = command({ ...first, room: second.room }, { type: "leave" });
  assert.equal(first.room.guests.length, 1);
  assert.equal(first.room.guests[0].proof, second.peer.actorProof);
});

test("un pair ne migre pas silencieusement vers un autre salon", () => {
  const state = hello();
  const changed = { ...state.room, id: "9".repeat(32) };
  const out = N.hostHandleRemoteV223(changed, state.peer,
    message({ seq: 2, type: "command", command: { type: "leave", roomId: changed.id } }), [host], now);
  assert.equal(out.reply.reason, "host");
  assert.equal(out.room, changed);
});

test("la provenance distante est bornée et un siège local supprimé ne devient pas distant", () => {
  const state = request();
  for (const remoteV223 of [{ hunterName: "" }, { hunterName: "x".repeat(61) }, { hunterName: 8 }, "guest"]) {
    const broken = structuredClone(state.room); broken.pending[0].remoteV223 = remoteV223;
    assert.equal(L.parseCampaignCoopLobby(JSON.stringify(broken)), null);
  }
  const legacy = structuredClone(state.room); delete legacy.pending[0].remoteV223;
  const result = L.advanceCampaignCoopLobby(legacy, { type: "admit", roomId, guest: legacy.pending[0] }, hostProof, [host], now);
  assert.deepEqual(result, { ok: false, reason: "guest" });
});
