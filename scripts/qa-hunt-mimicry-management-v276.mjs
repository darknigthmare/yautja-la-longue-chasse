/** Bounded mounted native pause/deployment/audio QA. Serves existing public files
 * in place: no asset copying, image replacement or synthetic substitute fixtures. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { nativeMimicryWriterModuleV276 } from "../tests/helpers/mimicry-native-writer-v276.mjs";
import { createServer } from "node:http";
import { appendFileSync, readFileSync } from "node:fs";
import { mkdtemp, mkdir, readFile, realpath, statfs, writeFile } from "node:fs/promises";
import { dirname, extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { freemem, tmpdir } from "node:os";
import { build, stop } from "esbuild";
import { chromium } from "playwright-core";
import postcss from "postcss";
import postcssConfig from "../postcss.config.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = process.env.QA_MIMICRY_V276_OUT ? resolve(process.env.QA_MIMICRY_V276_OUT)
  : await mkdtemp(resolve(tmpdir(), "yautja-mimicry-native-v276-"));
await mkdir(output, { recursive: true });
const missing = new Set(), served = new Set(), errors = [], checks = [];
const sourceHashes = {};
for (const path of ["scripts/qa-hunt-mimicry-management-v276.mjs", "tests/fixtures/phg-native-assets-v276.json"])
  sourceHashes[path] = createHash("sha256").update(await readFile(resolve(root, path))).digest("hex");
const clientSource = await readFile(resolve(root, "app/game/GameClient.tsx"), "utf8");
const writerSource = nativeMimicryWriterModuleV276(clientSource);
sourceHashes["app/game/GameClient.tsx"] = createHash("sha256").update(clientSource).digest("hex");
const report = { version: 279, scope: "Mounted production HuntCanvas/provider, verbatim GameClient writer and native save API, keyboard/virtual standard gamepad/touch input, death/retry/device actions, natural preview completion and native blade contact, real GameAudio receipts and existing sprites. Controlled clear-ground encounter, native lethal contact on an original mission prey, authored test checkpoint and one admitted wall; not full GameClient navigation, physical-controller hardware validation or film-fidelity certification.",
  styles: "Native globals.css processed through the repository postcss.config.mjs, including its Tailwind imports and source declarations; native CSS modules.", audioServices: "context-only; native campaign writer callback and native save API", sourceHashes, output, checks, errors, passed: false };
let browser, server, page, failure, browserDiagnostics, pageDiagnostics, closingBrowser = false;
const diagnosticsEnabled = process.env.QA_MIMICRY_DIAGNOSTICS_V282 === "1";
const diagnosticDeadlineMs = 1000;
const diagnosticEvents = [], resourceSamples = [];
let resourceSampleAttempts = 0;
const recordDiagnostic = (kind, detail = {}) => {
  if (!diagnosticsEnabled) return;
  const event = { at: new Date().toISOString(), kind, ...detail };
  diagnosticEvents.push(event);
  try { appendFileSync(resolve(output, "native-diagnostics-v282.jsonl"), JSON.stringify(event) + "\n"); }
  catch (error) { (report.diagnosticWriteErrors ??= []).push(String(error)); }
};
/** Telemetry must not wait ahead of the original gameplay gates indefinitely. */
const observeDiagnostic = async (label, observation, discardLateValue) => {
  let timer, timedOut = false;
  const pending = Promise.resolve().then(observation);
  try {
    return await Promise.race([pending, new Promise((_, reject) => {
      timer = setTimeout(() => { timedOut = true;
        reject(new Error(`Diagnostic observation exceeded ${diagnosticDeadlineMs} ms: ${label}`));
      }, diagnosticDeadlineMs);
    })]);
  } catch (error) {
    recordDiagnostic("observation-unavailable", { label, timedOut, deadlineMs: diagnosticDeadlineMs, error: String(error) });
    if (timedOut && discardLateValue) void pending.then(discardLateValue).catch(error =>
      recordDiagnostic("observation-unavailable", { label: label + "-late-settlement", error: String(error) }));
    return null;
  } finally { clearTimeout(timer); }
};
const sampleResources = async label => {
  if (!browserDiagnostics || !pageDiagnostics || resourceSampleAttempts >= 16) return;
  resourceSampleAttempts++;
  const sample = await observeDiagnostic(label, async () => {
    const [performance, processInfo, temporary, shared] = await Promise.all([
      pageDiagnostics.send("Performance.getMetrics"), browserDiagnostics.send("SystemInfo.getProcessInfo"),
      statfs(tmpdir()), statfs("/dev/shm"),
    ]);
    const processes = await Promise.all(processInfo.processInfo.slice(0, 32).map(async process => {
      const status = Number.isSafeInteger(process.id) && process.id > 0
        ? await readFile(`/proc/${process.id}/status`, "utf8").catch(() => "") : "";
      return { type: process.type, id: process.id, cpuTime: process.cpuTime,
        rssBytes: status ? Number(status.match(/^VmRSS:\s+(\d+)/m)?.[1] ?? 0) * 1024 : null };
    }));
    return { label, freeMemoryBytes: freemem(),
      temporaryFreeBytes: temporary.bavail * temporary.bsize, sharedFreeBytes: shared.bavail * shared.bsize,
      processes, metrics: Object.fromEntries(performance.metrics.filter(metric =>
        ["JSHeapUsedSize", "JSHeapTotalSize", "Nodes", "Documents", "JSEventListeners"].includes(metric.name))
        .map(metric => [metric.name, metric.value])) };
  });
  if (sample) { resourceSamples.push(sample); recordDiagnostic("resources", sample); }
};
try {
  const cssPlugins = await Promise.all(Object.entries(postcssConfig.plugins)
    .filter(([, options]) => options !== false)
    .map(async ([name, options]) => {
      const { default: plugin } = await import(name);
      return plugin(name === "@tailwindcss/postcss" ? { ...options, base: root } : options);
    }));
  const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/hunt-mimicry-management-v276.fixture.jsx"],
    bundle: true, write: false, platform: "browser", format: "esm", jsx: "automatic", target: "es2022",
    external: ["/game/*", "/assets/*"], outfile: "/tmp/mimicry-native-v276/fixture.js", logLevel: "silent",
    plugins: [{ name: "native-mimicry-writer", setup(builder) {
      builder.onResolve({ filter: /^qa-native-mimicry-writer-v276$/ }, () => ({ path: "writer", namespace: "qa-writer" }));
      builder.onLoad({ filter: /.*/, namespace: "qa-writer" }, () => ({ contents: writerSource, loader: "ts", resolveDir: resolve(root, "app/game") }));
    } }, { name: "native-global-css", setup(builder) {
      builder.onLoad({ filter: /[/\\]app[/\\]globals\.css$/ }, async args => {
        const source = await readFile(args.path, "utf8");
        sourceHashes["app/globals.css"] = createHash("sha256").update(source).digest("hex");
        const result = await postcss(cssPlugins).process(source, { from: args.path });
        return { contents: result.css, loader: "css", resolveDir: dirname(args.path) };
      });
    } }, { name: "native-mimicry-observation", setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes("/node_modules/")) return;
        let contents = readFileSync(args.path, "utf8"); const extension = extname(args.path).slice(1);
        if (/mimicry|Mimicry|huntDeviceRecoveryV276|HuntCanvas|phgCrossbolt|huntFacePerformance/.test(args.path)) sourceHashes[args.path.slice(root.length + 1)] = createHash("sha256").update(contents).digest("hex");
        if (args.path === resolve(root, "app/game/HuntCanvas.tsx")) {
          const marker = "    const fixedStep = 1 / 60;";
          assert.equal(contents.split(marker).length, 2, "unique native lifecycle hook");
          contents = contents.replace(marker, "    window.__onMimicryNativeV276?.({get game(){return game;},input,get assetsReady(){return assetsLoaded;},refresh(){setUi(snapshot(game,mission));}});\n" + marker);
          contents += "\nexport const qaMimicryNativeV276 = { captureCheckpoint, serializeActiveHuntCheckpoint, hurtPlayer, damageEnemy };\n";
        }
        return { contents, resolveDir: dirname(args.path), loader: extension === "css" ? args.path.endsWith(".module.css") ? "local-css" : "css" : extension };
      });
    } }, { name: "case-sensitive-biomask-modules", setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
    } }],
  });
  stop();
  const js = bundle.outputFiles.find(file => file.path.endsWith(".js")).contents;
  const css = bundle.outputFiles.find(file => file.path.endsWith(".css"))?.contents ?? "";
  if (process.argv.includes("--check")) {
    console.log(JSON.stringify({ compiled: true, browserExecuted: false,
      javascriptBytes: js.length, cssBytes: css.length, styles: report.styles, sourceHashes }, null, 2));
    process.exit(0);
  }
  const publicRoot = await realpath(resolve(root, "public"));
  const types = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".wav": "audio/wav" };
  const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#09110f;color:#e5efde;font:14px system-ui}canvas{max-width:100%;height:auto}</style><link rel="stylesheet" href="/fixture.css"><div id="root"></div><script type="module" src="/fixture.js"></script></html>';
  server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url ?? "/", "http://localhost").pathname);
      if (path === "/") { res.writeHead(200, { "content-type": "text/html" }); res.end(html); return; }
      if (path === "/favicon.ico") { res.writeHead(204); res.end(); return; }
      if (path === "/fixture.js" || path === "/fixture.css") {
        res.writeHead(200, { "content-type": path.endsWith(".js") ? "text/javascript" : "text/css" }); res.end(path.endsWith(".js") ? js : css); return;
      }
      if (!/^\/(game|assets|audio|sprites)\//.test(path) || path.includes("\\")) throw Error("Not a public asset path");
      const target = await realpath(resolve(publicRoot, "." + path));
      if (!target.startsWith(publicRoot + sep)) throw Error("Outside public root");
      const bytes = await readFile(target); served.add(path);
      res.writeHead(200, { "content-type": types[extname(target)] ?? "application/octet-stream" }); res.end(bytes);
    } catch { missing.add((req.url ?? "").split("?")[0]); res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/tmp/chromium",
    headless: true, ignoreDefaultArgs: ["--disable-dev-shm-usage"],
    args: ["--no-sandbox", "--disable-accelerated-2d-canvas"] });
  report.browserEnvironment = { executable: process.env.CHROMIUM_PATH ?? "/tmp/chromium", version: browser.version(),
    nodeVersion: process.version, diagnosticsEnabled, diagnosticDeadlineMs, ignoreDefaultArgs: ["--disable-dev-shm-usage"],
    args: ["--no-sandbox", "--disable-accelerated-2d-canvas"] };
  if (diagnosticsEnabled) {
    browserDiagnostics = await observeDiagnostic("browser-session", async () => {
      const session = await browser.newBrowserCDPSession();
      await session.send("Target.setDiscoverTargets", { discover: true });
      return session;
    }, session => session.detach());
    browserDiagnostics?.on("Target.targetCrashed", event => recordDiagnostic("target-crashed", event));
    browser.on("disconnected", () => recordDiagnostic("browser-disconnected", { expectedDuringCleanup: closingBrowser }));
  }
  page = await browser.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 1, hasTouch: true });
  if (diagnosticsEnabled) {
    pageDiagnostics = await observeDiagnostic("page-session", async () => {
      const session = await page.context().newCDPSession(page);
      await session.send("Performance.enable");
      return session;
    }, session => session.detach());
    page.on("crash", () => recordDiagnostic("page-crashed", { completedChecks: checks.length }));
  }
  page.setDefaultTimeout(16000);
  page.on("pageerror", error => errors.push(String(error)));
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  const state = () => page.evaluate(() => window.huntMimicryManagementV276.state());
  const ready = async () => {
    await sampleResources("before-native-ready");
    await page.waitForFunction(() => window.huntMimicryManagementV276?.state()?.ready, null, { timeout: 45000 });
    await sampleResources("native-ready");
    const begin = page.getByRole("button", { name: "Commencer la chasse", exact: true });
    if (await begin.count()) await begin.click();
  };
  const pause = async () => {
    if (!(await state()).paused) await page.keyboard.press("Escape");
    await page.getByRole("heading", { name: "Chasse en pause · Carte et sac", exact: true }).waitFor();
  };
  const resume = async () => {
    if ((await state()).paused) await page.getByRole("button", { name: "Reprendre", exact: true }).click();
  };
  const mark = description => { checks.push(description); console.log("PASS " + description);
    recordDiagnostic("check-passed", { number: checks.length, description }); };
  const lure = page.locator('[data-mimicry-gear="audio-decoy"]');
  const snare = page.locator('[data-mimicry-gear="snare"]');
  const devices = page.locator('[data-hunt-devices-v276]');
  const padTap = async index => {
    await page.evaluate(index => window.huntMimicryManagementV276.padButtons([index]), index);
    await page.waitForFunction(index => window.huntMimicryManagementV276.runtime.input.previousGamepadButtons[index], index);
    await page.evaluate(() => window.huntMimicryManagementV276.padButtons([]));
    await page.waitForFunction(index => !window.huntMimicryManagementV276.runtime.input.previousGamepadButtons[index], index);
  };
  const touch = async locator => {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox(); assert.ok(box);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  await page.goto(origin);
  await ready(); await pause();
  const initial = await state();
  await page.evaluate(() => window.huntMimicryManagementV276.installGamepad());
  await page.waitForFunction(() => window.huntMimicryManagementV276.runtime.input.gamepadNeedsNeutral === false);
  const nextVoice = lure.getByRole("button", { name: "Voix suivante pour le leurre sonore", exact: true });
  for (let steps = 0; steps < 80 && !await nextVoice.evaluate(node => node === document.activeElement); steps++) await padTap(13);
  assert.equal(await nextVoice.evaluate(node => node === document.activeElement), true, "native pad navigation reaches the voice control");
  await padTap(0);
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().program["audio-decoy"].clipId === "yautja-roar");
  await padTap(0);
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().program["audio-decoy"].clipId === "yautja-click");
  assert.equal((await state()).program.snare.clipId, "yautja-click");
  assert.equal((await state()).elapsed, initial.elapsed);
  assert.deepEqual((await state()).slots, initial.slots);
  mark("native gamepad polling reaches and cycles only acquired voices, preserving the other programme, charges and paused simulation");

  await lure.locator("select").selectOption("yautja-roar");
  const previewStart = await state();
  await lure.getByRole("button", { name: "Écouter la voix du leurre sonore", exact: true }).click();
  await page.waitForFunction(() => window.huntMimicryManagementV276.channelState().some(channel => channel.accepted && !channel.stopped && channel.age > .025));
  const previewDuring = await state();
  // The trusted pointer start focuses this button. Space activates the same
  // real control immediately, without spending the short cue on another
  // Playwright scroll/stability wait before its natural end.
  await page.keyboard.press("Space");
  assert.equal(previewDuring.elapsed, previewStart.elapsed);
  assert.deepEqual(previewDuring.slots, previewStart.slots);
  assert.deepEqual(previewDuring.program, previewStart.program);
  assert.equal(previewDuring.noiseCount, previewStart.noiseCount);
  assert.equal(await page.evaluate(() => window.huntMimicryManagementV276.channelState().every(channel => channel.stopped)), true);
  assert.equal(await page.evaluate(() => window.huntMimicryManagementV276.channelEvents.some(event => event.action === "dispose")), true);
  mark("preview starts a real accepted audio-clock receipt during pause and toggles off without world noise, programme changes or charge use");
  await lure.getByRole("button", { name: "Écouter la voix du leurre sonore", exact: true }).click();
  await page.waitForFunction(() => window.huntMimicryManagementV276.channelState().some(channel => channel.accepted && !channel.stopped));
  await resume();
  await page.waitForFunction(() => window.huntMimicryManagementV276.channelState().every(channel => channel.stopped));
  await pause();
  await lure.locator("select").selectOption("yautja-click");
  mark("resuming the native hunt stops the paused preview before returning to field audio");
  const completedPreviewStart = await state();
  const acceptedPreviewCount = () => page.evaluate(() => window.huntMimicryManagementV276.channelEvents
    .filter(event => event.action === "cue" && event.accepted).length);
  const acceptedBefore = await acceptedPreviewCount();
  await lure.getByRole("button", { name: "Écouter la voix du leurre sonore", exact: true }).click();
  await page.waitForFunction(count => window.huntMimicryManagementV276.channelEvents
    .filter(event => event.action === "cue" && event.accepted).length === count + 1, acceptedBefore);
  await lure.getByRole("button", { name: "Écouter la voix du leurre sonore", exact: true }).waitFor();
  await lure.getByRole("button", { name: "Écouter la voix du leurre sonore", exact: true }).click();
  await page.waitForFunction(count => window.huntMimicryManagementV276.channelEvents
    .filter(event => event.action === "cue" && event.accepted).length === count + 2, acceptedBefore);
  await lure.getByRole("button", { name: "Écouter la voix du leurre sonore", exact: true }).waitFor();
  assert.equal((await state()).elapsed, completedPreviewStart.elapsed);
  assert.deepEqual((await state()).slots, completedPreviewStart.slots);
  assert.equal((await state()).noiseCount, completedPreviewStart.noiseCount);
  mark("natural native voice completion returns the preview control to idle and one new click replays it without advancing the hunt or spending a charge");
  const writeBaseline = await state();
  assert.equal(await lure.locator('option[value="congo-releve"]').isDisabled(), true);
  await page.evaluate(() => window.huntMimicryManagementV276.refuseWrites(true));
  await lure.locator("select").selectOption("yautja-roar");
  await page.getByRole("alert").filter({ hasText: "Enregistrement non confirmé" }).waitFor();
  assert.equal((await state()).program["audio-decoy"].clipId, "yautja-click");
  assert.equal(await lure.locator("select").inputValue(), "yautja-click");
  await page.evaluate(() => window.huntMimicryManagementV276.refuseWrites(false));
  await page.getByRole("button", { name: "Réessayer l’enregistrement des pièges", exact: true }).click();
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().program["audio-decoy"].clipId === "yautja-roar");
  let current = await state();
  assert.equal(current.storedProfile.program["audio-decoy"].clipId, "yautja-roar");
  assert.equal(current.runtimeSerial, initial.runtimeSerial);
  assert.equal(current.elapsed, writeBaseline.elapsed);
  assert.deepEqual(current.player, writeBaseline.player);
  mark("refused native campaign write keeps active choices; explicit retry confirms them without restarting the live hunt");

  await page.evaluate(() => window.huntMimicryManagementV276.loseNextConfirmation());
  await snare.locator("select").selectOption("yautja-roar");
  await page.getByRole("alert").filter({ hasText: "Enregistrement non confirmé" }).waitFor();
  assert.equal((await state()).program.snare.clipId, "yautja-click");
  assert.equal((await state()).pendingWrite, true);
  await page.getByRole("button", { name: "Réessayer l’enregistrement des pièges", exact: true }).click();
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().program.snare.clipId === "yautja-roar");
  assert.equal((await state()).pendingWrite, false);
  mark("lost native readback is reconciled before the retry activates its proposal");

  await lure.locator("select").selectOption("yautja-click");
  await lure.getByRole("button", { name: "Poser au sol", exact: true }).click();
  const originalCharges = (await state()).slots[0].charges;
  await resume(); await page.keyboard.press("3");
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().traps.some(trap => trap.armed));
  await pause();
  await page.evaluate(() => window.huntMimicryManagementV276.checkpoint());
  const physicalId = (await state()).traps[0].id;
  await lure.locator("select").selectOption("yautja-roar");
  assert.equal((await state()).traps[0].mimicryV275.configuration.clipId, "yautja-click");
  await resume(); await page.evaluate(() => window.huntMimicryManagementV276.defeat());
  await page.getByRole("heading", { name: "Le rite n’est pas terminé", exact: true }).waitFor();
  await page.getByRole("button", { name: /^(Réessayer|Reprendre au relais)$/ }).click();
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().phase !== "dead");
  await pause(); current = await state();
  assert.equal(current.program["audio-decoy"].clipId, "yautja-roar");
  assert.equal(current.traps.find(trap => trap.id === physicalId).mimicryV275.configuration.clipId, "yautja-click");
  mark("native death and checkpoint retry keep the confirmed next-device choice while the deployed trap keeps its original recording");

  const anchorX = current.player.x;
  await resume(); await page.keyboard.down("ArrowLeft");
  await page.waitForFunction(x => window.huntMimicryManagementV276.state().player.x < x - 115, anchorX);
  await page.keyboard.up("ArrowLeft"); await pause();
  assert.equal(await devices.getByRole("button", { name: /^Récupérer/ }).isDisabled(), true);
  await devices.getByText("Approche-toi du dispositif.", { exact: true }).waitFor();
  assert.equal((await state()).slots[0].charges, originalCharges - 1);
  await resume(); await page.keyboard.down("ArrowRight");
  await page.waitForFunction(x => window.huntMimicryManagementV276.state().player.x >= x - 5, anchorX);
  await page.keyboard.up("ArrowRight"); await pause();
  mark("actual keyboard movement outside reach disables collection and leaves the spent charge unchanged");

  await page.evaluate(() => window.huntMimicryManagementV276.admitWall(true));
  await devices.getByText("Un obstacle empêche de l’atteindre.", { exact: true }).waitFor();
  assert.equal(await devices.getByRole("button", { name: /^Récupérer/ }).isDisabled(), true);
  assert.equal(await devices.getByRole("button", { name: /^Neutraliser/ }).isDisabled(), true);
  await page.evaluate(() => window.huntMimicryManagementV276.admitWall(false));
  // The fixture requests a native React snapshot; wait for its DOM commit
  // before reading enabled state, rather than racing the scheduled render.
  await devices.getByText("Un obstacle empêche de l’atteindre.", { exact: true }).waitFor({ state: "hidden" });
  assert.equal(await devices.getByRole("button", { name: /^Récupérer/ }).isEnabled(), true);
  mark("native solid wall occlusion blocks both local actions; removing the admitted wall restores access");

  await devices.scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(output, "management-desktop.png") });
  const pauseTime = (await state()).elapsed;
  await page.setViewportSize({ width: 390, height: 844 });
  await devices.scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(output, "management-mobile.png") });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal((await state()).elapsed, pauseTime);
  const hitTargets = await devices.locator("button").evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().height >= 43.8));
  assert.equal(hitTargets, true);
  assert.equal(await page.locator('[data-hunt-mimicry-v275] :is(button,select)').evaluateAll(nodes => nodes.every(node => node.getBoundingClientRect().height >= 43.8)), true);
  await touch(lure.getByRole("button", { name: "Voix précédente pour le leurre sonore", exact: true }));
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().program["audio-decoy"].clipId === "yautja-click");
  await touch(lure.getByRole("button", { name: "Voix suivante pour le leurre sonore", exact: true }));
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().program["audio-decoy"].clipId === "yautja-roar");
  assert.equal((await state()).elapsed, pauseTime);
  mark("native device management fits 390px, retains 44px action targets and freezes simulation while paused");
  await page.setViewportSize({ width: 1280, height: 960 });
  const beforeRecovery = await state();
  await devices.getByRole("button", { name: /^Récupérer/ }).click();
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().traps.length === 0);
  current = await state();
  assert.equal(current.slots[0].charges, originalCharges);
  assert.equal(current.slots[0].cooldownRemainingSeconds, beforeRecovery.slots[0].cooldownRemainingSeconds);
  assert.equal(await devices.getByRole("button", { name: /^Récupérer/ }).count(), 0);
  assert.equal(await devices.getByRole("heading", { name: "Dispositifs sur le terrain", exact: true }).evaluate(node => node === document.activeElement), true);
  mark("native recovery removes the intact device and restores exactly one charge with cooldown unchanged");

  await lure.getByRole("button", { name: "Appels répétés", exact: true }).click();
  await resume();
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().slots[0].cooldownRemainingSeconds === 0);
  await page.keyboard.press("3");
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().traps.some(trap => trap.mimicryV275.pulseSerial > 0));
  await pause();
  assert.equal(await devices.getByRole("button", { name: /^Récupérer/ }).isDisabled(), true);
  const usedCharges = (await state()).slots[0].charges;
  await devices.getByRole("button", { name: /^Neutraliser/ }).click();
  assert.equal((await state()).traps.length, 0);
  assert.equal((await state()).queuedAudio, 0);
  assert.equal((await state()).slots[0].charges, usedCharges);
  mark("a triggered lure can be neutralized locally without a charge refund or retained audio event");

  await page.evaluate(() => window.huntMimicryManagementV276.storeResume());
  await lure.locator("select").selectOption("yautja-click");
  assert.equal((await state()).storedProfile.program["audio-decoy"].clipId, "yautja-click");
  await page.reload(); await ready(); await pause();
  current = await state();
  assert.equal(current.resumeFailed, false);
  assert.equal(current.program["audio-decoy"].clipId, "yautja-click");
  assert.equal(current.program["audio-decoy"].trigger, "repeat");
  assert.equal(current.queuedAudio, 0);
  mark("a full page reload resumes the native checkpoint and keeps the newer confirmed campaign program without audio replay");

  await page.evaluate(() => window.huntMimicryManagementV276.newHunt(false));
  await ready(); await pause();
  assert.equal((await state()).program["audio-decoy"].clipId, "yautja-click");
  assert.equal((await state()).program["audio-decoy"].trigger, "repeat");
  assert.equal((await state()).program["audio-decoy"].placement, "ground");
  mark("a newly mounted native hunt inherits the campaign program");

  await page.setViewportSize({ width: 390, height: 844 });
  await touch(lure.getByRole("button", { name: "Fixer au corps", exact: true }));
  await touch(lure.getByRole("button", { name: "Voix suivante pour le leurre sonore", exact: true }));
  // The native rite registry accepts a lethal-contact proof only in a live hunt.
  // Resume through the same touchscreen control before admitting the prey.
  await touch(page.getByRole("button", { name: "Reprendre", exact: true }));
  const corpseId = await page.evaluate(() => window.huntMimicryManagementV276.admitCorpse());
  const corpseCharges = (await state()).slots[0].charges;
  await touch(page.locator("summary").filter({ hasText: "Équipement et techniques" }));
  await touch(page.getByRole("button", { name: /^Leurre audio \d/ }));
  await page.waitForFunction(id => window.huntMimicryManagementV276.state().traps.some(trap => trap.mimicryV275.anchor?.corpseId === id && trap.mimicryV275.pulseSerial > 0), corpseId);
  const corpseState = await state(), attached = corpseState.traps.find(trap => trap.mimicryV275.anchor?.corpseId === corpseId);
  const corpse = corpseState.corpses.find(corpse => corpse.id === corpseId);
  assert.equal(attached.mimicryV275.configuration.clipId, "yautja-roar");
  assert.equal(attached.x, corpse.x);
  assert.equal(attached.y, corpse.y - 12);
  assert.equal(corpseState.slots[0].charges, corpseCharges - 1);
  await page.locator("canvas").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(output, "corpse-lure-mobile.png") });
  await pause();
  await touch(devices.getByRole("button", { name: /^Neutraliser/ }));
  assert.equal((await state()).traps.length, 0);
  assert.equal((await state()).slots[0].charges, corpseCharges - 1);
  assert.equal((await state()).queuedAudio, 0);
  mark("real touch input programs and deploys a corpse lure on a body registered by native lethal contact; its chosen voice emits from the body and neutralization cannot refund it");
  await page.setViewportSize({ width: 1280, height: 960 });

  await page.evaluate(() => window.huntMimicryManagementV276.newHunt(false));
  await ready();
  const meleeCorpseId = await page.evaluate(() => window.huntMimicryManagementV276.admitCorpse());
  await page.keyboard.press("3");
  await page.waitForFunction(id => window.huntMimicryManagementV276.state().traps.some(trap =>
    trap.mimicryV275.anchor?.corpseId === id && trap.mimicryV275.pulseSerial > 0), meleeCorpseId);
  const beforeBladeContact = await state();
  assert.equal(beforeBladeContact.traps.length, 1);
  // The actual standing wristblade mask reaches this body-mounted emitter.
  // No direct combat-function call or enlarged ground-device hitbox is used.
  await page.keyboard.press("j");
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().traps.length === 0);
  await page.waitForFunction(() => window.huntMimicryManagementV276.channelState().every(channel => channel.stopped));
  await pause();
  assert.equal((await state()).slots[0].charges, beforeBladeContact.slots[0].charges);
  assert.equal((await state()).queuedAudio, 0);
  assert.ok((await state()).corpses.some(corpse => corpse.id === meleeCorpseId));
  mark("a real keyboard wristblade strike neutralizes the emitting corpse lure through the native contact mask, preserving the body and spent charge while clearing its audio");

  await page.evaluate(() => window.huntMimicryManagementV276.newHunt(true));
  await ready(); await pause();
  await devices.waitFor();
  assert.deepEqual((await state()).slots.map(slot => slot.gearId), ["motion-sensor", "netgun"]);
  await resume(); await page.keyboard.press("3");
  await page.waitForFunction(() => window.huntMimicryManagementV276.state().sensors.some(sensor => sensor.phase === "active"));
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(() => {
    const s = window.huntMimicryManagementV276.state();
    return s.sensors[0] && s.player.x + s.player.width / 2 >= s.sensors[0].x - 55;
  });
  await page.keyboard.up("ArrowRight");
  await page.locator("canvas").first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: resolve(output, "motion-sensor-native.png") });
  await pause();
  await devices.getByText("Capteur de mouvement", { exact: false }).waitFor();
  assert.equal(await devices.getByRole("button", { name: /^Récupérer/ }).isDisabled(), true);
  assert.equal(await devices.getByRole("button", { name: /^Neutraliser/ }).isEnabled(), true);
  const sensorCharges = (await state()).slots[0].charges;
  await devices.getByRole("button", { name: /^Neutraliser/ }).click();
  assert.equal((await state()).sensors.length, 0);
  assert.equal((await state()).slots[0].charges, sensorCharges);
  mark("sensor-only loadout exposes management and a used native detector can be neutralized after a real approach");
  await page.waitForLoadState("networkidle");
  assert.deepEqual([...missing].sort(), [], "every requested native sprite, layer and audio file must be hydrated");
  mark("all observed native field, gear, body and audio requests resolve without missing assets or fallback substitutions");
  assert.deepEqual(errors, []); report.passed = true;
} catch (error) {
  failure = error; report.failure = String(error); report.failureStack = error?.stack ?? null;
  if (page) await page.screenshot({ path: resolve(output, "failure.png") }).catch(() => {});
} finally {
  stop();
  if (page) report.state = await page.evaluate(() => window.huntMimicryManagementV276?.state()).catch(() => null);
  if (page) report.audioChannels = await page.evaluate(() => ({ channels: window.huntMimicryManagementV276?.channelState(), events: window.huntMimicryManagementV276?.channelEvents })).catch(() => null);
  report.assets = { served: [...served], missing: [...missing], nativeAssetsComplete: missing.size === 0,
    visualFidelityVerified: false };
  closingBrowser = true;
  try { await browser?.close(); }
  catch (error) {
    report.cleanupFailure = String(error); report.passed = false;
    if (!failure) { failure = error; report.failure = String(error); }
  }
  await new Promise(resolve => server ? server.close(resolve) : resolve());
  if (diagnosticsEnabled) report.diagnosticsV282 = { events: diagnosticEvents, resourceSamples, resourceSampleAttempts,
    observationDeadlineMs: diagnosticDeadlineMs,
    scope: "At most 16 resource observations, each with a 1000 ms diagnostic-only deadline; unchanged Chromium flags and gameplay assertions; no automatic retry or inferred crash cause." };
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ passed: report.passed, checks, missingAssets: missing.size, errors, output, failure: report.failure }, null, 2));
}
if (failure) process.exitCode = 1;
