import type { ArsenalRuntimeState, GearRuntimeSlot } from "./arsenal";
import type { HuntTrap } from "./huntSystems";
import { isMimicryTrapV275, mimicryTrapActiveV275, mimicryClipV275, restoreMimicryTrapV275,
  type MimicryHuntTrapV275, type MimicryTrapAudioV275, type MimicryClipIdV275 } from "./mimicryTrapsV275";
import { motionDetectorActiveV275, restoreMotionDetectorV275,
  type MotionDetectorV275 } from "./motionDetectorV275";
import type { WorldPoint } from "./worldBlueprints";

/** Local LLH handling rules; these are not documented as PHG pickup mechanics. */
export const HUNT_DEVICE_RECOVERY_RANGE_V276 = 88;
export const HUNT_DEVICE_RECOVERY_LIMIT_V276 = 256;
export interface HuntDeviceRecoveryReceiptV276 {
  version: 1;
  slotIndex: 0 | 1;
  spentSequence: number;
  recoveredAtSeconds: number;
  origin: WorldPoint;
  brokenCoverIds: string[];
  device: MimicryHuntTrapV275 | MotionDetectorV275;
}
export type HuntDeviceKindV276 = "audio-decoy" | "snare" | "motion-sensor";
export type HuntDeviceActionV276 = "recover" | "neutralize";
export type HuntDeviceBlockerV276 = "invalid" | "not-found" | "foreign-owner" | "dead" |
  "unstable" | "hands-busy" | "in-flight" | "out-of-reach" | "blocked" | "used" | "no-slot" | "full";
export interface HuntDeviceStateV276 {
  traps: HuntTrap[];
  motionSensors: MotionDetectorV275[];
  arsenal: ArsenalRuntimeState;
  audioEvents: MimicryTrapAudioV275[];
}
export interface HuntDeviceContextV276 {
  readonly ownerId: string;
  readonly origin: WorldPoint;
  readonly alive: boolean;
  readonly grounded: boolean;
  readonly handsFree: boolean;
  readonly elapsedSeconds: number;
  readonly brokenCoverIds?: readonly string[];
  /** Current physical geometry, including walls and solid cover. Fail closed. */
  readonly canReach: (from: WorldPoint, to: WorldPoint) => boolean;
}
export interface HuntDeviceReadoutV276 {
  readonly id: string;
  readonly kind: HuntDeviceKindV276;
  readonly label: string;
  readonly phase: string;
  readonly phaseLabel: string;
  readonly clipId: MimicryClipIdV275 | null;
  readonly clipLabel: string | null;
  readonly remainingSeconds: number;
  readonly distancePx: number;
  readonly recoverBlocker: HuntDeviceBlockerV276 | null;
  readonly neutralizeBlocker: HuntDeviceBlockerV276 | null;
  readonly canRecover: boolean;
  readonly canNeutralize: boolean;
}
interface Device {
  id: string; kind: HuntDeviceKindV276; ownerId: string; point: WorldPoint;
  phase: string; remainingSeconds: number; used: boolean; lastSteppedAtSeconds: number;
  clipId: MimicryClipIdV275 | null;
}
const LABELS: Record<HuntDeviceKindV276, string> = {
  "audio-decoy": "Leurre sonore", snare: "Piège de capture", "motion-sensor": "Capteur de mouvement",
};
const PHASES: Readonly<Record<string, string>> = {
  flying: "En vol", arming: "Armement", armed: "En veille", active: "Balayage", triggered: "Déclenché",
};
const finite = (value: number) => Number.isFinite(value);
const point = (value: WorldPoint) => !!value && finite(value.x) && finite(value.y);

function fromTrap(trap: MimicryHuntTrapV275): Device {
  return { id: trap.id, kind: trap.kind, ownerId: trap.ownerId, point: { x: trap.x, y: trap.y },
    phase: trap.mimicryV275.phase, remainingSeconds: trap.remainingSeconds,
    used: trap.triggered || trap.targetId !== null || trap.mimicryV275.pulseSerial > 0,
    lastSteppedAtSeconds: trap.mimicryV275.lastSteppedAtSeconds,
    clipId: trap.mimicryV275.configuration.clipId };
}
function fromSensor(device: MotionDetectorV275): Device {
  return { id: device.id, kind: "motion-sensor", ownerId: device.ownerId, point: { x: device.x, y: device.y },
    phase: device.phase, remainingSeconds: device.remainingSeconds, used: device.pulseSerial > 0,
    lastSteppedAtSeconds: device.lastSteppedAtSeconds, clipId: null };
}
const object = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === "object" && !Array.isArray(raw);
/** Preserve the paid identity and the unspent physical state, never just an
 * asserted refund counter. Absent ledgers are the unchanged legacy contract. */
export function isHuntDeviceRecoveryLedgerV276(raw: unknown, sequence: number,
  elapsedSeconds: number): raw is HuntDeviceRecoveryReceiptV276[] | undefined {
  if (raw === undefined) return true;
  if (!Array.isArray(raw) || raw.length > HUNT_DEVICE_RECOVERY_LIMIT_V276 ||
      !Number.isSafeInteger(sequence) || sequence < raw.length || !finite(elapsedSeconds) || elapsedSeconds < 0) return false;
  const ids = new Set<string>(), serials = new Set<number>();
  let at = 0, spent = 0;
  for (const row of raw) {
    if (!object(row) || Object.keys(row).sort().join() !== "brokenCoverIds,device,origin,recoveredAtSeconds,slotIndex,spentSequence,version" ||
        row.version !== 1 || (row.slotIndex !== 0 && row.slotIndex !== 1) ||
        !Number.isSafeInteger(row.spentSequence) || (row.spentSequence as number) < Math.max(1, spent) ||
        (row.spentSequence as number) > sequence || typeof row.recoveredAtSeconds !== "number" ||
        !finite(row.recoveredAtSeconds) || row.recoveredAtSeconds < at || row.recoveredAtSeconds > elapsedSeconds + .000001 ||
        !object(row.origin) || typeof row.origin.x !== "number" || typeof row.origin.y !== "number" ||
        !point(row.origin as unknown as WorldPoint) || !Array.isArray(row.brokenCoverIds) || row.brokenCoverIds.length > 256 ||
        row.brokenCoverIds.some(id => typeof id !== "string" || !id || id.length > 160) ||
        new Set(row.brokenCoverIds).size !== row.brokenCoverIds.length) return false;
    const trap = restoreMimicryTrapV275(row.device), sensor = trap ? null : restoreMotionDetectorV275(row.device);
    const device = trap ? fromTrap(trap) : sensor ? fromSensor(sensor) : null;
    // At the exact arming boundary a sensor is already active, but has not
    // emitted its first scan. The runtime can refund it, so its native receipt
    // must remain loadable without admitting any device that has consumed a pulse.
    const refundablePhase = trap ? ["arming", "armed"].includes(trap.mimicryV275.phase)
      : sensor?.phase === "arming" || sensor?.phase === "active" && sensor.pulseSerial === 0 && sensor.pulseInSeconds === 0;
    if (!device || device.ownerId !== "hunter" || device.used || !refundablePhase ||
        device.remainingSeconds <= 0 || device.lastSteppedAtSeconds > row.recoveredAtSeconds + .000001 ||
        Math.hypot(device.point.x - row.origin.x, device.point.y - row.origin.y) > HUNT_DEVICE_RECOVERY_RANGE_V276) return false;
    const serial = Number(device.id.split(":").at(-1));
    if (!Number.isSafeInteger(serial) || serial < 0 || serial >= (row.spentSequence as number) ||
        device.id !== `${device.kind}:${serial}` || ids.has(device.id) || serials.has(serial)) return false;
    ids.add(device.id); serials.add(serial); at = row.recoveredAtSeconds; spent = row.spentSequence as number;
  }
  return true;
}
export function cloneHuntDeviceRecoveryLedgerV276(rows: readonly HuntDeviceRecoveryReceiptV276[]): HuntDeviceRecoveryReceiptV276[] {
  return JSON.parse(JSON.stringify(rows)) as HuntDeviceRecoveryReceiptV276[];
}
function devices(state: HuntDeviceStateV276): Device[] {
  return [
    ...state.traps.filter(isMimicryTrapV275).filter(mimicryTrapActiveV275).map(fromTrap),
    ...state.motionSensors.filter(sensor => restoreMotionDetectorV275(sensor) && motionDetectorActiveV275(sensor)).map(fromSensor),
  ];
}
function duplicateId(state: HuntDeviceStateV276, id: string) {
  return state.traps.filter(trap => trap.id === id).length + state.motionSensors.filter(sensor => sensor.id === id).length !== 1;
}
function basicBlocker(state: HuntDeviceStateV276, device: Device, context: HuntDeviceContextV276): HuntDeviceBlockerV276 | null {
  if (!point(context.origin) || !finite(context.elapsedSeconds) || context.elapsedSeconds < 0 ||
      device.lastSteppedAtSeconds > context.elapsedSeconds + .000001 || duplicateId(state, device.id)) return "invalid";
  if (device.ownerId !== context.ownerId) return "foreign-owner";
  if (!context.alive) return "dead";
  if (!context.grounded) return "unstable";
  if (!context.handsFree) return "hands-busy";
  if (device.phase === "flying") return "in-flight";
  if (Math.hypot(device.point.x - context.origin.x, device.point.y - context.origin.y) > HUNT_DEVICE_RECOVERY_RANGE_V276)
    return "out-of-reach";
  if (typeof context.canReach !== "function" || context.canReach(context.origin, device.point) !== true) return "blocked";
  return null;
}
const validSlot = (slot: GearRuntimeSlot) => Number.isInteger(slot.charges) && Number.isInteger(slot.maxCharges) &&
  slot.charges >= 0 && slot.maxCharges > 0 && slot.charges <= slot.maxCharges;
function refundSlot(state: HuntDeviceStateV276, kind: HuntDeviceKindV276): number {
  return state.arsenal.slots.findIndex(slot => slot.gearId === kind && validSlot(slot) && slot.charges < slot.maxCharges);
}
function recoveryBlocker(state: HuntDeviceStateV276, device: Device, blocked: HuntDeviceBlockerV276 | null, elapsedSeconds: number): HuntDeviceBlockerV276 | null {
  if (blocked) return blocked;
  if (device.used) return "used";
  const ledger = state.arsenal.recoveredDevicesV276;
  if (!isHuntDeviceRecoveryLedgerV276(ledger, state.arsenal.sequence, elapsedSeconds) ||
      (ledger?.length ?? 0) >= HUNT_DEVICE_RECOVERY_LIMIT_V276 || ledger?.some(row => row.device.id === device.id)) return "invalid";
  const serial = Number(device.id.split(":").at(-1));
  if (!Number.isSafeInteger(serial) || serial < 0 || serial >= state.arsenal.sequence || device.id !== `${device.kind}:${serial}`) return "invalid";
  const slots = state.arsenal.slots.filter(slot => slot.gearId === device.kind);
  if (!slots.length) return "no-slot";
  if (slots.some(slot => !validSlot(slot))) return "invalid";
  return refundSlot(state, device.kind) < 0 ? "full" : null;
}

export function huntDeviceBlockerLabelV276(reason: HuntDeviceBlockerV276 | null): string {
  switch (reason) {
    case "foreign-owner": return "Ce dispositif appartient à un autre chasseur.";
    case "dead": return "Le chasseur ne peut plus intervenir.";
    case "unstable": return "Rejoins un appui stable.";
    case "hands-busy": return "Libère tes mains pour manipuler le dispositif.";
    case "in-flight": return "Attends que le dispositif se pose.";
    case "out-of-reach": return "Approche-toi du dispositif.";
    case "blocked": return "Un obstacle empêche de l’atteindre.";
    case "used": return "Déjà déclenché : seule la neutralisation reste possible.";
    case "no-slot": return "Aucun emplacement équipé pour le récupérer.";
    case "full": return "Tes réserves de cet équipement sont pleines.";
    case "not-found": return "Ce dispositif n’est plus présent.";
    case "invalid": return "Ce dispositif ne peut pas être manipulé.";
    default: return "Dispositif intact : récupère une charge.";
  }
}

/** Read-only UI projection. Never changes timers, ledger serials or revealed enemies. */
export function huntDeviceReadoutsV276(state: HuntDeviceStateV276, context: HuntDeviceContextV276): HuntDeviceReadoutV276[] {
  const seen = new Set<string>();
  return devices(state).filter(device => {
    if (seen.has(device.id)) return false;
    seen.add(device.id); return true;
  }).map(device => {
    const neutralizeBlocker = basicBlocker(state, device, context);
    const recoverBlocker = recoveryBlocker(state, device, neutralizeBlocker, context.elapsedSeconds);
    return { id: device.id, kind: device.kind, label: LABELS[device.kind], phase: device.phase,
      phaseLabel: PHASES[device.phase] ?? "Indisponible", clipId: device.clipId,
      clipLabel: device.clipId ? mimicryClipV275(device.clipId)?.label ?? null : null,
      remainingSeconds: device.remainingSeconds,
      distancePx: point(context.origin) ? Math.hypot(device.point.x - context.origin.x, device.point.y - context.origin.y) : Infinity,
      recoverBlocker, neutralizeBlocker, canRecover: recoverBlocker === null, canNeutralize: neutralizeBlocker === null };
  }).sort((a, b) => a.distancePx - b.distancePx || a.id.localeCompare(b.id));
}

/** One state replacement removes the physical device and queued audio together
 * with the capped refund. A repeated action cannot find it and cannot refund twice.
 * Used devices can be neutralized, never reset into a fresh battery or capture. */
export function manageHuntDeviceV276(state: HuntDeviceStateV276, request: {
  deviceId: string; action: HuntDeviceActionV276;
}, context: HuntDeviceContextV276): {
  ok: boolean; state: HuntDeviceStateV276; failure: HuntDeviceBlockerV276 | null;
  removedDeviceId: string | null; refundedSlotIndex: 0 | 1 | null;
} {
  const rejected = (failure: HuntDeviceBlockerV276) => ({ ok: false, state, failure,
    removedDeviceId: null, refundedSlotIndex: null });
  if (request.action !== "recover" && request.action !== "neutralize") return rejected("invalid");
  const device = devices(state).find(candidate => candidate.id === request.deviceId);
  if (!device) return rejected("not-found");
  const base = basicBlocker(state, device, context);
  const failure = request.action === "recover" ? recoveryBlocker(state, device, base, context.elapsedSeconds) : base;
  if (failure) return rejected(failure);
  const index = request.action === "recover" ? refundSlot(state, device.kind) as 0 | 1 : null;
  const physical = device.kind === "motion-sensor" ? state.motionSensors.find(item => item.id === device.id)!
    : state.traps.find(item => item.id === device.id) as MimicryHuntTrapV275;
  const receipt: HuntDeviceRecoveryReceiptV276 | null = index === null ? null : { version: 1, slotIndex: index,
    spentSequence: state.arsenal.sequence, recoveredAtSeconds: context.elapsedSeconds,
    origin: { ...context.origin }, brokenCoverIds: [...(context.brokenCoverIds ?? [])], device: physical };
  const arsenal = { ...state.arsenal,
    slots: state.arsenal.slots.map((slot, at) => at === index ? { ...slot, charges: slot.charges + 1 } : { ...slot }) as [GearRuntimeSlot, GearRuntimeSlot],
    activeEffects: state.arsenal.activeEffects.filter(effect => effect.id !== device.id),
    ...(receipt ? { recoveredDevicesV276: cloneHuntDeviceRecoveryLedgerV276([...(state.arsenal.recoveredDevicesV276 ?? []), receipt]) } : {}),
  };
  return { ok: true, failure: null, removedDeviceId: device.id, refundedSlotIndex: index,
    state: { traps: state.traps.filter(trap => trap.id !== device.id),
      motionSensors: state.motionSensors.filter(sensor => sensor.id !== device.id),
      arsenal, audioEvents: state.audioEvents.filter(event => event.deviceId !== device.id) } };
}
