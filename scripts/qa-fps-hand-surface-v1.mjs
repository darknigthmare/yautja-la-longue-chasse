/** Run from the repository root with node scripts/qa-fps-hand-surface-v1.mjs.
 * Pixel tests of the game painter, using real sprites and explicit presentation
 * samples. No game state is mounted or edited and no screenshots are written. */
import assert from "node:assert/strict";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const bundle = await build({ entryPoints: ["app/game/fps/fpsHandsV1.ts"], bundle: true,
  platform: "browser", write: false, format: "iife", globalName: "game" });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-accelerated-2d-canvas"] });
try {
  const page = await browser.newPage();
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://study.local") return route.abort();
    return url.pathname === "/" ? route.fulfill({ contentType: "text/html", body: "<!doctype html>" })
      : route.fulfill({ path: path.join("public", url.pathname) });
  });
  await page.goto("http://study.local/");
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const cases = [
    ["classic", "wristblades", null, 800, 550],
    ["avp", "wristblades", null, 390, 638],
    ["feral", "whip", "wolf-chain-whip-avpr", 760, 515],
    ["classic", "rifle", "broken-tusk-rifle-neca", 800, 550],
  ];
  for (const entry of cases) {
    const results = await page.evaluate(async ([family, weaponId, modelId, w, h]) => {
      const appearance = { presetId: "jungle-hunter", armorStyleId: family === "avp" ? "avp" : "classic",
        bodyMorphId: family === "feral" ? "feral" : "classic" };
      const base = { weaponId, activeItem: { kind: "weapon", id: weaponId, modelId,
        state: weaponId === "wristblades" ? "folded" : undefined }, bladeExtension: 0,
        charge: 0, attack: 0, seconds: 0, appearance };
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const pose = game.resolveFpsHandsLayoutV1(base, w, h), visual = pose.items[0]?.visual;
      const sources = pose.foreground ? [pose.foreground.src] : [visual.src, pose.left.art.src, pose.right.art.src,
        ...(visual.kit?.parts ?? []).map(part => part.src)];
      const images = new Map();
      for (const src of new Set(sources)) {
        const image = new Image();
        image.src = src;
        await image.decode();
        images.set(src, image);
      }
      const clear = { weather: "clear", intensity: 0, health: 100, maxHealth: 100, reducedGore: false, reducedMotion: false };
      const contact = { fluid: "xenomorph", strength: 1 };
      const weather = ["rain", "snow", "ash", "dust", "fog"].map(id => ({ ...clear, weather: id, intensity: 1 }));
      function draw(surface, cloaked, seconds = 0) {
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.translate(8, 10);
        ctx.globalAlpha = .5;
        const receipt = game.drawFpsHandsV1(ctx, { ...base, cloaked, surface, seconds }, src => images.get(src));
        if (ctx.getTransform().e !== 8 || ctx.globalAlpha !== .5) throw Error("Canvas state leak");
        if (receipt.foregroundDrawn !== !!pose.foreground) throw Error("Unexpected fallback");
        ctx.restore();
        return ctx.getImageData(0, 0, w, h).data;
      }
      function difference(a, b) {
        let changed = 0;
        for (let i = 0; i < a.length; i += 4) {
          if (a[i + 3] !== b[i + 3]) throw Error("Changed silhouette or camouflage at " + i / 4);
          if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) changed++;
        }
        return changed;
      }
      const changes = [];
      for (const cloaked of [false, true]) {
        const clean = draw(undefined, cloaked);
        for (const sample of [...weather, { ...clear, health: 25 }, { ...clear, contact },
          { ...weather[0], health: 38, contact: { fluid: "human", strength: 1 } }])
          changes.push(difference(clean, draw(sample, cloaked)));
        const safe = { ...clear, reducedGore: true };
        if (difference(clean, draw({ ...safe, contact }, cloaked))) throw Error("External fluid in reduced gore");
        if (difference(draw({ ...safe, health: 25 }, cloaked), draw({ ...safe, health: 25, contact }, cloaked)))
          throw Error("Reduced gore depends on fluid");
        if (difference(clean, draw(clear, cloaked))) throw Error("Residue after clearing");
        // Full poses at rest are stationary. Isolate the travelling rain highlights.
        if (pose.foreground) {
          const still = { ...weather[0], reducedMotion: true };
          if (difference(draw(still, cloaked), draw(still, cloaked, .48))) throw Error("Motion in reduced mode");
          if (!difference(draw(weather[0], cloaked), draw(weather[0], cloaked, .48))) throw Error("Missing rain motion");
        }
      }
      return { minimumChangedPixels: Math.min(...changes), comparisons: changes.length, layered: !pose.foreground };
    }, entry);
    assert.ok(results.minimumChangedPixels > 50);
    assert.equal(results.layered, entry[1] === "whip");
    console.log("PASS", entry[0], entry[1], results);
  }
} finally {
  await browser.close();
}
