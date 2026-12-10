/** Wolf field consumables: the depot owns idle stock, native arsenal slots own
 * carried doses. Returned values are drafts until the campaign owner commits
 * them together. No storage, clock, scene singleton or automatic refill. */
import { ARSENAL_RUNTIME_SCHEMA_VERSION, effectiveGearStats,
  type ArsenalRuntimeState } from "./arsenal";
import type { FieldGadgetIdV1 } from "./fieldGadgetsV1";

export type FieldSupplyIdV3 = FieldGadgetIdV1;
export type FieldSupplyAmountsV3 = Record<FieldSupplyIdV3, number>;
export interface FieldSupplyLeaseV3 {
  ownerCreatedAt: string; serial: number; runId: string; missionId: string;
}
export interface FieldSupplySlotV3 {
  slotIndex: 0 | 1; gearId: FieldSupplyIdV3; maxCharges: number; charges: number;
}
export interface FieldSupplyFlightV3 {
  version: 3; lease: FieldSupplyLeaseV3; slots: FieldSupplySlotV3[];
}
export interface FieldSupplyReportV3 extends FieldSupplyFlightV3 {
  outcome: "extracted" | "abandoned" | "failed";
}
export interface FieldSupplyV3 {
  version: 3; ownerCreatedAt: string; revision: number; legacyImported: true;
  supplies: FieldSupplyAmountsV3; activeSortie: FieldSupplyFlightV3 | null;
  nextSortieSerial: number;
  lastReturn: { report: FieldSupplyReportV3; forfeited: boolean } | null;
}
export interface FieldSupplyAccessV3 {
  ownerCreatedAt: string; unlockedGearIds: readonly string[]; capacities: FieldSupplyAmountsV3;
}
export interface FieldSupplyFacilityContextV3 extends FieldSupplyAccessV3 {
  roomId: string; locationId: string; ownerDistancePx: number;
  active: boolean; accessible: boolean; paused: boolean;
  /** Includes an old V1 hunt that has no field-supply lease. */
  huntActive: boolean;
}
export interface FieldSupplyRestockCommandV3 {
  gearId: FieldSupplyIdV3; quantity: number; expectedRevision: number;
}
export type FieldSupplyRefusalV3 = "invalid-state" | "foreign-owner" | "invalid-command" |
  "stale-command" | "not-at-facility" | "too-far" | "suspended" | "sortie-active" |
  "locked-gear" | "capacity-exceeded" | "insufficient-clan-marks" | "invalid-balance" |
  "foreign-sortie" | "invalid-report" | "counter-exhausted";
export interface FieldSupplyQuoteV3 {
  ok: boolean; reason: FieldSupplyRefusalV3 | null; cost: number; quantity: number; message: string;
}
export interface FieldSupplyMutationV3 {
  ok: boolean; reason: FieldSupplyRefusalV3 | null; state: FieldSupplyV3;
  repeated: boolean; message: string;
}
export const FIELD_SUPPLY_IDS_V3: readonly FieldSupplyIdV3[] = Object.freeze(["wolf-trace-syringe", "wolf-cleaner"]);
/** These prices and reach are La Longue Chasse game design, not film specifications. */
export const FIELD_SUPPLY_RULES_V3 = Object.freeze({ roomId: "reconnaissance",
  locationId: "clan-ship:reconnaissance", reach: 64,
  unitCosts: Object.freeze({ "wolf-trace-syringe": 2, "wolf-cleaner": 3 }),
});
const MAX_COUNTER = 1_000_000_000;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const integer = (v: unknown, min = 0, max = MAX_COUNTER): v is number => Number.isSafeInteger(v) && finite(v) && v >= min && v <= max;
const id = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 240 && !/[\u0000-\u001f\u007f]/.test(v);
export const isFieldSupplyIdV3 = (v: unknown): v is FieldSupplyIdV3 => FIELD_SUPPLY_IDS_V3.includes(v as FieldSupplyIdV3);
const maximum = (gearId: FieldSupplyIdV3) => effectiveGearStats(gearId, 2, "hunter").maxCharges;
const minimum = (gearId: FieldSupplyIdV3) => effectiveGearStats(gearId, 0, "hunter").maxCharges;
const emptyAmounts = (): FieldSupplyAmountsV3 => ({ "wolf-trace-syringe": 0, "wolf-cleaner": 0 });
function capacitiesValid(raw: unknown): raw is FieldSupplyAmountsV3 {
  return object(raw) && FIELD_SUPPLY_IDS_V3.every(gearId => integer(raw[gearId], minimum(gearId), maximum(gearId)));
}
function accessValid(raw: FieldSupplyAccessV3): boolean {
  return !!raw && id(raw.ownerCreatedAt) && Array.isArray(raw.unlockedGearIds) && capacitiesValid(raw.capacities);
}
export function isFieldSupplyLeaseV3(raw: unknown, ownerCreatedAt?: string): raw is FieldSupplyLeaseV3 {
  return object(raw) && id(raw.ownerCreatedAt) && (!ownerCreatedAt || raw.ownerCreatedAt === ownerCreatedAt) &&
    integer(raw.serial, 1, MAX_COUNTER - 1) && id(raw.runId) && id(raw.missionId);
}
export function sameFieldSupplyLeaseV3(a: FieldSupplyLeaseV3, b: FieldSupplyLeaseV3): boolean {
  return a.ownerCreatedAt === b.ownerCreatedAt && a.serial === b.serial && a.runId === b.runId && a.missionId === b.missionId;
}
function slotsValid(raw: unknown): raw is FieldSupplySlotV3[] {
  if (!Array.isArray(raw) || raw.length > 2) return false;
  const seen = new Set<string>(); let previousIndex = -1;
  return raw.every(slot => {
    if (!object(slot) || (slot.slotIndex !== 0 && slot.slotIndex !== 1) || slot.slotIndex <= previousIndex ||
      !isFieldSupplyIdV3(slot.gearId) || seen.has(slot.gearId) ||
      !integer(slot.maxCharges, minimum(slot.gearId), maximum(slot.gearId)) || !integer(slot.charges, 0, slot.maxCharges)) return false;
    seen.add(slot.gearId); previousIndex = slot.slotIndex; return true;
  });
}
export function isFieldSupplyFlightV3(raw: unknown, ownerCreatedAt?: string, missionId?: string): raw is FieldSupplyFlightV3 {
  return object(raw) && raw.version === 3 && isFieldSupplyLeaseV3(raw.lease, ownerCreatedAt) &&
    (!missionId || raw.lease.missionId === missionId) && slotsValid(raw.slots);
}
export function isFieldSupplyReportV3(raw: unknown, ownerCreatedAt?: string): raw is FieldSupplyReportV3 {
  return isFieldSupplyFlightV3(raw, ownerCreatedAt) && object(raw) && ["extracted", "abandoned", "failed"].includes(String(raw.outcome));
}
export function cloneFieldSupplyFlightV3(flight: FieldSupplyFlightV3): FieldSupplyFlightV3 {
  return { version: 3, lease: { ...flight.lease }, slots: flight.slots.map(slot => ({ ...slot })) };
}
export function cloneFieldSupplyReportV3(report: FieldSupplyReportV3): FieldSupplyReportV3 {
  return { ...cloneFieldSupplyFlightV3(report), outcome: report.outcome };
}
const sameSlots = (a: FieldSupplySlotV3[], b: FieldSupplySlotV3[], compareCharges = true) => a.length === b.length &&
  a.every((slot, index) => slot.slotIndex === b[index].slotIndex && slot.gearId === b[index].gearId &&
    slot.maxCharges === b[index].maxCharges && (!compareCharges || slot.charges === b[index].charges));
export function sameFieldSupplyFlightV3(a: FieldSupplyFlightV3, b: FieldSupplyFlightV3): boolean {
  return sameFieldSupplyLeaseV3(a.lease, b.lease) && sameSlots(a.slots, b.slots);
}
export function isFieldSupplyV3(raw: unknown, ownerCreatedAt?: string): raw is FieldSupplyV3 {
  if (!object(raw) || raw.version !== 3 || !id(raw.ownerCreatedAt) || (ownerCreatedAt && raw.ownerCreatedAt !== ownerCreatedAt) ||
    raw.legacyImported !== true || !integer(raw.revision) || !integer(raw.nextSortieSerial, 1) || !object(raw.supplies) ||
    Object.keys(raw.supplies).length !== FIELD_SUPPLY_IDS_V3.length ||
    !FIELD_SUPPLY_IDS_V3.every(gearId => integer((raw.supplies as Record<string, unknown>)[gearId], 0, maximum(gearId)))) return false;
  if (raw.activeSortie !== null) {
    if (!isFieldSupplyFlightV3(raw.activeSortie, raw.ownerCreatedAt) || raw.activeSortie.lease.serial !== raw.nextSortieSerial - 1 ||
      raw.activeSortie.slots.some(slot => Number((raw.supplies as Record<string, unknown>)[slot.gearId]) + slot.charges > maximum(slot.gearId))) return false;
  }
  if (raw.lastReturn !== null && (!object(raw.lastReturn) || !isFieldSupplyReportV3(raw.lastReturn.report, raw.ownerCreatedAt) ||
    typeof raw.lastReturn.forfeited !== "boolean" || raw.lastReturn.report.lease.serial >= raw.nextSortieSerial ||
    (raw.activeSortie && raw.lastReturn.report.lease.serial >= (raw.activeSortie as FieldSupplyFlightV3).lease.serial) ||
    (raw.lastReturn.forfeited && (raw.lastReturn.report.outcome !== "abandoned" || raw.lastReturn.report.slots.some(slot => slot.charges !== 0))))) return false;
  return true;
}
export function cloneFieldSupplyV3(state: FieldSupplyV3): FieldSupplyV3 {
  return { ...state, supplies: { ...state.supplies }, activeSortie: state.activeSortie ? cloneFieldSupplyFlightV3(state.activeSortie) : null,
    lastReturn: state.lastReturn ? { report: cloneFieldSupplyReportV3(state.lastReturn.report), forfeited: state.lastReturn.forfeited } : null };
}
export function restoreFieldSupplyV3(raw: unknown, ownerCreatedAt: string): FieldSupplyV3 | null {
  return isFieldSupplyV3(raw, ownerCreatedAt) ? cloneFieldSupplyV3(raw) : null;
}
export function fieldSupplyRefusalTextV3(reason: FieldSupplyRefusalV3): string {
  return ({ "invalid-state": "Le registre des consommables est invalide ; les réserves sont conservées.",
    "foreign-owner": "Ce registre appartient à une autre campagne.", "invalid-command": "La demande de ravitaillement est invalide.",
    "stale-command": "Le stock a changé ; relis la mallette avant de réessayer.", "not-at-facility": "Rejoins la mallette de la baie de reconnaissance.",
    "too-far": "Approche-toi de la mallette pour prendre des doses.", "suspended": "Le ravitaillement est suspendu.",
    "sortie-active": "Termine la chasse en cours avant de ravitailler la mallette.", "locked-gear": "Ce gadget n’est pas encore débloqué.",
    "capacity-exceeded": "La quantité dépasse la capacité de ce gadget.", "insufficient-clan-marks": "Marques de clan insuffisantes.",
    "invalid-balance": "Le solde de marques de clan est invalide.", "foreign-sortie": "Le contrat ne correspond pas à la sortie active.",
    "invalid-report": "Les doses restantes ne correspondent pas aux consommables emportés.",
    "counter-exhausted": "Le registre a atteint sa limite de suivi." } as const)[reason];
}
const mutation = (state: FieldSupplyV3, reason: FieldSupplyRefusalV3 | null, message = "", repeated = false): FieldSupplyMutationV3 =>
  ({ ok: reason === null, reason, state, repeated, message: reason ? fieldSupplyRefusalTextV3(reason) : message });

/** Absence alone permits one historical allocation. Unlocks and upgrades after
 * this migration never replenish the ledger; they only permit paid restocking. */
export function initializeFieldSupplyV3(raw: unknown, access: FieldSupplyAccessV3): {
  ok: boolean; state: FieldSupplyV3 | null; migrated: boolean; reason: FieldSupplyRefusalV3 | null; message: string;
} {
  const refusal = (reason: FieldSupplyRefusalV3) => ({ ok: false, state: null, migrated: false, reason, message: fieldSupplyRefusalTextV3(reason) });
  if (!accessValid(access)) return refusal("invalid-command");
  if (raw !== undefined) {
    const restored = restoreFieldSupplyV3(raw, access.ownerCreatedAt);
    return restored ? { ok: true, state: restored, migrated: false, reason: null, message: "Registre des consommables chargé." } : refusal("invalid-state");
  }
  const supplies = emptyAmounts();
  for (const gearId of FIELD_SUPPLY_IDS_V3) if (access.unlockedGearIds.includes(gearId)) supplies[gearId] = access.capacities[gearId];
  return { ok: true, migrated: true, reason: null, message: "Dotation historique prête à être enregistrée une seule fois.",
    state: { version: 3, ownerCreatedAt: access.ownerCreatedAt, revision: 0, legacyImported: true, supplies,
      activeSortie: null, nextSortieSerial: 1, lastReturn: null } };
}

export function quoteFieldSupplyRestockV3(state: FieldSupplyV3, command: FieldSupplyRestockCommandV3,
  context: FieldSupplyFacilityContextV3, clanMarks: number): FieldSupplyQuoteV3 {
  const refused = (reason: FieldSupplyRefusalV3): FieldSupplyQuoteV3 => ({ ok: false, reason, cost: 0, quantity: 0, message: fieldSupplyRefusalTextV3(reason) });
  if (!isFieldSupplyV3(state)) return refused("invalid-state");
  if (!accessValid(context) || !command || !isFieldSupplyIdV3(command.gearId) || !integer(command.quantity, 1, maximum(command.gearId)) ||
    !integer(command.expectedRevision)) return refused("invalid-command");
  if (context.ownerCreatedAt !== state.ownerCreatedAt) return refused("foreign-owner");
  if (command.expectedRevision !== state.revision) return refused("stale-command");
  if (state.revision >= MAX_COUNTER) return refused("counter-exhausted");
  if (context.roomId !== FIELD_SUPPLY_RULES_V3.roomId || context.locationId !== FIELD_SUPPLY_RULES_V3.locationId) return refused("not-at-facility");
  if (!finite(context.ownerDistancePx) || context.ownerDistancePx < 0 || context.ownerDistancePx > FIELD_SUPPLY_RULES_V3.reach) return refused("too-far");
  if (context.active !== true || context.accessible !== true || context.paused !== false) return refused("suspended");
  if (state.activeSortie || context.huntActive !== false) return refused("sortie-active");
  if (!context.unlockedGearIds.includes(command.gearId)) return refused("locked-gear");
  if (!integer(clanMarks, 0, Number.MAX_SAFE_INTEGER)) return refused("invalid-balance");
  if (state.supplies[command.gearId] + command.quantity > context.capacities[command.gearId]) return refused("capacity-exceeded");
  const cost = command.quantity * FIELD_SUPPLY_RULES_V3.unitCosts[command.gearId];
  if (clanMarks < cost) return refused("insufficient-clan-marks");
  return { ok: true, reason: null, cost, quantity: command.quantity, message: `${command.quantity} dose(s) préparée(s) pour ${cost} marques de clan.` };
}
export function applyFieldSupplyRestockV3(state: FieldSupplyV3, command: FieldSupplyRestockCommandV3,
  context: FieldSupplyFacilityContextV3, clanMarks: number): FieldSupplyQuoteV3 & { state: FieldSupplyV3; clanMarks: number } {
  const quote = quoteFieldSupplyRestockV3(state, command, context, clanMarks);
  if (!quote.ok) return { ...quote, state, clanMarks };
  const next = cloneFieldSupplyV3(state); next.supplies[command.gearId] += command.quantity; next.revision++;
  return { ...quote, state: next, clanMarks: clanMarks - quote.cost };
}

export function startFieldSupplySortieV3(state: FieldSupplyV3, request: {
  ownerCreatedAt: string; runId: string; missionId: string; expectedRevision: number;
  slots: readonly { slotIndex: 0 | 1; gearId: FieldSupplyIdV3; maxCharges: number }[];
}): FieldSupplyMutationV3 & { flight: FieldSupplyFlightV3 | null } {
  const refuse = (reason: FieldSupplyRefusalV3) => ({ ...mutation(state, reason), flight: null });
  if (!isFieldSupplyV3(state)) return refuse("invalid-state");
  if (request.ownerCreatedAt !== state.ownerCreatedAt) return refuse("foreign-owner");
  if (!id(request.runId) || !id(request.missionId) || !integer(request.expectedRevision) || !Array.isArray(request.slots) ||
    !slotsValid(request.slots.map(slot => ({ ...slot, charges: 0 })))) return refuse("invalid-command");
  if (state.activeSortie) {
    const active = state.activeSortie;
    if (active.lease.runId !== request.runId || active.lease.missionId !== request.missionId ||
      !sameSlots(active.slots, request.slots.map(slot => ({ ...slot, charges: 0 })), false)) return refuse("sortie-active");
    return { ...mutation(cloneFieldSupplyV3(state), null, "Cette dotation est déjà embarquée.", true), flight: cloneFieldSupplyFlightV3(active) };
  }
  if (request.expectedRevision !== state.revision) return refuse("stale-command");
  if (state.revision >= MAX_COUNTER || state.nextSortieSerial >= MAX_COUNTER) return refuse("counter-exhausted");
  // A repeated callback after settlement must not reopen an old sortie.
  if (state.lastReturn?.report.lease.runId === request.runId) return refuse("foreign-sortie");
  const next = cloneFieldSupplyV3(state);
  const flight: FieldSupplyFlightV3 = { version: 3, lease: { ownerCreatedAt: state.ownerCreatedAt, serial: state.nextSortieSerial,
    runId: request.runId, missionId: request.missionId }, slots: request.slots.map((slot: Omit<FieldSupplySlotV3, "charges">) => ({ ...slot,
      charges: Math.min(next.supplies[slot.gearId], slot.maxCharges) })) };
  for (const slot of flight.slots) next.supplies[slot.gearId] -= slot.charges;
  next.activeSortie = cloneFieldSupplyFlightV3(flight); next.nextSortieSerial++; next.revision++;
  return { ...mutation(next, null, "Les doses emportées ont quitté le dépôt."), flight };
}

/** Use only on a fresh native arsenal. A resume keeps checkpoint charges and
 * must not reseed from this frozen departure configuration. */
export function seedFieldSupplyArsenalV3(arsenal: ArsenalRuntimeState, flight: FieldSupplyFlightV3): ArsenalRuntimeState | null {
  if (!isFieldSupplyFlightV3(flight) || !object(arsenal) || arsenal.schemaVersion !== ARSENAL_RUNTIME_SCHEMA_VERSION ||
    arsenal.elapsedSeconds !== 0 || arsenal.sequence !== 0 || !Array.isArray(arsenal.activeEffects) || arsenal.activeEffects.length ||
    !Array.isArray(arsenal.slots) || arsenal.slots.length !== 2) return null;
  const fields = arsenal.slots.filter(slot => isFieldSupplyIdV3(slot.gearId));
  if (fields.length !== flight.slots.length || flight.slots.some(seed => {
    const slot = arsenal.slots[seed.slotIndex];
    return !slot || slot.slotIndex !== seed.slotIndex || slot.gearId !== seed.gearId || slot.maxCharges !== seed.maxCharges || slot.charges !== slot.maxCharges;
  })) return null;
  return { ...arsenal, activeEffects: [], slots: arsenal.slots.map(slot => {
    const seed = flight.slots.find(item => item.slotIndex === slot.slotIndex);
    return { ...slot, ...(seed ? { charges: seed.charges } : {}) };
  }) as ArsenalRuntimeState["slots"] };
}

/** Read the real native slots. No independent mission counter is introduced. */
export function fieldSupplyReportFromArsenalV3(flight: FieldSupplyFlightV3, rawArsenal: unknown,
  outcome: FieldSupplyReportV3["outcome"]): FieldSupplyReportV3 | null {
  if (!isFieldSupplyFlightV3(flight) || !["extracted", "abandoned", "failed"].includes(outcome) || !object(rawArsenal) ||
    rawArsenal.schemaVersion !== ARSENAL_RUNTIME_SCHEMA_VERSION || !Array.isArray(rawArsenal.slots) || rawArsenal.slots.length !== 2) return null;
  const slots: FieldSupplySlotV3[] = [];
  for (let index = 0; index < rawArsenal.slots.length; index++) {
    const slot = rawArsenal.slots[index], initial = flight.slots.find(item => item.slotIndex === index);
    if (!object(slot) || slot.slotIndex !== index || !integer(slot.charges, 0, 100) || !integer(slot.maxCharges, 1, 100) || slot.charges > slot.maxCharges) return null;
    if (!initial) { if (isFieldSupplyIdV3(slot.gearId)) return null; continue; }
    if (slot.gearId !== initial.gearId || slot.maxCharges !== initial.maxCharges || slot.charges > initial.charges) return null;
    slots.push({ ...initial, charges: slot.charges });
  }
  return { version: 3, lease: { ...flight.lease }, outcome, slots };
}

export function settleFieldSupplySortieV3(state: FieldSupplyV3, report: FieldSupplyReportV3): FieldSupplyMutationV3 {
  if (!isFieldSupplyV3(state)) return mutation(state, "invalid-state");
  if (!isFieldSupplyReportV3(report, state.ownerCreatedAt)) return mutation(state, "invalid-report");
  if (!state.activeSortie) {
    const previous = state.lastReturn?.report;
    return previous && !state.lastReturn?.forfeited && previous.outcome === report.outcome && sameFieldSupplyFlightV3(previous, report)
      ? mutation(cloneFieldSupplyV3(state), null, "Ce retour de consommables est déjà enregistré.", true) : mutation(state, "foreign-sortie");
  }
  const flight = state.activeSortie;
  if (!sameFieldSupplyLeaseV3(flight.lease, report.lease)) return mutation(state, "foreign-sortie");
  if (!sameSlots(flight.slots, report.slots, false) || report.slots.some((slot, index) => slot.charges > flight.slots[index].charges ||
    state.supplies[slot.gearId] + slot.charges > maximum(slot.gearId))) return mutation(state, "invalid-report");
  if (state.revision >= MAX_COUNTER) return mutation(state, "counter-exhausted");
  const next = cloneFieldSupplyV3(state);
  for (const slot of report.slots) next.supplies[slot.gearId] += slot.charges;
  next.activeSortie = null; next.lastReturn = { report: cloneFieldSupplyReportV3(report), forfeited: false }; next.revision++;
  return mutation(next, null, "Les doses restantes ont été replacées dans la mallette.");
}

/** Explicit abandonment of an unreadable sortie. Match the campaign-owned
 * lease and revision, never an untrusted checkpoint. No carried dose returns. */
export function forfeitFieldSupplySortieV3(state: FieldSupplyV3, request: {
  lease: FieldSupplyLeaseV3; expectedRevision: number;
}): FieldSupplyMutationV3 {
  if (!isFieldSupplyV3(state)) return mutation(state, "invalid-state");
  if (!isFieldSupplyLeaseV3(request.lease, state.ownerCreatedAt)) return mutation(state, "foreign-sortie");
  if (request.expectedRevision !== state.revision) return mutation(state, "stale-command");
  if (!state.activeSortie) return state.lastReturn?.forfeited && sameFieldSupplyLeaseV3(state.lastReturn.report.lease, request.lease)
    ? mutation(cloneFieldSupplyV3(state), null, "Cette renonciation est déjà enregistrée.", true) : mutation(state, "foreign-sortie");
  if (!sameFieldSupplyLeaseV3(state.activeSortie.lease, request.lease)) return mutation(state, "foreign-sortie");
  if (state.revision >= MAX_COUNTER) return mutation(state, "counter-exhausted");
  const next = cloneFieldSupplyV3(state);
  next.lastReturn = { forfeited: true, report: { ...cloneFieldSupplyFlightV3(state.activeSortie), outcome: "abandoned",
    slots: state.activeSortie.slots.map(slot => ({ ...slot, charges: 0 })) } };
  next.activeSortie = null; next.revision++;
  return mutation(next, null, "Sortie abandonnée sans restitution des doses emportées ; le stock resté au dépôt est conservé.");
}
