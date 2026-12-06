// Recette « Victoires jouées jusqu'au bout » · Outer Ops sortie led in person, played to its end (2026-12-06).
// Run from the repo root: `QA_CASE=victory|defeat|reload timeout 290 node scripts/qa-victories-outer-v1.mjs` (port 3324).
// Starts from scripts/qa-bible-missions-outer-v1.mjs (retreat case): same fixture, same real UI path
// (Continue → clan-ship council → war → Bible V6 front → one Outer Ops recon order → Transmissions → « Mener la sortie en personne »).
// Staging, all named in the report: S0 (fixture) settings.huntAccessibility.ritualTiming = "unlimited" (player option);
// browser clock paused (page.clock.pauseAt) between the dispatch and the lead click so that the 40 s order is still open at ~2 fps;
// hunt steps V1–V4 (victory) or D1 (defeat) through window.__HUNT_QA_EXPOSE__ (scripts/qa-victories-lib-v1.mjs).
// Case reload: page.reload() during the sortie, then the real UI again; observes what happens to the order and its timer.
import { resolve } from "node:path";
import { openRun, heroFixture, continueCampaign, openWar, huntReady, peek, stageHuntVictory, stageHuntDefeat, say, OUT } from "./qa-victories-lib-v1.mjs";

const CASE = process.env.QA_CASE ?? "victory";
const port = Number(process.env.QA_PORT ?? 3324);
const KEY = "yautja.clan-war.v115.operations.fenced.v2";
const CAMPAIGN = "yautja-long-hunt.save";
const TARGET = process.env.QA_OUTER_TARGET ?? "W3-K02";
const kill = setTimeout(() => { console.log("TIMEOUT"); process.exit(3); }, 284000);
const fixture = await heroFixture();
const save = structuredClone(fixture.save);
save.settings.huntAccessibility = { ...save.settings.huntAccessibility, ritualTiming: "unlimited" };
const report = {
  mission: "Outer Ops · sortie menée en personne jouée jusqu'au bout", case: CASE, target: TARGET,
  staging: [
    "S0 fixture " + fixture.sourcePath + " seeded at " + CAMPAIGN + " with settings.huntAccessibility.ritualTiming = \"unlimited\" (player accessibility option); no V115 archive.",
    "S1 browser clock (page.clock) paused between the order dispatch and the lead click, resumed for the hunt.",
  ],
  passed: false,
};
const run = await openRun({ port, reportName: `outer-${CASE}-report.json`, report, seed: { [CAMPAIGN]: JSON.stringify(save) } });
const { page, check, shot, flush } = run;
const raw = () => page.evaluate((k) => localStorage.getItem(k), KEY);
const read = async () => JSON.parse(await raw() ?? "null");
const teamsOf = (state, ids) => state.teams.filter((team) => ids.includes(team.id)).map((team) => ({ id: team.id, xp: team.xp ?? team.experience ?? null,
  members: team.members.map((member) => ({ id: member.id, status: member.status, xp: member.xp ?? member.experience ?? null, rank: member.rank ?? null })) }));
try {
  await page.clock.install();
  await page.goto(run.url, { waitUntil: "domcontentloaded" });
  await continueCampaign(page);
  const war = await openWar(page);
  await war.locator('[data-command-section="bible"]').click();
  await war.locator('[data-war-tool-group="front"]').click();
  const ops = war.locator('[data-testid="clan-operations-v115"]'); await ops.waitFor({ timeout: 60000 });
  await page.waitForFunction((k) => { try { return Array.isArray(JSON.parse(localStorage.getItem(k) ?? "null")?.outer); } catch { return false; } }, KEY, { timeout: 30000 }).catch(() => {});
  await ops.locator('[data-war-mode-card="outer"]').click();
  const dialog = page.getByRole("dialog", { name: "Préparer un mandat", exact: true }); await dialog.waitFor();
  await dialog.locator('[data-war-briefing-step-button="target"]').click();
  await dialog.getByRole("combobox", { name: "Territoire de la Bible V6", exact: true }).selectOption(TARGET);
  await dialog.locator('[data-war-briefing-step-button="teams"]').click();
  const choices = dialog.locator('[data-war-briefing-panel="teams"] input[type="checkbox"]');
  for (const choice of await choices.all()) if (await choice.isChecked()) await choice.uncheck();
  for (const choice of await choices.all()) if (await choice.isEnabled()) { await choice.check(); break; }
  const recon = dialog.locator('[data-war-outer-focus="recon"]'); if (await recon.count()) await recon.click().catch(() => {});
  await dialog.getByRole("button", { name: /^Lancer :/ }).click(); await dialog.waitFor({ state: "hidden" });
  await page.waitForFunction((k) => { try { return JSON.parse(localStorage.getItem(k)).outer.length === 1; } catch { return false; } }, KEY);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 20));
  const started = await read(); const order = started.outer[0];
  report.order = { id: order.id, focus: order.focus, targetId: order.targetId, teamIds: order.teamIds, startedAt: order.startedAt, dueAt: order.dueAt };
  report.before = { reports: started.reports.length, intelIds: started.intelIds, teams: teamsOf(started, order.teamIds) };
  await check("One outer recon order dispatched, 40 s to its report", started.outer.length === 1 && order.focus === "recon" && order.dueAt - order.startedAt === 40000, report.order);
  await ops.locator('[data-war-command="outer"]').click();
  await page.getByRole("dialog", { name: "Transmissions des détachements", exact: true }).waitFor();
  const lead = page.locator('[data-war-outer-lead="' + order.id + '"]'); await lead.waitFor();
  report.ledAt = await page.evaluate(() => Date.now());
  await lead.click();
  await page.clock.resume();
  const field = page.locator('[data-war-realtime-run="field"]'); await field.waitFor({ timeout: 60000 });
  await field.locator("[data-field-action-launch]").waitFor({ timeout: 90000 });
  report.fieldKind = await field.locator("[data-field-action]").first().getAttribute("data-field-action");
  await field.locator("[data-field-action-launch]").click();
  await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click({ timeout: 150000 });
  await huntReady(page);
  report.huntStart = await peek(page); await flush();
  await check("Order still open and no report while the sortie runs", (await read()).outer.length === 1 && (await read()).reports.length === started.reports.length, null);

  if (CASE === "reload") {
    await page.waitForTimeout(1500);
    await shot("outer-reload-01-sortie-en-cours.png", "Sortie en cours juste avant le rechargement.", await peek(page));
    const nowBefore = await page.evaluate(() => Date.now());
    report.reload = { nowBefore, dueAt: order.dueAt, msLeftBeforeReload: order.dueAt - nowBefore };
    await page.reload({ waitUntil: "domcontentloaded" });
    report.reload.nowAfterReload = await page.evaluate(() => Date.now());
    const afterReload = await read();
    report.reload.archiveAfterReload = { outer: afterReload.outer.map((item) => ({ id: item.id, dueAt: item.dueAt })), reports: afterReload.reports.filter((item) => item.id === order.id).length };
    await check("After reload: the order is still stored once, no report written by the reload", afterReload.outer.filter((item) => item.id === order.id).length === 1 && afterReload.reports.length === started.reports.length, report.reload.archiveAfterReload);
    await continueCampaign(page);
    const war2 = await openWar(page);
    await war2.locator('[data-command-section="bible"]').click();
    await war2.locator('[data-war-tool-group="front"]').click();
    const ops2 = war2.locator('[data-testid="clan-operations-v115"]'); await ops2.waitFor({ timeout: 60000 });
    await ops2.locator('[data-war-command="outer"]').click();
    await page.getByRole("dialog", { name: "Transmissions des détachements", exact: true }).waitFor();
    const dossier = page.locator('[data-war-outer-active-dossier="' + order.id + '"]');
    report.reload.dossierVisible = await dossier.count();
    report.reload.leadOffered = await page.locator('[data-war-outer-lead="' + order.id + '"]').count();
    report.reload.dossierText = (await dossier.innerText().catch(() => "")).slice(0, 400);
    report.reload.now = await page.evaluate(() => Date.now());
    await shot("outer-reload-02-transmissions-apres-rechargement.png", "Transmissions après rechargement : l'ordre est redevenu un ordre chronométré.", { now: report.reload.now, dueAt: order.dueAt });
    await check("After reload: the dossier shows the order again with its timer and the lead button", report.reload.dossierVisible === 1 && report.reload.leadOffered === 1, report.reload);
    // Let the delegated timer reach dueAt (clock still paused: jump past it, then let the 1 s interval run).
    await page.keyboard.press("Escape").catch(() => {});
    const jump = Math.max(0, order.dueAt - await page.evaluate(() => Date.now())) + 3000;
    report.reload.fastForwardMs = jump;
    await page.clock.fastForward(jump);
    await page.waitForFunction(([k, id]) => { try { return JSON.parse(localStorage.getItem(k)).reports.some((item) => item.id === id); } catch { return false; } }, [KEY, order.id], { timeout: 30000 });
    await page.waitForTimeout(3000);
    const settled = await read(); const mine = settled.reports.filter((item) => item.id === order.id);
    report.settledReport = mine[0] ?? null;
    report.after = { reports: settled.reports.length, intelIds: settled.intelIds, teams: teamsOf(settled, order.teamIds) };
    await check("After reload: the timer settles the order once (delegated report, no in-person source)", settled.outer.length === 0 && mine.length === 1 && !mine[0].sourceIds?.includes("CLAN-WAR-OUTER-REALTIME-V115"),
      { outer: settled.outer.length, count: mine.length, outcome: mine[0]?.outcome, sourceIds: mine[0]?.sourceIds });
    await page.locator('[data-war-command="reports"]').first().click().catch(() => {});
    await page.getByRole("dialog", { name: "Comptes rendus", exact: true }).waitFor({ timeout: 15000 }).catch(() => {});
    await shot("outer-reload-03-compte-rendu-delegue.png", "Comptes rendus : l'ordre réglé par le minuteur après le rechargement.");
  } else {
    const done = async () => (await field.locator("[data-field-action-acknowledge]").count()) > 0;
    const shots = { scanned: false };
    const onStep = async (name, state) => {
      if (name === "target-down") await shot(`outer-${CASE}-01-cible-abattue.png`, "Sortie : cible abattue (mise en scène V2), phase " + state?.phase, state);
      if (name === "rite") await shot(`outer-${CASE}-02-rite.png`, "Sortie : rite du trophée en cours (V3).", state);
      if (name === "extraction") await shot(`outer-${CASE}-03-extraction.png`, "Sortie : phase d'extraction (V4).", state);
      shots[name] = true;
    };
    if (CASE === "victory") {
      const staged = await stageHuntVictory(page, { done, log: report.staging, onStep, maxMs: 140000 });
      report.huntEnd = staged.last;
      await check("Staged victory reaches the field-action debrief", staged.ok, staged.last);
    } else {
      await page.waitForTimeout(800);
      await shot(`outer-${CASE}-01-sortie-en-cours.png`, "Sortie en cours avant la mise en scène D1.", await peek(page));
      const { failure, phase } = await stageHuntDefeat(page, { log: report.staging });
      await shot(`outer-${CASE}-02-signal-vital-perdu.png`, "Dialogue « Signal vital perdu » (phase " + phase + ").");
      await failure.click();
      await field.locator("[data-field-action-acknowledge]").waitFor({ timeout: 30000 });
    }
    const outcome = await field.locator("[data-field-action-outcome]").first().getAttribute("data-field-action-outcome");
    report.debriefOutcome = outcome;
    await shot(`outer-${CASE}-04-debrief.png`, "Débrief de la sortie : « " + outcome + " ».");
    await check(`Debrief outcome is ${CASE}`, outcome === CASE, outcome);
    report.ackAt = await page.evaluate(() => Date.now());
    await field.locator("[data-field-action-acknowledge]").click();
    await field.waitFor({ state: "detached", timeout: 30000 });
    await page.waitForFunction(([k, id]) => { try { return JSON.parse(localStorage.getItem(k)).reports.some((item) => item.id === id); } catch { return false; } }, [KEY, order.id], { timeout: 30000 });
    await page.waitForTimeout(2500);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 20));
    const settled = await read(); const mine = settled.reports.filter((item) => item.id === order.id);
    report.settledReport = mine[0] ?? null;
    report.after = { reports: settled.reports.length, intelIds: settled.intelIds, teams: teamsOf(settled, order.teamIds) };
    report.clockAtRecord = { ackAt: report.ackAt, dueAt: order.dueAt, pastDue: report.ackAt > order.dueAt };
    await check("Order closed once: outer empty, exactly one report with the order id, in-person source", settled.outer.length === 0 && mine.length === 1 && mine[0]?.sourceIds?.includes("CLAN-WAR-OUTER-REALTIME-V115"),
      { outer: settled.outer.length, count: mine.length, sourceIds: mine[0]?.sourceIds, ...report.clockAtRecord });
    await check(`Report outcome is ${CASE}`, mine[0]?.outcome === CASE, { outcome: mine[0]?.outcome, summary: mine[0]?.summary });
    const intelGained = settled.intelIds.includes(order.targetId) && !started.intelIds.includes(order.targetId);
    const teamsChanged = JSON.stringify(report.before.teams) !== JSON.stringify(report.after.teams);
    if (CASE === "victory") await check("Victory: recon intel on the target and team experience recorded", intelGained && teamsChanged, { intelGained, before: report.before.teams, after: report.after.teams });
    else await check("Defeat: no intel; one team member wounded; experience recorded", !intelGained && report.after.teams.some((team) => team.members.some((member) => member.status === "wounded")) && teamsChanged,
      { intelGained, before: report.before.teams, after: report.after.teams });
    const opsDone = page.locator('[data-testid="clan-operations-v115"]');
    await opsDone.locator('[data-war-command="reports"]').click();
    const reportsDialog = page.getByRole("dialog", { name: "Comptes rendus", exact: true }); await reportsDialog.waitFor();
    report.reportsText = (await reportsDialog.innerText()).slice(0, 1200);
    await shot(`outer-${CASE}-05-compte-rendu.png`, "Comptes rendus : rapport de la sortie menée en personne (" + CASE + ").");
    const before = await raw(); const nowBefore = await page.evaluate(() => Date.now());
    await page.clock.fastForward(Math.max(0, order.dueAt - nowBefore) + 5000); await page.clock.runFor(3000); await page.waitForTimeout(500);
    await check("Archive byte-identical after the clock passes dueAt again", before === await raw(), null);
  }
  report.passed = report.errors.length === 0 && report.checks.every((item) => item.passed);
} catch (error) {
  report.errors.push(String(error?.stack ?? error).slice(0, 1500));
  try { await run.shot(`outer-${CASE}-failure.png`, "État au moment de l'erreur."); } catch { /* ignore */ }
} finally { await run.close(); clearTimeout(kill); say("DONE", CASE, report.passed, report.errors.slice(0, 2)); say("report", resolve(OUT, `outer-${CASE}-report.json`)); }
