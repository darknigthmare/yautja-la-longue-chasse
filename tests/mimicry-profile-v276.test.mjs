import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ stdin: { contents: `export * from './mimicryProfileV276';
  export * from './mimicryProgramV275';`, resolveDir: root + "app/game/systems", loader: "ts" },
  bundle: true, write: false, format: "cjs", platform: "node", logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url) });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const context = { owner: "2026-12-09T15:00:00.000Z", availableClipIds: ["yautja-click", "yautja-roar", "congo-releve"] };
const choice = (clipId, trigger = "proximity", placement = "throw") =>
  m.updateMimicryProgramV275(m.DEFAULT_MIMICRY_PROGRAM_V275, "audio-decoy", { clipId, trigger, placement }, context.availableClipIds);

test("campaign profile keeps independent choices through JSON and rejects a different campaign", () => {
  const program = m.updateMimicryProgramV275(choice("congo-releve", "repeat", "corpse"), "snare",
    { clipId: "yautja-roar", trigger: "armed", placement: "ground" }, context.availableClipIds);
  const proposed = m.createMimicryProfileV276(program, context);
  const restored = m.normalizeMimicryProfileV276(plain(proposed), context);
  assert.deepEqual(plain(restored.program), plain(program));
  assert.notEqual(restored.program["audio-decoy"], program["audio-decoy"]);
  assert.equal(m.normalizeMimicryProfileV276(proposed, { ...context, owner: "2026-12-10T15:00:00.000Z" }), null);
  assert.equal(m.normalizeMimicryProfileV276(proposed, { ...context, owner: "not-a-campaign" }), null);
});

test("new hunt and resume retain confirmed campaign choices while retry keeps the active choice", () => {
  const saved = choice("congo-releve", "repeat", "corpse");
  const current = choice("yautja-roar", "armed", "ground");
  const checkpoint = choice("yautja-click");
  const profile = m.createMimicryProfileV276(saved, context);
  const common = { profile, currentProgram: current, checkpointProgram: checkpoint,
    availableClipIds: context.availableClipIds };
  assert.deepEqual(plain(m.resolveMimicryProgramV276({ ...common, mode: "new" })), plain(saved));
  assert.deepEqual(plain(m.resolveMimicryProgramV276({ ...common, mode: "retry" })), plain(current));
  assert.deepEqual(plain(m.resolveMimicryProgramV276({ ...common, mode: "resume" })), plain(saved), "world checkpoint cannot roll back newer durable programming");
  assert.deepEqual(plain(m.resolveMimicryProgramV276({ ...common, mode: "resume", profile: null })), plain(checkpoint), "older campaigns migrate the checkpoint choice");
  assert.deepEqual(plain(m.resolveMimicryProgramV276({ ...common, mode: "resume", checkpointProgram: undefined })), plain(saved));
  assert.deepEqual(plain(m.resolveMimicryProgramV276({ ...common, mode: "retry", currentProgram: undefined })), plain(saved));
  assert.deepEqual(plain(profile.program), plain(saved), "resolution never rewrites the durable profile");
});

test("missing profiles migrate conservatively and bad versions are distinguished", () => {
  assert.equal(m.inspectMimicryProfileV276(undefined, context).status, "absent");
  assert.equal(m.inspectMimicryProfileV276({ version: 2, owner: context.owner }, context).status, "future-version");
  for (const raw of [[], {}, { version: 1, owner: context.owner },
    { version: 1, owner: context.owner, program: { version: 9 } },
    Object.create({ version: 1, owner: context.owner, program: choice("yautja-roar") })])
    assert.equal(m.inspectMimicryProfileV276(raw, context).status, "invalid");
  assert.deepEqual(plain(m.resolveMimicryProgramV276({ mode: "new", availableClipIds: [] })), plain(m.DEFAULT_MIMICRY_PROGRAM_V275));
});

test("a profile never grants a captured voice or imports an arbitrary media path", () => {
  const profile = m.createMimicryProfileV276(choice("congo-releve"), context);
  profile.program["audio-decoy"].recordingPath = "https://untrusted.invalid/voice.mp3";
  profile.program.snare.placement = "corpse";
  const restored = m.normalizeMimicryProfileV276(profile, { ...context, availableClipIds: [] });
  assert.equal(restored.program["audio-decoy"].clipId, "yautja-click");
  assert.equal(restored.program.snare.placement, "throw");
  assert.equal(Object.hasOwn(restored.program["audio-decoy"], "recordingPath"), false);
});

test("a refused write can retain its proposal without changing the last confirmed profile", () => {
  const confirmed = m.createMimicryProfileV276(choice("yautja-click"), context);
  const before = JSON.stringify(confirmed);
  const pending = m.createMimicryProfileV276(choice("congo-releve", "repeat", "corpse"), context);
  assert.equal(JSON.stringify(confirmed), before);
  const stillActive = m.resolveMimicryProgramV276({ mode: "new", profile: confirmed, availableClipIds: context.availableClipIds });
  assert.equal(stillActive["audio-decoy"].clipId, "yautja-click");
  const acceptedLater = m.normalizeMimicryProfileV276(plain(pending), context);
  assert.equal(acceptedLater.program["audio-decoy"].clipId, "congo-releve");
});
