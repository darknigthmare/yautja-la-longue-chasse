import { createVisionCanvasContext, markVisionImageImmutable, registerVisionImage, withVisionSignature } from "../../app/game/visionCanvas";
import { type VisionMode } from "../../app/game/visionMaterials";

const modes: VisionMode[] = ["normal", "thermal", "electro", "predtech"];
type Check = { name: string; status: "PASS"; evidence?: unknown };
const checks: Check[] = [];
const ensure = (condition: unknown, detail: string) => { if (!condition) throw new Error(detail); };
const equal = (a: ArrayLike<number>, b: ArrayLike<number>, tolerance = 0) => a.length === b.length && Array.from(a).every((value, i) => Math.abs(value - b[i]) <= tolerance);
function surface(width = 160, height = 80) {
  const canvas = document.createElement("canvas"); canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  return { canvas, context };
}
const bytes = (context: CanvasRenderingContext2D) => context.getImageData(0, 0, context.canvas.width, context.canvas.height).data;
const pixel = (context: CanvasRenderingContext2D, x: number, y: number) => Array.from(context.getImageData(x, y, 1, 1).data);
const alpha = (data: Uint8ClampedArray) => data.filter((_, index) => index % 4 === 3);
function card(canvas: HTMLCanvasElement, label: string) {
  const figure = document.createElement("figure"), caption = document.createElement("figcaption");
  caption.textContent = label; figure.append(canvas, caption); document.querySelector("#sheets")!.append(figure);
}
function makeBlackSheet() {
  const s = surface(64, 64); s.context.fillStyle = "#000"; s.context.fillRect(0, 0, 64, 64);
  s.context.fillStyle = "#fff"; s.context.fillRect(24, 24, 16, 16);
  s.context.fillStyle = "#888"; s.context.fillRect(40, 24, 8, 16);
  markVisionImageImmutable(s.canvas); registerVisionImage(s.canvas, { material: "plasma" }); return s;
}

function run() {
  const syntax = ["#fff", "#fff8", "rgb(255 255 255 / 50%)", "rgba(255,255,255,.25)", "hsl(0 0% 100% / 50%)"];
  const primitive = [];
  for (const mode of modes) {
    const s = surface(200, 80), ctx = createVisionCanvasContext(s.context, mode);
    withVisionSignature(ctx, { material: "vegetation" }, () => syntax.forEach((value, i) => {
      ctx.fillStyle = value; ctx.fillRect(i * 40, 0, 40, 80);
    }));
    const samples = syntax.map((_, i) => pixel(s.context, i * 40 + 20, 40));
    if (mode === "thermal") ensure(samples.every(([r,g,b]) => b > r * 2 && b > g), "Every CSS form must keep white vegetation cold/blue");
    samples.forEach((p, i) => ensure(Math.abs(p[3] - [255, 136, 128, 64, 128][i]) <= 1, `${mode}/${syntax[i]} alpha`));
    primitive.push({ mode, samples }); card(s.canvas, `${mode} · mêmes cinq couleurs CSS et alpha`);
  }
  checks.push({ name: "css-colours-alpha-four-spectra", status: "PASS", evidence: primitive });

  const scoped = surface(), ctx = createVisionCanvasContext(scoped.context, "thermal");
  ctx.fillStyle = "#fff"; const original = ctx.fillStyle;
  withVisionSignature(ctx, { material: "vegetation" }, () => ctx.fillRect(0, 0, 40, 80));
  withVisionSignature(ctx, { material: "human" }, () => ctx.fillRect(40, 0, 40, 80));
  ctx.save(); ctx.fillStyle = "#f00";
  withVisionSignature(ctx, { material: "metal" }, () => ctx.fillRect(80, 0, 40, 80));
  ctx.restore(); ensure(ctx.fillStyle === original, "save/restore retains original source style");
  const normal = createVisionCanvasContext(ctx, "normal"); normal.fillRect(120, 0, 40, 80);
  const cold = pixel(scoped.context, 20, 40), warm = pixel(scoped.context, 60, 40), natural = pixel(scoped.context, 140, 40);
  ensure(cold[2] > cold[0] * 2 && warm[0] > warm[2] * 3 && equal(natural, [255,255,255,255]), "Reused style follows current signature and normal restoration");
  checks.push({ name: "reused-style-signature-save-restore", status: "PASS", evidence: { cold, warm, natural } }); card(scoped.canvas, "Réutilisation : arbre, vivant, métal, retour naturel");

  const gradientEvidence = [];
  for (const kind of ["linear", "radial", "conic"] as const) {
    const s = surface(), mapped = createVisionCanvasContext(s.context, "thermal");
    const g = kind === "linear" ? mapped.createLinearGradient(0, 0, 100, 0)
      : kind === "radial" ? mapped.createRadialGradient(40, 40, 1, 40, 40, 44)
        : mapped.createConicGradient(.2, 45, 40);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.4, "#fff8"); g.addColorStop(1, "transparent");
    const paint = (target: CanvasRenderingContext2D) => {
      target.fillStyle = g; target.setTransform(1.05, .13, -.15, .95, 18, 3); target.fillRect(0, 0, 100, 70);
    };
    withVisionSignature(mapped, { material: "vegetation" }, () => paint(mapped));
    const thermal = bytes(s.context), expected = surface(); paint(expected.context);
    ensure(equal(alpha(thermal), alpha(bytes(expected.context)), 1), `${kind}: transform and original alpha coverage`);
    let visible = 0, wronglyWarm = 0;
    for (let i=0;i<thermal.length;i+=4) if (thermal[i+3] > 24) { visible++; if (thermal[i] > thermal[i+2]) wronglyWarm++; }
    ensure(visible > 200 && wronglyWarm === 0, `${kind}: gradient must use the cold signature`);
    const restored = surface(); restored.context.fillStyle = g; restored.context.setTransform(1.05, .13, -.15, .95, 18, 3); restored.context.fillRect(0, 0, 100, 70);
    ensure(equal(bytes(expected.context), bytes(restored.context)), `${kind}: source gradient remains native and unchanged`);
    gradientEvidence.push({ kind, visible, wronglyWarm }); card(s.canvas, `${kind} · transformation et transparence conservées`);
  }
  checks.push({ name: "native-gradient-geometry-alpha-and-source", status: "PASS", evidence: gradientEvidence });

  const mutation = surface(), mutationContext = createVisionCanvasContext(mutation.context, "thermal");
  const g = mutationContext.createLinearGradient(0, 0, 160, 0);
  g.addColorStop(0, "#000"); g.addColorStop(1, "#000"); mutationContext.fillStyle = g;
  mutationContext.fillRect(0, 0, 160, 80); const before = pixel(mutation.context, 80, 40);
  g.addColorStop(.5, "#fff"); mutationContext.fillRect(0, 0, 160, 80); const after = pixel(mutation.context, 80, 40);
  ensure(!equal(before, after), "A reused gradient reflects later valid stop additions");
  const stable = bytes(mutation.context); let rejected = false;
  try { g.addColorStop(2, "white"); } catch { rejected = true; }
  ensure(rejected, "Native gradient rejects out-of-range stop"); mutationContext.fillRect(0,0,160,80);
  ensure(equal(stable, bytes(mutation.context)), "Rejected stop cannot alter converted gradient");
  checks.push({ name: "gradient-stop-update-and-native-rejection", status: "PASS", evidence: { before, after } });

  const sheet = makeBlackSheet(), sourceBefore = bytes(sheet.context), additiveEvidence = [];
  for (const mode of ["thermal", "electro", "predtech"] as const) for (const blend of ["lighter", "screen"] as const) {
    const s = surface(160, 80), active = createVisionCanvasContext(s.context, mode);
    s.context.fillStyle = "#19302a"; s.context.fillRect(0, 0, 160, 80);
    const untouched = pixel(s.context, 1, 1);
    active.globalCompositeOperation = blend; active.drawImage(sheet.canvas, 0, 0, 64, 64);
    ensure(equal(pixel(s.context, 2, 2), untouched), `${mode}/${blend}: black atlas exterior contributes no rectangle`);
    ensure(!equal(pixel(s.context, 30, 30), untouched), `${mode}/${blend}: actual light still contributes`);
    // Same cached source with source-over must not inherit the additive raster.
    active.globalCompositeOperation = "source-over"; active.drawImage(sheet.canvas, 80, 0, 64, 64);
    ensure(!equal(pixel(s.context, 82, 2), [0,0,0,255]), `${mode}: opaque black pigment still carries object signature`);
    additiveEvidence.push({ mode, blend, exterior: pixel(s.context,2,2), core: pixel(s.context,30,30), opaque:pixel(s.context,82,2) });
    card(s.canvas, `${mode}/${blend} · VFX additif à gauche, matière opaque à droite`);
  }
  ensure(equal(sourceBefore, bytes(sheet.context)), "Original atlas pixels unchanged");
  checks.push({ name: "additive-atlas-neutral-black-and-cache-isolation", status: "PASS", evidence: additiveEvidence });

  const shadow = surface(), shadows = createVisionCanvasContext(shadow.context, "thermal");
  shadows.fillStyle = "#fff"; shadows.shadowColor = "rgba(255,255,255,.5)"; shadows.shadowBlur = 0; shadows.shadowOffsetX = 25;
  const originalShadow = shadows.shadowColor;
  withVisionSignature(shadows, { material: "vegetation" }, () => shadows.fillRect(10,20,10,20));
  const shade = pixel(shadow.context, 40,30);
  ensure(shade[2] > shade[0] * 2 && Math.abs(shade[3]-128)<=1, "Shadow RGB conversion retains half alpha");
  ensure(shadows.shadowColor === originalShadow, "Source shadow style restored");
  checks.push({ name: "shadow-spectrum-alpha-and-restoration", status: "PASS", evidence: shade });
  return { checks };
}

declare global { interface Window { visionPaintV271?: { ready: boolean; checks?: Check[]; error?: string } } }
try { window.visionPaintV271 = { ready: true, ...run() }; }
catch (error) { window.visionPaintV271 = { ready: true, checks, error: String(error instanceof Error ? error.stack : error) }; }
