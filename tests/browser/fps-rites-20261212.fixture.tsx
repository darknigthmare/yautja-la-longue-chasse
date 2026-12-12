import React from "react";
import { createRoot } from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { MISSION_BY_ID } from "../../app/game/data";
import { createAmengiNativeHuntV1 } from "../../app/game/systems/amengiNativeHuntV1";
import { createQueenDescentActionV1 } from "../../app/game/systems/queenDescentActionV1";
import { normalizeHuntAccessibilityV112 } from "../../app/game/systems/huntAccessibilityV112";
import { validateHuntCustomLevelV1, type HuntCustomLevelV1 } from "../../app/game/systems/huntCustomLevelV1";
import type { MissionDefinition } from "../../app/game/types";

const profile = new URLSearchParams(location.search).get("profile");
const save = defaultSave("2026-12-12T00:00:00.000Z");
const root = createRoot(document.getElementById("root")!);
let mission: MissionDefinition = MISSION_BY_ID["volcano-bad-blood"];
let level: HuntCustomLevelV1 | undefined;
if (profile === "rite") {
  // A declared pre-mount practice lane. One real V7 drone, no corpse,
  // wound, trophy or extraction seeded into the running simulation.
  const source = createAmengiNativeHuntV1("AME-P-M01", 1);
  const template = createQueenDescentActionV1({ seed: 7 }).mission;
  const wave = template.enemyWaves.find(w => w.trigger === "start")!;
  const world = { ...source.level.world, missionId: template.id, platforms: [], hazards: [], climbables: [], covers: [],
    trapSockets: [], pits: [], routes: source.level.world.routes.map(route => ({ ...route,
      waypointIds: source.level.world.surfaces.map(surface => surface.id) })) };
  level = { id: "qa-fps-rites", world, backdrop: source.level.backdrop, materials: source.level.materials };
  const practice: MissionDefinition = { ...template, title: "Atelier de gestes", subtitle: "Essai isolé",
    briefing: "Mise en situation pour les commandes de soin et de rite.", baseRewards: { honor: 0, clanMarks: 0 },
    enemyWaves: [{ ...wave, count: 1, health: 25, moveSpeed: 0, damage: 5 }] };
  const errors = validateHuntCustomLevelV1(level, { missionId: practice.id,
    recoverCount: practice.objectives.find(o => o.kind === "recover")?.targetCount ?? 0, checkpointCount: 3, waveIds: [wave.id] });
  if (errors.length) throw Error(errors.join("\n"));
  mission = practice;
} else if (profile !== "memory") throw Error("Unknown profile");
const leave = () => root.render(<p>Fin du contrôle</p>);
root.render(<HuntCanvas mission={mission} customLevel={level} encounterRun={profile === "rite" ? 2 : 1} loadout={save.loadout}
  inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
  controlBindings={save.settings.controlBindings} huntAccessibility={normalizeHuntAccessibilityV112({ ...save.settings.huntAccessibility, ritualTiming: "unlimited" })}
  reducedGore={true} screenShake={false} highContrastVision={false} onFinish={leave} onAbort={leave} />);
