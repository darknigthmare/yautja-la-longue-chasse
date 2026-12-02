import assert from "node:assert/strict";
import { qa, SHIP, saves, okavangoAdmissionV171 } from "./earth-okavango-fixture-v171.mjs";
import { narrativeLongMemoryAdmission } from "./senior-rite-campaign.mjs";
import { docking, ops, residence } from "./clan-ship-trophy-hearing-fixture.mjs";
import { solveEarthField } from "./earth-field-route.mjs";

export const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const engine = qa.load("app/game/systems/earthFieldContracts.ts");
const catalogue = qa.load("app/game/systems/earthFieldJournal.ts");
export const argos = qa.load("app/game/systems/earthArgosEscape.ts");
export const prepare = contractId => ({ kind: "field-prepare", contractId });
export const field = command => ({ kind: "field-act", command });
export const move = direction => field({ kind: "move", direction });
export const command = action => ({ kind: "field-argos", action });

export function norilskOrders(legacyVerdict) {
  const route = solveEarthField(engine, catalogue.earthFieldContract("T-CT-19A"));
  assert(route);
  const verdict = route.orders.findIndex(order => order.kind === "interact" && order.choice);
  assert(verdict > 0);
  const orders = legacyVerdict
    ? route.orders.map((order, index) => index === verdict ? { ...order, choice: legacyVerdict } : order)
    : [...route.orders.slice(0, verdict), { kind: "interact" }];
  return orders.map(field);
}

export const captureOrders = () => {
  const contract = catalogue.earthFieldContract("T-CT-19A");
  const queue = [{ view: engine.createEarthFieldView(contract, true), orders: [] }];
  const seen = new Set();
  for (let i = 0; i < queue.length; i++) {
    const { view, orders } = queue[i];
    const key = [view.x, view.lane, view.turn % 4, view.crouched, view.completed.length].join(":");
    if (seen.has(key)) continue;
    seen.add(key);
    if (view.x === 9 && view.lane === 1 && !view.crouched && view.argosHealth === 100) {
      const waits = 16 - ((view.turn + 2) % 4);
      return [...orders, ...Array.from({ length: waits }, () => field({ kind: "wait" }))];
    }
    const options = [
      ...["left", "right", "up", "down"].map(direction => ({ kind: "move", direction })),
      { kind: "wait" }, { kind: "crouch" }, { kind: "interact" },
    ];
    for (const input of options) {
      const next = engine.advanceEarthField(contract, view, input);
      if (next && next.stage === "field" && !next.alert && next.argosHealth === 100) {
        queue.push({ view: next, orders: [...orders, field(input)] });
      }
    }
  }
  assert.fail("Norilsk ne permet pas de tester la patrouille au-delà des trois relais.");
};

export function earthArgosCampaign({ fixture = okavangoAdmissionV171(), admitted = false } = {}) {
  const owner = fixture.save.createdAt;
  const access = earth.earthOkavangoAccessV171(fixture.save, SHIP);
  assert.ok(access.allowed, access.reason);
  if (!admitted) access.fieldAdmission = { rank: "elder", era: "E4" };
  assert.deepEqual(access.fieldAdmission, { rank: "elder", era: "E4" });
  let state = null;
  const apply = (...orders) => {
    for (const order of orders) {
      const result = earth.commitEarthOkavangoV171(state, order, access);
      assert.ok(result.accepted, JSON.stringify(order) + " · " + result.reason);
      assert.ok(earth.earthOkavangoSuccessorV171(state, result.state, access.fieldAdmission));
      state = result.state;
    }
  };
  const replay = () => earth.inspectEarthOkavangoV171(JSON.parse(JSON.stringify(state)), owner);
  const restore = value => {
    const restored = earth.inspectEarthOkavangoV171(value, owner);
    assert.equal(restored.status, "valid");
    assert.equal(restored.state.hullInstanceId, access.hullInstanceId);
    state = restored.state;
  };
  for (let i = 0; i < 10; i++) apply(prepare("T-CT-05A"), move("right"), move("right"), field({ kind: "withdraw" }));
  return { ...fixture, owner, access, apply, replay, restore, capture: () => apply(prepare("T-CT-19A"), ...captureOrders()),
    get state() { return state; } };
}

export function admittedEarthArgosFixture() {
  let save = narrativeLongMemoryAdmission();
  const ancient = qa.load("app/game/systems/ancientHearingR2M056.ts");
  for (const [order, roomId] of [
    ["open-register", "archives"], ["read-hunt", "hangar"], ["read-workshop", "armurerie"],
    ["read-teaching", "archives"], ["choose-intimate", "archives"], ["reserve-post", "archives"],
    ...[...ancient.ANCIENT_DEBT_POSTS, ...ancient.ANCIENT_SERVICE_POSTS].map(post => [post.order, post.room]),
    ["recognize", "archives"],
  ]) {
    const result = ops.actClanShipOperations(save.clanShipOperations, {
      type: "ancient-hearing", order, expectedRevision: save.clanShipOperations.revision,
    }, {
      ownerCreatedAt: save.createdAt, campaign: save, docking: { ...save.clanShipDocking, roomId },
      availableCrewIds: residence.availableClanResidenceCrew(save), crewPostRooms: residence.clanResidenceCrewPostRooms(save),
    });
    assert.ok(result.accepted, result.message);
    save = { ...save, clanShipOperations: result.state,
      ...(result.ancientChronicle ? { prologue: { ...save.prologue, chronicle: result.ancientChronicle } } : {}) };
  }
  // Travel back from the communal vessel to the player's own registered hull.
  for (const action of [{ type: "move-room", roomId: "hangar" }, { type: "return-to-personal" }, { type: "undock" }]) {
    if (action.type === "move-room" && save.clanShipDocking.roomId === "hangar") continue;
    const result = docking.actClanShipDocking(save.clanShipDocking, action,
      { ownerCreatedAt: save.createdAt, personalShipId: SHIP });
    assert.ok(result.accepted, result.message);
    save = { ...save, clanShipDocking: result.state };
  }
  const restored = saves.parseSaveImport(saves.exportSave(save));
  assert.ok(restored.save, restored.failure);
  return okavangoAdmissionV171({ seed: restored.save });
}
