#!/usr/bin/env node
/**
 * Story ISLES-LOT-AA — generates the five ground detail textures of The Isles (grass, road, rock, sand, mud) with the OpenAI
 * Images API (GPT Image), makes each one tile (half-offset blend of its edges) and writes a small WebP under
 * public/game/assets/isles/terrain-detail-v1/. Prompts, model, date and hashes go to art-source/isles-terrain-detail-v1/provenance.json.
 * The request fields and ledger entries reuse scripts/generate-menu-backgrounds-v2.mjs (same API contract as the menu backgrounds).
 *
 * Usage: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node scripts/generate-isles-terrain-detail-v1.mjs [--only grass,rock] [--model m] [--dry-run]
 * Behind the agent proxy the key is injected by the proxy: the request carries a placeholder bearer, never a real key, and nothing is printed.
 * The source PNG stays in memory only (disk budget); only the runtime WebP (512², quality 80) is written.
 */
import {readFileSync, writeFileSync, existsSync, mkdirSync} from "node:fs";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {DEFAULT_MODEL, requestFields, ledgerEntry, mergeLedger} from "./generate-menu-backgrounds-v2.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = "public/game/assets/isles/terrain-detail-v1";
const PROVENANCE = "art-source/isles-terrain-detail-v1/provenance.json";
const COMMON = "Seamless tileable square texture, orthographic top-down view straight onto the ground, even flat overcast lighting, no cast shadows, no perspective, no horizon, "
  + "PBR albedo style, natural muted colours, fine detail spread evenly over the whole square with no focal point and no large single feature, "
  + "original photographic-looking material study. No text, no letters, no logos, no signs, no people, no animals, no objects, no frame, no border.";

/** One prompt per finish of islesFpsSurfaceV1 (grass 1, road 2, rock 6, sand 7, mud 8). Exported for tests. */
export const ISLES_TERRAIN_DETAIL_PROMPTS_V1 = {
  grass: "Ground of a temperate island meadow seen from above: short mixed grass blades, a few clover leaves, thin dry stems and small patches of bare soil between the tufts. " + COMMON,
  road: "Worn grey asphalt road surface seen from above: fine aggregate, small cracks, faint tar patches, a little dust and grit, no painted lines. " + COMMON,
  rock: "Weathered grey-brown basalt rock surface seen from above: granular stone, fine fissures, small lichen flecks, chips and pits. " + COMMON,
  sand: "Dry beach and desert sand seen from above: fine sand grains with soft wind ripples, a few tiny pebbles and shell fragments. " + COMMON,
  mud: "Wet dark river-bank mud seen from above: smooth sticky silt, shallow puddle sheen, small footprint-free dimples, a few rotten leaves and twigs pressed in. " + COMMON,
};

/**
 * Makes an RGB(A) raster tile: the copy shifted by half its size (whose own seam sits in the middle) is blended over the edges.
 * `weight` rises from 0 in the centre to 1 at the border. Pure: returns a new buffer. Exported for tests.
 */
export function makeTileableV1(pixels, width, height, channels) {
  const out = new Uint8Array(pixels.length);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = Math.abs(2 * (x + 0.5) / width - 1), v = Math.abs(2 * (y + 0.5) / height - 1);
    const edge = Math.max(u, v), weight = edge <= 0.55 ? 0 : Math.min(1, ((edge - 0.55) / 0.4) ** 2 * (3 - 2 * Math.min(1, (edge - 0.55) / 0.4)));
    const sx = (x + (width >> 1)) % width, sy = (y + (height >> 1)) % height;
    for (let c = 0; c < channels; c++) {
      const a = pixels[(y * width + x) * channels + c], b = pixels[(sy * width + sx) * channels + c];
      out[(y * width + x) * channels + c] = Math.round(a + (b - a) * weight);
    }
  }
  return out;
}

async function main() {
  const argv = process.argv.slice(2), arg = (name, fallback) => { const i = argv.indexOf(name); return i < 0 ? fallback : argv[i + 1]; };
  const model = arg("--model", DEFAULT_MODEL), dry = argv.includes("--dry-run");
  const only = arg("--only", "") ? arg("--only", "").split(",") : Object.keys(ISLES_TERRAIN_DETAIL_PROMPTS_V1);
  const sharp = (await import("sharp")).default;
  mkdirSync(join(ROOT, OUT_DIR), {recursive: true}); mkdirSync(join(ROOT, dirname(PROVENANCE)), {recursive: true});
  let ledger = existsSync(join(ROOT, PROVENANCE)) ? JSON.parse(readFileSync(join(ROOT, PROVENANCE), "utf8")) : {};
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  for (const finish of only) {
    const prompt = ISLES_TERRAIN_DETAIL_PROMPTS_V1[finish];
    if (!prompt) throw new Error(`unknown finish ${finish}`);
    const fields = requestFields({prompt, size: "1024x1024", quality: "medium", output_format: "png"}, model);
    if (dry) { console.log(finish, JSON.stringify({...fields, prompt: prompt.slice(0, 60) + "…"})); continue; }
    let png = null;
    for (let attempt = 1; attempt <= 4 && !png; attempt++) {
      // The agent proxy substitutes the real key for this placeholder; the key is never read or printed here.
      const res = await fetch(`${base}/images/generations`, {method: "POST", headers: {Authorization: "Bearer dummy", "Content-Type": "application/json"}, body: JSON.stringify(fields)});
      const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
      if (res.ok && json?.data?.[0]?.b64_json) png = Buffer.from(json.data[0].b64_json, "base64");
      else if ((res.status === 429 || res.status >= 500) && attempt < 4) await new Promise(r => setTimeout(r, 3000 * attempt));
      else throw new Error(`${finish}: HTTP ${res.status}: ${(json?.error?.message ?? text).slice(0, 300)}`);
    }
    const {data, info} = await sharp(png).removeAlpha().resize(512, 512, {kernel: "lanczos3"}).raw().toBuffer({resolveWithObject: true});
    const tiled = makeTileableV1(data, info.width, info.height, info.channels);
    const output = `${OUT_DIR}/${finish}.webp`;
    const webp = await sharp(Buffer.from(tiled), {raw: {width: info.width, height: info.height, channels: info.channels}}).webp({quality: 80, effort: 6}).toBuffer();
    writeFileSync(join(ROOT, output), webp);
    const created = new Date().toISOString();
    ledger = mergeLedger(ledger, output, {...ledgerEntry(webp, model, created), finish, prompt, request: {size: fields.size, quality: fields.quality},
      source: {sha256: ledgerEntry(png, model, created).sha256, bytes: png.length, kept: false},
      postprocess: "sharp: resize 1024→512 lanczos3, half-offset edge blend (makeTileableV1), WebP q80", story: "ISLES-LOT-AA"});
    writeFileSync(join(ROOT, PROVENANCE), JSON.stringify(ledger, null, 1) + "\n");
    console.log(`${finish}: ${output} ${webp.length} bytes`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch(error => { console.error(String(error?.message ?? error)); process.exit(1); });
