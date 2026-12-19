#!/usr/bin/env node
/**
 * Story ISLES-LOT-S — recette navigateur du lot S (chapitres CH-10 à CH-15, contrats du clan et primes sur les quatorze îles) dans
 * IslesModeV1, empaqueté en mémoire avec esbuild (fixture tests/browser/isles-hud-aaa.fixture.tsx) et piloté dans Chromium sans tête,
 * comme scripts/qa-isles-lot-q-20261215.mjs. /game et /audio sont servis en lecture depuis ISLES_ASSET_ROOT (par défaut le public/ du
 * dépôt principal). Rien n'est écrit hors des preuves. Usage : node scripts/qa-isles-lot-s-20261215.mjs [--output dir].
 */
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat} from "node:fs/promises";
import {existsSync} from "node:fs";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), at = args.indexOf("--output");
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-s-20261215" : args[at + 1]);
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-s", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js")), css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".bin": "application/octet-stream", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml", ".ktx2": "image/ktx2"};
const missing = new Set();
const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const file = resolve(assets, "." + url);
    try { if (!(await stat(file)).isFile()) throw new Error("dir"); res.writeHead(200, {"content-type": types[extname(file)] ?? "application/octet-stream"}); res.end(await readFile(file)); }
    catch { missing.add(url); res.writeHead(404); res.end(); }
    return;
  }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"});
    res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000;color:#eee;font-family:system-ui}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(41000 + Math.floor(Math.random() * 8000), "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;

const report = {story: "ISLES-LOT-S", startedAt: new Date().toISOString(), steps: [], errors: [],
  note: "Recette du lot S dans IslesModeV1 en mémoire (fixture isles-hud-aaa). Progression posée par les crochets QA existants (profilePatch) ; la prise d'un contrat se fait à la touche G au repaire de Highland ; les mises à mort passent par qaHuntKill, le même chemin que celles du monde. SwiftShader : aucune mesure de performance."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => { try { return new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), arg]);
const wait = ms => page.waitForTimeout(ms);
const fil = () => page.evaluate(() => { const el = document.querySelector("[data-isles-fil]"); return el ? el.textContent.replace(/\s+/g, " ").trim().slice(0, 600) : null; });
const notes = () => page.evaluate(() => [...document.querySelectorAll("[data-isles-log], [data-isles-hud-log] *, [role=log] *")].map(el => el.textContent.trim()).filter(Boolean).slice(-8));
const huntState = () => q(q => { const h = q.hunt(); return h && {island: h.board.island, accepted: h.board.accepted, done: h.board.done, progress: h.board.progress,
  contracts: h.contracts.map(c => ({id: c.id, text: c.text, reward: c.reward, count: c.count}))}; });
const profileRead = () => q(q => { const p = q.profile(); return p && {honor: p.honor, bountiesClaimed: p.bountiesClaimed, sg01: p.missions["I-SG-01"] ?? null}; });
async function step(name, fn) {
  const entry = {name};
  try { entry.read = await fn(); } catch (error) { entry.error = String(error?.message ?? error).slice(0, 400); }
  try { entry.fil = await fil(); await page.screenshot({path: resolve(out, name + ".png"), type: "png"}); entry.file = name + ".png"; } catch (error) { entry.shotError = String(error).slice(0, 200); }
  report.steps.push(entry); console.log(name, JSON.stringify(entry).slice(0, 1200));
  return entry;
}
const sceneText = () => page.evaluate(() => { const el = document.querySelector("[data-isles-scene]"); return el ? el.getAttribute("data-isles-scene") + " · " + el.textContent.replace(/\s+/g, " ").trim().slice(0, 300) : null; });
const ensureFilOpen = async () => { if (!(await fil())) { await page.keyboard.press("F5"); await wait(900); } };

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 1280, height: 720}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.profile?.(), null, {timeout: 120000});
  await wait(2500);
  for (let i = 0; i < 8; i++) { if (!(await page.locator("[data-isles-scene]:not([data-isles-scene=I-SC-14])").count())) break; await page.keyboard.press("Slash"); await wait(600); }

  // 1) Chapitre : le siège d'Ironhook est tenu pour fait (CH-09), deux primes déjà prises : CH-10 « Les têtes nommées » s'ouvre à 2/3.
  await step("s1-ch10-ouvert", async () => {
    await q(q => { const p = q.profile(); q.profilePatch({missions: {...p.missions, "I-SG-01": "done"}, bountiesClaimed: ["doc", "skov"]}); });
    await ensureFilOpen(); await wait(1200);
    return {profile: await profileRead(), fil: await fil()};
  });

  // 2) Contrat : au repaire de Highland (zone 7.3, la crypte), G lit les contrats du jour ; le contrat du clan « clan-hl-falaises » est pris.
  await q(q => q.quietCordon(true));
  const lair = await q(q => q.archipelago().sites.find(s => s.id === "7.3"));
  report.lair = lair && {id: lair.id, x: lair.x, z: lair.z, label: lair.label};
  await step("s2-contrat-pris-highland", async () => {
    await q(q => q.setHour(11));
    await q((q, p) => q.travel(p.x, p.z), lair); await wait(3500); await q(q => q.calm());
    await q((q, p) => q.place(p.x, p.z), lair); await wait(1200);
    const preview = await q(q => q.huntPreview("highland").map(c => c.id));
    await page.keyboard.press("KeyG"); await wait(1500);
    return {preview, hunt: await huntState(), placeAt: await q((q, p) => q.placeAt(p.x, p.z)?.islandId ?? null, lair), notes: await notes()};
  });

  // 3) Contrat rendu : un contrebandier armé tombe sans être vu.
  await step("s3-contrat-rendu", async () => {
    const before = await profileRead();
    await q(q => q.qaHuntKill({target: "contrebandier", weapon: "plasma", seen: false})); await wait(1500);
    return {before, after: await profileRead(), hunt: await huntState(), notes: await notes()};
  });

  // 4) Prime : le Guetteur de la lande (Highland) tombe ; la troisième prime clôt CH-10 et ouvre CH-11 « Le Banni des collines ».
  await step("s4-prime-rendue-ch11-ouvert", async () => {
    const open = await q(q => q.huntBounties().filter(b => b.island === "highland"));
    const before = await profileRead();
    await q(q => q.qaHuntKill({target: "contrebandier", weapon: "blade", seen: false, person: "prime:le-guetteur-de-la-lande"})); await wait(1500);
    await ensureFilOpen(); await wait(800);
    return {open, before, after: await profileRead(), notes: await notes(), fil: await fil()};
  });

  // 5) Dénouement : CH-15 forcé clos (dix primes, I-SG-01, fin de Hale et jugement de Vash'Tar dits au runtime de la Bible) ;
  // le mode lève `longueChasseClose` et la scène finale I-SC-14 s'ouvre.
  await step("s5-ch15-clos-scene-finale", async () => {
    await q(q => q.profilePatch({bountiesClaimed: ["doc", "skov", "spark", "le-banni", "le-guetteur-de-la-lande", "corwin-ashby", "l-effaceur", "predicateur", "torres", "lourd"]}));
    await q(q => { q.bibleEvent({type: "flag", flag: "haleArcEnded"}); q.bibleEvent({type: "flag", flag: "vashtarKept"}); });
    await page.waitForSelector("[data-isles-scene=I-SC-14]", {timeout: 20000}).catch(() => {});
    await wait(1500);
    return {scene: await sceneText(), fil: await fil(), flags: await q(q => q.bible()?.runtime?.scenes?.flags ?? null)};
  });
  // 6) À l'autel de Verdant : la gardienne parle, G pose la main sur l'autel, le trait de clôture est tracé.
  const altar = await q(q => q.archipelago().sites.find(s => s.id === "9.1"));
  await step("s6-scene-finale-autel", async () => {
    await q((q, p) => q.travel(p.x, p.z), altar); await wait(3500); await q(q => q.calm());
    await q((q, p) => q.place(p.x + 4, p.z + 4), altar);
    const seen = [];
    for (let i = 0; i < 40; i++) { const t = await sceneText(); if (t && !seen.includes(t)) seen.push(t); if (/main sur l'autel/.test(t ?? "")) await page.keyboard.press("KeyG");
      if (/charbon d'os un seul trait/.test(t ?? "")) break; await wait(1000); }
    return {seen, scene: await sceneText()};
  });
  await step("s7-scene-finale-close", async () => {
    for (let i = 0; i < 40 && (await sceneText()); i++) await wait(1000);
    return {scene: await sceneText(), done: await q(q => q.bible()?.runtime?.scenes?.done ?? null), flags: await q(q => q.bible()?.runtime?.scenes?.flags ?? null)};
  });
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  report.missingAssets = [...missing].slice(0, 30); report.finishedAt = new Date().toISOString();
  const s = Object.fromEntries(report.steps.map(e => [e.name, e]));
  const t = v => JSON.stringify(v ?? "");
  report.checks = {
    ch10Ouvert: /Les têtes nommées/.test(t(s["s1-ch10-ouvert"]?.fil)) && /2\/3/.test(t(s["s1-ch10-ouvert"]?.fil)),
    contratPris: (s["s2-contrat-pris-highland"]?.read?.hunt?.accepted ?? []).some(id => id.includes(":clan-")),
    contratRendu: (s["s3-contrat-rendu"]?.read?.hunt?.done ?? []).some(id => id.includes(":clan-")),
    primeRendue: (s["s4-prime-rendue-ch11-ouvert"]?.read?.after?.bountiesClaimed ?? []).includes("le-guetteur-de-la-lande"),
    ch10CloCh11Ouvert: /Le Banni des collines/.test(t(s["s4-prime-rendue-ch11-ouvert"]?.fil)),
    sceneFinaleOuverte: /I-SC-14/.test(t(s["s5-ch15-clos-scene-finale"]?.read?.scene)),
    sceneFinaleClose: (s["s7-scene-finale-close"]?.read?.done ?? []).includes("I-SC-14") && (s["s7-scene-finale-close"]?.read?.flags ?? []).includes("longueChasseDite"),
  };
  await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2));
  console.log("checks", JSON.stringify(report.checks), "errors", report.errors.length);
  await browser?.close(); server.close();
}
