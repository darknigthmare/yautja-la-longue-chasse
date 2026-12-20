#!/usr/bin/env node
/**
 * Story ISLES-LOT-AF — browser recipe for lot AD (Wolf's tools, Vieille-Griffe, Hale) and lot AF (Le Boucher de Calder), in
 * the production IslesModeV1 (archipelago) bundled with esbuild (tests/browser/isles-lot-af.fixture.tsx: the hunter carries
 * Wolf's syringe and solvent) and driven in headless Chromium, as scripts/qa-isles-lot-ab-20261216.mjs does.
 * The keyboard plays (9 and 0: equipment, E: blade, F: weapon, T: trophy, G: interact); the QA hooks (window.__islesV1) only
 * set the scene, and each use is written in verification.json (`hooks`). SwiftShader software rendering: no performance figure.
 * Assets missing from the sparse checkout are read from the main checkout, then from `git show HEAD:public/...`.
 * Usage: node scripts/qa-isles-lot-af-20261219.mjs [--only syringe,solvent,griffe,hale,boucher]
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir, readdir} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const args = process.argv.slice(2), onlyAt = args.indexOf("--only"), only = onlyAt < 0 ? null : new Set(args[onlyAt + 1].split(","));
const out = resolve(root, "production/qa/evidence/isles-lot-af-20261219");
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-lot-af.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
const cache = new Map(), MAIN = "/home/user/yautja-la-longue-chasse/public";
async function asset(url) {
  for (const base of [resolve(root, "public"), MAIN]) { try { const file = resolve(base, "." + url); if ((await stat(file)).isFile()) return readFile(file); } catch {} }
  if (cache.has(url)) return cache.get(url);
  let data = null; try { data = execFileSync("git", ["-C", root, "show", "HEAD:public" + url], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"]}); } catch {}
  cache.set(url, data); return data;
}
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".svg": "image/svg+xml"};
const server = createServer(async (rq, res) => {
  const url = decodeURIComponent((rq.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const data = await asset(url); if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": types[extname(url)] ?? "application/octet-stream"}); res.end(data); return; }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"}); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
await new Promise(done => server.listen(41000 + Math.floor(Math.random() * 8000), "127.0.0.1", done));
const origin = `http://127.0.0.1:${server.address().port}`;
const json = async file => JSON.parse(await readFile(resolve(root, "app/game/data", file), "utf8"));
const ILES = await json("islesMissionsIlesV1.json"), STORY = await json("islesStoryV2.json"), WOLF = await json("islesWolfToolsV1.json"), BOUCHER = await json("islesBoucherV1.json");
const others = new Set();
for (const file of await readdir(resolve(root, "app/game/data"))) if (file.startsWith("isles") && file.endsWith(".json") && file !== "islesMissionsIlesV1.json")
  for (const m of (await readFile(resolve(root, "app/game/data", file), "utf8")).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);

const report = {story: "ISLES-LOT-AF", startedAt: new Date().toISOString(), viewport: "960x540@1", scenes: {}, errors: [], heals: 0,
  hooks: "Crochets de mise en place (comptés dans chaque scène) : place, actor().facing, setHour, forceWeather, profilePatch, calm (soin), wolf() et boucher() (lecture), "
    + "missionStart (scène griffe : la mission est ouverte à sa dernière étape ; scène hale : seulement si `bossStepByHook`), boucherCrimes (scène boucher : deux crimes déjà signalés), forceLegendary (seulement si noté `forced`). "
    + "Les gestes sont au clavier : 9, 0, E, F, T, G.",
  note: "SwiftShader (rendu logiciel) : aucune mesure de performance."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);
const wait = ms => page.waitForTimeout(ms);
const text = () => page.evaluate(() => document.body.innerText);
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
const goTo = async (x, z, settle = 1800) => { await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await wait(settle); };
const press = async (key, hold = 160) => { await page.keyboard.down(key); await wait(hold); await page.keyboard.up(key); await wait(140); };
const log = () => q(q => q.living()?.log?.slice(-4) ?? []).catch(() => []);
const shot = async (rec, name) => { const file = name + ".jpg"; await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 62}); rec.shots.push(file); };
const site = id => q((q, z) => { const s = q.archipelago().sites.find(x => x.id === z); return s ? {x: s.x, z: s.z, label: s.label} : null; }, id);
const heal = async () => { await q(q => q.calm()); report.heals++; };
const face = target => q((q, p) => { const a = q.actor(); a.facing = Math.atan2(p.x - a.x, p.z - a.z); }, target);
const maskOn = async () => {
  for (let i = 0; i < 6; i++) { const m = await q(q => q.missionMask()); if (m.maskWorn) return m; await press("o"); await wait(700); }
  return q(q => q.missionMask());
};
const want = name => !only || only.has(name);

/** (a) Lot AD: Wolf's syringe (equipment 1, key 9) on a fresh track of the ecosystem; then the trail line of the mask a few metres away. */
async function syringe() {
  const rec = report.scenes.syringe = {shots: []};
  await q(q => q.setHour(10)); await q(q => q.forceWeather("clair"));
  // A wild place where the ecosystem leaves tracks: the hunter goes round the zones of Verdant until tracks lie near him.
  let found = null;
  for (const zone of ["9.2", "9.3", "9.4", "9.5", "2.2", "2.1"]) {
    const at = await site(zone); if (!at) continue;
    await goTo(at.x + 6, at.z + 6, 3500);
    const near = await q(q => { const w = q.wolf(), a = q.actor(); return (w?.tracks ?? []).filter(t => t.species && t.wear < t.lifeHours).map(t => ({...t, d: Math.hypot(t.x - a.x, t.z - a.z)})).sort((p, r) => p.d - r.d).slice(0, 3); });
    if (near.length) { found = {zone, track: near[0], near: near.length}; break; }
  }
  rec.found = found;
  if (!found) { rec.blocked = "aucune trace fraîche près des zones visitées"; rec.log = await log(); await shot(rec, "a-seringue-sans-trace"); return; }
  rec.mask = await maskOn();
  await goTo(found.track.x + 0.4, found.track.z + 0.4, 1200);
  rec.before = await q(q => q.wolf().state);
  await press("9"); await wait(700);
  rec.after = await q(q => q.wolf().state); rec.log = await log();
  rec.sampledLine = rec.log.find(line => line.startsWith(WOLF.text.sampled.split("{")[0])) ?? null;
  await shot(rec, "a-seringue-prelevement");
  // A few metres away, no track underfoot: the track line of the HUD gives the trail of the calibrated species.
  await goTo(found.track.x + 7, found.track.z + 5, 2500);
  rec.trackText = await q(q => q.vie()?.track ?? null);
  // The track line lives in the drawer « État du chasseur ».
  await page.locator("[data-isles-hud-drawer-toggle=etat]").first().click({timeout: 3000}).catch(error => { rec.toggleError = String(error).slice(0, 120); });
  await wait(900);
  rec.hudTrail = await page.locator("[data-isles-track]").first().innerText({timeout: 2000}).catch(() => null);
  await shot(rec, "a-seringue-piste");
  await page.keyboard.press("Escape").catch(() => {}); await wait(300);
}

/** (b) Lot AD: Wolf's solvent (equipment 2, key 0) on the body of an armed human whose trophy was taken (T held). */
async function solvent() {
  const rec = report.scenes.solvent = {shots: [], blows: 0};
  await q(q => q.setHour(12));
  const armed = async () => q(q => { const a = q.actor(); return q.people().filter(p => !p.dead && p.armed && !p.aboard).map(p => ({id: p.id, type: p.type, label: p.label, x: p.x, z: p.z, y: p.y, d: Math.hypot(p.x - a.x, p.z - a.z)})).sort((p, r) => p.d - r.d)[0] ?? null; });
  let target = null;
  for (const zone of ["9.4", "9.3", "9.6", "9.5", "14.2", "1S.3"]) {
    const at = await site(zone); if (!at) continue;
    await goTo(at.x + 5, at.z + 5, 3500);
    target = await armed();
    if (target && target.d < 150) { rec.zone = zone; break; }
    target = null;
  }
  rec.target = target;
  if (!target) { rec.blocked = "aucun humain armé près des zones visitées"; await shot(rec, "b-dissolvant-sans-cible"); return; }
  const alive = id => q((q, id) => q.people().find(p => p.id === id) ?? null, id);
  const seen = [];
  for (let i = 0; i < 90; i++) {
    const p = await alive(target.id);
    if (!p || p.dead) break;
    seen.push(Math.round(p.health ?? 0));
    const me = await q(q => ({x: q.actor().x, z: q.actor().z})), d = Math.hypot(p.x - me.x, p.z - me.z);
    // Without contact, the hunter comes round by another side (as scripts/qa-isles-lot-x-20261216.mjs does).
    const side = Math.floor(rec.blows / 8) * Math.PI / 2, stale = rec.blows % 8 === 0 && rec.blows > 0 && new Set(seen.slice(-8)).size === 1;
    if (d > 1.6 || d < .5 || stale) await q((q, s) => q.place(s.x, s.z, s.y), {x: p.x - Math.sin(side) * 1.1, z: p.z - Math.cos(side) * 1.1, y: p.y});
    await face(p);
    await press("e", 90); rec.blows++; await wait(260);
    if ((await q(q => q.living()?.health ?? 0)) < 80) await heal();
  }
  rec.healthSeen = seen.filter((v, i, a) => i === 0 || v !== a[i - 1]).slice(0, 12);
  const body = await alive(target.id);
  rec.killed = !!body?.dead; rec.body = body ? {x: body.x, z: body.z, dead: body.dead} : null;
  if (!rec.killed) { rec.blocked = "la cible n'est pas tombée"; rec.log = await log(); await shot(rec, "b-dissolvant-cible-debout"); return; }
  await heal();
  await q((q, p) => q.place(p.x - 1, p.z, p.y), body); await wait(600);
  // The solvent before the trophy: refused, the charge is kept.
  await press("0"); await wait(600);
  rec.refusedLog = await log(); rec.refused = (await text()).replace(/\s+/g, " ").includes(WOLF.text.trophyFirst);
  rec.trophiesBefore = await q((q, id) => { const t = q.trophies(); return {kill: t.kills[id] !== undefined, taken: t.taken.includes(id)}; }, target.id);
  await shot(rec, "b-dissolvant-1-refus-trophee");
  await page.keyboard.down("t"); await wait(5500); await page.keyboard.up("t"); await wait(500);
  rec.trophiesAfter = await q((q, id) => { const t = q.trophies(); return {kill: t.kills[id] !== undefined, taken: t.taken.includes(id)}; }, target.id);
  await heal(); await q((q, p) => q.place(p.x - 1, p.z, p.y), body); await wait(800);
  await shot(rec, "b-dissolvant-2-depouille-reglee");
  await press("0"); await wait(900);
  rec.log = await log(); rec.cleaned = rec.log.includes(WOLF.text.cleaned);
  rec.bodyAfter = await alive(target.id);
  rec.bodyGoneFromView = !rec.bodyAfter || rec.bodyAfter.dissolved === true;
  await shot(rec, "b-dissolvant-3-dissoute");
}

/** (c) Lot AD: the step « Vieille-Griffe » hooked at the end of I-IL-HP-01, read in the drawer « Objectifs et rencontres ». */
async function griffe() {
  const rec = report.scenes.griffe = {shots: []};
  const hook = STORY.legendaryHooks.list.find(item => item.step.legendary === "vieille-griffe"), base = ILES.list.find(m => m.id === hook.mission);
  rec.mission = hook.mission; rec.baseSteps = base.steps.length; rec.hookText = hook.step.text;
  const lake = await site(hook.step.zone);
  await q(q => q.setHour(17)); await q(q => q.forceWeather("clair"));
  await goTo(lake.x + 30, lake.z + 30, 2500);
  // Setup hook: the mission is opened at the step the hook adds (index = the steps of the file), not played up to it.
  await q((q, m) => q.missionStart(m.id, m.step), {id: hook.mission, step: base.steps.length}); await wait(2500);
  rec.state = await q(q => q.missionState());
  const toggle = page.locator("[data-isles-hud-drawer-toggle=contrats]");
  rec.toggle = await toggle.count();
  if (rec.toggle) await toggle.first().click({timeout: 3000}).catch(error => { rec.toggleError = String(error).slice(0, 120); });
  else await page.locator("[data-isles-hud-drawer-panel=contrats] > summary").first().click({timeout: 3000}).catch(error => { rec.toggleError = String(error).slice(0, 120); });
  await wait(900);
  rec.drawer = await page.evaluate(() => document.querySelector("[data-isles-hud-drawer]")?.getAttribute("data-isles-hud-drawer") ?? null);
  const body = await text();
  rec.stepShown = body.split("\n").find(line => line.includes("Vieille-Griffe")) ?? null;
  rec.shown = body.includes(hook.step.text.slice(0, 40));
  await shot(rec, "c-vieille-griffe-tiroir");
  await page.keyboard.press("Escape").catch(() => {}); await wait(400);
  let seen = null;
  for (let i = 0; i < 14 && !seen; i++) { await wait(700); seen = await q(q => { const a = q.vie()?.animals?.find(x => x.id === "leg:vieille-griffe" && !x.dead); return a ? {x: a.x, z: a.z, state: a.state} : null; }); }
  rec.legendCalledByStep = !!seen; rec.legend = seen; rec.log = await log();
  await shot(rec, "c-vieille-griffe-lac");
  await q(q => q.missionStart("", 0)).catch(() => {});
}

/** (d) Lot AD: Hale (I-MP-08) on Frost Isle — the station, the radio room (G), then the fight until one hit is registered. */
async function hale() {
  const rec = report.scenes.hale = {shots: [], blows: 0, fired: 0, steps: []};
  const done = Object.fromEntries([...others].filter(id => !["I-MP-08", "I-SG-01"].includes(id)).map(id => [id, "done"]));
  rec.setup = {missionsDone: Object.keys(done).length};
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.setHour(12); q.cordonRefresh(); }, done);
  const station = await site("13.2"), glacier = await site("13.3");
  if (!station || !glacier) { rec.blocked = "zones 13.2/13.3 introuvables"; return; }
  await goTo(station.x + 4, station.z + 4, 4000);
  rec.steps.push({at: "station", mission: await q(q => q.missionState?.() ?? null)});
  for (let i = 0; i < 8; i++) {
    const state = await q(q => q.missionState?.() ?? null), point = await q(q => q.missionPoint?.() ?? null);
    if (!state || state.id !== "I-MP-08" || state.step >= 2) break;
    await goTo((point?.x ?? station.x) + (i % 2), point?.z ?? station.z); await press("g"); await wait(1200);
  }
  rec.steps.push({at: "salle radio", mission: await q(q => q.missionState?.() ?? null), log: await log()});
  // The radio room is searched with G; when G is taken by something else there (a snowmobile to cling to), the recipe opens
  // the boss step with the setup hook instead, and says so.
  if (((await q(q => q.missionState?.() ?? null))?.step ?? 0) < 2) { rec.bossStepByHook = true; await q(q => q.missionStart("I-MP-08", 2)); await wait(1500); }
  await goTo(glacier.x + 6, glacier.z + 6, 4500);
  let boss = await q(q => q.boss());
  rec.bossSeen = boss ? {boss: boss.boss, health: boss.health, status: boss.status, parts: boss.parts} : null;
  if (!boss) { rec.blocked = "Hale ne se montre pas au glacier"; rec.log = await log(); await shot(rec, "d-hale-absent"); return; }
  const first = {health: boss.health, parts: {...(boss.parts ?? {})}}, started = Date.now();
  const sum = parts => Object.values(parts ?? {}).reduce((s, v) => s + v, 0);
  while (Date.now() - started < 120000) {
    boss = await q(q => q.boss());
    if (!boss || boss.status !== "fighting") break;
    if (boss.health < first.health - 0.5 || sum(boss.parts) < sum(first.parts) - 0.5) { rec.hit = {healthBefore: first.health, healthAfter: boss.health, partsBefore: first.parts, partsAfter: boss.parts, phase: boss.phase}; break; }
    const me = await q(q => ({x: q.actor().x, z: q.actor().z}));
    const gunUp = Object.values(boss.parts ?? {}).some(left => left > 0), wantD = gunUp ? 10 : 1.1, d = Math.hypot(boss.x - me.x, boss.z - me.z);
    if (Math.abs(d - wantD) > (gunUp ? 4 : .5)) await q((q, p) => q.place(p.x - p.want, p.z, p.y), {x: boss.x, z: boss.z, y: boss.y, want: wantD});
    await face(boss);
    if (gunUp) { await press("f", 450); rec.fired++; } else { await press("e", 90); rec.blows++; }
    await wait(220);
    if ((rec.fired + rec.blows) % 6 === 5) await heal();
  }
  rec.log = await log(); rec.hud = (await text()).split("\n").filter(line => /Hale|Canon|Armure|Phase/i.test(line)).slice(0, 6);
  await shot(rec, "d-hale-touche");
  await heal();
}

/** (e) Lot AF: Le Boucher de Calder — the third crime told by the radio at night, then his own conduct near the hunter. */
async function boucher() {
  const rec = report.scenes.boucher = {shots: [], trace: []};
  const ID = BOUCHER.id;
  await q(q => q.forceWeather("clair"));
  const home = await site("4.10");
  if (!home) { rec.blocked = "zone 4.10 introuvable"; return; }
  await q(q => q.setHour(14)); await goTo(home.x + 60, home.z + 40, 3500);
  rec.dayBefore = await q(q => q.boucher());
  // Setup hook: two crimes were already told on earlier nights. The third one must come from the game, tonight.
  await q(q => q.boucherCrimes(2));
  rec.presentBeforeThird = !!(await q(q => q.boucher().person));
  await q(q => q.setHour(4.2)); 
  let told = null;
  for (let i = 0; i < 24 && !told; i++) { await wait(500); const b = await q(q => q.boucher()); if ((b.crimes?.count ?? 0) >= 3) told = b.crimes; }
  rec.thirdCrime = told; rec.radioLog = await log();
  rec.radioBanner = (await text()).split("\n").find(line => line.includes("Radio des Îles")) ?? null;
  rec.metLine = rec.radioLog.includes(BOUCHER.crimes.met);
  await shot(rec, "e-boucher-1-radio-troisieme-crime");
  // He walks his territory in his hours once the count is reached: the game puts him there when the hunter is near enough.
  let person = null;
  for (let i = 0; i < 30 && !person; i++) { await wait(500); person = (await q(q => q.boucher())).person; }
  rec.spawnedByGame = !!person;
  if (!person) { rec.forced = await q((q, id) => q.forceLegendary(id, 10), ID); await wait(800); person = (await q(q => q.boucher())).person; }
  if (!person) { rec.blocked = "le Boucher n'est pas dans le monde"; rec.log = await log(); await shot(rec, "e-boucher-absent"); return; }
  rec.person = {label: person.label, type: person.type, health: person.health, maxHealth: person.maxHealth, x: person.x, z: person.z};
  // The hunter shows himself ten metres in front of him, uncloaked, and does not move.
  const stand = async meters => { const p = (await q(q => q.boucher())).person; await q((q, s) => q.place(s.x + Math.sin(s.yaw) * s.m, s.z + Math.cos(s.yaw) * s.m, s.y), {x: p.x, z: p.z, y: p.y, yaw: p.yaw, m: meters}); };
  await q(q => { const a = q.actor(); a.cloaked = false; }); await stand(9);
  const seenPhases = new Set(), started = Date.now();
  let shadowShot = false, strikeShot = false, vanishShot = false, hurt = false;
  while (Date.now() - started < 75000) {
    const b = await q(q => q.boucher()), me = await q(q => ({x: q.actor().x, z: q.actor().z, health: q.living().health}));
    const p = b.person, c = b.conduct[ID];
    if (!p || p.dead) break;
    const d = Math.hypot(p.x - me.x, p.z - me.z), t = Math.round((Date.now() - started) / 100) / 10;
    rec.trace.push({t, phase: c?.phase ?? null, mode: p.conduct?.mode ?? null, state: p.state, d: Math.round(d * 10) / 10, seeing: p.seeing, hp: Math.round(p.health), me: Math.round(me.health)});
    if (c?.phase) seenPhases.add(c.phase);
    if (c?.phase === "suit" && p.seeing && t > 3 && !shadowShot) { shadowShot = true; rec.shadow = {t, d, log: await log()}; await shot(rec, "e-boucher-2-filature"); }
    if (c?.phase === "suit" && !p.seeing && t > 6 && !shadowShot) await stand(9);
    if (c?.phase === "hachoir" && d < 4 && !strikeShot) { strikeShot = true; rec.strike = {t, d, log: await log()}; await shot(rec, "e-boucher-3-hachoir"); }
    // Once he has struck, the hunter answers with the blade until he breaks off (half of his health, data of lot C).
    if (strikeShot && c?.phase === "hachoir" && t > (rec.strike.t + 3)) { if (d > 1.6 || d < .5) await q((q, s) => q.place(s.x - 1.1, s.z, s.y), p); await face(p); await press("e", 90); hurt = true; }
    if (c?.phase === "fond" && !vanishShot) { await wait(1500); vanishShot = true; const again = (await q(q => q.boucher())).person; rec.vanish = {t, d: Math.hypot(again.x - me.x, again.z - me.z), mode: again.conduct?.mode, state: again.state, log: await log()}; await shot(rec, "e-boucher-4-rompt"); break; }
    if (me.health < 90) await heal();
    await wait(350);
  }
  rec.phases = [...seenPhases]; rec.hunterStruckBack = hurt;
  rec.alert = await q(q => q.alert?.() ?? null);
  rec.trace = rec.trace.filter((row, i, all) => i === 0 || row.phase !== all[i - 1].phase || row.mode !== all[i - 1].mode || i % 8 === 0).slice(0, 60);
  rec.log = await log();
  await heal();
}

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", error => report.errors.push(error.message));
  page.on("console", message => { if (message.type() === "error" && !/Failed to load resource/.test(message.text())) report.errors.push(message.text().slice(0, 300)); });
  await page.goto(origin);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.() && window.__islesV1.boucher, null, {timeout: 120000});
  await wait(2500);
  await q(q => { q.profilePatch({honor: 999999, reputationPenalty: 0}); q.quietCordon?.(true); q.cordonRefresh?.(); });
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  // The opening scene is passed (/), so that its panel does not cover the captures.
  for (let i = 0; i < 10; i++) { if (!(await page.locator("[data-isles-scene]").count())) break; await page.keyboard.press("Slash"); await wait(500); }
  report.gear = (await text()).split("\n").filter(line => /Seringue|dissolvant|Dissolvant|Wolf/i.test(line)).slice(0, 4);
  for (const [name, play] of [["syringe", syringe], ["solvent", solvent], ["griffe", griffe], ["hale", hale], ["boucher", boucher]]) {
    if (!want(name)) continue;
    try { await play(); } catch (error) { (report.scenes[name] ??= {}).failure = String(error?.stack ?? error).slice(0, 600); console.error(error); }
    console.log(JSON.stringify({scene: name, ...Object.fromEntries(Object.entries(report.scenes[name] ?? {}).filter(([key]) => !["trace", "steps"].includes(key)))}).slice(0, 1800));
  }
} catch (error) { report.failure = String(error?.stack ?? error).slice(0, 600); console.error(error); }
finally { await browser?.close(); server.close(); }
await writeFile(resolve(out, `verification${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2) + "\n");
console.log(report.failure ? "FAILURE" : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
