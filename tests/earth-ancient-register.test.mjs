import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { solveEarthField } from "./helpers/earth-field-route.mjs";
import { qa, SHIP, saves } from "./helpers/earth-okavango-fixture-v171.mjs";
import { admittedEarthArgosFixture } from "./helpers/earth-argos-fixture.mjs";

const catalogue = qa.load("app/game/systems/earthFieldJournal.ts");
const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const { ANCIENT_SITES, ANCIENT_MARK_COUNT, ancientContractId, ancientMarkRecovered } = qa.load("app/game/systems/earthAncientRegister.ts");
const sorties = ANCIENT_SITES.filter(site => site.kind !== "no-record");

test("The twenty illustrated sites preserve eighteen historical marks, Alang’s first deposit and an empty Norilsk", () => {
  assert.equal(ANCIENT_MARK_COUNT, 19);
  assert.equal(ANCIENT_SITES.length, 20);
  for (const site of ANCIENT_SITES) {
    const image = readFileSync("public/game/interface/v211/terre/" + site.plate);
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
    if (site.site !== 15) assert.deepEqual(image, readFileSync("art-source/v211/terre/sites/" + site.plate));
    if (site.kind === "no-record") {
      assert.equal(catalogue.earthFieldContract(ancientContractId(site.site)), null);
      assert.equal(ancientMarkRecovered({ [ancientContractId(site.site)]: { stage: "archived", completed: ["marque"] } }, site.site), false);
    } else {
      const contract = catalogue.earthFieldContract(ancientContractId(site.site));
      assert.equal(contract.region, site.region);
      const rank = ["blooded", "adjutant", "elite", "elder"][Math.floor((site.site - 1) / 6)];
      assert.equal(contract.rank, rank);
      if (site.site === 14) assert.match(contract.goals.at(-1).action, /Déposer la première marque/);
      if (site.site === 18) {
        assert.match(catalogue.earthFieldAdmissionBlocker(contract, { rank, era: "E3" }), /E4/);
        assert.equal(catalogue.earthFieldAdmissionBlocker(contract, { rank, era: "E4" }), null);
      }
    }
  }
});

test("The field exposes the site illustration only when the hunter reaches its landmark", () => {
  const { save } = admittedEarthArgosFixture();
  const contract = catalogue.earthFieldContract("T-AN-30-14");
  const { default: Field } = qa.load("app/game/EarthFieldPanel.tsx");
  const render = view => renderToStaticMarkup(createElement(Field, { contract, view, appearance: save.appearance, loadout: save.loadout, blocked: false, onOrder() {} }));
  let view = engine.createEarthFieldView(contract);
  const route = solveEarthField(engine, contract);
  let seen = false;
  for (const order of route.orders) {
    if (engine.earthFieldGoal(contract, view)?.id === "marque" && engine.earthFieldCanInteract(contract, view)) {
      assert.match(render(view), /data-earth-ancient-find="14"/);
      seen = true;
    } else {
      assert.doesNotMatch(render(view), /data-earth-ancient-find/);
    }
    view = engine.advanceEarthField(contract, view, order);
  }
  assert.ok(seen);
});

test("Real movement, extraction and save import preserve nineteen marks; withdrawing from Alang cannot seal a mark", () => {
  const { save } = admittedEarthArgosFixture();
  const access = earth.earthOkavangoAccessV171(save, SHIP);
  let state = null;
  const play = order => {
    const result = earth.commitEarthOkavangoV171(state, order, access);
    assert.ok(result.accepted, JSON.stringify(order) + ": " + result.reason);
    assert.ok(earth.earthOkavangoSuccessorV171(state, result.state, access.fieldAdmission));
    state = result.state;
    return result.view.field;
  };
  const reload = () => {
    const imported = saves.parseSaveImport(JSON.stringify({ ...save, earthV171: state }));
    assert.equal(imported.failure, null);
    state = imported.save.earthV171;
    return earth.inspectEarthOkavangoV171(state, save.createdAt).view.field;
  };
  const act = command => play({ kind: "field-act", command });
  const prepare = contractId => play({ kind: "field-prepare", contractId });
  for (const site of sorties) {
    if (site.site === 15) {
      prepare("T-CT-15A");
      for (const command of solveEarthField(engine, catalogue.earthFieldContract("T-CT-15A")).orders) act(command);
    }
    const contractId = ancientContractId(site.site);
    const route = solveEarthField(engine, catalogue.earthFieldContract(contractId));
    assert.ok(route, contractId);
    prepare(contractId);
    const outbound = route.orders.slice(0, -1);
    for (const command of outbound) act(command);
    if (site.site === 14) {
      const returning = reload();
      assert.equal(returning.active.view.stage, "ready");
      assert.equal(ancientMarkRecovered(returning.archives, site.site), false);
      assert.equal(ancientMarkRecovered(act({ kind: "withdraw" }).archives, site.site), false);
      prepare(contractId);
      for (const command of outbound) act(command);
    }
    assert.equal(ancientMarkRecovered(act(route.orders.at(-1)).archives, site.site), true);
    assert.equal(earth.commitEarthOkavangoV171(state, {kind: "field-prepare", contractId}, access).accepted, false);
  }
  const final = reload();
  assert.equal(ANCIENT_SITES.filter(s => ancientMarkRecovered(final.archives, s.site)).length, 19);
  const markup = qa.render("app/game/EarthArchiveReadersV211.tsx", { journal: final });
  assert.match(markup, /19 marques consignées sur 19 · 20 sites/);
  assert.doesNotMatch(markup, /registre-\d\d-.+\.webp/);
});
