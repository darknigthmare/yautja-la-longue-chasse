import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import ClanShipSpaceEncounter from "../../app/game/ClanShipSpaceEncounter";
import { ClanWarFieldActionV1, type ClanWarFieldActionKindV1 } from "../../app/game/ClanWarFieldActionV1";
import { defaultSave } from "../../app/game/save";
import {
  actClanShipSpaceEncounter, createClanShipSpaceEncounter,
  type ClanShipSpaceCommand, type ClanShipSpaceKind,
} from "../../app/game/systems/clanShipSpaceEncounter";
import { createClanWarFieldActionV1 } from "../../app/game/systems/clanWarFieldActionV1";
import { createShipBoardingV1 } from "../../app/game/systems/shipBoardingV1";
import type { DifficultyId } from "../../app/game/types";

/**
 * QA host for scripts/qa-space-battle-boarding-chain-v1.mjs.
 *
 * ?view=chain (default): the real ClanShipSpaceEncounter, wired the way
 *   ClanShipOperationsPanel wires it (pilot seed + boardingHunter taken from a
 *   save, no onBoarding hook), over the real turn-based encounter reducer.
 *   Query: kind=interception|escort|recovery, seed=<int>, difficulty=<DifficultyId>.
 * ?view=field: the real ClanWarFieldActionV1.
 *   Query: kind=assault|front|stealth, seed, biome, difficulty.
 *
 * The hunter is a synthetic default save; `difficulty` only overrides
 * `save.settings.difficultyId` (the player's own difficulty setting).
 * Everything the owner receives is logged on `window.__chainQa`.
 * `levelFor*` return the generated level (deck plan, objectives) — the same
 * static layout the briefing and the in-game map show — so the script can plan a route.
 */
interface ChainQaLog {
  commands: { type: string; expectedTurn: number; accepted: boolean; status: string }[];
  piloting: boolean[];
  status: string;
  history: string[];
  field: unknown[];
  fieldExits: number;
  levelForBoarding(direction: "attack" | "defence", shipClassId: string, seed: number): unknown;
  levelForField(kind: ClanWarFieldActionKindV1, seed: number, enemyClanName: string, regionName: string, biome?: string): unknown;
}
declare global { interface Window { __chainQa: ChainQaLog } }
const describe = (made: { mission: { objectives: readonly { kind: string; targetCount?: number }[] }; level: { id: string; world: unknown } }) =>
  ({ id: made.level.id, world: made.level.world, objectives: made.mission.objectives.map(({ kind, targetCount }) => ({ kind, targetCount })) });
const log: ChainQaLog = {
  commands: [], piloting: [], status: "active", history: [], field: [], fieldExits: 0,
  levelForBoarding: (direction, shipClassId, seed) => describe(createShipBoardingV1({ direction, shipClassId, seed })),
  levelForField: (kind, seed, enemyClanName, regionName, biome) => describe(createClanWarFieldActionV1({ kind, seed, enemyClanName, regionName, biome })),
};
window.__chainQa = log;
const query = new URLSearchParams(location.search);
const difficulty = (query.get("difficulty") ?? "hunter") as DifficultyId;
function useQaSave() {
  return useMemo(() => {
    const save = defaultSave("2026-12-05T10:00:00.000Z");
    return { ...save, settings: { ...save.settings, difficultyId: difficulty, screenShake: false } };
  }, []);
}

function Chain() {
  const save = useQaSave();
  const [encounter, setEncounter] = useState(() => createClanShipSpaceEncounter((query.get("kind") ?? "interception") as ClanShipSpaceKind));
  const [piloting, setPiloting] = useState(false);
  const onCommand = (command: ClanShipSpaceCommand) => {
    const result = actClanShipSpaceEncounter(encounter, command);
    log.commands.push({ type: command.type, expectedTurn: command.expectedTurn, accepted: result.accepted, status: result.state.status });
    if (result.accepted) { setEncounter(result.state); log.status = result.state.status; log.history = [...result.state.history]; }
    return result.accepted;
  };
  return <main style={{ maxWidth: 1180, margin: "0 auto", padding: 8 }} data-qa-status={encounter.status} data-qa-turn={encounter.turn}
    data-qa-history={encounter.history.join(",")} data-qa-piloting={piloting}>
    <ClanShipSpaceEncounter encounter={encounter} onCommand={onCommand}
      pilot={{ seed: Number(query.get("seed") ?? 1), encounterId: `qa-${encounter.kind}` }}
      onPilotingChange={(active) => { log.piloting.push(active); setPiloting(active); }}
      boardingHunter={{ loadout: save.loadout, inventory: save.inventory, appearance: save.appearance, difficulty: save.settings.difficultyId,
        controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
        reducedGore: save.settings.reducedGore, screenShake: save.settings.screenShake, highContrastVision: save.settings.highContrastVision }} />
  </main>;
}

function Field() {
  const save = useQaSave();
  const [done, setDone] = useState<string | null>(null);
  if (done) return <p data-fixture-done={done} style={{ padding: 24 }}>Table de guerre · résultat consigné : {done}</p>;
  return <div style={{ position: "fixed", inset: 0, background: "#000", overflow: "auto" }}>
    <ClanWarFieldActionV1 kind={(query.get("kind") ?? "assault") as ClanWarFieldActionKindV1} seed={Number(query.get("seed") ?? 7)}
      biome={query.get("biome") ?? undefined} regionName={query.get("region") ?? "Crête des Cendres"}
      enemyClanName={query.get("clan") ?? "Korthas"} save={save}
      onComplete={(result) => { log.field.push(result); setDone(String(result.outcome)); }}
      onExit={() => { log.fieldExits += 1; }} />
  </div>;
}

createRoot(document.getElementById("root")!).render(query.get("view") === "field" ? <Field /> : <Chain />);
