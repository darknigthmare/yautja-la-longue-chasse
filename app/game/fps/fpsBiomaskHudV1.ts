import { REFERENCE_BIOMASKS_V62 } from "../biomaskCatalogueV62.ts";
import { findBiomaskEdition } from "../biomaskEditions.ts";
import { fpsBiomaskProfileV1, type FpsBiomaskProfileV1 } from "./fpsBiomaskProfilesV1.ts";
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
  /** Bottom UI reservation in backing-store pixels, kept clear by the charge and edge meters. */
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

// Original segmented marks on a 26 × 36 grid. Each tuple describes a
// disconnected stroke. No alphabet, sensor reading or animation is inferred.
type Mark = readonly [number, number, number, number];
const marks: Record<FpsBiomaskHudFamilyV1, readonly Mark[]> = {
  classic: [
    [13, 2, 13, 8], [1, 8, 7, 8], [19, 8, 25, 8],
    [10, 12, 6, 16], [16, 12, 20, 16], [13, 18, 9, 22],
    [13, 25, 13, 31], [1, 26, 6, 26], [18, 24, 22, 28],
  ],
  avp: [
    [1, 2, 9, 2], [1, 6, 1, 12], [15, 2, 25, 2], [25, 6, 25, 12],
    [8, 9, 8, 17], [13, 9, 18, 9], [18, 13, 18, 19], [6, 22, 13, 22],
    [13, 26, 13, 32], [18, 26, 24, 26],
  ],
  feral: [
    [1, 3, 6, 11], [13, 2, 13, 7], [25, 3, 20, 11],
    [9, 14, 13, 20], [17, 14, 13, 20], [3, 19, 8, 26], [23, 19, 18, 26],
    [13, 25, 13, 32],
  ],
};

// The first cell is the family emblem. Every second cell is derived from
// the measured silhouette of the exact appearance selected in the wardrobe.
const accents = new Map<string, readonly Mark[]>([
  ["city", [[2, 4, 8, 4], [18, 4, 24, 4], [13, 2, 13, 12], [4, 11, 10, 17], [22, 11, 16, 17], [8, 22, 8, 30], [18, 22, 18, 30]]],
  ["celtic", [[2, 3, 10, 3], [16, 3, 24, 3], [2, 7, 2, 17], [24, 7, 24, 17], [13, 9, 13, 24], [5, 21, 5, 29], [21, 21, 21, 29]]],
  ["chopper", [[3, 2, 3, 14], [10, 2, 10, 10], [16, 6, 24, 6], [17, 11, 17, 20], [3, 19, 10, 19], [10, 23, 10, 31], [18, 25, 24, 25]]],
  ["wolf", [[2, 3, 9, 10], [13, 2, 13, 9], [24, 3, 17, 10], [9, 15, 2, 22], [17, 15, 24, 22], [13, 19, 13, 31]]],
  ["boar", [[2, 2, 2, 14], [24, 2, 24, 14], [13, 4, 13, 12], [3, 18, 9, 23], [23, 18, 17, 23], [10, 29, 16, 29]]],
  ["snake", [[5, 3, 15, 3], [19, 4, 23, 9], [19, 12, 12, 16], [7, 19, 2, 23], [4, 26, 9, 31], [14, 30, 21, 30]]],
  ["falconer", [[2, 3, 10, 8], [24, 3, 16, 8], [3, 12, 11, 17], [23, 12, 15, 17], [13, 21, 13, 29], [17, 26, 20, 31]]],
  ["berserker", [[3, 2, 10, 10], [23, 2, 16, 10], [2, 16, 8, 16], [18, 16, 24, 16], [6, 21, 3, 30], [20, 21, 23, 30], [13, 21, 13, 26]]],
  ["fugitive", [[13, 2, 13, 10], [2, 7, 7, 12], [24, 7, 19, 12], [8, 16, 18, 16], [9, 20, 3, 26], [17, 20, 23, 26], [13, 25, 13, 31]]],
  ["dek", [[2, 8, 2, 18], [8, 2, 18, 2], [24, 8, 24, 18], [13, 9, 13, 17], [5, 22, 11, 30], [21, 22, 15, 30]]],
  ["enforcer", [[2, 3, 10, 3], [16, 3, 24, 3], [4, 9, 4, 23], [22, 9, 22, 23], [9, 14, 17, 14], [13, 20, 13, 31]]],
]);

function boundedGauge(value: number, maximum: number) {
  if (!finite(value) || !finite(maximum) || maximum <= 0) return null;
  const bounded = Math.min(maximum, Math.max(0, value));
  return { value: bounded, ratio: bounded / maximum };
}

function readoutLayoutV1(frame: Readonly<FpsBiomaskHudFrameV1>) {
  const { width, height } = frame;
  if (!frame.worn || !finite(width) || !finite(height) || width <= 0 || height <= 0) return null;
  const scale = Math.min(width / 390, height / 520);
  const margin = 12 * scale;
  const insetTop = frame.insetTop !== undefined && finite(frame.insetTop) ? Math.max(0, frame.insetTop) : 0;
  const laserKnown = typeof frame.laser?.active === "boolean" || frame.targetingPose !== undefined;
  const readoutUnits = laserKnown ? 166 : 148;
  // Landscape phones can leave only 256–286 px between their control
  // strips. Spend some of the extra width on larger type, keeping the
  // optical marks and the touch reservations in their original coordinates.
  const wide = unit((width / height - 2) / .4);
  const typeScale = scale * (1 + .65 * wide);
  const verticalScale = Math.min(typeScale, Math.max(0, height * .5 - insetTop) / readoutUnits);
  const gutter = 39 * scale;
  const column = Math.min(166 * typeScale, (width - gutter * 2 - 22 * scale) / 2);
  return { scale, margin, insetTop, laserKnown, readoutUnits, verticalScale, gutter, wide,
    topMargin: 12 * verticalScale, column, right: width - gutter - column };
}

/** Eight marks per edge. A partial cell is clipped to the actual measured
 * fraction. The top touch reservation reduces vertical occupancy without
 * changing the size or position of the moving aim graphic.
 */
function drawEdgeMeters(ctx: CanvasRenderingContext2D, frame: Readonly<FpsBiomaskHudFrameV1>,
  layout: NonNullable<ReturnType<typeof readoutLayoutV1>>, profile: FpsBiomaskProfileV1) {
  const { scale, verticalScale, insetTop } = layout;
  const { width, height } = frame;
  const reserved = finite(frame.insetBottom) ? Math.max(0, frame.insetBottom) : 0;
  const top = insetTop + 9 * scale;
  const bottom = Math.min(height - reserved, height * (insetTop ? .5 : .62)) - 9 * scale;
  const cells = 8, pitch = 38;
  const size = Math.min(scale, (bottom - top) / (cells * pitch));
  if (verticalScale <= 0 || size < scale * .45) return;
  const {palette,optic,alternate}=profile;
  const family=optic==="scar"||optic==="celtic"||optic==="chopper"?"avp":optic==="feral"?"feral":"classic";
  const primary=accents.get(optic)??marks[family];
  const meter = (direction: 1 | -1, ratio: number | undefined, color: string) => {
    if (ratio === undefined) return;
    const centre = direction === 1 ? 18 * scale : width - 18 * scale;
    const draw = (fraction: number) => {
      ctx.beginPath();
      const end = fraction * cells * pitch;
      for (let i = 0; i < cells && i * pitch < end; i++) {
        const remaining = end - i * pitch;
        const y = top + i * pitch * size;
        const sx = direction * (i % 2 ? -size : size);
        for (const [x0, y0, x1, y1] of i % 2 ? alternate : primary) {
          if (y0 >= remaining) continue;
          const t = y1 <= remaining ? 1 : (remaining - y0) / (y1 - y0);
          ctx.moveTo(centre + (x0 - 13) * sx, y + y0 * size);
          ctx.lineTo(centre + (x0 + t * (x1 - x0) - 13) * sx, y + (y0 + t * (y1 - y0)) * size);
        }
      }
    };
    // One path for the dark silhouette and one for the luminous part.
    // A hollow track distinguishes a measured zero from a missing channel.
    draw(1);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#080d13b8";
    ctx.lineWidth = 4.7 * size;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.3 * size;
    ctx.globalAlpha = .26;
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (!ratio) return;
    draw(ratio);
    ctx.shadowColor = color;
    ctx.shadowBlur = 4 * size;
    ctx.lineWidth = 2.8 * size;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = direction === 1 ? "#ff8170" : "#b4fffc";
    ctx.lineWidth = 1.15 * size;
    ctx.stroke();
  };
  ctx.save();
  try {
    ctx.lineCap = family === "avp" || profile.archived ? "butt" : "round";
    ctx.shadowOffsetY = 0;
    meter(1, boundedGauge(frame.health, frame.maxHealth)?.ratio, palette.red);
    meter(-1, boundedGauge(frame.energy, frame.maxEnergy)?.ratio, palette.cyan);
  } finally {
    ctx.restore();
  }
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
  const { scale, margin, insetTop, laserKnown, verticalScale, topMargin, column, right, gutter, wide } = layout;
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
  const profile = fpsBiomaskProfileV1(frame.maskId);
  const {palette,optic} = profile;
  const font = (11 + 1.5 * wide) * verticalScale;
  const caption = (9 + 1.5 * wide) * verticalScale;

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

    const text = (value: string, x: number, y: number, maxWidth: number, color:string = palette.ink, size = font) => {
      if (verticalScale <= 0) return;
      ctx.font = `600 ${size}px ui-monospace, monospace`;
      ctx.fillStyle = color;
      const source = clean(value);
      let shown = source;
      while (shown.length > 0 && ctx.measureText(shown).width > maxWidth) shown = shown.slice(0, -1);
      if (shown !== source && shown.length > 1) shown = shown.slice(0, -1) + "…";
      if (shown) {
        ctx.strokeStyle = "#080d13b8";
        ctx.lineWidth = 2.4 * verticalScale;
        ctx.strokeText?.(shown, x, y + insetTop, maxWidth);
        ctx.fillText(shown, x, y + insetTop, maxWidth);
      }
    };
    const line = (points: readonly (readonly [number, number])[], color:string = palette.ink, offsetY = insetTop) => {
      ctx.strokeStyle = color;
      ctx.beginPath();
      points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y + offsetY) : ctx.lineTo(x, y + offsetY));
      ctx.stroke();
    };

    if (frame.jammed) {
      // Alert only: no range, crosshair, vital telemetry or implied optical feed.
      text("BIOMASK · SIGNAL BROUILLÉ", margin, topMargin, width - margin * 2, palette.alert, 10 * verticalScale);
      return;
    }

    // These small geometric marks are original ornament, with no assigned translation.
    drawEdgeMeters(ctx, frame, layout, profile);
    // Both the miniature at the vision label and the side marks come from
    // the same measured face. The miniature has no numerical significance.
    if (verticalScale > 0) {
      ctx.beginPath();
      for (const [x0,y0,x1,y1] of profile.alternate) {
        ctx.moveTo(gutter+x0*.64*scale,insetTop+topMargin+(y0*.48-2)*verticalScale);
        ctx.lineTo(gutter+x1*.64*scale,insetTop+topMargin+(y1*.48-2)*verticalScale);
      }
      ctx.strokeStyle="#080d13b8";ctx.lineWidth=2.8*verticalScale;ctx.stroke();
      ctx.strokeStyle=palette.ink;ctx.lineWidth=1.35*verticalScale;ctx.stroke();
    }

    const zoom = finite(frame.zoom) && frame.zoom >= 1 ? frame.zoom : null;
    const zoomLabel = zoom === null ? "OPT. —" : `OPT. ×${Number(zoom.toFixed(2))}`;
    text(clean(frame.vision) || "VISION —", gutter + 21 * scale, topMargin, column - 21 * scale);
    text(`${zoomLabel} · ${frame.fixed ? "AFFÛT" : "MOBILE"}`, right, topMargin, column);
    const subtitle = topMargin + 18 * verticalScale;
    text("ÉTAT DU CHASSEUR", gutter, subtitle, column, palette.dim, caption);
    text("ARSENAL", right, subtitle, column, palette.dim, caption);
    if(verticalScale>0){
      // Short cheek cuts close each heading inside its original column.
      // Omit them before they can touch text on a compressed mobile view.
      const end=(x:number,title:string)=>{
        const outer=x+column,inner=x+ctx.measureText(title).width+7*verticalScale;
        const y=subtitle+4.5*verticalScale,step=5*scale;
        if(outer-inner<step*4)return;
        const rise=(profile.archived?-1:1)*(2.2+profile.cheek*1.6)*verticalScale;
        ctx.lineWidth=1.12*verticalScale;
        line([[inner,y],[outer-3*step,y],[outer-2*step,y-rise]],palette.dim);
        line([[outer-1.6*step,y+rise],[outer-.6*step,y]],palette.ink);
      };
      end(gutter,"ÉTAT DU CHASSEUR");end(right,"ARSENAL");
    }

    const underline = (x:number,y:number,ratio:number,ink:string) => {
      if(verticalScale<=0)return;
      const length = Math.min(column,108*scale);
      const size=Math.min(scale,verticalScale);
      ctx.fillStyle=ink;
      ctx.globalAlpha=.30;
      ctx.fillRect(x,insetTop+y+14*verticalScale,length,1.65*size);
      ctx.globalAlpha=1;
      if(ratio>0)ctx.fillRect(x,insetTop+y+14*verticalScale,length*ratio,1.65*size);
    };
    const gauge = (label: string, value: number, maximum: number, y: number, color: string) => {
      if (verticalScale <= 0) return;
      const state = boundedGauge(value, maximum);
      const ink = state && state.ratio <= .2 ? palette.alert : color;
      text(`${label} ${state ? `${number(state.value)}/${number(maximum)}` : "—"}`, gutter, y, column, ink);
      if(state)underline(gutter,y,state.ratio,ink);
    };
    const row = subtitle + 16 * verticalScale;
    gauge("VITAL", frame.health, frame.maxHealth, row, "#ff8c84");
    gauge("ÉNERGIE", frame.energy, frame.maxEnergy, row + 18 * verticalScale, "#8bf6fa");
    gauge("ENDURANCE", frame.stamina, frame.maxStamina, row + 36 * verticalScale, palette.ink);

    text(frame.weaponName || "ARME —", right, row, column);
    text(`STOCK ${frame.ammo === null ? "—" : number(Math.floor(frame.ammo))}`, right, row + 18 * verticalScale, column);
    if (frame.heat !== null) {
      const heatLabel = finite(frame.heat) ? `${Math.round(unit(frame.heat) * 100)} %` : "—";
      text(`CHALEUR ${heatLabel}`, right, row + 36 * verticalScale, column, finite(frame.heat) && unit(frame.heat) >= .8 ? palette.alert : palette.ink);
      if(finite(frame.heat))underline(right,row+36*verticalScale,unit(frame.heat),frame.heat>=.8?palette.alert:palette.ink);
    }
    if (finite(frame.charge) && frame.charge > 0) {
      text(`CHARGE ${Math.round(unit(frame.charge) * 100)} %`, right, row + 54 * verticalScale, column, "#d2c2ff");
    }
    const status = row + 72 * verticalScale;
    text(frame.cloaked ? "CAMOUFLAGE ACTIF" : "CAMOUFLAGE ÉTEINT", gutter, status, column, palette.dim, font - verticalScale);
    const range = frame.aimDistance !== undefined ? frame.aimDistance : frame.targetDistance;
    if (finite(range) && range >= 0) {
      const distance = range < 1000 ? range.toFixed(1) : number(range);
      text(`${frame.aimDistance !== undefined ? "VISÉE" : "PORTÉE"} ${distance} m`, right, status, column);
    }
    if (laserKnown) {
      text(laserActive ? "LASER ACTIF" : "LASER ÉTEINT", gutter, status + 18 * verticalScale, column, palette.dim, font - verticalScale);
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
        if (ratio > 0) {
          ctx.shadowColor = "#8b64ff";
          ctx.shadowBlur = 5 * barScale;
          ctx.fillRect(x, y, barWidth * ratio, barHeight);
        }
        ctx.lineWidth = Math.max(.5, barScale);
        for (let i = 0; i <= ticks; i++) {
          const tickX = x + barWidth * i / ticks;
          line([[tickX, y - 2 * barScale], [tickX, y + barHeight + 2 * barScale]], ink, 0);
        }
        // Paired notches frame the same charge measurement at every zoom.
        ctx.lineWidth = 1.65 * barScale;
        const cy = y + barHeight / 2;
        for (const sign of [-1, 1]) {
          const end = sign < 0 ? x : x + barWidth;
          for (const offset of [6, 12]) {
            const tip = end + sign * offset * barScale;
            line([[tip + sign * 3 * barScale, cy - 4 * barScale], [tip, cy],
              [tip + sign * 3 * barScale, cy + 4 * barScale]], ink, 0);
          }
        }
      } finally {
        ctx.restore();
      }
    }
    // The reticle keeps its physical size and position independently of reserved UI space.
    ctx.lineWidth = Math.max(.8, 1.85 * scale);
    ctx.lineCap = "round";
    ctx.shadowColor = "#09080e";
    ctx.shadowBlur = 2.5 * scale;
    ctx.shadowOffsetY = scale;
    // The host supplies the true aim point. Do not recenter or clamp an absent/offscreen one.
    const reticle = laserActive && targeting.aimPixels ? targeting.aimPixels : frame.reticle;
    const { x, y } = reticle;
    if (onScreen(reticle)) {
      // Open the guides while the native designation converges. At full
      // lock the triangle has its own clear space around the aim point.
      const gap = hasLock && finite(targeting.progress) ? 6 * scale * targeting.progress ** 2 : 0;
      const r = 7 * scale + gap, arm = 3.5 * scale;
      if(profile.guides.length){
        const [mx,my]=profile.aperture;
        const spread=scale+gap/9;
        for(const [x0,y0,x1,y1] of profile.guides){
          line([[x+x0*mx*spread,y+y0*my*spread],[x+x1*mx*spread,y+y1*my*spread]],palette.sight,0);
        }
      }else if (optic === "feral") {
        for (const sign of [-1, 1]) {
          line([[x + sign * (r + arm), y - arm], [x + sign * r, y + arm],
            [x + sign * (arm + gap), y]], palette.sight, 0);
        }
      } else if (optic === "scar") {
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          line([[x + sx * r, y + sy * (r - arm)], [x + sx * r, y + sy * r], [x + sx * (r - arm), y + sy * r]], palette.sight, 0);
        }
      } else {
        // Three open prongs leave the exact aim point visible. The moving
        // laser dots and the closed triangle below require native signals.
        line([[x - r, y - arm - gap / 2], [x - arm - gap, y - 1.5 * scale - gap / 2]], palette.sight, 0);
        line([[x + r, y - arm - gap / 2], [x + arm + gap, y - 1.5 * scale - gap / 2]], palette.sight, 0);
        line([[x, y + arm + gap], [x, y + r]], palette.sight, 0);
      }
      if (laserActive && targeting.phase !== "off") {
        // The exact same pose centre drives the cannon. These are three animated
        // designation points around it, not three targets or moving aim directions.
        const strength = frame.laser?.intensity === undefined ? 1 : unit(frame.laser.intensity);
        ctx.globalAlpha = strength;
        ctx.shadowOffsetY = 0;
        ctx.shadowBlur = 3 * scale;
        for (let i = 0; i < targeting.points.length; i++) {
          const point = targeting.points[i];
          if (!finite(point.x) || !finite(point.y)) continue;
          const color = frame.laser?.colors?.[i];
          ctx.fillStyle = typeof color === "string" && /^#[\da-f]{6}$/i.test(color) ? color : "#ff2a1a";
          ctx.shadowColor = ctx.fillStyle;
          const dot = 2.55 * scale;
          ctx.fillRect(point.x - dot / 2, point.y - dot / 2, dot, dot);
        }
        if (hasLock && targeting.phase === "locked" && targeting.progress === 1 && targeting.triangle) {
          ctx.lineWidth = Math.max(.5, scale);
          for (let i = 0; i < 3; i++) {
            const a = targeting.triangle[i], b = targeting.triangle[(i + 1) % 3];
            if (![a.x, a.y, b.x, b.y].every(finite)) continue;
            const color = frame.laser?.colors?.[i];
            const ink = typeof color === "string" && /^#[\da-f]{6}$/i.test(color) ? color : "#ff2a1a";
            ctx.shadowColor = ink;
            line([[a.x, a.y], [b.x, b.y]], ink, 0);
          }
        }
        ctx.globalAlpha = 1;
      }
    }
  } finally {
    ctx.restore();
  }
}
