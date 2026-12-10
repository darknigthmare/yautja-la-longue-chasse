export const WARP_CONTRACT_BRANCHES = ["W-01", "W-02", "W-03", "W-04", "W-05", "W-GB"] as const;
export type WarpContractBranch = typeof WARP_CONTRACT_BRANCHES[number];
export const WARP_CONTRACT_ORDERS = ["forward", "back", "up", "down", "wait", "cover", "inspect", "return"] as const;
export type WarpContractOrder = typeof WARP_CONTRACT_ORDERS[number];

type Lane = 0 | 1 | 2;
type Point = { x: number; lane: Lane };
type Stop = Point & { label: string };
type Route = {
  title: string;
  lanes: readonly [string, string, string];
  posts: readonly [Stop, Stop];
  blocks: readonly Point[];
  patrolOffset: number;
};
export type WarpContractRun = {
  branch: WarpContractBranch;
  tripId: string;
  serial: number;
  orders: WarpContractOrder[];
};
export type WarpContractBook = { active: WarpContractRun | null; reports: WarpContractRun[] };
export type WarpContractView = Point & {
  turn: number;
  covered: boolean;
  observations: number;
  exposure: number;
  phase: "field" | "retreat" | "complete";
};

// V215 — contrats rejouables des deux premières époques : W-01 (fjord viking, 841) et W-02 (Japon féodal, 1629).
const fjord = ["Grève gelée", "Longères", "Falaise"] as const;
const castle = ["Douves", "Cour", "Remparts"] as const;
const harbor = ["Ponton bas", "Quai", "Hangars"] as const;
const plains = ["Ravin", "Lisière", "Crête"] as const;
// V209 — contrats rejouables étendus aux époques W-05 (aérodrome de 1942) et W-GB (crique de Greyback, *Predator 2*).
const airfield = ["Piste", "Hangars", "Tour de contrôle"] as const;
const cove = ["Grève", "Feux de camp", "Falaise"] as const;
const routes: Record<WarpContractBranch, readonly [Route, Route, Route]> = {
  "W-01": [
    { title: "Les traces sur la glace", lanes: fjord, posts: [
      { x: 3, lane: 0, label: "Pas de bottes sur la glace du fjord" }, { x: 7, lane: 2, label: "Feu de guet sur la falaise" }],
      blocks: [{ x: 4, lane: 1 }, { x: 6, lane: 0 }], patrolOffset: 0 },
    { title: "La longère du champion", lanes: fjord, posts: [
      { x: 4, lane: 1, label: "Bouclier peint à la porte" }, { x: 8, lane: 0, label: "Barque tirée sur la grève" }],
      blocks: [{ x: 3, lane: 0 }, { x: 6, lane: 2 }], patrolOffset: 1 },
    { title: "Le guet des remparts de bois", lanes: fjord, posts: [
      { x: 5, lane: 2, label: "Cor de veille suspendu" }, { x: 7, lane: 1, label: "Rondins fraîchement taillés" }],
      blocks: [{ x: 4, lane: 2 }, { x: 6, lane: 1 }], patrolOffset: 2 },
  ],
  "W-02": [
    { title: "Les douves sous la lune", lanes: castle, posts: [
      { x: 3, lane: 0, label: "Barque amarrée aux douves" }, { x: 7, lane: 2, label: "Ronde des archers sur le rempart" }],
      blocks: [{ x: 4, lane: 0 }, { x: 6, lane: 1 }], patrolOffset: 1 },
    { title: "La cour du château", lanes: castle, posts: [
      { x: 4, lane: 1, label: "Lanternes de la cour" }, { x: 8, lane: 2, label: "Sabre posé au râtelier" }],
      blocks: [{ x: 3, lane: 1 }, { x: 6, lane: 0 }], patrolOffset: 2 },
    { title: "La relève du rempart", lanes: castle, posts: [
      { x: 5, lane: 0, label: "Cloche de relève" }, { x: 7, lane: 1, label: "Corde de l’échauguette" }],
      blocks: [{ x: 4, lane: 1 }, { x: 6, lane: 2 }], patrolOffset: 0 },
  ],
  "W-03": [
    { title: "Les amarres du quai", lanes: harbor, posts: [
      { x: 4, lane: 0, label: "Marques d’usure sur les aussières" }, { x: 7, lane: 2, label: "Marques de la cale sèche" }],
      blocks: [{ x: 3, lane: 1 }, { x: 6, lane: 0 }], patrolOffset: 0 },
    { title: "La relève des hangars", lanes: harbor, posts: [
      { x: 3, lane: 2, label: "Heure de relève au fanal" }, { x: 8, lane: 0, label: "Empreinte au pied du ponton" }],
      blocks: [{ x: 4, lane: 0 }, { x: 7, lane: 2 }], patrolOffset: 1 },
    { title: "La chaloupe de nuit", lanes: harbor, posts: [
      { x: 5, lane: 1, label: "Rythme de la vigie sur les planches" }, { x: 7, lane: 0, label: "Signe de la chaloupe" }],
      blocks: [{ x: 3, lane: 0 }, { x: 6, lane: 1 }], patrolOffset: 2 },
  ],
  "W-04": [
    { title: "Les pierres de la coulée", lanes: plains, posts: [
      { x: 3, lane: 2, label: "Pierres déplacées sur la crête" }, { x: 7, lane: 0, label: "Trace fraîche en fond de ravin" }],
      blocks: [{ x: 4, lane: 1 }, { x: 6, lane: 2 }], patrolOffset: 1 },
    { title: "La lisière traversée", lanes: plains, posts: [
      { x: 4, lane: 0, label: "Branches cassées sous le vent" }, { x: 8, lane: 2, label: "Empreintes derrière le talus" }],
      blocks: [{ x: 3, lane: 1 }, { x: 6, lane: 0 }], patrolOffset: 2 },
    { title: "Le détour du ravin", lanes: plains, posts: [
      { x: 5, lane: 2, label: "Piste croisée dans l’herbe sèche" }, { x: 7, lane: 1, label: "Indices à la sortie du ravin" }],
      blocks: [{ x: 4, lane: 2 }, { x: 6, lane: 1 }], patrolOffset: 0 },
  ],
  "W-05": [
    { title: "Les traces sur la piste", lanes: airfield, posts: [
      { x: 3, lane: 0, label: "Traces de roues dans la boue" }, { x: 7, lane: 2, label: "Horaire des sentinelles à la tour" }],
      blocks: [{ x: 4, lane: 1 }, { x: 6, lane: 2 }], patrolOffset: 0 },
    { title: "Le hangar du chasseur", lanes: airfield, posts: [
      { x: 4, lane: 1, label: "Carburant déversé sous l’aile" }, { x: 8, lane: 0, label: "Douilles près du hangar" }],
      blocks: [{ x: 3, lane: 0 }, { x: 6, lane: 1 }], patrolOffset: 1 },
    { title: "La relève de la tour", lanes: airfield, posts: [
      { x: 5, lane: 2, label: "Signal de lampe à la tour" }, { x: 7, lane: 1, label: "Câble de radio coupé" }],
      blocks: [{ x: 4, lane: 2 }, { x: 6, lane: 0 }], patrolOffset: 2 },
  ],
  "W-GB": [
    { title: "Les feux de la crique", lanes: cove, posts: [
      { x: 3, lane: 1, label: "Braises encore chaudes" }, { x: 7, lane: 2, label: "Poudre renversée sur la falaise" }],
      blocks: [{ x: 4, lane: 0 }, { x: 6, lane: 1 }], patrolOffset: 1 },
    { title: "La grève à marée basse", lanes: cove, posts: [
      { x: 4, lane: 0, label: "Empreintes de bottes dans le sable" }, { x: 8, lane: 1, label: "Chaloupe tirée au sec" }],
      blocks: [{ x: 3, lane: 1 }, { x: 6, lane: 0 }], patrolOffset: 2 },
    { title: "Le guet de la falaise", lanes: cove, posts: [
      { x: 5, lane: 2, label: "Lanterne du guetteur" }, { x: 7, lane: 0, label: "Corde de descente" }],
      blocks: [{ x: 4, lane: 2 }, { x: 6, lane: 1 }], patrolOffset: 0 },
  ],
};
export const WARP_CONTRACT_LENGTH = 10;
export const WARP_CONTRACT_ORDER_LIMIT = 52;
const exposureLimit = 2;
const anchor = { x: 0, lane: 1 } as const;
const moves = { forward: [1, 0], back: [-1, 0], up: [0, -1], down: [0, 1] } as const;
const initial: WarpContractView = { ...anchor, turn: 0, covered: false, observations: 0, exposure: 0, phase: "field" };
const samePoint = (a: Point, b: Point) => a.x === b.x && a.lane === b.lane;

export function isWarpContractBranch(value: unknown): value is WarpContractBranch {
  return (WARP_CONTRACT_BRANCHES as readonly unknown[]).includes(value);
}

export function warpContractRoute(run: Pick<WarpContractRun, "branch" | "serial">): Route {
  return routes[run.branch][(run.serial - 1) % routes[run.branch].length];
}

export function warpContractBlocked(run: WarpContractRun, point: Point): boolean {
  return warpContractRoute(run).blocks.some(block => samePoint(block, point));
}

export function warpContractCover(run: WarpContractRun, point: Point): boolean {
  const route = warpContractRoute(run);
  return samePoint(route.posts[1], point) || (point.lane !== 1 && point.x % 2 === 0);
}

/** Repères des cases exposées après le prochain geste de terrain. */
export function warpContractDanger(run: WarpContractRun, view: WarpContractView, point: Point): boolean {
  return point.x >= 2 && point.x <= 8 && !warpContractBlocked(run, point) &&
    point.lane === (view.turn + 1 + warpContractRoute(run).patrolOffset) % 3;
}

function act(run: WarpContractRun, view: WarpContractView, order: WarpContractOrder): WarpContractView | null {
  if (view.phase !== "field") return null;
  if (order === "return") return view.observations === 2 && samePoint(view, anchor) ? { ...view, phase: "complete" } : null;
  if (order === "cover") return { ...view, covered: !view.covered };
  let next = { ...view };
  if (order === "inspect") {
    const position = warpContractRoute(run).posts[view.observations];
    if (!position || !samePoint(view, position) || (view.observations === 1 && !view.covered)) return null;
    next.observations += 1;
  } else if (order !== "wait") {
    const [dx, dy] = moves[order];
    const x = view.x + dx;
    const lane = view.lane + dy;
    if (x < 0 || x >= WARP_CONTRACT_LENGTH || lane < 0 || lane > 2) return null;
    const target = { x, lane: lane as Lane };
    if (warpContractBlocked(run, target)) return null;
    next = { ...next, ...target };
  }
  next.turn += 1;
  if (warpContractDanger(run, view, next) && !(next.covered && warpContractCover(run, next))) {
    next.exposure += 1;
    if (next.exposure >= exposureLimit) next.phase = "retreat";
  }
  return next;
}

export function warpContractView(run: WarpContractRun): WarpContractView | null {
  if (run.orders.length > WARP_CONTRACT_ORDER_LIMIT) return null;
  let view = initial;
  for (const [index, order] of run.orders.entries()) {
    const next = act(run, view, order);
    if (!next) return null;
    view = index + 1 === WARP_CONTRACT_ORDER_LIMIT && next.phase === "field" ? { ...next, phase: "retreat" } : next;
  }
  return view;
}

export function canPlayWarpContract(run: WarpContractRun, view: WarpContractView, order: WarpContractOrder): boolean {
  return run.orders.length < WARP_CONTRACT_ORDER_LIMIT && act(run, view, order) !== null;
}

export function advanceWarpContract(run: WarpContractRun, order: WarpContractOrder) {
  const before = warpContractView(run);
  if (!before || !canPlayWarpContract(run, before, order)) return null;
  const next = { ...run, orders: [...run.orders, order] };
  const view = warpContractView(next);
  return view ? { run: next, view } : null;
}

const shape = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const numberedTrip = /^warp-trip-([1-9][0-9]{0,6})$/;
const eventPattern = /^trip:(warp-trip-[1-9][0-9]{0,6}):warp-contract-r2:(W-01|W-02|W-03|W-04|W-05|W-GB):([1-9][0-9]{0,3}):(start|report)$/;
const isOrder = (value: unknown): value is WarpContractOrder =>
  WARP_CONTRACT_ORDERS.some(order => order === value);
const eventMarker = ":warp-contract-r2:";
const tripNumber = (trip: string | undefined) => numberedTrip.test(trip ?? "") ? Number(trip!.slice(10)) : 0;

export function warpContractEvent(run: WarpContractRun, event: "start" | "report"): string {
  return "trip:" + run.tripId + eventMarker + run.branch + ":" + run.serial + ":" + event;
}

export function warpContractEvents(events: readonly string[]): string[] {
  return events.filter(event => event.includes(eventMarker));
}

export function nextWarpContractSerial(events: readonly string[], branch: WarpContractBranch): number {
  return 1 + warpContractEvents(events).filter(event => {
    const match = eventPattern.exec(event);
    return match?.[2] === branch && match[4] === "start";
  }).length;
}

function readRun(value: unknown): WarpContractRun | null {
  if (!shape(value) || Object.keys(value).length !== 4 || !isWarpContractBranch(value.branch) ||
      typeof value.serial !== "number" || !Number.isSafeInteger(value.serial) || value.serial < 1 || value.serial > 2000 ||
      typeof value.tripId !== "string" || tripNumber(value.tripId) === 0 ||
      !Array.isArray(value.orders) || value.orders.length > WARP_CONTRACT_ORDER_LIMIT || !value.orders.every(isOrder)) return null;
  return { branch: value.branch, tripId: value.tripId, serial: value.serial, orders: value.orders };
}

interface LedgerFacts {
  events: string[];
  activeTripId: string | null;
  activeBranch: string | null;
  tripCount: number;
  trophyTrips: Partial<Record<WarpContractBranch, string>>;
}

/** Les preuves inscrites au rapport sont relues depuis les ordres, avec le retour du même voyage. */
export function readWarpContractBook(value: unknown, facts: LedgerFacts): WarpContractBook | null | undefined {
  const events = warpContractEvents(facts.events);
  if (!events.length) return value === undefined ? undefined : null;
  if (!shape(value) || Object.keys(value).length !== 2 || !Array.isArray(value.reports) ||
      value.reports.length > events.length) return null;
  const active = value.active === null ? null : readRun(value.active);
  const view = active && warpContractView(active);
  if (value.active !== null && (!active || !view || view.phase === "complete" ||
      active.tripId !== facts.activeTripId || active.branch !== facts.activeBranch)) return null;

  const reports: WarpContractRun[] = [];
  const known = new Map<string, WarpContractRun>(active ? [[active.tripId, active]] : []);
  for (const raw of value.reports) {
    const report = readRun(raw);
    if (!report || known.has(report.tripId) || warpContractView(report)?.phase !== "complete") return null;
    known.set(report.tripId, report);
    reports.push(report);
  }

  const starts = new Map<string, { branch: WarpContractBranch; serial: number; index: number }>();
  const serials: Record<WarpContractBranch, number> = { "W-01": 0, "W-02": 0, "W-03": 0, "W-04": 0, "W-05": 0, "W-GB": 0 };
  const indices = new Map(facts.events.map((event, index) => [event, index]));
  let reportIndex = 0;
  let previousTrip = 0;
  for (const event of events) {
    const match = eventPattern.exec(event);
    if (!match) return null;
    const [, tripId, branch, number, kind] = match;
    if (!isWarpContractBranch(branch)) return null;
    const trip = tripNumber(tripId);
    const trophy = tripNumber(facts.trophyTrips[branch]);
    const serial = Number(number);
    const index = indices.get(event)!;
    if (kind === "start") {
      const depart = indices.get("trip:" + tripId + ":depart");
      const returned = indices.get("trip:" + tripId + ":return");
      if (!trophy || trip <= trophy || trip <= previousTrip || trip > facts.tripCount || serial !== ++serials[branch] ||
          depart === undefined || depart >= index || (tripId !== facts.activeTripId && (returned === undefined || returned <= index)) ||
          (tripId === facts.activeTripId && (returned !== undefined || active?.tripId !== tripId))) return null;
      previousTrip = trip;
      starts.set(tripId, { branch, serial, index });
    } else {
      const start = starts.get(tripId);
      const report = reports[reportIndex++];
      const returned = indices.get("trip:" + tripId + ":return");
      if (!start || start.branch !== branch || start.serial !== serial || !report ||
          warpContractEvent(report, "report") !== event || returned === undefined || returned <= start.index ||
          returned >= index || tripId === facts.activeTripId) return null;
    }
  }
  if (reportIndex !== reports.length || [...known].some(([trip, run]) => {
    const start = starts.get(trip);
    return start?.branch !== run.branch || start.serial !== run.serial;
  })) return null;
  return { active, reports };
}
