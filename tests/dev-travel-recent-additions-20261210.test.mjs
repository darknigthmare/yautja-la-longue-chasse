import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const recent = qa.load("app/dev/recent-additions.ts");
const destinations = qa.load("app/dev/destinations.ts");
const fixture = qa.load("app/dev/reserve-fixture.ts");
const reserve = qa.load("app/game/systems/reserveHuntV1.ts");
const deployment = qa.load("app/game/systems/reserveHuntDeploymentV1.ts");

test("recent entries resolve existing destinations and source documents, with distinct access scopes", () => {
  // CI deliberately omits documentation blobs from its sparse checkout. Verify
  // every exact document path in Git's tree without fetching any file content.
  const sourcePaths = new Set(execFileSync("git", ["ls-tree", "--full-tree", "-r", "--name-only", "-z", "HEAD", "--",
    ...new Set(recent.DEV_RECENT_ADDITIONS.map(item => item.source))], { encoding: "utf8" }).split("\0"));
  assert.equal(new Set(recent.DEV_RECENT_ADDITIONS.map(item => item.id)).size, 15);
  for (const item of recent.DEV_RECENT_ADDITIONS) {
    assert.ok(sourcePaths.has(item.source), item.source);
    assert.ok(item.steps.length >= 2 && item.scope.length > 30, item.id);
    if ("destinationId" in item.action) {
      assert.equal(item.access, "session");
      assert.ok(destinations.resolveDevDestination(item.action.destinationId), item.action.destinationId);
    } else {
      assert.ok(item.action.href.startsWith("/") && !item.action.href.startsWith("//"));
      if (item.access === "campaign") assert.equal(item.action.href, "/", "campaign navigation never claims a disposable fixture");
    }
  }
});

test("recent search combines terms, ignores French accents and preserves the access filter", () => {
  assert.deepEqual(recent.filterDevRecentAdditions("prothese").map(item => item.id), ["prosthetics"]);
  assert.deepEqual(recent.filterDevRecentAdditions("reserve parachutes", "session").map(item => item.id), ["reserve"]);
  assert.deepEqual(recent.filterDevRecentAdditions("mandibules", "campaign"), []);
  assert.equal(recent.filterDevRecentAdditions("", "lab").length, 2);
  assert.deepEqual(recent.filterDevRecentAdditions("aucun-chasseur-inconnu"), []);
});

test("recent catalogue server render exposes real links and disables pre-hydration actions", () => {
  const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true, onSelect: () => assert.fail("render must not travel") });
  assert.equal((html.match(/data-dev-recent-card=/g) ?? []).length, 15);
  const actions = html.match(/<button\b[^>]*data-dev-recent-launch=[^>]*>/g) ?? [];
  assert.ok(actions.length >= 5);
  assert.ok(actions.every(button => /\bdisabled=""/.test(button)));
  assert.match(html, /href="\/dev\/face-fx"/);
  assert.match(html, /href="\/dev\/vision"/);
  assert.match(html, /Parcours de campagne/);
});

function makeSave() {
  return fixture.prepareDevReserveSave(destinations.createDevSave(destinations.resolveDevDestination("dev-reserve-hunt")));
}
function command(save, payload) {
  return { ...payload, ownerCreatedAt: save.createdAt, expectedRevision: save.reserveHuntV1?.revision ?? 0,
    commandId: `dev-qa:${payload.type}:${save.reserveHuntV1?.revision ?? 0}` };
}
function act(save, payload) {
  const before = JSON.stringify(save);
  const result = reserve.runReserveHuntCommand(save, command(save, payload), fixture.DEV_RESERVE_CONTEXT);
  assert.equal(result.ok, true, result.message);
  assert.equal(JSON.stringify(save), before, "native actions must not mutate the fixture handed to them");
  const next = { ...save, ...result.update };
  assert.ok(reserve.normalizeReserveHuntV1(next.reserveHuntV1, save.createdAt));
  assert.equal(reserve.reserveHuntSuccessor(save, next), true);
  return next;
}

test("reserve admission starts empty, preserves its caller, and resets without sharing state", () => {
  const baseline = destinations.createDevSave(destinations.resolveDevDestination("dev-reserve-hunt"));
  const bytes = JSON.stringify(baseline), save = fixture.prepareDevReserveSave(baseline);
  assert.equal(JSON.stringify(baseline), bytes);
  const view = reserve.getReserveHuntView(save, fixture.DEV_RESERVE_CONTEXT);
  assert.equal(view.accessReason, null);
  assert.equal(save.profile.clanMarks, 3000);
  assert.equal(view.captives.length, 0);
  assert.equal(view.state.history.length, 0);
  const purchased = act(save, { type: "buy", offerId: view.offers.find(offer => offer.available).id });
  assert.equal(purchased.reserveHuntV1.captives.length, 1);
  assert.ok(purchased.profile.clanMarks < save.profile.clanMarks);
  const reset = makeSave();
  assert.equal(reset.profile.clanMarks, 3000);
  assert.equal(reserve.getReserveHuntView(reset, fixture.DEV_RESERVE_CONTEXT).captives.length, 0);
  assert.notEqual(reset.inventory, save.inventory);
});

test("the reserve fixture launches its real hybrid deployment and replays frames without browser storage", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
  const noStorage = {};
  for (const name of ["localStorage", "sessionStorage", "indexedDB"]) {
    Object.defineProperty(noStorage, name, { get() { assert.fail(`Unexpected campaign storage access: ${name}`); } });
  }
  Object.defineProperty(globalThis, "window", { configurable: true, value: noStorage });
  try {
    let save = makeSave();
    const view = reserve.getReserveHuntView(save, fixture.DEV_RESERVE_CONTEXT);
    save = act(save, { type: "configure", draft: { ...view.state.draft, source: "wild", headStartSeconds: 0 } });
    save = act(save, { type: "launch", layout: "hybrid-v2", encounterRules: "tactics-v1", terrainRules: "habitat-v4",
      medicalRules: "recovery-v1", rescueRules: "support-rescue-v1", deploymentRules: "airdrop-v1" });
    assert.ok(save.reserveHuntV1.active.hybrid);
    assert.equal(save.reserveHuntV1.active.hybrid.habitat.version, 3);
    assert.equal(deployment.reserveHuntDeploymentActiveV1(save.reserveHuntV1.active), true);
    const fieldHtml = qa.render("app/game/ReserveHuntFieldV2.tsx", { save, temporary: true, onCommand() { assert.fail("render is read-only"); }, onExit() {} });
    assert.match(fieldHtml, /Quitter l’essai/);
    assert.doesNotMatch(fieldHtml, /Sauvegarder et quitter/);
    const tick = save.reserveHuntV1.active.tick;
    save = act(save, { type: "field-advance", frames: Array.from({ length: 30 }, () => ({})) });
    assert.equal(save.reserveHuntV1.active.tick, tick + 30);
    assert.equal(save.trophies.length, 0);
    assert.equal(reserve.getReserveHuntView(makeSave(), fixture.DEV_RESERVE_CONTEXT).phase, "planning");
  } finally {
    if (previous) Object.defineProperty(globalThis, "window", previous);
    else delete globalThis.window;
  }
});

test("the native reserve console distinguishes temporary acknowledgement from campaign saving", () => {
  const save = makeSave(), view = reserve.getReserveHuntView(save, fixture.DEV_RESERVE_CONTEXT);
  const configured = act(save, { type: "configure", draft: { ...view.state.draft, source: "wild" } });
  const props = { save: configured, context: fixture.DEV_RESERVE_CONTEXT, onCommand: () => assert.fail("render is read-only"), onClose() {} };
  const temporary = qa.render("app/game/ReserveHuntCommandV1.tsx", { ...props, temporary: true });
  assert.match(temporary, /Préparation conservée dans cet essai temporaire/);
  assert.doesNotMatch(temporary, /Préparation enregistrée dans cette campagne/);
  const campaign = qa.render("app/game/ReserveHuntCommandV1.tsx", props);
  assert.match(campaign, /Préparation enregistrée dans cette campagne/);
});
