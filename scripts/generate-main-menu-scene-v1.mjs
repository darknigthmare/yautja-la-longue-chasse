#!/usr/bin/env node
// Generates app/game/data/mainMenuSceneV1.json, the compact runtime view of
// art-source/main-menu-backgrounds-v1/manifest.v1.json used by
// app/game/systems/mainMenuSceneV1.ts.
//
// Read from the manifest only: id, place.resumeLocation, place.detail, place.when,
// variant, layers[].id/box/depth/animation/file/ref/tint/opacity, and the file of
// the sharedLibrary entry a layer `ref`s. Prompts and generation fields are dropped.
// One field comes from the filesystem: `d: 1` marks a layer whose bitmap exists in
// public/ (and `n: 1` its `.night.webp` variant), so the menu never requests art that
// has not been delivered. Rerun after delivering art.
//
// With --manifest art-source/main-menu-backgrounds-v1/manifest.v2.json (plate-first GPT Image plan) the boxes and
// files come from v2: role layers l0-l3 are full frame (box [0,0,100,100]) and use their day file; `n: 1` when the
// night file is the `.night.webp` sibling, `ns` (night url) when the night art lives elsewhere (pair backgrounds);
// actor layers carry their sheet, `path` (fromX/toX/s/loop/pause/dir) and `vis` (day|night) when restricted.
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
const RENDERED = new Set(["static", "drift", "sheet", "scroll", "pulse"]);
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

function animation(raw) {
  const a = raw && typeof raw === "object" ? raw : { type: "static" };
  if (a.type === "drift") return { t: "drift", axis: a.axis === "y" ? "y" : "x", px: Number(a.px) || 0, s: Number(a.s) || 60 };
  if (a.type === "sheet") return { t: "sheet", frames: Math.max(1, Number(a.frames) || 1), fps: Math.max(1, Number(a.fps) || 8), loop: a.loop === "pingpong" ? "pingpong" : "loop" };
  // scroll and pulse are shown frozen on frame 0 by the V1 renderer.
  return { t: "static" };
}

const backgrounds = manifest.backgrounds.map(bg => {
  const loc = bg.place?.resumeLocation ?? null;
  const keys = detailAliases(bg.place?.detail).map(detail => loc && detail ? `${loc}:${detail}` : loc ?? detail)
    .filter(key => typeof key === "string" && KEY.test(key));
  const layers = [];
  for (const layer of bg.layers) {
    if (isV2 && layer.variant === "night") continue; // read below as the night file of its day layer
    const type = layer.animation?.type ?? "static";
    if (!RENDERED.has(type)) continue; // emitter, event, shader: not rendered by V1
    const src = publicUrl(layer.file) ?? publicUrl(layer.ref ? shared.get(layer.ref)?.file : null);
    if (!src) continue; // `reuse` layers without file/ref are skipped
    const out = { id: layer.id, src, box: layer.box.map(Number), z: Number(layer.depth) || 0, a: animation(layer.animation) };
    if (typeof layer.tint === "string") out.tint = layer.tint;
    if (typeof layer.opacity === "number") out.o = layer.opacity;
    if (exists(src)) out.d = 1;
    if (isV2 && layer.variant === "day") {
      const night = publicUrl(bg.layers.find(l => l.id === layer.id && l.variant === "night")?.file);
      if (night && night === nightUrl(src)) { if (exists(night)) out.n = 1; }
      else if (night && exists(night)) out.ns = night;
    } else if (layer.file && exists(nightUrl(src))) out.n = 1;
    if (isV2 && layer.path) out.path = { fromX: layer.path.fromX, toX: layer.path.toX, s: layer.path.s, loop: layer.path.loop, pause: layer.path.pause ?? 0, dir: layer.path.dir };
    if (isV2 && Array.isArray(layer.visibleIn) && layer.visibleIn.length === 1) out.vis = layer.visibleIn[0];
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
