#!/usr/bin/env node
/**
 * Story ISLES-LOT-X — "vrais combats des missions": the island missions (islesMissionsIlesV1.json), a bounty of the free hunt
 * and the campaign chapters CH-10..CH-15 (islesFilDeChasseV1.json) played in the production IslesModeV1 with the game's own
 * combat code. The recipe may move the hunter (travel/place), turn him toward a body (actor().facing) and press the real keys
 * (E: blade, G: interact, O/X: Bio-mask); it never calls a completion hook (missionKillPrey / missionKillLegendary /
 * missionKillTarget / qaHuntKill / missionStart are NOT used). Kills, mission steps, rewards and honour come from the game.
 * Same harness as scripts/qa-isles-lot-w-20261216.mjs (esbuild + headless Chromium, tests/browser/isles-hud-aaa.fixture.tsx).
 * Usage: node scripts/qa-isles-lot-x-20261216.mjs [--output dir] [--only HP-01,HL-01,...]. SwiftShader: no performance measured.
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
const out = resolve(root, at < 0 ? "production/qa/evidence/isles-lot-x-20261216" : args[at + 1]);
const only = onlyAt < 0 ? null : new Set(args[onlyAt + 1].split(","));
const assets = resolve(process.env.ISLES_ASSET_ROOT ?? (existsSync("/home/user/yautja-la-longue-chasse/public/game") ? "/home/user/yautja-la-longue-chasse/public" : resolve(root, "public")));
await mkdir(out, {recursive: true});
const bundle = await build({absWorkingDir: root, entryPoints: ["tests/browser/isles-hud-aaa.fixture.tsx"], bundle: true, write: false,
  format: "iife", platform: "browser", target: "es2022", outdir: "/qa-isles-lot-x", logLevel: "silent", external: ["/game/*", "/audio/*"],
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

const ILES = JSON.parse(await readFile(resolve(root, "app/game/data/islesMissionsIlesV1.json"), "utf8"));
const others = new Set();
for (const file of await readdir(resolve(root, "app/game/data"))) if (file.startsWith("isles") && file.endsWith(".json") && file !== "islesMissionsIlesV1.json")
  for (const m of (await readFile(resolve(root, "app/game/data", file), "utf8")).matchAll(/"(I-[A-Z]{2}-\d{2})"/g)) others.add(m[1]);

/** Missions played for real: one per kind of step and objective, on at least three islands. `hour` is the hour set for a
 * legendary step (its routine of lot T); `weather` the weather the cue needs. */
const PICK = [
  {id: "I-IL-HP-01", weather: "clair", covers: ["prey", "blade"]},
  {id: "I-IL-HL-01", weather: "brouillard", hour: 7, covers: ["legendary", "blade"]},
  {id: "I-IL-VD-02", weather: "clair", covers: ["target (humain armé)", "blade", "noMassacre"]},
  {id: "I-IL-SW-01", weather: "clair", hour: 23, covers: ["target (humain armé)", "noMassacre", "legendary"]},
];

const report = {story: "ISLES-LOT-X", startedAt: new Date().toISOString(), viewport: "960x540@1", missions: [], bounties: [], campaign: null, errors: [],
  hooks: "Crochets utilisés : travel/place (déplacement), actor().facing (orientation), setHour/forceWeather/quietCordon/profilePatch (mise en place), "
    + "forceLegendary seulement si le légendaire appelé par l'étape ne s'est pas montré. Jamais missionKill*, qaHuntKill ni missionStart.",
  note: "SwiftShader (logiciel) : aucune mesure de performance."};
let browser, page;
const q = (body, arg) => page.evaluate(([source, value]) => new Function("q", "arg", "return (" + source + ")(q, arg)")(window.__islesV1, value), [body.toString(), arg]);
const text = () => page.evaluate(() => document.body.innerText);
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
/** The hunter is set down at a point (QA place). The ship of the map (travel) is not used: each flight wears it (lot L) and a long
 * recipe grounds it ("Le vaisseau est immobilisé"), which then stopped every later move of the first runs. */
const goTo = async (x, z) => { await q((q, p) => q.place(p.x, p.z, p.y), {x, z, y: await groundAt(x, z)}); await page.waitForTimeout(1800); };
const press = async (key, hold = 160) => { await page.keyboard.down(key); await page.waitForTimeout(hold); await page.keyboard.up(key); await page.waitForTimeout(120); };
const maskOn = async () => {
  for (let i = 0; i < 6; i++) { const m = await q(q => q.missionMask()); if (m.masked) return m; await press(m.maskWorn ? "x" : "o"); await page.waitForTimeout(700); }
  return q(q => q.missionMask());
};
const logTail = () => q(q => q.living()?.log?.slice(-4) ?? []).catch(() => []);
const shot = async (entry, name) => { const file = name + ".jpg"; await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 45}); entry.shots.push(file); };

/** A body of the world by id (subject ids are "animal:<id>" / "person:<id>"). */
const body = id => q((q, id) => { const s = q.subjects().find(item => item.id === id); return s ? {x: s.x, y: s.y, z: s.z, health: s.health, dead: s.dead} : null; }, id);
/**
 * Fights a body with the blade through the real combat code: the hunter is set 1.1 m from it, turned toward it, and E is
 * pressed; damage, death, honour, mission and bounty come from the game. The hunter is healed by `calm` only when he falls low
 * (that hook clears the alert; it is reported). Returns what was seen.
 */
const fight = async (id, {seconds = 60} = {}) => {
  const rec = {target: id, blows: 0, healthSeen: [], heals: 0, killed: false};
  const started = Date.now();
  while (Date.now() - started < seconds * 1000) {
    const b = await body(id);
    if (!b) { rec.vanished = true; break; }
    if (b.dead || b.health <= 0) { rec.killed = true; break; }
    rec.healthSeen.push(Math.round(b.health));
    const me = await q(q => ({x: q.actor().x, z: q.actor().z}));
    const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz) || 1;
    // Without any contact, the hunter comes round by another side (he may have been set on a roof above the body).
    const side = Math.floor(rec.blows / 8) * Math.PI / 2, stale = rec.blows % 8 === 0 && rec.blows > 0 && new Set(rec.healthSeen.slice(-8)).size === 1;
    if (d > 1.6 || d < .5 || stale) { const px = b.x - Math.sin(side) * 1.1, pz = b.z - Math.cos(side) * 1.1; await q((q, p) => q.place(p.x, p.z, p.y), {x: px, z: pz, y: b.y}); }
    await q((q, p) => { const a = q.actor(); a.facing = Math.atan2(p.x - a.x, p.z - a.z); }, b);
    await press("e", 90); rec.blows++;
    if (rec.blows === 12 && new Set(rec.healthSeen).size === 1) rec.noDamage = await q((q, id) => ({contacts: (q.weaponFeedback?.()?.contacts ?? []).filter(c => c.targetId === id).length,
      actor: {x: q.actor().x, y: q.actor().y, z: q.actor().z, facing: q.actor().facing}, body: q.subjects().find(s => s.id === id), mode: q.firstPerson().mode,
      hud: document.body.innerText.split("\n").filter(line => /interdit|trêve|fête|combat/i.test(line)).slice(0, 4)}), id);
    await page.waitForTimeout(260);
    const hp = await q(q => q.living()?.health ?? 0), max = await q(q => q.firstPerson().maxHealth);
    if (hp < max * .35) { await q(q => q.calm()); rec.heals++; }
  }
  rec.healthSeen = rec.healthSeen.filter((v, i, a) => i === 0 || v !== a[i - 1]).slice(0, 12);
  rec.log = await logTail();
  return rec;
};
/** The living animal of `species` nearest to a point (or the named legendary "leg:<id>"). */
const animalNear = (where, match) => q((q, p) => q.fauna().filter(a => !a.dead && (a.species === p.match || a.id === p.match))
  .map(a => ({id: "animal:" + a.id, species: a.species, x: a.x, z: a.z, d: Math.hypot(a.x - p.x, a.z - p.z)})).sort((a, b) => a.d - b.d)[0] ?? null, {...where, match});
const personById = id => q((q, id) => { const p = q.people().find(item => item.id === id); return p ? {id: "person:" + p.id, x: p.x, z: p.z, armed: p.armed, dead: p.dead, type: p.type, label: p.label} : null; }, id);

async function playMission(pick) {
  const def = ILES.list.find(m => m.id === pick.id), entry = {id: def.id, island: def.island, title: def.title, covers: pick.covers, steps: [], shots: [], fights: []};
  report.missions.push(entry);
  const before = await q(q => ({honor: q.profile().honor, legendaries: [...q.profile().legendariesTaken]}));
  await q((q, w) => q.forceWeather(w), pick.weather); await page.waitForTimeout(800);
  // A night mission (`night`) is found and played at night: the cue shows by day, but G there only says to come back at night.
  if (def.night) {
    await q(q => q.setHour(13)); await page.waitForTimeout(300);
    const cueDay = (await q((q, i) => q.missionCuesAll(i), def.island)).find(c => c.id === def.id);
    if (cueDay) { await goTo(cueDay.x + 2, cueDay.z + 1); await maskOn(); await press("g"); await page.waitForTimeout(800);
      entry.dayCue = {started: (await q(q => q.missionState()))?.id === def.id, told: (await logTail()).find(line => /nuit/.test(line)) ?? null}; }
    await q(q => q.setHour(23)); await page.waitForTimeout(500);
  }
  const cue = (await q((q, i) => q.missionCuesAll(i), def.island)).find(c => c.id === def.id);
  entry.cue = cue ?? null;
  if (!cue) { entry.blocked = "repère introuvable (cordon, météo ou saison)"; return; }
  await goTo(cue.x + 4, cue.z + 3); await page.waitForTimeout(1200);
  await maskOn();
  let state = null;
  for (let tries = 0; tries < 4 && state?.id !== def.id; tries++) {
    if (tries) { await goTo(cue.x + 2, cue.z + 1); await maskOn(); }
    await press("g"); await page.waitForTimeout(800); state = await q(q => q.missionState());
  }
  entry.started = state?.id === def.id;
  if (!entry.started) { entry.blocked = "G au repère n'a pas lancé la mission";
    entry.atG = await q(q => ({mask: q.missionMask(), near: q.missionCues(), state: q.missionState(), weather: q.living().weather?.type, hour: q.living().hour % 24, log: q.living().log.slice(-4)})); return; }
  for (let guard = 0; guard < 12 && state?.id === def.id; guard++) {
    const step = def.steps[state.step], point = await q(q => q.missionPoint());
    const rec = {step: state.step, kind: step.kind}; entry.steps.push(rec);
    if (["reach", "clue", "hold", "listen"].includes(step.kind) && point) await goTo(point.x + 1, point.z + 1);
    if (step.kind === "clue") await press("g");
    if (step.kind === "hold") await press("g", (step.seconds + 1.5) * 1000);
    if (step.kind === "listen") await page.waitForTimeout((step.seconds + 1.5) * 1000);
    if (step.kind === "leave" && point) { const a = await q(q => ({x: q.actor().x, z: q.actor().z})); const d = Math.hypot(a.x - point.x, a.z - point.z) || 1;
      await goTo(point.x + (a.x - point.x) / d * (step.meters + 20), point.z + (a.z - point.z) / d * (step.meters + 20)); }
    if (step.kind === "prey") {
      const zone = await q((q, id) => q.archipelago().sites.find(s => s.id === id), step.zone);
      let prey = null;
      const ring = [[0, 0], [150, 0], [0, 150], [-150, 0], [0, -150], [220, 220], [-220, 220], [220, -220], [-220, -220], [0, 0]];
      for (let i = 0; i < ring.length && !prey; i++) {
        await goTo(zone.x + ring[i][0], zone.z + ring[i][1]);
        await page.waitForTimeout(2500);
        const a = await q(q => ({x: q.actor().x, z: q.actor().z}));
        prey = await animalNear(a, step.species);
        if (prey && prey.d > 200) { rec.farPrey = prey.d; await goTo(prey.x + 6, prey.z + 6); prey = await animalNear(await q(q => ({x: q.actor().x, z: q.actor().z})), step.species); }
      }
      rec.prey = prey;
      if (!prey) { rec.blocked = "aucune bête « " + step.species + " » en vie près de la zone";
        rec.faunaSeen = await q(q => { const c = {}; for (const a of q.fauna()) if (!a.dead) c[a.species] = (c[a.species] ?? 0) + 1; return c; }); }
      else { const f = await fight(prey.id); entry.fights.push(f); rec.fight = f; }
    }
    if (step.kind === "legendary") {
      if (pick.hour !== undefined) await q((q, h) => q.setHour(h), pick.hour);
      const home = await q((q, id) => q.archipelago().sites.find(s => s.id === id), step.zone);
      await goTo(home.x + 30, home.z + 30);
      let seen = null;
      for (let i = 0; i < 12 && !seen; i++) { await page.waitForTimeout(700); seen = await animalNear(home, "leg:" + step.legendary); }
      rec.calledByStep = !!seen;
      if (!seen) { rec.forced = await q((q, id) => q.forceLegendary(id, 12), step.legendary); await page.waitForTimeout(600); seen = await animalNear(home, "leg:" + step.legendary); }
      if (!seen) {
        const human = await personById("leg:" + step.legendary);
        if (human) seen = human;
      }
      if (!seen) rec.blocked = "légendaire absent";
      else { const f = await fight(seen.id, {seconds: 90}); entry.fights.push(f); rec.fight = f; }
      if (entry.shots.length < 2) await shot(entry, def.id + "-combat");
    }
    if (step.kind === "target") {
      const id = "m:" + def.id + ":" + state.step;
      let target = null;
      const zone = await q((q, id) => q.archipelago().sites.find(s => s.id === id), step.zone);
      for (let i = 0; i < 8 && !target; i++) { if (i % 3 === 0) await goTo(zone.x + 6 * i, zone.z + 4 * i); await page.waitForTimeout(900); target = await personById(id); }
      rec.target = target;
      if (!target) rec.blocked = "cible " + id + " jamais placée";
      else { const f = await fight(target.id); entry.fights.push(f); rec.fight = f; if (entry.shots.length < 2) await shot(entry, def.id + "-combat"); }
    }
    await page.waitForTimeout(1000);
    const nextState = await q(q => q.missionState());
    rec.after = nextState ? {id: nextState.id, step: nextState.step, lost: nextState.lost, kills: nextState.kills ?? 0} : null;
    if (nextState?.id === def.id && nextState.step === state.step && (rec.blocked || ["prey", "legendary", "target"].includes(step.kind))) {
      rec.stuck = true; rec.log = await logTail(); state = nextState; break;
    }
    state = nextState;
  }
  const after = await q((q, id) => ({done: q.profile().missions[id], honor: q.profile().honor, codex: q.profile().codex.slice(-2), legendaries: [...q.profile().legendariesTaken]}), def.id);
  entry.done = after.done === "done"; entry.honorGained = after.honor - before.honor; entry.codex = after.codex;
  entry.legendariesTaken = after.legendaries.filter(id => !before.legendaries.includes(id));
  entry.found = await q(q => q.missionFound().slice(-6)).catch(() => []);
  entry.log = await logTail();
  if (!entry.done) entry.blocked ??= (entry.steps.find(s => s.blocked || s.stuck)?.blocked ?? "étape " + (entry.steps.at(-1)?.kind ?? "?") + " non validée");
  await shot(entry, def.id + "-fin");
  console.log(JSON.stringify({id: def.id, started: entry.started, done: entry.done, blocked: entry.blocked ?? null, honor: entry.honorGained,
    steps: entry.steps.map(s => s.kind + (s.fight ? (s.fight.killed ? ":tué" : ":vivant") : "") + (s.stuck ? ":bloqué" : ""))}));
}

/** Le dernier chapitre ouvert, d'après le profil (primes prises, missions) et les drapeaux connus de la recette. */
const FIL = JSON.parse(await readFile(resolve(root, "app/game/data/islesFilDeChasseV1.json"), "utf8"));
const filBundle = await build({stdin: {contents: 'export * from "./app/game/isles/islesFilDeChasseV1";', resolveDir: root, loader: "ts"},
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent"});
const FILJS = await import("data:text/javascript;base64," + Buffer.from(filBundle.outputFiles[0].text).toString("base64"));
const chapterNow = async () => {
  const p = await q(q => ({missions: q.profile().missions, primes: q.profile().bountiesClaimed ?? [], cordonFlags: q.profile().cordon?.flags ?? [],
    bibleFlags: q.bible()?.runtime?.scenes?.flags ?? [], cordonStage: q.cordon().stage ?? 0, scene: q.bible()?.view?.scene?.id ?? null}));
  const out = FILJS.islesFilChapitreV1({...FIL, chapitres: FIL.chapitres}, {missions: p.missions, flags: [...p.cordonFlags, ...p.bibleFlags], cordonStage: p.cordonStage, primes: p.primes});
  return {chapter: out.chapitre?.id ?? "fin", primes: p.primes, flags: [...p.cordonFlags, ...p.bibleFlags].filter(f => /cordonDown|vashtar|haleArc|siegeDone|longueChasse/.test(f)), scene: p.scene};
};

/** Takes one bounty for real: goes to its zone, waits for "prime:<id>" and fights it with the blade. */
async function takeBounty(id) {
  const rec = {id};
  const info = (await q(q => q.huntBounties())).find(b => b.id === id);
  if (!info) { rec.blocked = "prime inconnue des règles du jour"; return rec; }
  Object.assign(rec, {name: info.name, island: info.island, zone: info.zone});
  const before = await q(q => ({honor: q.profile().honor, claimed: [...(q.profile().bountiesClaimed ?? [])]}));
  const open = await q((q, island) => q.huntBounties().filter(b => b.island === island && !(q.profile().bountiesClaimed ?? []).includes(b.id)).map(b => b.id), info.island);
  if (open[0] !== id) { rec.blocked = "une autre prime de l'île passe d'abord : " + open[0]; return rec; }
  const site = await q((q, z) => q.archipelago().sites.find(s => s.id === z), info.zone);
  if (!site) { rec.blocked = "zone " + info.zone + " introuvable"; return rec; }
  let person = null;
  for (let i = 0; i < 10 && !person; i++) {
    if (i % 3 === 0) await goTo(site.x + 5 * i, site.z + 5 * i);
    await page.waitForTimeout(1000);
    person = await personById("prime:" + id);
  }
  if (!person) { rec.blocked = "prime jamais placée près de la zone " + info.zone; return rec; }
  rec.person = {armed: person.armed, type: person.type, label: person.label};
  rec.fight = await fight(person.id, {seconds: 75});
  await page.waitForTimeout(1200);
  const after = await q(q => ({honor: q.profile().honor, claimed: [...(q.profile().bountiesClaimed ?? [])]}));
  rec.claimed = after.claimed.includes(id) && !before.claimed.includes(id);
  rec.honorGained = after.honor - before.honor;
  rec.log = await logTail();
  if (!rec.claimed) rec.blocked ??= rec.fight.killed ? "tuée mais prime non réclamée" : "pas tuée dans le temps imparti";
  console.log(JSON.stringify({bounty: id, claimed: rec.claimed, blocked: rec.blocked ?? null, honor: rec.honorGained}));
  return rec;
}

/** CH-10..CH-15 up to I-SC-14: the bounties are taken for real; the flags of other chains (cordon, judgement of Vash'Tar, end of
 * Hale, siege) are set by the recipe and reported as such. */
async function playCampaign() {
  const camp = {steps: [], flagsSet: []};
  report.campaign = camp;
  await q(q => { q.setHour(12); q.calm(); });
  camp.steps.push({at: "début", ...(await chapterNow())});
  const wanted = ["le-banni", "le-guetteur-de-la-lande", "corwin-ashby", "le-charognard-du-mur", "l-effaceur"];
  const all = (await q(q => q.huntBounties())).map(b => b.id);
  camp.bountiesKnown = all;
  const order = [...wanted, ...all.filter(id => !wanted.includes(id))];
  for (const id of order) {
    if ((await q(q => (q.profile().bountiesClaimed ?? []).length)) >= 10 && !wanted.includes(id)) break;
    if (id === "le-banni") { /* CH-10 wants three bounties first; le Banni counts among them. */ }
    const rec = await takeBounty(id);
    report.bounties.push(rec);
    camp.steps.push({at: "après " + id, ...(await chapterNow())});
    if (id === "le-banni") {
      // CH-12: the cordon is broken by its own chain (six sabotages or the ending "Le laisser à ARGOS"): flag set by the recipe.
      await q(q => q.profilePatch({cordon: {...(q.profile().cordon ?? {}), flags: [...new Set([...(q.profile().cordon?.flags ?? []), "cordonDown"])]}}));
      camp.flagsSet.push("cordonDown");
    }
    if (id === "corwin-ashby") {
      await q(q => q.profilePatch({cordon: {...(q.profile().cordon ?? {}), flags: [...new Set([...(q.profile().cordon?.flags ?? []), "vashtarJudged", "haleArcEnded", "siegeDone"])]}}));
      camp.flagsSet.push("vashtarJudged", "haleArcEnded", "siegeDone");
    }
  }
  await page.waitForTimeout(2500);
  camp.steps.push({at: "fin des primes", ...(await chapterNow())});
  // I-SC-14 waits for the hunter at the altar of Verdant: G within 20 m of it.
  const altar = await q(q => { const s = q.archipelago().sites.find(x => /autel/i.test(x.label ?? "") || x.id === "9.1"); return s ? {x: s.x, z: s.z, id: s.id, label: s.label} : null; });
  camp.altar = altar;
  camp.sceneBeforeAltar = await q(q => q.bible()?.view?.scene ?? null);
  if (altar) { await goTo(altar.x + 3, altar.z + 3);
    for (let i = 0; i < 40; i++) { await press("g"); await page.waitForTimeout(1500);
      const now = await q(q => ({scene: q.bible()?.view?.scene?.id ?? null, codex: q.profile().codex}));
      // An earlier scene of the queue (I-SC-01 on a fresh profile) is passed with "/" so that I-SC-14 comes.
      if (now.scene && now.scene !== "I-SC-14") { camp.passed = [...(camp.passed ?? []), now.scene]; await press("/"); continue; }
      if (now.codex.includes("La Longue Chasse")) break; } }
  camp.sceneAfterAltar = await q(q => q.bible()?.view?.scene ?? null);
  camp.end = {...(await chapterNow()), codex: await q(q => q.profile().codex.slice(-3)), longueChasse: await q(q => q.profile().codex.includes("La Longue Chasse")),
    dite: await q(q => (q.bible()?.runtime?.scenes?.flags ?? []).includes("longueChasseDite")), log: await logTail()};
  const e = {shots: []}; await shot(e, "campagne-fin"); camp.shots = e.shots;
  console.log(JSON.stringify({campaign: camp.steps.map(s => s.at + "→" + s.chapter), scene: camp.sceneAfterAltar?.id ?? null, end: camp.end.chapter}));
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
  const done = Object.fromEntries([...others].map(id => [id, "done"]));
  await q((q, d) => { q.profilePatch({honor: 999999, reputationPenalty: 0, missions: {...q.profile().missions, ...d}}); q.quietCordon(true); q.setHour(12); q.cordonRefresh(); }, done);
  await page.locator("canvas").first().click({position: {x: 480, y: 270}}).catch(() => {});
  report.view = await q(q => ({mode: q.firstPerson().mode, weapon: q.firstPerson().hands?.weaponId}));
  // Diagnosis only: --probe <file.mjs> runs its default export with the helpers, then stops.
  const probeAt = args.indexOf("--probe");
  if (probeAt >= 0) { const probe = (await import(resolve(args[probeAt + 1]))).default;
    report.probe = await probe({q, page, goTo, press, maskOn, fight, animalNear, personById, body, text, shot, logTail}); throw new Error("probe done"); }
  for (const pick of PICK) if (!only || only.has(pick.id.slice(5))) {
    try { await playMission(pick); } catch (error) { report.missions.push({id: pick.id, failure: String(error?.message ?? error)}); console.error(pick.id, error); }
  }
  if (!only || only.has("campagne")) { try { await playCampaign(); } catch (error) { report.campaignFailure = String(error?.stack ?? error); console.error(error); } }
} catch (error) {
  report.failure = String(error?.stack ?? error); console.error(error);
} finally {
  await browser?.close(); server.close();
}
report.missingAssets = [...missing].slice(0, 20);
await writeFile(resolve(out, "verification.json"), JSON.stringify(report, null, 2) + "\n");
const failed = report.missions.filter(m => !m.done);
console.log(report.failure ? "FAILURE" : failed.length ? "NOT REACHED: " + failed.map(m => m.id).join(", ") : "DONE", report.errors.length ? "page errors: " + report.errors.length : "no page error");
if (report.failure) process.exitCode = 1;
