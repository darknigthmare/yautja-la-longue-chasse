// Wristcomp observations belong to the active hunt. A pin is a fixed position,
// even when the same contact moves or drops out of the bounded journal.
type FieldPoint = { x: number; y: number };
export type WristcompMode = "signatures" | "tracks";
export type WristcompEntry = FieldPoint & {
  id: string;
  kind: "signature" | "contact" | "track";
  label: string;
  observedAt: number;
  heading?: -1 | 1;
};

export interface WristcompState {
  journal: readonly WristcompEntry[];
  pin: WristcompEntry | null;
  reading: { mode: WristcompMode; count: number } | null;
}

export const WRISTCOMP_JOURNAL_LIMIT = 12;
export const WRISTCOMP_SCAN = {
  signatures: { cost: 8, recoverySeconds: 0.7, traceRange: 430, contactRange: 470 },
  tracks: { cost: 4, recoverySeconds: 1.1, range: 180, pulseSeconds: 0.45 },
} as const;

export const EMPTY_WRISTCOMP: WristcompState = { journal: [], pin: null, reading: null };

export function recordWristcompReading(
  state: WristcompState,
  mode: WristcompMode,
  observations: readonly WristcompEntry[],
): WristcompState {
  const unique = [...new Map(observations.map(entry => [entry.id, entry])).values()];
  const seen = new Set(unique.map(entry => entry.id));
  return {
    ...state,
    journal: [...unique, ...state.journal.filter(entry => !seen.has(entry.id))].slice(0, WRISTCOMP_JOURNAL_LIMIT),
    reading: { mode, count: unique.length },
  };
}

export function changeWristcompPin(state: WristcompState, id: string | null): WristcompState {
  if (id === null) return state.pin ? { ...state, pin: null } : state;
  const entry = state.journal.find(item => item.id === id);
  return entry ? { ...state, pin: { ...entry } } : state;
}

interface FieldTrack extends FieldPoint {
  ownerId: string;
  ownerLabel: string;
  createdAtSeconds: number;
  lifetimeSeconds: number;
  directionX: number;
}

export function surveyWristcompTrack(
  tracks: readonly FieldTrack[],
  center: FieldPoint,
  elapsed: number,
  isObstructed: (point: FieldPoint) => boolean,
): WristcompEntry | null {
  let selected: FieldTrack | null = null;
  let selectedDistance = Infinity;
  for (const track of tracks) {
    const distance = Math.hypot(track.x - center.x, track.y - center.y);
    if (track.ownerId === "hunter" || track.createdAtSeconds > elapsed ||
        elapsed - track.createdAtSeconds >= track.lifetimeSeconds ||
        distance > WRISTCOMP_SCAN.tracks.range || isObstructed(track)) continue;
    if (!selected || track.createdAtSeconds > selected.createdAtSeconds ||
        (track.createdAtSeconds === selected.createdAtSeconds && distance < selectedDistance)) {
      selected = track;
      selectedDistance = distance;
    }
  }
  return selected ? {
    id: `track:${selected.ownerId}`,
    kind: "track",
    label: selected.ownerLabel,
    x: selected.x,
    y: selected.y,
    observedAt: selected.createdAtSeconds,
    heading: selected.directionX < 0 ? -1 : 1,
  } : null;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= 1_000_000;
}

function isEntry(value: unknown, elapsed: number): value is WristcompEntry {
  if (!isObject(value) || typeof value.id !== "string" || value.id.length > 192 ||
      typeof value.label !== "string" || !value.label.trim() || value.label.length > 160 ||
      !isCoordinate(value.x) || value.x < 0 || !isCoordinate(value.y) ||
      typeof value.observedAt !== "number" || !Number.isFinite(value.observedAt) ||
      value.observedAt < 0 || value.observedAt > elapsed) return false;
  if (value.kind === "track") return value.id.startsWith("track:") && (value.heading === -1 || value.heading === 1);
  if (value.heading !== undefined) return false;
  return (value.kind === "signature" && value.id.startsWith("signature:")) ||
    (value.kind === "contact" && value.id.startsWith("contact:"));
}

export function isWristcompState(value: unknown, elapsed: number): value is WristcompState {
  if (!isObject(value) || !Array.isArray(value.journal) || value.journal.length > WRISTCOMP_JOURNAL_LIMIT ||
      !value.journal.every(entry => isEntry(entry, elapsed)) ||
      new Set(value.journal.map(entry => entry.id)).size !== value.journal.length ||
      (value.pin !== null && !isEntry(value.pin, elapsed))) return false;
  const reading = value.reading;
  return reading === null || (isObject(reading) &&
    (reading.mode === "signatures" || reading.mode === "tracks") &&
    typeof reading.count === "number" && Number.isSafeInteger(reading.count) &&
    reading.count >= 0 && reading.count <= (reading.mode === "tracks" ? 1 : 10_000));
}
