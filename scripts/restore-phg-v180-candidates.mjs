#!/usr/bin/env node
/** PHG V180 — restore/verify original AI concept sprite ZIP from GitHub chunks.
 *  Never activates assets in production. The complete ZIP remains a DRAFT.
 *  node scripts/restore-phg-v180-candidates.mjs --check
 *  node scripts/restore-phg-v180-candidates.mjs --restore
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { once } from "node:events";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

export const PHG_V180_SHA256 = "4cb9ae024ebc011661d27301524f217cbee4195b116eccf785cd777fbbb6a459";
export const PHG_V180_BYTES = 6040784;
export const PHG_V180_PART_BYTES = 589824;
export const PHG_V180_PARTS = 11;
export const PHG_V180_ARCHIVE = "YAUTJA_PHG_V180_SPRITES_DRAFT.zip";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const partFolder = join(root, "art-source", "phg-v180", "archive");
const outPath = join(root,"work-local","phg-v180",PHG_V180_ARCHIVE);

function partPath(n) {
  return join(partFolder, `${PHG_V180_ARCHIVE}.part${String(n).padStart(2,"0")}`);
}

async function run() {
  const restore = process.argv.includes("--restore");
  if (restore) await mkdir(dirname(outPath),{recursive:true});
  const output = restore ? createWriteStream(outPath,{flags:"wx"}) : null;
  const digest = createHash("sha256");
  let total = 0;
  try {
    for (let part=1;part<=PHG_V180_PARTS;part++) {
      const path=partPath(part);
      const {size}=await stat(path);
      const expected=part<PHG_V180_PARTS ? PHG_V180_PART_BYTES : PHG_V180_BYTES-PHG_V180_PART_BYTES*(PHG_V180_PARTS-1);
      if (size!==expected) throw new Error(`Part ${part}: expected ${expected} bytes, got ${size}`);
      for await (const chunk of createReadStream(path)) {
        digest.update(chunk); total += chunk.length;
        if (output && !output.write(chunk)) await once(output,"drain");
      }
    }
    if (total!==PHG_V180_BYTES) throw new Error(`Unexpected total bytes: ${total}`);
    if (digest.digest("hex")!==PHG_V180_SHA256) throw new Error("SHA256 mismatch: not the original draft ZIP");
    if (output) { output.end(); await once(output,"finish"); }
    console.log(`PHG V180 draft ZIP verified: ${total} bytes, ${PHG_V180_PARTS} parts, SHA256 ${PHG_V180_SHA256}`);
    if (restore) console.log(`Restored to ${outPath} — archive is NOT game-ready and must NOT be auto-imported.`);
  } catch (error) {
    if (output) output.destroy();
    throw error;
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
