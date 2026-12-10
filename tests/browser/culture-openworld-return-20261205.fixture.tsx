import { useState } from "react";
import { createRoot } from "react-dom/client";
import HomeworldOpenWorldV225, { type OpenTravelCommitResultV229, type OpenWorldExitV225 } from "../../app/game/HomeworldOpenWorldV225";
import { defaultSave, loadSave, SAVE_STORAGE_KEY, writeSaveWithStatus } from "../../app/game/save";
import type { SaveGame } from "../../app/game/types";
import { createOpenWorldV225, openRegionV225, type OpenCompanionV225 } from "../../app/game/systems/homeworldOpenWorldV225";
import type { HomeworldRegionIdV68 } from "../../app/game/systems/homeworldRegionsV68";
import { activeHoundV147, emptyHuntingHoundsV147, houndAptitudeV147, recruitHoundV147, selectHoundForHuntV147 } from "../../app/game/systems/huntingHoundsV147";
import { createMobilityLedger } from "../../app/game/systems/mobility/ledger";
import { prepareOpenTravelSettlementV229, type OpenTravelDepartureV229 } from "../../app/game/systems/openTravelSettlementV229";

const OWNER = "2026-12-05T00:00:00.000Z";
const MODEL = "clan_hoverbike";
const CLOSED_KEY = "culture-openworld-return.closed";
const scenario = new URLSearchParams(location.search).get("scenario") ?? "return-quota";
const fault = scenario.endsWith("quota") ? "quota" : scenario.endsWith("readback") ? "readback" : null;
let faultArmed = false, faultUsed = false, failReadback = false, writeAttempts = 0, primaryWrites = 0, prepareCalls = 0;
let lastStatus: OpenTravelCommitResultV229["status"] | null = null;
const calls: { regionId: HomeworldRegionIdV68 | null; exit: OpenWorldExitV225; serialized: string; sameAsPrevious: boolean }[] = [];

/** Real storage and writer; only the selected first write/readback is fault-injected. */
const storage: Storage = {
  get length() { return localStorage.length; },
  key: index => localStorage.key(index), clear: () => localStorage.clear(), removeItem: key => localStorage.removeItem(key),
  getItem(key) {
    if (key === SAVE_STORAGE_KEY && failReadback) { failReadback = false; throw new Error("Prepared readback failure"); }
    return localStorage.getItem(key);
  },
  setItem(key, value) {
    if (key === SAVE_STORAGE_KEY && faultArmed) {
      writeAttempts++;
      if (fault === "quota" && !faultUsed) { faultUsed = true; throw new DOMException("Prepared quota failure", "QuotaExceededError"); }
    }
    localStorage.setItem(key, value);
    if (key === SAVE_STORAGE_KEY && faultArmed) {
      primaryWrites++;
      if (fault === "readback" && !faultUsed) { faultUsed = true; failReadback = true; }
    }
  },
};

/** Prepared eligible save, then a native trip from the Forges except the two gate fixtures. */
function prepare(): SaveGame {
  const save = defaultSave(OWNER);
  save.profile.honor = 300; save.profile.rankId = "blooded"; save.profile.acquiredRankIdV166 = "blooded";
  save.profile.clanMarks = 1000;
  save.mobilityV1 = createMobilityLedger(OWNER); save.mobilityV1.circulationPermit = true;
  save.mobilityV1.owned.push({ id: MODEL, acquiredBy: "purchase", energy: 80, condition: 90, bond: 0,
    distance: 0, upgrades: { drive: 0, armor: 0, cargo: 0, cooling: 0 } });
  const recruited = recruitHoundV147(emptyHuntingHoundsV147(), { id: "breche", name: "Brèche", catalogueId: "original-companion-01" });
  if (!recruited.ok) throw new Error("Hound fixture recruitment failed");
  const selected = selectHoundForHuntV147({ ...recruited.state, hounds: recruited.state.hounds.map(hound => ({ ...hound, bond: 80 })) }, "breche");
  if (!selected.ok) throw new Error("Hound fixture selection failed");
  save.houndsV147 = selected.state;
  return save;
}
if (!localStorage.getItem(SAVE_STORAGE_KEY)) {
  const initialWrite = writeSaveWithStatus(prepare(), storage);
  if (!initialWrite.persisted) throw new Error("Fixture seed could not be saved: " + initialWrite.failure);
}
const initialSave = loadSave(storage), vehicle = initialSave.mobilityV1!.owned.find(item => item.id === MODEL)!;
const hound = activeHoundV147(initialSave.houndsV147)!;
const companions: OpenCompanionV225[] = [{ kind: "hound", id: hound.id, name: hound.name, bond: hound.bond,
  aptitude: houndAptitudeV147(hound.catalogueId) }];
const departure: OpenTravelDepartureV229 = { runId: "browser-" + scenario + "-001", ownerCreatedAt: OWNER,
  modelId: MODEL, isMount: false, expectedRevision: initialSave.mobilityV1!.revision };
faultArmed = true;

function read() {
  const saved = loadSave(localStorage);
  return { scenario, departure, calls: calls.map(call => ({ ...call })), writeAttempts, primaryWrites, prepareCalls, lastStatus,
    closed: localStorage.getItem(CLOSED_KEY) === scenario, bytes: localStorage.getItem(SAVE_STORAGE_KEY),
    persisted: { revision: saved.mobilityV1!.revision, vehicle: saved.mobilityV1!.owned.find(item => item.id === MODEL),
      honor: saved.profile.honor, clanMarks: saved.profile.clanMarks, hound: activeHoundV147(saved.houndsV147),
      settledRuns: saved.homeworldWildsV229?.settledRuns ?? [], tally: saved.homeworldWildsV229?.tally ?? null } };
}
declare global { interface Window { __cultureOpenworldReturnRead: typeof read } }
window.__cultureOpenworldReturnRead = read;

function Fixture() {
  const [started, setStarted] = useState(false), [closed, setClosed] = useState(localStorage.getItem(CLOSED_KEY) === scenario);
  const [initial] = useState(() => {
    const state = createOpenWorldV225(MODEL, { energy: vehicle.energy, condition: vehicle.condition, companions, rulesVersion: 2 });
    if (scenario.startsWith("gate-")) Object.assign(state, openRegionV225("glass-desert").gate, { enemies: {} });
    return state;
  });
  const commit = (regionId: HomeworldRegionIdV68 | null, exit: OpenWorldExitV225): OpenTravelCommitResultV229 => {
    calls.push({ regionId, exit, serialized: JSON.stringify(exit), sameAsPrevious: calls.at(-1)?.exit === exit });
    if (regionId && scenario === "gate-denied") {
      lastStatus = "gate-refused";
      return { status: "gate-refused", message: "La porte reste fermée : poursuis ta traversée." };
    }
    prepareCalls++;
    const current = loadSave(storage), prepared = prepareOpenTravelSettlementV229(current, exit, departure);
    if (prepared.status === "refused") {
      lastStatus = "write-refused";
      return { status: "write-refused", message: prepared.message };
    }
    if (prepared.status === "ready" && Object.keys(prepared.update).length) {
      const written = writeSaveWithStatus({ ...current, ...prepared.update, updatedAt: exit.completedAt }, storage);
      if (!written.persisted) {
        lastStatus = "write-refused";
        return { status: "write-refused", message: "La sauvegarde du retour n’a pas pu être confirmée." };
      }
    }
    lastStatus = prepared.status === "already-settled" ? "already-settled" : "accepted";
    localStorage.setItem(CLOSED_KEY, scenario); setClosed(true);
    return { status: lastStatus };
  };
  return <main>
    <h1>Recette du retour durable</h1>
    <p>{scenario.startsWith("gate-") ? "Porte préparée, puis contrôle de la continuation et du retour." : "Départ réel des Forges : engin personnel, chien sélectionné au lien 80."}</p>
    {closed ? <section data-durable-return="true"><h2>Retour confirmé</h2><p>Le registre est relu depuis la sauvegarde.</p>
      <pre>{JSON.stringify(read().persisted, null, 2)}</pre></section> : <>
      {!started && <button type="button" onClick={() => setStarted(true)}>Démarrer la scène</button>}
      <HomeworldOpenWorldV225 modelId={MODEL} energy={vehicle.energy} condition={vehicle.condition} levels={vehicle.upgrades}
        companions={companions} expeditions={{}} initialState={initial} suspended={!started}
        onEnterRegion={(regionId, exit) => commit(regionId, exit)} onExit={exit => commit(null, exit)} />
    </>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
