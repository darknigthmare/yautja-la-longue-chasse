import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

/**
 * Route incidents settled at the helm (space routes V159): which incidents
 * offer the piloted battle, the seeded launch, the mapping of the battle (and
 * of a chained boarding) onto the incident's two sourced choices, and the
 * resolution that records that choice without any save-format change.
 */
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/spaceRouteIncidentBattleV1';
export * as routes from './app/game/systems/spaceRoutesV159';
export { createSpaceBattleStateV1, SPACE_BATTLE_CONFIG_V1 } from './app/game/systems/clanShipSpaceBattleV1';
export { spaceBattleBoardingToShipBoardingV1, createShipBoardingV1 } from './app/game/systems/shipBoardingV1';
export { DEFAULT_SHIP_ID } from './app/game/shipCatalogue';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const { routes } = m;

const DATA = m.SPACE_ROUTE_INCIDENT_BATTLE_DATA_V1;
const OWNER = "2026-12-05T10:00:00.000Z";
const OTHER_OWNER = "2026-12-05T10:00:00.001Z";
const SHIP = { owned: true, shipId: m.DEFAULT_SHIP_ID, source: "recu-chantier-v89", reason: null, docked: false };
const DOCKED = { owned: false, shipId: null, source: null, reason: "Le vaisseau personnel est amarré au Clan Ship.", docked: true };
const context = (owner = OWNER, ship = SHIP) => ({ ownerCreatedAt: owner, ship });
const OUTCOMES = ["victory", "retreat", "defeat"];
const COMBAT_IDS = Object.keys(DATA.incidents);
const HONOUR_LIMIT = m.SPACE_BATTLE_CONFIG_V1.honour.victoryRefusedAtMarks;
const SEARCHED_TRIPS = 400;

/** A valid saved trip stopped on the leg where `incidentId` waits for its answer. */
function stateAtIncident(incidentId, owner = OWNER) {
  for (let sequence = 1; sequence <= SEARCHED_TRIPS; sequence += 1) {
    const tripId = routes.spaceTripIdV159(sequence);
    for (const route of routes.SPACE_ROUTES_V159) {
      const drawn = routes.drawSpaceIncidentV159(tripId, route.id);
      if (drawn?.incidentId !== incidentId) continue;
      const [fromSystemId, toSystemId] = route.systems;
      const raw = {
        version: 1, ownerCreatedAt: owner, tripSequence: sequence,
        location: { kind: "route", routeId: route.id, fromSystemId, toSystemId }, currentSystemId: fromSystemId,
        trip: { tripId, routeId: route.id, fromSystemId, toSystemId, manifest: { shipId: m.DEFAULT_SHIP_ID },
          legsTotal: route.legs, legsDone: drawn.atLeg, incident: { ...drawn, option: null } },
        incidentLog: [], arrivals: [],
      };
      const inspected = routes.inspectSpaceRoutesV159(raw, owner);
      assert.equal(inspected.status, "valid");
      return inspected.state;
    }
  }
  throw new Error(`no searched trip meets ${incidentId}`);
}
const battle = (outcome, dishonour = 0) => ({ outcome, dishonour, hullLeft: 50 });
const attackBattle = (dishonour = 0) => ({ outcome: "boarding-attack", targetShipClassId: "fregate-braise", seed: 7, dishonour, hullLeft: 60 });
const defenceBattle = (dishonour = 0) => ({ outcome: "boarding-defence", attackerShipClassId: "fregate-braise", seed: 7, dishonour, hullLeft: 20 });
const boarding = (outcome, dishonour = 0) => ({ outcome, dishonour });
const resolution = (pilot, report) => ({ incidentId: pilot.incidentId, tripId: pilot.tripId, report });

test("the tuning file is valid and names only real incidents, hulls and choices", () => {
  assert.deepEqual(m.validateSpaceRouteIncidentBattleDataV1(), []);
  assert.ok(COMBAT_IDS.length > 0);
  const hulls = m.SPACE_BATTLE_CONFIG_V1.enemyClasses.map((cls) => cls.id);
  for (const id of COMBAT_IDS) {
    assert.ok(routes.spaceIncidentV159(id), id);
    assert.ok(hulls.includes(DATA.incidents[id].enemyClassId), id);
    for (const outcome of OUTCOMES) assert.ok([0, 1].includes(DATA.incidents[id].outcomes[outcome]), `${id} ${outcome}`);
  }
  for (const id of Object.keys(DATA.leftAlone)) {
    assert.ok(routes.spaceIncidentV159(id), id);
    assert.equal(COMBAT_IDS.includes(id), false, `${id} cannot be both mapped and left alone`);
  }
});

test("the validator reports a broken file instead of accepting it", () => {
  const broken = structuredClone(DATA);
  const [first] = COMBAT_IDS;
  broken.incidents[first].enemyClassId = "coque-inconnue";
  broken.incidents[first].outcomes.victory = 2;
  broken.incidents["SPACE-E99"] = structuredClone(DATA.incidents[first]);
  broken.text.pilot = " ";
  const errors = m.validateSpaceRouteIncidentBattleDataV1(broken);
  assert.ok(errors.some((line) => /coque-inconnue/.test(line)));
  assert.ok(errors.some((line) => /victory/.test(line)));
  assert.ok(errors.some((line) => /SPACE-E99/.test(line)));
  assert.ok(errors.some((line) => /text\.pilot/.test(line)));
  assert.ok(m.validateSpaceRouteIncidentBattleDataV1(null).length > 0);
});

test("a victory never records a slower choice than a defeat", () => {
  for (const id of COMBAT_IDS) {
    const delays = routes.PROPOSED_INCIDENT_PROFILE_V159[id].delayLegs;
    const { victory, retreat, defeat } = DATA.incidents[id].outcomes;
    assert.ok(delays[victory] <= delays[retreat] && delays[retreat] <= delays[defeat], id);
  }
});

test("only the listed combat incidents offer the piloted battle", () => {
  for (const incident of routes.SPACE_INCIDENTS_V159) {
    const profile = m.spaceRouteIncidentBattleProfileV1(incident.id);
    assert.equal(profile !== null, COMBAT_IDS.includes(incident.id), incident.id);
  }
  // A non-combat incident waiting for its answer has no pilot option.
  const calm = routes.SPACE_INCIDENTS_V159.find((incident) => !COMBAT_IDS.includes(incident.id) && !DATA.leftAlone[incident.id]);
  const state = stateAtIncident(calm.id);
  assert.equal(routes.pendingSpaceIncidentV159(state).id, calm.id);
  assert.equal(m.pendingSpaceRouteIncidentPilotV1(state, SHIP), null);
});

test("a pending combat incident yields a seeded launch with the hull named by the data", () => {
  for (const id of COMBAT_IDS) {
    const state = stateAtIncident(id);
    const pilot = m.pendingSpaceRouteIncidentPilotV1(state, SHIP);
    assert.ok(pilot, id);
    assert.equal(pilot.incidentId, id);
    assert.equal(pilot.tripId, state.trip.tripId);
    assert.equal(pilot.routeId, state.trip.routeId);
    assert.equal(pilot.atLeg, state.trip.legsDone);
    assert.equal(pilot.enemyClassId, DATA.incidents[id].enemyClassId);
    assert.equal(pilot.enemyName, DATA.incidents[id].enemyName);
    assert.deepEqual(pilot.options, DATA.incidents[id].outcomes);
    assert.ok(Number.isInteger(pilot.seed) && pilot.seed >= 0 && pilot.seed <= 0xffffffff);
    // The battle draws its hull from the seed alone: the launch seed must produce the wanted hull.
    assert.equal(m.createSpaceBattleStateV1(pilot.seed).enemy.classId, pilot.enemyClassId);
    assert.match(pilot.encounterId, new RegExp(`${id}.*${state.trip.tripId}`));
    // Same save, same launch; another campaign owner, another seed.
    assert.deepEqual(m.pendingSpaceRouteIncidentPilotV1(structuredClone(state), SHIP), pilot);
    const elsewhere = m.pendingSpaceRouteIncidentPilotV1(stateAtIncident(id, OTHER_OWNER), SHIP);
    assert.equal(m.createSpaceBattleStateV1(elsewhere.seed).enemy.classId, pilot.enemyClassId);
    assert.notEqual(elsewhere.seed, pilot.seed);
  }
});

test("nothing is offered without a pending incident, a readable save or a free ship", () => {
  const [id] = COMBAT_IDS;
  const state = stateAtIncident(id);
  assert.equal(m.pendingSpaceRouteIncidentPilotV1(null, SHIP), null);
  assert.equal(m.pendingSpaceRouteIncidentPilotV1({ ...state, version: 2 }, SHIP), null);
  assert.equal(m.pendingSpaceRouteIncidentPilotV1(state, DOCKED), null);
  const before = structuredClone(state);
  before.trip.legsDone = 0;
  assert.equal(m.pendingSpaceRouteIncidentPilotV1(before, SHIP), null, "the incident is not reached yet");
  const answered = routes.actSpaceRoutesV159(state, { kind: "choose", option: 0 }, context()).state;
  assert.equal(m.pendingSpaceRouteIncidentPilotV1(answered, SHIP), null, "the incident is already answered");
});

test("the seed search is deterministic and falls back to its base seed", () => {
  const key = "cle-de-test";
  for (const cls of m.SPACE_BATTLE_CONFIG_V1.enemyClasses) {
    const seed = m.spaceRouteIncidentBattleSeedV1(key, cls.id);
    assert.equal(seed, m.spaceRouteIncidentBattleSeedV1(key, cls.id));
    assert.equal(m.createSpaceBattleStateV1(seed).enemy.classId, cls.id);
  }
  assert.equal(m.spaceRouteIncidentBattleSeedV1(key, "coque-inconnue"), routes.spaceRouteHashV159(key));
});

test("a plain battle result becomes a report; a refused victory is a retreat", () => {
  for (const outcome of OUTCOMES) {
    assert.deepEqual(m.spaceRouteIncidentBattleReportV1(battle(outcome, 1)), { outcome, dishonour: 1, via: "battle" });
  }
  assert.deepEqual(m.spaceRouteIncidentBattleReportV1(battle("victory", HONOUR_LIMIT)),
    { outcome: "retreat", dishonour: HONOUR_LIMIT, via: "battle" });
  for (const bad of [null, undefined, {}, battle("draw"), battle("victory", -1), battle("victory", 1.5)]) {
    assert.equal(m.spaceRouteIncidentBattleReportV1(bad), null);
  }
});

test("native returns settle an incident once the ship fate and physical evacuation agree", () => {
  const spared = { ...boarding("extracted"), returnedToAirlock: true, shipFate: "spared" };
  const wreck = { ...boarding("destroyed"), returnedToAirlock: true, shipFate: "destroyed",
    sabotageMethod: "charges", escapeSeconds: 21, escapeIntegrity: 1 };
  const report = m.spaceRouteIncidentBattleReportV1;
  for (const result of [spared, wreck, { ...wreck, sabotageMethod: "delayed" }, { ...wreck, sabotageMethod: "overload" }]) {
    assert.deepEqual(report(attackBattle(), result), { outcome: "victory", dishonour: 0, via: "boarding-attack" });
    assert.equal(report(attackBattle(HONOUR_LIMIT), result).outcome, "retreat");
    assert.equal(report(defenceBattle(), result), null);
    assert.equal(report(attackBattle(), { ...result, returnedToAirlock: false }), null);
    assert.equal(report(attackBattle(), { ...result, shipFate: "prize" }), null);
    assert.equal(report(attackBattle(), { ...result, aftermathV9: { fate: "intact" } }), null);
  }
  for (const patch of [{ sabotageMethod: "none" }, { sabotageMethod: ["charges"] }, { escapeSeconds: -1 },
    { escapeSeconds: .5 }, { escapeIntegrity: 0 }, { escapeIntegrity: 101 }, { reactorDisarmedV5: true }]) {
    assert.equal(report(attackBattle(), { ...wreck, ...patch }), null);
  }
  assert.equal(report(attackBattle(), { ...spared, outcome: "captured" }), null);
  assert.equal(report(attackBattle(1), { ...spared, dishonour: Number.MAX_SAFE_INTEGER }), null);
});

test("a chained boarding maps onto the same three outcomes", () => {
  const cases = [
    [attackBattle(), boarding("captured"), { outcome: "victory", dishonour: 0, via: "boarding-attack" }],
    [attackBattle(1), boarding("withdrawn", 1), { outcome: "retreat", dishonour: 2, via: "boarding-attack" }],
    [attackBattle(), boarding("lost"), { outcome: "defeat", dishonour: 0, via: "boarding-attack" }],
    [defenceBattle(), boarding("repelled"), { outcome: "victory", dishonour: 0, via: "boarding-defence" }],
    [defenceBattle(), boarding("lost", 1), { outcome: "defeat", dishonour: 1, via: "boarding-defence" }],
    // Casting off from the boarding briefing (attack only) is a retreat.
    [attackBattle(1), null, { outcome: "retreat", dishonour: 1, via: "boarding-attack" }],
    // Dishonour of the battle and of the boarding add up: past the clan's limit a win is not recognised.
    [attackBattle(HONOUR_LIMIT - 1), boarding("captured", 1), { outcome: "retreat", dishonour: HONOUR_LIMIT, via: "boarding-attack" }],
  ];
  for (const [fight, result, expected] of cases) assert.deepEqual(m.spaceRouteIncidentBattleReportV1(fight, result), expected);
  // A boarded ship cannot leave without a fought boarding; outcomes of the other direction are refused.
  assert.equal(m.spaceRouteIncidentBattleReportV1(defenceBattle(), null), null);
  assert.equal(m.spaceRouteIncidentBattleReportV1(defenceBattle(), boarding("captured")), null);
  assert.equal(m.spaceRouteIncidentBattleReportV1(defenceBattle(), boarding("withdrawn")), null);
  assert.equal(m.spaceRouteIncidentBattleReportV1(attackBattle(), boarding("repelled")), null);
  assert.equal(m.spaceRouteIncidentBattleReportV1(attackBattle(), boarding("captured", -1)), null);
  // The boarding launched from a battle result uses the existing hand-off and builds a level.
  const launch = m.spaceBattleBoardingToShipBoardingV1(attackBattle());
  assert.deepEqual(m.createShipBoardingV1(launch).errors, []);
});

test("every outcome records exactly what the matching button records", () => {
  for (const id of COMBAT_IDS) {
    const state = stateAtIncident(id);
    const pilot = m.pendingSpaceRouteIncidentPilotV1(state, SHIP);
    for (const outcome of OUTCOMES) {
      const option = DATA.incidents[id].outcomes[outcome];
      assert.equal(m.spaceRouteIncidentBattleOptionV1(id, outcome), option);
      const frozen = JSON.stringify(state);
      const settled = m.resolveSpaceRouteIncidentBattleV1(state, resolution(pilot, { outcome, dishonour: 0, via: "battle" }), context());
      assert.equal(JSON.stringify(state), frozen, "the input state is not mutated");
      assert.ok(settled.accepted, settled.message);
      assert.equal(settled.option, option);
      const button = routes.actSpaceRoutesV159(state, { kind: "choose", option }, context());
      assert.deepEqual(settled.state, button.state, `${id} ${outcome}: same save as the button`);
      assert.equal(routes.inspectSpaceRoutesV159(settled.state, OWNER).status, "valid");
      assert.equal(settled.delayLegs, routes.PROPOSED_INCIDENT_PROFILE_V159[id].delayLegs[option]);
      assert.ok(settled.message.includes(pilot.enemyName) && settled.message.includes(button.message), settled.message);
      assert.doesNotMatch(settled.message, /[{}]/);
      // Answered once: neither a second report nor a button can answer again.
      assert.equal(m.resolveSpaceRouteIncidentBattleV1(settled.state, resolution(pilot, { outcome, dishonour: 0, via: "battle" }), context()).accepted, false);
      assert.equal(routes.actSpaceRoutesV159(settled.state, { kind: "choose", option: 0 }, context()).accepted, false);
    }
  }
  assert.equal(m.spaceRouteIncidentBattleOptionV1("SPACE-E01", "victory"), null);
  assert.equal(m.spaceRouteIncidentBattleOptionV1(COMBAT_IDS[0], "draw"), null);
});

test("a report that does not match the pending incident changes nothing", () => {
  const [id, otherId = id] = COMBAT_IDS;
  const state = stateAtIncident(id);
  const pilot = m.pendingSpaceRouteIncidentPilotV1(state, SHIP);
  const good = { outcome: "victory", dishonour: 0, via: "battle" };
  const refused = [
    [state, { ...resolution(pilot, good), tripId: routes.spaceTripIdV159(SEARCHED_TRIPS + 1) }, context()],
    [state, { ...resolution(pilot, good), incidentId: otherId === id ? "SPACE-E01" : otherId }, context()],
    [state, resolution(pilot, { ...good, outcome: "draw" }), context()],
    [state, resolution(pilot, { ...good, dishonour: -1 }), context()],
    [state, resolution(pilot, { ...good, via: "telepathie" }), context()],
    [state, resolution(pilot, null), context()],
    [state, null, context()],
    [state, resolution(pilot, good), context(OWNER, DOCKED)],
    [state, resolution(pilot, good), context(OTHER_OWNER)],
    [null, resolution(pilot, good), context()],
  ];
  for (const [raw, answer, ctx] of refused) {
    const result = m.resolveSpaceRouteIncidentBattleV1(raw, answer, ctx);
    assert.equal(result.accepted, false);
    assert.equal(result.option, null);
    assert.ok(result.message.length > 0);
  }
  // A non-combat incident refuses any battle report.
  const calm = routes.SPACE_INCIDENTS_V159.find((incident) => !COMBAT_IDS.includes(incident.id));
  const calmState = stateAtIncident(calm.id);
  assert.equal(m.resolveSpaceRouteIncidentBattleV1(calmState,
    { incidentId: calm.id, tripId: calmState.trip.tripId, report: good }, context()).accepted, false);
});

test("an unsaved battle report holds the two buttons until it is recorded", () => {
  const [id] = COMBAT_IDS;
  const state = stateAtIncident(id);
  const pilot = m.pendingSpaceRouteIncidentPilotV1(state, SHIP);
  const choose = { kind: "choose", option: 0 };
  assert.equal(m.spaceRouteIncidentChooseBlockedV1(state, choose, null, SHIP), null);
  assert.equal(m.spaceRouteIncidentChooseBlockedV1(state, choose, pilot, SHIP), DATA.text.chooseBlocked);
  assert.equal(m.spaceRouteIncidentChooseBlockedV1(state, { kind: "advance" }, pilot, SHIP), null);
  assert.equal(m.spaceRouteIncidentChooseBlockedV1(state, choose, { ...pilot, tripId: "voyage-v159-9999" }, SHIP), null,
    "a report of another trip holds nothing");
});

test("the prompt texts show where each outcome leads, in French, with no placeholder left", () => {
  for (const id of COMBAT_IDS) {
    const pilot = m.pendingSpaceRouteIncidentPilotV1(stateAtIncident(id), SHIP);
    const view = m.spaceRouteIncidentPilotViewV1(pilot);
    const incident = routes.spaceIncidentV159(id);
    assert.equal(view.pilot, "Piloter soi-même");
    assert.equal(view.hint, DATA.incidents[id].hint);
    assert.equal(view.lines.length, OUTCOMES.length);
    OUTCOMES.forEach((outcome, index) => {
      const option = DATA.incidents[id].outcomes[outcome];
      assert.ok(view.lines[index].startsWith(DATA.text.results[outcome]), view.lines[index]);
      assert.ok(view.lines[index].includes(`« ${incident.choices[option]} »`), view.lines[index]);
      assert.equal(/\+1 étape/.test(view.lines[index]), routes.PROPOSED_INCIDENT_PROFILE_V159[id].delayLegs[option] === 1, view.lines[index]);
    });
    for (const text of [view.summary, view.settle, view.unsettled, view.loading, ...view.lines]) {
      assert.ok(text.trim().length > 0);
      assert.doesNotMatch(text, /[{}]/);
    }
  }
});

test("the system holds no hidden randomness, clock or franchise name", () => {
  const source = readFileSync(new URL("../app/game/systems/spaceRouteIncidentBattleV1.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /Math\.random|Date\.now|new Date|performance\.now/);
  const data = readFileSync(new URL("../app/game/data/spaceRouteIncidentBattleV1.json", import.meta.url), "utf8");
  assert.doesNotMatch(data, /weyland|yutani|xénomorphe|xenomorph|nostromo|sulaco|predator|engineer/i);
});
