import type { EarthFieldEra, EarthWarriorGiftId } from "./earthWarriorGifts";
import { advanceEarthHive, EARTH_HIVE_CONTRACT } from "./earthHiveContainment.ts";
import { EARTH_PACK_ORDERS, advanceEarthPack, createEarthPack, type EarthPackOrder, type EarthPackView, type PackSite } from "./earthPackOuting.ts";
import { depositEarthResidue, earthResidueAt, EARTH_SOLVENT_DOSES, type EarthFieldResidue, type EarthResidue } from "./earthFieldTraces.ts";
import { EARTH_TARGET_MARKS, earthTargetReading, type EarthScanTarget, type EarthTargetMark } from "./earthTargetMarks.ts";
import {
  advanceEarthHunt, createEarthHunt, readEarthHuntAction,
  type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction,
} from "./earthFieldHunts.ts";

export type EarthFieldRank = "blooded" | "adjutant" | "elite" | "elder";
export type EarthFieldDirection = "left" | "right" | "up" | "down";
export type EarthFieldMode = "normal" | "thermal" | "movement" | "analysis" | "em";
export type EarthFieldLane = 0 | 1 | 2;
export type EarthFieldPoint = { x: number; lane: EarthFieldLane };

export type EarthFieldWindow = {
  label: string;
  period: number;
  open: readonly number[];
};
export type EarthFieldChoice = { id: string; label: string; report: string };
export type EarthFieldGoal = {
  id: string;
  label: string;
  at: EarthFieldPoint;
  action: string;
  report: string;
  mode?: EarthFieldMode;
  /** A former accepted setting retained for replaying historical field journals. */
  legacyMode?: EarthFieldMode;
  allowLegacyInteract?: true;
  crouched?: boolean;
  window?: EarthFieldWindow;
  beforeTurn?: number;
  contact?: EarthScanTarget;
  heatSource?: "brasero" | "machine";
  choices?: readonly EarthFieldChoice[];
};
export type EarthFieldHazard = {
  label: string;
  cells: readonly EarthFieldPoint[];
  period: number;
  active: readonly number[];
  alert: number;
  /** Stop this hazard when the listed goal has been completed. */
  until?: string;
  /** An escaped image or signal raises the campaign's global discretion index. */
  discretionEvidence?: true;
  winterStorm?: true;
  /** Field device whose output is disabled by the objective in until. */
  device?: string;
  /** Retaliation damage in an armed ARGOS sortie. Legacy visits still use alert. */
  argosDamage?: number;
  /** Crouching only protects the hunter in a marked cover cell. */
  cover?: boolean;
};
export type EarthFieldContract = {
  id: string;
  title: string;
  region: string;
  rank: EarthFieldRank;
  briefing: string;
  prerequisite?: string;
  requiresChoice?: { contractId: string; goalId: string; choiceIds: readonly string[] };
  era?: "E3" | "E4";
  requiresDiscretion?: "counter-hunt" | "never-exposed";
  visorModes?: readonly EarthFieldMode[];
  lanes: readonly [string, string, string];
  /** . is open ground, + is cover and # is impassable. */
  tiles: readonly [string, string, string];
  start: EarthFieldPoint;
  exits: readonly EarthFieldPoint[];
  goals: readonly EarthFieldGoal[];
  hunt?: EarthFieldHunt;
  pack?: PackSite;
  argosDuel?: true;
  hazards?: readonly EarthFieldHazard[];
  gates?: readonly { at: EarthFieldPoint; after: string }[];
  alertLimit?: number;
};
export type EarthFieldView = EarthFieldPoint & {
  stage: "field" | "ready" | "archived" | "withdrawn" | "captured";
  argosHealth?: number;
  departureEra?: EarthFieldEra;
  drayPlatesGiven?: true;
  giftToMira?: EarthWarriorGiftId;
  argosDuel?: true;
  turn: number;
  mode: EarthFieldMode;
  crouched: boolean;
  alert: number;
  exposure: number;
  /** Indice when this contract was sealed, reconstructed by the event journal. */
  exitIndice?: number;
  hivePressure?: number;
  bodyHeat?: number;
  completed: string[];
  targetMarks?: Record<string, EarthTargetMark>;
  residue?: EarthFieldResidue[];
  solventUsed?: number;
  choices: Record<string, string>;
  hunt?: EarthFieldHuntView;
  pack?: EarthPackView;
  lastEvent: string | null;
};
export type EarthFieldCommand =
  | { kind: "move"; direction: EarthFieldDirection }
  | { kind: "mode"; mode: EarthFieldMode }
  | { kind: "interact"; choice?: string }
  | { kind: "pack-order"; order: EarthPackOrder }
  | { kind: "hunt-act"; action: EarthHuntAction }
  | { kind: "dissolve"; residue: EarthResidue }
  | { kind: "wait" | "crouch" | "extract" | "withdraw" | "scan-target" | "accept-lund-notebook" };

export const EARTH_FIELD_MODES = {
  normal: "Vue normale",
  thermal: "Thermique",
  movement: "Mouvement",
  analysis: "Analyse",
  em: "Électromagnétique",
} satisfies Record<EarthFieldMode, string>;

export function earthFieldVisorModes(contract: EarthFieldContract): readonly EarthFieldMode[] {
  return contract.visorModes ?? ["normal", "thermal", "movement", "analysis"];
}

const DIRECTIONS: Record<EarthFieldDirection, readonly [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
};
const samePoint = (a: EarthFieldPoint, b: EarthFieldPoint) => a.x === b.x && a.lane === b.lane;
const isActive = (view: EarthFieldView) => view.stage === "field" || view.stage === "ready";

export function createEarthFieldView(contract: EarthFieldContract, argosCapture = false): EarthFieldView {
  return {
    ...contract.start, ...(contract.pack ? {pack: createEarthPack(contract.pack)} : {}), stage: "field", turn: 0, mode: "normal", crouched: false,
    alert: 0, exposure: 0, completed: [], choices: {}, lastEvent: null,
    ...(contract.id === EARTH_HIVE_CONTRACT.id ? { hivePressure: 0 } : {}),
    ...(contract.goals.some(goal => goal.heatSource) ? { bodyHeat: 100 } : {}),
    ...(argosCapture ? { argosHealth: 100 } : {}),
    ...(contract.argosDuel ? { argosDuel: true as const } : {}),
  };
}

export function earthFieldTile(contract: EarthFieldContract, point: EarthFieldPoint) {
  return contract.tiles[point.lane]?.[point.x] ?? "#";
}

export function earthFieldHuntPending(view: EarthFieldView) {
  return view.hunt?.phase === "duel" || view.hunt?.phase === "decision" ||
    view.hunt?.phase === "down" || view.hunt?.phase === "identified";
}

export function earthFieldMove(contract: EarthFieldContract, view: EarthFieldView, direction: EarthFieldDirection) {
  if (!isActive(view) || earthFieldHuntPending(view)) return null;
  const [dx, dl] = DIRECTIONS[direction];
  const lane = view.lane + dl;
  if (lane !== 0 && lane !== 1 && lane !== 2) return null;
  const point: EarthFieldPoint = { x: view.x + dx, lane };
  if (earthFieldTile(contract, point) === "#" ||
      contract.gates?.some(gate => samePoint(gate.at, point) && !view.completed.includes(gate.after))) return null;
  return point;
}

export function earthFieldGoal(contract: EarthFieldContract, view: EarthFieldView) {
  return view.stage === "field" ? contract.goals[view.completed.length] ?? null : null;
}

export function earthFieldInteractionBlocker(contract: EarthFieldContract, view: EarthFieldView) {
  const goal = earthFieldGoal(contract, view);
  if (!goal) return "Aucun objectif de terrain en cours.";
  if (!samePoint(view, goal.at)) return "Rejoins le repère indiqué.";
  if (goal.mode && view.mode !== goal.mode && view.mode !== goal.legacyMode) return "Active la vision « " + EARTH_FIELD_MODES[goal.mode] + " ».";
  if (goal.crouched === true && !view.crouched) return "Accroupis-toi pour effectuer ce geste.";
  if (goal.crouched === false && view.crouched) return "Redresse-toi pour effectuer ce geste.";
  if (goal.beforeTurn !== undefined && view.turn >= goal.beforeTurn) return "La fenêtre a expiré. Replie-toi pour reprendre l’approche.";
  if (goal.window && !goal.window.open.includes(view.turn % goal.window.period)) return goal.window.label;
  return null;
}

export const earthFieldCanInteract = (contract: EarthFieldContract, view: EarthFieldView) =>
  earthFieldInteractionBlocker(contract, view) === null;

export function earthLundNotebookOffered(contract: EarthFieldContract, view: EarthFieldView) {
  if (contract.id !== "T-CT-15B" || view.stage !== "ready" || view.choices.copies ||
      !view.completed.includes("copies")) return false;
  const bench = contract.goals.find(goal => goal.id === "copies");
  return !!bench && samePoint(bench.at, view);
}

export const earthFieldCanExtract = (contract: EarthFieldContract, view: EarthFieldView) =>
  view.stage === "ready" && (!contract.hunt || view.hunt?.phase === "secured" || view.hunt?.phase === "honored") &&
    contract.exits.some(exit => samePoint(exit, view));

export const earthFieldAlertLimit = (contract: EarthFieldContract) => contract.alertLimit ?? 5;

export function earthFieldThreatsAt(contract: EarthFieldContract, point: EarthFieldPoint, turn: number) {
  return (contract.hazards ?? []).filter(hazard =>
    hazard.active.includes(turn % hazard.period) && hazard.cells.some(cell => samePoint(cell, point)));
}

function nextThreats(contract: EarthFieldContract, view: EarthFieldView, point: EarthFieldPoint) {
  return earthFieldThreatsAt(contract, point, view.turn + 1).filter(hazard =>
    (!hazard.until || !view.completed.includes(hazard.until)) &&
    !(hazard.cover && view.crouched && earthFieldTile(contract, point) === "+"));
}

export function earthFieldDangerAt(contract: EarthFieldContract, view: EarthFieldView, point: EarthFieldPoint) {
  return isActive(view) && nextThreats(contract, view, point).length > 0;
}

export function earthHeatSource(contract: EarthFieldContract, point: EarthFieldPoint) {
  return contract.goals.find(goal => goal.heatSource && samePoint(goal.at, point))?.heatSource;
}

function advanceTurn(contract: EarthFieldContract, view: EarthFieldView, point: EarthFieldPoint, event: string | null) {
  const turn = view.turn + 1;
  const threats = nextThreats(contract, view, point);
  if (view.bodyHeat !== undefined) {
    const source = earthHeatSource(contract, point);
    const sheltered = view.crouched && earthFieldTile(contract, point) === "+";
    const loss = threats.some(threat => threat.winterStorm) ? 16 : sheltered ? 1 : 4;
    const change = source === "brasero" ? 24 : source === "machine" ? 16 : -loss;
    view = { ...view, bodyHeat: Math.max(0, Math.min(100, view.bodyHeat + change)) };
  }
  const alertLimit = earthFieldAlertLimit(contract);
  const armed = view.argosHealth !== undefined;
  const damage = armed ? threats.reduce((sum, hazard) => sum + (hazard.argosDamage ?? 0), 0) : 0;
  const health = Math.max(0, (view.argosHealth ?? 100) - damage);
  const markedView = damage ? depositEarthResidue(view, point, "blood") : view;
  const alert = Math.min(alertLimit, view.alert + threats.reduce((sum, hazard) =>
    sum + (armed && hazard.argosDamage ? 0 : hazard.alert), 0));
  const exposure = view.exposure + threats.filter(hazard => hazard.discretionEvidence).length;
  if (armed && health === 0) return {
    ...markedView, ...point, turn, alert, exposure, argosHealth: 0, stage: "captured" as const,
    lastEvent: "L’équipe ARGOS te met hors combat. Tu perds connaissance.",
  };
  if (alert >= alertLimit) return {
    ...markedView, ...point, turn, alert, exposure, stage: "withdrawn" as const,
    lastEvent: "Seuil d’exposition atteint. Évacuation ordonnée.",
  };
  const threatEvents = threats.map(hazard => hazard.label);
  const lastEvent = [event, ...threatEvents, damage ? `Blessure ARGOS · ${health}/100` : null].filter(Boolean).join(" · ") || null;
  return advanceEarthHive({ ...markedView, ...point, turn, alert, exposure, lastEvent, ...(armed ? { argosHealth: health } : {}) });
}

export function advanceEarthField(
  contract: EarthFieldContract, view: EarthFieldView, command: EarthFieldCommand,
): EarthFieldView | null {
  if (!isActive(view)) return null;
  if (contract.pack) return advanceEarthPack(contract.pack, view, command);
  if (command.kind === "pack-order") return null;
  if (earthFieldHuntPending(view) && command.kind !== "hunt-act" && command.kind !== "withdraw") return null;
  switch (command.kind) {
    case "hunt-act": {
      const hunt = contract.hunt && view.hunt && advanceEarthHunt(contract.hunt, view.hunt, command.action);
      if (!hunt || !view.hunt) return null;
      let markedView = hunt.playerHealth < view.hunt.playerHealth ? depositEarthResidue(view, view, "blood") : view;
      if (command.action === "harvest" && contract.hunt?.trophy) markedView = depositEarthResidue(markedView, view, "body");
      const captured = view.argosDuel && hunt.phase === "defeated";
      const ended = hunt.phase === "escaped" || hunt.phase === "defeated";
      const choice = view.argosDuel && (command.action === "spare" ? "honorer" : command.action === "finish" ? "conclure" : null);
      return {
        ...markedView, hunt, turn: view.turn + 1, lastEvent: hunt.lastEvent,
        ...(captured ? { argosHealth: 0 } : {}),
        choices: choice ? { ...view.choices, "issue-duel": choice } : view.choices,
        stage: captured ? "captured" : ended ? "withdrawn" : view.stage,
      };
    }
    case "move": {
      const point = earthFieldMove(contract, view, command.direction);
      return point ? advanceTurn(contract, view, point, null) : null;
    }
    case "wait":
      return advanceTurn(contract, view, { x: view.x, lane: view.lane }, null);
    case "crouch":
      return { ...view, crouched: !view.crouched, lastEvent: null };
    case "mode":
      return view.mode === command.mode || !earthFieldVisorModes(contract).includes(command.mode)
        ? null : { ...view, mode: command.mode, lastEvent: null };
    case "dissolve": {
      const doses = view.solventUsed ?? 0;
      const traces = view.residue ?? [];
      if (doses >= EARTH_SOLVENT_DOSES || !earthResidueAt(traces, view, command.residue)) return null;
      const residue = traces.filter(trace => trace.kind !== command.residue || !samePoint(trace, view));
      return advanceTurn(contract, { ...view, residue, solventUsed: doses + 1 }, { x: view.x, lane: view.lane },
        command.residue === "blood" ? "Le dissolvant a effacé la flaque." : "Le dissolvant a effacé la trace de la prise.");
    }
    case "accept-lund-notebook":
      if (!earthLundNotebookOffered(contract, view)) return null;
      return advanceTurn(contract, { ...view, choices: { ...view.choices, copies: "accept-notebook" } },
        { x: view.x, lane: view.lane }, "Hanne pose son carnet et s’écarte. Le chasseur l’emporte pour le retour.");
    case "scan-target": {
      const goal = earthFieldGoal(contract, view);
      const reading = earthTargetReading(goal, view);
      if (!goal?.contact || !reading?.canScan) return null;
      const mark = EARTH_TARGET_MARKS[reading.next];
      const name = reading.next === "uncertain" ? "Signature distante" : goal.contact.name;
      return {
        ...view, targetMarks: { ...view.targetMarks, [goal.id]: reading.next },
        lastEvent: name + " · " + mark.color + " · " + mark.label + ". " + mark.rule,
      };
    }
    case "interact": {
      const goal = earthFieldGoal(contract, view);
      if (!goal || !earthFieldCanInteract(contract, view)) return null;
      const choice = goal.choices?.find(option => option.id === command.choice);
      if (command.choice !== undefined && !choice) return null;
      if (goal.choices && !choice && !goal.allowLegacyInteract) return null;
      const completed = [...view.completed, goal.id];
      const choices = choice ? { ...view.choices, [goal.id]: choice.id } : view.choices;
      const ready = completed.length === contract.goals.length;
      return advanceTurn(contract, {
        ...view, completed, choices, stage: ready ? "ready" : "field",
        ...(ready && contract.hunt ? { hunt: createEarthHunt(contract.hunt) } : {}),
      }, { x: view.x, lane: view.lane }, choice?.report ?? goal.report);
    }
    case "extract":
      return earthFieldCanExtract(contract, view)
        ? { ...view, stage: "archived", lastEvent: "Débrief de terrain scellé à bord." } : null;
    case "withdraw":
      return { ...view, stage: "withdrawn", lastEvent: "Repli d’urgence confirmé. Débrief incomplet." };
  }
}

export function readEarthFieldCommand(raw: unknown): EarthFieldCommand | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (value.kind === "pack-order") {
    const order = EARTH_PACK_ORDERS.find(entry => entry.id === value.order);
    return order ? {kind: "pack-order", order: order.id} : null;
  }
  if (value.kind === "move" && (value.direction === "left" || value.direction === "right" ||
      value.direction === "up" || value.direction === "down")) {
    return { kind: "move", direction: value.direction };
  }
  if (value.kind === "mode" && (value.mode === "normal" || value.mode === "thermal" || value.mode === "movement" || value.mode === "analysis" || value.mode === "em")) {
    return { kind: "mode", mode: value.mode };
  }
  if (value.kind === "interact") {
    if (value.choice === undefined) return { kind: "interact" };
    if (typeof value.choice === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(value.choice)) {
      return { kind: "interact", choice: value.choice };
    }
    return null;
  }
  if (value.kind === "dissolve" && (value.residue === "blood" || value.residue === "body")) {
    return { kind: "dissolve", residue: value.residue };
  }
  if (value.kind === "hunt-act") {
    const action = readEarthHuntAction(value.action);
    return action ? { kind: "hunt-act", action } : null;
  }
  if (value.kind === "scan-target" || value.kind === "wait" || value.kind === "accept-lund-notebook" || value.kind === "crouch" || value.kind === "extract" || value.kind === "withdraw") {
    return { kind: value.kind };
  }
  return null;
}
