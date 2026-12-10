import { REFERENCE_BIOMASKS_V62 } from "../biomaskCatalogueV62.ts";
import { findBiomaskEdition } from "../biomaskEditions.ts";

/** Host-owned presentation values only. This module grants no sensor or weapon capability. */
export interface FpsBiomaskHudFrameV1 {
  /** Backing-store pixels, matching reticle coordinates (not CSS pixels). */
  width: number;
  height: number;
  /** Screen area reserved above the HUD, in backing-store pixels. Does not move the aim point. */
  insetTop?: number;
  maskId?: string | null;
  worn: boolean;
  jammed?: boolean;
  /** Already resolved, readable label of the active native vision mode. */
  vision: string;
  /** The actual optical zoom applied by the host. */
  zoom: number;
  fixed: boolean;
  reticle: Readonly<{ x: number; y: number }>;
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  stamina: number;
  maxStamina: number;
  weaponName: string;
  /** null = this weapon has no stock counter; never rendered as infinite ammunition. */
  ammo: number | null;
  /** Actual action charge and heat, normalized 0..1. */
  charge: number;
  heat: number;
  cloaked: boolean;
  /** Only a host-confirmed visible/acquired range, in metres; null/absent = no reading. */
  targetDistance?: number | null;
}

export type FpsBiomaskHudFamilyV1 = "classic" | "avp" | "feral";
export const FPS_BIOMASK_HUD_PROVENANCE_V1 = Object.freeze({
  depiction: "original-adaptation",
  note: "Télémétrie de jeu et glyphes abstraits originaux de La Longue Chasse ; aucune traduction canonique, réplique de POV ni analyse physiologique.",
});

/** Native catalogue identity controls the study, never a substring or an equipment unlock. */
export function fpsBiomaskHudFamilyV1(maskId?: string | null): FpsBiomaskHudFamilyV1 {
  const native = REFERENCE_BIOMASKS_V62.find(mask => mask.id === maskId);
  if (native?.id === "feral") return "feral";
  if (native && ["scar", "celtic", "chopper"].includes(native.id)) return "avp";
  const edition = findBiomaskEdition(maskId);
  if (edition?.officialIds?.includes("film-prey-2022-biomask-feral-masque-en-materiaux-organiques")) return "feral";
  return "classic";
}

const finite = (n: number) => Number.isFinite(n);
const unit = (n: number) => finite(n) ? Math.min(1, Math.max(0, n)) : 0;
const clean = (text: string) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
const number = (n: number) => finite(n) ? String(Math.round(Math.max(0, n))) : "—";
const palettes: Record<FpsBiomaskHudFamilyV1, { ink: string; dim: string; alert: string }> = {
  classic: { ink: "#ff7461", dim: "#da6658", alert: "#ffcb8b" },
  avp: { ink: "#ff8b67", dim: "#d37659", alert: "#ffda93" },
  feral: { ink: "#f6b967", dim: "#d19552", alert: "#ffe2a1" },
};

/** Deterministic, read-only Canvas overlay. Numeric gauges are game telemetry, not film glyph translations. */
export function drawFpsBiomaskHudV1(ctx: CanvasRenderingContext2D, frame: Readonly<FpsBiomaskHudFrameV1>): void {
  const { width, height } = frame;
  if (!frame.worn || !finite(width) || !finite(height) || width <= 0 || height <= 0) return;
  const scale = Math.min(width / 390, height / 520);
  const margin = 12 * scale;
  const insetTop = frame.insetTop !== undefined && finite(frame.insetTop) ? Math.max(0, frame.insetTop) : 0;
  // Keep the entire readout (including text/shadow) above the hands. Horizontal anchors
  // and reticle geometry retain their original scale when the vertical space shrinks.
  const verticalScale = Math.min(scale, Math.max(0, height * .5 - insetTop) / 148);
  const topMargin = 12 * verticalScale;
  const family = fpsBiomaskHudFamilyV1(frame.maskId);
  const palette = palettes[family];
  const font = 10 * verticalScale;
  const column = Math.min(206 * scale, (width - margin * 2 - 22 * scale) / 2);
  const right = width - margin - column;

  ctx.save();
  try {
    // Nothing is painted over the scene as a panel or a physical mask border.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.lineWidth = verticalScale || scale;
    ctx.lineCap = "butt";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0,0,0,.85)";
    ctx.shadowBlur = 3 * verticalScale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = verticalScale;
    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.clip();

    const text = (value: string, x: number, y: number, maxWidth: number, color = palette.ink, size = font) => {
      if (verticalScale <= 0) return;
      ctx.font = `500 ${size}px ui-monospace, monospace`;
      ctx.fillStyle = color;
      const source = clean(value);
      let shown = source;
      while (shown.length > 0 && ctx.measureText(shown).width > maxWidth) shown = shown.slice(0, -1);
      if (shown !== source && shown.length > 1) shown = shown.slice(0, -1) + "…";
      if (shown) ctx.fillText(shown, x, y + insetTop, maxWidth);
    };
    const line = (points: readonly (readonly [number, number])[], color = palette.ink, offsetY = insetTop) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y + offsetY) : ctx.lineTo(x, y + offsetY));
      ctx.stroke();
    };

    if (frame.jammed) {
      // Alert only: no range, crosshair, vital telemetry or implied optical feed.
      text("BIOMASK · SIGNAL BROUILLÉ", margin, topMargin, width - margin * 2, palette.alert);
      return;
    }

    // These small geometric marks are original ornament, with no assigned translation.
    const gx = margin, gy = topMargin + 2 * verticalScale;
    if (verticalScale > 0) {
      if (family === "avp") {
        line([[gx, gy + 8 * verticalScale], [gx, gy], [gx + 12 * scale, gy], [gx + 12 * scale, gy + 8 * verticalScale]]);
        line([[gx + 4 * scale, gy + 3 * verticalScale], [gx + 8 * scale, gy + 3 * verticalScale], [gx + 8 * scale, gy + 10 * verticalScale]]);
      } else if (family === "feral") {
        line([[gx, gy], [gx + 5 * scale, gy + 8 * verticalScale], [gx + 10 * scale, gy]]);
        line([[gx + 4 * scale, gy], [gx + 9 * scale, gy + 8 * verticalScale], [gx + 14 * scale, gy]]);
      } else {
        for (let i = 0; i < 3; i++) line([[gx + i * 5 * scale, gy + 9 * verticalScale], [gx + i * 5 * scale, gy], [gx + (i * 5 + 2) * scale, gy]]);
      }
    }

    const zoom = finite(frame.zoom) && frame.zoom >= 1 ? frame.zoom : null;
    const zoomLabel = zoom === null ? "OPT. —" : `OPT. ×${Number(zoom.toFixed(2))}`;
    text(clean(frame.vision) || "VISION —", margin + 22 * scale, topMargin, column - 22 * scale);
    text(`${zoomLabel} · ${frame.fixed ? "AFFÛT" : "MOBILE"}`, right, topMargin, column);
    const subtitle = topMargin + 19 * verticalScale;
    text("ÉTAT DU CHASSEUR", margin, subtitle, column, palette.dim, 8 * verticalScale);
    text("ARSENAL", right, subtitle, column, palette.dim, 8 * verticalScale);

    const gauge = (label: string, value: number, maximum: number, x: number, y: number) => {
      if (verticalScale <= 0) return;
      const valid = finite(value) && finite(maximum) && maximum > 0;
      const bounded = valid ? Math.min(maximum, Math.max(0, value)) : 0;
      const ratio = valid ? bounded / maximum : 0;
      const warning = valid && ratio <= .2;
      text(`${label} ${valid ? `${number(bounded)}/${number(maximum)}` : "—"}`, x, y, column, warning ? palette.alert : palette.ink);
      ctx.fillStyle = palette.dim;
      ctx.globalAlpha = .3;
      ctx.fillRect(x, insetTop + y + 13 * verticalScale, column, 2 * verticalScale);
      ctx.globalAlpha = 1;
      ctx.fillStyle = warning ? palette.alert : palette.ink;
      if (ratio > 0) ctx.fillRect(x, insetTop + y + 13 * verticalScale, column * ratio, 2 * verticalScale);
    };
    const row = subtitle + 19 * verticalScale;
    gauge("VITAL", frame.health, frame.maxHealth, margin, row);
    gauge("ÉNERGIE", frame.energy, frame.maxEnergy, margin, row + 24 * verticalScale);
    gauge("ENDURANCE", frame.stamina, frame.maxStamina, margin, row + 48 * verticalScale);

    text(frame.weaponName || "ARME —", right, row, column);
    text(`STOCK ${frame.ammo === null ? "—" : number(Math.floor(frame.ammo))}`, right, row + 18 * verticalScale, column);
    const heatLabel = finite(frame.heat) ? `${Math.round(unit(frame.heat) * 100)} %` : "—";
    text(`CHALEUR ${heatLabel}`, right, row + 36 * verticalScale, column, unit(frame.heat) >= .8 ? palette.alert : palette.ink);
    if (finite(frame.charge) && frame.charge > 0) {
      text(`CHARGE ${Math.round(unit(frame.charge) * 100)} %`, right, row + 54 * verticalScale, column);
    }
    const status = row + 78 * verticalScale;
    text(frame.cloaked ? "CAMOUFLAGE ACTIF" : "CAMOUFLAGE ÉTEINT", margin, status, column, palette.dim, 9 * verticalScale);
    if (frame.targetDistance !== null && frame.targetDistance !== undefined && finite(frame.targetDistance) && frame.targetDistance >= 0) {
      const distance = frame.targetDistance < 1000 ? frame.targetDistance.toFixed(1) : number(frame.targetDistance);
      text(`PORTÉE ${distance} m`, right, status, column);
    }
    // The reticle keeps its physical size and position independently of reserved UI space.
    ctx.lineWidth = Math.max(.5, scale);
    ctx.shadowBlur = 3 * scale;
    ctx.shadowOffsetY = scale;
    // The host supplies the true aim point. Do not recenter or clamp an absent/offscreen one.
    const { x, y } = frame.reticle;
    if (finite(x) && finite(y) && x >= 0 && x <= width && y >= 0 && y <= height) {
      const r = 7 * scale, arm = 3 * scale;
      if (family === "feral") {
        line([[x - r, y - arm], [x - r - arm, y], [x - r, y + arm]], palette.ink, 0);
        line([[x + r, y - arm], [x + r + arm, y], [x + r, y + arm]], palette.ink, 0);
      } else if (family === "avp") {
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          line([[x + sx * r, y + sy * (r - arm)], [x + sx * r, y + sy * r], [x + sx * (r - arm), y + sy * r]], palette.ink, 0);
        }
      } else {
        line([[x - r - arm, y], [x - r, y]], palette.ink, 0);
        line([[x + r, y], [x + r + arm, y]], palette.ink, 0);
        line([[x, y - r - arm], [x, y - r]], palette.ink, 0);
      }
    }
  } finally {
    ctx.restore();
  }
}
