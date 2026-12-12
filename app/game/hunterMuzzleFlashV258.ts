import spec from './data/hunterMuzzleFlashV258.json';
import { producedArsenalById, producedArsenalVisualFor, type ProducedArsenalAsset } from './producedArsenal';
import { withVisionSignature } from './visionCanvas';
import type { HunterAppearance } from './types';
import type { RigPoint } from './hunterRig';

export const HUNTER_MUZZLE_FLASH_V258 = spec;
interface Shot { at: number; modelId: string; }
const shots = new WeakMap<object, Shot>();

/** Fired-event presentation only. The simulation clock freezes during pause;
 * checkpoints intentionally do not replay this transient visual or a shot. */
export function recordHunterMuzzleFlashV258(owner: object, now: number, weaponId: string, modelId?: string | null): void {
  if (Number.isFinite(now) && now >= 0 && weaponId === spec.weaponId && modelId === spec.modelId)
    shots.set(owner, { at: now, modelId });
  else shots.delete(owner);
}

export function hunterMuzzleFlashSampleV258(owner: object, now: number, appearance: HunterAppearance,
  weaponIds: readonly string[], active = true): { visual: ProducedArsenalAsset; opacity: number; age: number } | null {
  const shot = shots.get(owner);
  if (!shot) return null;
  const age = now - shot.at;
  if (!active || !Number.isFinite(age) || age < 0 || age >= spec.durationSeconds || !weaponIds.includes(spec.weaponId)) {
    shots.delete(owner); return null;
  }
  const entry = producedArsenalById(shot.modelId), barrel = producedArsenalVisualFor(appearance, 'plasma-caster');
  const visual = entry?.visuals.find(v => v.id === spec.effect.assetId && v.role === 'effect');
  if (barrel?.id !== spec.barrel.assetId || barrel.sha256 !== spec.barrel.sha256 ||
    visual?.sha256 !== spec.effect.sha256) { shots.delete(owner); return null; }
  return { visual, age, opacity: Math.min(1, (spec.durationSeconds - age) / .04) };
}

/** A muzzle companion never travels with the airborne payload. */
export function hunterEffectIsMuzzleV258(assetId: string): boolean {
  return assetId === spec.effect.assetId;
}

export function drawHunterMuzzleFlashV258(context: CanvasRenderingContext2D,
  sample: NonNullable<ReturnType<typeof hunterMuzzleFlashSampleV258>>, image: CanvasImageSource | null | undefined,
  muzzle: RigPoint, angle: number, scale: number, reducedFlashes = false): boolean {
  if (!image || ![muzzle.x, muzzle.y, angle, scale].every(Number.isFinite) || scale <= 0) return false;
  const source = image as { naturalWidth?: number; naturalHeight?: number; width?: number; height?: number };
  if ((source.naturalWidth ?? source.width) !== sample.visual.width || (source.naturalHeight ?? source.height) !== sample.visual.height) return false;
  context.save();
  try {
    context.globalAlpha *= sample.opacity * (reducedFlashes ? .35 : 1);
    context.translate(muzzle.x, muzzle.y); context.rotate(angle + Math.PI / 2);
    const size = spec.effect.lengthRigPx / sample.visual.bounds.height * scale;
    context.scale(size, size); context.translate(-spec.effect.pivot.x, -spec.effect.pivot.y);
    withVisionSignature(context, { material: 'plasma', heat: .98, electrical: .95, predtech: 1 }, () =>
      context.drawImage(image, 0, 0, sample.visual.width, sample.visual.height));
  } finally { context.restore(); }
  return true;
}
