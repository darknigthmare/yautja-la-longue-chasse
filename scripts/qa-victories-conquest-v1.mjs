// Recette « Victoires jouées jusqu'au bout » · clan-war battle campaign (ClanWarConquestV1) action missions (2026-12-06).
// Run from the repo root: `QA_CASE=field-victory|field-retreat|command-victory|command-retreat timeout 290 node scripts/qa-victories-conquest-v1.mjs`
// (port 3323). Real path: desktop Vite GameClient → Continue → clan-ship council → war → « Campagnes de bataille » → declare war
// (random world) → a mission point → « Mener soi-même » (ClanWarFieldActionV1) or « Commander en temps réel » (ClanWarCommandV1)
// → debrief → « Consigner sur la table de guerre ». Checks the stored campaign (region %, point status/attempts, receipts) changes once.
// Staging, named in the report: S0 fixture with settings.huntAccessibility.ritualTiming = "unlimited"; field victory: hunt steps V1–V4
// through window.__HUNT_QA_EXPOSE__. Field retreat: real Escape → pause menu « Abandonner la chasse ». Command battle: no staging;
// played with real pointer and key events (minimap click, T, A, click on the objective); the simulation is read (never written)
// from the React fiber tree to choose the next objective, as the « deliberate » plan of tests/clan-war-command-v1.test.mjs.
import { openRun, heroFixture, continueCampaign, openWar, huntReady, peek, stageHuntVictory, say, until } from "./qa-victories-lib-v1.mjs";

const CASE = process.env.QA_CASE ?? "field-victory";
const [KIND, OUTCOME] = CASE.split("-");
const port = Number(process.env.QA_PORT ?? 3323);
const CAMPAIGN = "yautja-long-hunt.save";
const PREFIX = "yautja.clan-war.conquest.v1.";
const FIELD_MODES = ["v115-assault", "v114-line"];
const COMMAND_MODES = ["v114-rts", "v115-rts"];
const kill = setTimeout(() => { console.log("TIMEOUT"); process.exit(3); }, 284000);
const fixture = await heroFixture();
const save = structuredClone(fixture.save);
save.settings.huntAccessibility = { ...save.settings.huntAccessibility, ritualTiming: "unlimited" };
const report = { mission: "Campagne de bataille · mission d'action jouée jusqu'au bout", case: CASE,
  staging: ["S0 fixture " + fixture.sourcePath + " seeded at " + CAMPAIGN + " with settings.huntAccessibility.ritualTiming = \"unlimited\" (player accessibility option); no conquest archive (war declared in the run, random world)."],
  passed: false };
const run = await openRun({ port, reportName: `conquest-${CASE}-report.json`, report, seed: { [CAMPAIGN]: JSON.stringify(save) } });
const { page, check, shot, flush } = run;
const readCampaign = (clanId) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), PREFIX + clanId);
const pointView = (campaign, pointId) => { const region = campaign.regions.find((item) => item.points.some((point) => point.id === pointId));
  const point = region.points.find((item) => item.id === pointId);
  return { region: region.name, regionId: region.id, controlPercent: region.controlPercent, owner: region.owner, pointStatus: point.status, attempts: point.attempts,
    revision: campaign.revision, receipts: campaign.receipts.length, receiptsForPoint: campaign.receipts.filter((item) => item.startsWith(pointId + "#")).length, lastLog: campaign.log.at(-1)?.text ?? null }; };

/** Read-only: the ClanWarCommandV1 simulation state from the React fiber tree (newest tick). */
const readCommand = () => page.evaluate(() => {
  const host = [...document.querySelectorAll("body, body > *")].find((element) => Object.keys(element).some((key) => key.startsWith("__reactContainer$")));
  if (!host) return null;
  const stack = [host[Object.keys(host).find((key) => key.startsWith("__reactContainer$"))]]; const seen = new Set(); let best = null;
  while (stack.length) {
    const fiber = stack.pop(); if (!fiber || seen.has(fiber)) continue; seen.add(fiber);
    for (let hook = fiber.memoizedState, guard = 0; hook && typeof hook === "object" && guard < 400; hook = hook.next, guard++) {
      for (const value of [hook.memoizedState, hook.memoizedState?.current]) {
        try { if (value && typeof value === "object" && Array.isArray(value.squads) && Array.isArray(value.objectives) && value.ai && typeof value.time === "number" && (!best || value.time > best.time)) best = value; } catch { /* foreign */ }
      }
    }
    if (fiber.child) stack.push(fiber.child); if (fiber.sibling) stack.push(fiber.sibling);
  }
  if (!best) return null;
  return { time: best.time, outcome: best.outcome ?? null, reason: best.outcomeReason ?? null, phase: best.ai.phase,
    objectives: best.objectives.map((o) => ({ id: o.id, role: o.role, owner: o.owner, x: o.x, y: o.y })),
    allies: best.squads.filter((q) => q.side === "ally").map((q) => ({ id: q.id, status: q.status, x: q.x, y: q.y, order: q.order })),
    rivalsActive: best.squads.filter((q) => q.side === "rival" && q.status === "active").length };
});

async function playCommand(root, wantVictory) {
  const canvas = root.locator("canvas").first();
  const log = [];
  if (!wantVictory) {
    await page.waitForTimeout(4000);
    await shot(`conquest-${CASE}-02-bataille.png`, "Commandement en temps réel : bataille engagée avant le repli.", await readCommand());
    const sound = root.getByRole("button", { name: /Sonner le repli général|Confirmer le repli général/ });
    await sound.click(); await page.waitForTimeout(300); await sound.click();
    log.push("general retreat sounded (button pressed twice: sound + confirm)");
    for (const live = until(120000); live();) { const s = await readCommand(); if (s?.outcome) break; await page.waitForTimeout(1000); }
    return { state: await readCommand(), log };
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let lastSay = 0, shotMid = false;
  for (const live = until(205000); live();) {
    const s = await readCommand(); if (!s) { await page.waitForTimeout(500); continue; }
    if (s.outcome) return { state: s, log };
    const camp = s.objectives.find((o) => o.role === "allyCamp");
    const next = s.objectives.filter((o) => o.role === "field" && o.owner !== "ally").sort((a, b) => dist(a, camp) - dist(b, camp))[0];
    const stray = next ? s.allies.filter((q) => q.status === "active" && (q.order.type === "idle" || dist(q.order, next) > 3)) : [];
    if (next && stray.length) {
      const box = await canvas.boundingBox();
      const scale = box.width < 520 ? 2.4 : 4, mmX = box.width - 44 * scale - 8, mmY = 8;
      await page.mouse.click(box.x + mmX + next.x * scale, box.y + mmY + next.y * scale); // minimap: camera jumps to the objective
      await page.waitForTimeout(250);
      const [cx, cy, zoom] = (await canvas.getAttribute("data-camera")).split(",").map(Number);
      const sx = (next.x - cx) * zoom + box.width / 2, sy = (next.y - cy) * zoom + box.height / 2;
      await page.keyboard.press("t"); await page.keyboard.press("a");
      const onMinimap = sx >= mmX && sx <= mmX + 44 * scale && sy >= mmY && sy <= mmY + 28 * scale;
      if (sx > 4 && sy > 4 && sx < box.width - 4 && sy < box.height - 4 && !onMinimap) await page.mouse.click(box.x + sx, box.y + sy);
      else await page.keyboard.press("Enter");
      log.push(`t=${s.time.toFixed(0)}s attack-move ${stray.length} squads → ${next.id}`);
      if (!shotMid && s.time > 40) { shotMid = true; await shot(`conquest-${CASE}-02-bataille.png`, "Commandement en temps réel : escouades lancées sur " + next.id + ".", { time: s.time, objectives: s.objectives }); }
    }
    if (Date.now() - lastSay > 10000) { lastSay = Date.now(); say(`command t=${s.time.toFixed(0)} phase=${s.phase} objectives=${s.objectives.map((o) => o.id + ":" + o.owner).join(" ")} rivals=${s.rivalsActive}`); }
    await page.waitForTimeout(2500);
  }
  return { state: await readCommand(), log, timeout: true };
}

try {
  await page.goto(run.url, { waitUntil: "domcontentloaded" });
  await continueCampaign(page);
  const war = await openWar(page);
  await war.locator('[data-command-section="conquest"]').click();
  const table = page.locator('[data-testid="clan-war-conquest-v1"]'); await table.waitFor({ timeout: 60000 });
  const clanId = await table.locator("[data-conquest-clan][aria-pressed=\"true\"]").first().getAttribute("data-conquest-clan");
  await table.locator("[data-conquest-declare]").click();
  await table.locator("[data-conquest-point]").first().waitFor();
  await page.waitForFunction((key) => !!localStorage.getItem(key), PREFIX + clanId, { timeout: 30000 });
  const declared = await readCampaign(clanId);
  report.world = { clanId, planetId: declared.planetId, entropy: declared.entropy };
  const wanted = KIND === "field" ? FIELD_MODES : COMMAND_MODES;
  const candidates = declared.regions.flatMap((region) => region.points.filter((point) => wanted.includes(point.modeId)).map((point) => point.id));
  let pointId = null;
  for (const id of candidates) {
    // Points of one region can overlap on the map (pointer intercepted by a neighbour): select by keyboard (focus + Enter).
    await table.locator(`[data-conquest-point="${id}"]`).focus(); await page.keyboard.press("Enter");
    if (await table.locator("[data-conquest-launch]").isEnabled().catch(() => false)) { pointId = id; break; }
  }
  if (!pointId) throw new Error("no launchable point with modes " + wanted.join("/") + " in this world");
  const modeId = declared.regions.flatMap((region) => region.points).find((point) => point.id === pointId).modeId;
  const before = pointView(declared, pointId); report.point = { pointId, modeId }; report.before = before;
  await check("War declared; a launchable " + KIND + " point is selected", true, { ...report.point, ...before });
  await shot(`conquest-${CASE}-01-carte.png`, "Carte de campagne : point " + pointId + " (" + modeId + ") sélectionné, région " + before.region + " à " + before.controlPercent + " %.");
  await table.locator("[data-conquest-launch]").click();
  await page.locator(`[data-conquest-run="${pointId}"]`).waitFor();
  if (KIND === "field") {
    await page.locator('[data-conquest-field="field"]').click();
    const field = page.locator("[data-field-action]").first();
    await page.locator("[data-field-action-launch]").click({ timeout: 90000 });
    report.fieldKind = await field.getAttribute("data-field-action");
    await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click({ timeout: 150000 });
    await huntReady(page);
    report.huntStart = await peek(page); await flush();
    const done = async () => (await page.locator("[data-field-action-acknowledge]").count()) > 0;
    if (OUTCOME === "victory") {
      const staged = await stageHuntVictory(page, { done, log: report.staging, maxMs: 150000, onStep: async (name, state) => {
        if (name === "target-down") await shot(`conquest-${CASE}-02-cible-abattue.png`, "Action de terrain : cible abattue (V2), phase " + state?.phase, state);
        if (name === "extraction") await shot(`conquest-${CASE}-03-extraction.png`, "Action de terrain : phase d'extraction (V4).", state);
      } });
      report.huntEnd = staged.last;
      await check("Staged field victory reaches the debrief", staged.ok, staged.last);
    } else {
      await page.waitForTimeout(1500);
      await page.locator(".hunt-screen").first().focus().catch(() => {});
      await page.keyboard.press("Escape"); await page.waitForTimeout(800);
      report.afterEscape = { conquestRun: await page.locator(`[data-conquest-run="${pointId}"]`).count(), screen: await page.locator("main.game-shell[data-game-screen]").first().getAttribute("data-game-screen").catch(() => null) };
      await shot(`conquest-${CASE}-02-pause.png`, "Échap dans l'action de terrain : menu de pause de la chasse.", report.afterEscape);
      await check("Escape inside the battle-campaign field action opens the hunt pause, the mission stays mounted", report.afterEscape.conquestRun === 1, report.afterEscape);
      await page.getByRole("button", { name: /Abandonner|Quitter la chasse|Battre en retraite|Se retirer/ }).first().click({ timeout: 15000 });
      await page.waitForTimeout(600);
      const confirm = page.getByRole("button", { name: /^Confirmer|^Abandonner/ }).first(); if (await confirm.count() && await confirm.isVisible()) await confirm.click().catch(() => {});
      await page.locator("[data-field-action-acknowledge]").waitFor({ timeout: 30000 });
    }
    const outcome = await page.locator("[data-field-action-outcome]").first().getAttribute("data-field-action-outcome");
    report.debriefOutcome = outcome;
    await shot(`conquest-${CASE}-04-debrief.png`, "Débrief de l'action de terrain : « " + outcome + " ».");
    await check(`Field debrief outcome is ${OUTCOME}`, outcome === OUTCOME, outcome);
    await page.locator("[data-field-action-acknowledge]").click();
  } else {
    await page.locator('[data-conquest-rts="command"]').click();
    const root = page.locator('[data-testid="clan-war-command-v1"]'); await root.waitFor({ timeout: 60000 });
    await root.getByRole("button", { name: "Prendre le commandement", exact: true }).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="clan-war-command-v1"]')?.getAttribute("data-stage") === "play");
    const played = await playCommand(root, OUTCOME === "victory");
    report.command = { outcome: played.state?.outcome, reason: played.state?.reason, simSeconds: Math.round(played.state?.time ?? 0), objectives: played.state?.objectives?.map((o) => o.id + ":" + o.owner), timeout: !!played.timeout, orders: played.log };
    await flush();
    await check(`Command battle ends in ${OUTCOME}`, played.state?.outcome === OUTCOME, report.command);
    await root.locator('[data-stage="debrief"], [data-outcome]').first().waitFor({ timeout: 20000 }).catch(() => {});
    await shot(`conquest-${CASE}-04-debrief.png`, "Compte rendu de la bataille commandée : « " + played.state?.outcome + " ».", report.command);
    await root.getByRole("button", { name: "Rendre compte au conseil", exact: true }).click();
  }
  const conclusion = page.locator("[data-conquest-outcome]");
  await conclusion.waitFor({ timeout: 30000 });
  report.conclusion = await conclusion.getAttribute("data-conquest-outcome");
  await check(`Runner conclusion shows ${OUTCOME}`, report.conclusion === OUTCOME, report.conclusion);
  const pending = pointView(await readCampaign(clanId), pointId);
  await check("Nothing recorded before « Consigner »", JSON.stringify(pending) === JSON.stringify(before), pending);
  await page.locator("[data-conquest-record]").click();
  await page.waitForFunction(([key, rev]) => (JSON.parse(localStorage.getItem(key) ?? "null")?.revision ?? 0) > rev, [PREFIX + clanId, before.revision], { timeout: 30000 });
  await page.waitForTimeout(2000);
  const after = pointView(await readCampaign(clanId), pointId); report.after = after;
  report.notice = await page.locator('[data-testid="clan-war-conquest-v1"] [role="status"]').first().innerText().catch(() => null);
  const once = after.attempts === before.attempts + 1 && after.receiptsForPoint === before.receiptsForPoint + 1 && after.revision === before.revision + 1;
  if (OUTCOME === "victory") await check("Victory recorded once: point done, region control up, one receipt", once && after.pointStatus === "done" && after.controlPercent > before.controlPercent, { before, after });
  else await check("Retreat recorded once: point not done, region control unchanged, one receipt", once && after.pointStatus !== "done" && after.controlPercent === before.controlPercent, { before, after });
  await table.locator(`[data-conquest-point="${pointId}"]`).scrollIntoViewIfNeeded().catch(() => {});
  await shot(`conquest-${CASE}-05-carte-apres.png`, "Carte de campagne après consignation : " + report.notice);
  const second = page.locator("[data-conquest-record]");
  await check("No second « Consigner » left after recording", await second.count() === 0, await second.count());
  report.passed = report.errors.length === 0 && report.checks.every((item) => item.passed);
} catch (error) {
  report.errors.push(String(error?.stack ?? error).slice(0, 1500));
  try { await shot(`conquest-${CASE}-failure.png`, "État au moment de l'erreur."); } catch { /* ignore */ }
} finally { await run.close(); clearTimeout(kill); say("DONE", CASE, report.passed, report.errors.slice(0, 2)); }
