export const QUEEN_DESCENT_QUEEN_INTERVAL = 5;
export const QUEEN_DESCENT_MAX_HEALTH = 12;

export type DescentLane = 0 | 1 | 2;
export type QueenDescentAction = "enter" | "left" | "right" | "guard" | "strike" | "advance" | "extract";

interface QueenDescentRun {
  floor: number;
  turn: number;
  lane: DescentLane;
  health: number;
  enemyHealth: number;
}
interface QueenDescentReceipt {
  outcome: "extracted" | "lost";
  cleared: number;
}

export interface QueenDescentState {
  revision: number;
  run: QueenDescentRun | null;
  bestExtracted: number;
  chitine: number;
  fragments: number;
  last: QueenDescentReceipt | null;
}

const STATE_LIMIT = Number.MAX_SAFE_INTEGER;
const LANES = [0, 1, 2] as const;

export function emptyQueenDescent(): QueenDescentState {
  return { revision: 0, run: null, bestExtracted: 0, chitine: 0, fragments: 0, last: null };
}

export function queenDescentDanger(floor: number, turn: number) {
  const queen = floor % QUEEN_DESCENT_QUEEN_INTERVAL === 0;
  const target = (floor % 3 + turn % 3 * 2) % 3;
  return {
    queen,
    threat: queen && turn % 3 === 2 ? [target, (target + 2) % 3] : [target],
    opening: (target + 1) % 3,
    maxHealth: queen ? 9 : 3 + Math.min(4, Math.floor((floor - 1) / 5)),
    damage: queen ? 3 : 2,
  };
}

export function queenDescentCargo(run: QueenDescentRun) {
  const cleared = run.floor - Number(run.enemyHealth > 0);
  return { cleared, chitine: cleared, fragments: Math.floor(cleared / QUEEN_DESCENT_QUEEN_INTERVAL) };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function bounded(value: unknown, min = 0, max = STATE_LIMIT): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}

export function parseQueenDescent(value: unknown): QueenDescentState | null {
  if (!record(value) || !bounded(value.revision, 1) || !bounded(value.bestExtracted) ||
      !bounded(value.chitine, value.bestExtracted) ||
      !bounded(value.fragments, Math.floor(value.bestExtracted / QUEEN_DESCENT_QUEEN_INTERVAL),
        Math.floor(value.chitine / QUEEN_DESCENT_QUEEN_INTERVAL))) return null;
  let run: QueenDescentRun | null = null;
  if (value.run !== null) {
    const raw = value.run;
    if (!record(raw) || !bounded(raw.floor, 1, value.revision) || !bounded(raw.turn, 0, value.revision) ||
        !bounded(raw.lane, 0, 2) || !bounded(raw.health, 1, QUEEN_DESCENT_MAX_HEALTH) ||
        !bounded(raw.enemyHealth, 0, queenDescentDanger(raw.floor, raw.turn).maxHealth)) return null;
    run = { floor: raw.floor, turn: raw.turn, lane: LANES[raw.lane], health: raw.health, enemyHealth: raw.enemyHealth };
  }
  let last: QueenDescentReceipt | null = null;
  if (value.last !== null) {
    const raw = value.last;
    if (!record(raw) || (raw.outcome !== "lost" && raw.outcome !== "extracted") ||
        !bounded(raw.cleared, 0, raw.outcome === "extracted" ? value.bestExtracted : value.revision)) return null;
    last = { outcome: raw.outcome, cleared: raw.cleared };
  }
  if (!run && !last) return null;
  return { revision: value.revision, run, bestExtracted: value.bestExtracted,
    chitine: value.chitine, fragments: value.fragments, last };
}

export function advanceQueenDescent(state: QueenDescentState, action: QueenDescentAction, expectedRevision: number) {
  const unchanged = (message: string) => ({ state, message, changed: false });
  const changed = (patch: Partial<QueenDescentState>, message: string) => ({
    state: { ...state, ...patch, revision: state.revision + 1 }, message, changed: true,
  });
  if (expectedRevision !== state.revision || state.revision >= STATE_LIMIT) {
    return unchanged("La situation a changé. Consulte le relevé avant de rejouer.");
  }

  const run = state.run;
  if (action === "enter") {
    if (run) return unchanged("Une descente est déjà en cours.");
    return changed({ run: { floor: 1, turn: 0, lane: 1, health: QUEEN_DESCENT_MAX_HEALTH,
      enemyHealth: queenDescentDanger(1, 0).maxHealth } }, "Premier palier atteint. Observe les zones menacées.");
  }
  if (!run) return unchanged("Entre dans la ruche pour commencer.");

  const cargo = queenDescentCargo(run);
  if (action === "extract") {
    if (state.chitine > STATE_LIMIT - cargo.chitine) return unchanged("Le registre des prises est plein.");
    return changed({ run: null, bestExtracted: Math.max(cargo.cleared, state.bestExtracted),
      chitine: state.chitine + cargo.chitine, fragments: state.fragments + cargo.fragments,
      last: { outcome: "extracted", cleared: cargo.cleared } }, "Remontée confirmée. Le relevé et les prises sont archivés.");
  }
  if (action === "advance") {
    if (run.enemyHealth > 0) return unchanged("La créature bloque l’accès au palier suivant.");
    const floor = run.floor + 1;
    return changed({ run: { floor, turn: 0, lane: 1, health: Math.min(QUEEN_DESCENT_MAX_HEALTH, run.health + 1),
      enemyHealth: queenDescentDanger(floor, 0).maxHealth } }, `Palier ${floor} atteint.`);
  }
  if (!run.enemyHealth) return unchanged("Zone sécurisée. Choisis la descente ou la remontée.");

  const pattern = queenDescentDanger(run.floor, run.turn);
  let lane = run.lane;
  let enemyHealth = run.enemyHealth;
  let message = "Position tenue.";
  switch (action) {
    case "left":
    case "right": {
      const nextLane = LANES[lane + (action === "left" ? -1 : 1)];
      if (nextLane === undefined) return unchanged("La paroi ferme ce passage.");
      lane = nextLane;
      message = "Passage rejoint.";
      break;
    }
    case "strike":
      if (lane !== pattern.opening) return unchanged("Rejoins l’ouverture indiquée pour frapper.");
      enemyHealth = Math.max(0, enemyHealth - (pattern.queen ? 3 : 2));
      message = "Frappe confirmée.";
      break;
    case "guard":
      break;
    default:
      return unchanged("Commande de descente inconnue.");
  }
  if (!enemyHealth) return changed({ run: { ...run, lane, enemyHealth, turn: run.turn + 1 } }, "Palier sécurisé. La prise est prête à remonter.");
  const threatened = pattern.threat.includes(lane);
  const damage = threatened ? pattern.damage - (action === "guard" ? 2 : 0) : 0;
  const health = run.health - damage;
  if (health <= 0) {
    return changed({ run: null, last: { outcome: "lost", cleared: cargo.cleared } },
      "Retour de secours. Les prises de la sortie sont restées dans la ruche.");
  }
  if (damage) message += ` Vitalité −${damage}.`;
  return changed({ run: { ...run, lane, enemyHealth, health, turn: run.turn + 1 } }, message);
}
