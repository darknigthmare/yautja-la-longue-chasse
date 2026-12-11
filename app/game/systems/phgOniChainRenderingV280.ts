import { withVisionSignature } from "../visionCanvas.ts";
import { huntProjectileVisionV276, type ProjectileVisionInputV276 } from "./huntWeaponEffectsV276.ts";

export interface OniChainPointV280 { x: number; y: number }
export interface OniChainProjectileV280 extends ProjectileVisionInputV276, OniChainPointV280 {
  life?: number;
  launchDelaySeconds?: number;
}

/** Official IllFonic Steam trailer, inspected at 28.969543 s:
 * https://store.steampowered.com/app/3873870/Predator_Hunting_Grounds_Oni_Predator/
 * The deployed chain has visible metallic segments. These alternating 2D links
 * are an LLH rendering convention, not certified PHG mesh geometry. The hidden
 * tip is deliberately outside this helper; the existing impact cue remains.
 * No clock, simulated sag, new trajectory, collision or saved state is added. */
export function drawOniChainWhipV280(
  context: CanvasRenderingContext2D,
  origin: OniChainPointV280,
  projectile: OniChainProjectileV280,
  options: { reducedMotion?: boolean; alpha?: number } = {},
): number {
  const delay = projectile.launchDelaySeconds ?? 0;
  if (projectile.weaponId !== "whip" || projectile.weaponModelId !== "oni-chain-whip-phg" ||
    projectile.hostile || projectile.spentPickup || !Number.isFinite(delay) || delay > 0 ||
    projectile.life !== undefined && (!Number.isFinite(projectile.life) || projectile.life <= 0) ||
    !Number.isFinite(origin.x) || !Number.isFinite(origin.y) ||
    !Number.isFinite(projectile.x) || !Number.isFinite(projectile.y)) return 0;
  const dx = projectile.x - origin.x, dy = projectile.y - origin.y;
  const length = Math.hypot(dx, dy);
  if (!Number.isFinite(length) || length < .5) return 0;
  const alpha = options.alpha === undefined ? 1 : Number.isFinite(options.alpha)
    ? Math.max(0, Math.min(1, options.alpha)) : 0;
  if (alpha <= 0 || !Number.isFinite(context.globalAlpha) || context.globalAlpha <= 0) return 0;
  // Bounded geometry and two batched strokes, plus one static edge highlight.
  // The maximum is a render budget, never a weapon reach or collision limit.
  const count = Math.min(96, Math.max(1, Math.ceil(length / 6)));
  const halfWidth = Math.min(1.25, length / count * .24);
  context.save();
  try {
    context.globalAlpha *= alpha * .9;
    context.translate(origin.x, origin.y);
    context.rotate(Math.atan2(dy, dx));
    context.lineCap = "round"; context.lineJoin = "round";
    context.shadowBlur = 0; context.shadowColor = "#00000000";
    withVisionSignature(context, huntProjectileVisionV276(projectile), () => {
      context.beginPath();
      for (let index = 0; index < count; index++) {
        const left = length * (index / count), right = length * ((index + 1) / count);
        const middle = left + (right - left) / 2;
        const width = index % 2 ? halfWidth * .4 : halfWidth;
        context.moveTo(left, 0); context.lineTo(middle, -width);
        context.lineTo(right, 0); context.lineTo(middle, width); context.closePath();
      }
      context.strokeStyle = "#293238"; context.lineWidth = 2.2; context.stroke();
      context.strokeStyle = "#8e9b9e"; context.lineWidth = 1.15; context.stroke();
      // Reduced motion removes fine glints that could shimmer under movement.
      // The visible links and their two endpoints remain identical.
      if (!options.reducedMotion) {
        context.beginPath();
        for (let index = 0; index < count; index += 2) {
          const left = length * (index / count), right = length * ((index + 1) / count);
          const middle = left + (right - left) / 2;
          context.moveTo(left, 0); context.lineTo(middle, -halfWidth); context.lineTo(right, 0);
        }
        context.globalAlpha *= .7;
        context.strokeStyle = "#d2dadb"; context.lineWidth = .45; context.stroke();
      }
    });
  } finally { context.restore(); }
  return count;
}
