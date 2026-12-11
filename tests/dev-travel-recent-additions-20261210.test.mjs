import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const recent = qa.load("app/dev/recent-additions.ts");
const development = qa.load("app/dev/development-workstreams.ts");
const search = qa.load("app/dev/search.ts");
const destinations = qa.load("app/dev/destinations.ts");
const fixture = qa.load("app/dev/reserve-fixture.ts");
const reserve = qa.load("app/game/systems/reserveHuntV1.ts");
const deployment = qa.load("app/game/systems/reserveHuntDeploymentV1.ts");

test("recent entries resolve existing destinations and source documents, with distinct access scopes", () => {
  // CI may omit documentation blobs. Check the current tree without fetching
  // their content; the browser recipe separately verifies the pinned common-source tree.
  const documents = [...new Set(recent.DEV_RECENT_ADDITIONS.map(item => item.source))];
  assert.equal(documents.length, 34);
  const rows = execFileSync("git", ["ls-tree", "--full-tree", "-r", "-z", "HEAD", "--", ...documents],
    { encoding: "utf8" }).split("\0").filter(Boolean);
  const sourcePaths = new Map(rows.map(row => {
    const tab = row.indexOf("\t"), [mode, type] = row.slice(0, tab).split(" ");
    return [row.slice(tab + 1), { mode, type }];
  }));
  assert.equal(new Set(recent.DEV_RECENT_ADDITIONS.map(item => item.id)).size, 34);
  for (const item of recent.DEV_RECENT_ADDITIONS) {
    const document = sourcePaths.get(item.source);
    assert.ok(document && document.type === "blob" && ["100644", "100755"].includes(document.mode), item.source);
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
  assert.equal(recent.filterDevRecentAdditions("", "lab").length, 4);
  assert.deepEqual(recent.filterDevRecentAdditions("aucun-chasseur-inconnu"), []);
  assert.deepEqual(recent.filterDevRecentAdditions("", "development"), []);
  assert.deepEqual(recent.filterDevRecentAdditions("RTS assaut").map(item => item.id), ["clan-war"]);
  assert.deepEqual(recent.filterDevRecentAdditions("iles ferry").map(item => item.id), ["isles"]);
  assert.deepEqual(recent.filterDevRecentAdditions("foyer applique", "campaign").map(item => item.id), ["residence-forge-visible"]);
  assert.deepEqual(recent.filterDevRecentAdditions("tribunal ajournement", "campaign").map(item => item.id), ["tribunal-adjournment"]);
  assert.deepEqual(recent.filterDevRecentAdditions("V263 Feral", "session").map(item => item.id), ["arsenal-reference-links-v263"]);
  assert.deepEqual(recent.filterDevRecentAdditions("V264 Anubis", "session").map(item => item.id), ["arsenal-reference-links-v264"]);
  assert.deepEqual(recent.filterDevRecentAdditions("V264 Anubis", "campaign"), []);
  for (const query of ["V265 Witch", "V265 Lasershot", "V265 Viper droit", "V265 Viper gauche",
    "V265 Kwei", "V265 Cleopatra", "V265 Clan Leader"]) {
    assert.deepEqual(recent.filterDevRecentAdditions(query, "session").map(item => item.id), ["arsenal-reference-links-v264"]);
    assert.deepEqual(recent.filterDevRecentAdditions(query, "campaign"), []);
    assert.deepEqual(development.filterDevDevelopmentWorkstreams(query).map(item => item.id), ["arsenal-reference-links-v264"]);
  }
  const arsenal = recent.DEV_RECENT_ADDITIONS.find(item => item.id === "arsenal-reference-links-v264");
  assert.equal(arsenal.source, "docs/clan-leader-right-wrist-v266.md");
  assert.deepEqual(arsenal.action, { destinationId: "dev-hunter-appearance", label: "Comparer V264, V265 et le poignet droit V266" });
  // Clan Leader now has a legitimate session reference beside its campaign preview.
  assert.deepEqual(recent.filterDevRecentAdditions("arsenal tentacule", "campaign").map(item => item.id), ["arsenal-articulated"]);
  assert.deepEqual(recent.filterDevRecentAdditions("arsenal tentacule", "session").map(item => item.id), ["arsenal-reference-links-v264"]);
  for (const [query, id] of [["Amengi P01", "amengi-campaigns"], ["arsenal tentacule Wolf", "arsenal-articulated"],
    ["voliere drone", "hunt-support-facilities"], ["compagnons embarquement", "companion-departure"], ["1987 bivouac", "predator-1987"],
    ["radio SYS17", "contact-radio-v1"], ["service Flaying", "field-tool-service-v1"]]) {
    assert.deepEqual(recent.filterDevRecentAdditions(query, "campaign").map(item => item.id), [id]);
    assert.deepEqual(recent.filterDevRecentAdditions(query, "session"), []);
  }
});


test("physical posts V2 and the right Clan Leader wrist keep their existing access scopes and distinct source guides", () => {
  const field = recent.DEV_RECENT_ADDITIONS.find(item => item.id === "field-tool-service-v1");
  assert.equal(field.source, "docs/gameplay/field-tool-post-v2.md");
  assert.equal(field.action.href, "/");
  for (const query of ["Flaying poste V2", "Flaying vaisseau personnel", "ancienne commande poste"]) {
    assert.deepEqual(recent.filterDevRecentAdditions(query, "campaign").map(item => item.id), ["field-tool-service-v1"]);
    for (const access of ["session", "lab", "reference", "development"])
      assert.deepEqual(recent.filterDevRecentAdditions(query, access), []);
    assert.deepEqual(development.filterDevDevelopmentWorkstreams(query).map(item => item.id), ["field-tool-service-v1"]);
  }
  for (const query of ["V266 Clan Leader droit", "V266 chaine complete", "tentacule poignet droit"]) {
    assert.deepEqual(recent.filterDevRecentAdditions(query, "session").map(item => item.id), ["arsenal-reference-links-v264"]);
    for (const access of ["campaign", "lab", "reference", "development"])
      assert.deepEqual(recent.filterDevRecentAdditions(query, access), []);
    assert.deepEqual(development.filterDevDevelopmentWorkstreams(query).map(item => item.id), ["arsenal-reference-links-v264"]);
  }
  for (const query of ["Flaying V266", "V266 vaisseau personnel"]) {
    assert.deepEqual(recent.filterDevRecentAdditions(query), []);
    assert.deepEqual(development.filterDevDevelopmentWorkstreams(query), []);
  }
});

test("recent catalogue server render exposes real links and disables pre-hydration actions", () => {
  const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true,
    filters: { query: "", access: "all" }, onFiltersChange: () => assert.fail("render must not change filters"),
    onSelect: () => assert.fail("render must not travel") });
  assert.equal((html.match(/data-dev-recent-card=/g) ?? []).length, 34);
  const actions = html.match(/<button\b[^>]*data-dev-recent-launch=[^>]*>/g) ?? [];
  assert.ok(actions.length >= 5);
  assert.ok(actions.every(button => /\bdisabled=""/.test(button)));
  assert.match(html, /href="\/dev\/face-fx"/);
  assert.match(html, /href="\/dev\/vision"/);
  assert.match(html, /href="\/dev\/biomask-lifecycle"/);
  assert.match(html, /Parcours de campagne/);
  assert.match(html, /href="\/pit-lab"/);
  assert.equal((html.match(/data-dev-workstream=/g) ?? []).length, 16);
});

test("branch checkpoints only expose pinned GitHub changes and never create a playable destination", () => {
  assert.equal(new Set(development.DEV_DEVELOPMENT_WORKSTREAMS.map(item => item.id)).size, 16);
  assert.equal(development.DEV_WORKSTREAM_REVIEW.baseCommit, "47e43fe35612d761af98f25980b3b424db43290c");
  for (const item of development.DEV_DEVELOPMENT_WORKSTREAMS) {
    assert.match(item.commit, /^[a-f0-9]{40}$/);
    const url = new URL(development.devWorkstreamUrl(item));
    assert.equal(url.origin, "https://github.com");
    assert.equal(url.pathname, `/darknigthmare/yautja-la-longue-chasse/commit/${item.commit}`);
    if (item.status === "composed") {
      const composedPr = ({ "integration-resume": 321, "arsenal-reference-links-v264": 325 })[item.id];
      assert.equal(item.pullRequest, composedPr);
      assert.equal(development.devWorkstreamPullRequestUrl(item), composedPr
        ? `https://github.com/darknigthmare/yautja-la-longue-chasse/pull/${composedPr}` : undefined);
    } else {
      assert.ok(Number.isInteger(item.pullRequest) && item.pullRequest > 0);
      assert.ok(["draft", "open"].includes(item.status));
      assert.equal(development.devWorkstreamPullRequestUrl(item), `https://github.com/darknigthmare/yautja-la-longue-chasse/pull/${item.pullRequest}`);
    }
    assert.equal(destinations.resolveDevDestination(item.id), undefined);
  }
  assert.deepEqual(development.filterDevDevelopmentWorkstreams("Trophées V282").map(item => item.id), ["trophies-v282"]);
  assert.deepEqual(development.filterDevDevelopmentWorkstreams("", "session"), []);
  for (const [query, id, pr] of [["reconnaissance orbite", "planetary-v1", 322], ["FPS affût", "fps-native-v1", 323]]) {
    const matches = development.filterDevDevelopmentWorkstreams(query);
    assert.deepEqual(matches.map(item => item.id), [id]);
    assert.equal(matches[0].pullRequest, pr);
    assert.equal(matches[0].status, "draft");
    assert.match(matches[0].scope, /n’appartient pas au candidat consulté/);
    assert.equal(recent.filterDevRecentAdditions(query).length, 0);
  }
  assert.equal(development.DEV_WORKSTREAM_REVIEW.catalogueCommit, "36f57f053426b37d22a29c24d566822d1e07a097");
  const composedHeads = {
    "residence-forge-visible": "a5f44068a4dae3b0b67fb1707c5a3c7238d07260",
    "tribunal-adjournment": "d2aa181d942d9c59407919be922f9cf18cd42f96",
    "arsenal-reference-links-v263": "77fa746374b3d3d5c439936b2ce450ea99e44974",
    "integration-resume": "a7fc0084ca74bf8974ec9629da40019b8034bb28",
    "arsenal-reference-links-v264": "81031fed1b67b2c51f25f69ed5bf0413f417c9ba",
  };
  for (const [id, head] of Object.entries(composedHeads)) {
    const item = development.DEV_DEVELOPMENT_WORKSTREAMS.find(row => row.id === id);
    assert.equal(item.commit, head);
    assert.equal(item.status, "composed");
  }
  for (const id of ["contact-radio-v1", "field-tool-service-v1", "arsenal-reference-links-v264"]) {
    const item = development.DEV_DEVELOPMENT_WORKSTREAMS.find(row => row.id === id);
    assert.equal(item.status, "composed");
    assert.equal(item.pullRequest, id === "arsenal-reference-links-v264" ? 325 : undefined);
  }

  const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true,
    filters: { query: "Trophées V282", access: "development" }, onFiltersChange: () => assert.fail("render must not change filters"),
    onSelect: () => assert.fail("branch checkpoint must not launch a scene") });
  assert.equal((html.match(/data-dev-workstream=/g) ?? []).length, 1);
  assert.doesNotMatch(html, /data-dev-recent-launch|data-dev-recent-card/);
  assert.match(html, /PR en brouillon/);
  assert.match(html, /href="https:\/\/github.com\/darknigthmare\/yautja-la-longue-chasse\/pull\/317"/);
  assert.ok(html.includes(`dateTime="${development.DEV_WORKSTREAM_REVIEW.reviewedAt}"`));
});

test("controlled catalogue filters can restore a session search without persistent storage", () => {
  const props = { disabled: true, onSelect: () => assert.fail("render must not travel"),
    onFiltersChange: () => assert.fail("render must not change filters"), filters: { query: "reserve parachutes", access: "session" } };
  const first = qa.render("app/dev/recent-additions-panel.tsx", props);
  // The parent owns this value while the panel is absent during a scene. A new
  // panel instance must render that same value, rather than reset to all cards.
  const resumed = qa.render("app/dev/recent-additions-panel.tsx", { ...props, filters: { ...props.filters } });
  for (const html of [first, resumed]) {
    assert.match(html, /value="reserve parachutes"/);
    assert.equal((html.match(/data-dev-recent-card=/g) ?? []).length, 1);
    assert.match(html, /data-dev-recent-card="reserve"/);
    assert.doesNotMatch(html, /data-dev-workstream=/);
  }
});

test("destination and recent searches share accent-insensitive matching in any word order", () => {
  assert.equal(search.devSearchMatches("  ELITE grottes ", "Routes, grottes et passage élite"), true);
  assert.equal(search.devSearchMatches("RTS assaut", "Assaut, raid et RTS"), true);
  assert.equal(search.devSearchMatches("RTS oubli", "Assaut, raid et RTS"), false);
  assert.equal(search.devSearchMatches("", ""), true);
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
