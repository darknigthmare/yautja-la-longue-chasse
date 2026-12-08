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

type SurveyAction =
  | { kind: "sundarbans-prepare" | "sundarbans-land" | "sundarbans-wait" | "sundarbans-listen" |
      "sundarbans-disable-camera" | "sundarbans-recon" | "sundarbans-extract" | "sundarbans-withdraw" | "sundarbans-archive" }
  | { kind: "sundarbans-move"; direction: Direction };
type WitnessLink = "local" | "instant";
export type SundarbansOrder = SurveyAction & { witnessLink?: WitnessLink };
export type SundarbansCamera = {
  link: WitnessLink;
  state: "waiting" | "uploading" | "sent" | "escaped" | "interrupted";
  origin: number;
  elapsed: number;
};
export const SUNDARBANS_UPLOAD_TICKS = 8;
export type SundarbansView = {
  stage: "briefing" | "field" | "returned" | "archived";
  point: Point;
  tick: number;
  witnessed: boolean;
  camera?: SundarbansCamera;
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
  const camera = view.camera;
  if (camera && camera.state !== "waiting") {
    const towardExit = camera.origin < 3 ? -1 : 1;
    const x = camera.origin + towardExit * Math.floor(camera.elapsed / 2);
    return { x: Math.max(0, Math.min(SUNDARBANS_WIDTH - 1, x)), lane: 1 };
  }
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

export function sundarbansCanDisableCamera(view: SundarbansView) {
  const witness = sundarbansFisherman(view);
  return view.stage === "field" && view.camera?.state === "uploading" &&
    view.point.lane === witness.lane && Math.abs(view.point.x - witness.x) <= 1;
}

export function sundarbansWitnessCost(before: SundarbansView, after: SundarbansView) {
  const state = after.camera?.state;
  if (state === before.camera?.state) return 0;
  return state === "sent" ? 8 : state === "escaped" ? 4 : state === "interrupted" ? -3 : 0;
}

function passTime(view: SundarbansView, point: Point): SundarbansView {
  const next = { ...view, point, tick: view.tick + 1 };
  const onPatrol = !view.camera || view.camera.state === "waiting";
  const seen = onPatrol && (at(point, sundarbansFisherman(view)) || at(point, sundarbansFisherman(next)));
  next.witnessed = view.witnessed || seen;
  const camera = view.camera;
  if (camera?.state === "waiting" && seen) {
    next.camera = { ...camera, origin: point.x, state: camera.link === "instant" ? "sent" : "uploading" };
  } else if (camera?.state === "uploading") {
    const elapsed = camera.elapsed + 1;
    next.camera = { ...camera, elapsed };
    const x = sundarbansFisherman(next).x;
    if (elapsed >= SUNDARBANS_UPLOAD_TICKS) next.camera.state = "sent";
    else if (x === 0 || x === SUNDARBANS_WIDTH - 1) next.camera.state = "escaped";
  }
  return next;
}

function depart(view: SundarbansView, next: SundarbansView): SundarbansView {
  if (!view.camera) return next;
  const camera = view.camera.state === "uploading" ? { ...view.camera, state: "escaped" as const } : view.camera;
  return { ...next, camera };
}

export function advanceSundarbansSurvey(view: SundarbansView, order: SundarbansOrder): SundarbansView | null {
  if (order.witnessLink) {
    if (view.camera) return null;
    view = { ...view, camera: { link: order.witnessLink, state: "waiting", origin: 0, elapsed: 0 } };
  }
  switch (order.kind) {
    case "sundarbans-disable-camera":
      return view.camera && sundarbansCanDisableCamera(view)
        ? passTime({ ...view, camera: { ...view.camera, state: "interrupted" } }, view.point) : null;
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
      return sundarbansCanExtract(view) ? depart(view, { ...view, stage: "returned" }) : null;
    case "sundarbans-withdraw":
      return sundarbansCanWithdraw(view) ? depart(view, createSundarbansSurvey()) : null;
    case "sundarbans-archive":
      return view.stage === "returned" ? { ...view, stage: "archived" } : null;
    default:
      return null;
  }
}

function readSurveyAction(value: Record<string, unknown>): SurveyAction | null {
  const { kind } = value;
  switch (kind) {
    case "sundarbans-disable-camera":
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

export function readSundarbansOrder(value: Record<string, unknown>): SundarbansOrder | null {
  const action = readSurveyAction(value);
  if (!action || value.witnessLink === undefined) return action;
  if (action.kind !== "sundarbans-land" && action.kind !== "sundarbans-move" && action.kind !== "sundarbans-wait") return null;
  return value.witnessLink === "instant" || value.witnessLink === "local" ? { ...action, witnessLink: value.witnessLink } : null;
}
