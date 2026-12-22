import { huntBloodProfileV270, type HuntFluidV270 } from "../systems/huntBloodV270";
import { resolveFpsHandSurfaceV1, type FpsHandSurfaceV1 } from "./fpsHandSurfaceV1";

type Brush = "rain" | "snow" | "dust" | "ash" | "fog" | "wear" | HuntFluidV270;
type Ctx = CanvasRenderingContext2D;
interface Point { x: number; y: number }
interface Arm { grip: Point | null; wrist: Point | null }
type Conditions = NonNullable<ReturnType<typeof resolveFpsHandSurfaceV1>>;
interface Layer { ctx: Ctx; sample: Conditions }
const layers = new WeakMap<Ctx, Ctx>();
const brushes = new Map<Brush, HTMLCanvasElement>();
const brushSize = 384;

/** No DOM work in the dry, healthy case. Reuse one full-resolution transparent
 * buffer per destination. It never contains the terrain, HUD or a previous pose. */
export function beginFpsHandSurfaceV1(target: Ctx, input?: FpsHandSurfaceV1): Layer | null {
  const sample = resolveFpsHandSurfaceV1(input);
  if (!sample || !target.canvas.ownerDocument || !target.canvas.width || !target.canvas.height) return null;
  let ctx = layers.get(target);
  if (!ctx) {
    ctx = target.canvas.ownerDocument.createElement("canvas").getContext("2d") ?? undefined;
    if (!ctx) return null;
    layers.set(target, ctx);
  }
  const { width, height } = target.canvas;
  if (ctx.canvas.width !== width || ctx.canvas.height !== height) {
    ctx.canvas.width = width;
    ctx.canvas.height = height;
  } else ctx.clearRect(0, 0, width, height);
  return { ctx, sample };
}

function dot(ctx: Ctx, color: string, x: number, y: number, a: number, b: number, angle = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, a, b, angle, 0, Math.PI * 2);
  ctx.fill();
}

/** The expensive small marks are rasterised only once per material. A fixed
 * seed lets individual beads and scratches stay on the same skin as it turns. */
function brush(ctx: Ctx, kind: Brush) {
  const cached = brushes.get(kind);
  if (cached) return cached;
  const canvas = ctx.canvas.ownerDocument.createElement("canvas");
  canvas.width = canvas.height = brushSize;
  const c = canvas.getContext("2d");
  if (!c) return null;
  let seed = 937 + kind.charCodeAt(0);
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  c.translate(brushSize / 2, brushSize / 2);
  if (kind === "rain" || kind === "fog") {
    const mist = kind === "fog";
    for (let i = 0; i < (mist ? 800 : 415); i++) {
      const x = (random() - .5) * brushSize, y = (random() - .5) * brushSize;
      const r = .55 + random() ** 3 * (mist ? 1.6 : 3.9);
      const ry = r * (1 + random() ** 3 * .87);
      dot(c, "#0818269c", x + .24 * r, y + .33 * ry, r, ry);
      dot(c, "#8bcbdb54", x, y, r, ry);
      dot(c, "#c8edff91", x + .1 * r, y + .61 * ry, .58 * r, .24 * r, -.23);
      dot(c, "#f1ffffef", x - .33 * r, y - .52 * ry, r * .48, r * .24, -.55);
    }
  } else if (kind === "ash" || kind === "dust" || kind === "snow") {
    const colors = kind === "ash" ? ["#141618bc", "#827f7bee", "#cfc3b999"] :
      kind === "dust" ? ["#4c321697", "#bb874feb", "#f7daa3cc"] : ["#4263859b", "#afcfe5db", "#f1fcffef"];
    for (let i = 0; i < 245; i++) {
      const x = (random() - .5) * brushSize, y = (random() - .5) * brushSize, span = random() * 18;
      for (let j = 0; j < 8; j++) {
        const r = .45 + random() ** 2 * (kind === "snow" ? 3.2 : 2);
        dot(c, colors[j % 3], x + random() * span, y + random() * span * .6, r, r * .67, random() * 3);
      }
    }
  } else if (kind === "wear") {
    for (let i = 0; i < 16; i++) {
      const x = (random() - .5) * 146, y = (random() - .5) * 185;
      const angle = random() * .28 - .43, size = 14 + random() * 85;
      dot(c, "#1c1411a6", x, y + 2, size, 1 + random() * 4, angle);
      dot(c, "#d3b797b3", x, y, size, .6 + random() * 1.5, angle);
    }
  } else {
    const fluid = huntBloodProfileV270(kind);
    // Streaks have a dark meniscus, uneven core and interrupted reflection.
    // Only the hunter's own fluid receives a luminous fringe.
    for (let i = 0; i < 9; i++) {
      const x = (random() - .5) * 132, y = (random() - .5) * 158;
      const angle = random() * .31 + .12, r = 2 + random() ** 2 * 8, h = r * (2 + 5 * random());
      if (fluid.glow) dot(c, fluid.color + "30", x, y, r * 2.2, h + 4, angle);
      dot(c, fluid.dark + "cb", x, y, r, h, angle);
      dot(c, fluid.color + "dc", x - 1, y - 2, r * .68, h * .97, angle);
      for (let j = 0; j < 23; j++) {
        const d = (random() - .5) * 2 * h, width = (.2 + random()) * r;
        const px = x - Math.sin(angle) * d + width * (random() * 2 - 1);
        dot(c, j % 4 ? fluid.color + "bd" : fluid.highlight + "bf", px, y + d, width * .24, width * .65, angle);
      }
    }
    for (let i = 0; i < 138; i++) {
      const x = (random() - .5) * 302, y = (random() - .5) * 314, r = .6 + random() ** 3 * 5;
      dot(c, fluid.dark + "cc", x, y + .34 * r, r * 1.15, r * 1.4);
      dot(c, fluid.color, x, y, r, r * 1.25);
      dot(c, fluid.highlight, x - r * .23, y - r * .37, r * .5, r * .28, -.6);
    }
  }
  const fade = c.createRadialGradient(0, 0, 85, 0, 0, brushSize / 2);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "#0000");
  c.globalCompositeOperation = "destination-in";
  c.fillStyle = fade;
  c.fillRect(-brushSize / 2, -brushSize / 2, brushSize, brushSize);
  brushes.set(kind, canvas);
  return canvas;
}

const tint = {
  clear: "#00000000", rain: "#102e4554", fog: "#d0e0e54a", snow: "#c5e1f447", ash: "#3d393864", dust: "#ba884657",
};

function stamp(ctx: Ctx, kind: Brush, x: number, y: number, span: number, alpha: number) {
  const image = brush(ctx, kind);
  if (!image) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(image, x - span / 2, y - span / 2, span, span);
}

function coatArm({ ctx, sample }: Layer, { grip, wrist }: Arm, sign: number, seconds: number) {
  if (!grip || !wrist) return;
  const dx = wrist.x - grip.x, dy = wrist.y - grip.y;
  const reach = Math.hypot(dx, dy), viewport = Math.min(ctx.canvas.width, ctx.canvas.height);
  const size = Math.min(viewport * .26, Math.max(viewport * .095, reach));
  if (!Number.isFinite(size) || size <= 0) return;
  ctx.save();
  ctx.translate(grip.x, grip.y);
  ctx.rotate(Math.atan2(-dx, dy));
  ctx.scale(sign * size, size);
  const joint = reach / size;
  const { weather, intensity, injury, bleed, contact } = sample;
  if (weather !== "clear" && intensity > 0) {
    stamp(ctx, weather, .12 * sign, .12, 4.1, intensity * .95);
    stamp(ctx, weather, -.16, joint + 1.17, 3.9, intensity);
    if (weather === "rain" && !sample.still) {
      // A few travelling highlights. Everything else is bonded to the pose.
      for (let i = 0; i < 4; i++) {
        const t = (seconds * .46 + .27 * i + .18 * sign + 1) % 1;
        const x = (i - 1.5) * .26 + .04 * Math.sin(t * 7), y = t * 2.1 - .25;
        ctx.globalAlpha = intensity * Math.sin(t * Math.PI);
        dot(ctx, "#163149a1", x, y, .026, .085);
        dot(ctx, "#dfffffdb", x - .006, y - .02, .014, .03);
      }
    }
  }
  if (injury > 0) stamp(ctx, "wear", .04, joint + .14, 1.65, Math.sqrt(injury));
  if (bleed > 0) stamp(ctx, "yautja", sign > 0 ? .08 : -.24, joint + (sign > 0 ? .2 : .52),
    1.05 + .9 * bleed, bleed * (sign > 0 ? 1 : .68));
  if (contact) stamp(ctx, contact.fluid, .14 * sign, sign > 0 ? -.07 : .16, 1.88,
    contact.strength * (sign > 0 ? 1 : .75));
  ctx.restore();
}

/** Source-atop on the isolated foreground preserves the alpha of the base
 * pose, including transparent gaps, antialiasing and partial camouflage. */
export function finishFpsHandSurfaceV1(target: Ctx, layer: Layer, left: Arm, right: Arm, seconds: number) {
  const { ctx, sample } = layer;
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  if (sample.intensity) {
    ctx.fillStyle = tint[sample.weather];
    ctx.globalAlpha = sample.intensity;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  const time = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  coatArm(layer, left, -1, time);
  coatArm(layer, right, 1, time);
  ctx.restore();
  target.save();
  target.setTransform(1, 0, 0, 1, 0, 0);
  target.globalAlpha = 1;
  target.globalCompositeOperation = "source-over";
  target.drawImage(ctx.canvas, 0, 0);
  target.restore();
}
