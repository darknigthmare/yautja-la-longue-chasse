/** Additive, read-only replication of one owner's physical mask. The wire
 * contains neither inventory nor a command capable of changing another item. */
import { biomaskLifecycleProfileV1, normalizeBiomaskLifecycleV1,
  type BiomaskLifecycleV1 } from "../systems/biomaskLifecycleV1";
import type { IslesBiomaskEntryV1 } from "./islesBiomaskV1";

export const ISLES_BIOMASK_NETWORK_LIMITS_V3 = Object.freeze({ bytes: 2560, legacyBytes: 2048, samples: 8,
  intervalMs: 75, viewDelayMs: 150, interpolateGapMs: 250, futureMs: 250, replayAgeMs: 60000 });
export interface IslesBiomaskSnapshotV3 {
  /** Terrain of the actor; a dropped piece can still belong to another terrain. */
  world: string;
  paused: boolean;
  /** null explicitly reports no readable physical piece; absence is legacy. */
  item: IslesBiomaskEntryV1 | null;
}
export interface IslesBiomaskPacketV3 {
  v: 1; session: string; revision: number; seq: number;
  /** Sender's monotonic clock in seconds, independent of simulation pause. */
  t: number; baseline?: boolean; ageMs?: number; snapshot: IslesBiomaskSnapshotV3;
}
export interface IslesBiomaskViewV3 {
  snapshot: IslesBiomaskSnapshotV3;
  receivedAt: number;
  ageMs: number;
  /** Last accepted sequence; this is presentation metadata, not item ownership. */
  seq: number;
}
interface Sample { at: number; snapshot: IslesBiomaskSnapshotV3 }
export interface IslesBiomaskTrackV3 {
  seq: number; t: number; arrivalAt: number; receivedAt: number; offset: number | null;
  samples: Sample[];
}
const finite = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const sequence = (v: unknown): v is number => Number.isSafeInteger(v) && finite(v, 1, 2147483647);
const identifier = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max &&
  v.trim() === v && !/[\u0000-\u001f\u007f]/.test(v) && !/(?:https?:|data:|blob:|file:|\/\/|\\|\.\.\/|^\/)/i.test(v);
function record(v: unknown, allowed: readonly string[]): v is Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  try {
    const prototype = Object.getPrototypeOf(v), descriptors = Object.getOwnPropertyDescriptors(v);
    return (prototype === Object.prototype || prototype === null) && Reflect.ownKeys(v).length === Object.keys(v).length &&
      Object.keys(descriptors).every(key => allowed.includes(key) && descriptors[key].enumerable && "value" in descriptors[key]);
  } catch { return false; }
}
const point = (v: unknown) => record(v, ["x", "y"]) && finite(v.x, -1e7, 1e7) && finite(v.y, -1e7, 1e7);
/** Reserve the additive bytes only for actual motion/retained pickup rotation.
 * An absent legacy field keeps both its old wire shape and its old budget. */
function byteLimit(snapshot: IslesBiomaskSnapshotV3): number {
  const mask = snapshot.item?.mask;
  return mask?.groundMotionV6 || mask?.operation?.groundAngleV6 !== undefined
    ? ISLES_BIOMASK_NETWORK_LIMITS_V3.bytes : ISLES_BIOMASK_NETWORK_LIMITS_V3.legacyBytes;
}

/** Closed shape before lifecycle normalization, so unknown action/owner/source
 * fields cannot survive as an innocent-looking normalized snapshot. */
export function parseIslesBiomaskSnapshotV3(value: unknown, expectedMaskId?: string | null): IslesBiomaskSnapshotV3 | null {
  if (!record(value, ["world", "paused", "item"]) || !identifier(value.world, 160) || typeof value.paused !== "boolean") return null;
  if (value.item === null) return { world: value.world, paused: value.paused, item: null };
  const item = value.item;
  if (!record(item, ["mask", "world", "elevation"]) ||
      !record(item.mask, ["version", "maskId", "location", "condition", "ground", "operation", "groundMotionV6"]) ||
      !identifier(item.mask.maskId, 256) || expectedMaskId !== undefined && item.mask.maskId !== expectedMaskId ||
      item.mask.ground !== null && !point(item.mask.ground)) return null;
  const motion = item.mask.groundMotionV6;
  if (motion != null && !record(motion, ["version", "vx", "vy", "lift", "vz", "angle", "spin", "age", "remainder"])) return null;
  const op = item.mask.operation;
  if (op !== null && (!record(op, ["kind", "elapsed", "destination", "forced", "fromStowed", "ground", "groundAngleV6"]) ||
      op.ground !== undefined && !point(op.ground))) return null;
  const mask = normalizeBiomaskLifecycleV1(item.mask);
  if (!mask) return null;
  const onTerrain = !!(mask.ground || mask.operation?.ground);
  if (onTerrain ? !identifier(item.world, 160) || !finite(item.elevation, -10000, 10000)
    : item.world !== null || item.elevation !== null) return null;
  const snapshot: IslesBiomaskSnapshotV3 = { world: value.world, paused: value.paused,
    item: { mask, world: onTerrain ? item.world as string : null, elevation: onTerrain ? item.elevation as number : null } };
  return new TextEncoder().encode(JSON.stringify(snapshot)).byteLength <= byteLimit(snapshot) ? snapshot : null;
}
export function parseIslesBiomaskPacketV3(value: unknown): IslesBiomaskPacketV3 | null {
  if (!record(value, ["v", "session", "revision", "seq", "t", "baseline", "ageMs", "snapshot"]) || value.v !== 1 ||
      typeof value.session !== "string" || !/^[a-zA-Z0-9_-]{8,64}$/.test(value.session) || !sequence(value.revision) || !sequence(value.seq) ||
      !finite(value.t, 0, 1e9) || value.baseline !== undefined && typeof value.baseline !== "boolean" ||
      value.ageMs !== undefined && (!value.baseline || !finite(value.ageMs, 0, ISLES_BIOMASK_NETWORK_LIMITS_V3.replayAgeMs))) return null;
  const snapshot = parseIslesBiomaskSnapshotV3(value.snapshot);
  if (!snapshot) return null;
  const packet: IslesBiomaskPacketV3 = { v: 1, session: value.session, revision: value.revision,
    seq: value.seq, t: value.t, snapshot,
    ...(value.baseline ? { baseline: true, ...(value.ageMs !== undefined ? { ageMs: value.ageMs as number } : {}) } : {}) };
  return new TextEncoder().encode(JSON.stringify(packet)).byteLength <= byteLimit(snapshot) ? packet : null;
}
export function createIslesBiomaskTrackV3(): IslesBiomaskTrackV3 {
  return { seq: 0, t: -1, arrivalAt: -Infinity, receivedAt: -Infinity, offset: null, samples: [] };
}
/** Membership/session/revision checks are owned by the shared presentation store. */
export function receiveIslesBiomaskTrackV3(track: IslesBiomaskTrackV3, packet: IslesBiomaskPacketV3,
  expectedMaskId: string | null, now: number, presentationOffset?: number | null): boolean {
  if (!Number.isFinite(now) || packet.seq <= track.seq || packet.t < track.t || now < track.arrivalAt) return false;
  const snapshot = parseIslesBiomaskSnapshotV3(packet.snapshot, expectedMaskId);
  if (!snapshot) return false;
  // The already admitted pose provides the same sender-clock mapping. Do not
  // let a future timestamp poison the high-water mark of this companion stream.
  if (presentationOffset != null && packet.t * 1000 + presentationOffset > now + ISLES_BIOMASK_NETWORK_LIMITS_V3.futureMs) return false;
  const arrival = now - (packet.baseline ? packet.ageMs ?? 0 : 0);
  track.offset = track.offset === null ? arrival - packet.t * 1000 : Math.min(track.offset, arrival - packet.t * 1000);
  const at = Math.max(track.samples.at(-1)?.at ?? -Infinity, Math.min(arrival, packet.t * 1000 + track.offset));
  track.seq = packet.seq; track.t = packet.t; track.arrivalAt = now; track.receivedAt = at;
  track.samples.push({ at, snapshot });
  if (track.samples.length > ISLES_BIOMASK_NETWORK_LIMITS_V3.samples) track.samples.shift();
  return true;
}
function segment(mask: BiomaskLifecycleV1): number {
  const op = mask.operation;
  if (!op) return -1;
  const p = biomaskLifecycleProfileV1(mask.maskId);
  const marks = op.kind === "remove" ? [p.remove.disconnect, p.remove.detach, p.remove.release]
    : op.kind === "equip" ? [p.equip.seat, p.equip.connect, p.equip.boot] : [p.recover.pickup];
  return marks.filter(mark => op.elapsed >= mark).length;
}
function interpolate(before: Sample, after: Sample, at: number): IslesBiomaskSnapshotV3 {
  const a = before.snapshot, b = after.snapshot, first = a.item?.mask, last = b.item?.mask;
  if (!first?.operation || !last?.operation || a.paused || b.paused || a.world !== b.world ||
      a.item?.world !== b.item?.world || a.item?.elevation !== b.item?.elevation ||
      first.maskId !== last.maskId || first.location !== last.location || first.condition !== last.condition ||
      segment(first) !== segment(last) || first.operation.elapsed > last.operation.elapsed ||
      after.at - before.at > ISLES_BIOMASK_NETWORK_LIMITS_V3.interpolateGapMs) return a;
  const x = { ...first, operation: { ...first.operation, elapsed: 0 } };
  const y = { ...last, operation: { ...last.operation, elapsed: 0 } };
  if (JSON.stringify(x) !== JSON.stringify(y) || after.at <= before.at) return a;
  const elapsed = first.operation.elapsed + (last.operation.elapsed - first.operation.elapsed) * (at - before.at) / (after.at - before.at);
  return { ...a, item: { ...a.item!, mask: { ...first, operation: { ...first.operation, elapsed } } } };
}
/** Render 150ms behind the confirmed stream, smoothing only two real samples
 * within one semantic phase. Never extrapolate, cross a latch, move the ground
 * point, emit a cue, or manufacture a completed operation. */
export function viewIslesBiomaskTrackV3(track: IslesBiomaskTrackV3, now: number): IslesBiomaskViewV3 | undefined {
  if (!track.samples.length || !Number.isFinite(now)) return undefined;
  const at = now - ISLES_BIOMASK_NETWORK_LIMITS_V3.viewDelayMs;
  let chosen = track.samples[0].snapshot;
  for (let i = 0; i < track.samples.length; i++) {
    const sample = track.samples[i], next = track.samples[i + 1];
    if (sample.at > at) break;
    chosen = sample.snapshot;
    if (next && next.at > at) { chosen = interpolate(sample, next, at); break; }
  }
  return { snapshot: parseIslesBiomaskSnapshotV3(chosen)!, receivedAt: track.receivedAt,
    ageMs: Math.max(0, now - track.receivedAt), seq: track.seq };
}
