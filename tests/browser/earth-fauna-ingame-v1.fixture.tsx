import React from "react";
import { createRoot } from "react-dom/client";
import EarthOkavangoV171 from "../../app/game/EarthOkavangoV171";
import { EarthRealtimeV1 } from "../../app/game/EarthRealtimeV1";
import { defaultSave } from "../../app/game/save";
import { commitEarthOkavangoV171, inspectEarthOkavangoV171, type EarthOkavangoAccessV171 } from "../../app/game/systems/earthOkavangoV171";
import { earthContractChoicesV1, settleEarthRealtimeV1, type EarthRealtimeResultV1 } from "../../app/game/systems/earthRealtimeV1";

/**
 * Browser QA host of the Earth fauna in game (scripts/qa-earth-fauna-ingame-v1.mjs), after
 * tests/browser/earth-realtime-v1.fixture.tsx. Query: ?start=okavango | contract&hunt=04 (04A and 04B archived first,
 * with the first option of each briefing choice, so the beast hunt T-CT-04B-chasse opens; 01A and 03A cannot be archived
 * this way, they need the Okavango and Pantanal surveys first) | beast&contract=T-CT-0nB-chasse (EarthRealtimeV1 opened
 * directly on that level, the register skipped).
 */
const query = new URLSearchParams(location.search);
const owner = "2026-12-06T10:00:00.000Z";
const save = defaultSave(owner);
const access: EarthOkavangoAccessV171 = { allowed: true, owner, hullInstanceId: "qa-hull", fieldAdmission: { rank: "elder", era: "E4" } };
const log = { receipts: [] as EarthRealtimeResultV1[], messages: [] as string[] };
(window as unknown as { __earthRealtimeQa: typeof log }).__earthRealtimeQa = log;

function seed(): unknown {
  let state: unknown = null;
  const settle = (receipt: EarthRealtimeResultV1) => {
    const result = settleEarthRealtimeV1(state, access, receipt);
    if (!result.accepted) throw new Error(result.message);
    state = result.state;
  };
  const start = query.get("start");
  if (start === "contract") {
    const hunt = query.get("hunt") ?? "04";
    for (const id of ["T-CT-" + hunt + "A", "T-CT-" + hunt + "B"]) {
      const choices = Object.fromEntries(earthContractChoicesV1(id).map((goal) => [goal.goalId, goal.options[0]?.id ?? ""]));
      settle({ mission: "contract", contractId: id, stage: "archived", choices });
    }
  }
  if (start === "argos") {
    // The ARGOS trap opens on a counter-hunt (Indice 80): the same exposed withdrawals as tests/helpers/earth-argos-fixture.mjs.
    for (let i = 0; i < 10; i += 1) for (const order of [{ kind: "field-prepare", contractId: "T-CT-05A" },
      { kind: "field-act", command: { kind: "move", direction: "right" } }, { kind: "field-act", command: { kind: "move", direction: "right" } },
      { kind: "field-act", command: { kind: "withdraw" } }] as const) {
      const step = commitEarthOkavangoV171(state, order as never, access);
      if (!step.accepted) throw new Error(step.reason);
      state = step.state;
    }
  }
  if (start === "argos") settle({ mission: "contract", contractId: "T-CT-19A", stage: "captured", choices: {} });
  return state;
}
const initial = seed();

/** One beast hunt opened directly in EarthRealtimeV1 (the register skipped). */
function Beast() {
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
    <EarthRealtimeV1 request={{ mission: "contract", contractId: query.get("contract") ?? "T-CT-04B-chasse" }} loadout={save.loadout} inventory={save.inventory}
      appearance={save.appearance} difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
      huntAccessibility={save.settings.huntAccessibility} reducedGore={save.settings.reducedGore} screenShake={false}
      highContrastVision={save.settings.highContrastVision} onComplete={(receipt) => { log.receipts.push(receipt); }} />
  </main>;
}

function Host() {
  const [register, setRegister] = React.useState<unknown>(initial);
  const [notice, setNotice] = React.useState("");
  const view = inspectEarthOkavangoV171(register, owner).view;
  return <main style={{ maxWidth: 1100, margin: "0 auto", padding: 16 }}>
    <EarthOkavangoV171 view={view} appearance={save.appearance} loadout={save.loadout} fieldAdmission={access.allowed ? access.fieldAdmission : undefined}
      blocked={false} notice={notice} onClose={() => {}} onSettings={() => {}}
      onOrder={(order) => {
        const step = commitEarthOkavangoV171(register, order, access);
        if (!step.accepted) { setNotice(step.reason); return false; }
        setRegister(step.state); setNotice(""); return true;
      }}
      inPerson={{ hunter: { loadout: save.loadout, inventory: save.inventory, appearance: save.appearance, difficulty: save.settings.difficultyId,
        controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
        reducedGore: save.settings.reducedGore, screenShake: false, highContrastVision: save.settings.highContrastVision },
      onSettle: (receipt) => {
        log.receipts.push(receipt);
        const result = settleEarthRealtimeV1(register, access, receipt);
        log.messages.push(result.message);
        setNotice(result.message);
        if (result.accepted && result.changed) setRegister(result.state);
        return result.accepted;
      } }} />
  </main>;
}
createRoot(document.getElementById("root")!).render(query.get("start") === "beast" ? <Beast /> : <Host />);
