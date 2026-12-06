#!/usr/bin/env node
/**
 * Generates the painted backdrops of the Homeworld regional hunts from
 * art-source/homeworld-regions-v1/manifest.json with the same chain as the main-menu backgrounds
 * (OpenAI Images API, GPT Image; request fields from scripts/generate-menu-backgrounds-v2.mjs), then exports
 * the runtime PNG public/game/homeworld/regions/<region>-backdrop.png.
 *
 * Usage:
 *   node scripts/generate-homeworld-region-backdrops-v1.mjs [options]
 *     --dry-run              print the prompts, no network, nothing written (default when OPENAI_API_KEY is unset)
 *     --only <ids>           comma list of region ids
 *     --force                regenerate even when the source PNG exists (the old one is kept as <id>.rejected-<n>.png)
 *     --reason <text>        rejection reason recorded with --force
 *     --export-only          no API call; re-export the existing sources
 *     --concurrency <n>      parallel requests (default 3)
 *     --out-root <dir>       root under which art-source/ and public/ paths are written (default: repo root)
 *
 * Network: behind the agent proxy run with NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt
 * OPENAI_API_KEY=proxy-injected (the proxy replaces the placeholder). The key is never printed.
 * A 4xx answer (other than 429) stops that region with the API message; 429/5xx are retried 3 times.
 *
 * Export (sharp, already in node_modules): band of the plate (manifest pipeline.export.band) -> the last
 * seamOverlapPx columns cross-faded into the first ones, so the tile wraps without a seam (the engine tiles the
 * image horizontally) -> truecolour PNG, max compression (about 1.0-1.2 MB at 1408x768); 256-colour palette (dither 0.5) only when
 * the truecolour PNG is over maxBytes.
 * Provenance (prompt, requested model, size, date, sha256 of source and output) goes to
 * art-source/homeworld-regions-v1/provenance.json. Node built-ins + global fetch only.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MANIFEST = "art-source/homeworld-regions-v1/manifest.json";
const PROVENANCE = "art-source/homeworld-regions-v1/provenance.json";

/** Parse argv into options. */
export function parseArgs(argv) {
  const o = { dryRun: false, only: [], force: false, reason: "", exportOnly: false, concurrency: 3, outRoot: ROOT, manifest: MANIFEST };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined || v.startsWith("--")) throw new Error(`${a} needs a value`); return v; };
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--only") o.only = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--force") o.force = true;
    else if (a === "--reason") o.reason = next();
    else if (a === "--export-only") o.exportOnly = true;
    else if (a === "--concurrency") o.concurrency = Math.max(1, Number(next()) || 1);
    else if (a === "--out-root") o.outRoot = resolve(next());
    else if (a === "--manifest") o.manifest = next();
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Full prompt of one region: shared parts around the region scene. */
export function regionPrompt(manifest, region) {
  const p = manifest.promptParts;
  const house = [p.preface, p.world, region.architecture ? p.architecture : ""].filter(Boolean).join(" ");
  return [p.lead, region.scene, p.layout, house, p.style, p.avoid, p.output].join("\n");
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

/** Band crop + horizontal seam cross-fade + PNG. Returns the PNG buffer. */
export async function exportBackdrop(sharp, srcPath, exp) {
  const { band, seamOverlapPx: o, maxBytes } = exp;
  const { data, info } = await sharp(srcPath).extract(band).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels, N = W - o;
  const out = Buffer.alloc(N * H * C);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < N; x++) {
      const d = (y * N + x) * C, s = (y * W + x) * C;
      if (x >= o) { for (let c = 0; c < C; c++) out[d + c] = data[s + c]; continue; }
      const t = x / o, w = (y * W + x + N) * C;
      for (let c = 0; c < C; c++) out[d + c] = Math.round(t * data[s + c] + (1 - t) * data[w + c]);
    }
  }
  const raw = { raw: { width: N, height: H, channels: C } };
  let png = await sharp(out, raw).png({ compressionLevel: 9, adaptiveFiltering: true }) /* no effort/quality/colours: those imply palette in sharp */.toBuffer();
  if (png.length > maxBytes) png = await sharp(out, raw).png({ palette: true, quality: 100, colours: 256, dither: 0.5, compressionLevel: 9, effort: 10 }).toBuffer();
  return png;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const at = (p) => (isAbsolute(p) ? p : join(o.outRoot, p));
  const manifest = JSON.parse(readFileSync(existsSync(at(o.manifest)) ? at(o.manifest) : join(ROOT, o.manifest), "utf8"));
  const pipe = manifest.pipeline;
  const live = !o.dryRun && !o.exportOnly && !!process.env.OPENAI_API_KEY;
  const regions = manifest.regions.filter((r) => !o.only.length || o.only.includes(r.id));
  const provPath = at(PROVENANCE);
  const prov = existsSync(provPath) ? JSON.parse(readFileSync(provPath, "utf8")) : { doc: "One entry per region: the selected source and its rejected attempts. modelRequested is the model sent in the request (the response is not asked for its model).", regions: {} };
  // Re-read before each write: parallel runs must not overwrite each other's regions.
  const save = (id, entry) => {
    const disk = existsSync(provPath) ? JSON.parse(readFileSync(provPath, "utf8")) : prov;
    disk.regions[id] = entry;
    mkdirSync(dirname(provPath), { recursive: true });
    writeFileSync(provPath, JSON.stringify(disk, null, 1) + "\n");
  };
  if (!live && !o.exportOnly) {
    for (const r of regions) console.log(`[dry-run] ${r.id} -> ${r.sourcePng} -> ${r.file}\n${regionPrompt(manifest, r).replace(/^/gm, "  | ")}`);
    return;
  }
  const sharp = (await import("sharp")).default;
  const failures = [];
  const queue = [...regions];
  const worker = async () => {
    for (let r = queue.shift(); r; r = queue.shift()) {
      const src = at(r.sourcePng);
      const entry = (existsSync(provPath) ? JSON.parse(readFileSync(provPath, "utf8")) : prov).regions[r.id] ?? { rejected: [] };
      try {
        if (live && (!existsSync(src) || o.force)) {
          if (existsSync(src)) {
            const n = entry.rejected.length + 1;
            const rej = src.replace(/\.png$/, `.rejected-${n}.png`);
            renameSync(src, rej);
            entry.rejected.push({ file: r.sourcePng.replace(/\.png$/, `.rejected-${n}.png`), sha256: entry.sourceSha256, created: entry.created, prompt: entry.prompt, reason: o.reason || "unspecified" });
          }
          const prompt = regionPrompt(manifest, r);
          const fields = { model: pipe.model, prompt, size: pipe.size, quality: pipe.quality, background: pipe.background, output_format: pipe.output_format, n: 1 };
          console.log(`${r.id}: requesting ${pipe.size} ${pipe.quality}...`);
          const png = await callApi(r.id, fields);
          mkdirSync(dirname(src), { recursive: true });
          writeFileSync(`${src}.tmp`, png);
          renameSync(`${src}.tmp`, src);
          Object.assign(entry, { prompt, modelRequested: pipe.model, size: pipe.size, quality: pipe.quality, created: new Date().toISOString(), source: r.sourcePng, sourceSha256: sha(png), sourceBytes: png.length });
        }
        if (existsSync(src)) {
          const out = await exportBackdrop(sharp, src, pipe.export);
          mkdirSync(dirname(at(r.file)), { recursive: true });
          writeFileSync(at(r.file), out);
          const meta = await sharp(out).metadata();
          Object.assign(entry, { output: r.file, outputSha256: sha(out), outputBytes: out.length, outputSize: [meta.width, meta.height], outputPalette: Boolean(meta.isPalette) });
          console.log(`${r.id}: exported ${r.file} ${meta.width}x${meta.height} ${out.length} bytes`);
        }
        prov.regions[r.id] = entry;
        save(r.id, entry);
      } catch (err) {
        failures.push(err.message);
        console.error(`FAIL ${err.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(o.concurrency, regions.length) }, worker));
  if (failures.length) { console.error(`${failures.length} failure(s)`); process.exitCode = 2; }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
