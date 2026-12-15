import rawData from "../data/spaceRouteIncidentBattleV1.json";
import {
  SPACE_BATTLE_CONFIG_V1, createSpaceBattleStateV1, type SpaceBattleResultV1,
} from "./clanShipSpaceBattleV1";
import {
  resolveShipBoardingClassIdV1, shipBoardingToEncounterOutcomeV1, validBoardingDepartureV1,
  type ShipBoardingOutcomeIdV1, type ShipBoardingResultV1,
} from "./shipBoardingV1";
import {
  PROPOSED_INCIDENT_PROFILE_V159, actSpaceRoutesV159, inspectSpaceRoutesV159, pendingSpaceIncidentV159,
  recordRouteBattleHullV159,
  spaceIncidentV159, spaceRouteHashV159,
  type SpaceIncidentIdV159, type SpacePersonalShipV159, type SpaceRoutesActionV159, type SpaceRoutesContextV159,
  type SpaceRoutesStateV159,
} from "./spaceRoutesV159";

/**
 * Route incidents settled at the helm (V1) — « Piloter soi-même ».
 *
 * A V159 route incident (`spaceRoutesV159.ts`) is answered by one of two
 * sourced choices. For the few incidents where an armed ship faces the
 * hunter (pursuit, blockade), a third answer launches the real-time space
 * battle (`ClanShipSpaceBattleV1`). The battle adds no effect of its own: its
 * outcome (victory / retreat / defeat, a chained on-foot boarding included)
 * names one of the two existing choices, which is then recorded exactly as
 * its button records it.
 *
 * Design source: the "every button mode gets a real-time counterpart" brief;
 * which incidents are combats, the hostile hull and the outcome → choice
 * mapping are proposed in `app/game/data/spaceRouteIncidentBattleV1.json`,
 * with every player-facing sentence (French, original ships of this game).
 *
 * No save schema of its own: the launch is recomputed from the save owner,
 * the trip, the route, the incident and its leg; the record is the V159
 * incident choice. Pure and deterministic: no React, no clock, no unseeded
 * randomness.
 *
 * @example
 * const pilot = pendingSpaceRouteIncidentPilotV1(save.spaceRoutesV159, ship);
 * if (pilot) mount(<ClanShipSpaceBattleV1 seed={pilot.seed} encounterId={pilot.encounterId} enemyName={pilot.enemyName}
 *   onComplete={(battle) => {
 *     const report = spaceRouteIncidentBattleReportV1(battle);
 *     const settled = report && resolveSpaceRouteIncidentBattleV1(save.spaceRoutesV159,
 *       { incidentId: pilot.incidentId, tripId: pilot.tripId, report }, { ownerCreatedAt, ship });
 *     if (settled?.accepted) persist({ spaceRoutesV159: settled.state });
 *   }} />);
 */

/** The three issues every piloted incident maps onto its two sourced choices. */
export type SpaceRouteIncidentOutcomeV1 = "victory" | "retreat" | "defeat";
/** How the issue was reached: the dogfight alone, or the boarding it ended in. */
export type SpaceRouteIncidentViaV1 = "battle" | "boarding-attack" | "boarding-defence";

interface IncidentBattleDef {
  kind: string; enemyClassId: string; enemyName: string; hint: string;
  outcomes: Record<SpaceRouteIncidentOutcomeV1, 0 | 1>; rationale: string;
}
interface IncidentBattleData {
  version: number;
  seedSearchLimit: number;
  incidents: Record<string, IncidentBattleDef>;
  leftAlone: Record<string, string>;
  text: {
    pilot: string; summary: string;
    results: Record<SpaceRouteIncidentOutcomeV1, string>;
    outcomeLine: string; delay: string;
    via: Record<SpaceRouteIncidentViaV1, string>;
    report: string; settle: string; unsettled: string; chooseBlocked: string; loading: string;
  };
}

/** Parsed tuning data (`app/game/data/spaceRouteIncidentBattleV1.json`). Treat as read-only. */
export const SPACE_ROUTE_INCIDENT_BATTLE_DATA_V1 = rawData as unknown as IncidentBattleData;
const D = SPACE_ROUTE_INCIDENT_BATTLE_DATA_V1;

const OUTCOMES: readonly SpaceRouteIncidentOutcomeV1[] = ["victory", "retreat", "defeat"];
const VIAS: readonly SpaceRouteIncidentViaV1[] = ["battle", "boarding-attack", "boarding-defence"];
const BOARDING_OUTCOMES: Readonly<Record<"boarding-attack" | "boarding-defence", readonly ShipBoardingOutcomeIdV1[]>> = {
  "boarding-attack": ["captured", "extracted", "destroyed", "withdrawn", "lost"],
  "boarding-defence": ["repelled", "lost"],
};
const SEED_SEARCH_MAX = 4096;
const filled = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const wholeAmount = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) >= 0;
const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((line, [key, value]) => line.replaceAll(`{${key}}`, String(value)), text);
const isOutcome = (value: unknown): value is SpaceRouteIncidentOutcomeV1 => OUTCOMES.includes(value as SpaceRouteIncidentOutcomeV1);

/**
 * Check the tuning file. Returns human-readable errors; empty means usable.
 *
 * @example
 * assert.deepEqual(validateSpaceRouteIncidentBattleDataV1(), []);
 */
export function validateSpaceRouteIncidentBattleDataV1(data: unknown = rawData): readonly string[] {
  const errors: string[] = [];
  const d = data as IncidentBattleData;
  try {
    if (d.version !== 1) errors.push("version must be 1");
    if (!Number.isInteger(d.seedSearchLimit) || d.seedSearchLimit < 1 || d.seedSearchLimit > SEED_SEARCH_MAX) {
      errors.push(`seedSearchLimit must be an integer from 1 to ${SEED_SEARCH_MAX}`);
    }
    const hulls = SPACE_BATTLE_CONFIG_V1.enemyClasses.map((cls) => cls.id);
    const ids = Object.keys(d.incidents);
    if (ids.length === 0) errors.push("at least one incident is required");
    for (const id of ids) {
      const def = d.incidents[id];
      const at = `incident ${id}`;
      const delays = PROPOSED_INCIDENT_PROFILE_V159[id]?.delayLegs;
      if (!spaceIncidentV159(id) || !delays) { errors.push(`${at}: unknown route incident`); continue; }
      if (!hulls.includes(def.enemyClassId)) errors.push(`${at}: unknown battle hull ${def.enemyClassId}`);
      else if (resolveShipBoardingClassIdV1(def.enemyClassId).fallback) errors.push(`${at}: hull ${def.enemyClassId} has no boarding class`);
      for (const key of ["kind", "enemyName", "hint", "rationale"] as const) if (!filled(def[key])) errors.push(`${at}: ${key} is empty`);
      let mapped = true;
      for (const outcome of OUTCOMES) {
        if (def.outcomes?.[outcome] !== 0 && def.outcomes?.[outcome] !== 1) { errors.push(`${at}: outcomes.${outcome} must be 0 or 1`); mapped = false; }
      }
      if (mapped && !(delays[def.outcomes.victory] <= delays[def.outcomes.retreat] && delays[def.outcomes.retreat] <= delays[def.outcomes.defeat])) {
        errors.push(`${at}: a better outcome must not record a slower choice`);
      }
    }
    for (const [id, reason] of Object.entries(d.leftAlone ?? {})) {
      if (!spaceIncidentV159(id)) errors.push(`leftAlone ${id}: unknown route incident`);
      if (ids.includes(id)) errors.push(`leftAlone ${id}: also mapped`);
      if (!filled(reason)) errors.push(`leftAlone ${id}: reason is empty`);
    }
    for (const key of ["pilot", "summary", "outcomeLine", "delay", "report", "settle", "unsettled", "chooseBlocked", "loading"] as const) {
      if (!filled(d.text[key])) errors.push(`text.${key} is missing`);
    }
    for (const outcome of OUTCOMES) if (!filled(d.text.results?.[outcome])) errors.push(`text.results.${outcome} is missing`);
    for (const via of VIAS) if (!filled(d.text.via?.[via])) errors.push(`text.via.${via} is missing`);
  } catch (error) {
    errors.push(`data could not be read: ${error instanceof Error ? error.message : "unknown"}`);
  }
  return errors;
}

/**
 * The combat profile of a route incident, or `null` when the incident is not
 * a combat and keeps its two buttons alone.
 *
 * @example
 * spaceRouteIncidentBattleProfileV1("SPACE-E05")?.enemyClassId // "rodeur-epine"
 */
export function spaceRouteIncidentBattleProfileV1(incidentId: unknown): Readonly<IncidentBattleDef> | null {
  return typeof incidentId === "string" && Object.hasOwn(D.incidents, incidentId) ? D.incidents[incidentId] : null;
}

/**
 * The sourced choice (0 or 1) an outcome records for an incident; `null` for
 * a non-combat incident or an unknown outcome.
 *
 * @example
 * spaceRouteIncidentBattleOptionV1("SPACE-E34", "retreat") // 1 — « suivre un détour »
 */
export function spaceRouteIncidentBattleOptionV1(incidentId: unknown, outcome: unknown): 0 | 1 | null {
  const profile = spaceRouteIncidentBattleProfileV1(incidentId);
  return profile && isOutcome(outcome) ? profile.outcomes[outcome] : null;
}

/**
 * Battle seed for a text key that makes the battle draw the wanted hull.
 * `ClanShipSpaceBattleV1` takes its hostile class from the seed alone, so the
 * hashed seed is stepped (at most `seedSearchLimit` times) until the class
 * matches; an unknown class returns the hashed seed unchanged.
 *
 * @example
 * createSpaceBattleStateV1(spaceRouteIncidentBattleSeedV1(key, "fregate-braise")).enemy.classId // "fregate-braise"
 */
export function spaceRouteIncidentBattleSeedV1(key: string, enemyClassId: string): number {
  const base = spaceRouteHashV159(key);
  if (!SPACE_BATTLE_CONFIG_V1.enemyClasses.some((cls) => cls.id === enemyClassId)) return base;
  const limit = Math.min(SEED_SEARCH_MAX, Math.max(1, Math.floor(D.seedSearchLimit) || 1));
  for (let step = 0; step < limit; step += 1) {
    const seed = (base + step) >>> 0;
    if (createSpaceBattleStateV1(seed).enemy.classId === enemyClassId) return seed;
  }
  return base;
}

/** The piloted answer offered for the pending incident. Recomputed from the save, never stored. */
export interface SpaceRouteIncidentPilotV1 {
  incidentId: SpaceIncidentIdV159;
  tripId: string;
  routeId: string;
  /** Leg count (`trip.legsDone`) at which the incident waits. */
  atLeg: number;
  /** Authored nature of the combat (`poursuite`, `blocus`). */
  kind: string;
  /** Hostile class of `clanShipSpaceBattleV1.json`. */
  enemyClassId: string;
  enemyName: string;
  /** Seed of `<ClanShipSpaceBattleV1>`; it draws `enemyClassId`. */
  seed: number;
  /** `encounterId` of `<ClanShipSpaceBattleV1>`. */
  encounterId: string;
  /** Sourced choice recorded by each outcome. */
  options: Readonly<Record<SpaceRouteIncidentOutcomeV1, 0 | 1>>;
}

const readState = (raw: unknown): SpaceRoutesStateV159 | null => {
  const owner = (raw as { ownerCreatedAt?: unknown } | null)?.ownerCreatedAt;
  return typeof owner === "string" ? inspectSpaceRoutesV159(raw, owner).state : null;
};

/**
 * The piloted battle offered for the incident waiting on this leg, or `null`:
 * no pending incident, a non-combat incident, an unreadable save, or a ship
 * docked to the Clan Ship (it cannot fly).
 *
 * @example
 * const pilot = pendingSpaceRouteIncidentPilotV1(save.spaceRoutesV159, spacePersonalShipV159(save));
 */
export function pendingSpaceRouteIncidentPilotV1(
  rawRoutes: unknown, ship: Pick<SpacePersonalShipV159, "docked">,
): SpaceRouteIncidentPilotV1 | null {
  if (ship.docked) return null;
  const state = readState(rawRoutes);
  const trip = state?.trip;
  const incident = pendingSpaceIncidentV159(state);
  const profile = spaceRouteIncidentBattleProfileV1(incident?.id);
  if (!state || !trip || !incident || !profile) return null;
  const key = `space-route-incident-battle-v1|${state.ownerCreatedAt}|${trip.tripId}|${trip.routeId}|${incident.id}|${trip.legsDone}`;
  return {
    incidentId: incident.id, tripId: trip.tripId, routeId: trip.routeId, atLeg: trip.legsDone, kind: profile.kind,
    enemyClassId: profile.enemyClassId, enemyName: profile.enemyName,
    seed: spaceRouteIncidentBattleSeedV1(key, profile.enemyClassId),
    encounterId: `route-incident-${incident.id}-${trip.tripId}`, options: { ...profile.outcomes },
  };
}

/** Everything the pilot prompt shows, already in French. */
export interface SpaceRouteIncidentPilotViewV1 {
  /** Label of the third answer. */
  pilot: string;
  hint: string;
  summary: string;
  /** One line per outcome (victory, retreat, defeat): the sourced choice it records. */
  lines: readonly string[];
  settle: string;
  unsettled: string;
  loading: string;
}

/**
 * Texts of the pilot prompt: the hint and where each outcome leads.
 *
 * @example
 * spaceRouteIncidentPilotViewV1(pilot).lines // ["Victoire : « rompre la ligne »", ...]
 */
export function spaceRouteIncidentPilotViewV1(pilot: SpaceRouteIncidentPilotV1): SpaceRouteIncidentPilotViewV1 {
  const incident = spaceIncidentV159(pilot.incidentId);
  const delays = PROPOSED_INCIDENT_PROFILE_V159[pilot.incidentId]?.delayLegs ?? [0, 0];
  return {
    pilot: D.text.pilot, hint: spaceRouteIncidentBattleProfileV1(pilot.incidentId)?.hint ?? "", summary: D.text.summary,
    lines: OUTCOMES.map((outcome) => {
      const option = pilot.options[outcome];
      return fill(D.text.outcomeLine, {
        result: D.text.results[outcome], choice: incident?.choices[option] ?? "",
        delay: delays[option] > 0 ? fill(D.text.delay, { legs: delays[option] }) : "",
      });
    }),
    settle: D.text.settle, unsettled: D.text.unsettled, loading: D.text.loading,
  };
}

/** The issue of a piloted incident, boarding included. This is what gets mapped. */
export interface SpaceRouteIncidentBattleReportV1 {
  outcome: SpaceRouteIncidentOutcomeV1;
  /** Marks of dishonour of the battle plus those of the boarding. */
  dishonour: number;
  via: SpaceRouteIncidentViaV1;
  /** Present only when the actual pilot handoff requested a hull observation. */
  hullLeft?: number;
}

/**
 * Reduce a finished battle — and the on-foot boarding it ended in — to one
 * report. A boarding counts as: safe departure or deck held → victory, grapples
 * cast off → retreat, deck lost → defeat. `boarding` is `null` when the player
 * cast off from the boarding briefing (attack only: a boarded ship must be
 * defended). A victory the clan refuses for dishonour is a retreat, as in the
 * battle itself. Returns `null` for an unreadable or inconsistent result.
 *
 * @example
 * spaceRouteIncidentBattleReportV1(battle)            // dogfight ended on its own
 * spaceRouteIncidentBattleReportV1(battle, boarding)  // dogfight ended in a boarding
 */
export function spaceRouteIncidentBattleReportV1(
  battle: SpaceBattleResultV1, boarding: ShipBoardingResultV1 | null = null,
  options: { observeHull?: boolean } = {},
): SpaceRouteIncidentBattleReportV1 | null {
  if (!battle || typeof battle !== "object" || !wholeAmount(battle.dishonour) ||
      (options.observeHull && (!Number.isSafeInteger(battle.hullLeft) || battle.hullLeft < 0 ||
        battle.hullLeft > 100))) return null;
  let outcome: SpaceRouteIncidentOutcomeV1;
  let dishonour = battle.dishonour;
  let via: SpaceRouteIncidentViaV1 = "battle";
  if (battle.outcome === "boarding-attack" || battle.outcome === "boarding-defence") {
    via = battle.outcome;
    if (boarding === null || boarding === undefined) {
      if (battle.outcome === "boarding-defence") return null;
      outcome = "retreat";
    } else {
      if (typeof boarding !== "object" || !BOARDING_OUTCOMES[battle.outcome].includes(boarding.outcome) || !wholeAmount(boarding.dishonour)) return null;
      if (!validBoardingDepartureV1(boarding)) return null;
      outcome = shipBoardingToEncounterOutcomeV1(boarding.outcome);
      dishonour += boarding.dishonour;
      if (!wholeAmount(dishonour)) return null;
    }
  } else if (isOutcome(battle.outcome)) {
    outcome = battle.outcome;
  } else return null;
  if (outcome === "victory" && dishonour >= SPACE_BATTLE_CONFIG_V1.honour.victoryRefusedAtMarks) outcome = "retreat";
  return { outcome, dishonour, via, ...(options.observeHull ? { hullLeft: battle.hullLeft } : {}) };
}

/** The battle's answer to an incident. `incidentId` and `tripId` bind it to the incident that was fought. */
export interface SpaceRouteIncidentBattleResolutionV1 {
  incidentId: string;
  tripId: string;
  report: SpaceRouteIncidentBattleReportV1;
}

export interface SpaceRouteIncidentBattleResultV1 {
  accepted: boolean;
  /** Routes state to save: the incident answered when accepted, the readable input otherwise. */
  state: SpaceRoutesStateV159 | null;
  /** Sourced choice that was recorded; `null` when refused. */
  option: 0 | 1 | null;
  /** Legs that choice added to the trip. */
  delayLegs: number;
  message: string;
}

/**
 * Record the fought incident: the report's outcome names one of the two
 * sourced choices, written through the same `choose` action as its button, so
 * the saved state is identical. Nothing is mutated: save `state` when
 * `accepted`. An incident is answered once; a report for another trip or
 * incident, or for a docked ship, is refused.
 *
 * @example
 * resolveSpaceRouteIncidentBattleV1(save.spaceRoutesV159,
 *   { incidentId: pilot.incidentId, tripId: pilot.tripId, report }, { ownerCreatedAt: save.createdAt, ship })
 */
export function resolveSpaceRouteIncidentBattleV1(
  rawRoutes: unknown, resolution: SpaceRouteIncidentBattleResolutionV1, context: SpaceRoutesContextV159,
): SpaceRouteIncidentBattleResultV1 {
  const inspected = inspectSpaceRoutesV159(rawRoutes, context.ownerCreatedAt).state;
  const deny = (message: string): SpaceRouteIncidentBattleResultV1 =>
    ({ accepted: false, state: inspected, option: null, delayLegs: 0, message });
  const pilot = pendingSpaceRouteIncidentPilotV1(inspected, context.ship);
  if (!pilot) return deny("Aucun incident de combat n’attend de réponse à cette étape.");
  if (!resolution || typeof resolution !== "object" || resolution.incidentId !== pilot.incidentId || resolution.tripId !== pilot.tripId) {
    return deny("Ce rapport ne correspond pas à l’incident de cette étape.");
  }
  const report = resolution.report;
  if (!report || typeof report !== "object" || !isOutcome(report.outcome) || !wholeAmount(report.dishonour) ||
      !VIAS.includes(report.via) ||
      (report.hullLeft !== undefined && (!Number.isSafeInteger(report.hullLeft) ||
        report.hullLeft < 0 || report.hullLeft > 100))) {
    return deny("Rapport de combat ou d'intégrité de coque illisible : l’incident reste en attente.");
  }
  const option = pilot.options[report.outcome];
  const chosen = actSpaceRoutesV159(inspected, { kind: "choose", option }, context);
  if (!chosen.accepted || !chosen.state) return deny(chosen.message);
  let state = chosen.state;
  let hullNote = '';
  if (report.hullLeft !== undefined && context.ship.owned && context.ship.instanceId) {
    const recorded = recordRouteBattleHullV159(chosen.state, context, {
      tripId: pilot.tripId, incidentId: pilot.incidentId, hullLeft: report.hullLeft,
    });
    if (!recorded) return deny("Le bilan de coque n’a pas pu être lié à cette instance acquise. L’incident reste en attente.");
    state = recorded;
    hullNote = ` Coque constatée à ${report.hullLeft} %, sans réparation automatique.`;
  }
  const told = fill(D.text.report, { via: D.text.via[report.via], enemy: pilot.enemyName, result: D.text.results[report.outcome].toLowerCase() });
  return {
    accepted: true, state, option,
    delayLegs: PROPOSED_INCIDENT_PROFILE_V159[pilot.incidentId]?.delayLegs[option] ?? 0,
    message: `${told} ${chosen.message}${hullNote}`,
  };
}

/**
 * Refusal message when a button choice would overwrite a fought battle whose
 * report is not saved yet (`unsettled`), `null` when the action may proceed.
 * Call before `actSpaceRoutesV159`.
 *
 * @example
 * const held = spaceRouteIncidentChooseBlockedV1(save.spaceRoutesV159, action, unsavedReportOwner, ship);
 * if (held) return refuse(held);
 */
export function spaceRouteIncidentChooseBlockedV1(
  rawRoutes: unknown, action: Pick<SpaceRoutesActionV159, "kind">,
  unsettled: Pick<SpaceRouteIncidentPilotV1, "incidentId" | "tripId"> | null, ship: Pick<SpacePersonalShipV159, "docked">,
): string | null {
  if (action.kind !== "choose" || !unsettled) return null;
  const pilot = pendingSpaceRouteIncidentPilotV1(rawRoutes, ship);
  return pilot && pilot.incidentId === unsettled.incidentId && pilot.tripId === unsettled.tripId ? D.text.chooseBlocked : null;
}
