/** Run without arguments for a temporary inspection. --save writes the chosen
 * captures only. No injected state, fake clock or campaign save is used. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = await mkdtemp(path.join(tmpdir(), "fps-rites-"));
console.log("Captures", dir);
const save = process.argv.includes("--save");
const entry = "tests/browser/fps-rites-20261212.fixture.tsx";
const git = (...args) => execFileSync("git", ["-c", "gc.auto=0", ...args], { cwd: root, maxBuffer: 40*1024*1024 });
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const output = await build({ absWorkingDir: root, entryPoints: [entry], outfile: "host.js", write: false, bundle: true,
  platform: "browser", format: "esm", jsx: "automatic", target: "es2022", loader: { ".module.css": "local-css" },
  external: ["/game/*","/sprites/*","/audio/*","/fonts/*"], define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "silent", plugins: [{ name: "qa-image", setup(builder) {
    builder.onResolve({ filter: /^next\/image$/ }, () => ({ path: "img", namespace: "qa" }));
    builder.onLoad({ filter: /.*/, namespace: "qa" }, () => ({ loader: "js", resolveDir: root,
      contents: 'import React from "react";export default function Image({src,alt,width,height,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,style,className});}' }));
  } }] });
const files = new Map(output.outputFiles.map(file => ["/" + path.basename(file.path), Buffer.from(file.contents)]));
const origin = "http://127.0.0.1:9716";
const evidence = { entry, head: git("rev-parse","HEAD").toString().trim(),
  scope: "Actual HuntCanvas inputs. The rite lane is a pre-mount synthetic encounter with one stationary V7 drone. Memory uses Cinder-12. Unlimited glyph timing, reduced gore, local defaults, no campaign result.",
  bundles: Object.fromEntries([...files].map(([key, bytes]) => [key, sha(bytes)])), captures: [], checks: [], errors: [] };
const images = new Map();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true, args: ["--no-sandbox","--disable-dev-shm-usage"] });
async function run(profile) {
  const page = await browser.newPage({ viewport: { width: 1180, height: 840 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(25000);
  await page.route("**/*", async route => {
    const url = new URL(route.request().url()), resource = decodeURIComponent(url.pathname);
    try {
      assert.equal(url.origin, origin);
      const send = (contentType, body) => route.fulfill({ contentType, body });
      if (resource === "/") return send("text/html;charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css"><style>body{margin:0;background:#09110c;color:#eee;font:14px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/host.js"></script>');
      if (files.has(resource)) return send(resource.endsWith(".js") ? "text/javascript" : "text/css", files.get(resource));
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(resource) && !resource.split("/").includes(".."));
      if (!images.has(resource)) {
        const name = "public" + resource;
        try { images.set(resource, await readFile(path.join(root, name))); }
        catch (error) {
          if (error.code !== "ENOENT") throw error;
          images.set(resource, git("show", "4036b7c6:" + name));
        }
      }
      return send(({ ".png":"image/png", ".jpg":"image/jpeg", ".webp":"image/webp", ".svg":"image/svg+xml",
        ".mp3":"audio/mpeg", ".ogg":"audio/ogg", ".json":"application/json" })[path.extname(resource)] ?? "application/octet-stream", images.get(resource));
    } catch (error) { evidence.errors.push(String(error)); await route.abort(); }
  });
  page.on("pageerror", e => { console.error(e.message); evidence.errors.push(e.message); });
  await page.addInitScript(() => {
    window.__HUNT_QA_EXPOSE__ = true;
    window.readHunt = () => {
      const c = document.querySelector("canvas.hunt-canvas"), g = c?.__huntQaState;
      if (!g) return null;
      const p = g.player, a = g.enemies[0], v = c.__huntQaFirstPerson();
      return { x: p.x, hp: p.health, max: p.maxHealth, stock: p.medicomps, mask: p.maskOn, time: g.elapsed,
        mode: document.querySelector(".hunt-screen").dataset.huntFirstPersonV1, paused: g.paused, signal: g.scanNodes[0]?.x,
        scanned: g.scanNodes[0]?.scanned, enemy: a && { x:a.x, hp:a.health, active:a.active, alive:a.alive, id:a.archetype },
        drop: g.regularTrophyDrops[0]?.x, accepted: g.trophyRitual?.cueIndex, stage: v?.immersion ?? null,
        objectives: [...g.completedObjectives], scans: g.scans, message: g.message };
    };
  });
  const canvas = page.locator("canvas.hunt-canvas");
  const read = () => page.evaluate(() => window.readHunt());
  const wait = condition => page.waitForFunction(condition, null, { timeout: 15000 });
  const mode = async kind => {
    await page.getByRole("button", { name: "Mettre en pause, consulter la carte et le sac", exact: true }).click();
    const modal = page.getByRole("dialog", { name: "Chasse en pause · Carte et sac" });
    await modal.getByRole("radio", { name: kind === "mobile" ? "Chasse subjective" : "Poste d’affût", exact: true }).check();
    await modal.getByRole("button", { name: "Reprendre", exact: true }).click();
    await canvas.focus();
    assert.equal((await read()).mode, kind);
  };
  const hold = async (code, condition) => {
    await page.keyboard.down(code);
    try { await wait(condition); } finally { await page.keyboard.up(code); }
  };
  const capture = async (name, selection = canvas) => {
    const { state, png } = await selection.evaluate(c => ({ state: window.readHunt(), png: c.toDataURL("image/png") }));
    const bytes = Buffer.from(png.split(",")[1], "base64");
    const file = name + ".png";
    await writeFile(path.join(dir, file), bytes);
    evidence.captures.push({ file, sha256: sha(bytes), state });
    console.log("Captured", name, state.stage);
    return state;
  };
  const viewport = async name => {
    const bytes = await page.screenshot(), file = name + "-controls.png";
    await writeFile(path.join(dir, file), bytes);
    evidence.captures.push({ file, sha256: sha(bytes), state: await read() });
  };
  try {
    await page.goto(origin + "/?profile=" + profile);
    await page.getByRole("button",{ name: "Commencer la chasse" }).click({ timeout: 110000 });
    await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas")?.__huntQaState?.elapsed > 0);
    await mode("mobile");
    console.log(profile, await read());
    if (profile === "memory") {
      assert.equal(await page.locator("[data-hunt-fps-memory-open]").count(), 0);
      await hold("KeyD", () => { const s = window.readHunt(); return s.x > s.signal - 310; });
      await page.keyboard.press("KeyV");
      await page.locator("[data-hunt-fps-memory-open]").click();
      const echo = page.locator("canvas[data-hunt-fps-memory]");
      await page.waitForFunction(() => document.querySelector("[data-hunt-fps-memory]")?.dataset.phase === "echo");
      const during = await capture("cinder-echo", echo);
      await viewport("cinder-echo");
      assert.ok(during.paused && during.scanned && during.mask);
      await page.waitForTimeout(300);
      assert.deepEqual(await read(), during);
      await page.locator("[data-hunt-fps-memory-return]").click();
      await wait(() => !window.readHunt().paused);
      const after = await read();
      assert.equal(after.mode, during.mode);
      assert.equal(after.scans, during.scans);
      assert.deepEqual(after.objectives, during.objectives);
      evidence.checks.push("An observed mark opens a paused fragment and returns without adding scans or objectives.");
    } else {
      await hold("KeyD", () => { const s = window.readHunt(); return s.hp < s.max || s.x > s.enemy.x - 62; });
      await wait(() => window.readHunt().hp < window.readHunt().max);
      await hold("KeyQ", () => { const s = window.readHunt(); return s.x < s.enemy.x - 400; });
      const wound = await read();
      await page.waitForTimeout(250);
      await page.keyboard.press("KeyH");
      await wait(() => window.readHunt().stage?.phase === "draw-tool");
      const preparing = await capture("medicomp-open");
      await wait(() => window.readHunt().stage?.phase === "close-wound");
      const treating = await capture("medicomp-contact");
      await wait(() => !window.readHunt().stage);
      const healed = await read();
      assert.equal(preparing.stock, wound.stock);
      assert.equal(treating.stock, wound.stock - 1);
      assert.ok(healed.hp > wound.hp && healed.stock === treating.stock);
      evidence.checks.push("Real wound and an accepted treatment, with the charge spent exactly once.");
      await hold("KeyD", () => { const s = window.readHunt(); return s.x > s.enemy.x - 75; });
      for (let i = 0; i < 6 && (await read()).enemy.alive; i++) {
        await page.keyboard.press("KeyJ"); await page.waitForTimeout(460);
      }
      await wait(() => !!window.readHunt().drop);
      await page.waitForTimeout(800);
      await mode("fixed");
      await page.keyboard.press("KeyE");
      await wait(() => window.readHunt().stage?.phase === "cue");
      const gesture = await capture("trophy-cue");
      assert.equal(gesture.stage.kind, "rite");
      await page.getByRole("button", { name: "Confirmer ce glyphe" }).click();
      await wait(() => window.readHunt().accepted === 1);
      const second = await capture("trophy-response");
      assert.equal(second.x, gesture.x);
      await viewport("trophy-response");
      if (["right", "left"].includes(second.stage.cue)) {
        await canvas.focus();
        await page.keyboard.press(second.stage.cue === "right" ? "KeyD" : "KeyQ");
        await wait(() => window.readHunt().accepted === 2);
        assert.equal((await read()).x, gesture.x);
        evidence.checks.push("Directional input counts as a glyph in fixed view without moving the player.");
      }
      await page.getByRole("button", { name: "Annuler le prélèvement" }).click();
      await wait(() => !window.readHunt().stage);
      assert.equal((await read()).mode, "fixed");
      evidence.checks.push("Native secondary ritual, explicit confirmation then cancellation without an extraction.");
    }
  } catch (error) {
    console.error(await read().catch(() => null));
    await page.screenshot({path:path.join(dir, "failure.png")});
    throw error;
  } finally { await page.close(); }
}
try {
  for (const host of ["rite", "memory"]) if (save || !process.env.RITES_ONLY || process.env.RITES_ONLY === host) await run(host);
  assert.deepEqual(evidence.errors, []);
  await writeFile(path.join(dir, "report.json"), JSON.stringify(evidence, null, 2)+"\n");
  if (save) {
    const dest = path.join(root,"production/fps-immersion-20261212/rites");
    await mkdir(dest,{recursive:true});
    for (const file of [...evidence.captures.map(c => c.file),"report.json"])
      await writeFile(path.join(dest,file), await readFile(path.join(dir,file)));
  }
} finally { await browser.close(); }
