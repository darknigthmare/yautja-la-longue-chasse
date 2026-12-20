#!/usr/bin/env node
/**
 * Story ISLES-LOT-AO — browser recipe: the fight of Hale (I-MP-08) played to the final choice made with the G key.
 * Base: scripts/qa-isles-lot-am-20261220.mjs (scene `hale`). Doc: docs/campagne/ISLES_LOT_AO_HALE_TOUCHES_20261220.md.
 *
 * Played with keys of the game: G (register of the radio room), F (shot), K (aim, one variant), E (blade), G (ARGOS), and
 * the click on « se relever » of the game-over view. Assisted by hooks (`hooks` of the report): missions before I-MP-08
 * marked done, places of the hunter (`place`), his facing, his healing (`calm`), the blow that leaves him 1 point of
 * health before the fall (`hurtHunter`; the fall itself comes from the game: cold, beasts), and every reading of the state.
 *
 * QA_AVANT=1 builds the bundle with the two corrections of the lot undone (the rule of priority set to its former value in
 * the JSON, `carriedAway` ignored by islesBossV1): it reproduces the defects in the browser. Its report goes to
 * `verification-avant.json`, its shots are prefixed `avant-`.
 *
 * Usage: [QA_AVANT=1] [QA_HALE_PLASMA=8] node scripts/qa-isles-lot-ao-20261220.mjs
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
const out = resolve(root, "production/qa/evidence/isles-lot-ao-20261220");
await mkdir(out, {recursive: true});
const data = async file => JSON.parse(await readFile(resolve(root, "app/game/data", file), "utf8"));
const BOSSES = await data("islesBossesV1.json"), HALE = BOSSES.bosses.hale;
/** QA_AVANT: the sources of the lot with its two corrections undone (nothing is written to disk). */
const undone = [];
const avantPlugin = {name: "lot-ao-avant", setup(b) {
  b.onLoad({filter: /islesInteractPriorityV1\.json$/}, async args => { const rules = JSON.parse(await readFile(args.path, "utf8")); rules.missionBeforeAmbient = false; undone.push("missionBeforeAmbient=false"); return {contents: JSON.stringify(rules), loader: "json"}; });
  b.onLoad({filter: /islesBossV1\.ts$/}, async args => { const text = await readFile(args.path, "utf8"), needle = " && !input.carriedAway";
    if (!text.includes(needle)) throw new Error("QA_AVANT : correction introuvable dans islesBossV1.ts"); undone.push("carriedAway ignoré"); return {contents: text.replace(needle, ""), loader: "ts"}; });
}};
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa", logLevel: "silent", external: ["/game/*", "/audio/*"], plugins: AVANT ? [avantPlugin] : [],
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

const report = {story: "ISLES-LOT-AO", mode: AVANT ? "avant (corrections défaites : " + undone.join(", ") + ")" : "après (sources de la branche)", startedAt: new Date().toISOString(), viewport: "960x540@1", shots: [], checks: {}, errors: [],
  hooks: ["profilePatch (missions faites sauf I-MP-08, honneur)", "setHour", "forceWeather", "travel/place (déplacements, distance tenue à Hale, retour près de Hale)", "actor().facing (visée)", "calm (soin sous 60 % de vie, relève pendant le combat ; comptés)",
    "hurtHunter (laisse 1 point de vie avant la chute ; la chute vient du jeu)", "lectures : boss, bossChoice, damageBy, heat, living, missionState, missionPoint, profile, firstPerson"],
  keys: ["G (registre)", "F (tir)", "K maintenu (visée, variante B)", "E (lame)", "clic « se relever » de la vue de chute", "G (ARGOS)"],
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
  report.ok = Object.values(report.checks).length > 0 && Object.values(report.checks).every(Boolean);
  await writeFile(resolve(out, AVANT ? "verification-avant.json" : "verification.json"), JSON.stringify(report, null, 1));
  console.log(JSON.stringify({mode: report.mode, ok: report.ok, checks: report.checks, blocked: report.blocked ?? null, errors: report.errors.length}));
  await browser?.close(); server.close(); process.exit(code || (report.ok ? 0 : 1));
};
/** Installed in the page: every 16 ms, what changed (blows received by Hale, health lost by the hunter, status, choice). */
const sampler = () => {
  const s = window.__ao = {key: null, lost: 0, hits: [], status: [], hint: 0, samples: 0, t0: performance.now(), last: null};
  setInterval(() => {
    const api = window.__islesV1, living = api?.living?.(); if (!living) return;
    const boss = api.boss?.(), info = api.bossChoice?.() ?? null, t = Math.round(performance.now() - s.t0) / 1000;
    const now = {hp: living.health, boss: boss ? boss.health : null, part: boss?.parts?.shoulderGun ?? null, status: boss?.status ?? "absent", choice: info?.choice ?? null,
      mission: api.profile?.().missions?.["I-MP-08"] ?? null, step: api.missionState?.()?.step ?? null, fallen: (info?.deadFor ?? 0) > 0};
    const last = s.last; s.last = now; s.samples++;
    if (document.body.innerText.includes("commencer l’épreuve")) s.hint++;
    if (!last) { s.status.push({t, ...now}); return; }
    if (now.hp < last.hp) s.lost += last.hp - now.hp;
    if (boss && last.boss !== null && last.status === "fighting" && ((now.boss < last.boss - 0.01) || (now.part !== null && last.part !== null && now.part < last.part - 0.01)))
      s.hits.push({t, key: s.key, phase: boss.phase, corps: Math.round((last.boss - now.boss) * 10) / 10, piece: now.part !== null && last.part !== null ? Math.round((last.part - now.part) * 10) / 10 : 0});
    if (now.status !== last.status || now.choice !== last.choice || now.mission !== last.mission || now.step !== last.step || now.fallen !== last.fallen) s.status.push({t, ...now});
  }, 16);
};
const ao = () => page.evaluate(() => { const s = window.__ao; return s ? {lost: s.lost, hits: s.hits.length, hint: s.hint, samples: s.samples} : null; });
const state = () => q(q => { const b = q.boss(), c = q.bossChoice?.() ?? null, a = q.actor(), l = q.living();
  return {boss: b ? {status: b.status, phase: b.phase, health: b.health, parts: b.parts, x: b.x, y: b.y, z: b.z} : null, choice: c?.choice ?? null, carriedAway: c?.carriedAway ?? null, deadFor: c?.deadFor ?? 0,
    mission: q.missionState?.() ?? null, profile: q.profile().missions["I-MP-08"] ?? null, hp: l?.health ?? 0, riding: !!l?.riding, x: a.x, z: a.z, heat: q.heat?.()?.heat ?? null, honor: q.profile().honor}; });

try {
  browser = await chromium.launch({executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}});
  page.on("pageerror", error => report.errors.push(String(error).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=world]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.living?.(), null, {timeout: 120000});
  await wait(2500);
  await q(q => q.forceWeather("clair"));
  report.hooksPresent = await q(q => ({bossChoice: typeof q.bossChoice, damageBy: typeof q.damageBy, hurtHunter: typeof q.hurtHunter}));
  const others = new Set();
  for (const file of ["islesMissionsV1.json", "islesMissionsIlesV1.json"]) for (const m of JSON.stringify(await data(file)).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);
  const done = Object.fromEntries([...others].filter(id => !["I-MP-08", "I-SG-01"].includes(id)).map(id => [id, "done"]));
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.setHour(12); }, done);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  const goTo = async (x, z, settle = 1800) => { await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await wait(settle); };
  const site = id => q((q, z) => { const s = q.archipelago().sites.find(x => x.id === z); return s ? {x: s.x, z: s.z} : null; }, id);
  const logAll = [], seeLog = async () => { for (const line of (await q(q => q.living()?.log ?? [])) ?? []) if (!logAll.includes(line)) logAll.push(line); };
  const station = await site("13.2"), glacier = await site("13.3");
  if (!station || !glacier) { report.blocked = "zones 13.2/13.3 introuvables"; await finish(1); }
  await q((q, p) => q.travel(p.x, p.z), station); await wait(3000);
  await goTo(station.x + 4, station.z + 4); await wait(2500); await seeLog();
  await page.evaluate(sampler);

  // (2) The radio room: G at the point of the step. What each G did is kept.
  const radio = report.radio = {essais: [], vehicules: null};
  for (let i = 0; i < 6; i++) {
    const point = (await q(q => q.missionPoint?.() ?? null)) ?? station, offset = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]][i % 5];
    await goTo(point.x + offset[0], point.z + offset[1]); await q(q => q.calm());
    if (i === 0) { radio.vehicules = await q(q => { const a = q.actor(); return (q.living()?.vehicles ?? []).map(v => ({kind: v.kind, d: Math.round(Math.hypot(v.x - a.x, v.z - a.z) * 10) / 10, portee: Math.round((v.length / 2 + 6) * 10) / 10})).filter(v => v.d < 40); }); await shot("1-radio-avant-g"); }
    const before = logAll.length, stepBefore = (await state()).mission?.step ?? null; await press("g"); await wait(1200); await seeLog();
    const s = await state();
    radio.essais.push({essai: i + 1, decalage: offset, pasAvant: stepBefore, pas: s.mission?.step ?? null, agrippe: s.riding, journal: logAll.slice(before)});
    if (s.riding) { await press("g"); await wait(800); }
    if ((s.mission?.step ?? 0) >= 2) break;
  }
  radio.premierGLitLeRegistre = radio.essais[0]?.pas >= 2 && !radio.essais[0]?.agrippe;
  radio.vehiculeAPortee = (radio.vehicules ?? []).some(v => v.d < v.portee);
  report.checks.registreLuAuPremierG = AVANT ? true : radio.premierGLitLeRegistre;
  await shot("1-radio-apres-g");
  if (((await state()).mission?.step ?? 0) < 2) { report.pasForce = await q(q => { const l = q.living(); if (l?.mission?.id === "I-MP-08") { l.mission.step = 2; return true; } return false; }); report.hooks.push("living().mission.step = 2 (pas forcé)"); }

  // The glacier: Hale shows.
  await goTo(glacier.x + 150, glacier.z); await wait(2500); await seeLog();
  let s = await state();
  if (!s.boss) { await goTo(glacier.x + 40, glacier.z); await wait(3000); s = await state(); }
  report.checks.declenche = !!s.boss;
  if (!s.boss) { report.blocked = "Hale ne se montre pas"; report.log = logAll; await finish(1); }
  const maxHealth = await q(q => q.firstPerson().maxHealth);
  const startAo = await ao(), ledger0 = await q(q => q.damageBy?.() ?? null);
  const fight = report.fight = {maxHealth, tirs: {}, coups: 0, soins: 0, chutes: 0, reprises: 0};
  const started = Date.now(), t = () => round((Date.now() - started) / 1000);
  const hold = async (want, tol) => { const now = await state(); if (!now.boss) return now; const d = Math.hypot(now.boss.x - now.x, now.boss.z - now.z);
    if (Math.abs(d - want) > tol) await q((q, p) => q.place(p.x - p.want, p.z, p.y), {x: now.boss.x, z: now.boss.z, y: now.boss.y, want});
    await q((q, p) => { const a = q.actor(); a.facing = Math.atan2(p.x - a.x, p.z - a.z); }, now.boss); return now; };
  const survive = async now => { if (now.deadFor > 0) { fight.chutes++; await q(q => q.calm()); await wait(400); } else if (now.hp < maxHealth * .6) { await q(q => q.calm()); fight.soins++; } };
  const setKey = key => page.evaluate(k => { window.__ao.key = k; }, key);
  // (3) The shot F in four settings (the shoulder gun holds): A 12 m, facing set once (the recipe of lot AM); B 12 m, K held; C 5 m;
  // D 12 m, the facing following Hale during the shot. `haleBouge`: metres Hale moved between the aim and the end of the shot.
  const perSetting = Number(process.env.QA_HALE_PLASMA ?? 8);
  for (const [id, want, aim] of [["A-12m-cap", 12, false], ["B-12m-visee-K", 12, true], ["C-5m-cap", 5, false], ["D-12m-cap-suivi", 12, false]]) {
    const run = fight.tirs[id] = {tirs: 0, touches: 0, d: []}; await setKey("F:" + id);
    for (let i = 0; i < perSetting; i++) {
      const now = await hold(want, want > 6 ? 3 : 1.5); if (!now.boss || now.boss.status !== "fighting" || (now.boss.parts?.shoulderGun ?? 0) <= 0) break;
      await survive(now); run.d.push(round(Math.hypot(now.boss.x - now.x, now.boss.z - now.z)));
      if (aim) await page.keyboard.down("k");
      // D: the facing follows Hale every 16 ms while the key is held and the shot flies (he strafes and dodges; A aims once).
      if (id.endsWith("suivi")) await page.evaluate(() => { window.__aoAim = setInterval(() => { const api = window.__islesV1, b = api.boss?.(), a = api.actor(); if (b && a) a.facing = Math.atan2(b.x - a.x, b.z - a.z); }, 16); });
      const at0 = {x: now.boss.x, z: now.boss.z};
      await press("f", 450); if (aim) await page.keyboard.up("k"); run.tirs++; await wait(250);
      await page.evaluate(() => { clearInterval(window.__aoAim); });
      const moved = await state(); if (moved.boss) (run.haleBouge ??= []).push(round(Math.hypot(moved.boss.x - at0.x, moved.boss.z - at0.z)));
    }
    run.touches = await page.evaluate(k => window.__ao.hits.filter(h => h.key === k).length, "F:" + id);
    run.degats = await page.evaluate(k => window.__ao.hits.filter(h => h.key === k).map(h => h.piece || h.corps), "F:" + id);
  }
  report.vue = await q(q => { const f = q.firstPerson(); return {mode: f.mode, yaw: f.yaw, pitch: f.pitch}; });
  await shot("2-combat-tir");
  // The blade (E) at contact, until Hale is down. No key is pressed once he is.
  await setKey("E"); let lastGun = null, lastHp = null, phaseShot = {};
  while (Date.now() - started < 300000) {
    const now = await hold(1.1, .5); s = now;
    if (!now.boss || now.boss.status !== "fighting") break;
    const gun = now.boss.parts?.shoulderGun ?? 0;
    if (lastGun !== null && (gun > lastGun + 1 || now.boss.health > lastHp + 1)) fight.reprises++;
    lastGun = gun; lastHp = now.boss.health;
    if (!phaseShot[now.boss.phase]) { phaseShot[now.boss.phase] = true; await shot("2-combat-phase-" + now.boss.phase); }
    await survive(now);
    await press("e", 90); fight.coups++; await wait(160);
  }
  await setKey(null); await q(q => q.calm());
  fight.secondes = t(); await seeLog();
  const endAo = await ao();
  fight.indiceEpreuveVu = {lectures: endAo.hint - startAo.hint, sur: endAo.samples - startAo.samples};
  fight.coupsRecus = await page.evaluate(() => window.__ao.hits);
  const blade = fight.coupsRecus.filter(h => h.key === "E"), tally = {};
  for (const h of blade) { const k = "phase " + h.phase + " · " + (h.piece ? "arme d’épaule " + h.piece : "corps " + h.corps); tally[k] = (tally[k] ?? 0) + 1; }
  fight.lame = {coups: fight.coups, touches: blade.length, parDegat: tally};
  fight.coupsRecus = fight.coupsRecus.slice(0, 80);
  // (4) The damage received by source during the fight.
  const lost = endAo.lost - startAo.lost;
  fight.degatsRecus = {total: round(lost), registre: await q((q, l) => q.damageBy?.(l) ?? null, lost), registreAvantCombat: ledger0?.ledger ?? null, chaleur: s.heat};
  report.checks.haleATerre = s.boss?.status === "awaitingChoice";
  if (!report.checks.haleATerre) { report.blocked = "Hale n’est pas à terre : " + JSON.stringify(s.boss); report.log = logAll; await shot("2-combat-bloque"); await finish(1); }

  // (1) Hale is down. Nothing is pressed for 2 s: the choice must stay open and the mission too.
  await wait(2000); await q(q => q.calm());
  const down = report.aTerre = await state();
  report.checks.aucunChoixSansTouche = down.choice === null && down.boss?.status === "awaitingChoice";
  report.checks.missionOuverteAvantLeChoix = down.profile !== "done" && down.mission?.id === "I-MP-08";
  await seeLog(); await shot("3-hale-a-terre");
  // The hunter falls beside Hale (left with 1 point of health; the game finishes him), then rises by the game-over view.
  const fall = report.chute = {};
  await q(q => q.hurtHunter(99999));
  for (let i = 0; i < 120 && !((await state()).deadFor > 0); i++) await wait(250);
  fall.tombe = (await state()).deadFor > 0; fall.tombeParLeJeu = fall.tombe;
  if (fall.tombe) {
    await wait(600); await shot("4-chute");
    fall.pendantLaChute = await state();
    // G while fallen: it must do nothing.
    await press("g"); await wait(500); fall.gATerre = (await state()).choice;
    const rise = page.locator("[data-isles-game-over-choice=rise]");
    fall.boutonRelever = await rise.count();
    for (let i = 0; i < 40 && (await state()).deadFor > 0; i++) { if (await rise.count()) await rise.first().click({timeout: 800}).catch(() => {}); await wait(500); }
    await wait(1500);
    const rose = fall.releve = await state();
    fall.distanceDeHale = rose.boss ? round(Math.hypot(rose.boss.x - rose.x, rose.boss.z - rose.z)) : null; fall.leaveMeters = HALE.choice.leaveMeters;
    await seeLog(); await shot("5-releve");
    fall.choixFaitSansLeJoueur = rose.choice !== null; fall.missionCloseSansChoixDuJoueur = rose.profile === "done";
    if (AVANT) report.checks.defautReproduit = fall.choixFaitSansLeJoueur && fall.missionCloseSansChoixDuJoueur;
    else {
      report.checks.gSansEffetATerre = fall.gATerre === null;
      report.checks.releveLoinSansChoix = rose.deadFor <= 0 && rose.choice === null && rose.boss?.status === "awaitingChoice" && (fall.distanceDeHale ?? 0) >= HALE.choice.leaveMeters;
      report.checks.missionOuverteApresLaChute = rose.profile !== "done" && rose.mission?.id === "I-MP-08";
    }
  } else report.checks.chuteObtenue = false;
  // Back beside Hale (hook `place`), then the choice with the G key.
  const last = await state();
  if (!AVANT && last.boss?.status === "awaitingChoice") {
    await q((q, p) => q.place(p.x - 1.5, p.z, p.y), last.boss); await wait(1500); await q(q => q.calm()); await wait(300);
    const before = report.avantG = await state();
    report.vehiculesPresDeHale = await q(q => { const a = q.actor(); return (q.living()?.vehicles ?? []).map(v => ({kind: v.kind, d: Math.round(Math.hypot(v.x - a.x, v.z - a.z) * 10) / 10, portee: Math.round((v.length / 2 + 6) * 10) / 10})).filter(v => v.d < 40); });
    await shot("6-avant-g");
    const mark = logAll.length; await press("g");
    let after = await state();
    for (let i = 0; i < 20 && after.choice === null; i++) { await wait(150); after = await state(); }
    await wait(1200); await seeLog(); after = report.apresG = await state();
    report.choix = {touche: "G", choix: after.choice, agrippe: after.riding, honneurAvant: before.honor, honneurApres: after.honor, journal: logAll.slice(mark)};
    report.checks.choixLu = after.choice === "argos";
    report.checks.missionOuverteJusteAvantG = before.profile !== "done" && before.choice === null;
    report.checks.missionCloseApresLeChoix = after.profile === "done";
    await shot("7-choix-argos");
  }
  report.transitions = await page.evaluate(() => window.__ao.status.slice(-60));
  report.log = logAll;
  await finish(0);
} catch (error) {
  report.errors.push("recette : " + String(error?.stack ?? error).slice(0, 600));
  await finish(1);
}
