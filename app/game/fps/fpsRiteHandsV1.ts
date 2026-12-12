import { fpsHandArtV1, type FpsHandFamilyV1, type FpsHandSideV1 } from "./fpsHandAssetsV1";
import type { FpsHandsFrameV1 } from "./fpsHandsV1";
import type { FpsImmersionV1 } from "./fpsImmersionV1";
import { fpsHandLightFilterV1 } from "./fpsHandLightV1";
import { beginFpsHandSurfaceV1, finishFpsHandSurfaceV1 } from "./fpsHandDepositsV1";

export const fpsRiteFamilyV1 = (a: FpsHandsFrameV1["appearance"]): FpsHandFamilyV1 =>
  a.bodyMorphId === "feral" ? "feral" : a.armorStyleId === "avp" ? "avp" : "classic";

/** Reach, touch, then withdraw. Use the complete registered arm of the
 * selected family with an unbroken wrist. The two measured cut points must
 * leave through the bottom even for a tall portrait canvas. */
export function fpsRiteArmV1(family: FpsHandFamilyV1, side: FpsHandSideV1,
  step: FpsImmersionV1, width: number, height: number) {
  const lead = step.cue === side || ((!step.cue || step.cue === "melee") && side === "right") || step.cue === "interact";
  const pulse = step.reducedMotion ? .42 : Math.sin(Math.PI * step.gesture);
  const reach = lead ? .45 + pulse * .55 : .13 + .22 * pulse;
  const pose = step.cue === "melee" && side === "right" ? "fist"
    : step.phase === "analyze" || step.phase === "ready" || !lead ? "open" : "pinch";
  const art = fpsHandArtV1(family, side, pose)!;
  const [, , sw, sh] = art.crop;
  const span = Math.min(height * 1.36, width), sign = side === "left" ? -1 : 1;
  const handX = width * .5 + sign * span * (.24 - .117 * reach);
  const scale = Math.min(height * 1.13, width * 1.41) / sw * (1 - .13 * reach);
  const depth = Math.min(...art.exit.map(p => p[1])) - art.grip[1];
  const handY = Math.max(height * (.862 - .17 * reach), height + 4 - depth * sh * scale);
  return { art, x: handX - art.grip[0] * sw * scale, y: handY - art.grip[1] * sh * scale,
    width: sw * scale, height: sh * scale };
}

export function drawFpsRiteHandsV1(target: CanvasRenderingContext2D, frame: FpsHandsFrameV1,
  imageFor: (src: string) => HTMLImageElement | null, trophy?: HTMLImageElement | null): boolean {
  const step = frame.immersion;
  if (step?.kind !== "rite") return false;
  const family = fpsRiteFamilyV1(frame.appearance);
  const image = imageFor(fpsHandArtV1(family, "left", "open")!.src);
  if (!image?.naturalWidth) return false;
  const layer = beginFpsHandSurfaceV1(target, frame.surface), ctx = layer?.ctx ?? target;
  const sides: FpsHandSideV1[] = step.cue === "left" ? ["right", "left"] : ["left", "right"];
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = frame.cloaked ? .35 : 1;
  const light = fpsHandLightFilterV1(frame.illumination);
  if (light !== "none") ctx.filter = light;
  // The host supplies only the actual nearby object while the rite is
  // pending. No generic skull substitution and no inventory side effect.
  if (step.cue && trophy?.naturalWidth) {
    const w = ctx.canvas.width, h = ctx.canvas.height;
    const rise = step.reducedMotion ? 0 : step.progress;
    const size = Math.min(w * .47, h * (.46 + rise * .04));
    const fit = size / Math.max(trophy.naturalWidth, trophy.naturalHeight);
    ctx.save(); ctx.translate(w * .5, h * (.88 - rise * .042)); ctx.scale(fit, fit);
    ctx.drawImage(trophy, -trophy.naturalWidth / 2, -trophy.naturalHeight / 2); ctx.restore();
  }
  const poses = {
    left: fpsRiteArmV1(family, "left", step, ctx.canvas.width, ctx.canvas.height),
    right: fpsRiteArmV1(family, "right", step, ctx.canvas.width, ctx.canvas.height),
  };
  for (const side of sides) {
    const pose = poses[side];
    const [sx, sy, sw, sh] = pose.art.crop;
    ctx.drawImage(image, sx + 1, sy + 1, sw - 2, sh - 2, pose.x, pose.y, pose.width, pose.height);
  }
  ctx.restore();
  if (layer) {
    const anchors = (pose: typeof poses.left) => {
      const point = ([u,v]: readonly [number, number]) => ({ x: pose.x + u * pose.width, y: pose.y + v * pose.height });
      return { grip: point(pose.art.grip), wrist: point(pose.art.wrist) };
    };
    finishFpsHandSurfaceV1(target, layer, anchors(poses.left), anchors(poses.right), frame.seconds);
  }
  return true;
}
