// Recette « Victoires jouées jusqu'au bout » · space battle → boarding → victory on the real game path (2026-12-06).
// Run from the repo root: `node scripts/qa-victories-space-v1.mjs` (port 3322).
// Real path: desktop Vite GameClient → Continue → clan ship → council → operations « Contrats » → accept « space-screening »
// → ClanShipSpaceEncounter « Piloter soi-même » → ClanShipSpaceBattleV1 flown with real keys (no pilotAssist: the prop is not
// reachable from the game path) → ClanShipBoardingHandoffV1 → ShipBoardingV1 (hunt engine) → debrief → orders replayed on the
// turn-based encounter → save (clanShipOperations) → council « DERNIER RAPPORT TACTIQUE ».
// Staging, named in the report: S0 fixture (historical Blooded profile, six recruits, clan ship aboard) with
// settings.huntAccessibility.ritualTiming = "unlimited". Only the defence fixture stages V1–V4. Attacks use read-only observations.
// The battle state is read (never written) from the React fiber tree to steer the ship.
import assert from "node:assert/strict";
import { completeBoardingAttack } from "./helpers/clan-space-boarding.mjs";
import { openRun, heroFixture, continueCampaign, walkTo, openOperations, huntReady, peek, stageHuntVictory, say } from "./qa-victories-lib-v1.mjs";

const port = Number(process.env.QA_PORT ?? 3322);
const CAMPAIGN = "yautja-long-hunt.save";
const CONTRACT = "space-screening";
const kill = setTimeout(() => { console.log("TIMEOUT"); process.exit(3); }, 960000);
const fixture = await heroFixture();
const save = structuredClone(fixture.save);
save.settings.huntAccessibility = { ...save.settings.huntAccessibility, ritualTiming: "unlimited" };
const report = {
  mission: "Combat spatial piloté → abordage → victoire, chemin de jeu réel", contract: CONTRACT,
  staging: ["S0 fixture " + fixture.sourcePath + " seeded at " + CAMPAIGN + " with settings.huntAccessibility.ritualTiming = \"unlimited\" (player accessibility option)."],
  notStaged: ["Contract accepted, pilot mode chosen and battle flown through the real UI and real keyboard events; pilotAssist not used (not reachable from ClanShipOperationsPanel)."],
  passed: false,
};
const run = await openRun({ port, reportName: "realtime-space-report.json", report, seed: { [CAMPAIGN]: JSON.stringify(save) } });
const { page, check, shot: capture, flush } = run;
const shot = (file, ...args) => capture("realtime-" + file, ...args);
const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), CAMPAIGN);
const summary = (s) => ({ revision: s.clanShipOperations.revision, active: s.clanShipOperations.activeContract?.contractId ?? null,
  encounter: s.clanShipOperations.spaceEncounter ? { status: s.clanShipOperations.spaceEncounter.status, turn: s.clanShipOperations.spaceEncounter.turn, history: s.clanShipOperations.spaceEncounter.history } : null,
  completed: s.clanShipOperations.completedContracts.map((item) => item.contractId), clanMarks: s.profile.clanMarks });
const readBattle = () => page.evaluate(() => {
  const roots = [...document.querySelectorAll("body, body > *")];
  const host = roots.find((element) => Object.keys(element).some((key) => key.startsWith("__reactContainer$")));
  if (!host) return null;
  const stack = [host[Object.keys(host).find((key) => key.startsWith("__reactContainer$"))]]; const seen = new Set(); let best = null;
  while (stack.length) {
    const fiber = stack.pop(); if (!fiber || seen.has(fiber)) continue; seen.add(fiber);
    for (let hook = fiber.memoizedState, guard = 0; hook && typeof hook === "object" && guard < 400; hook = hook.next, guard++) {
      for (const value of [hook.memoizedState, hook.memoizedState?.current]) {
        try { if (value && typeof value === "object" && value.player && value.enemy && value.scan && value.grapple && typeof value.tick === "number" && (!best || value.tick > best.tick)) best = value; } catch { /* foreign */ }
      }
    }
    if (fiber.child) stack.push(fiber.child); if (fiber.sibling) stack.push(fiber.sibling);
  }
  if (!best) return null; const p = best.player, e = best.enemy;
  return { time: best.time, outcome: best.outcome, px: p.x, py: p.y, pa: p.angle, pvx: p.vx, pvy: p.vy, hull: p.hull, energy: p.energy,
    ex: e.x, ey: e.y, evx: e.vx, evy: e.vy, eShield: e.shield, eState: e.state, cls: e.classId, scan: best.scan.level, gp: best.grapple.player };
});
/** Same helm as scripts/qa-space-battle-boarding-chain-v1.mjs: scan (R), close in (W/A/D/S), lances (F), plasma (Space), grapple (G). */
async function fly(maxMs) {
  const held = new Set(); const keysUsed = new Set(); const started = Date.now(); let lastSay = 0, shotLance = false;
  const hold = async (code, on) => { if (on && !held.has(code)) { held.add(code); keysUsed.add(code); await page.keyboard.down(code); } else if (!on && held.has(code)) { held.delete(code); await page.keyboard.up(code); } };
  for (;;) {
    const s = await readBattle();
    if (!s) { if (Date.now() - started > maxMs) return null; await page.waitForTimeout(100); continue; }
    if (s.outcome || Date.now() - started > maxMs) { for (const code of [...held]) await hold(code, false); return { ...s, keysUsed: [...keysUsed].sort() }; }
    const dx = s.ex - s.px, dy = s.ey - s.py, d = Math.hypot(dx, dy);
    const ax = dx + (s.evx - s.pvx) * 0.3, ay = dy + (s.evy - s.pvy) * 0.3;
    const bearing = Math.atan2(ay, ax) - s.pa, off = Math.atan2(Math.sin(bearing), Math.cos(bearing));
    const ready = s.eShield <= 0 && s.scan >= 2, live = s.eState !== "disabled" && s.eState !== "destroyed";
    const want = { KeyD: off > 0.1, KeyA: off < -0.1, KeyW: Math.abs(off) < 1.1 && d > (ready ? 95 : 150), KeyS: d < 70,
      KeyR: s.scan < 2 && d <= 640, KeyF: live && s.eShield > 0 && d < 200 && Math.abs(off) < 0.4,
      Space: live && s.eShield > 0 && d >= 200 && d < 560 && Math.abs(off) < 0.09 && s.scan >= 2 && s.energy > 45, KeyG: ready && d <= 150 };
    for (const [code, on] of Object.entries(want)) await hold(code, on);
    if (!shotLance && want.KeyF) { shotLance = true; await shot("space-03-combat-lances.png", "Combat piloté : lances à courte portée (F), contact analysé.", { t: s.time, scan: s.scan }); }
    if (Date.now() - lastSay > 6000) { lastSay = Date.now(); say(`battle t=${s.time.toFixed(0)} d=${d.toFixed(0)} hull=${s.hull.toFixed(0)} ${s.cls} ${s.eState} shield=${s.eShield.toFixed(0)} scan=${s.scan} grapple=${s.gp.toFixed(1)}`); }
    await page.waitForTimeout(25);
  }
}
try {
  await page.goto(run.url, { waitUntil: "domcontentloaded" });
  await continueCampaign(page);
  await walkTo(page, "conseil"); await openOperations(page);
  const before = summary(await stored()); report.before = before;
  await page.locator('[data-clan-operations-tab="contracts"]').click();
  await page.locator(`[data-clan-contract-card="${CONTRACT}"]`).click();
  await page.locator(`[data-clan-accept-contract="${CONTRACT}"]`).click();
  await page.waitForFunction(([k, id]) => JSON.parse(localStorage.getItem(k))?.clanShipOperations?.activeContract?.contractId === id, [CAMPAIGN, CONTRACT]);
  const pilot = page.locator('[data-clan-space-mode-choice="pilot"]');
  if (!await pilot.isVisible().catch(() => false)) {
    for (const tab of await page.locator("[data-clan-operations-tab]").all()) { await tab.click(); if (await pilot.isVisible().catch(() => false)) break; }
  }
  await pilot.waitFor({ timeout: 20000 });
  const accepted = summary(await stored()); report.accepted = accepted;
  await check("Contract accepted at the council: an active escort encounter is stored", accepted.active === CONTRACT && accepted.encounter?.status === "active", accepted);
  await shot("space-01-table-piloter.png", "Table d'ordres du contrat space-screening : « Piloter soi-même » / « Commander ».");
  await pilot.click();
  await page.locator("[data-space-battle-start]").waitFor();
  await shot("space-02-briefing-combat.png", "Briefing du combat piloté.");
  await page.locator("[data-space-battle-start]").click();
  await page.locator('[data-testid="clan-ship-space-battle-v1"][data-stage="play"]').waitFor();
  await page.locator('[data-testid="clan-ship-space-battle-v1"]').focus().catch(() => {});
  const battle = await fly(100000);
  report.battle = battle && { outcome: battle.outcome, enemyClass: battle.cls, seconds: Math.round(battle.time), hullLeft: Math.round(battle.hull), keysUsed: battle.keysUsed };
  const boarding = battle?.outcome === "boarding-attack" || battle?.outcome === "boarding-defence";
  await check("Piloted battle (real keyboard) ends in a boarding result", boarding, report.battle);
  await page.locator('[data-testid="clan-ship-space-battle-v1"][data-stage="debrief"]').waitFor();
  await shot("space-04-combat-debrief.png", "Compte rendu du combat piloté : " + battle?.outcome + ".");
  if (!boarding) throw new Error("battle ended in " + battle?.outcome);
  await page.locator("[data-space-battle-finish]").click();
  const handoff = page.locator("[data-clan-space-boarding]"); await handoff.waitFor();
  report.boardingDirection = await handoff.getAttribute("data-clan-space-boarding");
  const briefing = page.locator('[data-ship-boarding-v1="briefing"]'); await briefing.waitFor({ timeout: 90000 });
  report.boardingLevel = await briefing.getAttribute("data-level-id");
  await check("ClanShipBoardingHandoffV1 mounts the ShipBoardingV1 briefing", !!report.boardingLevel, { direction: report.boardingDirection, level: report.boardingLevel });
  await shot("space-05-abordage-briefing.png", "Passage de relais : briefing de l'abordage à pied.");
  await page.locator("[data-ship-boarding-start]").click();
  const begin = page.getByRole("button", { name: "Commencer la chasse", exact: true });
  await begin.waitFor({ timeout: 150000 }); await begin.click();
  await huntReady(page);
  report.huntStart = await peek(page); await flush();
  if (report.boardingDirection === "attack") {
    const canvas = await handoff.locator("canvas.hunt-canvas").elementHandle();
    const { journey } = await completeBoardingAttack({ page, scene: handoff, canvas,
      unchanged: async () => assert.deepEqual(summary(await stored()), accepted) });
    report.huntEnd = journey;
    await check("The same boarding returned to its hatch before the report",
      journey.phases.some(step => step.phase === "decision") && journey.phases.some(step => step.phase === "return"), journey);
  } else {
    assert.equal(report.boardingDirection, "defence");
    const done = async () => (await handoff.locator('[data-ship-boarding-v1="debrief"]').count()) > 0;
    const staged = await stageHuntVictory(page, { done, log: report.staging, maxMs: 120000, onStep: async (name, state) => {
      if (name === "target-down") await shot("space-06-abordage-cible-abattue.png", "Abordage : cible abattue (V2), phase " + state?.phase, state);
      if (name === "extraction") await shot("space-07-abordage-extraction.png", "Abordage : phase d'extraction (V4).", state);
    } });
    report.huntEnd = staged.last;
    await check("Staged boarding reaches the ShipBoardingV1 debrief", staged.ok, staged.last);
  }
  assert.deepEqual(summary(await stored()), accepted);
  const outcome = await handoff.locator('[data-ship-boarding-v1="debrief"]').getAttribute("data-outcome");
  assert.equal(outcome, report.boardingDirection === "attack" ? "captured" : "repelled");
  report.boardingOutcome = outcome;
  await shot("space-08-abordage-debrief.png", "Rapport de bord de l'abordage : " + outcome + ".");
  await check("Boarding won (captured / repelled)", outcome === "captured" || outcome === "repelled", outcome);
  await page.locator("[data-ship-boarding-continue]").click();
  await handoff.waitFor({ state: "detached", timeout: 30000 });
  await page.waitForFunction((k) => JSON.parse(localStorage.getItem(k))?.clanShipOperations?.spaceEncounter?.status !== "active", CAMPAIGN, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const after = summary(await stored()); report.after = after;
  const receipts = after.completed.filter((id) => id === CONTRACT).length;
  await check("Save: encounter status victory, contract completed once, clan marks rewarded", after.encounter?.status === "victory" && receipts === 1 && after.active === null && after.clanMarks > before.clanMarks,
    { encounter: after.encounter, receipts, marks: [before.clanMarks, after.clanMarks] });
  report.liveReport = (await page.locator("[data-clan-space-report]").first().innerText().catch(() => "")).slice(0, 800);
  await shot("space-09-rapport-tactique.png", "Conseil : « DERNIER RAPPORT TACTIQUE » après la victoire.");
  await check("Council shows the last tactical report of the won encounter", report.liveReport.length > 0, report.liveReport.slice(0, 200));
  // Reload: the result is read back from the save.
  await page.reload({ waitUntil: "domcontentloaded" });
  await continueCampaign(page); await walkTo(page, "conseil"); await openOperations(page);
  const reread = summary(await stored());
  report.reloadText = (await page.locator("[data-clan-space-report]").first().innerText().catch(() => "")).slice(0, 800);
  await shot("space-10-apres-rechargement.png", "Après rechargement : le rapport tactique et le contrat accompli sont relus de la sauvegarde.");
  await check("After reload: same save state, report still shown", JSON.stringify(reread) === JSON.stringify(after) && report.reloadText.length > 0, reread);
  report.passed = report.errors.length === 0 && report.checks.every((item) => item.passed);
} catch (error) {
  report.errors.push(String(error?.stack ?? error).slice(0, 1500));
  try { await shot("space-failure.png", "État au moment de l'erreur."); } catch { /* ignore */ }
} finally { await run.close(); clearTimeout(kill); say("DONE", report.passed, report.errors.slice(0, 2)); }
if (!report.passed) process.exitCode = 1;
