/** Production conservation panel and reducers, with a durable test save owner. */
import { useState } from "react";
import { createRoot } from "react-dom/client";
import ConservationPanelV112, { type ConservationPanelActionV112 } from "../../app/game/ConservationPanelV112";
import { defaultSave, parseSaveImport } from "../../app/game/save";
import { createRitesOfHuntV77, registerRitePreyV77, startHuntRiteV77, stepHuntRiteV77 } from "../../app/game/systems/ritesOfHuntV77";
import { archiveMountedSpecimenV112, deliverHarvestV112, harvestInventoryForV112, pauseConservationV112,
  repairFieldToolV112, resumeConservationV112, startConservationV112, tryCarrySpecimenV112, workConservationV112,
  type FieldSpecimenV112 } from "../../app/game/systems/harvestInventoryV112";

const storage = "qa-trophy-conservation-v271";
const params = new URLSearchParams(location.search);
function initial() {
  const saved = localStorage.getItem(storage);
  if (saved) {
    const restored = parseSaveImport(saved); if (!restored.save) throw Error("Échec du rechargement de la sauvegarde QA : " + (restored.failure ?? "cause non précisée"));
    return restored.save;
  }
  const save = defaultSave("2026-12-08T00:00:00.000Z");
  save.profile.clanMarks = 100; save.inventory.fieldToolIds = ["flaying-tool"];
  const bone = params.has("bone"), id = "qa-conservation-prey", missionId = "jungle-vey", runId = missionId + ":0";
  const prey = { id, sourceEnemyId: bone ? "xeno-drone" : "owlf-commando", label: bone ? "Drone xénomorphe" : "Commando OWLF",
    x: 120, y: 600, defeated: true, active: true, health: 0, kind: bone ? "beast" as const : "human" as const,
    worthy: true, protectedPrey: false, defeatedAt: 1 };
  let rites = createRitesOfHuntV77(runId, missionId);
  const context = { runId, missionId, actor: { x: 120, y: 590 }, health: 100, suspended: false,
    flayingToolOwned: true, prey: [prey], supports: [],
    acceptSpecimen: (item: FieldSpecimenV112) => tryCarrySpecimenV112(rites.specimensV112 ?? [], item, save.loadout.armorId).ok };
  rites = registerRitePreyV77(rites, prey, context).state;
  const started = startHuntRiteV77(rites, id, bone ? "harvest-bone" : "harvest-skull", context);
  if (!started.accepted) throw Error(started.message);
  rites = started.state;
  for (let tick = 0; tick < 160 && rites.operation; tick++) rites = stepHuntRiteV77(rites, .05, context).state;
  const returned = deliverHarvestV112(save, rites.specimensV112, rites.completedEventIds.map(event => runId + ":" + event), true, missionId, 0);
  if (!returned.ok) throw Error(returned.reason);
  save.inventory = returned.inventory;
  localStorage.setItem(storage, JSON.stringify(save));
  return save;
}
function Fixture() {
  const [save, setSave] = useState(initial);
  const [reject, setReject] = useState(false), [blocked, setBlocked] = useState(false);
  const [reducedGore, setReducedGore] = useState(!params.has("detailed"));
  const [reducedMotion, setReducedMotion] = useState(params.has("reduced"));
  const act = (action: ConservationPanelActionV112, id: string) => {
    const result = action === "start" ? startConservationV112(save, id) : action === "work" ? workConservationV112(save, id)
      : action === "pause" ? pauseConservationV112(save, id) : action === "resume" ? resumeConservationV112(save, id)
      : action === "archive" ? archiveMountedSpecimenV112(save, id) : repairFieldToolV112(save);
    if (!result.ok) return { ok: false, message: result.message };
    if (reject) return { ok: false, message: "Sauvegarde refusée : aucun geste confirmé." };
    localStorage.setItem(storage, JSON.stringify(result.save));
    const imported = parseSaveImport(localStorage.getItem(storage)!);
    if (!imported.save) throw Error("Échec de la relecture du geste enregistré en QA : " + (imported.failure ?? "cause non précisée"));
    setSave(imported.save);
    return { ok: true, message: result.message };
  };
  const ledger = harvestInventoryForV112(save.inventory);
  return <main>
    <h1>Atelier · prises rapportées</h1>
    <div className="controls">
      <button data-qa-reject aria-pressed={reject} onClick={() => setReject(value => !value)}>Refuser la sauvegarde</button>
      <button data-qa-block aria-pressed={blocked} onClick={() => setBlocked(value => !value)}>Suspendre le poste</button>
      <button data-qa-gore aria-pressed={reducedGore} onClick={() => setReducedGore(value => !value)}>Violence réduite</button>
      <button data-qa-motion aria-pressed={reducedMotion} onClick={() => setReducedMotion(value => !value)}>Mouvements réduits</button>
    </div>
    <ConservationPanelV112 inventory={save.inventory} clanMarks={save.profile.clanMarks} disabled={blocked}
      reducedGore={reducedGore} reducedMotion={reducedMotion} onAction={act} />
    <output data-qa-ledger>{JSON.stringify({ marks: save.profile.clanMarks, specimens: ledger.specimens, jobs: ledger.jobs, archive: ledger.archive })}</output>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
