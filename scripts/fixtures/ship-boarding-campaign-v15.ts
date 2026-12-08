import { defaultSave } from "../../app/game/save";
import type { SaveGame } from "../../app/game/types";
import { actSpaceRoutesV159, pendingSpaceIncidentV159, spacePersonalShipV159 } from "../../app/game/systems/spaceRoutesV159";
import { pendingSpaceTravelContactV1 } from "../../app/game/systems/spaceTravelBoardingV1";
import { actShipAcquisitionV89, SHIP_ACQUISITION_BINDING_V89, shipAcquisitionSceneFactsV89 } from "../../app/game/systems/shipAcquisitionV89";
import { shipAcquisitionAuthorityV161 } from "../../app/game/systems/shipReceiptV161";
import { recruitExpeditionMember } from "../../app/game/systems/planetInsertion";
import { actCompanionResidence, type CompanionResidenceCommand } from "../../app/game/systems/companionResidence";
import { actClanShipDocking, createClanShipDockingState } from "../../app/game/systems/clanShipDocking";
import { SHIP_INTERIOR_25D_ROOMS } from "../../app/game/systems/shipInterior25d";
import { eligibleShipBoardingCrewV6 } from "../../app/game/systems/shipBoardingCrewEligibilityV6";
import { createShipBoardingV1, type ShipBoardingResultV1 } from "../../app/game/systems/shipBoardingV1";
import { boardingCrewOutcomeV6, type BoardingCrewWitnessV6 } from "../../app/game/systems/shipBoardingCrewV6";
import { boardingCaptiveWitnessV10, boardingCaptivesOutcomeV10 } from "../../app/game/systems/shipBoardingCaptivesV10";
import { EXPEDITION_MEMBER_HEALTH } from "../../app/game/systems/planetInsertion";

/** Test-only campaign setup. Historical adult access is explicit in defaultSave;
 * receipt, recruitment agreements, paid installed berths and route legs are
 * produced by the actual reducers. This is not a played recruitment storyline. */
function installBoardingCrewV15(source: SaveGame): SaveGame {
  const owner = source.createdAt;
  const shipId = spacePersonalShipV159(source).shipId;
  if (!shipId) throw new Error("An owned personal ship is required for the crew fixture");
  let save = source;
  let docking = createClanShipDockingState(owner, shipId);
  for (const type of ["approach", "dock"] as const) {
    const result = actClanShipDocking(docking, { type }, { ownerCreatedAt: owner, personalShipId: shipId });
    if (!result.accepted) throw new Error(result.message);
    docking = result.state;
  }
  save = { ...save, clanShipDocking: docking };
  for (const id of ["karhek", "saketh"] as const) {
    save = { ...save, expeditionRoster: recruitExpeditionMember(save.expeditionRoster, owner, id) };
    for (const type of ["plan-refit", "fund-refit", "complete-refit"] as const) {
      const roomId = type === "plan-refit" ? "clan-archives" : "launch-airlock";
      const command: CompanionResidenceCommand = type === "plan-refit"
        ? { type, id, host: { kind: "personal", shipId } } : { type, id };
      const result = actCompanionResidence({ ...command, ownerCreatedAt: owner,
        expectedRevision: save.companionResidence?.revision ?? 0 }, {
        save, selectedShipId: shipId, ownedShipIds: [shipId], active: true, site: "personal",
        observation: { site: "personal", roomId, ...SHIP_INTERIOR_25D_ROOMS[roomId].station.approach },
      });
      if (!result.accepted || !result.changed) throw new Error(type + ": " + result.message);
      save = { ...save, companionResidence: result.state,
        profile: { ...save.profile, clanMarks: result.clanMarks },
        ...(result.expeditionRoster ? { expeditionRoster: result.expeditionRoster } : {}) };
    }
  }
  const undocked = actClanShipDocking(docking, { type: "undock" }, { ownerCreatedAt: owner, personalShipId: shipId });
  if (!undocked.accepted) throw new Error(undocked.message);
  save = { ...save, clanShipDocking: undocked.state };
  if (eligibleShipBoardingCrewV6(save, shipId).join("|") !== "karhek|saketh")
    throw new Error("Actual campaign eligibility did not confirm both installed companions");
  return save;
}

export function createBoardingCampaignV15(owner = "2026-12-08T10:00:00.024Z", withCrew = true): SaveGame {
  let save = defaultSave(owner);
  save.profile.honor = 250;
  save.profile.rankId = "blooded";
  save.profile.clanMarks = 100;
  save.settings.difficultyId = "hunter";
  const context = { save, active: true, focused: true, suspended: false,
    ...shipAcquisitionSceneFactsV89(), authority: shipAcquisitionAuthorityV161(save) };
  let acquired = save.shipAcquisitionV89 ?? null;
  const act = (action: Parameters<typeof actShipAcquisitionV89>[1]) => {
    const result = actShipAcquisitionV89(acquired, action, context);
    if (!result.accepted) throw new Error(result.message);
    acquired = result.state;
  };
  const walk = (x: number) => {
    for (let guard = 0; (acquired?.actor.x ?? SHIP_ACQUISITION_BINDING_V89.spawnX) !== x; guard++) {
      if (guard > 1000) throw new Error("Ship receipt fixture walk did not reach its authored target");
      act({ kind: "walk", direction: x > (acquired?.actor.x ?? SHIP_ACQUISITION_BINDING_V89.spawnX) ? 1 : -1 });
    }
  };
  act({ kind: "intent", option: "A" }); walk(480); act({ kind: "inspect-hull" });
  walk(792); act({ kind: "inspect-load" }); walk(1080); act({ kind: "test-sas" });
  act({ kind: "align-latch", direction: 1 }); act({ kind: "align-latch", direction: 1 });
  act({ kind: "seat-latch" }); act({ kind: "lock-latch" }); act({ kind: "test-sas" });
  walk(144); act({ kind: "report" }); act({ kind: "request-rights" }); walk(SHIP_ACQUISITION_BINDING_V89.entryX);
  save = { ...save, shipAcquisitionV89: acquired };
  if (withCrew) save = installBoardingCrewV15(save);
  const routeContext = { ownerCreatedAt: owner, ship: spacePersonalShipV159(save) };
  if (!routeContext.ship.owned) throw new Error("The campaign must own the real V161 ship receipt");
  const route = (action: Parameters<typeof actSpaceRoutesV159>[1]) => {
    const result = actSpaceRoutesV159(save.spaceRoutesV159, action, routeContext);
    if (!result.accepted) throw new Error(result.message);
    save = { ...save, spaceRoutesV159: result.state };
  };
  route({ kind: "engage", routeId: "route-oseris-cinder" });
  for (let step = 0; save.spaceRoutesV159?.trip; step++) {
    if (step > 20) throw new Error("The first campaign voyage did not finish");
    if (pendingSpaceTravelContactV1(save.spaceRoutesV159, routeContext.ship)) throw new Error("The fixed first voyage should meet no contact");
    route(pendingSpaceIncidentV159(save.spaceRoutesV159 ?? null) ? { kind: "choose", option: 0 } : { kind: "advance" });
  }
  route({ kind: "engage", routeId: "route-cinder-pelagos" });
  for (let step = 0; !pendingSpaceTravelContactV1(save.spaceRoutesV159, routeContext.ship); step++) {
    if (step > 20) throw new Error("The pending boarding contact was not reached");
    route(pendingSpaceIncidentV159(save.spaceRoutesV159 ?? null) ? { kind: "choose", option: 0 } : { kind: "advance" });
  }
  return save;
}

/** Controlled terminal evidence for transaction-only tests. The browser suite
 * obtains its report from the live Canvas instead. No combat completion or
 * movement is implied by these authored bodies and derived receipts. */
export function createBoardingResultFixtureV15(
  save: SaveGame, outcome: "extracted" | "lost" | "withdrawn" = "extracted",
): ShipBoardingResultV1 {
  const ship = spacePersonalShipV159(save);
  const contact = pendingSpaceTravelContactV1(save.spaceRoutesV159, ship);
  if (!contact) throw new Error("A real pending contact is required for the receipt fixture");
  const authored = createShipBoardingV1({ direction: contact.direction, shipClassId: contact.shipClassId,
    seed: contact.seed, enemyName: contact.shipName, approach: "stealth" });
  const ids = eligibleShipBoardingCrewV6(save, ship.shipId);
  const crew: BoardingCrewWitnessV6 | undefined = ids.length >= 2 ? {
    runId: "boarding-v6:" + contact.tripId + ":" + contact.contactId,
    plan: { version: 1, method: "ship", team: "triad", memberIds: [ids[0], ids[1]] },
    members: ids.slice(0, 2).map((id, index) => ({ id, x: 200 + index * 64,
      y: authored.level.world.floorY - 47, health: EXPEDITION_MEMBER_HEALTH[id] - (index === 0 ? 23 : 0),
      maxHealth: EXPEDITION_MEMBER_HEALTH[id], status: "active", order: "follow" })),
  } : undefined;
  const captives = authored.captivesV10.length ? boardingCaptiveWitnessV10(contact.shipClassId,
    authored.captivesV10.map(actor => ({ ...actor, health: actor.health - 11, status: "freed" }))) : undefined;
  const safe = outcome !== "lost";
  return { outcome, dishonour: 0, approach: "stealth", hostileAlertsV2: 0,
    shipFate: outcome === "extracted" ? "spared" : "undetermined", returnedToAirlock: safe,
    exitVitalsV2: { health: safe ? 143 : 0, maxHealth: 160, energy: 100, maxEnergy: 100 },
    ...(crew ? { boardingCrewWitnessV6: crew,
      boardingCrewOutcomeV6: boardingCrewOutcomeV6(crew, crew.members.map(member => ({
        id: member.id, at: authored.level.world.width - member.x, health: member.health,
        maxHealth: member.maxHealth, order: member.order === "hold" ? "hold" as const : "follow" as const, status: safe ? "embarked" : "left-behind",
      })), safe) } : {}),
    ...(captives ? { boardingCaptivesWitnessV10: captives,
      boardingCaptivesOutcomeV10: boardingCaptivesOutcomeV10(captives, captives.actors.map(actor => ({
        id: actor.id, health: actor.health, maxHealth: actor.maxHealth,
        status: safe ? "embarked" : "freed", damageRemainder: 0,
        body: { x: actor.x, y: actor.y, width: actor.width, height: actor.height,
          velocityX: 0, velocityY: 0, grounded: true, climbing: false },
      })), safe) } : {}),
  };
}

