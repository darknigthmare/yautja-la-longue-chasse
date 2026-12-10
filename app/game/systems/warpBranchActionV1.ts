import rawData from "../data/warpBranchActionV1.json";
import { W01_FJORD_FORK, W01_FJORD_LIMIT, W01_FJORD_ROUTES, warpFjordWithinReach,
  type WarpFjordAction, type WarpFjordRecord, type WarpFjordRoute } from "./warpFjordW01";
import { W01_FORTRESS_APPROACH, W01_FORTRESS_HALL_START, W01_FORTRESS_LIMIT, W01_FORTRESS_TABLE, W01_FORTRESS_TIDE_POST,
  warpFortressNextStage, type WarpFortressAction, type WarpFortressRecord } from "./warpFortressW01";
import { cliffView, W01_CLIFF, type CliffAction, type WarpCliffRecord } from "./warpCliffW01";
import { W03_HARBOR_LIMIT, warpHarborNextStage, warpHarborPosition, type WarpHarborAction, type WarpHarborRecord } from "./warpHarborW03";
import { W04_PLAINS_LIMIT, W04_PLAINS_STOPS, warpPlainsNextStage, type WarpPlainsAction, type WarpPlainsRecord } from "./warpPlainsW04";
import { W05_AIRFIELD_LIMIT, W05_AIRFIELD_STOPS, warpAirfieldAccepts, warpAirfieldNextStage,
  type WarpAirfieldAction, type WarpAirfieldDial, type WarpAirfieldLane, type WarpAirfieldRecord } from "./warpAirfieldW05";
import { WARP_BRANCH_ENCOUNTERS, warpEncounterAllows, warpEncounterView,
  type WarpEncounterAction, type WarpEncounterBranch, type WarpEncounterRecord } from "./warpBranchEncounterV165";
import {
  advanceWarpAirfieldW05, advanceWarpBranchEncounterV165, advanceWarpCliffW01, advanceWarpFjordW01, advanceWarpFortressW01,
  advanceWarpHarborW03, advanceWarpPlainsW04, advanceWarpSurveyR2, branchVisitV165, returnFromWarpV165, warpHarborAlertedW03,
  type WarpEpochsStateV165, type WarpSurveyActionR2, type WarpSurveyR2, type WarpUpdateV165,
} from "./warpEpochsV165";
import { readWarpFieldRecord, W05_AIRFIELD_JOURNAL } from "./warpFieldJournalV165";

/**
 * Warp W-01 → W-05 played in real time (V1).
 *
 * Real-time counterpart of the button scenes of the Warp panel
 * (`WarpFjordScene`, `WarpFortressScene`, `WarpCliffScene`, `WarpSurveySceneR2`,
 * `WarpHarborScene`, `WarpPlainsScene`, `WarpAirfieldScene`,
 * `WarpBranchEncounterV165`). Sources: Bible L-10 « Le Warp, époques canon »,
 * WU-E05 and the branch systems listed in the imports.
 *
 * Outcome contract: the simulation never writes anything itself. It EMITS the
 * very action objects the button scenes send (`{ kind, at, … }`), at the
 * moment the player performs the gesture, and the host applies each one with
 * the untouched reducer (`applyWarpBranchActionV1` → `advanceWarp*`). Every
 * save written by the real-time version is therefore a save the buttons can
 * write; no save field is added. Hazards (sweeps, beam) are feel only: being
 * spotted pushes the hunter back and is never recorded.
 *
 * Real-time readings of the button abstractions (data: `warpBranchActionV1.json`):
 * - integer posts → continuous walking; `at` = the rounded position;
 * - cliff exchanges → a telegraphed window; letting it lapse sends the first
 *   wrong response of `tuning.cliff.timeoutOrder` (hesitation is an error);
 * - encounter turns → beats; a lapsed beat sends `timeoutWarning` (stay
 *   exposed) on a warning beat and `timeoutOpening` (guard) on an opening;
 * - W-05 lanes → gates flying at the module; a gate crossed in the right lane
 *   sends the stage action, a missed gate loops back;
 * - W-05 dial → a rotating dial, pressed when it shows the sign read at the shelter.
 *
 * Pure and deterministic: no clock, no randomness; time comes in through `dt`.
 */

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

export type WarpActionHazardV1 = {
  id: string; label: string; kind: "sweep" | "beam"; from: number; to: number;
  periodSeconds: number; activeFrom: number; activeTo: number; crouchSafe: boolean;
};
export interface WarpBranchActionDataV1 {
  version: 1;
  tuning: {
    walkSpeed: number; crouchSpeed: number; maxFrameSeconds: number; subStepSeconds: number; pendingSeconds: number;
    spottedPushback: number; flashSeconds: number;
    cliff: { telegraphSeconds: number; timeoutOrder: ("cover" | "step" | "strike")[] };
    fight: { beatSeconds: number; timeoutWarning: "attack" | "guard"; timeoutOpening: "attack" | "guard" };
    flight: { gateSeconds: number; respawnSeconds: number };
    dial: { symbolSeconds: number; order: WarpAirfieldDial[] };
  };
  scenes: Record<WarpActionSceneKindV1, { branch: string; title: string; art: string; sky: [string, string]; ground: string; limit: number }>;
  hazards: Record<string, WarpActionHazardV1[]>;
  texts: Record<string, string>;
}
export const WARP_BRANCH_ACTION_DATA_V1 = rawData as unknown as WarpBranchActionDataV1;

// ---------------------------------------------------------------------------
// Scenes and emitted actions
// ---------------------------------------------------------------------------

export type WarpActionSceneV1 =
  | { kind: "fjord"; record?: WarpFjordRecord }
  | { kind: "fortress"; record?: WarpFortressRecord; route: WarpFjordRoute }
  | { kind: "cliff"; record?: WarpCliffRecord }
  | { kind: "survey"; survey?: WarpSurveyR2 }
  | { kind: "harbor"; record?: WarpHarborRecord; alerted: boolean }
  | { kind: "plains"; record?: WarpPlainsRecord }
  | { kind: "airfield"; record?: WarpAirfieldRecord }
  | { kind: "encounter"; branch: WarpEncounterBranch; record?: WarpEncounterRecord };
export type WarpActionSceneKindV1 = WarpActionSceneV1["kind"];

/** Exactly what the matching button scene would send. `encounter-retreat` = its `onRetreat`. */
export type WarpActionEmitV1 =
  | { scene: "fjord"; action: WarpFjordAction }
  | { scene: "fortress"; action: WarpFortressAction }
  | { scene: "cliff"; action: CliffAction }
  | { scene: "survey"; action: WarpSurveyActionR2 }
  | { scene: "harbor"; action: WarpHarborAction }
  | { scene: "plains"; action: WarpPlainsAction }
  | { scene: "airfield"; action: WarpAirfieldAction }
  | { scene: "encounter"; branch: WarpEncounterBranch; action: WarpEncounterAction }
  | { scene: "encounter-retreat"; branch: WarpEncounterBranch };

/** Applies one emitted action with the button reducer — the same call the panel makes for a button. */
export function applyWarpBranchActionV1(state: WarpEpochsStateV165, emit: WarpActionEmitV1): WarpUpdateV165 {
  switch (emit.scene) {
    case "fjord": return advanceWarpFjordW01(state, emit.action);
    case "fortress": return advanceWarpFortressW01(state, emit.action);
    case "cliff": return advanceWarpCliffW01(state, emit.action);
    case "survey": return advanceWarpSurveyR2(state, emit.action);
    case "harbor": return advanceWarpHarborW03(state, emit.action);
    case "plains": return advanceWarpPlainsW04(state, emit.action);
    case "airfield": return advanceWarpAirfieldW05(state, emit.action);
    case "encounter": return advanceWarpBranchEncounterV165(state, emit.branch, emit.action);
    case "encounter-retreat": return returnFromWarpV165(state);
  }
}

/** The scene the panel currently shows for a branch scene id, read from the Warp state. */
export function warpActionSceneFromStateV1(state: WarpEpochsStateV165, id: WarpActionSceneKindV1, branch?: WarpEncounterBranch): WarpActionSceneV1 {
  const w01 = branchVisitV165(state, "W-01");
  switch (id) {
    case "fjord": return { kind: "fjord", record: w01.fjordW01 };
    case "fortress": return { kind: "fortress", record: w01.fortressW01, route: w01.fjordW01?.route ?? "quai" };
    case "cliff": return { kind: "cliff", record: w01.cliffW01 };
    case "survey": return { kind: "survey", survey: state.firstSurveyR2 };
    case "harbor": return { kind: "harbor", record: branchVisitV165(state, "W-03").harborW03, alerted: warpHarborAlertedW03(state) };
    case "plains": return { kind: "plains", record: branchVisitV165(state, "W-04").plainsW04 };
    case "airfield": return { kind: "airfield", record: readWarpFieldRecord(W05_AIRFIELD_JOURNAL, branchVisitV165(state, "W-05").fieldSurvey) };
    case "encounter": {
      const b = branch ?? "W-03";
      return { kind: "encounter", branch: b, record: branchVisitV165(state, b).branchEncounter };
    }
  }
}

/** Changes whenever the persisted record of the scene changes (used to clear a pending gesture). */
export function warpActionSceneKeyV1(scene: WarpActionSceneV1): string {
  switch (scene.kind) {
    case "fjord": return `fjord:${scene.record ? (scene.record.returned ? "r" : scene.record.route) : "-"}`;
    case "fortress": return `fortress:${scene.record?.stage ?? "-"}`;
    case "cliff": return `cliff:${scene.record?.journal.length ?? 0}`;
    case "survey": return `survey:${scene.survey ? scene.survey.stage + (scene.survey.nicheVisited ? "+n" : "") : "-"}`;
    case "harbor": return `harbor:${scene.record?.stage ?? "-"}`;
    case "plains": return `plains:${scene.record?.stage ?? "-"}`;
    case "airfield": return `airfield:${scene.record?.stage ?? "-"}`;
    case "encounter": return `encounter:${scene.branch}:${scene.record?.actions.length ?? 0}`;
  }
}

// ---------------------------------------------------------------------------
// Plan: what the current record lets the hunter do
// ---------------------------------------------------------------------------

export type WarpActionLayerV1 = "grotte" | "quai" | "falaise" | "sol";
export type WarpActionModeV1 = "walk" | "duel" | "fight" | "flight" | "done";
export interface WarpActionTargetV1 {
  id: string;
  at: number;
  /** Rounded position must be within `reach` of `at` (1 for the ±1 posts of W-01 fjord and W-02, else 0). */
  reach: number;
  label: string;
  key: "interact" | "up";
  /** Local change of footing (W-01 fork) instead of an emitted action. */
  layer?: WarpActionLayerV1;
  emit?: (at: number, sim: WarpActionSimV1) => WarpActionEmitV1 | { refused: string };
}
export interface WarpActionPlanV1 {
  mode: WarpActionModeV1;
  title: string;
  prompt: string;
  limit: number;
  min: number;
  max: number;
  layer: WarpActionLayerV1;
  targets: WarpActionTargetV1[];
  hazards: WarpActionHazardV1[];
  /** duel: cliff threat; fight: encounter view; flight: required lane. */
  threat?: "cover" | "step" | "strike";
  lane?: WarpAirfieldLane;
  air?: boolean;
}

const D = () => WARP_BRANCH_ACTION_DATA_V1;
const hazards = (key: string) => D().hazards[key] ?? [];

export const WARP_FLIGHT_LANES_V1: readonly WarpAirfieldLane[] = ["haut", "milieu", "bas"];

/** Builds the plan for the scene; `layer` only matters for the W-01 fjord. */
export function warpActionPlanV1(scene: WarpActionSceneV1, layer: WarpActionLayerV1 = "sol"): WarpActionPlanV1 {
  const meta = D().scenes[scene.kind];
  const base = { title: meta.title, limit: meta.limit, layer: "sol" as WarpActionLayerV1, hazards: [] as WarpActionHazardV1[] };
  switch (scene.kind) {
    case "fjord": {
      const record = scene.record;
      if (record?.returned) return { ...base, mode: "done", prompt: "Relevé archivé à bord.", min: 0, max: 0, targets: [] };
      const fixed = record?.route;
      const here: WarpActionLayerV1 = layer === "quai" || layer === "falaise" ? layer : "grotte";
      if (here === "grotte") {
        const targets: WarpActionTargetV1[] = [
          { id: "to-quai", at: W01_FJORD_FORK, reach: 1, label: "Descendre aux quais", key: "interact", layer: "quai" },
          { id: "to-falaise", at: W01_FJORD_FORK, reach: 1, label: "Grimper à la corniche", key: "up", layer: "falaise" },
        ];
        if (record) targets.unshift({ id: "report", at: 0, reach: 1, label: "Franchir la fenêtre avec le relevé", key: "interact",
          emit: at => ({ scene: "fjord", action: { kind: "report", route: "grotte", at } }) });
        return { ...base, mode: "walk", layer: "grotte", min: 0, max: W01_FJORD_FORK,
          prompt: record ? "Rapporte le relevé à l’ancre de la caverne." : "Sors de la caverne : les quais en bas, la corniche en hauteur.",
          targets: fixed ? targets.filter(t => t.layer !== (fixed === "quai" ? "falaise" : "quai")) : targets };
      }
      const route = W01_FJORD_ROUTES[here];
      const targets: WarpActionTargetV1[] = [{ id: "to-grotte", at: W01_FJORD_FORK, reach: 0, label: "Rejoindre la caverne", key: "interact", layer: "grotte" }];
      if (!record) targets.push({ id: "observe", at: route.checkpoint, reach: 1, label: route.action, key: "interact",
        emit: at => warpFjordWithinReach(at, route.checkpoint) ? { scene: "fjord", action: { kind: "observe", route: here, at } } : { refused: "Approche du point d’observation." } });
      return { ...base, mode: "walk", layer: here, min: W01_FJORD_FORK, max: W01_FJORD_LIMIT,
        prompt: record ? "Le relevé est pris. Reviens à la caverne." : `Atteins le ${here === "quai" ? "treuil d’amarrage" : "poste des guetteurs"} sans te faire voir.`,
        hazards: hazards(`fjord:${here}`), targets };
    }
    case "fortress": {
      const next = warpFortressNextStage(scene.record?.stage);
      const approach = W01_FORTRESS_APPROACH[scene.route];
      if (!next) return { ...base, mode: "done", prompt: "Relevé de la forteresse archivé.", min: 0, max: 0, targets: [] };
      const post = { sounded: W01_FORTRESS_TIDE_POST, entered: approach.gate, copied: W01_FORTRESS_TABLE, returned: 0 }[next];
      const label = { sounded: "Lire les marques de marée", entered: approach.open, copied: "Relever les marques de relève", returned: "Franchir la fenêtre avec le relevé" }[next];
      const inside = scene.record?.stage === "entered" || scene.record?.stage === "copied";
      return { ...base, mode: "walk", min: 0, max: inside ? W01_FORTRESS_LIMIT : approach.gate,
        prompt: { sounded: "Rejoins les marques d’eau et lis-les.", entered: `${approach.name} : ouvre l’accès de la halle.`,
          copied: "Traverse la halle jusqu’à la table du guet, sous la ronde.", returned: "Ramène le relevé à l’ancre." }[next],
        hazards: inside ? hazards("fortress:hall") : [],
        targets: [{ id: next, at: post, reach: 0, label, key: "interact", emit: at => ({ scene: "fortress", action: { kind: next, at } }) }] };
    }
    case "cliff": {
      const view = cliffView(scene.record);
      if (view.phase === "complete") return { ...base, mode: "done", prompt: "Le registre du vaisseau conserve l’agrafe.", min: 0, max: 0, targets: [] };
      if (view.phase === "exchange") return { ...base, mode: "duel", min: W01_CLIFF.duel, max: W01_CLIFF.duel, threat: view.threat,
        prompt: `Lis le champion et réponds. Échanges ${view.exchanges}/3 · Erreurs ${view.errors}/3`, targets: [] };
      const max = view.phase === "tracks" ? W01_CLIFF.tracks : view.phase === "shelter" ? W01_CLIFF.ridge
        : view.phase === "clasp" || view.phase === "return" ? W01_CLIFF.clasp : W01_CLIFF.duel;
      const goal = (kind: "tracks" | "duel" | "clasp" | "return" | "retreat", at: number, label: string): WarpActionTargetV1 =>
        ({ id: kind, at, reach: 0, label, key: "interact", emit: a => ({ scene: "cliff", action: { kind, at: a } }) });
      const targets: WarpActionTargetV1[] = view.phase === "tracks" ? [goal("tracks", W01_CLIFF.tracks, "Lire les traces croisées")]
        : view.phase === "shelter" ? (["wall", "ridge"] as const).map(cover => ({ id: cover, at: W01_CLIFF[cover], reach: 0, key: "interact" as const,
          label: cover === "wall" ? "Prendre le mur pour abri" : "S’abriter sur la crête",
          emit: (at: number) => ({ scene: "cliff" as const, action: { kind: "shelter" as const, at, cover } }) }))
        : view.phase === "duel" ? [goal("duel", W01_CLIFF.duel, "Entrer dans le cercle du guet")]
        : view.phase === "clasp" ? [goal("clasp", W01_CLIFF.clasp, "Prendre l’agrafe offerte")]
        : view.phase === "return" ? [goal("return", 0, "Franchir la fenêtre avec l’agrafe")]
        : [goal("retreat", 0, "Franchir la fenêtre en retrait")];
      const prompt = { tracks: "Le guetteur a croisé tes traces. Lis-les au premier palier.", shelter: "Choisis un abri : il change l’ordre des échanges.",
        duel: "Monte jusqu’au guet.", clasp: "Le guetteur cède et dépose son agrafe.", return: "Ramène l’agrafe jusqu’à l’ancre.",
        retreat: "Trois erreurs : regagne l’ancre en retrait." }[view.phase];
      return { ...base, mode: "walk", min: 0, max, prompt, hazards: view.phase === "tracks" ? hazards("cliff:approach") : [], targets };
    }
    case "survey": {
      const s = scene.survey;
      if (s?.stage === "complete") return { ...base, mode: "done", prompt: "Relevé du col archivé.", min: 0, max: 0, targets: [] };
      const post = (kind: "marker" | "niche" | "return", at: number, label: string): WarpActionTargetV1 =>
        ({ id: kind, at, reach: 1, label, key: "interact", emit: a => ({ scene: "survey", action: { kind, at: a } }) });
      const targets = !s ? [post("marker", 4, "Ancrer le repère")]
        : [...(!s.nicheVisited ? [post("niche", 11, "Observer l’alcôve")] : []), post("return", 0, "Franchir la fenêtre et rapporter le relevé")];
      return { ...base, mode: "walk", min: 0, max: 16, hazards: hazards("survey"), targets,
        prompt: !s ? "Pose le repère du passage." : "Visite l’alcôve ou reviens par la fenêtre réservée." };
    }
    case "harbor": {
      const next = warpHarborNextStage(scene.record?.stage);
      if (!next) return { ...base, mode: "done", prompt: "Relevé du port archivé.", min: 0, max: 0, targets: [] };
      const at = warpHarborPosition(next, scene.alerted);
      const label = next === "observed" ? "Observer le quai" : next === "copied" ? "Copier le relevé" : "Franchir la fenêtre avec le relevé";
      return { ...base, mode: "walk", min: 0, max: W03_HARBOR_LIMIT,
        hazards: hazards(scene.alerted ? "harbor:alerted" : "harbor:clear"),
        prompt: next === "observed" ? "Approche de la lanterne pour observer le quai." : next === "copied"
          ? (scene.alerted ? "Le quai principal est surveillé : la marque est au ponton bas." : "Rejoins le registre au bout du ponton.") : "Ramène le relevé à la fenêtre.",
        targets: [{ id: next, at, reach: 0, label, key: "interact", emit: a => ({ scene: "harbor", action: { kind: next, at: a } }) }] };
    }
    case "plains": {
      const next = warpPlainsNextStage(scene.record?.stage);
      if (!next) return { ...base, mode: "done", prompt: "Relevé des Plaines archivé.", min: 0, max: 0, targets: [] };
      const stop = W04_PLAINS_STOPS[next];
      return { ...base, mode: "walk", min: 0, max: W04_PLAINS_LIMIT, hazards: hazards("plains"), prompt: stop.instruction,
        targets: [{ id: next, at: stop.position, reach: 0, label: stop.action, key: "interact",
          emit: (at, sim) => stop.cover && !sim.crouched ? { refused: D().texts.needCrouch }
            : { scene: "plains", action: { kind: next, at, crouched: sim.crouched } } }] };
    }
    case "airfield": {
      const next = warpAirfieldNextStage(scene.record?.stage);
      if (!next) return { ...base, mode: "done", prompt: "Carnet et repères archivés.", min: 0, max: 0, targets: [] };
      const stop = W05_AIRFIELD_STOPS[next];
      if (stop.lane) return { ...base, mode: "flight", min: stop.position, max: stop.position, lane: stop.lane, prompt: stop.instruction, targets: [] };
      return { ...base, mode: "walk", min: 0, max: W05_AIRFIELD_LIMIT, hazards: hazards("airfield"), prompt: stop.instruction,
        targets: [{ id: next, at: stop.position, reach: 0, label: stop.action, key: "interact", emit: (at, sim) => {
          const action: WarpAirfieldAction = { kind: next, at, lane: "milieu", dial: warpActionDialV1(sim) };
          return warpAirfieldAccepts(next, action) ? { scene: "airfield", action } : { refused: D().texts.wrongDial };
        } }] };
    }
    case "encounter": {
      const entry = WARP_BRANCH_ENCOUNTERS[scene.branch];
      const view = warpEncounterView(scene.branch, scene.record);
      const air = scene.branch === "W-05";
      const limit = entry.position + 1;
      const title = `${entry.title} · ${entry.opponent}`;
      if (view.phase === "complete") return { ...base, title, limit, mode: "done", prompt: "Le trophée est à bord.", min: 0, max: 0, targets: [] };
      if (view.phase === "fight") return { ...base, title, limit, mode: "fight", air, min: entry.position, max: entry.position, targets: [],
        prompt: view.warning ? "Attaque annoncée : quitte la voie menacée ou protège-toi." : "Ouverture : place-toi dans la voie du champion et frappe." };
      const act = (kind: "engage" | "recover" | "return", at: number, label: string): WarpActionTargetV1 => ({ id: kind, at, reach: 0, label, key: "interact",
        emit: a => warpEncounterAllows(scene.branch, scene.record, { kind, at: a })
          ? { scene: "encounter", branch: scene.branch, action: { kind, at: a } } : { refused: "Rejoins le repère indiqué." } });
      const targets = view.phase === "approach" ? [act("engage", entry.position, air ? "Décoller vers la trouée" : "Engager le duel")]
        : view.phase === "recover" ? [act("recover", limit, "Prendre le trophée")]
        : view.phase === "return" ? [act("return", 0, "Sceller le trophée à bord")]
        : [{ id: "retreat", at: 0, reach: 0, label: "Franchir la fenêtre en retrait", key: "interact" as const,
          emit: () => ({ scene: "encounter-retreat" as const, branch: scene.branch }) }];
      const prompt = { approach: entry.approach, recover: entry.surrender, return: "Regagne l’ancre Warp pour sceller le trophée.",
        retreat: "L’affrontement est perdu. Regagne l’ancre Warp." }[view.phase];
      return { ...base, title, limit, mode: "walk", min: 0, max: view.phase === "approach" ? entry.position : limit, prompt, targets };
    }
  }
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------

export interface WarpActionInputV1 {
  left: boolean; right: boolean; crouch: boolean;
  /** Edges (pressed since the previous step). */
  interact: boolean; up: boolean; down: boolean; laneLeft: boolean; laneRight: boolean;
  guard: boolean; dodge: boolean; attack: boolean;
}
export const WARP_ACTION_IDLE_V1: WarpActionInputV1 = {
  left: false, right: false, crouch: false, interact: false, up: false, down: false, laneLeft: false, laneRight: false,
  guard: false, dodge: false, attack: false,
};

export interface WarpActionSimV1 {
  t: number;
  x: number;
  facing: -1 | 1;
  crouched: boolean;
  layer: WarpActionLayerV1;
  /** Flight lane index in WARP_FLIGHT_LANES_V1 (0 = haut). */
  flightLane: number;
  /** Start of the current duel window, beat, gate or dial cycle. */
  windowStart: number;
  sceneKey: string;
  pending: { key: string; until: number } | null;
  flash: { text: string; until: number } | null;
  spotted: number;
  emitted: number;
}

/** Start position as the matching button scene would place the hunter. */
export function createWarpActionSimV1(scene: WarpActionSceneV1): WarpActionSimV1 {
  let x = 0; let layer: WarpActionLayerV1 = "sol";
  switch (scene.kind) {
    case "fjord": layer = scene.record && !scene.record.returned ? scene.record.route : "grotte";
      x = scene.record && !scene.record.returned ? W01_FJORD_ROUTES[scene.record.route].checkpoint : 0; break;
    case "fortress": { const s = scene.record?.stage; const a = W01_FORTRESS_APPROACH[scene.route];
      x = s === "copied" ? W01_FORTRESS_TABLE : s === "entered" ? a.gate : s === "sounded" ? W01_FORTRESS_TIDE_POST : 0; break; }
    case "cliff": x = cliffView(scene.record).checkpoint; break;
    case "survey": x = scene.survey?.nicheVisited ? 11 : scene.survey ? 4 : 0; break;
    case "harbor": x = scene.record ? warpHarborPosition(scene.record.stage, scene.alerted) : 0; break;
    case "plains": x = scene.record ? W04_PLAINS_STOPS[scene.record.stage].position : 0; break;
    case "airfield": x = scene.record ? W05_AIRFIELD_STOPS[scene.record.stage].position : 0; break;
    case "encounter": { const v = warpEncounterView(scene.branch, scene.record); const e = WARP_BRANCH_ENCOUNTERS[scene.branch];
      x = v.phase === "approach" ? 0 : e.position + Number(v.phase === "return"); break; }
  }
  return { t: 0, x, facing: 1, crouched: false, layer, flightLane: 1, windowStart: 0, sceneKey: warpActionSceneKeyV1(scene),
    pending: null, flash: null, spotted: 0, emitted: 0 };
}

/** Dial symbol shown at the hangar table at the simulation time. */
export function warpActionDialV1(sim: WarpActionSimV1): WarpAirfieldDial {
  const { order, symbolSeconds } = D().tuning.dial;
  return order[Math.floor(Math.max(0, sim.t - sim.windowStart) / symbolSeconds) % order.length];
}

/** Hazard state at time t (fraction of its period within [activeFrom, activeTo)). */
export function warpActionHazardActiveV1(h: WarpActionHazardV1, t: number): boolean {
  const phase = ((t % h.periodSeconds) + h.periodSeconds) % h.periodSeconds / h.periodSeconds;
  return phase >= h.activeFrom && phase < h.activeTo;
}

/** Fraction 0 → 1 of the current gate's flight toward the module (flight mode). */
export function warpActionGateV1(sim: WarpActionSimV1): number {
  return Math.max(0, (sim.t - sim.windowStart) / D().tuning.flight.gateSeconds);
}

/** Remaining fraction 1 → 0 of the current duel window or beat. */
export function warpActionWindowLeftV1(sim: WarpActionSimV1, plan: WarpActionPlanV1): number {
  const span = plan.mode === "duel" ? D().tuning.cliff.telegraphSeconds : D().tuning.fight.beatSeconds;
  return Math.max(0, 1 - (sim.t - sim.windowStart) / span);
}

/** Target the hunter can act on now for `key`, if any. */
export function warpActionTargetInReachV1(sim: WarpActionSimV1, plan: WarpActionPlanV1, key: "interact" | "up" = "interact") {
  const at = Math.round(sim.x);
  return plan.targets.find(t => t.key === key && Math.abs(at - t.at) <= t.reach && (t.reach > 0 || Math.abs(sim.x - t.at) <= 0.45));
}

export interface WarpActionStepV1 { sim: WarpActionSimV1; emits: WarpActionEmitV1[] }

/**
 * Advances the simulation by `dt` seconds (capped and sub-stepped). At most one
 * action is emitted per persisted record: after an emit the sim waits until the
 * host hands back a scene with a new key (or `pendingSeconds` elapse, if the
 * host refused the write).
 */
export function stepWarpActionV1(sim0: WarpActionSimV1, scene: WarpActionSceneV1, input: WarpActionInputV1, dtIn: number): WarpActionStepV1 {
  const T = D().tuning; const texts = D().texts;
  const dt = Math.max(0, Math.min(T.maxFrameSeconds, Number.isFinite(dtIn) ? dtIn : 0));
  const sim = { ...sim0 };
  const emits: WarpActionEmitV1[] = [];
  const key = warpActionSceneKeyV1(scene);
  if (key !== sim.sceneKey) {
    sim.sceneKey = key; sim.pending = null; sim.windowStart = sim.t;
    const plan = warpActionPlanV1(scene, sim.layer);
    if (plan.mode !== "walk") sim.x = plan.min;
    if (scene.kind === "airfield" && plan.mode === "walk") sim.x = Math.max(plan.min, Math.min(plan.max, sim.x));
  }
  if (sim.pending && (sim.pending.key !== key || sim.t >= sim.pending.until)) sim.pending = null;
  const flash = (text: string) => { sim.flash = { text, until: sim.t + T.flashSeconds }; };
  const emit = (e: WarpActionEmitV1) => {
    emits.push(e); sim.emitted += 1; sim.pending = { key, until: sim.t + T.pendingSeconds };
  };
  const plan = warpActionPlanV1(scene, sim.layer);

  // Edge inputs are applied once, before the movement sub-steps.
  if (!sim.pending) {
    if (plan.mode === "walk") {
      for (const k of ["interact", "up"] as const) {
        if (!input[k] || emits.length) continue;
        const target = warpActionTargetInReachV1(sim, plan, k);
        if (!target) continue;
        if (target.layer) { sim.layer = target.layer; sim.x = W01_FJORD_FORK; sim.facing = target.layer === "grotte" ? -1 : 1; continue; }
        const out = target.emit?.(Math.round(sim.x), sim);
        if (out && "refused" in out) flash(out.refused); else if (out) emit(out);
      }
    } else if (plan.mode === "duel" && plan.threat) {
      const response = input.guard ? "cover" : input.dodge ? "step" : input.attack ? "strike" : null;
      if (response) emit({ scene: "cliff", action: { kind: "exchange", at: W01_CLIFF.duel, response } });
    } else if (plan.mode === "fight" && scene.kind === "encounter") {
      const air = plan.air;
      const move = (air ? input.down : input.laneLeft) ? "lower" : (air ? input.up : input.laneRight) ? "raise"
        : input.guard ? "guard" : input.attack ? "attack" : null;
      if (move && warpEncounterAllows(scene.branch, scene.record, { kind: "move", move })) {
        emit({ scene: "encounter", branch: scene.branch, action: { kind: "move", move } });
      }
    }
  }
  if (plan.mode === "flight") {
    if (input.up) sim.flightLane = Math.max(0, sim.flightLane - 1);
    if (input.down) sim.flightLane = Math.min(2, sim.flightLane + 1);
  }

  // Continuous time.
  let left = dt;
  while (left > 1e-9) {
    const h = Math.min(T.subStepSeconds, left); left -= h;
    sim.t += h;
    const p = warpActionPlanV1(scene, sim.layer);
    if (p.mode === "walk") {
      sim.crouched = input.crouch;
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      if (dir) sim.facing = dir > 0 ? 1 : -1;
      const prev = sim.x;
      sim.x = Math.max(p.min, Math.min(p.max, sim.x + dir * (sim.crouched ? T.crouchSpeed : T.walkSpeed) * h));
      for (const hz of p.hazards) {
        const inside = sim.x > hz.from && sim.x < hz.to;
        if (!inside) continue;
        const active = warpActionHazardActiveV1(hz, sim.t);
        const caught = hz.kind === "beam" ? active || !sim.crouched : active && !(hz.crouchSafe && sim.crouched);
        if (caught) {
          const fromLeft = prev <= (hz.from + hz.to) / 2;
          sim.x = Math.max(p.min, Math.min(p.max, fromLeft ? hz.from - T.spottedPushback : hz.to + T.spottedPushback));
          sim.spotted += 1;
          flash(hz.kind === "beam" ? texts.beam : `${hz.label} · ${texts.spotted}`);
          break;
        }
      }
    } else if (!sim.pending && !emits.length) {
      if (p.mode === "duel" && p.threat && sim.t - sim.windowStart >= T.cliff.telegraphSeconds) {
        const response = T.cliff.timeoutOrder.find(r => r !== p.threat) ?? "cover";
        flash(texts.timeoutCliff);
        emit({ scene: "cliff", action: { kind: "exchange", at: W01_CLIFF.duel, response } });
      } else if (p.mode === "fight" && scene.kind === "encounter" && sim.t - sim.windowStart >= T.fight.beatSeconds) {
        const view = warpEncounterView(scene.branch, scene.record);
        const move = view.warning ? T.fight.timeoutWarning : T.fight.timeoutOpening;
        if (view.warning) flash(texts.timeoutFight);
        emit({ scene: "encounter", branch: scene.branch, action: { kind: "move", move } });
      } else if (p.mode === "flight" && p.lane && warpActionGateV1(sim) >= 1) {
        const lane = WARP_FLIGHT_LANES_V1[sim.flightLane];
        const stage = warpAirfieldNextStage(scene.kind === "airfield" ? scene.record?.stage : undefined);
        if (lane === p.lane && stage) emit({ scene: "airfield", action: { kind: stage, at: W05_AIRFIELD_LIMIT, lane } });
        else { flash(texts.missedGate); sim.windowStart = sim.t + T.flight.respawnSeconds; }
      }
    }
  }
  if (sim.flash && sim.t >= sim.flash.until) sim.flash = null;
  return { sim, emits };
}

/** Fortress hall threshold, re-exported for the renderer (indoor floor). */
export const WARP_ACTION_FORTRESS_HALL_V1 = W01_FORTRESS_HALL_START;
