export const PANTANAL_WIDTH = 9;
export const PANTANAL_DEPOSITS = {
  forest: { x: 0, lane: 0, name: "Forêt-galerie", detail: "Accès court à la vanne, menacé par le front." },
  river: { x: 8, lane: 1, name: "Bras de rivière", detail: "Repli à l’eau, plus éloigné de la ferme." },
} as const;
export const PANTANAL_FARM = { x: 3, lane: 0 } as const;
export const PANTANAL_TRACK = { x: 6, lane: 1 } as const;
export const PANTANAL_MODES = { normal: "Vue normale", thermal: "Thermique", movement: "Mouvement" } as const;

const directions = ["west", "east", "north", "south"] as const;
type Direction = typeof directions[number];
type Deposit = keyof typeof PANTANAL_DEPOSITS;
type Vision = keyof typeof PANTANAL_MODES;
type Point = { x: number; lane: 0 | 1 };

export type PantanalOrder =
  | { kind: "pantanal-prepare" | "pantanal-land" | "pantanal-valve" | "pantanal-read" | "pantanal-extract" |
      "pantanal-archive" | "pantanal-withdraw" }
  | { kind: "pantanal-deposit"; site: Deposit }
  | { kind: "pantanal-move"; direction: Direction }
  | { kind: "pantanal-visor"; mode: Vision };
export type PantanalView = {
  stage: "briefing" | "field" | "returned" | "archived";
  site: Deposit | null;
  point: Point;
  tick: number;
  mode: Vision;
  irrigated: boolean;
  sawFarm: boolean;
  sawTruck: boolean;
};

export const createPantanalSurvey = (): PantanalView => ({
  stage: "briefing", site: null, point: { x: 0, lane: 0 }, tick: 0,
  mode: "normal", irrigated: false, sawFarm: false, sawTruck: false,
});

export function pantanalFireFront(view: PantanalView) {
  return view.irrigated ? null : Math.max(0, 5 - Math.floor(view.tick / 4));
}

export function pantanalFireAt(view: PantanalView, point: Point) {
  const front = pantanalFireFront(view);
  return front !== null && point.lane === 0 && point.x >= front && point.x <= 5;
}

export function pantanalThermalBlocked(view: PantanalView) {
  const front = pantanalFireFront(view);
  return view.mode === "thermal" && front !== null && view.point.x >= front - 1 && view.point.x <= 6;
}

function walkable(view: PantanalView, point: Point) {
  return point.x >= 0 && point.x < PANTANAL_WIDTH && !pantanalFireAt(view, point);
}

export function pantanalMove(view: PantanalView, direction: Direction): Point | null {
  if (view.stage !== "field") return null;
  const { x, lane } = view.point;
  const nextLane = direction === "south" ? 1 : direction === "north" ? 0 : lane;
  const next: Point = { x: x + (direction === "east" ? 1 : direction === "west" ? -1 : 0), lane: nextLane };
  if (at(next, view.point) || (!walkable(view, view.point) && direction !== "south")) return null;
  return walkable(view, next) ? next : null;
}

const at = (a: Point, b: Point) => a.x === b.x && a.lane === b.lane;
export function pantanalExtraction(view: PantanalView) {
  const emergency = view.site === "forest" && pantanalFireFront(view) === 0;
  return view.site ? PANTANAL_DEPOSITS[emergency ? "river" : view.site] : null;
}

const atDeposit = (view: PantanalView) => {
  const deposit = pantanalExtraction(view);
  return !!deposit && at(view.point, deposit);
};

export function pantanalCanUseValve(view: PantanalView) {
  return view.stage === "field" && at(view.point, PANTANAL_FARM) && !view.irrigated && !pantanalFireAt(view, view.point);
}

export function pantanalReading(view: PantanalView) {
  if (view.stage !== "field" || pantanalFireAt(view, view.point) || pantanalThermalBlocked(view)) return null;
  if (!view.sawFarm && view.point.x === PANTANAL_FARM.x) return "farm";
  return !view.sawTruck && view.sawFarm && at(view.point, PANTANAL_TRACK) ? "truck" : null;
}

export function pantanalCanExtract(view: PantanalView) {
  return view.stage === "field" && view.sawTruck && atDeposit(view) && !pantanalFireAt(view, view.point);
}

export function pantanalCanWithdraw(view: PantanalView) {
  return view.stage === "field" && !view.sawTruck && atDeposit(view);
}

export function advancePantanalSurvey(view: PantanalView, order: PantanalOrder): PantanalView | null {
  switch (order.kind) {
    case "pantanal-deposit":
      return view.stage === "briefing" && view.site !== order.site ? { ...view, site: order.site } : null;
    case "pantanal-land": {
      if (view.stage !== "briefing" || !view.site) return null;
      const { x, lane } = PANTANAL_DEPOSITS[view.site];
      return { ...view, point: { x, lane }, stage: "field" };
    }
    case "pantanal-visor":
      return view.stage === "field" && view.mode !== order.mode ? { ...view, mode: order.mode } : null;
    case "pantanal-move": {
      const point = pantanalMove(view, order.direction);
      return point ? { ...view, point, tick: view.tick + 1 } : null;
    }
    case "pantanal-valve":
      return pantanalCanUseValve(view) ? { ...view, irrigated: true, tick: view.tick + 1 } : null;
    case "pantanal-read": {
      const reading = pantanalReading(view);
      if (reading === "farm") return { ...view, sawFarm: true, tick: view.tick + 1 };
      return reading === "truck" ? { ...view, sawTruck: true, tick: view.tick + 1 } : null;
    }
    case "pantanal-extract":
      return pantanalCanExtract(view) ? { ...view, stage: "returned" } : null;
    case "pantanal-withdraw":
      return pantanalCanWithdraw(view) ? createPantanalSurvey() : null;
    case "pantanal-archive":
      return view.stage === "returned" ? { ...view, stage: "archived" } : null;
    default:
      return null;
  }
}

export function readPantanalOrder(value: Record<string, unknown>): PantanalOrder | null {
  const { kind } = value;
  switch (kind) {
    case "pantanal-prepare": case "pantanal-land": case "pantanal-valve": case "pantanal-read":
    case "pantanal-extract": case "pantanal-archive": case "pantanal-withdraw":
      return { kind };
    case "pantanal-deposit":
      return value.site === "forest" || value.site === "river" ? { kind, site: value.site } : null;
    case "pantanal-visor":
      return value.mode === "normal" || value.mode === "thermal" || value.mode === "movement"
        ? { kind, mode: value.mode } : null;
    case "pantanal-move": {
      const direction = directions.find(candidate => candidate === value.direction);
      return direction ? { kind, direction } : null;
    }
    default:
      return null;
  }
}
