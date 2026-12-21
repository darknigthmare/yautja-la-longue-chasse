import manifest from "./data/producedArsenal.json";
import { clanLeaderSelectedVisualV265 } from "./hunterClanLeaderTentacleV265";
import spidermanSkinnerArsenalV1 from "./data/spidermanSkinnerArsenalV1.json";
import { badBloodContentAllowedV1, isBadBloodArsenalEntryV1 } from "./systems/badBloodContentV1";
import { validUserHunterSourceRectV1, type UserHunterSourceRectV1 } from "./userHunterSourceRectV1";
import { ARMOR_BY_ID, GEAR_BY_ID, PRODUCED_WEAPON_FAMILY_IDS, WEAPON_BY_ID } from "./data";
import type { GearId, HunterAppearance, HunterBodyMorphId, Loadout, SaveGame, WeaponId } from "./types";
import { HUNTER_RIG_BIND_POINTS, invertAffine, multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type HunterRigPose } from "./hunterRig";
import { hunterWristbladeRegistrationMatrix } from "./hunterVisuals";
import { GAUNTLET_FRONT_ARM_V145 } from "./systems/gauntletRigSpritesV139";
import { modularWeaponKit, solveModularWeapon, type ModularWeaponPose } from "./modularWeapons";
import { badlandsEquipmentEraV1, isBadlandsArsenalModelV1 } from "./systems/badlandsEquipmentEraV1";

/** A model is durable identity; its source images, views and revisions are not inventory items. */
export type ProducedArsenalSelections = Partial<Record<WeaponId | GearId, string>>;
export type ProducedArsenalBinding = { readonly kind: "weapon"; readonly id: WeaponId }
  | { readonly kind: "gear"; readonly id: GearId };
export type ProducedArsenalVisualRole = "main" | "paired" | "alternate" | "support" | "effect" | "sheath" | "component" | "projectile";
export type ProducedArsenalVisualState = "default" | "extended" | "folded" | "deployed" | "coiled" | "alternate";
export interface ProducedArsenalPoint { readonly x: number; readonly y: number }
export interface ProducedArsenalBounds extends ProducedArsenalPoint { readonly width: number; readonly height: number }
export interface ProducedArsenalRegistration {
  readonly anchor: "hand-grip" | "wrist-blades" | "wrist-cannon" | "shoulder-cannon" | "gear-mount" | "companion" | "wrist-gauntlet" | "wrist-shield" | "articulated-arm";
  readonly rigPivot: ProducedArsenalPoint;
  readonly longSideRigPx: number;
  readonly rotationDegrees: number;
  readonly flipX?: boolean;
  /** Optional source-attested shoulder for a complete user cannon assembly. */
  readonly shoulderBone?: "armBackUpper" | "armFrontUpper";
  /** Anatomical wrist; old assets retain the V145 right/back attachment. */
  readonly wristSide?: "left" | "right";
  readonly status: "working-placement";
}
export interface ProducedArsenalAsset {
  readonly id: string;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  /** Source atlas viewport. Original file and source-space pivot remain unchanged. */
  readonly sourceRect?: UserHunterSourceRectV1;
  /** Complete static wristblade view: its housing replaces the worn gauntlet while visible. */
  readonly includesHousing?: boolean;
  readonly bounds: ProducedArsenalBounds;
  /** Source-pixel grip, never a physical measurement or canonical dimension. */
  readonly pivot: ProducedArsenalPoint;
  /** Inspected native launch point, projected by the exact rendered model transform. */
  readonly muzzle?: ProducedArsenalPoint;
  /** Source forward axis in flight can differ from a vertical carried pose. */
  readonly projectileRotationDegrees?: number;
  readonly pivotStatus: string;
  readonly registration: ProducedArsenalRegistration;
  readonly sha256: string;
  readonly bytes: number;
  readonly referenceIds: readonly string[];
  readonly sourceUrls: readonly string[];
  readonly revisionOf: string | null;
  readonly artStatus: "generated-unvalidated";
  readonly canonicalFidelity: "not-certified-1-to-1";
}
export interface ProducedArsenalVisual extends ProducedArsenalAsset {
  readonly role: ProducedArsenalVisualRole;
  readonly state: ProducedArsenalVisualState;
}
export interface ProducedArsenalEntry {
  readonly id: string;
  readonly label: string;
  readonly family: string;
  readonly character: string;
  readonly binding: ProducedArsenalBinding;
  readonly referenceIds: readonly string[];
  readonly sourceUrls: readonly string[];
  readonly defaultAssetId: string;
  readonly visuals: readonly ProducedArsenalVisual[];
  readonly grouping: string;
  readonly note: string;
  readonly artStatus: "generated-unvalidated";
  readonly canonicalFidelity: "not-certified-1-to-1";
  readonly balanceSource: "la-longue-chasse-game-design";
}

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const positive = (value: unknown): value is number => finite(value) && value > 0;
const idString = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]*$/.test(value);
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === "string");
const point = (value: unknown): value is ProducedArsenalPoint => object(value) && finite(value.x) && finite(value.y);
const owns = (object: object, key: string): boolean => Object.prototype.hasOwnProperty.call(object, key);
const visualRoles = new Set(["main", "paired", "alternate", "support", "effect", "sheath", "component", "projectile"]);
const visualStates = new Set(["default", "extended", "folded", "deployed", "coiled", "alternate"]);
const anchors = new Set(["hand-grip", "wrist-blades", "wrist-cannon", "shoulder-cannon", "gear-mount", "companion", "wrist-gauntlet", "wrist-shield", "articulated-arm"]);

function validAsset(value: unknown): value is ProducedArsenalAsset {
  if (!object(value) || !idString(value.id) || value.src !== `/assets/produced-arsenal/${value.id}.png`
    || !positive(value.width) || !positive(value.height) || !Number.isInteger(value.width) || !Number.isInteger(value.height)
    || (value.sourceRect !== undefined && (!validUserHunterSourceRectV1(value.sourceRect)
      || value.sourceRect.imageWidth !== value.width || value.sourceRect.imageHeight !== value.height))
    || !object(value.bounds) || !point(value.bounds) || !positive(value.bounds.width) || !positive(value.bounds.height)
    || value.bounds.x < 0 || value.bounds.y < 0 || value.bounds.x + value.bounds.width > value.width
    || value.bounds.y + value.bounds.height > value.height || !point(value.pivot)
    || value.pivot.x < 0 || value.pivot.y < 0 || value.pivot.x > value.width || value.pivot.y > value.height
    || (value.muzzle !== undefined && (!point(value.muzzle) || value.muzzle.x < 0 || value.muzzle.y < 0
      || value.muzzle.x > value.width || value.muzzle.y > value.height))
    || value.projectileRotationDegrees!==undefined&&!finite(value.projectileRotationDegrees)
    || !object(value.registration) || !anchors.has(String(value.registration.anchor))
    || (value.includesHousing !== undefined && (typeof value.includesHousing !== "boolean"
      || value.registration.anchor !== "wrist-blades"))
    || !point(value.registration.rigPivot) || !positive(value.registration.longSideRigPx)
    || !finite(value.registration.rotationDegrees)
    || (value.registration.flipX !== undefined && typeof value.registration.flipX !== "boolean")
    || (value.registration.shoulderBone !== undefined && (value.registration.anchor !== "shoulder-cannon"
      || !["armBackUpper", "armFrontUpper"].includes(String(value.registration.shoulderBone))))
    || (value.registration.wristSide !== undefined && (value.registration.anchor !== "wrist-blades"
      || value.registration.wristSide !== "left" && value.registration.wristSide !== "right"))
    || value.registration.status !== "working-placement"
    || typeof value.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(value.sha256) || !positive(value.bytes)
    || !strings(value.referenceIds) || !strings(value.sourceUrls) || typeof value.pivotStatus !== "string"
    || value.artStatus !== "generated-unvalidated" || value.canonicalFidelity !== "not-certified-1-to-1") return false;
  return value.revisionOf === null || idString(value.revisionOf);
}

/** Fail closed on malformed or duplicate identities. This does not certify the source art. */
export function compileProducedArsenalCatalogue(raw: unknown): {
  assets: readonly ProducedArsenalAsset[]; entries: readonly ProducedArsenalEntry[];
} {
  if (!object(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.assets) || !Array.isArray(raw.entries)) {
    return { assets: [], entries: [] };
  }
  const assetCounts = new Map<string, number>();
  for (const asset of raw.assets) if (object(asset) && typeof asset.id === "string") {
    assetCounts.set(asset.id, (assetCounts.get(asset.id) ?? 0) + 1);
  }
  const assets = raw.assets.filter(validAsset).filter(asset => assetCounts.get(asset.id) === 1);
  const byAsset = new Map(assets.map(asset => [asset.id, asset]));
  const entryCounts = new Map<string, number>();
  for (const entry of raw.entries) if (object(entry) && typeof entry.id === "string") {
    entryCounts.set(entry.id, (entryCounts.get(entry.id) ?? 0) + 1);
  }
  const entries: ProducedArsenalEntry[] = [];
  for (const entry of raw.entries) {
    if (!object(entry) || !idString(entry.id) || entryCounts.get(entry.id) !== 1
      || typeof entry.label !== "string" || !entry.label.trim() || typeof entry.family !== "string"
      || typeof entry.character !== "string" || typeof entry.grouping !== "string" || typeof entry.note !== "string"
      || !strings(entry.referenceIds) || !strings(entry.sourceUrls) || !Array.isArray(entry.visuals)
      || !idString(entry.defaultAssetId) || !object(entry.binding) || typeof entry.binding.id !== "string"
      || (entry.binding.kind !== "weapon" && entry.binding.kind !== "gear")
      || !(entry.binding.kind === "weapon" ? owns(WEAPON_BY_ID, entry.binding.id) : owns(GEAR_BY_ID, entry.binding.id))
      || entry.artStatus !== "generated-unvalidated" || entry.canonicalFidelity !== "not-certified-1-to-1"
      || entry.balanceSource !== "la-longue-chasse-game-design") continue;
    const visuals: ProducedArsenalVisual[] = [];
    const seen = new Set<string>();
    for (const spec of entry.visuals) {
      if (!object(spec) || typeof spec.assetId !== "string" || !visualRoles.has(String(spec.role))
        || !visualStates.has(String(spec.state)) || seen.has(spec.assetId)) continue;
      const asset = byAsset.get(spec.assetId);
      if (!asset) continue;
      seen.add(asset.id);
      visuals.push(Object.freeze({ ...asset, role: spec.role as ProducedArsenalVisualRole,
        state: spec.state as ProducedArsenalVisualState }));
    }
    if (visuals.length !== entry.visuals.length || !visuals.some(visual => visual.id === entry.defaultAssetId && visual.role === "main")) continue;
    if (["rifle", "energy-rifle", "spear-gun", "wrist-cannon"].includes(entry.binding.id) &&
      visuals.some(visual => visual.role === "main" && !visual.muzzle)) continue;
    entries.push(Object.freeze({ ...entry, binding: Object.freeze({ ...entry.binding }),
      visuals: Object.freeze(visuals) }) as unknown as ProducedArsenalEntry);
  }
  return { assets: Object.freeze(assets), entries: Object.freeze(entries) };
}

const compiled = compileProducedArsenalCatalogue({ ...manifest,
  assets: [...manifest.assets, ...spidermanSkinnerArsenalV1.assets],
  entries: [...manifest.entries, ...spidermanSkinnerArsenalV1.entries],
});
export const PRODUCED_ARSENAL = compiled.entries;
export const PRODUCED_ARSENAL_ASSETS = compiled.assets;
const byId = new Map(PRODUCED_ARSENAL.map(entry => [entry.id, entry]));
// Published LOT09 defaults are stable identities, independent of catalogue order.
// Adding an earlier-sorting model must not change an existing unspecialized loadout.
const DEFAULT_MODEL_BY_FAMILY = Object.freeze({
  polearm: "ahab-spear",
  sword: "golden-angel-sword",
  "heavy-melee": "scarface-maul",
  rifle: "broken-tusk-rifle-neca",
  "energy-rifle": "ahab-engineer-gun",
  "spear-gun": "feral-spear-gun-neca",
  shuriken: "alpha-bone-shuriken",
  hook: "alpha-hook",
  "grappling-hook": "lasershot-grappling-hook-neca",
  whip: "dek-whip-neca",
  "wrist-cannon": "assassin-wrist-cannon-neca",
  "wrist-gauntlet": "jungle-wrist-gauntlet",
  "wrist-shield": "feral-wrist-shield",
  "articulated-arm": "jungle-articulated-arm",
  "recon-drone": "witch-scout-drone-phg",
} satisfies Record<(typeof PRODUCED_WEAPON_FAMILY_IDS)[number], string>);

export function producedArsenalById(id: unknown): ProducedArsenalEntry | null {
  return typeof id === "string" ? byId.get(id) ?? null : null;
}

export function producedArsenalForEquipment(equipmentId: WeaponId | GearId): readonly ProducedArsenalEntry[] {
  return PRODUCED_ARSENAL.filter(entry => entry.binding.id === equipmentId);
}

export function normalizeProducedArsenalSelections(raw: unknown): ProducedArsenalSelections | undefined {
  if (!object(raw)) return undefined;
  const result: ProducedArsenalSelections = {};
  for (const [equipmentId, modelId] of Object.entries(raw)) {
    const entry = producedArsenalById(modelId);
    if (entry?.binding.id === equipmentId) result[entry.binding.id] = entry.id;
  }
  return Object.keys(result).length ? result : undefined;
}

/** New functional families have a real default model; original families keep their legacy art until selected. */
export function selectedProducedArsenal(
  appearance: Pick<HunterAppearance, "producedArsenalSelections" | "clanLeaderTentacleMountV264" | "officialSelectionsV181">,
  equipmentId: WeaponId | GearId,
  catalogue: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
): ProducedArsenalEntry | null {
  const selectedId = appearance.producedArsenalSelections?.[equipmentId];
  const selected = catalogue === PRODUCED_ARSENAL ? producedArsenalById(selectedId)
    : catalogue.find(entry => entry.id === selectedId);
  if (selected?.binding.id === equipmentId) return selected;
  const defaultId = DEFAULT_MODEL_BY_FAMILY[equipmentId as keyof typeof DEFAULT_MODEL_BY_FAMILY]
    ?? (equipmentId === "wolf-trace-syringe" || equipmentId === "wolf-cleaner" ? equipmentId : undefined);
  if (!defaultId) return null;
  const preferred = catalogue === PRODUCED_ARSENAL ? producedArsenalById(defaultId)
    : catalogue.find(entry => entry.id === defaultId);
  return preferred?.binding.id === equipmentId ? preferred
    : catalogue.find(entry => entry.binding.id === equipmentId) ?? null;
}

export function producedArsenalEntryVisual(entry: ProducedArsenalEntry,
  state: ProducedArsenalVisualState = "default"): ProducedArsenalVisual {
  return (state !== "default" ? entry.visuals.find(visual => visual.state === state && visual.role === "main") : null)
    ?? entry.visuals.find(visual => visual.id === entry.defaultAssetId)!;
}

export function producedArsenalVisualFor(
  appearance: Pick<HunterAppearance, "producedArsenalSelections" | "clanLeaderTentacleMountV264" | "clanLeaderTentacleMountV265" | "officialSelectionsV181">,
  equipmentId: WeaponId | GearId,
  state: ProducedArsenalVisualState = "default",
): ProducedArsenalVisual | null {
  const entry = selectedProducedArsenal(appearance, equipmentId);
  return entry ? clanLeaderSelectedVisualV265(appearance, producedArsenalEntryVisual(entry, state)) : null;
}

/** Paired blades are components of one item, not two inventory weapons. */
export function producedArsenalVisualsFor(
  appearance: Pick<HunterAppearance, "producedArsenalSelections" | "clanLeaderTentacleMountV264" | "clanLeaderTentacleMountV265" | "officialSelectionsV181">,
  equipmentId: WeaponId | GearId,
  state: ProducedArsenalVisualState = "default",
): readonly ProducedArsenalVisual[] {
  const entry = selectedProducedArsenal(appearance, equipmentId);
  if (!entry) return [];
  return [clanLeaderSelectedVisualV265(appearance, producedArsenalEntryVisual(entry, state)), ...entry.visuals.filter(visual => visual.role === "paired")];
}

export interface ProducedArsenalCalibration {
  readonly sourcePivot?: ProducedArsenalPoint;
  readonly rigPivot?: ProducedArsenalPoint;
  readonly longSideRigPx?: number;
  readonly rotationDegrees?: number;
  readonly flipX?: boolean;
}

/** Shared source-pixel -> 256×384 rig placement. Native files are never raster-transformed. */
export function producedArsenalRigPlacement(visual: ProducedArsenalAsset, calibration: ProducedArsenalCalibration = {}) {
  const sourcePivot = calibration.sourcePivot ?? visual.pivot;
  const rigPivot = calibration.rigPivot ?? visual.registration.rigPivot;
  const scale = (calibration.longSideRigPx ?? visual.registration.longSideRigPx)
    / Math.max(visual.bounds.width, visual.bounds.height);
  const radians = (calibration.rotationDegrees ?? visual.registration.rotationDegrees) * Math.PI / 180;
  const cos = Math.cos(radians), sin = Math.sin(radians);
  const flipX = (calibration.flipX ?? visual.registration.flipX) ? -1 : 1;
  const viewport = visual.sourceRect ?? { x: 0, y: 0, width: visual.width, height: visual.height };
  const placement = { x: rigPivot.x - (sourcePivot.x - viewport.x) * scale,
    y: rigPivot.y - (sourcePivot.y - viewport.y) * scale,
    width: viewport.width * scale, height: viewport.height * scale };
  const registration = { a: cos * flipX, b: sin * flipX, c: -sin, d: cos,
    e: rigPivot.x - cos * flipX * rigPivot.x + sin * rigPivot.y,
    f: rigPivot.y - sin * flipX * rigPivot.x - cos * rigPivot.y };
  const sourceToRig = { a: scale * cos * flipX, b: scale * sin * flipX, c: -scale * sin, d: scale * cos,
    e: rigPivot.x - scale * cos * flipX * sourcePivot.x + scale * sin * sourcePivot.y,
    f: rigPivot.y - scale * sin * flipX * sourcePivot.x - scale * cos * sourcePivot.y };
  return { placement, registration, sourceToRig, pivot: rigPivot, scale };
}

/** Official Exalted views show the same sword in each hand. Seat the second
 * retained source on the back hand's native grip; its own bone supplies motion
 * and facing. This adds a visual component of one equipped item, never a hit. */
export function producedArsenalOffhandRegistrationV280(
  visual: ProducedArsenalAsset,
  bindFrame: HunterRigFrame,
): AffineMatrix | null {
  if (visual.id !== "exalted-dual-swords-phg" || visual.registration.anchor !== "hand-grip") return null;
  const grip = transformPoint(bindFrame.bones.handBack, { x: 2, y: 12 });
  // Open the far blade outward, as in the front reference. Mirroring about
  // its registered grip keeps the whole hilt in hand instead of burying the
  // blade inside the torso; world facing is still owned by the hand bone.
  return { a: -1, b: 0, c: 0, d: 1,
    e: grip.x + visual.registration.rigPivot.x, f: grip.y - visual.registration.rigPivot.y };
}

/**
 * Seat the existing registered arrow's nock on the inspected static PHG string.
 * These visible source points are working art calibration, not canonical
 * measurements or a drawn-string animation. Unknown models keep the old pose.
 */
export function producedArsenalNockedArrowRegistration(visual: ProducedArsenalAsset): AffineMatrix {
  if (visual.id !== "yautja-bow-phg") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const stringPoint = transformPoint(producedArsenalRigPlacement(visual).sourceToRig, { x: 368, y: 775 });
  return { a: 1, b: 0, c: 0, d: 1, e: stringPoint.x - 124, f: stringPoint.y - 229 };
}

/**
 * Aim a native model whose registered forward axis is +X. The hand matrix
 * already contains the arm's rotation and facing reflection: express the world
 * direction in that matrix's local space before rotating around the exact grip.
 * This keeps the hand position, scale and reflection, and does not change the
 * different authored convention of legacy bow sprites.
 */
export function producedArsenalAimRegistration(
  handMatrix: AffineMatrix,
  worldAimAngle: number,
  rigPivot: ProducedArsenalPoint,
): AffineMatrix {
  const determinant = handMatrix.a * handMatrix.d - handMatrix.b * handMatrix.c;
  if (!Number.isFinite(worldAimAngle) || !Number.isFinite(determinant) || Math.abs(determinant) < 1e-12) {
    return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  }
  const worldX = Math.cos(worldAimAngle), worldY = Math.sin(worldAimAngle);
  const localX = (handMatrix.d * worldX - handMatrix.c * worldY) / determinant;
  const localY = (handMatrix.a * worldY - handMatrix.b * worldX) / determinant;
  const localAngle = Math.atan2(localY, localX);
  const cos = Math.cos(localAngle), sin = Math.sin(localAngle);
  return { a: cos, b: sin, c: -sin, d: cos,
    e: rigPivot.x - cos * rigPivot.x + sin * rigPivot.y,
    f: rigPivot.y - sin * rigPivot.x - cos * rigPivot.y };
}

/** Complete user-reference assemblies sit behind the body on its firing-side shoulder. */
export function producedArsenalCasterDrawsBehindBody(visual: ProducedArsenalAsset | null | undefined): boolean {
  return !!visual && visual.registration.anchor === "shoulder-cannon" &&
    (/^user-(?:ref|series\d+-)/.test(visual.id) || modularWeaponKit(visual.id)?.includesMount === true);
}

/** These source images already contain their complete shoulder support. */
export function producedArsenalCasterIncludesMount(visual: ProducedArsenalAsset | null | undefined): boolean {
  return visual?.id === "boar-removable-shoulder-cannon-neca"
    || producedArsenalCasterDrawsBehindBody(visual) || !!visual && modularWeaponKit(visual.id)?.includesMount === true;
}

export function producedArsenalCasterShoulderBone(visual: ProducedArsenalAsset, mountSide?: "left" | "right"): "armBackUpper" | "armFrontUpper" {
  return mountSide === "left" ? "armFrontUpper" : mountSide === "right" ? "armBackUpper"
    : visual.registration.shoulderBone ?? "armFrontUpper";
}

/** Use the rendered rig's pose, including extraction poses supplied by a custom rig. */
export function producedArsenalCarryDeployment(pose: HunterRigPose): number {
  return pose === "climb" || pose === "extract" ? 0 : 1;
}

/** Facing mirrors the whole rig; it must never swap the selected anatomical wrist. */
export function producedArsenalWristbladeBone(visual: ProducedArsenalAsset): "armBackLower" | "armFrontLower" {
  return visual.registration.wristSide === "left" ? "armFrontLower" : "armBackLower";
}

/** Articulated housings stay worn; a static full assembly appears only during deployment. */
export function producedArsenalWristbladeReplacesGauntlet(visual: ProducedArsenalAsset, deployment = 1): boolean {
  return modularWeaponKit(visual.id)?.includesHousing === true
    || visual.includesHousing === true && (Number.isFinite(deployment) ? deployment > 0 : true);
}

/**
 * A left housing seats on the front forearm with its blade axis toward that
 * hand and its top facing outward. Its parts keep the same native scale.
 * Right/unspecified models retain the historical V145 fit exactly.
 */
export function producedArsenalWristbladeRegistration(
  visual: ProducedArsenalAsset,
  bodyMorphId: HunterBodyMorphId,
  deployment = 1,
): AffineMatrix {
  let fit = hunterWristbladeRegistrationMatrix(bodyMorphId);
  if (producedArsenalWristbladeBone(visual) === "armFrontLower") {
    const forearm = HUNTER_RIG_BIND_POINTS.armFrontLower, hand = HUNTER_RIG_BIND_POINTS.handFront;
    const angle = Math.atan2(hand.y - forearm.y, hand.x - forearm.x);
    const a = Math.cos(angle), b = Math.sin(angle), c = -b, d = a;
    const pivot = visual.registration.rigPivot;
    fit = { a, b, c, d,
      e: GAUNTLET_FRONT_ARM_V145.target.x + (GAUNTLET_FRONT_ARM_V145.shiftXByMorph[bodyMorphId] ?? 0) - a * pivot.x - c * pivot.y,
      f: GAUNTLET_FRONT_ARM_V145.target.y - b * pivot.x - d * pivot.y };
  }
  if (modularWeaponKit(visual.id)?.includesHousing || visual.includesHousing === true) return fit;
  const extension = Number.isFinite(deployment) ? Math.min(1, Math.max(0, deployment)) : 1;
  return multiplyAffine(fit, { a: 1, b: 0, c: 0, d: 1, e: -46 * (1 - extension), f: 0 });
}

/**
 * User-reference cannon assemblies turn with the cannon, but their native base
 * stays attached to its declared shoulder (armFrontUpper by default),
 * not the historical casterShoulderMount behind the opposite side of the head.
 * The joint origin stays on the torso while the arm rotates. Recenter before
 * native registration so drawing and muzzle projection share this attachment.
 * Existing historical models retain their authored cannon/yoke registration.
 */
export function producedArsenalCasterRegistration(
  visual: ProducedArsenalAsset,
  cannonMatrix: AffineMatrix,
  shoulderMatrix: AffineMatrix,
  mountSide?: "left" | "right",
): AffineMatrix {
  // City's inspected source pivot is on its underside, not the receiver's
  // centre used by the legacy cannon. Seat that same source point on the
  // existing yoke pivot. This is a working fit to the generic support, not a
  // City-specific articulated mount; pixels, scale and muzzle stay native.
  if (visual.id === "city-plasma-caster") return { a: 1, b: 0, c: 0, d: 1,
    e: HUNTER_RIG_BIND_POINTS.casterYoke.x - visual.registration.rigPivot.x,
    f: HUNTER_RIG_BIND_POINTS.casterYoke.y - visual.registration.rigPivot.y };
  if (!producedArsenalCasterDrawsBehindBody(visual)) {
    return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  }
  const shoulder = transformPoint(shoulderMatrix, HUNTER_RIG_BIND_POINTS[producedArsenalCasterShoulderBone(visual, mountSide)]);
  const inCannon = transformPoint(invertAffine(cannonMatrix), shoulder);
  return { a: 1, b: 0, c: 0, d: 1,
    e: inCannon.x - visual.registration.rigPivot.x,
    f: inCannon.y - visual.registration.rigPivot.y };
}

/** A separated shoulder assembly has a torso-mounted base and a swivelling
 * barrel. Drawing, charge and launch-point projection consume this same pair.
 * Whole images retain their registered placement; no invisible joints are invented. */
export function producedArsenalCasterAssemblyV1(
  visual: ProducedArsenalAsset,
  cannonMatrix: AffineMatrix,
  shoulderMatrix: AffineMatrix,
  torsoMatrix: AffineMatrix,
  mountSide?: "left" | "right",
  pose: ModularWeaponPose = {},
): { matrix: AffineMatrix; pose: ModularWeaponPose } {
  const kit = modularWeaponKit(visual.id);
  if (!kit?.includesMount || kit.parts.filter(part => part.role === "barrel").length !== 1) {
    return { matrix: multiplyAffine(cannonMatrix,
      producedArsenalCasterRegistration(visual, cannonMatrix, shoulderMatrix, mountSide)), pose };
  }
  const shoulder = transformPoint(shoulderMatrix,
    HUNTER_RIG_BIND_POINTS[producedArsenalCasterShoulderBone(visual, mountSide)]);
  const pivot = visual.registration.rigPivot;
  const matrix = { ...torsoMatrix,
    e: shoulder.x - torsoMatrix.a * pivot.x - torsoMatrix.c * pivot.y,
    f: shoulder.y - torsoMatrix.b * pivot.x - torsoMatrix.d * pivot.y };
  const sourceToRig = producedArsenalRigPlacement(visual).sourceToRig;
  const sourceToWorld = multiplyAffine(matrix, sourceToRig);
  const localAim = transformVector(invertAffine(sourceToWorld), { x: cannonMatrix.a, y: cannonMatrix.b });
  const sourceForward = transformVector(invertAffine(sourceToRig), { x: 1, y: 0 });
  const radians = Math.atan2(localAim.y, localAim.x) - Math.atan2(sourceForward.y, sourceForward.x);
  return { matrix, pose: { ...pose, barrelAimRadians: Math.atan2(Math.sin(radians), Math.cos(radians)) } };
}

function transformVector(matrix: AffineMatrix, vector: ProducedArsenalPoint): ProducedArsenalPoint {
  return { x: matrix.a * vector.x + matrix.c * vector.y, y: matrix.b * vector.x + matrix.d * vector.y };
}

/**
 * Seat the cannon support on the same front-forearm gauntlet centre, including
 * its per-morph shift. The small authored support can turn about that attachment;
 * it never inherits the hand or shoulder matrix. No generic gauntlet is removed.
 */
export function producedArsenalWristCannonRegistration(
  visual: ProducedArsenalAsset,
  forearmMatrix: AffineMatrix,
  bodyMorphId: string,
  worldAimAngle?: number,
): AffineMatrix {
  const shift = { a: 1, b: 0, c: 0, d: 1,
    e: GAUNTLET_FRONT_ARM_V145.shiftXByMorph[bodyMorphId] ?? 0, f: 0 };
  const mount = multiplyAffine(forearmMatrix, shift);
  const restAngle = Math.atan2(55, 27);
  const angle = worldAimAngle ?? Math.atan2(
    mount.b * Math.cos(restAngle) + mount.d * Math.sin(restAngle),
    mount.a * Math.cos(restAngle) + mount.c * Math.sin(restAngle),
  );
  return multiplyAffine(shift, producedArsenalAimRegistration(mount, angle, visual.registration.rigPivot));
}

/** modelMatrix is the bone plus mount transform, before the native registration. */
export function producedArsenalMuzzlePoint(
  visual: ProducedArsenalAsset,
  modelMatrix: AffineMatrix,
  modularPose?: ModularWeaponPose,
): ProducedArsenalPoint | null {
  if (!visual.muzzle) return null;
  const kit = modularPose ? modularWeaponKit(visual.id) : null;
  // The authored barrel carries the launch point through its own joint and all
  // support parents. Whole sprites and ambiguous multi-barrel kits retain their
  // authored static point; no new muzzle or mechanical pivot is inferred.
  const barrels = kit ? solveModularWeapon(kit, modularPose).filter(({ part }) => part.role === "barrel") : [];
  const muzzle = barrels.length === 1 ? transformPoint(barrels[0].masterMatrix, visual.muzzle) : visual.muzzle;
  return transformPoint(multiplyAffine(modelMatrix, producedArsenalRigPlacement(visual).sourceToRig), muzzle);
}

export type EquipProducedArsenalFailure = "unknown-item" | "locked" | "capacity-exceeded" | "era-unavailable" | "bad-blood-only";
export type EquipProducedArsenalResult = { readonly ok: true; readonly save: SaveGame; readonly failure: null }
  | { readonly ok: false; readonly save: SaveGame; readonly failure: EquipProducedArsenalFailure };

/** Pure selection reducer. The caller owns durable writing and its success/failure message. */
export function equipProducedArsenal(save: SaveGame, entryId: string): EquipProducedArsenalResult {
  const entry = producedArsenalById(entryId);
  if (!entry) return { ok: false, save, failure: "unknown-item" };
  const binding = entry.binding;
  const unlocked = binding.kind === "weapon"
    ? save.inventory.unlockedWeaponIds.includes(binding.id)
    : save.inventory.unlockedGearIds.includes(binding.id);
  if (!unlocked) return { ok: false, save, failure: "locked" };
  if (isBadBloodArsenalEntryV1(entryId) && !badBloodContentAllowedV1(save.justice?.declaration))
    return { ok: false, save, failure: "bad-blood-only" };
  if (isBadlandsArsenalModelV1(entryId) && !badlandsEquipmentEraV1(save).available)
    return { ok: false, save, failure: "era-unavailable" };
  let loadout: Loadout;
  const selections:ProducedArsenalSelections={...normalizeProducedArsenalSelections(save.appearance.producedArsenalSelections),[binding.id]:entry.id};
  if (binding.kind === "weapon") {
    const secondary = binding.id === "wristblades"
      ? save.loadout.weaponIds.find(id => id !== "wristblades") ?? "combistick" : binding.id;
    if (binding.id === "articulated-arm") {
      const partner = save.inventory.unlockedWeaponIds.includes("plasma-caster") ? "plasma-caster" : "wristblades";
      loadout = { ...save.loadout, weaponIds: ["articulated-arm", partner] };
      if(partner==='plasma-caster'&&producedArsenalCasterIncludesMount(producedArsenalVisualFor(save.appearance,'plasma-caster'))){
        const bare=producedArsenalById('jungle-plasmacaster');
        if(bare)selections['plasma-caster']=bare.id;
        else delete selections['plasma-caster'];
      }
    } else if (binding.id === "plasma-caster" && save.loadout.weaponIds.includes("articulated-arm")&&
      !producedArsenalCasterIncludesMount(entry.visuals.find(v=>v.id===entry.defaultAssetId))) {
      loadout = { ...save.loadout, weaponIds: ["articulated-arm", "plasma-caster"] };
    } else loadout = { ...save.loadout, weaponIds: ["wristblades", secondary] };
  } else {
    const other = save.loadout.gearIds.find(id => id !== binding.id)
      ?? save.inventory.unlockedGearIds.find(id => id !== binding.id) ?? "motion-sensor";
    loadout = { ...save.loadout, gearIds: [binding.id, other] };
  }
  const weight = loadout.weaponIds.reduce((sum, id) => sum + WEAPON_BY_ID[id].weight, 0)
    + loadout.gearIds.reduce((sum, id) => sum + GEAR_BY_ID[id].weight, 0);
  const capacity = ARMOR_BY_ID[loadout.armorId].carryingCapacity + (save.inventory.armorUpgrades[loadout.armorId] ?? 0);
  if (weight > capacity) return { ok: false, save, failure: "capacity-exceeded" };
  return { ok: true, failure: null, save: { ...save, loadout,
    appearance: { ...save.appearance, presetId: "custom", producedArsenalSelections: selections },
  } };
}
