#!/usr/bin/env node
/**
 * Story ISLES-LOT-AM — browser recipe: the plan of the island in the map (M), the fight of Hale, the reading of the
 * training hunter's trophies. Same harness as scripts/qa-isles-lot-ak-20261220.mjs (esbuild bundle of
 * tests/browser/isles-hud-aaa.fixture.tsx, headless Chromium, hooks window.__islesV1). Scenes, each with assertions on
 * the state of the game written beside the captures:
 *   carte         key M on Halcyon Cay: the plan of the island, its glyphs, legend and nearest marks, read in the DOM and
 *                 compared with the points of the grid; an alarm enters the plan once the worn Bio-mask has read it;
 *                 on another island the plan is that island's;
 *   hale          I-MP-08 on Frost Isle: the station, the radio room (G), the glacier; the fight with the game's keys
 *                 (F: the ranged weapon, E: the blade), every phase, blow, damage and line recorded; the choice (G);
 *   entrainement  a watched Chasse inversée (QA_LEVELS, default `chasseur`): each « trophée » reading classified with the
 *                 rule's own clock (`hurtAt` of the training view): known under fire, hit of the same step, or hit
 *                 dated late by the 350 ms reading. The assertion of lot AK is kept as it was.
 * Hooks used are listed per scene (`hooks`). The hunter is carried by `travel`/`place`; in the fight of Hale his place
 * and facing are set by hooks (listed), the blows are keys. SwiftShader: no performance measure.
 * Usage: [QA_LEVELS=chasseur,ancien] node scripts/qa-isles-lot-am-20261220.mjs [scene ids, e.g. carte,hale]
 * Each run merges its scenes into verification.json (each scene keeps the date of its own run, `ranAt`), and a run
 * limited to some scenes also writes verification-<scenes>.json.
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const only = process.argv[2] ? new Set(process.argv[2].split(",")) : null;
const want = id => !only || only.has(id);
const out = resolve(root, "production/qa/evidence/isles-lot-am-20261220");
await mkdir(out, {recursive: true});
const data = async file => JSON.parse(await readFile(resolve(root, "app/game/data", file), "utf8"));
const MAP = await data("islesLevelDesignPlayMapV1.json"), BOSSES = await data("islesBossesV1.json");
const PLAY = await data("islesLevelDesignPlayV1.json"), TRAIN = await data("islesReverseHuntTrainingV1.json");
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"],
  define: {"process.env.NEXT_PUBLIC_ISLES_V1_QA": '"1"', "process.env.NODE_ENV": '"production"'}, loader: {".module.css": "local-css"}, jsx: "automatic"});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")), css = bundle.outputFiles.find(f => f.path.endsWith(".css"));
const cache = new Map();
async function asset(url) {
  const local = resolve(root, "public." + url);
  try { if ((await stat(local)).isFile()) return readFile(local); } catch {}
  if (cache.has(url)) return cache.get(url);
  let bytes = null; try { bytes = execFileSync("git", ["-C", root, "show", "HEAD:public" + url], {maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"]}); } catch {}
  cache.set(url, bytes); return bytes;
}
const types = {".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".json": "application/json", ".glb": "model/gltf-binary"};
const server = createServer(async (rq, res) => {
  const url = decodeURIComponent((rq.url ?? "/").split("?")[0]);
  if ((url.startsWith("/game/") || url.startsWith("/audio/")) && !url.split("/").includes("..")) {
    const bytes = await asset(url); if (!bytes) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {"content-type": types[extname(url)] ?? "application/octet-stream"}); res.end(bytes); return; }
  if (url === "/fixture.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(js.contents); return; }
  if (url === "/fixture.css") { res.writeHead(200, {"content-type": "text/css"}); res.end(css?.contents ?? ""); return; }
  if (url === "/") { res.writeHead(200, {"content-type": "text/html"}); res.end('<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="stylesheet" href="/fixture.css"><style>html,body{margin:0;background:#000}</style><div id="root"></div><script src="/fixture.js"></script></html>'); return; }
  res.writeHead(404); res.end();
});
const port = 43000 + Math.floor(Math.random() * 5000);
await new Promise(done => server.listen(port, "127.0.0.1", done));

const report = {story: "ISLES-LOT-AM", startedAt: new Date().toISOString(), viewport: "960x540@1", scenes: {}, errors: [],
  note: "SwiftShader (rendu logiciel) : captures de la fonction, aucune mesure de performance. `ok` d’une scène : toutes ses assertions (`checks`) tiennent."};
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const press = async (key, hold = 160) => { await page.keyboard.down(key); await wait(hold); await page.keyboard.up(key); await wait(140); };
const shot = async (rec, name) => { const file = name + ".jpg"; await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 66}); rec.shots.push(file); };
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
const round = value => Math.round(value * 10) / 10;
/** Closes a scene: `ok` when every check holds. */
const close = rec => { rec.ok = Object.values(rec.checks).length > 0 && Object.values(rec.checks).every(Boolean); console.log(JSON.stringify(rec)); };
async function openWorld() {
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(2500);
  await q(q => q.forceWeather("clair"));
  return q(q => q.grille().points);
}
/** Carries the hunter to a point of the world (zone loaded by `travel`, then dropped from `drop` metres above the ground level 0). */
async function carry(at, drop = 0, settle = 4500) {
  await q((q, a) => q.travel(a.x, a.z), at); await wait(2500);
  await q((q, a) => q.place(a.x, a.z, a.y), {...at, y: drop}); await q(q => q.calm?.()); await wait(settle);
}
/** The plan of the island as the DOM shows it. */
const readPlan = () => page.evaluate(() => {
  const plan = document.querySelector("[data-isles-grille-carte]"), frame = plan?.querySelector("[data-isles-grille-carte-frame]");
  if (!plan || !frame) return null;
  const box = r => ({x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)});
  const f = frame.getBoundingClientRect(), p = plan.getBoundingClientRect(), overlay = plan.parentElement;
  const archipelago = overlay?.querySelector("[data-isles-map-frame]")?.getBoundingClientRect();
  const marks = [...frame.querySelectorAll("[data-isles-grille-marque]")].map(node => { const r = node.getBoundingClientRect(), svg = node.querySelector("svg")?.getBoundingClientRect();
    return {id: node.getAttribute("data-id"), rubrique: node.getAttribute("data-isles-grille-marque"), tone: node.getAttribute("data-tone"), title: node.getAttribute("title"), numero: node.querySelector("b")?.textContent ?? null,
      cx: r.x + r.width / 2, cy: r.y + r.height / 2, w: r.width, glyph: svg ? Math.round(svg.width) : 0, color: getComputedStyle(node).color, path: node.querySelector("path")?.getAttribute("d") ?? null,
      inside: r.x >= f.x - 1 && r.y >= f.y - 1 && r.right <= f.right + 1 && r.bottom <= f.bottom + 1}; });
  const hunter = frame.querySelector("[data-isles-grille-chasseur]")?.getBoundingClientRect();
  return {island: plan.getAttribute("data-isles-grille-carte"), visible: overlay?.getAttribute("data-isles-map") === "open" && p.width > 0, plan: box(p), frame: box(f), archipelago: archipelago ? box(archipelago) : null,
    overlaps: !!archipelago && p.x < archipelago.right && p.right > archipelago.x, inViewport: p.x >= 0 && p.y >= 0 && p.right <= innerWidth && p.bottom <= innerHeight,
    marks, hunter: hunter ? {cx: hunter.x + hunter.width / 2, cy: hunter.y + hunter.height / 2} : null,
    legend: [...plan.querySelectorAll("[data-isles-grille-legende] li")].map(li => ({tone: li.getAttribute("data-tone"), text: li.textContent, px: parseFloat(getComputedStyle(li).fontSize)})),
    near: [...plan.querySelectorAll("[data-isles-grille-proches] li")].map(li => ({tone: li.getAttribute("data-tone"), text: li.textContent, clipped: li.scrollWidth > li.clientWidth + 1})),
    clippedBottom: plan.scrollHeight > plan.clientHeight + 1};
});
const minGap = marks => { let best = Infinity; for (let i = 0; i < marks.length; i++) for (let j = 0; j < i; j++) best = Math.min(best, Math.hypot(marks[i].cx - marks[j].cx, marks[i].cy - marks[j].cy)); return best === Infinity ? null : round(best); };
const planShot = async (rec, name) => { const node = page.locator("[data-isles-grille-carte]"); if (await node.count()) { await node.screenshot({path: resolve(out, name + ".png")}); rec.shots.push(name + ".png"); } };

/** (1) The plan of the island in the map. */
async function carte(points) {
  const rec = report.scenes.carte = {shots: [], checks: {}, hooks: ["setHour", "travel", "place", "calm", "grille (lecture)"]};
  await q(q => q.setHour(11));
  const island = "halcyon-cay", of = points.filter(p => p.island === island && p.joue && !p.procedural);
  const written = of.filter(p => p.rubrique === "extraction" || (p.rubrique === "perchoirs" && p.precis));
  const exit = points.find(p => p.id === "hc-bateau");
  await carry({x: exit.x + 6, z: exit.z + 6});
  rec.ligne = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
  await press("m"); await wait(2500);
  const first = rec.halcyon = await readPlan();
  rec.attendu = written.map(p => p.id);
  if (first) {
    const ids = first.marks.map(m => m.id);
    rec.checks.planOuvert = first.visible && first.island === island;
    rec.checks.marquesEcrites = written.length > 0 && written.every(p => ids.includes(p.id));
    rec.checks.riendAutreSansLecture = first.marks.every(m => written.some(p => p.id === m.id) || ["alarmes", "traversees"].includes(m.rubrique));
    rec.checks.glypheParRubrique = first.marks.every(m => m.path === MAP.rubriques[m.rubrique].glyphe && m.tone === MAP.rubriques[m.rubrique].ton) && new Set(first.marks.map(m => m.rubrique)).size === new Set(first.marks.map(m => m.color)).size;
    rec.checks.glyphesLisibles = first.marks.every(m => m.glyph >= 12 && m.w >= 16);
    rec.checks.dansLeCadre = first.marks.length > 0 && first.marks.every(m => m.inside);
    rec.ecartMinPx = minGap(first.marks);
    rec.checks.aucunRecouvrement = rec.ecartMinPx === null || rec.ecartMinPx >= 16;
    rec.checks.legende = first.legend.length > 0 && first.legend.every(line => Object.values(MAP.rubriques).some(kind => line.text.startsWith(kind.pluriel)) && line.px >= 11);
    rec.checks.prochesNommees = first.near.length === Math.min(MAP.proches.max, first.marks.length) && first.near.every(line => / · \d+(,\d)? (m|km)/.test(line.text) && !line.clipped)
      && first.near.every((line, i) => first.marks.some(m => m.numero === String(i + 1)));
    rec.checks.horsDeLaCarteDeLArchipel = !first.overlaps && first.inViewport && !first.clippedBottom;
    rec.checks.chasseurAuPlan = !!first.hunter;
  } else rec.checks.planOuvert = false;
  await shot(rec, "1-carte-halcyon"); await planShot(rec, "1-carte-halcyon-plan");
  await press("m"); await wait(500);
  // An alarm: unknown until the worn Bio-mask announces it (within `avertirMetres`), then kept on the plan.
  const alarm = of.find(p => p.rubrique === "alarmes" && p.id === "hc-chenil") ?? of.find(p => p.rubrique === "alarmes" && !p.nuitSeulement);
  if (alarm) {
    rec.alarme = {id: alarm.id, avant: !!first?.marks.some(m => m.id === alarm.id)};
    await carry({x: alarm.x + PLAY.alarme.rayonMetres + 25, z: alarm.z});
    rec.alarme.ici = await q(q => q.grille().here.alarme);
    rec.alarme.ligne = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
    rec.alarme.masquePorte = !!rec.alarme.ligne?.startsWith("Bio-mask");
    await press("m"); await wait(2500);
    const second = rec.alarme.plan = await readPlan();
    rec.alarme.apres = !!second?.marks.some(m => m.id === alarm.id && m.rubrique === "alarmes");
    rec.checks.alarmeInconnueAvantLecture = rec.alarme.avant === false;
    rec.checks.alarmeAuPlanSelonLeMasque = !!rec.alarme.ici && rec.alarme.apres === rec.alarme.masquePorte;
    rec.checks.aucunRecouvrementAvecAlarme = !second || (minGap(second.marks) ?? 99) >= 16;
    await shot(rec, "1-carte-halcyon-alarme"); await planShot(rec, "1-carte-halcyon-alarme-plan");
    await press("m"); await wait(500);
    // Back at the exit, far from the alarm: it stays known (`connaissance.memoire`).
    await carry({x: exit.x + 6, z: exit.z + 6});
    await press("m"); await wait(2000);
    const third = await readPlan();
    rec.alarme.gardee = !!third?.marks.some(m => m.id === alarm.id);
    rec.checks.alarmeGardeeEnMemoire = rec.alarme.gardee === (rec.alarme.apres && MAP.connaissance.memoire);
    await press("m"); await wait(500);
  }
  // Another island: its own plan.
  const verdant = points.find(p => p.island === "verdant" && p.rubrique === "extraction" && p.joue && !p.procedural) ?? points.find(p => p.island === "verdant");
  if (verdant) {
    await carry({x: verdant.x + 6, z: verdant.z + 6});
    await press("m"); await wait(2500);
    const other = rec.verdant = await readPlan();
    const own = new Set(points.filter(p => p.island === "verdant").map(p => p.id));
    rec.checks.planDeLIleSeulement = other?.island === "verdant" && other.marks.every(m => own.has(m.id));
    rec.checks.verdantSansRecouvrement = !other || (minGap(other.marks) ?? 99) >= 16;
    await shot(rec, "1-carte-verdant"); await planShot(rec, "1-carte-verdant-plan");
    await press("m"); await wait(400);
  }
  close(rec);
}

/** (2) I-MP-08: the fight of Hale on the glacier of Frost Isle, played with the keys of the game. */
async function hale() {
  const rec = report.scenes.hale = {shots: [], checks: {}, hooks: ["profilePatch (missions faites sauf I-MP-08, honneur)", "setHour", "place (déplacements, distance tenue à Hale)", "actor().facing (visée)", "calm (soin sous 35 % de vie et relève après une chute, comptés)", "gameOver (lecture)", "heat (lecture)", "boss (lecture)", "living (lecture)", "missionState (lecture)"],
    spec: {health: BOSSES.bosses.hale.health, parts: BOSSES.bosses.hale.parts.map(p => ({id: p.id, health: p.health})), phases: BOSSES.bosses.hale.phases.map(p => ({id: p.id, until: p.until, damageTaken: p.damageTaken, holdHealth: p.holdHealth}))}};
  const others = new Set();
  for (const file of ["islesMissionsV1.json", "islesMissionsIlesV1.json"]) for (const m of JSON.stringify(await data(file)).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);
  const done = Object.fromEntries([...others].filter(id => !["I-MP-08", "I-SG-01"].includes(id)).map(id => [id, "done"]));
  rec.setup = {missionsDone: Object.keys(done).length};
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.setHour(12); }, done);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  const goTo = async (x, z) => { await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await wait(1800); };
  const site = id => q((q, z) => { const s = q.archipelago().sites.find(x => x.id === z); return s ? {x: s.x, z: s.z} : null; }, id);
  const logAll = [], seeLog = async () => { for (const line of (await q(q => q.living()?.log ?? [])) ?? []) if (!logAll.includes(line)) logAll.push(line); };
  const station = await site("13.2"), glacier = await site("13.3");
  if (!station || !glacier) { rec.blocked = "zones 13.2/13.3 introuvables"; rec.checks.declenche = false; close(rec); return; }
  await q((q, p) => q.travel(p.x, p.z), station); await wait(3000);
  await goTo(station.x + 4, station.z + 4); await wait(2500); await seeLog();
  rec.steps = [{at: "station", mission: await q(q => q.missionState?.() ?? null)}];
  // The radio room: G at the point of the step (`missionPoint`). G is contextual: what it did instead is kept (`essaisG`).
  rec.essaisG = [];
  for (let i = 0; i < 10; i++) {
    const point = (await q(q => q.missionPoint?.() ?? null)) ?? station, offset = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]][i % 5];
    await goTo(point.x + offset[0], point.z + offset[1]); await q(q => q.calm());
    const before = logAll.length; await press("g"); await wait(1200); await seeLog();
    const state = await q(q => ({step: q.missionState?.()?.step ?? 0, riding: !!q.living()?.riding}));
    rec.essaisG.push({essai: i + 1, decalage: offset, pas: state.step, agrippe: state.riding, journal: logAll.slice(before)});
    if (state.riding) { await press("g"); await wait(800); }
    if (state.step >= 2) break;
  }
  rec.steps.push({at: "salle radio (G)", mission: await q(q => q.missionState?.() ?? null)});
  rec.checks.pasDeMissionJoues = rec.steps[1].mission?.id === "I-MP-08" && rec.steps[1].mission?.step >= 2;
  if (!rec.checks.pasDeMissionJoues) {
    // Last resort, flagged: the step of the mission is set through the live state so that the fight itself can be played.
    rec.pasForce = await q(q => { const l = q.living(); if (l?.mission?.id === "I-MP-08") { l.mission.step = 2; return true; } return false; });
    rec.hooks.push("living().mission.step = 2 (pas forcé : la salle radio n’a pas pu être lue avec G)");
  }
  rec.avantGlacier = await q(q => q.boss());
  await goTo(glacier.x + 150, glacier.z); await wait(2500); await seeLog();
  let boss = await q(q => q.boss());
  rec.trigger = {a150m: boss ? {status: boss.status, phase: boss.phase, health: boss.health, d: round(Math.hypot(boss.x - glacier.x - 150, boss.z - glacier.z))} : null};
  if (!boss) { await goTo(glacier.x + 40, glacier.z); await wait(3000); await seeLog(); boss = await q(q => q.boss()); rec.trigger.a40m = boss ? {status: boss.status, phase: boss.phase} : null; }
  rec.checks.declenche = !!boss && boss.boss === "hale";
  if (!boss) { rec.blocked = "Hale ne se montre pas au glacier"; rec.log = logAll; await shot(rec, "2-hale-absent"); close(rec); return; }
  await shot(rec, "2-hale-apparition");
  const maxHealth = await q(q => q.firstPerson().maxHealth);
  const fight = rec.fight = {maxHealth, blows: 0, fired: 0, heals: 0, deaths: 0, reprises: [], froid: {lectures: 0, gele: 0}, damageTaken: 0, hits: [], phases: [], trace: [], partTrace: []};
  let last = {hp: boss.health, part: boss.parts?.shoulderGun ?? null, phase: boss.phase, me: await q(q => q.living()?.health ?? 0)}, shotAt = {};
  const started = Date.now(), t = () => round((Date.now() - started) / 1000);
  fight.phases.push({t: 0, phase: boss.phase, hp: round(boss.health), parts: boss.parts});
  // Phase 1: the ranged weapon (F) from 12 m for the first shots, the blade (E) at contact after; each on the shoulder gun.
  const plasmaShots = Number(process.env.QA_HALE_PLASMA ?? 24);
  while (Date.now() - started < 330000) {
    boss = await q(q => q.boss());
    if (!boss || boss.status !== "fighting") break;
    const me = await q(q => ({x: q.actor().x, z: q.actor().z, hp: q.living()?.health ?? 0, dead: !!q.gameOver?.(), heat: q.heat?.() ?? null}));
    fight.froid.lectures++; if (me.heat && Object.values(me.heat).some(v => typeof v === "number" && v <= 0)) fight.froid.gele++; fight.froid.derniere = me.heat;
    // A fight that starts again (the hunter fell: the mode sets a fresh Hale): his life or his shoulder gun is whole again.
    if (boss.health > last.hp + 1 || (boss.parts?.shoulderGun ?? 0) > (last.part ?? 0) + 1) fight.reprises.push({t: t(), hp: round(boss.health), piece: boss.parts?.shoulderGun ?? null, avant: {hp: round(last.hp), piece: last.part}});
    if (me.hp < last.me) fight.damageTaken = round(fight.damageTaken + last.me - me.hp);
    // A fall: counted once when the game-over view opens (it may stay open while `calm` raises the hunter: the fight goes on).
    if (me.dead && !fight.aTerre) { fight.deaths++; fight.trace.push({t: t(), chute: true, hp: round(boss.health), tirs: fight.fired, coups: fight.blows}); await q(q => q.calm()); await wait(600); }
    fight.aTerre = me.dead;
    const part = boss.parts?.shoulderGun ?? null, gunUp = part !== null && part > 0, ranged = gunUp && fight.fired < plasmaShots;
    if (boss.health < last.hp - 0.01 || (part !== null && last.part !== null && part < last.part - 0.01))
      fight.hits.push({t: t(), arme: fight.lastKey, phase: boss.phase, corps: round(last.hp - boss.health), piece: part !== null && last.part !== null ? round(last.part - part) : 0, hp: round(boss.health), pieceReste: part === null ? null : round(part)});
    if (boss.phase !== last.phase) { fight.phases.push({t: t(), phase: boss.phase, hp: round(boss.health), parts: boss.parts, coups: fight.blows, tirs: fight.fired}); if (!shotAt[boss.phase]) { shotAt[boss.phase] = true; await shot(rec, "2-hale-phase-" + boss.phase); } }
    last = {hp: boss.health, part, phase: boss.phase, me: me.hp};
    const want = ranged ? 12 : 1.1, d = Math.hypot(boss.x - me.x, boss.z - me.z);
    if (Math.abs(d - want) > (ranged ? 4 : .5)) await q((q, p) => q.place(p.x - p.want, p.z, p.y), {x: boss.x, z: boss.z, y: boss.y, want});
    await q((q, p) => { const a = q.actor(); a.facing = Math.atan2(p.x - a.x, p.z - a.z); }, boss);
    if (ranged) { await press("f", 450); fight.fired++; fight.lastKey = "F"; } else { await press("e", 90); fight.blows++; fight.lastKey = "E"; }
    await wait(200); await seeLog();
    if (me.hp < maxHealth * .35) { await q(q => q.calm()); fight.heals++; last.me = maxHealth; }
    if (fight.blows + fight.fired === 12) await shot(rec, "2-hale-combat");
    if ((fight.blows + fight.fired) % 10 === 0) fight.trace.push({t: t(), hp: round(boss.health), phase: boss.phase, piece: part === null ? null : round(part), moi: round(me.hp), d: round(d), coups: fight.blows, tirs: fight.fired});
  }
  fight.seconds = t(); fight.trace = fight.trace.slice(-40); fight.hitCount = fight.hits.length;
  fight.parArme = {F: {touches: fight.hits.filter(h => h.arme === "F").length, tirs: fight.fired}, E: {touches: fight.hits.filter(h => h.arme === "E").length, coups: fight.blows}};
  fight.hits = [...fight.hits.slice(0, 12), ...fight.hits.slice(-12)];
  rec.end = boss ? {status: boss.status, phase: boss.phase, health: round(boss.health), parts: boss.parts, defeated: boss.defeated} : null;
  const seenPhases = new Set([...fight.phases.map(seen => seen.phase), boss?.phase]);
  rec.checks.troisPhases = BOSSES.bosses.hale.phases.every((p, i) => seenPhases.has(i));
  rec.checks.tirsTouchent = fight.parArme.F.touches > 0;
  rec.checks.sansReprise = fight.reprises.length === 0 && fight.deaths === 0;
  fight.reprisesNombre = fight.reprises.length; fight.reprises = fight.reprises.slice(0, 12);
  rec.checks.armeDEpauleDetruite = !!boss && (boss.parts?.shoulderGun ?? 1) <= 0;
  rec.checks.haleATerre = boss?.status === "awaitingChoice";
  await seeLog(); await shot(rec, "2-hale-a-terre");
  if (boss?.status === "awaitingChoice") {
    // The old man is unarmed: no blow. ARGOS is called with G (a key of the game).
    await press("g"); await wait(2500); await seeLog();
    const after = await q(q => q.boss());
    rec.choice = {key: "G", choice: after?.choice ?? null, status: after?.status ?? null};
    rec.choice.journal = logAll.filter(line => /ARGOS|trois fins|Mission accomplie/.test(line)).slice(-4);
    rec.checks.choixFait = rec.choice.choice === "argos" || logAll.some(line => line.includes("Les trois fins — ARGOS"));
    await shot(rec, "2-hale-choix");
  }
  rec.mission = await q(q => ({state: q.missionState?.() ?? null, profile: q.profile().missions["I-MP-08"] ?? null}));
  rec.log = logAll;
  close(rec);
}

/** (3) The trophies of the training hunter, each reading classified with the clock of the rule. */
async function entrainement() {
  const rec = report.scenes.entrainement = {shots: [], checks: {}, hooks: ["training (lecture, dont hurtAt)"], levels: {}, calm: TRAIN.trophyCalmSeconds, periodMs: 350};
  for (const level of (process.env.QA_LEVELS ?? "chasseur").split(",")) {
    const run = rec.levels[level] = {lectures: 0, tropheeLectures: 0, tropheeSousLeFeu: 0, regleSavait: 0, memePas: 0, retardDeLecture: 0, signalees: [], intents: {}};
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.locator(`[data-isles-start-training=${level}]`).click({timeout: 60000});
    await page.waitForFunction(() => window.__islesV1?.training?.(), null, {timeout: 120000});
    await wait(1500);
    const read = () => q(q => { const t = q.training(); return t && {time: t.time, health: t.health, intent: t.intent, hurtAt: t.hurtAt ?? null, outcome: t.outcome, coups: t.coups, tirs: t.tirs}; });
    let prev = await read(), health = prev.health, hurtAt = -Infinity, wall = Date.now(), captured = false, last = prev;
    rec.checks[level + ":vueExposeLHorlogeDeLaRegle"] = "hurtAt" in prev;
    while (Date.now() - wall < Number(process.env.QA_TRAIN_SECONDS ?? 400) * 1000) {
      const now = await read();
      if (!now) break;
      last = now; run.lectures++; run.intents[now.intent] ??= round(now.time);
      // The reading of lot AK, unchanged: a hit is dated at the reading that sees the life lower.
      const dropped = now.health < health;
      if (dropped) hurtAt = now.time; health = now.health;
      if (now.intent === "trophée") {
        run.tropheeLectures++;
        if (!captured) { captured = true; await shot(rec, "3-entrainement-" + level + "-trophee"); }
        if (now.time - hurtAt < TRAIN.trophyCalmSeconds) {
          run.tropheeSousLeFeu++;
          const rule = now.hurtAt ?? -Infinity, kind = now.time - rule < TRAIN.trophyCalmSeconds ? "regleSavait" : dropped ? "memePas" : "retardDeLecture";
          run[kind]++;
          run.signalees.push({genre: kind, temps: round(now.time * 100) / 100, coupDateParLaRecette: round(hurtAt * 100) / 100, coupVuParLaRegle: now.hurtAt === null ? null : round(now.hurtAt * 100) / 100, vieBaisseeACetteLecture: dropped,
            lecturePrecedente: {temps: round(prev.time * 100) / 100, intent: prev.intent, vie: round(prev.health)}, vie: round(now.health)});
        }
      }
      if (run.signalees.length && run.signalees[run.signalees.length - 1].suivante === undefined && run.signalees[run.signalees.length - 1].temps !== round(now.time * 100) / 100)
        run.signalees[run.signalees.length - 1].suivante = {temps: round(now.time * 100) / 100, intent: now.intent, coupVuParLaRegle: now.hurtAt === null ? null : round(now.hurtAt * 100) / 100};
      prev = now;
      if (now.outcome) break;
      await wait(350);
    }
    run.last = last; run.wallSeconds = Math.round((Date.now() - wall) / 1000);
    rec.checks[level + ":aucunTropheeSousLeFeu"] = run.tropheeSousLeFeu === 0;
    rec.checks[level + ":aucunTropheeQueLaRegleSavaitSousLeFeu"] = run.regleSavait === 0;
    rec.checks[level + ":partieJouee"] = run.lectures > 20 && Object.keys(run.intents).length >= 2;
  }
  close(rec);
}

try {
  browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH ?? "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", e => report.errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) report.errors.push(m.text().slice(0, 200)); });
  for (const [id, scene] of [["carte", carte], ["hale", hale]].filter(([id]) => want(id))) {
    // A fresh world per scene.
    try { const points = await openWorld(); await scene(points); }
    catch (err) { (report.scenes[id] ??= {}).error = String(err?.stack ?? err).slice(0, 600); console.log(id, report.scenes[id].error); }
    if (report.scenes[id]) report.scenes[id].ranAt = new Date().toISOString();
  }
  if (want("entrainement")) { try { await entrainement(); } catch (err) { (report.scenes.entrainement ??= {}).error = String(err?.stack ?? err).slice(0, 600); console.log("entrainement", report.scenes.entrainement.error); }
    report.scenes.entrainement.ranAt = new Date().toISOString(); }
} catch (err) { report.errors.push(String(err?.message ?? err).slice(0, 300)); }
finally {
  report.endedAt = new Date().toISOString();
  if (only) await writeFile(resolve(out, `verification-${[...only].join("_")}.json`), JSON.stringify(report, null, 2));
  // verification.json: the last record of each scene, whichever run played it.
  let merged = {story: report.story, viewport: report.viewport, note: report.note + " Chaque scène porte la date de son propre passage (`ranAt`) : ce fichier réunit le dernier passage de chacune.", scenes: {}, errors: {}};
  try { const kept = JSON.parse(await readFile(resolve(out, "verification.json"), "utf8")); merged.scenes = kept.scenes ?? {}; merged.errors = kept.errors && !Array.isArray(kept.errors) ? kept.errors : {}; } catch {}
  for (const [id, scene] of Object.entries(report.scenes)) { merged.scenes[id] = scene; merged.errors[id] = report.errors; }
  merged.ok = Object.fromEntries(Object.entries(merged.scenes).map(([id, scene]) => [id, !!scene.ok]));
  await writeFile(resolve(out, "verification.json"), JSON.stringify(merged, null, 2));
  await browser?.close(); server.close();
}
