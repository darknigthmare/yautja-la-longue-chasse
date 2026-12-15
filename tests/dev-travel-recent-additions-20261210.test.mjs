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
  assert.equal(documents.length, 50);
  const rows = execFileSync("git", ["ls-tree", "--full-tree", "-r", "-z", "HEAD", "--", ...documents],
    { encoding: "utf8" }).split("\0").filter(Boolean);
  const sourcePaths = new Map(rows.map(row => {
    const tab = row.indexOf("\t"), [mode, type] = row.slice(0, tab).split(" ");
    return [row.slice(tab + 1), { mode, type }];
  }));
  assert.equal(new Set(recent.DEV_RECENT_ADDITIONS.map(item => item.id)).size, 50);
  const regional = recent.DEV_RECENT_ADDITIONS.find(item => item.id === "planetary-encounters-v4");
  assert.equal(regional.sourceCommit, "d0029e98450a982659b99e319528736cbfd984e3");
  assert.equal(regional.source, "docs/campagne/planetes-vivantes-20261210/RENCONTRES_REGIONALES_V4.md");
  const planetary = recent.DEV_RECENT_ADDITIONS.find(item => item.id === "planetary-reconnaissance");
  assert.equal(planetary.sourceCommit, "2678629878aa8983c9c9f3e447a47a278a08c7bf");
  assert.equal(planetary.source, "docs/campagne/planetes-vivantes-20261210/README.md");
  for (const [id, source, sourceCommit] of [
    ["spiderman-skinner-sprites", "SPIDERMAN_SKINNER_FIDELITE_V3.md", "c893a24a729e3b0fe0020b0af147af84bd232dea"],
    ["skinner-new-york", "SPIDERMAN_SKINNER_TERRE_V1.md", "112bc979b3a87de5b7ec384e0e5aa41f9b524c8a"],
  ]) {
    const item = recent.DEV_RECENT_ADDITIONS.find(entry => entry.id === id);
    assert.equal(item.sourceCommit, sourceCommit);
    assert.equal(item.source, `docs/campagne/${source}`);
  }
  for (const item of recent.DEV_RECENT_ADDITIONS) {
    const document = sourcePaths.get(item.source);
    assert.ok(document && document.type === "blob" && ["100644", "100755"].includes(document.mode), item.source);
    if (item.sourceCommit) assert.match(item.sourceCommit, /^[a-f0-9]{40}$/);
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
  assert.deepEqual(recent.filterDevRecentAdditions("rencontres patrouille", "campaign").map(item => item.id), ["planetary-encounters-v4"]);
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
    ["compagnons embarquement", "companion-departure"], ["1987 bivouac", "predator-1987"],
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

test("composed additions keep an exact launch target and never cross session and campaign boundaries", () => {
  for (const [query, access, id, target] of [
    ["FPS affut", "session", "fps-native", "mission-jungle-vey"],
    ["coque V4 sol", "session", "biomask-ground", "mission-jungle-vey"],
    ["couvre bouche", "session", "spiderman-skinner-sprites", "dev-hunter-appearance"],
    ["V285 clics", "session", "phg-mimicry", "dev-field-support"],
    ["Saal OR-7", "campaign", "life-saal", "/"],
    ["medicomp depot", "campaign", "planetary-medicomp", "/"],
    ["V288 dent", "campaign", "trophy-conservation", "/"],
    ["canopy guidage", "campaign", "canopy-guidance", "/"],
    ["clinique jambe", "campaign", "prosthetics", "/"],
    ["carriere relais", "campaign", "pit-career", "/"],
    ["rappel unblooded", "campaign", "pack-justice", "/"],
    ["oeil relais", "campaign", "ocular-relay", "/"],
    ["radio relais", "campaign", "contact-radio-v1", "/"],
  ]) {
    const matches = recent.filterDevRecentAdditions(query, access);
    assert.deepEqual(matches.map(item => item.id), [id], query);
    assert.equal(matches[0].action.destinationId ?? matches[0].action.href, target);
    assert.deepEqual(recent.filterDevRecentAdditions(query, access === "session" ? "campaign" : "session"), []);
  }
  assert.deepEqual(development.filterDevDevelopmentWorkstreams("PR #319").map(item => [item.id, item.status]),
    [["biomask-lifecycle", "composed"], ["biomask-followup", "open"]]);
  assert.deepEqual(development.filterDevDevelopmentWorkstreams("PR #323").map(item => [item.id, item.status]),
    [["fps-native-v1", "composed"], ["fps-followup", "composed"]]);
  assert.deepEqual(recent.filterDevRecentAdditions("#331"), []);
});

test("current campaign follow-ups and the Wristcomp map keep different routes and source files", () => {
  for (const [query, access, id, guide] of [
    ["inscription arene disponibilite", "campaign", "pit-career", "carriere-premier-titre-20261212.md"],
    ["SYS06-R1-03 accuse", "campaign", "pack-justice", "SYS06-PREUVES-AUDIENCES-REHABILITATION-R1-20261208.md"],
    ["SYS17 liaison secteurs", "campaign", "contact-radio-v1", "hunt-contact-radio-sys17-v1-20261210.md"],
    ["V87 escorte tri", "campaign", "village-duties-v87", "POSTES_VILLAGEOIS_20261212.md"],
    ["V87 patrouilleur preparation", "campaign", "village-duties-v87", "POSTES_VILLAGEOIS_20261212.md"],
    ["Wristcomp epingle secteur", "session", "wristcomp-sector-survey", "RELEVES_DE_SECTEUR_20261212.md"],
    ["FPS relief sprites", "session", "fps-native", "MODE_FPS_YAUTJA.md"],
  ]) {
    const matches = recent.filterDevRecentAdditions(query, access);
    assert.deepEqual(matches.map(item => item.id), [id], query);
    assert.equal(matches[0].source.endsWith("/" + guide), true);
    assert.equal(matches[0].sourceCommit, "38b2e13e6138b776a868da8ac096cc787ea41d33");
    assert.equal(matches[0].action.destinationId ?? matches[0].action.href, access === "session" ? "mission-jungle-vey" : "/");
    assert.deepEqual(recent.filterDevRecentAdditions(query, access === "session" ? "campaign" : "session"), []);
  }
  assert.deepEqual(recent.filterDevRecentAdditions("Vey", "session").map(item => item.id),
    ["fps-native", "wristcomp-sector-survey", "biomask-ground"]);
  assert.deepEqual(development.filterDevDevelopmentWorkstreams("SYS17 liaison secteurs").map(item => item.id), ["contact-radio-v1"]);
});

test("FPS family comparisons retain both temporary destinations and the separate follow-up source", () => {
  for (const query of ["FPS mains Classic", "FPS prises AvP", "Feral FPS", "FPS Medicomp", "FPS Wristcomp", "FPS Broken Tusk",
    "FPS Burner", "FPS Dachande", "FPS Ahab", "FPS sol zoom", "FPS Golden Angel", "FPS 39 poses",
    "FPS 72 poses", "FPS 24 poses", "FPS portrait repos", "FPS gantelet Jungle", "FPS bouclier Feral", "FPS Alpha"]) {
    const matches = recent.filterDevRecentAdditions(query, "session");
    assert.deepEqual(matches.map(item => item.id), ["fps-native"], query);
    assert.deepEqual(recent.filterDevRecentAdditions(query, "campaign"), []);
    assert.deepEqual(development.filterDevDevelopmentWorkstreams(query).map(item => item.id), ["fps-followup"]);
  }
  const [fps] = recent.filterDevRecentAdditions("FPS prises AvP");
  assert.equal(fps.source, "docs/MODE_FPS_YAUTJA.md");
  assert.equal(fps.sourceCommit, "38b2e13e6138b776a868da8ac096cc787ea41d33");
  assert.equal(destinations.resolveDevDestination(fps.action.destinationId).missionId, "jungle-vey");
  assert.equal(destinations.resolveDevDestination(fps.alternateSession.destinationId).exercise, "appearance");
  const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true, onSelect: assert.fail,
    filters: { query: "FPS mains Classic", access: "session" }, onFiltersChange: assert.fail });
  assert.equal((html.match(/data-dev-recent-card=/g) ?? []).length, 1);
  assert.deepEqual([...html.matchAll(/data-dev-recent-launch="([^"]+)"/g)].map(hit => hit[1]),
    ["mission-jungle-vey", "dev-hunter-appearance"]);
  assert.ok(html.includes(fps.sourceCommit + "/" + fps.source));
});

test("FPS guide counts active foregrounds by hand family without counting retired art or terrain", () => {
  const { entries } = qa.load("app/game/data/fpsReferenceViewmodelsV1.json");
  assert.equal(entries.length, 72);
  assert.equal(new Set(entries.map(row => row.src)).size, 72);
  const retained = entries.filter(row => !row.src.includes("/field-v3/"));
  assert.equal(retained.length, 39);
  assert.equal(new Set(retained.map(row => row.src)).size, 39);
  for (const family of ["classic", "avp", "feral"]) {
    const paths = entries.filter(row => row.family === family).map(row => row.src);
    assert.equal(paths.length, 24);
    assert.equal(paths.filter(src => !src.includes("/field-v3/")).length, 13);
    const field = paths.filter(src => src.includes("/field-v3/")).sort();
    assert.deepEqual(field, [
      "alpha", "assassin", "city-launcher", "city-net", "jungle", "jungle-open",
      "rest", "shield", "shield-folded", "spear", "wolf-star",
    ].map(name => "/game/assets/fps/field-v3/" + family + "-" + name + ".png").sort());
    assert.equal(paths.filter(src => src.startsWith("/game/assets/fps/materials-v2/")).length, 10);
    assert.ok(paths.includes("/game/assets/fps/materials-v2/" + family + "-burner.png"));
    assert.deepEqual(paths.filter(src => src.includes("/reference-v1/")).sort(),
      ["computer", "medicomp", "wristblades"].map(name => "/game/assets/fps/reference-v1/" + family + "-" + name + ".png"));
  }
});

test("the support guide offers both physical posts in a temporary session and preserves its campaign link", () => {
  for (const access of ["all", "campaign", "session"]) {
    const filters = { query: "voliere drone", access };
    const results = recent.filterDevRecentAdditions(filters.query, access);
    assert.deepEqual(results.map(item => item.id), ["hunt-support-facilities"]);
    const guide = results[0];
    const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true, filters,
      onFiltersChange: assert.fail, onSelect: assert.fail });
    assert.equal(html.includes('href="/"'), access !== "session");
    assert.equal(html.includes('data-dev-recent-launch="clan-voliere"'), access !== "campaign");
    assert.equal(html.includes('data-dev-recent-launch="clan-reconnaissance"'), access === "session");
    if (access === "session") {
      assert.match(guide.scope, /1 000 marques/);
      assert.deepEqual([guide.action, guide.alternateSession].map(action =>
        destinations.resolveDevDestination(action.destinationId).roomId), ["voliere", "reconnaissance"]);
    } else assert.equal(guide.action.href, "/");
  }
});

test("one watch card preserves the real campaign guide and a separate temporary route", () => {
  const match = access => recent.filterDevRecentAdditions("guetteur pisteur", access);
  const post = match("all");
  assert.deepEqual(post.map(item => item.id), ["regional-watch"]);
  assert.equal(post[0].action.href, "/");
  const trial = match("session")[0];
  assert.equal(trial.action.destinationId, "dev-regional-watch");
  const destination = destinations.resolveDevDestination(trial.action.destinationId);
  assert.equal(destination.exercise, "regional-watch");
  assert.equal(destination.kind, "exercise");
  assert.equal(match("campaign")[0].action.href, "/");
  assert.equal(match("campaign")[0].steps[0], post[0].steps[0]);
  assert.deepEqual(match("lab"), []);
  assert.deepEqual(match("development"), []);
  for (const access of ["all", "campaign", "session"]) {
    const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true,
      filters: { query: "guetteur pisteur", access }, onFiltersChange: assert.fail, onSelect: assert.fail });
    assert.equal((html.match(/data-dev-recent-card=/g) ?? []).length, 1);
    assert.equal(html.includes('data-dev-recent-launch="dev-regional-watch"'), access !== "campaign");
    assert.equal(html.includes('href="/"'), access !== "session");
  }
});

test("watch post navigation wraps in both directions and leaves unrelated keys to the browser", () => {
  const { watchPostForKey } = qa.load("app/dev/regional-watch-exercise.tsx");
  const { HOMEWORLD_REGION_IDS_V68: ids } = qa.load("app/game/systems/homeworldRegionsV68.ts");
  for (const [index, id] of ids.entries()) {
    for (const key of ["ArrowRight", "ArrowDown"]) assert.equal(watchPostForKey(id, key), ids[(index + 1) % ids.length]);
    for (const key of ["ArrowLeft", "ArrowUp"]) assert.equal(watchPostForKey(id, key), ids[(index + ids.length - 1) % ids.length]);
    assert.equal(watchPostForKey(id, "Home"), ids[0]);
    assert.equal(watchPostForKey(id, "End"), ids.at(-1));
    for (const key of ["Tab", "Enter", " ", "F8", "Escape"]) assert.equal(watchPostForKey(id, key), undefined);
  }
  assert.deepEqual(recent.filterDevRecentAdditions("coches clavier", "session").map(item => item.id), ["regional-watch"]);
  assert.deepEqual(recent.filterDevRecentAdditions("coches clavier", "campaign"), []);
});

test("a real report and a pending guide interaction produce twenty exact native watch images without touching a save", () => {
  const scene = "app/dev/regional-watch-exercise.tsx";
  const { prepareWatchComparison } = qa.load(scene);
  const { HOMEWORLD_REGION_IDS_V68: ids, HOMEWORLD_REGIONS_V68: regions } = qa.load("app/game/systems/homeworldRegionsV68.ts");
  const { regionalWatchArtV86 } = qa.load("app/game/systems/homeworldRegionalWatchArtV86.ts");
  const before = JSON.stringify(regions), assets = new Set();
  assert.equal(ids.length, 10);
  for (const id of ids) {
    const comparison = prepareWatchComparison(id);
    assert.ok(comparison, id);
    assert.equal(comparison.before.resident, comparison.after.resident);
    assert.equal(comparison.resident.id, "watcher-b");
    assert.equal(comparison.before.reportReceived, false);
    assert.equal(comparison.after.reportReceived, true);
    const html = qa.render(scene, { initialRegion: id, suspended: true, onClose: assert.fail });
    assert.equal((html.match(/data-homeworld-regional-watch-v86="watcher-b"/g) ?? []).length, 2);
    const posts = [...html.matchAll(/<button\b[^>]*data-watch-post="([^"]+)"[^>]*>/g)];
    assert.deepEqual(posts.map(post => post[1]), ids);
    assert.deepEqual(posts.filter(post => post[0].includes('aria-checked="true"')).map(post => post[1]), [id]);
    assert.deepEqual(posts.filter(post => /tabindex="0"/i.test(post[0])).map(post => post[1]), [id]);
    assert.ok(posts.every(post => post[0].includes('disabled=""') && post[0].includes('data-watch-marked="false"')));
    assert.match(html, /data-watch-count="0"/);
    assert.match(html, /data-watch-mark[^>]*aria-pressed="false"[^>]*disabled=""/);
    assert.match(html, /Quitter ou recommencer efface les coches/);
    for (const [phase, role] of [["before", "sentinelle"], ["after", "guetteur"]]) {
      const art = regionalWatchArtV86(comparison[phase]);
      assert.equal(art.clanName, regions[id].clan);
      assert.equal(art.sourceRole, role);
      assert.ok(html.includes('data-native-source="' + art.src + '"'), id);
      assert.ok(html.includes('data-native-sha256="' + art.sha256 + '"'), id);
      assets.add(art.src);
    }
  }
  assert.equal(assets.size, 20);
  assert.equal(JSON.stringify(regions), before);
});

test("recent catalogue server render exposes real links and disables pre-hydration actions", () => {
  const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true,
    filters: { query: "", access: "all" }, onFiltersChange: () => assert.fail("render must not change filters"),
    onSelect: () => assert.fail("render must not travel") });
  assert.equal((html.match(/data-dev-recent-card=/g) ?? []).length, 50);
  assert.ok(html.includes('href="https://github.com/darknigthmare/yautja-la-longue-chasse/blob/2678629878aa8983c9c9f3e447a47a278a08c7bf/docs/campagne/planetes-vivantes-20261210/README.md"'));
  const actions = html.match(/<button\b[^>]*data-dev-recent-launch=[^>]*>/g) ?? [];
  assert.ok(actions.length >= 5);
  assert.ok(actions.every(button => /\bdisabled=""/.test(button)));
  assert.match(html, /href="\/dev\/face-fx"/);
  assert.match(html, /href="\/dev\/vision"/);
  assert.match(html, /href="\/dev\/biomask-lifecycle"/);
  assert.match(html, /Parcours de campagne/);
  assert.match(html, /href="\/pit-lab"/);
  assert.equal((html.match(/data-dev-workstream=/g) ?? []).length, 23);
});

test("branch checkpoints only expose pinned GitHub changes and never create a playable destination", () => {
  assert.equal(new Set(development.DEV_DEVELOPMENT_WORKSTREAMS.map(item => item.id)).size, 23);
  assert.equal(development.DEV_WORKSTREAM_REVIEW.baseCommit, "b897c8e2bb91bd59cf7956787c90b190a81ce984");
  const sourcePrs = {
    "field-tool-service-v1": 326,
    "arsenal-reference-links-v264": 327,
    "biomask-lifecycle": 319,
    "biomask-bare-anatomy": 316,
    "modular-v262": 318,
    "trophies-v282": 317,
    "life-paths-v9": 315,
    "phg-v284": 312,
    "reserve-continuation-v6": 314,
    "planetary-v1": 322,
    "fps-native-v1": 323,
    "fps-followup": 323,
    "integration-resume": 321,
    "reserve-sectors": 324,
    "clinical-integration": 328,
    "skinner-earth": 329,
  };
  for (const item of development.DEV_DEVELOPMENT_WORKSTREAMS) {
    assert.match(item.commit, /^[a-f0-9]{40}$/);
    const url = new URL(development.devWorkstreamUrl(item));
    assert.equal(url.origin, "https://github.com");
    assert.equal(url.pathname, `/darknigthmare/yautja-la-longue-chasse/commit/${item.commit}`);
    if (item.status === "composed") {
      const composedPr = sourcePrs[item.id];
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
  for (const [query, id, pr, composedRecentIds] of [["reconnaissance orbite", "planetary-v1", 322, ["planetary-reconnaissance"]], ["FPS affût", "fps-native-v1", 323, ["fps-native"]]]) {
    const matches = development.filterDevDevelopmentWorkstreams(query);
    assert.deepEqual(matches.map(item => item.id), [id]);
    assert.equal(matches[0].pullRequest, pr);
    assert.equal(matches[0].status, "composed");
    assert.doesNotMatch(matches[0].scope, /n’appartient pas au candidat consulté/);
    assert.deepEqual(recent.filterDevRecentAdditions(query).map(item => item.id), composedRecentIds);
  }
  assert.equal(development.DEV_WORKSTREAM_REVIEW.catalogueCommit, "b4d823e22afa80134b1e4e5758f94f4acac0135e");
  const composedHeads = {
    "contact-radio-v1": "38b2e13e6138b776a868da8ac096cc787ea41d33",
    "field-tool-service-v1": "8782a9898e3e9e8f8746c972a44dd0ea3d005c02",
    "arsenal-reference-links-v264": "67a26f2a5497ce3f5a810d02876358d5f003a810",
    "residence-forge-visible": "a5f44068a4dae3b0b67fb1707c5a3c7238d07260",
    "tribunal-adjournment": "d2aa181d942d9c59407919be922f9cf18cd42f96",
    "arsenal-reference-links-v263": "77fa746374b3d3d5c439936b2ce450ea99e44974",
    "biomask-lifecycle": "37ffd25699eb3b4a29ef3971822e6f19f207a86b",
    "biomask-bare-anatomy": "9d8b524bc7e74682ea45710a1e81bbe2c05de7cd",
    "modular-v262": "f69c3aee22d9f8ff9bc044614dd1a27c61b278ff",
    "trophies-v282": "4c31caa92b05a2168562d6d2577de329d94585b1",
    "life-paths-v9": "6ca7b965a291f98d40f6da19bf171826146d69cb",
    "phg-v284": "d3555d1ccb81f62170ff89967845527291d1f248",
    "reserve-continuation-v6": "3727c5731766a7e4d6f0da9663222e33427b782d",
    "planetary-v1": "996d823b2fe581a4d63eeafd552324fe46b87220",
    "fps-native-v1": "304340431fb143bdad4a5c0a8c1d98c317162744",
    "fps-followup": "f5e3425effbe0f694855f8eafced65f6c170a749",
    "integration-resume": "821a91f9801583955348a1dfeef1d238adf35dc6",
    "reserve-sectors": "d514a787a59d9e2fe675c3c96bde33af6d29d9b2",
    "clinical-integration": "b4d823e22afa80134b1e4e5758f94f4acac0135e",
    "skinner-earth": "c893a24a729e3b0fe0020b0af147af84bd232dea",
  };
  for (const [id, head] of Object.entries(composedHeads)) {
    const item = development.DEV_DEVELOPMENT_WORKSTREAMS.find(row => row.id === id);
    assert.equal(item.commit, head);
    assert.equal(item.status, "composed");
  }
  assert.deepEqual(development.DEV_DEVELOPMENT_WORKSTREAMS.filter(item => item.status !== "composed")
    .map(item => [item.pullRequest, item.status]), [[319, "open"], [330, "open"], [331, "draft"]]);

  const html = qa.render("app/dev/recent-additions-panel.tsx", { disabled: true,
    filters: { query: "Trophées V282", access: "development" }, onFiltersChange: () => assert.fail("render must not change filters"),
    onSelect: () => assert.fail("branch checkpoint must not launch a scene") });
  assert.equal((html.match(/data-dev-workstream=/g) ?? []).length, 1);
  assert.doesNotMatch(html, /data-dev-recent-launch|data-dev-recent-card/);
  assert.match(html, /Présent dans ce candidat/);
  assert.match(html, /12 décembre 2026/);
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
