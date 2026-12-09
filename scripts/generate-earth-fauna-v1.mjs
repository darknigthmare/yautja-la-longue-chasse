#!/usr/bin/env node
/**
 * Generates the real Earth fauna sprites of the Earth real-time missions from
 * art-source/earth-fauna-v1/manifest.json (OpenAI Images API, same request chain as
 * scripts/generate-homeworld-region-backdrops-v1.mjs), then builds the six-frame runtime sheet
 * (1536x192, frames idle, move-a, move-b, attack, hit, death, facing right) from each master.
 *
 * Usage:
 *   node scripts/generate-earth-fauna-v1.mjs [options]
 *     --dry-run            print the prompts, no network, nothing written (default when OPENAI_API_KEY is unset)
 *     --only <ids>         comma list of animal ids
 *     --force              regenerate even when the master exists (old one kept as <id>.rejected-<n>.png)
 *     --reason <text>      rejection reason recorded with --force
 *     --export-only        no API call; rebuild sheets from the existing masters
 *     --sheet-dir <dir>    where sheets are written (default public/game/sprites/v8/ecology/earth)
 *     --contact <png>      also write a contact sheet of every sheet next to two existing ecology sheets
 *     --concurrency <n>    parallel requests (default 3)
 *     --no-poses           do not request the painted poses (images/edits from the master)
 *     --force-poses <p>    comma list of poses to regenerate (move-a, move-b, attack, hit, death)
 *
 * Network: behind the agent proxy run with NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
 * OPENAI_API_KEY=proxy-injected (the proxy replaces the placeholder). The key is never printed.
 * Frames are derived deterministically (sharp, already in node_modules): trimmed master fitted to the
 * frame box, feet on groundY; gait bob/tilt for move frames, lunge for attack, recoil + flash for hit,
 * flattened dark pose for death (belly-up when the manifest animal sets deathPose). Provenance goes to art-source/earth-fauna-v1/provenance.json.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = "art-source/earth-fauna-v1/manifest.json";
const PROVENANCE = "art-source/earth-fauna-v1/provenance.json";
const at = (p) => (isAbsolute(p) ? p : join(ROOT, p));
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

/** Parse argv into options. */
export function parseArgs(argv) {
  const o = { poses: true, forcePoses: [], dryRun: false, only: [], force: false, reason: "", exportOnly: false, concurrency: 3, sheetDir: "public/game/sprites/v8/ecology/earth", contact: "" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined || v.startsWith("--")) throw new Error(`${a} needs a value`); return v; };
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--only") o.only = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--force") o.force = true;
    else if (a === "--reason") o.reason = next();
    else if (a === "--export-only") o.exportOnly = true;
    else if (a === "--concurrency") o.concurrency = Math.max(1, Number(next()) || 1);
    else if (a === "--sheet-dir") o.sheetDir = next();
    else if (a === "--contact") o.contact = next();
    else if (a === "--no-poses") o.poses = false;
    else if (a === "--force-poses") o.forcePoses = next().split(",").map((s) => s.trim()).filter(Boolean);
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Full prompt of one animal. */
export function animalPrompt(manifest, animal) {
  const p = manifest.promptParts;
  return [p.lead, animal.scene, p.style, p.avoid, p.output].join("\n");
}

/** Pose prompt of one non-idle frame: the animal override, else the shared pose line. */
export function posePrompt(manifest, animal, pose) {
  return `${manifest.posePrompt.lead} ${animal.poses?.[pose] ?? manifest.posePrompt[pose]}`;
}

/** POST to generations (JSON) or, with `image` (PNG buffer), to edits (multipart). */
async function callApi(id, fields, image = null) {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const auth = { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` };
  const request = () => {
    if (!image) return fetch(`${base}/images/generations`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify(fields) });
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
    form.append("image", new Blob([image], { type: "image/png" }), "master.png");
    return fetch(`${base}/images/edits`, { method: "POST", headers: auth, body: form });
  };
  for (let attempt = 1; ; attempt++) {
    const res = await request();
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-JSON body */ }
    if (res.ok) {
      const d = json?.data?.[0];
      if (d?.b64_json) return Buffer.from(d.b64_json, "base64");
      if (d?.url) { const img = await fetch(d.url); if (!img.ok) throw new Error(`${id}: image URL answered ${img.status}`); return Buffer.from(await img.arrayBuffer()); }
      throw new Error(`${id}: response without data[0].b64_json or url`);
    }
    const msg = json?.error?.message ?? text.slice(0, 300);
    if ((res.status === 429 || res.status >= 500) && attempt <= 3) {
      const wait = Number(res.headers.get("retry-after")) * 1000 || 2000 * 2 ** attempt;
      console.warn(`  ${res.status} on ${id}, retry ${attempt}/3 in ${Math.round(wait / 1000)} s`);
      await sleep(wait);
      continue;
    }
    throw new Error(`${id}: HTTP ${res.status}: ${msg}`);
  }
}

/** Frame poses: dx/dy px, rotation deg (negative = nose up), scale x/y, tint. */
export const POSES = [
  { name: "idle", dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 },
  { name: "move-a", dx: 4, dy: -4, rot: -2, sx: 1, sy: 1 },
  { name: "move-b", dx: -4, dy: 0, rot: 2, sx: 1.02, sy: 0.98 },
  { name: "attack", dx: 14, dy: -2, rot: -7, sx: 1.05, sy: 1.02 },
  { name: "hit", dx: -12, dy: 0, rot: 5, sx: 0.98, sy: 1, flash: 1.3 },
  { name: "death", dx: 0, dy: 0, rot: 0, sx: 1.04, sy: 0.5, dark: 0.5 },
];

/** Build the 1536x192 six-frame sheet from a master PNG. Returns the PNG buffer. */
export async function buildSheet(sharp, masterPath, pipe, animal = {}, poseDir = null) {
  const { width: FW, height: FH, box: [BW, BH], groundY } = pipe.frame;
  const trimmed = await sharp(masterPath).ensureAlpha().trim({ threshold: 8 }).png().toBuffer();
  const base = await sharp(trimmed).resize(BW, BH, { fit: "inside", kernel: "lanczos3" }).png().toBuffer();
  const tm = await sharp(trimmed).metadata();
  const scale = (await sharp(base).metadata()).width / tm.width;
  const frames = [];
  for (const p of POSES) {
    const painted = poseDir && p.name !== "idle" ? join(poseDir, `${p.name}.png`) : null;
    if (painted && existsSync(painted)) {
      // Painted pose: same scale as idle, light flash on hit, darker on death, feet on groundY.
      const t = await sharp(painted).ensureAlpha().trim({ threshold: 8 }).png().toBuffer();
      const tmeta = await sharp(t).metadata();
      let img = sharp(t).resize(Math.max(1, Math.round(tmeta.width * scale)), Math.max(1, Math.round(tmeta.height * scale)), { kernel: "lanczos3" });
      if (p.name === "hit") img = img.modulate({ brightness: 1.15 });
      if (p.name === "death") img = img.modulate({ brightness: 0.8, saturation: 0.85 });
      let buf = await img.png().toBuffer();
      let pm = await sharp(buf).metadata();
      if (pm.width > FW - 4 || pm.height > groundY - 2) { buf = await sharp(buf).resize(FW - 4, groundY - 2, { fit: "inside" }).png().toBuffer(); pm = await sharp(buf).metadata(); }
      frames.push({ input: buf, left: frames.length * FW + Math.round((FW - pm.width) / 2), top: Math.max(0, groundY - pm.height) });
      continue;
    }
    const m = await sharp(base).metadata();
    let img = sharp(base).resize(Math.round(m.width * p.sx), Math.round(m.height * p.sy), { fit: "fill" });
    if (p.flash) img = img.modulate({ brightness: p.flash });
    // Long low reptiles read as dead belly-up; mammals lie flattened.
    if (p.name === "death" && animal.deathPose === "belly-up") img = sharp(await img.png().toBuffer()).flip().resize(Math.round(m.width * p.sx), Math.round(m.height * 0.8), { fit: "fill" });
    if (p.dark) img = img.modulate({ brightness: p.dark, saturation: 0.7 });
    let buf = await img.png().toBuffer();
    if (p.rot) buf = await sharp(buf).rotate(p.rot, { background: CLEAR }).png().toBuffer();
    // Fit back into the frame if the pose grew past it.
    let pm = await sharp(buf).metadata();
    if (pm.width > FW - 4 || pm.height > groundY - 2) {
      buf = await sharp(buf).resize(FW - 4, groundY - 2, { fit: "inside" }).png().toBuffer();
      pm = await sharp(buf).metadata();
    }
    const left = Math.max(0, Math.min(FW - pm.width, Math.round((FW - pm.width) / 2 + p.dx)));
    const top = Math.max(0, Math.min(FH - pm.height, groundY - pm.height + p.dy));
    frames.push({ input: buf, left: frames.length * FW + left, top });
  }
  const raw = { create: { width: FW * POSES.length, height: FH, channels: 4, background: CLEAR } };
  let png = await sharp(raw).composite(frames).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
  if (png.length > pipe.maxBytes) png = await sharp(png).png({ palette: true, quality: 100, colours: 256, dither: 0.6, compressionLevel: 9, effort: 10 }).toBuffer();
  return png;
}

/** Contact sheet: two existing ecology sheets for scale, then every Earth sheet, on a mid-tone ground. */
async function contactSheet(sharp, sheets, out) {
  const refs = ["public/game/sprites/v8/ecology/naraka-delta/iron-croc-sheet.png", "public/game/sprites/v8/ecology/naraka-delta/reed-cat-sheet.png"];
  const rows = [...refs.map(at), ...sheets];
  const composites = rows.map((input, i) => ({ input, left: 0, top: i * 200 + 4 }));
  for (let i = 0; i < rows.length; i++) composites.push({ input: { create: { width: 1536, height: 2, channels: 4, background: { r: 70, g: 60, b: 40, alpha: 1 } } }, left: 0, top: i * 200 + 192 });
  await sharp({ create: { width: 1536, height: rows.length * 200 + 8, channels: 4, background: { r: 120, g: 128, b: 112, alpha: 1 } } }).composite(composites).png().toFile(out);
  console.log(`contact sheet ${out} (rows: iron-croc, reed-cat, ${sheets.length} earth)`);
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const manifest = JSON.parse(readFileSync(at(MANIFEST), "utf8"));
  const pipe = manifest.pipeline;
  const live = !o.dryRun && !o.exportOnly && !!process.env.OPENAI_API_KEY;
  const animals = manifest.animals.filter((a) => !o.only.length || o.only.includes(a.id));
  const provPath = at(PROVENANCE);
  const load = () => (existsSync(provPath) ? JSON.parse(readFileSync(provPath, "utf8")) : { doc: "One entry per animal: the selected master and its rejected attempts. modelRequested is the model sent in the request.", animals: {} });
  const save = (id, entry) => { const disk = load(); disk.animals[id] = entry; writeFileSync(`${provPath}.${process.pid}.tmp`, JSON.stringify(disk, null, 1) + "\n"); renameSync(`${provPath}.${process.pid}.tmp`, provPath); };
  if (!live && !o.exportOnly) {
    for (const a of animals) console.log(`[dry-run] ${a.id}\n${animalPrompt(manifest, a).replace(/^/gm, "  | ")}`);
    return;
  }
  const sharp = (await import("sharp")).default;
  const failures = [];
  const sheets = [];
  const queue = [...animals];
  const worker = async () => {
    for (let a = queue.shift(); a; a = queue.shift()) {
      const srcRel = `art-source/earth-fauna-v1/sources/${a.id}.png`;
      const src = at(srcRel);
      const entry = load().animals[a.id] ?? { rejected: [] };
      try {
        if (live && (!existsSync(src) || o.force)) {
          if (existsSync(src)) {
            const n = entry.rejected.length + 1;
            renameSync(src, src.replace(/\.png$/, `.rejected-${n}.png`));
            entry.rejected.push({ file: srcRel.replace(/\.png$/, `.rejected-${n}.png`), sha256: entry.sourceSha256, created: entry.created, prompt: entry.prompt, reason: o.reason || "unspecified" });
          }
          const prompt = animalPrompt(manifest, a);
          const fields = { model: pipe.model, prompt, size: pipe.size, quality: pipe.quality, background: pipe.background, output_format: pipe.output_format, n: 1 };
          console.log(`${a.id}: requesting ${pipe.size} ${pipe.quality}...`);
          const png = await callApi(a.id, fields);
          mkdirSync(dirname(src), { recursive: true });
          writeFileSync(`${src}.tmp`, png);
          renameSync(`${src}.tmp`, src);
          Object.assign(entry, { prompt, modelRequested: pipe.model, size: pipe.size, quality: pipe.quality, background: pipe.background, created: new Date().toISOString(), source: srcRel, sourceSha256: sha(png), sourceBytes: png.length });
        }
        const poseDir = at(`art-source/earth-fauna-v1/sources/${a.id}`);
        if (live && existsSync(src) && o.poses) {
          entry.poses ??= {};
          for (const pose of POSES.slice(1).map((p) => p.name)) {
            const file = join(poseDir, `${pose}.png`);
            if (existsSync(file) && !o.force && !o.forcePoses.includes(pose)) continue;
            if (existsSync(file)) {
              const n = (entry.poses[pose]?.rejected?.length ?? 0) + 1;
              renameSync(file, file.replace(/\.png$/, `.rejected-${n}.png`));
              entry.poses[pose] = { ...entry.poses[pose], rejected: [...(entry.poses[pose]?.rejected ?? []), { file: `${pose}.rejected-${n}.png`, sha256: entry.poses[pose]?.sha256, reason: o.reason || "unspecified" }] };
            }
            const prompt = posePrompt(manifest, a, pose);
            console.log(`${a.id}/${pose}: requesting edit...`);
            const png = await callApi(`${a.id}/${pose}`, { model: pipe.model, prompt, size: pipe.size, quality: pipe.quality, background: pipe.background, n: 1 }, readFileSync(src));
            mkdirSync(poseDir, { recursive: true });
            writeFileSync(file, png);
            entry.poses[pose] = { ...entry.poses[pose], endpoint: "edits", input: entry.source, prompt, created: new Date().toISOString(), file: `art-source/earth-fauna-v1/sources/${a.id}/${pose}.png`, sha256: sha(png), bytes: png.length };
            save(a.id, entry);
          }
        }
        if (existsSync(src)) {
          const out = await buildSheet(sharp, src, pipe, a, poseDir);
          const file = join(o.sheetDir, `${a.id}-sheet.png`);
          mkdirSync(dirname(at(file)), { recursive: true });
          writeFileSync(at(file), out);
          sheets.push(at(file));
          const meta = await sharp(out).metadata();
          Object.assign(entry, { sheet: file, sheetSha256: sha(out), sheetBytes: out.length, sheetSize: [meta.width, meta.height], sheetPalette: Boolean(meta.isPalette) });
          console.log(`${a.id}: sheet ${file} ${meta.width}x${meta.height} ${out.length} bytes`);
        }
        save(a.id, entry);
      } catch (err) {
        failures.push(err.message);
        console.error(`FAIL ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(o.concurrency, animals.length) }, worker));
  if (o.contact && sheets.length) await contactSheet(sharp, sheets.sort(), at(o.contact));
  if (failures.length) { console.error(`${failures.length} failure(s)`); process.exitCode = 2; }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
