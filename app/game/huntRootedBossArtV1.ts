import { huntRootedBossPoseV1, huntRootedBossZoneV1, type HuntRootedBossStateV1, type HuntRootedBossV1 } from "./systems/huntRootedBossV1";

/** Loaded images by path; a missing one is never replaced by another body. */
export type HuntRootedBossImagesV1 = Readonly<Record<string, HTMLImageElement | null | undefined>>;

/**
 * Draw a rooted boss: its image for the current state, the ground threatened by the coming
 * strike, then the acid jet of the breath. The context is in world coordinates.
 */
export function drawHuntRootedBossV1(context: CanvasRenderingContext2D, boss: HuntRootedBossV1, state: HuntRootedBossStateV1,
  images: HuntRootedBossImagesV1, view: { floorY: number; elapsed: number; reducedMotion: boolean; alpha?: number;
    deadSeconds: number | null; harvested: boolean }): void {
  const { art } = boss, dead = view.deadSeconds !== null;
  const image = images[art.images[huntRootedBossPoseV1(boss, state, view.deadSeconds, view.harvested)]];
  context.save();
  context.globalAlpha *= view.alpha ?? 1;
  if (image) {
    // The base stays on the floor; only the crest rises a little with each breath.
    const breath = dead || view.reducedMotion ? 1 : 1 + Math.sin(view.elapsed * (state.phase === "warn" ? 9 : 2)) * 0.006;
    context.drawImage(image, boss.x - art.baseX * art.scale, view.floorY - art.baseY * art.scale * breath,
      art.frameWidth * art.scale, art.frameHeight * art.scale * breath);
  }
  context.restore();
  if (dead || !state.attack) return;
  const zone = huntRootedBossZoneV1(boss, state.attack, view.floorY);
  context.save();
  if (state.phase === "warn") {
    const pulse = view.reducedMotion ? 0.24 : 0.2 + Math.sin(view.elapsed * 12) * 0.08;
    context.fillStyle = "#ff5a3c"; context.globalAlpha = pulse;
    context.fillRect(zone.x, zone.y, boss.mouthX - zone.x, zone.height);
    context.globalAlpha = 0.9; context.strokeStyle = "#ffb09c"; context.lineWidth = 2; context.setLineDash([12, 8]);
    context.strokeRect(zone.x, zone.y, boss.mouthX - zone.x, zone.height);
  } else if (state.phase === "strike" && state.attack === "breath") {
    const jet = images[art.breathJet];
    if (jet) {
      const grown = view.reducedMotion ? 1 : Math.min(1, 0.45 + state.seconds / 0.18);
      const length = boss.breath.range * grown, thickness = boss.breath.height * 1.5;
      context.globalAlpha = 0.95;
      context.drawImage(jet, boss.mouthX - length, view.floorY - boss.mouthHeight - thickness / 2, length, thickness);
    }
  }
  context.restore();
}
