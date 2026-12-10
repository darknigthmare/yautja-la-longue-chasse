import type { VisionSignature } from "../visionMaterials.ts";
import { withVisionSignature } from "../visionCanvas.ts";
import { isWeaponBurnSnapshotV275, type WeaponBurnStateV275 } from "./phgWeaponBurnV275.ts";

export interface ProjectileVisionInputV276 {
  weaponId: string | null;
  weaponModelId?: string;
  hostile?: boolean;
  spentPickup?: boolean;
  netCaptureV275?: unknown;
  payloadV276?: "plasma";
}

/** Payload identity comes from the fired projectile. Switching the equipped
 * model, its paint or its glow colour cannot change an airborne signature. */
export function huntProjectileVisionV276(projectile: ProjectileVisionInputV276): VisionSignature {
  const metal: VisionSignature = { material: "metal", heat: .18, electrical: .02, predtech: projectile.hostile ? 0 : .35 };
  if (projectile.spentPickup) return { ...metal, electrical: 0 };
  if (projectile.netCaptureV275) return { material: "metal", heat: .16, electrical: 0, predtech: 0 };
  if (projectile.weaponId === "wrist-cannon" && projectile.weaponModelId === "city-wrist-launcher-phg")
    return { material: "fire", heat: .96, electrical: .08, predtech: .35 };
  if (projectile.hostile && projectile.payloadV276 === "plasma")
    return { material: "plasma", heat: .98, electrical: .95, predtech: 1 };
  if (projectile.weaponId === "plasma-caster" || projectile.weaponId === "energy-rifle" || projectile.weaponId === "wrist-cannon")
    return { material: "plasma", heat: .98, electrical: .95, predtech: 1 };
  if (projectile.weaponId === "smart-disc")
    return { material: "technology", heat: .26, electrical: .78, predtech: 1 };
  return metal;
}

export interface BurnAttachmentV276 { x: number; y: number; width: number; height: number }
export interface BurningActorV276 extends BurnAttachmentV276 {
  alive: boolean;
  active: boolean;
  weaponBurnV275?: WeaponBurnStateV275;
}
const finiteBounds = (bounds: BurnAttachmentV276) =>
  [bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) && bounds.width > 0 && bounds.height > 0;

/** The native burn clock drives the visible embers, so pause, expiry and restored
 * checkpoints have the same appearance without another effect timer to save.
 * This is authored LLH VFX, not a reconstruction of PHG's original particles. */
export function drawHuntWeaponBurnV276(context: CanvasRenderingContext2D, actor: BurningActorV276,
  options: { reducedMotion?: boolean; alpha?: number; attachment?: BurnAttachmentV276 | null } = {}): boolean {
  const burn = actor.weaponBurnV275;
  if (!actor.alive || !actor.active || !isWeaponBurnSnapshotV275(burn) || !finiteBounds(actor)) return false;
  // An anatomical effect must have the currently rendered head's attachment.
  // Never move a destroyed or unavailable head's burn to the whole body.
  if (burn.targetPart && !options.attachment) return false;
  const bounds = options.attachment ?? actor;
  if (!finiteBounds(bounds)) return false;
  const intensity = Math.min(1, burn.remainingSeconds / .45);
  const alpha = Number.isFinite(options.alpha) ? Math.max(0, Math.min(1, options.alpha!)) : 1;
  if (alpha <= 0) return false;
  const scale = Math.max(.45, Math.min(1.7, bounds.height / 72));
  const width = Math.min(bounds.width * .72, 58 * scale);
  const centerX = bounds.x + bounds.width / 2;
  const baseY = bounds.y + bounds.height * .76;
  const clock = options.reducedMotion ? 0 : -burn.remainingSeconds;
  context.save();
  context.globalAlpha *= alpha * intensity;
  // Heat is localized to the flames. The original sprite retains its own
  // biology, electrical activity, camouflage and skin-colour mapping.
  withVisionSignature(context, { material: "fire", heat: .98, electrical: .08, predtech: 0 }, () => {
    for (let index = 0; index < 5; index++) {
      const x = centerX + (index - 2) * width / 5;
      const phase = clock * 5 + index * 1.7;
      const height = (14 + index % 3 * 4 + Math.sin(phase) * 3) * scale;
      const lean = Math.sin(phase * .73) * 3 * scale;
      const radius = (4 + index % 2) * scale;
      context.fillStyle = "#ec6829";
      context.beginPath(); context.moveTo(x - radius, baseY);
      context.bezierCurveTo(x - radius * 1.2, baseY - height * .38, x + lean, baseY - height * .62, x + lean, baseY - height);
      context.bezierCurveTo(x + radius * .4, baseY - height * .55, x + radius * 1.4, baseY - height * .3, x + radius, baseY);
      context.closePath(); context.fill();
      context.fillStyle = "#ffd586";
      context.beginPath(); context.ellipse(x, baseY - radius * .55, radius * .44, radius * .8, 0, 0, Math.PI * 2); context.fill();
    }
    if (!options.reducedMotion) {
      context.fillStyle = "#ffc86a";
      for (let index = 0; index < 3; index++) {
        const progress = ((clock * .75 + index / 3) % 1 + 1) % 1;
        context.globalAlpha *= .7;
        context.fillRect(centerX + (index - 1) * width / 3 + Math.sin(clock * 2 + index) * 2,
          baseY - (18 + progress * 24) * scale, 1.5 * scale, 1.5 * scale);
        context.globalAlpha /= .7;
      }
    }
  });
  context.restore();
  return true;
}
