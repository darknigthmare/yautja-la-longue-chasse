#!/usr/bin/env node
/**
 * Wave generator (family TROPHEES): Bible-faithful trophy cutouts with the OpenAI Images API.
 * Adapted from scripts/generate-openai-bible-pilote-v1.mjs (pilot PR #394).
 *
 * Reads art-source/openai-bible-trophees-v1/prompts.jsonl (one JSON object per image:
 * {id, family, title, counterpartOf, prey, filmLook, bibleRefs, prompt, size, background, model}).
 * Differences from the pilot: concurrency 2, free-disk guard (stops under MIN_FREE_MB, default 500),
 * the raw PNG is deleted once the WebP is written (sha256 of PNG and WebP kept in the ledger),
 * contact sheets hold at most 12 images each (planche-trophees-<n>.webp).
 *
 * Usage:
 *   OPENAI_API_KEY=proxy-injected NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
 *     node scripts/generate-openai-bible-trophees-v1.mjs [--only ID,ID] [--force] [--dry-run] [--sheets]
 *
 *   --only     comma list of ids (or id prefixes such as HUD-)
 *   --force    regenerate even if the WebP exists (rejected images; previous WebP is kept as <id>.r<n>.webp)
 *   --dry-run  print the requests, no network
 *   --sheets   no API call: build one contact sheet per family into art-source/openai-bible-trophees-v1/planches/
 *
 * Network: POST https://api.openai.com/v1/images/generations (OPENAI_BASE_URL overrides the base), header
 * "Authorization: Bearer <OPENAI_API_KEY>". Behind the agent proxy the placeholder "proxy-injected" is replaced
 * by the real key; the key is never printed or stored.
 * Models: gpt-image-2 for opaque images, gpt-image-2.6-flare for background "transparent" (gpt-image-2 rejects it).
 * If the API rejects the model name, the same request is retried once with gpt-image-1 and the fallback is logged.
 * quality "high", output_format png, n=1. Concurrency 2. One retry on 429/5xx/network error with backoff.
 * Raw PNGs go to RAW_DIR (outside git, default the session scratchpad) and are deleted after conversion; WebP (quality 90, alphaQuality 100, sharp)
 * goes to art-source/openai-bible-trophees-v1/<family>/<id>.webp. Every success or failure is appended to
 * art-source/openai-bible-trophees-v1/ledger.jsonl (id, model, size, sha256, bytes, revised_prompt, timestamp).
 *
 * Node built-ins + global fetch only; sharp (already in node_modules) is loaded dynamically.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync, renameSync, unlinkSync, statfsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "art-source/openai-bible-trophees-v1");
const QUEUE = join(OUT, "prompts.jsonl");
const LEDGER = join(OUT, "ledger.jsonl");
const RAW_DIR = process.env.RAW_DIR || "/tmp/claude-0/-home-user-yautja-la-longue-chasse/31c03323-3110-5f8d-9980-daa9065b8889/scratchpad/openai-trophees";
const MIN_FREE_MB = Number(process.env.MIN_FREE_MB || 500);
/** Free space (MB) on the filesystem holding OUT. */
export function freeMb(path = OUT) { const st = statfsSync(path); return Math.floor((st.bavail * st.bsize) / 1048576); }
/** Fallback model when the requested model name is refused. */
export const FALLBACK_MODEL = "gpt-image-1";
const CONCURRENCY = 2;
let diskStop = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Parse command-line options. */
export function parseArgs(argv) {
  const o = { only: [], force: false, dryRun: false, sheets: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--only") o.only = String(argv[++i] ?? "").split(",").filter(Boolean);
    else if (a === "--force") o.force = true;
    else if (a === "--dry-run") o.dryRun = true;
    else if (a === "--sheets") o.sheets = true;
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Request body for one queue line. */
export function requestBody(line, model = line.model) {
  return { model, prompt: line.prompt, size: line.size, quality: "high", background: line.background, output_format: "png", n: 1 };
}

const rawPath = (line) => join(RAW_DIR, `${line.id}.png`);
const webpPath = (line) => join(OUT, line.family, `${line.id}.webp`);
const log = (e) => appendFileSync(LEDGER, JSON.stringify({ ...e, timestamp: new Date().toISOString() }) + "\n");

async function post(body) {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const res = await fetch(`${base}/images/generations`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(900_000),
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = null; }
  return { status: res.status, json, text: text.slice(0, 600) };
}

async function generate(line) {
  let model = line.model, fallbackFrom = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    let r;
    try { r = await post(requestBody(line, model)); }
    catch (err) { r = { status: 0, text: String(err?.message ?? err) }; }
    if (r.status === 200 && r.json?.data?.[0]?.b64_json) {
      const buf = Buffer.from(r.json.data[0].b64_json, "base64");
      return { buf, model, fallbackFrom, revised_prompt: r.json.data[0].revised_prompt ?? null };
    }
    const msg = r.json?.error?.message ?? r.text;
    if (r.status === 400 && /model/i.test(msg) && model !== FALLBACK_MODEL && !fallbackFrom) {
      fallbackFrom = { model, error: msg }; model = FALLBACK_MODEL; continue;
    }
    if ((r.status === 429 || r.status >= 500 || r.status === 0) && attempt === 0) { await sleep(20_000); continue; }
    throw new Error(`HTTP ${r.status}: ${msg}`);
  }
  throw new Error("exhausted retries");
}

async function toWebp(png, dest) {
  const sharp = (await import("sharp")).default;
  mkdirSync(dirname(dest), { recursive: true });
  await sharp(png).webp({ quality: 90, alphaQuality: 100 }).toFile(dest);
}

async function runOne(line, o) {
  const raw = rawPath(line);
  if (existsSync(webpPath(line)) && !o.force) return;
  if (o.dryRun) { console.log("DRY", line.id, line.model, line.size, line.background); return; }
  if (diskStop) return;
  const free = freeMb();
  if (free < MIN_FREE_MB) { diskStop = true; log({ id: line.id, error: `disk guard: ${free} MB free < ${MIN_FREE_MB}` }); console.log("DISK-STOP", free); return; }
  try {
    const g = await generate(line);
    writeFileSync(raw, g.buf);
    const prev = existsSync(webpPath(line));
    if (prev) { let n = 1; const w = webpPath(line); while (existsSync(w.replace(/\.webp$/, `.r${n}.webp`))) n++; renameSync(w, w.replace(/\.webp$/, `.r${n}.webp`)); }
    await toWebp(raw, webpPath(line));
    const webpSha = createHash("sha256").update(readFileSync(webpPath(line))).digest("hex");
    unlinkSync(raw);
    const entry = { id: line.id, family: line.family, model: g.model, size: line.size, background: line.background, sha256: createHash("sha256").update(g.buf).digest("hex"), bytes: g.buf.length, webpSha256: webpSha, revised_prompt: g.revised_prompt, regenerated: o.force || undefined, freeMbBefore: free };
    if (g.fallbackFrom) entry.fallbackFrom = g.fallbackFrom;
    log(entry); console.log("OK", line.id, g.model);
  } catch (err) {
    log({ id: line.id, model: line.model, error: String(err.message).slice(0, 600) }); console.log("FAIL", line.id, err.message);
  }
}

/** Build contact sheets of at most 12 images (4 columns, tiles 384 px, id + title under each tile). */
async function sheets(lines) {
  const sharp = (await import("sharp")).default;
  const dir = join(OUT, "planches"); mkdirSync(dir, { recursive: true });
  const all = lines.filter((l) => existsSync(webpPath(l)));
  for (let s = 0; s * 12 < all.length; s++) {
    const items = all.slice(s * 12, s * 12 + 12);
    const tw = 384, th = 384, lab = 34, cols = 4, rows = Math.ceil(items.length / cols);
    const comps = [];
    for (let i = 0; i < items.length; i++) {
      const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + lab);
      const tile = await sharp(webpPath(items[i])).resize(tw, th, { fit: "contain", background: { r: 40, g: 40, b: 44, alpha: 1 } }).flatten({ background: { r: 40, g: 40, b: 44 } }).toBuffer();
      comps.push({ input: tile, left: x, top: y });
      const svg = `<svg width="${tw}" height="${lab}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#111"/><text x="8" y="23" font-family="sans-serif" font-size="17" fill="#fff">${items[i].id} ${items[i].title.replace(/[<&>]/g, "")}</text></svg>`;
      comps.push({ input: Buffer.from(svg), left: x, top: y + th });
    }
    const out = join(dir, `planche-trophees-${s + 1}.webp`);
    await sharp({ create: { width: cols * tw, height: rows * (th + lab), channels: 3, background: { r: 20, g: 20, b: 22 } } }).composite(comps).webp({ quality: 82 }).toFile(out);
    console.log("SHEET", out);
  }
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  mkdirSync(RAW_DIR, { recursive: true });
  let lines = readFileSync(QUEUE, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  if (o.only.length) lines = lines.filter((l) => o.only.some((s) => l.id === s || l.id.startsWith(s)));
  if (o.sheets) return sheets(lines);
  if (!o.dryRun && !process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY unset (use proxy-injected behind the agent proxy)");
  const queue = [...lines];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await runOne(queue.shift(), o); }));
  console.log("DONE");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
