import type { MissionResult, SaveGame } from "../types";
import { isBoundedJsonValue, type JsonObject } from "./activeHuntSave";
import { settleExpeditionOutcome } from "./planetInsertion";
import { matchingAuthoredBoardingCaptivesV10, validBoardingCaptivesOutcomeV10,
  type BoardingCaptiveWitnessV10 } from "./shipBoardingCaptivesV10";
import { eligibleShipBoardingCrewV6 } from "./shipBoardingCrewEligibilityV6";
import { validBoardingCrewOutcomeV6 } from "./shipBoardingCrewV6";
import { appendShipBoardingJournalV2, inspectShipBoardingJournalV2 } from "./shipBoardingJournalV2";
import type { BoardingNativeSessionV13 } from "./shipBoardingNativeSessionV13";
import type { ShipBoardingNativeResumeV14 } from "./shipBoardingNativeResumeV14";
import { matchingShipBoardingResumeV4 } from "./shipBoardingResumeV4";
import { createIntegratedShipBoardingV14 } from "./shipBoardingLayoutV14";
import { shipBoardingOutcomeV1, type ShipBoardingResultV1,
  type ShipBoardingV1 } from "./shipBoardingV1";
import { spacePersonalShipV159 } from "./spaceRoutesV159";
import { pendingSpaceTravelContactV1, resolveSpaceTravelContactV1,
  type SpaceTravelContactResolutionV1, type SpaceTravelContactV1 } from "./spaceTravelBoardingV1";

export type SpaceTravelContactSettlementPatchV15 = Pick<SaveGame, "spaceRoutesV159"> &
  Partial<Pick<SaveGame, "profile" | "spaceBoardingJournalV2" | "spaceBoardingResumeV4" | "expeditionRoster">>;
export type SpaceTravelContactSettlementV15 =
  | { accepted: false; message: string; patch: null }
  | { accepted: true; message: string; patch: SpaceTravelContactSettlementPatchV15; clanMarksDelta: number };

const refuse = (message: string): SpaceTravelContactSettlementV15 => ({ accepted: false, message, patch: null });
const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
const contactKeys = ["tripId", "contactId", "routeId", "atLeg", "shipClassId", "seed", "direction", "stance"] as const;
const finite = (value: number, minimum: number, maximum: number) =>
  Number.isFinite(value) && value >= minimum && value <= maximum;

/** A carried terminal body may inherit the hunter's dodge velocity. The
 * autonomous captive walking bound is therefore not its terminal bound. */
function validTerminalCaptivesV15(witness: BoardingCaptiveWitnessV10, authored: ShipBoardingV1): boolean {
  const world = authored.level.world;
  return Object.keys(witness).sort().join("|") === "actors|shipClassId|version" &&
    witness.actors.every((actor, index) => {
      const source = authored.captivesV10[index];
      return source && same(Object.keys(actor).sort(), Object.keys(source).sort()) &&
        finite(actor.x, 0, world.width - actor.width) &&
        finite(actor.y, (world.minY ?? 0) - 500, world.floorY - actor.height) &&
        finite(actor.velocityX, -2000, 2000) && finite(actor.velocityY, -1500, 1500) &&
        typeof actor.grounded === "boolean" &&
        (["downed", "dead"].includes(actor.status) ? actor.health === 0 :
          ["freed", "restrained"].includes(actor.status) && actor.health > 0);
    });
}

/** Terminal evidence can follow the last living checkpoint: a real last hit,
 * aid, pickup or embarkation need not produce another living archive. Bind the
 * people and irreversible observations, never require their earlier positions
 * or health to remain frozen in a later outcome. */
function nativeResultMatchesV15(resume: ShipBoardingNativeResumeV14, result: ShipBoardingResultV1): boolean {
  if (result.approach !== resume.approach) return false;
  const cp = resume.nativeV14.snapshot.checkpoint as JsonObject;
  const insertion = cp.insertion as JsonObject;
  const companions = insertion.companions as JsonObject[];
  const crew = result.boardingCrewWitnessV6;
  if (Boolean(crew) !== (companions.length === 2)) return false;
  if (crew && (crew.runId !== "boarding-v6:" + resume.tripId + ":" + resume.contactId || crew.plan.method !== "ship" ||
      crew.plan.team !== "triad" || !same(crew.plan.memberIds, companions.map(member => member.id)) ||
      crew.members.some((member, index) => member.id !== companions[index].id ||
        member.maxHealth !== companions[index].maxHealth ||
        companions[index].status === "left-behind" && member.status !== "left-behind"))) return false;
  const captives = (cp.boardingCaptivesV10 ?? []) as JsonObject[];
  const witness = result.boardingCaptivesWitnessV10;
  if (Boolean(witness) !== (captives.length > 0) || witness &&
      (witness.shipClassId !== resume.shipClassId || witness.actors.length !== captives.length ||
        witness.actors.some((actor, index) => actor.id !== captives[index].id ||
          actor.maxHealth !== captives[index].maxHealth ||
          captives[index].status === "dead" && actor.status !== "dead" ||
          captives[index].status !== "restrained" && actor.status === "restrained"))) return false;
  const recordedDishonour = shipBoardingOutcomeV1({ outcome: "failed",
    honorEvents: cp.honorEvents as unknown as MissionResult["honorEvents"] }, "attack").dishonour;
  if ((result.hostileAlertsV2 ?? 0) < ((cp.boardingRaisedAlertIdsV13 ?? []) as unknown[]).length ||
      result.dishonour < Math.max(resume.baseResult?.dishonour ?? 0, recordedDishonour)) return false;
  // The committed outbound encounter can end directly only in true native
  // death. Physical departure first acknowledges decision, then return.
  if (resume.nativeV14.phase === "hunt") return result.outcome === "lost" &&
    result.returnedToAirlock !== true && result.exitVitalsV2?.health === 0;
  if (resume.nativeV14.phase !== "return") return false;
  const session = cp.boardingReturnV13 as JsonObject;
  const escape = session.escape as JsonObject;
  const savedCrew = (escape.crewV6 ?? []) as JsonObject[];
  const savedCaptives = (escape.captivesV10 ?? []) as JsonObject[];
  if (savedCrew.some(member => member.status === "left-behind" &&
      !result.boardingCrewOutcomeV6?.leftBehind.some(id => id === member.id)) ||
      savedCaptives.some(actor => actor.status === "left-behind" &&
        !result.boardingCaptivesOutcomeV10?.missing.some(id => id === actor.id) ||
        actor.status === "dead" && !result.boardingCaptivesOutcomeV10?.dead.some(id => id === actor.id))) return false;
  if (result.outcome === "lost") return result.returnedToAirlock === false;
  const saved = (session as unknown as BoardingNativeSessionV13).escape!;
  const cargo = result.cargoReturnV19;
  if (saved.cargoLogV19) {
    // At sealing the bodies stop ticking. The elapsed time must cover at
    // least the remaining trip at maximum thrust for this hull.
    const actor = saved.captivesV10?.[0];
    const maxSpeed = 345 * (.55 + .45 * saved.playerHullPercent / 100);
    if (!cargo || !actor || !witness || Object.keys(cargo).sort().join("|") !== "captiveHealth|copiedAt|elapsed|separation" ||
        cargo.copiedAt !== saved.cargoLogV19.copiedAt || cargo.separation !== saved.requiredSeparation ||
        !finite(cargo.elapsed, resume.nativeV14.elapsed, 100_000) ||
        (cargo.elapsed - resume.nativeV14.elapsed) * maxSpeed + .01 < cargo.separation - saved.shipSeparation ||
        cargo.captiveHealth !== (actor.status === "embarked" ? actor.health : null) ||
        actor.health !== witness.actors[0]?.health || witness.actors[0].status !== captives[0].status) return false;
  } else if (cargo !== undefined) return false;
  // Sealing is durably acknowledged in a running frame, before the later
  // separation frame may finish. It fixes who is actually aboard the ship.
  if (result.returnedToAirlock !== true || escape.hatchSealed !== true ||
      savedCrew.some(member => (member.status === "embarked") !==
        !!result.boardingCrewOutcomeV6?.extracted.some(id => id === member.id)) ||
      savedCaptives.some(actor => (actor.status === "embarked") !==
        !!result.boardingCaptivesOutcomeV10?.rescued.some(id => id === actor.id))) return false;
  if (session.outcome === "abandoned") return result.outcome === "withdrawn";
  if (result.outcome === "withdrawn" || result.outcome === "repelled") return false;
  if (session.decision === "claim") return result.outcome === "captured" && result.shipFate === "prize";
  if (session.decision === "leave") return result.outcome === "extracted" && result.shipFate === "spared";
  // A physical disarm can convert sabotage to a spared hull. Its irreversible
  // operation is represented explicitly in the normal departure receipt.
  return session.decision === "sabotage" && (result.outcome === "destroyed" ||
    result.outcome === "extracted" && result.reactorDisarmedV5 === true);
}

function prepare(
  current: SaveGame, resolution: SpaceTravelContactResolutionV1, expectedContact: SpaceTravelContactV1,
): SpaceTravelContactSettlementV15 {
  if (!isBoundedJsonValue(resolution as unknown) || !expectedContact) return refuse("Rapport d’abordage illisible : aucun résultat n’a été écrit.");
  const ship = spacePersonalShipV159(current);
  const contacted = pendingSpaceTravelContactV1(current.spaceRoutesV159, ship);
  if (!contacted || contactKeys.some(key => contacted[key] !== expectedContact[key]))
    return refuse("Ce rapport ne correspond plus au navire et à l’étape engagés.");
  const resume = current.spaceBoardingResumeV4 == null ? null
    : matchingShipBoardingResumeV4(current.spaceBoardingResumeV4, current.createdAt, contacted);
  if (current.spaceBoardingResumeV4 != null && !resume)
    return refuse("L’abordage enregistré appartient à une autre rencontre ou doit être récupéré.");
  if (resolution.kind === "pass" && resume?.version === 3)
    return refuse("Ce navire est déjà engagé. Reprends l’abordage et son retour physique au sas.");
  const route = resolveSpaceTravelContactV1(current.spaceRoutesV159, current.profile.clanMarks, resolution,
    { ownerCreatedAt: current.createdAt, ship });
  if (!route.accepted) return refuse(route.message);
  if (resolution.kind === "pass") return { accepted: true, message: route.message,
    patch: { spaceRoutesV159: route.state }, clanMarksDelta: route.clanMarksDelta };

  const result = resolution.result;
  if (Object.hasOwn(result, "cargoReturnV19") && (resume?.version !== 3 || resume.nativeV14.phase !== "return" ||
      !result.cargoReturnV19 || result.outcome === "lost" || !result.returnedToAirlock))
    return refuse("Retour de soute sans séparation confirmée pour ce contact.");
  const crewWitness = result.boardingCrewWitnessV6;
  const crewReceipt = result.boardingCrewOutcomeV6;
  if (!validBoardingCrewOutcomeV6(crewWitness, crewReceipt, result.returnedToAirlock === true))
    return refuse("Résultat des acolytes incohérent : aucun gain ni transfert n’a été validé.");
  const witness = result.boardingCaptivesWitnessV10;
  const receipt = result.boardingCaptivesOutcomeV10;
  const authored = witness ? createIntegratedShipBoardingV14({ direction: contacted.direction,
    shipClassId: contacted.shipClassId, seed: contacted.seed, enemyName: contacted.shipName,
    approach: result.approach }, resume?.version === 3 ? resume.nativeV14.snapshot.checkpoint
      : resume?.version === 2 ? resume.nativeV13.snapshot.checkpoint : undefined,
      resume?.version === 1) : null;
  if (!validBoardingCaptivesOutcomeV10(witness, receipt, result.returnedToAirlock === true) || witness &&
      (witness.shipClassId !== contacted.shipClassId || !authored || authored.errors.length > 0 ||
        !matchingAuthoredBoardingCaptivesV10(witness, authored.captivesV10) ||
        !validTerminalCaptivesV15(witness, authored)))
    return refuse("Captifs non attestés dans la coque : sauvetage et récompenses refusés.");
  if (resume?.version === 3 && !nativeResultMatchesV15(resume, result))
    return refuse("Le résultat ne correspond pas à l’engagement enregistré, à ses acolytes ou à ses captifs.");

  const inspectedJournal = inspectShipBoardingJournalV2(current.spaceBoardingJournalV2, current.createdAt);
  if (!["absent", "valid"].includes(inspectedJournal.status) || inspectedJournal.state?.entries.some(entry =>
      entry.tripId === contacted.tripId && entry.contactId === contacted.contactId))
    return refuse("Ce contact est déjà inscrit au journal ou son historique doit être récupéré.");
  const trip = current.spaceRoutesV159?.trip;
  const journal = appendShipBoardingJournalV2(current.spaceBoardingJournalV2, current.createdAt, {
    tripId: contacted.tripId, contactId: contacted.contactId,
    shipClassId: contacted.shipClassId, shipName: contacted.shipName,
    ...(trip ? { routeId: contacted.routeId, atLeg: contacted.atLeg,
      fromSystemId: trip.fromSystemId, toSystemId: trip.toSystemId } : {}),
    result, marksDelta: route.clanMarksDelta,
  });
  if (!journal) return refuse("Journal d’abordage non validé. Aucun résultat spatial n’a été écrit.");
  let crewRoster = null;
  if (crewWitness && crewReceipt) {
    if (!ship.shipId || crewReceipt.runId !== "boarding-v6:" + contacted.tripId + ":" + contacted.contactId)
      return refuse("Escouade étrangère à ce contact. Retour et récompenses suspendus.");
    const eligibleNow = eligibleShipBoardingCrewV6(current, ship.shipId);
    if (!crewWitness.plan.memberIds || crewWitness.plan.memberIds.length !== 2 ||
        !crewWitness.plan.memberIds.every(id => eligibleNow.includes(id)))
      return refuse("Acolytes indisponibles ou retirés du navire : résultat d’abordage non enregistré.");
    crewRoster = settleExpeditionOutcome(current.expeditionRoster, current.createdAt,
      crewReceipt.runId, crewReceipt.plan, ship.shipId, crewReceipt);
    if (!crewRoster) return refuse("Acolytes indisponibles ou mission déjà réglée : résultat spatial non enregistré.");
  }
  return { accepted: true, message: route.message, clanMarksDelta: route.clanMarksDelta,
    patch: { spaceRoutesV159: route.state, spaceBoardingJournalV2: journal, spaceBoardingResumeV4: null,
      ...(crewRoster ? { expeditionRoster: crewRoster } : {}),
      ...(route.clanMarksDelta !== 0 ? { profile: { ...current.profile, clanMarks: route.clanMarks } } : {}) } };
}

/** Prepare one indivisible campaign update. The caller supplies the contact
 * captured by the mounted encounter, keeps its normal session/owner guards,
 * then acknowledges only after its SaveGame writer confirms this entire patch.
 * No save, React state, clock or storage is changed by this function. */
export function prepareSpaceTravelContactSettlementV15(
  current: SaveGame, resolution: SpaceTravelContactResolutionV1, expectedContact: SpaceTravelContactV1,
): SpaceTravelContactSettlementV15 {
  try { return prepare(current, resolution, expectedContact); }
  catch { return refuse("Rapport ou campagne illisible : aucun résultat spatial n’a été écrit."); }
}
