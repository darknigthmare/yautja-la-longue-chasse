import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { earthWindowReadout, EarthIndexMeter } = qa.load("app/game/EarthInstrumentsV210.tsx");
const { EarthFieldRegistry } = qa.load("app/game/EarthFieldPanel.tsx");
const { createEarthFieldJournal, earthFieldContract } = qa.load("app/game/systems/earthFieldJournal.ts");
const { createEarthFieldView } = qa.load("app/game/systems/earthFieldContracts.ts");

test("turn readout follows every authored observation window including wrap-around", () => {
  const window = { period: 5, open: [0, 3, 4] };
  assert.equal(earthWindowReadout(window, 4), "Ouverte · fermeture dans 2 tours");
  assert.equal(earthWindowReadout(window, 6), "Fermée · ouverture dans 2 tours");
  assert.equal(earthWindowReadout({ period: 1, open: [0] }, 11), "Ouverte");
  assert.equal(earthWindowReadout({ period: 5, open: [] }, 4), "Fermée");
});

test("the discretion meter uses the journal value and exposes its range to assistive technology", () => {
  const markup = renderToStaticMarkup(createElement(EarthIndexMeter, { value: 56 }));
  assert.match(markup, /aria-valuenow="56"/);
  assert.match(markup, /inset\(0 44% 0 0\)/);
});

test("the Patient and Ancient records unlock independently when the appropriate evidence was extracted", () => {
  const journal = createEarthFieldJournal();
  const admission = { rank: "elder", era: "E4" };
  const render = () => renderToStaticMarkup(createElement(EarthFieldRegistry, { journal, admission, priorSurveys: [], blocked: false, onOrder() {} }));
  assert.doesNotMatch(render(), /data-earth-(patient|ancient)-record/);
  for (const [contractId, goalId, record] of [["T-CT-09C", "patient", "patient"], ["T-CT-15B", "gravures", "ancient"]]) {
    const contract = earthFieldContract(contractId);
    const view = createEarthFieldView(contract);
    assert.ok(contract.goals.some(goal => goal.id === goalId));
    journal.archives[contractId] = { ...view, stage: "archived", completed: contract.goals.map(goal => goal.id) };
    assert.match(render(), new RegExp("data-earth-" + record + "-record"));
  }
});

test("the Terre inventory maps its fourteen bible IDs to all runtime WebP sprites", () => {
  const manifest = JSON.parse(readFileSync("docs/art/terre-interface-v210/inventaire.json", "utf8"));
  assert.deepEqual(manifest.entries.map(entry => entry.id), Array.from({ length: 14 }, (_, i) => "T-UI-" + String(i + 1).padStart(2, "0")));
  const assets = new Set(manifest.entries.flatMap(entry => entry.assets));
  assert.equal(assets.size, 33);
  for (const id of assets) {
    const image = readFileSync(manifest.runtimeDirectory + "/" + id + ".webp");
    assert.equal(image.toString("ascii", 8, 12), "WEBP", id);
  }
});
