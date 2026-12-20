#!/usr/bin/env node
/**
 * Story ISLES-LOT-AK — browser recipe of the gameplay lot: the ambush played from a perch, the ship line, the training levels.
 * The production IslesModeV1 is bundled with esbuild (tests/browser/isles-hud-aaa.fixture.tsx) and driven in headless
 * Chromium, as scripts/qa-isles-lot-ai-20261219.mjs. Seven scenes, each with assertions on the state of the game (not only a
 * capture), written in verification.json beside the captures:
 *   alarme           an alarm point of the grid rings when the hunter is seen within its radius;
 *   embuscade        the first blow from a perch of the grid on an armed adult who does not see the hunter, played with keys;
 *   embuscadeTemoin  an ordinary blow of the same weapon on another person of the same type, for the comparison of damage;
 *   reperage         the perches of the island and the armed adults near each (read-only);
 *   vaisseau         the context line through the phases of the ship, the key Y at a written exit, the boarding for a lair;
 *   carte            the map (M) of the island where the hunter stands (the marks of the grid are not drawn by this lot);
 *   entrainement     a Chasse inversée watched at each level, with the checks of the lot (cloak, no trophy under fire).
 * The hunter is carried by the QA hooks (window.__islesV1: travel, place, setHour, forceWeather, calm, profilePatch) ; the
 * gestures are keys (E, Y, M, C, W). Every hook used by a scene is listed in its record (`hooks`).
 * SwiftShader software rendering: the captures show the feature, not the player's performance. Assets missing from the
 * sparse checkout are served from `git show HEAD:public/...`.
 * Usage: [QA_PERCH=8.4-fanal] node scripts/qa-isles-lot-ak-20261220.mjs [scene ids, e.g. alarme,carte]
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
const out = resolve(root, "production/qa/evidence/isles-lot-ak-20261220");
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

const report = {story: "ISLES-LOT-AK", startedAt: new Date().toISOString(), viewport: "960x540@1", scenes: {}, errors: [],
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

/** Life of a person as people() gives it. */
const life = id => q((q, pid) => { const p = q.people().find(item => item.id === pid); return p ? {health01: p.health01, dead: p.dead, seeing: p.seeing, state: p.state, x: p.x, y: p.y, z: p.z} : null; }, id);
const hunterAt = () => q(q => { const a = q.actor(); return {x: a.x, y: a.y, z: a.z, facing: a.facing, grounded: a.grounded, climbing: a.climbing, cloaked: a.cloaked}; });
/** World direction of each move key, measured by pressing it on the ground (the view decides it, not the script). */
async function calibrate() {
  const axes = {};
  for (const key of ["w", "d"]) {
    const from = await hunterAt(); await press(key, 320); const to = await hunterAt();
    const dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz);
    axes[key] = len > 0.2 ? {x: dx / len, z: dz / len} : null;
  }
  return axes;
}
/** The move keys that go best towards (dx, dz), from the measured axes. */
function keysToward(axes, dx, dz) {
  const len = Math.hypot(dx, dz) || 1, f = (dx * axes.w.x + dz * axes.w.z) / len, r = (dx * axes.d.x + dz * axes.d.z) / len, keys = [];
  if (f > 0.38) keys.push("w"); else if (f < -0.38) keys.push("s");
  if (r > 0.38) keys.push("d"); else if (r < -0.38) keys.push("a");
  return keys;
}
const held = new Set();
async function hold(keys) {
  for (const key of [...held]) if (!keys.includes(key)) { await page.keyboard.up(key); held.delete(key); }
  for (const key of keys) if (!held.has(key)) { await page.keyboard.down(key); held.add(key); }
}
/** Walks (or runs) to within `reach` metres of a person with the move keys, then strikes (E). Returns what happened. */
async function closeAndStrike(axes, id, {run, seconds, reach = 2.1, clock0 = null}) {
  const trace = []; let struck = null, best = Infinity, stale = 0, side = 1; const wall = Date.now();
  while (Date.now() - wall < seconds * 1000) {
    // One read per step: the hunter, the prey, the perch, the clock, and anybody unarmed or a child within the blade's reach.
    const now = await q((q, pid) => { const a = q.actor(), all = q.people(), p = all.find(item => item.id === pid);
      return {a: {x: a.x, y: a.y, z: a.z, facing: a.facing, grounded: a.grounded, climbing: a.climbing}, t: p ? {health01: p.health01, dead: p.dead, seeing: p.seeing, x: p.x, y: p.y, z: p.z} : null,
        perched: !!q.grille().here.perchoir, clock: q.roomClock().simulationSeconds,
        bystander: all.some(o => !o.dead && !o.aboard && o.id !== pid && (!o.armed || o.minor) && Math.hypot(o.x - a.x, o.z - a.z) <= 4)}; }, id);
    const a = now.a, t = now.t; if (!t || t.dead) break;
    // The delay of the ambush runs from the last step on the perch (a leap that touches a top inside its hold is still on it).
    if (clock0 !== null && now.perched) clock0 = now.clock;
    const d = Math.hypot(t.x - a.x, t.z - a.z), aim = Math.cos(a.facing - Math.atan2(t.x - a.x, t.z - a.z));
    // Never a blow with somebody unarmed, or a child, within the blade's reach: the prey is left.
    if (d <= 6 && now.bystander) { await hold([]); trace.push({retenu: "personne sans arme ou enfant à portée de lame", d: round(d)}); break; }
    if (d <= reach && aim > 0.6 && Math.abs(t.y - a.y) < 1.5) {
      await hold([]);
      const before = t, at = await gameSeconds(), ready = await q(q => q.grille().embuscade);
      await page.keyboard.down("e"); await wait(90); await page.keyboard.up("e");
      const lines = await watchLog(0.75);
      const after = await life(id);
      struck = {d: round(d), aim: round(aim), dy: round(t.y - a.y), sincePerch: clock0 === null ? null : round(at - clock0), embuscadeArmee: ready, seeingBefore: before.seeing, before: before.health01, after: after?.dead ? 0 : after?.health01 ?? null, killed: !!after?.dead, lines};
      if (struck.after !== struck.before) break;
      trace.push({missed: struck}); struck = null; continue;
    }
    // Stuck against a trunk or a wall (no nearer for a few reads, or climbing it): a side step, as a player goes round.
    if (d < best - 0.25) { best = d; stale = 0; } else stale++;
    if (stale >= 4 || (a.climbing && d > reach)) {
      const dx = t.x - a.x, dz = t.z - a.z; await hold([...keysToward(axes, -dz * side + dx * 0.4, dx * side + dz * 0.4), ...(run ? ["Shift"] : [])]); await wait(420);
      stale = 0; best = Infinity; side = -side; if (trace.length < 40) trace.push({contourne: round(d), y: round(a.y)}); continue;
    }
    await hold([...keysToward(axes, t.x - a.x, t.z - a.z), ...(run && d > 5 ? ["Shift"] : [])]);
    if (trace.length < 40) trace.push({d: round(d), y: round(a.y), g: a.grounded});
    await wait(40);
  }
  await hold([]);
  return {struck, trace};
}
const calmFirst = p => (p.seeing ? 4 : 0) + (p.state === "idle" || p.state === "walk" ? 0 : 2);

/**
 * (2) Lot AK: the ambush played with the keys of the game. On the perch (cloak: C), the hunter waits for an armed adult who
 * does not see him within the reach of a leap; the leap (B held, direction keys, released) carries him off the perch; he
 * runs the last metres (move keys + Shift) and strikes (E) inside the delay. Hooks: the drop on the perch (`place`) when the
 * climb with the keys does not hold it, nothing else. The ordinary blow is measured in a fresh world by `embuscadeTemoin`.
 */
async function embuscade(points) {
  const rec = report.scenes.embuscade = {shots: [], checks: {}, hooks: ["setHour", "travel", "place (dépose près du perchoir, puis sur le perchoir si la montée aux touches échoue)", "calm (avant l’attente)", "grille (lecture)", "people (lecture)", "actor (lecture)"], tries: []};
  await q(q => q.setHour(11));
  const perches = points.filter(p => p.island === "halcyon-cay" && p.rubrique === "perchoirs" && p.joue && p.precis && !p.procedural).sort((a, b) => (b.id === (process.env.QA_PERCH ?? "hc-toits")) - (a.id === (process.env.QA_PERCH ?? "hc-toits")));
  rec.perches = perches.map(p => p.id);
  // The leap of the game (islesLeapV268: speed 10 to 18 m/s, rise 9 to 14 m/s by the charge; gravity of islesTuningV1.json).
  const TUNING = await data("islesTuningV1.json"), G = TUNING.movement.gravity, PREY = process.env.QA_PREY ?? "garde-prive";
  const leapMetres = (charge01, height) => { const up = 9 + 5 * charge01; return (10 + 8 * charge01) * (up + Math.sqrt(up * up + 2 * G * Math.max(0, height))) / G; };
  const LEAP = {charge: 0.65, maxMetres: Number(process.env.QA_LEAP ?? 40)};
  rec.delaiSecondes = PLAY.perchoir.frappe.delaiSecondes;
  for (let attempt = 0; attempt < Math.min(perches.length, Number(process.env.QA_PERCHES ?? 2)) && !rec.line; attempt++) {
    const perch = perches[attempt], tried = {perch: perch.id, ecrit: perch.hauteurMetres ?? null}; rec.tries.push(tried);
    // Beside the perch, on the ground: the keys are measured there, then the climb is tried with them.
    await carry({x: perch.x + 9, z: perch.z + 2});
    // Where the top is: the manor roofs stand beside the porch its anchor is under (survey of this lot).
    const roof = perch.id === "hc-toits" ? {x: perch.x, z: perch.z - 14} : {x: perch.x, z: perch.z};
    const axes = await calibrate(); tried.axes = axes;
    if (!axes.w || !axes.d) { tried.stop = "touches de déplacement sans effet"; continue; }
    // The climb: move keys towards the perch for a few seconds (a wall or a mast climbs when pushed).
    const climbWall = Date.now(); let top = null, climbed = false;
    while (Date.now() - climbWall < 9000) {
      const a = await hunterAt(); top = await q(q => q.grille().here.perchoir);
      if (top && !a.climbing && a.grounded) { climbed = true; break; }
      await hold(keysToward(axes, roof.x - a.x, roof.z - a.z)); await wait(90);
    }
    await hold([]); await wait(600);
    tried.apresMontee = await hunterAt(); climbed = climbed && !!(await q(q => q.grille().here.perchoir));
    tried.monteAuxTouches = climbed;
    if (!climbed) { await q((q, a) => q.place(a.x, a.z, a.y), {x: roof.x, z: roof.z, y: 80}); await wait(4500); }
    await q(q => q.calm()); await wait(400);
    const heldPerch = await q(q => { const g = q.grille(); return {perchoir: g.here.perchoir, embuscade: g.embuscade, ligne: g.ligne}; });
    tried.perchoir = heldPerch.perchoir ? {id: heldPerch.perchoir.id, hauteur: round(heldPerch.perchoir.hauteur ?? NaN)} : null; tried.ligne = heldPerch.ligne;
    if (!heldPerch.perchoir) continue;
    await press("c"); await wait(300);
    tried.cloaked = (await hunterAt()).cloaked;
    rec.perchLine = heldPerch.ligne; await shot(rec, "2-embuscade-perchoir");
    // The wait: an armed adult who does not see the hunter, within the reach of a leap, on ground near the level of the foot.
    const waitWall = Date.now(); let prey = null; tried.attente = [];
    while (Date.now() - waitWall < Number(process.env.QA_WAIT ?? 150) * 1000 && !prey) {
      const all = (await people()).filter(p => p.armed && !p.minor);
      const near = all.filter(p => p.type === PREY && p.d >= 3 && p.d <= LEAP.maxMetres && !p.seeing).sort((a, b) => calmFirst(a) - calmFirst(b) || a.d - b.d);
      // Nobody within a leap: the hunter walks on the top towards the nearest prey, never nearer than 6 m to the edge of the hold.
      const far = all.filter(p => p.type === PREY && !p.seeing)[0], me = await hunterAt();
      if (!near.length && far && perch.demi) {
        const keys = keysToward(axes, far.x - me.x, far.z - me.z), step = {x: 0, z: 0};
        for (const key of keys) { const axis = key === "w" || key === "s" ? axes.w : axes.d, sign = key === "w" || key === "d" ? 1 : -1; step.x += axis.x * sign * 2.5; step.z += axis.z * sign * 2.5; }
        if (Math.abs(me.x + step.x - perch.x) < perch.demi[0] - 6 - PLAY.perchoir.margeMetres && Math.abs(me.z + step.z - perch.z) < perch.demi[1] - 6 - PLAY.perchoir.margeMetres) { await hold(keys); await wait(450); await hold([]); tried.marcheSurLeToit = (tried.marcheSurLeToit ?? 0) + 1; }
      }
      if (tried.attente.length < 30) tried.attente.push({t: Math.round((Date.now() - waitWall) / 1000), armes: all.length, plusProche: all[0] ? round(all[0].d) : null, voient: all.filter(p => p.seeing).length});
      if (!(await q(q => q.grille().here.perchoir))) { tried.stop = "perchoir perdu pendant l’attente"; break; }
      prey = near[0] ?? null;
      if (!prey) await wait(1500);
    }
    tried.attenduSecondes = Math.round((Date.now() - waitWall) / 1000);
    if (!prey) { tried.stop ??= "aucune proie armée à portée de bond pendant l’attente"; continue; }
    tried.target = {id: prey.id, type: prey.type, label: prey.label, d: round(prey.d), seeing: prey.seeing, state: prey.state, health01: prey.health01, y: round(prey.y), dx: Math.round(prey.x - perch.x), dz: Math.round(prey.z - perch.z)};
    tried.gardes = (await people()).filter(p => p.type === PREY).slice(0, 8).map(p => ({d: round(p.d), y: round(p.y), dx: Math.round(p.x - perch.x), dz: Math.round(p.z - perch.z), voit: p.seeing}));
    // The leap: B held (charge by the distance), direction keys towards the prey, B released.
    const from = await hunterAt();
    let charge01 = 1; for (let c = 0; c <= 1.001; c += 0.05) if (leapMetres(c, heldPerch.perchoir.hauteur) >= prey.d - 2) { charge01 = c; break; }
    await page.keyboard.down("b"); await wait(60);
    await hold(keysToward(axes, prey.x - from.x, prey.z - from.z));
    await wait(Math.round(LEAP.charge * 1000 * charge01) + 80);
    const clock0 = await gameSeconds();
    await page.keyboard.up("b");
    // In the air, then on the ground: the last metres with the move keys, the blow with E.
    let left = null;
    for (let i = 0; i < 40; i++) { const a = await hunterAt(); if (!a.grounded || Math.hypot(a.x - from.x, a.z - from.z) > 1.5) { left = a; break; } await wait(50); }
    tried.bond = {charge01: round(charge01), parti: !!left, porteeCalculee: round(leapMetres(charge01, heldPerch.perchoir.hauteur))};
    const chase = await closeAndStrike(axes, prey.id, {run: true, seconds: 9, clock0});
    const landed = await hunterAt();
    tried.bond.reception = {metresDuPerchoir: round(Math.hypot(landed.x - from.x, landed.z - from.z)), y: round(landed.y)};
    tried.trace = chase.trace; tried.frappe = chase.struck;
    tried.message = await q(q => q.living()?.log ?? []);
    if (!chase.struck) { tried.stop = "la proie n’a pas été touchée"; continue; }
    const line = chase.struck.lines.find(item => item.includes("Embuscade d’en haut")) ?? null;
    rec.target = tried.target; rec.frappe = chase.struck; rec.line = line;
    rec.firstBlow01 = round((chase.struck.before - chase.struck.after) * 1000) / 1000;
    await shot(rec, "2-embuscade-frappe");
  }
  rec.checks.perchoirTenu = rec.tries.some(t => t.perchoir);
  rec.checks.bondJoue = rec.tries.some(t => t.bond?.parti);
  rec.checks.proieTouchee = rec.firstBlow01 > 0;
  rec.checks.ligneEmbuscade = !!rec.line;
  rec.checks.dansLeDelai = !!rec.frappe && rec.frappe.sincePerch <= PLAY.perchoir.frappe.delaiSecondes;
  rec.factorExpected = PLAY.perchoir.frappe.degats;
  close(rec);
}

/** (2 bis) The ordinary blow of the same weapon, in a fresh world, on a prey of the same type at full life: no perch held. */
async function embuscadeTemoin() {
  const rec = report.scenes.embuscadeTemoin = {shots: [], checks: {}, hooks: ["setHour", "travel", "place (dépose à une quinzaine de mètres de la proie)", "calm", "people (lecture)", "actor (lecture)"]};
  const type = report.scenes.embuscade?.target?.type ?? process.env.QA_PREY ?? "garde-prive";
  await q(q => q.setHour(11));
  const perch = (await q(q => q.grille().points)).find(p => p.id === (process.env.QA_PERCH ?? "hc-toits"));
  await carry({x: perch.x + 9, z: perch.z + 2});
  const axes = await calibrate();
  rec.embuscadeArmee = await q(q => q.grille().embuscade);
  await press("c"); await wait(300);
  const prey = (await people()).filter(p => p.armed && !p.minor && p.type === type && p.health01 === 1).sort((a, b) => calmFirst(a) - calmFirst(b) || a.d - b.d)[0];
  rec.target = prey ? {id: prey.id, type: prey.type, label: prey.label, d: round(prey.d), seeing: prey.seeing, health01: prey.health01} : null;
  if (prey) {
    if (prey.d > 18) { const back = {x: prey.x - Math.sin(prey.yaw) * 12, z: prey.z - Math.cos(prey.yaw) * 12}; await q((q, a) => q.place(a.x, a.z, a.y), {...back, y: await groundAt(back.x, back.z)}); await wait(700); }
    const chase = await closeAndStrike(axes, prey.id, {run: true, seconds: 14});
    rec.frappe = chase.struck; rec.trace = chase.trace.slice(0, 12);
    if (chase.struck) rec.blow01 = round((chase.struck.before - chase.struck.after) * 1000) / 1000;
    await shot(rec, "2-embuscade-temoin");
  }
  const first = report.scenes.embuscade?.firstBlow01 ?? null;
  rec.embuscade01 = first; rec.ratio = first && rec.blow01 ? Math.round(first / rec.blow01 * 100) / 100 : null;
  rec.checks.coupOrdinaire = rec.blow01 > 0 && !rec.frappe?.lines.some(line => line.includes("Embuscade"));
  rec.checks.memeType = !!rec.target && (!report.scenes.embuscade?.target || rec.target.type === report.scenes.embuscade.target.type);
  rec.checks.facteur = rec.ratio !== null && Math.abs(rec.ratio - PLAY.perchoir.frappe.degats) <= 0.03;
  close(rec);
}

/** (2 ter) Survey of the perches of Halcyon Cay: armed adults around each, by distance to its centre (cause of an ambush that cannot be played). */
async function reperage(points) {
  const rec = report.scenes.reperage = {shots: [], checks: {}, hooks: ["setHour", "travel", "place", "calm", "people (lecture)", "grille (lecture)"], perches: []};
  await q(q => q.setHour(11));
  for (const perch of points.filter(p => p.island === "halcyon-cay" && p.rubrique === "perchoirs" && p.joue && p.precis && !p.procedural && (!process.env.QA_ONLY || p.id === process.env.QA_ONLY))) {
    await carry({x: perch.x + 9, z: perch.z + 2}, 0, 3500);
    const samples = [];
    for (let i = 0; i < Number(process.env.QA_SURVEY ?? 6); i++) {
      const armed = (await people()).filter(p => p.armed && !p.minor).map(p => ({id: p.id, type: p.type, d: Math.round(Math.hypot(p.x - perch.x, p.z - perch.z)), y: Math.round(p.y)})).sort((a, b) => a.d - b.d);
      samples.push(armed.slice(0, 4)); await wait(5000);
    }
    const a = await hunterAt();
    rec.perches.push({id: perch.id, label: perch.label, forme: perch.forme, rayon: perch.rayon, demi: perch.demi ?? null, ecrit: perch.hauteurMetres ?? null, x: Math.round(perch.x), z: Math.round(perch.z), solPied: round(a.y),
      tenuAuPied: !!(await q(q => q.grille().here.perchoir)), plusProches: samples.map(list => list.map(p => p.type + " " + p.d + " m (y " + p.y + ")").join(" ; "))});
  }
  // The relief around the manor roofs, every 4 m (heights above the lowest sample): where its tops really are.
  const roofs = points.find(p => p.id === "hc-toits");
  if (roofs && process.env.QA_RELIEF) {
    await carry({x: roofs.x + 9, z: roofs.z + 2}, 0, 3500);
    const span = Number(process.env.QA_RELIEF), rows = [];
    for (let dz = -span; dz <= span; dz += 4) { const row = []; for (let dx = -span; dx <= span; dx += 4) row.push(Math.round(await groundAt(roofs.x + dx, roofs.z + dz))); rows.push(row); }
    const low = Math.min(...rows.flat());
    rec.relief = {centre: {x: Math.round(roofs.x), z: Math.round(roofs.z)}, pasMetres: 4, demiMetres: span, sol: low, lignes: rows.map(row => row.map(h => (h - low).toString(36)).join(""))};
  }
  rec.checks.fait = rec.perches.length > 0;
  close(rec);
}

/** (3) The ship called from a written exit, its landing, the boarding for a lair. */
async function vaisseau(points) {
  const rec = report.scenes.vaisseau = {shots: [], checks: {}, hooks: ["setHour", "travel", "place", "calm", "profilePatch (un repaire découvert)", "advance (seulement si noté `advanced`)", "bible (lecture)", "grille (lecture)"]};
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
    // The wait is kept quiet with the `calm` hook (a soldier who spots the hunter sends the ship away: seen in a first run of this lot).
    for (let t = 0; t < 150 && state?.phase === "called"; t++) { await wait(1000); await q(q => q.calm()); state = await ship(); }
    if (state?.phase === "called") { rec.advanced = true; for (let i = 0; i < 12 && state?.phase === "called"; i++) { await q(q => q.advance(5)); await wait(400); state = await ship(); } }
    rec.landed = state;
    rec.checks.pose = state?.phase === "landed" && !!state.pad && Math.hypot(state.pad.x - exit.x, state.pad.z - exit.z) <= PLAY.extraction.rayonMetres;
    await wait(1200);
    // Lot AK: ship landed, the context line no longer offers the call; it says what the key does now.
    rec.hudLanded = await page.locator("[data-isles-grille]").first().textContent({timeout: 1500}).catch(() => null);
    rec.logLanded = (await q(q => q.living()?.log ?? [])) ?? [];
    rec.checks.ligneAppelSuitLeVaisseau = !!rec.hudCalled && !rec.hudCalled.includes("appeler le vaisseau") && rec.hudCalled.includes(PLAY.extraction.vaisseau.appele.split("{")[0]);
    rec.checks.lignePoseSansAppel = !!rec.hudLanded && !rec.hudLanded.includes("appeler le vaisseau") && rec.hudLanded.includes(PLAY.extraction.touche + " : monter à bord");
    await shot(rec, "3-vaisseau-pose");
    rec.panel = await page.locator("[data-isles-ship],[data-isles-vaisseau]").first().textContent({timeout: 1000}).catch(() => null);
    if (rec.checks.pose) {
      const from = await q(q => { const a = q.actor(); return {x: a.x, z: a.z}; });
      // Lot AK: boarding with the key the line names (one lair discovered), not with the `bibleCommand` hook.
      await press("y");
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
  for (const level of ["jeune-sang", "chasseur", "ancien"]) {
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
    // Lot AK: the cloak during the approach, and a trophy held less than `trophyCalmSeconds` after a hit (never, at any level).
    let health = first.health, hurtAt = -Infinity; run.lotAK = {approche: 0, approcheCamoufle: 0, patrouilleCamoufle: 0, patrouille: 0, tropheeLectures: 0, tropheeSousLeFeu: 0, attenteLectures: 0};
    while (Date.now() - wall < 420000) {
      const now = await read();
      if (!now) break;
      last = now;
      run.intents[now.intent] ??= round(now.time);
      if (now.health < health) hurtAt = now.time; health = now.health;
      if (now.intent === "approche") { run.lotAK.approche++; if (now.cloaked) run.lotAK.approcheCamoufle++; }
      if (now.intent === "patrouille") { run.lotAK.patrouille++; if (now.cloaked) run.lotAK.patrouilleCamoufle++; }
      if (now.intent === "attente") run.lotAK.attenteLectures++;
      if (now.intent === "trophée") { run.lotAK.tropheeLectures++; if (now.time - hurtAt < TRAIN.trophyCalmSeconds) run.lotAK.tropheeSousLeFeu++; }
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
      ...(TRAIN.levels[level].cloak ? {seCamoufle: run.lotAK.patrouilleCamoufle + run.lotAK.approcheCamoufle > 0} : {camouflageJamais: cloakedSeen.every(value => value === false)}),
      aucunTropheeSousLeFeu: run.lotAK.tropheeSousLeFeu === 0,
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
  const world = [["alarme", alarme], ["embuscade", embuscade], ["embuscadeTemoin", embuscadeTemoin], ...(only?.has("reperage") ? [["reperage", reperage]] : []), ["vaisseau", vaisseau], ["carte", carte]].filter(([id]) => want(id));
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
