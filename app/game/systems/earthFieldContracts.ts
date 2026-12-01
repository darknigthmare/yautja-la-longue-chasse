import {
  advanceEarthHunt, createEarthHunt, readEarthHuntAction,
  type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction,
} from "./earthFieldHunts.ts";

export type EarthFieldRank = "blooded" | "adjutant" | "elite" | "elder";
export type EarthFieldDirection = "left" | "right" | "up" | "down";
export type EarthFieldMode = "normal" | "thermal" | "movement";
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
  crouched?: boolean;
  window?: EarthFieldWindow;
  beforeTurn?: number;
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
  argosDuel?: true;
  hazards?: readonly EarthFieldHazard[];
  gates?: readonly { at: EarthFieldPoint; after: string }[];
  alertLimit?: number;
};
export type EarthFieldView = EarthFieldPoint & {
  stage: "field" | "ready" | "archived" | "withdrawn" | "captured";
  argosHealth?: number;
  argosDuel?: true;
  turn: number;
  mode: EarthFieldMode;
  crouched: boolean;
  alert: number;
  exposure: number;
  /** Indice when this contract was sealed, reconstructed by the event journal. */
  exitIndice?: number;
  completed: string[];
  choices: Record<string, string>;
  hunt?: EarthFieldHuntView;
  lastEvent: string | null;
};
export type EarthFieldCommand =
  | { kind: "move"; direction: EarthFieldDirection }
  | { kind: "mode"; mode: EarthFieldMode }
  | { kind: "interact"; choice?: string }
  | { kind: "hunt-act"; action: EarthHuntAction }
  | { kind: "wait" | "crouch" | "extract" | "withdraw" };

export const EARTH_FIELD_MODES = {
  normal: "Vue normale",
  thermal: "Thermique",
  movement: "Mouvement",
} satisfies Record<EarthFieldMode, string>;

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
    ...contract.start, stage: "field", turn: 0, mode: "normal", crouched: false,
    alert: 0, exposure: 0, completed: [], choices: {}, lastEvent: null,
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
  if (goal.mode && view.mode !== goal.mode) return "Active la vision « " + EARTH_FIELD_MODES[goal.mode] + " ».";
  if (goal.crouched === true && !view.crouched) return "Accroupis-toi pour effectuer ce geste.";
  if (goal.crouched === false && view.crouched) return "Redresse-toi pour effectuer ce geste.";
  if (goal.beforeTurn !== undefined && view.turn >= goal.beforeTurn) return "La fenêtre a expiré. Replie-toi pour reprendre l’approche.";
  if (goal.window && !goal.window.open.includes(view.turn % goal.window.period)) return goal.window.label;
  return null;
}

export const earthFieldCanInteract = (contract: EarthFieldContract, view: EarthFieldView) =>
  earthFieldInteractionBlocker(contract, view) === null;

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

function advanceTurn(contract: EarthFieldContract, view: EarthFieldView, point: EarthFieldPoint, event: string | null) {
  const turn = view.turn + 1;
  const threats = nextThreats(contract, view, point);
  const alertLimit = earthFieldAlertLimit(contract);
  const armed = view.argosHealth !== undefined;
  const damage = armed ? threats.reduce((sum, hazard) => sum + (hazard.argosDamage ?? 0), 0) : 0;
  const health = Math.max(0, (view.argosHealth ?? 100) - damage);
  const alert = Math.min(alertLimit, view.alert + threats.reduce((sum, hazard) =>
    sum + (armed && hazard.argosDamage ? 0 : hazard.alert), 0));
  const exposure = view.exposure + threats.filter(hazard => hazard.discretionEvidence).length;
  if (armed && health === 0) return {
    ...view, ...point, turn, alert, exposure, argosHealth: 0, stage: "captured" as const,
    lastEvent: "L’équipe ARGOS te met hors combat. Tu perds connaissance.",
  };
  if (alert >= alertLimit) return {
    ...view, ...point, turn, alert, exposure, stage: "withdrawn" as const,
    lastEvent: "Seuil d’exposition atteint. Évacuation ordonnée.",
  };
  const threatEvents = threats.map(hazard => hazard.label);
  const lastEvent = [event, ...threatEvents, damage ? `Blessure ARGOS · ${health}/100` : null].filter(Boolean).join(" · ") || null;
  return { ...view, ...point, turn, alert, exposure, lastEvent, ...(armed ? { argosHealth: health } : {}) };
}

export function advanceEarthField(
  contract: EarthFieldContract, view: EarthFieldView, command: EarthFieldCommand,
): EarthFieldView | null {
  if (!isActive(view)) return null;
  if (earthFieldHuntPending(view) && command.kind !== "hunt-act" && command.kind !== "withdraw") return null;
  switch (command.kind) {
    case "hunt-act": {
      const hunt = contract.hunt && view.hunt && advanceEarthHunt(contract.hunt, view.hunt, command.action);
      if (!hunt) return null;
      const captured = view.argosDuel && hunt.phase === "defeated";
      const ended = hunt.phase === "escaped" || hunt.phase === "defeated";
      const choice = view.argosDuel && (command.action === "spare" ? "honorer" : command.action === "finish" ? "conclure" : null);
      return {
        ...view, hunt, turn: view.turn + 1, lastEvent: hunt.lastEvent,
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
      return view.mode === command.mode || (contract.visorModes && !contract.visorModes.includes(command.mode))
        ? null : { ...view, mode: command.mode, lastEvent: null };
    case "interact": {
      const goal = earthFieldGoal(contract, view);
      if (!goal || !earthFieldCanInteract(contract, view)) return null;
      const choice = goal.choices?.find(option => option.id === command.choice);
      if (goal.choices ? !choice : command.choice !== undefined) return null;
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
  if (value.kind === "move" && (value.direction === "left" || value.direction === "right" ||
      value.direction === "up" || value.direction === "down")) {
    return { kind: "move", direction: value.direction };
  }
  if (value.kind === "mode" && (value.mode === "normal" || value.mode === "thermal" || value.mode === "movement")) {
    return { kind: "mode", mode: value.mode };
  }
  if (value.kind === "interact") {
    if (value.choice === undefined) return { kind: "interact" };
    if (typeof value.choice === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(value.choice)) {
      return { kind: "interact", choice: value.choice };
    }
    return null;
  }
  if (value.kind === "hunt-act") {
    const action = readEarthHuntAction(value.action);
    return action ? { kind: "hunt-act", action } : null;
  }
  if (value.kind === "wait" || value.kind === "crouch" || value.kind === "extract" || value.kind === "withdraw") {
    return { kind: value.kind };
  }
  return null;
}
