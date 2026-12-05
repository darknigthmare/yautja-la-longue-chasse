#!/usr/bin/env node
/**
 * Builds the GPT Image (v2) generation plan of the main-menu backgrounds.
 *
 * Inputs (read only):
 *   art-source/main-menu-backgrounds-v1/manifest.v1.json   (never modified)
 *   art-source/main-menu-backgrounds-v1/v2-authoring.json  (scene keys, day/night counterparts, pilots)
 *   app/game/**  (only to verify that each menuSceneKey source token exists)
 * Outputs:
 *   art-source/main-menu-backgrounds-v1/manifest.v2.json
 *   art-source/main-menu-backgrounds-v1/generation-queue.v2.jsonl  (one request per line, pilots first)
 *   art-source/main-menu-backgrounds-v1/PILOTES_GPT_IMAGE.md
 *
 * Usage: node scripts/build-menu-backgrounds-v2.mjs [--check]
 *   --check  build in memory, run the v2 checks, write nothing.
 * Node built-ins only. Deterministic: same inputs, same bytes.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkAll } from "./menu-backgrounds-v2-checks.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = "art-source/main-menu-backgrounds-v1";
const RUNTIME = [2560, 1440];
const GEN = [1536, 1024];
/** Native GPT Image canvases. */
export const NATIVE_SIZES = [[1536, 1024], [1024, 1536], [1024, 1024]];
const ROLE = /^l[0-3]-/;
/** Backgrounds where xenomorph imagery is canon for the place (training world, Kainde Amedha pyramid, trophy rooms, Xeno Prime). */
const XENO_OK = new Set(["MMB-011", "MMB-017", "MMB-050", "MMB-058", "MMB-074", "MMB-075", "MMB-076", "MMB-077", "MMB-078"]);
const LORE_GUARD = "reproduction of a specific film frame, actor likeness, franchise logo";
const XENO_GUARD = "xenomorph creatures, alien hive resin";
const EMISSIVE_SHARED = new Set(["sh-06-brazier-flame", "sh-07-torch-flame", "sh-11-holo-scan", "sh-16-lightning"]);

/** GPT Image templates. Placeholders in {BRACES} are all resolved in fullPrompt. */
export const TEMPLATES_V2 = {
  PLATE: [
    "Use case: stylized-concept",
    "Asset type: back plate (layer 0, opaque) of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). One single image, not a collage, not a poster.",
    "Format: opaque landscape image {W}x{H}, no transparency; the final frame is the central 16:9 band (80 px are cropped at the top and at the bottom), so keep everything important away from the top and bottom 80 px.",
    "Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography, soft atmospheric depth, restrained saturation, painterly sky.",
    "Menu composition: the left 40% of the frame is darker and calm (menu buttons sit there under a dark gradient); the focal area is the right half (x 48-88%, y 18-62%); the bottom-right corner stays calm for caption text; the bottom 20% may fall to near black.",
    "This plate contains ONLY the sky or farthest backdrop described below; terrain, buildings and characters are separate layers painted on top later.",
    "Scene rig (shared by every layer of this background): {RIG}",
    "Layer request: {PROMPT}",
    "Constraints: no text, letters, numbers, logos, UI, border, watermark."
  ].join("\n"),
  ALPHA: [
    "Use case: stylized-concept",
    "Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (Predator universe). The other layers are generated separately and stacked; this image contains only the subject requested.",
    "Format: PNG with a transparent background, landscape {W}x{H}; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.",
    "Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).",
    "Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.",
    "Scene rig (shared by every layer of this background): {RIG}",
    "Layer request: {PROMPT}",
    "Constraints: no text, letters, numbers, logos, UI, border, watermark."
  ].join("\n"),
  "ALPHA-BAND": [
    "Use case: stylized-concept",
    "Asset type: ONE isolated element (or element atlas) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).",
    "Format: PNG with a transparent background, canvas {W}x{H}. Paint only inside the central band of {BW}x{BH} px ({BANDPOS}); everything outside the band and around the subject stays fully transparent. {GRID}Clean anti-aliased edges, no white or coloured fringe, no backdrop.",
    "Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.",
    "Scene rig: {RIG}",
    "Element: {PROMPT}",
    "Constraints: no text, letters, numbers, logos, UI, watermark."
  ].join("\n"),
  SHEET: [
    "Use case: stylized-concept",
    "Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (Predator universe).",
    "Format: PNG with a transparent background, canvas {W}x{H}.",
    "Layout: {FRAMES} animation frames arranged in a grid of {COLS} columns x {ROWS} rows of equal cells of {GW}x{GH} px, read left to right then top to bottom{EMPTY}; identical scale, registration and anchor point ({PIVOT}) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). Camera locked, only the element moves. No grid lines, no frame numbers, no ground, no shadow outside the subject.",
    "Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.",
    "Scene rig: {RIG}",
    "Element: {PROMPT}",
    "Constraints: no text, letters, numbers, logos, UI, watermark."
  ].join("\n"),
  TILE: [
    "Use case: stylized-concept",
    "Asset type: seamless tileable texture for a scrolling layer of a 2D game main-menu background, Yautja: The Long Hunt.",
    "Format: PNG with a transparent background, canvas {W}x{H}. The texture fills {BANDDESC} and is seamless {SEAM}; transparent where the effect is absent, soft edges fading to full transparency.",
    "Style/medium: hand-painted, soft, painterly, no hard seams, no repeating obvious motif.",
    "Scene rig: {RIG}",
    "Element: {PROMPT}",
    "Constraints: no text, logos, UI, watermark."
  ].join("\n"),
  EDIT: [
    "Use case: precise-object-edit",
    "Reference: the attached image is layer {DERIVED} of the same background. Keep exactly the same framing, geometry, silhouettes, positions and horizon as the attached image, and the same hand-painted style and detail density. {ALPHA_RULE}",
    "Change only: {PROMPT}",
    "Scene rig of this variant: {RIG}",
    "Output: same size ({W}x{H}), {OUTPUT_RULE}. No text, letters, numbers, logos, UI, watermark."
  ].join("\n")
};

const fill = (tpl, map) => tpl.replace(/\{([A-Z_]+)\}/g, (m, k) => (k in map ? String(map[k]) : m));
const sizeStr = ([w, h]) => `${w}x${h}`;
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const splitList = (s) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []);
const dedupe = (xs) => [...new Set(xs)];

/** Pick the native canvas + centred crop band that best holds a target aspect ratio (max kept pixels). */
export function chooseBand([tw, th]) {
  const a = tw / th;
  let best = null;
  for (const [W, H] of NATIVE_SIZES) {
    const bw = Math.min(W, Math.round(H * a));
    const bh = Math.min(H, Math.round(W / a));
    const w = a >= W / H ? W : bw;
    const h = a >= W / H ? bh : H;
    const area = w * h;
    if (!best || area > best.area || (area === best.area && W * H < best.gen[0] * best.gen[1])) best = { gen: [W, H], band: { left: Math.round((W - w) / 2), top: Math.round((H - h) / 2), width: w, height: h }, area };
  }
  return { gen: best.gen, band: best.band };
}

/** Grid layout of a sprite sheet on a native canvas, closest cell aspect to the runtime cell. */
export function chooseSheetGrid(frames, [cw, ch]) {
  const target = cw / ch;
  let best = null;
  for (const [W, H] of NATIVE_SIZES) {
    for (let cols = 1; cols <= frames; cols++) {
      const rows = Math.ceil(frames / cols);
      const gw = Math.floor(W / cols), gh = Math.floor(H / rows);
      const fit = Math.min(gw / cw, gh / ch);
      const score = Math.abs(Math.log((gw / gh) / target)) + 0.15 * (cols * rows - frames) + 0.3 * Math.max(0, -Math.log(fit));
      const area = gw * gh;
      if (!best || score < best.score - 1e-9 || (Math.abs(score - best.score) < 1e-9 && area > best.area)) best = { gen: [W, H], cols, rows, gw, gh, score, area };
    }
  }
  return { gen: best.gen, cols: best.cols, rows: best.rows, cellW: best.gw, cellH: best.gh };
}

const frameBand = { left: 0, top: (GEN[1] - Math.round(GEN[0] * 9 / 16)) / 2, width: GEN[0], height: Math.round(GEN[0] * 9 / 16) };
function boxPx(box) {
  const [x, y, w, h] = box;
  const left = Math.max(0, Math.round(x / 100 * RUNTIME[0]));
  const top = Math.max(0, Math.round(y / 100 * RUNTIME[1]));
  const width = Math.min(RUNTIME[0] - left, Math.round(w / 100 * RUNTIME[0]));
  const height = Math.min(RUNTIME[1] - top, Math.round(h / 100 * RUNTIME[1]));
  return { left, top, width, height };
}

/** Layout + export spec for one generated layer. */
function layoutFor(l) {
  const template = l.template;
  if (template === "SHEET") {
    const frames = l.frames ?? l.animation?.frames;
    const cell = l.cell;
    const g = chooseSheetGrid(frames, cell);
    const pivot = l.pivot ?? "bottom centre";
    const align = /top/.test(pivot) ? "top" : /centre|center/.test(pivot) && !/bottom/.test(pivot) ? "centre" : "bottom";
    const empty = g.cols * g.rows - frames;
    return {
      gen: g.gen,
      vars: { FRAMES: frames, COLS: g.cols, ROWS: g.rows, GW: g.cellW, GH: g.cellH, PIVOT: pivot, EMPTY: empty ? `; the last ${empty} cell${empty > 1 ? "s stay" : " stays"} empty and fully transparent` : "" },
      export: { kind: "sheet", frames, grid: { cols: g.cols, rows: g.rows, cellW: g.cellW, cellH: g.cellH }, cell, align, size: [frames * cell[0], cell[1]] }
    };
  }
  if (template === "TILE" || (template === "ALPHA" && l.size)) {
    const size = l.size;
    const { gen, band } = chooseBand(size);
    const vertical = l.tileable === "vertical";
    const full = band.width === gen[0] && band.height === gen[1];
    const vars = { BW: band.width, BH: band.height };
    if (template === "TILE") {
      vars.BANDDESC = full ? "the whole canvas" : band.width === gen[0] ? `a full-width horizontal band ${band.width}x${band.height} px centred vertically` : `a full-height vertical band ${band.width}x${band.height} px centred horizontally`;
      vars.SEAM = vertical ? "between its top and bottom edges" : full && size[0] === size[1] ? "both horizontally (left edge continues into the right edge) and vertically (top edge continues into the bottom edge)" : "horizontally: its left edge continues exactly into its right edge";
    } else {
      vars.BANDPOS = full ? "the whole canvas" : band.width === gen[0] ? "full width, centred vertically" : "full height, centred horizontally";
      vars.GRID = l.grid ? `Divide the band into ${l.grid[0]} x ${l.grid[1]} equal cells, one separate item centred in each cell, items never touching the cell borders. ` : "Centre the subject in the band. ";
    }
    return { gen, vars, template: template === "ALPHA" ? "ALPHA-BAND" : "TILE", export: { kind: "band", band, size } };
  }
  // full 16:9 frame layer (PLATE, ALPHA, EDIT)
  return { gen: GEN, vars: {}, export: { kind: "frame", band: frameBand, resize: RUNTIME, extract: null } };
}

function avoidList(base, negBases, { lore, extra, xeno }) {
  const items = [];
  for (const b of base) items.push(...splitList(negBases[b]));
  if (lore) items.push(...splitList(negBases["NEG-LORE"]));
  else items.push(...splitList(LORE_GUARD));
  if (xeno) items.push(...splitList(XENO_GUARD));
  items.push(...splitList(extra));
  return dedupe(items);
}

function composePrompt(body, avoid, gen, transparent, isEdit = false) {
  const out = isEdit ? "" : `\nOutput: one ${gen[0]}x${gen[1]} PNG, ${transparent ? "transparent background (alpha), isolated element" : "opaque, fully painted, no transparency"}.`;
  return `${body}\nAvoid: ${avoid.join(", ")}.${out}`;
}

const runtimeFileFor = (file, variant) => (variant === "night" ? file.replace(/\.webp$/, ".night.webp") : file);
const sourceFor = (bgId, layerId, variant) => `${DIR}/${bgId}/${layerId}${variant === "night" ? ".night" : ""}.png`;

export function build() {
  const v1 = readJson(`${DIR}/manifest.v1.json`);
  const auth = readJson(`${DIR}/v2-authoring.json`);
  const neg = v1.negativeBases;
  const defNeg = v1.conventions.defaultNegative;
  const byId = new Map(v1.backgrounds.map((b) => [b.id, b]));
  const pilotSet = new Set(auth.pilots);
  for (const id of auth.pilots) { const p = auth.backgrounds[id]?.pair; if (p) pilotSet.add(p); }
  const dayOnly = new Set(auth.dayOnlyLayers), nightOnly = new Set(auth.nightOnlyLayers);
  const emissiveRe = new RegExp(auth.emissiveKeywords.join("|"), "i");

  /** variant in which the v1 art of a background is authored */
  const baseOf = (id) => auth.backgrounds[id].base;
  const authoredSource = (ref) => { const [bg, layer] = ref.split("/"); return sourceFor(bg, layer, baseOf(bg)); };

  const sceneVerify = (src) => {
    if (!src) return { verified: false, codeRef: null };
    const [file, token] = src;
    const p = join(ROOT, file);
    if (!existsSync(p)) return { verified: false, codeRef: file };
    const text = readFileSync(p, "utf8");
    // codeRef holds file + token, not a line number: lines drift with unrelated edits.
    if (!text.includes(token)) return { verified: false, codeRef: file };
    return { verified: true, codeRef: file, token };
  };

  // ---------- shared library ----------
  const shared = v1.sharedLibrary.map((s) => {
    if (!s.template) return { ...s, generated: false, variant: "both" };
    const lay = layoutFor(s);
    const tplKey = lay.template ?? s.template;
    const body = fill(TEMPLATES_V2[tplKey], { ...lay.vars, W: lay.gen[0], H: lay.gen[1], RIG: v1.sharedRig, PROMPT: s.prompt });
    const avoid = avoidList([defNeg[s.template]], neg, { lore: !!s.lore, extra: s.negativePrompt, xeno: false });
    return {
      ...s, generated: true, variant: "both",
      gpt: { endpoint: "generations", size: sizeStr(lay.gen), background: "transparent", quality: "high", output_format: "png" },
      fullPrompt: composePrompt(body, avoid, lay.gen, true),
      source: `${DIR}/shared/${s.id}.png`,
      export: { ...lay.export, extract: null },
      output: s.file
    };
  });
  const sharedById = new Map(shared.map((s) => [s.id, s]));

  // ---------- backgrounds ----------
  const backgrounds = v1.backgrounds.map((b) => {
    const a = auth.backgrounds[b.id];
    if (!a) throw new Error(`v2-authoring.json: missing ${b.id}`);
    const base = a.base, other = base === "day" ? "night" : "day";
    const xeno = !XENO_OK.has(b.id);
    const sv = sceneVerify(a.src);
    const layers = [];
    const counterpartRig = a.pair ? null : a.rig;

    for (const l of b.layers) {
      const role = ROLE.test(l.id);
      const key = `${b.id}/${l.id}`;
      const common = { id: l.id, role: role ? l.id.slice(3) : (l.ref ? "shared-ref" : "extra"), box: l.box, depth: l.depth, animation: l.animation };
      for (const k of ["tint", "tints", "opacity", "mirror", "scale", "instances", "overlay", "lore", "frames", "cell", "pivot", "grid", "tileable", "size"]) if (l[k] !== undefined) common[k] = l[k];

      if (!role) {
        // extras and shared refs: one art for both variants, runtime lighting per variant
        const emissive = l.ref ? (EMISSIVE_SHARED.has(l.ref) || (l.ref === "sh-01-particles" && /ember|firefl|spore|glint/.test(l.animation?.cell ?? ""))) : emissiveRe.test(l.id + " " + (l.prompt ?? ""));
        const runtime = base === "day" ? { night: { brightness: emissive ? 1 : 0.55 } } : { day: { brightness: 1, opacity: emissive ? 0.5 : 1 } };
        const visibleIn = dayOnly.has(key) ? ["day"] : nightOnly.has(key) ? ["night"] : ["day", "night"];
        if (l.ref) { layers.push({ ...common, variant: "both", ref: l.ref, visibleIn, runtime, generated: false }); continue; }
        if (l.reuse) { layers.push({ ...common, variant: "both", reuse: l.reuse, visibleIn, runtime, generated: false, file: reuseFile(l.reuse, "day") }); continue; }
        layers.push({ ...genLayer(b, l, base, b.rig, l.template, l.prompt, l.negativePrompt, l.derivedFrom, common, xeno, l.file, "both"), visibleIn, runtime });
        continue;
      }

      // role layer: authored variant (v1 art)
      if (l.reuse) {
        layers.push({ ...common, variant: base, reuse: `${l.reuse}@${base}`, generated: false, file: reuseFile(l.reuse, base) });
      } else {
        layers.push(genLayer(b, l, base, b.rig, l.template, l.prompt, l.negativePrompt, l.derivedFrom, common, xeno, runtimeFileFor(l.file, base), base));
      }
      // counterpart variant
      if (a.pair) {
        const pl = byId.get(a.pair).layers.find((x) => x.id === l.id);
        const f = pl.reuse ? reuseFile(pl.reuse, other) : runtimeFileFor(pl.file, other);
        layers.push({ ...common, variant: other, reuse: `${a.pair}/${l.id}@${other}`, generated: false, file: f });
      } else if (l.reuse) {
        layers.push({ ...common, variant: other, reuse: `${l.reuse}@${other}`, generated: false, file: reuseFile(l.reuse, other) });
      } else {
        const changeKey = { "l0-sky": "sky", "l1-far": "far", "l2-mid": "mid", "l3-near": "near" }[l.id];
        const change = a[changeKey];
        if (!change) throw new Error(`v2-authoring.json: ${b.id} lacks '${changeKey}'`);
        const negExtra = l.negativePrompt;
        layers.push(genLayer(b, l, other, counterpartRig, "EDIT", change, negExtra, `${b.id}/${l.id}`, common, xeno, runtimeFileFor(l.file, other), other, l.template === "PLATE"));
      }
    }
    return {
      id: b.id, group: b.group,
      menuSceneKey: a.key,
      menuPlaceKey: a.placeKey ?? a.key,
      sceneKeySource: { ...sv, token: a.src ? a.src[1] : null },
      place: b.place,
      v1Variant: b.variant, mood: b.mood, intent: b.intent,
      baseLighting: base,
      nightPolicy: a.pair ? `pair:${a.pair}` : base === "day" ? "authored-night-counterpart" : "authored-day-counterpart",
      rigs: { [base]: b.rig, [other]: a.pair ? byId.get(a.pair).rig : counterpartRig },
      derivedFrom: b.derivedFrom ?? null,
      reference: b.reference ?? null,
      pilot: pilotSet.has(b.id),
      layers
    };
  });

  function reuseFile(ref, variant) {
    const [bg, layer] = ref.split("/");
    const l = byId.get(bg).layers.find((x) => x.id === layer);
    const isRole = ROLE.test(layer);
    return isRole ? runtimeFileFor(l.file, variant) : l.file;
  }

  function genLayer(b, l, variant, rig, template, prompt, negExtra, derived, common, xeno, file, fileVariant, plateEdit = false) {
    const isEdit = template === "EDIT";
    const transparent = isEdit ? !plateEdit : template !== "PLATE";
    const lay = layoutFor({ ...l, template: isEdit ? (plateEdit ? "PLATE" : "ALPHA") : template });
    const tplKey = isEdit ? "EDIT" : (lay.template ?? template);
    const vars = {
      ...lay.vars, W: lay.gen[0], H: lay.gen[1], RIG: rig, PROMPT: prompt, DERIVED: derived ?? "",
      ALPHA_RULE: transparent ? "Keep the same transparency mask: everything transparent in the attached image stays fully transparent." : "The image stays fully opaque.",
      OUTPUT_RULE: transparent ? "PNG with a transparent background" : "opaque PNG"
    };
    const body = fill(TEMPLATES_V2[tplKey], vars);
    const negBase = isEdit ? (plateEdit ? "NEG-COMMON" : "NEG-ALPHA") : defNeg[template];
    const avoid = avoidList([negBase], neg, { lore: !!l.lore, extra: negExtra, xeno });
    const exp = lay.export.kind === "frame" && transparent ? { ...lay.export, extract: boxPx(l.box) } : lay.export;
    const source = sourceFor(b.id, l.id, fileVariant === "both" ? "day" : fileVariant);
    const input = isEdit ? (derived === `${b.id}/${l.id}` ? sourceFor(b.id, l.id, variant === "day" ? "night" : "day") : authoredSource(derived)) : null;
    return {
      ...common, variant: fileVariant, generated: true,
      template: tplKey, rig, prompt, derivedFrom: derived ?? undefined,
      counterpartOf: isEdit && derived === `${b.id}/${l.id}` ? `${b.id}/${l.id}@${variant === "day" ? "night" : "day"}` : undefined,
      gpt: { endpoint: isEdit ? "edits" : "generations", size: sizeStr(lay.gen), background: transparent ? "transparent" : "opaque", quality: "high", output_format: "png", ...(input ? { inputImage: input } : {}) },
      fullPrompt: composePrompt(body, avoid, lay.gen, transparent, isEdit),
      source, export: exp, file
    };
  }

  // ---------- queue ----------
  const lines = [];
  const pushShared = (s, pilot) => lines.push({
    id: `shared/${s.id}`, pilot, backgroundId: null, layerId: s.id, variant: "both", endpoint: s.gpt.endpoint,
    prompt: s.fullPrompt, size: s.gpt.size, background: s.gpt.background, quality: "high", output_format: "png", n: 1,
    inputImage: null, dependsOn: [], source: s.source, export: s.export, output: s.output
  });
  const lineOf = (b, l) => ({
    id: `${b.id}/${l.id}@${l.variant}`, pilot: b.pilot, backgroundId: b.id, layerId: l.id, variant: l.variant, endpoint: l.gpt.endpoint,
    prompt: l.fullPrompt, size: l.gpt.size, background: l.gpt.background, quality: "high", output_format: "png", n: 1,
    inputImage: l.gpt.inputImage ?? null, dependsOn: [], source: l.source, export: l.export, output: l.file
  });
  const sharedUsedBy = (bgs) => dedupe(bgs.flatMap((b) => b.layers.filter((l) => l.ref).map((l) => l.ref))).filter((id) => sharedById.get(id)?.generated).sort();
  const pilotBgs = backgrounds.filter((b) => b.pilot);
  const pilotShared = sharedUsedBy(pilotBgs);
  for (const id of pilotShared) pushShared(sharedById.get(id), true);
  const bgLines = (bgs) => {
    const out = [];
    for (const b of bgs) for (const l of b.layers) if (l.generated && l.variant !== (b.baseLighting === "day" ? "night" : "day")) out.push(lineOf(b, l));
    for (const b of bgs) for (const l of b.layers) if (l.generated && l.variant === (b.baseLighting === "day" ? "night" : "day")) out.push(lineOf(b, l));
    return out;
  };
  lines.push(...bgLines(pilotBgs));
  for (const s of shared) if (s.generated && !pilotShared.includes(s.id)) pushShared(s, false);
  lines.push(...bgLines(backgrounds.filter((b) => !b.pilot)));
  // dependencies: inputImage must be produced by an earlier line
  const bySource = new Map(lines.map((x, i) => [x.source, i]));
  lines.forEach((x, i) => {
    if (!x.inputImage) return;
    const j = bySource.get(x.inputImage);
    if (j === undefined) throw new Error(`${x.id}: input ${x.inputImage} is produced by no queue line`);
    if (j >= i) throw new Error(`${x.id}: input produced later (line ${j + 1})`);
    x.dependsOn = [lines[j].id];
  });
  lines.forEach((x, i) => { x.seq = i + 1; });

  // ---------- counts ----------
  const gen = backgrounds.flatMap((b) => b.layers.filter((l) => l.generated));
  const counts = {
    dayRoleLayers: gen.filter((l) => l.variant === "day").length,
    nightRoleLayers: gen.filter((l) => l.variant === "night").length,
    extrasBothVariants: gen.filter((l) => l.variant === "both").length,
    sharedImages: shared.filter((s) => s.generated).length,
    sharedShaders: shared.filter((s) => !s.generated).length,
    total: lines.length,
    pilotRequests: lines.filter((x) => x.pilot).length,
    edits: lines.filter((x) => x.endpoint === "edits").length
  };

  const keys = backgrounds.map((b) => ({ id: b.id, menuSceneKey: b.menuSceneKey, verified: b.sceneKeySource.verified, codeRef: b.sceneKeySource.codeRef }));

  const manifest = {
    version: 2,
    name: "Main-menu backgrounds - GPT Image plan (day + night)",
    createdOn: "2026-12-05",
    status: "prompt-only; nothing generated yet",
    derivedFrom: `${DIR}/manifest.v1.json (unchanged)`,
    doc: `${DIR}/PILOTES_GPT_IMAGE.md`,
    builtBy: "scripts/build-menu-backgrounds-v2.mjs (do not hand-edit: change v2-authoring.json or manifest.v1.json and rebuild)",
    generator: {
      tool: "ChatGPT image generation / OpenAI Images API (GPT Image); repo convention image_gen.imagegen (art-source/clan-ship-v1/generation.json)",
      apiModelDefault: "gpt-image-2 (scripts/generate-menu-backgrounds-v2.mjs --model)",
      nativeSizes: NATIVE_SIZES.map(sizeStr),
      negativePrompts: "GPT Image has no negative-prompt field: negatives are folded into each fullPrompt as one plain 'Avoid: ...' sentence.",
      transparency: "layers other than PLATE request background=transparent + PNG and an isolated element; PLATE and plate edits are opaque.",
      quality: "high"
    },
    pipeline: {
      frame: "full-frame layers are generated 1536x1024, cropped to the central 16:9 band (left 0, top 80, 1536x864), upscaled x1.6667 to 2560x1440 (Lanczos3), then alpha layers are cropped to their box (box % of 2560x1440, top-left anchor) and saved as WebP.",
      band: "sized single images / tiles: native canvas with the closest aspect, centred band of the runtime aspect cropped, resized to the runtime size.",
      sheet: "sprite sheets are generated as a grid on a native canvas, then each cell is cut, fitted (contain, aligned to the pivot) into the runtime cell and re-packed into one horizontal strip <frames x cell>.",
      edits: "counterpart variants (night for a day base, day for a night base) are image edits of the authored layer so geometry, horizon and alpha mask stay identical; the authored layer must exist first (queue order guarantees it).",
      webp: "quality 90, alphaQuality 100, effort 5 (sharp, already in node_modules).",
      runtimeSize: RUNTIME
    },
    conventions: {
      ...v1.conventions,
      variants: "every background has a day and a night variant. Role layers l0-sky, l1-far, l2-mid, l3-near have distinct art per variant (file <layer>.webp = day, <layer>.night.webp = night). Extras and shared refs are one art for both variants with runtime lighting (runtime.night / runtime.day, visibleIn). baseLighting tells which variant the v1 art describes; the other one is an EDIT counterpart, or the sibling background's art when nightPolicy is pair:<id>.",
      menuSceneKey: "<resumeLocation>:<detail>[:<alternate mood>] (or <detail> when resumeLocation is null), lowercase segments joined by - or :, max 64 chars: the grammar of isMenuSceneKeyV1. The game saves the place key it derives from its state; a background whose key extends it (alternate mood, e.g. homeworld:port:night) is reached by prefix match; menuPlaceKey is that shared place key. resumeLocation stays the fallback when no key matches.",
      file: "public/game/main-menu/v1/<id lowercase>/<layer id>.webp (day) | <layer id>.night.webp (night) | <layer id>.sheet.webp (sheets); shared: public/game/main-menu/v1/shared/<sh id>.webp; sources: art-source/main-menu-backgrounds-v1/<ID>/<layer id>[.night].png and .../shared/<sh id>.png",
      selection: "1) exact menuSceneKey, then its shorter ':' prefixes, 2) backgrounds sharing menuPlaceKey (alternates by stable seed = slot id + savedAt, filtered by place.when), 3) place.resumeLocation, 4) MMB-001. Then show the day or the night files of the chosen background (rule owned by the menu integration)."
    },
    templates: TEMPLATES_V2,
    negativeBases: { ...neg, "LORE-GUARD": LORE_GUARD, "XENO-GUARD": XENO_GUARD },
    xenoCanonBackgrounds: [...XENO_OK],
    sharedRig: v1.sharedRig,
    pilots: auth.pilots,
    pilotSiblings: [...pilotSet].filter((x) => !auth.pilots.includes(x)),
    counts,
    menuSceneKeys: keys,
    sharedLibrary: shared,
    backgrounds
  };
  return { manifest, lines, counts, keys };
}

// ---------- PILOTES_GPT_IMAGE.md ----------
function exportText(e, out) {
  if (e.kind === "frame") {
    const ex = e.extract ? `, then crop the box left ${e.extract.left}, top ${e.extract.top}, ${e.extract.width}x${e.extract.height}` : "";
    return `crop ${e.band.width}x${e.band.height} at (${e.band.left}, ${e.band.top}) -> resize 2560x1440 (Lanczos)${ex} -> WebP \`${out}\``;
  }
  if (e.kind === "band") return `crop ${e.band.width}x${e.band.height} at (${e.band.left}, ${e.band.top}) -> resize ${e.size[0]}x${e.size[1]} -> WebP \`${out}\``;
  return `cut ${e.grid.cols}x${e.grid.rows} cells of ${e.grid.cellW}x${e.grid.cellH}, fit each into ${e.cell[0]}x${e.cell[1]} (aligned ${e.align}), re-pack ${e.frames} frames in one row ${e.size[0]}x${e.size[1]} -> WebP \`${out}\``;
}

function pilotDoc(manifest, lines) {
  const out = [];
  const auth = readJson(`${DIR}/v2-authoring.json`);
  const c = manifest.counts;
  out.push("# Pilotes GPT Image — fonds du menu principal (jour + nuit)", "");
  out.push("Fichier généré par `node scripts/build-menu-backgrounds-v2.mjs` à partir de `manifest.v1.json` (inchangé) et de `v2-authoring.json`. Ne pas éditer à la main : modifier la source et relancer.", "");
  out.push("Les prompts sont en anglais et **autonomes** : chaque bloc se colle tel quel dans ChatGPT (génération d'image) ou part dans l'API Images. Les négatifs sont repliés en une phrase « Avoid: … » (GPT Image n'a pas de champ négatif).", "");
  out.push("## Pipeline", "");
  out.push("1. **Générer** au format natif GPT Image (1536×1024, 1024×1536 ou 1024×1024), qualité `high`, PNG. Calques transparents : `background: transparent` (dans ChatGPT : demander « transparent background PNG, isolated element », c'est déjà écrit dans le prompt). Ciel / plaque : opaque.");
  out.push("2. **Éditer** pour la variante complémentaire (nuit d'un fond de jour, jour d'un fond de nuit) : joindre l'image source indiquée (`edits`). La géométrie, l'horizon et le masque alpha restent identiques.");
  out.push("3. **Exporter** : rogner la bande centrale 16:9 (1536×864 à y = 80), agrandir ×1,6667 en 2560×1440 (Lanczos), rogner la boîte du calque, WebP qualité 90. `scripts/generate-menu-backgrounds-v2.mjs` le fait avec sharp (déjà dans `node_modules`).");
  out.push("4. **Ranger** : source PNG dans `art-source/main-menu-backgrounds-v1/<ID>/<calque>[.night].png`, WebP dans `public/game/main-menu/v1/<id>/<calque>[.night].webp`.", "");
  out.push("Via l'API : `node scripts/generate-menu-backgrounds-v2.mjs --pilots --dry-run` (affiche), puis sans `--dry-run` quand `OPENAI_API_KEY` est défini (`proxy-injected` si le proxy ajoute l'en-tête).", "");
  out.push("## Ordre et volumes", "");
  out.push(`- Requêtes pilotes : **${c.pilotRequests}** (éléments partagés des pilotes compris), toutes en tête de \`generation-queue.v2.jsonl\`.`);
  out.push(`- Lot complet : ${c.total} requêtes = ${c.dayRoleLayers} calques jour + ${c.nightRoleLayers} calques nuit + ${c.extrasBothVariants} éléments propres (une image pour jour et nuit) + ${c.sharedImages} éléments partagés (+ ${c.sharedShaders} shaders sans image).`, "");
  const pilotShared = lines.filter((x) => x.pilot && x.backgroundId === null);
  out.push("## Éléments partagés nécessaires aux pilotes", "");
  out.push("Générés une seule fois, teintés à l'exécution (pas de version nuit). Les prompts complets sont dans la file (`id` = `shared/<sh-id>`) ; ils sont repris ci-dessous.", "");
  for (const s of pilotShared) {
    const users = manifest.backgrounds.filter((b) => b.pilot && b.layers.some((l) => l.ref === s.layerId)).map((b) => b.id);
    out.push(`### ${s.layerId} — utilisé par ${users.join(", ")}`, "");
    out.push(`- Taille ${s.size} · fond ${s.background} · qualité high`, `- Export : ${exportText(s.export, s.output)}`, `- Source : \`${s.source}\``, "", "```text", s.prompt, "```", "");
  }
  for (const id of manifest.pilots) {
    const b = manifest.backgrounds.find((x) => x.id === id);
    const group = [b, ...(b.nightPolicy.startsWith("pair:") ? [manifest.backgrounds.find((x) => x.id === b.nightPolicy.slice(5))] : [])];
    out.push(`## ${b.id} — ${auth.pilotPlaces[id]}`, "");
    out.push(`- menuSceneKey : \`${b.menuSceneKey}\` (${b.sceneKeySource.verified ? `vérifié, ${b.sceneKeySource.codeRef}` : "non vérifié dans le code"}) · repli resumeLocation \`${b.place.resumeLocation}\``);
    out.push(`- Éclairage v1 : ${b.baseLighting} · politique nuit : ${b.nightPolicy}`);
    out.push(`- Rig jour : ${b.rigs.day}`, `- Rig nuit : ${b.rigs.night}`);
    const refs = b.layers.filter((l) => l.ref).map((l) => `${l.id} → ${l.ref}${l.visibleIn.length < 2 ? ` (${l.visibleIn[0]} seulement)` : ""}`);
    if (refs.length) out.push(`- Calques partagés (aucune génération) : ${refs.join(" · ")}`);
    if (b.nightPolicy.startsWith("pair:")) out.push(`- La nuit de ${b.id} réutilise les calques de ${b.nightPolicy.slice(5)} (même lieu, déjà peint en nuit par édition de ${b.id}) : ce sont les étapes « night » ci-dessous.`);
    out.push("");
    let n = 0;
    for (const g of group) for (const x of lines.filter((l) => l.backgroundId === g.id)) {
      n += 1;
      out.push(`### ${n}. ${x.id} — ${x.variant === "both" ? "jour + nuit" : x.variant}`, "");
      out.push(`- Mode : ${x.endpoint === "edits" ? `**édition** — joindre \`${x.inputImage}\`` : "nouvelle image"} · taille ${x.size} · fond **${x.background}** · qualité high · PNG`);
      out.push(`- Source : \`${x.source}\``, `- Export : ${exportText(x.export, x.output)}`, "", "```text", x.prompt, "```", "");
    }
  }
  return out.join("\n");
}

function main() {
  const { manifest, lines, counts } = build();
  const errors = checkAll(manifest, lines);
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  if (process.argv.includes("--check")) { console.log("ok", JSON.stringify(counts)); return; }
  writeFileSync(join(ROOT, DIR, "manifest.v2.json"), JSON.stringify(manifest, null, 1) + "\n");
  writeFileSync(join(ROOT, DIR, "generation-queue.v2.jsonl"), lines.map((x) => JSON.stringify(x)).join("\n") + "\n");
  writeFileSync(join(ROOT, DIR, "PILOTES_GPT_IMAGE.md"), pilotDoc(manifest, lines));
  console.log(JSON.stringify(counts, null, 1));
  const unv = manifest.menuSceneKeys.filter((k) => !k.verified).length;
  console.log(`menuSceneKeys: ${manifest.menuSceneKeys.length} (${manifest.menuSceneKeys.length - unv} verified, ${unv} unverified)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
