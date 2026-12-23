/** Real Chromium look at the Bad Blood endings (story FINS-EXIL-1223).
 *   node scripts/qa-exile-finale-20261223.mjs [--save <dir>] [chef|traque|survie|reddition|telephone…]
 * The save comes from the real OR-7 inquiry and Saal search; the screens and duels run unchanged. The QA state only
 * shortens the wait: hunters are placed, health is lowered. Blows, deaths, consoles and exits are resolved by the hunt.
 * No full playthrough, balance or performance is claimed. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { playPrototypeSearchToReportV10, prototypeSearchSessionV10 } from "../tests/helpers/warp-prototype-search-campaign-v10.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), args = process.argv.slice(2), at = args.indexOf("--save");
const out = at < 0 ? await mkdtemp(path.join(tmpdir(), "exile-finale-")) : path.resolve(args.splice(at, 2)[1]);
await mkdir(out, { recursive: true });
const wanted = args.length ? args : ["chef", "traque", "survie", "reddition", "telephone"];
const session = prototypeSearchSessionV10(); playPrototypeSearchToReportV10(session, "council"); session.act({ type: "report" });
const save = structuredClone(session.save); save.justice.declaration = "bad-blood";
const read = name => readFile(path.join(root, "public", name)).catch(() =>
  execFileSync("git", ["-c", "gc.auto=0", "show", "HEAD:public" + name], { cwd: root, maxBuffer: 40 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] }));
const mime = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".json": "application/json" };
const result = await build({ absWorkingDir: root, write: false, bundle: true, platform: "browser", jsx: "automatic", target: "es2022", format: "esm",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" }, logLevel: "silent", external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*", "/assets/*"],
  stdin: { contents: 'import "./app/globals.css"; import "./tests/browser/exile-finale-v1.fixture";', resolveDir: root, loader: "tsx" },
  outfile: "host.js", loader: { ".module.css": "local-css" },
  plugins: [{ name: "image", setup(b) {
    b.onResolve({ filter: /^next\/image$/ }, () => ({ path: "img", namespace: "qa" }));
    b.onResolve({ filter: /^tailwindcss$/ }, () => ({ path: "tailwind", namespace: "vide" }));
    b.onLoad({ filter: /.*/, namespace: "vide" }, () => ({ loader: "css", contents: "" }));
    b.onLoad({ filter: /.*/, namespace: "qa" }, () => ({ loader: "js", resolveDir: root,
      contents: 'import React from "react";export default function Image({src,alt,width,height,style,className}){return React.createElement("img",{src:typeof src==="string"?src:src?.src,alt:alt||"",width,height,style,className});}' }));
  } }] });
const host = new Map(result.outputFiles.map(f => ["/" + path.basename(f.path), Buffer.from(f.contents)])), files = new Map();
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-accelerated-2d-canvas"] });
const failures = [];

async function open(viewport, touch = false) {
  const errors = [], context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch }), page = await context.newPage();
  page.setDefaultTimeout(100_000);
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", async route => {
    const name = decodeURIComponent(new URL(route.request().url()).pathname);
    if (name === "/") return route.fulfill({ contentType: "text/html;charset=utf-8", body: '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="icon" href="data:,"><link rel="stylesheet" href="/host.css"><div id="root"></div><script type="module" src="/host.js"></script></html>' });
    if (host.has(name)) return route.fulfill({ contentType: name.endsWith(".js") ? "text/javascript" : "text/css", body: host.get(name) });
    try {
      assert.ok(/^\/(game|audio|sprites|fonts|assets)\/[a-zA-Z0-9._/-]+$/.test(name) && !name.includes(".."), name);
      if (!files.has(name)) files.set(name, await read(name));
      return route.fulfill({ contentType: mime[path.extname(name)] ?? "application/octet-stream", body: files.get(name) });
    } catch (error) { errors.push(name + " " + String(error).slice(0, 120)); return route.abort(); }
  });
  await page.addInitScript(value => { window.exileSave = value; window.__HUNT_QA_EXPOSE__ = true;
    window.hunt = () => document.querySelector("canvas.hunt-canvas")?.__huntQaState; }, save);
  await page.goto("http://127.0.0.1:9732/");
  return { page, errors, context };
}
const shot = async (page, name) => { await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, name + ".jpg"), type: "jpeg", quality: 85 }); console.log("OK", name); };
const click = (page, selector) => page.locator(selector).click();
const commands = page => page.evaluate(() => window.exileCommands.map(c => [c.type, c.duel, c.outcome ?? c.verdict].filter(Boolean).join(":")));
const place = (page, where, gap = 0) => page.evaluate(([where, gap]) => {
  const g = window.hunt(), p = g.player, a = g.world.bossArena, y = g.world.floorY - p.height;
  const x = where === "arene" ? a.x + a.width * .2 : where === "boss" ? g.boss.x - gap : where === "sortie" ? g.world.extraction.x - p.width / 2 : where;
  Object.assign(p, { x, y, previousY: y, velocityX: 0, velocityY: 0, grounded: true, facing: 1 });
}, [where, gap]);
async function start(page, duel) {
  await click(page, `[data-exile-duel="${duel}"]`); await shot(page, duel + "-defi");
  if (await page.locator("[data-exile-accept]").count()) { assert.equal(await page.locator("[data-exile-start]").isDisabled(), true); await click(page, "[data-exile-accept]"); }
  await click(page, `[data-exile-start="${duel}"]`);
  await page.getByRole("button", { name: "Commencer la chasse" }).click();
  await page.waitForFunction(() => window.hunt()?.elapsed > .5);
  await page.evaluate(() => document.querySelector("canvas.hunt-canvas").focus());
}
/** Objectives done, watchers down, adversary awake at the far side of the arena. */
async function wake(page) {
  await page.evaluate(() => { const g = window.hunt();
    for (const e of g.enemies) { e.active = false; e.alive = false; e.waveActivationAt = null; }
    for (const n of g.scanNodes) n.scanned = true; for (const n of g.recoveryNodes) n.recovered = true; });
  await place(page, "arene");
  await page.waitForFunction(() => { const g = window.hunt(); if (g.phase === "tracking") for (const n of g.scanNodes) n.scanned = true; return g.boss.active; }, null, { timeout: 30_000 })
    .catch(() => page.evaluate(() => { const g = window.hunt(); g.phase = "target"; g.boss.active = true; }));
}
async function attack(page, name, tries = 90) {
  await page.evaluate(() => { for (const e of window.hunt().enemies) { e.active = false; e.alive = false; } });
  await page.evaluate(() => { const g = window.hunt(); g.player.health = g.player.maxHealth; g.boss.attackCooldown = 0; });
  // The warning, then the first painted frame of the blow itself.
  const seen = await page.evaluate(seconds => new Promise((resolve, reject) => {
    const until = performance.now() + seconds * 1000, canvas = document.querySelector("canvas.hunt-canvas"); let id = null, warning = null;
    const look = () => {
      const g = window.hunt(); g.player.health = g.player.maxHealth;
      if (!warning && g.boss.telegraph > 0 && g.boss.pendingAttackId) { id = g.boss.pendingAttackId; warning = canvas.toDataURL("image/jpeg", .85); }
      else if (warning && g.boss.telegraph === 0) return requestAnimationFrame(() => resolve({ id, warning, blow: canvas.toDataURL("image/jpeg", .85) }));
      if (performance.now() > until) return reject(new Error("no attack seen"));
      requestAnimationFrame(look);
    };
    look();
  }), tries);
  for (const [part, picture] of [["", seen.warning], ["-coup", seen.blow]]) await writeFile(path.join(out, name + part + ".jpg"), Buffer.from(picture.split(",")[1], "base64"));
  console.log("OK", name, seen.id);
}
const scenes = {
  async chef({ page }) {
    await shot(page, "rendez-vous"); await click(page, "[data-exile-meet]"); await shot(page, "choix");
    await start(page, "chef"); await shot(page, "chef-couloir");
    await wake(page); await attack(page, "chef-duel");
    await page.evaluate(() => { const g = window.hunt(); g.boss.health = g.boss.maxHealth * .5; }); await page.waitForTimeout(700);
    await place(page, "boss", 110); await attack(page, "chef-lames");
    await cutConsoles(page, "chef-surcharge");
    await finishBoss(page); await shot(page, "chef-tombe");
    const facts = await page.evaluate(() => { const g = window.hunt(); return { phase: g.phase, ship: g.dropShip, claim: g.trophyClaim ?? null, drops: g.regularTrophyDrops.length }; });
    assert.deepEqual(facts, { phase: "extraction", ship: null, claim: null, drops: 0 });
    await place(page, "sortie"); await page.waitForTimeout(400); await shot(page, "chef-poste"); await page.keyboard.press("KeyE", { delay: 90 });
    await page.locator('[data-exile-debrief="victoire"]').waitFor(); await shot(page, "chef-victoire");
    assert.deepEqual(await commands(page), ["rendez-vous", "duel:chef:victoire"]);
    await click(page, "[data-exile-continue]"); await shot(page, "bande-1"); await click(page, "[data-exile-next]"); await click(page, "[data-exile-next]"); await shot(page, "bande-3");
    assert.equal(await page.locator("[data-exile-surrender]").count(), 0);
  },
  async traque({ page }) {
    await click(page, "[data-exile-meet]"); await start(page, "traque"); assert.deepEqual(await page.evaluate(() => { const hunt = document.querySelector("[data-exile-hunt]"); hunt.scrollTop = 0;
      return [document.querySelector("main").scrollTop, Math.round(hunt.querySelector(".hunt-screen").getBoundingClientRect().top)]; }), [0, 0], "the top of the hunt screen can be reached");
    await shot(page, "traque-plateau");
    await wake(page); await attack(page, "traque-duel");
    await page.evaluate(() => { const g = window.hunt(); g.boss.health = g.boss.maxHealth * .5; }); await page.waitForTimeout(700);
    await place(page, "boss", 120); await attack(page, "traque-lance");
    await page.evaluate(() => { const g = window.hunt(); g.player.health = 1; g.player.invulnerability = 0; g.boss.attackCooldown = 0; });
    for (let i = 0; i < 20 && await page.evaluate(() => window.hunt().phase !== "dead"); i++) {
      await page.evaluate(() => { const g = window.hunt(); g.player.health = 1; g.player.invulnerability = 0; }); await place(page, "boss", 60); await page.waitForTimeout(1200);
    }
    await page.locator("[data-hardcore-death]").waitFor(); await shot(page, "traque-mort");
    assert.deepEqual(await commands(page), ["rendez-vous", "duel:traque:defaite"], "written before any button");
    assert.equal(await page.getByRole("dialog").getByRole("button").count(), 1, "no second try");
    await page.getByRole("button", { name: "Rapport de mort" }).click();
    await page.locator('[data-exile-debrief="defaite"]').waitFor(); await shot(page, "traque-defaite");
    await click(page, "[data-exile-continue]"); await page.locator("[data-exile-chronicle]").waitFor(); await shot(page, "chronique-close");
    assert.equal((await commands(page)).length, 2, "one death, written once");
  },
  async survie({ page }) {
    await click(page, "[data-exile-meet]"); await start(page, "traque"); await wake(page);
    await cutConsoles(page, "traque-bracelet"); await finishBoss(page); await shot(page, "traque-tombe");
    assert.equal(await page.evaluate(() => window.hunt().trophyClaim ?? null), null);
    await place(page, "sortie"); 
    for (let i = 0; i < 30 && !(await page.locator("[data-exile-debrief]").count()); i++) { await page.keyboard.press("KeyE", { delay: 90 }); await page.waitForTimeout(1500); if (i % 5 === 0) console.log("   ", JSON.stringify(await page.evaluate(() => { const g = window.hunt(); return g && [g.phase, g.dropShip?.phase, g.notice?.text ?? g.announcement, g.paused, g.player.x, g.world.extraction]; }).catch(() => null))); }
    await page.locator('[data-exile-debrief="victoire"]').waitFor(); await shot(page, "traque-victoire");
    await click(page, "[data-exile-continue]"); await page.locator('[data-exile-enforcer="defeated"]').waitFor(); await shot(page, "apres-traque");
    assert.equal(await page.locator("[data-exile-surrender]").count(), 0); assert.equal(await page.locator('[data-exile-duel="chef"]').count(), 1);
  },
  async reddition({ page }) {
    await click(page, "[data-exile-meet]"); await click(page, "[data-exile-surrender]"); await shot(page, "conseil");
    await click(page, '[data-exile-verdict="reparation"]'); await page.locator('[data-exile-finale="BB-E3"]').waitFor(); await shot(page, "jugement");
    assert.deepEqual(await commands(page), ["rendez-vous", "reddition:reparation"]);
  },
  async telephone({ page }) {
    const wide = async name => { assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " overflows"); await shot(page, "tel-" + name); };
    await wide("rendez-vous"); await click(page, "[data-exile-meet]"); await wide("choix");
    await click(page, '[data-exile-duel="traque"]'); await wide("defi"); await click(page, "[data-exile-back]");
    await click(page, "[data-exile-surrender]"); await wide("conseil");
  },
};
async function cutConsoles(page, name) {
  await page.evaluate(() => { const g = window.hunt(); g.player.health = g.player.maxHealth; g.boss.health = g.boss.maxHealth * .17; });
  await page.waitForFunction(() => window.hunt().bossMechanics.purgeSeconds !== null); await shot(page, name);
  for (const i of [0, 1, 2]) {
    await place(page, await page.evaluate(i => window.hunt().purgeConsoleNodes[i].x - 20, i));
    await page.evaluate(() => { const p = window.hunt().player; p.health = p.maxHealth; });
    await page.waitForTimeout(120); await page.keyboard.press("KeyE", { delay: 90 });
    await page.waitForFunction(i => window.hunt().purgeConsoleNodes[i].recovered, i, { timeout: 8000 });
  }
}
async function finishBoss(page) {
  for (let i = 0; i < 30 && await page.evaluate(() => window.hunt().boss.alive); i++) {
    await page.evaluate(() => { const g = window.hunt(); g.boss.health = 1; g.player.health = g.player.maxHealth; }); await place(page, "boss", 50);
    await page.waitForTimeout(60); await page.keyboard.press("KeyJ", { delay: 90 }); await page.waitForTimeout(500);
  }
  await page.waitForTimeout(900); assert.equal(await page.evaluate(() => window.hunt().boss.alive), false, "the blades end the duel");
}
for (const name of wanted) {
  const run = await open(name === "telephone" ? { width: 390, height: 844 } : { width: 1280, height: 720 }, name === "telephone");
  try { await scenes[name](run); } catch (error) { failures.push(name); await run.page.screenshot({ path: path.join(out, "ECHEC-" + name + ".png") }).catch(() => {}); console.log("ECHEC", name, String(error.message).slice(0, 700)); 
    console.log(await run.page.evaluate(() => { const g = window.hunt?.(); if (!g) return null; const b = g.boss, p = g.player, brain = g.aiBrains[b.id];
      return JSON.stringify({ phase: g.phase, t: g.elapsed, paused: g.paused, boss: [b.x, b.y, b.health, b.active, b.telegraph, b.pendingAttackId, b.patrolLeft, b.patrolRight], player: [p.x, p.y, p.health, p.cloaked],
        brain: brain && [brain.mode, brain.lastKnownTarget], mechanics: g.bossMechanics }).slice(0, 1200); }).catch(() => "")); }
  if (run.errors.length) { failures.push(name + " console"); console.log("ERREURS", name, [...new Set(run.errors)].slice(0, 5)); }
  await run.context.close();
}
await browser.close();
console.log(failures.length ? "ECHECS " + failures.join(", ") : "0 échec, 0 erreur de page", "·", out);
process.exitCode = failures.length ? 1 : 0;
