#!/usr/bin/env node
// Generates app/game/data/mainMenuSceneV1.json, the compact runtime view of
// art-source/main-menu-backgrounds-v1/manifest.v1.json used by
// app/game/systems/mainMenuSceneV1.ts.
//
// Read from the manifest only: id, place.resumeLocation, place.detail, place.when,
// variant, layers[] (box/depth/animation and the runtime fields below), and the file,
// animation defaults, grid/cell/size/pivot of the sharedLibrary entry a layer `ref`s. Prompts and generation fields are dropped.
// One field comes from the filesystem: `d: 1` marks a layer whose bitmap exists in
// public/ (and `n: 1` its `.night.webp` variant), so the menu never requests art that
// has not been delivered. Rerun after delivering art.
//
// With --manifest art-source/main-menu-backgrounds-v1/manifest.v2.json (plate-first GPT Image plan) the boxes and
// files come from v2: role layers l0-l3 are full frame (box [0,0,100,100]) and use their day file; `n: 1` when the
// night file is the `.night.webp` sibling, `ns` (night url) when the night art lives elsewhere (pair backgrounds);
// actor layers carry their sheet, `path` (fromX/toX/s/loop/pause/dir) and `vis` (day|night) when restricted.
//
// Every animation type is mapped (see `animation()`): static, drift (+rotateDeg sway), sheet (+offsetFrames,
// drift.pxPerS), scroll (tile size/tileable/angle/sway/pulse), pulse (irregular/sequential/rotate/scale),
// emitter (particle atlas cells, syncTo burst timing), event (everyS, sheet, drift, fade, translateY, grid,
// randomCell, flash, syncTo) and shader (effect). Layer runtime fields: tint, tints, opacity, runtime night
// brightness (`nb`) and day opacity (`dop`), mirror, scale, pivot, instances (`inst` rectangles), overlay
// (`ov`, when its tile is delivered) and the cloak shader (`fx`). Shared-ref defaults are merged under the
// layer's own animation when both are of the same type.
//
// Usage: node scripts/generate-main-menu-scene-v1.mjs [--check] [--manifest <path>] [--out <path>]
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const argValue = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
const manifestRel = argValue("--manifest") ?? "art-source/main-menu-backgrounds-v1/manifest.v1.json";
const manifestPath = path.resolve(root, manifestRel);
const outPath = path.resolve(root, argValue("--out") ?? "app/game/data/mainMenuSceneV1.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const isV2 = manifest.version === 2;
const shared = new Map((manifest.sharedLibrary ?? []).map(entry => [entry.id, entry]));
const KEY = /^[a-z0-9]+(?:[-:][a-z0-9]+)*$/;

const publicUrl = file => typeof file === "string" && file.startsWith("public/") ? file.slice("public".length) : null;
const exists = url => url !== null && fs.existsSync(path.join(root, "public", url));
const nightUrl = url => url.replace(/(\.sheet)?\.webp$/, (_m, sheet) => `${sheet ?? ""}.night.webp`);

/** "rooms:01-03" -> ["room:01","room:02","room:03"]; "a / b" -> ["a","b"]; lowercased. */
function detailAliases(detail) {
  if (detail === null || detail === undefined) return [null];
  return String(detail).split("/").map(part => part.trim().toLowerCase()).filter(Boolean).flatMap(part => {
    const range = /^rooms:(\d+)-(\d+)$/.exec(part);
    if (!range) return [part];
    const out = [];
    for (let i = Number(range[1]); i <= Number(range[2]); i++) out.push(`room:${String(i).padStart(range[1].length, "0")}`);
    return out;
  });
}

/**
 * Cells of the shared particle atlas sh-01-particles (4x4, row-major), as laid out in the delivered
 * public/game/main-menu/v1/shared/sh-01-particles.webp (its prompt order differs): row 0 dust, ember,
 * ash, snow; row 1 rain, spore, firefly, glint; row 2 water, dust, ember, spore; row 3 empty.
 */
const PARTICLE_CELLS = { dust: [0, 9], ember: [1, 10], ash: [2], snow: [3], rain: [4], spore: [5, 11], firefly: [6], glint: [7], water: [8] };
const num = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
const pair = value => Array.isArray(value) && value.length >= 2 && value.every(v => Number.isFinite(Number(v))) ? [Number(value[0]), Number(value[1])] : undefined;
const DIRS = new Set(["left", "right", "up", "down"]);

/** "feet bottom centre" -> "50% 100%"; "top right" -> "100% 0%". */
function pivotOrigin(pivot) {
  if (typeof pivot !== "string" || !pivot.trim()) return undefined;
  const p = pivot.toLowerCase();
  const x = /\bleft\b/.test(p) ? "0%" : /\bright\b/.test(p) ? "100%" : "50%";
  const y = /\b(top)\b/.test(p) ? "0%" : /\b(bottom|feet|foot|knee)\b/.test(p) ? "100%" : "50%";
  return `${x} ${y}`;
}

/** Sheet geometry (frames, cell aspect w/h) of a layer, from the layer or its shared ref. */
function cellAspect(layer, sharedEntry, frames) {
  const cell = pair(layer.cell) ?? pair(sharedEntry?.cell);
  if (cell) return cell[0] / cell[1];
  const size = pair(layer.size) ?? pair(sharedEntry?.size);
  if (size && frames > 1) return size[0] / frames / size[1];
  return undefined;
}

/**
 * Manifest animation (merged over its shared ref's defaults when of the same type) -> compact runtime
 * animation. `context` gives the layer, its shared entry and its background (for syncTo).
 */
function animation(raw, context = {}) {
  const { layer = {}, sharedEntry, bg } = context;
  const base = raw && typeof raw === "object" ? raw : { type: "static" };
  const defaults = sharedEntry?.animation?.type === base.type ? sharedEntry.animation : {};
  const a = { ...defaults, ...base };
  switch (a.type) {
    case "drift": {
      const out = { t: "drift", axis: a.axis === "y" ? "y" : "x", px: num(a.px, 0), s: num(a.s, 60) || 60 };
      if (num(a.rotateDeg, 0)) out.rot = num(a.rotateDeg, 0);
      return out;
    }
    case "sheet": {
      const out = { t: "sheet", frames: Math.max(1, num(a.frames, 1)), fps: Math.max(1, num(a.fps, 8)), loop: a.loop === "pingpong" ? "pingpong" : "loop" };
      if (a.offsetFrames === "random" || Number.isFinite(Number(a.offsetFrames))) out.off = a.offsetFrames === "random" ? "random" : Number(a.offsetFrames);
      if (a.drift && a.drift.axis !== "y" && num(a.drift.pxPerS, 0)) out.dx = num(a.drift.pxPerS, 0);
      return out;
    }
    case "scroll": {
      const speeds = Array.isArray(a.pxPerS) ? a.pxPerS.map(Number) : [num(a.pxPerS, 0)];
      const out = { t: "scroll", dir: DIRS.has(a.dir) ? a.dir : "left", pxs: speeds[0] || 0 };
      if (num(a.angleDeg, 0)) out.ang = num(a.angleDeg, 0);
      const tile = pair(layer.size) ?? pair(sharedEntry?.size);
      if (tile) out.tile = tile;
      if (layer.tileable === "both" || sharedEntry?.tileable === "both") out.both = 1;
      if (a.sway) out.sway = 1;
      const pulse = pair(a.pulse);
      if (pulse) out.pulse = pulse;
      return out;
    }
    case "pulse": {
      const out = { t: "pulse", min: num(a.min, 0.7), max: num(a.max, 1), s: num(a.s, 3) || 3 };
      if (a.irregular) out.irr = 1;
      if (a.sequential) out.seq = 1;
      if (num(a.rotateDegPerS, 0)) out.rot = num(a.rotateDegPerS, 0);
      const scale = pair(a.scale);
      if (scale) out.sc = scale;
      return out;
    }
    case "emitter": {
      const cell = typeof a.cell === "string" ? a.cell : "dust";
      const grid = pair(sharedEntry?.grid) ?? pair(layer.grid) ?? [4, 4];
      const out = { t: "emitter", count: Math.max(0, num(a.count, 20)), cell, flow: typeof a.flow === "string" ? a.flow : "wander", grid, cells: PARTICLE_CELLS[cell] ?? PARTICLE_CELLS.dust };
      const sync = typeof a.syncTo === "string" ? /^(.+):frame(\d+)$/.exec(a.syncTo) : null;
      const target = sync && bg ? bg.layers.find(l => l.id === sync[1] && l.animation?.type === "sheet") : null;
      if (target) {
        const fps = Math.max(1, num(target.animation.fps, 8)), frames = Math.max(1, num(target.animation.frames, 1));
        const cycle = target.animation.loop === "pingpong" && frames > 2 ? 2 * frames - 2 : frames;
        out.period = Number((cycle / fps).toFixed(4));
        out.delay = Number((Number(sync[2]) / fps).toFixed(4));
      }
      return out;
    }
    case "event": {
      const sheet = a.sheet && typeof a.sheet === "object" ? a.sheet : null;
      const frames = num(a.frames ?? sheet?.frames, 0), fps = num(a.fps ?? sheet?.fps, 8) || 8;
      const out = { t: "event", every: pair(a.everyS) ?? [20, 40], dur: 1 };
      if (frames > 1) { out.frames = frames; out.fps = fps; }
      const drift = a.drift && typeof a.drift === "object" && a.drift.axis !== "y" ? a.drift : null;
      if (drift) { out.from = num(drift.fromPct, 0); out.to = num(drift.toPct, 100); }
      if (Array.isArray(a.fade) && a.fade.length > 1) out.fade = a.fade.map(Number);
      if (Number.isFinite(Number(a.translateYPct))) out.ty = Number(a.translateYPct);
      const grid = pair(layer.grid) ?? pair(sharedEntry?.grid);
      if (grid && grid[0] * grid[1] > 1) out.grid = grid;
      if (a.randomCell) out.rnd = 1;
      if (a.flashFrames !== undefined) out.flash = 1;
      if (typeof a.syncTo === "string") out.sync = a.syncTo;
      out.dur = drift ? num(drift.s, 10) : Number.isFinite(Number(a.durS)) ? Number(a.durS) : frames > 1 ? Number((frames / fps).toFixed(4)) : out.flash ? 0.4 : 1;
      return out;
    }
    case "shader":
      return { t: "shader", fx: typeof a.effect === "string" ? a.effect : "none" };
    default:
      return { t: "static" };
  }
}

/** Instance rectangles [x, y, w, h]: anchors are top-left; copies keep the art's aspect when known. */
function instanceRects(layer, box, aspect) {
  const anchors = layer.instances.map(pair).filter(Boolean);
  if (!anchors.length) return undefined;
  const xs = anchors.map(i => i[0]), ys = anchors.map(i => i[1]);
  const spreadX = Math.max(...xs) - Math.min(...xs), spreadY = Math.max(...ys) - Math.min(...ys);
  const h = box[3] - spreadY > 0 ? box[3] - spreadY : box[3] / 2;
  const w = aspect ? h * 1440 / 2560 * aspect : box[2] - spreadX > 0 ? box[2] - spreadX : box[2] / anchors.length;
  return anchors.map(([x, y]) => [x, y, Number(w.toFixed(3)), Number(h.toFixed(3))]);
}

const backgrounds = manifest.backgrounds.map(bg => {
  const loc = bg.place?.resumeLocation ?? null;
  const keys = detailAliases(bg.place?.detail).map(detail => loc && detail ? `${loc}:${detail}` : loc ?? detail)
    .filter(key => typeof key === "string" && KEY.test(key));
  const layers = [];
  for (const layer of bg.layers) {
    if (isV2 && layer.variant === "night") continue; // read below as the night file of its day layer
    const sharedEntry = layer.ref ? shared.get(layer.ref) : undefined;
    const a = animation(layer.animation, { layer, sharedEntry, bg });
    const src = a.t === "shader" ? "" : publicUrl(layer.file) ?? publicUrl(sharedEntry?.file ?? null);
    if (src === null) continue; // `reuse` layers without file/ref are skipped
    const out = { id: layer.id, src, box: layer.box.map(Number), z: Number(layer.depth) || 0, a };
    if (typeof layer.tint === "string") out.tint = layer.tint;
    if (typeof layer.opacity === "number") out.o = layer.opacity;
    if (a.t === "shader" || exists(src)) out.d = 1;
    if (isV2 && layer.variant === "day") {
      const night = publicUrl(bg.layers.find(l => l.id === layer.id && l.variant === "night")?.file);
      if (night && night === nightUrl(src)) { if (exists(night)) out.n = 1; }
      else if (night && exists(night)) out.ns = night;
    } else if (layer.file && exists(nightUrl(src))) out.n = 1;
    if (isV2 && layer.path) out.path = { fromX: layer.path.fromX, toX: layer.path.toX, s: layer.path.s, loop: layer.path.loop, pause: layer.path.pause ?? 0, dir: layer.path.dir };
    if (isV2 && Array.isArray(layer.visibleIn) && layer.visibleIn.length === 1) out.vis = layer.visibleIn[0];
    // Runtime lighting of one-art layers: dimmed at night unless emissive (brightness 1), lights fainter by day.
    const nightBrightness = layer.runtime?.night?.brightness;
    if (typeof nightBrightness === "number") out.nb = nightBrightness;
    const dayOpacity = layer.runtime?.day?.opacity;
    if (typeof dayOpacity === "number" && dayOpacity !== 1) out.dop = dayOpacity;
    if (layer.mirror === true) out.mir = 1;
    if (typeof layer.scale === "number" && layer.scale > 0 && layer.scale !== 1) out.sc = layer.scale;
    const pivot = pivotOrigin(layer.animation?.pivot ?? layer.pivot ?? sharedEntry?.pivot);
    if (pivot) out.pv = pivot;
    if (Array.isArray(layer.instances) && layer.instances.length) {
      const rects = instanceRects(layer, out.box, cellAspect(layer, sharedEntry, a.t === "sheet" || a.t === "event" ? a.frames ?? 1 : 1));
      if (rects) out.inst = rects;
      if (Array.isArray(layer.animation?.pxPerS)) out.ip = layer.animation.pxPerS.map(Number);
    }
    if (Array.isArray(layer.tints) && layer.tints.every(t => typeof t === "string")) out.tints = layer.tints;
    if (layer.animation?.shader === "cloak" || layer.overlay === "sh-19-cloak-shimmer") out.fx = "cloak";
    else if (typeof layer.animation?.shader === "string") out.fx = layer.animation.shader;
    const overlay = typeof layer.overlay === "string" ? shared.get(layer.overlay) : undefined;
    const overlaySrc = overlay ? publicUrl(overlay.file ?? null) : null;
    if (overlay && overlaySrc && exists(overlaySrc)) {
      const scroll = animation(overlay.animation, { layer: {}, sharedEntry: overlay });
      out.ov = { src: overlaySrc, tile: pair(overlay.size) ?? [512, 512], pxs: scroll.t === "scroll" ? scroll.pxs : 0, dir: scroll.t === "scroll" ? scroll.dir : "up" };
    }
    layers.push(out);
  }
  const entry = { id: bg.id, loc, keys, v: bg.variant ?? "", layers };
  if (bg.place?.when) entry.when = 1;
  return entry;
});

const output = JSON.stringify({ version: 1, source: path.relative(root, manifestPath).split(path.sep).join("/"), defaultId: "MMB-001", backgrounds }) + "\n";
if (process.argv.includes("--check")) {
  const current = fs.existsSync(outPath) ? fs.readFileSync(outPath, "utf8") : "";
  if (current !== output) { console.error(`${path.relative(root, outPath)} is stale; rerun without --check.`); process.exit(1); }
  console.log(`${path.relative(root, outPath)} is current (${backgrounds.length} backgrounds).`);
} else {
  fs.writeFileSync(outPath, output);
  const delivered = backgrounds.reduce((n, bg) => n + bg.layers.filter(l => l.d).length, 0);
  console.log(`Wrote ${path.relative(root, outPath)}: ${backgrounds.length} backgrounds, ${delivered} delivered layers, ${output.length} bytes.`);
}
