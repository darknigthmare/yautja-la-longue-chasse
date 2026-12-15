import type { ShipBoardingV1 } from "./shipBoardingV1";
import type { BoardingEscapeStateV2 } from "./shipBoardingResolutionV2";
import type { BoardingNativeInputV13 } from "./shipBoardingNativeSessionV13";

export const CARGO_LOG_CAPTIVE_V19 = "barge-ecorcheuse-captive-01";
export const CARGO_LOG_SECONDS_V19 = 1.8;
export const CARGO_LOG_REACH_V19 = 42;

export interface BoardingCargoLogV19 {
  version: 1;
  /** Reverse progress of a fixed reader on the same deck as the original restraint. */
  at: number;
  holdSeconds: number;
  copiedAt: number | null;
}

export interface BoardingCargoReturnV19 {
  copiedAt: number | null;
  separation: number;
  elapsed: number;
  /** Null means nobody was received. Zero means an evacuated casualty. */
  captiveHealth: number | null;
}

export function boardingCargoReceptionLabelV19(receipt: BoardingCargoReturnV19): string {
  const log = receipt.copiedAt === null ? "Registre non rapporté" : "Copie du registre reçue";
  const health = receipt.captiveHealth;
  if (health === null) return log + " · Captif absent du sas";
  return log + " · Captif de la soute accueilli à bord · " +
    (health === 0 ? "Blessé porté, soins requis"
      : Math.ceil(health) + " PV à l’arrivée" + (health < 60 ? " · Bilan médical à prévoir" : ""));
}

/** Only an actual authored restraint in this offensive layout has this log.
 * The caller enables it at the start of a durable native return. */
export function prepareBoardingCargoLogV19(ship: ShipBoardingV1): BoardingCargoLogV19 | undefined {
  const { briefing, captivesV10, level } = ship;
  if (briefing.direction !== "attack" || briefing.classFallback || briefing.shipClassId !== "barge-ecorcheuse" ||
      ship.errors.length || captivesV10.length !== 1) return;
  const captive = captivesV10[0];
  if (captive.id !== CARGO_LOG_CAPTIVE_V19 || captive.origin !== "project-original") return;
  const deck = briefing.decks.find(item => item.kind === "cargo-bay" &&
    captive.x >= item.startX && captive.x + captive.width <= item.startX + item.width);
  if (!deck) return;
  // The deep layout can add a lift or sealed door over the original spawn.
  // Leave room for a grounded hunter and keep the reader clear of crates.
  const world = level.world;
  const blocked = [
    ...world.platforms.filter(item => item.collision === "solid" && item.y + item.height > world.floorY - 120),
    ...world.hazards.filter(item => item.damagePerSecond > 0),
    ...(level.terrain?.primitives ?? []).filter(item =>
      item.kind === "ship-gravlift" || item.kind === "sealed-door" || item.kind === "vacuum-leak"),
  ];
  for (let x = captive.x + captive.width + 36; x < deck.startX + deck.width - 42; x += 8) {
    if (blocked.some(item => x >= item.x - 36 && x <= item.x + item.width + 36) ||
        world.covers.some(item => x >= item.x - 34 && x <= item.x + item.width + 34)) continue;
    return { version: 1, at: world.width - x, holdSeconds: 0, copiedAt: null };
  }
}

export function cargoLogInReachV19(state: BoardingEscapeStateV2): boolean {
  const log = state.cargoLogV19, body = state.returnBodyV7;
  return !!log && !state.hatchSealed && !!body && !!state.returnWorldV7 &&
    body.grounded && !body.climbing && Math.abs(body.velocityX) < 1 && Math.abs(body.velocityY) < 1 &&
    Math.abs(body.y + body.height - state.returnWorldV7.floorY) <= 3 &&
    Math.abs(state.progress - log.at) <= CARGO_LOG_REACH_V19 &&
    !!state.captivesV10?.some(actor => actor.id === CARGO_LOG_CAPTIVE_V19) &&
    !state.captivesV10?.some(actor => actor.status === "carried") &&
    !state.crewV6?.some(actor => actor.status === "carried");
}

/** Called after atmospheric damage, on the same clamped native tick as the hatch. */
export function stepBoardingCargoLogV19(
  state: BoardingEscapeStateV2, input: BoardingNativeInputV13, dt: number, visible: boolean,
): BoardingEscapeStateV2 {
  const log = state.cargoLogV19;
  if (!log || log.copiedAt !== null || state.status !== "running" || state.hatchSealed) return state;
  const reading = input.copyCargoLog && !input.interact && !input.disarm && !input.releaseCaptive &&
    !input.carryCrew && !input.carryCaptive && !input.dropPassenger && visible && cargoLogInReachV19(state);
  if (!reading) {
    if (!log.holdSeconds) return state;
    return { ...state, cargoLogV19: { ...log, holdSeconds: 0 },
      event: "Copie interrompue. Reprends la lecture au poste de la soute." };
  }
  const elapsed = state.nativeElapsedV5;
  if (elapsed === undefined || !Number.isFinite(elapsed) || !Number.isFinite(dt) || dt <= 0) return state;
  const holdSeconds = Math.min(CARGO_LOG_SECONDS_V19, log.holdSeconds + dt);
  if (holdSeconds < CARGO_LOG_SECONDS_V19) return { ...state, cargoLogV19: { ...log, holdSeconds } };
  return { ...state, cargoLogV19: { ...log, holdSeconds, copiedAt: elapsed },
    event: "Registre copié. Ramène la preuve au sas. Le support reste en soute." };
}

/** The first full copy commits synchronously at the post, before moving on.
 * A later checkpoint may be anywhere, but cannot undo or re-date that copy. */
export function boardingCargoLogAdvancesV19(
  before: BoardingEscapeStateV2 | null, after: BoardingEscapeStateV2 | null, elapsed: number,
): boolean {
  const old = before?.cargoLogV19, next = after?.cargoLogV19;
  if (!before) return !next || (next.holdSeconds === 0 && next.copiedAt === null);
  if (!old || !next || !after) return !old && !next;
  if (next.at !== old.at || next.holdSeconds > old.holdSeconds + elapsed + .00001) return false;
  if (old.copiedAt !== null) return next.copiedAt === old.copiedAt;
  return next.copiedAt === null || (next.copiedAt === after.nativeElapsedV5 && cargoLogInReachV19(after));
}
