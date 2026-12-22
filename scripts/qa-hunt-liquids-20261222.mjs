#!/usr/bin/env node
/** Story LIQUIDES-D: the liquids of the side view, drawn by the game's own functions on a plain backdrop at the sizes of the hunts.
 * QA_AVANT=<folder> draws the same sheet with older copies of the three drawing modules. */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const out = path.resolve(process.env.QA_OUT ?? "production/qa/evidence/liquides-20261222"), old = process.env.QA_AVANT, from = path.resolve(old ?? "app/game");
const entry = `import { drawWorldHazard } from ${JSON.stringify(from + "/worldHazardRendering.ts")}; import { drawHuntCustomWaterV1 } from ${JSON.stringify(from + "/huntCustomMaterialsV1.ts")};
import { drawHuntTerrainPrimitivesBackV1, drawHuntTerrainPrimitivesFrontV1 } from ${JSON.stringify(from + "/huntTerrainPrimitivesDrawV1.ts")};
import { WORLD_BLUEPRINTS_BY_MISSION } from ${JSON.stringify(path.resolve("app/game/systems/worldBlueprints.ts"))};
const all = new Map(Object.values(WORLD_BLUEPRINTS_BY_MISSION).flatMap(w => w.hazards).map(h => [h.kind, h]));
window.sheet = (time) => {
  const c = document.querySelector("canvas"), x = c.getContext("2d"); x.setTransform(2, 0, 0, 2, 0, 0);
  const sky = x.createLinearGradient(0, 0, 0, 620); sky.addColorStop(0, "#2a3b40"); sky.addColorStop(1, "#141a1b"); x.fillStyle = sky; x.fillRect(0, 0, 1100, 620); x.font = "12px sans-serif";
  const kinds = ["lava", "acid-bloom", "deep-mud", "flash-flood", "tidal-surge", "rogue-wave"], cost = {};
  kinds.forEach((kind, i) => { const h = all.get(kind), w = Math.min(500, h.width), high = Math.min(110, h.height), at = { ...h, x: 30 + (i % 2) * 540, y: 30 + Math.floor(i / 2) * 145 + 110 - high, width: w, height: high };
    x.fillStyle = "#2c2723"; x.fillRect(at.x - 14, 140 + Math.floor(i / 2) * 145, w + 28, 9); drawWorldHazard(x, at, "active", time, false, 0);
    const start = performance.now(); for (let n = 0; n < 60; n++) drawWorldHazard(x, { ...at, y: 4000 }, "active", time + n / 60, false, 0); cost[kind] = +((performance.now() - start) / 60).toFixed(3);
    x.fillStyle = "#dfe6e2"; x.fillText(kind + " " + Math.round(h.width) + "x" + Math.round(h.height), at.x, 26 + Math.floor(i / 2) * 145); });
  x.fillStyle = "#2c2723"; x.fillRect(0, 500, 1100, 120); drawHuntCustomWaterV1(x, { x: 60, width: 420 }, 44, 500, time, false); drawHuntCustomWaterV1(x, { x: 560, width: 480 }, 110, 500, time, false);
  const ground = 790, pieces = [{ kind: "lava-flow", id: "a", x: 40, width: 240, cycle: { periodSeconds: 10, activeSeconds: 10, phaseSeconds: 0 }, damagePerSecond: 10 }, { kind: "mud-depth-floor", id: "b", x: 310, width: 220 },
    { kind: "tide-pool", id: "c", x: 560, width: 200, depth: 40 }, { kind: "swim-channel", id: "d", x: 790, width: 280, depth: 90 }];
  x.fillStyle = "#141a1b"; x.fillRect(0, 620, 1100, 170); x.fillStyle = "#2c2723"; x.fillRect(0, ground, 1100, 60);
  drawHuntTerrainPrimitivesBackV1(x, pieces, null, ground, time, false, 0, 1100); drawHuntTerrainPrimitivesFrontV1(x, pieces, ground, time, false, 0, 1100, -999, 0);
  const start = performance.now(); for (let n = 0; n < 60; n++) drawHuntCustomWaterV1(x, { x: 60, width: 960 }, 110, 4500, time + n / 60, false); cost.water = +((performance.now() - start) / 60).toFixed(3);
  return cost;
};`;
const js = (await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "browser", format: "iife", logLevel: "silent" })).outputFiles[0].text;
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium", args: ["--no-sandbox"] });
const report = { story: "LIQUIDES-D", before: !!old, millisecondsPerCall: null, errors: [] };
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 850 }, deviceScaleFactor: 2 });
  page.on("pageerror", error => report.errors.push(String(error)));
  await page.setContent('<style>body{margin:0}canvas{width:1100px;height:850px;display:block}</style><canvas width="2200" height="1700"></canvas>'); await page.addScriptTag({ content: js });
  for (const time of [3.2, 3.9]) { report.millisecondsPerCall = await page.evaluate(t => window.sheet(t), time); await page.screenshot({ path: path.join(out, (old ? "avant-" : "") + "liquides-" + time + ".jpg"), type: "jpeg", quality: 84 }); }
} finally { await browser.close(); }
if (!old) await writeFile(path.join(out, "rapport.json"), JSON.stringify(report, null, 1) + "\n");
console.log(JSON.stringify(report)); if (report.errors.length) process.exit(1);
