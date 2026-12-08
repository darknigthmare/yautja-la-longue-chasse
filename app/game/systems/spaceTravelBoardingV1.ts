import rawData from "../data/spaceTravelBoardingV1.json";
import { validateShipEscapeResultV9 } from "./shipBoardingEscapeV9";
import { appendShipBoardingClosureV9 } from "./shipBoardingAftermathV9";
import {
  resolveShipBoardingClassIdV1, shipBoardingClassIdsV1,
  type ShipBoardingDirectionV1, type ShipBoardingLaunchV1, type ShipBoardingOutcomeIdV1, type ShipBoardingResultV1,
} from "./shipBoardingV1";
import {
  SPACE_ROUTE_TYPES_V159, actSpaceRoutesV159, inspectSpaceRoutesV159, pendingSpaceIncidentV159, spaceRouteHashV159,
  spaceRouteV159,
  type SpacePersonalShipV159, type SpaceRouteTypeV159, type SpaceRoutesActionV159, type SpaceRoutesContextV159,
  type SpaceRoutesStateV159,
} from "./spaceRoutesV159";
import { inspectRescueHomingR1E } from "./spaceRescueHomingR1E";
import { actRescueSortieR1EB, inspectRescueSortieR1EB } from "./spaceRescueSortieR1EB";
import { nextRescueSafeReturnR1E } from "./spaceRescueSafeReturnR1E";
import { isRescuePlayerExitWalkOrderR1EE, parseRescuePlayerTransferOrderR1EE } from "./spaceRescueTransferR1EE";

/**
 * Ship contacts on a space route (V1) — boarding belongs to space exploration.
 *
 * While a V159 trip is under way (`spaceRoutesV159.ts`), a seeded draw may put
 * one ship on one leg of the route:
 * - `passant`: the hunter may board it (attack boarding) or let it pass;
 * - `hostile`: it boards the hunter's ship, which must be defended (defence
 *   boarding) before the route resumes.
 * The fight itself is the on-foot boarding of `shipBoardingV1.ts`.
 *
 * Design source: the space-exploration boarding brief; every tunable and every
 * player-facing sentence lives in `app/game/data/spaceTravelBoardingV1.json`
 * (French, original ships of this game).
 *
 * No save schema of its own. The contact is recomputed from the save owner,
 * the trip id and the route; settling it advances the trip by one leg, so the
 * leg counter of the V159 state is the record that the contact was met, and
 * the stake is paid in `profile.clanMarks`. The caller writes both together.
 *
 * Pure and deterministic: no React, no clock, no unseeded randomness.
 *
 * @example
 * const contact = pendingSpaceTravelContactV1(save.spaceRoutesV159, ship);
 * if (contact) mount(<ShipBoardingV1 {...spaceTravelBoardingLaunchV1(contact)} ... onComplete={(result) => {
 *   const settled = resolveSpaceTravelContactV1(save.spaceRoutesV159, save.profile.clanMarks,
 *     { kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result }, { ownerCreatedAt, ship });
 *   if (settled.accepted) persist({ spaceRoutesV159: settled.state, clanMarks: settled.clanMarks });
 * }} />);
 */

export type SpaceTravelStanceV1 = "passant" | "hostile";

interface ContactDef {
  id: string; shipClassId: string; shipName: string; stance: SpaceTravelStanceV1;
  routeTypes: SpaceRouteTypeV159[]; weight: number; sighting: string; hail: string;
}
interface StakesDef { captured: number; repelled: number; attackLost: number; defenceLost: number }
type StakeKey = keyof StakesDef;
interface TravelBoardingData {
  version: number;
  contactChancePercent: Record<SpaceRouteTypeV159, number>;
  dishonourPenaltyPerMark: number;
  classStakes: Record<string, StakesDef>;
  contacts: ContactDef[];
  text: {
    eyebrow: string;
    stance: Record<SpaceTravelStanceV1, { label: string; summary: string }>;
    actions: { board: string; pass: string; defend: string; settle: string };
    stakes: Record<StakeKey | "dishonour", string>;
    blocked: string;
    unsettled: string;
    outcomes: Record<StakeKey | "pass" | "withdrawn", string>;
  };
}

/** Parsed tuning data (`app/game/data/spaceTravelBoardingV1.json`). Treat as read-only. */
export const SPACE_TRAVEL_BOARDING_DATA_V1 = rawData as unknown as TravelBoardingData;
const D = SPACE_TRAVEL_BOARDING_DATA_V1;

const ROUTE_TYPES = Object.keys(SPACE_ROUTE_TYPES_V159) as SpaceRouteTypeV159[];
const STAKE_KEYS: readonly StakeKey[] = ["captured", "repelled", "attackLost", "defenceLost"];
const OUTCOME_KEYS = [...STAKE_KEYS, "pass", "withdrawn"] as const;
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MARKS_LIMIT = 1_000_000_000;
const filled = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const wholeAmount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;

/**
 * Check the tuning file. Returns human-readable errors; empty means usable.
 *
 * @example
 * assert.deepEqual(validateSpaceTravelBoardingDataV1(), []);
 */
export function validateSpaceTravelBoardingDataV1(data: unknown = rawData): readonly string[] {
  const errors: string[] = [];
  const d = data as TravelBoardingData;
  try {
    if (d.version !== 1) errors.push("version must be 1");
    for (const type of ROUTE_TYPES) {
      const chance = d.contactChancePercent[type];
      if (!Number.isInteger(chance) || chance < 0 || chance > 100) errors.push(`contactChancePercent.${type} must be an integer from 0 to 100`);
    }
    if (!wholeAmount(d.dishonourPenaltyPerMark)) errors.push("dishonourPenaltyPerMark must be a non-negative integer");
    const classIds = shipBoardingClassIdsV1();
    for (const [classId, stakes] of Object.entries(d.classStakes)) {
      if (!classIds.includes(classId)) errors.push(`classStakes ${classId}: unknown boarding class`);
      for (const key of STAKE_KEYS) if (!wholeAmount(stakes[key])) errors.push(`classStakes ${classId}: stakes ${key} must be a non-negative integer`);
    }
    if (!Array.isArray(d.contacts) || d.contacts.length === 0) errors.push("at least one contact is required");
    const ids = new Set<string>();
    for (const contact of d.contacts) {
      const at = `contact ${contact.id}`;
      if (!ID_PATTERN.test(contact.id)) errors.push(`${at}: id must be kebab-case`);
      if (ids.has(contact.id)) errors.push(`${at}: duplicate id`);
      ids.add(contact.id);
      if (!classIds.includes(contact.shipClassId)) errors.push(`${at}: unknown boarding class ${contact.shipClassId}`);
      else if (!d.classStakes[contact.shipClassId]) errors.push(`${at}: class ${contact.shipClassId} has no stakes`);
      if (contact.stance !== "passant" && contact.stance !== "hostile") errors.push(`${at}: stance must be passant or hostile`);
      if (!Array.isArray(contact.routeTypes) || contact.routeTypes.length === 0) errors.push(`${at}: needs a route type`);
      else for (const type of contact.routeTypes) if (!ROUTE_TYPES.includes(type)) errors.push(`${at}: unknown route type ${type}`);
      if (!Number.isInteger(contact.weight) || contact.weight < 1) errors.push(`${at}: weight must be a positive integer`);
      for (const text of [contact.shipName, contact.sighting, contact.hail]) if (!filled(text)) errors.push(`${at}: a text is empty`);
    }
    for (const type of ROUTE_TYPES) {
      if (d.contactChancePercent[type] > 0 && !d.contacts.some((contact) => contact.routeTypes?.includes(type))) {
        errors.push(`route type ${type} has a contact chance but no contact`);
      }
    }
    if (!filled(d.text.eyebrow) || !filled(d.text.blocked) || !filled(d.text.unsettled)) errors.push("text: eyebrow, blocked and unsettled are required");
    for (const stance of ["passant", "hostile"] as const) {
      if (!filled(d.text.stance[stance]?.label) || !filled(d.text.stance[stance]?.summary)) errors.push(`text.stance.${stance} is incomplete`);
    }
    for (const action of ["board", "pass", "defend", "settle"] as const) if (!filled(d.text.actions[action])) errors.push(`text.actions.${action} is missing`);
    for (const key of [...STAKE_KEYS, "dishonour"] as const) if (!filled(d.text.stakes[key])) errors.push(`text.stakes.${key} is missing`);
    for (const key of OUTCOME_KEYS) if (!filled(d.text.outcomes[key])) errors.push(`text.outcomes.${key} is missing`);
  } catch (error) {
    errors.push(`data could not be read: ${error instanceof Error ? error.message : "unknown"}`);
  }
  return errors;
}

/** One ship met on one leg of one trip. Recomputed from the save, never stored. */
export interface SpaceTravelContactV1 {
  contactId: string;
  tripId: string;
  routeId: string;
  /** Leg count (`trip.legsDone`) at which the ship is met: 1 to the route's base legs minus 1. */
  atLeg: number;
  stance: SpaceTravelStanceV1;
  /** `attack`: the hunter may board it. `defence`: it boards the hunter's ship. */
  direction: ShipBoardingDirectionV1;
  /** Boarding class of `shipBoardingV1.json`. */
  shipClassId: string;
  shipName: string;
  sighting: string;
  hail: string;
  /** Seed of the ship interior. */
  seed: number;
}

/**
 * The ship this trip meets, or `null`. Determined by the save owner, the trip
 * id and the route alone: the same trip always meets the same ship on the same leg.
 *
 * @example
 * drawSpaceTravelContactV1(save.createdAt, "voyage-v159-3", "route-oseris-cinder")
 */
export function drawSpaceTravelContactV1(ownerCreatedAt: string, tripId: string, routeId: string): SpaceTravelContactV1 | null {
  const route = spaceRouteV159(routeId);
  if (!route || !filled(ownerCreatedAt) || !filled(tripId) || route.legs < 2) return null;
  const key = `space-travel-boarding-v1|${ownerCreatedAt}|${tripId}|${route.id}`;
  // Independent hashes per decision: one FNV word reused for several picks would correlate them.
  const roll = (salt: string) => spaceRouteHashV159(`${key}|${salt}`);
  if (roll("chance") % 100 >= D.contactChancePercent[route.type]) return null;
  const pool = D.contacts.filter((contact) => contact.routeTypes.includes(route.type));
  const total = pool.reduce((sum, contact) => sum + contact.weight, 0);
  if (total <= 0) return null;
  let pick = roll("contact") % total;
  const chosen = pool.find((contact) => (pick -= contact.weight) < 0)!;
  return {
    contactId: chosen.id, tripId, routeId: route.id, atLeg: 1 + (roll("leg") % (route.legs - 1)),
    stance: chosen.stance, direction: chosen.stance === "hostile" ? "defence" : "attack",
    shipClassId: resolveShipBoardingClassIdV1(chosen.shipClassId).id, shipName: chosen.shipName,
    sighting: chosen.sighting, hail: chosen.hail, seed: roll("hull"),
  };
}

const readState = (raw: unknown): SpaceRoutesStateV159 | null => {
  const owner = (raw as { ownerCreatedAt?: unknown } | null)?.ownerCreatedAt;
  return typeof owner === "string" ? inspectSpaceRoutesV159(raw, owner).state : null;
};

/**
 * The contact waiting for the player's decision, or `null`.
 * It waits only on its own leg, once the route incident of that leg is
 * answered, and only for a ship that can travel (a docked ship meets nothing).
 *
 * @example
 * const contact = pendingSpaceTravelContactV1(save.spaceRoutesV159, spacePersonalShipV159(save));
 */
export function pendingSpaceTravelContactV1(
  rawRoutes: unknown, ship: Pick<SpacePersonalShipV159, "docked">,
): SpaceTravelContactV1 | null {
  if (ship.docked) return null;
  const state = readState(rawRoutes);
  const trip = state?.trip;
  // SYS-02 : aucun nouveau contact sorti du tirage d'aller durant un vrai retour.
  if (!state || !trip || trip.returnV1 || pendingSpaceIncidentV159(state)) return null;
  const contact = drawSpaceTravelContactV1(state.ownerCreatedAt, trip.tripId, trip.routeId);
  return contact && trip.legsDone === contact.atLeg ? contact : null;
}

const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{${key}}`, String(value)), text);

/**
 * Refusal message when a route action would sail away from a hostile contact,
 * `null` when the action may proceed. Call before `actSpaceRoutesV159`.
 *
 * @example
 * const blocked = spaceTravelAdvanceBlockedV1(save.spaceRoutesV159, action, ship);
 * if (blocked) return refuse(blocked);
 */
export function spaceTravelAdvanceBlockedV1(
  rawRoutes: unknown, action: Pick<SpaceRoutesActionV159, "kind">, ship: Pick<SpacePersonalShipV159, "docked">,
): string | null {
  if (action.kind !== "advance" && action.kind !== "begin-return") return null;
  const contact = pendingSpaceTravelContactV1(rawRoutes, ship);
  // A hostile that has made contact cannot be erased by turning around before defending.
  return contact?.stance === "hostile" ? fill(D.text.blocked, { ship: contact.shipName }) : null;
}

/**
 * A rescue reservation must not create a circular lock with an unresolved
 * boarding: its settlement advances the personal route, which a live sortie
 * correctly forbids. Replay the real SOS/radio/sortie journal: a cutter at its
 * hangar may cancel, and an already-launched cutter may take only the next
 * deterministic safe-return step. A player already in the passage can finish
 * the observed walk to safety; no exception starts a new boarding, settles a
 * report or moves the hunter's vessel.
 */
export function spaceRescueContactBlockedV1(
  rawRoutes: unknown,
  action: SpaceRoutesActionV159,
  context: Pick<SpaceRoutesContextV159, "ownerCreatedAt" | "ship"> & {
    unsettledBoarding?: boolean;
    unsettledIncident?: boolean;
  },
): string | null {
  if (action.kind !== "rescue-sortie" && action.kind !== "rescue-recovery") return null;
  const state = inspectSpaceRoutesV159(rawRoutes, context.ownerCreatedAt).state;
  const trip = state?.trip;
  // An incident can temporarily hide the contact prompt on this same leg.
  // Respect that already-drawn hostile before reserving or launching a cutter.
  const contact = trip && !trip.returnV1 && !context.ship.docked
    ? drawSpaceTravelContactV1(context.ownerCreatedAt, trip.tripId, trip.routeId) : null;
  const hostile = contact?.stance === "hostile" && trip?.legsDone === contact.atLeg;
  if (!hostile && !context.unsettledBoarding && !context.unsettledIncident) return null;

  // H starts a new paid expedition from a received player. Its reservation
  // cannot ignore a contact or an unsaved report. Once reserved, the source
  // route is frozen by the save owner; finishing that promised passage must
  // stay possible without deleting an existing contact or moving the hull.
  if (action.kind === 'rescue-recovery') {
    if (action.command !== 'reserve') return null;
    if (context.unsettledBoarding)
      return 'Le rapport d’abordage doit être confirmé avant une nouvelle expédition vers la coque.';
    if (context.unsettledIncident)
      return 'Le rapport du combat spatial doit être confirmé avant une nouvelle expédition vers la coque.';
    return contact ? fill(D.text.blocked, { ship: contact.shipName }) : null;
  }

  if (state && trip && (action.command === "recall" || action.command === "safe-return-step" ||
      action.command === "player-transfer-step" || action.command === "player-reception-step")) {
    const signal = state.distressLogR1C?.find(entry => entry.tripId === trip.tripId);
    const radio = state.rescueHomingLogR1E?.find(entry => entry.tripId === trip.tripId);
    const sortie = state.rescueSortieLogR1EB?.find(entry => entry.tripId === trip.tripId);
    const acknowledgement = radio
      ? inspectRescueHomingR1E(radio, context.ownerCreatedAt).readout : null;
    if (signal && sortie && acknowledgement?.phase === "acknowledged" && acknowledgement.proof) {
      const origin = {
        ownerCreatedAt: context.ownerCreatedAt, tripId: signal.tripId,
        routeId: signal.routeId, hullInstanceId: signal.hullInstanceId,
        atLeg: signal.atLeg, sourceSystemId: signal.originSystemId,
      };
      const readout = inspectRescueSortieR1EB(sortie, origin, acknowledgement.proof).readout;
      if (action.command === "recall" && readout?.phase === "prepared" && readout.legsFromBase === 0 &&
          (!readout.pilot || readout.pilot.throttle === 0) && !readout.docking) return null;
      if (action.command === "safe-return-step" && readout && !readout.transport && nextRescueSafeReturnR1E(readout) &&
          actRescueSortieR1EB(sortie, origin, acknowledgement.proof, {kind:"safe-return-step"})) return null;
      if (readout && (action.command === "player-transfer-step" || action.command === "player-reception-step")) {
        const command = parseRescuePlayerTransferOrderR1EE(action.command === "player-transfer-step"
          ? {kind: action.command, direction: action.direction, observation: action.observation}
          : {kind: action.command, observation: action.observation});
        if (command && isRescuePlayerExitWalkOrderR1EE(readout.player, command) &&
            actRescueSortieR1EB(sortie, origin, acknowledgement.proof, command)) return null;
      }
    }
  }
  if (context.unsettledBoarding)
    return "Un résultat d’abordage reste à enregistrer : consignez-le avant de réserver ou déployer un cotre. Un cotre déjà réservé peut seulement annuler son départ ou suivre le retour guidé, sans déplacer votre vaisseau.";
  if (context.unsettledIncident)
    return "Rapport du combat spatial non encore enregistré : consignez-le avant de réserver ou déployer un cotre. Un cotre déjà réservé peut seulement annuler son départ ou suivre le retour guidé, sans déplacer votre vaisseau.";
  return contact ? fill(D.text.blocked, { ship: contact.shipName }) : null;
}

/**
 * Ship props of `<ShipBoardingV1>` for this contact; the caller adds the hunter props.
 *
 * @example
 * <ShipBoardingV1 {...spaceTravelBoardingLaunchV1(contact)} loadout={save.loadout} ... />
 */
export function spaceTravelBoardingLaunchV1(contact: SpaceTravelContactV1): ShipBoardingLaunchV1 {
  return { direction: contact.direction, shipClassId: contact.shipClassId, seed: contact.seed, enemyName: contact.shipName };
}

/** Everything the contact prompt shows, already in French. */
export interface SpaceTravelContactViewV1 {
  eyebrow: string;
  stanceLabel: string;
  summary: string;
  /** What a boarding can win or cost, one line each. */
  stakes: readonly string[];
  actions: TravelBoardingData["text"]["actions"];
  unsettled: string;
}

/**
 * Stake lines of a contact: what the boarding can win or cost, in clan marks.
 *
 * @example
 * spaceTravelContactStakesV1(contact) // ["Prise : +60 marques de clan", ...]
 */
export function spaceTravelContactStakesV1(contact: SpaceTravelContactV1): readonly string[] {
  const stakes = D.classStakes[contact.shipClassId];
  if (!stakes) return [];
  const keys: readonly StakeKey[] = contact.direction === "attack" ? ["captured", "attackLost"] : ["repelled", "defenceLost"];
  return [
    ...keys.map((key) => fill(D.text.stakes[key], { marks: stakes[key] })),
    fill(D.text.stakes.dishonour, { marks: D.dishonourPenaltyPerMark }),
  ];
}

/**
 * Texts of the contact prompt.
 *
 * @example
 * const view = spaceTravelContactViewV1(contact);
 */
export function spaceTravelContactViewV1(contact: SpaceTravelContactV1): SpaceTravelContactViewV1 {
  const stance = D.text.stance[contact.stance];
  return {
    eyebrow: fill(D.text.eyebrow, { leg: contact.atLeg }), stanceLabel: stance.label, summary: stance.summary,
    stakes: spaceTravelContactStakesV1(contact), actions: D.text.actions, unsettled: D.text.unsettled,
  };
}

/** The player's answer to a contact. `contactId` and `tripId` bind it to the ship that was met. */
export type SpaceTravelContactResolutionV1 =
  | { kind: "pass"; contactId: string; tripId: string }
  | { kind: "boarding"; contactId: string; tripId: string; result: ShipBoardingResultV1 };

export interface SpaceTravelContactResultV1 {
  accepted: boolean;
  /** Routes state to save: advanced by one leg when accepted, the readable input otherwise. */
  state: SpaceRoutesStateV159 | null;
  /** `profile.clanMarks` to save. */
  clanMarks: number;
  /** Signed change actually applied (a loss stops at zero marks). */
  clanMarksDelta: number;
  message: string;
  /** Set when the leg sailed after the contact was the last of the trip. */
  arrivedAt?: string;
}

const OUTCOMES_BY_DIRECTION: Readonly<Record<ShipBoardingDirectionV1, readonly ShipBoardingOutcomeIdV1[]>> = {
  attack: ["captured", "destroyed", "extracted", "withdrawn", "lost"],
  defence: ["repelled", "lost"],
};

/**
 * Settle the pending contact: pay or charge the stake and sail the next leg.
 * A boarding always resumes the route, whatever its outcome, so a contact is
 * fought at most once; letting a hostile ship pass is refused. Nothing is
 * mutated: save `state` and `clanMarks` together when `accepted`.
 *
 * @example
 * resolveSpaceTravelContactV1(save.spaceRoutesV159, save.profile.clanMarks,
 *   { kind: "pass", contactId: contact.contactId, tripId: contact.tripId }, { ownerCreatedAt: save.createdAt, ship })
 */
export function resolveSpaceTravelContactV1(
  rawRoutes: unknown, clanMarks: number, resolution: SpaceTravelContactResolutionV1, context: SpaceRoutesContextV159,
): SpaceTravelContactResultV1 {
  const inspected = inspectSpaceRoutesV159(rawRoutes, context.ownerCreatedAt).state;
  const deny = (message: string): SpaceTravelContactResultV1 =>
    ({ accepted: false, state: inspected, clanMarks, clanMarksDelta: 0, message });
  if (!wholeAmount(clanMarks)) return deny("Réserve de marques illisible : le contact reste en attente.");
  const marks = clanMarks;
  const contact = pendingSpaceTravelContactV1(inspected, context.ship);
  if (!contact) return deny("Aucun navire n’attend de réponse à cette étape.");
  if (!resolution || typeof resolution !== "object" || resolution.contactId !== contact.contactId || resolution.tripId !== contact.tripId) {
    return deny("Ce rapport ne correspond pas au navire croisé sur cette étape.");
  }

  let outcomeKey: (typeof OUTCOME_KEYS)[number];
  let delta = 0;
  let specialFate: "destroyed" | "extracted" | null = null;
  const stakes = D.classStakes[contact.shipClassId];
  if (resolution.kind === "pass") {
    if (contact.stance === "hostile") return deny(fill(D.text.blocked, { ship: contact.shipName }));
    outcomeKey = "pass";
  } else if (resolution.kind === "boarding") {
    const result = resolution.result;
    if (!result || !OUTCOMES_BY_DIRECTION[contact.direction].includes(result.outcome) || !wholeAmount(result.dishonour) || !stakes) {
      return deny("Rapport d’abordage illisible : le contact reste en attente.");
    }
    const closure = result.aftermathV9;
    if (closure && (
      contact.direction !== "attack" ||
      !validateShipEscapeResultV9(closure) ||
      ((closure.fate === "destroyed" || closure.fate === "intact") && result.outcome !== "captured") ||
      ((closure.fate === "lost-in-blast" || closure.fate === "lost-on-retreat") && result.outcome !== "lost")
    )) return deny("Évacuation du navire incohérente : aucun résultat n'est attribué.");
    if (result.outcome === "destroyed" || result.outcome === "extracted") {
      // The space layer must not award ownership of an exploded or spared hull.
      if (result.shipFate !== (result.outcome === "destroyed" ? "destroyed" : "spared") ||
          result.returnedToAirlock !== true) {
        return deny("Sas de retour ou sort du bâtiment non confirmé : rapport refusé.");
      }
      if (result.outcome === "destroyed" &&
          (!["overload", "charges", "delayed"].includes(String(result.sabotageMethod)) ||
            !Number.isSafeInteger(result.escapeSeconds) || Number(result.escapeSeconds) < 0 ||
            !Number.isSafeInteger(result.escapeIntegrity) || Number(result.escapeIntegrity) <= 0 ||
            Number(result.escapeIntegrity) > 100)) {
        return deny("Sabotage ou extraction incohérent : rapport refusé.");
      }
      specialFate = result.outcome;
      outcomeKey = "captured"; // stake category, NOT ship ownership
      const factor = result.outcome === "destroyed" ? 0.8 : 0.5;
      delta = Math.max(0, Math.round(stakes.captured * factor) - result.dishonour * D.dishonourPenaltyPerMark);
    } else if (result.outcome === "captured" || result.outcome === "repelled") {
      if (result.outcome === "captured" && result.shipFate && result.shipFate !== "prize") {
        return deny("Une coque épargnée ne peut pas être enregistrée comme prise du clan.");
      }
      outcomeKey = result.outcome;
      // A ship deliberately destroyed after escaping is NOT a captured hull.
      // No fictitious capture bounty can be minted from its wreckage.
      delta = result.aftermathV9?.fate === "destroyed" ? 0
        : Math.max(0, stakes[outcomeKey] - result.dishonour * D.dishonourPenaltyPerMark);
    } else if (result.outcome === "withdrawn") {
      outcomeKey = "withdrawn";
    } else {
      outcomeKey = contact.direction === "attack" ? "attackLost" : "defenceLost";
      delta = -stakes[outcomeKey];
    }
  } else return deny("Réponse inconnue.");

  const sailed = actSpaceRoutesV159(inspected, { kind: "advance" }, context);
  if (!sailed.accepted || !sailed.state) return deny(sailed.message);
  const closure = resolution.kind === "boarding" ? resolution.result.aftermathV9 : undefined;
  const journal = closure ? appendShipBoardingClosureV9(
    sailed.state.boardingClosuresV9 ?? [],{
      tripId:contact.tripId,contactId:contact.contactId,shipClassId:contact.shipClassId,
      aftermath:closure,
    },sailed.state.tripSequence,
  ) : null;
  if (closure && !journal) return deny("Rapport de destruction déjà archivé ou invalide.");
  const nextRoutes = journal ? { ...sailed.state, boardingClosuresV9:journal } : sailed.state;
  const nextMarks = Math.min(MARKS_LIMIT, Math.max(0, marks + delta));
  const applied = nextMarks - marks;
  return {
    accepted: true, state: nextRoutes, clanMarks: nextMarks, clanMarksDelta: applied,
    message: (specialFate === "destroyed"
      ? "Le bâtiment " + contact.shipName + " a été saboté puis détruit. +" + Math.max(0, applied) + " marques de clan."
      : specialFate === "extracted"
        ? "Le chasseur a quitté " + contact.shipName + " sans détruire la coque. +" + Math.max(0, applied) + " marques de clan."
        : fill(D.text.outcomes[outcomeKey], { ship: contact.shipName, marks: Math.abs(applied) })) + " " + sailed.message +
      (closure?.fate === "destroyed"
        ? " Réacteur saboté, navette évacuée, coque ennemie détruite. Aucune prime de capture."
        : closure?.fate === "lost-in-blast"
        ? " Surcharge déclenchée avant l'extraction : perte confirmée."
        : closure?.fate === "lost-on-retreat"
        ? " Retour à la navette échoué, navire ennemi intact. Aucune prime de capture."
        : closure?.fate === "intact"
        ? " Retour au vaisseau personnel accompli ; coque ennemie intacte, propriété non transférée." : ""),

    ...(sailed.arrivedAt ? { arrivedAt: sailed.arrivedAt } : {}),
  };
}
