/** Campaign-owned scout stores. The caller commits each returned registry and
 * clan-mark balance together. No wall clock, storage, React or scene singleton. */
import { createHuntScoutV1, cloneHuntScoutV1, isHuntScoutKindV1, isHuntScoutSnapshotV1,
  HUNT_SCOUT_PROFILES_V1, type HuntScoutKindV1, type HuntScoutStateV1, type HuntScoutPointV1 } from "./huntScoutV1";

export type HuntSupportMachineKindV2 = "falconer-drone" | "witch-scout-drone-phg";
export type HuntSupportAnimalKindV2 = "clan-wing-scout-original";
export type HuntSupportFacilityKindV2 = "aviary" | "drone-bay";
export interface HuntSupportMachineV2 {
  kind: HuntSupportMachineKindV2; health: number; resource: number; charges: number; condition: "available" | "lost";
}
export interface HuntSupportAnimalV2 {
  kind: HuntSupportAnimalKindV2; id: string; generation: number; name: string;
  health: number; endurance: number; condition: "alive" | "critical" | "missing";
}
export type HuntSupportServiceTypeV2 = "repair" | "recharge" | "restock" | "heal" | "rest";
export interface HuntSupportOperationV2 {
  id: string; kind: HuntScoutKindV1; type: HuntSupportServiceTypeV2;
  remainingSeconds: number; totalSeconds: number; cost: number;
}
export interface HuntSupportSortieLeaseV2 {
  ownerCreatedAt: string; serial: number; runId: string; missionId: string;
  kind: HuntScoutKindV1 | null; animalId: string | null;
}
export interface HuntSupportSortieReportV2 {
  lease: HuntSupportSortieLeaseV2; outcome: "extracted" | "abandoned" | "failed"; scout: HuntScoutStateV1 | null;
}
export type HuntScoutSnapshotV1 = Partial<Record<HuntScoutKindV1, HuntScoutStateV1>>;
export interface HuntSupportFlightConfigurationV2 {
  version: 2; lease: HuntSupportSortieLeaseV2; scoutsV1: HuntScoutSnapshotV1;
}
export interface HuntSupportFacilitiesV2 {
  version: 2; ownerCreatedAt: string; revision: number; legacyImported: boolean;
  machines: Partial<Record<HuntSupportMachineKindV2, HuntSupportMachineV2>>;
  animals: Partial<Record<HuntSupportAnimalKindV2, HuntSupportAnimalV2>>;
  preparedKind: HuntScoutKindV1 | null;
  operation: HuntSupportOperationV2 | null;
  activeSortie: { lease: HuntSupportSortieLeaseV2; initial: HuntScoutStateV1 | null; latest: HuntScoutStateV1 | null } | null;
  nextAnimalSerial: number; nextSortieSerial: number;
  lastReturn: { lease: HuntSupportSortieLeaseV2; outcome: HuntSupportSortieReportV2["outcome"] } | null;
}
export interface HuntSupportFacilityContextV2 {
  ownerCreatedAt: string; roomId: "voliere" | "reconnaissance";
  kind: HuntSupportFacilityKindV2; locationId: string; ownerDistancePx: number;
  active: boolean; accessible: boolean; paused: boolean; unlockedKinds: readonly HuntScoutKindV1[];
}
export interface HuntSupportFacilityCommandV2 {
  type: "obtain" | "assign" | HuntSupportServiceTypeV2;
  kind: HuntScoutKindV1 | null; expectedRevision: number;
}
export type HuntSupportRefusalV2 = "invalid-state" | "foreign-owner" | "invalid-command" | "stale-command" |
  "not-at-facility" | "too-far" | "suspended" | "sortie-active" | "service-busy" | "locked-model" |
  "not-owned" | "already-owned" | "already-prepared" | "not-ready" | "wrong-service" | "already-full" |
  "missing-support" | "critical-animal" | "insufficient-clan-marks" | "invalid-balance" |
  "foreign-sortie" | "invalid-report" | "stale-report" | "counter-exhausted";
export interface HuntSupportQuoteV2 {
  ok: boolean; reason: HuntSupportRefusalV2 | null; cost: number; durationSeconds: number; message: string;
}
export interface HuntSupportFacilityResultV2 extends HuntSupportQuoteV2 { state: HuntSupportFacilitiesV2; clanMarks: number }
export interface HuntSupportSortieResultV2 {
  ok: boolean; state: HuntSupportFacilitiesV2; reason: HuntSupportRefusalV2 | null; message: string; repeated: boolean;
}
export const HUNT_SUPPORT_FACILITIES_V2 = Object.freeze({
  aviary: Object.freeze({ roomId: "voliere", locationId: "clan-ship:voliere", reach: 64 }),
  "drone-bay": Object.freeze({ roomId: "reconnaissance", locationId: "clan-ship:reconnaissance", reach: 64 }),
});
export const HUNT_SUPPORT_SERVICE_RULES_V2 = Object.freeze({
  falconerObtainCost: 24, witchObtainCost: 8, animalObtainCost: 18, witchUnitCost: 4, witchCapacity: 6,
  rechargeCost: 2, rechargeSeconds: 6, repairSeconds: 8, restockSeconds: 2, healSeconds: 12, restSeconds: 20,
  maxFrameSeconds: 0.25,
});
const ANIMAL: HuntSupportAnimalKindV2 = "clan-wing-scout-original";
const WITCH: HuntSupportMachineKindV2 = "witch-scout-drone-phg";
const FALCONER: HuntSupportMachineKindV2 = "falconer-drone";
const MAX_COUNTER = 1_000_000_000;
const EPS = 1e-6;
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const id = (v: unknown, maximum = 240): v is string => typeof v === "string" && v.length > 0 && v.length <= maximum && !/[\u0000-\u001f\u007f]/.test(v);
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const between = (v: unknown, min: number, max: number): v is number => finite(v) && v >= min && v <= max;
const integer = (v: unknown, min = 0, max = MAX_COUNTER): v is number => Number.isSafeInteger(v) && between(v, min, max);
const point = (v: unknown): v is HuntScoutPointV1 => record(v) && between(v.x, -1e7, 1e7) && between(v.y, -1e7, 1e7);
const knownKind = (kind: unknown): kind is HuntScoutKindV1 | null => kind === null || isHuntScoutKindV1(kind);
const outcome = (v: unknown): v is HuntSupportSortieReportV2["outcome"] => ["extracted", "abandoned", "failed"].includes(v as string);
const facilityFor = (kind: HuntScoutKindV1): HuntSupportFacilityKindV2 => kind === ANIMAL ? "aviary" : "drone-bay";
const machine = (state: HuntSupportFacilitiesV2, kind: HuntScoutKindV1) => kind === ANIMAL ? undefined : state.machines[kind];
const animal = (state: HuntSupportFacilitiesV2) => state.animals[ANIMAL];
const owned = (state: HuntSupportFacilitiesV2, kind: HuntScoutKindV1) => kind === ANIMAL ? !!animal(state) : !!machine(state, kind);
function serviceTerms(state: HuntSupportFacilitiesV2, kind: HuntScoutKindV1, type: HuntSupportServiceTypeV2): { cost: number; seconds: number } | null {
  const a = animal(state), m = machine(state, kind), profile = HUNT_SCOUT_PROFILES_V1[kind];
  if (kind === ANIMAL && (!a || a.condition === "missing") || kind !== ANIMAL && (!m || m.condition === "lost")) return null;
  if (type === "repair" && kind === FALCONER && m!.health < profile.maxHealth) return { cost: Math.ceil((profile.maxHealth - m!.health) / 5), seconds: 8 };
  if (type === "recharge" && kind === FALCONER && m!.resource < 1) return { cost: 2, seconds: 6 };
  if (type === "restock" && kind === WITCH && m!.charges < 6) return { cost: 4, seconds: 2 };
  if (type === "heal" && kind === ANIMAL && a!.health < profile.maxHealth) return { cost: Math.ceil((profile.maxHealth - a!.health) / 10), seconds: 12 };
  if (type === "rest" && kind === ANIMAL && a!.condition === "alive" && a!.endurance < 1) return { cost: 0, seconds: 20 };
  return null;
}
export function huntSupportReadyV2(state: HuntSupportFacilitiesV2, kind: HuntScoutKindV1): boolean {
  if (state.operation?.kind === kind) return false;
  if (kind === ANIMAL) {
    const a = animal(state); return !!a && a.condition === "alive" && a.health > 0 && a.endurance >= HUNT_SCOUT_PROFILES_V1[kind].returnThreshold + 0.1;
  }
  const m = machine(state, kind);
  return !!m && m.condition === "available" && (kind === WITCH ? m.charges > 0 : m.health > 0 && m.resource >= HUNT_SCOUT_PROFILES_V1[kind].returnThreshold + 0.1);
}
export function isHuntSupportSortieLeaseV2(raw: unknown, ownerCreatedAt?: string): raw is HuntSupportSortieLeaseV2 {
  return record(raw) && id(raw.ownerCreatedAt, 160) && (ownerCreatedAt === undefined || raw.ownerCreatedAt === ownerCreatedAt) &&
    integer(raw.serial, 1) && id(raw.runId, 160) && id(raw.missionId, 160) && knownKind(raw.kind) &&
    (raw.kind === ANIMAL ? id(raw.animalId) : raw.animalId === null);
}
const sameLease = (a: HuntSupportSortieLeaseV2, b: HuntSupportSortieLeaseV2) => a.ownerCreatedAt === b.ownerCreatedAt &&
  a.serial === b.serial && a.runId === b.runId && a.missionId === b.missionId && a.kind === b.kind && a.animalId === b.animalId;
export const sameHuntSupportSortieLeaseV2 = sameLease;
export function isHuntSupportFlightConfigurationV2(raw: unknown, ownerCreatedAt?: string, missionId?: string): raw is HuntSupportFlightConfigurationV2 {
  if (!record(raw) || raw.version !== 2 || !isHuntSupportSortieLeaseV2(raw.lease, ownerCreatedAt) ||
      missionId !== undefined && raw.lease.missionId !== missionId || !record(raw.scoutsV1)) return false;
  const entries = Object.entries(raw.scoutsV1);
  return raw.lease.kind === null ? entries.length === 0 : entries.length === 1 && entries[0][0] === raw.lease.kind &&
    isHuntScoutSnapshotV1(entries[0][1]) && entries[0][1].kind === raw.lease.kind;
}
export function cloneHuntSupportFlightConfigurationV2(config: HuntSupportFlightConfigurationV2): HuntSupportFlightConfigurationV2 {
  return { version: 2, lease: { ...config.lease }, scoutsV1: Object.fromEntries(Object.entries(config.scoutsV1).map(([kind, scout]) => [kind, cloneHuntScoutV1(scout!)])) };
}
function progressValid(initial: HuntScoutStateV1, next: HuntScoutStateV1): boolean {
  if (!isHuntScoutSnapshotV1(next) || initial.kind !== next.kind || next.elapsedSeconds + EPS < initial.elapsedSeconds ||
      next.deploymentSerial < initial.deploymentSerial) return false;
  if (next.kind === WITCH) return next.charges === initial.charges - (next.deploymentSerial - initial.deploymentSerial) &&
    (next.deploymentSerial > initial.deploymentSerial || next.health <= initial.health + EPS && next.resource <= initial.resource + EPS);
  if (next.health > initial.health + EPS) return false;
  return next.kind === ANIMAL ? next.resource <= initial.resource + (next.elapsedSeconds - initial.elapsedSeconds) / 18 + EPS : next.resource <= initial.resource + EPS;
}
export function isHuntSupportSortieReportV2(raw: unknown, ownerCreatedAt?: string): raw is HuntSupportSortieReportV2 {
  return record(raw) && isHuntSupportSortieLeaseV2(raw.lease, ownerCreatedAt) && outcome(raw.outcome) &&
    (raw.lease.kind === null ? raw.scout === null : isHuntScoutSnapshotV1(raw.scout) && raw.scout.kind === raw.lease.kind);
}
export function cloneHuntSupportSortieReportV2(report: HuntSupportSortieReportV2): HuntSupportSortieReportV2 {
  return { ...report, lease: { ...report.lease }, scout: report.scout ? cloneHuntScoutV1(report.scout) : null };
}
export function isHuntSupportFacilitiesV2(raw: unknown, ownerCreatedAt?: string): raw is HuntSupportFacilitiesV2 {
  if (!record(raw) || raw.version !== 2 || !id(raw.ownerCreatedAt, 160) || ownerCreatedAt !== undefined && raw.ownerCreatedAt !== ownerCreatedAt ||
      !integer(raw.revision) || typeof raw.legacyImported !== "boolean" || !record(raw.machines) || !record(raw.animals) ||
      !knownKind(raw.preparedKind) || !integer(raw.nextAnimalSerial, 1) || !integer(raw.nextSortieSerial, 1)) return false;
  for (const [kind, m] of Object.entries(raw.machines)) {
    if (![FALCONER, WITCH].includes(kind as HuntSupportMachineKindV2) || !record(m) || m.kind !== kind ||
        !between(m.health, 0, HUNT_SCOUT_PROFILES_V1[kind as HuntScoutKindV1].maxHealth) || !between(m.resource, 0, 1) ||
        !integer(m.charges, 0, kind === WITCH ? 6 : 0) || !["available", "lost"].includes(m.condition as string) || kind === WITCH && m.condition !== "available") return false;
  }
  for (const [kind, a] of Object.entries(raw.animals)) {
    if (kind !== ANIMAL || !record(a) || a.kind !== ANIMAL || !integer(a.generation, 1) || a.generation >= raw.nextAnimalSerial ||
        a.id !== `${raw.ownerCreatedAt}:wing:${a.generation}` || !id(a.name, 40) || !between(a.health, 0, 55) || !between(a.endurance, 0, 1) ||
        !["alive", "critical", "missing"].includes(a.condition as string) || a.condition === "alive" && a.health <= 0 || a.condition === "critical" && a.health !== 0) return false;
  }
  const state = raw as unknown as HuntSupportFacilitiesV2;
  if (raw.preparedKind !== null && !owned(state, raw.preparedKind)) return false;
  if (raw.operation !== null) {
    const op = raw.operation;
    if (!record(op) || !id(op.id) || !isHuntScoutKindV1(op.kind) || !owned(state, op.kind) ||
        !["repair", "recharge", "restock", "heal", "rest"].includes(op.type as string) ||
        !between(op.totalSeconds, 1, 60) || !between(op.remainingSeconds, Number.MIN_VALUE, op.totalSeconds) || !integer(op.cost, 0, 30) ||
        (op.kind === ANIMAL ? !["heal", "rest"].includes(op.type as string) : op.kind === WITCH ? op.type !== "restock" : !["repair", "recharge"].includes(op.type as string))) return false;
    const terms = serviceTerms(state, op.kind, op.type as HuntSupportServiceTypeV2);
    const prefix = `${state.ownerCreatedAt}:service:`, issuedRevision = Number(op.id.slice(prefix.length));
    if (!terms || op.cost !== terms.cost || op.totalSeconds !== terms.seconds || !op.id.startsWith(prefix) ||
        !integer(issuedRevision, 1, state.revision) || op.id !== `${prefix}${issuedRevision}`) return false;
  }
  if (raw.lastReturn !== null && (!record(raw.lastReturn) || !isHuntSupportSortieLeaseV2(raw.lastReturn.lease, raw.ownerCreatedAt) ||
      !outcome(raw.lastReturn.outcome) || raw.lastReturn.lease.serial >= raw.nextSortieSerial)) return false;
  if (raw.activeSortie !== null) {
    const active = raw.activeSortie;
    if (!record(active) || !isHuntSupportSortieLeaseV2(active.lease, raw.ownerCreatedAt) || active.lease.serial >= raw.nextSortieSerial ||
        state.lastReturn && active.lease.serial <= state.lastReturn.lease.serial) return false;
    const kind = active.lease.kind;
    if (kind === null) { if (active.initial !== null || active.latest !== null) return false; }
    else if (!owned(state, kind) || !isHuntScoutSnapshotV1(active.initial) || active.initial.kind !== kind ||
        !isHuntScoutSnapshotV1(active.latest) || !progressValid(active.initial, active.latest) ||
        kind === ANIMAL && active.lease.animalId !== animal(state)?.id || state.operation?.kind === kind) return false;
    if (kind !== null) {
      const initial = active.initial as HuntScoutStateV1, a = animal(state), m = machine(state, kind);
      if (initial.health !== (kind === ANIMAL ? a!.health : m!.health) || initial.resource !== (kind === ANIMAL ? a!.endurance : m!.resource) ||
          initial.charges !== (kind === WITCH ? m!.charges : 0)) return false;
    }
  }
  return true;
}
export function cloneHuntSupportFacilitiesV2(state: HuntSupportFacilitiesV2): HuntSupportFacilitiesV2 {
  return { ...state,
    machines: Object.fromEntries(Object.entries(state.machines).map(([k, v]) => [k, { ...v }])),
    animals: Object.fromEntries(Object.entries(state.animals).map(([k, v]) => [k, { ...v }])),
    operation: state.operation ? { ...state.operation } : null,
    activeSortie: state.activeSortie ? { lease: { ...state.activeSortie.lease },
      initial: state.activeSortie.initial ? cloneHuntScoutV1(state.activeSortie.initial) : null,
      latest: state.activeSortie.latest ? cloneHuntScoutV1(state.activeSortie.latest) : null } : null,
    lastReturn: state.lastReturn ? { ...state.lastReturn, lease: { ...state.lastReturn.lease } } : null };
}
export function restoreHuntSupportFacilitiesV2(raw: unknown, ownerCreatedAt: string): HuntSupportFacilitiesV2 | null {
  return isHuntSupportFacilitiesV2(raw, ownerCreatedAt) ? cloneHuntSupportFacilitiesV2(raw) : null;
}
export function createHuntSupportFacilitiesV2(ownerCreatedAt: string): HuntSupportFacilitiesV2 {
  if (!id(ownerCreatedAt, 160)) throw new TypeError("Invalid campaign owner");
  return { version: 2, ownerCreatedAt, revision: 0, legacyImported: false, machines: {}, animals: {}, preparedKind: null,
    operation: null, activeSortie: null, nextAnimalSerial: 1, nextSortieSerial: 1, lastReturn: null };
}
function addOwned(state: HuntSupportFacilitiesV2, kind: HuntScoutKindV1, source?: HuntScoutStateV1): void {
  const profile = HUNT_SCOUT_PROFILES_V1[kind];
  if (kind === ANIMAL) {
    const generation = state.nextAnimalSerial++, health = source?.health ?? profile.maxHealth;
    state.animals[ANIMAL] = { kind, id: `${state.ownerCreatedAt}:wing:${generation}`, generation, name: generation === 1 ? "Aile de clan" : `Aile de clan ${generation}`,
      health, endurance: source?.resource ?? 1, condition: health > 0 ? "alive" : "critical" };
  } else state.machines[kind] = { kind, health: source?.health ?? profile.maxHealth, resource: source?.resource ?? 1,
    charges: kind === WITCH ? source?.charges ?? 2 : 0, condition: "available" };
}
function seed(state: HuntSupportFacilitiesV2, kind: HuntScoutKindV1, anchor: HuntScoutPointV1 & { facing: -1 | 1 }): HuntScoutStateV1 {
  const scout = createHuntScoutV1(kind, anchor, { charges: machine(state, kind)?.charges ?? 0 });
  const a = animal(state), m = machine(state, kind);
  scout.health = kind === ANIMAL ? a!.health : m!.health;
  scout.resource = kind === ANIMAL ? a!.endurance : m!.resource;
  return scout;
}
export function initializeHuntSupportFacilitiesV2(raw: unknown, input: {
  ownerCreatedAt: string; unlockedKinds: readonly HuntScoutKindV1[];
  legacyScouts?: Partial<Record<HuntScoutKindV1, HuntScoutStateV1>>; preferredKind?: HuntScoutKindV1 | null;
  legacySortie?: { runId: string; missionId: string; kind: HuntScoutKindV1 | null };
}): { ok: boolean; state: HuntSupportFacilitiesV2 | null; migrated: boolean; reason: HuntSupportRefusalV2 | null } {
  const bad = (reason: HuntSupportRefusalV2) => ({ ok: false, state: null, migrated: false, reason });
  if (!id(input.ownerCreatedAt, 160)) return bad("foreign-owner");
  if (raw !== undefined) {
    const restored = restoreHuntSupportFacilitiesV2(raw, input.ownerCreatedAt);
    return restored ? { ok: true, state: restored, migrated: false, reason: null } : bad("invalid-state");
  }
  if (!Array.isArray(input.unlockedKinds) || input.unlockedKinds.length > 3 || !input.unlockedKinds.every(isHuntScoutKindV1) || new Set(input.unlockedKinds).size !== input.unlockedKinds.length ||
      input.preferredKind !== undefined && !knownKind(input.preferredKind)) return bad("invalid-state");
  if (input.legacyScouts !== undefined && (!record(input.legacyScouts) || Object.entries(input.legacyScouts).some(([kind, scout]) =>
    !isHuntScoutKindV1(kind) || !isHuntScoutSnapshotV1(scout) || scout.kind !== kind || !input.unlockedKinds.includes(kind)))) return bad("invalid-state");
  const state = createHuntSupportFacilitiesV2(input.ownerCreatedAt); state.legacyImported = true;
  for (const kind of input.unlockedKinds) {
    const source = input.legacyScouts?.[kind]; addOwned(state, kind, source);
    // A snapshot from an already-ended outing is not proof of recovery. The
    // explicit legacySortie path below keeps an ongoing V1 outing on the field.
    if (source && input.legacySortie?.kind !== kind) {
      if (kind === WITCH && source.deploymentSerial > 0) { state.machines[WITCH]!.health = 0; state.machines[WITCH]!.resource = 0; }
      else if (kind === ANIMAL && source.phase !== "docked") state.animals[ANIMAL]!.condition = "missing";
      else if (kind === FALCONER && source.phase !== "docked") state.machines[FALCONER]!.condition = "lost";
    }
  }
  if (input.preferredKind && owned(state, input.preferredKind) && huntSupportReadyV2(state, input.preferredKind)) state.preparedKind = input.preferredKind;
  if (input.legacySortie) {
    const old = input.legacySortie;
    if (!id(old.runId, 160) || !id(old.missionId, 160) || !knownKind(old.kind) || old.kind !== null && !owned(state, old.kind)) return bad("invalid-state");
    const initial = old.kind === null ? null : input.legacyScouts?.[old.kind] ?? seed(state, old.kind, { x: 0, y: 0, facing: 1 });
    state.activeSortie = { lease: { ownerCreatedAt: state.ownerCreatedAt, serial: state.nextSortieSerial++, ...old,
      animalId: old.kind === ANIMAL ? animal(state)!.id : null }, initial: initial ? cloneHuntScoutV1(initial) : null, latest: initial ? cloneHuntScoutV1(initial) : null };
  }
  return { ok: true, state, migrated: true, reason: null };
}

export function huntSupportRefusalTextV2(reason: HuntSupportRefusalV2): string {
  const messages: Record<HuntSupportRefusalV2, string> = {
    "invalid-state": "Le registre des soutiens est invalide.", "foreign-owner": "Ce registre appartient à une autre campagne.",
    "invalid-command": "Cette opération n’est pas reconnue.", "stale-command": "Le registre a changé ; consulte son état actuel.",
    "not-at-facility": "Rejoins le poste correspondant à ce soutien.", "too-far": "Approche-toi du poste de service.",
    suspended: "Le service attend que le poste soit actif et accessible.", "sortie-active": "Règle d’abord le retour de la chasse en cours.",
    "service-busy": "Un service est déjà en cours.", "locked-model": "Ce modèle n’est pas encore débloqué.",
    "not-owned": "Ce soutien ne figure pas dans ton registre.", "already-owned": "Ce soutien est déjà présent.",
    "already-prepared": "Cette affectation est déjà enregistrée.", "not-ready": "Ce soutien doit récupérer avant de repartir.",
    "wrong-service": "Ce service ne convient pas à ce soutien.", "already-full": "Aucun service supplémentaire n’est nécessaire.",
    "missing-support": "Ce soutien est resté sur le terrain ; aucun soin ou réparation à distance.",
    "critical-animal": "L’animal récupéré doit recevoir des soins avant de se reposer.",
    "insufficient-clan-marks": "Marques de clan insuffisantes.", "invalid-balance": "Le solde de Marques de clan est invalide.",
    "foreign-sortie": "Ce bilan ne correspond pas à la sortie engagée.", "invalid-report": "Le bilan du soutien est invalide.",
    "stale-report": "Un bilan plus récent a déjà été conservé.", "counter-exhausted": "Le registre ne peut plus attribuer d’identifiant.",
  }; return messages[reason];
}
const denied = (reason: HuntSupportRefusalV2): HuntSupportQuoteV2 => ({ ok: false, reason, cost: 0, durationSeconds: 0, message: huntSupportRefusalTextV2(reason) });
function contextRefusal(state: HuntSupportFacilitiesV2, context: HuntSupportFacilityContextV2, kind: HuntScoutKindV1 | null): HuntSupportRefusalV2 | null {
  if (context?.ownerCreatedAt !== state.ownerCreatedAt) return "foreign-owner";
  if (!context.active || !context.accessible || context.paused !== false) return "suspended";
  const facility = kind === null ? context.kind : facilityFor(kind), place = HUNT_SUPPORT_FACILITIES_V2[facility];
  if (!place || context.kind !== facility || context.roomId !== place.roomId || context.locationId !== place.locationId) return "not-at-facility";
  if (!between(context.ownerDistancePx, 0, place.reach)) return "too-far";
  return null;
}
export function quoteHuntSupportFacilityV2(state: HuntSupportFacilitiesV2, command: HuntSupportFacilityCommandV2,
  context: HuntSupportFacilityContextV2, clanMarks: number): HuntSupportQuoteV2 {
  if (!isHuntSupportFacilitiesV2(state)) return denied("invalid-state");
  if (!record(command) || !["obtain", "assign", "repair", "recharge", "restock", "heal", "rest"].includes(command.type) || !knownKind(command.kind) ||
      command.type !== "assign" && command.kind === null || !integer(command.expectedRevision)) return denied("invalid-command");
  if (command.expectedRevision !== state.revision) return denied("stale-command");
  const kind = command.kind, contextError = contextRefusal(state, context, kind ?? state.preparedKind);
  if (contextError) return denied(contextError);
  if (!integer(clanMarks, 0, Number.MAX_SAFE_INTEGER)) return denied("invalid-balance");
  if (state.activeSortie) return denied("sortie-active");
  if (state.operation) return denied("service-busy");
  if (state.revision >= MAX_COUNTER || state.nextAnimalSerial >= MAX_COUNTER) return denied("counter-exhausted");
  if (kind && (!Array.isArray(context.unlockedKinds) || !context.unlockedKinds.includes(kind))) return denied("locked-model");
  let cost = 0, durationSeconds = 0;
  if (command.type === "assign") {
    if (state.preparedKind === kind) return denied("already-prepared");
    if (kind && !huntSupportReadyV2(state, kind)) return denied(owned(state, kind) ? "not-ready" : "not-owned");
  } else if (command.type === "obtain") {
    const existing = kind === ANIMAL ? animal(state) : machine(state, kind!);
    if (existing && existing.condition !== "missing" && existing.condition !== "lost") return denied("already-owned");
    cost = kind === ANIMAL ? 18 : kind === WITCH ? 8 : 24;
  } else {
    if (!kind || !owned(state, kind)) return denied("not-owned");
    const a = animal(state), m = machine(state, kind), profile = HUNT_SCOUT_PROFILES_V1[kind];
    if (kind === ANIMAL ? a!.condition === "missing" : m!.condition === "lost") return denied("missing-support");
    if (command.type === "repair" && kind === FALCONER) { if (m!.health >= profile.maxHealth) return denied("already-full"); cost = Math.ceil((profile.maxHealth - m!.health) / 5); durationSeconds = 8; }
    else if (command.type === "recharge" && kind === FALCONER) { if (m!.resource >= 1) return denied("already-full"); cost = 2; durationSeconds = 6; }
    else if (command.type === "restock" && kind === WITCH) { if (m!.charges >= 6) return denied("already-full"); cost = 4; durationSeconds = 2; }
    else if (command.type === "heal" && kind === ANIMAL) { if (a!.health >= profile.maxHealth) return denied("already-full"); cost = Math.ceil((profile.maxHealth - a!.health) / 10); durationSeconds = 12; }
    else if (command.type === "rest" && kind === ANIMAL) { if (a!.condition === "critical") return denied("critical-animal"); if (a!.endurance >= 1) return denied("already-full"); durationSeconds = 20; }
    else return denied("wrong-service");
  }
  if (clanMarks < cost) return denied("insufficient-clan-marks");
  return { ok: true, reason: null, cost, durationSeconds,
    message: command.type === "assign" ? kind ? "Soutien affecté à la prochaine sortie." : "Sortie préparée sans soutien."
      : durationSeconds ? `Service engagé : ${cost} Marques de clan, ${durationSeconds} secondes au poste.` : `Soutien enregistré : ${cost} Marques de clan.` };
}
export function applyHuntSupportFacilityV2(state: HuntSupportFacilitiesV2, command: HuntSupportFacilityCommandV2,
  context: HuntSupportFacilityContextV2, clanMarks: number): HuntSupportFacilityResultV2 {
  const quote = quoteHuntSupportFacilityV2(state, command, context, clanMarks);
  if (!quote.ok) return { ...quote, state, clanMarks };
  const next = cloneHuntSupportFacilitiesV2(state); next.revision++;
  if (command.type === "assign") next.preparedKind = command.kind;
  else if (command.type === "obtain") addOwned(next, command.kind!);
  else {
    next.operation = { id: `${state.ownerCreatedAt}:service:${next.revision}`, kind: command.kind!, type: command.type,
      remainingSeconds: quote.durationSeconds, totalSeconds: quote.durationSeconds, cost: quote.cost };
    if (next.preparedKind === command.kind) next.preparedKind = null;
  }
  return { ...quote, state: next, clanMarks: clanMarks - quote.cost };
}
export function stepHuntSupportFacilityV2(state: HuntSupportFacilitiesV2, deltaSeconds: number, context: HuntSupportFacilityContextV2): HuntSupportFacilitiesV2 {
  if (!isHuntSupportFacilitiesV2(state) || !state.operation || !finite(deltaSeconds) || deltaSeconds <= 0 || state.activeSortie ||
      contextRefusal(state, context, state.operation.kind) || state.revision >= MAX_COUNTER) return state;
  const next = cloneHuntSupportFacilitiesV2(state), op = next.operation!;
  next.revision++;
  op.remainingSeconds = Math.max(0, op.remainingSeconds - Math.min(deltaSeconds, 0.25));
  if (op.remainingSeconds <= EPS) {
    const a = animal(next), m = machine(next, op.kind);
    if (op.type === "repair") m!.health = HUNT_SCOUT_PROFILES_V1[op.kind].maxHealth;
    else if (op.type === "recharge") m!.resource = 1;
    else if (op.type === "restock") m!.charges++;
    else if (op.type === "heal") { a!.health = HUNT_SCOUT_PROFILES_V1[ANIMAL].maxHealth; a!.condition = "alive"; }
    else a!.endurance = 1;
    next.operation = null;
  }
  return next;
}
function sortieResult(state: HuntSupportFacilitiesV2, reason: HuntSupportRefusalV2 | null, message = "", repeated = false): HuntSupportSortieResultV2 {
  return { ok: reason === null, state, reason, repeated, message: reason ? huntSupportRefusalTextV2(reason) : message };
}
export function startHuntSupportSortieV2(state: HuntSupportFacilitiesV2, input: {
  ownerCreatedAt: string; runId: string; missionId: string; expectedRevision: number;
  kind: HuntScoutKindV1 | null; anchor: HuntScoutPointV1 & { facing: -1 | 1 };
}): HuntSupportSortieResultV2 & { lease: HuntSupportSortieLeaseV2 | null; scoutsV1: Partial<Record<HuntScoutKindV1, HuntScoutStateV1>> } {
  const bad = (reason: HuntSupportRefusalV2) => ({ ...sortieResult(state, reason), lease: null, scoutsV1: {} });
  if (!isHuntSupportFacilitiesV2(state)) return bad("invalid-state");
  if (input.ownerCreatedAt !== state.ownerCreatedAt) return bad("foreign-owner");
  if (!id(input.runId, 160) || !id(input.missionId, 160) || !knownKind(input.kind) || !point(input.anchor) || ![-1, 1].includes(input.anchor.facing)) return bad("invalid-command");
  if (state.activeSortie) return bad("sortie-active");
  if (input.expectedRevision !== state.revision) return bad("stale-command");
  if (state.lastReturn?.lease.runId === input.runId) return bad("stale-report");
  if (state.revision >= MAX_COUNTER || state.nextSortieSerial >= MAX_COUNTER) return bad("counter-exhausted");
  // An absent/mismatched/unready support never blocks an otherwise valid hunt.
  const kind = input.kind !== null && input.kind === state.preparedKind && huntSupportReadyV2(state, input.kind) ? input.kind : null;
  const next = cloneHuntSupportFacilitiesV2(state); next.revision++;
  const lease: HuntSupportSortieLeaseV2 = { ownerCreatedAt: state.ownerCreatedAt, serial: next.nextSortieSerial++, runId: input.runId,
    missionId: input.missionId, kind, animalId: kind === ANIMAL ? animal(state)!.id : null };
  const initial = kind ? seed(state, kind, input.anchor) : null;
  next.activeSortie = { lease: { ...lease }, initial: initial ? cloneHuntScoutV1(initial) : null, latest: initial ? cloneHuntScoutV1(initial) : null };
  return { ...sortieResult(next, null, kind ? "Soutien embarqué avec ses réserves réelles." : "Sortie engagée sans soutien."),
    lease, scoutsV1: kind && initial ? { [kind]: cloneHuntScoutV1(initial) } : {} };
}
export function recordHuntSupportSortieV2(state: HuntSupportFacilitiesV2, lease: HuntSupportSortieLeaseV2, scout: HuntScoutStateV1 | null): HuntSupportSortieResultV2 {
  if (!isHuntSupportFacilitiesV2(state)) return sortieResult(state, "invalid-state");
  if (!isHuntSupportSortieLeaseV2(lease, state.ownerCreatedAt) || !state.activeSortie || !sameLease(lease, state.activeSortie.lease)) return sortieResult(state, "foreign-sortie");
  if (lease.kind === null) return scout === null ? sortieResult(state, null, "Sortie sans soutien conservée.", true) : sortieResult(state, "invalid-report");
  if (!isHuntScoutSnapshotV1(scout) || scout.kind !== lease.kind || !progressValid(state.activeSortie.initial!, scout)) return sortieResult(state, "invalid-report");
  if (!progressValid(state.activeSortie.latest!, scout)) return sortieResult(state, "stale-report");
  if (JSON.stringify(state.activeSortie.latest) === JSON.stringify(scout)) return sortieResult(state, null, "Ce relevé est déjà conservé.", true);
  if (state.revision >= MAX_COUNTER - 1) return sortieResult(state, "counter-exhausted");
  const next = cloneHuntSupportFacilitiesV2(state); next.activeSortie!.latest = cloneHuntScoutV1(scout); next.revision++;
  return sortieResult(next, null, "État de terrain conservé.");
}
export function settleHuntSupportSortieV2(state: HuntSupportFacilitiesV2, report: HuntSupportSortieReportV2): HuntSupportSortieResultV2 {
  if (!isHuntSupportFacilitiesV2(state)) return sortieResult(state, "invalid-state");
  if (!isHuntSupportSortieReportV2(report, state.ownerCreatedAt)) return sortieResult(state, "invalid-report");
  if (state.lastReturn && sameLease(state.lastReturn.lease, report.lease)) return sortieResult(state, null, "Ce retour est déjà enregistré.", true);
  if (state.revision >= MAX_COUNTER) return sortieResult(state, "counter-exhausted");
  const checked = recordHuntSupportSortieV2(state, report.lease, report.scout);
  if (!checked.ok) return checked;
  const next = cloneHuntSupportFacilitiesV2(checked.state), kind = report.lease.kind, scout = report.scout;
  let message = "Retour sans soutien enregistré.";
  if (kind && scout) {
    if (kind === ANIMAL) {
      const a = animal(next)!; a.health = scout.health; a.endurance = scout.resource;
      a.condition = scout.phase !== "docked" ? "missing" : scout.health > 0 ? "alive" : "critical";
      message = a.condition === "missing" ? `${a.name} est resté sur le terrain.` : a.condition === "critical" ? `${a.name} a été récupéré en état critique ; des soins sont nécessaires.` : `${a.name} est rentré avec son endurance et ses blessures actuelles.`;
    } else {
      const m = machine(next, kind)!; m.charges = scout.charges;
      if (kind === WITCH) { m.health = scout.deploymentSerial > 0 ? 0 : scout.health; m.resource = scout.deploymentSerial > 0 ? 0 : scout.resource; message = `${m.charges} unité(s) jetable(s) restante(s) ; aucune unité déployée remboursée.`; }
      else { m.health = scout.health; m.resource = scout.resource; m.condition = scout.phase === "docked" ? "available" : "lost";
        message = m.condition === "lost" ? "Le drone Falconer est resté sur le terrain." : "Le drone Falconer est rentré sans recharge ni réparation automatique."; }
    }
  }
  next.activeSortie = null; next.lastReturn = { lease: { ...report.lease }, outcome: report.outcome }; next.revision++;
  if (next.preparedKind && !huntSupportReadyV2(next, next.preparedKind)) next.preparedKind = null;
  return sortieResult(next, null, message);
}
