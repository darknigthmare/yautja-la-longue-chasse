import type { HuntCustomMaterialThemeV1 } from "./systems/huntCustomLevelV1";
import type { HuntBossMotionPhaseV1, HuntEscortStateV1 } from "./systems/huntCustomRuntimeV1";

/**
 * Canvas drawing of the hosted-level V1.1 extensions: per-level material looks
 * (ledges, roofs, covers, hazard beds, ground), water strips, the escorted
 * convoy, evacuation hold zones and the flying / swimming boss cues.
 *
 * All art here is original and code-drawn (no franchise design is reproduced).
 * Sprite-backed themes (jungle-wood, carved-stone, reserve-metal, ice) are
 * resolved by the caller (`HuntCanvas`), which owns the loaded images.
 * Main-thread only (Canvas 2D). Every function draws in world coordinates and
 * restores the context state it changes.
 *
 * @example
 * drawHuntCustomLedgeV1(context, platform, "sandstone", state.elapsed);
 */

interface Rect { x: number; y: number; width: number; height: number }

/** Colours of one material look: top lip, body, deep shade, seam lines and an accent (glow, moss, rust). */
export interface HuntCustomMaterialPaletteV1 { lip: string; body: string; deep: string; seam: string; accent: string }

/** Palette of every material theme. Tuning knob for the look; not gameplay. */
export const HUNT_CUSTOM_MATERIAL_PALETTES_V1: Readonly<Record<HuntCustomMaterialThemeV1, HuntCustomMaterialPaletteV1>> = {
  "ice": { lip: "#e9fbff", body: "#8fc6dc", deep: "#3f6f86", seam: "#d2f3ff", accent: "#bff1ff" },
  "jungle-wood": { lip: "#6f8f3a", body: "#5a3c22", deep: "#2c1d12", seam: "#7a5532", accent: "#7fbf4a" },
  "sandstone": { lip: "#f0cf8e", body: "#c8955a", deep: "#7c5531", seam: "#a8763f", accent: "#ffe2a6" },
  "volcanic-glass": { lip: "#a7b8c9", body: "#1d2430", deep: "#0a0d13", seam: "#5d7287", accent: "#9fd8ff" },
  "wet-rock": { lip: "#9fb3ad", body: "#3e4e4c", deep: "#1b2423", seam: "#6c817c", accent: "#d8f4ec" },
  "cave-basalt": { lip: "#7a6c62", body: "#3b322d", deep: "#161110", seam: "#1d1714", accent: "#ff9442" },
  "carved-stone": { lip: "#d6cdb6", body: "#9b9079", deep: "#5a5243", seam: "#7c725f", accent: "#c9a85b" },
  "marsh-root": { lip: "#6f7f3c", body: "#3f3424", deep: "#1e1913", seam: "#5d4c33", accent: "#b6f07a" },
  "ash-basalt": { lip: "#8a8079", body: "#3b3432", deep: "#1a1615", seam: "#5d5450", accent: "#ff6a2c" },
  "storm-slate": { lip: "#b5c2cf", body: "#4b5866", deep: "#222a33", seam: "#7f8d9b", accent: "#b9e1ff" },
  "reserve-metal": { lip: "#c9d1cf", body: "#59625f", deep: "#262c2a", seam: "#8b9592", accent: "#ffd23c" },
};

/** Cheap deterministic hash of a position, for stable per-ledge variation without randomness. */
const noise = (x: number, salt = 0) => {
  const value = Math.sin(x * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

function texture(context: CanvasRenderingContext2D, rect: Rect, theme: HuntCustomMaterialThemeV1, elapsed: number): void {
  const p = HUNT_CUSTOM_MATERIAL_PALETTES_V1[theme];
  const { x, y, width, height } = rect;
  context.strokeStyle = p.seam;
  context.fillStyle = p.seam;
  context.lineWidth = 2;
  switch (theme) {
    case "sandstone": {
      for (let band = y + 7; band < y + height - 3; band += 7) {
        context.globalAlpha = 0.5;
        context.fillRect(x + 4, band, width - 8, 2);
      }
      context.globalAlpha = 1;
      for (let crack = x + 30; crack < x + width - 20; crack += 70 + noise(crack) * 50) {
        context.beginPath(); context.moveTo(crack, y + 3); context.lineTo(crack + 6, y + height * 0.6); context.stroke();
      }
      break;
    }
    case "volcanic-glass": {
      context.fillStyle = p.accent;
      for (let facet = x + 10; facet < x + width - 16; facet += 34 + noise(facet) * 26) {
        context.globalAlpha = 0.28 + noise(facet, 1) * 0.3;
        context.beginPath(); context.moveTo(facet, y + 3); context.lineTo(facet + 14, y + 3);
        context.lineTo(facet + 4, y + height - 3); context.closePath(); context.fill();
      }
      context.globalAlpha = 1;
      break;
    }
    case "wet-rock": {
      context.fillStyle = p.accent;
      for (let drip = x + 16; drip < x + width - 10; drip += 44 + noise(drip) * 30) {
        context.globalAlpha = 0.55;
        context.fillRect(drip, y + height, 2, 6 + noise(drip, 2) * 10);
        context.globalAlpha = 0.25;
        context.fillRect(drip - 8, y + 4, 16, 2);
      }
      context.globalAlpha = 1;
      break;
    }
    case "cave-basalt": {
      // Natural columnar basalt: columns of uneven width and tone, slanted joints,
      // broken cross-fractures, and warm vents glowing out of the cracks.
      let column = x;
      for (let i = 0; column < x + width - 4; i += 1) {
        const w = Math.min(x + width - column, (height > 60 ? 18 : 13) + noise(column, 7) * (height > 60 ? 26 : 19));
        const lean = (noise(column, 8) - 0.5) * 5;
        const shade = noise(column, 9);
        context.globalAlpha = 0.16 + shade * 0.2;
        context.fillStyle = shade > 0.5 ? "#8a7a6e" : "#0c0908";
        context.beginPath(); context.moveTo(column, y + 3); context.lineTo(column + w, y + 3);
        context.lineTo(column + w + lean, y + height); context.lineTo(column + lean, y + height); context.closePath(); context.fill();
        context.globalAlpha = 0.85; context.strokeStyle = p.seam; context.lineWidth = 1.5;
        context.beginPath(); context.moveTo(column + w, y + 2); context.lineTo(column + w + lean, y + height); context.stroke();
        // Cross-fractures: one on a thin ledge, one every ~45 px down a tall mass.
        const breaks = height > 14 ? Math.max(1, Math.floor(height / 45)) : 0;
        for (let b = 0; b < breaks; b += 1) {
          if (noise(column, 10 + b * 3) < 0.45) continue;
          const fy = y + height * (b + 0.3 + noise(column, 11 + b * 3) * 0.5) / breaks;
          context.globalAlpha = 0.6; context.beginPath(); context.moveTo(column + lean * 0.5, fy); context.lineTo(column + w + lean * 0.5, fy + (noise(column, 12 + b * 3) - 0.5) * 4); context.stroke();
        }
        column += w;
      }
      // Tall masses (walls, low ceilings) get vents on several rows, so the glow reads at slab scale too.
      const rows = Math.max(1, Math.floor(height / 70));
      for (let vent = x + 30 + noise(x) * 40; vent < x + width - 24; vent += (rows > 1 ? 70 : 90) + noise(vent) * 70) {
        const pulse = 0.75 + 0.25 * Math.sin(elapsed * 2.4 + vent);
        const row = Math.floor(noise(vent, 31) * rows);
        const vy = rows > 1 ? y + height * (row + 0.35 + noise(vent, 32) * 0.4) / rows : y + height * 0.55, vw = (rows > 1 ? 26 : 18) + noise(vent, 3) * 22;
        const glow = context.createRadialGradient(vent + vw / 2, vy, 1, vent + vw / 2, vy, vw * 0.9 + 6);
        glow.addColorStop(0, "#ffb15c"); glow.addColorStop(0.4, "#ff6a1f88"); glow.addColorStop(1, "#ff6a1f00");
        context.globalAlpha = 0.85 * pulse; context.fillStyle = glow;
        context.fillRect(vent - 8, vy - vw, vw + 16, vw * 2);
        context.globalAlpha = pulse; context.strokeStyle = "#ffd08a"; context.lineWidth = 1.6;
        context.beginPath(); context.moveTo(vent, vy);
        for (let k = 1; k <= 4; k += 1) context.lineTo(vent + vw * k / 4, vy + (noise(vent, 20 + k) - 0.5) * 6);
        context.stroke();
      }
      context.globalAlpha = 1;
      break;
    }
    case "ash-basalt": {
      for (let column = x + 18; column < x + width - 8; column += 22) {
        context.globalAlpha = 0.55; context.fillRect(column, y + 4, 2, height - 6);
      }
      context.globalAlpha = 1;
      context.fillStyle = p.accent;
      for (let vent = x + 40; vent < x + width - 30; vent += 120 + noise(vent) * 60) {
        context.globalAlpha = 0.45 + 0.25 * Math.sin(elapsed * 2.4 + vent);
        context.fillRect(vent, y + height * 0.45, 22 + noise(vent, 3) * 18, 2);
      }
      context.globalAlpha = 1;
      break;
    }
    case "carved-stone": {
      const course = Math.max(10, height / 2);
      for (let by = y + course; by < y + height - 2; by += course) context.fillRect(x, by - 1, width, 2);
      for (let block = x + 36; block < x + width - 10; block += 72) {
        context.fillRect(block, y + 3, 2, height - 5);
        context.globalAlpha = 0.6; context.fillStyle = p.accent;
        context.fillRect(block + 18, y + 4, 10, 2); context.fillStyle = p.seam; context.globalAlpha = 1;
      }
      break;
    }
    case "marsh-root": {
      context.strokeStyle = p.seam; context.lineWidth = 4;
      for (let root = x + 12; root < x + width - 10; root += 36 + noise(root) * 20) {
        context.beginPath(); context.moveTo(root, y + 2);
        context.quadraticCurveTo(root + 10, y + height * 0.7, root - 4, y + height + 12 + noise(root, 4) * 12); context.stroke();
      }
      context.fillStyle = p.accent;
      for (let moss = x + 6; moss < x + width - 8; moss += 18) {
        context.globalAlpha = 0.5; context.fillRect(moss, y - 2, 8 + noise(moss) * 8, 3);
      }
      context.globalAlpha = 1;
      break;
    }
    case "storm-slate": {
      for (let layer = y + 5; layer < y + height - 2; layer += 5) {
        context.globalAlpha = 0.45; context.fillRect(x + (layer % 3) * 6, layer, width - 12, 1.5);
      }
      context.globalAlpha = 1;
      context.strokeStyle = p.accent; context.lineWidth = 1.5;
      for (let vein = x + 50; vein < x + width - 40; vein += 140 + noise(vein) * 80) {
        context.beginPath(); context.moveTo(vein, y + 3); context.lineTo(vein + 8, y + height * 0.5);
        context.lineTo(vein + 2, y + height - 3); context.stroke();
      }
      break;
    }
    case "reserve-metal": {
      for (let rivet = x + 12; rivet < x + width - 6; rivet += 28) {
        context.fillRect(rivet, y + 5, 3, 3); context.fillRect(rivet, y + height - 8, 3, 3);
      }
      context.fillStyle = p.accent;
      for (let stripe = x; stripe < x + width - 14; stripe += 28) {
        context.globalAlpha = 0.75;
        context.beginPath(); context.moveTo(stripe, y + height); context.lineTo(stripe + 12, y + height);
        context.lineTo(stripe + 24, y + height - 6); context.lineTo(stripe + 12, y + height - 6); context.closePath(); context.fill();
      }
      context.globalAlpha = 1;
      break;
    }
    case "jungle-wood": {
      for (let grain = y + 6; grain < y + height - 2; grain += 6) {
        context.globalAlpha = 0.5; context.fillRect(x + 6, grain, width - 12, 1.5);
      }
      context.globalAlpha = 1;
      context.strokeStyle = p.accent; context.lineWidth = 3;
      for (let vine = x + 30; vine < x + width - 20; vine += 90 + noise(vine) * 40) {
        context.beginPath(); context.moveTo(vine, y);
        context.quadraticCurveTo(vine + 12, y + height + 10, vine + 4, y + height + 28 + noise(vine) * 20); context.stroke();
      }
      break;
    }
    case "ice": {
      context.fillStyle = p.accent;
      for (let shard = x + 20; shard < x + width - 10; shard += 50) {
        context.globalAlpha = 0.5;
        context.beginPath(); context.moveTo(shard, y + height); context.lineTo(shard + 8, y + height);
        context.lineTo(shard + 4, y + height + 10 + noise(shard) * 10); context.closePath(); context.fill();
      }
      context.globalAlpha = 1;
      break;
    }
  }
}

/**
 * A one-way ledge (or a solid slab when `solid`) in a material look: drop shadow, body
 * gradient, a lit lip and the theme's texture. Solid slabs taller than 60 px read as rock
 * masses (walls, low ceilings).
 *
 * @example
 * drawHuntCustomLedgeV1(context, platform, "storm-slate", elapsed, platform.collision === "solid");
 */
export function drawHuntCustomLedgeV1(
  context: CanvasRenderingContext2D, platform: Rect, theme: HuntCustomMaterialThemeV1, elapsed: number, solid = false,
): void {
  const p = HUNT_CUSTOM_MATERIAL_PALETTES_V1[theme];
  const { x, y, width, height } = platform;
  context.save();
  context.fillStyle = "#00000066";
  context.fillRect(x + 8, y + height, width - 16, 8);
  const gradient = context.createLinearGradient(0, y, 0, y + height);
  gradient.addColorStop(0, p.body);
  gradient.addColorStop(1, p.deep);
  context.fillStyle = gradient;
  context.beginPath();
  // Irregular underside for natural materials; straight for metal and carved stone.
  const ragged = theme !== "reserve-metal" && theme !== "carved-stone";
  context.moveTo(x, y);
  context.lineTo(x + width, y);
  if (ragged && !solid) {
    for (let edge = x + width; edge > x; edge -= 24) {
      context.lineTo(Math.max(x, edge - 12), y + height + noise(edge, 5) * 7);
    }
  } else {
    context.lineTo(x + width, y + height);
  }
  context.lineTo(x, y + height);
  context.closePath();
  context.fill();
  texture(context, { x, y, width, height }, theme, elapsed);
  context.fillStyle = p.lip;
  if (theme === "cave-basalt") {
    // Column tops step up and down a little: a broken natural lip instead of a machined edge.
    const lip = Math.min(5, height * 0.25);
    for (let cx = x - 2; cx < x + width + 2; cx += 11) {
      const step = (noise(cx, 13) - 0.5) * 3;
      context.globalAlpha = 0.7 + noise(cx, 14) * 0.3;
      context.fillRect(cx, y - 1 + step, Math.min(11, x + width + 2 - cx), lip - step);
    }
    context.globalAlpha = 1;
  } else {
    context.fillRect(x - 2, y - 1, width + 4, Math.min(5, height * 0.25));
    context.strokeStyle = "#05070a";
    context.lineWidth = 2;
    context.strokeRect(x + 1, y + 1, width - 2, height - 2);
  }
  context.restore();
}

/**
 * A cover in a material look. A solid cover is a block you can stand on; a soft cover is a
 * low mound/brush with a dashed outline (passable).
 *
 * @example
 * drawHuntCustomCoverV1(context, cover, "volcanic-glass", true, false, elapsed);
 */
export function drawHuntCustomCoverV1(
  context: CanvasRenderingContext2D, cover: Rect, theme: HuntCustomMaterialThemeV1, solid: boolean, broken: boolean, elapsed: number,
): void {
  const p = HUNT_CUSTOM_MATERIAL_PALETTES_V1[theme];
  const top = broken ? cover.y + cover.height * 0.62 : cover.y;
  const rect = { x: cover.x, y: top, width: cover.width, height: cover.y + cover.height - top };
  context.save();
  context.fillStyle = "#00000055";
  context.fillRect(cover.x - 6, cover.y + cover.height - 4, cover.width + 12, 6);
  if (solid) {
    if (theme === "reserve-metal") {
      // Containment barrier: posts and a mesh panel.
      context.fillStyle = p.deep; context.fillRect(rect.x, rect.y, rect.width, rect.height);
      context.strokeStyle = p.seam; context.lineWidth = 1.5;
      for (let mesh = rect.x - rect.height; mesh < rect.x + rect.width; mesh += 12) {
        context.beginPath(); context.moveTo(Math.max(rect.x, mesh), rect.y + Math.max(0, rect.x - mesh));
        context.lineTo(Math.min(rect.x + rect.width, mesh + rect.height), rect.y + Math.min(rect.height, rect.x + rect.width - mesh)); context.stroke();
      }
      context.fillStyle = p.body;
      context.fillRect(rect.x - 4, rect.y - 6, 8, rect.height + 6); context.fillRect(rect.x + rect.width - 4, rect.y - 6, 8, rect.height + 6);
      context.fillStyle = p.accent; context.fillRect(rect.x, rect.y, rect.width, 4);
    } else {
      drawHuntCustomLedgeV1(context, rect, theme, elapsed, true);
    }
  } else {
    context.fillStyle = theme === "marsh-root" || theme === "jungle-wood" ? p.accent : p.body;
    context.globalAlpha = 0.85;
    context.beginPath();
    context.moveTo(cover.x - 10, cover.y + cover.height);
    for (let tuft = 0; tuft <= 6; tuft += 1) {
      const tx = cover.x + (cover.width * tuft) / 6;
      context.lineTo(tx, rect.y + (tuft % 2 === 0 ? 0 : rect.height * 0.3) + noise(tx) * 8);
    }
    context.lineTo(cover.x + cover.width + 10, cover.y + cover.height);
    context.closePath();
    context.fill();
    context.globalAlpha = 1;
    context.strokeStyle = p.lip; context.lineWidth = 2; context.setLineDash([8, 6]); context.stroke();
  }
  context.restore();
}

/**
 * A breakable arena pillar (`destructible` cover of a hosted level, « Force contre instinct »)
 * in the level's material: a tall shaft with a footing, a capital and glowing fracture lines
 * that tell the hunter a charge can break it. Once broken, a jagged stump and rubble remain.
 *
 * @example
 * drawHuntCustomPillarV1(context, cover, "ash-basalt", brokenPillarIds.has(cover.id), elapsed);
 */
export function drawHuntCustomPillarV1(
  context: CanvasRenderingContext2D, cover: Rect, theme: HuntCustomMaterialThemeV1, broken: boolean, elapsed: number,
): void {
  const p = HUNT_CUSTOM_MATERIAL_PALETTES_V1[theme];
  const base = cover.y + cover.height;
  const stump = Math.min(cover.height, Math.max(36, cover.height * 0.24));
  const top = broken ? base - stump : cover.y;
  context.save();
  context.fillStyle = "#00000066";
  context.fillRect(cover.x - 14, base - 4, cover.width + 28, 7);
  drawHuntCustomLedgeV1(context, { x: cover.x, y: top, width: cover.width, height: base - top }, theme, elapsed, true);
  // Footing (wider than the shaft) so the column reads as standing on the ground.
  context.fillStyle = p.deep;
  context.fillRect(cover.x - 8, base - 14, cover.width + 16, 14);
  context.fillStyle = p.lip;
  context.fillRect(cover.x - 8, base - 14, cover.width + 16, 3);
  if (broken) {
    // Jagged break line and fallen chunks.
    context.fillStyle = p.deep;
    context.beginPath();
    context.moveTo(cover.x, top);
    for (let step = 0; step <= 6; step += 1) {
      const px = cover.x + (cover.width * step) / 6;
      context.lineTo(px, top + (step % 2 === 0 ? 0 : 10 + noise(px, 21) * 8));
    }
    context.lineTo(cover.x + cover.width, top + 18);
    context.lineTo(cover.x, top + 18);
    context.closePath();
    context.fill();
    context.fillStyle = p.body;
    for (let chunk = 0; chunk < 4; chunk += 1) {
      const size = 12 + noise(cover.x, chunk) * 14;
      const cx = cover.x - 40 + chunk * (cover.width + 80) / 3;
      context.fillRect(cx, base - size, size * 1.3, size);
    }
  } else {
    // Capital and the fracture lines a charge would split along.
    context.fillStyle = p.lip;
    context.fillRect(cover.x - 8, cover.y - 6, cover.width + 16, 10);
    context.strokeStyle = p.accent;
    context.lineWidth = 2;
    context.globalAlpha = 0.65 + 0.25 * Math.sin(elapsed * 3);
    context.beginPath();
    for (let crack = 0; crack < 3; crack += 1) {
      const startY = cover.y + cover.height * (0.25 + crack * 0.22);
      let px = cover.x + cover.width * (0.25 + noise(cover.x, crack) * 0.5);
      context.moveTo(px, startY);
      for (let seg = 1; seg <= 3; seg += 1) {
        px += (noise(px, seg + crack) - 0.5) * cover.width * 0.5;
        context.lineTo(Math.min(cover.x + cover.width - 3, Math.max(cover.x + 3, px)), startY + seg * 16);
      }
    }
    context.stroke();
    context.globalAlpha = 1;
  }
  context.strokeStyle = "#05070a";
  context.lineWidth = 2;
  context.strokeRect(cover.x + 1, top + 1, cover.width - 2, base - top - 2);
  context.restore();
}

/**
 * The bed under a hazard in the level's look (glowing vent fissure, fence line, mud pool,
 * glass shards, tide foam…), drawn before the shared hazard effect.
 *
 * @example
 * drawHuntCustomHazardBedV1(context, hazard, "cave-basalt", world.floorY, elapsed, "active");
 */
export function drawHuntCustomHazardBedV1(
  context: CanvasRenderingContext2D, hazard: Rect, theme: HuntCustomMaterialThemeV1, floorY: number, elapsed: number,
  phase: "inactive" | "telegraph" | "active" | string,
): void {
  const p = HUNT_CUSTOM_MATERIAL_PALETTES_V1[theme];
  const live = phase === "active" ? 1 : phase === "telegraph" ? 0.6 : 0.3;
  const bedTop = floorY - 6;
  context.save();
  context.fillStyle = p.deep;
  context.fillRect(hazard.x, bedTop, hazard.width, 12);
  switch (theme) {
    case "cave-basalt":
    case "ash-basalt": {
      const glow = context.createLinearGradient(0, bedTop - 30, 0, bedTop + 8);
      glow.addColorStop(0, "#ff8a3d00"); glow.addColorStop(1, p.accent);
      const warm = theme === "cave-basalt" ? 0.2 : 0;
      context.globalAlpha = Math.min(1, 0.35 + warm + (0.45 + warm) * live * (0.8 + 0.2 * Math.sin(elapsed * 5)));
      context.fillStyle = glow; context.fillRect(hazard.x, bedTop - 30, hazard.width, 38);
      context.globalAlpha = 1; context.strokeStyle = p.accent; context.lineWidth = 3;
      context.beginPath();
      for (let fx = hazard.x + 6; fx < hazard.x + hazard.width - 6; fx += 16) context.lineTo(fx, bedTop + 3 + noise(fx) * 5);
      context.stroke();
      break;
    }
    case "reserve-metal": {
      context.fillStyle = p.body;
      for (let post = hazard.x; post <= hazard.x + hazard.width; post += Math.max(40, hazard.width / 4)) context.fillRect(post - 3, bedTop - 70, 6, 76);
      context.strokeStyle = p.seam; context.lineWidth = 1.5;
      for (let wire = 0; wire < 4; wire += 1) {
        context.beginPath(); context.moveTo(hazard.x, bedTop - 62 + wire * 16); context.lineTo(hazard.x + hazard.width, bedTop - 62 + wire * 16); context.stroke();
      }
      if (live > 0.5) {
        context.strokeStyle = p.accent; context.lineWidth = 2; context.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(elapsed * 17));
        context.beginPath();
        for (let arc = hazard.x; arc < hazard.x + hazard.width; arc += 14) context.lineTo(arc, bedTop - 46 + noise(arc, Math.floor(elapsed * 20)) * 30);
        context.stroke();
      }
      break;
    }
    case "marsh-root": {
      context.fillStyle = "#2b2416"; context.beginPath();
      context.ellipse(hazard.x + hazard.width / 2, bedTop + 4, hazard.width / 2, 9, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = p.accent;
      for (let bubble = hazard.x + 14; bubble < hazard.x + hazard.width - 10; bubble += 30) {
        context.globalAlpha = 0.3 + 0.3 * Math.sin(elapsed * 3 + bubble);
        context.beginPath(); context.arc(bubble, bedTop + 2, 3, 0, Math.PI * 2); context.fill();
      }
      break;
    }
    case "sandstone":
    case "volcanic-glass": {
      context.fillStyle = "#b9dfff";
      for (let shard = hazard.x + 8; shard < hazard.x + hazard.width - 8; shard += 18) {
        context.globalAlpha = 0.35 + 0.4 * live;
        context.beginPath(); context.moveTo(shard, bedTop + 6); context.lineTo(shard + 5, bedTop - 8 - noise(shard) * 10);
        context.lineTo(shard + 9, bedTop + 6); context.closePath(); context.fill();
      }
      break;
    }
    case "wet-rock": {
      context.fillStyle = "#e8fbff";
      for (let foam = hazard.x; foam < hazard.x + hazard.width; foam += 20) {
        context.globalAlpha = 0.4 + 0.3 * Math.sin(elapsed * 4 + foam * 0.1);
        context.beginPath(); context.arc(foam + 10, bedTop, 8, Math.PI, 0); context.fill();
      }
      break;
    }
    default: {
      context.strokeStyle = p.accent; context.lineWidth = 2; context.globalAlpha = 0.4 + 0.4 * live;
      context.setLineDash([6, 6]); context.strokeRect(hazard.x + 1, bedTop - 2, hazard.width - 2, 10);
    }
  }
  context.restore();
}

/**
 * The floor strip from `x0` to `x1` in the ground look: a lit top, strata and pebbles.
 *
 * @example
 * drawHuntCustomGroundV1(context, cameraX, cameraX + 1280, floorY, floorY + 200, "sandstone");
 */
export function drawHuntCustomGroundV1(
  context: CanvasRenderingContext2D, x0: number, x1: number, floorY: number, bottom: number, theme: HuntCustomMaterialThemeV1,
): void {
  const p = HUNT_CUSTOM_MATERIAL_PALETTES_V1[theme];
  const start = Math.floor(x0 / 32) * 32;
  context.save();
  const gradient = context.createLinearGradient(0, floorY, 0, bottom);
  gradient.addColorStop(0, p.body); gradient.addColorStop(0.35, p.deep); gradient.addColorStop(1, "#050506");
  context.fillStyle = gradient;
  context.fillRect(x0, floorY, x1 - x0, bottom - floorY);
  context.fillStyle = p.lip;
  context.fillRect(x0, floorY - 2, x1 - x0, 4);
  context.fillStyle = p.seam;
  for (let x = start; x < x1; x += 32) {
    context.globalAlpha = 0.35 + noise(x) * 0.3;
    context.fillRect(x + noise(x, 1) * 20, floorY + 10 + noise(x, 2) * 30, 6 + noise(x, 3) * 14, 3);
  }
  context.restore();
}

/**
 * A water strip: the waterline sits 6 px above the floor, a translucent body down to `depth`,
 * moving ripples and foam at both banks.
 *
 * @example
 * drawHuntCustomWaterV1(context, surface, 44, floorY, elapsed, reducedMotion);
 */
export function drawHuntCustomWaterV1(
  context: CanvasRenderingContext2D, strip: { x: number; width: number }, depth: number, floorY: number,
  elapsed: number, reducedMotion: boolean, alpha = 0.78,
): void {
  const line = floorY - 6;
  const t = reducedMotion ? 0 : elapsed;
  context.save();
  context.globalAlpha = alpha;
  const body = context.createLinearGradient(0, line, 0, line + depth);
  body.addColorStop(0, "#3e93a8"); body.addColorStop(1, "#0b2a36");
  context.fillStyle = body;
  context.fillRect(strip.x, line, strip.width, depth);
  context.globalAlpha = Math.min(1, alpha + 0.15);
  context.strokeStyle = "#cdf4ff";
  context.lineWidth = 2;
  context.beginPath();
  for (let x = strip.x; x <= strip.x + strip.width; x += 8) {
    const y = line + Math.sin(x * 0.06 + t * 2.6) * 2;
    if (x === strip.x) context.moveTo(x, y); else context.lineTo(x, y);
  }
  context.stroke();
  context.fillStyle = "#e9fbff";
  for (let ripple = strip.x + 20; ripple < strip.x + strip.width - 20; ripple += 56) {
    context.globalAlpha = 0.25 + 0.2 * Math.sin(t * 2 + ripple);
    context.fillRect(ripple + Math.sin(t + ripple) * 8, line + 10 + (ripple % 3) * 6, 22, 2);
  }
  context.globalAlpha = 0.7;
  context.beginPath(); context.arc(strip.x + 4, line, 7, Math.PI, 0); context.arc(strip.x + strip.width - 4, line, 7, Math.PI, 0); context.fill();
  context.restore();
}

/**
 * The escorted convoy: an original clan hover-sled (bone-ribbed frame, cargo hides,
 * glowing lift pads), its integrity bar and its name. Tilts and dims when halted.
 *
 * @example
 * drawHuntCustomConvoyV1(context, escort.convoyX, floorY, escort, 100, "Convoi du clan", elapsed);
 */
export function drawHuntCustomConvoyV1(
  context: CanvasRenderingContext2D, centerX: number, floorY: number, state: HuntEscortStateV1,
  maxIntegrity: number, label: string, elapsed: number,
): void {
  const w = 190, h = 64;
  const hover = 18 + Math.sin(elapsed * 3) * 3;
  const x = centerX - w / 2, y = floorY - hover - h;
  const halted = state.convoyMotion === "halted";
  const lost = state.phase === "failed" && state.failure === "convoy-lost";
  context.save();
  context.fillStyle = "#00000066";
  context.beginPath(); context.ellipse(centerX, floorY - 2, w * 0.46, 8, 0, 0, Math.PI * 2); context.fill();
  // Lift pads.
  for (const pad of [x + 30, x + w - 30]) {
    const glow = context.createRadialGradient(pad, y + h + 6, 2, pad, y + h + 6, 26);
    glow.addColorStop(0, lost ? "#55331f" : halted ? "#ffb347" : "#7ff3ff"); glow.addColorStop(1, "#7ff3ff00");
    context.fillStyle = glow; context.fillRect(pad - 26, y + h - 14, 52, 40);
  }
  context.translate(centerX, y + h / 2);
  context.rotate(lost ? 0.12 : halted ? Math.sin(elapsed * 9) * 0.01 : 0);
  context.translate(-centerX, -(y + h / 2));
  // Hull: a low wedge.
  context.fillStyle = lost ? "#2a201b" : "#3b3328";
  context.beginPath();
  context.moveTo(x, y + h * 0.55); context.lineTo(x + 26, y + h); context.lineTo(x + w - 18, y + h);
  context.lineTo(x + w, y + h * 0.5); context.lineTo(x + w - 30, y + h * 0.3); context.lineTo(x + 20, y + h * 0.3);
  context.closePath(); context.fill();
  context.strokeStyle = "#0a0806"; context.lineWidth = 3; context.stroke();
  // Cargo under hides, lashed.
  context.fillStyle = lost ? "#3d2c22" : "#6d5236";
  context.beginPath(); context.ellipse(x + w * 0.45, y + h * 0.3, w * 0.3, h * 0.32, 0, Math.PI, 0); context.fill();
  context.strokeStyle = "#2a1d12"; context.lineWidth = 2;
  for (const lash of [0.3, 0.45, 0.6]) {
    context.beginPath(); context.moveTo(x + w * lash, y + h * 0.3); context.lineTo(x + w * lash + 6, y + h * 0.02); context.stroke();
  }
  // Bone ribs along the hull.
  context.strokeStyle = "#d9cdb2"; context.lineWidth = 3;
  for (let rib = 0; rib < 5; rib += 1) {
    const rx = x + 34 + rib * 28;
    context.beginPath(); context.moveTo(rx, y + h * 0.95); context.quadraticCurveTo(rx - 8, y + h * 0.6, rx + 4, y + h * 0.38); context.stroke();
  }
  // Prow lamp.
  context.fillStyle = lost ? "#4a2a20" : halted ? "#ffb347" : "#b9f6ff";
  context.beginPath(); context.arc(x + w - 12, y + h * 0.52, 5, 0, Math.PI * 2); context.fill();
  context.restore();
  // Integrity bar and label (screen-aligned, above the hull).
  const ratio = Math.max(0, Math.min(1, maxIntegrity > 0 ? state.integrity / maxIntegrity : 0));
  context.save();
  context.fillStyle = "#050807cc"; context.fillRect(centerX - 60, y - 26, 120, 9);
  context.fillStyle = ratio > 0.5 ? "#7ef0b0" : ratio > 0.25 ? "#ffd166" : "#ff5d5d";
  context.fillRect(centerX - 59, y - 25, 118 * ratio, 7);
  context.font = "700 13px system-ui, sans-serif"; context.textAlign = "center"; context.fillStyle = "#f2fff8";
  context.fillText(lost ? `${label} — perdu` : halted ? `${label} — sous le feu` : label, centerX, y - 32);
  context.restore();
}

/**
 * One evacuation hold zone: ground ring, beacon mast and a progress ring
 * (`progress` 0..1 for the open point, 1 for a held one, null for a closed one).
 *
 * @example
 * drawHuntCustomHoldZoneV1(context, 2400, 120, floorY, 0.4, "open", false, "Point d’évacuation 1", elapsed);
 */
export function drawHuntCustomHoldZoneV1(
  context: CanvasRenderingContext2D, centerX: number, radius: number, floorY: number, progress: number | null,
  status: "closed" | "open" | "held", underFire: boolean, label: string, elapsed: number,
): void {
  const colour = status === "held" ? "#7ef0b0" : status === "open" ? underFire ? "#ff6b5d" : "#ffd166" : "#8a9a96";
  context.save();
  context.globalAlpha = status === "closed" ? 0.45 : 0.9;
  context.strokeStyle = colour; context.lineWidth = 3; context.setLineDash([12, 8]);
  context.beginPath(); context.ellipse(centerX, floorY - 2, radius, 14, 0, 0, Math.PI * 2); context.stroke();
  context.setLineDash([]);
  if (status === "open") {
    context.globalAlpha = 0.16 + 0.08 * Math.sin(elapsed * 4);
    context.fillStyle = colour; context.beginPath(); context.ellipse(centerX, floorY - 2, radius, 14, 0, 0, Math.PI * 2); context.fill();
  }
  context.globalAlpha = 1;
  // Beacon mast with a hide pennant.
  context.fillStyle = "#2b2a26"; context.fillRect(centerX - 3, floorY - 150, 6, 148);
  context.fillStyle = colour;
  context.beginPath(); context.moveTo(centerX + 3, floorY - 148); context.lineTo(centerX + 34, floorY - 138 + Math.sin(elapsed * 3) * 3);
  context.lineTo(centerX + 3, floorY - 126); context.closePath(); context.fill();
  // Progress ring above the mast.
  const ringY = floorY - 180;
  context.lineWidth = 7; context.strokeStyle = "#050807cc";
  context.beginPath(); context.arc(centerX, ringY, 22, 0, Math.PI * 2); context.stroke();
  if (progress !== null && progress > 0) {
    context.strokeStyle = colour;
    context.beginPath(); context.arc(centerX, ringY, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress)); context.stroke();
  }
  context.font = "700 12px system-ui, sans-serif"; context.textAlign = "center"; context.fillStyle = "#f2fff8";
  context.fillText(status === "held" ? "✓" : progress !== null ? `${Math.round(progress * 100)} %` : "", centerX, ringY + 4);
  context.fillText(label, centerX, ringY - 32);
  context.restore();
}

/**
 * Cues of a moving boss drawn under its sprite: a flyer's ground shadow and wide membrane
 * wings (original: ribbed, armoured leading edge), a swimmer's wake while it moves under water.
 *
 * @example
 * drawHuntCustomBossUnderlayV1(context, boss, "air", "flying", floorY, elapsed);
 */
export function drawHuntCustomBossUnderlayV1(
  context: CanvasRenderingContext2D, body: Rect & { facing: number }, phase: HuntBossMotionPhaseV1,
  mode: "flying" | "swimming", floorY: number, elapsed: number,
): void {
  const cx = body.x + body.width / 2;
  context.save();
  if (mode === "flying") {
    const lift = Math.max(0, floorY - (body.y + body.height));
    context.fillStyle = "#000000";
    context.globalAlpha = Math.max(0.12, 0.45 - lift / 900);
    context.beginPath(); context.ellipse(cx, floorY - 2, body.width * (0.5 + lift / 800), 9, 0, 0, Math.PI * 2); context.fill();
    if (phase !== "grounded") {
      // Rooted on the back of the drawn body (sheet frames keep the creature in their lower half),
      // one shoulder either side of the spine; a gentle downstroke, folded back in the swoop.
      const flap = phase === "swoop" ? 0.55 : 0.12 + Math.sin(elapsed * 6) * 0.35;
      const span = body.width * 0.95;
      const shoulderY = body.y + body.height * 0.55;
      context.globalAlpha = 0.92;
      for (const side of [-1, 1]) {
        context.save();
        context.translate(cx + side * body.width * 0.08, shoulderY);
        context.scale(side, 1);
        context.rotate(flap);
        context.fillStyle = "#3a2f3f";
        context.beginPath(); context.moveTo(0, 0); context.lineTo(span * 0.55, -span * 0.32); context.lineTo(span, -span * 0.08);
        context.lineTo(span * 0.78, span * 0.08); context.lineTo(span * 0.5, span * 0.02); context.lineTo(span * 0.3, span * 0.16);
        context.closePath(); context.fill();
        context.strokeStyle = "#b8a77c"; context.lineWidth = 4;
        context.beginPath(); context.moveTo(0, 0); context.lineTo(span * 0.55, -span * 0.32); context.lineTo(span, -span * 0.08); context.stroke();
        context.strokeStyle = "#1d171f"; context.lineWidth = 2;
        for (const rib of [0.45, 0.7, 0.9]) {
          context.beginPath(); context.moveTo(span * 0.5, -span * 0.28); context.lineTo(span * rib, span * 0.06); context.stroke();
        }
        context.restore();
      }
    }
  } else if (phase === "submerged" || phase === "diving") {
    context.strokeStyle = "#dff8ff"; context.lineWidth = 2;
    for (let wake = 0; wake < 4; wake += 1) {
      context.globalAlpha = 0.5 - wake * 0.1;
      context.beginPath(); context.arc(cx - body.facing * wake * 26, floorY - 6, 14 + wake * 8 + Math.sin(elapsed * 4) * 2, Math.PI * 1.1, Math.PI * 1.9); context.stroke();
    }
  }
  context.restore();
}

/**
 * The water a swimming boss lives in, drawn in front of the actors: the strip itself (the surface
 * pass skips it, so it is drawn once and has no seam), an opaque deep below its depth that hides
 * the submerged body, and a splash crown while the boss breaks the surface (`body`/`phase` null
 * when there is no live boss).
 *
 * @example
 * drawHuntCustomBossWaterOverlayV1(context, strip, 90, boss, "surfacing", floorY, elapsed, false);
 */
export function drawHuntCustomBossWaterOverlayV1(
  context: CanvasRenderingContext2D, strip: { x: number; width: number }, depth: number, body: Rect | null,
  phase: HuntBossMotionPhaseV1 | null, floorY: number, elapsed: number, reducedMotion: boolean,
): void {
  const line = floorY - 6;
  drawHuntCustomWaterV1(context, strip, depth, floorY, elapsed, reducedMotion);
  context.save();
  context.fillStyle = "#0b2a36";
  context.fillRect(strip.x, line + depth, strip.width, 260);
  context.restore();
  if (body && (phase === "surfacing" || phase === "diving" || phase === "surfaced")) {
    const cx = body.x + body.width / 2;
    context.save();
    context.fillStyle = "#e9fbff";
    for (let drop = 0; drop < 9; drop += 1) {
      const angle = Math.PI * (1.1 + drop * 0.1);
      const reach = (phase === "surfaced" ? 30 : 60) + Math.sin(elapsed * 9 + drop) * 10;
      context.globalAlpha = 0.6;
      context.beginPath(); context.arc(cx + Math.cos(angle) * body.width * 0.6, floorY - 8 + Math.sin(angle) * reach, 4, 0, Math.PI * 2); context.fill();
    }
    context.restore();
  }
}

/**
 * The columnar basalt face (columns, fractures, glowing vents) over any rect already filled by the caller,
 * for large masses drawn outside the ledge path (low ceilings, walls). Restores the context state.
 *
 * @example
 * drawHuntCustomBasaltFaceV1(context, ceilingRect, state.elapsed);
 */
export function drawHuntCustomBasaltFaceV1(context: CanvasRenderingContext2D, rect: Rect, elapsed: number): void {
  context.save();
  texture(context, rect, "cave-basalt", elapsed);
  context.restore();
}
