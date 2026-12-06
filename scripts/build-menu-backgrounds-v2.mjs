#!/usr/bin/env node
/**
 * Builds the GPT Image (v2) generation plan of the main-menu backgrounds.
 *
 * Inputs (read only):
 *   art-source/main-menu-backgrounds-v1/manifest.v1.json   (never modified)
 *   art-source/main-menu-backgrounds-v1/v2-authoring.json  (scene keys, day/night counterparts, pilots)
 *   art-source/main-menu-backgrounds-v1/actors-v2.json     (living-actor library and per-background placements)
 *   art-source/main-menu-backgrounds-v1/canon-v2.json      (house visual canon, original designs: subjects, plate and layer rules)
 * Method: plate-first. One opaque plate per background and variant, then l0-sky / l1-far / l2-mid / l3-near are
 * edits ("layer separation") of that plate, full frame. Extras, shared elements and actors are generated separately.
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
const LORE_GUARD = "reproduction of a specific film frame, actor likeness, franchise logo, copy of a film creature design, film costume, franchise character";
const XENO_GUARD = "xenomorph creatures, alien hive resin";
const EMISSIVE_SHARED = new Set(["sh-06-brazier-flame", "sh-07-torch-flame", "sh-11-holo-scan", "sh-16-lightning"]);

/** GPT Image templates. Placeholders in {BRACES} are all resolved in fullPrompt. */
export const TEMPLATES_V2 = {
  /** Day plate (or the authored-variant plate): the whole scene in one image; every role layer is cut from it. */
  PLATE: [
    "Painted key art for a video game main menu, 3:2 landscape, one single coherent scene. {RIG}",
    "Composition from back to front: (1) {SKY}; (2) far: {FAR}; (3) middle: {MID}; (4) foreground: {NEAR}.{CANON}",
    "The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames."
  ].join("\n"),
  /** Night plate (edit of the day plate) or a derived mood (edit of another background's plate). */
  "PLATE-EDIT": [
    "Same scene, same framing, {LABEL}: {RIG}",
    "Changes from back to front: (1) sky: {SKY}; (2) far: {FAR}; (3) middle: {MID}; (4) foreground: {NEAR}.",
    "Keep the camera, the horizon and every shape and position exactly as in the attached image; change only light, colour, weather and light sources.",
    "The left 40% of the frame stays calm and low-detail (menu text goes there). No characters, no text, no logos, no film frames."
  ].join("\n"),
  /** l1-far, l2-mid, l3-near: transparent cut of the variant's plate. */
  CUT: "Layer separation of this exact painting. Keep ONLY {WHAT}, pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle it. Make every other part of the image fully transparent (alpha 0). Where the kept part was hidden behind nearer objects, paint its plausible continuation so the layer has no holes.",
  /** l0-sky: opaque cut that also fills the holes the nearer cuts leave. */
  "CUT-SKY": "Layer separation of this exact painting: the clean backdrop plate. Keep the sky and the atmospheric haze ({WHAT}) AND the base surface under it — the sea, lake or river surface, the flat ground plane, the floor or deck — pixel-aligned at exactly the same position, scale and lighting; do not move, redraw or restyle them. Remove every raised element that stands on that surface or in front of the sky (mountains, hills, cliffs, rocks, trees, plants, buildings, structures, vehicles, boats, figures) and fill where it stood with a seamless continuation of what lies behind it: sky and haze above the horizon, the same water, ground or floor surface below it. The result is one full, opaque backdrop with no holes and no transparency.",
  ALPHA: [
    "Use case: stylized-concept",
    "Asset type: ONE isolated, independent layer of a layered, animated main-menu background for the 2D game Yautja: The Long Hunt (original designs). The other layers are generated separately and stacked; this image contains only the subject requested.",
    "Format: PNG with a transparent background, landscape {W}x{H}; the final frame is the central 16:9 band (80 px cropped at top and bottom). The background is fully transparent everywhere outside the subject: no sky, no backdrop, no ground fill, no vignette, no cast shadow on empty canvas, no glow bleeding to the edges. Clean anti-aliased edges, no white or coloured fringe. Paint the subject exactly where described in the full 16:9 frame so it composites without repositioning.",
    "Style/medium: polished high-detail hand-painted 2D videogame environment painting, realistic forms but NOT photography; atmospheric perspective (the farther the layer, the lower its contrast and the more it is tinted by the sky colour).",
    "Menu composition: the left 40% of the frame stays dark and quiet; the focal area is the right half; the bottom-right corner stays calm.",
    "Scene rig (shared by every layer of this background): {RIG}",
    "Layer request: {PROMPT}",
    "Constraints: no text, letters, numbers, logos, UI, border, watermark."
  ].join("\n"),
  "ALPHA-BAND": [
    "Use case: stylized-concept",
    "Asset type: ONE isolated element (or element atlas) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs).",
    "Format: PNG with a transparent background, canvas {W}x{H}. Paint only inside the central band of {BW}x{BH} px ({BANDPOS}); everything outside the band and around the subject stays fully transparent. {GRID}Clean anti-aliased edges, no white or coloured fringe, no backdrop.",
    "Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette, readable at 25% size.",
    "Scene rig: {RIG}",
    "Element: {PROMPT}",
    "Constraints: no text, letters, numbers, logos, UI, watermark."
  ].join("\n"),
  SHEET: [
    "Use case: stylized-concept",
    "Asset type: sprite sheet of ONE animated element for a layered main-menu background of the 2D game Yautja: The Long Hunt (original designs).",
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
  /** Living actor (character, animal, vehicle) as an isolated in-place sprite sheet; the renderer places and moves it. */
  ACTOR: [
    "Use case: stylized-concept",
    "Asset type: sprite sheet of ONE living actor (character, animal or vehicle) for a layered, animated main-menu background of the 2D game Yautja: The Long Hunt (original designs). It is composited later over a painted scene, so it is isolated on full transparency.",
    "Format: PNG with a transparent background, canvas {W}x{H}.",
    "Layout: {FRAMES} animation frames arranged in a grid of {COLS} columns x {ROWS} rows of equal cells of {GW}x{GH} px, read left to right then top to bottom{EMPTY}; identical scale, registration and anchor point ({PIVOT}) in every cell; each frame stays fully inside its cell with a small transparent margin; the motion loops seamlessly (the last frame flows into the first). No grid lines, no frame numbers, no ground, no cast shadow outside the subject.",
    "Motion: {MOTION}",
    "View: strict side view facing right (the game mirrors it for leftward moves), full body visible, same size in every frame.",
    "Style/medium: polished hand-painted 2D game art, realistic forms, crisp silhouette readable at 5% of the screen height. {RIG}",
    "Actor: {PROMPT}{CANON}",
    "Constraints: no text, letters, numbers, logos, UI, watermark."
  ].join("\n")
};
const fill = (tpl, map) => tpl.replace(/\{([A-Z_]+)\}/g, (m, k) => (k in map ? String(map[k]) : m));
const sizeStr = ([w, h]) => `${w}x${h}`;
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const splitList = (s) => (s ? s.split(",").map((x) => x.trim()).filter(Boolean) : []);
const dedupe = (xs) => [...new Set(xs)];

/**
 * Franchise visual canon (canon-v2.json). Returns the subject ids a plate or a layer prompt needs and the
 * prompt line that carries them. Xenomorph subjects are dropped outside xenomorph-canon places.
 */
export function canonResolver(canon) {
  const subjects = canon.subjects;
  const compile = (rules) => rules.map((r) => {
    if (!subjects[r.subject]) throw new Error(`canon-v2.json: rule names unknown subject ${r.subject}`);
    return { ...r, re: r.match ? new RegExp(r.match, "i") : null };
  });
  const plateRules = compile(canon.plateRules), layerRules = compile(canon.layerRules);
  const allowed = (id, xenoOk) => xenoOk || !subjects[id].xeno;
  const pick = (rules, text, bgId, xenoOk, roles = text) => dedupe(rules
    .filter((r) => (r.ids?.includes(bgId) || (r.re && r.re.test(r.scope === "roles" ? roles : text))) && !r.notIds?.includes(bgId))
    .map((r) => r.subject)).filter((id) => allowed(id, xenoOk));
  return {
    /** Subjects of a background plate from its rig, role texts, group and place. */
    plate: (b, roleTexts, xenoOk) => pick(plateRules, `${b.rig} ${roleTexts.join(" ")} group:${b.group} place:${b.place?.resumeLocation ?? ""}:${b.place?.detail ?? ""}`, b.id, xenoOk, roleTexts.join(" ")),
    /**
     * Subjects of an extra, shared element or other isolated layer from its prompt. `full` (lore or Yautja/xenomorph
     * layers) applies every layer rule; any other layer only gets the `anyLayer` rules (species named in the prompt).
     */
    layer: (prompt, xenoOk, full = true) => pick(full ? layerRules : layerRules.filter((r) => r.anyLayer), String(prompt ?? ""), null, xenoOk),
    /** Validates an explicit subject list (actors). */
    check: (ids, who, xenoOk) => {
      for (const id of ids) {
        if (!subjects[id]) throw new Error(`${who}: unknown canon subject ${id}`);
        if (!allowed(id, xenoOk)) throw new Error(`${who}: xenomorph canon subject ${id} outside a xenomorph-canon place`);
      }
      return ids;
    },
    /** One prompt line (no leading newline), empty when no subject applies. */
    line: (ids) => (ids.length ? `${canon.preface} ${ids.map((id) => subjects[id].text).join(" ")}` : "")
  };
}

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
  if (template === "SHEET" || template === "ACTOR") {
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
  // full 16:9 frame layer (plates, cuts, full-frame extras)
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
  const out = isEdit
    ? `\nOutput: same size ${gen[0]}x${gen[1]}, ${transparent ? "PNG with a transparent background (alpha 0 outside the kept part)" : "opaque PNG, fully painted, no transparency"}.`
    : `\nOutput: one ${gen[0]}x${gen[1]} PNG, ${transparent ? "transparent background (alpha), isolated element" : "opaque, fully painted, no transparency"}.`;
  return `${body}\nAvoid: ${avoid.join(", ")}.${out}`;
}

/** Strip the relight prefixes of v2-authoring change texts ("Relight to night: ...", "Day version: ..."). */
export const stripLead = (t) => String(t ?? "").trim()
  .replace(/^(Relight(?: to [^:]{1,40})?|(?:Night|Day|Ship night-cycle|[A-Z][a-z-]+) version|Sky|Far|Mid|Middle|Near|Foreground)\s*:\s*/i, "")
  .replace(/^(Near|Far|Mid|Foreground)\s*:\s*/i, "").trim().replace(/[.\s]+$/, "");
const ROLE_IDS = ["l0-sky", "l1-far", "l2-mid", "l3-near"];
const ROLE_KEY = { "l0-sky": "sky", "l1-far": "far", "l2-mid": "mid", "l3-near": "near" };
const ROLE_NAME = { "l1-far": "the far layer", "l2-mid": "the middle-ground layer", "l3-near": "the foreground layer" };
/** Box of every plate-first role layer: the whole 16:9 frame. */
export const FULL_BOX = [0, 0, 100, 100];
const CUT_AVOID = "moving, rescaling or redrawing the kept part, changed lighting or colours, parts of other depth layers, halo or fringe around the edges, semi-transparent kept areas";
const SKY_CUT_AVOID = "moving or restyling the sky or the ground surface, transparent areas, holes, sky painted over water or ground, buildings, silhouettes, horizon objects";
const ACTOR_MOTION = {
  walk: "in-place walk cycle: the body stays centred in its cell and the legs cycle under it (treadmill); the game moves the sprite across the scene.",
  idle: "idle loop: breathing, small head and limb movements, feet fixed at the anchor.",
  work: "in-place work loop, feet fixed at the anchor.",
  fly: "in-place flight cycle: wing beats and glides, body centred in its cell; the game moves the sprite across the scene.",
  hover: "in-place hover: gentle up-down bob and pulsing lights, centred in its cell; the game moves the sprite.",
  float: "in-place rocking on water, waterline fixed at the anchor; the game moves the sprite.",
  drive: "in-place drive cycle: wheels turning, small suspension bounce, centred in its cell; the game moves the sprite.",
  jump: "jump loop anchored at the water line: rest, leap, fall back, splash."
};
const ACTOR_PIVOT = { fly: "centre of the body", hover: "centre of the body", float: "waterline bottom centre", jump: "water line bottom centre", drive: "wheels bottom centre" };

const runtimeFileFor = (file, variant) => (variant === "night" ? file.replace(/\.webp$/, ".night.webp") : file);
const sourceFor = (bgId, layerId, variant) => `${DIR}/${bgId}/${layerId}${variant === "night" ? ".night" : ""}.png`;
/** Plate-first sources: the plate of a variant and the cuts made from it (distinct names from the v2 per-layer pilots). */
export const plateSource = (bgId, variant) => `${DIR}/${bgId}/plate${variant === "night" ? ".night" : ""}.png`;
const cutSource = (bgId, layerId, variant) => `${DIR}/${bgId}/${layerId}${variant === "night" ? ".night" : ""}.cut.png`;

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
  const canonData = readJson(`${DIR}/canon-v2.json`);
  const canon = canonResolver(canonData);
  const withCanon = (prompt, ids) => (ids.length ? `${prompt}\n${canon.line(ids)}` : prompt);
  /** Lore or Yautja/xenomorph extras and shared elements carry the canon of their subject; others only a named species. */
  const layerCanon = (l, xenoOk) => canon.layer(l.prompt, xenoOk, !!l.lore || /\b(yautja|xenomorph)/i.test(l.prompt ?? ""));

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
    const canonIds = layerCanon(s, false);
    const body = fill(TEMPLATES_V2[tplKey], { ...lay.vars, W: lay.gen[0], H: lay.gen[1], RIG: v1.sharedRig, PROMPT: withCanon(s.prompt, canonIds) });
    const avoid = avoidList([defNeg[s.template]], neg, { lore: !!s.lore, extra: s.negativePrompt, xeno: false });
    return {
      ...s, generated: true, variant: "both", ...(canonIds.length ? { canon: canonIds } : {}),
      gpt: { endpoint: "generations", size: sizeStr(lay.gen), background: "transparent", quality: "high", output_format: "png" },
      fullPrompt: composePrompt(body, avoid, lay.gen, true),
      source: `${DIR}/shared/${s.id}.png`,
      export: { ...lay.export, extract: null },
      output: s.file
    };
  });
  const sharedById = new Map(shared.map((s) => [s.id, s]));

  // ---------- actors (shared actor library) ----------
  const actorsAuth = readJson(`${DIR}/actors-v2.json`);
  const ACTOR_RIG = "Neutral even lighting, soft key light from upper right, desaturated values with clear structure: the game tints and dims the sprite per scene and per day or night.";
  const actorLib = actorsAuth.library.map((x) => {
    if (x.shared) {
      const s = sharedById.get(x.shared);
      if (!s?.generated) throw new Error(`actors-v2.json: ${x.id} refers to unknown shared ${x.shared}`);
      return { ...x, generated: false, frames: s.frames, cell: s.cell, fps: s.animation?.fps ?? 6, loop: s.animation?.loop ?? "loop", file: s.file };
    }
    const pivot = x.pivot ?? ACTOR_PIVOT[x.motion] ?? "feet bottom centre";
    const lay = layoutFor({ template: "ACTOR", frames: x.frames, cell: x.cell, pivot });
    const canonIds = canon.check(x.canon ?? [], `actors-v2.json: ${x.id}`, !!x.xeno);
    const CANON = canonIds.length ? `\n${canon.line(canonIds)}` : "";
    const body = fill(TEMPLATES_V2.ACTOR, { ...lay.vars, W: lay.gen[0], H: lay.gen[1], MOTION: ACTOR_MOTION[x.motion], RIG: ACTOR_RIG, PROMPT: x.prompt, CANON });
    const avoid = avoidList(["NEG-SHEET"], neg, { lore: !!x.lore, extra: "film character, recognisable person, scenery behind the actor, ground plane, several different actors", xeno: !x.xeno });
    return {
      ...x, pivot, loop: x.loop ?? "loop", generated: true, template: "ACTOR",
      gpt: { endpoint: "generations", size: sizeStr(lay.gen), background: "transparent", quality: "high", output_format: "png" },
      fullPrompt: composePrompt(body, avoid, lay.gen, true),
      source: `${DIR}/actors/${x.id}.png`, export: lay.export, file: `public/game/main-menu/v1/actors/${x.id}.sheet.webp`
    };
  });
  const actorById = new Map(actorLib.map((x) => [x.id, x]));
  const round2 = (n) => Math.round(n * 100) / 100;
  function actorLayer(bgId, p, i, runtime) {
    const ac = actorById.get(p.actor);
    if (!ac) throw new Error(`actors-v2.json: ${bgId} uses unknown actor ${p.actor}`);
    if (ac.xeno && !XENO_OK.has(bgId)) throw new Error(`actors-v2.json: ${bgId} is not a xenomorph-canon place (${p.actor})`);
    const h = p.scale, w = round2(h * (ac.cell[0] / ac.cell[1]) * RUNTIME[1] / RUNTIME[0]);
    const path = p.path ? { ...p.path, dir: p.path.toX >= p.path.fromX ? "right" : "left" } : undefined;
    const lo = path ? Math.min(path.fromX, path.toX) : p.x, hi = path ? Math.max(path.fromX, path.toX) : p.x;
    return {
      id: `ac${i + 1}-${ac.id.slice(3)}`, role: "actor", actor: ac.id, variant: "both", generated: false, file: ac.file,
      box: [p.x, round2(p.groundY - h), w, h], depth: p.depth,
      animation: { type: "sheet", frames: ac.frames, fps: ac.fps, loop: ac.loop },
      placement: { groundY: p.groundY, xRange: [lo, round2(Math.min(100, hi + w))], scale: h, anchor: ac.pivot ?? "feet bottom centre" },
      ...(path ? { path } : {}),
      visibleIn: p.visibleIn ?? ["day", "night"], runtime
    };
  }

  // ---------- backgrounds (plate-first) ----------
  const rootContent = (bgId, r) => {
    const l = byId.get(bgId).layers.find((x) => x.id === r);
    if (l.template === "EDIT") return rootContent(l.derivedFrom.split("/")[0], r);
    if (l.reuse) return rootContent(l.reuse.split("/")[0], r);
    return l.prompt;
  };
  /** Background owning the day plate of `id` (a night-base pair borrows its sibling's). */
  const dayPlateOwner = (id) => { const x = auth.backgrounds[id]; return x.pair && x.base === "night" ? x.pair : id; };
  const moodLabel = (variant) => (/night/.test(variant) ? "at night" : `in a ${variant.replace(/-/g, " ")} mood`);
  const plateAvoid = (b, xeno) => avoidList(["NEG-COMMON"], neg, { lore: b.layers.some((l) => ROLE.test(l.id) && l.lore), extra: "", xeno });

  const backgrounds = v1.backgrounds.map((b) => {
    const a = auth.backgrounds[b.id];
    if (!a) throw new Error(`v2-authoring.json: missing ${b.id}`);
    const base = a.base, other = base === "day" ? "night" : "day";
    const xeno = !XENO_OK.has(b.id);
    const sv = sceneVerify(a.src);
    const roleV1 = Object.fromEntries(ROLE_IDS.map((r) => [r, b.layers.find((l) => l.id === r)]));
    const derivedLayer = ROLE_IDS.map((r) => roleV1[r]).find((l) => l.template === "EDIT" || l.reuse);
    const derivedFrom = derivedLayer ? (derivedLayer.derivedFrom ?? derivedLayer.reuse).split("/")[0] : null;
    /** Rig + per-depth texts describing variant v of this background. */
    const texts = (v) => {
      if (v === base) return { rig: b.rig, ...Object.fromEntries(ROLE_IDS.map((r) => [ROLE_KEY[r], roleV1[r].reuse ? "unchanged" : roleV1[r].prompt])) };
      const t = { rig: a.rig };
      for (const r of ROLE_IDS) {
        const k = ROLE_KEY[r];
        if (a[k]) t[k] = a[k];
        else if (roleV1[r].reuse) t[k] = "unchanged";
        else throw new Error(`v2-authoring.json: ${b.id} lacks '${k}'`);
      }
      return t;
    };
    const runtime = (emissive) => (base === "day" ? { night: { brightness: emissive ? 1 : 0.55 } } : { day: { brightness: 1, opacity: emissive ? 0.5 : 1 } });

    // plates owned by this background
    const plates = [];
    const owned = a.pair ? [base] : ["day", "night"];
    // canon of a newly painted plate (edits keep the painting, so they carry none)
    const plateCanon = canon.plate(b, ROLE_IDS.map((r) => rootContent(b.id, r)), !xeno);
    const plateLine = (variant, template, t, label, input, derived) => {
      const canonIds = template === "PLATE" ? plateCanon : [];
      const vars = { RIG: t.rig, LABEL: label, SKY: t.sky, FAR: t.far, MID: t.mid, NEAR: t.near, CANON: canonIds.length ? `\n${canon.line(canonIds)}` : "" };
      // edits keep a leading "Relight:" word only through the RIG/LABEL; every depth text loses its prefix and final period
      for (const k of ["SKY", "FAR", "MID", "NEAR"]) vars[k] = stripLead(vars[k]);
      const isEdit = template === "PLATE-EDIT";
      return {
        id: "plate", role: "plate", variant, generated: true, template, rig: t.rig, derivedFrom: derived ?? undefined, ...(canonIds.length ? { canon: canonIds } : {}),
        gpt: { endpoint: isEdit ? "edits" : "generations", size: sizeStr(GEN), background: "opaque", quality: "high", output_format: "png", ...(input ? { inputImage: input } : {}) },
        fullPrompt: composePrompt(fill(TEMPLATES_V2[template], vars), plateAvoid(b, xeno), GEN, false, isEdit),
        source: plateSource(b.id, variant), export: null, file: null
      };
    };
    if (owned.includes("day")) {
      const t = texts("day");
      if (derivedFrom) plates.push(plateLine("day", "PLATE-EDIT", t, base === "day" ? moodLabel(b.variant) : "by day", plateSource(dayPlateOwner(derivedFrom), "day"), `${dayPlateOwner(derivedFrom)}/plate@day`));
      else plates.push(plateLine("day", "PLATE", t, "", null, null));
    }
    if (owned.includes("night")) {
      const from = a.pair ? dayPlateOwner(a.pair) : b.id;
      plates.push(plateLine("night", "PLATE-EDIT", texts("night"), "at night", plateSource(from, "day"), `${from}/plate@day`));
    }

    const layers = [];
    for (const r of ROLE_IDS) {
      const l = roleV1[r];
      const common = { id: r, role: r.slice(3), box: [...FULL_BOX], v1Box: l.box, depth: l.depth, animation: l.animation };
      for (const k of ["tint", "tints", "opacity", "mirror", "scale", "overlay", "lore"]) if (l[k] !== undefined) common[k] = l[k];
      for (const v of [base, other]) {
        if (!owned.includes(v)) { layers.push({ ...common, variant: v, reuse: `${a.pair}/${r}@${v}`, generated: false, file: reuseFile(`${a.pair}/${r}`, v) }); continue; }
        if (l.reuse) { layers.push({ ...common, variant: v, reuse: `${l.reuse}@${v}`, generated: false, file: reuseFile(l.reuse, v) }); continue; }
        const sky = r === "l0-sky";
        const vt = texts(v)[ROLE_KEY[r]];
        const content = v === base || vt === "unchanged" ? rootContent(b.id, r) : vt;
        const what = sky ? stripLead(texts(v).sky) : `${ROLE_NAME[r]} — ${stripLead(content)} —`;
        const input = plateSource(b.id, v);
        const avoid = avoidList([], neg, { lore: !!l.lore, extra: sky ? SKY_CUT_AVOID : CUT_AVOID, xeno });
        layers.push({
          ...common, variant: v, generated: true, template: sky ? "CUT-SKY" : "CUT", cutFrom: `${b.id}/plate@${v}`,
          gpt: { endpoint: "edits", size: sizeStr(GEN), background: sky ? "opaque" : "transparent", quality: "high", output_format: "png", inputImage: input },
          fullPrompt: composePrompt(fill(TEMPLATES_V2[sky ? "CUT-SKY" : "CUT"], { WHAT: what }), avoid, GEN, !sky, true),
          source: cutSource(b.id, r, v),
          export: { kind: "frame", band: frameBand, resize: RUNTIME, extract: null },
          file: runtimeFileFor(l.file, v)
        });
      }
    }

    for (const l of b.layers) {
      if (ROLE.test(l.id)) continue;
      const key = `${b.id}/${l.id}`;
      const common = { id: l.id, role: l.ref ? "shared-ref" : "extra", box: l.box, depth: l.depth, animation: l.animation };
      for (const k of ["tint", "tints", "opacity", "mirror", "scale", "instances", "overlay", "lore", "frames", "cell", "pivot", "grid", "tileable", "size"]) if (l[k] !== undefined) common[k] = l[k];
      // extras and shared refs: one art for both variants, runtime lighting per variant
      const emissive = l.ref ? (EMISSIVE_SHARED.has(l.ref) || (l.ref === "sh-01-particles" && /ember|firefl|spore|glint/.test(l.animation?.cell ?? ""))) : emissiveRe.test(l.id + " " + (l.prompt ?? ""));
      const visibleIn = dayOnly.has(key) ? ["day"] : nightOnly.has(key) ? ["night"] : ["day", "night"];
      if (l.ref) { layers.push({ ...common, variant: "both", ref: l.ref, visibleIn, runtime: runtime(emissive), generated: false }); continue; }
      if (l.reuse) { layers.push({ ...common, variant: "both", reuse: l.reuse, visibleIn, runtime: runtime(emissive), generated: false, file: reuseFile(l.reuse, "day") }); continue; }
      layers.push({ ...genExtra(b, l, b.rig, common, xeno), visibleIn, runtime: runtime(emissive) });
    }
    (actorsAuth.backgrounds[b.id] ?? []).forEach((p, i) => layers.push(actorLayer(b.id, p, i, runtime(false))));

    return {
      id: b.id, group: b.group,
      menuSceneKey: a.key,
      menuPlaceKey: a.placeKey ?? a.key,
      sceneKeySource: { ...sv, token: a.src ? a.src[1] : null },
      place: b.place,
      v1Variant: b.variant, mood: b.mood, intent: b.intent,
      baseLighting: base,
      nightPolicy: a.pair ? `pair:${a.pair}` : base === "day" ? "authored-night-counterpart" : "authored-day-counterpart",
      rigs: { [base]: b.rig, [other]: a.pair ? byId.get(a.pair).rig : a.rig },
      derivedFrom: derivedFrom,
      reference: b.reference ?? null,
      pilot: pilotSet.has(b.id),
      plates,
      layers
    };
  });

  function reuseFile(ref, variant) {
    const [bg, layer] = ref.split("/");
    const l = byId.get(bg).layers.find((x) => x.id === layer);
    return ROLE.test(layer) ? runtimeFileFor(l.file, variant) : l.file;
  }

  /** Separately generated extra (one art for day and night). */
  function genExtra(b, l, rig, common, xeno) {
    const template = l.template;
    const transparent = template !== "PLATE";
    const lay = layoutFor(l);
    const tplKey = lay.template ?? template;
    const canonIds = layerCanon(l, !xeno);
    const body = fill(TEMPLATES_V2[tplKey], { ...lay.vars, W: lay.gen[0], H: lay.gen[1], RIG: rig, PROMPT: withCanon(l.prompt, canonIds) });
    const avoid = avoidList([defNeg[template]], neg, { lore: !!l.lore, extra: l.negativePrompt, xeno });
    // GPT Image ignores the requested placement of an isolated element: trim it and fit it in its box (see exportLine).
    const exp = lay.export.kind === "frame" ? { ...lay.export, extract: boxPx(l.box), fit: "trim-contain" } : lay.export;
    return {
      ...common, variant: "both", generated: true, template: tplKey, rig, prompt: l.prompt, ...(canonIds.length ? { canon: canonIds } : {}),
      gpt: { endpoint: "generations", size: sizeStr(lay.gen), background: transparent ? "transparent" : "opaque", quality: "high", output_format: "png" },
      fullPrompt: composePrompt(body, avoid, lay.gen, transparent),
      source: sourceFor(b.id, l.id, "day"), export: exp, file: l.file
    };
  }

  // ---------- queue ----------
  const mk = (id, pilot, backgroundId, layerId, variant, x, output) => ({
    id, pilot, backgroundId, layerId, variant, endpoint: x.gpt.endpoint,
    prompt: x.fullPrompt, size: x.gpt.size, background: x.gpt.background, quality: "high", output_format: "png", n: 1,
    inputImage: x.gpt.inputImage ?? null, dependsOn: [], source: x.source, export: x.export, output
  });
  const usedBy = (bgs, pick) => dedupe(bgs.flatMap((b) => b.layers.map(pick).filter(Boolean)));
  const section = (bgs, pilot) => {
    const out = [];
    for (const v of ["day", "night"]) for (const b of bgs) for (const p of b.plates) if (p.variant === v) out.push(mk(`${b.id}/plate@${v}`, pilot, b.id, "plate", v, p, null));
    for (const v of ["day", "night"]) for (const b of bgs) for (const l of b.layers) if (l.generated && l.variant === v) out.push(mk(`${b.id}/${l.id}@${v}`, pilot, b.id, l.id, v, l, l.file));
    for (const b of bgs) for (const l of b.layers) if (l.generated && l.variant === "both") out.push(mk(`${b.id}/${l.id}@both`, pilot, b.id, l.id, "both", l, l.file));
    return out;
  };
  const sharedLine = (s, pilot) => mk(`shared/${s.id}`, pilot, null, s.id, "both", { ...s, gpt: s.gpt }, s.output);
  const actorLine = (x, pilot) => mk(`actors/${x.id}`, pilot, null, x.id, "both", x, x.file);
  const pilotBgs = backgrounds.filter((b) => b.pilot);
  const pilotShared = new Set(usedBy(pilotBgs, (l) => l.ref).filter((id) => sharedById.get(id)?.generated));
  const pilotActors = new Set(usedBy(pilotBgs, (l) => l.actor));
  // actors aliasing a shared sheet pull that sheet into the pilot set
  for (const id of pilotActors) { const x = actorById.get(id); if (x.shared) pilotShared.add(x.shared); }
  const ordered = [
    ...section(pilotBgs, true),
    ...[...pilotShared].sort().map((id) => sharedLine(sharedById.get(id), true)),
    ...actorLib.filter((x) => x.generated && pilotActors.has(x.id)).map((x) => actorLine(x, true)),
    ...section(backgrounds.filter((b) => !b.pilot), false),
    ...shared.filter((s) => s.generated && !pilotShared.has(s.id)).map((s) => sharedLine(s, false)),
    ...actorLib.filter((x) => x.generated && !pilotActors.has(x.id)).map((x) => actorLine(x, false))
  ];
  // stable topological pass: a line waits until the line producing its inputImage is placed
  const producer = new Map(ordered.map((x) => [x.source, x]));
  const lines = [], placed = new Set(), waiting = new Map();
  const place = (x) => {
    lines.push(x); placed.add(x.source);
    const next = waiting.get(x.source) ?? [];
    waiting.delete(x.source);
    next.forEach(place);
  };
  for (const x of ordered) {
    if (x.inputImage && !producer.has(x.inputImage)) throw new Error(`${x.id}: input ${x.inputImage} is produced by no queue line`);
    if (x.inputImage && !placed.has(x.inputImage)) { const w = waiting.get(x.inputImage) ?? []; w.push(x); waiting.set(x.inputImage, w); continue; }
    place(x);
  }
  if (waiting.size) throw new Error(`queue: unresolved inputs ${[...waiting.keys()].join(", ")}`);
  for (const x of lines) if (x.inputImage) x.dependsOn = [producer.get(x.inputImage).id];
  lines.forEach((x, i) => { x.seq = i + 1; });

  // ---------- counts ----------
  const gen = backgrounds.flatMap((b) => b.layers.filter((l) => l.generated));
  const plateList = backgrounds.flatMap((b) => b.plates);
  const pilotLines = lines.filter((x) => x.pilot);
  const counts = {
    plates: plateList.length,
    platesDay: plateList.filter((p) => p.variant === "day").length,
    platesNight: plateList.filter((p) => p.variant === "night").length,
    cuts: gen.filter((l) => l.template === "CUT" || l.template === "CUT-SKY").length,
    skyCuts: gen.filter((l) => l.template === "CUT-SKY").length,
    extrasBothVariants: gen.filter((l) => l.variant === "both").length,
    sharedImages: shared.filter((s) => s.generated).length,
    sharedShaders: shared.filter((s) => !s.generated).length,
    actorsGenerated: actorLib.filter((x) => x.generated).length,
    actorsFromShared: actorLib.filter((x) => !x.generated).length,
    actorPlacements: backgrounds.reduce((n, b) => n + b.layers.filter((l) => l.role === "actor").length, 0),
    total: lines.length,
    pilotRequests: pilotLines.length,
    pilotPlates: pilotLines.filter((x) => x.layerId === "plate").length,
    pilotCuts: pilotLines.filter((x) => x.backgroundId && ROLE.test(x.layerId)).length,
    pilotExtras: pilotLines.filter((x) => x.backgroundId && x.layerId !== "plate" && !ROLE.test(x.layerId)).length,
    pilotShared: pilotLines.filter((x) => x.id.startsWith("shared/")).length,
    pilotActors: pilotLines.filter((x) => x.id.startsWith("actors/")).length,
    edits: lines.filter((x) => x.endpoint === "edits").length,
    generations: lines.filter((x) => x.endpoint === "generations").length
  };

  const keys = backgrounds.map((b) => ({ id: b.id, menuSceneKey: b.menuSceneKey, verified: b.sceneKeySource.verified, codeRef: b.sceneKeySource.codeRef }));

  const manifest = {
    version: 2,
    name: "Main-menu backgrounds - GPT Image plan (day + night, plate-first, living actors)",
    createdOn: "2026-12-05",
    status: "prompt-only; nothing generated yet",
    derivedFrom: `${DIR}/manifest.v1.json (unchanged)`,
    doc: `${DIR}/PILOTES_GPT_IMAGE.md`,
    builtBy: "scripts/build-menu-backgrounds-v2.mjs (do not hand-edit: change v2-authoring.json, actors-v2.json, canon-v2.json or manifest.v1.json and rebuild)",
    generator: {
      tool: "ChatGPT image generation / OpenAI Images API (GPT Image); repo convention image_gen.imagegen (art-source/clan-ship-v1/generation.json)",
      apiModelDefault: "gpt-image-2.6-flare (scripts/generate-menu-backgrounds-v2.mjs --model; gpt-image-2 rejects background=transparent)",
      nativeSizes: NATIVE_SIZES.map(sizeStr),
      negativePrompts: "GPT Image has no negative-prompt field: negatives are folded into each fullPrompt as one plain 'Avoid: ...' sentence.",
      transparency: "plates, plate edits and the l0-sky cut are opaque; l1-l3 cuts, extras, shared elements and actors request background=transparent + PNG.",
      sources: "PNG sources are not in git (.gitignore); scripts/generate-menu-backgrounds-v2.mjs records path -> sha256, bytes, model, created in art-source/main-menu-backgrounds-v1/sources.sha256.json (committed).",
      quality: "high"
    },
    pipeline: {
      plateFirst: "per background and variant: one opaque plate (day: generations, or an edit of the source background's day plate for derived moods; night: edit of the day plate), then four edits of that plate: l0-sky (opaque clean backdrop: sky, haze and the bare water/ground/floor surface, raised elements removed, so it fills any hole the nearer cuts leave without floating islands), l1-far, l2-mid, l3-near (transparent, pixel-aligned). Plates are sources only (no runtime file).",
      frame: "full-frame layers are generated 1536x1024, cropped to the central 16:9 band (left 0, top 80, 1536x864) and upscaled x1.6667 to 2560x1440 (Lanczos3). Role layers stay full frame (box [0,0,100,100]). Separately generated full-frame extras (export.fit = trim-contain) are trimmed to their painted pixels and fitted into their box (box % of 2560x1440, top-left anchor). WebP.",
      band: "sized single images / tiles: native canvas with the closest aspect, centred band of the runtime aspect cropped, resized to the runtime size.",
      sheet: "sprite sheets are generated as a grid on a native canvas, then each cell is cut, fitted (contain, aligned to the pivot) into the runtime cell and re-packed into one horizontal strip <frames x cell>.",
      edits: "POST /v1/images/edits multipart (image[] = input PNG, model, prompt, size, quality, background, output_format); input_fidelity is not sent. Every edit depends on the line producing its input (dependsOn); queue order guarantees it.",
      actors: "living actors (characters, animals, vehicles) come from actorLibrary: isolated in-place sprite sheets generated once and reused; each background places 1-3 of them (layers role=actor: box from placement, optional path for the renderer to move walkers, visibleIn day/night).",
      webp: "quality 90, alphaQuality 100, effort 5 (sharp, already in node_modules).",
      runtimeSize: RUNTIME
    },
    conventions: {
      ...v1.conventions,
      variants: "every background has a day and a night variant. Role layers l0-sky, l1-far, l2-mid, l3-near have distinct art per variant (file <layer>.webp = day, <layer>.night.webp = night), all cut from that variant's plate and full frame (box [0,0,100,100]; v1Box keeps the v1 box for reference). Extras, shared refs and actors are one art for both variants with runtime lighting (runtime.night / runtime.day, visibleIn). baseLighting tells which variant the v1 art describes; nightPolicy pair:<id> means the other variant is the sibling background's art.",
      menuSceneKey: "<resumeLocation>:<detail>[:<alternate mood>] (or <detail> when resumeLocation is null), lowercase segments joined by - or :, max 64 chars: the grammar of isMenuSceneKeyV1. The game saves the place key it derives from its state; a background whose key extends it (alternate mood, e.g. homeworld:port:night) is reached by prefix match; menuPlaceKey is that shared place key. resumeLocation stays the fallback when no key matches.",
      file: "public/game/main-menu/v1/<id lowercase>/<layer id>.webp (day) | <layer id>.night.webp (night) | <layer id>.sheet.webp (sheets); shared: public/game/main-menu/v1/shared/<sh id>.webp; actors: public/game/main-menu/v1/actors/<ac id>.sheet.webp; sources: art-source/main-menu-backgrounds-v1/<ID>/plate[.night].png, <ID>/<layer id>[.night].cut.png, <ID>/<extra id>.png, shared/<sh id>.png, actors/<ac id>.png",
      selection: "1) exact menuSceneKey, then its shorter ':' prefixes, 2) backgrounds sharing menuPlaceKey (alternates by stable seed = slot id + savedAt, filtered by place.when), 3) place.resumeLocation, 4) MMB-001. Then show the day or the night files of the chosen background (rule owned by the menu integration)."
    },
    templates: TEMPLATES_V2,
    negativeBases: { ...neg, "LORE-GUARD": LORE_GUARD, "XENO-GUARD": XENO_GUARD },
    xenoCanonBackgrounds: [...XENO_OK],
    canon: { source: `${DIR}/canon-v2.json`, preface: canonData.preface, subjects: canonData.subjects },
    sharedRig: v1.sharedRig,
    pilots: auth.pilots,
    pilotSiblings: [...pilotSet].filter((x) => !auth.pilots.includes(x)),
    counts,
    menuSceneKeys: keys,
    sharedLibrary: shared,
    actorLibrary: actorLib,
    backgrounds
  };
  return { manifest, lines, counts, keys };
}

// ---------- PILOTES_GPT_IMAGE.md ----------
function exportText(e, out) {
  if (!e) return "aucun export (plaque source, sert d'entrée aux découpes)";
  if (e.kind === "frame") {
    const ex = e.extract ? (e.fit === "trim-contain" ? `, rogner au contenu peint puis l'ajuster (contain) dans la boîte ${e.extract.width}x${e.extract.height} à (${e.extract.left}, ${e.extract.top})` : `, then crop the box left ${e.extract.left}, top ${e.extract.top}, ${e.extract.width}x${e.extract.height}`) : " (plein cadre)";
    return `crop ${e.band.width}x${e.band.height} at (${e.band.left}, ${e.band.top}) -> resize 2560x1440 (Lanczos)${ex} -> WebP \`${out}\``;
  }
  if (e.kind === "band") return `crop ${e.band.width}x${e.band.height} at (${e.band.left}, ${e.band.top}) -> resize ${e.size[0]}x${e.size[1]} -> WebP \`${out}\``;
  return `cut ${e.grid.cols}x${e.grid.rows} cells of ${e.grid.cellW}x${e.grid.cellH}, fit each into ${e.cell[0]}x${e.cell[1]} (aligned ${e.align}), re-pack ${e.frames} frames in one row ${e.size[0]}x${e.size[1]} -> WebP \`${out}\``;
}

function stepBlock(out, n, x) {
  out.push(`### ${n}. ${x.id} — ${x.variant === "both" ? "jour + nuit" : x.variant}`, "");
  out.push(`- Mode : ${x.endpoint === "edits" ? `**édition** — joindre \`${x.inputImage}\`` : "nouvelle image"} · taille ${x.size} · fond **${x.background}** · qualité high · PNG${x.dependsOn?.length ? ` · après \`${x.dependsOn[0]}\`` : ""}`);
  out.push(`- Source : \`${x.source}\``, `- Export : ${exportText(x.export, x.output)}`, "", "```text", x.prompt, "```", "");
}

function pilotDoc(manifest, lines) {
  const out = [];
  const auth = readJson(`${DIR}/v2-authoring.json`);
  const c = manifest.counts;
  out.push("# Pilotes GPT Image — fonds du menu principal (jour + nuit, plaque d'abord, acteurs vivants)", "");
  out.push("Fichier généré par `node scripts/build-menu-backgrounds-v2.mjs` à partir de `manifest.v1.json` (inchangé), de `v2-authoring.json` et de `actors-v2.json`. Ne pas éditer à la main : modifier la source et relancer.", "");
  out.push("Les prompts sont en anglais et **autonomes** : chaque bloc se colle tel quel dans ChatGPT (génération d'image) ou part dans l'API Images. Les négatifs sont repliés en une phrase « Avoid: … » (GPT Image n'a pas de champ négatif).", "");
  out.push("## Méthode : la plaque d'abord", "");
  out.push("Générer chaque calque séparément donnait des vignettes indépendantes et des empilements incohérents (`production/qa/evidence/main-menu-pilots-20261205/mmb-098-day.png`). L'essai « plaque d'abord » a fonctionné (`mmb-001-plate-first-test.png`) : on peint la scène entière, puis on en découpe les calques.", "");
  out.push("1. **Plaque de jour** : une image opaque 1536×1024 de toute la scène (`generations`). Pour une ambiance dérivée d'un autre fond (orage, aube…), édition de la plaque de jour de ce fond.");
  out.push("2. **Plaque de nuit** : édition de la plaque de jour « Same scene, same framing, at night » (opaque). Les paires (MMB-002 = nuit de MMB-001, MMB-019 de MMB-018, MMB-063 de MMB-062) : la plaque de nuit appartient au fond de nuit et part de la plaque de jour du fond de jour.");
  out.push("3. **Découpes** de chaque plaque (`edits`, l'image jointe est la plaque) : `l0-sky` opaque (ciel et brume seuls, tout ce qui est sous l'horizon remplacé par le ciel : il bouche les trous laissés entre les plans), `l1-far`, `l2-mid`, `l3-near` transparents, alignés au pixel.");
  out.push("4. **Exporter** : bande centrale 16:9 (1536×864 à y = 80), agrandie en 2560×1440 (Lanczos), WebP qualité 90. Les calques de rôle restent **plein cadre** (boîte [0, 0, 100, 100]). Seuls les éléments propres générés à part sont rognés à leur contenu et ajustés dans leur boîte.");
  out.push("5. **Éléments animés, bibliothèque partagée et acteurs** : générés à part, isolés sur fond transparent (planches de sprites).");
  out.push("6. **Canon visuel** (`canon-v2.json`) : les plaques peintes (`generations`), les acteurs et les éléments yautja ou xénomorphes reçoivent une ligne « House design of Yautja: The Long Hunt » (designs originaux créés pour ce jeu, jamais copiés d’un film : anatomie, équipement par rang, chiens, vaisseaux, architecture, créatures Kainde Amedha, époques humaines), sourcée dans la Bible (les films ne servent que de provenance lore) ; les éditions (nuit, ambiances) et les découpes n'en portent pas. Les sujets xénomorphes restent limités aux lieux canon.", "");
  out.push("Modèle par défaut : `gpt-image-2.6-flare` (`gpt-image-2` refuse `background: transparent`). Édition : `POST /v1/images/edits` multipart avec `image[]`, sans `input_fidelity`.", "");
  out.push("Via l'API : `node scripts/generate-menu-backgrounds-v2.mjs --pilots --dry-run` (affiche), puis sans `--dry-run` avec `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt OPENAI_API_KEY=proxy-injected` derrière le proxy. Les PNG sources restent hors de git ; leurs empreintes vont dans `sources.sha256.json` (versionné).", "");
  out.push("## Acteurs vivants", "");
  out.push(`Chaque fond place 1 à 3 acteurs (personnages, animaux, véhicules) tirés d'une bibliothèque commune (\`actors-v2.json\`) : ${c.actorsGenerated} planches générées + ${c.actorsFromShared} reprises de la bibliothèque partagée, ${c.actorPlacements} placements. Un acteur porte sa ligne de sol (y %), sa plage en x, son échelle (hauteur en % du cadre), sa planche (images, fps, boucle), un trajet facultatif (de x % à x %, durée, sens, pause) et ses moments (jour, nuit). Le dessin est de profil vers la droite ; le moteur le retourne pour un trajet vers la gauche.`, "");
  out.push("## Ordre et volumes", "");
  out.push(`- Requêtes pilotes : **${c.pilotRequests}** = ${c.pilotPlates} plaques + ${c.pilotCuts} découpes + ${c.pilotExtras} éléments propres + ${c.pilotShared} éléments partagés + ${c.pilotActors} acteurs, toutes en tête de \`generation-queue.v2.jsonl\` (plaques, puis découpes, puis le reste).`);
  out.push(`- Lot complet : ${c.total} requêtes = ${c.plates} plaques (${c.platesDay} jour, ${c.platesNight} nuit) + ${c.cuts} découpes (dont ${c.skyCuts} ciels) + ${c.extrasBothVariants} éléments propres + ${c.sharedImages} éléments partagés (+ ${c.sharedShaders} shaders sans image) + ${c.actorsGenerated} acteurs. ${c.generations} générations, ${c.edits} éditions.`, "");
  const pilotLib = lines.filter((x) => x.pilot && x.backgroundId === null);
  out.push("## Éléments partagés et acteurs nécessaires aux pilotes", "");
  out.push("Générés une seule fois, teintés à l'exécution (pas de version nuit). Les prompts complets sont dans la file (`id` = `shared/<sh-id>` ou `actors/<ac-id>`).", "");
  for (const s of pilotLib) {
    const users = manifest.backgrounds.filter((b) => b.pilot && b.layers.some((l) => l.ref === s.layerId || l.actor === s.layerId || (l.actor && manifest.actorLibrary.find((a) => a.id === l.actor)?.shared === s.layerId))).map((b) => b.id);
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
    const acts = group.flatMap((g) => g.layers.filter((l) => l.role === "actor").map((l) => `${g.id}/${l.id} (${l.actor}, sol ${l.placement.groundY} %, x ${l.placement.xRange.join("–")} %, échelle ${l.placement.scale} %${l.path ? `, trajet ${l.path.fromX}→${l.path.toX} % en ${l.path.s} s ${l.path.loop}` : ""}${l.visibleIn.length < 2 ? `, ${l.visibleIn[0]} seulement` : ""})`));
    if (acts.length) out.push(`- Acteurs : ${acts.join(" · ")}`);
    if (b.nightPolicy.startsWith("pair:")) out.push(`- La nuit de ${b.id} est la plaque de nuit de ${b.nightPolicy.slice(5)} (édition de la plaque de jour de ${b.id}) et ses découpes : ce sont les étapes « night » ci-dessous.`);
    out.push("");
    let n = 0;
    for (const g of group) for (const x of lines.filter((l) => l.backgroundId === g.id)) stepBlock(out, ++n, x);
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
