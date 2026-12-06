#!/usr/bin/env node
/**
 * Generates the main-menu background layers from art-source/main-menu-backgrounds-v1/generation-queue.v2.jsonl
 * with the OpenAI Images API (GPT Image), then exports the runtime WebP files.
 *
 * Usage:
 *   node scripts/generate-menu-backgrounds-v2.mjs [options]
 *     --dry-run            print what would be done, no network, no file written (default when OPENAI_API_KEY is unset)
 *     --pilots             only the pilot lines (queue head)
 *     --only <ids>         comma list; a queue id (MMB-001/plate@day, MMB-001/l0-sky@day, shared/sh-02-fog-band, actors/ac-hunter-walk) or a prefix (MMB-001, shared/, actors/)
 *     --model <name>       Images API model (default gpt-image-2.6-flare; gpt-image-2 rejects background=transparent)
 *     --limit <n>          stop after n API requests
 *     --force              regenerate even when the source PNG exists
 *     --no-export          do not write the WebP runtime files
 *     --export-only        no API call; export the sources that already exist
 *     --queue <path>       another queue file (JSONL)
 *     --verbose            print full prompts in dry-run
 *     --record-existing    no API call; add the selected source PNGs that exist but are missing from sources.sha256.json
 *                          (model recorded as --model-of-existing, default "unknown")
 *
 * Network: requests are sent only when OPENAI_API_KEY is set and --dry-run is absent.
 * Every request carries "Authorization: Bearer <OPENAI_API_KEY>"; behind the agent proxy use OPENAI_API_KEY=proxy-injected
 * (the proxy replaces the placeholder) and start node with NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt.
 * The key is never printed. OPENAI_BASE_URL overrides https://api.openai.com/v1.
 *
 * Plate-first queue: per background and variant one opaque plate (generations, or an edit of a day plate), then four
 * edits of that plate (l0-sky opaque, l1-l3 transparent). Plates have no runtime output.
 * Resumable: a line whose source PNG exists is skipped (exported when its WebP is missing or older than the PNG).
 * An edit whose input PNG does not exist yet is deferred, not failed.
 * Request parameters: model, prompt, size, quality, background, output_format, n=1. Edits: multipart POST
 * /images/edits with the input PNG as image[]; input_fidelity is not sent (unsupported).
 * A 4xx answer (other than 429) stops the run with the API message; 429/5xx are retried 3 times with backoff.
 * Each generated PNG is recorded in art-source/main-menu-backgrounds-v1/sources.sha256.json
 * (path -> sha256, bytes, model, created); the PNGs themselves stay out of git.
 *
 * Export (sharp, already in node_modules): central 16:9 band -> 2560x1440 (role layers stay full frame; extras with
 * export.fit = trim-contain are trimmed and fitted into their box), or band -> runtime size,
 * or sprite-sheet grid -> one horizontal strip. WebP quality 90, alphaQuality 100.
 *
 * Node built-ins + global fetch/FormData/Blob only (sharp is loaded dynamically for the export step).
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, basename, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_QUEUE = "art-source/main-menu-backgrounds-v1/generation-queue.v2.jsonl";
const RUNTIME = [2560, 1440];
/** Default Images API model (gpt-image-2 rejects background=transparent). */
export const DEFAULT_MODEL = "gpt-image-2.6-flare";
export const SOURCES_LEDGER = "art-source/main-menu-backgrounds-v1/sources.sha256.json";

/** Parse argv into options. Exported for tests. */
export function parseArgs(argv) {
  const o = { dryRun: false, pilots: false, only: [], model: DEFAULT_MODEL, limit: Infinity, force: false, export: true, exportOnly: false, queue: DEFAULT_QUEUE, verbose: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined || v.startsWith("--")) throw new Error(`${a} needs a value`); return v; };
    if (a === "--dry-run") o.dryRun = true;
    else if (a === "--pilots") o.pilots = true;
    else if (a === "--only") o.only = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (a === "--model") o.model = next();
    else if (a === "--limit") { o.limit = Number(next()); if (!Number.isInteger(o.limit) || o.limit < 0) throw new Error("--limit needs an integer >= 0"); }
    else if (a === "--force") o.force = true;
    else if (a === "--no-export") o.export = false;
    else if (a === "--export-only") o.exportOnly = true;
    else if (a === "--queue") o.queue = next();
    else if (a === "--verbose") o.verbose = true;
    else if (a === "--record-existing") o.recordExisting = true;
    else if (a === "--model-of-existing") o.modelOfExisting = next();
    else if (a === "--help" || a === "-h") o.help = true;
    else throw new Error(`unknown option ${a}`);
  }
  return o;
}

/** Select the queue lines for the options. Exported for tests. */
export function selectLines(lines, o) {
  return lines.filter((x) => {
    if (o.pilots && !x.pilot) return false;
    if (o.only.length && !o.only.some((s) => x.id === s || x.id.startsWith(s) || x.backgroundId === s)) return false;
    return true;
  });
}

/** Images API request body (JSON for generations; the same fields go into the multipart form for edits). */
export function requestFields(line, model) {
  return { model, prompt: line.prompt, size: line.size, quality: line.quality ?? "high", background: line.background, output_format: line.output_format ?? "png", n: 1 };
}

/** Multipart field name of the input image of an edit. */
export const EDIT_IMAGE_FIELD = "image[]";

/** Ledger entry of one generated source PNG. Exported for tests. */
export function ledgerEntry(buf, model, created) {
  return { sha256: createHash("sha256").update(buf).digest("hex"), bytes: buf.length, model, created };
}

/** Merge one entry into a ledger object and return it with sorted keys (stable diffs). Exported for tests. */
export function mergeLedger(ledger, path, entry) {
  const all = { ...(ledger ?? {}), [path]: entry };
  return Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]));
}

/** True when the runtime file must be (re)written from the source. Exported for tests. */
export function needsExport({ force, srcExists, outExists, srcMtime, outMtime }) {
  if (!srcExists) return false;
  return force || !outExists || srcMtime > outMtime;
}

const abs = (p) => (isAbsolute(p) ? p : join(ROOT, p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class StopError extends Error {}

async function callApi(line, o, key) {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  // always sent: behind the agent proxy the placeholder value is replaced by the real key
  const headers = { Authorization: `Bearer ${key}` };
  const fields = requestFields(line, o.model);
  let url, body;
  if (line.endpoint === "edits") {
    url = `${base}/images/edits`;
    const form = new FormData();
    for (const [k, v] of Object.entries(fields)) form.append(k, String(v));
    form.append(EDIT_IMAGE_FIELD, new Blob([readFileSync(abs(line.inputImage))], { type: "image/png" }), basename(line.inputImage));
    body = form;
  } else {
    url = `${base}/images/generations`;
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(fields);
  }
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { method: "POST", headers, body });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-JSON body */ }
    if (res.ok) {
      const d = json?.data?.[0];
      if (d?.b64_json) return Buffer.from(d.b64_json, "base64");
      if (d?.url) { const img = await fetch(d.url); if (!img.ok) throw new StopError(`${line.id}: image URL answered ${img.status}`); return Buffer.from(await img.arrayBuffer()); }
      throw new StopError(`${line.id}: response without data[0].b64_json or url`);
    }
    const msg = json?.error?.message ?? text.slice(0, 300);
    const param = json?.error?.param ? ` (param: ${json.error.param})` : "";
    if ((res.status === 429 || res.status >= 500) && attempt <= 3) {
      const wait = Number(res.headers.get("retry-after")) * 1000 || 2000 * 2 ** attempt;
      console.warn(`  ${res.status} on ${line.id}, retry ${attempt}/3 in ${Math.round(wait / 1000)} s`);
      await sleep(wait);
      continue;
    }
    const hint = res.status === 400 && /size|param|unsupported|invalid|not supported|unknown/i.test(msg + param)
      ? `\n  The API rejected a request parameter (model ${o.model}, size ${line.size}, background ${line.background}, endpoint ${line.endpoint}). Not retrying. Check --model or the queue fields.`
      : "";
    throw new StopError(`${line.id}: HTTP ${res.status}: ${msg}${param}${hint}`);
  }
}

/** Export one source PNG to its runtime WebP following line.export. */
export async function exportLine(sharp, line) {
  const e = line.export;
  const src = abs(line.source);
  let img;
  if (e.kind === "frame") {
    const band = await sharp(src).extract(e.band).resize(e.resize[0], e.resize[1], { kernel: "lanczos3", fit: "fill" }).png().toBuffer();
    if (e.extract && e.fit === "trim-contain") {
      // GPT Image ignores the requested placement and paints the element across the frame:
      // trim the transparent margin and fit the element inside its box instead of cutting the box out.
      const element = await sharp(band).trim({ threshold: 1 }).png().toBuffer();
      const grounded = e.extract.top + e.extract.height >= e.resize[1] * 0.95;
      img = sharp(element).resize(e.extract.width, e.extract.height, {
        fit: "contain", position: grounded ? "bottom" : "centre", kernel: "lanczos3",
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      });
    } else img = e.extract ? sharp(band).extract(e.extract) : sharp(band); // role layers: full frame
  } else if (e.kind === "band") {
    img = sharp(await sharp(src).extract(e.band).resize(e.size[0], e.size[1], { kernel: "lanczos3", fit: "fill" }).png().toBuffer());
  } else if (e.kind === "sheet") {
    const [cw, ch] = e.cell;
    const position = e.align === "top" ? "top" : e.align === "centre" ? "centre" : "bottom";
    const tiles = [];
    for (let i = 0; i < e.frames; i++) {
      const col = i % e.grid.cols, row = Math.floor(i / e.grid.cols);
      const cell = await sharp(src).extract({ left: col * e.grid.cellW, top: row * e.grid.cellH, width: e.grid.cellW, height: e.grid.cellH })
        .resize(cw, ch, { fit: "contain", position, kernel: "lanczos3", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      tiles.push({ input: cell, left: i * cw, top: 0 });
    }
    img = sharp({ create: { width: e.frames * cw, height: ch, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles);
  } else throw new Error(`${line.id}: unknown export kind ${e.kind}`);
  const out = abs(line.output);
  mkdirSync(dirname(out), { recursive: true });
  await img.webp({ quality: 90, alphaQuality: 100, effort: 5 }).toFile(out);
}

function describeExport(e) {
  if (!e) return "no runtime export (plate)";
  if (e.kind === "frame") return `band ${e.band.width}x${e.band.height}@${e.band.top} -> ${RUNTIME.join("x")}${e.extract ? ` -> box ${e.extract.width}x${e.extract.height}@${e.extract.left},${e.extract.top}` : ""}`;
  if (e.kind === "band") return `band ${e.band.width}x${e.band.height}@${e.band.left},${e.band.top} -> ${e.size.join("x")}`;
  return `grid ${e.grid.cols}x${e.grid.rows} -> strip ${e.size.join("x")}`;
}

async function main() {
  let o;
  try { o = parseArgs(process.argv.slice(2)); } catch (err) { console.error(err.message); process.exit(64); }
  if (o.help) { console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("*/")[0]); return; }
  const key = process.env.OPENAI_API_KEY;
  const live = !o.dryRun && !o.exportOnly && !!key;
  if (!key && !o.dryRun && !o.exportOnly) console.log("OPENAI_API_KEY is not set: dry run (nothing is sent, nothing is written).");
  const dry = !live && !o.exportOnly;

  const lines = readFileSync(abs(o.queue), "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
  const todo = selectLines(lines, o);
  if (o.recordExisting) {
    const ledgerPath = abs(SOURCES_LEDGER);
    let ledger = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, "utf8")) : {};
    let added = 0;
    for (const line of todo) {
      if (ledger[line.source] || !existsSync(abs(line.source))) continue;
      const st = statSync(abs(line.source));
      ledger = mergeLedger(ledger, line.source, ledgerEntry(readFileSync(abs(line.source)), o.modelOfExisting ?? "unknown", st.mtime.toISOString()));
      added++;
    }
    writeFileSync(ledgerPath, JSON.stringify(ledger, null, 1) + "\n");
    console.log(`recorded ${added} existing source(s) in ${SOURCES_LEDGER}`);
    return;
  }
  let sharp = null;
  if (o.export && !dry) {
    try { sharp = (await import("sharp")).default; } catch { console.warn("sharp not found: export step skipped (TODO: crop/resize/WebP by hand, see PILOTES_GPT_IMAGE.md)."); }
  }
  console.log(`${dry ? "[dry-run] " : ""}queue ${o.queue}: ${todo.length}/${lines.length} lines selected, model ${o.model}${live ? `, endpoint ${process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"}` : ""}`);

  const stats = { requested: 0, generated: 0, skipped: 0, deferred: 0, exported: 0 };
  for (const line of todo) {
    const have = existsSync(abs(line.source));
    const needInput = line.endpoint === "edits" && line.inputImage;
    if (dry) {
      const state = have && !o.force ? "exists, skip" : needInput && !existsSync(abs(line.inputImage)) ? `waits for ${line.inputImage}` : "would request";
      console.log(`#${line.seq} ${line.id} [${state}] POST /images/${line.endpoint} size=${line.size} background=${line.background} quality=${line.quality}${needInput ? ` image=${line.inputImage}` : ""}`);
      console.log(`    -> ${line.source} -> ${describeExport(line.export)}${line.output ? ` -> ${line.output}` : ""}${line.dependsOn?.length ? ` (after ${line.dependsOn.join(", ")})` : ""}`);
      console.log(o.verbose ? line.prompt.replace(/^/gm, "    | ") : `    | ${line.prompt.split("\n").find((l) => /^(Actor|Element|Composition|Changes)/.test(l))?.slice(0, 160) ?? line.prompt.slice(0, 160)}`);
      if (have && !o.force) stats.skipped++; else if (state.startsWith("waits")) stats.deferred++; else stats.requested++;
      continue;
    }
    if (!o.exportOnly && (!have || o.force)) {
      if (needInput && !existsSync(abs(line.inputImage))) { console.log(`#${line.seq} ${line.id}: deferred, input ${line.inputImage} not generated yet`); stats.deferred++; continue; }
      if (stats.requested >= o.limit) { console.log(`--limit ${o.limit} reached`); break; }
      stats.requested++;
      console.log(`#${line.seq} ${line.id}: ${line.endpoint} ${line.size} ${line.background}...`);
      let png;
      try { png = await callApi(line, o, key); } catch (err) {
        console.error(`\nSTOP ${err.message}`);
        console.error(JSON.stringify(stats));
        process.exit(err instanceof StopError ? 2 : 1);
      }
      const out = abs(line.source);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(`${out}.tmp`, png);
      renameSync(`${out}.tmp`, out);
      const ledgerPath = abs(SOURCES_LEDGER);
      const ledger = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, "utf8")) : {};
      writeFileSync(ledgerPath, JSON.stringify(mergeLedger(ledger, line.source, ledgerEntry(png, o.model, new Date().toISOString())), null, 1) + "\n");
      stats.generated++;
    } else if (have) stats.skipped++;
    const srcExists = existsSync(abs(line.source)), outExists = !!line.output && existsSync(abs(line.output));
    if (sharp && line.export && line.output && needsExport({ force: o.force, srcExists, outExists, srcMtime: srcExists ? statSync(abs(line.source)).mtimeMs : 0, outMtime: outExists ? statSync(abs(line.output)).mtimeMs : 0 })) {
      await exportLine(sharp, line);
      stats.exported++;
      console.log(`  exported ${line.output}`);
    }
  }
  console.log(`${dry ? "[dry-run] " : ""}${JSON.stringify(stats)}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
