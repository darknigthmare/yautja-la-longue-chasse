import { getVisionResponse, inferVisionSignature, visionSignatureKey, type VisionRenderMode, type VisionSignature } from "./visionMaterials.ts";
import { spectralCanvasColorV271 } from "./visionPaintV271.ts";

interface VisionContextState {
  target: CanvasRenderingContext2D; proxy: CanvasRenderingContext2D; mode: VisionRenderMode; signature?: VisionSignature;
  colors: Map<string, string>;
}
type GradientMethod = "createLinearGradient" | "createRadialGradient" | "createConicGradient";
interface GradientRecord {
  method: GradientMethod; args: number[]; stops: [number, string][];
  variants: Map<string, CanvasGradient>;
}
const states = new WeakMap<CanvasRenderingContext2D, VisionContextState>();
const gradients = new WeakMap<CanvasGradient, GradientRecord>();
const metadata = new WeakMap<object, VisionSignature>();
const immutableSources = new WeakSet<object>();
const processed = new WeakMap<object, VisionRenderMode>();
const sourceIds = new WeakMap<object, number>();
let nextSourceId = 0;
const cache = new Map<string, { canvas: HTMLCanvasElement; pixels: number }>();
const MAX_CACHE_PIXELS = 8_388_608; // 32 MiB RGBA; all modes/sprites share this budget.
let cachedPixels = 0;
let rasterizations = 0;
let cacheHits = 0;
let culledImages = 0;
let rasterMilliseconds = 0;
const slowRasters: { width: number; height: number; outputWidth: number; outputHeight: number; drawMs: number; readMs: number; mapMs: number; writeMs: number; totalMs: number }[] = [];
const failures = new WeakSet<object>();

export function registerVisionImage(image: CanvasImageSource, signature: VisionSignature): void { metadata.set(image, signature); }
/** Use only for a completed raster that its producer never mutates again. */
export function markVisionImageImmutable(image: CanvasImageSource): void { immutableSources.add(image); }
export function markVisionProcessed(image: CanvasImageSource, mode: VisionRenderMode): void { processed.set(image, mode); }
export function unwrapVisionCanvasContext(context: CanvasRenderingContext2D): CanvasRenderingContext2D { return states.get(context)?.target ?? context; }
export function currentCanvasVision(context: CanvasRenderingContext2D): VisionRenderMode { return states.get(context)?.mode ?? "normal"; }
export function withVisionSignature<T>(context: CanvasRenderingContext2D, signature: VisionSignature, paint: () => T): T {
  const state = states.get(context);
  if (!state) return paint();
  const previous = state.signature; state.signature = signature;
  try { return paint(); } finally { state.signature = previous; }
}
export function visionCanvasStats() { return { entries: cache.size, pixels: cachedPixels, budgetPixels: MAX_CACHE_PIXELS, rasterizations, cacheHits, culledImages, rasterMilliseconds, slowRasters: [...slowRasters] }; }
export function clearVisionCanvasCache(): void { cache.clear(); cachedPixels = 0; rasterizations = 0; cacheHits = 0; culledImages = 0; rasterMilliseconds = 0; slowRasters.length = 0; }

function dimensions(source: CanvasImageSource): [number, number] {
  if ("naturalWidth" in source) return [source.naturalWidth, source.naturalHeight];
  if ("videoWidth" in source) return [source.videoWidth, source.videoHeight];
  if ("displayWidth" in source) return [source.displayWidth, source.displayHeight];
  return [Number(source.width), Number(source.height)];
}
const scratch = new WeakMap<CanvasRenderingContext2D, HTMLCanvasElement>();
function spectralRaster(state: VisionContextState, source: CanvasImageSource, displayScale: number): { image: CanvasImageSource; sx: number; sy: number } {
  if (state.mode === "normal" || processed.get(source) === state.mode || source === state.target.canvas || failures.has(source)) return { image: source, sx: 1, sy: 1 };
  const [width, height] = dimensions(source);
  if (!width || !height || typeof document === "undefined") return { image: source, sx: 1, sy: 1 };
  const signature = state.signature ?? metadata.get(source) ?? inferVisionSignature("src" in source ? String(source.src) : "");
  const blackNeutral = state.target.globalCompositeOperation === "lighter" || state.target.globalCompositeOperation === "screen";
  // Immutable image sources are cached; live facial meshes and other canvases are sampled anew.
  const immutable = immutableSources.has(source) || typeof HTMLImageElement !== "undefined" && source instanceof HTMLImageElement;
  let id = sourceIds.get(source);
  if (id === undefined) { id = ++nextSourceId; sourceIds.set(source, id); }
  // Rasterize at the displayed density, rounded up to a stable power-of-two bucket.
  // A 512 px rig part drawn at 24 px must not trigger a full-size CPU readback every frame.
  const density = Math.min(1, 2 ** Math.ceil(Math.log2(Math.max(1 / 1024, displayScale))));
  const scale = Math.min(density, 1024 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
  const key = `${id}:${state.mode}:${visionSignatureKey(signature)}:${blackNeutral ? "additive" : "paint"}:${w}:${h}`;
  const existing = immutable ? cache.get(key) : undefined;
  if (existing) {
    cache.delete(key); cache.set(key, existing); cacheHits++;
    return { image: existing.canvas, sx: existing.canvas.width / width, sy: existing.canvas.height / height };
  }
  const canvas = immutable ? document.createElement("canvas") : scratch.get(state.target) ?? document.createElement("canvas");
  if (!immutable) scratch.set(state.target, canvas);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { image: source, sx: 1, sy: 1 };
  ctx.clearRect(0, 0, w, h);
  try {
    const started = performance.now();
    ctx.drawImage(source, 0, 0, w, h);
    const drawn = performance.now();
    const image = ctx.getImageData(0, 0, w, h);
    const read = performance.now();
    // A small LUT retains source shading, without interpreting a painted pigment as heat.
    const lut = Array.from({ length: 256 }, (_, value) => getVisionResponse(state.mode, signature, value / 255));
    for (let p = 0; p < image.data.length; p += 4) {
      if (!image.data[p + 3]) continue;
      const luma = (image.data[p] * 54 + image.data[p + 1] * 183 + image.data[p + 2] * 19) >> 8;
      const rgb = lut[luma];
      // Black-backed VFX sheets use lighter/screen instead of transparent alpha.
      // A black atlas pixel must still contribute zero light after conversion.
      const intensity = blackNeutral ? Math.max(image.data[p], image.data[p + 1], image.data[p + 2]) / 255 : 1;
      image.data[p] = Math.round(rgb[0] * intensity); image.data[p + 1] = Math.round(rgb[1] * intensity); image.data[p + 2] = Math.round(rgb[2] * intensity);
    }
    const mapped = performance.now();
    ctx.putImageData(image, 0, 0); rasterizations++;
    const written = performance.now(), totalMs = written - started;
    rasterMilliseconds += totalMs;
    if (totalMs > 20) {
      slowRasters.push({ width, height, outputWidth: w, outputHeight: h, drawMs: drawn-started, readMs: read-drawn, mapMs: mapped-read, writeMs: written-mapped, totalMs });
      slowRasters.sort((a,b) => b.totalMs-a.totalMs); slowRasters.length = Math.min(slowRasters.length, 8);
    }
  } catch {
    // A CORS-tainted optional texture keeps its source art; never break the simulation.
    failures.add(source); return { image: source, sx: 1, sy: 1 };
  }
  if (immutable) {
    const pixels = w * h;
    while (cachedPixels + pixels > MAX_CACHE_PIXELS && cache.size) {
      const oldest = cache.keys().next().value!; cachedPixels -= cache.get(oldest)!.pixels; cache.delete(oldest);
    }
    cache.set(key, { canvas, pixels }); cachedPixels += pixels;
  }
  return { image: canvas, sx: w / width, sy: h / height };
}

function spectralStyle(style: string | CanvasGradient | CanvasPattern, state: VisionContextState) {
  if (state.mode === "normal") return style;
  const blackNeutral = state.target.globalCompositeOperation === "lighter" || state.target.globalCompositeOperation === "screen";
  const signature = state.signature ?? { material: "terrain" as const };
  const scope = `${state.mode}:${visionSignatureKey(signature)}:${blackNeutral ? 1 : 0}`;
  if (typeof style === "string") {
    const key = `${scope}:${style}`, cached = state.colors.get(key);
    if (cached !== undefined) return cached;
    const color = spectralCanvasColorV271(style, state.mode, signature, blackNeutral);
    if (state.colors.size >= 256) state.colors.delete(state.colors.keys().next().value!);
    state.colors.set(key, color); return color;
  }
  const record = gradients.get(style as CanvasGradient);
  if (!record) return style;
  const cached = record.variants.get(scope);
  if (cached) return cached;
  // Gradient coordinates follow the draw transform. Reuse the same geometry;
  // never bake the current transform into the original or its converted copy.
  const create = state.target[record.method] as (...args: number[]) => CanvasGradient;
  const converted = create.apply(state.target, record.args);
  for (const [offset, color] of record.stops) converted.addColorStop(offset,
    spectralCanvasColorV271(color, state.mode, signature, blackNeutral));
  if (record.variants.size >= 8) record.variants.delete(record.variants.keys().next().value!);
  record.variants.set(scope, converted); return converted;
}

/** Record only gradients created through this scene's adapter. Native validation
 * happens first; invalid stops never enter the record. No browser prototype is changed. */
function trackGradient(target: CanvasRenderingContext2D, method: GradientMethod, args: number[]): CanvasGradient {
  const create = target[method] as (...values: number[]) => CanvasGradient;
  const gradient = create.apply(target, args);
  gradients.set(gradient, { method, args, stops: [], variants: new Map() });
  const add = gradient.addColorStop;
  gradient.addColorStop = function (offset: number, color: string) {
    add.call(this, offset, color);
    const record = gradients.get(this);
    if (record) { record.stops.push([offset, color]); record.variants.clear(); }
  };
  return gradient;
}

/** Convert at paint time: a reused style belongs to the currently drawn object's
 * signature, while save/restore, style getters and later normal draws keep the art. */
function withSpectralPaint<T>(state: VisionContextState, kind: "fill" | "stroke" | "image", paint: () => T): T {
  if (state.mode === "normal") return paint();
  const target = state.target, fill = target.fillStyle, stroke = target.strokeStyle, shadow = target.shadowColor;
  try {
    if (kind === "fill") target.fillStyle = spectralStyle(fill, state);
    if (kind === "stroke") target.strokeStyle = spectralStyle(stroke, state);
    if (target.shadowBlur || target.shadowOffsetX || target.shadowOffsetY) target.shadowColor = spectralStyle(shadow, state) as string;
    return paint();
  } finally {
    if (kind === "fill") target.fillStyle = fill;
    if (kind === "stroke") target.strokeStyle = stroke;
    target.shadowColor = shadow;
  }
}

/** Local rendering adapter: never changes the browser's Canvas prototype or saved art. */
export function createVisionCanvasContext(target: CanvasRenderingContext2D, mode: VisionRenderMode): CanvasRenderingContext2D {
  target = unwrapVisionCanvasContext(target);
  const old = states.get(target);
  if (mode === "normal") { if (old) { old.mode = mode; old.signature = undefined; } return target; }
  if (old) { old.mode = mode; old.signature = undefined; return old.proxy; }
  const state = { target, mode, colors: new Map() } as VisionContextState;
  const methods = new Map<PropertyKey, unknown>();
  const proxy = new Proxy(target, {
    get(real, key) {
      if (methods.has(key)) return methods.get(key);
      if (key === "createLinearGradient" || key === "createRadialGradient" || key === "createConicGradient") {
        const method = (...args: number[]) => trackGradient(real, key, args);
        methods.set(key, method); return method;
      }
      if (key === "fill" || key === "fillRect" || key === "fillText" || key === "stroke" || key === "strokeRect" || key === "strokeText") {
        const kind = key.startsWith("fill") ? "fill" : "stroke";
        const method = (...args: unknown[]) => withSpectralPaint(state, kind, () =>
          (Reflect.get(real, key, real) as (...values: unknown[]) => unknown).apply(real, args));
        methods.set(key, method); return method;
      }
      if (key === "drawImage") return (source: CanvasImageSource, ...args: number[]) => {
        const [width, height] = dimensions(source);
        const [x, y, w, h] = args.length === 8 ? args.slice(4) : args.length === 4 ? args : [args[0], args[1], width, height];
        const matrix = real.getTransform();
        const corners = [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([px,py]) =>
          [matrix.a*px+matrix.c*py+matrix.e, matrix.b*px+matrix.d*py+matrix.f]);
        const pad = Math.abs(real.shadowOffsetX) + Math.abs(real.shadowOffsetY) + real.shadowBlur * 2 + 2;
        // World renderers also submit objects in distant rooms. Do not convert unseen art.
        if ((real.globalCompositeOperation === "source-over" || real.globalCompositeOperation === "lighter") &&
            (Math.max(...corners.map(p => p[0])) < -pad || Math.min(...corners.map(p => p[0])) > real.canvas.width + pad ||
            Math.max(...corners.map(p => p[1])) < -pad || Math.min(...corners.map(p => p[1])) > real.canvas.height + pad)) {
          culledImages++; return;
        }
        const sourceWidth = args.length === 8 ? args[2] : width, sourceHeight = args.length === 8 ? args[3] : height;
        const density = Math.max(Math.hypot(matrix.a, matrix.b) * Math.abs(w / sourceWidth),
          Math.hypot(matrix.c, matrix.d) * Math.abs(h / sourceHeight));
        const raster = spectralRaster(state, source, Number.isFinite(density) ? density : 1);
        withSpectralPaint(state, "image", () => {
          if (args.length === 8) {
            real.drawImage(raster.image, args[0] * raster.sx, args[1] * raster.sy, args[2] * raster.sx, args[3] * raster.sy, args[4], args[5], args[6], args[7]);
          } else if (args.length === 4) real.drawImage(raster.image, args[0], args[1], args[2], args[3]);
          else { const [w, h] = dimensions(source); real.drawImage(raster.image, args[0], args[1], w, h); }
        });
      };
      const value = Reflect.get(real, key, real);
      if (typeof value !== "function") return value;
      if (!methods.has(key)) methods.set(key, value.bind(real));
      return methods.get(key);
    },
    set(real, key, value) {
      // Recoloring filters belong before spectral conversion. A source's skin hue
      // must not rotate an already-blue cold signature into a false warm colour.
      if (key === "filter" && state.mode !== "normal") return Reflect.set(real, key, "none", real);
      return Reflect.set(real, key, value, real);
    },
  });
  state.proxy = proxy; states.set(target, state); states.set(proxy, state);
  return proxy;
}
