import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

/**
 * Ship contacts met while travelling a space route (space exploration):
 * seeded draw, the pending prompt, the hostile lock on the route, and the
 * resolution that advances the trip and settles clan marks in one result.
 */
const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/spaceTravelBoardingV1';
export * as routes from './app/game/systems/spaceRoutesV159';
export { createShipBoardingV1, shipBoardingClassIdsV1, resolveShipBoardingClassIdV1 } from './app/game/systems/shipBoardingV1';
export { DEFAULT_SHIP_ID } from './app/game/shipCatalogue';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const { routes } = m;

const DATA = m.SPACE_TRAVEL_BOARDING_DATA_V1;
/** Fixed campaign owners: the draw is keyed on the save owner, the trip and the route. */
const OWNERS = Array.from({ length: 400 }, (_, index) => `2026-12-05T10:00:00.${String(index).padStart(3, "0")}Z`);
const FIRST_TRIP = routes.spaceTripIdV159(1);
const ROUTE_IDS = routes.SPACE_ROUTES_V159.map((route) => route.id);
const SHIP = { owned: true, shipId: m.DEFAULT_SHIP_ID, source: "recu-chantier-v89", reason: null, docked: false };
const DOCKED = { owned: false, shipId: null, source: null, reason: "Le vaisseau personnel est amarré au Clan Ship.", docked: true };
const context = (owner, ship = SHIP) => ({ ownerCreatedAt: owner, ship });
const START_MARKS = 100;

/** First fixed owner whose first trip from Oseris on `routeId` meets a contact accepted by `wanted`. */
function ownerWith(routeId, wanted) {
  const route = routes.spaceRouteV159(routeId);
  assert.equal(route.systems[0], routes.PROPOSED_DEFAULT_SYSTEM_V159, `${routeId} must leave the default system`);
  for (const owner of OWNERS) {
    const contact = m.drawSpaceTravelContactV1(owner, FIRST_TRIP, routeId);
    if (contact && wanted(contact, routes.drawSpaceIncidentV159(FIRST_TRIP, routeId))) return { owner, contact };
  }
  throw new Error(`no fixed owner meets the wanted contact on ${routeId}`);
}
const act = (state, action, owner) => {
  const result = routes.actSpaceRoutesV159(state, action, context(owner));
  assert.ok(result.accepted, result.message);
  return result.state;
};
/** Engage the route and travel until the contact is the pending event (answers the incident on the way). */
function travelToContact(owner, routeId) {
  let state = act(null, { kind: "engage", routeId }, owner);
  for (let step = 0; step < 12; step += 1) {
    if (routes.pendingSpaceIncidentV159(state)) { state = act(state, { kind: "choose", option: 0 }, owner); continue; }
    if (m.pendingSpaceTravelContactV1(state, SHIP)) return state;
    state = act(state, { kind: "advance" }, owner);
    assert.ok(state.trip, "the trip ended before its contact");
  }
  throw new Error("contact never became pending");
}
const boarding = (contact, outcome, dishonour = 0) =>
  ({ kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result: { outcome, dishonour } });
const PASSANT = ownerWith("route-oseris-cinder", (contact) => contact.stance === "passant");
const HOSTILE = ownerWith("route-oseris-cinder", (contact) => contact.stance === "hostile");

test("the tuning file is valid and rejects broken copies", () => {
  assert.deepEqual(m.validateSpaceTravelBoardingDataV1(), []);
  const broken = structuredClone(DATA);
  broken.contactChancePercent.sauvage = 140;
  broken.contacts[0].shipClassId = "croiseur-inconnu";
  broken.contacts[1].stance = "ami";
  broken.contacts[2].routeTypes = ["nulle-part"];
  broken.contacts[3].id = broken.contacts[4].id;
  broken.classStakes["rodeur-epine"].captured = -5;
  delete broken.text.outcomes.repelled;
  const errors = m.validateSpaceTravelBoardingDataV1(broken);
  for (const pattern of [/contactChancePercent\.sauvage/, /unknown boarding class/, /stance/, /unknown route type/, /duplicate id/, /stakes/, /outcomes\.repelled/]) {
    assert.ok(errors.some((error) => pattern.test(error)), `${pattern} not reported: ${JSON.stringify(errors)}`);
  }
  assert.ok(m.validateSpaceTravelBoardingDataV1(null).length > 0);
});

test("every contact names a real boarding class and every route type can meet both stances or none by design", () => {
  const classIds = m.shipBoardingClassIdsV1();
  for (const contact of DATA.contacts) {
    assert.ok(classIds.includes(contact.shipClassId), contact.id);
    assert.equal(m.resolveShipBoardingClassIdV1(contact.shipClassId).fallback, false, contact.id);
    assert.ok(DATA.classStakes[contact.shipClassId], contact.id);
  }
  for (const type of Object.keys(routes.SPACE_ROUTE_TYPES_V159)) {
    assert.ok(DATA.contacts.some((contact) => contact.routeTypes.includes(type)), `no contact on ${type} routes`);
  }
  // A clan route is patrolled: nothing boards the hunter there.
  assert.ok(DATA.contacts.filter((contact) => contact.routeTypes.includes("clan")).every((contact) => contact.stance === "passant"));
});

test("the draw is deterministic, stays inside the route and follows the tuned chance", () => {
  for (const routeId of ROUTE_IDS) {
    const route = routes.spaceRouteV159(routeId);
    let met = 0;
    for (const owner of OWNERS) {
      const contact = m.drawSpaceTravelContactV1(owner, FIRST_TRIP, routeId);
      assert.deepEqual(m.drawSpaceTravelContactV1(owner, FIRST_TRIP, routeId), contact);
      if (!contact) continue;
      met += 1;
      const authored = DATA.contacts.find((item) => item.id === contact.contactId);
      assert.ok(authored.routeTypes.includes(route.type), `${contact.contactId} on ${routeId}`);
      assert.ok(Number.isInteger(contact.atLeg) && contact.atLeg >= 1 && contact.atLeg <= route.legs - 1, `${routeId} leg ${contact.atLeg}`);
      assert.equal(contact.direction, contact.stance === "hostile" ? "defence" : "attack");
      assert.equal(contact.tripId, FIRST_TRIP);
      assert.equal(contact.routeId, routeId);
      assert.ok(Number.isInteger(contact.seed) && contact.seed >= 0 && contact.seed <= 0xffffffff);
    }
    const percent = (100 * met) / OWNERS.length;
    const tuned = DATA.contactChancePercent[route.type];
    assert.ok(Math.abs(percent - tuned) <= 9, `${routeId}: ${percent}% met for ${tuned}% tuned`);
  }
  assert.equal(m.drawSpaceTravelContactV1(OWNERS[0], FIRST_TRIP, "route-nulle-part"), null);
  assert.equal(m.drawSpaceTravelContactV1(OWNERS[0], "", ROUTE_IDS[0]), null);
  // Another trip of the same owner is another draw.
  const trips = new Set(Array.from({ length: 40 }, (_, index) =>
    m.drawSpaceTravelContactV1(OWNERS[0], routes.spaceTripIdV159(index + 1), "route-vardos-umbra")?.contactId ?? "none"));
  assert.ok(trips.size > 1);
});

test("the contact is pending only on its leg, after the incident, with a free ship", () => {
  const { owner, contact } = PASSANT;
  let state = act(null, { kind: "engage", routeId: contact.routeId }, owner);
  assert.equal(m.pendingSpaceTravelContactV1(state, SHIP), null, "leg 0 is the departure");
  assert.equal(m.pendingSpaceTravelContactV1(null, SHIP), null);
  state = travelToContact(owner, contact.routeId);
  assert.equal(state.trip.legsDone, contact.atLeg);
  assert.deepEqual(m.pendingSpaceTravelContactV1(state, SHIP), contact);
  assert.equal(m.pendingSpaceTravelContactV1(state, DOCKED), null, "a docked ship meets nothing");
  assert.equal(m.pendingSpaceTravelContactV1({ ...state, ownerCreatedAt: 42 }, SHIP), null);

  // The first trip on the clan route to Kaail meets its route incident on leg 1, the only leg a contact can take there.
  const shared = ownerWith("route-oseris-kaail", (item, incident) => !!incident && incident.atLeg === item.atLeg);
  let both = act(null, { kind: "engage", routeId: shared.contact.routeId }, shared.owner);
  while (!routes.pendingSpaceIncidentV159(both)) both = act(both, { kind: "advance" }, shared.owner);
  assert.equal(both.trip.legsDone, shared.contact.atLeg);
  assert.equal(m.pendingSpaceTravelContactV1(both, SHIP), null, "the route incident is answered first");
  both = act(both, { kind: "choose", option: 0 }, shared.owner);
  assert.deepEqual(m.pendingSpaceTravelContactV1(both, SHIP), shared.contact);
});

test("a hostile contact locks the route; a passing one never does", () => {
  const hostile = travelToContact(HOSTILE.owner, HOSTILE.contact.routeId);
  const blocked = m.spaceTravelAdvanceBlockedV1(hostile, { kind: "advance" }, SHIP);
  assert.match(blocked, /défends ton bord/);
  assert.ok(blocked.includes(HOSTILE.contact.shipName));
  assert.equal(m.spaceTravelAdvanceBlockedV1(hostile, { kind: "choose", option: 0 }, SHIP), null);
  assert.equal(m.spaceTravelAdvanceBlockedV1(hostile, { kind: "advance" }, DOCKED), null);
  const passing = travelToContact(PASSANT.owner, PASSANT.contact.routeId);
  assert.equal(m.spaceTravelAdvanceBlockedV1(passing, { kind: "advance" }, SHIP), null);

  const pass = { kind: "pass", contactId: HOSTILE.contact.contactId, tripId: HOSTILE.contact.tripId };
  const refused = m.resolveSpaceTravelContactV1(hostile, START_MARKS, pass, context(HOSTILE.owner));
  assert.equal(refused.accepted, false);
  assert.equal(refused.clanMarks, START_MARKS);
  assert.deepEqual(refused.state, hostile);
});

test("letting a ship pass advances one leg and changes no mark", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const before = structuredClone(state);
  const result = m.resolveSpaceTravelContactV1(state, START_MARKS,
    { kind: "pass", contactId: contact.contactId, tripId: contact.tripId }, context(owner));
  assert.ok(result.accepted, result.message);
  assert.deepEqual(state, before, "the input state is not mutated");
  assert.equal(result.clanMarksDelta, 0);
  assert.equal(result.clanMarks, START_MARKS);
  assert.ok(result.message.includes(contact.shipName));
  const legsDone = result.state.trip ? result.state.trip.legsDone : contact.atLeg + 1;
  assert.equal(legsDone, contact.atLeg + 1);
  assert.equal(m.pendingSpaceTravelContactV1(result.state, SHIP), null, "a contact is met once");
  const again = m.resolveSpaceTravelContactV1(result.state, START_MARKS,
    { kind: "pass", contactId: contact.contactId, tripId: contact.tripId }, context(owner));
  assert.equal(again.accepted, false);
});

test("an attack boarding settles marks by outcome and always resumes the route", () => {
  const { owner, contact } = PASSANT;
  const stakes = DATA.classStakes[contact.shipClassId];
  const state = travelToContact(owner, contact.routeId);
  const resolve = (outcome, dishonour = 0, marks = START_MARKS) =>
    m.resolveSpaceTravelContactV1(state, marks, boarding(contact, outcome, dishonour), context(owner));

  const captured = resolve("captured");
  assert.ok(captured.accepted, captured.message);
  assert.equal(captured.clanMarksDelta, stakes.captured);
  assert.equal(captured.clanMarks, START_MARKS + stakes.captured);
  assert.match(captured.message, new RegExp(`\\+${stakes.captured} marques`));
  assert.equal(m.pendingSpaceTravelContactV1(captured.state, SHIP), null);

  const stained = resolve("captured", 1);
  assert.equal(stained.clanMarksDelta, Math.max(0, stakes.captured - DATA.dishonourPenaltyPerMark));
  assert.equal(resolve("captured", 99).clanMarksDelta, 0, "dishonour never turns a prize into a loss");

  const withdrawn = resolve("withdrawn", 2);
  assert.ok(withdrawn.accepted);
  assert.equal(withdrawn.clanMarksDelta, 0);
  assert.equal(m.pendingSpaceTravelContactV1(withdrawn.state, SHIP), null, "no second attempt on the same ship");

  const lost = resolve("lost");
  assert.equal(lost.clanMarksDelta, -stakes.attackLost);
  assert.equal(lost.clanMarks, START_MARKS - stakes.attackLost);
  const poor = resolve("lost", 0, 5);
  assert.equal(poor.clanMarks, 0, "marks never go below zero");
  assert.equal(poor.clanMarksDelta, -5);

  for (const bad of [boarding(contact, "repelled"), boarding(contact, "sunk"), boarding(contact, "captured", -1),
    boarding(contact, "captured", 1.5), { ...boarding(contact, "captured"), contactId: "autre" },
    { ...boarding(contact, "captured"), tripId: routes.spaceTripIdV159(9) }, { kind: "boarding" }, null]) {
    const refused = m.resolveSpaceTravelContactV1(state, START_MARKS, bad, context(owner));
    assert.equal(refused.accepted, false, JSON.stringify(bad));
    assert.equal(refused.clanMarks, START_MARKS);
    assert.deepEqual(refused.state, state);
  }
  assert.equal(m.resolveSpaceTravelContactV1(state, Number.NaN, boarding(contact, "captured"), context(owner)).accepted, false);
  assert.equal(m.resolveSpaceTravelContactV1(state, START_MARKS, boarding(contact, "captured"), context(owner, DOCKED)).accepted, false);
});

test("a defence boarding rewards a held ship, costs a plundered one, and frees the route either way", () => {
  const { owner, contact } = HOSTILE;
  const stakes = DATA.classStakes[contact.shipClassId];
  const state = travelToContact(owner, contact.routeId);
  const resolve = (outcome, dishonour = 0) =>
    m.resolveSpaceTravelContactV1(state, START_MARKS, boarding(contact, outcome, dishonour), context(owner));

  const repelled = resolve("repelled");
  assert.ok(repelled.accepted, repelled.message);
  assert.equal(repelled.clanMarksDelta, stakes.repelled);
  assert.equal(m.spaceTravelAdvanceBlockedV1(repelled.state, { kind: "advance" }, SHIP), null);

  const lost = resolve("lost");
  assert.ok(lost.accepted, lost.message);
  assert.equal(lost.clanMarksDelta, -stakes.defenceLost);
  assert.equal(m.spaceTravelAdvanceBlockedV1(lost.state, { kind: "advance" }, SHIP), null, "a lost defence does not strand the trip");

  for (const outcome of ["captured", "withdrawn"]) assert.equal(resolve(outcome).accepted, false, `${outcome} is not a defence outcome`);
});

test("resolved routes stay inside the V159 save contract and the trip still arrives", () => {
  for (const { owner, contact } of [PASSANT, HOSTILE]) {
    const state = travelToContact(owner, contact.routeId);
    const outcome = contact.direction === "attack" ? "captured" : "repelled";
    const resolved = m.resolveSpaceTravelContactV1(state, START_MARKS, boarding(contact, outcome), context(owner));
    const saved = JSON.parse(JSON.stringify(resolved.state));
    const inspected = routes.inspectSpaceRoutesV159(saved, owner);
    assert.equal(inspected.status, "valid");
    assert.deepEqual(inspected.state, resolved.state);
    assert.deepEqual(Object.keys(saved).sort(), Object.keys(JSON.parse(JSON.stringify(state))).sort(), "no new save key");
    let travelling = resolved.state;
    for (let step = 0; step < 12 && travelling.trip; step += 1) {
      travelling = act(travelling, routes.pendingSpaceIncidentV159(travelling) ? { kind: "choose", option: 0 } : { kind: "advance" }, owner);
      assert.equal(m.pendingSpaceTravelContactV1(travelling, SHIP), null);
    }
    assert.equal(travelling.trip, null);
    assert.equal(travelling.currentSystemId, "system-cinder");
  }
});

test("the launch props build a mountable boarding of the right kind for every contact", () => {
  for (const authored of DATA.contacts) {
    const found = OWNERS.flatMap((owner) => ROUTE_IDS.map((routeId) => m.drawSpaceTravelContactV1(owner, FIRST_TRIP, routeId)))
      .find((contact) => contact?.contactId === authored.id);
    assert.ok(found, `${authored.id} is never drawn`);
    const launch = m.spaceTravelBoardingLaunchV1(found);
    assert.deepEqual(launch, { direction: found.direction, shipClassId: authored.shipClassId, seed: found.seed, enemyName: authored.shipName });
    const built = m.createShipBoardingV1(launch);
    assert.deepEqual(built.errors, []);
    assert.equal(built.briefing.direction, authored.stance === "hostile" ? "defence" : "attack");
    assert.equal(built.briefing.classFallback, false);
    assert.equal(built.briefing.shipLabel, authored.shipName);
    const stakes = m.spaceTravelContactStakesV1(found);
    assert.ok(stakes.length >= 2 && stakes.every((line) => /marques/.test(line) && !/[{}]/.test(line)), authored.id);
  }
});

test("the system holds no hidden randomness, clock or franchise name", () => {
  const source = readFileSync(new URL("../app/game/systems/spaceTravelBoardingV1.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /Math\.random|Date\.now|new Date|performance\.now/);
  const data = readFileSync(new URL("../app/game/data/spaceTravelBoardingV1.json", import.meta.url), "utf8");
  assert.doesNotMatch(data, /weyland|yutani|xénomorphe|xenomorph|nostromo|sulaco|predator|engineer/i);
});


test("V9 sabotage evacuation is saved in the V159 route journal, never rewarded as capturing a destroyed hull", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const escape = { approach: "furtif", fate: "destroyed", secondsLeft: 26.5, alarmCount: 2 };
  const action = {
    ...boarding(contact, "captured"),
    result: { outcome: "captured", dishonour: 0, aftermathV9: escape },
  };
  const before = structuredClone(state);
  const result = m.resolveSpaceTravelContactV1(state, START_MARKS, action, context(owner));
  assert.equal(result.accepted, true, result.message);
  assert.equal(result.clanMarksDelta, 0, "a detonated hull is not a captured vessel");
  assert.equal(result.clanMarks, START_MARKS);
  assert.match(result.message, /Réacteur saboté/);
  assert.deepEqual(state, before);
  assert.deepEqual(result.state.boardingClosuresV9, [{
    tripId: contact.tripId, contactId: contact.contactId,
    shipClassId: contact.shipClassId, aftermath: escape,
  }]);
  assert.equal(routes.inspectSpaceRoutesV159(structuredClone(result.state), owner).status, "valid");
  assert.equal(m.resolveSpaceTravelContactV1(result.state, START_MARKS, action, context(owner)).accepted,
    false, "same contact cannot be claimed twice");
});

test("V9 intact and failed escape create distinct valid closures and accurate route stakes", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const intact = m.resolveSpaceTravelContactV1(state, START_MARKS, {
    ...boarding(contact, "captured"),
    result: { outcome: "captured", dishonour: 0,
      aftermathV9: { approach: "assaut", fate: "intact", secondsLeft: null, alarmCount: 0 } },
  }, context(owner));
  assert.equal(intact.accepted, true, intact.message);
  assert.equal(intact.clanMarksDelta, DATA.classStakes[contact.shipClassId].captured);
  assert.equal(intact.state.boardingClosuresV9[0].aftermath.fate, "intact");
  const failed = m.resolveSpaceTravelContactV1(state, START_MARKS, {
    ...boarding(contact, "lost"),
    result: { outcome: "lost", dishonour: 0,
      aftermathV9: { approach: "furtif", fate: "lost-in-blast", secondsLeft: 0, alarmCount: 1 } },
  }, context(owner));
  assert.equal(failed.accepted, true, failed.message);
  assert.equal(failed.clanMarksDelta, -DATA.classStakes[contact.shipClassId].attackLost);
  assert.equal(failed.state.boardingClosuresV9[0].aftermath.fate, "lost-in-blast");
});

test("route settlement refuses forged V9 fate, invalid counters and defence sabotage", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const invalid = [
    { approach: "furtif", fate: "destroyed", secondsLeft: null, alarmCount: 0 },
    { approach: "assaut", fate: "destroyed", secondsLeft: -2, alarmCount: 0 },
    { approach: "lore", fate: "destroyed", secondsLeft: 10, alarmCount: 0 },
    { approach: "furtif", fate: "intact", secondsLeft: 10, alarmCount: 0 },
    { approach: "furtif", fate: "lost-in-blast", secondsLeft: 4, alarmCount: 0 },
    { approach: "furtif", fate: "destroyed", secondsLeft: 30, alarmCount: -1 },
    { approach: "furtif", fate: "destroyed", secondsLeft: 30, alarmCount: 0, grantShip: true },
  ];
  for (const aftermathV9 of invalid) {
    const attempted = m.resolveSpaceTravelContactV1(state, START_MARKS, {
      ...boarding(contact, "captured"),
      result: { outcome: "captured", dishonour: 0, aftermathV9 },
    }, context(owner));
    assert.equal(attempted.accepted, false, JSON.stringify(aftermathV9));
    assert.equal(attempted.clanMarksDelta, 0);
  }
  const { owner: ownerHostile, contact: hostile } = HOSTILE;
  const hostileState = travelToContact(ownerHostile, hostile.routeId);
  const falseDefence = m.resolveSpaceTravelContactV1(hostileState, START_MARKS, {
    ...boarding(hostile, "repelled"),
    result: { outcome: "repelled", dishonour: 0,
      aftermathV9: { approach: "assaut", fate: "destroyed", secondsLeft: 32, alarmCount: 0 } },
  }, context(ownerHostile));
  assert.equal(falseDefence.accepted, false);
});

test("V159 refuses forged saved boarding closure entries while remaining compatible with legacy saves", () => {
  const { owner, contact } = PASSANT;
  const before = travelToContact(owner, contact.routeId);
  const after = m.resolveSpaceTravelContactV1(before, START_MARKS, {
    ...boarding(contact, "captured"),
    result: { outcome: "captured", dishonour: 0,
      aftermathV9: { approach: "assaut", fate: "destroyed", secondsLeft: 12, alarmCount: 3 } },
  }, context(owner)).state;
  const legacy = structuredClone(after);
  delete legacy.boardingClosuresV9;
  assert.equal(routes.inspectSpaceRoutesV159(legacy, owner).status, "valid");
  const fake = structuredClone(after);
  fake.boardingClosuresV9[0].tripId = "voyage-v159-9999";
  assert.equal(routes.inspectSpaceRoutesV159(fake, owner).status, "invalid-save");
  const extra = structuredClone(after);
  extra.boardingClosuresV9[0].aftermath.trophyCredit = 100;
  assert.equal(routes.inspectSpaceRoutesV159(extra, owner).status, "invalid-save");
  const duplicated = structuredClone(after);
  duplicated.boardingClosuresV9.push(structuredClone(duplicated.boardingClosuresV9[0]));
  assert.equal(routes.inspectSpaceRoutesV159(duplicated, owner).status, "invalid-save");
});


test("V10 return-to-own-ship fate is archived as an intact hull after a real non-destructive withdrawal", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const outcome = { approach: "furtif", fate: "intact", secondsLeft: null, alarmCount: 2 };
  const action = {
    ...boarding(contact, "captured"),
    result: { outcome: "captured", dishonour: 0, aftermathV9: outcome },
  };
  const result = m.resolveSpaceTravelContactV1(state, START_MARKS, action, context(owner));
  assert.equal(result.accepted, true, result.message);
  assert.equal(result.state.boardingClosuresV9[0].aftermath.fate, "intact");
  assert.equal(result.state.boardingClosuresV9[0].aftermath.alarmCount, 2);
  assert.match(result.message, /Retour au vaisseau personnel/);
  assert.equal(result.clanMarksDelta, DATA.classStakes[contact.shipClassId].captured);
  assert.equal(routes.inspectSpaceRoutesV159(result.state, owner).status, "valid");
  assert.equal(m.resolveSpaceTravelContactV1(result.state, START_MARKS, action, context(owner)).accepted,
    false, "a contact cannot be claimed twice after a successful retreat");
});

test("V10 failed non-destructive return is a real lost encounter, never an explosion nor capture bounty", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const fate = { approach: "assaut", fate: "lost-on-retreat", secondsLeft: null, alarmCount: 3 };
  const action = { ...boarding(contact, "lost"),
    result: { outcome: "lost", dishonour: 0, aftermathV9: fate } };
  const lost = m.resolveSpaceTravelContactV1(state, START_MARKS, action, context(owner));
  assert.equal(lost.accepted, true, lost.message);
  assert.equal(lost.state.boardingClosuresV9[0].aftermath.fate, "lost-on-retreat");
  assert.equal(lost.clanMarksDelta, -DATA.classStakes[contact.shipClassId].attackLost);
  assert.match(lost.message, /Retour à la navette échoué/);
  assert.doesNotMatch(lost.message, /Surcharge déclenchée/);
  assert.equal(routes.inspectSpaceRoutesV159(lost.state, owner).status, "valid");

  for (const invalid of [
    { ...boarding(contact, "captured"),
      result: { outcome: "captured", dishonour: 0, aftermathV9: fate } },
    { ...boarding(contact, "lost"),
      result: { outcome: "lost", dishonour: 0, aftermathV9: { ...fate, secondsLeft: 0 } } },
    { ...boarding(contact, "lost"),
      result: { outcome: "lost", dishonour: 0, aftermathV9: { ...fate, reward: "ship" } } },
  ]) {
    const rejected = m.resolveSpaceTravelContactV1(state, START_MARKS, invalid, context(owner));
    assert.equal(rejected.accepted, false, JSON.stringify(invalid));
    assert.equal(rejected.clanMarksDelta, 0);
  }
  const { owner: ownerHostile, contact: hostile } = HOSTILE;
  const defenceState = travelToContact(ownerHostile, hostile.routeId);
  const falseDefence = m.resolveSpaceTravelContactV1(defenceState, START_MARKS,
    { ...boarding(hostile, "lost"),
      result: { outcome: "lost", dishonour: 0, aftermathV9: fate } },
    context(ownerHostile));
  assert.equal(falseDefence.accepted, false,
    "a ship defence can never fabricate a separate enemy-boarded evacuation");
});


test("V2 departure outcomes are distinct from capturing the hull and persist through route settlement", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const stake = DATA.classStakes[contact.shipClassId].captured;
  const resolve = (result) => m.resolveSpaceTravelContactV1(state, START_MARKS,
    { kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result }, context(owner));
  const destroyed = resolve({ outcome: "destroyed", shipFate: "destroyed", approach: "stealth", dishonour: 0, escapeSeconds: 50, escapeIntegrity: 80, sabotageMethod: "charges", returnedToAirlock: true });
  const spared = resolve({ outcome: "extracted", shipFate: "spared", approach: "assault", dishonour: 0, returnedToAirlock: true });
  assert.equal(destroyed.accepted, true, destroyed.message);
  assert.equal(spared.accepted, true, spared.message);
  assert.equal(destroyed.clanMarksDelta, Math.round(stake * 0.8));
  assert.equal(spared.clanMarksDelta, Math.round(stake * 0.5));
  assert.match(destroyed.message, /détruit/);
  assert.match(spared.message, /sans détruire/);
  assert.deepEqual(Object.keys(destroyed.state).sort(), Object.keys(spared.state).sort());
  assert.equal(resolve({ outcome: "destroyed", shipFate: "spared", dishonour: 0 }).accepted, false);
  assert.equal(resolve({ outcome: "extracted", shipFate: "prize", dishonour: 0 }).accepted, false);
  assert.equal(resolve({ outcome: "captured", shipFate: "spared", dishonour: 0 }).accepted, false);
  assert.equal(resolve({ outcome: "extracted", shipFate: "spared", dishonour: 0 }).accepted, false,
    "a claimed quiet departure without airlock arrival is rejected");
  assert.equal(resolve({ outcome: "destroyed", shipFate: "destroyed", returnedToAirlock: true, dishonour: 0 }).accepted, false,
    "a claimed explosion without real sabotage data is rejected");
});

test("a genuine withdrawn boarding advances only one travel leg with zero capture marks", () => {
  const { owner, contact } = PASSANT;
  const state = travelToContact(owner, contact.routeId);
  const resolution = m.resolveSpaceTravelContactV1(state, START_MARKS, boarding(contact, "withdrawn"), context(owner));
  assert.equal(resolution.accepted, true);
  assert.equal(resolution.clanMarksDelta, 0);
  assert.equal(resolution.clanMarks, START_MARKS);
  const legsDone = resolution.state.trip?.legsDone ?? contact.atLeg + 1;
  assert.equal(legsDone, contact.atLeg + 1);
});
