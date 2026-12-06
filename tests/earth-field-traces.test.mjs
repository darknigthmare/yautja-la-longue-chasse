import assert from "node:assert/strict";
import test from "node:test";
import { advanceEarthField, createEarthFieldView, readEarthFieldCommand } from "../app/game/systems/earthFieldContracts.ts";
import { earthFieldDevices, EARTH_SOLVENT_DOSES } from "../app/game/systems/earthFieldTraces.ts";
import { EARTH_FIELD_ARGOS_DUEL } from "../app/game/systems/earthFieldElder.ts";
import { BLOODED_FIELD_CONTRACTS } from "../app/game/systems/earthFieldBlooded.ts";
import { EARTH_FIELD_HUNT_CONTRACTS } from "../app/game/systems/earthFieldHunts.ts";

test("two live Kimberley cameras shut down at the same server and all three Norilsk relays terminate individually", () => {
  const port = BLOODED_FIELD_CONTRACTS.find(c => c.id === "T-CT-04C");
  const view = { ...createEarthFieldView(port), x: 7, lane: 2, crouched: true, completed: ["cameras"] };
  assert.equal(earthFieldDevices(port, view).length, 2);
  assert.equal(earthFieldDevices(port, advanceEarthField(port, view, { kind: "interact" })).length, 0);
  const sector = EARTH_FIELD_ARGOS_DUEL;
  for (let count = 0; count <= 3; count++) {
    const cleared = { ...createEarthFieldView(sector), completed: sector.goals.slice(0, count).map(g => g.id) };
    assert.equal(earthFieldDevices(sector, cleared).length, 3 - count);
  }
});

test("only an actual injury deposits blood, duplicate hits share one patch and dissolving it requires its cell and a dose", () => {
  const c = EARTH_FIELD_ARGOS_DUEL;
  const hit = { ...createEarthFieldView(c, true), turn: 1, x: 9, lane: 1 };
  const wait = { kind: "wait" };
  const wounded = advanceEarthField(c, hit, wait);
  assert.equal(wounded.argosHealth, 75);
  assert.deepEqual(wounded.residue, [{ kind: "blood", x: 9, lane: 1 }]);
  const second = advanceEarthField(c, { ...wounded, turn: 5 }, wait);
  assert.equal(second.argosHealth, 50);
  assert.deepEqual(second.residue, wounded.residue);
  assert.equal(advanceEarthField(c, { ...hit, argosHealth: undefined }, wait).residue, undefined);
  const clean = { kind: "dissolve", residue: "blood" };
  assert.deepEqual(readEarthFieldCommand(clean), clean);
  assert.equal(readEarthFieldCommand({ kind: "dissolve", residue: "device" }), null);
  assert.equal(advanceEarthField(c, { ...wounded, x: 8 }, clean), null);
  assert.equal(advanceEarthField(c, { ...wounded, solventUsed: EARTH_SOLVENT_DOSES }, clean), null);
  const cleaned = advanceEarthField(c, wounded, clean);
  assert.deepEqual(cleaned.residue, []);
  assert.equal(cleaned.solventUsed, 1);
  assert.equal(cleaned.turn, wounded.turn + 1);
  assert.equal(advanceEarthField(c, cleaned, clean), null);
  assert.deepEqual(advanceEarthField(c, wounded, readEarthFieldCommand(JSON.parse(JSON.stringify(clean)))), cleaned);
});

test("a secured trophy leaves a body at the hunt location, a spared opponent leaves none, and cleanup stays optional", () => {
  const c = EARTH_FIELD_HUNT_CONTRACTS[0];
  const start = { ...createEarthFieldView(c), stage: "ready", ...c.goals.at(-1).at,
    hunt: { phase: "identified", playerHealth: 3, targetHealth: 0, exchange: 1, opening: false, lastEvent: "" } };
  const secured = advanceEarthField(c, start, { kind: "hunt-act", action: "harvest" });
  assert.deepEqual(secured.residue, [{ kind: "body", ...c.goals.at(-1).at }]);
  assert.equal(advanceEarthField(c, { ...secured, ...c.exits[0] }, { kind: "extract" }).residue.length, 1);
  assert.deepEqual(advanceEarthField(c, secured, { kind: "dissolve", residue: "body" }).residue, []);
  const spared = advanceEarthField(EARTH_FIELD_ARGOS_DUEL, { ...start, hunt: { ...start.hunt, phase: "decision" } }, { kind: "hunt-act", action: "spare" });
  assert.equal(spared.hunt.phase, "honored");
  assert.equal(spared.residue, undefined);
});
