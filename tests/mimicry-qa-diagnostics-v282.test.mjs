import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";

// Exercise the actual diagnostic helpers without starting the browser recipe.
const source = await readFile(new URL("../scripts/qa-hunt-mimicry-management-v276.mjs", import.meta.url), "utf8");
const file = ts.createSourceFile("qa.mjs", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
const declarations = new Map(), setups = new Map();
function visit(node) {
  if (ts.isVariableDeclaration(node) && node.initializer)
    declarations.set(node.name.getText(file), node.initializer.getText(file));
  if (ts.isCallExpression(node) && node.expression.getText(file) === "observeDiagnostic" &&
      ts.isStringLiteral(node.arguments[0]) && ["browser-session", "page-session"].includes(node.arguments[0].text))
    setups.set(node.arguments[0].text, node.getText(file));
  ts.forEachChild(node, visit);
}
visit(file);
for (const name of ["diagnosticDeadlineMs", "recordDiagnostic", "observeDiagnostic", "sampleResources"])
  assert.ok(declarations.has(name), name);
assert.equal(setups.size, 2, "both actual CDP setups must have their own diagnostic deadline");

function fixture(overrides = {}) {
  const calls = { metrics: 0, processes: 0, detach: 0 }, report = { passed: false, checks: [], errors: [] };
  const session = { send: async () => {}, detach: async () => { calls.detach++; } };
  const context = {
    setTimeout, clearTimeout, resolve, report,
    output: "/tmp/mimicry-diagnostics-test", appendFileSync: () => {},
    freemem: () => 123456, tmpdir: () => "/tmp",
    statfs: async () => ({ bavail: 10, bsize: 4096 }), readFile: async () => "VmRSS:\t12 kB\n",
    browserDiagnostics: { send: async () => { calls.processes++; return { processInfo: [{ id: 123, type: "renderer", cpuTime: .5 }] }; } },
    pageDiagnostics: { send: async () => { calls.metrics++; return { metrics: [{ name: "Nodes", value: 20 }] }; } },
    browser: { newBrowserCDPSession: async () => session },
    page: { context: () => ({ newCDPSession: async () => session }) },
    ...overrides,
  };
  const api = runInNewContext(`
    const diagnosticsEnabled = true, diagnosticEvents = [], resourceSamples = [];
    let resourceSampleAttempts = 0;
    const diagnosticDeadlineMs = ${declarations.get("diagnosticDeadlineMs")};
    const recordDiagnostic = ${declarations.get("recordDiagnostic")};
    const observeDiagnostic = ${declarations.get("observeDiagnostic")};
    const sampleResources = ${declarations.get("sampleResources")};
    ({ sampleResources, deadlineMs: diagnosticDeadlineMs,
       browserSetup: () => ${setups.get("browser-session")},
       pageSetup: () => ${setups.get("page-session")},
       state: () => ({ events: diagnosticEvents, samples: resourceSamples, attempts: resourceSampleAttempts }) });
  `, context);
  return { ...api, calls, context, report, session };
}
const nextTurn = () => new Promise(resolve => setImmediate(resolve));

test("an unanswered resource CDP request stops delaying the recipe after the diagnostic deadline; late data is discarded", { timeout: 5000 }, async () => {
  let answer;
  const f = fixture({ pageDiagnostics: { send: () => new Promise(resolve => { answer = resolve; }) } });
  assert.equal(f.deadlineMs, 1000);
  const start = performance.now();
  await f.sampleResources("before-native-ready");
  assert.ok(performance.now() - start >= 900);
  assert.equal(f.state().events.length, 1);
  assert.equal(f.state().events[0].kind, "observation-unavailable");
  assert.equal(f.state().events[0].timedOut, true);
  assert.equal(f.state().samples.length, 0);
  answer({ metrics: [{ name: "Nodes", value: 99 }] });
  await nextTurn();
  assert.equal(f.state().samples.length, 0, "late data must not mutate the accepted observation set");
  assert.equal(f.state().events.length, 1);
  assert.deepEqual(f.report, { passed: false, checks: [], errors: [] }, "telemetry cannot fabricate gameplay results or errors");
});

test("a delayed browser CDP setup returns in bounded time and disposes a session that arrives later", { timeout: 5000 }, async () => {
  let answer;
  const f = fixture({ browser: { newBrowserCDPSession: () => new Promise(resolve => { answer = resolve; }) } });
  assert.equal(await f.browserSetup(), null);
  assert.equal(f.state().events[0].timedOut, true);
  answer(f.session); await nextTurn();
  assert.equal(f.calls.detach, 1);
  assert.equal(f.report.passed, false);
});

test("an unanswered Performance.enable is also inside the page-session deadline", { timeout: 5000 }, async () => {
  let enableCalls = 0;
  const f = fixture({ page: { context: () => ({ newCDPSession: async () => ({
    send: () => { enableCalls++; return new Promise(() => {}); }, detach: async () => {},
  }) }) } });
  assert.equal(await f.pageSetup(), null);
  assert.equal(enableCalls, 1, "no diagnostic retry is introduced");
  assert.equal(f.state().events[0].label, "page-session");
  assert.equal(f.state().events[0].timedOut, true);
});

test("immediate collection failures are reported without failing or passing a gameplay assertion, and attempts stay bounded", async () => {
  const f = fixture({ statfs: async () => { throw new Error("filesystem observation unavailable"); } });
  for (let index = 0; index < 20; index++) await f.sampleResources("unavailable-filesystem");
  assert.equal(f.state().attempts, 16);
  assert.equal(f.state().events.length, 16);
  assert.ok(f.state().events.every(event => event.kind === "observation-unavailable" && event.timedOut === false));
  assert.equal(f.state().samples.length, 0);
  assert.equal(f.calls.metrics, 16); assert.equal(f.calls.processes, 16);
  assert.deepEqual(f.report, { passed: false, checks: [], errors: [] });
});

test("successful observations retain their metrics and remain capped at sixteen", async () => {
  const f = fixture();
  for (let index = 0; index < 20; index++) await f.sampleResources("native-ready");
  assert.equal(f.state().samples.length, 16); assert.equal(f.state().attempts, 16);
  assert.equal(f.state().samples[0].metrics.Nodes, 20);
  assert.equal(f.state().samples[0].processes[0].rssBytes, 12288);
  assert.equal(f.state().events.filter(event => event.kind === "resources").length, 16);
});

test("an unavailable diagnostic log remains visible as a diagnostic write error without changing gameplay errors", async () => {
  const f = fixture({ appendFileSync: () => { throw new Error("ENOSPC diagnostic log"); } });
  await f.sampleResources("native-ready");
  assert.equal(f.state().samples.length, 1);
  assert.equal(f.report.diagnosticWriteErrors.length, 1);
  assert.match(f.report.diagnosticWriteErrors[0], /ENOSPC/);
  assert.equal(f.report.passed, false);
  assert.deepEqual(f.report.errors, []); assert.deepEqual(f.report.checks, []);
});
