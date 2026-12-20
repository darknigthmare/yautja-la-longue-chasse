// Native campaign callbacks run against the real reducers and an in-memory disk.
// Only the starting fixtures are prepared. Orders and reloads go through the client.
import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { nativeLifeCallbackV5 } from "./helpers/game-client-life-v5.mjs";
import {
  chronologyCampaignApiV8, chronologyCampaignSessionV8, chronologyActV8,
  chronologyNextRouteV8, chronologySailV8, chronologyCampaignInitialV8,
} from "./helpers/chronology-campaign-v8.mjs";
import { createEarnedRescueCampaignR1E, createSpaceRescueCampaignFixtureR1E } from "./helpers/space-rescue-intervention-fixture-r1ef.mjs";

import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { createRescuePlayerJourneyR1EE } from "./helpers/space-rescue-player-campaign-r1ee.mjs";

const qa = homeworldSceneSsrV78();
const api = chronologyCampaignApiV8(qa);
const resume = session => chronologyCampaignSessionV8(api, null, { storage: session.storage, resume: true });
const sortie = command => ({ kind: "rescue-sortie", command });

function denied(session, action, pattern) {
  const bytes = session.bytes(), before = structuredClone(session.save), count = session.primaryWrites().length;
  const result = session.act(action);
  assert.equal(result.accepted, false, action.kind);
  assert.equal(result.changed, false);
  assert.match(result.message, pattern);
  assert.equal(session.bytes(), bytes);
  assert.equal(session.primaryWrites().length, count);
  assert.deepEqual(session.save, before);
}

test("SYS02-R1-QA-002 · le même trajet est refusé à quai puis parcouru après désamarrage", () => {
  const p = chronologyCampaignSessionV8(api, chronologyCampaignInitialV8(qa, api));
  const { actClanShipDocking, createClanShipDockingState } = qa.load("app/game/systems/clanShipDocking.ts");
  const order = chronologyNextRouteV8(p), ship = api.spacePersonalShipV159(p.save);
  const start = p.save.spaceRoutesV159.currentSystemId;
  const screens = [];
  Object.assign(p.scope, { screen: "deck", setMapReturnScreen() {}, go: name => screens.push(name) });
  const open = nativeLifeCallbackV5("openMap", p.scope);
  for (const type of ["approach", "dock", "board", "return-to-personal", "undock"]) {
    const current = p.save.clanShipDocking ?? createClanShipDockingState(p.save.createdAt, ship.shipId);
    const r = actClanShipDocking(current, { type }, { ownerCreatedAt: p.save.createdAt, personalShipId: ship.shipId });
    assert.ok(r.accepted, r.message);
    assert.ok(p.scope.persistSocialProgress({ clanShipDocking: r.state }));
    open("deck");
    if (type === "undock") break;
    assert.deepEqual(screens, []);
    denied(p, order, /amarr/i);
  }
  assert.deepEqual(screens, ["map"]);
  const flight = resume(p);
  assert.equal(api.spacePersonalShipV159(flight.save).instanceId, ship.instanceId);
  chronologyActV8(flight, order);
  chronologySailV8(flight);
  const end = resume(flight).save.spaceRoutesV159;
  assert.notEqual(end.currentSystemId, start);
  assert.equal(end.arrivals.length, 1);
});

test("SYS02-R1-QA-063 · le cotre et ses 180 marques sont engagés ensemble après reprise", () => {
  const base = createEarnedRescueCampaignR1E(qa);
  const ship = api.spacePersonalShipV159(base), ownerCreatedAt = base.createdAt;
  const routeId = "route-oseris-nivalis";
  const r = api.actSpaceRoutesV159(base.spaceRoutesV159 ?? null, { kind: "engage", routeId }, { ownerCreatedAt, ship });
  assert.ok(r.accepted, r.message);
  const { recordSpaceRouteBattleHullR1C } = qa.load("app/game/systems/spaceRouteHullR1C.ts");
  const { rescueHomingTargetR1E } = qa.load("app/game/systems/spaceRescueHomingR1E.ts");
  const origin = { ownerCreatedAt, routeId, tripId: r.state.trip.tripId, hullInstanceId: ship.instanceId, atLeg: 0 };
  // Battle damage is a starting condition, not a battle played by this test.
  r.state.hullConditionsR1C = recordSpaceRouteBattleHullR1C(undefined, { ...origin, shipId: ship.shipId, incidentId: "SPACE-E33", hullLeft: 0 });
  const p = chronologyCampaignSessionV8(api, { ...base, spaceRoutesV159: r.state });
  chronologyActV8(p, { kind: "send-distress" });
  const target = rescueHomingTargetR1E(origin);
  const radio = (command, fields = {}) => chronologyActV8(p, { kind: "rescue-homing", command, ...fields });
  for (let n = 0; n < Math.abs(target.bearing); n++) radio("turn", { direction: Math.sign(target.bearing) });
  for (let n = 0; n < target.band; n++) radio("band", { direction: 1 });
  for (const command of ["scan", "transmit", "request-clan"]) radio(command);
  const marks = p.save.profile.clanMarks, order = sortie("reserve");
  p.storage.faults.quota = true;
  denied(p, order, /sauvegarde/);
  assert.equal(p.trace.failure, "write-failed");
  p.storage.faults.quota = false;
  const retry = resume(p);
  assert.equal(retry.save.profile.clanMarks, marks);
  assert.equal(retry.save.spaceRoutesV159.rescueSortieLogR1EB?.length ?? 0, 0);
  chronologyActV8(retry, order);
  const paid = resume(retry);
  assert.equal(paid.save.profile.clanMarks, marks - 180);
  assert.equal(paid.save.spaceRoutesV159.rescueSortieLogR1EB.length, 1);
  assert.equal(paid.act(order).accepted, false);
  assert.equal(resume(paid).save.profile.clanMarks, marks - 180);
});

test("SYS02-R1-QA-094 · le diagnostic attend le repli sans déplacer la coque", () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa, { hullLeft: 10 });
  const p = chronologyCampaignSessionV8(api, f.campaign);
  const trip = structuredClone(p.save.spaceRoutesV159.trip), diagnose = { kind: "hull-diagnose" };
  chronologyActV8(p, sortie("intervention-start"));
  const during = resume(p);
  for (const action of [diagnose, {kind:"advance"}, {kind:"begin-return"}]) denied(during, action, /intervention intérieure/);
  for (let count = 0; api.spaceRescuePlayerPresenceR1EE(during.save).phase !== "closed-no-extraction"; count++) {
    assert.ok(count < 160, "repli borné");
    chronologyActV8(during, sortie("safe-return-step"));
  }
  const back = resume(during);
  chronologyActV8(back, diagnose);
  const end = resume(back).save.spaceRoutesV159;
  assert.deepEqual(end.trip, trip);
  assert.equal(end.hullConditionsR1C[0].diagnosed, true);
  assert.equal(end.hullConditionsR1C[0].integrityPercent, 10);
  assert.equal(end.arrivals.length, 0);
});

test("SYS02-R1-QA-043 · la navigatrice ne tient pas le conseil depuis le cotre", () => {
  const { activeSpaceRescuePresenceR1EF } = qa.load("app/game/systems/spaceRescuePresenceR1EF.ts");
  function check(save, away) {
    const html = qa.render("app/game/ClanShipInterior.tsx", {roomId:"conseil", save, suspended:false,
      onRoomChange:assert.fail, onService:assert.fail, onReturnToPersonal:assert.fail, onOperations:assert.fail});
    assert.match(html, /data-interior-room="conseil"/);
    const post = (html.match(/data-clan-crew="star-watch"/g) ?? []).length;
    const crew = activeSpaceRescuePresenceR1EF(save)?.crewIds ?? [];
    assert.equal(post, away ? 0 : 1);
    assert.equal(post + crew.filter(id => id === "star-watch").length, 1);
    assert.equal(html.includes('data-clan-crew-talk="star-watch"'), !away);
  }
  const initial = createEarnedRescueCampaignR1E(qa);
  check(initial, false);
  const f = createSpaceRescueCampaignFixtureR1E(qa, {initialCampaign:initial});
  check(f.reload(), true);
  for (let n = 0; f.readout.phase !== "closed-no-extraction"; n++) {
    assert.ok(n < 160);
    f.actSortie("safe-return-step");
  }
  check(f.reload(), false);
});

test("SYS02-R1-QA-108 · la Fosse et la Réserve vérifient la présence au moment d’ouvrir la scène", () => {
  const path = "app/game/GameClient.tsx";
  const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const effects = [];
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === "useEffect" &&
        node.arguments[0]?.getText(source).includes("menuModeStartedRefV81.current")) {
      effects.push(node.arguments[0]);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.equal(effects.length, 1, "effet de menu du client");
  const code = ts.transpileModule("const effect = (" + effects[0].getText(source) + "); effect();", {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
  const menu = qa.load("app/game/systems/mainMenuModesV81.ts");
  const { activeSpaceRescuePresenceR1EF } = qa.load("app/game/systems/spaceRescuePresenceR1EF.ts");
  const j = createRescuePlayerJourneyR1EE(qa);
  const intervention = j.propose(j.open, sortie("intervention-start"));
  assert.deepEqual(menu.mainMenuModeAccessV81(j.base), { "the-pit": true, "game-reserve": true });
  assert.ok(activeSpaceRescuePresenceR1EF(intervention)?.interventionActive);
  const transfer = [j.transfer[4], j.transfer[6], j.inbound, j.atClan, j.reception1];
  for (const save of transfer) assert.ok(j.read(save).activeTransfer);
  assert.ok(j.read(j.received).clanArrival);
  for (const menuMode of ["the-pit", "game-reserve"]) {
    for (const save of [j.base, intervention, ...transfer, j.received]) {
      const saveRef = { current: j.base }, before = structuredClone(save);
      const pending = [], opened = [], messages = [];
      runInNewContext(code, {
        ...menu, saveRef, hydrated: true, entry: { menuMode }, archiveRecoveryIssue: null,
        menuModeStartedRefV81: { current: false }, sessionAliveRef: { current: true },
        window: { setTimeout: fn => pending.push(fn) }, setToast: value => messages.push(value),
        openPit: () => opened.push("the-pit"), openGameReserveV66: () => opened.push("game-reserve"),
      });
      assert.equal(pending.length, 1);
      assert.deepEqual(opened, []);
      // A rescue can begin between hydration and the deferred menu request.
      saveRef.current = save;
      pending[0]();
      pending[0]();
      assert.deepEqual(opened, save === j.base ? [menuMode] : []);
      assert.equal(messages.length, save === j.base ? 0 : 1);
      assert.deepEqual(saveRef.current, before);
    }
  }
});
