/**
 * Browser QA of the five Earth animals in game (6 December 2026): the Okavango reed-cats (earth--leopard) and boss
 * (earth--nile-crocodile), and the beast hunts T-CT-01B (earth--black-maned-lion), 03B (earth--jaguar) and 04B
 * (earth--saltwater-crocodile), served from an esbuild bundle of tests/browser/earth-fauna-ingame-v1.fixture.tsx on
 * port 3315. `window.__HUNT_QA_EXPOSE__` gives `canvas.__huntQaState`: the hunter is moved next to each animal, its
 * x/y/velocityX/facing sampled (faces its travel, stays at ground height), two live shots ~1.5 s apart (frames), then a
 * kill (health 1 and the strike; forced death when the strike misses) and the death pose. Interaction at DPR 1, shots at
 * 2. Output: production/qa/evidence/earth-fauna-v1-20261206/ingame/ (report.json written as it goes).
 * Usage: QA_ONLY=okavango|01|03|04 node scripts/qa-earth-fauna-ingame-v1.mjs
 */
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("../", import.meta.url));
const publicRoot = resolve(root, "public");
const out = resolve(root, "production/qa/evidence/earth-fauna-v1-20261206/ingame");
const imagePlugin = { name: "qa-static-next-image-only", setup(compilation) {
  compilation.onResolve({ filter: /^next\/image$/ }, () => ({ path: "qa-static-image", namespace: "qa-image" }));
  compilation.onLoad({ filter: /.*/, namespace: "qa-image" }, () => ({ loader: "tsx", resolveDir: root, contents: `import React from "react";
export default function QAStaticImage({src,alt,width,height,loading,style,className}){return <img className={className} src={typeof src==="string"?src:src?.src} alt={alt||""} width={width} height={height} loading={loading} style={style}/>;}` }));
} };
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/earth-fauna-ingame-v1.fixture.tsx"], bundle: true,
  platform: "browser", format: "iife", jsx: "automatic", outfile: "earth-fauna.js", write: false, logLevel: "warning",
  define: { "process.env.NODE_ENV": '"development"' },
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".mp3": "file", ".ogg": "file", ".wav": "file" },
  publicPath: "/assets-qa", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], plugins: [imagePlugin] });
const js = bundle.outputFiles.find((file) => file.path.endsWith(".js"))?.contents;
const css = bundle.outputFiles.find((file) => file.path.endsWith(".css"))?.contents ?? "";
const html = `<!doctype html><html lang="fr"><head><meta charset="UTF-8"><title>Faune de la Terre</title><style>body{margin:0;background:#0a0c0f;color:#f3fbf7;font:14px system-ui}*{box-sizing:border-box}</style><link rel="stylesheet" href="/earth-fauna.css"><script>window.__HUNT_QA_EXPOSE__=true</script></head><body><div id="root"></div><script src="/earth-fauna.js"></script></body></html>`;
const types = { ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav" };
const server = createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? "/", "http://127.0.0.1").pathname);
  if (pathname === "/") { res.writeHead(200, { "content-type": "text/html;charset=utf-8" }); res.end(html); return; }
  if (pathname === "/earth-fauna.js") { res.writeHead(200, { "content-type": "text/javascript;charset=utf-8" }); res.end(js); return; }
  if (pathname === "/earth-fauna.css") { res.writeHead(200, { "content-type": "text/css;charset=utf-8" }); res.end(css); return; }
  const asset = bundle.outputFiles.find((file) => pathname.startsWith("/assets-qa/") && file.path.endsWith(pathname.slice("/assets-qa".length)));
  if (asset) { res.writeHead(200, { "content-type": types[extname(pathname)] ?? "application/octet-stream" }); res.end(asset.contents); return; }
  const base = pathname.startsWith("/qa-out/") ? out : publicRoot, rel = pathname.startsWith("/qa-out/") ? pathname.slice(8) : pathname.slice(1);
  const path = resolve(base, rel);
  if (!path.startsWith(base + sep)) { res.writeHead(403); res.end(); return; }
  try { const data = await readFile(path); res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" }); res.end(data); }
  catch { res.writeHead(404); res.end("absent"); }
});

const only = process.env.QA_ONLY ?? "okavango";
const started = Date.now(), capMs = Number(process.env.QA_CAP_MS ?? 270000);
await mkdir(out, { recursive: true });
const reportFile = resolve(out, `report-${only}.json`);
const report = { date: "2026-12-06", session: only, viewport: "1100x700 (interact @1, shots @2)", animals: [], shots: [], errors: [] };
const save = () => writeFile(reportFile, JSON.stringify(report, null, 1));
await new Promise((ok) => server.listen(Number(process.env.QA_PORT ?? 3315), "127.0.0.1", ok));
const { port } = server.address();
const fullChromium = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome";
const browser = await chromium.launch({ headless: true, ...(existsSync(fullChromium) ? { executablePath: fullChromium } : {}) });
const context = await browser.newContext({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 1, locale: "fr-FR" });
const page = await context.newPage(); page.setDefaultTimeout(45000);
page.on("pageerror", (error) => report.errors.push(error.message));
page.on("response", (response) => { if (response.status() === 404) report.errors.push(`404: ${new URL(response.url()).pathname}`); });
const cdp = await context.newCDPSession(page);
const canvas = page.locator('[data-earth-realtime-v1="hunt"] canvas').first();
const shot = async (file) => {
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1100, height: 700, deviceScaleFactor: 2, mobile: false });
  await page.waitForTimeout(300);
  await canvas.screenshot({ path: resolve(out, file) });
  await cdp.send("Emulation.clearDeviceMetricsOverride");
  report.shots.push(file); await save();
};
/** Runs `fn(state, arg)` on the live simulation of the canvas. */
const sim = (fn, arg) => page.evaluate(([source, value]) => {
  const node = document.querySelector('[data-earth-realtime-v1="hunt"] canvas');
  const state = node && node.__huntQaState;
  return state ? new Function("state", "arg", "return (" + source + ")(state, arg)")(state, value) : null;
}, [fn.toString(), arg]);
const view = (e) => e && ({ id: e.id, archetype: e.archetype, x: Math.round(e.x), y: Math.round(e.y), w: e.width, h: e.height, vx: Math.round(e.velocityX), facing: e.facing, health: e.health, alive: e.alive, active: e.active, death: e.deathAnimation, boss: e.boss });

async function startLevel() {
  await page.locator("[data-earth-realtime-start]").click();
  await canvas.waitFor();
  await page.waitForTimeout(3500);
  const begin = page.getByRole("button", { name: /Commencer la chasse/ }).first();
  if (await begin.isVisible().catch(() => false)) { await begin.click(); await page.waitForTimeout(2000); }
  await canvas.click({ position: { x: 40, y: 40 } }).catch(() => {});
}

async function animal(species, prefix, pick = 0) {
  const entry = { species, prefix, samples: [] }; report.animals.push(entry);
  // Waits for the animal (activating a scheduled wave or a boss not yet out, recorded).
  let e = null;
  for (const t0 = Date.now(); Date.now() - t0 < 40000 && Date.now() - started < capMs; ) {
    e = await sim((state, a) => { const list = [...state.enemies, state.boss].filter((x) => x && x.archetype === a.species);
      const target = list[a.pick] ?? list[0]; if (!target) return null;
      if (!target.active || target.waveActivationAt !== null) { target.waveActivationAt = null; target.active = true; } return target; }, { species, pick });
    if (e) break;
    await page.waitForTimeout(1000);
  }
  entry.all = await sim((state) => [...state.enemies, state.boss].filter(Boolean).map((x) => x.archetype + (x.boss ? " (boss)" : "")));
  if (!e) { entry.missing = true; await save(); return; }
  const id = e.id;
  // The hunter 180 px to its left, at its height (the fall settles it on the ground).
  await sim((state, i) => { const t = [...state.enemies, state.boss].find((x) => x.id === i); state.player.x = t.x - 180; state.player.y = Math.min(state.player.y, t.y); state.player.velocityX = 0; }, id);
  for (let i = 0; i < 6; i += 1) {
    await page.waitForTimeout(500);
    entry.samples.push(await sim((state, i2) => { const t = [...state.enemies, state.boss].find((x) => x.id === i2);
      return { t: Math.round(state.elapsed * 10) / 10, enemy: t && { x: Math.round(t.x), y: Math.round(t.y), h: t.height, vx: Math.round(t.velocityX), facing: t.facing, alive: t.alive },
        hunter: { x: Math.round(state.player.x), y: Math.round(state.player.y), h: state.player.height } }; }, id));
  }
  const moving = entry.samples.map((s) => s.enemy).filter((s) => s && Math.abs(s.vx) > 1);
  entry.facesTravel = moving.length ? moving.every((s) => Math.sign(s.vx) === s.facing) : "immobile";
  entry.feet = entry.samples.map((s) => s.enemy && s.enemy.y + s.enemy.h);
  await shot(`${prefix}-a-vivant.png`);
  await page.waitForTimeout(1500);
  await shot(`${prefix}-b-vivant-pas.png`);
  // The kill: health 1, the hunter against it facing it, the strike (J and a click); forced when nothing lands.
  await sim((state, i) => { const t = [...state.enemies, state.boss].find((x) => x.id === i); t.health = 1; state.player.x = t.x - 40; state.player.facing = 1; }, id);
  let dead = false;
  for (let i = 0; i < 6 && !dead; i += 1) {
    await page.keyboard.press("KeyJ"); await page.waitForTimeout(400);
    dead = await sim((state, i2) => ![...state.enemies, state.boss].find((x) => x.id === i2)?.alive, id);
  }
  entry.kill = dead ? "strike" : "forced";
  if (!dead) await sim((state, i) => { const t = [...state.enemies, state.boss].find((x) => x.id === i); t.health = 0; t.alive = false; t.deathAnimation = 0.85; }, id);
  entry.afterKill = view(await sim((state, i) => [...state.enemies, state.boss].find((x) => x.id === i), id));
  await shot(`${prefix}-c-mort.png`);
  await page.waitForTimeout(1200);
  entry.later = view(await sim((state, i) => [...state.enemies, state.boss].find((x) => x.id === i), id));
  await shot(`${prefix}-d-mort-pose.png`);
  await save();
}

try {
  const hunt = only === "okavango" ? null : only;
  const direct = hunt === "01" || hunt === "03";
  report.launch = direct ? "EarthRealtimeV1 opened directly on T-CT-" + hunt + "B-chasse (its chain needs the Okavango lion survey or the Pantanal survey first)" : "through the Earth panel";
  await page.goto(`http://127.0.0.1:${port}/?start=${direct ? "beast&contract=T-CT-" + hunt + "B-chasse" : hunt ? "contract&hunt=" + hunt : "okavango"}`, { waitUntil: "domcontentloaded" });
  if (!hunt) {
    await page.locator('[data-okavango-zone="papyrus"]').click();
    await page.locator('[data-earth-realtime-zone="papyrus"]').click();
    await page.locator('[data-earth-realtime-v1="plan"]').waitFor();
    await startLevel();
    await animal("earth--leopard", "01-okavango-leopard");
    await animal("earth--nile-crocodile", "02-okavango-crocodile-du-nil");
  } else {
    const region = { "01": "Okavango", "03": "Pantanal", "04": "Kimberley" }[hunt];
    const species = { "01": "earth--black-maned-lion", "03": "earth--jaguar", "04": "earth--saltwater-crocodile" }[hunt];
    const card = page.locator(`[data-earth-field-card="T-CT-${hunt}B-chasse"]`);
    if (!direct) {
      await page.locator(`[data-earth-field-region="${region}"] > summary`).click();
      await card.scrollIntoViewIfNeeded();
      await card.locator("[data-earth-realtime-contract]").click();
    }
    await page.locator('[data-earth-realtime-v1="plan"]').waitFor();
    await startLevel();
    await animal(species, `${hunt === "01" ? "03" : hunt === "03" ? "04" : "05"}-ct-${hunt}b-${species.slice(7)}`);
  }
} catch (error) { report.errors.push(`fatal: ${error?.stack ?? error}`); }
finally {
  report.seconds = Math.round((Date.now() - started) / 1000);
  await save(); await browser.close(); server.close();
}
console.log(JSON.stringify(report, null, 1).slice(0, 6000));
