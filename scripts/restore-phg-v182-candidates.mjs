#!/usr/bin/env node
/** PHG V182: confirm the complete V182 ZIP from immutable Git chunks.
 * node scripts/restore-phg-v182-candidates.mjs --check
 * node scripts/restore-phg-v182-candidates.mjs --restore
 * Does not register assets, update saved profiles, or change gameplay.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { once } from "node:events";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ARCHIVE = "YAUTJA_PHG_V182_JOTUN_SHOCK_GAUNTLET_DRAFT.zip";
export const TOTAL_BYTES = 3454724;
export const ARCHIVE_SHA256 = "f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3";
export const PARTS = 6;
export const FULL_PART_BYTES = 589824;

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = join(root, "art-source/phg-v182/archive");
const dest = join(root, "work-local/phg-v182", ARCHIVE);

async function run() {
  const restore = process.argv.includes("--restore");
  if (restore) await mkdir(dirname(dest), { recursive: true });
  const writer = restore ? createWriteStream(dest, { flags: "wx" }) : null;
  const digest = createHash("sha256");
  let total = 0;
  try {
    for (let index=1;index<=PARTS;index++) {
      const suffix = String(index).padStart(2,"0");
      const path = join(source, ARCHIVE + ".part" + suffix);
      const expected = index < PARTS ? FULL_PART_BYTES : TOTAL_BYTES - FULL_PART_BYTES * (PARTS-1);
      const { size } = await stat(path);
      if (size !== expected) throw new Error(`Segment ${index}: ${size} octets au lieu de ${expected}`);
      for await (const chunk of createReadStream(path)) {
        digest.update(chunk); total += chunk.length;
        if(writer && !writer.write(chunk)) await once(writer,"drain");
      }
    }
    if(total !== TOTAL_BYTES)throw new Error("Wrong reconstructed ZIP size: " + total);
    const actual=digest.digest("hex");
    if(actual !== ARCHIVE_SHA256)throw new Error("The V182 ZIP SHA-256 is not the original archive");
    if(writer){writer.end();await once(writer,"finish");}
    console.log("V182 draft archive verified: "+total+" bytes, SHA-256 "+actual);
    if(restore)console.log("Restored "+dest+" (art reference only, no game installation)");
  } catch(error) { if(writer) writer.destroy(); throw error; }
}
run().catch(error=>{console.error(error);process.exitCode=1;});
