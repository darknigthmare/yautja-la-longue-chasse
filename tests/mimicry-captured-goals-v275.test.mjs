import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({ entryPoints: [root + "app/game/systems/mimicryCapturedGoalsV275.ts"],
  bundle: true, write: false, format: "cjs", platform: "node", logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(built.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url) });
const captured = input => Array.from(loaded.exports.mimicryCapturedGoalsV275(input));
const visit = (contractId, completed) => ({ contractId, view: { completed } });

test("only the exact Congo contract grants captured voices from the active or last visit", () => {
  assert.deepEqual(captured({ active: visit("T-CT-07A", ["radios-a"]), last: null, archives: {} }), ["radios-a"]);
  assert.deepEqual(captured({ active: visit("T-CT-08A", ["radios-a", "radios-b"]),
    last: visit("T-CT-07A", ["radios-b"]), archives: {} }), ["radios-b"]);
  assert.deepEqual(captured({ active: visit("T-CT-07A-extra", ["radios-a"]),
    last: visit("OTHER", ["radios-b"]), archives: {} }), []);
});

test("captured frequencies survive later travel through the contract archive and stay deduplicated", () => {
  const field = { active: visit("OTHER", []), last: visit("T-CT-07A", ["radios-b", "radios-a", "radios-b"]),
    archives: { "T-CT-07A": { completed: ["radios-a", "radios-b", "unknown"] }, OTHER: { completed: ["radios-a"] } } };
  const before = JSON.stringify(field);
  assert.deepEqual(captured(field), ["radios-a", "radios-b"]);
  field.last = visit("OTHER", []);
  assert.deepEqual(captured(field), ["radios-a", "radios-b"]);
  assert.equal(JSON.stringify({ ...field, last: JSON.parse(before).last }), before, "selector does not mutate the journal");
});

test("missing, malformed and inherited completed fields never fabricate a recording", () => {
  for (const field of [undefined, null, [], {}, { active: null, last: null, archives: {} },
    { active: visit("T-CT-07A", "radios-a"), archives: { "T-CT-07A": [] } },
    { active: visit("T-CT-07A", [null, 1, {}, "radio-a"]), archives: {} },
    { archives: { OTHER: { completed: ["radios-a", "radios-b"] } } },
    { archives: Object.create({ "T-CT-07A": { completed: ["radios-a"] } }) },
    { archives: { "T-CT-07A": Object.create({ completed: ["radios-a"] }) } },
  ]) assert.deepEqual(captured(field), []);
});
