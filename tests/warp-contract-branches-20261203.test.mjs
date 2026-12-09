import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const source = homeworldSceneSsrV78();
const contracts = source.load("app/game/systems/warpContractsR2.ts");

function complete(branch, tripId, serial = 1) {
  const start = { branch, tripId, serial, orders: [] };
  const queue = [start];
  const visited = new Set();
  for (const run of queue) {
    for (const order of contracts.WARP_CONTRACT_ORDERS) {
      const next = contracts.advanceWarpContract(run, order);
      if (!next || next.view.phase === "retreat" || next.view.exposure !== 0) continue;
      const { x, lane, turn, covered, observations, phase } = next.view;
      if (phase === "complete") return next.run;
      const key = [x, lane, turn % 3, covered, observations].join("/");
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push(next.run);
    }
  }
  throw new Error("No safe route to the original anchor: " + branch + "/" + serial);
}

function fixture() {
  const reports = [complete("W-03", "warp-trip-4"), complete("W-05", "warp-trip-5"), complete("W-GB", "warp-trip-6")];
  const events = reports.flatMap(run => [
    "trip:" + run.tripId + ":depart", contracts.warpContractEvent(run, "start"),
    "trip:" + run.tripId + ":return", contracts.warpContractEvent(run, "report"),
  ]);
  return {
    book: { active: null, reports },
    facts: { events, activeTripId: null, activeBranch: null, tripCount: 6,
      trophyTrips: { "W-03": "warp-trip-1", "W-05": "warp-trip-2", "W-GB": "warp-trip-3" } },
  };
}

test("les rapports historiques et les deux nouvelles époques coexistent sans mélanger leurs numéros", () => {
  const { book, facts } = fixture();
  const copy = JSON.parse(JSON.stringify(book));
  assert.deepEqual(contracts.readWarpContractBook(copy, facts), book);
  assert.equal(contracts.nextWarpContractSerial(facts.events, "W-03"), 2);
  assert.equal(contracts.nextWarpContractSerial(facts.events, "W-05"), 2);
  assert.equal(contracts.nextWarpContractSerial(facts.events, "W-GB"), 2);
  assert.equal(contracts.nextWarpContractSerial(facts.events, "W-04"), 1);
  const old = { active: null, reports: [book.reports[0]] };
  assert.deepEqual(contracts.readWarpContractBook(old, {
    ...facts, events: facts.events.slice(0, 4), tripCount: 4, trophyTrips: { "W-03": "warp-trip-1" },
  }), old);
});

test("une nouvelle sortie reprend après deux archives d’autres branches et exige son propre trophée", () => {
  const { book, facts } = fixture();
  const active = { branch: "W-05", tripId: "warp-trip-7", serial: 2, orders: ["forward"] };
  const nextBook = { ...book, active };
  const nextFacts = { ...facts, activeTripId: active.tripId, activeBranch: active.branch, tripCount: 7,
    events: [...facts.events, "trip:" + active.tripId + ":depart", contracts.warpContractEvent(active, "start")] };
  assert.deepEqual(contracts.readWarpContractBook(JSON.parse(JSON.stringify(nextBook)), nextFacts), nextBook);
  assert.equal(contracts.readWarpContractBook(nextBook, { ...nextFacts, activeBranch: "W-GB" }), null);
  const withoutTrophy = { ...nextFacts, trophyTrips: { "W-03": "warp-trip-1", "W-GB": "warp-trip-3" } };
  assert.equal(contracts.readWarpContractBook(nextBook, withoutTrophy), null);
  assert.equal(contracts.readWarpContractBook(nextBook, { ...nextFacts,
    trophyTrips: { ...nextFacts.trophyTrips, "W-05": "warp-trip-7" } }), null);
});

test("substitution d’époque, compteur sauté et retrait d’un reçu restent refusés après export JSON", () => {
  const { book, facts } = fixture();
  const swapped = structuredClone(book);
  swapped.reports[1].branch = "W-GB";
  assert.equal(contracts.readWarpContractBook(swapped, facts), null);
  const skipped = structuredClone(book);
  skipped.reports[1].serial = 2;
  assert.equal(contracts.readWarpContractBook(skipped, facts), null);
  const missing = facts.events.filter(event => event !== contracts.warpContractEvent(book.reports[2], "report"));
  assert.equal(contracts.readWarpContractBook(book, { ...facts, events: missing }), null);
  const forged = facts.events.map(event => event.replace(":warp-contract-r2:W-05:", ":warp-contract-r2:W-99:"));
  assert.equal(contracts.readWarpContractBook(book, { ...facts, events: forged }), null);
});

test("les six nouveaux terrains reviennent à leur ancre sans exposition et changent après chaque voyage", () => {
  for (const branch of ["W-05", "W-GB"]) {
    const titles = new Set();
    for (const serial of [1, 2, 3]) {
      const run = complete(branch, "warp-trip-" + serial, serial);
      const view = contracts.warpContractView(run);
      assert.equal(view.phase, "complete");
      assert.equal(view.x, 0);
      assert.equal(view.lane, 1);
      assert.equal(view.exposure, 0);
      assert.equal(view.observations, 2);
      assert.ok(run.orders.length <= contracts.WARP_CONTRACT_ORDER_LIMIT);
      assert.equal(contracts.advanceWarpContract(run, "inspect"), null);
      titles.add(contracts.warpContractRoute(run).title);
    }
    assert.equal(titles.size, 3);
  }
});
