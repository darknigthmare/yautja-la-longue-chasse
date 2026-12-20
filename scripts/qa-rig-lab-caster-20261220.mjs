// Exercise the real lab component in Chromium. Only the seven native cannon layers
// need the game art checkout. Other layers are outside this geometry check.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const slots = ["mount", "upper-arm", "lower-arm", "yoke", "cannon", "barrel", "muzzle"];
const files = ["mount", "caster-upper", "caster-lower", "yoke", "cannon", "barrel", "muzzle"];
const url = "/game/assets/v3/actors/yautja/hunter/equipment/registered/";
const images = new Map(files.map(id => [url + id + ".webp", readFileSync("public" + url + id + ".webp")]));
const app = await build({
  stdin: {
    contents: 'import {createRoot} from "react-dom/client"; import Lab from "./app/rig-lab/RigLabClient"; createRoot(document.getElementById("lab")).render(<Lab/>);',
    resolveDir: process.cwd(), loader: "tsx",
  },
  define: { "process.env.NODE_ENV": '"production"' },
  bundle: true, jsx: "automatic", write: false, outdir: "out",
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill({ contentType: "text/html", body: '<!doctype html><meta charset="utf-8"><div id="lab"></div>' });
    if (images.has(path)) return route.fulfill({ contentType: "image/webp", body: images.get(path) });
    return route.abort();
  });
  await page.goto("http://localhost/");
  await page.addScriptTag({ content: app.outputFiles.find(f => f.path.endsWith(".js")).text });
  await page.locator("#plasmacaster summary").click();
  const panel = page.locator("#plasmacaster");
  const poses = page.locator('[data-rig-case^="caster-"]');
  assert.equal(await poses.count(), 4);
  const read = () => poses.evaluateAll(async (cases, slots) => {
    return Promise.all(cases.map(row => Promise.all(slots.map(async slot => {
      const image = row.querySelector('[data-rig-slot="caster-' + slot + '"]');
      if (!image) throw Error("missing caster layer " + slot);
      await image.decode();
      const transform = image.style.transform;
      if (!image.naturalWidth || !transform || /NaN|Infinity/.test(transform)) throw Error(slot);
      return transform;
    }))));
  }, slots);
  const morphs = page.locator("[data-rig-morph-button]");
  assert.equal(await morphs.count(), 6);
  for (const button of await morphs.all()) {
    await button.click();
    const before = await read();
    await panel.locator("select").selectOption("left");
    await panel.getByRole("slider").nth(0).fill("15");
    const folded = await read();
    await panel.getByRole("slider").nth(1).fill("100");
    const recoil = await read();
    await panel.locator("select").selectOption("right");
    const opposite = await read();
    await panel.getByRole("checkbox").check();
    const mirrored = await read();
    for (let i = 0; i < before.length; i++) {
      assert.notEqual(folded[i][1], before[i][1]);
      assert.equal(recoil[i][3], folded[i][3]);
      assert.notEqual(recoil[i][5], folded[i][5]);
      assert.notEqual(opposite[i][0], recoil[i][0]);
      assert.notEqual(mirrored[i][6], opposite[i][6]);
    }
    await panel.getByRole("button").click();
    assert.deepEqual(await read(), before);
  }
  assert.deepEqual(errors, []);
  console.log("RIG_LAB_OK", 6, 4, slots.length);
} finally {
  await browser.close();
}
