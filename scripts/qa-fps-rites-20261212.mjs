/** Run without arguments for a temporary inspection. --save <dir> keeps the
 * JPEG captures and the report. No injected state, fake clock or campaign save is used. */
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
const save = process.argv.includes("--save") ? process.argv[process.argv.indexOf("--save") + 1] : null;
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
  scope: "Actual HuntCanvas inputs. The rite lane is a pre-mount synthetic encounter with one stationary V7 drone. Unlimited glyph timing, reduced gore, local defaults, no campaign result.",
  bundles: Object.fromEntries([...files].map(([key, bytes]) => [key, sha(bytes)])), captures: [], checks: [], errors: [] };
const images = new Map();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium",
  headless: true, args: ["--no-sandbox","--disable-dev-shm-usage"] });
async function run(kind) {
  const portrait = kind === "portrait";
  const context = await browser.newContext({ viewport: portrait ? { width: 390, height: 844 } : { width: 1180, height: 840 },
    deviceScaleFactor: 1, hasTouch: portrait, isMobile: portrait });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  await page.route("**/*", async route => {
    const url = new URL(route.request().url()), resource = decodeURIComponent(url.pathname);
    try {
      assert.equal(url.origin, origin);
      const send = (contentType, body) => route.fulfill({ contentType, body });
      if (resource === "/") return send("text/html;charset=utf-8", '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css"><style>body{margin:0;background:#09110c;color:#eee;font:14px system-ui}*{box-sizing:border-box}</style><div id="root"></div><script type="module" src="/host.js"></script>');
      if (files.has(resource)) return send(resource.endsWith(".js") ? "text/javascript" : "text/css", files.get(resource));
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(resource) && !resource.split("/").includes(".."));
      if (!images.has(resource)) {
        const name = "public" + resource;
        try { images.set(resource, await readFile(path.join(root, name))); }
        catch (error) {
          if (error.code !== "ENOENT") throw error;
          images.set(resource, git("show", "HEAD:" + name));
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
        drop: g.regularTrophyDrops[0]?.x, accepted: g.trophyRitual?.cueIndex, stage: v?.immersion ?? null, grip: v?.grips?.gesture ?? null,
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
    const { state, png } = await selection.evaluate(c => ({ state: window.readHunt(), png: c.toDataURL("image/jpeg", .8) }));
    const bytes = Buffer.from(png.split(",")[1], "base64");
    const file = name + ".jpg";
    await writeFile(path.join(dir, file), bytes);
    evidence.captures.push({ file, sha256: sha(bytes), state });
    console.log("Captured", name, state.stage);
    return state;
  };
  const viewport = async name => {
    const bytes = await page.screenshot({ type: "jpeg", quality: 70 }), file = name + ".jpg";
    await writeFile(path.join(dir, file), bytes);
    evidence.captures.push({ file, sha256: sha(bytes), state: await read() });
  };
  try {
    await page.goto(origin + "/");
    await page.getByRole("button",{ name: "Commencer la chasse" }).click({ timeout: 110000 });
    await page.waitForFunction(() => document.querySelector("canvas.hunt-canvas")?.__huntQaState?.elapsed > 0);
    await mode("mobile");
    console.log(kind, await read());
    // Both drawn halves of a real slot change, sampled in the frame that paints them.
    // The hunt may open on either slot; start from the blades.
    await page.keyboard.press("Digit1");
    await page.waitForTimeout(900);
    for (const phase of ["lower", "clasp"]) {
      // Watch before pressing: the first phase only lasts a tenth of a second.
      const watching = page.evaluate(async phase => {
        for (let n = 0; n < 360; n++) {
          await new Promise(done => requestAnimationFrame(done));
          const state = window.readHunt();
          if (state.grip?.phase === phase) return { state, data: document.querySelector("canvas.hunt-canvas").toDataURL("image/jpeg", .8) };
        }
        return null;
      }, phase);
      await page.keyboard.press("Digit2");
      const shot = await watching;
      assert.ok(shot, "Gesture " + phase);
      const bytes = Buffer.from(shot.data.split(",")[1], "base64"), file = kind + "-prise-" + phase + ".jpg";
      await writeFile(path.join(dir, file), bytes);
      evidence.captures.push({ file, sha256: sha(bytes), state: shot.state });
      await wait(() => !window.readHunt().grip);
      await page.keyboard.press("Digit1");
      await page.waitForTimeout(900);
    }
    evidence.checks.push(kind + ": a committed slot change lowers, opens and closes the hands, then ends.");
    await hold("KeyD", () => { const s = window.readHunt(); return s.hp < s.max || s.x > s.enemy.x - 62; });
    await wait(() => window.readHunt().hp < window.readHunt().max);
    await hold("KeyQ", () => { const s = window.readHunt(); return s.x < s.enemy.x - 400; });
    const wound = await read();
    await page.waitForTimeout(250);
    await page.keyboard.press("KeyH");
    await wait(() => window.readHunt().stage?.phase === "draw-tool");
    const preparing = await capture(kind + "-medicomp-open");
    await wait(() => window.readHunt().stage?.phase === "close-wound");
    const treating = await capture(kind + "-medicomp-contact");
    if (portrait) await viewport(kind + "-medicomp-ecran");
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
    const gesture = await capture(kind + "-trophy-cue");
    assert.equal(gesture.stage.kind, "rite");
    await page.getByRole("button", { name: "Confirmer ce glyphe" }).click();
    await wait(() => window.readHunt().accepted === 1);
    const second = await capture(kind + "-trophy-response");
    assert.equal(second.x, gesture.x);
    await viewport(kind + "-rite-ecran");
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
  } catch (error) {
    console.error(await read().catch(() => null));
    await page.screenshot({path:path.join(dir, "failure.png")});
    throw error;
  } finally { await context.close(); }
}
try {
  for (const kind of ["bureau", "portrait"]) if (!process.env.RITES_ONLY || process.env.RITES_ONLY === kind) await run(kind);
  assert.deepEqual(evidence.errors, []);
  await writeFile(path.join(dir, "report.json"), JSON.stringify(evidence, null, 2)+"\n");
  if (save) {
    const dest = path.resolve(save);
    await mkdir(dest,{recursive:true});
    for (const file of [...evidence.captures.map(c => c.file),"report.json"])
      await writeFile(path.join(dest,file), await readFile(path.join(dir,file)));
  }
} finally { await browser.close(); }
