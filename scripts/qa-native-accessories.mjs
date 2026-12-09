/** Targeted browser proof of native cuts, zone alpha and the Homeworld player frame. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { build } from "esbuild";
import ts from "typescript";
import { chromium } from "playwright-core";
import { gauntletFrontArmMatrixV145 } from "../app/game/systems/gauntletRigSpritesV139.ts";
import { multiplyAffine } from "../app/game/hunterRig.ts";
import { HUNTER_GAUNTLET_HINGE } from "../app/game/hunterVisuals.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, process.env.NATIVE_ACCESSORY_REPORT_DIR || "production/mounted-perspective-20261206/native-accessories/browser");
mkdirSync(out, { recursive: true });
const sourcePaths = ["app/game/HunterRigPreview.tsx", "app/game/HomeworldModularHunter.tsx", "app/game/HuntCanvas.tsx",
  "app/game/hunterNativeAccessories.ts", "app/game/hunterNativeAccessoryData.json", "app/game/hunterRig.ts",
  "app/game/hunterPieceZonesV148.ts", "app/game/hunterCasterColorsV188.ts", "app/game/systems/gauntletRigSpritesV139.ts",
  "tests/browser/native-accessories.fixture.tsx", "scripts/qa-native-accessories.mjs"];
const sourceHashes = () => Object.fromEntries(sourcePaths.map(path => [path, createHash("sha256").update(readFileSync(resolve(root, path))).digest("hex")]));
const sourceHashesAtStart = sourceHashes();
const source = readFileSync(resolve(root, "app/game/HuntCanvas.tsx"), "utf8");
const ast = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const canvasFunctions = ["applyAffine", "drawRegisteredLayer"].map(name => {
  const node = ast.statements.find(statement => ts.isFunctionDeclaration(statement) && statement.name?.text === name);
  assert.ok(node, name); return node.getText(ast);
}).join("\n");
const canvasModule = `
import { relativeBoneMatrix, solveHunterRig, HUNTER_RIG_CANVAS } from "./app/game/hunterRig";
import { hunterNativeAccessoryForCutSource, hunterNativeAccessorySourceTransform, hunterNativeAccessoryTransform } from "./app/game/hunterNativeAccessories";
import { pieceCanvasSourceV148, pieceZoneColorsV148, biomaskZoneColorsV148 } from "./app/game/hunterPieceZonesV148";
import { casterZoneColorsV188 } from "./app/game/hunterCasterColorsV188";
import { chromaticsForPieceV146 } from "./app/game/hunterPiecesV146";
import { chromaticCanvasSourceV113 } from "./app/game/hunterChromaticCanvasV113";
import { decalCanvasSourceV133 } from "./app/game/decalCanvasV133";
import { armorWearCanvasV172 } from "./app/game/hunterArmorWearV172";
const HUNTER_BIND_FRAME=solveHunterRig({pose:"idle",phase:0,facing:1,aimAngle:0});
${canvasFunctions}
export { drawRegisteredLayer };
`;
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/native-accessories.fixture.tsx"],
  bundle: true, write: false, platform: "browser", jsx: "automatic", target: "es2022", logLevel: "silent",
  outfile: "/tmp/native-accessory-proof/fixture.js", external: ["/game/*", "/assets/*"],
  plugins: [{ name: "native-canvas-production-functions", setup(builder) {
    builder.onResolve({ filter: /^native-accessory-canvas$/ }, () => ({ path: "native-canvas", namespace: "actual-functions" }));
    builder.onLoad({ filter: /.*/, namespace: "actual-functions" }, () => ({ contents: canvasModule, loader: "ts", resolveDir: root }));
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Accessoires natifs</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#111b18;color:#edf6ee;font:15px Arial,sans-serif}h1{font-size:23px}h2{font-size:15px}.controls{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0}.columns{display:grid;grid-template-columns:repeat(4,256px);gap:20px}.rig{position:relative;width:256px;height:384px;background:linear-gradient(45deg,#263a30 25%,transparent 25%,transparent 75%,#263a30 75%),linear-gradient(45deg,#263a30 25%,#21332c 25%,#21332c 75%,#263a30 75%);background-size:20px 20px;background-position:0 0,10px 10px;border-bottom:1px solid #8eac8a}.rig>canvas{display:block;width:256px;height:384px}button,select{font:inherit}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const publicRoot = resolve(root, "public"), execute = promisify(execFile), fallback = new Map(), missing = new Set(), served = new Map();
const mime = { ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  const special = pathname === "/" ? ["text/html;charset=utf-8", html] : pathname === "/fixture.js" ? ["text/javascript", js.contents]
    : pathname === "/fixture.css" ? ["text/css", css?.contents || ""] : null;
  if (special) { response.writeHead(200, { "Content-Type": special[0] }); response.end(special[1]); return; }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const file = resolve(publicRoot, "." + decodeURIComponent(pathname));
  let bytes;
  if (file.startsWith(publicRoot + sep) && existsSync(file)) bytes = readFileSync(file);
  else if (/^\/game\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes("..")) {
    if (!fallback.has(pathname)) fallback.set(pathname, execute("git", ["show", `HEAD:public${pathname}`], {
      cwd: root, maxBuffer: 8 * 1024 * 1024, timeout: 45000, encoding: "buffer",
    }).then(result => result.stdout, () => null));
    bytes = await fallback.get(pathname);
  }
  if (bytes) {
    served.set("public" + pathname, createHash("sha256").update(bytes).digest("hex"));
    response.writeHead(200, { "Content-Type": mime[extname(file)] || "application/octet-stream" }); response.end(bytes);
  } else { missing.add(pathname); response.writeHead(404); response.end(); }
});
let browser, failure;
const errors = [], records = [], captures = [], ground = [], failuresRecovered = [];
try {
  await new Promise((ok, fail) => { server.once("error", fail); server.listen(0, "127.0.0.1", ok); });
  const loadedProvider = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = loadedProvider?.default ?? loadedProvider;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH || "/usr/bin/chromium", headless: true });
  const page = await browser.newPage({ viewport: { width: 1180, height: 650 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(20000); page.on("pageerror", error => errors.push(error.message));
  const state = async () => JSON.parse(await page.locator("[data-state]").textContent());
  const ready = async () => {
    await page.waitForFunction(() => {
      const state = JSON.parse(document.querySelector("[data-state]")?.textContent || "null");
      const canvas = JSON.parse(document.querySelector("[data-canvas-state]")?.textContent || "null");
      return state && canvas && Object.keys(state).every(key => state[key] === canvas[key]);
    });
    const images = await page.locator(".columns img").evaluateAll(images => Promise.all(images.map(image => image.decode().then(() => image.naturalWidth > 0, () => false))));
    assert.ok(images.every(Boolean), "Every visible image decodes");
    const current = await state();
    if (current.zones) await page.waitForFunction(() => [...document.querySelectorAll('[data-preview] canvas[data-piece-zones-v148="caster"]')]
      .filter(node => node.dataset.rigSlot?.startsWith("caster-")).length === 7);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const canvas = JSON.parse(await page.locator("[data-canvas-state]").textContent());
    assert.equal(canvas.loaded, true);
    for (const check of canvas.alphaChecks) { assert.equal(check.alphaMismatch, 0); assert.ok(check.rgbChanged > 0); }
    assert.equal(await page.locator('[data-homeworld] [data-modular-status="native-equipped-rig"]').count(), 1);
    assert.equal(await page.locator('[data-homeworld] [data-hunter-rig-camera]').count(), 0, "World frame does not acquire an automatic preview camera");
    for (const target of ["[data-preview]", "[data-homeworld]"]) for (const slot of ["caster-muzzle", "blade-housing", "weapon-combistick", "gear-netgun"]) {
      assert.equal(await page.locator(`${target} [data-rig-slot="${slot}"]`).count(), current.equipped ? 1 : 0, `${target}/${slot}`);
    }
    assert.ok(canvas.sources.every(source => source.startsWith("data:") || source.includes("/accessories-fitted/") || source.includes(`/rig-gauntlets/${current.model}/`)));
    records.push({ ...current, alphaChecks: canvas.alphaChecks, canvasSources: canvas.sources.map(source => source.startsWith("data:") ? "custom SVG" : new URL(source).pathname) });
  };
  const capture = async name => { await page.locator(".columns").screenshot({ path: resolve(out, name + ".png") }); captures.push(name + ".png"); };
  await page.goto(`http://127.0.0.1:${server.address().port}/`); await ready();
  for (const morph of ["classic", "elder", "super", "feral", "huntress", "young"]) {
    await page.locator("[data-morph]").selectOption(morph); await ready();
    const measure = await page.evaluate(() => {
      const points = [];
      for (const side of ["front", "back"]) {
        const rig = document.querySelector(`[data-homeworld] [data-rig-slot="body-foot-${side}"] img`)
          ?? document.querySelector(`[data-homeworld] img[data-rig-slot="body-foot-${side}"]`);
        const reference = document.querySelector(`[data-static] [data-homeworld-body-part="foot-${side}"] img`);
        const rigBox = rig.getBoundingClientRect(), refBox = reference.getBoundingClientRect();
        const rigFrame = document.querySelector("[data-homeworld]").getBoundingClientRect(), refFrame = document.querySelector("[data-static]").getBoundingClientRect();
        points.push({ side, dx: (rigBox.x - rigFrame.x) - (refBox.x - refFrame.x), dy: (rigBox.y - rigFrame.y) - (refBox.y - refFrame.y),
          dw: rigBox.width - refBox.width, dh: rigBox.height - refBox.height, sameSource: rig.src === reference.src });
      }
      return points;
    });
    for (const point of measure) {
      assert.equal(point.sameSource, true); for (const key of ["dx", "dy", "dw", "dh"]) assert.ok(Math.abs(point[key]) < .02, `${morph}/${point.side}/${key}: ${point[key]}`);
    }
    ground.push({ morph, feet: measure }); await capture(`${morph}-native-idle`);
  }
  await page.locator("[data-morph]").selectOption("classic");
  await page.locator("[data-open]").check(); await page.locator("[data-facing]").click(); await page.locator("select[data-pose]").selectOption("run"); await ready();
  await capture("classic-running-left-open");
  await page.locator("[data-extended]").uncheck(); await page.locator("select[data-pose]").selectOption("climb"); await ready(); await capture("classic-climbing-left-retracted");
  await page.locator("[data-morph]").selectOption("super"); await page.locator("[data-model]").selectOption("wolf"); await page.locator("[data-zones]").check();
  await page.locator("select[data-pose]").selectOption("idle"); await page.locator("[data-facing]").click(); await ready(); await capture("super-wolf-custom-colors");
  const colored = JSON.parse(await page.locator("[data-canvas-state]").textContent());
  assert.ok(colored.sources[0].startsWith("data:image/svg+xml,")); assert.ok(colored.sources[1].startsWith("data:image/svg+xml,"));
  await page.locator("[data-zones]").uncheck(); await page.locator("[data-equipped]").uncheck(); await ready(); await capture("super-wolf-unequipped");
  await page.reload(); await ready(); assert.equal((await state()).morph, "super", "The real serializer retains selected anatomy");
  await page.route("**/accessories-fitted/super/gauntlet-factory-lid.png", route => route.abort("failed"));
  await page.reload(); await ready(); await page.locator("[data-open]").check(); await ready();
  const fallbackState = await page.locator('[data-preview] img[data-rig-slot="gauntlet-lid"]').evaluate(node => {
    const matrix = new DOMMatrix(getComputedStyle(node).transform);
    return { src: new URL(node.src).pathname, hasPlacement: !!node.closest("[data-rig-placement]"),
      width: node.style.width, height: node.style.height, matrix: { a: matrix.a, b: matrix.b, c: matrix.c, d: matrix.d, e: matrix.e, f: matrix.f } };
  });
  const hinge = HUNTER_GAUNTLET_HINGE, cos = Math.cos(-1.12), sin = Math.sin(-1.12);
  const expected = multiplyAffine(gauntletFrontArmMatrixV145("super", true),
    { a: cos, b: sin, c: -sin, d: cos, e: hinge.x - cos * hinge.x + sin * hinge.y, f: hinge.y - sin * hinge.x - cos * hinge.y });
  assert.equal(fallbackState.src, "/game/assets/v139/rig-gauntlets/jungle-hunter/lid.svg");
  assert.equal(fallbackState.hasPlacement, false); assert.equal(fallbackState.width, "100%"); assert.equal(fallbackState.height, "100%");
  for (const key of ["a", "b", "c", "d", "e", "f"]) assert.ok(Math.abs(fallbackState.matrix[key] - expected[key]) < .001,
    `Fallback restores original open-lid ${key}: ${fallbackState.matrix[key]} vs ${expected[key]}`);
  failuresRecovered.push({ scenario: "missing fitted lid followed by open command", ...fallbackState, expected });
  await capture("super-failed-cut-original-open-lid");
  assert.deepEqual(errors, []); assert.deepEqual([...missing], []);
} catch (error) { failure = error; }
finally {
  if (browser) await browser.close(); await new Promise(resolve => server.close(resolve));
  const sourceHashesAtEnd = sourceHashes();
  const sourceChangesDuringRun = sourcePaths.filter(path => sourceHashesAtStart[path] !== sourceHashesAtEnd[path]);
  if (sourceChangesDuringRun.length) failure ??= new Error("Source changed during browser proof: " + sourceChangesDuringRun.join(", "));
  writeFileSync(resolve(out, "report.json"), JSON.stringify({ status: failure ? "FAIL" : "PASS", error: failure?.stack,
    records, captures, footRegistration: ground, failuresRecovered, consoleErrors: errors, missing: [...missing],
    sourceHashesAtStart, sourceHashesAtEnd, sourceChangesDuringRun,
    captureHashes: Object.fromEntries(captures.map(path => [path, createHash("sha256").update(readFileSync(resolve(out, path))).digest("hex")])),
    scope: "Six original bodies; same-frame Homeworld feet; exact production Canvas accessory painter; zone alpha; two gauntlet identities; hide/show; serializer reload.",
    canvasPainterSha256: createHash("sha256").update(canvasFunctions).digest("hex"),
    served: Object.fromEntries([...served].sort(([a], [b]) => a.localeCompare(b))) }, null, 2) + "\n");
}
if (failure) throw failure;
console.log(JSON.stringify({ status: "PASS", observations: records.length, captures: captures.length, bodies: ground.length,
  maximumFootFrameDifference: Math.max(...ground.flatMap(item => item.feet.flatMap(point => [point.dx, point.dy, point.dw, point.dh].map(Math.abs)))) }));
