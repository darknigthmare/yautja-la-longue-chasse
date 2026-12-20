#!/usr/bin/env node
/**
 * Story ISLES-LOT-AP — browser recipe. Doc: docs/campagne/ISLES_LOT_AP_LAME_PLAN_ILOTS_20261220.md.
 * Base: scripts/qa-isles-lot-ao-20261220.mjs.
 *
 * Scenes:
 *   ilot    key M on an islet (Îlot du Navigateur): the hunt plan of the islet with its perches, read in the DOM.
 *   hale    the fight of Hale (I-MP-08): the throw of the spear with F (one spear), the blade with the spear on the ground
 *           (wrist blades) and picked up again (spear), the shot of the second weapon, the damage received by source, and
 *           the prompt « G : commencer l’épreuve » read on screen during the fight.
 *
 * Played with keys of the game: M (map), G (register), F (shot/throw), U (other weapon), K (aim), E (blade). Assisted by
 * hooks (`hooks` of the report): missions marked done, places of the hunter, his facing, his healing, every reading.
 *
 * QA_AVANT=1 builds the bundle with the corrections of the lot undone (nothing is written to disk): the islets are no
 * lands of the plan, the prompt of the trial is written during the fight. Report: `verification-avant.json`, shots `avant-`.
 * Lot AN (the perches of the islets in the grid) is not in this branch when the lot is written: when the tree lacks it, its
 * five source files are read from git (commit of `LOT_AN`) at build time, nothing is written to disk (`report.lotAN`).
 *
 * Usage: [QA_AVANT=1] [QA_SCENES=ilot,hale] node scripts/qa-isles-lot-ap-20261220.mjs
 */
import {createServer} from "node:http";
import {readFile, writeFile, stat, mkdir} from "node:fs/promises";
import {dirname, resolve, extname} from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
const root = resolve(dirname(fileURLToPath(import.meta.url)), ".."), req = createRequire(root + "/package.json");
const {build} = req("esbuild"); const {chromium} = req("playwright-core");
const AVANT = process.env.QA_AVANT === "1", prefix = AVANT ? "avant-" : "";
const out = resolve(root, "production/qa/evidence/isles-lot-ap-20261220");
await mkdir(out, {recursive: true});
const data = async file => JSON.parse(await readFile(resolve(root, "app/game/data", file), "utf8"));
const SCENES = (process.env.QA_SCENES ?? "ilot,hale").split(",");
/** Lot AN, when the tree lacks it: its source files as its commit wrote them (they are untouched by lots AO and AP). */
const LOT_AN = "b9b72b0a9b923d2c56ae147781345f12c3a15d5a";
const AN_FILES = ["app/game/data/islesBibleWorldV1.json", "app/game/data/islesLevelDesignPlayV1.json", "app/game/isles/islesArchipelagoGenV1.ts", "app/game/isles/islesBibleWorldZonesV1.ts", "app/game/isles/islesLevelDesignPlayV1.ts"];
const anInTree = (await readFile(resolve(root, "app/game/isles/islesLevelDesignPlayV1.ts"), "utf8")).includes("islesLevelDesignPlayLandsV1");
const overlaid = [], undone = [];
const plugin = {name: "lot-ap", setup(b) {
  if (!anInTree) for (const file of AN_FILES) b.onLoad({filter: new RegExp(file.replace(/[/.]/g, "\\$&") + "$")}, () => {
    overlaid.push(file); return {contents: execFileSync("git", ["-C", root, "show", LOT_AN + ":" + file], {maxBuffer: 1 << 28}).toString("utf8"), loader: file.endsWith(".json") ? "json" : "ts"}; });
  if (AVANT) {
    b.onLoad({filter: /islesLevelDesignPlayHostV1\.ts$/}, async args => { const text = await readFile(args.path, "utf8"), needle = "const islandOfZone = islesLevelDesignPlayLandOfZoneV1(inputs, points);";
      if (!text.includes(needle)) throw new Error("QA_AVANT : correction introuvable dans islesLevelDesignPlayHostV1.ts"); undone.push("îlots hors du plan");
      return {contents: text.replace(needle, "const islandOfZone = islesLevelDesignPlayLandOfZoneV1(inputs, []);"), loader: "ts"}; });
    b.onLoad({filter: /islesBibleSuiteHostV1\.ts$/}, async args => { const text = await readFile(args.path, "utf8"), needle = "if (input.trialOffered === false) continue;";
      if (!text.includes(needle)) throw new Error("QA_AVANT : correction introuvable dans islesBibleSuiteHostV1.ts"); undone.push("invite d’épreuve écrite pendant le combat");
      return {contents: text.replace(needle, ""), loader: "ts"}; });
  }
}};
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"], plugins: [plugin],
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


const report = {story: "ISLES-LOT-AP", mode: AVANT ? "avant (corrections défaites : " + undone.join(", ") + ")" : "après (sources de la branche)", startedAt: new Date().toISOString(), viewport: "960x540@1",
  lotAN: anInTree ? "dans l’arbre" : "absent de l’arbre : " + [...new Set(overlaid)].length + " fichiers lus dans git (" + LOT_AN.slice(0, 10) + ") à la construction, rien écrit sur disque", scenes: SCENES, shots: [], checks: {}, errors: [],
  hooks: ["profilePatch (missions faites sauf I-MP-08, honneur)", "setHour", "forceWeather", "travel/place (déplacements, distance tenue à Hale, pose sur la lance tombée)", "actor().facing (visée)",
    "calm (soin sous 60 % de vie ; comptés)", "living().mission.step (pas forcé si le registre n’est pas lu)", "lectures : boss, damageBy, equipment, grille, living, missionState, missionPoint, profile, firstPerson, archipelago, mapTileAt"],
  keys: ["M (carte)", "G (registre)", "F (lancer, tir)", "U (autre arme)", "K maintenu (visée)", "E (lame)"],
  note: "SwiftShader (rendu logiciel) : aucune mesure de performance. Placement et survie assistés : ce n’est pas un combat joué à la main."};
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const press = async (key, hold = 160) => { await page.keyboard.down(key); await wait(hold); await page.keyboard.up(key); await wait(140); };
const shot = async name => { const file = prefix + name + ".jpg"; await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 66}); report.shots.push(file); };
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
const round = value => Math.round(value * 10) / 10;
const finish = async code => {
  report.finishedAt = new Date().toISOString();
  const values = Object.values(report.checks);
  report.passed = values.filter(Boolean).length; report.failed = values.length - report.passed;
  report.ok = values.length > 0 && report.failed === 0 && report.errors.length === 0;
  await writeFile(resolve(out, AVANT ? "verification-avant.json" : "verification.json"), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({mode: report.mode, lotAN: report.lotAN, ok: report.ok, passed: report.passed, failed: report.failed, checks: report.checks, blocked: report.blocked ?? null, errors: report.errors}));
  await browser?.close(); server.close(); process.exit(code || (report.ok ? 0 : 1));
};
/** Installed in the page: every 16 ms, what changed (blows received by Hale with the weapon that gave them, health lost by the
 * hunter, the prompt of the trial read on screen while Hale fights). */
const sampler = () => {
  const s = window.__ap = {key: null, lost: 0, hits: [], hint: 0, hintFighting: 0, samples: 0, fighting: 0, last: null};
  setInterval(() => {
    const api = window.__islesV1, living = api?.living?.(); if (!living) return;
    const boss = api.boss?.(), eq = api.equipment?.();
    const now = {hp: living.health, boss: boss ? boss.health : null, part: boss?.parts?.shoulderGun ?? null, status: boss?.status ?? "absent"};
    const last = s.last; s.last = now; s.samples++;
    const hint = document.body.innerText.includes("commencer l’épreuve");
    if (hint) s.hint++;
    if (now.status === "fighting") { s.fighting++; if (hint) s.hintFighting++; }
    if (!last) return;
    if (now.hp < last.hp) s.lost += last.hp - now.hp;
    if (boss && last.boss !== null && last.status === "fighting" && ((now.boss < last.boss - 0.01) || (now.part !== null && last.part !== null && now.part < last.part - 0.01)))
      s.hits.push({key: s.key, phase: boss.phase, corps: Math.round((last.boss - now.boss) * 10) / 10, piece: now.part !== null && last.part !== null ? Math.round((last.part - now.part) * 10) / 10 : 0,
        lame: eq?.melee?.profile?.weaponId ?? null, coup: eq?.melee?.actionKind ?? null, combo: eq?.melee?.comboIndex ?? null, lances: eq?.ammo?.combistick ?? null});
  }, 16);
};
const ap = () => page.evaluate(() => { const s = window.__ap; return s ? {lost: s.lost, hits: s.hits.length, hint: s.hint, hintFighting: s.hintFighting, samples: s.samples, fighting: s.fighting} : null; });
const state = () => q(q => { const b = q.boss(), a = q.actor(), l = q.living(), e = q.equipment(), f = q.firstPerson();
  return {boss: b ? {status: b.status, phase: b.phase, health: b.health, parts: b.parts, x: b.x, y: b.y, z: b.z} : null, mission: q.missionState?.() ?? null, hp: l?.health ?? 0, riding: !!l?.riding, x: a.x, y: a.y, z: a.z,
    arme: f.hands.weaponId, choisie: e.selected, lances: e.ammo.combistick ?? null, message: e.message, energie: Math.round(e.energy), endurance: Math.round(e.stamina),
    projectiles: e.projectiles.map(p => ({arme: p.weapon, auSol: p.dropped, x: p.x, y: p.y, z: p.z})), multiplicateurLame: e.armor.meleeDamageMultiplier,
    degatsLance: e.weapons.combistick.damage, degatsLames: e.weapons.wristblades.damage}; });
/** The hunt plan as the DOM shows it. */
const readPlan = () => page.evaluate(() => {
  const plan = document.querySelector("[data-isles-grille-carte]"), frame = plan?.querySelector("[data-isles-grille-carte-frame]");
  if (!plan || !frame) return null;
  const f = frame.getBoundingClientRect(), p = plan.getBoundingClientRect();
  return {island: plan.getAttribute("data-isles-grille-carte"), visible: plan.parentElement?.getAttribute("data-isles-map") === "open" && p.width > 0, inViewport: p.x >= 0 && p.y >= 0 && p.right <= innerWidth && p.bottom <= innerHeight,
    marks: [...frame.querySelectorAll("[data-isles-grille-marque]")].map(node => { const r = node.getBoundingClientRect();
      return {id: node.getAttribute("data-id"), rubrique: node.getAttribute("data-isles-grille-marque"), title: node.getAttribute("title"), numero: node.querySelector("b")?.textContent ?? null,
        inside: r.x >= f.x - 1 && r.y >= f.y - 1 && r.right <= f.right + 1 && r.bottom <= f.bottom + 1, w: Math.round(r.width)}; }),
    hunter: !!frame.querySelector("[data-isles-grille-chasseur]"),
    legend: [...plan.querySelectorAll("[data-isles-grille-legende] li")].map(li => li.textContent),
    near: [...plan.querySelectorAll("[data-isles-grille-proches] li")].map(li => li.textContent)};
});

try {
  browser = await chromium.launch({executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}});
  page.on("pageerror", error => report.errors.push(String(error).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(2500);
  await q(q => q.forceWeather("clair"));
  report.hooksPresent = await q(q => ({equipment: typeof q.equipment, damageBy: typeof q.damageBy, grille: typeof q.grille}));
  const others = new Set();
  for (const file of ["islesMissionsV1.json", "islesMissionsIlesV1.json"]) for (const m of JSON.stringify(await data(file)).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);
  const done = Object.fromEntries([...others].filter(id => !["I-MP-08", "I-SG-01"].includes(id)).map(id => [id, "done"]));
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.setHour(12); }, done);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  const goTo = async (x, z, settle = 1800) => { await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await wait(settle); };
  const site = id => q((q, z) => { const s = q.archipelago().sites.find(x => x.id === z); return s ? {x: s.x, z: s.z} : null; }, id);
  const logAll = [], seeLog = async () => { for (const line of (await q(q => q.living()?.log ?? [])) ?? []) if (!logAll.includes(line)) logAll.push(line); };

  // ---- (2) The hunt plan on an islet: the Îlot du Navigateur (zone NV.1).
  if (SCENES.includes("ilot")) {
    const rec = report.ilot = {zone: "NV.1", terre: "navigator"};
    const at = await site(rec.zone);
    if (!at) { report.blocked = "zone NV.1 introuvable"; await finish(1); }
    await q((q, p) => q.travel(p.x, p.z), at); await wait(3000);
    await goTo(at.x + 3, at.z + 3, 2500); await q(q => q.calm());
    const grid = await q(q => q.grille().points.filter(p => p.island === "navigator").map(p => ({id: p.id, rubrique: p.rubrique, label: p.label, joue: p.joue, precis: !!p.precis, procedural: !!p.procedural, x: p.x, z: p.z})));
    rec.pointsDeLaGrille = grid;
    rec.attendus = (grid ?? []).filter(p => p.joue && !p.procedural && (p.rubrique === "extraction" || (p.rubrique === "perchoirs" && p.precis))).map(p => p.id);
    rec.perchoirsAttendus = (grid ?? []).filter(p => p.joue && !p.procedural && p.rubrique === "perchoirs" && p.precis).map(p => p.id);
    rec.chasseur = await q(q => { const a = q.actor(); return {x: Math.round(a.x), z: Math.round(a.z), swimming: !!a.swimming, grounded: !!a.grounded}; });
    rec.ligne = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
    await press("m"); await wait(2500);
    const plan = rec.plan = await readPlan();
    await shot("1-plan-ilot-navigateur");
    const node = page.locator("[data-isles-grille-carte]");
    if (await node.count()) { await node.screenshot({path: resolve(out, prefix + "1-plan-ilot-navigateur-plan.png")}); report.shots.push(prefix + "1-plan-ilot-navigateur-plan.png"); }
    await press("m"); await wait(500);
    report.checks.ilotPerchoirDansLaGrille = rec.perchoirsAttendus.length > 0;
    if (AVANT) report.checks.defautPlanReproduit = plan === null;
    else {
      report.checks.planDessineSurLIlot = !!plan && plan.visible && plan.island === "navigator" && plan.inViewport && plan.hunter;
      report.checks.perchoirsDeLIlotSurLePlan = !!plan && rec.perchoirsAttendus.length > 0 && rec.perchoirsAttendus.every(id => plan.marks.some(m => m.id === id && m.rubrique === "perchoirs" && m.inside && m.w > 0));
      report.checks.marquesDeLIlotSeulement = !!plan && plan.marks.length === rec.attendus.length && plan.marks.every(m => rec.attendus.includes(m.id));
      report.checks.perchoirNomme = !!plan && plan.near.some(text => /Perchoir/i.test(text)) && plan.legend.length > 0;
    }
  }

  // ---- (1) and (3) The fight of Hale.
  if (SCENES.includes("hale")) {
    const station = await site("13.2"), glacier = await site("13.3");
    if (!station || !glacier) { report.blocked = "zones 13.2/13.3 introuvables"; await finish(1); }
    await q((q, p) => q.travel(p.x, p.z), station); await wait(3000);
    await goTo(station.x + 4, station.z + 4); await wait(2500); await seeLog();
    await page.evaluate(sampler);
    // The radio room: G at the point of the step (lot AO: the first G reads the register).
    const point = (await q(q => q.missionPoint?.() ?? null)) ?? station;
    await goTo(point.x, point.z); await q(q => q.calm()); await press("g"); await wait(1200); await seeLog();
    report.registreLuAuPremierG = ((await state()).mission?.step ?? 0) >= 2;
    if (!report.registreLuAuPremierG) report.pasForce = await q(q => { const l = q.living(); if (l?.mission?.id === "I-MP-08") { l.mission.step = 2; return true; } return false; });
    await goTo(glacier.x + 150, glacier.z); await wait(2500); await seeLog();
    let s = await state();
    if (!s.boss) { await goTo(glacier.x + 40, glacier.z); await wait(3000); s = await state(); }
    report.checks.declenche = !!s.boss;
    if (!s.boss) { report.blocked = "Hale ne se montre pas"; report.log = logAll; await finish(1); }
    const maxHealth = await q(q => q.firstPerson().maxHealth);
    const startAp = await ap(), ledger0 = await q(q => q.damageBy().ledger);
    const readMelee = () => page.locator('[data-isles-action="KeyE"]').evaluate(button => {
      const row = document.querySelector('[data-isles-weapon] [data-isles-melee]');
      return {label: button.title, alternate: row?.getAttribute('data-isles-melee') ?? null, text: row?.textContent ?? ''};
    });
    const inHand = await readMelee();
    const fight = report.fight = {maxHealth, soins: 0, depart: {arme: s.arme, lances: s.lances, multiplicateurLame: s.multiplicateurLame, degatsLance: s.degatsLance, degatsLames: s.degatsLames}};
    const started = Date.now();
    /** Holds the hunter `want` metres from Hale, on the side away from `avoid` (the spear on the ground) when given, facing him. */
    const hold = async (want, tol, avoid = null) => { const now = await state(); if (!now.boss) return now; const d = Math.hypot(now.boss.x - now.x, now.boss.z - now.z);
      let ux = -1, uz = 0; if (avoid) { const l = Math.hypot(now.boss.x - avoid.x, now.boss.z - avoid.z); if (l > 0.5) { ux = (now.boss.x - avoid.x) / l; uz = (now.boss.z - avoid.z) / l; } }
      const side = avoid ? Math.hypot(now.x - avoid.x, now.z - avoid.z) < 3 : false;
      if (Math.abs(d - want) > tol || side) { const x = now.boss.x + ux * want, z = now.boss.z + uz * want; await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); }
      await q((q, p) => { const a = q.actor(); a.facing = Math.atan2(p.x - a.x, p.z - a.z); }, now.boss); return state(); };
    const survive = async now => { if (now.hp < maxHealth * .6) { await q(q => q.calm()); fight.soins++; } };
    const setKey = key => page.evaluate(k => { window.__ap.key = k; }, key);
    const hitsOf = key => page.evaluate(k => window.__ap.hits.filter(h => h.key === k), key);
    const fighting = now => !!now.boss && now.boss.status === "fighting";

    // (1a) F, the weapon in hand at the start: each press, what the equipment did.
    const lancer = fight.lancer = {arme: s.arme, essais: []}; await setKey("F:lance");
    for (let i = 0; i < 5; i++) {
      const now = await hold(12, 3); if (!fighting(now)) break; await survive(now);
      const before = {lances: now.lances, enVol: now.projectiles.length};
      await press("f", 450); await wait(900);
      const after = await state();
      lancer.essais.push({essai: i + 1, d: round(Math.hypot(now.boss.x - now.x, now.boss.z - now.z)), denivele: round(now.boss.y - now.y), lancesAvant: before.lances, lancesApres: after.lances,
        projectiles: after.projectiles.map(p => p.arme + (p.auSol ? " au sol" : " en vol")), message: after.message});
    }
    lancer.touches = (await hitsOf("F:lance")).map(h => h.piece || h.corps);
    await shot("2-combat-lance-lancee");
    s = await state();
    const spear = s.projectiles.find(p => p.arme === "combistick" && p.auSol) ?? null;
    const thrown = await readMelee();
    fight.lanceAuSol = spear ? {x: round(spear.x), z: round(spear.z), distanceDuChasseur: round(Math.hypot(spear.x - s.x, spear.z - s.z))} : null;

    // (1b) The blade (E) with the spear on the ground, the hunter kept away from it; then the spear picked up; then the blade again.
    const blade = async (key, count, avoid) => { await setKey(key); const seen = [];
      for (let i = 0; i < count; i++) { const now = await hold(1.1, .5, avoid); if (!fighting(now)) break; await survive(now);
        seen.push({lances: now.lances, lanceA: avoid ? round(Math.hypot(now.x - avoid.x, now.z - avoid.z)) : null}); await press("e", 90); await wait(420); }
      await setKey(null); return {coups: seen, touches: await hitsOf(key)}; };
    fight.lameLanceAuSol = await blade("E:lance-au-sol", 6, spear);
    if (spear) { await q((q, p) => q.place(p.x, p.z, p.y), {x: spear.x, z: spear.z, y: await groundAt(spear.x, spear.z)}); await wait(900); }
    s = await state(); fight.apresRamassage = {lances: s.lances, projectiles: s.projectiles.length, arme: s.arme};
    const recovered = await readMelee();
    fight.frappe = {inHand, thrown, recovered};
    if (!AVANT) report.checks.frappeAnnoncee = !!inHand.label && inHand.alternate === null && !!thrown.label
      && thrown.label !== inHand.label && thrown.alternate === 'wristblades' && thrown.text.includes(thrown.label)
      && recovered.label === inHand.label && recovered.alternate === null;
    fight.lameLanceEnMain = await blade("E:lance-en-main", 6, null);
    await shot("2-combat-lame");

    // (1c) The other weapon (U): eight shots with F at 12 m, the facing set on Hale; then eight with K held.
    await press("u"); await wait(500); s = await state();
    const tir = fight.tir = {arme: s.arme, reglages: {}};
    for (const [id, aim] of [["cap", false], ["visee-K", true]]) {
      const run = tir.reglages[id] = {tirs: []}; await setKey("F:" + id);
      for (let i = 0; i < 8; i++) {
        const now = await hold(12, 3); if (!fighting(now)) break; await survive(now);
        if (aim) { await page.keyboard.down("k"); await wait(700); }
        const hitsBefore = (await ap()).hits; await press("f", 450); const flown = await state(); await wait(700);
        if (aim) await page.keyboard.up("k");
        const after = await state();
        run.tirs.push({d: round(Math.hypot(now.boss.x - now.x, now.boss.z - now.z)), denivele: round(now.boss.y - now.y), parti: flown.projectiles.some(p => p.arme === tir.arme) || flown.energie < now.energie, touche: (await ap()).hits > hitsBefore,
          haleBouge: after.boss ? round(Math.hypot(after.boss.x - now.boss.x, after.boss.z - now.boss.z)) : null, message: after.message, energie: after.energie});
      }
      run.touches = (await hitsOf("F:" + id)).map(h => h.piece || h.corps); run.partis = run.tirs.filter(t => t.parti).length;
    }
    await setKey(null); await press("u"); await wait(300);
    await shot("3-combat-invite"); await seeLog();
    await q(q => q.calm());
    const endAp = await ap(), lost = endAp.lost - startAp.lost;
    fight.secondes = round((Date.now() - started) / 1000);
    // (3) The prompt of the trial read on screen while Hale fights.
    fight.invite = {lecturesPendantLeCombat: endAp.hintFighting - startAp.hintFighting, sur: endAp.fighting - startAp.fighting};
    // (1d) The damage received by source.
    const by = await q((q, l) => q.damageBy(l), lost);
    const during = Object.fromEntries(Object.entries(by.ledger.by).map(([k, v]) => [k, round(v - (ledger0.by[k] ?? 0))]));
    const seen = Object.values(during).reduce((sum, v) => sum + v, 0);
    fight.degatsRecus = {perdusVusParLaRecette: round(lost), inscritsAuRegistre: round(seen), parSource: during, detail: by.ledger.detail, nonAttribue: round(Math.max(0, lost - seen)), partNonAttribuee: lost > 0 ? Math.round(Math.max(0, lost - seen) / lost * 1000) / 1000 : 0};

    const down = fight.lameLanceAuSol.touches, up = fight.lameLanceEnMain.touches, amount = h => h.piece || h.corps;
    fight.lame = {lanceAuSol: down.map(h => ({degats: amount(h), arme: h.lame, coup: h.coup, combo: h.combo, lances: h.lances})), lanceEnMain: up.map(h => ({degats: amount(h), arme: h.lame, coup: h.coup, combo: h.combo, lances: h.lances}))};
    report.checks.lanceUneSeuleFois = lancer.arme === "combistick" && lancer.essais.length >= 3 && lancer.essais[0].lancesAvant === 1 && lancer.essais[0].lancesApres === 0 && lancer.essais.slice(1).every(e => e.lancesAvant === 0 && e.lancesApres === 0);
    report.checks.refusFauteDeMunition = lancer.essais.slice(1).length > 0 && lancer.essais.slice(1).every(e => /munitions insuffisantes/.test(e.message));
    report.checks.lameLanceAuSolEstLamesDePoignet = down.length >= 2 && down.every(h => h.lame === "wristblades" && h.lances === 0);
    report.checks.lanceRamassee = fight.apresRamassage.lances === 1;
    report.checks.lameLanceEnMainEstLaLance = up.length >= 2 && up.every(h => h.lame === "combistick");
    report.checks.lame22Puis30 = down.length > 0 && up.length > 0 && down.some(h => amount(h) === round(fight.depart.degatsLames * fight.depart.multiplicateurLame)) && up.some(h => amount(h) === round(fight.depart.degatsLance * fight.depart.multiplicateurLame));
    report.checks.degatsAttribues = lost > 0 && fight.degatsRecus.partNonAttribuee <= 0.05;
    if (AVANT) report.checks.defautInviteReproduit = fight.invite.lecturesPendantLeCombat > 0;
    else report.checks.inviteAbsentePendantLeCombat = fight.invite.sur > 100 && fight.invite.lecturesPendantLeCombat === 0;
    report.log = logAll;
  }
  await finish(0);
} catch (error) {
  report.errors.push("recette : " + String(error?.stack ?? error).slice(0, 600));
  await finish(1);
}
