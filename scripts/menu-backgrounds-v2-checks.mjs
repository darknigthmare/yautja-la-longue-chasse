/**
 * Pure validators for manifest.v2.json + generation-queue.v2.jsonl of the main-menu backgrounds.
 * Each returns a list of error strings (empty = valid). No I/O: callers pass parsed data.
 * Used by scripts/build-menu-backgrounds-v2.mjs and tests/main-menu-backgrounds-v2.test.mjs.
 */

/** Native GPT Image sizes. */
export const NATIVE = new Set(["1536x1024", "1024x1536", "1024x1024"]);
const ROLE = /^l[0-3]-/;

/** Exactly 100 backgrounds with ids MMB-001..MMB-100. */
export function checkBackgroundCount(m) {
  const errs = [];
  if (!Array.isArray(m?.backgrounds)) return ["backgrounds is not an array"];
  if (m.backgrounds.length !== 100) errs.push(`expected 100 backgrounds, got ${m.backgrounds.length}`);
  m.backgrounds.forEach((b, i) => { const want = `MMB-${String(i + 1).padStart(3, "0")}`; if (b.id !== want) errs.push(`background #${i + 1} is ${b.id}, expected ${want}`); });
  return errs;
}

/** Every role layer (l0-l3) exists exactly once in day and once in night, and the two use different files. */
export function checkDayNightPairs(m) {
  const errs = [];
  for (const b of m.backgrounds) {
    const roles = new Map();
    for (const l of b.layers) {
      if (!ROLE.test(l.id)) continue;
      if (l.variant !== "day" && l.variant !== "night") { errs.push(`${b.id}/${l.id}: role layer variant must be day|night, got ${l.variant}`); continue; }
      const e = roles.get(l.id) ?? {};
      if (e[l.variant]) errs.push(`${b.id}/${l.id}: duplicate ${l.variant}`);
      e[l.variant] = l; roles.set(l.id, e);
    }
    for (const r of ["l0-sky", "l1-far", "l2-mid", "l3-near"]) {
      const e = roles.get(r);
      if (!e?.day) errs.push(`${b.id}/${r}: missing day`);
      if (!e?.night) errs.push(`${b.id}/${r}: missing night counterpart`);
      if (e?.day && e?.night && e.day.file === e.night.file) errs.push(`${b.id}/${r}: day and night share ${e.day.file}`);
      if (e?.night && !/\.night\.webp$/.test(e.night.file ?? "")) errs.push(`${b.id}/${r}: night file must end with .night.webp`);
    }
    for (const l of b.layers) if (!ROLE.test(l.id) && l.variant !== "both") errs.push(`${b.id}/${l.id}: non-role layer must be variant both`);
  }
  return errs;
}

/** Generated images (plates, layers, shared, actors) have unique runtime files and unique source PNGs. */
export function checkUniqueFiles(m) {
  const errs = [];
  const files = new Map(), sources = new Map();
  const add = (map, key, who, kind) => { if (!key) return errs.push(`${who}: missing ${kind}`); if (map.has(key)) errs.push(`${kind} ${key} used by ${map.get(key)} and ${who}`); else map.set(key, who); };
  for (const s of m.sharedLibrary) if (s.generated) { add(files, s.output, s.id, "file"); add(sources, s.source, s.id, "source"); }
  for (const a of m.actorLibrary ?? []) if (a.generated) { add(files, a.file, a.id, "file"); add(sources, a.source, a.id, "source"); }
  for (const b of m.backgrounds) {
    for (const p of b.plates ?? []) add(sources, p.source, `${b.id}/plate@${p.variant}`, "source");
    for (const l of b.layers) if (l.generated) { const who = `${b.id}/${l.id}@${l.variant}`; add(files, l.file, who, "file"); add(sources, l.source, who, "source"); }
  }
  return errs;
}

const FULL = (box) => Array.isArray(box) && box.length === 4 && box[0] === 0 && box[1] === 0 && box[2] === 100 && box[3] === 100;
/**
 * Plate-first contract: every role layer is full frame; each generated role layer is an edit of its own
 * background's plate for the same variant (l0-sky opaque, l1-l3 transparent, no box crop at export);
 * night plates are edits of a day plate; a variant without its own plate takes all its role layers from elsewhere.
 */
export function checkPlateFirst(m) {
  const errs = [];
  const plateSources = new Map();
  for (const b of m.backgrounds) for (const p of b.plates ?? []) plateSources.set(p.source, { bg: b.id, variant: p.variant });
  for (const b of m.backgrounds) {
    const plates = b.plates ?? [];
    for (const p of plates) {
      if (p.gpt?.background !== "opaque") errs.push(`${b.id}/plate@${p.variant}: plate must be opaque`);
      if (p.variant === "night") {
        const src = plateSources.get(p.gpt?.inputImage);
        if (p.gpt?.endpoint !== "edits" || !src || src.variant !== "day") errs.push(`${b.id}/plate@night: must be an edit of a day plate`);
      } else if (p.variant === "day") {
        if (p.gpt?.endpoint === "edits" && plateSources.get(p.gpt.inputImage)?.variant !== "day") errs.push(`${b.id}/plate@day: derived plate must edit a day plate`);
      } else errs.push(`${b.id}: plate variant ${p.variant}`);
    }
    for (const l of b.layers) {
      if (!ROLE.test(l.id)) continue;
      const who = `${b.id}/${l.id}@${l.variant}`;
      if (!FULL(l.box)) errs.push(`${who}: role layer box must be [0,0,100,100], got ${JSON.stringify(l.box)}`);
      if (!l.generated) continue;
      const own = plates.find((p) => p.variant === l.variant);
      if (!own) { errs.push(`${who}: generated but ${b.id} has no ${l.variant} plate`); continue; }
      if (l.gpt?.endpoint !== "edits" || l.gpt?.inputImage !== own.source) errs.push(`${who}: must be an edit of ${own.source}`);
      const want = l.id === "l0-sky" ? "opaque" : "transparent";
      if (l.gpt?.background !== want) errs.push(`${who}: background must be ${want}`);
      if (l.export?.extract) errs.push(`${who}: full-frame cut must not be cropped to a box at export`);
    }
    for (const v of ["day", "night"]) {
      const roles = b.layers.filter((l) => ROLE.test(l.id) && l.variant === v);
      if (roles.some((l) => l.generated) !== plates.some((p) => p.variant === v)) errs.push(`${b.id}: ${v} plate and ${v} cuts must come together`);
    }
  }
  return errs;
}

/** Living actors: 1-3 per background, from the actor library, sane placement/path, xenomorphs only on canon places. */
export function checkActors(m) {
  const errs = [];
  const lib = new Map((m.actorLibrary ?? []).map((a) => [a.id, a]));
  const xenoOk = new Set(m.xenoCanonBackgrounds ?? []);
  const num = (x, lo, hi) => typeof x === "number" && Number.isFinite(x) && x >= lo && x <= hi;
  for (const a of lib.values()) {
    if (a.generated && !(a.frames >= 2 && a.fps > 0 && Array.isArray(a.cell))) errs.push(`actor ${a.id}: frames/fps/cell missing`);
    if (!a.generated && !a.shared) errs.push(`actor ${a.id}: neither generated nor shared`);
  }
  for (const b of m.backgrounds) {
    const acts = b.layers.filter((l) => l.role === "actor");
    if (acts.length < 1 || acts.length > 3) errs.push(`${b.id}: expected 1-3 actors, got ${acts.length}`);
    for (const l of acts) {
      const who = `${b.id}/${l.id}`;
      const a = lib.get(l.actor);
      if (!a) { errs.push(`${who}: unknown actor ${l.actor}`); continue; }
      if (l.file !== a.file) errs.push(`${who}: file differs from actor library`);
      if (a.xeno && !xenoOk.has(b.id)) errs.push(`${who}: xenomorph actor outside a canon place`);
      if (l.variant !== "both" || !Array.isArray(l.visibleIn) || !l.visibleIn.length || l.visibleIn.some((v) => v !== "day" && v !== "night")) errs.push(`${who}: bad variant/visibleIn`);
      const p = l.placement;
      if (!p || !num(p.groundY, 0, 100) || !num(p.scale, 0.5, 40) || !Array.isArray(p.xRange) || !num(p.xRange[0], 0, 100) || !num(p.xRange[1], p.xRange[0], 100)) errs.push(`${who}: bad placement`);
      if (l.animation?.type !== "sheet" || l.animation.frames !== a.frames) errs.push(`${who}: animation must be the actor sheet`);
      if (l.path) {
        const q = l.path;
        if (!num(q.fromX, 0, 100) || !num(q.toX, 0, 100) || q.fromX === q.toX || !num(q.s, 0.5, 600) || !num(q.pause ?? 0, 0, 600) || !["pingpong", "wrap"].includes(q.loop) || q.dir !== (q.toX > q.fromX ? "right" : "left")) errs.push(`${who}: bad path ${JSON.stringify(q)}`);
      }
    }
  }
  return errs;
}

/** menuSceneKey present, well formed and unique. */
export function checkSceneKeys(m) {
  const errs = [];
  const seen = new Map();
  for (const b of m.backgrounds) {
    const k = b.menuSceneKey;
    if (typeof k !== "string" || k.length > 64 || !/^[a-z0-9]+(?:[-:][a-z0-9]+)*$/.test(k) || !k.includes(":")) errs.push(`${b.id}: bad menuSceneKey ${k}`);
    if (typeof b.menuPlaceKey !== "string" || !(k === b.menuPlaceKey || k.startsWith(`${b.menuPlaceKey}:`))) errs.push(`${b.id}: menuPlaceKey ${b.menuPlaceKey} is not a prefix of ${k}`);
    if (seen.has(k)) errs.push(`menuSceneKey ${k} used by ${seen.get(k)} and ${b.id}`); else seen.set(k, b.id);
    if (!b.place?.resumeLocation && b.place?.resumeLocation !== null) errs.push(`${b.id}: resumeLocation fallback missing`);
    if (typeof b.sceneKeySource?.verified !== "boolean") errs.push(`${b.id}: sceneKeySource.verified must be boolean`);
  }
  return errs;
}

/** Queue lines and generated manifest entries match one to one (prompt, size, background, output). */
export function checkQueueMatchesManifest(m, lines) {
  const errs = [];
  const want = new Map();
  for (const s of m.sharedLibrary) if (s.generated) want.set(`shared/${s.id}`, { prompt: s.fullPrompt, size: s.gpt.size, background: s.gpt.background, output: s.output, source: s.source });
  for (const a of m.actorLibrary ?? []) if (a.generated) want.set(`actors/${a.id}`, { prompt: a.fullPrompt, size: a.gpt.size, background: a.gpt.background, output: a.file, source: a.source });
  for (const b of m.backgrounds) for (const p of b.plates ?? []) want.set(`${b.id}/plate@${p.variant}`, { prompt: p.fullPrompt, size: p.gpt.size, background: p.gpt.background, output: null, source: p.source, inputImage: p.gpt.inputImage ?? null });
  for (const b of m.backgrounds) for (const l of b.layers) if (l.generated) want.set(`${b.id}/${l.id}@${l.variant}`, { prompt: l.fullPrompt, size: l.gpt.size, background: l.gpt.background, output: l.file, source: l.source, inputImage: l.gpt.inputImage ?? null });
  const seen = new Set();
  for (const x of lines) {
    if (seen.has(x.id)) errs.push(`queue: duplicate ${x.id}`);
    seen.add(x.id);
    const w = want.get(x.id);
    if (!w) { errs.push(`queue: ${x.id} not in manifest`); continue; }
    for (const k of ["prompt", "size", "background", "output", "source"]) if ((x[k] ?? null) !== (w[k] ?? null)) errs.push(`queue: ${x.id} ${k} differs from manifest`);
    if ("inputImage" in w && (x.inputImage ?? null) !== w.inputImage) errs.push(`queue: ${x.id} inputImage differs from manifest`);
    if (x.quality !== "high") errs.push(`queue: ${x.id} quality must be high`);
  }
  for (const id of want.keys()) if (!seen.has(id)) errs.push(`queue: missing ${id}`);
  return errs;
}

/**
 * All pilot lines come before the first non-pilot line; edits come after the line producing their input and
 * name it in dependsOn; a background's day plate comes before its night plate.
 */
export function checkQueueOrder(lines) {
  const errs = [];
  let firstNon = -1;
  lines.forEach((x, i) => { if (!x.pilot && firstNon < 0) firstNon = i; if (x.pilot && firstNon >= 0) errs.push(`queue: pilot ${x.id} at line ${i + 1} after non-pilot line ${firstNon + 1}`); });
  if (!lines.some((x) => x.pilot)) errs.push("queue: no pilot line");
  const done = new Map();
  for (const x of lines) {
    if (x.inputImage && !done.has(x.inputImage)) errs.push(`queue: ${x.id} needs ${x.inputImage} before it is produced`);
    if (x.inputImage && done.has(x.inputImage) && !(x.dependsOn ?? []).includes(done.get(x.inputImage))) errs.push(`queue: ${x.id} dependsOn must name ${done.get(x.inputImage)}`);
    if (x.endpoint === "edits" && !x.inputImage) errs.push(`queue: ${x.id} is an edit without inputImage`);
    done.set(x.source, x.id);
  }
  const at = new Map(lines.map((x, i) => [x.id, i]));
  for (const x of lines) if (x.layerId === "plate" && x.variant === "night") {
    const day = at.get(`${x.backgroundId}/plate@day`);
    if (day !== undefined && day > at.get(x.id)) errs.push(`queue: ${x.id} comes before its day plate`);
  }
  return errs;
}

const NEG_SYNTAX = [/negative prompt/i, /negative_prompt/i, /\bneg\+/i, /(^|\s)--no\b/i, /^\s*negative\s*:/im, /\(\(|\)\)/, /\[[^\]]*:\s*-?\d/];
/** Prompts use plain 'Avoid:' sentences, no negative-prompt syntax, no unresolved placeholders. */
export function checkPromptSyntax(lines) {
  const errs = [];
  for (const x of lines) {
    const p = x.prompt ?? "";
    for (const re of NEG_SYNTAX) if (re.test(p)) errs.push(`${x.id}: negative-prompt syntax ${re}`);
    if (/\{[A-Z_]+\}/.test(p)) errs.push(`${x.id}: unresolved placeholder`);
    if (!/\nAvoid: [^\n]+\.(\n|$)/.test(p)) errs.push(`${x.id}: missing 'Avoid: ...' sentence`);
    if (!p.includes(x.size)) errs.push(`${x.id}: prompt does not state its size`);
  }
  return errs;
}

/** Every request uses a native GPT Image size and a valid background. */
export function checkNativeSizes(lines) {
  const errs = [];
  for (const x of lines) {
    if (!NATIVE.has(x.size)) errs.push(`${x.id}: size ${x.size} is not a GPT Image native size`);
    if (x.background !== "transparent" && x.background !== "opaque") errs.push(`${x.id}: background ${x.background}`);
  }
  return errs;
}

/** Run every check. */
export function checkAll(m, lines) {
  return [
    ...checkBackgroundCount(m), ...checkDayNightPairs(m), ...checkUniqueFiles(m), ...checkSceneKeys(m), ...checkPlateFirst(m), ...checkActors(m),
    ...checkQueueMatchesManifest(m, lines), ...checkQueueOrder(lines), ...checkPromptSyntax(lines), ...checkNativeSizes(lines)
  ];
}
