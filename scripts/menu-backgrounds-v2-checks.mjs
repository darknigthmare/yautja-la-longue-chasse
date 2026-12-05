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

/** Generated layers (backgrounds + shared) have unique runtime files and unique source PNGs. */
export function checkUniqueFiles(m) {
  const errs = [];
  const files = new Map(), sources = new Map();
  const add = (map, key, who, kind) => { if (!key) return errs.push(`${who}: missing ${kind}`); if (map.has(key)) errs.push(`${kind} ${key} used by ${map.get(key)} and ${who}`); else map.set(key, who); };
  for (const s of m.sharedLibrary) if (s.generated) { add(files, s.output, s.id, "file"); add(sources, s.source, s.id, "source"); }
  for (const b of m.backgrounds) for (const l of b.layers) if (l.generated) { const who = `${b.id}/${l.id}@${l.variant}`; add(files, l.file, who, "file"); add(sources, l.source, who, "source"); }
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
  for (const b of m.backgrounds) for (const l of b.layers) if (l.generated) want.set(`${b.id}/${l.id}@${l.variant}`, { prompt: l.fullPrompt, size: l.gpt.size, background: l.gpt.background, output: l.file, source: l.source, inputImage: l.gpt.inputImage ?? null });
  const seen = new Set();
  for (const x of lines) {
    if (seen.has(x.id)) errs.push(`queue: duplicate ${x.id}`);
    seen.add(x.id);
    const w = want.get(x.id);
    if (!w) { errs.push(`queue: ${x.id} not in manifest`); continue; }
    for (const k of ["prompt", "size", "background", "output", "source"]) if (x[k] !== w[k]) errs.push(`queue: ${x.id} ${k} differs from manifest`);
    if ("inputImage" in w && (x.inputImage ?? null) !== w.inputImage) errs.push(`queue: ${x.id} inputImage differs from manifest`);
    if (x.quality !== "high") errs.push(`queue: ${x.id} quality must be high`);
  }
  for (const id of want.keys()) if (!seen.has(id)) errs.push(`queue: missing ${id}`);
  return errs;
}

/** All pilot lines come before the first non-pilot line; edits come after the line producing their input. */
export function checkQueueOrder(lines) {
  const errs = [];
  let firstNon = -1;
  lines.forEach((x, i) => { if (!x.pilot && firstNon < 0) firstNon = i; if (x.pilot && firstNon >= 0) errs.push(`queue: pilot ${x.id} at line ${i + 1} after non-pilot line ${firstNon + 1}`); });
  if (!lines.some((x) => x.pilot)) errs.push("queue: no pilot line");
  const done = new Set();
  for (const x of lines) {
    if (x.inputImage && !done.has(x.inputImage)) errs.push(`queue: ${x.id} needs ${x.inputImage} before it is produced`);
    done.add(x.source);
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
    ...checkBackgroundCount(m), ...checkDayNightPairs(m), ...checkUniqueFiles(m), ...checkSceneKeys(m),
    ...checkQueueMatchesManifest(m, lines), ...checkQueueOrder(lines), ...checkPromptSyntax(lines), ...checkNativeSizes(lines)
  ];
}
