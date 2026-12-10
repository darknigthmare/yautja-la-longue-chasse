import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import test, { after } from "node:test";
import { build } from "vite";

const directory = await mkdtemp(join(tmpdir(), "yautja-mimicry-program-v275-"));
await build({ configFile: false, publicDir: false, logLevel: "silent", build: {
  outDir: directory, emptyOutDir: true, ssr: resolve("app/game/systems/mimicryProgramV275.ts"),
  rollupOptions: { output: { entryFileNames: "program.mjs" } },
} });
const core = await import(pathToFileURL(join(directory, "program.mjs")).href);
after(() => rm(directory, { recursive: true, force: true }));

test("old saves and unknown program versions receive independent default choices", () => {
  for (const raw of [undefined, null, [], {}, { version: 2 }])
    assert.deepEqual(core.normalizeMimicryProgramV275(raw), core.DEFAULT_MIMICRY_PROGRAM_V275);
  const first = core.normalizeMimicryProgramV275(undefined);
  const second = core.normalizeMimicryProgramV275(undefined);
  assert.notEqual(first["audio-decoy"], second["audio-decoy"]);
  assert.notEqual(first["audio-decoy"], first.snare);
});

test("updating the decoy preserves the independently programmed capture trap", () => {
  const before = core.normalizeMimicryProgramV275(undefined);
  const snare = core.updateMimicryProgramV275(before, "snare", { clipId: "yautja-roar", trigger: "armed", placement: "ground" });
  const both = core.updateMimicryProgramV275(snare, "audio-decoy", { clipId: "congo-releve", trigger: "repeat", placement: "corpse" }, ["congo-releve"]);
  assert.deepEqual(both.snare, snare.snare);
  assert.deepEqual(both["audio-decoy"], { clipId: "congo-releve", trigger: "repeat", placement: "corpse" });
  assert.deepEqual(before, core.DEFAULT_MIMICRY_PROGRAM_V275);
});

test("captured sound and separate placements survive a JSON checkpoint roundtrip", () => {
  const program = core.updateMimicryProgramV275(core.DEFAULT_MIMICRY_PROGRAM_V275, "audio-decoy",
    { clipId: "congo-guetteur", trigger: "repeat", placement: "corpse" }, ["congo-guetteur"]);
  assert.deepEqual(core.normalizeMimicryProgramV275(JSON.parse(JSON.stringify(program)), ["congo-guetteur"]), program);
  const copied = core.cloneMimicryProgramV275(program);
  assert.deepEqual(copied, program);
  assert.notEqual(copied["audio-decoy"], program["audio-decoy"]);
});

test("corrupt form options cannot assign a corpse to a snare or grant a missing voice", () => {
  const raw = { version: 1, "audio-decoy": { clipId: "https://bad.invalid/a.mp3", trigger: "invalid", placement: "teleport" },
    snare: { clipId: "congo-releve", trigger: "repeat", placement: "corpse" } };
  const normalized = core.normalizeMimicryProgramV275(raw);
  assert.deepEqual(normalized["audio-decoy"], core.DEFAULT_MIMICRY_PROGRAM_V275["audio-decoy"]);
  assert.deepEqual(normalized.snare, { clipId: "yautja-click", trigger: "repeat", placement: "throw" });
  assert.equal(core.updateMimicryProgramV275(core.DEFAULT_MIMICRY_PROGRAM_V275, "snare", { placement: "corpse" }).snare.placement, "throw");
});
