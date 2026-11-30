#!/usr/bin/env node
/** PHG V181 — verify and optionally restore an unvalidated art-archive.
 *  Usage: node scripts/restore-phg-v181-candidates.mjs --check | --restore
 *  Never copies to public/game or changes an atlas' validation state.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { once } from "node:events";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ARCHIVE_FILENAME = "YAUTJA_PHG_V181_DRAFT.zip";
export const EXPECTED_BYTES = 2732943;
export const EXPECTED_SHA256 = "e7eeb72b3e290158276f25b38a3896fa79c5428762a1043c99a9dc5e7338da27";
export const PARTS = 5;
export const PART_BYTES = 589824;
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const partFolder = join(root, "art-source/phg-v181/archive");
const output = join(root, "work-local/phg-v181", ARCHIVE_FILENAME);

const partName = (part) => ARCHIVE_FILENAME + ".part" + String(part).padStart(2, "0");

async function verifyAndRestore() {
  const restoring = process.argv.includes("--restore");
  if (restoring) await mkdir(dirname(output), { recursive: true });
  const writer = restoring ? createWriteStream(output, { flags: "wx" }) : null;
  const hash = createHash("sha256");
  let length = 0;
  try {
    for (let part = 1; part <= PARTS; part++) {
      const file = join(partFolder, partName(part));
      const { size } = await stat(file);
      const expected = part < PARTS ? PART_BYTES : EXPECTED_BYTES - PART_BYTES * (PARTS - 1);
      if (size !== expected) throw new Error(partName(part) + ": expected " + expected + ", got " + size);
      for await (const bytes of createReadStream(file)) {
        hash.update(bytes);
        length += bytes.length;
        if (writer && !writer.write(bytes)) await once(writer, "drain");
      }
    }
    if (length !== EXPECTED_BYTES) throw new Error("Unexpected archive length " + length);
    const digest = hash.digest("hex");
    if (digest !== EXPECTED_SHA256) throw new Error("V181 archive SHA-256 does not match original");
    if (writer) { writer.end(); await once(writer, "finish"); }
    process.stdout.write("V181 DRAFT verified: " + length + " bytes, SHA-256 " + digest + "\n");
    if (restoring) process.stdout.write("Restored to " + output + " (NOT for runtime use)\n");
  } catch (error) {
    if (writer) writer.destroy();
    throw error;
  }
}

verifyAndRestore().catch(error => { console.error(error); process.exitCode = 1; });
