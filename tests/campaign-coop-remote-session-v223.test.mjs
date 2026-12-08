import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const runtime = homeworldSceneSsrV78();
const B = runtime.load("app/game/systems/campaignCoopLobbyBrowser.ts");
const N = runtime.load("app/game/systems/campaignCoopNetV223.ts");
const L = runtime.load("app/game/systems/campaignCoopLobby.ts");
const S = runtime.load("app/game/systems/campaignSlots.ts");
const remote = { slotId: 1, ownerCreatedAt: "2026-02-02T00:00:00.000Z" };
const message = body => JSON.stringify({ v: 1, ...body });
function storage() {
  const values = new Map();
  return { values, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
async function environment(run) {
  const priorWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const priorNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const localStorage = storage(), sessionStorage = storage();
  const navigator = { locks: { request: async (_name, _options, callback) => callback({ name: "yautja-full-archive-transfer" }) } };
  const window = Object.assign(new EventTarget(), { localStorage, sessionStorage, navigator, isSecureContext: true, crypto: globalThis.crypto });
  Object.defineProperty(globalThis, "window", { configurable: true, value: window });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: navigator });
  try { await run({ window, localStorage, sessionStorage }); }
  finally {
    if (priorWindow) Object.defineProperty(globalThis, "window", priorWindow); else delete globalThis.window;
    if (priorNavigator) Object.defineProperty(globalThis, "navigator", priorNavigator); else delete globalThis.navigator;
  }
}
async function opened(localStorage) {
  const created = await S.createCampaignSlot(1, "Hôte", localStorage);
  assert.equal(created.ok, true, created.message);
  const catalog = S.loadCampaignSlots(localStorage), owner = B.campaignCoopCandidates(catalog)[0];
  const opened = await B.actOnBrowserCampaignCoopLobby({ type: "open", owner });
  assert.equal(opened.ok, true, opened.reason);
  const issued = await B.actOnBrowserCampaignCoopLobby({ type: "issue", roomId: opened.room.id });
  assert.equal(issued.ok, true, issued.reason);
  return { room: issued.room, invitationHash: await B.campaignCoopInvitationHashV223(issued.inviteCode) };
}
async function hello(room, proof = "b".repeat(64)) {
  const out = await B.applyRemoteToBrowserLobbyV223(N.newCoopRemotePeerV223(), message({ seq: 1, type: "hello",
    actorProof: proof, owner: remote, hunterName: "Vash" }));
  assert.equal(out.reply?.reason, null);
  assert.equal(out.peer.roomId, room.id);
  return out.peer;
}

test("l'admission navigateur garde le vrai invité distant sans fabriquer de campagne locale", async () => environment(async ({ window, localStorage }) => {
  const { room, invitationHash } = await opened(localStorage);
  const slotBefore = localStorage.getItem(S.campaignSlotStorageKey(1));
  let changes = 0;
  window.addEventListener(B.CAMPAIGN_COOP_CHANGED_V223, () => changes++);
  const peer = await hello(room);
  const out = await B.applyRemoteToBrowserLobbyV223(peer, message({ seq: 2, type: "command",
    command: { type: "request", roomId: room.id, owner: remote, invitationHash } }));
  assert.equal(out.reply?.reason, null);
  let saved = B.readBrowserCampaignCoopLobby().room;
  const catalog = S.loadCampaignSlots(localStorage);
  assert.equal(B.campaignCoopCandidates(catalog).length, 1);
  assert.equal(B.campaignCoopRosterCandidatesV223(catalog, saved).length, 2);
  assert.equal(B.campaignCoopRosterCandidatesV223(catalog, saved)[1].hunterName, "Vash");
  const admitted = await B.actOnBrowserCampaignCoopLobby({ type: "admit", roomId: room.id, guest: saved.pending[0] });
  assert.equal(admitted.ok, true, admitted.reason);
  const started = await B.actOnBrowserCampaignCoopLobby({ type: "exercise-start", roomId: room.id });
  assert.equal(started.ok, true, started.reason);
  saved = B.readBrowserCampaignCoopLobby().room;
  assert.equal(saved.guests[0].proof, out.peer.actorProof);
  assert.equal(saved.exercise.roster[1], out.peer.actorProof);
  assert.equal(changes, 3);
  assert.equal(localStorage.getItem(S.campaignSlotStorageKey(1)), slotBefore);
  assert.equal(localStorage.getItem(S.campaignSlotStorageKey(2)), null);
}));

test("un onglet qui n'est pas l'hôte ne peut pas appliquer une connexion distante", async () => environment(async ({ localStorage, sessionStorage }) => {
  const { room } = await opened(localStorage);
  const before = localStorage.getItem(L.CAMPAIGN_COOP_LOBBY_KEY);
  sessionStorage.setItem("yautja-long-hunt.campaign-coop-tab", "e".repeat(64));
  const peer = N.newCoopRemotePeerV223();
  const out = await B.applyRemoteToBrowserLobbyV223(peer, message({ seq: 1, type: "hello",
    actorProof: "b".repeat(64), owner: remote, hunterName: "Vash" }));
  assert.equal(out.reply, null); assert.equal(out.peer, peer);
  assert.equal(localStorage.getItem(L.CAMPAIGN_COOP_LOBBY_KEY), before);
  assert.equal(B.readBrowserCampaignCoopLobby().room.id, room.id);
}));

test("une écriture refusée n'accuse pas réception de l'admission distante", async () => environment(async ({ window, localStorage }) => {
  const { room, invitationHash } = await opened(localStorage);
  const peer = await hello(room), before = localStorage.getItem(L.CAMPAIGN_COOP_LOBBY_KEY);
  let changes = 0; window.addEventListener(B.CAMPAIGN_COOP_CHANGED_V223, () => changes++);
  const set = localStorage.setItem;
  localStorage.setItem = (key, value) => { if (key !== L.CAMPAIGN_COOP_LOBBY_KEY) set(key, value); };
  const out = await B.applyRemoteToBrowserLobbyV223(peer, message({ seq: 2, type: "command",
    command: { type: "request", roomId: room.id, owner: remote, invitationHash } }));
  assert.equal(out.reply, null); assert.equal(out.peer, peer);
  assert.equal(changes, 0);
  assert.equal(localStorage.getItem(L.CAMPAIGN_COOP_LOBBY_KEY), before);
}));
