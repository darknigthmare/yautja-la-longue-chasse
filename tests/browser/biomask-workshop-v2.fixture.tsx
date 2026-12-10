import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import BiomaskWorkshopPanelV2 from "../../app/game/BiomaskWorkshopPanelV2";
import { defaultSave, loadSaveWithStatus, writeSaveWithStatus } from "../../app/game/save";
import {
  applyBiomaskWorkshopV2, biomaskReturnFromRuntimeV2, initializeBiomaskCampaignV2, settleBiomaskSortieV2,
  startBiomaskSortieV2, type BiomaskWorkshopCommandV2, type BiomaskWorkshopContextV2,
} from "../../app/game/systems/biomaskCampaignV2";
import { commandBiomaskV1, damageBiomaskV1, stepBiomaskV1, type BiomaskLifecycleV1 } from "../../app/game/systems/biomaskLifecycleV1";
import { homeworldBiomaskWorkshopPresenceV2, shipBiomaskWorkshopPresenceV2 } from "../../app/game/systems/biomaskWorkshopAccessV2";
import { SHIP_INTERIOR_25D_ROOMS } from "../../app/game/systems/shipInterior25d";
import { HOMEWORLD_INTERIORS_V64 } from "../../app/game/systems/homeworldInteriorsV64";
import { HOMEWORLD_BUILDINGS_V77 } from "../../app/game/systems/homeworldWorldV77";
import { homeworldBuildingDoorwayV64 } from "../../app/game/systems/homeworldGeometryV64";
import type { SaveGame } from "../../app/game/types";

const KEY = "yautja-biomask-workshop-v2-qa", OWNER = "2026-12-10T12:00:00.000Z";
const FOREIGN = "2026-12-09T12:00:00.000Z";
let refuseWrites = false;
const storage: Storage = {
  get length() { return localStorage.length; },
  key: index => localStorage.key(index), getItem: key => localStorage.getItem(key),
  removeItem: key => localStorage.removeItem(key), clear() { throw new Error("Unscoped fixture clear refused"); },
  setItem(key, value) { if (refuseWrites) throw new DOMException("Declared quota fault", "QuotaExceededError"); localStorage.setItem(key, value); },
};
const physical = { x: 0, y: 0, facing: 1 as const, alive: true, grounded: true, dropPosition: { x: 24, y: 0 } };

/** These starting resources and mission outcomes are declared fixture data.
 * Wear, loss and all subsequent payments use production reducers/writers. */
function initial(): SaveGame {
  if (storage.getItem(KEY)) {
    const loaded = loadSaveWithStatus(storage, KEY);
    if (!loaded.loaded) throw new Error(`Fixture reload refused: ${loaded.failure}`);
    return loaded.save;
  }
  const save = defaultSave(OWNER); save.profile.clanMarks = 30;
  let state = initializeBiomaskCampaignV2(undefined, OWNER).state!;
  for (const [maskId, amount, lost] of [["jungle", 45, false], ["wolf", 100, false], ["feral", 68, true], ["city", 60, false]] as const) {
    const departure = startBiomaskSortieV2(state, { ownerCreatedAt: OWNER, maskId, expectedRevision: state.revision,
      runId: `declared-biomasque-${maskId}`, missionId: "ruins-ancient-guardian" });
    if (!departure.ok || !departure.flight?.seed) throw new Error("Fixture departure refused");
    let runtime: BiomaskLifecycleV1 = damageBiomaskV1(departure.flight.seed, { amount, hit: "head" }, physical).state;
    if (runtime.operation) runtime = stepBiomaskV1(runtime, 2, physical).state;
    if (lost) runtime = stepBiomaskV1(commandBiomaskV1(runtime, { type: "drop" }, physical).state, 2, physical).state;
    else if (runtime.location === "ground") runtime = stepBiomaskV1(commandBiomaskV1(runtime, { type: "recover" }, physical).state, 1, physical).state;
    const report = biomaskReturnFromRuntimeV2(departure.flight, runtime, 1, "extracted");
    if (!report) throw new Error("Fixture return report refused");
    const settled = settleBiomaskSortieV2(departure.state, report);
    if (!settled.ok) throw new Error("Fixture settlement refused");
    state = settled.state;
  }
  const written = writeSaveWithStatus({ ...save, biomaskCampaignV2: state }, storage, KEY);
  if (!written.persisted) throw new Error(`Fixture write refused: ${written.failure}`);
  return written.save;
}

function forgeObservation(save: SaveGame, foreign: boolean, far: boolean, obstructed: boolean): SaveGame {
  const room = HOMEWORLD_INTERIORS_V64.find(item => item.buildingId === "deep-forge")!;
  const point = room.points.find(item => item.pointId === "forge-service")!;
  const building = HOMEWORLD_BUILDINGS_V77.find(item => item.id === "deep-forge")!;
  return { ...save, homeworld: { ...save.homeworld, locationV77: { version: 1, layoutRevision: 1,
    ownerCreatedAt: foreign ? FOREIGN : save.createdAt, levelId: building.levelId, interiorId: "deep-forge",
    exterior: homeworldBuildingDoorwayV64(building).approach,
    local: far ? { x: room.width / 2, y: room.depth - 28 }
      : obstructed ? { x: point.x, y: point.y + 38 } : { x: point.x - 40, y: point.y } } } };
}

function Host() {
  const [save, setSave] = useState(initial), current = useRef(save);
  const [station, setStation] = useState(sessionStorage.getItem("biomask-workshop-qa-station") ?? "remote");
  const [selectedMaskId, setSelectedMaskId] = useState("jungle"), [quota, setQuota] = useState(false);
  const [foreignContext, setForeignContext] = useState(false), [foreignLedger, setForeignLedger] = useState(false);
  const [huntActive, setHuntActive] = useState(false), [paused, setPaused] = useState(false), [accessible, setAccessible] = useState(true);
  const [attempts, setAttempts] = useState(0);
  const presence = station.startsWith("forge")
    ? homeworldBiomaskWorkshopPresenceV2(forgeObservation(save, station === "forge-foreign", station === "forge-far", station === "forge-obstructed"))
    : station.startsWith("ship") ? shipBiomaskWorkshopPresenceV2({ roomId: "wall-armory",
      ...(station === "ship-near" ? SHIP_INTERIOR_25D_ROOMS["wall-armory"].station.approach : { x: 32, y: 32 }) })
      : { kind: "remote" as const, inInteractionRange: false };
  const context: BiomaskWorkshopContextV2 = { ...presence, ownerCreatedAt: foreignContext ? FOREIGN : save.createdAt,
    huntActive, active: true, accessible, paused };
  async function onCommand(command: BiomaskWorkshopCommandV2) {
    setAttempts(value => value + 1);
    const live = current.current;
    if (!live.biomaskCampaignV2) throw new Error("Missing fixture ledger");
    const result = applyBiomaskWorkshopV2(live.biomaskCampaignV2, command, context, live.profile.clanMarks);
    if (!result.ok) return result;
    const written = writeSaveWithStatus({ ...live, biomaskCampaignV2: result.state,
      profile: { ...live.profile, clanMarks: result.clanMarks } }, storage, KEY);
    if (!written.persisted) return { ok: false, message: `Écriture non confirmée : ${written.failure}. Le dossier affiché est conservé.` };
    current.current = written.save; setSave(written.save); return { ok: true, message: result.message };
  }
  const raw = foreignLedger && save.biomaskCampaignV2 ? { ...save.biomaskCampaignV2, ownerCreatedAt: FOREIGN } : save.biomaskCampaignV2;
  return <main data-biomask-workshop-fixture><aside className="fixture-scope">
    <strong>Recette de composants — données initiales déclarées</strong>
    <p>30 marques au départ, quatre retours de chasse préparés par les vrais modèles. Les positions ci-dessous sont des observations de test ; aucun trajet de personnage n’est simulé.</p>
    <label>Observation du poste <select data-qa-station value={station} onChange={event => {
      sessionStorage.setItem("biomask-workshop-qa-station", event.target.value); setStation(event.target.value);
    }}><option value="remote">À distance</option><option value="ship-near">Armurerie · près du poste</option><option value="ship-far">Armurerie · hors de portée</option>
      <option value="forge-near">Forge · près du service</option><option value="forge-far">Forge · hors de portée</option><option value="forge-obstructed">Forge · point proche obstrué</option><option value="forge-foreign">Forge · observation d’un autre propriétaire</option></select></label>
    <label><input data-qa-quota type="checkbox" checked={quota} onChange={event => { refuseWrites = event.target.checked; setQuota(event.target.checked); }} />Refuser les écritures (quota déclaré)</label>
    <label><input data-qa-foreign-context type="checkbox" checked={foreignContext} onChange={event => setForeignContext(event.target.checked)} />Contexte d’une autre campagne</label>
    <label><input data-qa-foreign-ledger type="checkbox" checked={foreignLedger} onChange={event => setForeignLedger(event.target.checked)} />Dossier d’une autre campagne</label>
    <label><input data-qa-hunt-active type="checkbox" checked={huntActive} onChange={event => setHuntActive(event.target.checked)} />Chasse suspendue</label>
    <label><input data-qa-paused type="checkbox" checked={paused} onChange={event => setPaused(event.target.checked)} />Interface en pause</label>
    <label><input data-qa-accessible type="checkbox" checked={accessible} onChange={event => setAccessible(event.target.checked)} />Service autorisé</label>
    <button data-qa-change-selection onClick={() => setSelectedMaskId(value => value === "scar" ? "jungle" : "scar")}>Changer la sélection sans enregistrer une pièce</button>
    <output data-qa-presence>{presence.kind} · {presence.inInteractionRange ? "à portée" : "hors de portée"}</output>
  </aside>
    <BiomaskWorkshopPanelV2 state={raw} ownerCreatedAt={save.createdAt} selectedMaskId={selectedMaskId}
      appearance={save.appearance} clanMarks={save.profile.clanMarks} context={context} onCommand={onCommand} />
    <details className="fixture-state"><summary>État technique de la recette</summary><pre data-qa-snapshot>{JSON.stringify({
      state: save.biomaskCampaignV2, clanMarks: save.profile.clanMarks, attempts, context,
    }, null, 2)}</pre></details>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Host />);
