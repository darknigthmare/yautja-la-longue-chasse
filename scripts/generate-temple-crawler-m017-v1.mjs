#!/usr/bin/env node
/**
 * Generates the R2-M017 « Rampant des conduits » sprite sheet from
 * art-source/temple-crawler-m017-v1/manifest.json with the same request chain as
 * scripts/generate-earth-fauna-v1.mjs (OpenAI Images API): one painted side-view master (idle),
 * then one painted pose per other frame (images/edits with the master as input), then the
 * seven-frame runtime sheet (1792x128 WebP: idle, move-a, move-b, windup, lunge, hit, death, facing right).
 *
 * Usage:
 *   node scripts/generate-temple-crawler-m017-v1.mjs [options]
 *     --dry-run            print the prompts, no network, nothing written (default when OPENAI_API_KEY is unset)
 *     --force              regenerate the master (old one kept as master.rejected-<n>.png) and every pose
 *     --force-poses <p>    comma list of poses to regenerate (move-a, move-b, windup, lunge, hit, death)
 *     --reason <text>      rejection reason recorded with --force / --force-poses
 *     --export-only        no API call; rebuild the sheet (and contact sheet) from the existing sources
 *     --master-only        request or keep the master only, no poses and no sheet
 *     --contact <png>      also write a review contact sheet (sheet at 1x, then in-game scale next to the triad)
 *
 * Network: behind the agent proxy run with NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
 * OPENAI_API_KEY=proxy-injected (the proxy replaces the placeholder). The key is never printed.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = "art-source/temple-crawler-m017-v1";
const MANIFEST = `${DIR}/manifest.json`;
const PROVENANCE = `${DIR}/provenance.json`;
const SHEET = "public/game/sprites/temple/crawler-m017-sheet.webp";
const at = (p) => (isAbsolute(p) ? p : join(ROOT, p));
const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

/** Parse argv into options. */
export function parseArgs(argv) {
  const o = { masterOnly: false, dryRun: false, force: false, forcePoses: [], reason: "", exportOnly: false, contact: "" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined || v.startsWith("--")) throw new Error(`${a} needs a value`); return v; };
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--force") o.force = true;
    else if (a === "--force-poses") o.forcePoses = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--reason") o.reason = next();
    else if (a === "--export-only") o.exportOnly = true;
    else if (a === "--contact") o.contact = next();
    else if (a === "--master-only") o.masterOnly = true;
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Full prompt of the master. */
export const masterPrompt = (m) => { const p = m.promptParts; return [p.lead, p.creature, p.style, p.avoid, p.output].join("\n"); };
/** Prompt of one non-idle pose. */
export const posePrompt = (m, pose) => `${m.posePrompt.lead} ${m.posePrompt[pose]}\n${m.promptParts.avoid}`;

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

/** Build the seven-frame sheet: every pose trimmed, scaled by the idle scale, centred, feet on groundY. */
export async function buildSheet(sharp, sourceDir, pipe) {
  const { width: FW, height: FH, order, box: [BW, BH], groundY } = pipe.frame;
  const trim = (file) => sharp(file).ensureAlpha().trim({ threshold: 8 }).png().toBuffer();
  const idle = await trim(join(sourceDir, "master.png"));
  const im = await sharp(idle).metadata();
  const scale = Math.min(BW / im.width, BH / im.height);
  const frames = [];
  for (const [i, pose] of order.entries()) {
    const file = join(sourceDir, pose === "idle" ? "master.png" : `${pose}.png`);
    if (!existsSync(file)) throw new Error(`missing pose source ${file}`);
    const t = pose === "idle" ? idle : await trim(file);
    const tm = await sharp(t).metadata();
    let img = sharp(t).resize(Math.max(1, Math.round(tm.width * scale)), Math.max(1, Math.round(tm.height * scale)), { kernel: "lanczos3" });
    if (pose === "hit") img = img.modulate({ brightness: 1.15 });
    if (pose === "death") img = img.modulate({ brightness: 0.8, saturation: 0.85 });
    let buf = await img.png().toBuffer();
    let pm = await sharp(buf).metadata();
    if (pm.width > FW - 4 || pm.height > groundY - 2) { buf = await sharp(buf).resize(FW - 4, groundY - 2, { fit: "inside" }).png().toBuffer(); pm = await sharp(buf).metadata(); }
    frames.push({ input: buf, left: i * FW + Math.round((FW - pm.width) / 2), top: Math.max(0, groundY - pm.height) });
  }
  const raw = sharp({ create: { width: FW * order.length, height: FH, channels: 4, background: CLEAR } }).composite(frames);
  const png = await raw.png().toBuffer();
  let out = await sharp(png).webp({ lossless: true, effort: 6 }).toBuffer();
  if (out.length > pipe.maxBytes) out = await sharp(png).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toBuffer();
  return out;
}

/** Contact sheet: the sheet at 1x on a mid-tone ground with the ground line, then the frames at in-game DPR-2 scale over the triad crop. */
async function contactSheet(sharp, sheetFile, pipe, out) {
  const { width: FW, height: FH, order, groundY } = pipe.frame;
  const W = FW * order.length;
  const sheet = readFileSync(sheetFile);
  const triad = at("production/qa/evidence/bible-missions-v1-20261206/m017-02-nef-bond-annonce.png");
  // The screenshot is DPR 1 with ~1.104 page px per world px; the crawler draws 104x52 world px.
  const k = 1.104, cw = Math.round(104 * k), ch = Math.round(52 * k);
  const small = await sharp(sheet).resize(cw * order.length, ch).png().toBuffer();
  const composites = [
    { input: sheet, left: 0, top: 4 },
    { input: { create: { width: W, height: 1, channels: 4, background: { r: 60, g: 50, b: 30, alpha: 1 } } }, left: 0, top: 4 + groundY },
  ];
  const rowTop = FH + 16;
  if (existsSync(triad)) composites.push({ input: await sharp(triad).extract({ left: 250, top: 500, width: 330, height: 160 }).png().toBuffer(), left: 0, top: rowTop });
  // Each small frame stands on the screenshot floor line (page y 648 -> crop y 148).
  composites.push({ input: small, left: 340, top: rowTop + 148 - Math.round(groundY / FH * ch) });
  await sharp({ create: { width: W, height: rowTop + 170, channels: 4, background: { r: 96, g: 92, b: 84, alpha: 1 } } }).composite(composites).png().toFile(out);
  console.log(`contact sheet ${out}`);
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const m = JSON.parse(readFileSync(at(MANIFEST), "utf8"));
  const pipe = m.pipeline;
  const live = !o.dryRun && !o.exportOnly && !!process.env.OPENAI_API_KEY;
  if (!live && !o.exportOnly) {
    console.log(`[dry-run] master\n${masterPrompt(m).replace(/^/gm, "  | ")}`);
    for (const pose of pipe.frame.order.slice(1)) console.log(`[dry-run] ${pose}\n${posePrompt(m, pose).replace(/^/gm, "  | ")}`);
    return;
  }
  const sharp = (await import("sharp")).default;
  const srcDir = at(`${DIR}/sources`);
  const master = join(srcDir, "master.png");
  const provPath = at(PROVENANCE);
  const prov = existsSync(provPath) ? JSON.parse(readFileSync(provPath, "utf8")) : { doc: "Selected master and poses of the R2-M017 crawler with their rejected attempts. modelRequested is the model sent in the request.", master: { rejected: [] }, poses: {} };
  const save = () => { writeFileSync(`${provPath}.tmp`, JSON.stringify(prov, null, 1) + "\n"); renameSync(`${provPath}.tmp`, provPath); };
  mkdirSync(srcDir, { recursive: true });
  if (live && (!existsSync(master) || o.force)) {
    if (existsSync(master)) {
      const n = prov.master.rejected.length + 1, file = `${DIR}/sources/master.rejected-${n}.png`;
      renameSync(master, at(file));
      prov.master.rejected.push({ file, sha256: prov.master.sha256, created: prov.master.created, prompt: prov.master.prompt, reason: o.reason || "unspecified" });
    }
    const prompt = masterPrompt(m);
    console.log("master: requesting...");
    const png = await callApi("master", { model: pipe.model, prompt, size: pipe.size, quality: pipe.quality, background: pipe.background, output_format: pipe.output_format, n: 1 });
    writeFileSync(master, png);
    Object.assign(prov.master, { endpoint: "generations", prompt, modelRequested: pipe.model, size: pipe.size, quality: pipe.quality, background: pipe.background, created: new Date().toISOString(), file: `${DIR}/sources/master.png`, sha256: sha(png), bytes: png.length });
    save();
  }
  if (o.masterOnly) return;
  if (live) {
    const poses = pipe.frame.order.slice(1);
    await Promise.all(poses.map(async (pose) => {
      const file = join(srcDir, `${pose}.png`);
      if (existsSync(file) && !o.force && !o.forcePoses.includes(pose)) return;
      const entry = prov.poses[pose] ?? { rejected: [] };
      if (existsSync(file)) {
        const n = entry.rejected.length + 1, rej = `${DIR}/sources/${pose}.rejected-${n}.png`;
        renameSync(file, at(rej));
        entry.rejected.push({ file: rej, sha256: entry.sha256, created: entry.created, prompt: entry.prompt, reason: o.reason || "unspecified" });
      }
      const prompt = posePrompt(m, pose);
      console.log(`${pose}: requesting edit...`);
      const png = await callApi(pose, { model: pipe.model, prompt, size: pipe.size, quality: pipe.quality, background: pipe.background, n: 1 }, readFileSync(master));
      writeFileSync(file, png);
      prov.poses[pose] = { ...entry, endpoint: "edits", input: `${DIR}/sources/master.png`, inputSha256: prov.master.sha256, prompt, modelRequested: pipe.model, created: new Date().toISOString(), file: `${DIR}/sources/${pose}.png`, sha256: sha(png), bytes: png.length };
      save();
    }));
  }
  const out = await buildSheet(sharp, srcDir, pipe);
  mkdirSync(dirname(at(SHEET)), { recursive: true });
  writeFileSync(at(SHEET), out);
  const meta = await sharp(out).metadata();
  prov.sheet = { file: SHEET, sha256: sha(out), bytes: out.length, size: [meta.width, meta.height], frames: pipe.frame.order, builtFrom: Object.fromEntries(pipe.frame.order.map((p) => [p, p === "idle" ? prov.master.sha256 : prov.poses[p]?.sha256])) };
  save();
  console.log(`sheet ${SHEET} ${meta.width}x${meta.height} ${out.length} bytes`);
  if (o.contact) await contactSheet(sharp, at(SHEET), pipe, at(o.contact));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main().catch((err) => { console.error(`FAIL ${err.message}`); process.exitCode = 2; });
