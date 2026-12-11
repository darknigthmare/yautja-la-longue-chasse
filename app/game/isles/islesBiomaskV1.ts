/** The Isles owns this ledger. Campaign equipment is a read-only appearance
 * snapshot; an island exit, death or retry never manufactures another mask. */
import type { HunterAppearance } from "../types";
import { hunterBiomaskIdentityV2 } from "../systems/biomaskIdentityV2";
import { biomaskLifecycleSfxV1, type BiomaskSfxIdV1 } from "../biomaskPresentationV1";
import { biomaskVisionModeV1 } from "../biomaskVisionV1";
import type { VisionMode, VisionRenderMode } from "../visionMaterials";
import { biomaskOnlineV1, commandBiomaskV1, createBiomaskLifecycleV1, damageBiomaskV1, damageGroundBiomaskV4,
  interruptBiomaskV1, normalizeBiomaskLifecycleV1, stepBiomaskV1,
  type BiomaskCommandV1, type BiomaskContextV1, type BiomaskEventV1, type BiomaskLifecycleV1,
  type BiomaskReasonV1, type BiomaskResultV1 } from "../systems/biomaskLifecycleV1";
import type { IslesGroundMaskContactV5 } from "./islesGroundMaskGeometryV5";

/** Native billboard: 512 source pixels span 3.2 world metres. Lifecycle ground
 * coordinates are planar x/z in these units; elevation remains explicit. */
export const ISLES_BIOMASK_PIXELS_PER_METRE_V1 = 160;
export const ISLES_BIOMASK_REACH_V1 = 72 / ISLES_BIOMASK_PIXELS_PER_METRE_V1;
export interface IslesBiomaskPointV1 { x: number; y: number; z: number }
export interface IslesBiomaskEntryV1 {
  mask: BiomaskLifecycleV1;
  /** Ground object belongs to one terrain, even after the player changes mode. */
  world: string | null;
  elevation: number | null;
}
export interface IslesBiomaskLedgerV1 { version: 1; items: IslesBiomaskEntryV1[] }
export interface IslesBiomaskUnavailableV1 {
  /** Preserve an unsupported/corrupt sub-document without guessing item state. */
  raw: unknown;
  reason: "unsupported-version" | "invalid-ledger";
}
export interface IslesBiomaskSessionV1 {
  ledger: IslesBiomaskLedgerV1 | null;
  unavailable: IslesBiomaskUnavailableV1 | null;
  item: IslesBiomaskEntryV1 | null;
  world: string;
  message: string;
}
export interface IslesBiomaskInputV1 {
  actor: IslesBiomaskPointV1 & { facing: number; grounded: boolean; climbing?: boolean; health: number };
  busy?: boolean;
  paused?: boolean;
  interrupt?: boolean;
  groundAt(x: number, z: number): number | null;
  clear(from: IslesBiomaskPointV1, to: IslesBiomaskPointV1): boolean;
}
export interface IslesBiomaskResultV1 {
  accepted: boolean;
  changed: boolean;
  events: BiomaskEventV1[];
  sounds: BiomaskSfxIdV1[];
  reason?: BiomaskReasonV1 | "other-world" | "absent" | "paused" | "ledger-unavailable";
}
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const worldId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 160;
const scale = ISLES_BIOMASK_PIXELS_PER_METRE_V1;
const groundContactSessionsV5 = new WeakMap<IslesBiomaskSessionV1, number>();
let nextGroundContactSessionV5 = 0;
/** Runtime lifetime guard. It is not persisted or sent as remote inventory authority. */
export function islesBiomaskContactSessionV5(session: IslesBiomaskSessionV1): number {
  let id = groundContactSessionsV5.get(session);
  if (id === undefined) { id = ++nextGroundContactSessionV5; groundContactSessionsV5.set(session, id); }
  return id;
}

export function islesBiomaskIdV1(appearance: HunterAppearance): string | null {
  return hunterBiomaskIdentityV2(appearance);
}

/** All entries must be readable and uniquely identified. Dropping or inventing
 * a replacement record would change ownership or integrity without evidence. */
export function normalizeIslesBiomasksV1(value: unknown): IslesBiomaskLedgerV1 | null {
  if (!record(value) || value.version !== 1 || !Array.isArray(value.items) || value.items.length > 256) return null;
  const items: IslesBiomaskEntryV1[] = [];
  for (const raw of value.items) {
    if (!record(raw) || !record(raw.mask)) return null;
    const id = raw.mask.maskId;
    if (typeof id !== "string" || !id.trim() || id.trim() !== id || id.length > 256 || items.some(item => item.mask.maskId === id)) return null;
    const mask = normalizeBiomaskLifecycleV1(raw.mask, id);
    const hasGround = !!(mask?.ground || mask?.operation?.ground);
    if (!mask || hasGround && (!worldId(raw.world) || !finite(raw.elevation) || Math.abs(raw.elevation) > 10000)) return null;
    if (!hasGround && (raw.world !== null || raw.elevation !== null)) return null;
    items.push({ mask, world: hasGround ? raw.world as string : null, elevation: hasGround ? raw.elevation as number : null });
  }
  return { version: 1, items };
}

export function createIslesBiomaskV1(appearance: HunterAppearance, world: string, saved?: unknown): IslesBiomaskSessionV1 {
  const ledger = saved === undefined ? { version: 1 as const, items: [] } : normalizeIslesBiomasksV1(saved);
  if (!ledger) return { ledger: null, item: null, world,
    unavailable: { raw: saved, reason: record(saved) && saved.version !== 1 ? "unsupported-version" : "invalid-ledger" },
    message: ISLES_BIOMASK_UNAVAILABLE_V1 };
  const id = islesBiomaskIdV1(appearance);
  let item = id ? ledger.items.find(entry => entry.mask.maskId === id) ?? null : null;
  if (id && !item) {
    item = { mask: createBiomaskLifecycleV1(id)!, world: null, elevation: null };
    ledger.items.push(item);
  }
  return { ledger, item, world, message: "", unavailable: null };
}

export const ISLES_BIOMASK_UNAVAILABLE_V1 = "Registre du biomask illisible ou d’une autre version. Manipulation indisponible ; les données enregistrées sont conservées.";

export function islesGroundBiomaskV1(session: IslesBiomaskSessionV1): IslesBiomaskPointV1 | null {
  const item = session.item;
  return item?.mask.location === "ground" && item.mask.ground && item.world === session.world && item.elevation !== null
    ? { x: item.mask.ground.x / scale, y: item.elevation, z: item.mask.ground.y / scale } : null;
}
function context(session: IslesBiomaskSessionV1, input: IslesBiomaskInputV1): BiomaskContextV1 {
  const a = input.actor, candidate = { x: a.x + Math.sin(a.facing) * .3, z: a.z + Math.cos(a.facing) * .3 };
  const y = input.groundAt(candidate.x, candidate.z);
  const drop = y !== null && Math.abs(y - a.y) < .45 && input.clear({ ...a, y: a.y + .2 }, { ...candidate, y: y + .2 })
    ? { ...candidate, y } : { x: a.x, y: input.groundAt(a.x, a.z) ?? a.y, z: a.z };
  const ground = islesGroundBiomaskV1(session);
  return { x: a.x * scale, y: a.z * scale, facing: 1,
    alive: a.health > 0, grounded: a.grounded, climbing: a.climbing, busy: input.busy,
    obstructed: session.item?.mask.location === "ground" && (!ground || Math.abs(ground.y - a.y) > .35 ||
      !input.clear({ ...a, y: a.y + .25 }, { ...ground, y: ground.y + .15 })),
    dropPosition: { x: drop.x * scale, y: drop.z * scale } };
}
const REFUSALS: Partial<Record<NonNullable<IslesBiomaskResultV1["reason"]>, string>> = {
  "ledger-unavailable": ISLES_BIOMASK_UNAVAILABLE_V1,
  absent: "Aucun biomask dans cette apparence.", paused: "Reprends la chasse pour manipuler le biomask.",
  "other-world": "Le masque est resté sur un autre terrain des Îles. Retourne le récupérer.",
  busy: "Libère tes mains avant de manipuler le biomask.", airborne: "Rejoins un appui pour manipuler le biomask.",
  climbing: "Quitte la prise d’escalade pour libérer tes mains.", obstructed: "Un obstacle ou une hauteur empêche la récupération.",
  "too-far": "Approche le masque : la main doit pouvoir l’atteindre.", "not-carried": "Récupère d’abord le masque au sol.",
  broken: "Biomask hors service. Ses pièces restent récupérables, sans réparation sur place.",
};
function refused(session: IslesBiomaskSessionV1, reason: NonNullable<IslesBiomaskResultV1["reason"]>): IslesBiomaskResultV1 {
  session.message = REFUSALS[reason] ?? "Manipulation du biomask indisponible.";
  return { accepted: false, changed: false, events: [], sounds: [], reason };
}
function apply(session: IslesBiomaskSessionV1, result: BiomaskResultV1, input: IslesBiomaskInputV1): IslesBiomaskResultV1 {
  const item = session.item!;
  const changed = item.mask !== result.state;
  const previousPoint = item.mask.ground ?? item.mask.operation?.ground;
  item.mask = result.state;
  const point = result.state.ground ?? result.state.operation?.ground;
  if (!point) { item.world = null; item.elevation = null; }
  else if (!previousPoint || item.world === null || point.x !== previousPoint.x || point.y !== previousPoint.y) {
    item.world = session.world;
    item.elevation = input.groundAt(point.x / scale, point.y / scale) ?? input.actor.y;
  }
  if (result.reason) session.message = REFUSALS[result.reason] ?? "Manipulation du biomask indisponible.";
  else if (result.events.some(event => event.type === "failure")) session.message = "Biomask hors service — retrait d’urgence.";
  else if (result.events.some(event => event.type === "ground-failure")) session.message = "La coque au sol est cassée ; elle reste récupérable.";
  else if (result.events.some(event => event.type === "ground-damage")) session.message = `Impact sur la coque au sol · intégrité ${Math.ceil(item.mask.condition)} %.`;
  else if (result.events.some(event => event.type === "pickup")) session.message = item.mask.condition > 0
    ? "Biomask récupéré et rangé. Remets-le pour rétablir les capteurs." : "Biomask cassé récupéré ; son état est conservé.";
  else if (result.events.some(event => event.type === "boot")) session.message = "Biomask verrouillé · capteurs synchronisés.";
  else if (result.events.some(event => event.type === "ground-impact")) session.message = "Biomask au sol, récupérable à proximité.";
  else if (result.events.some(event => event.type === "impact")) session.message = `Impact sur le biomask · intégrité ${Math.ceil(item.mask.condition)} %.`;
  return { accepted: result.accepted, changed, events: result.events,
    sounds: result.events.flatMap(event => { const sound = biomaskLifecycleSfxV1(event); return sound ? [sound] : []; }),
    ...(result.reason ? { reason: result.reason } : {}) };
}
export function commandIslesBiomaskV1(session: IslesBiomaskSessionV1, command: BiomaskCommandV1, input: IslesBiomaskInputV1): IslesBiomaskResultV1 {
  if (session.unavailable) return refused(session, "ledger-unavailable");
  if (input.paused) return refused(session, "paused");
  if (!session.item) return refused(session, "absent");
  if (session.item.mask.location === "ground" && session.item.world !== session.world) return refused(session, "other-world");
  const result = commandBiomaskV1(session.item.mask, command, context(session, input));
  return apply(session, result, input);
}
export function stepIslesBiomaskV1(session: IslesBiomaskSessionV1, delta: number, input: IslesBiomaskInputV1): IslesBiomaskResultV1 {
  if (session.unavailable) return { accepted: false, changed: false, events: [], sounds: [], reason: "ledger-unavailable" };
  if (!session.item || input.paused) return { accepted: true, changed: false, events: [], sounds: [] };
  const before = session.item.mask;
  return apply(session, input.interrupt && before.operation ? interruptBiomaskV1(before, context(session, input))
    : stepBiomaskV1(before, delta, context(session, input)), input);
}

/** Explicit, localised head impacts only. Existing Isles health deltas do not
 * contain hit locations and must never be guessed into mask damage. */
export function damageIslesBiomaskV1(session: IslesBiomaskSessionV1, hit: { amount: number; hit: "head" | "body" }, input: IslesBiomaskInputV1): IslesBiomaskResultV1 {
  if (session.unavailable) return refused(session, "ledger-unavailable");
  if (input.paused) return refused(session, "paused");
  if (!session.item) return refused(session, "absent");
  return apply(session, damageBiomaskV1(session.item.mask,
    { hit: hit.hit, amount: finite(hit.amount) && hit.amount >= 0 ? Math.min(60, hit.amount * 2.5) : hit.amount }, context(session, input)), input);
}

/** Local collision authority only. A stale native copy, a recovered item, a
 * different terrain/elevation, or another owner's packet cannot damage a piece.
 * Ground hits have their own physical cues and never trigger a worn failure. */
export function damageIslesGroundBiomaskV5(session: IslesBiomaskSessionV1,
  hit: { amount: number; contact: IslesGroundMaskContactV5 }, input: IslesBiomaskInputV1): IslesBiomaskResultV1 {
  if (session.unavailable) return refused(session, "ledger-unavailable");
  if (input.paused) return refused(session, "paused");
  if (!session.item) return refused(session, "absent");
  const { contact } = hit, item = session.item, ground = item.mask.ground;
  if (contact.version !== 5 || contact.ownerId !== "me" || contact.session !== islesBiomaskContactSessionV5(session) || contact.maskId !== item.mask.maskId) return refused(session, "unavailable");
  if (contact.world !== session.world || item.world !== session.world) return refused(session, "other-world");
  if (!ground || item.mask.location !== "ground") return refused(session, "not-on-ground");
  if (contact.ground.x !== ground.x / scale || contact.ground.z !== ground.y / scale || contact.ground.y !== item.elevation) return refused(session, "invalid-position");
  return apply(session, damageGroundBiomaskV4(item.mask, { amount: hit.amount, maskId: contact.maskId, ground }), input);
}

/** Save a settled copy without advancing the live simulation. A re-opened Isles
 * session starts at its spawn, so an old mid-gesture cannot reach across terrain. */
export function exportIslesBiomasksV1(session: IslesBiomaskSessionV1, input: IslesBiomaskInputV1): unknown {
  if (session.unavailable) return session.unavailable.raw;
  const saved = normalizeIslesBiomasksV1(session.ledger)!;
  const active = session.item && saved.items.find(item => item.mask.maskId === session.item!.mask.maskId);
  if (active?.mask.operation) {
    const previousPoint = active.mask.ground ?? active.mask.operation.ground;
    active.mask = interruptBiomaskV1(active.mask, context(session, input)).state;
    if (!active.mask.ground) { active.world = null; active.elevation = null; }
    else if (!previousPoint || active.mask.ground.x !== previousPoint.x || active.mask.ground.y !== previousPoint.y) {
      active.world = session.world;
      active.elevation = input.groundAt(active.mask.ground.x / scale, active.mask.ground.y / scale) ?? input.actor.y;
    }
  }
  return saved;
}
export function islesBiomaskVisionV1(session: IslesBiomaskSessionV1, selected: VisionMode,
  appearance: HunterAppearance, jammed = false): VisionRenderMode {
  return jammed && biomaskOnlineV1(session.item?.mask) ? "normal" : biomaskVisionModeV1(selected, session.item?.mask, appearance);
}

/** Convert planar terrain coordinates to the native billboard's source space.
 * This copy is presentation only; the object's stored terrain point is intact. */
export function islesBiomaskCanvasStateV1(session: IslesBiomaskSessionV1, actor: IslesBiomaskPointV1, yaw: number,
  objectOnly = false): BiomaskLifecycleV1 | null {
  return islesBiomaskEntryCanvasStateV1(session.item, actor, yaw, objectOnly);
}

/** Local and remote objects share the same source-space transform. The caller
 * owns the entry; this function returns a rendering copy and never mutates it. */
export function islesBiomaskEntryCanvasStateV1(item: IslesBiomaskEntryV1 | null, actor: IslesBiomaskPointV1, yaw: number,
  objectOnly = false): BiomaskLifecycleV1 | null {
  const mask = item?.mask;
  if (!mask) return null;
  const copy = normalizeBiomaskLifecycleV1(mask)!;
  const source = copy.ground ?? copy.operation?.ground;
  if (source) {
    const dx = source.x / scale - actor.x, dz = source.y / scale - actor.z;
    const point = objectOnly ? { x: 192, y: 436 } : {
      x: 192 + (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * scale,
      y: 436 - ((item!.elevation ?? actor.y) - actor.y) * scale,
    };
    if (copy.ground) copy.ground = { ...point };
    if (copy.operation?.ground) copy.operation.ground = { ...point };
  }
  return copy;
}
