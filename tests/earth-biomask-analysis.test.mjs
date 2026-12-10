import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ELITE_FIELD_CONTRACTS } from "../app/game/systems/earthFieldElite.ts";
import { BLOODED_FIELD_CONTRACTS } from "../app/game/systems/earthFieldBlooded.ts";
import { ADJUTANT_FIELD_CONTRACTS } from "../app/game/systems/earthFieldAdjutant.ts";
import { ELDER_FIELD_CONTRACTS } from "../app/game/systems/earthFieldElder.ts";
import { advanceEarthField, createEarthFieldView, earthFieldGoal, readEarthFieldCommand } from "../app/game/systems/earthFieldContracts.ts";
import { EARTH_TARGET_MARKS, earthTargetReading } from "../app/game/systems/earthTargetMarks.ts";

const scan = { kind: "scan-target" };
const analyse = { kind: "mode", mode: "analysis" };
const contracts = [...ELITE_FIELD_CONTRACTS, ...BLOODED_FIELD_CONTRACTS, ...ADJUTANT_FIELD_CONTRACTS, ...ELDER_FIELD_CONTRACTS];

test("the Gobi bear stays uncertain at distance, resolves from safety and replays from the old unmarked state", () => {
  const contract = ELITE_FIELD_CONTRACTS.find(row => row.id === "T-CT-13A");
  const initial = createEarthFieldView(contract);
  assert.equal(advanceEarthField(contract, initial, scan), null);
  const orders = [analyse, scan, { kind: "move", direction: "right" }, { kind: "move", direction: "right" }, { kind: "move", direction: "down" }, scan];
  const replay = () => orders.reduce((view, raw) => {
    const next = advanceEarthField(contract, view, readEarthFieldCommand(JSON.parse(JSON.stringify(raw))));
    assert.ok(next);
    return next;
  }, initial);
  const distant = advanceEarthField(contract, advanceEarthField(contract, initial, analyse), scan);
  assert.equal(distant.targetMarks.cavaliers, "uncertain");
  assert.doesNotMatch(distant.lastEvent, /ours|protég/i);
  assert.equal(advanceEarthField(contract, distant, scan), null);
  const near = replay();
  assert.equal(near.targetMarks.cavaliers, "protected");
  assert.equal(near.alert, 0);
  assert.deepEqual(replay(), near);
  const normal = advanceEarthField(contract, near, { kind: "mode", mode: "normal" });
  assert.deepEqual(normal.targetMarks, near.targetMarks);
  assert.equal(advanceEarthField(contract, { ...near, x: 7 }, scan), null);
});

test("every issued close-range mark corresponds to the current actor, including surrender, and every icon is installed", () => {
  const seen = new Set(["uncertain"]);
  for (const contract of contracts) for (const [index, goal] of contract.goals.entries()) {
    if (!goal.contact) continue;
    const view = { ...createEarthFieldView(contract), ...(goal.contact.at ?? goal.at), mode: "analysis", completed: contract.goals.slice(0, index).map(row => row.id) };
    const next = advanceEarthField(contract, view, scan);
    assert.equal(next.targetMarks[goal.id], goal.contact.mark);
    assert.ok(next.lastEvent.includes(goal.contact.name));
    seen.add(goal.contact.mark);
  }
  assert.deepEqual([...seen].sort(), Object.keys(EARTH_TARGET_MARKS).sort());
  for (const key of seen) {
    const image = readFileSync("public/game/interface/v212/earth-target-marks/" + key + ".webp");
    assert.equal(image.toString("ascii", 8, 12), "WEBP");
  }
  const pilot = contracts.find(row => row.id === "T-CT-04A");
  assert.equal(pilot.goals.find(row => row.id === "seaplane").contact.mark, "principal");
  assert.equal(pilot.goals.find(row => row.id === "surrender").contact.mark, "civilian");
});

test("an unattended point, an out-of-range reading, and visor-locked contracts reject analysis inputs", () => {
  const contract = ELITE_FIELD_CONTRACTS[0];
  const view = { ...createEarthFieldView(contract), mode: "analysis", x: 10 };
  assert.equal(advanceEarthField(contract, view, scan), null);
  const unmarked = { ...view, completed: ["cavaliers", "ilic"] };
  assert.equal(earthTargetReading(earthFieldGoal(contract, unmarked), unmarked), null);
  assert.equal(advanceEarthField(contract, unmarked, scan), null);
  assert.equal(advanceEarthField({ ...contract, visorModes: ["normal"] }, createEarthFieldView(contract), analyse), null);
});
