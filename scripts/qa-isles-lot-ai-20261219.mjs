#!/usr/bin/env node
/**
 * Story ISLES-LOT-AI — browser recipe of what lots AE, AF and AG left unplayed, and of the training hunter wired by this lot.
 * The production IslesModeV1 is bundled with esbuild (tests/browser/isles-hud-aaa.fixture.tsx) and driven in headless
 * Chromium, as scripts/qa-isles-lot-ae-20261219.mjs. Five scenes, each with assertions on the state of the game (not only a
 * capture), written in verification.json beside the captures:
 *   alarme      an alarm point of the grid rings when the hunter is seen within its radius: alert +1 and its line in the log;
 *   embuscade   the first blow from a perch of the grid on an armed adult who does not see the hunter: the line of the log,
 *               the damage compared with the next blow of the same weapon on the same person;
 *   vaisseau    the ship called with its key (Y) at a written exit, its landing, the boarding for a lair;
 *   carte       the marks of the grid on the map (M) of the island where the hunter stands;
 *   entrainement  a Chasse inversée watched, the hunter played by islesReverseTrainingHostV1 (two levels), and an ordinary
 *               match where the keys still move the hunter.
 * The hunter is carried by the QA hooks (window.__islesV1: travel, place, setHour, forceWeather, calm, profilePatch) ; the
 * gestures are keys (E, Y, M, C, W). Every hook used by a scene is listed in its record (`hooks`).
 * SwiftShader software rendering: the captures show the feature, not the player's performance. Assets missing from the
 * sparse checkout are served from `git show HEAD:public/...`.
 * Usage: [QA_PERCH=8.4-fanal] node scripts/qa-isles-lot-ai-20261219.mjs [scene ids, e.g. alarme,carte]
 * QA_PERCH: the perch of Halcyon Cay tried first by the scene `embuscade` (the beacon of the pier has armed guards near it).
 * A run limited to some scenes writes verification-<scenes>.json and leaves verification.json as it is.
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
const out = resolve(root, "production/qa/evidence/isles-lot-ai-20261219");
await mkdir(out, {recursive: true});
const data = async file => JSON.parse(await readFile(resolve(root, "app/game/data", file), "utf8"));
const PLAY = await data("islesLevelDesignPlayV1.json"), TRAVEL = await data("islesHunterTravelV1.json"), HOST = await data("islesReverseTrainingHostV1.json"), TRAIN = await data("islesReverseHuntTrainingV1.json");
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

const report = {story: "ISLES-LOT-AI", startedAt: new Date().toISOString(), viewport: "960x540@1", scenes: {}, errors: [],
  note: "SwiftShader (rendu logiciel) : captures de la fonction, aucune mesure de performance. `ok` d’une scène : toutes ses assertions (`checks`) tiennent."};
let browser, page;
const q = (body, value) => page.evaluate(([s, v]) => { try { return new Function("q", "arg", "return (" + s + ")(q, arg)")(window.__islesV1, v); } catch (e) { return {hookError: String(e)}; } }, [body.toString(), value]);
const wait = ms => page.waitForTimeout(ms);
const press = async (key, hold = 160) => { await page.keyboard.down(key); await wait(hold); await page.keyboard.up(key); await wait(140); };
const shot = async (rec, name) => { const file = name + ".jpg"; await page.screenshot({path: resolve(out, file), type: "jpeg", quality: 66}); rec.shots.push(file); };
const groundAt = async (x, z) => (await q((q, p) => q.mapTileAt(p.x, p.z), {x, z}))?.height ?? 0;
const round = value => Math.round(value * 10) / 10;
/** Seconds of the game (the clock the grid reads), from the simulation timing hook. */
const gameSeconds = async () => (await q(q => q.roomClock().simulationSeconds)) ?? null;
/** Closes a scene: `ok` when every check holds. */
const close = rec => { rec.ok = Object.values(rec.checks).length > 0 && Object.values(rec.checks).every(Boolean); console.log(JSON.stringify(rec)); };
/** Lines of the log of the world seen while `during` runs (the log keeps four lines: it is read every 250 ms). */
async function watchLog(seconds, until) {
  const seen = [];
  for (let t = 0; t < seconds * 4; t++) {
    for (const line of (await q(q => q.living()?.log ?? [])) ?? []) if (!seen.includes(line)) seen.push(line);
    if (until && await until(seen)) break;
    await wait(250);
  }
  return seen;
}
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
const people = () => q(q => { const a = q.actor(); return q.people().filter(p => !p.dead && !p.aboard).map(p => ({id: p.id, type: p.type, label: p.label, armed: p.armed, minor: !!p.minor, seeing: p.seeing, state: p.state,
  health01: p.health01, x: p.x, y: p.y, z: p.z, yaw: p.yaw, d: Math.hypot(p.x - a.x, p.z - a.z)})).sort((p, r) => p.d - r.d); });

/** (1) An alarm point of the grid rings: the hunter, seen, within its radius. */
async function alarme(points) {
  const rec = report.scenes.alarme = {shots: [], checks: {}, hooks: ["setHour", "travel", "place", "calm", "grille (lecture)", "people (lecture)", "alert (lecture)"], tries: []};
  await q(q => q.setHour(11));
  const candidates = points.filter(p => p.island === "halcyon-cay" && p.rubrique === "alarmes" && p.joue && p.origine !== "monde");
  rec.candidates = candidates.map(p => p.id);
  for (const point of [candidates.find(p => p.id === "hc-chenil"), ...candidates.filter(p => p.id !== "hc-chenil")].filter(Boolean)) {
    const tried = {point: point.id, label: point.label};
    rec.tries.push(tried);
    await carry({x: point.x + 14, z: point.z + 10});
    const here = await q(q => q.grille().here.alarme);
    tried.dedans = !!here?.dedans; tried.distance = here ? round(here.distance ?? NaN) : null;
    const near = (await people()).filter(p => p.d <= 70);
    tried.near = near.length; tried.nearArmed = near.filter(p => p.armed).length;
    if (!here?.dedans || !near.length) continue;
    // Seen: the hunter walks uncloaked up to the nearest adult while staying inside the radius of the point.
    await q(q => q.calm());
    const before = await q(q => q.alert());
    tried.before = before?.level ?? null;
    const adult = near.find(p => !p.minor) ?? near[0];
    const toward = {x: point.x + (adult.x - point.x) * 0.6, z: point.z + (adult.z - point.z) * 0.6};
    if (Math.hypot(toward.x - point.x, toward.z - point.z) < PLAY.alarme.rayonMetres - 6) await q((q, a) => q.place(a.x, a.z, a.y), {...toward, y: await groundAt(toward.x, toward.z)});
    const expected = point.label + " · alerte ";
    let levelAtRing = null, seeingAtRing = null, clockAtRing = null;
    const lines = await watchLog(20, async seen => {
      if (!seen.some(line => line.includes(expected))) return false;
      clockAtRing = await gameSeconds(); levelAtRing = (await q(q => q.alert()))?.level ?? null; seeingAtRing = (await people()).filter(p => p.seeing).length; return true;
    });
    tried.lines = lines.filter(line => line.includes("alerte") || line.includes(point.label));
    const line = lines.find(item => item.includes(expected)) ?? null;
    tried.line = line; tried.levelAtRing = levelAtRing; tried.seeingAtRing = seeingAtRing;
    if (!line) { tried.seeing = (await people()).filter(p => p.seeing).length; tried.after = (await q(q => q.alert()))?.level ?? null; continue; }
    rec.point = point.id; rec.before = tried.before; rec.line = line; rec.rungLevel = Number(line.slice(line.indexOf(expected) + expected.length).trim()); rec.levelAfter = levelAtRing;
    rec.hud = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
    await shot(rec, "1-alarme-sonnee");
    // The delay of the point: no second line of the same point within `delaiSecondes`.
    // Game seconds between two rings of the same point: read on the clock of the game, not on the wall.
    const rings = [{line, at: clockAtRing}];
    for (let t = 0; t < 120 && rings.length < 2; t++) {
      const fresh = ((await q(q => q.living()?.log ?? [])) ?? []).find(item => item.includes(expected) && !rings.some(ring => ring.line === item));
      if (fresh) rings.push({line: fresh, at: await gameSeconds()});
      else await wait(250);
    }
    rec.rings = rings; rec.secondsBetweenRings = rings.length > 1 ? round(rings[1].at - rings[0].at) : null;
    rec.levelEnd = (await q(q => q.alert()))?.level ?? null;
    break;
  }
  rec.checks.sonne = !!rec.line;
  rec.checks.delaiTenu = rec.secondsBetweenRings === null || rec.secondsBetweenRings >= PLAY.alarme.delaiSecondes - 1;
  rec.checks.alertePlusUnCran = rec.line ? rec.rungLevel >= rec.before + PLAY.alarme.cran && rec.levelAfter >= rec.before + PLAY.alarme.cran : false;
  close(rec);
}

/** (2) The first blow of an ambush, from a perch of the grid. */
async function embuscade(points) {
  const rec = report.scenes.embuscade = {shots: [], checks: {}, hooks: ["setHour", "travel", "place", "calm", "actor().facing", "grille (lecture)", "people (lecture)"], tries: []};
  await q(q => q.setHour(11));
  // Perches of Halcyon Cay placed on a place of the plan, the north ledge (held in lot AE) first.
  const perches = points.filter(p => p.island === "halcyon-cay" && p.rubrique === "perchoirs" && p.joue && p.precis && !p.procedural).sort((a, b) => (b.id === "hc-corniche-haut") - (a.id === "hc-corniche-haut")).sort((a, b) => (b.id === (process.env.QA_PERCH ?? "")) - (a.id === (process.env.QA_PERCH ?? "")));
  rec.perches = perches.map(p => p.id);
  const spot = perch => perch.id === "hc-corniche-haut" ? {x: perch.x, z: perch.z + (perch.demi ? perch.demi[1] : perch.rayon) - 8} : {x: perch.x, z: perch.z};
  /** Life of a person, in points (people() gives a share). */
  const life = id => q((q, pid) => { const p = q.people().find(item => item.id === pid); return p ? {health01: p.health01, dead: p.dead, seeing: p.seeing, state: p.state} : null; }, id);
  for (let attempt = 0; attempt < perches.length && !rec.line; attempt++) {
    const perch = perches[attempt], onPerch = spot(perch), tried = {attempt, perch: perch.id, ecrit: perch.hauteurMetres ?? null}; rec.tries.push(tried);
    await carry(onPerch, 80);
    const held = await q(q => { const g = q.grille(); return {perchoir: g.here.perchoir, embuscade: g.embuscade, ligne: g.ligne}; });
    tried.perchoir = held.perchoir ? {id: held.perchoir.id, hauteur: round(held.perchoir.hauteur ?? NaN)} : null; tried.embuscadeArmee = held.embuscade; tried.ligne = held.ligne;
    if (!held.perchoir) continue;
    tried.armedLoaded = (await people()).filter(p => p.armed && !p.minor).length;
    if (!tried.armedLoaded) continue;
    rec.perchLine = held.ligne; await shot(rec, "2-embuscade-perchoir");
    // The prey: the nearest armed adult (never a minor), on his feet.
    const calmFirst = p => (p.seeing ? 4 : 0) + (p.state === "idle" || p.state === "walk" ? 0 : 2) + (/^r\d/.test(p.id) ? 1 : 0);
    const target = (await people()).filter(p => p.armed && !p.minor).sort((a, b) => calmFirst(a) - calmFirst(b) || a.d - b.d)[0];
    tried.target = target ? {id: target.id, type: target.type, label: target.label, d: round(target.d), seeing: target.seeing, state: target.state} : null;
    if (!target) continue;
    // Cloaked on the perch, then down behind the prey within the delay of the ambush, facing it.
    await press("c"); await wait(300);
    const leftAt = await gameSeconds();
    const before = await life(target.id);
    tried.before = before; tried.blows = [];
    let after = before, lines = [];
    // Blows until one lands, inside the delay of the ambush (game seconds since the perch was left).
    for (let blow = 0; blow < 6 && after && !after.dead && after.health01 === before.health01; blow++) {
      const now = await q((q, id) => q.people().find(item => item.id === id) ?? null, target.id);
      if (!now) break;
      // Beside the prey, on ground of its own level (behind first; a wall or a deck on one side sends the hunter up).
      let back = null;
      for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
        const at = {x: now.x - Math.sin(now.yaw + turn) * 1.1, z: now.z - Math.cos(now.yaw + turn) * 1.1};
        if (Math.abs(await groundAt(at.x, at.z) - now.y) <= 0.4) { back = at; break; }
      }
      if (!back) break;
      await q((q, a) => q.place(a.x, a.z, a.y), {...back, y: now.y});
      await q((q, p) => { const a = q.actor(); a.facing = Math.atan2(p.x - a.x, p.z - a.z); }, now);
      const state = {since: round(await gameSeconds() - leftAt), embuscade: await q(q => q.grille().embuscade), seeing: now.seeing};
      await page.keyboard.down("e"); await wait(90); await page.keyboard.up("e");
      lines = await watchLog(0.5);
      after = await life(target.id);
      const feel = await q((q, id) => { const f = q.weaponFeedback(), a = q.actor(), t = q.people().find(item => item.id === id), last = f.activations[f.activations.length - 1];
        return {activations: f.activations.length, lastTargets: last?.targetIds ?? null, lastWeapon: last?.weaponId ?? last?.weapon ?? null, contacts: f.contacts.length, d: t ? Math.round(Math.hypot(t.x - a.x, t.z - a.z) * 10) / 10 : null, dy: t ? Math.round((t.y - a.y) * 10) / 10 : null,
          aim: t ? Math.round(Math.cos(a.facing - Math.atan2(t.x - a.x, t.z - a.z)) * 100) / 100 : null, cloaked: a.cloaked, subject: q.subjects().some(item => item.id === "person:" + id)}; }, target.id);
      tried.blows.push({...state, health01: after?.health01 ?? null, ...feel});
    }
    lines = [...new Set([...lines, ...await watchLog(1.5, seen => seen.some(line => line.includes("Embuscade d’en haut")))])];
    tried.after = after; tried.lines = lines.slice(-4);
    const line = lines.find(item => item.includes("Embuscade d’en haut")) ?? null;
    if (!line) continue;
    rec.line = line; rec.target = tried.target; rec.before = before; rec.after = after;
    rec.firstBlow = before && after ? round((before.health01 - (after.dead ? 0 : after.health01)) * 100) / 100 : null;
    await shot(rec, "2-embuscade-frappe");
    // The next blow of the same weapon on the same person, if it stands: no ambush (re-armed 20 s later, from a perch).
    if (after && !after.dead) {
      await wait(900);
      await q((q, p) => { const a = q.actor(), t = q.people().find(item => item.id === p.id); if (t) a.facing = Math.atan2(t.x - a.x, t.z - a.z); }, target);
      const mid = await life(target.id);
      await press("e", 220); await wait(900);
      const last = await life(target.id);
      rec.secondBlow = mid && last ? round((mid.health01 - (last.dead ? 0 : last.health01)) * 100) / 100 : null;
      rec.secondBlowKilled = !!last?.dead;
      rec.ratio = rec.secondBlow > 0 && !last?.dead ? Math.round(rec.firstBlow / rec.secondBlow * 100) / 100 : null;
    }
    rec.honorLog = (await q(q => q.living()?.log ?? [])) ?? [];
  }
  rec.checks.perchoirTenu = rec.tries.some(t => t.perchoir);
  rec.checks.ligneEmbuscade = !!rec.line;
  rec.checks.proieTouchee = rec.firstBlow > 0;
  rec.factorExpected = PLAY.perchoir.frappe.degats;
  close(rec);
}

/** (3) The ship called from a written exit, its landing, the boarding for a lair. */
async function vaisseau(points) {
  const rec = report.scenes.vaisseau = {shots: [], checks: {}, hooks: ["setHour", "travel", "place", "calm", "profilePatch (un repaire découvert)", "bibleCommand board (embarquement)", "advance (seulement si noté `advanced`)", "bible (lecture)", "grille (lecture)"]};
  await q(q => q.setHour(11));
  const exit = points.find(p => p.id === "hc-bateau");
  await carry({x: exit.x, z: exit.z});
  const ship = () => q(q => { const b = q.bible(); return b ? {phase: b.runtime.travel.phase, pad: b.runtime.travel.pad, to: b.runtime.travel.to, until: b.runtime.travel.untilSeconds} : null; });
  rec.here = await q(q => q.grille().here.extraction); rec.hudBefore = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
  // No lair discovered on a new profile: the call is refused, with its reason.
  const lairsBefore = await q(q => q.profile()?.lairs ?? null);
  rec.lairsBefore = lairsBefore;
  await q(q => q.calm());
  await press("y");
  const refused = await watchLog(3, seen => seen.some(line => /repaire|vaisseau|Vaisseau/.test(line)));
  rec.firstCall = {lines: refused.filter(line => /repaire|vaisseau|Vaisseau/.test(line)), ship: await ship()};
  if (rec.firstCall.ship?.phase === "idle") {
    // The lair of the island is given as discovered, as a hunter who walked to it would have it.
    // The lair of Verdant (the ship lands at it; the aven of Halcyon Cay is closed to the ship: `ship: false`).
    const lair = TRAVEL.lairs.find(item => item.id === "verdant-chutes");
    await q((q, id) => { const profile = q.profile(); q.profilePatch({lairs: [...new Set([...(profile.lairs ?? []), id])]}); }, lair.id);
    rec.lairGiven = lair.id;
    await wait(600); await q(q => q.calm());
    await press("y");
    const called = await watchLog(4, async () => (await ship())?.phase !== "idle");
    rec.call = {lines: called.filter(line => /vaisseau|Vaisseau/.test(line)), ship: await ship()};
  } else rec.call = rec.firstCall;
  rec.checks.appelAccepte = rec.call.ship?.phase === "called" && rec.call.lines.some(line => line.includes("Vaisseau appelé"));
  rec.hudCalled = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
  await shot(rec, "3-vaisseau-appele");
  if (rec.checks.appelAccepte) {
    // The landing: waited for in real time, then by `advance` if the software renderer runs the clock too slowly.
    let state = await ship();
    for (let t = 0; t < 150 && state?.phase === "called"; t++) { await wait(1000); state = await ship(); }
    if (state?.phase === "called") { rec.advanced = true; for (let i = 0; i < 12 && state?.phase === "called"; i++) { await q(q => q.advance(5)); await wait(400); state = await ship(); } }
    rec.landed = state;
    rec.checks.pose = state?.phase === "landed" && !!state.pad && Math.hypot(state.pad.x - exit.x, state.pad.z - exit.z) <= PLAY.extraction.rayonMetres;
    await wait(1200); await shot(rec, "3-vaisseau-pose");
    rec.panel = await page.locator("[data-isles-ship],[data-isles-vaisseau]").first().textContent({timeout: 1000}).catch(() => null);
    if (rec.checks.pose) {
      const from = await q(q => { const a = q.actor(); return {x: a.x, z: a.z}; });
      await q((q, id) => q.bibleCommand({type: "board", lair: id}), rec.lairGiven ?? (rec.lairsBefore ?? [])[0]);
      const boarded = await watchLog(4, async () => (await ship())?.phase !== "landed");
      rec.board = {lines: boarded.slice(-4), ship: await ship()};
      let flying = await ship();
      for (let t = 0; t < 90 && flying?.phase === "flying"; t++) { await wait(1000); flying = await ship(); }
      if (flying?.phase === "flying") { rec.advancedFlight = true; for (let i = 0; i < 24 && flying?.phase === "flying"; i++) { await q(q => q.advance(5)); await wait(400); flying = await ship(); } }
      await wait(2500);
      const to = await q(q => { const a = q.actor(); return {x: a.x, z: a.z}; });
      rec.arrival = {ship: flying, from, to, moved: round(Math.hypot(to.x - from.x, to.z - from.z)), log: (await q(q => q.living()?.log ?? [])) ?? []};
      rec.checks.embarque = rec.board.ship?.phase === "flying" || rec.arrival.moved > 20;
      rec.checks.arrive = flying?.phase === "idle" && rec.arrival.moved > 20;
      await shot(rec, "3-vaisseau-arrivee");
    }
  }
  close(rec);
}

/** (4) The marks of the grid on the map of the island. */
async function carte(points) {
  const rec = report.scenes.carte = {shots: [], checks: {}, hooks: ["setHour", "travel", "place", "calm"]};
  await q(q => q.setHour(11));
  const exit = points.find(p => p.id === "hc-bateau");
  await carry({x: exit.x + 6, z: exit.z + 6});
  const expected = points.filter(p => p.island === "halcyon-cay" && p.joue && !p.procedural && (p.rubrique === "extraction" || (p.rubrique === "perchoirs" && p.precis)))
    .map(p => (p.rubrique === "extraction" ? "Extraction · " : "Perchoir · ") + p.label);
  rec.expected = expected;
  await press("m"); await wait(2500);
  const read = () => page.evaluate(() => {
    const marks = [...document.querySelectorAll("span[data-tone]")].filter(node => node.parentElement?.querySelector("canvas"));
    const box = marks[0]?.parentElement?.getBoundingClientRect();
    return {box: box ? {x: box.x, y: box.y, w: box.width, h: box.height} : null, marks: marks.map(node => { const r = node.getBoundingClientRect();
      return {tone: node.getAttribute("data-tone"), label: (node.textContent ?? "").trim(), x: Math.round(r.x), y: Math.round(r.y), inside: !!box && r.x >= box.x - 2 && r.y >= box.y - 2 && r.x <= box.x + box.width + 2 && r.y <= box.y + box.height + 2}; })};
  });
  const map = await read();
  rec.box = map.box; rec.total = map.marks.length;
  rec.grille = map.marks.filter(mark => mark.label.startsWith("Perchoir · ") || mark.label.startsWith("Extraction · "));
  rec.others = [...new Set(map.marks.filter(mark => !rec.grille.includes(mark)).map(mark => mark.tone))];
  const found = label => rec.grille.find(mark => mark.label.startsWith(label));
  rec.missing = expected.filter(label => !found(label));
  rec.checks.carteOuverte = !!map.box;
  rec.checks.toutesLesMarques = expected.length > 0 && rec.missing.length === 0;
  rec.checks.tons = rec.grille.every(mark => mark.tone === (mark.label.startsWith("Extraction") ? "lair" : "site"));
  rec.checks.dansLaCarte = rec.grille.length > 0 && rec.grille.every(mark => mark.inside);
  await shot(rec, "4-carte-marques");
  // Another island: the marks of Halcyon Cay are gone (the marks are those of the island under the hunter).
  await press("m"); await wait(600);
  const verdant = points.find(p => p.island === "verdant" && p.rubrique === "extraction" && p.joue && !p.procedural) ?? points.find(p => p.island === "verdant");
  if (verdant) {
    await carry({x: verdant.x + 6, z: verdant.z + 6});
    await press("m"); await wait(2500);
    const other = await read();
    const labels = other.marks.map(mark => mark.label);
    rec.verdant = {grille: labels.filter(label => label.startsWith("Perchoir · ") || label.startsWith("Extraction · "))};
    rec.checks.marquesDeLIleSeulement = !expected.some(label => labels.some(item => item.startsWith(label))) || expected.every(label => rec.verdant.grille.some(item => item.startsWith(label)) === points.some(p => p.island === "verdant" && label.endsWith(p.label)));
    await shot(rec, "4-carte-verdant");
    await press("m"); await wait(400);
  }
  close(rec);
}

/** (5) The training hunter in a Chasse inversée that is watched, then an ordinary match. */
async function entrainement() {
  const rec = report.scenes.entrainement = {shots: [], checks: {}, hooks: ["training (lecture)", "actor (lecture)", "firstPerson (lecture)"], levels: {}};
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start-training]").first().waitFor({timeout: 60000});
  rec.menu = {lead: await page.locator("[data-isles-training-lead]").textContent(), buttons: await page.locator("[data-isles-start-training]").evaluateAll(nodes => nodes.map(node => ({id: node.getAttribute("data-isles-start-training"), label: node.textContent, title: node.getAttribute("title")})))};
  rec.checks.menu = rec.menu.buttons.map(b => b.id).join() === Object.keys(TRAIN.levels).join() && rec.menu.lead.includes(HOST.menu.lead);
  await page.locator("[data-isles-training-lead]").scrollIntoViewIfNeeded();
  await shot(rec, "5-entrainement-menu");
  for (const level of ["jeune-sang", "chasseur"]) {
    const run = rec.levels[level] = {intents: {}, keys: {}};
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.locator(`[data-isles-start-training=${level}]`).click({timeout: 60000});
    await page.waitForFunction(() => window.__islesV1?.training?.(), null, {timeout: 120000});
    await wait(1500);
    const read = () => q(q => { const t = q.training(), a = q.actor(); return t && {...t, humans: undefined, up: t.humans.filter(h => h.status === "active").length, down: t.humans.filter(h => h.status === "downed").length,
      taken: t.humans.filter(h => h.status === "trophy" || h.status === "dead").length, x: a.x, z: a.z, view: q.firstPerson().mode}; });
    const first = await read();
    run.first = first;
    run.chip = await page.locator("[data-isles-training]").first().textContent({timeout: 3000}).catch(() => null);
    await shot(rec, "5-entrainement-" + level + "-depart");
    // The keys of a player: move, strike, fire, cloak, trophy, duel. None may reach the hunter.
    const cloakedSeen = [];
    const pressAll = async () => { for (const key of ["w", "e", "f", "c", "t", "y", "Space"]) { await press(key, 120); cloakedSeen.push((await read())?.cloaked); } };
    await pressAll();
    const captured = new Set(); let last = first, wall = Date.now();
    while (Date.now() - wall < 420000) {
      const now = await read();
      if (!now) break;
      last = now;
      run.intents[now.intent] ??= round(now.time);
      const key = now.intent === "lame" || now.intent === "plasma" ? "combat" : now.intent === "trophée" ? "trophee" : now.intent === "approche" ? "approche" : null;
      if (key && !captured.has(key)) { captured.add(key); await shot(rec, "5-entrainement-" + level + "-" + key); if (key === "approche") await pressAll(); }
      if (now.outcome) break;
      await wait(350);
    }
    run.last = last; run.wallSeconds = Math.round((Date.now() - wall) / 1000);
    run.keys = {cloakedWhilePressing: cloakedSeen, view: last.view};
    await wait(800);
    run.outcomeDialog = await page.locator("[data-isles-outcome]").first().getAttribute("data-isles-outcome", {timeout: 4000}).catch(() => null);
    run.chipEnd = await page.locator("[data-isles-training]").first().getAttribute("data-isles-training", {timeout: 1500}).catch(() => null);
    await shot(rec, "5-entrainement-" + level + "-issue");
    run.checks = {
      puce: !!run.chip && run.chip.includes(TRAIN.levels[level].name) && run.chipEnd === level,
      ilJoue: Object.keys(run.intents).length >= 3 && last.coups + last.tirs > 0,
      issue: !!last.outcome && run.outcomeDialog === last.outcome.kind,
      sansFaute: last.outcome?.kind !== "faute" && last.faults === 0,
      vueDuDessus: last.view === "isometric",
      ...(TRAIN.levels[level].cloak ? {} : {camouflageJamais: cloakedSeen.every(value => value === false)}),
      ...(TRAIN.levels[level].plasma ? {} : {aucunTir: last.tirs === 0}),
    };
    for (const [name, value] of Object.entries(run.checks)) rec.checks[level + ":" + name] = value;
  }
  // The ordinary Chasse inversée is unchanged: no training hunter, and the keys move the hunter of the player.
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.locator("[data-isles-start=reverse]").click({timeout: 60000});
  await page.waitForFunction(() => window.__islesV1?.match?.(), null, {timeout: 120000});
  await wait(2500);
  const from = await q(q => { const a = q.actor(); return {x: a.x, z: a.z, training: q.training()}; });
  await press("w", 1500); await wait(300);
  const to = await q(q => { const a = q.actor(); return {x: a.x, z: a.z}; });
  rec.ordinary = {training: from.training, moved: round(Math.hypot(to.x - from.x, to.z - from.z)), chip: await page.locator("[data-isles-training]").count()};
  rec.checks.chasseOrdinaireInchangee = from.training === null && rec.ordinary.moved > 1 && rec.ordinary.chip === 0;
  await shot(rec, "5-chasse-ordinaire");
  close(rec);
}

try {
  browser = await chromium.launch({executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]});
  page = await browser.newPage({viewport: {width: 960, height: 540}, deviceScaleFactor: 1});
  page.on("pageerror", e => report.errors.push(e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) report.errors.push(m.text().slice(0, 200)); });
  const world = [["alarme", alarme], ["embuscade", embuscade], ["vaisseau", vaisseau], ["carte", carte]].filter(([id]) => want(id));
  for (const [id, scene] of world) {
    // A fresh world per scene: an alert, a kill or a flight of one scene must not weigh on the next.
    try { const points = await openWorld(); await scene(points); }
    catch (err) { (report.scenes[id] ??= {}).error = String(err?.message ?? err).slice(0, 400); console.log(id, report.scenes[id].error); }
  }
  if (want("entrainement")) { try { await entrainement(); } catch (err) { (report.scenes.entrainement ??= {}).error = String(err?.message ?? err).slice(0, 400); console.log("entrainement", report.scenes.entrainement.error); } }
} catch (err) { report.errors.push(String(err?.message ?? err).slice(0, 300)); }
finally {
  report.endedAt = new Date().toISOString();
  await writeFile(resolve(out, `verification${only ? "-" + [...only].join("_") : ""}.json`), JSON.stringify(report, null, 2));
  await browser?.close(); server.close();
}
