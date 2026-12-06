import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { installedDlcPreparationSteps, prepareInstalledDlc } from "../scripts/prepare-installed-dlc.mjs";
import { APP_ORIGIN, CSP, FRAMED_CAMPAIGN_DOCUMENTS, documentPolicy } from "../desktop/protocol.mjs";

const root = "/tmp/yautja-dlc-fixture";
test("local startup prepares current campaigns and PIT packs before the host starts", () => {
  const calls = [];
  const result = prepareInstalledDlc({ root, hosted: false, log() {}, spawn(command, args, options) {
    calls.push({ command, args, options });
    return { status: 0 };
  } });
  assert.equal(result.ok, true);
  assert.deepEqual(installedDlcPreparationSteps(root, false).map(step => step.id), ["prey", "film-archives", "pit-packs"]);
  assert.equal(calls.length, 3);
  assert.ok(calls.every(call => call.options.cwd === root && call.options.shell === false));
  const scripts = JSON.parse(readFileSync(new URL("../package.json", import.meta.url))).scripts;
  for (const hook of ["predev", "prebuild", "prebuild:desktop"]) assert.match(scripts[hook], /npm run dlc:prepare/);
});

test("a failed package stops preparation without reporting an installed build", () => {
  let calls = 0;
  const result = prepareInstalledDlc({ root, hosted: false, log() {}, spawn() {
    calls += 1;
    return { status: calls === 2 ? 9 : 0 };
  } });
  assert.deepEqual(result, { ok: false, step: "film-archives", exitCode: 9 });
  assert.equal(calls, 2);
});

test("the hosted build does not request excluded local campaign sources", () => {
  const calls = [];
  const result = prepareInstalledDlc({ root, hosted: true, log() {}, spawn(command, args) {
    calls.push(args[0]);
    return { status: 0 };
  } });
  assert.equal(result.ok, true);
  assert.deepEqual(calls, [root + "/scripts/prepare-pit-dlc-packs.mjs"]);
});

test("desktop frames only known campaign entry points without broadening script permission", () => {
  assert.equal(new Set(FRAMED_CAMPAIGN_DOCUMENTS).size, 9);
  for (const path of FRAMED_CAMPAIGN_DOCUMENTS) {
    const policy = documentPolicy(APP_ORIGIN + path + "?slot=owner");
    assert.ok(policy.includes("frame-ancestors 'self'"));
    const scripts = policy.split("; ").find(rule => rule.startsWith("script-src "));
    assert.ok(!scripts.includes("unsafe-inline") && !scripts.includes("unsafe-eval"));
    assert.equal(documentPolicy(APP_ORIGIN + path.replace("index.html", "unexpected.html")), CSP);
  }
  assert.equal(documentPolicy("https://game.example/game/dlc/jim-hopper/index.html"), CSP);
  assert.equal(documentPolicy(APP_ORIGIN + "/game/dlc/uninstalled/index.html"), CSP);
});
