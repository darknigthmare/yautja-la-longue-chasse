/** Controlled render samples. Run from the repository root with Node and
 * Chromium. The default destination is temporary. --save records the batch.
 * Each PNG is one unmodified draw of the native scene and hands, no montage. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const output = process.argv.includes("--save") ? "production/fps-immersion-20261212/grips"
  : await mkdtemp(path.join(tmpdir(), "fps-grips-"));
console.log("Destination", output);
const sha = data => createHash("sha256").update(data).digest("hex");
const bundle = await build({ stdin: { contents: `
  export { drawFpsHandsV1 } from './app/game/fps/fpsHandsV1';
  export { fpsHandsDiagnosticsV1 } from './app/game/fps/fpsHandsDiagnosticsV1';
  export { observeFpsGripV1 } from './app/game/fps/fpsGripGestureV1';
  export { drawHuntFirstPersonV1, huntFirstPersonCameraV1 } from './app/game/fps/huntFirstPersonV1';
  export { MISSION_BY_ID } from './app/game/data';`,
  resolveDir: process.cwd(), loader: "ts" },
  bundle: true, platform: "browser", write: false, format: "iife", globalName: "game" });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-accelerated-2d-canvas"] });
const report = { scope: "Controlled pose studies, not campaign input or film comparisons.",
  browser: browser.version(), sources: {}, samples: [], images: {} };
try {
  for (const file of ["fpsGripGestureV1.ts", "fpsHandsV1.ts", "fpsHandAssetsV1.ts", "fpsHandsDiagnosticsV1.ts"]) {
    const src = "app/game/fps/" + file;
    report.sources[src] = sha(await readFile(src));
  }
  const page = await browser.newPage();
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://study.local") return route.abort();
    if (url.pathname === "/") return route.fulfill({ contentType: "text/html", body: "<!doctype html>" });
    const file = path.join("public", url.pathname);
    report.images[url.pathname] = sha(await readFile(file));
    return route.fulfill({ path: file });
  });
  await page.goto("http://study.local/");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await mkdir(output, { recursive: true });
  for (const family of ["classic", "avp", "feral"]) {
    const captures = await page.evaluate(async family => {
      const appearance = { presetId: "jungle-hunter", armorStyleId: family === "avp" ? "avp" : "classic",
        bodyMorphId: family === "feral" ? "feral" : "classic" };
      const maskId = family === "avp" ? "celtic" : family === "feral" ? "feral" : "jungle";
      const rest = { kind: "weapon", id: "wristblades", state: "folded" };
      const tool = { kind: "gear", id: "netgun" };
      const long = { kind: "weapon", id: "rifle", modelId: "broken-tusk-rifle-neca" };
      const before = family === "feral" ? tool : rest;
      const after = family === "classic" ? long : family === "avp" ? tool : rest;
      const names = { wristblades: "Lames de poignet", rifle: "Burner", netgun: "Lance-filet" };
      const owner = {}, images = new Map(), output = [];
      const canvas = document.createElement("canvas");
      const width = canvas.width = family === "avp" ? 390 : 640;
      const height = canvas.height = family === "avp" ? 638 : 480;
      const ctx = canvas.getContext("2d");
      const draws = [], nativeDraw = ctx.drawImage.bind(ctx);
      ctx.drawImage = (image, ...args) => {
        const src = image.src && new URL(image.src).pathname;
        if (src?.startsWith("/game/assets/fps/") && !src.includes("terrain-v1/")) {
          const { a, b, c, d, e, f } = ctx.getTransform();
          draws.push({ src, crop: args.slice(0, 4), transform: [a, b, c, d, e, f] });
        }
        return nativeDraw(image, ...args);
      };
      const camera = game.huntFirstPersonCameraV1({ x: 180, y: 501, width: 42, height: 83, facing: 1 }, width, height);
      const aim = { x: width / 2, y: camera.horizon };
      const pose = (activeItem, seconds) => ({ appearance, activeItem, seconds, attack: 0, charge: 0, held: true,
        weaponId: activeItem.kind === "weapon" ? activeItem.id : "wristblades", modelId: activeItem.modelId,
        bladeExtension: 0, vanishingPoint: { x: .5, y: aim.y / height } });
      const backdrop = "/game/backgrounds/jungle-depth-v4.webp", terrain = "/game/assets/fps/terrain-v1/surface.png";
      const assets = [backdrop, terrain, "/game/assets/fps/hands-v1/" + family + "-arms.png"];
      for (const item of [before, after]) assets.push(game.fpsHandsDiagnosticsV1(pose(item, 0), width, height).foreground.src);
      for (const src of assets) {
        const image = new Image();
        image.src = src;
        await image.decode();
        images.set(src, image);
      }
      game.observeFpsGripV1(owner, pose(before, 0));
      for (const [phase, elapsed] of [["lower", 0], ["reach", .192], ["clasp", .234],
        ["clasp", .266], ["raise", .40], ["rest", .5]]) {
        draws.length = 0;
        const frame = pose(after, 1 + elapsed);
        frame.gesture = game.observeFpsGripV1(owner, frame);
        const diagnostic = game.fpsHandsDiagnosticsV1(frame, width, height);
        if ((diagnostic.gesture?.phase ?? "rest") !== phase) throw Error("Unexpected phase");
        const vitals = { health: 160, maxHealth: 160, energy: 100, maxEnergy: 100, ammo: null };
        let painted;
        const fixed = family === "avp";
        game.drawHuntFirstPersonV1(ctx, { camera, ...vitals, mode: fixed ? "fixed" : "mobile", maskOn: true,
          weapon: names[after.id], vision: "Naturelle", objective: "", aim, seconds: frame.seconds,
          floorY: 584, palette: game.MISSION_BY_ID["jungle-vey"].palette,
          groundTexture: images.get(terrain), backdrop: images.get(backdrop), passageWidth: 5600,
          actors: [], platforms: [], projectiles: [], markers: [],
          hud: { width, height, maskId, fixed, ...vitals, worn: true, vision: "Naturelle", zoom: 1,
            reticle: aim, stamina: 100, maxStamina: 100, weaponName: names[after.id], charge: null, heat: null, cloaked: false },
          drawHands(context) { painted = game.drawFpsHandsV1(context, frame, src => images.get(src) ?? null); },
        });
        if (painted.foregroundDrawn !== !!diagnostic.foreground) throw Error("Unexpected fallback");
        const expected = diagnostic.foreground ? [diagnostic.foreground] : [diagnostic.left, diagnostic.right];
        if (draws.length !== expected.length || expected.some(port => !draws.some(draw =>
          draw.src === port.src && draw.crop.every((n, i) => n === port.crop[i])))) throw Error("Wrong source crop");
        const ports = diagnostic.foreground?.hands ?? diagnostic;
        const hands = ["left", "right"].map(side => {
          const { grip, wrist, cutBoundary } = ports[side];
          if (cutBoundary.some(p => p.x > 0 && p.x < width && p.y > 0 && p.y < height)) throw Error("Exposed crop");
          return { side, grip, wrist, cutBoundary, pose: diagnostic.gesture?.poses?.[side] ?? "registered" };
        });
        output.push({ family, width, height, phase, elapsed, before, after, gesture: diagnostic.gesture,
          hands, painted, draws: [...draws], pixels: canvas.toDataURL() });
      }
      return output;
    }, family);
    const digests = new Set();
    for (const [index, { pixels, ...sample }] of captures.entries()) {
      const bytes = Buffer.from(pixels.split(",")[1], "base64");
      const name = family + "-" + (index + 1) + "-" + sample.phase + ".png";
      const digest = sha(bytes);
      digests.add(digest);
      await writeFile(path.join(output, name), bytes);
      report.samples.push({ name, sha256: digest, ...sample });
    }
    assert.equal(digests.size, captures.length);
  }
  await writeFile(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("PASS", report.samples.length, "individual frames");
} finally {
  await browser.close();
}
