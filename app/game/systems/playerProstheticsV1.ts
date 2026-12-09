import { isPlayerAnatomicalTraumaV1, playerAnatomicalTraumaRecordV1, type PlayerAnatomicalTraumaV1 } from "./playerProstheticsCombatV1.ts";

/**
 * Player reconstruction, original game rules (not a universal Yautja law).
 * Bionic establishes reconstructive prostheses in PHG. No source establishes
 * that every elective implant automatically makes its wearer a Bad Blood.
 * This module owns no storage: the campaign must commit state and price together.
 */
export const PLAYER_BODY_SLOTS_V1 = ["left-arm", "right-arm", "left-leg", "right-leg", "left-eye", "right-eye", "torso"] as const;
export type PlayerBodySlotV1 = typeof PLAYER_BODY_SLOTS_V1[number];
export type PlayerInjuryConditionV1 = "sound" | "injured" | "disabled" | "missing";
export type PlayerProsthesisReasonV1 = "medical" | "elective" | "legacy";
export type PlayerInjuryModeV1 = "assisted" | "standard" | "severe";

export const PLAYER_BODY_LABELS_V1: Readonly<Record<PlayerBodySlotV1, string>> = {
  "left-arm": "Bras gauche", "right-arm": "Bras droit", "left-leg": "Jambe gauche",
  "right-leg": "Jambe droite", "left-eye": "Œil gauche", "right-eye": "Œil droit", torso: "Tronc",
};

export interface PlayerProsthesisModelV1 {
  id: string;
  label: string;
  kind: "arm" | "leg" | "eye";
  price: number;
  description: string;
  reference: "bionic-phg" | "jotun-phg";
  /** References only until real modular art passes the existing artistic gate. */
  visualStatus: "reference-only";
}

export const PLAYER_PROSTHESIS_MODELS_V1: readonly PlayerProsthesisModelV1[] = [
  { id: "clan-arm", label: "Bras de reconstruction", kind: "arm", price: 40,
    description: "Rétablit la prise et les mouvements du bras. Ajustement aux armes déjà possédées.", reference: "bionic-phg", visualStatus: "reference-only" },
  { id: "clan-leg", label: "Jambe de reconstruction", kind: "leg", price: 40,
    description: "Rétablit la marche et le bond. Aucun verrou sur les déplacements essentiels.", reference: "bionic-phg", visualStatus: "reference-only" },
  { id: "clan-eye", label: "Relais oculaire", kind: "eye", price: 30,
    description: "Rétablit la fonction visuelle ; conserve les modes du biomask possédé.", reference: "bionic-phg", visualStatus: "reference-only" },
];

export const PLAYER_PROSTHETICS_LORE_V1 = {
  reconstructionSource: "https://predator.illfonic.com/",
  bionicSource: "https://forum.predator.illfonic.com/t/patch-notes-2-42/28894",
  forcedAugmentationSource: "https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator",
  rule: "La défiance envers une augmentation volontaire est une coutume de clan créée pour le jeu, pas une interdiction universelle attestée.",
} as const;

export interface PlayerLimbV1 {
  slot: PlayerBodySlotV1;
  /** Underlying anatomy: a fitted prosthesis never grows a lost natural limb back. */
  condition: PlayerInjuryConditionV1;
  stabilized: boolean;
  prosthesis: { modelId: string; reason: PlayerProsthesisReasonV1; installedAt: string; damaged: boolean } | null;
}

export interface PlayerTraumaV1 {
  id: string;
  sessionId: string;
  missionId: string;
  slot: PlayerBodySlotV1;
  source: "severe-incapacitation" | "boss-finisher" | "severe-hazard" | "forced-augmentation";
  severity: "serious" | "severed";
  at: string;
}

export interface PlayerProstheticsReceiptV1 {
  id: string;
  revision: number;
  action: "stabilize" | "restore" | "install" | "set-mode";
  slot: PlayerBodySlotV1 | null;
  modelId: string | null;
  mode: PlayerInjuryModeV1 | null;
  reason: PlayerProsthesisReasonV1 | null;
  cost: number;
  /** Local traditionalist standing only; never the player's acquired rank. */
  standingDelta: number;
  at: string;
  locationId: "clan-lodge" | "ship-medbay";
}

export interface PlayerProstheticsStateV1 {
  version: 1;
  ownerCreatedAt: string;
  revision: number;
  mode: PlayerInjuryModeV1;
  limbs: Record<PlayerBodySlotV1, PlayerLimbV1>;
  traumas: PlayerTraumaV1[];
  receipts: PlayerProstheticsReceiptV1[];
  /** Retained across repairs/replacements: no repeat cultural charge on one slot. */
  electiveSlots: PlayerBodySlotV1[];
  traditionalistStanding: number;
}

export type PlayerWorkshopPresenceV1 =
  | { kind: "homeworld-interior"; buildingId: string; pointId: string; inInteractionRange: boolean }
  | { kind: "ship"; roomId: string; atTreatmentStation: boolean }
  | { kind: "remote" };

export interface PlayerProstheticsContextV1 {
  ownerCreatedAt: string;
  clanMarks: number;
  isBadBlood: boolean;
  presence: PlayerWorkshopPresenceV1;
  now: string;
}

export interface PlayerProstheticsCommandV1 {
  id: string;
  expectedRevision: number;
  action: "stabilize" | "restore" | "install" | "set-mode";
  slot?: PlayerBodySlotV1;
  modelId?: string;
  mode?: PlayerInjuryModeV1;
  acknowledgeElective?: boolean;
}

export interface PlayerProstheticsResultV1 {
  ok: boolean;
  state: PlayerProstheticsStateV1 | null;
  clanMarks: number;
  message: string;
  reason: string;
  receipt?: PlayerProstheticsReceiptV1;
  alreadyApplied?: boolean;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const key = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 240;
const date = (value: unknown): value is string => typeof value === "string" && Number.isFinite(Date.parse(value));
const integer = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const slot = (value: unknown): value is PlayerBodySlotV1 => PLAYER_BODY_SLOTS_V1.includes(value as PlayerBodySlotV1);
const mode = (value: unknown): value is PlayerInjuryModeV1 => ["assisted", "standard", "severe"].includes(value as string);
const condition = (value: unknown): value is PlayerInjuryConditionV1 => ["sound", "injured", "disabled", "missing"].includes(value as string);
const prosthesisReason = (value: unknown): value is PlayerProsthesisReasonV1 => ["medical", "elective", "legacy"].includes(value as string);
const traumaSource = (value: unknown): value is PlayerTraumaV1["source"] => ["severe-incapacitation", "boss-finisher", "severe-hazard", "forced-augmentation"].includes(value as string);

export function playerProsthesisModelV1(id: unknown): PlayerProsthesisModelV1 | undefined {
  return PLAYER_PROSTHESIS_MODELS_V1.find(model => model.id === id);
}

export function playerProsthesisFitsV1(model: PlayerProsthesisModelV1, target: PlayerBodySlotV1): boolean {
  return target.endsWith(`-${model.kind}`);
}

export function emptyPlayerProstheticsV1(ownerCreatedAt: string): PlayerProstheticsStateV1 {
  return {
    version: 1, ownerCreatedAt, revision: 0, mode: "standard",
    limbs: Object.fromEntries(PLAYER_BODY_SLOTS_V1.map(id => [id, {
      slot: id, condition: "sound", stabilized: true, prosthesis: null,
    }])) as Record<PlayerBodySlotV1, PlayerLimbV1>,
    traumas: [], receipts: [], electiveSlots: [], traditionalistStanding: 0,
  };
}

export type PlayerProstheticsInspectionV1 =
  | { status: "legacy"; state: null }
  | { status: "ready"; state: PlayerProstheticsStateV1 }
  | { status: "future" | "invalid" | "foreign"; state: null };

/** Fail closed for writes; callers preserve an unsupported raw field on import. */
export function inspectPlayerProstheticsV1(value: unknown, ownerCreatedAt: string): PlayerProstheticsInspectionV1 {
  if (value === undefined || value === null) return { status: "legacy", state: null };
  if (!record(value)) return { status: "invalid", state: null };
  if (typeof value.version === "number" && value.version > 1) return { status: "future", state: null };
  if (value.ownerCreatedAt !== ownerCreatedAt) return { status: "foreign", state: null };
  if (value.version !== 1 || !date(value.ownerCreatedAt) || !integer(value.revision) || !mode(value.mode)
    || !record(value.limbs) || !Array.isArray(value.traumas) || !Array.isArray(value.receipts)
    || !Array.isArray(value.electiveSlots) || !value.electiveSlots.every(slot)
    || new Set(value.electiveSlots).size !== value.electiveSlots.length
    || !Number.isSafeInteger(value.traditionalistStanding) || (value.traditionalistStanding as number) > 0
    || (value.traditionalistStanding as number) < -24) return { status: "invalid", state: null };
  const limbs = {} as Record<PlayerBodySlotV1, PlayerLimbV1>;
  for (const id of PLAYER_BODY_SLOTS_V1) {
    const limb = value.limbs[id];
    if (!record(limb) || limb.slot !== id || !condition(limb.condition) || typeof limb.stabilized !== "boolean")
      return { status: "invalid", state: null };
    let implant: PlayerLimbV1["prosthesis"] = null;
    if (limb.prosthesis !== null) {
      const p = limb.prosthesis;
      if (!record(p) || !prosthesisReason(p.reason) || !date(p.installedAt) || typeof p.damaged !== "boolean")
        return { status: "invalid", state: null };
      const model = playerProsthesisModelV1(p.modelId);
      if (!model || !playerProsthesisFitsV1(model, id)) return { status: "invalid", state: null };
      implant = { modelId: model.id, reason: p.reason, installedAt: p.installedAt, damaged: p.damaged };
    }
    if (id === "torso" && (limb.condition === "missing" || implant)) return { status: "invalid", state: null };
    limbs[id] = { slot: id, condition: limb.condition, stabilized: limb.stabilized, prosthesis: implant };
  }
  const traumas: PlayerTraumaV1[] = [];
  const traumaIds = new Set<string>();
  const traumaSessions = new Set<string>();
  for (const t of value.traumas) {
    if (!record(t) || !key(t.id) || !key(t.sessionId) || !key(t.missionId) || !slot(t.slot) || !traumaSource(t.source)
      || !["serious", "severed"].includes(t.severity as string) || !date(t.at) || traumaIds.has(t.id) || traumaSessions.has(t.sessionId)
      || (t.slot === "torso" && t.severity === "severed")) return { status: "invalid", state: null };
    traumaIds.add(t.id); traumaSessions.add(t.sessionId);
    traumas.push({ id: t.id, sessionId: t.sessionId, missionId: t.missionId, slot: t.slot,
      source: t.source, severity: t.severity as PlayerTraumaV1["severity"], at: t.at });
  }
  const receipts: PlayerProstheticsReceiptV1[] = [];
  const receiptIds = new Set<string>();
  const elected = new Set<PlayerBodySlotV1>();
  const sanctioned = new Set<PlayerBodySlotV1>();
  let priorRevision = 0;
  for (const r of value.receipts) {
    if (!record(r) || !key(r.id) || receiptIds.has(r.id) || !integer(r.revision) || r.revision <= priorRevision
      || r.revision > value.revision || !["stabilize", "restore", "install", "set-mode"].includes(r.action as string)
      || !(r.slot === null || slot(r.slot)) || !(r.modelId === null || playerProsthesisModelV1(r.modelId))
      || !(r.reason === null || prosthesisReason(r.reason)) || !(r.mode === null || mode(r.mode)) || !integer(r.cost)
      || ![0, -4].includes(r.standingDelta as number) || !date(r.at)
      || !["clan-lodge", "ship-medbay"].includes(r.locationId as string)) return { status: "invalid", state: null };
    if (r.modelId !== null && (r.slot === null || !playerProsthesisFitsV1(playerProsthesisModelV1(r.modelId)!, r.slot as PlayerBodySlotV1)))
      return { status: "invalid", state: null };
    if (r.action === "set-mode" && (!mode(r.mode) || r.slot !== null || r.modelId !== null || r.reason !== null || r.cost !== 0 || r.standingDelta !== 0))
      return { status: "invalid", state: null };
    if (r.action !== "set-mode" && r.mode !== null) return { status: "invalid", state: null };
    if (r.action !== "install" && (r.cost !== 0 || r.standingDelta !== 0)) return { status: "invalid", state: null };
    if (r.action === "install" && (r.modelId === null || r.reason === null || r.slot === null)) return { status: "invalid", state: null };
    if (r.action === "install" && r.reason === "elective" && slot(r.slot)) elected.add(r.slot);
    if (r.standingDelta !== 0) {
      if (r.action !== "install" || r.reason !== "elective" || !slot(r.slot) || sanctioned.has(r.slot))
        return { status: "invalid", state: null };
      sanctioned.add(r.slot);
    }
    receiptIds.add(r.id); priorRevision = r.revision;
    receipts.push({ id: r.id, revision: r.revision, action: r.action as PlayerProstheticsReceiptV1["action"],
      slot: r.slot as PlayerBodySlotV1 | null, modelId: r.modelId as string | null, reason: r.reason as PlayerProsthesisReasonV1 | null,
      mode: r.mode as PlayerInjuryModeV1 | null,
      cost: r.cost, standingDelta: r.standingDelta as number, at: r.at, locationId: r.locationId as PlayerProstheticsReceiptV1["locationId"] });
  }
  if (receipts.reduce((sum, receipt) => sum + receipt.standingDelta, 0) !== value.traditionalistStanding)
    return { status: "invalid", state: null };
  if ((receipts.filter(receipt => receipt.action === "set-mode").at(-1)?.mode ?? "standard") !== value.mode)
    return { status: "invalid", state: null };
  if (value.revision !== receipts.length + traumas.length || elected.size !== value.electiveSlots.length
    || value.electiveSlots.some(id => !elected.has(id))) return { status: "invalid", state: null };
  return { status: "ready", state: {
    version: 1, ownerCreatedAt, revision: value.revision, mode: value.mode, limbs, traumas, receipts,
    electiveSlots: [...value.electiveSlots], traditionalistStanding: value.traditionalistStanding as number,
  } };
}

/** For legacy saves use null; future/invalid fields must be retained by save.ts. */
export function normalizePlayerProstheticsV1(value: unknown, ownerCreatedAt: string): PlayerProstheticsStateV1 | null {
  return inspectPlayerProstheticsV1(value, ownerCreatedAt).state;
}

/** Ordinary campaign writes cannot drop or rewind an existing medical history. */
export function isPlayerProstheticsSuccessorV1(before: unknown, after: unknown, ownerCreatedAt: string): boolean {
  const previous = inspectPlayerProstheticsV1(before, ownerCreatedAt);
  const next = inspectPlayerProstheticsV1(after, ownerCreatedAt);
  if (!["legacy", "ready"].includes(previous.status) || !["legacy", "ready"].includes(next.status)) return false;
  if (!previous.state) return true;
  if (!next.state || next.state.revision < previous.state.revision) return false;
  if (next.state.revision === previous.state.revision) return JSON.stringify(previous.state) === JSON.stringify(next.state);
  return previous.state.receipts.every((receipt, index) => JSON.stringify(receipt) === JSON.stringify(next.state!.receipts[index]))
    && previous.state.traumas.every((trauma, index) => JSON.stringify(trauma) === JSON.stringify(next.state!.traumas[index]));
}

/** null means no new intervention; a number is the exact balance change required by the same save write. */
export function playerProstheticsNewInterventionCostV1(before: unknown, after: unknown, ownerCreatedAt: string): number | null {
  const previous = inspectPlayerProstheticsV1(before, ownerCreatedAt).state;
  const next = inspectPlayerProstheticsV1(after, ownerCreatedAt).state;
  const offset = previous?.receipts.length ?? 0;
  if (!next || next.receipts.length <= offset) return null;
  return next.receipts.slice(offset).reduce((sum, receipt) => sum + receipt.cost, 0);
}

export function playerWorkshopLocationV1(presence: PlayerWorkshopPresenceV1): "clan-lodge" | "ship-medbay" | null {
  if (presence.kind === "homeworld-interior" && presence.buildingId === "clan-lodge"
    && presence.pointId === "medbay-service" && presence.inInteractionRange) return "clan-lodge";
  if (presence.kind === "ship" && presence.roomId === "medbay" && presence.atTreatmentStation) return "ship-medbay";
  return null;
}

export function playerLimbNeedsCareV1(limb: PlayerLimbV1): boolean {
  return limb.prosthesis ? limb.prosthesis.damaged : limb.condition !== "sound";
}

/** Read-only triage for the workshop. A fresh wound takes precedence over a
 * stabilized one; within that group, an unreconstructed loss is shown first.
 * This presentation choice does not rewrite the V1 movement/recovery contract
 * already frozen by an active hunt. */
export function playerProstheticsCareSlotV1(raw: unknown, ownerCreatedAt: string): PlayerBodySlotV1 | null {
  const state = inspectPlayerProstheticsV1(raw, ownerCreatedAt).state;
  if (!state) return null;
  const unresolved = PLAYER_BODY_SLOTS_V1.filter(id => playerLimbNeedsCareV1(state.limbs[id]));
  const fresh = unresolved.filter(id => !state.limbs[id].stabilized);
  const candidates = fresh.length ? fresh : unresolved;
  return candidates.find(id => state.limbs[id].condition === "missing" && !state.limbs[id].prosthesis)
    ?? candidates[0] ?? null;
}

export function playerLimbStatusV1(limb: PlayerLimbV1): string {
  if (limb.prosthesis) return limb.prosthesis.damaged ? "Prothèse endommagée" : "Fonction restaurée";
  return { sound: "Fonctionnel", injured: "Blessé", disabled: "Fonction diminuée", missing: "Membre perdu · assistance disponible" }[limb.condition];
}

export function quotePlayerProsthesisV1(state: PlayerProstheticsStateV1, target: PlayerBodySlotV1,
  modelId: string, isBadBlood: boolean) {
  const limb = state.limbs[target], model = playerProsthesisModelV1(modelId);
  if (!model || !playerProsthesisFitsV1(model, target)) return null;
  const medicallyRequired = limb.condition === "disabled" || limb.condition === "missing";
  const reason: PlayerProsthesisReasonV1 = limb.prosthesis?.reason ?? (medicallyRequired ? "medical" : "elective");
  const firstElective = reason === "elective" && !state.electiveSlots.includes(target);
  return {
    reason, cost: medicallyRequired || limb.prosthesis?.modelId === modelId ? 0 : model.price,
    standingDelta: firstElective && !isBadBlood ? -4 : 0,
    needsConsent: firstElective,
  };
}

export function transactPlayerProstheticsV1(value: unknown, context: PlayerProstheticsContextV1,
  command: PlayerProstheticsCommandV1): PlayerProstheticsResultV1 {
  const inspected = inspectPlayerProstheticsV1(value, context.ownerCreatedAt);
  const fail = (reason: string, message: string): PlayerProstheticsResultV1 => ({
    ok: false, state: inspected.state, clanMarks: context.clanMarks, reason, message,
  });
  if (!["legacy", "ready"].includes(inspected.status)) return fail(inspected.status, "Ce dossier ne peut pas être modifié dans cette version.");
  if (!date(context.ownerCreatedAt) || !date(context.now) || !integer(context.clanMarks)
    || !key(command.id) || !integer(command.expectedRevision)) return fail("invalid-command", "L’intervention n’a pas pu être préparée.");
  const state = inspected.state ?? emptyPlayerProstheticsV1(context.ownerCreatedAt);
  const duplicate = state.receipts.find(receipt => receipt.id === command.id);
  if (duplicate) {
    if (duplicate.action !== command.action || (command.action !== "set-mode" && duplicate.slot !== command.slot)
      || (command.action === "install" && duplicate.modelId !== command.modelId)
      || (command.action === "set-mode" && duplicate.mode !== command.mode))
      return fail("command-id-conflict", "Cette référence appartient à une autre intervention.");
    return { ok: true, state, clanMarks: context.clanMarks, reason: "already-applied",
      message: "Cette intervention est déjà inscrite ; aucun nouveau prélèvement.", receipt: duplicate, alreadyApplied: true };
  }
  if (command.expectedRevision !== state.revision) return fail("stale", "Le dossier a changé. Relisez le diagnostic avant de confirmer.");
  if (state.revision >= Number.MAX_SAFE_INTEGER) return fail("revision-limit", "Le dossier doit être exporté avant une nouvelle intervention.");
  const locationId = playerWorkshopLocationV1(context.presence);
  if (!locationId) return fail("not-at-workshop", "Rejoignez le soigneur de la Maison des soins ou l’infirmerie de votre vaisseau.");
  const next = structuredClone(state);
  let cost = 0, standingDelta = 0, modelId: string | null = null, reason: PlayerProsthesisReasonV1 | null = null;
  if (command.action === "set-mode") {
    if (!mode(command.mode)) return fail("invalid-mode", "Choisissez une règle de récupération disponible.");
    if (state.mode === command.mode) return fail("no-change", "Cette règle de récupération est déjà active.");
    next.mode = command.mode;
  } else {
    if (!slot(command.slot)) return fail("invalid-slot", "Choisissez le membre à examiner.");
    const limb = next.limbs[command.slot];
    if (command.action === "stabilize") {
      if (!playerLimbNeedsCareV1(limb) || limb.stabilized) return fail("no-change", "Ce membre ne nécessite pas de stabilisation.");
      limb.stabilized = true;
    } else if (command.action === "restore") {
      if (!playerLimbNeedsCareV1(limb)) return fail("no-change", "Les fonctions de ce membre sont déjà rétablies.");
      if (limb.prosthesis) {
        limb.prosthesis.damaged = false; modelId = limb.prosthesis.modelId; reason = limb.prosthesis.reason;
      } else if (limb.condition === "missing") {
        const model = PLAYER_PROSTHESIS_MODELS_V1.find(item => playerProsthesisFitsV1(item, command.slot!));
        if (!model) return fail("unsupported-reconstruction", "Ce traumatisme nécessite un traitement naturel.");
        modelId = model.id; reason = "medical";
        limb.prosthesis = { modelId, reason, installedAt: context.now, damaged: false };
      } else {
        // Disabled tissue is a functional injury, not proof of irreversible loss.
        limb.condition = "sound";
      }
      limb.stabilized = true;
    } else if (command.action === "install") {
      const model = playerProsthesisModelV1(command.modelId);
      if (!model || !playerProsthesisFitsV1(model, command.slot)) return fail("incompatible-model", "Cette pièce ne correspond pas au membre choisi.");
      const quote = quotePlayerProsthesisV1(state, command.slot, model.id, context.isBadBlood)!;
      if (quote.reason === "elective" && locationId !== "clan-lodge")
        return fail("full-workshop-required", "La transformation volontaire se pratique à l’atelier de reconstruction du clan.");
      if (quote.needsConsent && command.acknowledgeElective !== true)
        return fail("elective-confirmation-required", "Relisez et acceptez les conséquences de la transformation volontaire.");
      if (limb.prosthesis?.modelId === model.id && !limb.prosthesis.damaged)
        return fail("no-change", "Cette prothèse est déjà posée et fonctionnelle.");
      if (context.clanMarks < quote.cost) return fail("insufficient-marks", "Marques insuffisantes pour cette transformation. Les soins essentiels restent gratuits.");
      cost = quote.cost; standingDelta = quote.standingDelta; reason = quote.reason; modelId = model.id;
      limb.prosthesis = { modelId, reason, installedAt: context.now, damaged: false };
      // Replacement records the underlying loss; taking off equipment must not regrow anatomy.
      limb.condition = "missing"; limb.stabilized = true;
      if (reason === "elective" && !next.electiveSlots.includes(command.slot)) next.electiveSlots.push(command.slot);
      next.traditionalistStanding += standingDelta;
    } else return fail("unknown-action", "Cette intervention n’est pas disponible.");
  }
  next.revision++;
  const receipt: PlayerProstheticsReceiptV1 = {
    id: command.id, revision: next.revision, action: command.action, slot: command.action === "set-mode" ? null : command.slot!,
    modelId, mode: command.action === "set-mode" ? command.mode! : null, reason, cost, standingDelta, at: context.now, locationId,
  };
  next.receipts.push(receipt);
  const message = command.action === "set-mode" ? "Règle de récupération mise à jour. Les cicatrices et l’historique sont conservés."
    : command.action === "stabilize" ? "Blessure stabilisée. Les soins définitifs sont disponibles ici gratuitement."
    : command.action === "restore" ? "Fonctions restaurées. Aucun honneur perdu, aucune marque prélevée."
    : `Prothèse posée et étalonnée.${cost ? ` ${cost} marques prélevées.` : " Reconstruction prise en charge."}${standingDelta ? " Défiance traditionaliste locale : −4." : " Aucune perte d’honneur."}`;
  return { ok: true, state: next, clanMarks: context.clanMarks - cost, reason: "applied", message, receipt };
}

/** Only explicit severe encounter evidence may enter this route. Ordinary hits never call it. */
export function recordPlayerSevereInjuryV1(value: unknown, ownerCreatedAt: string, event: PlayerTraumaV1,
  evidence: { confirmedSevere: boolean; protectedEncounter: boolean }): { ok: boolean; state: PlayerProstheticsStateV1 | null; reason: string } {
  const inspected = inspectPlayerProstheticsV1(value, ownerCreatedAt);
  const reject = (reason: string) => ({ ok: false, state: inspected.state, reason });
  if (!["ready", "legacy"].includes(inspected.status)) return reject(inspected.status);
  if (!date(ownerCreatedAt) || !key(event.id) || !key(event.sessionId) || !key(event.missionId) || !slot(event.slot)
    || !traumaSource(event.source) || !["serious", "severed"].includes(event.severity) || !date(event.at)
    || (event.severity === "severed" && (event.slot === "torso" || event.source === "severe-incapacitation"))) return reject("invalid-event");
  if (!evidence.confirmedSevere || evidence.protectedEncounter) return reject("not-a-severe-campaign-event");
  const state = inspected.state ?? emptyPlayerProstheticsV1(ownerCreatedAt);
  if (state.traumas.some(trauma => trauma.id === event.id || trauma.sessionId === event.sessionId))
    return { ok: true, state, reason: "already-applied" };
  if (state.revision >= Number.MAX_SAFE_INTEGER) return reject("revision-limit");
  const next = structuredClone(state), limb = next.limbs[event.slot];
  const effectiveSeverity = next.mode === "severe" && event.slot !== "torso" && !limb.prosthesis ? event.severity : "serious";
  next.traumas.push({ ...event, severity: effectiveSeverity });
  if (limb.prosthesis) limb.prosthesis.damaged = true;
  else limb.condition = limb.condition === "missing" || effectiveSeverity === "severed" ? "missing" : "disabled";
  limb.stabilized = false;
  next.revision++;
  return { ok: true, state: next, reason: "recorded" };
}

/**
 * Defeat after spending the second wind is verifiable severe incapacity.
 * It records a general torso trauma, never fabricates a severed arm or an impact side.
 */
export function playerTraumaFromFailedHuntV1(result: {
  missionId: string; outcome: string; secondWindUsed: boolean; completedAt: string;
}, sessionId: string, protectedEncounter = false): PlayerTraumaV1 | null {
  if (protectedEncounter || result.outcome !== "failed" || !result.secondWindUsed || !key(sessionId)
    || !key(result.missionId) || !date(result.completedAt)) return null;
  return { id: `trauma:${sessionId}`, sessionId, missionId: result.missionId, slot: "torso",
    source: "severe-incapacitation", severity: "serious", at: result.completedAt };
}

/** The same live campaign lease and counted mission settlement authorize the medical entry. */
export function settlePlayerProstheticsHuntV1(value: unknown, ownerCreatedAt: string, result: {
  missionId: string; outcome: string; secondWindUsed: boolean; completedAt: string;
  playerAnatomicalTraumaV1?: PlayerAnatomicalTraumaV1;
}, lease: { ownerSaveCreatedAt: string; missionId: string; runId: string; encounterRun: number },
progress: { beforeAttempts: number; afterAttempts: number; protectedEncounter: boolean }) {
  const inspected = inspectPlayerProstheticsV1(value, ownerCreatedAt);
  if (!["legacy", "ready"].includes(inspected.status)) return { ok: false, state: null, reason: inspected.status };
  if (lease.ownerSaveCreatedAt !== ownerCreatedAt || lease.missionId !== result.missionId || !key(lease.runId)
    || !integer(lease.encounterRun) || lease.encounterRun !== progress.beforeAttempts
    || progress.afterAttempts !== progress.beforeAttempts + 1)
    return { ok: false, state: inspected.state, reason: "stale-hunt-lease" };
  if (result.playerAnatomicalTraumaV1 !== undefined &&
    (!result.secondWindUsed || !isPlayerAnatomicalTraumaV1(result.playerAnatomicalTraumaV1, result.missionId,
      lease.encounterRun, inspected.state?.mode ?? "standard")))
    return { ok: false, state: inspected.state, reason: "invalid-anatomical-evidence" };
  const trauma = !progress.protectedEncounter && result.playerAnatomicalTraumaV1
    ? playerAnatomicalTraumaRecordV1(result.playerAnatomicalTraumaV1, lease.runId, result.completedAt)
    : playerTraumaFromFailedHuntV1(result, lease.runId, progress.protectedEncounter);
  return trauma ? recordPlayerSevereInjuryV1(value, ownerCreatedAt, trauma,
    { confirmedSevere: true, protectedEncounter: progress.protectedEncounter })
    : { ok: true, state: inspected.state, reason: progress.protectedEncounter ? "protected-encounter" : "no-severe-trauma" };
}

/** One bounded sequel applies at a time; assisted mode keeps history without a movement penalty. */
export function playerProstheticsEffectsV1(raw: unknown, ownerCreatedAt?: string) {
  const owner = ownerCreatedAt ?? (record(raw) && typeof raw.ownerCreatedAt === "string" ? raw.ownerCreatedAt : "");
  const value = inspectPlayerProstheticsV1(raw, owner).state;
  const unresolved = value ? PLAYER_BODY_SLOTS_V1.filter(id => playerLimbNeedsCareV1(value.limbs[id])) : [];
  const activeSlot = unresolved.find(id => value!.limbs[id].condition === "missing") ?? unresolved[0] ?? null;
  const active = activeSlot && value ? value.limbs[activeSlot] : null;
  const mobilityMultiplier = !active || value?.mode === "assisted" ? 1 : active.stabilized ? 0.97 : 0.94;
  return {
    activeInjurySlot: activeSlot, unresolvedInjuries: unresolved.length, moveSpeedMultiplier: mobilityMultiplier,
    canMove: true as const, canUseEssentialActions: true as const,
    maxMovementPenalty: 0.06, medicalRecoveryCost: 0,
  };
}

export function normalizePlayerRecoverySpeedV1(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0.94, value)) : 1;
}

/** Use the fresh movement target, never a previously reduced velocity. */
export function playerRecoveryVelocityV1(baseVelocity: number, multiplier: unknown): number {
  return Number.isFinite(baseVelocity) ? baseVelocity * normalizePlayerRecoverySpeedV1(multiplier) : 0;
}

/** Narrow integration helper: preserve the entire caller's save and atomically replace only two fields. */
export function playerProstheticsSavePatchV1<P extends { clanMarks: number; honor: number }>(result: PlayerProstheticsResultV1,
  profile: P) {
  if (!result.ok || !result.state) return null;
  return { prostheticsV1: result.state, profile: { ...profile, clanMarks: result.clanMarks } };
}
