/** Native cosmetic replication for The Isles. No inventory, progression, statistics or asset URLs cross this boundary. */
import type {HunterAppearance, Loadout} from "../types";
import type {HunterRigPose} from "../hunterRig";
import {ARMORS, GEAR, WEAPONS} from "../data";
import {HUNTER_PRESETS} from "../hunterLore";
import {HUNTER_SKIN_TONES} from "../hunterSkinTones";
import {REFERENCE_BIOMASKS_V62, PRESERVED_BIOMASKS_V62} from "../biomaskCatalogueV62";
import {EQUIPPABLE_BIOMASK_EDITIONS} from "../biomaskEditions.ts";
import {Y_A_U_T_J_A_CONCEPT_MASKS_V133} from "../conceptBiomasksV133";
import {normalizeHunterChromaticsV113} from "../hunterChromaticsV113";
import {HUNTER_PIECE_IDS_V146, normalizePieceColorsV146, normalizeLightsV146} from "../hunterPiecesV146";
import {normalizeHunterArmorPlateStyles} from "../hunterArmorAppearance";
import {normalizeHunterExtrasV180} from "../hunterCustomizationV180";
import {normalizeHunterMorphologyProfileV185} from "../hunterMorphologyProfilesV185";
import {normalizeUserHunterVariant} from "../userHunterVariants";
import {normalizeProducedArsenalSelections} from "../producedArsenal";
import {normalizeHunterWeaponSkinsV5} from "../hunterWeaponSkinsV5";
import {normalizeMarksDisplayV146, SKIN_PATTERN_IDS_V146, type CustomizationV146} from "../systems/hunterCustomizationV146";
import {GAUNTLET_CATALOG_V132, DEFAULT_GAUNTLET_ID_V132} from "../systems/clanWarGauntletCatalogV132";
import {normalizeYautjaEffectsPreferences, YAUTJA_CLOAK_PROFILES_V267, type YautjaCloakStyleV267} from "../biomaskStealthEffectsV267";
import {normalizeAssembliesV188} from "../hunterAssembliesV188";
import {hunterBiomaskIdentityV2} from "../systems/biomaskIdentityV2";
import {createIslesBiomaskTrackV3, parseIslesBiomaskPacketV3, receiveIslesBiomaskTrackV3,
  viewIslesBiomaskTrackV3, type IslesBiomaskTrackV3, type IslesBiomaskViewV3} from "./islesBiomaskNetworkV3";

export const ISLES_PRESENTATION_LIMITS_V269 = Object.freeze({version: 1, peers: 8, profileBytes: 12288, frameBytes: 2048,
  transportBytes: 16384, freshMs: 750, cueMs: 2000, presentationIntervalMs: 75, appearanceIntervalMs: 500});
export interface IslesHunterAppearanceV269 {
  appearance: HunterAppearance; loadout: Loadout; gauntletVariantId: string;
  heavyWearV146?: CustomizationV146["heavyWear"];
}
export type IslesFaceCueV269 = "click" | "growl" | "roar" | "pain" | "breath";
export interface IslesHunterPresentationFrameV269 {
  /** Speed in world metres/second; verticalVelocity keeps the sprite-down sign. Render adapters scale by40. */
  pose: HunterRigPose; phase: number; speed: number; verticalVelocity: number;
  maskWorn: boolean; weaponSlot: 0 | 1; aiming: boolean; aimAngle: number; bladeExtension: number;
  cloakProfile: YautjaCloakStyleV267; cloakAmount: number; mud?: number; weaponChargeSeconds?: number; weaponHeat?: number; plasmaHeat?: number;
  /** Cosmetic loaded-round bit only. It never grants ammunition or a shot. */
  crossboltLoaded?: boolean;
  leap?: {phase: "aim" | "flight" | "land"; charge: number; elapsedSeconds: number};
  /** Keep a monotonically increasing sequence for each cue stream. No timestamps from the save. */
  maskFlash?: {seq: number}; faceCue?: {seq: number; cue: IslesFaceCueV269};
}
export interface IslesAppearancePacketV269 {v: 1; session: string; revision: number; profile: IslesHunterAppearanceV269}
export interface IslesPresentationPacketV269 {v: 1; session: string; revision: number; seq: number; t: number;
  baseline?: boolean; ageMs?: number; frame: IslesHunterPresentationFrameV269}
export interface IslesHunterPresentationViewV269 {
  session: string; revision: number; profile: IslesHunterAppearanceV269; frame: IslesHunterPresentationFrameV269 | null;
  receivedAt: number; ageMs: number; fresh: boolean; maskFlashAt: number | null;
  faceCue: {cue: IslesFaceCueV269; at: number; seq: number} | null;
  /** Additive V3 companion stream; undefined is an older peer. */
  biomask?: IslesBiomaskViewV3;
}
export const islesRecordV269 = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const number = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
const sequence = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 1 && (v as number) <= 2147483647;
export const islesPresentationSessionValidV269 = (v: unknown): v is string => typeof v === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(v);
export function islesPresentationSessionV269(): string {
  return globalThis.crypto?.randomUUID?.() ?? `isles-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
}
const pick = <T>(v: unknown, values: readonly T[], fallback: T): T => values.includes(v as T) ? v as T : fallback;
const keys = (v: Record<string, unknown>, allowed: readonly string[]) => Object.keys(v).every(key => allowed.includes(key));
const ids = <T extends {id: string}>(values: readonly T[]) => values.map(v => v.id);
const maskIds = new Set<string>(["elder", ...ids(REFERENCE_BIOMASKS_V62), ...ids(PRESERVED_BIOMASKS_V62),
  ...EQUIPPABLE_BIOMASK_EDITIONS.map(v => v.key), ...ids(Y_A_U_T_J_A_CONCEPT_MASKS_V133)]);
const morphIds = ["classic", "elder", "super", "feral", "huntress", "young"] as const;

/** Work is bounded before any catalogue normalizer. Strings are identifiers or pigments, never paths. */
function bounded(value: unknown, maxBytes: number): boolean {
  let nodes = 0;
  const visit = (v: unknown, depth: number): boolean => {
    if (++nodes > 1024 || depth > 8) return false;
    if (v === null || typeof v === "boolean" || v === undefined) return true;
    if (typeof v === "number") return Number.isFinite(v) && Math.abs(v) <= 1e9;
    if (typeof v === "string") return v.length <= 160 && !/(?:https?:|data:|blob:|file:|\/\/|\\|\.\.\/|^\/)/i.test(v);
    if (Array.isArray(v)) return v.length <= 32 && v.every(item => visit(item, depth + 1));
    if (!islesRecordV269(v)) return false;
    const entries = Object.entries(v);
    return entries.length <= 48 && entries.every(([key, item]) => key.length <= 64 &&
      !["__proto__", "constructor", "prototype", "src", "url", "path", "inventory", "save", "progression"].includes(key) && visit(item, depth + 1));
  };
  try { return visit(value, 0) && new TextEncoder().encode(JSON.stringify(value)).byteLength <= maxBytes; } catch { return false; }
}
function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v) => islesRecordV269(v) ? Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]])) : v);
}
const same = (a: unknown, b: unknown) => canonical(a) === canonical(b);

/** Assemblies include arbitrary inventory labels in the campaign. Copy only their visual parts. */
function visualAssemblies(raw: unknown) {
  if (!islesRecordV269(raw)) return undefined;
  const select = (v: unknown, allowed: readonly string[]) => islesRecordV269(v)
    ? Object.fromEntries(allowed.filter(key => v[key] !== undefined).map(key => [key, v[key]])) : undefined;
  const withColors = (v: unknown, fields: readonly string[], colors: readonly string[]) => {
    const out = select(v, fields); if (!out || !islesRecordV269(v)) return undefined;
    if (v.colors !== undefined) out.colors = select(v.colors, colors);
    return out;
  };
  const candidate = {
    caster: withColors(raw.caster, ["baseId", "articulationIds", "cannonSegmentIds", "mountSide", "wolfPairV2"], ["base", "articulation", "cannon", "energy"]),
    triLaser: select(raw.triLaser, ["color", "dotColors", "intensity"]),
    wristblades: Array.isArray(raw.wristblades) ? raw.wristblades.slice(0, 2).map(v => withColors(v, ["side", "housingId", "bladeIds", "bladeStaggerMs"], ["housing", "blade", "edge"])) : undefined,
    backpack: islesRecordV269(raw.backpack) ? {...withColors(raw.backpack, ["modelId"], ["shell", "lid", "straps", "interior"]), state: "closed", contents: {}} : undefined,
    maskAttachments: Array.isArray(raw.maskAttachments) ? raw.maskAttachments.slice(0, 4).map(v => select(v, ["attachmentId", "socket", "color"])) : undefined,
    // Belt contents can contain trophy/inventory IDs. Keep existing base silhouette without transmitting them.
    dreadColors: select(raw.dreadColors, ["hair", "tips", "ornament", "ornamentOverrides"]),
  };
  return normalizeAssembliesV188(candidate);
}
/** Project an already equipped local snapshot; never read storage or grant any ownership. */
export function buildIslesHunterAppearanceV269(input: unknown): IslesHunterAppearanceV269 | null {
  if (!islesRecordV269(input) || !islesRecordV269(input.appearance) || !islesRecordV269(input.loadout)) return null;
  const raw = input.appearance, gear = input.loadout;
  if (!bounded(raw, ISLES_PRESENTATION_LIMITS_V269.profileBytes) || !bounded(gear, 1024)) return null;
  if (!morphIds.includes(raw.bodyMorphId as typeof morphIds[number]) || !HUNTER_SKIN_TONES.some(v => v.id === raw.skinId) ||
    !(raw.biomaskId === null || typeof raw.biomaskId === "string" && maskIds.has(raw.biomaskId)) ||
    !ARMORS.some(v => v.id === gear.armorId) || !Array.isArray(gear.weaponIds) || gear.weaponIds.length !== 2 ||
    !gear.weaponIds.every(id => WEAPONS.some(v => v.id === id)) || !Array.isArray(gear.gearIds) || gear.gearIds.length !== 2 ||
    !gear.gearIds.every(id => GEAR.some(v => v.id === id))) return null;
  const appearance: HunterAppearance = {
    presetId: pick(raw.presetId, ["custom", ...ids(HUNTER_PRESETS)] as HunterAppearance["presetId"][], "custom"),
    bodyMorphId: raw.bodyMorphId as HunterAppearance["bodyMorphId"],
    headStyleId: raw.headStyleId === "legacy-clan" ? "legacy-clan" : "reference",
    skinId: raw.skinId as HunterAppearance["skinId"], biomaskId: raw.biomaskId as HunterAppearance["biomaskId"],
    dreadStyleId: pick(raw.dreadStyleId, ["classic", "ringed", "braided", "veteran", "elder", "temple", "feral", "huntress", "thick", "thin", "swept", "crest"] as const, "classic"),
    dreadTintId: pick(raw.dreadTintId, ["obsidian", "umber", "ashen", "copper", "bone", "moss", "blue-black"] as const, "obsidian"),
    armorStyleId: pick(raw.armorStyleId, ["classic", "city", "avp", "super", "feral"] as const, "classic"),
    armorTintId: pick(raw.armorTintId, ["gunmetal", "bronze", "obsidian", "crimson", "rust", "bone", "jade"] as const, "bronze"),
    trophyAdornmentId: pick(raw.trophyAdornmentId, ["none", "skull-spine"] as const, "none"),
    laserColorId: pick(raw.laserColorId, ["crimson", "electric", "amber", "violet", "cyan"] as const, "crimson"),
  };
  Object.assign(appearance, normalizeHunterExtrasV180(raw, appearance.bodyMorphId));
  const optional: Partial<HunterAppearance> = {
    chromaticsV113: raw.chromaticsV113 === undefined ? undefined : normalizeHunterChromaticsV113(raw.chromaticsV113),
    piecesV146: raw.piecesV146 === undefined ? undefined : normalizePieceColorsV146(raw.piecesV146),
    lightsV146: raw.lightsV146 === undefined ? undefined : normalizeLightsV146(raw.lightsV146),
    effectsV267: raw.effectsV267 === undefined ? undefined : normalizeYautjaEffectsPreferences(raw.effectsV267),
    armorPlateStyles: normalizeHunterArmorPlateStyles(raw.armorPlateStyles),
    morphologyProfileIdV185: normalizeHunterMorphologyProfileV185(raw.morphologyProfileIdV185, appearance.bodyMorphId) ?? undefined,
    userVariant: normalizeUserHunterVariant(raw.userVariant),
    producedArsenalSelections: normalizeProducedArsenalSelections(raw.producedArsenalSelections),
    weaponSkinsV5: normalizeHunterWeaponSkinsV5(raw.weaponSkinsV5),
    marksV146: raw.marksV146 === undefined ? undefined : normalizeMarksDisplayV146(raw.marksV146),
    skinPatternIdV146: raw.skinPatternIdV146 === null ? null : SKIN_PATTERN_IDS_V146.find(v => v === raw.skinPatternIdV146),
    assembliesV188: visualAssemblies(raw.assembliesV188),
  };
  for (const [key, value] of Object.entries(optional)) if (value !== undefined) Object.assign(appearance, {[key]: value});
  const wear: CustomizationV146["heavyWear"] = {};
  if (islesRecordV269(input.heavyWearV146)) for (const key of HUNTER_PIECE_IDS_V146) {
    const v = input.heavyWearV146[key]; if (number(v, 0, 3) && Number.isInteger(v)) wear[key] = v;
  }
  const profile: IslesHunterAppearanceV269 = {appearance,
    loadout: {armorId: gear.armorId as Loadout["armorId"], weaponIds: [...gear.weaponIds] as Loadout["weaponIds"], gearIds: [...gear.gearIds] as Loadout["gearIds"]},
    gauntletVariantId: GAUNTLET_CATALOG_V132.find(v => v.id === input.gauntletVariantId)?.id ?? DEFAULT_GAUNTLET_ID_V132,
    ...(Object.keys(wear).length ? {heavyWearV146: wear} : {})};
  return bounded(profile, ISLES_PRESENTATION_LIMITS_V269.profileBytes) ? JSON.parse(JSON.stringify(profile)) as IslesHunterAppearanceV269 : null;
}
export function parseIslesAppearancePacketV269(value: unknown): IslesAppearancePacketV269 | null {
  if (!islesRecordV269(value) || !bounded(value, ISLES_PRESENTATION_LIMITS_V269.profileBytes + 256) ||
    !keys(value, ["v", "session", "revision", "profile"]) || value.v !== 1 || !islesPresentationSessionValidV269(value.session) || !sequence(value.revision)) return null;
  const profile = buildIslesHunterAppearanceV269(value.profile);
  return profile && same(profile, value.profile) ? {v: 1, session: value.session, revision: value.revision, profile} : null;
}
export function parseIslesPresentationFrameV269(value: unknown): IslesHunterPresentationFrameV269 | null {
  if (!islesRecordV269(value) || !bounded(value, ISLES_PRESENTATION_LIMITS_V269.frameBytes) ||
    !keys(value, ["pose", "phase", "speed", "verticalVelocity", "maskWorn", "weaponSlot", "aiming", "aimAngle", "bladeExtension", "cloakProfile", "cloakAmount", "mud", "weaponChargeSeconds", "weaponHeat", "plasmaHeat", "crossboltLoaded", "leap", "maskFlash", "faceCue"]) ||
    !["idle", "run", "jump", "fall", "climb", "extract"].includes(value.pose as string) || !number(value.phase, -1e6, 1e6) ||
    !number(value.speed, 0, 100) || !number(value.verticalVelocity, -100, 100) || typeof value.maskWorn !== "boolean" ||
    !(value.weaponSlot === 0 || value.weaponSlot === 1) || typeof value.aiming !== "boolean" || !number(value.aimAngle, -Math.PI * 2, Math.PI * 2) ||
    !number(value.bladeExtension, 0, 1) || typeof value.cloakProfile !== "string" || !Object.hasOwn(YAUTJA_CLOAK_PROFILES_V267, value.cloakProfile) || !number(value.cloakAmount, 0, 1)) return null;
  if (value.weaponChargeSeconds !== undefined && !number(value.weaponChargeSeconds, 0, 10)) return null;
  if (value.crossboltLoaded !== undefined && typeof value.crossboltLoaded !== "boolean") return null;
  if (value.plasmaHeat !== undefined && !number(value.plasmaHeat, 0, 1)) return null;
  if (value.weaponHeat !== undefined && !number(value.weaponHeat, 0, 1)) return null;
  if (value.mud !== undefined && !number(value.mud, 0, 1)) return null;
  if (value.leap !== undefined && (!islesRecordV269(value.leap) || !keys(value.leap, ["phase", "charge", "elapsedSeconds"]) ||
    !["aim", "flight", "land"].includes(value.leap.phase as string) || !number(value.leap.charge, 0, 1) || !number(value.leap.elapsedSeconds, 0, 10))) return null;
  if (value.maskFlash !== undefined && (!islesRecordV269(value.maskFlash) || !keys(value.maskFlash, ["seq"]) || !sequence(value.maskFlash.seq))) return null;
  if (value.faceCue !== undefined && (!islesRecordV269(value.faceCue) || !keys(value.faceCue, ["seq", "cue"]) || !sequence(value.faceCue.seq) ||
    !["click", "growl", "roar", "pain", "breath"].includes(value.faceCue.cue as string))) return null;
  return JSON.parse(JSON.stringify(value)) as IslesHunterPresentationFrameV269;
}
export function parseIslesPresentationPacketV269(value: unknown): IslesPresentationPacketV269 | null {
  if (!islesRecordV269(value) || !keys(value, ["v", "session", "revision", "seq", "t", "baseline", "ageMs", "frame"]) || value.v !== 1 ||
    !islesPresentationSessionValidV269(value.session) || !sequence(value.revision) || !sequence(value.seq) || !number(value.t, 0, 1e9) ||
    value.baseline !== undefined && typeof value.baseline !== "boolean" || value.ageMs !== undefined && (!value.baseline || !number(value.ageMs, 0, 60000))) return null;
  const frame = parseIslesPresentationFrameV269(value.frame);
  return frame ? {v: 1, session: value.session, revision: value.revision, seq: value.seq, t: value.t,
    ...(value.baseline ? {baseline: true, ...(typeof value.ageMs === "number" ? {ageMs: value.ageMs} : {})} : {}), frame} : null;
}

interface Peer {
  session: string; revision: number; profile: IslesHunterAppearanceV269 | null; frame: IslesHunterPresentationFrameV269 | null;
  seq: number; t: number; offset: number | null; receivedAt: number; arrivalAt: number; pacedAt: number; cuedAt: number; appearanceAt: number; flashSeq: number; faceSeq: number;
  flashAt: number | null; face: IslesHunterPresentationViewV269["faceCue"];
  biomask: IslesBiomaskTrackV3;
}
/** Local-only clock mapping shared by transient companion streams; never sent on V269 wire. */
export interface IslesPresentationClockV269 {
  session: string; revision: number; offsetMs: number; receivedAt: number;
}
/** Membership owns all cache lifetimes. No pre-join buffering, and no departed ID can allocate a peer. */
export function createIslesPresentationStoreV269(maxPeers: number = ISLES_PRESENTATION_LIMITS_V269.peers) {
  const peers = new Map<string, Peer>();
  const limit = Math.min(ISLES_PRESENTATION_LIMITS_V269.peers, Math.max(1, maxPeers));
  const receivePresentation = (id: string, raw: unknown, now: number): {accepted: boolean; publishable: boolean} => {
    const peer = peers.get(id); if (!peer?.profile || !Number.isFinite(now)) return {accepted: false, publishable: false};
    const packet = parseIslesPresentationPacketV269(raw);
    if (!packet || packet.session !== peer.session || packet.revision !== peer.revision ||
      packet.seq <= peer.seq || packet.t < peer.t || now < peer.arrivalAt) return {accepted: false, publishable: false};
    // A stalled receiver can get several source-paced poses in one TCP batch.
    // Keep exactly the latest valid snapshot and its original source clock;
    // rejecting the newer snapshot would leave voice admission on an old pose.
    // Publication and actual new cues have separate 25ms budgets. A cue-free
    // pose at the front of a TCP batch must not spend the following flash's slot.
    const paced = now - peer.pacedAt >= 25;
    const first = peer.seq === 0;
    const arrival = now - (packet.baseline ? packet.ageMs ?? 0 : 0);
    peer.offset = peer.offset === null ? arrival - packet.t * 1000 : Math.min(peer.offset, arrival - packet.t * 1000);
    const mappedAt = Math.min(arrival, packet.t * 1000 + peer.offset), timely = now - mappedAt <= ISLES_PRESENTATION_LIMITS_V269.cueMs;
    const freshCue = now - peer.cuedAt >= 25 && !first && !packet.baseline && timely;
    const flash = packet.frame.maskFlash, face = packet.frame.faceCue;
    const newFlash = !!flash && flash.seq > peer.flashSeq, newFace = !!face && face.seq > peer.faceSeq;
    if (newFlash) { peer.flashSeq = flash.seq; if (freshCue) peer.flashAt = mappedAt / 1000; }
    if (newFace) { peer.faceSeq = face.seq; if (freshCue) peer.face = {cue: face.cue, seq: face.seq, at: mappedAt / 1000}; }
    if (freshCue && (newFlash || newFace)) peer.cuedAt = now;
    peer.seq = packet.seq; peer.t = packet.t; peer.arrivalAt = now; if (paced) peer.pacedAt = now;
    peer.receivedAt = mappedAt; peer.frame = packet.frame;
    return {accepted: true, publishable: paced};
  };
  return {
    sync(members: readonly {id: string; presentationSession?: string}[]) {
      const accepted = members.slice(0, limit).filter(v => typeof v.id === "string" && v.id.length > 0 && v.id.length <= 64 && islesPresentationSessionValidV269(v.presentationSession));
      const ids = new Set(accepted.map(v => v.id));
      for (const id of peers.keys()) if (!ids.has(id)) peers.delete(id);
      for (const member of accepted) if (peers.get(member.id)?.session !== member.presentationSession) peers.set(member.id, {
        session: member.presentationSession!, revision: 0, profile: null, frame: null, seq: 0, t: -1, offset: null, receivedAt: -Infinity, arrivalAt: -Infinity, pacedAt: -Infinity, cuedAt: -Infinity, appearanceAt: -Infinity,
        flashSeq: 0, faceSeq: 0, flashAt: null, face: null, biomask: createIslesBiomaskTrackV3()});
    },
    appearance(id: string, raw: unknown, now: number): boolean {
      const peer = peers.get(id); if (!peer || !Number.isFinite(now)) return false;
      const packet = parseIslesAppearancePacketV269(raw);
      if (!packet || packet.session !== peer.session || packet.revision <= peer.revision || now - peer.appearanceAt < 250) return false;
      peer.appearanceAt = now; peer.profile = packet.profile; peer.revision = packet.revision; peer.frame = null; peer.flashAt = null; peer.face = null;
      peer.biomask = createIslesBiomaskTrackV3();
      return true;
    },
    biomask(id: string, raw: unknown, now: number): boolean {
      const peer = peers.get(id), packet = parseIslesBiomaskPacketV3(raw);
      return !!peer?.profile && !!packet && packet.session === peer.session && packet.revision === peer.revision &&
        receiveIslesBiomaskTrackV3(peer.biomask, packet, hunterBiomaskIdentityV2(peer.profile.appearance), now, peer.offset);
    },
    biomaskReceivedAt(id: string): number | null {
      const track = peers.get(id)?.biomask;
      return track?.seq ? track.receivedAt : null;
    },
    receivePresentation,
    // Legacy publication admission. False may still replace a valid
    // snapshot; relays needing that distinction use receivePresentation().
    presentation(id: string, raw: unknown, now: number): boolean { return receivePresentation(id, raw, now).publishable; },
    view(id: string, now: number): IslesHunterPresentationViewV269 | null {
      const peer = peers.get(id); if (!peer?.profile) return null;
      const ageMs = Math.max(0, now - peer.receivedAt);
      return {session: peer.session, revision: peer.revision, profile: peer.profile, frame: peer.frame, receivedAt: peer.receivedAt, ageMs,
        fresh: ageMs <= ISLES_PRESENTATION_LIMITS_V269.freshMs,
        maskFlashAt: peer.flashAt !== null && now / 1000 - peer.flashAt < ISLES_PRESENTATION_LIMITS_V269.cueMs / 1000 ? peer.flashAt : null,
        faceCue: peer.face && now / 1000 - peer.face.at < ISLES_PRESENTATION_LIMITS_V269.cueMs / 1000 ? peer.face : null,
        ...(peer.biomask.seq ? {biomask: viewIslesBiomaskTrackV3(peer.biomask, now)} : {})};
    },
    clock(id: string): IslesPresentationClockV269 | null {
      const peer = peers.get(id);
      return peer?.profile && peer.frame && peer.offset !== null ? {
        session: peer.session, revision: peer.revision, offsetMs: peer.offset, receivedAt: peer.receivedAt,
      } : null;
    },
    clear() { peers.clear(); }, size: () => peers.size,
  };
}
