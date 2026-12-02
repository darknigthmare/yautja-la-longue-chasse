export const WARP_ENCOUNTER_BRANCHES = ["W-05", "W-GB", "W-04", "W-03"] as const;
export type WarpEncounterBranch = typeof WARP_ENCOUNTER_BRANCHES[number];
type Lane = 0 | 1 | 2;
type Pattern = { target: Lane; danger: readonly Lane[] };
type Encounter = {
  title: string;
  opponent: string;
  location: string;
  approach: string;
  surrender: string;
  trophy: string;
  slug: string;
  year: number | null;
  position: number;
  patterns: readonly Pattern[];
};

export const WARP_BRANCH_ENCOUNTERS: Readonly<Record<WarpEncounterBranch, Encounter>> = {
  "W-05": {
    title: "Le duel dans la trouée",
    opponent: "Marcel Duret, pilote de la patrouille",
    location: "Piste des trois feux",
    approach: "Le carnet signale une patrouille au-dessus de la trouée. Rejoins le module pour décoller.",
    surrender: "Duret quitte la trouée et se pose. Il laisse son insigne au pied de la balise de piste.",
    trophy: "Insigne de la patrouille des trois feux",
    slug: "w05-insigne-patrouille",
    year: 1942,
    position: 6,
    patterns: [
      { target: 0, danger: [1, 2] }, { target: 2, danger: [0, 1] }, { target: 1, danger: [0, 2] },
    ],
  },
  "W-GB": {
    title: "Le maître de la passe",
    opponent: "Baltasar Mena, maître du ponton",
    location: "Ponton de la crique",
    approach: "Inés a quitté la crique. Prends le ponton jusqu’au poste de Mena où mène le signe relevé.",
    surrender: "Mena met bas ses armes et laisse le contrepoids qui retenait la chaîne de la passe.",
    trophy: "Contrepoids de la crique des Deux Feux",
    slug: "wgb-contrepoids",
    year: null,
    position: 7,
    patterns: [
      { target: 2, danger: [1] }, { target: 0, danger: [1, 2] }, { target: 2, danger: [0, 2] },
    ],
  },
  "W-04": {
    title: "Le défi de la lisière",
    opponent: "L’éclaireur de la lisière",
    location: "Coulée des hautes herbes",
    approach: "Le relevé mène à un éclaireur armé qui attend à la lisière. Suis la coulée jusqu’à lui.",
    surrender: "L’éclaireur cesse le duel et dépose la pointe qu’il portait comme signe de défi.",
    trophy: "Pointe de défi de la lisière",
    slug: "w04-pointe-lisiere",
    year: 1719,
    position: 8,
    patterns: [
      { target: 1, danger: [1] }, { target: 0, danger: [0, 1] }, { target: 2, danger: [0, 2] },
    ],
  },
  "W-03": {
    title: "Le capitaine du quai",
    opponent: "Mateo Vela, capitaine de la chaloupe",
    location: "Quai de 1715",
    approach: "Le registre d’amarrage révèle où Vela garde le quai. Rejoins l’extrémité de la passerelle.",
    surrender: "Vela cède le passage et remet la plaque de sa propre chaloupe.",
    trophy: "Plaque de la chaloupe de Vela",
    slug: "w03-plaque-chaloupe",
    year: 1715,
    position: 7,
    patterns: [
      { target: 0, danger: [0, 1] }, { target: 2, danger: [2] }, { target: 1, danger: [0, 2] },
    ],
  },
};

export const WARP_ENCOUNTER_MOVES = ["lower", "raise", "guard", "attack"] as const;
type Move = typeof WARP_ENCOUNTER_MOVES[number];
type EncounterPhase = "approach" | "fight" | "recover" | "return" | "retreat" | "complete";

export type WarpEncounterAction =
  | { kind: "engage" | "recover" | "return"; at: number }
  | { kind: "move"; move: Move };

export type WarpEncounterRecord = { tripId: string; actions: WarpEncounterAction[] };

export const WARP_ENCOUNTER_MAX_TURNS = 21;
export const WARP_ENCOUNTER_MAX_INTEGRITY = 3;
export const WARP_ENCOUNTER_MAX_HP = 3;
const capacity = WARP_ENCOUNTER_MAX_TURNS + 3;
const initial = {
  phase: "approach" as EncounterPhase, lane: 1 as Lane, turn: 0,
  integrity: WARP_ENCOUNTER_MAX_INTEGRITY, hp: WARP_ENCOUNTER_MAX_HP,
  impact: "none" as "none" | "player" | "opponent",
};

export function isWarpEncounterBranch(value: unknown): value is WarpEncounterBranch {
  return WARP_ENCOUNTER_BRANCHES.some(branch => branch === value);
}

function readAction(raw: unknown): WarpEncounterAction | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).length !== 2 || !("kind" in raw)) return null;
  if (raw.kind === "move" && "move" in raw) {
    const move = WARP_ENCOUNTER_MOVES.find(candidate => candidate === raw.move);
    return move ? { kind: "move", move } : null;
  }
  if ((raw.kind === "engage" || raw.kind === "recover" || raw.kind === "return") &&
      "at" in raw && typeof raw.at === "number" && Number.isInteger(raw.at)) return { kind: raw.kind, at: raw.at };
  return null;
}

function advance(branch: WarpEncounterBranch, state: typeof initial, action: WarpEncounterAction): typeof initial | null {
  const entry = WARP_BRANCH_ENCOUNTERS[branch];
  if (action.kind === "engage" && state.phase === "approach" && action.at === entry.position) return { ...state, phase: "fight" };
  if (action.kind === "recover" && state.phase === "recover" && action.at === entry.position + 1) return { ...state, phase: "return" };
  if (action.kind === "return" && state.phase === "return" && action.at === 0) return { ...state, phase: "complete" };
  if (state.phase !== "fight" || action.kind !== "move") return null;
  const lane = state.lane + (action.move === "lower" ? -1 : action.move === "raise" ? 1 : 0);
  if (lane < 0 || lane > 2) return null;

  const pattern = entry.patterns[Math.floor(state.turn / 3) % entry.patterns.length];
  const warning = state.turn % 3 === 0;
  const hit = warning && action.move !== "guard" && pattern.danger.includes(lane as Lane);
  const successfulAttack = !warning && lane === pattern.target && action.move === "attack";
  const turn = state.turn + 1;
  const integrity = state.integrity - Number(hit);
  const hp = state.hp - Number(successfulAttack);
  const phase = hp === 0 ? "recover" : integrity === 0 || turn === WARP_ENCOUNTER_MAX_TURNS ? "retreat" : "fight";
  return { lane: lane as Lane, turn, integrity, hp, phase, impact: hit ? "player" : successfulAttack ? "opponent" : "none" };
}

function replay(branch: WarpEncounterBranch, actions: readonly WarpEncounterAction[]) {
  let state = initial;
  for (const action of actions) {
    const next = advance(branch, state, action);
    if (!next) return null;
    state = next;
  }
  return state;
}

export function warpEncounterView(branch: WarpEncounterBranch, record?: WarpEncounterRecord) {
  const state = replay(branch, record?.actions ?? []) ?? initial;
  const entry = WARP_BRANCH_ENCOUNTERS[branch];
  const pattern = entry.patterns[Math.floor(state.turn / 3) % entry.patterns.length];
  return { ...state, ...pattern, warning: state.turn % 3 === 0 };
}

export function warpEncounterAllows(branch: WarpEncounterBranch, record: WarpEncounterRecord | undefined, action: WarpEncounterAction) {
  return !!advance(branch, warpEncounterView(branch, record), action);
}

export function readWarpEncounter(branch: WarpEncounterBranch, value: unknown): WarpEncounterRecord | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 2 ||
      !("tripId" in value) || typeof value.tripId !== "string" || !/^warp-trip-[1-9]\d{0,6}$/.test(value.tripId) ||
      !("actions" in value) || !Array.isArray(value.actions) || !value.actions.length || value.actions.length > capacity) return undefined;
  const actions: WarpEncounterAction[] = [];
  for (const raw of value.actions) {
    const action = readAction(raw);
    if (!action) return undefined;
    actions.push(action);
  }
  return replay(branch, actions) ? { tripId: value.tripId, actions } : undefined;
}

export function advanceWarpEncounter(branch: WarpEncounterBranch, record: WarpEncounterRecord | undefined, tripId: string, action: WarpEncounterAction) {
  if (record && record.tripId !== tripId) return undefined;
  return readWarpEncounter(branch, { tripId, actions: [...record?.actions ?? [], action] });
}

export function warpEncounterEvent(branch: WarpEncounterBranch, tripId: string, index: number, action: WarpEncounterAction) {
  return "trip:" + tripId + ":warp-encounter:" + branch + ":" + index + ":" + (action.kind === "move" ? action.move : action.kind);
}

export function warpEncounterTrophy(branch: WarpEncounterBranch, ownerCreatedAt: string, tripId: string) {
  const entry = WARP_BRANCH_ENCOUNTERS[branch];
  return {
    id: "trophy-warp-" + entry.slug, name: entry.trophy, branchId: branch, year: entry.year,
    ownerCreatedAt, container: "vaisseau" as const, circumstances: "Voyage " + tripId + ". " + entry.surrender,
  };
}

type EncounterLedger = {
  branch: WarpEncounterBranch;
  events: readonly string[];
  reportEvent: string | undefined;
  record?: WarpEncounterRecord;
  visits: number;
  huntRuns: number;
  activeTripId: unknown;
  activeBranch: unknown;
  tripCount: number;
};

export function isWarpEncounterLedger({ branch, events, reportEvent, record, visits, huntRuns, activeTripId, activeBranch, tripCount }: EncounterLedger) {
  const reportIndex = reportEvent ? events.indexOf(reportEvent) : -1;
  const attempts = new Map<string, { actions: WarpEncounterAction[]; positions: number[] }>();
  for (const [position, event] of events.entries()) {
    const [prefix, tripId, marker, eventBranch, index, command, ...extra] = event.split(":");
    if (marker !== "warp-encounter" || eventBranch !== branch) continue;
    const attempt = attempts.get(tripId) ?? { actions: [], positions: [] };
    if (prefix !== "trip" || extra.length || index !== String(attempt.actions.length) ||
        !/^warp-trip-[1-9]\d{0,6}$/.test(tripId) || Number(tripId.slice(10)) > tripCount) return false;
    const entry = WARP_BRANCH_ENCOUNTERS[branch];
    const action = command === "engage" ? { kind: command, at: entry.position } as const
      : command === "recover" ? { kind: command, at: entry.position + 1 } as const
      : command === "return" ? { kind: command, at: 0 } as const : readAction({ kind: "move", move: command });
    if (!action) return false;
    attempt.actions.push(action);
    attempt.positions.push(position);
    attempts.set(tripId, attempt);
  }

  if (attempts.size > 0 && (reportIndex < 0 || attempts.size >= visits || huntRuns !== attempts.size)) return false;
  let visible: WarpEncounterRecord | undefined;
  for (const [tripId, { actions, positions }] of attempts) {
    const state = actions.length <= capacity ? replay(branch, actions) : null;
    const departure = events.indexOf("trip:" + tripId + ":depart");
    const arrival = events.indexOf("trip:" + tripId + ":return");
    if (!state || departure <= reportIndex || departure >= positions[0]) return false;
    const last = positions[positions.length - 1];
    if (state.phase === "complete") {
      if (visible || activeTripId === tripId || arrival <= positions[positions.length - 2] || arrival >= last) return false;
      visible = { tripId, actions };
    } else if (arrival === -1) {
      if (visible || activeTripId !== tripId || activeBranch !== branch) return false;
      visible = { tripId, actions };
    } else if (arrival <= last || activeTripId === tripId) return false;
  }
  return JSON.stringify(visible ?? null) === JSON.stringify(record ?? null);
}
