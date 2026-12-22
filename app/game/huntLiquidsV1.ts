/** Liquids of the side view hunts (story LIQUIDES-D): water, lava, acid and mud drawn in section, in world pixels.
 * Drawing only: the strips and rectangles that hurt, slow or carry stay where the simulation has them. Every detail is
 * anchored to its place in the world, so nothing slides or flickers when the camera moves or the strip is cut to the screen. */
export type HuntLiquidKindV1 = "water" | "lava" | "acid" | "mud";
export interface HuntLiquidRectV1 { x: number; /** Surface at rest. */ y: number; width: number; depth: number }
export interface HuntLiquidOptionsV1 {
  time: number; alpha?: number;
  /** World x of the drawing origin, when the context was moved to the rectangle. */
  originX?: number;
  /** Only this part of the strip is on screen. */
  view?: { left: number; right: number };
  /** Foam against both banks. */
  banks?: boolean;
  /** Both ends round down over this many pixels, by `drop` pixels: a pool lying on the ground, not a box. */
  taper?: { width: number; drop: number };
  /** The foot of the body melts into the ground. */
  fade?: boolean;
}

interface Look { stops: readonly (readonly [number, string])[]; line: string; shade: string; glint: string; swell: number; pace: number }
export const HUNT_LIQUID_LOOKS_V1: Readonly<Record<HuntLiquidKindV1, Look>> = {
  water: { stops: [[0, "#6fc3cf"], [0.12, "#3b93a6"], [0.5, "#175567"], [1, "#071f2a"]], line: "#e4fbff", shade: "#0b3b49", glint: "#ffffff", swell: 2.3, pace: 1 },
  lava: { stops: [[0, "#ffd873"], [0.1, "#ff8a26"], [0.38, "#d93a0c"], [1, "#4a0d06"]], line: "#fff0a8", shade: "#7d1c08", glint: "#fff6cf", swell: 1.5, pace: 0.28 },
  acid: { stops: [[0, "#ecff8e"], [0.14, "#b4e23c"], [0.5, "#5e8f1f"], [1, "#1c3310"]], line: "#f8ffcf", shade: "#3d6416", glint: "#ffffff", swell: 1.7, pace: 0.7 },
  mud: { stops: [[0, "#9a774d"], [0.16, "#6b4c2c"], [0.6, "#40291a"], [1, "#1f130c"]], line: "#d2b184", shade: "#2f1d11", glint: "#f3e3c4", swell: 0.7, pace: 0.2 },
};
const TURN = Math.PI * 2;
const unit = (value: number) => value - Math.floor(value);
/** Stable number between 0 and 1 for a cell of the world. */
const dice = (cell: number, salt: number) => unit(Math.sin(cell * 127.1 + salt * 311.7) * 43758.5453);

/** Height of the surface above or below its rest at a world x: waves of several lengths, so that no crest repeats. */
export function huntLiquidCrestV1(kind: HuntLiquidKindV1, worldX: number, time: number): number {
  const { swell, pace } = HUNT_LIQUID_LOOKS_V1[kind], t = time * pace;
  return swell * (0.52 * Math.sin(worldX * 0.031 + t * 1.7) + 0.3 * Math.sin(worldX * 0.073 - t * 2.6) + 0.18 * Math.sin(worldX * 0.17 + t * 4.1));
}

function traceSurface(ctx: CanvasRenderingContext2D, kind: HuntLiquidKindV1, left: number, right: number, y: number, origin: number, time: number, first: boolean, sag: (x: number) => number): void {
  const from = Math.floor((left + origin) / 7) * 7 - origin;
  for (let x = from; ; x += 7) {
    const at = Math.max(left, Math.min(right, x)), height = y + huntLiquidCrestV1(kind, at + origin, time) + sag(at);
    if (first) { ctx.moveTo(at, height); first = false; } else ctx.lineTo(at, height);
    if (x >= right) return;
  }
}

/** Cells of `size` pixels fixed to the world, between two places of the drawing. */
function eachCell(left: number, right: number, origin: number, size: number, draw: (x: number, cell: number) => void): void {
  for (let cell = Math.floor((left + origin) / size); cell * size - origin <= right; cell++) draw(cell * size - origin, cell);
}

function waterDepths(ctx: CanvasRenderingContext2D, left: number, right: number, y: number, depth: number, origin: number, time: number, alpha: number): void {
  // Slanted light, then the web it draws further down.
  const light = ctx.createLinearGradient(0, y, 0, y + depth); light.addColorStop(0, "rgba(201,246,255,0.9)"); light.addColorStop(1, "rgba(201,246,255,0)");
  ctx.fillStyle = light;
  if (depth > 18) eachCell(left - 40, right + 40, origin, 74, (x, cell) => {
    const sway = Math.sin(time * 0.5 + cell * 1.9) * 7, wide = 9 + dice(cell, 1) * 15;
    ctx.globalAlpha = alpha * (0.05 + 0.03 * Math.sin(time * 0.8 + cell * 2.3));
    // Three nested bands: a soft edge without a filter.
    for (const edge of [0, 0.2, 0.36]) {
      ctx.beginPath(); ctx.moveTo(x + sway + wide * edge, y); ctx.lineTo(x + sway + wide * (1 - edge), y); ctx.lineTo(x + sway + wide * (1.9 - edge * 1.6) - 28, y + depth); ctx.lineTo(x + sway + wide * edge * 1.6 - 34, y + depth); ctx.fill();
    }
  });
  ctx.strokeStyle = "#b9f3f5"; ctx.lineWidth = 1.1;
  for (let row = 0; row < Math.min(3, Math.floor(depth / 13)); row++) {
    const level = y + 9 + row * 11;
    ctx.globalAlpha = alpha * (0.3 - row * 0.08); ctx.beginPath();
    eachCell(left, right, origin, 38, (x, cell) => {
      const place = x + dice(cell, 3 + row) * 20 + Math.sin(time * 0.7 + cell + row) * 5, long = 9 + dice(cell, 7 + row) * 16, bend = Math.sin(time * 1.3 + cell * 1.7) * 2.4;
      ctx.moveTo(place, level + bend); ctx.quadraticCurveTo(place + long / 2, level - bend - 2, place + long, level + bend * 0.4);
    });
    ctx.stroke();
  }
}

function lavaCrust(ctx: CanvasRenderingContext2D, left: number, right: number, y: number, depth: number, origin: number, time: number, alpha: number): void {
  // Cooled plates carried by the flow; the bright metal shows between them.
  const drift = time * 3.2, thick = Math.min(9, depth * 0.3);
  ctx.fillStyle = "#2a100c"; ctx.globalAlpha = alpha * 0.92; ctx.beginPath();
  eachCell(left - 60, right, origin - drift, 46, (x, cell) => {
    const from = Math.max(left, x + dice(cell, 1) * 10), to = Math.min(right, x + 24 + dice(cell, 2) * 20), up = huntLiquidCrestV1("lava", from + origin, time);
    if (to - from < 5) return;
    const low = thick * (0.5 + dice(cell, 3) * 0.5);
    ctx.moveTo(from, y + up + 1.5); ctx.lineTo((from + to) / 2, y + up - 0.6); ctx.lineTo(to, y + up + 1.2); ctx.lineTo(to - 5, y + up + low); ctx.lineTo(from + 7, y + up + low * 0.8); ctx.closePath();
  });
  ctx.fill();
  ctx.strokeStyle = "#ff9a3a"; ctx.lineWidth = 1.3; ctx.globalAlpha = alpha * 0.55; ctx.beginPath();
  if (depth > 16) eachCell(left, right, origin - drift * 0.6, 58, (x, cell) => {
    const at = x + dice(cell, 5) * 24, low = y + thick + 4 + dice(cell, 6) * (depth - thick - 8);
    if (at < left || at + 28 > right) return;
    ctx.moveTo(at, low); ctx.lineTo(at + 9, low + 3); ctx.lineTo(at + 15, low - 1); ctx.lineTo(at + 27, low + 2);
  });
  ctx.stroke();
}

/** Bubbles that rise, swell at the surface and break; in lava and acid they throw a drop. */
function bubbles(ctx: CanvasRenderingContext2D, kind: HuntLiquidKindV1, left: number, right: number, y: number, depth: number, origin: number, time: number, alpha: number): void {
  const look = HUNT_LIQUID_LOOKS_V1[kind], size = { water: 96, lava: 68, acid: 24, mud: 84 }[kind], pace = { water: 0.3, lava: 0.42, acid: 0.85, mud: 0.24 }[kind];
  ctx.strokeStyle = look.line; ctx.lineWidth = 1;
  eachCell(left, right, origin, size, (x, cell) => {
    const at = x + 8 + dice(cell, 11) * (size - 14), age = unit(time * pace * (0.8 + dice(cell, 12) * 0.5) + dice(cell, 13)), radius = (kind === "lava" || kind === "mud" ? 3.6 : 1.5) + dice(cell, 14) * 2;
    if (at - radius < left || at + radius > right) return;
    const top = y + huntLiquidCrestV1(kind, at + origin, time);
    if (age < 0.68) {
      if (kind === "lava" || kind === "mud") return;
      const rise = age / 0.68; ctx.globalAlpha = alpha * 0.5 * rise;
      ctx.beginPath(); ctx.arc(at + Math.sin(time * 3 + cell) * 1.6, y + depth * (1 - rise) * 0.8 + 3, radius * (0.5 + rise * 0.4), 0, TURN); ctx.stroke();
    } else if (age < 0.9) {
      const swell = (age - 0.68) / 0.22;
      ctx.globalAlpha = alpha * 0.85; ctx.fillStyle = kind === "lava" ? "#ffb03d" : kind === "mud" ? "#7b5834" : look.line;
      ctx.beginPath(); ctx.ellipse(at, top + 1, radius * (0.5 + swell * 0.7), radius * (0.3 + swell * 0.7), 0, Math.PI, TURN); ctx.fill();
      ctx.beginPath(); ctx.arc(at, top + 1, radius * (0.4 + swell * 0.5), Math.PI * 1.15, Math.PI * 1.6); ctx.stroke();
    } else {
      const burst = (age - 0.9) / 0.1; ctx.globalAlpha = alpha * (1 - burst) * 0.9;
      ctx.beginPath(); ctx.ellipse(at, top + 1, radius * (1.2 + burst * 1.4), 1 + burst, 0, 0, TURN); ctx.stroke();
      if (kind === "lava" || kind === "acid") { ctx.fillStyle = look.glint; ctx.beginPath(); ctx.arc(at + (dice(cell, 15) - 0.5) * 12 * burst, top - Math.sin(burst * Math.PI) * 9 - 1, 1.2, 0, TURN); ctx.fill(); }
    }
  });
}

/** Paints one body of liquid seen in section. */
export function drawHuntLiquidV1(ctx: CanvasRenderingContext2D, kind: HuntLiquidKindV1, rect: HuntLiquidRectV1, options: HuntLiquidOptionsV1): void {
  const { y, depth } = rect, { time, alpha = 0.85, originX: origin = 0, view } = options, look = HUNT_LIQUID_LOOKS_V1[kind];
  const left = Math.max(rect.x, view ? view.left - 40 : -Infinity), right = Math.min(rect.x + rect.width, view ? view.right + 40 : Infinity);
  if (!(right > left) || !(depth > 0)) return;
  const round = options.taper, end = rect.x + rect.width;
  const sag = (x: number) => round ? round.drop * (1 - Math.sqrt(Math.max(0, Math.min(1, Math.min(x - rect.x, end - x) / round.width)))) : 0;
  // Details keep to the flat part of a rounded pool.
  const inner = round ? Math.max(left, rect.x + round.width) : left, outer = round ? Math.min(right, end - round.width) : right;
  ctx.save();
  const body = ctx.createLinearGradient(0, y - 3, 0, y + depth);
  for (const [at, color] of look.stops) body.addColorStop(options.fade ? at * 0.72 : at, color);
  if (options.fade) body.addColorStop(1, look.stops[look.stops.length - 1][1] + "00");
  if (!round && (kind === "lava" || kind === "acid")) {
    // The light it sheds on the air just above.
    const halo = ctx.createLinearGradient(0, y - 34, 0, y + 2); halo.addColorStop(0, "rgba(0,0,0,0)"); halo.addColorStop(1, kind === "lava" ? "#ff6a1c" : "#a9dd3a");
    ctx.globalAlpha = alpha * (0.26 + 0.05 * Math.sin(time * 1.3)); ctx.fillStyle = halo; ctx.fillRect(left, y - 34, right - left, 36);
  }
  // A second swell behind the first gives the surface its thickness.
  if (outer > inner) {
    ctx.globalAlpha = alpha * 0.55; ctx.fillStyle = look.shade; ctx.beginPath();
    traceSurface(ctx, kind, inner, outer, y - look.swell * 1.3, origin + 173, time * 0.8, true, sag); ctx.lineTo(outer, y + 5); ctx.lineTo(inner, y + 5); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = alpha; ctx.fillStyle = body; ctx.beginPath();
  traceSurface(ctx, kind, left, right, y, origin, time, true, sag); ctx.lineTo(right, y + depth); ctx.lineTo(left, y + depth); ctx.closePath(); ctx.fill();
  if (kind === "water") { ctx.save(); ctx.clip(); waterDepths(ctx, inner, outer, y, depth, origin, time, alpha); ctx.restore(); }
  if (kind === "lava") lavaCrust(ctx, inner, outer, y, depth, origin, time, alpha);
  bubbles(ctx, kind, inner, outer, y, depth, origin, time, alpha);
  // Edge of the surface: a bright rim with its shadow under it, and short glints that come and go on the crests.
  if (kind !== "lava") {
    ctx.strokeStyle = look.shade; ctx.lineWidth = 2.4; ctx.globalAlpha = alpha * 0.45; ctx.beginPath(); traceSurface(ctx, kind, left, right, y + 3, origin, time, true, sag); ctx.stroke();
    ctx.strokeStyle = look.line; ctx.lineWidth = 1.5; ctx.globalAlpha = Math.min(1, alpha * (kind === "mud" ? 0.5 : 0.85)); ctx.beginPath(); traceSurface(ctx, kind, left, right, y, origin, time, true, sag); ctx.stroke();
  }
  ctx.fillStyle = look.glint;
  eachCell(inner, outer, origin, 31, (x, cell) => {
    const shine = Math.sin(time * (1.1 + dice(cell, 21)) + cell * 2.7), at = x + dice(cell, 22) * 16, long = 5 + dice(cell, 23) * 11;
    if (shine < 0.35 || at < inner || at + long > outer) return;
    ctx.globalAlpha = alpha * (shine - 0.35) * (kind === "mud" ? 0.5 : 1.1);
    ctx.beginPath(); ctx.ellipse(at + long / 2, y + huntLiquidCrestV1(kind, at + long / 2 + origin, time) + 1.6, long / 2, 0.9, 0, 0, TURN); ctx.fill();
  });
  if (kind === "acid") {
    // Froth: small round bubbles crowded on the surface.
    ctx.fillStyle = "#f4ffd2"; ctx.globalAlpha = alpha * 0.6; ctx.beginPath();
    eachCell(inner, outer, origin, 13, (x, cell) => {
      if (dice(Math.floor(cell / 5), 31) < 0.45) return;
      const at = x + dice(cell, 32) * 8, radius = 1 + dice(cell, 33) * 1.8; if (at - radius < left || at + radius > right) return;
      const top = y + huntLiquidCrestV1(kind, at + origin, time); ctx.moveTo(at + radius, top); ctx.arc(at, top, radius, 0, TURN);
    });
    ctx.fill();
  }
  if (options.banks) {
    ctx.fillStyle = kind === "water" ? "#f1feff" : look.line;
    for (const side of [0, 1]) {
      const bank = side ? rect.x + rect.width : rect.x; if (bank < left - 1 || bank > right + 1) continue;
      ctx.globalAlpha = alpha * 0.8; ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const at = bank + (side ? -1 : 1) * (2 + i * 4.2 + Math.sin(time * 1.6 + i) * 1.4), radius = 4.4 - i * 0.5;
        const top = y + huntLiquidCrestV1(kind, at + origin, time) + 0.6; ctx.moveTo(at + radius, top); ctx.ellipse(at, top, radius, radius * 0.62, 0, 0, TURN);
      }
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Crest of a surge that rushes across its rectangle: deep body, curled lip, foam and thrown drops. `lift` is its height as a share. */
export function drawHuntSurgeV1(ctx: CanvasRenderingContext2D, box: { width: number; height: number; front: number; lift: number; originX: number }, active: boolean, time: number, colors: { line: string; tint: string }): void {
  const { width, height, front, lift, originX } = box; if (front <= 4) return;
  const top = (x: number, late: number) => height * (1 - lift * (0.8 + 0.13 * Math.sin(x * 0.045 - time * 5.2 + late) + 0.06 * Math.sin(x * 0.11 + time * 3.7 + late * 2)));
  const trace = (late: number, drop: number) => { ctx.beginPath(); for (let i = 0; i <= 40; i++) { const x = front * i / 40, y = top(x + originX, late) + drop; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } };
  const body = ctx.createLinearGradient(0, height * (1 - lift), 0, height); body.addColorStop(0, colors.line); body.addColorStop(0.22, colors.tint); body.addColorStop(1, "#04161e");
  for (const layer of [0, 1]) {
    trace(layer ? 0 : 2.1, layer ? 0 : -height * lift * 0.12); ctx.lineTo(front, height); ctx.lineTo(0, height); ctx.closePath();
    ctx.globalAlpha = (active ? 0.72 : 0.25) * (layer ? 1 : 0.5); ctx.fillStyle = layer ? body : colors.tint; ctx.fill();
  }
  // Streaks that follow the current inside the wave.
  ctx.strokeStyle = colors.line; ctx.lineWidth = 1.3; ctx.globalAlpha = active ? 0.4 : 0.18; ctx.beginPath();
  for (let i = 0; i < 14; i++) {
    const x = front * unit(i * 0.618 + time * 0.22), y = height - height * lift * (0.12 + 0.55 * dice(i, 1)), long = Math.min(front - x, 18 + dice(i, 2) * 34);
    if (long > 6) { ctx.moveTo(x, y); ctx.quadraticCurveTo(x + long / 2, y - 4 - 3 * Math.sin(time * 3 + i), x + long, y); }
  }
  ctx.stroke();
  trace(0, 0); ctx.globalAlpha = active ? 0.9 : 0.5; ctx.lineWidth = active ? 3 : 1.6; ctx.stroke();
  if (!active) return;
  ctx.fillStyle = "#f3feff";
  for (let i = 0; i < Math.min(90, Math.ceil(width / 5)); i++) {
    const x = front * unit(i * 0.618 + time * 0.05), radius = 0.7 + dice(i, 4) ** 2 * 2.2;
    ctx.globalAlpha = 0.25 + 0.5 * dice(i, 5); ctx.beginPath(); ctx.ellipse(x, top(x + originX, 0) + dice(i, 6) * 6, radius * 1.4, radius * 0.8, 0, 0, TURN); ctx.fill();
  }
  for (let i = 0; i < 16; i++) {
    const age = unit(time * 1.1 + i * 0.618), x = front * dice(i, 8) + age * 22; if (x > front) continue;
    ctx.globalAlpha = (1 - age) * 0.8; ctx.beginPath(); ctx.arc(x, top(x + originX, 0) - Math.sin(age * Math.PI) * height * 0.16, 1.1 + dice(i, 9) * 1.3, 0, TURN); ctx.fill();
  }
}
