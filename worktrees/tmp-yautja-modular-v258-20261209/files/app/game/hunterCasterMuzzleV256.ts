import spec from "./data/casterMuzzleV256.json";
import { multiplyAffine, relativeBoneMatrix, solveHunterRig, type AffineMatrix, type HunterRigFrame, type RigPoint } from "./hunterRig";
import { producedArsenalCasterRegistration, producedArsenalCasterShoulderBone, producedArsenalCarryDeployment,
  producedArsenalMuzzlePoint, selectedProducedArsenal, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import type { HunterAppearance } from "./types";

export const CASTER_MUZZLE_V256 = spec;
const BIND = solveHunterRig({ pose: "idle", phase: 0, facing: 1 });
interface SourceIdentity { assetId: string; src: string; width: number; height: number; sha256: string }
export interface HunterCasterMuzzleAdmissionV256 {
  readonly entryId: string; readonly referenceId: string;
  readonly cannon: SourceIdentity & { readonly muzzle: RigPoint };
  readonly effect: SourceIdentity & { readonly pivot: RigPoint; readonly lengthRig: number };
}
export interface HunterCasterMuzzleProfileV256 {
  readonly entryId: string; readonly cannon: ProducedArsenalVisual; readonly effect: ProducedArsenalVisual;
  readonly pivot: RigPoint; readonly lengthRig: number;
}
const identity = (visual: ProducedArsenalVisual, source: SourceIdentity) => visual.id === source.assetId &&
  visual.src === source.src && visual.width === source.width && visual.height === source.height && visual.sha256 === source.sha256;
/** A future City admission must supply the complete exact cannon identity and
 * measured muzzle. An effect, support, or unreviewed candidate cannot stand in. */
export function qualifyHunterCasterMuzzleV256(entry: ProducedArsenalEntry | null | undefined,
  admission: HunterCasterMuzzleAdmissionV256 | null): HunterCasterMuzzleProfileV256 | null {
  if (!entry || !admission || entry.id !== admission.entryId || entry.binding.kind !== "weapon" ||
    entry.binding.id !== "plasma-caster" || !entry.referenceIds.includes(admission.referenceId)) return null;
  const cannon = entry.visuals.find(visual => visual.role === "main" && identity(visual, admission.cannon));
  const effect = entry.visuals.find(visual => visual.role === "effect" && identity(visual, admission.effect));
  if (!cannon || !effect || !cannon.muzzle || cannon.registration.anchor !== "shoulder-cannon" ||
    !cannon.referenceIds.includes(admission.referenceId) || !effect.referenceIds.includes(admission.referenceId) ||
    cannon.muzzle.x !== admission.cannon.muzzle.x || cannon.muzzle.y !== admission.cannon.muzzle.y ||
    ![cannon.muzzle.x, cannon.muzzle.y, admission.effect.pivot.x, admission.effect.pivot.y, admission.effect.lengthRig].every(Number.isFinite) ||
    admission.effect.lengthRig <= 0) return null;
  return { entryId: entry.id, cannon, effect, pivot: admission.effect.pivot, lengthRig: admission.effect.lengthRig };
}
export function hunterCasterMuzzleProfileV256(appearance: Pick<HunterAppearance, "producedArsenalSelections">): HunterCasterMuzzleProfileV256 | null {
  const entry = selectedProducedArsenal(appearance, "plasma-caster");
  const selected = appearance.producedArsenalSelections?.["plasma-caster"];
  if (selected && selected !== entry?.id) return null;
  // City deliberately has no admitted source tuple. Neither rejected candidate
  // nor the Jungle model may activate the existing City effect.
  return qualifyHunterCasterMuzzleV256(entry, entry?.id === spec.jungle.entryId ? spec.jungle : spec.city.admission);
}
export function isCasterMuzzleEffectV256(visualId: string): boolean {
  return visualId === spec.jungle.effect.assetId || visualId === spec.city.effectAssetId;
}
interface Shot { readonly entryId: string; readonly cannonId: string; readonly elapsed: number; readonly angle: number }
const shots = new WeakMap<object, Shot>();
/** Called only after playerWeapon has admitted and emitted the actual plasma
 * projectile. It has no ammunition, cooldown, timer or damage ownership. */
export function recordHunterCasterShotV256(owner: object, appearance: Pick<HunterAppearance, "producedArsenalSelections">,
  weaponId: string, elapsed: number, angle: number): void {
  if (weaponId !== "plasma-caster" || !Number.isFinite(elapsed) || !Number.isFinite(angle)) return;
  const profile = hunterCasterMuzzleProfileV256(appearance);
  if (!profile) { shots.delete(owner); return; }
  shots.set(owner, { entryId: profile.entryId, cannonId: profile.cannon.id, elapsed, angle });
}
export interface HunterCasterMuzzleLayerV256 {
  readonly visual: ProducedArsenalVisual; readonly matrix: AffineMatrix; readonly alpha: number;
  readonly muzzle: RigPoint; readonly elapsedSinceShot: number;
}
export function hunterCasterMuzzleLayerV256(owner: object, appearance: Pick<HunterAppearance, "producedArsenalSelections">,
  frame: HunterRigFrame, elapsed: number,
  images: Partial<Record<string, { readonly naturalWidth: number; readonly naturalHeight: number } | null>>): HunterCasterMuzzleLayerV256 | null {
  const shot = shots.get(owner), profile = hunterCasterMuzzleProfileV256(appearance);
  if (!shot || !profile || shot.entryId !== profile.entryId || shot.cannonId !== profile.cannon.id || !Number.isFinite(elapsed)) return null;
  const age = elapsed - shot.elapsed;
  if (age < 0 || age >= spec.durationSeconds || ![profile.cannon, profile.effect].every(visual =>
    images[visual.id]?.naturalWidth === visual.width && images[visual.id]?.naturalHeight === visual.height)) return null;
  const cannon = relativeBoneMatrix(frame, BIND, "casterCannon");
  const model = multiplyAffine(cannon, producedArsenalCasterRegistration(profile.cannon, cannon,
    relativeBoneMatrix(frame, BIND, producedArsenalCasterShoulderBone(profile.cannon))));
  const muzzle = producedArsenalMuzzlePoint(profile.cannon, model, { deployment: producedArsenalCarryDeployment(frame.pose) });
  if (!muzzle || !Number.isFinite(muzzle.x) || !Number.isFinite(muzzle.y)) return null;
  const scale = profile.lengthRig / profile.effect.bounds.height * Math.hypot(frame.bones.root.a, frame.bones.root.b);
  const angle = shot.angle + Math.PI / 2, a = Math.cos(angle) * scale, b = Math.sin(angle) * scale;
  return { visual: profile.effect, matrix: { a, b, c: -b, d: a,
    e: muzzle.x - a * profile.pivot.x + b * profile.pivot.y,
    f: muzzle.y - b * profile.pivot.x - a * profile.pivot.y },
    muzzle, alpha: 1 - age / spec.durationSeconds, elapsedSinceShot: age };
}
export function drawHunterCasterMuzzleV256(context: CanvasRenderingContext2D, layer: HunterCasterMuzzleLayerV256,
  image: CanvasImageSource | null | undefined): boolean {
  if (!image) return false;
  const dimensions = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((dimensions.naturalWidth ?? dimensions.width) !== layer.visual.width ||
    (dimensions.naturalHeight ?? dimensions.height) !== layer.visual.height) return false;
  const m = layer.matrix;
  context.save();
  try { context.globalAlpha *= layer.alpha; context.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    context.drawImage(image, 0, 0, layer.visual.width, layer.visual.height); }
  finally { context.restore(); }
  return true;
}
