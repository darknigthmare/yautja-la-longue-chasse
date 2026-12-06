import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const N = homeworldSceneSsrV78().load("app/game/systems/campaignCoopNetV223.ts");
const L = homeworldSceneSsrV78().load("app/game/systems/campaignCoopLobby.ts");

const host = { slotId: 1, ownerCreatedAt: "2026-01-01T00:00:00.000Z" };
const remote = { slotId: 1, ownerCreatedAt: "2026-02-02T00:00:00.000Z" };
const hostProof = "a".repeat(64), guestProof = "b".repeat(64), roomId = "c".repeat(32), hashInv = "d".repeat(64);
const now = 1_800_000_000_000;
const msg = m => JSON.stringify({ v: 1, ...m });

test("V223 : un invité distant rejoint le salon par l'autorité de l'hôte", () => {
  let room = L.advanceCampaignCoopLobby(null, { type: "open", roomId, owner: host }, hostProof, [host], now).room;
  room = L.advanceCampaignCoopLobby(room, { type: "invite", roomId, invitationHash: hashInv }, hostProof, [host], now).room;
  let peer = N.newCoopRemotePeerV223();
  let r = N.hostHandleRemoteV223(room, peer, msg({ seq: 1, type: "command", command: { type: "request", roomId, owner: remote, invitationHash: hashInv } }), [host], now);
  assert.equal(r.reply.reason, "hello requis");
  r = N.hostHandleRemoteV223(room, r.peer, msg({ seq: 2, type: "hello", actorProof: guestProof, owner: remote, hunterName: "Vash" }), [host], now);
  assert.equal(r.reply.type, "snapshot");
  r = N.hostHandleRemoteV223(r.room, r.peer, msg({ seq: 3, type: "command", command: { type: "request", roomId, owner: remote, invitationHash: hashInv } }), [host], now);
  assert.equal(r.reply.reason, null);
  assert.equal(r.room.pending.length, 1);
  const seen = N.guestReadSnapshotV223(N.encodeCoopNetMessageV223(r.reply));
  assert.equal(seen.room.pending[0].ownerCreatedAt, remote.ownerCreatedAt);
  // rejeu ignoré, identité figée, commandes d'hôte refusées
  assert.equal(N.hostHandleRemoteV223(r.room, r.peer, msg({ seq: 3, type: "command", command: { type: "leave", roomId } }), [host], now).reply, null);
  assert.equal(N.hostHandleRemoteV223(r.room, r.peer, msg({ seq: 4, type: "hello", actorProof: "e".repeat(64), owner: remote, hunterName: "X" }), [host], now).reply.reason, "identité déjà liée");
  assert.equal(N.decodeCoopNetMessageV223(msg({ seq: 5, type: "command", command: { type: "close", roomId } })), null);
  assert.equal(N.hostHandleRemoteV223(r.room, r.peer, msg({ seq: 6, type: "command", command: { type: "request", roomId, owner: host, invitationHash: hashInv } }), [host], now).reply.reason, "owner");
});

test("V223 : codes de signalisation", () => {
  const code = N.encodeCoopSignalV223({ type: "offer", sdp: "v=0\r\no=- 1 1 IN IP4 0.0.0.0\r\n" });
  assert.ok(code.startsWith("YLC1:"));
  assert.equal(N.decodeCoopSignalV223(code).type, "offer");
  assert.equal(N.decodeCoopSignalV223("YLC1:!!!"), null);
  assert.equal(N.decodeCoopSignalV223("autre"), null);
});
