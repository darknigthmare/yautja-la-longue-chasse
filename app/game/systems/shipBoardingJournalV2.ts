import type { ShipBoardingOutcomeIdV1, ShipBoardingResultV1 } from "./shipBoardingV1";
import { CARGO_LOG_CAPTIVE_V19, CARGO_LOG_SECONDS_V19, type BoardingCargoReturnV19 } from "./shipBoardingCargoLogV19";
import { spaceRouteV159 } from "./spaceRoutesV159";

/**
 * An additive, bounded, owner-scoped journal for encounters actually concluded
 * on an interstellar route. This is a historical record, NOT a ship inventory.
 * No claim of fleet ownership is made by a "prize" until a shipyard accepts it.
 */
export interface ShipBoardingJournalEntryV2 {
  tripId: string;
  contactId: string;
  shipClassId: string;
  shipName: string;
  /** Optional for archived V2 reports, real journey geometry when present. */
  routeId?: string;
  atLeg?: number;
  fromSystemId?: string;
  toSystemId?: string;
  approach: "stealth" | "assault";
  outcome: ShipBoardingOutcomeIdV1;
  fate: "prize" | "spared" | "destroyed" | "undetermined" | null;
  dishonour: number;
  marksDelta: number;
  escapeSeconds: number | null;
  escapeIntegrity: number | null;
  sabotageMethod: "overload" | "charges" | "delayed" | null;
  /** Optional for historical reports before real HuntCanvas alerts were exposed. */
  hostileAlertsV2?: number;
  /** Side-run completion facts, separate from the hunt's recorded kills. */
  contactsEvadedV3?: number;
  contactsRepelledV3?: number;
  /** V5: actual sustained operation at the reactor console, not a menu cancellation. */
  reactorDisarmedV5?: true;
  /** Reported by the actual V6 crew scene; never inferred from ship crew text. */
  crewExtractedV6?: number;
  crewMissingV6?: number;
  /** V10: counted ORIGINAL captive bodies only, never hypothetical victims. */
  captivesRescuedV10?: number;
  captivesMissingV10?: number;
  captivesDeadV10?: number;
  /** A receipt at the player's ship, separate from recruitment and fleet rights. */
  cargoReceptionV19?: BoardingCargoReturnV19 & { version: 1; captiveId: string };
}
export interface ShipBoardingJournalV2 {
  version: 1;
  ownerCreatedAt: string;
  entries: ShipBoardingJournalEntryV2[];
}
export type ShipBoardingJournalInspectionV2 = {
  status: "absent" | "valid" | "future-version" | "invalid-save";
  state: ShipBoardingJournalV2 | null;
};
export const SHIP_BOARDING_JOURNAL_LIMIT_V2 = 40;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TRIP = /^voyage-v159-[1-9][0-9]*$/;
const validInteger = (v: unknown, low: number, high: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= low && v <= high;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const hasOnly = (v: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(v).length === keys.length && keys.every(key => Object.hasOwn(v, key));
const ENTRY_KEYS = [
  "tripId", "contactId", "shipClassId", "shipName", "approach", "outcome",
  "fate", "dishonour", "marksDelta", "escapeSeconds", "escapeIntegrity", "sabotageMethod",
] as const;
const OUTCOMES: readonly string[] = ["captured", "destroyed", "extracted", "repelled", "lost", "withdrawn"];
const FATES: readonly unknown[] = ["prize", "spared", "destroyed", "undetermined", null];
const METHODS: readonly unknown[] = ["overload", "charges", "delayed", null];

function validEntry(raw: unknown): raw is ShipBoardingJournalEntryV2 {
  if (!record(raw) || !ENTRY_KEYS.every(key => Object.hasOwn(raw, key)) ||
      Object.keys(raw).some(key => !ENTRY_KEYS.includes(key as typeof ENTRY_KEYS[number]) &&
        !["hostileAlertsV2", "contactsEvadedV3", "contactsRepelledV3",
          "routeId", "atLeg", "fromSystemId", "toSystemId", "reactorDisarmedV5",
          "crewExtractedV6", "crewMissingV6",
          "captivesRescuedV10","captivesMissingV10","captivesDeadV10","cargoReceptionV19"].includes(key))) return false;
  const hasRouteFields = ["routeId", "atLeg", "fromSystemId", "toSystemId"]
    .filter(key => Object.hasOwn(raw, key)).length;
  if (hasRouteFields !== 0 && hasRouteFields !== 4) return false;
  if (hasRouteFields === 4) {
    const route = typeof raw.routeId === "string" ? spaceRouteV159(raw.routeId) : null;
    if (!route || !validInteger(raw.atLeg, 1, Math.max(1, route.legs - 1)) ||
        typeof raw.fromSystemId !== "string" || typeof raw.toSystemId !== "string" ||
        !route.systems.includes(raw.fromSystemId) || !route.systems.includes(raw.toSystemId) ||
        raw.fromSystemId === raw.toSystemId) return false;
  }
  if (Object.hasOwn(raw, "hostileAlertsV2") && !validInteger(raw.hostileAlertsV2, 0, 10000)) return false;
  const hasCrewCountV6 = Object.hasOwn(raw, "crewExtractedV6");
  if (hasCrewCountV6 !== Object.hasOwn(raw, "crewMissingV6") ||
      (hasCrewCountV6 && (!validInteger(raw.crewExtractedV6, 0, 2) ||
        !validInteger(raw.crewMissingV6, 0, 2) ||
        (raw.crewExtractedV6 as number) + (raw.crewMissingV6 as number) !== 2))) return false;
  const captiveKeys=["captivesRescuedV10","captivesMissingV10","captivesDeadV10"];
  const captiveCount=captiveKeys.filter(k=>Object.hasOwn(raw,k)).length;
  if(captiveCount!==0&&captiveCount!==3)return false;
  if(captiveCount===3){
    if(!validInteger(raw.captivesRescuedV10,0,3)||
       !validInteger(raw.captivesMissingV10,0,3)||
       !validInteger(raw.captivesDeadV10,0,3)||
       (raw.captivesRescuedV10 as number)+(raw.captivesMissingV10 as number)+
         (raw.captivesDeadV10 as number)>3||
       (raw.captivesRescuedV10 as number)+(raw.captivesMissingV10 as number)+
         (raw.captivesDeadV10 as number)<1)return false;
  }
  if (Object.hasOwn(raw, "cargoReceptionV19")) {
    const cargo = raw.cargoReceptionV19;
    if (!record(cargo) || !hasOnly(cargo, ["version", "captiveId", "captiveHealth", "copiedAt", "elapsed", "separation"]) ||
        cargo.version !== 1 || cargo.captiveId !== CARGO_LOG_CAPTIVE_V19 || raw.shipClassId !== "barge-ecorcheuse" ||
        hasRouteFields !== 4 || captiveCount !== 3 || raw.outcome === "lost" || raw.outcome === "repelled" ||
        Number(raw.captivesRescuedV10) + Number(raw.captivesMissingV10) + Number(raw.captivesDeadV10) !== 1 ||
        (cargo.captiveHealth === null ? raw.captivesRescuedV10 !== 0 :
          raw.captivesRescuedV10 !== 1 || typeof cargo.captiveHealth !== "number" ||
          !Number.isFinite(cargo.captiveHealth) || cargo.captiveHealth < 0 || cargo.captiveHealth > 60) ||
        !validInteger(cargo.separation, 250, 100_000) || typeof cargo.elapsed !== "number" ||
        !Number.isFinite(cargo.elapsed) || cargo.elapsed > 100_000 || cargo.elapsed < cargo.separation / 345 ||
        (cargo.copiedAt !== null && (typeof cargo.copiedAt !== "number" || !Number.isFinite(cargo.copiedAt) ||
          cargo.copiedAt < CARGO_LOG_SECONDS_V19 || cargo.copiedAt > cargo.elapsed - cargo.separation / 345))) return false;
  }
  if (Object.hasOwn(raw, "reactorDisarmedV5") && (raw.reactorDisarmedV5 !== true ||
      raw.outcome !== "extracted" || raw.fate !== "spared" || raw.sabotageMethod !== null)) return false;
  if (Object.hasOwn(raw, "contactsEvadedV3") && !validInteger(raw.contactsEvadedV3, 0, 30)) return false;
  if (Object.hasOwn(raw, "contactsRepelledV3") && !validInteger(raw.contactsRepelledV3, 0, 30)) return false;
  if (typeof raw.tripId !== "string" || !TRIP.test(raw.tripId) ||
      typeof raw.contactId !== "string" || !ID.test(raw.contactId) || raw.contactId.length > 100 ||
      typeof raw.shipClassId !== "string" || !ID.test(raw.shipClassId) || raw.shipClassId.length > 80 ||
      typeof raw.shipName !== "string" || !raw.shipName.trim() || raw.shipName.length > 100 ||
      (raw.approach !== "stealth" && raw.approach !== "assault") ||
      !OUTCOMES.includes(String(raw.outcome)) || !FATES.includes(raw.fate) || !METHODS.includes(raw.sabotageMethod) ||
      !validInteger(raw.dishonour, 0, 1_000_000) ||
      !validInteger(raw.marksDelta, -1_000_000_000, 1_000_000_000) ||
      !(raw.escapeSeconds === null || validInteger(raw.escapeSeconds, 0, 100_000)) ||
      !(raw.escapeIntegrity === null || validInteger(raw.escapeIntegrity, 0, 100))) return false;
  // Disjoint outcomes must not masquerade as a captured or destroyed ship.
  if (raw.outcome === "destroyed" && raw.fate !== "destroyed") return false;
  if (raw.outcome === "extracted" && raw.fate !== "spared") return false;
  if (raw.outcome === "captured" && raw.fate !== "prize" && raw.fate !== null) return false;
  if (raw.outcome === "repelled" && raw.fate !== null) return false;
  return true;
}

/** Reject foreign owners, future schemas and inconsistent records on import. */
export function inspectShipBoardingJournalV2(raw: unknown, ownerCreatedAt: string): ShipBoardingJournalInspectionV2 {
  if (raw == null) return { status: "absent", state: null };
  if (record(raw) && typeof raw.version === "number" && raw.version > 1) {
    return { status: "future-version", state: null };
  }
  const invalid: ShipBoardingJournalInspectionV2 = { status: "invalid-save", state: null };
  if (!record(raw) || !hasOnly(raw, ["version", "ownerCreatedAt", "entries"]) ||
      raw.version !== 1 || typeof ownerCreatedAt !== "string" || !ownerCreatedAt ||
      raw.ownerCreatedAt !== ownerCreatedAt || !Array.isArray(raw.entries) ||
      raw.entries.length > SHIP_BOARDING_JOURNAL_LIMIT_V2 || !raw.entries.every(validEntry)) return invalid;
  const seen = new Set<string>();
  for (const entry of raw.entries) {
    const key = entry.tripId + ":" + entry.contactId;
    if (seen.has(key)) return invalid;
    seen.add(key);
  }
  return { status: "valid", state: {
    version: 1, ownerCreatedAt,
    entries: raw.entries.map(entry => ({ ...entry,
      ...(entry.cargoReceptionV19 ? { cargoReceptionV19: { ...entry.cargoReceptionV19 } } : {}),
    })) as ShipBoardingJournalEntryV2[],
  } };
}

export interface ShipBoardingJournalRecordV2 {
  tripId: string;
  contactId: string;
  shipClassId: string;
  shipName: string;
  routeId?: string;
  atLeg?: number;
  fromSystemId?: string;
  toSystemId?: string;
  result: ShipBoardingResultV1;
  marksDelta: number;
}

/**
 * Returns null when the journal is stale/corrupt or the same encounter was
 * already recorded inconsistently. Never replaces a previous committed result.
 * The caller must write journal, route and clan marks in ONE save transaction.
 */
export function appendShipBoardingJournalV2(
  raw: unknown, ownerCreatedAt: string, recordInput: ShipBoardingJournalRecordV2,
): ShipBoardingJournalV2 | null {
  const inspected = inspectShipBoardingJournalV2(raw, ownerCreatedAt);
  if (inspected.status !== "absent" && inspected.status !== "valid") return null;
  const entry: ShipBoardingJournalEntryV2 = {
    tripId: recordInput.tripId,
    contactId: recordInput.contactId,
    shipClassId: recordInput.shipClassId,
    shipName: recordInput.shipName,
    ...(recordInput.routeId === undefined ? {} : {
      routeId: recordInput.routeId,
      atLeg: recordInput.atLeg,
      fromSystemId: recordInput.fromSystemId,
      toSystemId: recordInput.toSystemId,
    }),
    approach: recordInput.result.approach ?? "assault",
    outcome: recordInput.result.outcome,
    fate: recordInput.result.shipFate ?? null,
    dishonour: recordInput.result.dishonour,
    marksDelta: recordInput.marksDelta,
    escapeSeconds: recordInput.result.escapeSeconds ?? null,
    escapeIntegrity: recordInput.result.escapeIntegrity ?? null,
    sabotageMethod: recordInput.result.sabotageMethod ?? null,
    ...(recordInput.result.reactorDisarmedV5 === true ? { reactorDisarmedV5: true as const } : {}),
    ...(recordInput.result.boardingCrewOutcomeV6 ? {
      crewExtractedV6: recordInput.result.boardingCrewOutcomeV6.extracted.length,
      crewMissingV6: recordInput.result.boardingCrewOutcomeV6.leftBehind.length,
    } : {}),
    ...(recordInput.result.boardingCaptivesOutcomeV10 ? {
      captivesRescuedV10:recordInput.result.boardingCaptivesOutcomeV10.rescued.length,
      captivesMissingV10:recordInput.result.boardingCaptivesOutcomeV10.missing.length,
      captivesDeadV10:recordInput.result.boardingCaptivesOutcomeV10.dead.length,
    } : {}),
    ...(recordInput.result.cargoReturnV19 ? { cargoReceptionV19: {
      ...recordInput.result.cargoReturnV19, version: 1 as const, captiveId: CARGO_LOG_CAPTIVE_V19,
    } } : {}),
    ...(recordInput.result.hostileAlertsV2 === undefined ? {} :
      { hostileAlertsV2: recordInput.result.hostileAlertsV2 }),
    ...(recordInput.result.returnContactsV3 === undefined ? {} : {
      contactsEvadedV3: recordInput.result.returnContactsV3.evaded,
      contactsRepelledV3: recordInput.result.returnContactsV3.repelled,
    }),
  };
  if (!validEntry(entry)) return null;
  const previous = inspected.state?.entries ?? [];
  const existing = previous.find(value => value.tripId === entry.tripId && value.contactId === entry.contactId);
  if (existing) {
    if (JSON.stringify(existing) !== JSON.stringify(entry)) return null;
    return inspected.state;
  }
  const entries = [...previous, entry].slice(-SHIP_BOARDING_JOURNAL_LIMIT_V2);
  return { version: 1, ownerCreatedAt, entries };
}
