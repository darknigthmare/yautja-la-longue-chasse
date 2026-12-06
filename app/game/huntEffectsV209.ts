import type { MissionId } from "./types";

const planetByMission: Record<MissionId, string> = {
  "jungle-vey": "oseris-iv",
  "ice-cryostalker": "nivalis-k",
  "volcano-bad-blood": "cinder-12",
  "swamp-hydra": "naraka-delta",
  "desert-sandmaw": "serekh-9",
  "ocean-leviathan": "pelagos-m",
  "fungal-hivemind": "mycora-v",
  "ruins-ancient-guardian": "acheron-sigma",
};

const effects = ["ambiance", "annonce-attaque", "impact", "mort-boss", "extraction"] as const;
type Effect = typeof effects[number];
export type HuntEffectSheetsV209 = Partial<Record<Effect, HTMLImageElement | null>>;

export function queueHuntEffectsV209(
  mission: MissionId,
  sheets: HuntEffectSheetsV209,
  queueImage: (path: string, assign: (image: HTMLImageElement | null) => void) => void,
): void {
  for (const effect of effects) {
    const path = `/game/vfx/v209/${planetByMission[mission]}/${effect}.webp`;
    queueImage(path, image => { sheets[effect] = image; });
  }
}

/** Each 1024 × 256 black-additive sheet has four 256 × 128 cells per row. */
export function drawHuntEffectV209(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement | null | undefined,
  progress: number,
  centerX: number,
  centerY: number,
  size: number,
  opacity: number,
): void {
  if (!sheet || sheet.naturalWidth !== 1024 || sheet.naturalHeight !== 256) return;
  const frame = Math.max(0, Math.min(7, Math.floor(progress * 8)));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha *= opacity;
  ctx.drawImage(sheet, (frame % 4) * 256, Math.floor(frame / 4) * 128, 256, 128,
    centerX - size, centerY - size / 2, size * 2, size);
  ctx.restore();
}
