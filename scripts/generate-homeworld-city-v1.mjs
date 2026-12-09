#!/usr/bin/env node
/**
 * Generates the painted cutouts of the Homeworld capital (city art V1) from
 * art-source/homeworld-city-v1/manifest.json with the same chain as the regional backdrops
 * (scripts/generate-homeworld-region-backdrops-v1.mjs: OpenAI Images API, GPT Image), requesting a
 * transparent background, then exports alpha-trimmed WebP cutouts to public/game/homeworld/city-v1/<id>.webp.
 *
 * Usage:
 *   node scripts/generate-homeworld-city-v1.mjs [options]
 *     --dry-run              print the prompts, no network, nothing written (default when OPENAI_API_KEY is unset)
 *     --only <ids>           comma list of item ids
 *     --force                regenerate even when the source PNG exists (the old one is moved to --reject-dir)
 *     --reason <text>        rejection reason recorded with --force
 *     --reject-dir <dir>     where rejected sources go (default art-source/homeworld-city-v1/rejected; use a scratch dir)
 *     --export-only          no API call; re-export the existing sources
 *     --concurrency <n>      parallel requests (default 3)
 *     --out-root <dir>       root under which art-source/ and public/ paths are written (default: repo root)
 *
 * Network: behind the agent proxy run with NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
 * OPENAI_API_KEY=proxy-injected (the proxy replaces the placeholder). The key is never printed.
 *
 * Export (sharp, already in node_modules): alpha trim (threshold) + padding, longest side capped at item.maxSide,
 * lossy WebP with full-quality alpha. Measurements written to provenance: output size, alpha bounds, and the
 * opaque extent of the lowest opaque row band (base line used to fit the cutout over the existing geometry).
 * Provenance goes to art-source/homeworld-city-v1/provenance.json. Node built-ins + global fetch + sharp only.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, isAbsolute, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = "art-source/homeworld-city-v1/manifest.json";
const PROVENANCE = "art-source/homeworld-city-v1/provenance.json";

/** Parse argv into options. */
export function parseArgs(argv) {
  const o = { dryRun: false, only: [], force: false, reason: "", rejectDir: "art-source/homeworld-city-v1/rejected", exportOnly: false, concurrency: 3, outRoot: ROOT, manifest: MANIFEST };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined || v.startsWith("--")) throw new Error(`${a} needs a value`); return v; };
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--only") o.only = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--force") o.force = true;
    else if (a === "--reason") o.reason = next();
    else if (a === "--reject-dir") o.rejectDir = next();
    else if (a === "--export-only") o.exportOnly = true;
    else if (a === "--concurrency") o.concurrency = Math.max(1, Number(next()) || 1);
    else if (a === "--out-root") o.outRoot = resolve(next());
    else if (a === "--manifest") o.manifest = next();
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Full prompt of one item: shared parts around the item subject. */
export function itemPrompt(manifest, item) {
  const p = manifest.promptParts;
  return [p.lead, [p.preface, p.world].join(" "), item.scene, p.style, p.avoid, p.output].join("\n");
}

const sha = (buf) => createHash("sha256").update(buf).digest("hex");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function callApi(id, fields) {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const headers = { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" };
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`${base}/images/generations`, { method: "POST", headers, body: JSON.stringify(fields) });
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

/** Trim + cap + WebP. Returns {buffer, meta} where meta holds the alpha measurements of the output. */
export async function exportCutout(sharp, srcPath, exp, maxSide) {
  const trimmed = await sharp(srcPath).ensureAlpha().trim({ threshold: exp.trimThreshold }).toBuffer();
  let img = sharp(trimmed).extend({ top: exp.padding, bottom: exp.padding, left: exp.padding, right: exp.padding, background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const m = await sharp(trimmed).metadata();
  if (Math.max(m.width, m.height) + 2 * exp.padding > maxSide) img = sharp(await img.png().toBuffer()).resize({ width: maxSide, height: maxSide, fit: "inside" });
  const buffer = await img.webp({ quality: exp.quality, alphaQuality: exp.alphaQuality, effort: 6 }).toBuffer();
  const { data, info } = await sharp(buffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, A = (x, y) => data[(y * W + x) * 4 + 3];
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A(x, y) >= 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  // Base line: the widest opaque extent among the lowest 6% of opaque rows.
  let bl = W, br = -1;
  for (let y = Math.max(y0, Math.round(y1 - (y1 - y0) * 0.06)); y <= y1; y++) for (let x = 0; x < W; x++) if (A(x, y) >= 24) { if (x < bl) bl = x; if (x > br) br = x; }
  return { buffer, meta: { width: W, height: H, alphaBounds: { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }, base: { left: bl, right: br + 1, y: y1 } } };
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const at = (p) => (isAbsolute(p) ? p : join(o.outRoot, p));
  const manifest = JSON.parse(readFileSync(existsSync(at(o.manifest)) ? at(o.manifest) : join(ROOT, o.manifest), "utf8"));
  const pipe = manifest.pipeline;
  const live = !o.dryRun && !o.exportOnly && !!process.env.OPENAI_API_KEY;
  const items = manifest.items.filter((r) => !o.only.length || o.only.includes(r.id));
  const provPath = at(PROVENANCE);
  const empty = { doc: "One entry per item: the selected source, its measured export and its rejected attempts. modelRequested is the model sent in the request.", items: {} };
  const read = () => (existsSync(provPath) ? JSON.parse(readFileSync(provPath, "utf8")) : empty);
  const save = (id, entry) => { const disk = read(); disk.items[id] = entry; mkdirSync(dirname(provPath), { recursive: true }); writeFileSync(provPath, JSON.stringify(disk, null, 1) + "\n"); };
  if (!live && !o.exportOnly) {
    for (const r of items) console.log(`[dry-run] ${r.id} ${r.size} -> ${r.sourcePng} -> ${r.file}\n${itemPrompt(manifest, r).replace(/^/gm, "  | ")}`);
    return;
  }
  const sharp = (await import("sharp")).default;
  const failures = [];
  const queue = [...items];
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const src = at(r.sourcePng);
      const entry = read().items[r.id] ?? { rejected: [] };
      try {
        if (live && (!existsSync(src) || o.force)) {
          if (existsSync(src)) {
            const n = entry.rejected.length + 1, rej = join(at(o.rejectDir), `${r.id}.rejected-${n}.png`);
            mkdirSync(dirname(rej), { recursive: true });
            renameSync(src, rej);
            entry.rejected.push({ file: basename(rej), keptIn: o.rejectDir, sha256: entry.sourceSha256, created: entry.created, reason: o.reason || "unspecified" });
          }
          const prompt = itemPrompt(manifest, r);
          const fields = { model: pipe.model, prompt, size: r.size, quality: pipe.quality, background: pipe.background, output_format: pipe.output_format, n: 1 };
          console.log(`${r.id}: requesting ${r.size} ${pipe.quality} ${pipe.background}...`);
          const png = await callApi(r.id, fields);
          mkdirSync(dirname(src), { recursive: true });
          writeFileSync(`${src}.tmp`, png);
          renameSync(`${src}.tmp`, src);
          Object.assign(entry, { prompt, modelRequested: pipe.model, size: r.size, quality: pipe.quality, background: pipe.background, created: new Date().toISOString(), source: r.sourcePng, sourceSha256: sha(png), sourceBytes: png.length });
        }
        if (existsSync(src)) {
          const { buffer, meta } = await exportCutout(sharp, src, pipe.export, r.maxSide);
          mkdirSync(dirname(at(r.file)), { recursive: true });
          writeFileSync(at(r.file), buffer);
          Object.assign(entry, { output: r.file, outputSha256: sha(buffer), outputBytes: buffer.length, output: r.file, measured: meta });
          console.log(`${r.id}: exported ${r.file} ${meta.width}x${meta.height} ${buffer.length} bytes base ${meta.base.left}-${meta.base.right}@${meta.base.y}`);
        }
        save(r.id, entry);
      } catch (err) {
        failures.push(err.message);
        console.error(`FAIL ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(o.concurrency, items.length) }, worker));
  if (failures.length) { console.error(`${failures.length} failure(s)`); process.exitCode = 2; }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
