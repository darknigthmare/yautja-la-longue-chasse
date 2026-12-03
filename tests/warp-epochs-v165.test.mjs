import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

// V165 : boucle Warp W-02 (1629). Modules réels, aucun mock de logique de jeu.
const source = homeworldSceneSsrV78();
const warp = source.load("app/game/systems/warpEpochsV165.ts");
const { MISSIONS } = source.load("app/game/data.ts");
const { defaultSave, normalizeSave, parseSaveImport, exportSave, SAVE_VERSION } = source.load("app/game/save.ts");

const owner = "2026-11-20T10:00:00.000Z";
const full = { blooded: true, personalShip: true, adjutant: true };
const ok = update => { assert.equal(update.accepted, true, update.message); return update.state; };

function readyState() {
  let s = warp.createWarpEpochsV165(owner);
  s = ok(warp.startWarpCommonQuestV165(s, full, "stabilite"));
  for (const c of warp.WARP_COMPONENTS_V165) s = ok(warp.verifyWarpComponentV165(s, c.id, "reparer"));
  s = ok(warp.installWarpModuleV165(s, "marge"));
  return ok(warp.selectWarpBranchV165(s, "W-02"));
}
const huntResult = (outcome, extra = {}) => ({
  outcome, completedObjectiveIds: ["scan-vanguard", "recover-transponder", "defeat-vey", "extract-jungle-trophy"],
  kills: 6, trophyClaims: outcome === "success" ? [{ id: "claim-1" }] : [], completedAt: owner, ...extra,
});

test("accès refusé sans quête commune ni module, et sans Adjutant pour commencer", () => {
  const empty = warp.createWarpEpochsV165(owner);
  const ids = warp.evaluateWarpDepartureV165(empty, full).missing.map(m => m.id);
  assert(ids.includes("quest") && ids.includes("module"));
  assert.equal(warp.departWarpV165(empty, full).accepted, false);
  assert.equal(warp.startWarpCommonQuestV165(empty, { ...full, adjutant: false }, "energie").accepted, false);
  // Posséder les pièces n'installe pas le module (STATE5-26).
  let s = ok(warp.startWarpCommonQuestV165(empty, full, "energie"));
  for (const c of warp.WARP_COMPONENTS_V165) s = ok(warp.verifyWarpComponentV165(s, c.id, "variante"));
  assert.equal(s.warpModuleInstalled, false);
  assert(warp.evaluateWarpDepartureV165(s, full).missing.some(m => m.id === "module"));
  assert.equal(warp.selectWarpBranchV165(readyState(), "W-99").accepted, false);
});

test("voyage engagé vers W-02, retour réservé même après la perte d'Adjutant", () => {
  const ready = readyState();
  assert.equal(warp.evaluateWarpDepartureV165(ready, { ...full, adjutant: false }).allowed, false);
  const gone = ok(warp.departWarpV165(ready, full));
  assert.equal(gone.activeWarpTripId, "warp-trip-1");
  assert.equal(gone.warpReturnReservation, "reservee");
  assert.equal(warp.branchVisitV165(gone, "W-02").visits, 1);
  // Adjutant perdu après le départ : le retour n'en dépend pas (STATE5-29).
  assert.equal(warp.canReturnFromWarpV165(gone), true);
  assert.equal(warp.departWarpV165(gone, full).accepted, false);
  const back = ok(warp.returnFromWarpV165(gone));
  assert.equal(back.warpReturnReservation, "utilisee");
  assert.equal(back.activeWarpTripId, null);
  // Le prochain départ exige de nouveau la fonction Adjutant.
  assert.equal(warp.departWarpV165(back, { ...full, adjutant: false }).accepted, false);
});

test("mission 1629 jouable via la chasse existante adaptée, sans honneur ni rang", () => {
  const base = MISSIONS.find(m => m.id === warp.W02_HUNT_BASE_MISSION_ID_V165);
  const mission = warp.warpW02HuntMissionV165(base);
  assert.equal(mission.id, "jungle-vey");
  assert.equal(mission.baseRewards.honor, 0);
  assert.deepEqual(mission.objectives.map(o => o.id), base.objectives.map(o => o.id));
  assert.match(mission.planetName, /1629/);
  assert.equal(base.presentation, undefined);
  assert.equal(mission.presentation.backgroundLayout, "single");
  assert.match(mission.presentation.revealAnnouncement, /garde/);
  const panorama = readFileSync(new URL(`../public${mission.presentation.backgroundPath}`, import.meta.url));
  assert.equal(panorama.toString("ascii", 0, 4), "RIFF");
  assert.equal(panorama.toString("ascii", 8, 12), "WEBP");
  let s = ok(warp.departWarpV165(readyState(), full));
  assert.equal(warp.canLaunchW02HuntV165(s).allowed, false);
  s = ok(warp.resolveW02StepV165(s, "WARP-M16", "declencher"));
  s = ok(warp.resolveW02StepV165(s, "WARP-M17", "affronter"));
  assert.equal(warp.branchVisitV165(s, "W-02").steps["WARP-M17"].resolved, false);
  assert.equal(warp.canLaunchW02HuntV165(s).allowed, true);
  const after = ok(warp.applyW02HuntResultV165(s, huntResult("success"), false));
  const visit = warp.branchVisitV165(after, "W-02");
  assert.equal(visit.huntSuccess, true);
  assert.deepEqual(visit.steps["WARP-M17"], { resolved: true, success: true, choice: "affronter" });
  assert.equal(visit.trophy.branchId, "W-02");
  assert.equal(visit.trophy.year, 1629);
  assert(visit.deadIds.includes(warp.W02_CHAMPION_ID_V165));
  // Le même événement ne s'applique pas deux fois ; le champion mort ferme la chasse.
  assert.equal(warp.applyW02HuntResultV165(after, huntResult("success"), false).accepted, false);
  const final = ok(warp.resolveW02StepV165(after, "WARP-M18", "accepter-don"));
  assert.equal(warp.branchVisitV165(final, "W-02").epochCompleted, true);
});

test("la cloche de W-02 détourne un garde sans changer l'effectif de la chasse", () => {
  const base = MISSIONS.find(mission => mission.id === warp.W02_HUNT_BASE_MISSION_ID_V165);
  const gone = ok(warp.departWarpV165(readyState(), full));
  const sounded = ok(warp.resolveW02StepV165(gone, "WARP-M16", "declencher"));
  const saved = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: sounded }));
  assert.ok(saved.save, saved.failure);
  const visit = warp.branchVisitV165(saved.save.warpEpochsV165, "W-02");
  assert.deepEqual(visit.alertedPassages, [warp.WARP_W02_TERRACE_ALERT_V165]);

  const clear = warpWaves(base, false);
  const alarm = warpWaves(base, visit.alertedPassages.includes(warp.WARP_W02_TERRACE_ALERT_V165));
  assert.equal(alarm.waves[0].count, clear.waves[0].count - 1);
  assert.deepEqual(alarm.waves.find(wave => wave.id === "w02-terrace-guard"),
    { ...clear.waves[0], id: "w02-terrace-guard", count: 1, trigger: "objective", triggerId: "recover-transponder" });
  assert.equal(alarm.total, clear.total);
  assert.equal(alarm.waves.at(-1), clear.waves.at(-1), "profil des renforts du boss conservé");
  assert.equal(warp.resolveW02StepV165(sounded, "WARP-M16", "contourner").changed, false);
  assert.equal(warp.resolveW02StepV165(readyState(), "WARP-M16", "declencher").accepted, false);

  const art = readFileSync(new URL(`../public${warp.WARP_W02_BONSHO_V165}`, import.meta.url));
  assert.equal(createHash("sha256").update(art).digest("hex"),
    "d636d7fd399bb2dabb1c05caec8213bf28321d4d89fba424767d0e801e1428e0");
  const panel = source.render("app/game/WarpEpochsPanelV165.tsx", { save: saved.save, onPersist: () => true, onClose: () => {} });
  assert.match(panel, /data-warp-bonsho/);
  assert.match(panel, /a détourné un garde de la terrasse vers le camp/);

  function warpWaves(mission, alerted) {
    const waves = warp.warpW02HuntMissionV165(mission, alerted).enemyWaves;
    return { waves, total: waves.reduce((total, wave) => total + wave.count, 0) };
  }
});

test("échec, retrait et technologie laissée : pas de trophée, un écho vers W-03", () => {
  let s = ok(warp.departWarpV165(readyState(), full));
  s = ok(warp.resolveW02StepV165(s, "WARP-M16", "contourner"));
  const failed = ok(warp.applyW02HuntResultV165(s, huntResult("failure", { completedObjectiveIds: ["scan-vanguard"] }), true));
  const visit = warp.branchVisitV165(failed, "W-02");
  assert.equal(visit.trophy, null);
  assert.equal(visit.deadIds.includes(warp.W02_CHAMPION_ID_V165), false);
  assert.equal(failed.echoes.length, 1);
  assert.equal(failed.echoes[0].toBranchId, "W-03");
  assert.equal(warp.canLaunchW02HuntV165(failed).allowed, true);
});

test("état de branche conservé à la revisite : morts et objets pris non réinitialisés", () => {
  let s = ok(warp.departWarpV165(readyState(), full));
  s = ok(warp.resolveW02StepV165(s, "WARP-M16", "declencher"));
  s = ok(warp.resolveW02StepV165(s, "WARP-M17", "affronter"));
  s = ok(warp.applyW02HuntResultV165(s, huntResult("success"), false));
  s = ok(warp.resolveW02StepV165(s, "WARP-M18", "accepter-don"));
  s = ok(warp.returnFromWarpV165(s));
  const before = warp.branchVisitV165(s, "W-02");
  s = ok(warp.departWarpV165(s, full));
  assert.equal(s.activeWarpTripId, "warp-trip-2");
  const again = warp.branchVisitV165(s, "W-02");
  assert.equal(again.visits, 2);
  assert.deepEqual({ ...again, visits: 0 }, { ...before, visits: 0 });
  assert.equal(warp.canLaunchW02HuntV165(s).allowed, false);
  assert.equal(warp.resolveW02StepV165(s, "WARP-M16", "contourner").changed, false);
});

test("héros canon intouchables : aucune issue ne les tue", () => {
  assert.deepEqual([...warp.WARP_CANON_HERO_IDS_V165].sort(), ["kenji", "naru", "torres", "ursa"]);
  const s = ok(warp.departWarpV165(readyState(), full));
  for (const id of warp.WARP_CANON_HERO_IDS_V165) assert.equal(warp.recordBranchDeathV165(s, "W-02", id).accepted, false);
  const mission = warp.warpW02HuntMissionV165(MISSIONS.find(m => m.id === "jungle-vey"));
  for (const hero of ["Kenji", "Ursa", "Naru", "Torres"]) {
    assert.doesNotMatch(mission.targetName + mission.boss.name, new RegExp(hero));
  }
  // Toutes les issues de la boucle : aucune ne place un héros parmi les morts.
  let t = ok(warp.resolveW02StepV165(s, "WARP-M16", "contourner"));
  t = ok(warp.applyW02HuntResultV165(t, huntResult("success"), false));
  for (const id of warp.WARP_CANON_HERO_IDS_V165) assert.equal(warp.branchVisitV165(t, "W-02").deadIds.includes(id), false);
  // Une sauvegarde forgée qui tue un héros est rejetée.
  const forged = JSON.parse(JSON.stringify(t));
  forged.branchVisitState["W-02"].deadIds.push("kenji");
  assert.equal(warp.normalizeWarpEpochsV165(forged, owner), null);
});

test("sauvegarde : aller-retour, ancienne forme intacte, version future refusée", () => {
  let s = ok(warp.departWarpV165(readyState(), full));
  s = ok(warp.resolveW02StepV165(s, "WARP-M16", "declencher"));
  const save = { ...defaultSave(owner), warpEpochsV165: s };
  const round = parseSaveImport(exportSave(save));
  assert.equal(round.failure ?? null, null);
  assert.deepEqual(round.save.warpEpochsV165, s);
  assert.equal(round.save.version, SAVE_VERSION);
  // Ancienne sauvegarde : pas de champ Warp, rien d'ajouté ni de perdu.
  const legacy = defaultSave(owner);
  delete legacy.warpEpochsV165;
  const normalized = normalizeSave(legacy);
  assert.equal("warpEpochsV165" in normalized, false);
  assert.deepEqual(normalized.gauntletV134, legacy.gauntletV134);
  // Version future : refusée, pas effacée.
  const future = { ...save, warpEpochsV165: { ...s, version: 2 } };
  assert.equal(parseSaveImport(JSON.stringify(future)).failure, "future-version");
  assert.equal(warp.inspectWarpEpochsV165({ ...s, version: 2 }, owner).status, "future-version");
  // Autre campagne ou incohérence voyage/retour : invalide.
  assert.equal(warp.inspectWarpEpochsV165(s, "2020-01-01T00:00:00.000Z").status, "invalid-save");
  assert.equal(warp.inspectWarpEpochsV165({ ...s, warpReturnReservation: "inactive" }, owner).status, "invalid-save");
});

test("contexte d'accès lu depuis la chronique existante", () => {
  const save = defaultSave(owner);
  const ctx = warp.warpAccessContextFromSaveV165(save, { personalShipAvailable: true });
  assert.equal(ctx.personalShip, true);
  assert.equal(ctx.adjutant, false);
});

test("rendu SSR du panneau et intégration au client", () => {
  const save = defaultSave(owner);
  const html = source.render("app/game/WarpEpochsPanelV165.tsx", { save, onPersist: () => true, onClose: () => {} });
  assert.match(html, /data-warp-epochs-v165/);
  assert.match(html, /data-warp-quest="non_commence"/);
  assert.match(html, /data-warp-condition="module" data-met="false"/);
  assert.match(html, /W-02 · Japon féodal, 1629/);
  assert.match(html, /data-warp-branch-card="W-01" data-status="jouable"/);
  assert.match(html, /data-warp-branch-card="W-03" data-status="jouable"/);
  assert.match(html, /data-warp-branch-card="W-05" data-status="jouable"/);
  assert.match(html, /data-warp-branch-card="W-GB" data-status="jouable"/);
  const ready = { ...save, warpEpochsV165: ok(warp.departWarpV165(readyState(), full)) };
  const html2 = source.render("app/game/WarpEpochsPanelV165.tsx", { save: ready, onPersist: () => true, onClose: () => {} });
  assert.match(html2, /data-warp-trip="warp-trip-1"/);
  assert.match(html2, /data-warp-return="reservee"/);
  assert.match(html2, /disabled="" data-warp-village-order="meet-weavers"/);
  const client = readFileSync(new URL("../app/game/GameClient.tsx", import.meta.url), "utf8");
  assert.match(client, /const WarpEpochsPanelV165 = React\.lazy\(\(\) => import\("\.\/WarpEpochsPanelV165"\)\)/);
  // V167 : l'écriture efface aussi l'ancien dossier tantalusV164 une fois repris dans l'état Warp.
  assert.match(client, /warpEpochsV165: state, \.\.\.\(clearLegacyTantalus \? \{ tantalusV164: null \} : \{\}\)/);
});

test("R2-M048 garde l’aide bornée et l’observation dans W-02 après le retour", () => {
  const base = readyState();
  const campaign = defaultSave(owner);
  const elite = { ...campaign, profile: { ...campaign.profile, rankId: "elite", honor: 5000 } };
  assert.equal(warp.actWarpVillageV165(base, elite, "meet-weavers").accepted, false);
  const active = ok(warp.departWarpV165(base, full));
  assert.equal(warp.actWarpVillageV165(active, campaign, "meet-weavers").accepted, false);
  assert.equal(warp.actWarpVillageV165(active, { ...elite, createdAt: "other" }, "meet-weavers").accepted, false);
  assert.equal(warp.actWarpVillageV165(active, elite, "verify-granary").accepted, false);
  const branch2204 = ok(warp.selectWarpBranchV165(base, warp.WARP_TANTALUS_BRANCH_ID_V165));
  assert.equal(warp.actWarpVillageV165(ok(warp.departWarpV165(branch2204, full)), elite, "meet-weavers").accepted, false);

  for (const choice of ["limited-aid", "observation"]) {
    const afterward = choice === "limited-aid" ? "guide-from-bank" : "follow-locals";
    const other = afterward === "guide-from-bank" ? "follow-locals" : "guide-from-bank";
    let state = active;
    const orders = ["meet-weavers", "survey-mill", choice, afterward, "verify-granary", "record-trace"];
    for (const order of orders) {
      state = ok(warp.actWarpVillageV165(state, elite, order));
      const current = warp.branchVisitV165(state, "W-02").r2M048;
      assert.equal(current.advancedBranchResolved, order === "record-trace");
      const loaded = parseSaveImport(exportSave({ ...elite, warpEpochsV165: state }));
      assert.equal(loaded.failure, null);
      assert.deepEqual(warp.branchVisitV165(loaded.save.warpEpochsV165, "W-02").r2M048, current);
      state = loaded.save.warpEpochsV165;
      if (order === choice) {
        assert.equal(warp.actWarpVillageV165(state, elite, other).accepted, false);
        state = ok(warp.returnFromWarpV165(state));
        assert.equal(warp.actWarpVillageV165(state, elite, afterward).accepted, false);
        state = ok(warp.departWarpV165(state, full));
      }
    }
    assert.deepEqual(warp.branchVisitV165(state, "W-02").r2M048, { orders, advancedBranchResolved: true });
    assert.equal(warp.actWarpVillageV165(state, elite, "record-trace").changed, false);
    const completed = ok(warp.returnFromWarpV165(state));
    const { r2M048, ...mainVisit } = warp.branchVisitV165(completed, "W-02");
    assert.equal(r2M048.advancedBranchResolved, true);
    assert.deepEqual(mainVisit, { ...warp.emptyBranchVisitV165(), visits: 2 });
    assert.deepEqual(completed.echoes, []);
    const out = parseSaveImport(exportSave({ ...elite, warpEpochsV165: completed }));
    assert.equal(out.failure, null);
    assert.deepEqual(out.save.warpEpochsV165.branchVisitState["W-02"].r2M048, r2M048);
    assert.deepEqual(out.save.trophies, elite.trophies);
    assert.equal(out.save.profile.honor, elite.profile.honor);
    for (const alter of [
      bad => { bad.branchVisitState["W-02"].r2M048.orders[1] = "record-trace"; },
      bad => { bad.branchVisitState["W-02"].r2M048.advancedBranchResolved = false; },
      bad => { bad.consumedEventIds = bad.consumedEventIds.filter(id => !id.startsWith("W-02:R2-M048:")); },
      bad => { bad.branchVisitState["W-01"] = bad.branchVisitState["W-02"]; },
    ]) {
      const bad = structuredClone(completed);
      alter(bad);
      assert.equal(warp.inspectWarpEpochsV165(bad, owner).status, "invalid-save");
    }
  }
});

test("W-03 requires each harbor post, returns once and keeps the archived report", () => {
  const ready = ok(warp.selectWarpBranchV165(readyState(), "W-03"));
  assert.equal(warp.advanceWarpHarborW03(ready, { kind: "observed", at: 4 }).accepted, false);
  const gone = ok(warp.departWarpV165(ready, full));
  assert.equal(warp.advanceWarpHarborW03(gone, { kind: "observed", at: 0 }).accepted, false);
  assert.equal(warp.advanceWarpHarborW03(gone, { kind: "copied", at: 13 }).accepted, false);
  const observed = ok(warp.advanceWarpHarborW03(gone, { kind: "observed", at: 4 }));
  assert.equal(warp.isWarpHarborSuccessorW03(gone, observed), true);
  const scene = source.render("app/game/WarpEpochsPanelV165.tsx", {
    save: { ...defaultSave(owner), warpEpochsV165: observed }, onPersist: () => true, onClose: () => {},
  });
  assert.match(scene, /data-warp-harbor/);
  assert.match(scene, /194_caraibes_chaloupe\.png/);
  assert.equal(warp.advanceWarpHarborW03(observed, { kind: "returned", at: 0 }).accepted, false);
  const copy = ok(warp.advanceWarpHarborW03(observed, { kind: "copied", at: 13 }));
  assert.equal(warp.isWarpHarborSuccessorW03(observed, copy), true);
  assert.equal(warp.advanceWarpHarborW03(copy, { kind: "returned", at: 13 }).accepted, false);
  const archived = ok(warp.advanceWarpHarborW03(copy, { kind: "returned", at: 0 }));
  assert.equal(warp.isWarpHarborSuccessorW03(copy, archived), true);
  assert.equal(warp.isWarpHarborSuccessorW03(observed, archived), false);
  assert.equal(archived.warpReturnReservation, "utilisee");
  assert.equal(warp.branchVisitV165(archived, "W-03").trophy, null);
  assert.equal(warp.advanceWarpHarborW03(archived, { kind: "returned", at: 0 }).accepted, false);
  const fresh = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: archived }));
  assert.deepEqual(fresh.save?.warpEpochsV165?.branchVisitState["W-03"].harborW03, {
    tripId: "warp-trip-1", alerted: false, stage: "returned",
  });
  const second = ok(warp.departWarpV165(archived, full));
  assert.equal(warp.advanceWarpHarborW03(second, { kind: "observed", at: 4 }).accepted, false);
  assert.equal(warp.branchVisitV165(ok(warp.returnFromWarpV165(second)), "W-03").harborW03.stage, "returned");
});

test("W-02 echo redirects W-03 and an emergency retreat never grants the harbor report", () => {
  const echo = { id: "fixture-w02-echo", fromBranchId: "W-02", toBranchId: "W-03", text: "Alerte", effect: "Ponton bas" };
  const ready = ok(warp.selectWarpBranchV165({ ...readyState(), echoes: [echo] }, "W-03"));
  const gone = ok(warp.departWarpV165(ready, full));
  const observed = ok(warp.advanceWarpHarborW03(gone, { kind: "observed", at: 4 }));
  assert.equal(warp.warpHarborAlertedW03(observed), true);
  assert.equal(warp.advanceWarpHarborW03(observed, { kind: "copied", at: 13 }).accepted, false);
  const copied = ok(warp.advanceWarpHarborW03(observed, { kind: "copied", at: 9 }));
  const read = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: copied }));
  assert.equal(read.save?.warpEpochsV165?.branchVisitState["W-03"].harborW03.stage, "copied");
  const retreat = ok(warp.returnFromWarpV165(copied));
  assert.equal(warp.isWarpHarborSuccessorW03(copied, retreat), true);
  assert.equal(warp.branchVisitV165(retreat, "W-03").harborW03, undefined);
  assert.equal(warp.normalizeWarpEpochsV165(retreat, owner)?.warpReturnReservation, "utilisee");
  const forged = structuredClone(copied);
  forged.branchVisitState["W-03"].harborW03.alerted = false;
  assert.equal(warp.normalizeWarpEpochsV165(forged, owner), null);
});

test("W-04 checks terrain and cover, resumes observations and archives once", () => {
  const ready = ok(warp.selectWarpBranchV165(readyState(), "W-04"));
  const departed = ok(warp.departWarpV165(ready, full));
  const act = (state, kind, at, crouched = false) => warp.advanceWarpPlainsW04(state, { kind, at, crouched });
  assert.equal(act(departed, "tracked", 12, true).accepted, false);
  assert.equal(act(departed, "observed", 3).accepted, false);
  const observed = ok(act(departed, "observed", 4));
  assert.equal(act(observed, "tracked", 12).accepted, false);
  const tracked = ok(act(observed, "tracked", 12, true));
  assert.deepEqual(warp.normalizeWarpEpochsV165(JSON.parse(JSON.stringify(tracked)), owner), tracked);
  assert.equal(act(tracked, "returned", 12, true).accepted, false);
  const archived = ok(act(tracked, "returned", 0));
  assert.equal(archived.warpReturnReservation, "utilisee");
  assert.equal(warp.branchVisitV165(archived, "W-04").plainsW04.stage, "returned");
  assert.equal(warp.branchVisitV165(archived, "W-04").epochCompleted, false);
  assert.equal(warp.isWarpPlainsSuccessorW04(tracked, archived), true);
  assert.equal(warp.isWarpPlainsSuccessorW04(observed, archived), false);
  assert.equal(warp.isWarpPlainsSuccessorW04(archived, tracked), false);
  const forged = structuredClone(archived);
  forged.consumedEventIds = forged.consumedEventIds.filter(id => !id.endsWith(":w04-plains:tracked"));
  assert.equal(warp.normalizeWarpEpochsV165(forged, owner), null);
  const retreated = ok(warp.returnFromWarpV165(tracked));
  assert.equal(warp.isWarpPlainsSuccessorW04(tracked, retreated), true);
  assert.equal(warp.branchVisitV165(retreated, "W-04").plainsW04, undefined);
  assert.equal(warp.branchVisitV165(ok(warp.returnFromWarpV165(ok(warp.departWarpV165(archived, full)))), "W-04").plainsW04.stage, "returned");
});

test("W-05 archives the ground and air observations in order and removes an emergency checkpoint", () => {
  const field = source.load("app/game/systems/warpAirfieldW05.ts");
  const initial = { at: 13, covered: false, phase: 2 };
  assert.equal(field.walkWarpAirfieldFoot(initial, 1), initial);
  const exposed = { ...initial, covered: true, phase: 1 };
  assert.equal(field.walkWarpAirfieldFoot(exposed, 1), exposed);
  assert.deepEqual(field.walkWarpAirfieldFoot(field.waitWarpAirfieldFoot(exposed), 1),
    { at: 14, covered: true, phase: 0 });

  const ready = ok(warp.selectWarpBranchV165(readyState(), "W-05"));
  const depart = ok(warp.departWarpV165(ready, full));
  const perform = (state, kind, extras = {}) => {
    const stop = field.W05_AIRFIELD_STOPS[kind];
    return warp.advanceWarpAirfieldW05(state, { kind, at: stop.position, lane: stop.lane, dial: stop.dial, ...extras });
  };
  assert.equal(perform(depart, "powered").accepted, false);
  assert.equal(perform(depart, "observed", { at: 0 }).accepted, false);
  let state = depart;
  for (const stage of field.W05_AIRFIELD_STAGES) {
    if (stage === "logged") assert.equal(perform(state, "logged", { dial: "croix" }).accepted, false);
    if (stage === "wake") assert.equal(perform(state, "wake", { lane: "bas" }).accepted, false);
    const next = ok(perform(state, stage));
    assert.equal(warp.isWarpFieldSurveySuccessorV165(state, next), true);
    const decoded = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: next }));
    assert.deepEqual(decoded.save?.warpEpochsV165, next);
    if (stage === "cloud") {
      const retreat = ok(warp.returnFromWarpV165(next));
      assert.equal(warp.branchVisitV165(retreat, "W-05").fieldSurvey, undefined);
      assert.equal(warp.isWarpFieldSurveySuccessorV165(next, retreat), true);
      assert.ok(warp.normalizeWarpEpochsV165(retreat, owner));
    }
    state = next;
  }
  assert.equal(warp.isWarpFieldSurveySuccessorV165(depart, state), false);
  assert.equal(state.warpReturnReservation, "utilisee");
  assert.equal(warp.branchVisitV165(state, "W-05").epochCompleted, false);
  assert.equal(warp.branchVisitV165(state, "W-05").trophy, null);
  const forgery = structuredClone(state);
  forgery.consumedEventIds = forgery.consumedEventIds.filter(id => !id.endsWith(":w05-airfield:wake"));
  assert.equal(warp.normalizeWarpEpochsV165(forgery, owner), null);
  const second = ok(warp.departWarpV165(state, full));
  assert.equal(perform(second, "observed").accepted, false);
  assert.equal(warp.branchVisitV165(ok(warp.returnFromWarpV165(second)), "W-05").fieldSurvey.stage, "returned");
});

test("Greyback field report survives reload, visits and the neighboring airfield branch", () => {
  const { WGB_GREYBACK_STAGES, warpGreybackReplay } = source.load("app/game/systems/warpGreybackWGB.ts");
  const start = ok(warp.selectWarpBranchV165(readyState(), "W-GB"));
  const departure = ok(warp.departWarpV165(start, full));
  const observed = ok(warp.advanceWarpGreybackWGB(departure, warpGreybackReplay("observed")));
  const partial = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: observed }));
  assert.deepEqual(partial.save?.warpEpochsV165, observed);
  const retreat = ok(warp.returnFromWarpV165(observed));
  assert.equal(warp.isWarpFieldSurveySuccessorV165(observed, retreat), true);
  assert.equal(warp.branchVisitV165(retreat, "W-GB").fieldSurvey, undefined);
  let state = ok(warp.departWarpV165(retreat, full));
  for (const stage of WGB_GREYBACK_STAGES) {
    const next = ok(warp.advanceWarpGreybackWGB(state, warpGreybackReplay(stage)));
    assert.equal(warp.isWarpFieldSurveySuccessorV165(state, next), true);
    state = next;
  }
  const report = warp.branchVisitV165(state, "W-GB").fieldSurvey;
  assert.deepEqual(report, { tripId: "warp-trip-2", stage: "returned" });
  assert.equal(warp.branchVisitV165(state, "W-GB").huntRuns, 0);
  assert.ok(warp.normalizeWarpEpochsV165(state, owner));
  const airfield = ok(warp.departWarpV165(ok(warp.selectWarpBranchV165(state, "W-05")), full));
  const visit = ok(warp.advanceWarpAirfieldW05(airfield, { kind: "observed", at: 4 }));
  const saved = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: visit }));
  assert.deepEqual(saved.save?.warpEpochsV165, visit);
  assert.deepEqual(warp.branchVisitV165(visit, "W-GB").fieldSurvey, report);
});


const trials = source.load("app/game/systems/warpBranchEncounterV165.ts");

function archiveFieldSurvey(branch) {
  let state = ok(warp.departWarpV165(ok(warp.selectWarpBranchV165(readyState(), branch)), full));
  if (branch === "W-05") {
    const survey = source.load("app/game/systems/warpAirfieldW05.ts");
    for (const kind of survey.W05_AIRFIELD_STAGES) {
      const { position: at, lane, dial } = survey.W05_AIRFIELD_STOPS[kind];
      state = ok(warp.advanceWarpAirfieldW05(state, { kind, at, lane, dial }));
    }
  } else if (branch === "W-GB") {
    const survey = source.load("app/game/systems/warpGreybackWGB.ts");
    for (const kind of survey.WGB_GREYBACK_STAGES) {
      state = ok(warp.advanceWarpGreybackWGB(state, survey.warpGreybackReplay(kind)));
    }
  } else if (branch === "W-04") {
    const survey = source.load("app/game/systems/warpPlainsW04.ts");
    for (const kind of survey.W04_PLAINS_STAGES) {
      state = ok(warp.advanceWarpPlainsW04(state, { kind, at: survey.W04_PLAINS_STOPS[kind].position, crouched: true }));
    }
  } else {
    const survey = source.load("app/game/systems/warpHarborW03.ts");
    for (const kind of survey.W03_HARBOR_STAGES) {
      state = ok(warp.advanceWarpHarborW03(state, { kind, at: survey.warpHarborPosition(kind, false) }));
    }
  }
  return state;
}

for (const branch of trials.WARP_ENCOUNTER_BRANCHES) {
  test(branch + " requires a new trip, plays the encounter and archives exactly one branch trophy", () => {
    const entry = trials.WARP_BRANCH_ENCOUNTERS[branch];
    const encounter = state => warp.branchVisitV165(state, branch).branchEncounter;
    const inView = state => trials.warpEncounterView(branch, encounter(state));
    const engage = { kind: "engage", at: entry.position };
    const atPort = archiveFieldSurvey(branch);
    assert.equal(warp.advanceWarpBranchEncounterV165(atPort, branch, engage).accepted, false);
    let state = ok(warp.departWarpV165(atPort, full));
    assert.equal(warp.advanceWarpBranchEncounterV165(state, branch, { ...engage, at: 0 }).accepted, false);
    const before = state;
    const play = action => {
      const next = ok(warp.advanceWarpBranchEncounterV165(state, branch, action));
      assert.equal(warp.isWarpBranchEncounterSuccessorV165(state, next), true);
      const loaded = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: next }));
      assert.deepEqual(loaded.save?.warpEpochsV165, next);
      state = next;
    };
    play(engage);
    assert.equal(warp.advanceWarpBranchEncounterV165(state, branch, { kind: "recover", at: entry.position + 1 }).accepted, false);
    const preview = inView(state);
    const bad = ok(warp.advanceWarpBranchEncounterV165(state, branch, { kind: "move", move: "attack" }));
    assert.equal(inView(bad).hp, preview.hp);
    assert.equal(inView(bad).integrity, preview.integrity - Number(preview.danger.includes(preview.lane)));
    assert.equal(warp.isWarpBranchEncounterSuccessorV165(before, bad), false);

    while (inView(state).phase === "fight") {
      const view = inView(state);
      const step = view.lane > view.target ? "lower" : "raise";
      const nextLane = view.lane + (step === "lower" ? -1 : 1);
      const move = view.warning ? (view.lane !== view.target && !view.danger.includes(nextLane) ? step : "guard")
        : view.lane === view.target ? "attack" : step;
      play({ kind: "move", move });
    }
    assert.equal(inView(state).phase, "recover");
    assert.equal(warp.advanceWarpBranchEncounterV165(state, branch, { kind: "return", at: 0 }).accepted, false);
    play({ kind: "recover", at: entry.position + 1 });
    assert.equal(warp.branchVisitV165(state, branch).trophy, null);
    assert.equal(warp.advanceWarpBranchEncounterV165(state, branch, { kind: "return", at: 1 }).accepted, false);
    const extracted = state;
    const retreat = ok(warp.returnFromWarpV165(extracted));
    assert.equal(warp.branchVisitV165(retreat, branch).trophy, null);
    assert.equal(encounter(retreat), undefined);
    assert.ok(warp.normalizeWarpEpochsV165(retreat, owner));
    assert.equal(warp.isWarpBranchEncounterSuccessorV165(extracted, retreat), true);
    assert.equal(warp.advanceWarpBranchEncounterV165(ok(warp.departWarpV165(retreat, full)), branch, engage).accepted, true);

    play({ kind: "return", at: 0 });
    const completed = warp.branchVisitV165(state, branch);
    assert.equal(completed.trophy.name, entry.trophy);
    assert.equal(completed.trophy.container, "vaisseau");
    assert.equal(completed.trophy.ownerCreatedAt, owner);
    assert.equal(completed.huntRuns, 1);
    assert.equal(completed.epochCompleted, false);
    assert.deepEqual(completed.takenObjectIds, [entry.slug]);
    assert.equal(state.activeWarpTripId, null);
    assert.equal(warp.advanceWarpBranchEncounterV165(ok(warp.departWarpV165(state, full)), branch, engage).accepted, false);
    assert.equal(warp.isWarpBranchEncounterSuccessorV165(state, atPort), false);

    const missingMove = structuredClone(state);
    missingMove.consumedEventIds = missingMove.consumedEventIds.filter(id => !id.includes(":warp-encounter:" + branch + ":1:"));
    assert.equal(warp.normalizeWarpEpochsV165(missingMove, owner), null);
    const wrongTrophy = structuredClone(state);
    wrongTrophy.branchVisitState[branch].trophy.circumstances = "Substitution";
    assert.equal(warp.normalizeWarpEpochsV165(wrongTrophy, owner), null);
  });
}

test("taking damage on the 1942 approach forces a safe retreat and preserves the first report", () => {
  const branch = "W-05";
  let state = ok(warp.departWarpV165(archiveFieldSurvey(branch), full));
  state = ok(warp.advanceWarpBranchEncounterV165(state, branch, { kind: "engage", at: 6 }));
  for (const move of ["attack", "guard", "guard", "attack", "guard", "guard", "lower"]) {
    state = ok(warp.advanceWarpBranchEncounterV165(state, branch, { kind: "move", move }));
  }
  const visit = warp.branchVisitV165(state, branch);
  assert.equal(trials.warpEncounterView(branch, visit.branchEncounter).phase, "retreat");
  assert.equal(warp.advanceWarpBranchEncounterV165(state, branch, { kind: "recover", at: 7 }).accepted, false);
  state = ok(warp.returnFromWarpV165(state));
  assert.deepEqual(warp.branchVisitV165(state, branch).fieldSurvey, visit.fieldSurvey);
  assert.equal(warp.branchVisitV165(state, branch).trophy, null);
  assert.ok(warp.normalizeWarpEpochsV165(state, owner));
});


const contracts = source.load("app/game/systems/warpContractsR2.ts");

function archiveDuel(branch) {
  const entry = trials.WARP_BRANCH_ENCOUNTERS[branch];
  let state = ok(warp.departWarpV165(archiveFieldSurvey(branch), full));
  const act = action => { state = ok(warp.advanceWarpBranchEncounterV165(state, branch, action)); };
  const view = () => trials.warpEncounterView(branch, warp.branchVisitV165(state, branch).branchEncounter);
  act({ kind: "engage", at: entry.position });
  while (view().phase === "fight") {
    const { lane, target, warning, danger } = view();
    const step = lane > target ? "lower" : "raise";
    const destination = lane + (step === "lower" ? -1 : 1);
    const move = warning ? lane !== target && !danger.includes(destination) ? step : "guard" : lane === target ? "attack" : step;
    act({ kind: "move", move });
  }
  act({ kind: "recover", at: entry.position + 1 });
  act({ kind: "return", at: 0 });
  return state;
}

function solveContract(start) {
  const queue = [start];
  const visited = new Set();
  for (const run of queue) {
    for (const order of contracts.WARP_CONTRACT_ORDERS) {
      const next = contracts.advanceWarpContract(run, order);
      if (!next || next.view.phase === "retreat" || next.view.exposure !== 0) continue;
      const { x, lane, turn, covered, observations, phase } = next.view;
      if (phase === "complete") return next.run.orders.slice(start.orders.length);
      const key = [x, lane, turn % 3, covered, observations].join("/");
      if (visited.has(key)) continue;
      queue.push(next.run);
      visited.add(key);
    }
  }
  throw new Error("Aucune route sûre : " + contracts.warpContractRoute(start).title);
}

// W-01 et W-02 (V215) s'ouvrent par la chasse complète, sans duel : voir warp-contracts-v215.test.mjs.
for (const branch of contracts.WARP_CONTRACT_BRANCHES.filter(branch => trials.isWarpEncounterBranch(branch))) {
  test(branch + " ouvre trois variantes et archive leurs traces à l’ancre après le duel", () => {
    const beforeDuel = archiveFieldSurvey(branch);
    assert.equal(warp.departWarpContractV165(beforeDuel, full).accepted, false);
    let state = archiveDuel(branch);
    assert.equal(state.contractsR2, undefined);
    assert.equal(warp.departWarpContractV165(state, { ...full, adjutant: false }).accepted, false);
    const originalTrophy = warp.branchVisitV165(state, branch).trophy;
    const titles = new Set();

    for (let serial = 1; serial <= 3; serial++) {
      const start = ok(warp.departWarpContractV165(state, full));
      assert.equal(start.contractsR2.active.serial, serial);
      const active = start.contractsR2.active;
      titles.add(contracts.warpContractRoute(active).title);
      assert.equal(start.warpReturnReservation, "reservee");
      assert.equal(warp.isWarpContractSuccessorV165(state, start, () => full), true);
      assert.equal(warp.isWarpContractSuccessorV165(state, start, () => ({ ...full, personalShip: false })), false);
      assert.equal(warp.selectWarpBranchV165(start, "W-02").accepted, false);
      assert.equal(warp.advanceWarpContractV165(start, "inspect").accepted, false);
      assert.equal(warp.advanceWarpContractV165(start, "return").accepted, false);
      state = start;

      let count = 0;
      for (const order of solveContract(active)) {
        const next = ok(warp.advanceWarpContractV165(state, order));
        assert.equal(warp.isWarpContractSuccessorV165(state, next, () => full), true);
        if (count++ === 2) {
          const loaded = parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: next }));
          assert.deepEqual(loaded.save?.warpEpochsV165, next);
        }
        if (order === "return") {
          assert.equal(state.contractsR2.reports.length, serial - 1);
          assert.equal(contracts.warpContractView(state.contractsR2.active).observations, 2);
          const abort = ok(warp.returnFromWarpV165(state));
          assert.equal(abort.contractsR2.reports.length, serial - 1);
          assert.equal(warp.isWarpContractSuccessorV165(state, abort, () => full), true);
          assert.ok(warp.normalizeWarpEpochsV165(abort, owner));
        }
        state = next;
      }
      assert.equal(state.contractsR2.active, null);
      assert.equal(state.contractsR2.reports.length, serial);
      assert.equal(state.warpReturnReservation, "utilisee");
      assert.deepEqual(warp.branchVisitV165(state, branch).trophy, originalTrophy);
    }
    assert.equal(titles.size, 3);
    assert.deepEqual(parseSaveImport(exportSave({ ...defaultSave(owner), warpEpochsV165: state })).save?.warpEpochsV165, state);

    const tampered = structuredClone(state);
    tampered.contractsR2.reports[0].orders = ["return"];
    assert.equal(warp.normalizeWarpEpochsV165(tampered, owner), null);
    const missingReceipt = structuredClone(state);
    missingReceipt.consumedEventIds = missingReceipt.consumedEventIds.filter(id =>
      id !== contracts.warpContractEvent(missingReceipt.contractsR2.reports[0], "report"));
    assert.equal(warp.normalizeWarpEpochsV165(missingReceipt, owner), null);

    const abandoned = ok(warp.returnFromWarpV165(ok(warp.departWarpContractV165(state, full))));
    assert.equal(abandoned.contractsR2.reports.length, 3);
    const replay = ok(warp.departWarpContractV165(abandoned, full));
    assert.equal(replay.contractsR2.active.serial, 5);
    assert.match(source.render("app/game/WarpEpochsPanelV165.tsx", { save: { ...defaultSave(owner), warpEpochsV165: replay },
      onPersist: () => true, onClose: () => {} }), /data-warp-contract-position="0:1"/);
  });
}

test("une patrouille compromet la mission, le journal garde le repli sans rapport", () => {
  const departure = ok(warp.departWarpContractV165(archiveDuel("W-03"), full));
  const placed = ok(warp.advanceWarpContractV165(ok(warp.advanceWarpContractV165(departure, "forward")), "forward"));
  let exposed = placed;
  for (let turn = 0; turn < 6 && contracts.warpContractView(exposed.contractsR2.active).phase === "field"; turn++) {
    exposed = ok(warp.advanceWarpContractV165(exposed, "wait"));
  }
  assert.equal(contracts.warpContractView(exposed.contractsR2.active).phase, "retreat");
  assert.equal(warp.advanceWarpContractV165(exposed, "back").accepted, false);
  const returned = ok(warp.returnFromWarpV165(exposed));
  assert.deepEqual(returned.contractsR2.reports, []);
  assert.equal(returned.warpReturnReservation, "utilisee");
});
