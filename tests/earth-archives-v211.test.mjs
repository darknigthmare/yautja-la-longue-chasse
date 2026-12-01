import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { solveEarthField } from "./helpers/earth-field-route.mjs";

const qa = homeworldSceneSsrV78();
const { default: Readers } = qa.load("app/game/EarthArchiveReadersV211.tsx");
const { default: Hunt } = qa.load("app/game/EarthFieldHuntPanel.tsx");
const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const { NORILSK_DUEL_HUNT, createEarthHunt } = qa.load("app/game/systems/earthFieldHunts.ts");
const { createEarthFieldJournal, earthFieldContract } = qa.load("app/game/systems/earthFieldJournal.ts");
const render = journal => renderToStaticMarkup(createElement(Readers, { journal }));

test("each reader follows its own extracted piece, including saves from before the illustrated archives", () => {
  const journal = createEarthFieldJournal();
  assert.equal(render(journal), "");
  for (const [id, goal, record] of [["T-CT-09C", "patient", "patient"], ["T-CT-15B", "gravures", "ancient"]]) {
    const route = solveEarthField(engine, earthFieldContract(id));
    assert.ok(route?.view.completed.includes(goal));
    journal.archives[id] = { ...route.view, stage: "withdrawn" };
    assert.doesNotMatch(render(journal), new RegExp("data-earth-" + record + "-record"));
    journal.archives[id] = { ...route.view, completed: route.view.completed.filter(g => g !== goal) };
    assert.doesNotMatch(render(journal), new RegExp("data-earth-" + record + "-record"));
    journal.archives[id] = route.view;
    const snapshot = JSON.stringify(journal);
    assert.match(render(journal), new RegExp("data-earth-" + record + "-record"));
    assert.doesNotMatch(render(journal), /v211\/terre\//);
    assert.equal(JSON.stringify(journal), snapshot);
  }
});

test("twenty named regions retain the two exceptions in the site bible and each has its own raster", () => {
  const sites = qa.load("app/game/earthArchiveSitesV211.json");
  assert.deepEqual(sites.map(s => s.site), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.equal(sites.filter(s => s.kind === "historical").length, 18);
  assert.equal(sites.find(s => s.region === "Alang").kind, "first-mark");
  assert.equal(sites.find(s => s.region === "Norilsk").kind, "no-record");
  assert.equal(new Set(sites.map(s => s.plate)).size, 20);
  for (const s of sites) {
    const base = s.region === "Mustang" ? "public/game/interface/v211/terre/" : "art-source/v211/terre/sites/";
    assert.equal(readFileSync(base + s.plate).toString("ascii", 8, 12), "WEBP", s.region);
  }
});

test("the five gift illustrations become available at Mira’s actual decision", () => {
  const props = { hunt: NORILSK_DUEL_HUNT, blocked: false, onAction() {}, onWithdraw() {} };
  const view = createEarthHunt(NORILSK_DUEL_HUNT);
  const show = phase => renderToStaticMarkup(createElement(Hunt, { ...props, state: { ...view, phase } }));
  assert.doesNotMatch(show("duel"), /data-earth-gift-index/);
  assert.match(show("decision"), /data-earth-gift-index/);
  assert.doesNotMatch(show("honored"), /data-earth-gift-index/);
  for (const id of ["silex", "sabre", "plaque", "montre", "carnet"]) {
    assert.equal(readFileSync("public/game/interface/v211/terre/gage-" + id + ".webp").toString("ascii", 8, 12), "WEBP");
  }
});
