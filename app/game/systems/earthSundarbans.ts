export const SUNDARBANS_WIDTH = 9;
export const SUNDARBANS_LANES = ["Canopée", "Berge", "Sous les pilotis"] as const;
export const SUNDARBANS_LANDMARKS = {
  landing: { x: 0, lane: 1, name: "Racines de palétuviers" },
  pontoon: { x: 5, lane: 1, name: "Ponton des trafiquants" },
  warehouse: { x: 8, lane: 2, name: "Entrepôt sur pilotis" },
} as const;

const directions = ["west", "east", "north", "south"] as const;
const halfCycle = 10;
const fishermanStops = [2, 3, 4, 3] as const;
type Direction = typeof directions[number];
type Lane = 0 | 1 | 2;
type Point = { x: number; lane: Lane };

export type SundarbansOrder =
  | { kind: "sundarbans-prepare" | "sundarbans-land" | "sundarbans-wait" | "sundarbans-listen" |
      "sundarbans-recon" | "sundarbans-extract" | "sundarbans-withdraw" | "sundarbans-archive" }
  | { kind: "sundarbans-move"; direction: Direction };
export type SundarbansView = {
  stage: "briefing" | "field" | "returned" | "archived";
  point: Point;
  tick: number;
  witnessed: boolean;
  heardBuyer: boolean;
  mappedWarehouse: boolean;
};

export function createSundarbansSurvey(): SundarbansView {
  const { x, lane } = SUNDARBANS_LANDMARKS.landing;
  return { stage: "briefing", point: { x, lane }, tick: 0, witnessed: false, heardBuyer: false, mappedWarehouse: false };
}

export function sundarbansTide(view: SundarbansView) {
  const offset = view.tick % (halfCycle * 2);
  return {
    high: offset >= halfCycle,
    steps: halfCycle - (offset % halfCycle),
  };
}

export function sundarbansFisherman(view: SundarbansView): Point {
  return { x: fishermanStops[Math.floor(view.tick / 2) % fishermanStops.length], lane: 1 };
}

export function sundarbansBankExposed(point: Point) {
  return point.lane === 1 && point.x >= 2 && point.x <= 4;
}

function walkable(view: SundarbansView, { x, lane }: Point) {
  return x >= 0 && x < SUNDARBANS_WIDTH &&
    (lane !== 2 || (x >= 5 && !sundarbansTide(view).high));
}

const at = (a: Point, b: Point) => a.x === b.x && a.lane === b.lane;
const atLanding = (view: SundarbansView) => at(view.point, SUNDARBANS_LANDMARKS.landing);

export function sundarbansMove(view: SundarbansView, direction: Direction): Point | null {
  if (view.stage !== "field") return null;
  const { x, lane } = view.point;
  const nextLane = lane + (direction === "south" ? 1 : direction === "north" ? -1 : 0);
  if (nextLane !== 0 && nextLane !== 1 && nextLane !== 2) return null;
  if (!walkable(view, view.point) && direction !== "north") return null;
  const next: Point = { x: x + (direction === "east" ? 1 : direction === "west" ? -1 : 0), lane: nextLane };
  return walkable(view, next) ? next : null;
}

export function sundarbansCanWait(view: SundarbansView) {
  return view.stage === "field" && walkable(view, view.point) && !sundarbansBankExposed(view.point);
}

export function sundarbansCanListen(view: SundarbansView) {
  return view.stage === "field" && !view.heardBuyer && sundarbansTide(view).high &&
    at(view.point, SUNDARBANS_LANDMARKS.pontoon);
}

export function sundarbansCanRecon(view: SundarbansView) {
  return view.stage === "field" && view.heardBuyer && !view.mappedWarehouse && !sundarbansTide(view).high &&
    at(view.point, SUNDARBANS_LANDMARKS.warehouse);
}

export function sundarbansCanExtract(view: SundarbansView) {
  return view.stage === "field" && view.mappedWarehouse && atLanding(view);
}

export function sundarbansCanWithdraw(view: SundarbansView) {
  return view.stage === "field" && !view.mappedWarehouse && atLanding(view);
}

function passTime(view: SundarbansView, point: Point) {
  const next = { ...view, point, tick: view.tick + 1 };
  return { ...next, witnessed: view.witnessed || at(point, sundarbansFisherman(view)) || at(point, sundarbansFisherman(next)) };
}

export function advanceSundarbansSurvey(view: SundarbansView, order: SundarbansOrder): SundarbansView | null {
  switch (order.kind) {
    case "sundarbans-land":
      return view.stage === "briefing" ? { ...view, stage: "field" } : null;
    case "sundarbans-move": {
      const point = sundarbansMove(view, order.direction);
      return point ? passTime(view, point) : null;
    }
    case "sundarbans-wait":
      return sundarbansCanWait(view) ? passTime(view, view.point) : null;
    case "sundarbans-listen":
      return sundarbansCanListen(view) ? { ...passTime(view, view.point), heardBuyer: true } : null;
    case "sundarbans-recon":
      return sundarbansCanRecon(view) ? { ...passTime(view, view.point), mappedWarehouse: true } : null;
    case "sundarbans-extract":
      return sundarbansCanExtract(view) ? { ...view, stage: "returned" } : null;
    case "sundarbans-withdraw":
      return sundarbansCanWithdraw(view) ? createSundarbansSurvey() : null;
    case "sundarbans-archive":
      return view.stage === "returned" ? { ...view, stage: "archived" } : null;
    default:
      return null;
  }
}

export function readSundarbansOrder(value: Record<string, unknown>): SundarbansOrder | null {
  const { kind } = value;
  switch (kind) {
    case "sundarbans-prepare":
    case "sundarbans-land":
    case "sundarbans-wait":
    case "sundarbans-listen":
    case "sundarbans-recon":
    case "sundarbans-extract":
    case "sundarbans-withdraw":
    case "sundarbans-archive":
      return { kind };
    case "sundarbans-move": {
      const direction = directions.find(candidate => candidate === value.direction);
      return direction ? { kind, direction } : null;
    }
    default:
      return null;
  }
}
