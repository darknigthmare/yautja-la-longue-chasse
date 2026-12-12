import { REFERENCE_BIOMASKS_V62 } from "../biomaskCatalogueV62.ts";
import { findBiomaskEdition } from "../biomaskEditions.ts";
import { resolveFpsTargetingPresentationV1, type FpsTargetingPoseV1 } from "./fpsTargetingPresentationV1.ts";

export interface FpsBiomaskLaserV1 {
  /** Resolved by the host from the actual aiming/laser state, never from mask family. */
  active: boolean;
  colors?: readonly [string, string, string];
  intensity?: number;
}
export interface FpsBiomaskPlasmaLockV1 {
  /** Native LOS/range-validated lock point, projected by the host to backing-store pixels. */
  point: Readonly<{ x: number; y: number }>;
  /** Native acquisition progress, 0..1. No local timer or inference. */
  progress: number;
}

/** Host-owned presentation values only. This module grants no sensor or weapon capability. */
export interface FpsBiomaskHudFrameV1 {
  /** Backing-store pixels, matching reticle coordinates (not CSS pixels). */
  width: number;
  height: number;
  /** Screen area reserved above the HUD, in backing-store pixels. Does not move the aim point. */
  insetTop?: number;
  /** Bottom UI reservation in backing-store pixels, applied only to the lower charge rail. */
  insetBottom?: number;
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
  /** Actual action charge and heat, normalized 0..1; null omits an unmeasured channel. */
  charge: number | null;
  /** Explicit host identity of the selected charge channel. A name or lock never grants it. */
  chargeWeapon?: "plasma-caster";
  heat: number | null;
  cloaked: boolean;
  laser?: Readonly<FpsBiomaskLaserV1>;
  plasmaLock?: Readonly<FpsBiomaskPlasmaLockV1> | null;
  /** Shared host-resolved pose, also supplied to the cannon. Avoids a second animation clock. */
  targetingPose?: Readonly<FpsTargetingPoseV1>;
  /** Actual aim-ray range in metres. Explicit null clears a reading, including the legacy field. */
  aimDistance?: number | null;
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

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const unit = (n: number) => finite(n) ? Math.min(1, Math.max(0, n)) : 0;
const clean = (text: string) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, 160);
const number = (n: number) => finite(n) ? String(Math.round(Math.max(0, n))) : "—";
const palettes: Record<FpsBiomaskHudFamilyV1, { ink: string; dim: string; alert: string }> = {
  classic: { ink: "#ff7461", dim: "#da6658", alert: "#ffcb8b" },
  avp: { ink: "#ff8b67", dim: "#d37659", alert: "#ffda93" },
  feral: { ink: "#f6b967", dim: "#d19552", alert: "#ffe2a1" },
};

function readoutLayoutV1(frame: Readonly<FpsBiomaskHudFrameV1>) {
  const { width, height } = frame;
  if (!frame.worn || !finite(width) || !finite(height) || width <= 0 || height <= 0) return null;
  const scale = Math.min(width / 390, height / 520);
  const margin = 12 * scale;
  const insetTop = frame.insetTop !== undefined && finite(frame.insetTop) ? Math.max(0, frame.insetTop) : 0;
  const laserKnown = typeof frame.laser?.active === "boolean" || frame.targetingPose !== undefined;
  const readoutUnits = laserKnown ? 166 : 148;
  const verticalScale = Math.min(scale, Math.max(0, height * .5 - insetTop) / readoutUnits);
  const column = Math.min(206 * scale, (width - margin * 2 - 22 * scale) / 2);
  return { scale, margin, insetTop, laserKnown, readoutUnits, verticalScale,
    topMargin: 12 * verticalScale, column, right: width - margin - column };
}

/** Bottom of the reserved readout band in physical pixels, excluding the moving aim graphic.
 * Hosts can stack alerts/rituals below this boundary without overlapping HUD values.
 * null means no readout. Jamming retains only its short warning band.
 */
export function fpsBiomaskHudReadoutBottomV1(frame: Readonly<FpsBiomaskHudFrameV1>): number | null {
  const layout = readoutLayoutV1(frame);
  if (!layout || layout.verticalScale <= 0) return null;
  return layout.insetTop + (frame.jammed ? 26 : layout.readoutUnits) * layout.verticalScale;
}

/** Small charge rail in the open lower centre, separate from the upper readout band.
 * Its fill is the native weapon charge, including a known empty rail at zero.
 * No charge, release, cancellation, pause or acquisition clock is owned here.
 */
export function fpsBiomaskHudChargeBarV1(frame: Readonly<FpsBiomaskHudFrameV1>) {
  const layout = readoutLayoutV1(frame);
  if (!layout || frame.jammed || frame.chargeWeapon !== "plasma-caster" || !finite(frame.charge)) return null;
  const { scale, margin } = layout;
  const width = Math.min(188 * scale, frame.width * .46), height = 3 * scale;
  const insetBottom = finite(frame.insetBottom) ? Math.min(frame.height, Math.max(0, frame.insetBottom)) : 0;
  const y = frame.height - margin - 8 * scale - insetBottom;
  // An excessive host reservation cannot push the rail and its glow into the
  // upper readouts. Omit only this rail when its lower-half space is exhausted.
  if (y - 6 * scale < frame.height * .5) return null;
  return { x: (frame.width - width) / 2, y,
    width, height, scale, ratio: unit(frame.charge), ticks: 8 };
}

/** Deterministic, read-only Canvas overlay. Numeric gauges are game telemetry, not film glyph translations. */
export function drawFpsBiomaskHudV1(ctx: CanvasRenderingContext2D, frame: Readonly<FpsBiomaskHudFrameV1>): void {
  const layout = readoutLayoutV1(frame);
  if (!layout) return;
  const { width, height } = frame;
  const { scale, margin, insetTop, laserKnown, verticalScale, topMargin, column, right } = layout;
  const targeting = frame.targetingPose ?? resolveFpsTargetingPresentationV1({
    width, height, seconds: 0, reticle: frame.reticle, worn: frame.worn, jammed: frame.jammed,
    laserActive: frame.laser?.active === true, plasmaLock: frame.plasmaLock,
  });
  const laserActive = frame.laser ? frame.laser.active === true : targeting.phase !== "off";
  const onScreen = (p: Readonly<{ x: number; y: number }>) => finite(p.x) && finite(p.y) && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
  const hasLock = laserActive && (targeting.phase === "acquiring" || targeting.phase === "locked") &&
    finite(targeting.progress) && targeting.progress >= 0 && targeting.progress <= 1;
  // Keep the entire readout (including text/shadow) above the hands. Horizontal anchors
  // and reticle geometry retain their original scale when the vertical space shrinks.
  const family = fpsBiomaskHudFamilyV1(frame.maskId);
  const palette = palettes[family];
  const font = 10 * verticalScale;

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
    if (frame.heat !== null) {
      const heatLabel = finite(frame.heat) ? `${Math.round(unit(frame.heat) * 100)} %` : "—";
      text(`CHALEUR ${heatLabel}`, right, row + 36 * verticalScale, column, finite(frame.heat) && unit(frame.heat) >= .8 ? palette.alert : palette.ink);
    }
    if (finite(frame.charge) && frame.charge > 0) {
      text(`CHARGE ${Math.round(unit(frame.charge) * 100)} %`, right, row + 54 * verticalScale, column);
    }
    const status = row + 78 * verticalScale;
    text(frame.cloaked ? "CAMOUFLAGE ACTIF" : "CAMOUFLAGE ÉTEINT", margin, status, column, palette.dim, 9 * verticalScale);
    const range = frame.aimDistance !== undefined ? frame.aimDistance : frame.targetDistance;
    if (finite(range) && range >= 0) {
      const distance = range < 1000 ? range.toFixed(1) : number(range);
      text(`${frame.aimDistance !== undefined ? "VISÉE" : "PORTÉE"} ${distance} m`, right, status, column);
    }
    if (laserKnown) {
      text(laserActive ? "LASER ACTIF" : "LASER ÉTEINT", margin, status + 18 * verticalScale, column, palette.dim, 9 * verticalScale);
      if (hasLock && targeting.progress !== null) text(targeting.phase === "locked" && targeting.progress === 1 ? "VERROUILLÉ" : `ACQUISITION ${Math.floor(targeting.progress * 100)} %`, right, status + 18 * verticalScale, column);
    }
    // The wrist-commanded cannon keeps a compact charge rail below its hands.
    // Purple is a game UI accent adapted from the supplied FPS reference; the
    // marks carry no invented glyph translation or ready/lock assertion.
    const chargeBar = fpsBiomaskHudChargeBarV1(frame);
    if (chargeBar) {
      ctx.save();
      try {
        const { x, y, width: barWidth, height: barHeight, scale: barScale, ratio, ticks } = chargeBar;
        const ink = "#b3a0ff";
        ctx.shadowColor = "rgba(0,0,0,.95)";
        ctx.shadowBlur = 3 * barScale;
        ctx.shadowOffsetY = barScale;
        ctx.fillStyle = ink;
        ctx.globalAlpha = .24;
        ctx.fillRect(x, y, barWidth, barHeight);
        ctx.globalAlpha = 1;
        if (ratio > 0) ctx.fillRect(x, y, barWidth * ratio, barHeight);
        ctx.lineWidth = Math.max(.5, barScale);
        for (let i = 0; i <= ticks; i++) {
          const tickX = x + barWidth * i / ticks;
          line([[tickX, y - 2 * barScale], [tickX, y + barHeight + 2 * barScale]], ink, 0);
        }
      } finally {
        ctx.restore();
      }
    }
    // The reticle keeps its physical size and position independently of reserved UI space.
    ctx.lineWidth = Math.max(.5, scale);
    ctx.shadowBlur = 3 * scale;
    ctx.shadowOffsetY = scale;
    // The host supplies the true aim point. Do not recenter or clamp an absent/offscreen one.
    const reticle = laserActive && targeting.aimPixels ? targeting.aimPixels : frame.reticle;
    const { x, y } = reticle;
    if (onScreen(reticle)) {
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
      if (laserActive && targeting.phase !== "off") {
        // The exact same pose centre drives the cannon. These are three animated
        // designation points around it, not three targets or moving aim directions.
        const strength = frame.laser?.intensity === undefined ? 1 : unit(frame.laser.intensity);
        ctx.globalAlpha = strength;
        for (let i = 0; i < targeting.points.length; i++) {
          const point = targeting.points[i];
          if (!finite(point.x) || !finite(point.y)) continue;
          const color = frame.laser?.colors?.[i];
          ctx.fillStyle = typeof color === "string" && /^#[\da-f]{6}$/i.test(color) ? color : "#ff2a1a";
          const dot = 1.8 * scale;
          ctx.fillRect(point.x - dot / 2, point.y - dot / 2, dot, dot);
        }
        if (hasLock && targeting.phase === "locked" && targeting.progress === 1 && targeting.triangle) {
          for (let i = 0; i < 3; i++) {
            const a = targeting.triangle[i], b = targeting.triangle[(i + 1) % 3];
            if (![a.x, a.y, b.x, b.y].every(finite)) continue;
            const color = frame.laser?.colors?.[i];
            line([[a.x, a.y], [b.x, b.y]], typeof color === "string" && /^#[\da-f]{6}$/i.test(color) ? color : "#ff2a1a", 0);
          }
        }
        ctx.globalAlpha = 1;
      }
    }
  } finally {
    ctx.restore();
  }
}
