#!/usr/bin/env node
/**
 * Wave generator, family ILLUSTRATIONS: Bible-faithful cinematic key art (campaign rites, culture scenes,
 * Serment des Trois Cendres, The Isles loading/codex art) with the OpenAI Images API. Adapted from
 * scripts/generate-openai-bible-pilote-v1.mjs (pilot, PR #394). Hunters follow the film look the Bible references
 * (RELECTURE_DES_CREATIONS.md "Visuels en jeu"), described in words only.
 *
 * Reads art-source/openai-bible-illustrations-v1/prompts.jsonl (one JSON object per image:
 * {id, family, title, counterpartOf, bibleRefs, prompt, size, background, model}).
 *
 * Usage:
 *   OPENAI_API_KEY=proxy-injected NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
 *     node scripts/generate-openai-bible-illustrations-v1.mjs [--only ID,ID] [--force] [--dry-run] [--sheets] [--provenance]
 *
 *   --only     comma list of ids (or id prefixes such as HUD-)
 *   --force    regenerate even if the WebP exists (rejected images; the previous WebP is moved to RAW_DIR/rejected/)
 *   --dry-run  print the requests, no network
 *   --sheets   no API call: build labelled contact sheets (12 images max each) into planches/
 *   --provenance  no API call: write provenance.json from prompts.jsonl + ledger.jsonl
 *
 * Network: POST https://api.openai.com/v1/images/generations (OPENAI_BASE_URL overrides the base), header
 * "Authorization: Bearer <OPENAI_API_KEY>". Behind the agent proxy the placeholder "proxy-injected" is replaced
 * by the real key; the key is never printed or stored.
 * Models: gpt-image-2 for opaque images, gpt-image-2.6-flare for background "transparent" (gpt-image-2 rejects it).
 * If the API rejects the model name, the same request is retried once with gpt-image-1 and the fallback is logged.
 * quality "high", output_format png, n=1. Concurrency 2 (sequential pairs). One retry on 429/5xx/network error with backoff.
 * Raw PNGs go to RAW_DIR (outside git, default the session scratchpad), are converted to WebP (quality 90,
 * alphaQuality 100, sharp) in art-source/openai-bible-illustrations-v1/<family>/<id>.webp, hashed, then deleted.
 * Before every request the free space of / is checked; below MIN_FREE_MB (500) the run stops.
 * A safety refusal is retried once with a softened prompt (softenPrompt) and logged as such.
 * Every success or failure is appended to ledger.jsonl (id, model, size, sha256 png + webp, bytes, timestamp).
 *
 * Node built-ins + global fetch only; sharp (already in node_modules) is loaded dynamically.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, appendFileSync, renameSync, unlinkSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "art-source/openai-bible-illustrations-v1");
const QUEUE = join(OUT, "prompts.jsonl");
const LEDGER = join(OUT, "ledger.jsonl");
const RAW_DIR = process.env.RAW_DIR || "/tmp/claude-0/-home-user-yautja-la-longue-chasse/31c03323-3110-5f8d-9980-daa9065b8889/scratchpad/openai-illustrations";
/** Stop threshold for free disk space on / (MB). */
export const MIN_FREE_MB = 500;
/** Fallback model when the requested model name is refused. */
export const FALLBACK_MODEL = "gpt-image-1";
const CONCURRENCY = 2;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Parse command-line options. */
export function parseArgs(argv) {
  const o = { only: [], force: false, dryRun: false, sheets: false, provenance: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--only") o.only = String(argv[++i] ?? "").split(",").filter(Boolean);
    else if (a === "--force") o.force = true;
    else if (a === "--dry-run") o.dryRun = true;
    else if (a === "--sheets") o.sheets = true;
    else if (a === "--provenance") o.provenance = true;
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Softened prompt used once after a safety refusal: drops combat wording, keeps staging. */
export function softenPrompt(p) {
  return p.replace(/\b(strike|strikes|kill|killed|slain|duel|fight|fights|blood|acid|attack|attacks|aims?|severed|broken clawed finger)\b/gi, (w) => ({ strike: "gesture", strikes: "gestures", kill: "hunt", killed: "hunted", slain: "defeated", duel: "ritual contest", fight: "contest", fights: "contests", blood: "paint", acid: "glowing paint", attack: "approach", attacks: "approaches", aim: "look", aims: "looks", severed: "detached", "broken clawed finger": "ritual stylus" }[w.toLowerCase()] ?? w))
    + " Calm, non-violent, dignified moment.";
}

/** Free space of / in MB. */
export function freeMb() {
  return Number(execFileSync("df", ["--output=avail", "-m", "/"]).toString().trim().split("\n").pop());
}

/** Request body for one queue line. */
export function requestBody(line, model = line.model, prompt = line.prompt) {
  return { model, prompt, size: line.size, quality: "high", background: line.background, output_format: "png", n: 1 };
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
  let model = line.model, fallbackFrom = null, prompt = line.prompt, softened = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    let r;
    if (freeMb() < MIN_FREE_MB) throw new Error(`DISK: less than ${MIN_FREE_MB} MB free, stopping`);
    try { r = await post(requestBody(line, model, prompt)); }
    catch (err) { r = { status: 0, text: String(err?.message ?? err) }; }
    if (r.status === 200 && r.json?.data?.[0]?.b64_json) {
      const buf = Buffer.from(r.json.data[0].b64_json, "base64");
      return { buf, model, fallbackFrom, softened, revised_prompt: r.json.data[0].revised_prompt ?? null };
    }
    const msg = r.json?.error?.message ?? r.text;
    if (r.status === 400 && /safety|moderation|content policy|rejected/i.test(msg) && !softened) {
      softened = { error: String(msg).slice(0, 300) }; prompt = softenPrompt(line.prompt);
      log({ id: line.id, refusal: softened.error, action: "softened once" }); continue;
    }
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

let stopped = false;
async function runOne(line, o) {
  const raw = rawPath(line), webp = webpPath(line);
  if (stopped) return;
  if (existsSync(webp) && !o.force) return;
  if (o.dryRun) { console.log("DRY", line.id, line.model, line.size, line.background); return; }
  try {
    const g = await generate(line);
    if (existsSync(webp)) { const rej = join(RAW_DIR, "rejected"); mkdirSync(rej, { recursive: true }); let n = 1; while (existsSync(join(rej, `${line.id}.r${n}.webp`))) n++; renameSync(webp, join(rej, `${line.id}.r${n}.webp`)); }
    writeFileSync(raw, g.buf);
    await toWebp(raw, webp);
    const wbuf = readFileSync(webp);
    unlinkSync(raw);
    const entry = { id: line.id, family: line.family, model: g.model, size: line.size, background: line.background, sha256: createHash("sha256").update(g.buf).digest("hex"), bytes: g.buf.length, webpSha256: createHash("sha256").update(wbuf).digest("hex"), webpBytes: wbuf.length, revised_prompt: g.revised_prompt, regenerated: o.force || undefined };
    if (g.softened) entry.softenedAfterRefusal = g.softened;
    if (g.fallbackFrom) entry.fallbackFrom = g.fallbackFrom;
    log(entry); console.log("OK", line.id, g.model);
  } catch (err) {
    if (/^DISK/.test(err.message)) stopped = true;
    log({ id: line.id, model: line.model, error: String(err.message).slice(0, 600) }); console.log("FAIL", line.id, err.message);
  }
}

/** Build labelled contact sheets, 12 images max per sheet (tiles 512x341, id + title under each tile). */
async function sheets(lines) {
  const sharp = (await import("sharp")).default;
  const dir = join(OUT, "planches"); mkdirSync(dir, { recursive: true });
  const all = lines.filter((l) => existsSync(webpPath(l)));
  for (let s = 0; s * 12 < all.length; s++) {
    const items = all.slice(s * 12, s * 12 + 12), fam = String(s + 1).padStart(2, "0");
    const tw = 512, th = 341, lab = 34, cols = 4, rows = Math.ceil(items.length / cols);
    const comps = [];
    for (let i = 0; i < items.length; i++) {
      const x = (i % cols) * tw, y = Math.floor(i / cols) * (th + lab);
      const tile = await sharp(webpPath(items[i])).resize(tw, th, { fit: "contain", background: { r: 40, g: 40, b: 44, alpha: 1 } }).flatten({ background: { r: 40, g: 40, b: 44 } }).toBuffer();
      comps.push({ input: tile, left: x, top: y });
      const svg = `<svg width="${tw}" height="${lab}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#111"/><text x="8" y="24" font-family="sans-serif" font-size="20" fill="#fff">${items[i].id} ${items[i].title.replace(/[<&>]/g, "")}</text></svg>`;
      comps.push({ input: Buffer.from(svg), left: x, top: y + th });
    }
    const out = join(dir, `planche-illustrations-${fam}.webp`);
    await sharp({ create: { width: cols * tw, height: rows * (th + lab), channels: 3, background: { r: 20, g: 20, b: 22 } } }).composite(comps).webp({ quality: 82 }).toFile(out);
    console.log("SHEET", out);
  }
}

/** Write provenance.json from the queue and the last successful ledger entry of each id. */
function provenance(lines) {
  const ledger = existsSync(LEDGER) ? readFileSync(LEDGER, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  const files = {};
  for (const l of lines) {
    const ok = ledger.filter((e) => e.id === l.id && e.sha256);
    const last = ok.at(-1);
    if (!last || !existsSync(webpPath(l))) continue;
    files[l.id] = { file: `${l.family}/${l.id}.webp`, title: l.title, family: l.family, counterpartOf: l.counterpartOf, bibleRefs: l.bibleRefs, model: last.model, quality: "high", size: l.size, background: l.background, sourcePngSha256: last.sha256, webpSha256: createHash("sha256").update(readFileSync(webpPath(l))).digest("hex"), generatedAt: last.timestamp, attempts: ledger.filter((e) => e.id === l.id && (e.sha256 || e.error)).length, softenedAfterRefusal: Boolean(last.softenedAfterRefusal), revision: l.revision };
  }
  const apiRequests = ledger.filter((e) => e.sha256 || e.error).length + ledger.filter((e) => e.refusal).length;
  const doc = { set: "openai-bible-illustrations-v1", story: "ART-OPENAI-BIBLE-VAGUES", date: new Date().toISOString().slice(0, 10), api: "OpenAI Images API, POST /v1/images/generations", quality: "high", output_format: "png -> webp (quality 90, alphaQuality 100)", models: { opaque: "gpt-image-2" }, apiRequests, generator: "scripts/generate-openai-bible-illustrations-v1.mjs", prompts: "prompts.jsonl", ledger: "ledger.jsonl", rawPngs: "supprimés après conversion (sha256 dans ledger.jsonl et ci-dessous)", files };
  writeFileSync(join(OUT, "provenance.json"), JSON.stringify(doc, null, 2) + "\n");
  console.log("PROVENANCE", Object.keys(files).length, "files,", apiRequests, "requests");
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  mkdirSync(RAW_DIR, { recursive: true });
  let lines = readFileSync(QUEUE, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  if (o.only.length) lines = lines.filter((l) => o.only.some((s) => l.id === s || l.id.startsWith(s)));
  if (o.sheets) return sheets(lines);
  if (o.provenance) return provenance(lines);
  if (!o.dryRun && !process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY unset (use proxy-injected behind the agent proxy)");
  const queue = [...lines];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await runOne(queue.shift(), o); }));
  console.log("DONE");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
