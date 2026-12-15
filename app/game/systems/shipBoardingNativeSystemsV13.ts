import {
  BOARDING_REACTOR_DISARM_SECONDS_V5,
  cancelBoardingSabotageV3,
  type BoardingEscapeStateV2,
} from "./shipBoardingResolutionV2";
import type { BoardingNativeInputV13 } from "./shipBoardingNativeSessionV13";
import { stepBoardingCargoLogV19 } from "./shipBoardingCargoLogV19";

/** Observations from the one live HuntCanvas step. This layer never moves an
 * actor, replays a projectile, heals a passenger or advances the native clock. */
export interface BoardingNativePhysicalV13 {
  progress: number;
  atHatch: boolean;
  atFloorConsole: boolean;
  cargoLogVisibleV19?: boolean;
  stationary: boolean;
  integrity: number;
  energyPercent: number;
  cloaked: boolean;
  crewV6?: BoardingEscapeStateV2["crewV6"];
  captivesV10?: BoardingEscapeStateV2["captivesV10"];
}

export interface BoardingNativeSystemStepV13 {
  state: BoardingEscapeStateV2;
  /** Percentage points, applied once to the real player's maximum health. */
  pressureDamagePercent: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Compartment exposure for a real actor's observed movement. These are
 * sabotage-created atmosphere failures, separate from authored world hazards. */
export function boardingNativePressureExposureV13(
  state: BoardingEscapeStateV2, before: number, after: number, dt: number,
): { damage: number; oxygenLoss: number; exposureSeconds: number; exposed: boolean; kind: string | null } {
  if ((!state.sabotageArmed && !state.reactorDisarmedV5) || state.hatchSealed ||
      ![before, after, dt].every(Number.isFinite) || dt <= 0)
    return { damage: 0, oxygenLoss: 0, exposureSeconds: 0, exposed: false, kind: null };
  let damage = 0, oxygenLoss = 0, exposureSeconds = 0;
  let kind: string | null = null;
  for (const breach of state.breaches) {
    if (state.sealedBreaches.includes(breach.id)) continue;
    const movement = Math.abs(after - before);
    const overlap = Math.max(0, Math.min(Math.max(before, after), breach.to) -
      Math.max(Math.min(before, after), breach.from));
    const seconds = movement > 0 ? dt * overlap / movement :
      after >= breach.from && after <= breach.to ? dt : 0;
    if (seconds <= 0) continue;
    damage += breach.damagePerSecond * seconds;
    oxygenLoss += breach.oxygenPerSecond * seconds;
    exposureSeconds += seconds;
    kind = breach.kind;
  }
  return { damage, oxygenLoss, exposureSeconds: Math.min(dt, exposureSeconds), exposed: kind !== null, kind };
}

/** Reactor, valves, hatch and departure only. Navigation, attacks, cover,
 * authored hazards and actor health remain owned by the original Canvas. */
export function stepBoardingNativeSystemsV13(
  state: BoardingEscapeStateV2,
  input: BoardingNativeInputV13,
  rawDt: number,
  physical: BoardingNativePhysicalV13,
): BoardingNativeSystemStepV13 {
  const unchanged = { state, pressureDamagePercent: 0 };
  if (state.status !== "running" || !Number.isFinite(rawDt) || rawDt <= 0 ||
      ![physical.progress, physical.integrity, physical.energyPercent].every(Number.isFinite)) return unchanged;
  const dt = Math.min(rawDt, .15);
  let next: BoardingEscapeStateV2 = {
    ...state, progress: clamp(physical.progress, 0, state.distance),
    integrity: clamp(physical.integrity, 0, 100),
    energyPercent: clamp(physical.energyPercent, 0, 100), cloaked: physical.cloaked,
    ...(physical.crewV6 === undefined ? {} : { crewV6: physical.crewV6 }),
    ...(physical.captivesV10 === undefined ? {} : { captivesV10: physical.captivesV10 }),
  };
  if (next.integrity <= 0) return { state: { ...next, status: "lost",
    event: "Le chasseur tombe avant le départ. Aucun retour sûr n'est confirmé." }, pressureDamagePercent: 0 };
  if (input.cancelSabotage && next.mission === "sabotage" && !next.sabotageArmed && !next.hatchSealed)
    next = cancelBoardingSabotageV3(next);

  if (next.mission === "sabotage" && next.sabotageArmed) {
    next.secondsLeft = Math.max(0, next.secondsLeft - dt);
    if (next.secondsLeft <= 0) return { state: { ...next, status: "lost",
      event: next.hatchSealed ? "La coque explose avant que ton navire atteigne la distance de sécurité." :
        "La coque cède avant l'embarquement. Liaison avec le navire perdue." }, pressureDamagePercent: 0 };
  }
  if (next.hatchSealed) {
    next.shipSeparation = Math.min(next.requiredSeparation, next.shipSeparation +
      (input.forward ? (input.sprint ? 345 : 240) * (.55 + .45 * next.playerHullPercent / 100) * dt : 0));
    if (next.shipSeparation >= next.requiredSeparation) {
      next.status = "docked";
      // Leaving a living guard on the hostile hull is an evasion, never a kill.
      next.contacts = next.contacts.map(contact => contact.status === "active"
        ? { ...contact, status: "evaded" as const } : contact);
      next.event = "Distance de sécurité atteinte. Le navire et ses passagers embarqués sont dégagés.";
    } else next.event = "Sas fermé, amarres larguées. Maintiens la poussée pour dégager ton navire.";
    return { state: next, pressureDamagePercent: 0 };
  }

  const atConsole = physical.atFloorConsole && physical.stationary &&
    Math.abs(next.progress - (next.armingAt - 24)) <= 34;
  if (next.mission === "sabotage" && next.sabotageArmed) {
    next.disarmHoldSecondsV5 = input.disarm && atConsole
      ? Math.min(BOARDING_REACTOR_DISARM_SECONDS_V5, (next.disarmHoldSecondsV5 ?? 0) + dt) : 0;
    if (next.disarmHoldSecondsV5 >= BOARDING_REACTOR_DISARM_SECONDS_V5) {
      next = { ...next, mission: "return", method: "none", sabotageArmed: false,
        armingAt: 0, armingSeconds: 0, armingRequiredSeconds: 0,
        secondsTotal: 0, secondsLeft: 0, reactorDisarmedV5: true,
        event: "Réacteur désarmé sur place. Les brèches restent ouvertes : rejoins le sas ou isole les fuites." };
    }
  } else if (next.mission === "sabotage") {
    next.armingSeconds = input.interact && atConsole
      ? Math.min(next.armingRequiredSeconds, next.armingSeconds + dt) : 0;
    if (next.armingSeconds >= next.armingRequiredSeconds) {
      next.sabotageArmed = true;
      next.disarmHoldSecondsV5 = 0;
      next.event = "Sabotage armé. Retourne au sas et éloigne ton vaisseau avant la rupture de coque.";
    }
  }

  next.valveSeconds = 0;
  if (next.sabotageArmed || next.reactorDisarmedV5) {
    // Only one console can receive this uninterrupted hold.
    const valve = next.breaches.find(breach => !next.sealedBreaches.includes(breach.id) &&
      Math.abs(next.progress - (breach.from - 24)) <= 34);
    if (valve && input.interact && physical.atFloorConsole && physical.stationary) {
      next.valveSeconds = Math.min(valve.sealRequiredSeconds, state.valveSeconds + dt);
      if (next.valveSeconds >= valve.sealRequiredSeconds) {
        next.sealedBreaches = [...next.sealedBreaches, valve.id];
        next.valveSeconds = 0;
        next.event = "Vanne verrouillée. Le compartiment est isolé.";
      }
    }
  }
  const pressure = boardingNativePressureExposureV13(next, state.progress, next.progress, dt);
  const oxygenBefore = next.oxygenPercent;
  next.oxygenPercent = Math.max(0, oxygenBefore - pressure.oxygenLoss);
  const suffocationSeconds = pressure.exposed && next.oxygenPercent <= 0
    ? pressure.oxygenLoss > 0 ? pressure.exposureSeconds * clamp(1 - oxygenBefore / pressure.oxygenLoss, 0, 1)
      : pressure.exposureSeconds : 0;
  const damage = next.pressureDamageRemainder + pressure.damage + suffocationSeconds * 20;
  const pressureDamagePercent = Math.floor(damage);
  next.pressureDamageRemainder = damage - pressureDamagePercent;
  next.integrity = Math.max(0, next.integrity - pressureDamagePercent);
  if (!pressure.exposed) next.oxygenPercent = Math.min(100, next.oxygenPercent + dt * 3);
  else if (pressureDamagePercent > 0) next.event = pressure.kind === "vacuum"
    ? "Dépressurisation : réserve atmosphérique et protection en baisse."
    : pressure.kind === "fire" ? "Incendie dans le compartiment : protection thermique sous contrainte."
      : "Fuite cryogénique : étanchéité de combinaison sous contrainte.";
  if (next.integrity <= 0) return { state: { ...next, status: "lost",
    event: "La protection cède dans la coque hostile." }, pressureDamagePercent };

  next = stepBoardingCargoLogV19(next, input, dt, physical.cargoLogVisibleV19 === true);
  const atHatch = physical.atHatch && physical.atFloorConsole && physical.stationary &&
    next.hatchAtV13 !== undefined && Math.abs(next.progress - next.hatchAtV13) <= 95;
  const crewAccounted = !next.crewV6 || next.crewV6.every(member =>
    member.status === "embarked" || member.status === "left-behind");
  const captivesAccounted = !next.captivesV10 || next.captivesV10.every(actor =>
    actor.status === "embarked" || actor.status === "left-behind" || actor.status === "dead");
  const reactorReady = next.mission !== "sabotage" || next.sabotageArmed;
  next.hatchSeconds = atHatch && input.interact && crewAccounted && captivesAccounted && reactorReady
    ? Math.min(next.hatchRequiredSeconds, next.hatchSeconds + dt) : 0;
  next.hatchSealed = next.hatchSeconds >= next.hatchRequiredSeconds;
  if (next.hatchSealed) next.event = "Sas pressurisé et verrouillé. Maintiens la poussée pour éloigner ton navire.";
  else if (atHatch && input.interact) next.event = !reactorReady
    ? "Sabotage non armé : rejoins la console ou renonce à la destruction avant le départ."
    : !crewAccounted ? "Un acolyte reste à bord. Rassemble l'équipe, porte le blessé ou confirme un abandon."
      : !captivesAccounted ? "Un captif reste à bord. Escorte-le, porte-le ou confirme son abandon."
        : "Maintiens l'interaction pour fermer et pressuriser le sas.";
  return { state: next, pressureDamagePercent };
}
