#!/usr/bin/env node
/**
 * Story ISLES-LOT-AB — "combats restants" (cordon CH-12, Hale CH-15): the island missions (islesMissionsIlesV1.json), a bounty of the free hunt
 * and the campaign chapters CH-10..CH-15 (islesFilDeChasseV1.json) played in the production IslesModeV1 with the game's own
 * combat code. The recipe may move the hunter (travel/place), turn him toward a body (actor().facing) and press the real keys
 * (E: blade, G: interact, O/X: Bio-mask); it never calls a completion hook (missionKillPrey / missionKillLegendary /
 * missionKillTarget / qaHuntKill / missionStart are NOT used). Kills, mission steps, rewards and honour come from the game.
 * Same harness as scripts/qa-isles-lot-w-20261216.mjs (esbuild + headless Chromium, tests/browser/isles-hud-aaa.fixture.tsx).
 * Usage: node scripts/qa-isles-lot-ab-20261216.mjs [--output dir] [--only HP-01,HL-01,...]. SwiftShader: no performance measured.
 */
import {createServer} from "node:http";
import {readFile, mkdir, writeFile, stat, readdir} from "node:fs/promises";
import {existsSync} from "node:fs";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";
import {chromium} from "playwright-core";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2), at = args.indexOf("--output"), onlyAt = args.indexOf("--only");
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-ab-20261216" : args[at + 1]);
const only = onlyAt < 0 ? null : new Set(args[onlyAt + 1].split(","));
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-ab", logLevel: "silent", external: ["/game/*", "/audio/*"],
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

const others = new Set();
for (const file of await readdir(resolve(root, "app/game/data"))) if (file.startsWith("isles") && file.endsWith(".json") && file !== "islesMissionsIlesV1.json")
  for (const m of (await readFile(resolve(root, "app/game/data", file), "utf8")).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);

const report = {story: "ISLES-LOT-AB", startedAt: new Date().toISOString(), viewport: "960x540@1", chains: {}, errors: [], heals: 0,
  hooks: "Crochets utilisés : place (déplacement), actor().facing (orientation), setHour/profilePatch/quietCordon (mise en place, comptés), "
    + "calm (soin, compté). Jamais missionKill*, qaHuntKill, missionStart, bossHit, grayPatch ni pose de drapeau de chapitre.",
  note: "SwiftShader (logiciel) : aucune mesure de performance."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
/** The hunter is set down at a point (QA place). The ship of the map (travel) is not used: each flight wears it (lot L) and a long
 * recipe grounds it ("Le vaisseau est immobilisé"), which then stopped every later move of the first runs. */
const goTo = async (x, z) => { await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await page.waitForTimeout(1800); };
const press = async (key, hold = 160) => { await page.keyboard.down(key); await page.waitForTimeout(hold); await page.keyboard.up(key); await page.waitForTimeout(120); };
const logTail = () => q(q => q.living()?.log?.slice(-4) ?? []).catch(() => []);
const shot = async (entry, name) => { const file = name + ".jpg"; await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 45}); entry.shots.push(file); };


const chapterBundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesFilDeChasseV1";', resolveDir: root, loader: "ts"},
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent"});
const FILJS = await import("data:text/javascript;base64," + Buffer.from(chapterBundle.outputFiles[0].text).toString("base64"));
const FIL = JSON.parse(await readFile(resolve(root, "app/game/data/islesFilDeChasseV1.json"), "utf8"));
/** The chapters closed now, read as the mode reads them (missions, flags of the Bible and of the cordon, stage, bounties). */
const chapters = async () => {
  const p = await q(q => ({missions: q.profile().missions, primes: q.profile().bountiesClaimed ?? [], flags: [...(q.profile().cordon?.flags ?? []),
    ...(q.bible()?.runtime?.scenes?.flags ?? []), ...(q.bible()?.runtime?.annexes?.flags ?? []), ...(q.grayhaven()?.flags ?? [])], stage: q.cordon().stage ?? 0}));
  const progression = {missions: p.missions, flags: p.flags, cordonStage: p.stage, primes: p.primes};
  const closed = FIL.chapitres.filter(c => FILJS.islesFilChapitreV1({...FIL, chapitres: [c]}, progression).chapitre === null).map(c => c.id);
  return {stage: p.stage, flags: p.flags.filter(f => /cordon|hale|vashtar|siege|ironhook/i.test(f)), closed, open: FILJS.islesFilChapitreV1(FIL, progression).chapitre?.id ?? null};
};
const heal = async () => { const hp = await q(q => q.living()?.health ?? 0), max = await q(q => q.firstPerson().maxHealth);
  if (hp < max * .5) { await q(q => q.calm()); report.heals++; } };

/** CH-12: the sabotages of the cordon, held with G at their point (the cordon must not be quiet for them to count). */
async function playCordon() {
  const rec = report.chains.cordon = {sabotages: [], shots: []};
  rec.before = await chapters();
  await q(q => q.quietCordon(false));
  for (const id of ["south-buoys", "dam-relay", "polar-relay", "wall-relay"]) {
    const s = {id};
    const c = await q(q => q.cordon());
    const point = c.points[id];
    if (!point) { s.blocked = "point inconnu"; rec.sabotages.push(s); continue; }
    s.stageBefore = c.stage;
    await goTo(point.x, point.z);
    const near = await q(q => q.cordon().sabotage);
    s.near = near?.id ?? null;
    if (!near) { s.blocked = "aucun sabotage ouvert ici (étape " + c.stage + ")"; s.log = await logTail(); rec.sabotages.push(s); continue; }
    await page.keyboard.down("g"); await page.waitForTimeout((near.id === id ? 9 : 2) * 1000); await page.keyboard.up("g");
    await page.waitForTimeout(1500); await q(q => q.cordonRefresh());
    const after = await q(q => q.cordon());
    s.done = (after.saved?.sabotages ?? []).includes(id); s.stageAfter = after.stage; s.log = await logTail();
    if (!s.done) s.blocked = "G maintenu sans effet";
    await heal(); await q(q => q.calm()); report.heals++;
    rec.sabotages.push(s);
    console.log(JSON.stringify({sabotage: id, done: s.done, stage: s.stageAfter, blocked: s.blocked ?? null}));
  }
  rec.after = await chapters();
  await shot(rec, "cordon-fin");
}

/** CH-15 (Hale): I-MP-08 played on Frost Isle — the station, the radio room (G), the boss with the blade, the choice. */
async function playHale(choice) {
  const rec = report.chains.hale = {choice, steps: [], shots: [], blows: 0, fired: 0};
  rec.before = await chapters();
  await q(q => q.setHour(12));
  const site = async id => q((q, z) => { const s = q.archipelago().sites.find(x => x.id === z); return s ? {x: s.x, z: s.z} : null; }, id);
  const station = await site("13.2"), glacier = await site("13.3");
  if (!station || !glacier) { rec.blocked = "zones 13.2/13.3 introuvables"; return; }
  await goTo(station.x + 4, station.z + 4); await page.waitForTimeout(2500);
  rec.steps.push({at: "station", mission: await q(q => q.missionState?.() ?? null)});
  for (let i = 0; i < 6; i++) { await goTo(station.x + (i % 2), station.z); await press("g"); await page.waitForTimeout(1200); }
  rec.steps.push({at: "salle radio", mission: await q(q => q.missionState?.() ?? null), log: await logTail()});
  await goTo(glacier.x + 6, glacier.z + 6); await page.waitForTimeout(3000);
  let boss = await q(q => q.boss());
  rec.bossSeen = boss ? {boss: boss.boss, health: boss.health, status: boss.status} : null;
  if (!boss) { rec.blocked = "Hale ne se montre pas au glacier"; rec.log = await logTail(); await shot(rec, "hale-absent"); return; }
  const started = Date.now(), healthSeen = [];
  while (Date.now() - started < 240000) {
    boss = await q(q => q.boss());
    if (!boss || boss.status !== "fighting") break;
    healthSeen.push(Math.round(boss.health));
    const me = await q(q => ({x: q.actor().x, z: q.actor().z}));
    // Phase 1: Hale's armour takes a quarter and holds at 70 %; the shoulder gun is a part, reached by a shot of the weapon (F),
    // never by the blade (IslesModeV1: only a ranged impact targets a part). Then the blade.
    const gunUp = Object.values(boss.parts ?? {}).some(left => left > 0);
    const want = gunUp ? 10 : 1.1, d = Math.hypot(boss.x - me.x, boss.z - me.z);
    if (Math.abs(d - want) > (gunUp ? 4 : .5)) await q((q, p) => q.place(p.x - p.want, p.z, p.y), {x: boss.x, z: boss.z, y: boss.y, want});
    await q((q, p) => { const a = q.actor(); a.facing = Math.atan2(p.x - a.x, p.z - a.z); }, boss);
    if (gunUp) { await press("f", 450); rec.fired++; } else { await press("e", 90); rec.blows++; }
    await page.waitForTimeout(220); await heal();
    if (rec.blows + rec.fired === 20) await shot(rec, "hale-combat");
    rec.trace = [...(rec.trace ?? []), {t: Math.round((Date.now() - started) / 1000), hp: Math.round(boss.health), phase: boss.phase, parts: boss.parts}].slice(-30);
  }
  rec.healthSeen = healthSeen.filter((v, i, a) => i === 0 || v !== a[i - 1]).slice(0, 16);
  rec.bossEnd = boss ? {status: boss.status, phase: boss.phase, health: boss.health, parts: boss.parts, defeated: boss.defeated} : null;
  if (boss?.status === "awaitingChoice") {
    if (choice === "argos") { await press("g"); }
    else if (choice === "cold") { await goTo(boss.x + 160, boss.z); await page.waitForTimeout(2500); }
    await page.waitForTimeout(2000);
  }
  rec.choiceMade = (await q(q => q.boss()))?.choice ?? null;
  rec.log = await logTail();
  rec.mission = await q(q => q.profile().missions["I-MP-08"] ?? null);
  // The scene of the end of Hale waits at the altar of Verdant; its outcome raises haleArcEnded.
  const altar = await site("9.1");
  if (altar) { await goTo(altar.x + 3, altar.z + 3);
    for (let i = 0; i < 40; i++) { await page.waitForTimeout(1500);
      const flags = await q(q => q.bible()?.runtime?.scenes?.flags ?? []);
      if (flags.includes("haleArcEnded")) break;
      if (i % 4 === 3) await press("/"); } }
  rec.scene = await q(q => q.bible()?.view?.scene ?? null);
  rec.after = await chapters();
  await shot(rec, "hale-fin");
  console.log(JSON.stringify({hale: rec.choiceMade, mission: rec.mission, bossEnd: rec.bossEnd?.status ?? null, closed: rec.after.closed}));
}

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text()); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.missionCuesAll, null, {timeout: 120000});
  await page.waitForTimeout(2000);
  // Setup (counted): every mission of the other files done but the Hale fight and the siege, high honour; the cordon is not quiet.
  const done = Object.fromEntries([...others].filter(id => !["I-MP-08", "I-SG-01"].includes(id)).map(id => [id, "done"]));
  report.setup = {missionsDone: Object.keys(done).length, kept: ["I-MP-08", "I-SG-01"]};
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.setHour(12); q.cordonRefresh(); }, done);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  if (!only || only.has("cordon")) { try { await playCordon(); } catch (error) { report.chains.cordonFailure = String(error?.stack ?? error); console.error(error); } }
  if (!only || only.has("hale")) { try { await playHale("cold"); } catch (error) { report.chains.haleFailure = String(error?.stack ?? error); console.error(error); } }
  if (!only || only.has("cordon2")) { try { report.chains.cordonAfterHale = await chapters(); } catch (error) { report.chains.cordon2Failure = String(error); } }
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 20);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
console.log(report.failure ? "FAILURE" : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure) process.exitCode = 1;
