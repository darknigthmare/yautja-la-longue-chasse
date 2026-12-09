import spec from "./data/goldenAngelScabbardV252.json";
import { multiplyAffine, transformPoint, type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { producedArsenalById, selectedProducedArsenal, type ProducedArsenalBounds,
  type ProducedArsenalVisual } from "./producedArsenal";
import type { HunterAppearance, WeaponId } from "./types";

export const GOLDEN_ANGEL_SCABBARD_V252 = spec;
export interface GoldenAngelScabbardLayerV252 {
  readonly id: "golden-angel-scabbard" | "golden-angel-stowed-hilt";
  readonly role: "sheath" | "stowed-hilt";
  readonly visual: ProducedArsenalVisual;
  readonly ownerBone: "torso";
  /** Source-pixel to final rig/world coordinates, including reflection and scale. */
  readonly matrix: AffineMatrix;
  readonly placement: ProducedArsenalBounds;
  readonly sourceVisibleBounds: ProducedArsenalBounds;
  readonly clip: readonly RigPoint[];
  readonly z: number;
}
export interface GoldenAngelScabbardAssemblyV252 {
  readonly referenceId: string;
  readonly entryId: "golden-angel-sword";
  readonly equipmentId: "sword";
  readonly state: "drawn" | "stowed";
  readonly suppressHandWeapon: boolean;
  readonly replacesGenericCarry: true;
  readonly layers: readonly GoldenAngelScabbardLayerV252[];
  readonly mouth: RigPoint;
  readonly seatedBladeRoot: RigPoint;
  readonly seatedBladeTip: RigPoint;
  readonly innerTip: RigPoint;
  readonly swordSourceScale: number;
  readonly sheathSourceScale: number;
}
type Appearance = Pick<HunterAppearance, "producedArsenalSelections">;

/** Fail closed if identity, role or retained source changes; never select a similar asset. */
export function goldenAngelScabbardSourcesV252(): { sheath: ProducedArsenalVisual; sword: ProducedArsenalVisual } | null {
  const entry = producedArsenalById(spec.entryId);
  if (!entry || entry.binding.kind !== "weapon" || entry.binding.id !== "sword"
    || !entry.referenceIds.includes(spec.referenceId)) return null;
  const sheath = entry.visuals.find(visual => visual.id === spec.sheath.assetId && visual.role === "sheath"
    && visual.referenceIds.includes(spec.referenceId));
  const sword = entry.visuals.find(visual => visual.id === spec.sword.assetId && visual.role === "main");
  for (const [image, retained] of [[sheath, spec.sheath], [sword, spec.sword]] as const) {
    if (!image || image.sha256 !== retained.sha256 || image.width !== retained.width || image.height !== retained.height) return null;
  }
  return sheath && sword ? { sheath, sword } : null;
}

export function goldenAngelScabbardReferenceV252(referenceId: unknown): boolean {
  return referenceId === spec.referenceId && !!goldenAngelScabbardSourcesV252();
}

/** This is an appearance selection only. Equipment remains subject to equipProducedArsenal. */
export function selectGoldenAngelScabbardV252(appearance: HunterAppearance, referenceId: unknown): HunterAppearance {
  if (!goldenAngelScabbardReferenceV252(referenceId)) return appearance;
  return { ...appearance, presetId: "custom",
    producedArsenalSelections: { ...appearance.producedArsenalSelections, sword: spec.entryId },
    officialSelectionsV181: { ...appearance.officialSelectionsV181, "dos-ornement": spec.referenceId } };
}

export function goldenAngelScabbardSelectedV252(appearance: Appearance): boolean {
  return selectedProducedArsenal(appearance, "sword")?.id === spec.entryId && !!goldenAngelScabbardSourcesV252();
}

/** Only carried equipment may load a sheath. A remembered cosmetic never equips it. */
export function goldenAngelScabbardAssetsV252(appearance: Appearance, weaponIds: readonly WeaponId[]): readonly ProducedArsenalVisual[] {
  if (!weaponIds.includes("sword") || !goldenAngelScabbardSelectedV252(appearance)) return [];
  const sources = goldenAngelScabbardSourcesV252();
  return sources ? [sources.sheath, sources.sword] : [];
}

const rectangle = ({ x, y, width, height }: ProducedArsenalBounds): RigPoint[] => [
  { x, y }, { x: x + width, y }, { x: x + width, y: y + height }, { x, y: y + height },
];
const distance = (a: RigPoint, b: RigPoint) => Math.hypot(a.x - b.x, a.y - b.y);

/** Clip the source rectangle at the blade root. The interior blade is occluded, not redrawn. */
function hiltPolygon(): readonly RigPoint[] {
  const start = spec.sword.bladeRoot, end = spec.sword.bladeTip;
  const dot = (p: RigPoint) => (p.x - start.x) * (end.x - start.x) + (p.y - start.y) * (end.y - start.y);
  const polygon = rectangle(spec.sword.visibleHiltBounds), result: RigPoint[] = [];
  for (let index = 0; index < polygon.length; index++) {
    const a = polygon[index], b = polygon[(index + 1) % polygon.length], da = dot(a), db = dot(b);
    if (da <= 0) result.push(a);
    if ((da <= 0) !== (db <= 0)) {
      const ratio = da / (da - db);
      result.push({ x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio });
    }
  }
  return result;
}
const HILT_CLIP = hiltPolygon(), SHEATH_CLIP = rectangle(spec.sheath.visibleBounds);

function register(source: RigPoint, sourceEnd: RigPoint, attachment: RigPoint, scale: number): AffineMatrix {
  const angle = spec.mount.axisDegrees * Math.PI / 180 - Math.atan2(sourceEnd.y - source.y, sourceEnd.x - source.x);
  const a = Math.cos(angle) * scale, b = Math.sin(angle) * scale, c = -b, d = a;
  return { a, b, c, d, e: attachment.x - a * source.x - c * source.y,
    f: attachment.y - b * source.x - d * source.y };
}

/**
 * Frame must already belong to the selected anatomy. Both items are rigidly
 * attached to its torso; arm animation cannot pull them away from the back.
 * The existing active slot/occupied-hands state owns draw/stow, with no new save
 * field, timer, inventory grant or false intermediate draw animation.
 */
export function goldenAngelScabbardV252(appearance: Appearance, weaponIds: readonly WeaponId[], frame: HunterRigFrame,
  options: { activeWeaponId?: WeaponId | null; handsOccupied?: boolean } = {}): GoldenAngelScabbardAssemblyV252 | null {
  if (!weaponIds.includes("sword") || !goldenAngelScabbardSelectedV252(appearance)) return null;
  const sources = goldenAngelScabbardSourcesV252();
  if (!sources) return null;
  const { sheath, sword } = sources;
  const rear = frame.localMatrices.armBackUpper;
  const attachment = { x: rear.e + spec.mount.mouthOffset.x, y: rear.f + spec.mount.mouthOffset.y };
  const swordSourceScale = sword.registration.longSideRigPx / Math.max(sword.bounds.width, sword.bounds.height);
  const bladeLength = distance(spec.sword.bladeRoot, spec.sword.bladeTip) * swordSourceScale;
  const sheathSourceScale = bladeLength * spec.mount.bladeDepthClearance / distance(spec.sheath.mouth, spec.sheath.innerTip);
  const sheathMatrix = multiplyAffine(frame.bones.torso, register(spec.sheath.mouth, spec.sheath.innerTip, attachment, sheathSourceScale));
  const swordMatrix = multiplyAffine(frame.bones.torso, register(spec.sword.bladeRoot, spec.sword.bladeTip, attachment, swordSourceScale));
  const stowed = options.handsOccupied === true || options.activeWeaponId !== "sword"
    || frame.pose === "climb" || frame.pose === "extract";
  const layer = (id: GoldenAngelScabbardLayerV252["id"], role: GoldenAngelScabbardLayerV252["role"],
    visual: ProducedArsenalVisual, matrix: AffineMatrix, sourceVisibleBounds: ProducedArsenalBounds,
    clip: readonly RigPoint[], z: number): GoldenAngelScabbardLayerV252 => ({ id, role, visual, ownerBone: "torso", matrix,
      placement: { x: 0, y: 0, width: visual.width, height: visual.height }, sourceVisibleBounds, clip, z });
  const layers = [layer("golden-angel-scabbard", "sheath", sheath, sheathMatrix, spec.sheath.visibleBounds, SHEATH_CLIP, spec.mount.sheathZ)];
  if (stowed) layers.push(layer("golden-angel-stowed-hilt", "stowed-hilt", sword, swordMatrix,
    spec.sword.visibleHiltBounds, HILT_CLIP, spec.mount.hiltZ));
  return { referenceId: spec.referenceId, entryId: "golden-angel-sword", equipmentId: "sword", state: stowed ? "stowed" : "drawn",
    suppressHandWeapon: stowed, replacesGenericCarry: true, layers,
    mouth: transformPoint(sheathMatrix, spec.sheath.mouth), seatedBladeRoot: transformPoint(swordMatrix, spec.sword.bladeRoot),
    seatedBladeTip: transformPoint(swordMatrix, spec.sword.bladeTip), innerTip: transformPoint(sheathMatrix, spec.sheath.innerTip),
    swordSourceScale, sheathSourceScale };
}

/** Shared Canvas adapter. The caller schedules z before anatomy/dreads and owns image loading. */
export function drawGoldenAngelScabbardLayerV252(context: CanvasRenderingContext2D,
  layer: GoldenAngelScabbardLayerV252, image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const source = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((source.naturalWidth ?? source.width) !== layer.visual.width || (source.naturalHeight ?? source.height) !== layer.visual.height) return false;
  const m = layer.matrix;
  context.save(); context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  context.beginPath(); layer.clip.forEach((point, index) => index ? context.lineTo(point.x, point.y) : context.moveTo(point.x, point.y));
  context.closePath(); context.clip();
  context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height);
  context.restore(); return true;
}
