/**
 * Combat feed of The Isles HUD (ISLES-HUD-AAA).
 *
 * The scene records what the hunter actually received and what his own weapons
 * actually touched; the HUD reads a snapshot of it. Nothing here grants a sensor,
 * a target or a damage value: it only keeps the facts the host already resolved.
 *
 * Space: Isles metres, x towards the east, z towards the south. Bearings are in
 * degrees, 0 = north (−z), 90 = east (+x), clockwise. Times are scene seconds.
 */

/** A point on the ground of the island, in Isles metres. */
export interface IslesHudPointV1 { x: number; z: number }

/** One hit received by the hunter, with the world bearing of its source when the host knew it. */
export interface IslesHudIncomingV1 { serial: number; at: number; amount: number; bearing: number | null }

/** One contact of the hunter's own weapon confirmed by the host. */
export interface IslesHudOutgoingV1 { serial: number; at: number; kill: boolean; melee: boolean }

/** Mutable ring buffers owned by one play session. */
export interface IslesHudFeedV1 { serial: number; incoming: IslesHudIncomingV1[]; outgoing: IslesHudOutgoingV1[] }

/** Seconds an event stays readable in the snapshot. */
export const ISLES_HUD_FEED_WINDOW_V1 = 3;
const KEEP = 16;

/** A new, empty feed. */
export const createIslesHudFeedV1 = (): IslesHudFeedV1 => ({serial: 0, incoming: [], outgoing: []});

const wrap360 = (degrees: number) => ((degrees % 360) + 360) % 360;
/** Wraps an angle to (−180, 180]. */
export const wrapIslesAngleV1 = (degrees: number) => { const d = wrap360(degrees); return d > 180 ? d - 360 : d; };

/** World bearing from `from` to `to`, or null when the two points coincide or are not finite. */
export function islesWorldBearingV1(from: IslesHudPointV1, to: IslesHudPointV1): number | null {
  const dx = to.x - from.x, dz = to.z - from.z;
  if (!Number.isFinite(dx) || !Number.isFinite(dz) || Math.hypot(dx, dz) < 1e-6) return null;
  return wrap360(Math.atan2(dx, -dz) * 180 / Math.PI);
}

/**
 * Heading of the view, as a bearing. The Isles camera keeps one `yaw` for both
 * presentations: its ground forward is (−sin yaw, −cos yaw) (islesCameraV1, and
 * the first-person view yaw + π), so the bearing of that forward is −yaw.
 */
export function islesCameraHeadingV1(yaw: number): number {
  return Number.isFinite(yaw) ? wrap360(-yaw * 180 / Math.PI) : 0;
}

/** Angle on screen of a world bearing: 0 = top of the screen, clockwise, in (−180, 180]. */
export function islesScreenAngleV1(bearing: number, heading: number): number {
  return wrapIslesAngleV1(bearing - heading);
}

/** Records a hit received by the hunter. A null source (lava, cold, unknown) keeps no direction. */
export function recordIslesIncomingHitV1(feed: IslesHudFeedV1, hit: {at: number; amount: number; from?: IslesHudPointV1 | null; to: IslesHudPointV1}): void {
  if (!(hit.amount > 0) || !Number.isFinite(hit.at)) return;
  feed.incoming.push({serial: ++feed.serial, at: hit.at, amount: hit.amount, bearing: hit.from ? islesWorldBearingV1(hit.to, hit.from) : null});
  if (feed.incoming.length > KEEP) feed.incoming.splice(0, feed.incoming.length - KEEP);
}

/** Records a confirmed contact of the hunter's own weapon. */
export function recordIslesOutgoingHitV1(feed: IslesHudFeedV1, hit: {at: number; kill: boolean; melee: boolean}): void {
  if (!Number.isFinite(hit.at)) return;
  feed.outgoing.push({serial: ++feed.serial, at: hit.at, kill: hit.kill, melee: hit.melee});
  if (feed.outgoing.length > KEEP) feed.outgoing.splice(0, feed.outgoing.length - KEEP);
}

/** The minimal shape of a scene subject that the HUD may read. */
export interface IslesHudSubjectV1 {
  id: string; x: number; z: number; y?: number; kind?: string;
  health?: number; maxHealth?: number; defeated?: boolean; dead?: boolean;
  threatening?: boolean; state?: string; seeing?: boolean;
}

/** Behaviour the hunter can read on a body: engaged, searching, or wounded. */
export type IslesEnemyStateV1 = "alerted" | "searching" | "hurt";

/** French labels of the enemy states, shown beside a distinct shape (never colour alone). */
export const ISLES_ENEMY_STATE_LABELS_V1: Readonly<Record<IslesEnemyStateV1, string>> = Object.freeze({
  alerted: "Engagé", searching: "Fouille", hurt: "Blessé",
});

/** The most pressing readable state of a subject, or null for a calm or fallen body. */
export function islesEnemyStateV1(subject: IslesHudSubjectV1): IslesEnemyStateV1 | null {
  if (subject.defeated || subject.dead) return null;
  if (subject.threatening || subject.state === "combat") return "alerted";
  if (subject.state === "search" || subject.state === "searching" || subject.state === "alert") return "searching";
  const max = subject.maxHealth ?? 0, health = subject.health ?? max;
  if (max > 0 && health < max * 0.98) return "hurt";
  return null;
}

/** A state mark to draw above a nearby body. */
export interface IslesEnemyStateMarkV1 { id: string; x: number; y: number | null; z: number; state: IslesEnemyStateV1; text: string; distance: number }

/**
 * Nearest bodies showing a readable state, at most `limit` within `range` metres.
 * Only the biomask's sensors read these marks: with no online mask, nothing is returned.
 */
export function islesEnemyStateMarksV1(subjects: readonly IslesHudSubjectV1[], at: IslesHudPointV1,
  options: {maskOnline: boolean; range?: number; limit?: number}): IslesEnemyStateMarkV1[] {
  if (!options.maskOnline) return [];
  const range = options.range ?? 45, limit = options.limit ?? 6, out: IslesEnemyStateMarkV1[] = [];
  for (const subject of subjects) {
    if (subject.kind === "equipment-effect" || subject.id.startsWith("recon:")) continue;
    const distance = Math.hypot(subject.x - at.x, subject.z - at.z);
    if (!(distance <= range)) continue;
    const state = islesEnemyStateV1(subject);
    if (!state) continue;
    const ratio = subject.maxHealth ? Math.max(0, Math.min(1, (subject.health ?? 0) / subject.maxHealth)) : null;
    const text = state === "hurt" && ratio !== null ? ISLES_ENEMY_STATE_LABELS_V1.hurt + " · " + Math.round(ratio * 100) + " %" : ISLES_ENEMY_STATE_LABELS_V1[state];
    out.push({id: subject.id, x: subject.x, y: Number.isFinite(subject.y) ? subject.y! : null, z: subject.z, state, text, distance});
  }
  return out.sort((a, b) => a.distance - b.distance).slice(0, limit);
}

/** What the HUD receives ten times a second. */
export interface IslesHudFeedSnapshotV1 {
  at: number;
  /** Bearing of the view, degrees. */
  heading: number;
  position: IslesHudPointV1;
  /** Hits received within the window; `angle` is relative to the screen top, null without a known source. */
  incoming: {serial: number; age: number; amount: number; angle: number | null}[];
  outgoing: {serial: number; age: number; kill: boolean; melee: boolean}[];
  /** Seconds since the last received hit / confirmed contact, null when none yet. */
  sinceIncoming: number | null;
  sinceOutgoing: number | null;
  /** Bodies within reach that are engaged with or searching for the hunter. */
  engaged: number;
  searching: number;
}

/** A read-only snapshot of the feed for the HUD. */
export function islesHudFeedSnapshotV1(feed: IslesHudFeedV1, input: {at: number; yaw: number; position: IslesHudPointV1;
  subjects?: readonly IslesHudSubjectV1[]; range?: number; window?: number}): IslesHudFeedSnapshotV1 {
  const window = input.window ?? ISLES_HUD_FEED_WINDOW_V1, heading = islesCameraHeadingV1(input.yaw), range = input.range ?? 60;
  const lastIn = feed.incoming[feed.incoming.length - 1], lastOut = feed.outgoing[feed.outgoing.length - 1];
  let engaged = 0, searching = 0;
  for (const subject of input.subjects ?? []) {
    if (!(Math.hypot(subject.x - input.position.x, subject.z - input.position.z) <= range)) continue;
    const state = islesEnemyStateV1(subject);
    if (state === "alerted") engaged++; else if (state === "searching") searching++;
  }
  return {
    at: input.at, heading, position: {x: input.position.x, z: input.position.z},
    incoming: feed.incoming.filter(hit => input.at - hit.at <= window && input.at >= hit.at).map(hit => ({serial: hit.serial, age: input.at - hit.at, amount: hit.amount,
      angle: hit.bearing === null ? null : islesScreenAngleV1(hit.bearing, heading)})),
    outgoing: feed.outgoing.filter(hit => input.at - hit.at <= window && input.at >= hit.at).map(hit => ({serial: hit.serial, age: input.at - hit.at, kill: hit.kill, melee: hit.melee})),
    sinceIncoming: lastIn && input.at >= lastIn.at ? input.at - lastIn.at : null,
    sinceOutgoing: lastOut && input.at >= lastOut.at ? input.at - lastOut.at : null,
    engaged, searching,
  };
}

/** One notification of the Bio-mask HUD (ISLES-HUD-BIOMASK-V2): a journal line or a mask notice, faded after its life. */
export interface IslesHudNoticeV2 { id: number; at: number; text: string }

/**
 * Notification feed of the Bio-mask layout: adds the new lines at `at`, drops
 * the ones older than `life` seconds (or from a later time, after a reset) and
 * keeps the `max` most recent. Pure; ids continue from `serial`.
 */
export function stepIslesHudNoticesV2(notices: readonly IslesHudNoticeV2[], lines: readonly string[], at: number, serial: number,
  tuning: {toastSeconds: number; toastMax: number}): {notices: IslesHudNoticeV2[]; serial: number} {
  let next = notices.filter(item => at >= item.at && at - item.at < tuning.toastSeconds);
  for (const text of lines) if (text && !next.some(item => item.text === text)) next = [...next, {id: ++serial, at, text}];
  return {notices: next.slice(-Math.max(0, tuning.toastMax)), serial};
}
