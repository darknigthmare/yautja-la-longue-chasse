import type { ShipBoardingDeckV1, ShipBoardingResultV1 } from "./shipBoardingV1";
import { boardingCaptivesOutcomeV10, prepareBoardingReturnCaptivesV10,
  stepBoardingReturnCaptivesV10, type BoardingCaptiveWitnessV10,
  type BoardingReturnCaptiveV10 } from "./shipBoardingCaptivesV10";
import { boardingCrewOutcomeV6, prepareBoardingCrewV6, stepBoardingCrewV6,
  type BoardingCrewActorV6, type BoardingCrewWitnessV6 } from "./shipBoardingCrewV6";
import { projectBoardingReturnWorldV7, stepBoardingReturnMotionV7,
  boardingReturnHazardDamageV7,
  type BoardingReturnBodyV7, type BoardingReturnWorldV7,
  type BoardingReturnWorldSourceV7 } from "./shipBoardingReturnPhysicsV7";

/**
 * V2 ending of a space-exploration boarding. This is deliberately independent
 * of the clan-war RTS and of the campaign's active-hunt save slot.
 * Gameplay numbers and ship classes are original, not claims about film canon.
 */
export type BoardingApproachV2 = "stealth" | "assault";
export type BoardingDepartureV2 = "leave" | "claim" | "sabotage";
export type BoardingSabotageV2 = "overload" | "charges" | "delayed";
export type BoardingEscapeStatusV2 = "running" | "docked" | "lost";
export type BoardingHazardKindV2 = "bulkhead" | "security" | "steam" | "sentry";
/** Physical uninterrupted hold at the original reactor console; never remote. */
export const BOARDING_REACTOR_DISARM_SECONDS_V5 = 5.5;

export interface BoardingEscapeDeckV2 {
  kind: string;
  label: string;
  from: number;
  to: number;
}
export interface BoardingEscapeHazardV2 {
  id: string;
  at: number;
  kind: BoardingHazardKindV2;
  label: string;
  holdSeconds: number;
  damage: number;
}
/** Real live enemies from the outbound hunt. The return simulation is a
 * small confrontation layer, not a second enemy spawn or a new trophy grant. */
export interface BoardingHostileContactV3 {
  id: string;
  kind: "human" | "beast" | "yautja";
  archetype: string;
  at: number;
  /** V9: observed real enemy centre altitude and collision height. */
  yV9?: number;
  heightV9?: number;
  healthRatio: number;
  damage: number;
  status: "active" | "evaded" | "repelled";
  encounterSeconds: number;
  retaliationSeconds: number;
}
/** Pressure damage is sabotage-created, never a fictional state of a captured ship.
 * A seal valve makes a slower safe traversal possible, while crossing an
 * active compartment is always physically traversable at a health cost. */
export interface BoardingHullPressureV3 {
  id: string;
  from: number;
  to: number;
  kind: "vacuum" | "fire" | "coolant";
  label: string;
  damagePerSecond: number;
  oxygenPerSecond: number;
  sealRequiredSeconds: number;
}
/** Source recorded by the real HuntCanvas at the end of the outward hunt. */
export interface BoardingWorldHazardSourceV5 {
  id: string; kind: string; x: number; y: number; width: number; height: number;
  damagePerSecond: number;
  cycle: { periodSeconds: number; activeSeconds: number; phaseSeconds: number } | null;
}
/** Reprojected on the backwards route. Unlike the legacy V2 blockers,
 * these bounds, rates and timing come from the original world instance. */
export interface BoardingNativeHazardV5 {
  id: string; kind: string; from: number; to: number; damagePerSecond: number;
  cycle: { periodSeconds: number; activeSeconds: number; phaseSeconds: number } | null;
}
export interface BoardingEscapeStateV2 {
  status: BoardingEscapeStatusV2;
  approach: BoardingApproachV2;
  method: BoardingSabotageV2 | "none";
  /** Normal extraction never invents a reactor countdown. */
  mission: "sabotage" | "return";
  /** The player must reach the actual engine/bridge console and arm it
   * before the explosion countdown can begin. */
  sabotageArmed: boolean;
  armingAt: number;
  armingSeconds: number;
  armingRequiredSeconds: number;
  /** V5: manual emergency disarm, optional for V4 checkpoints and legacy saves. */
  disarmHoldSecondsV5?: number;
  reactorDisarmedV5?: boolean;
  route: readonly BoardingEscapeDeckV2[];
  hazards: readonly BoardingEscapeHazardV2[];
  /** V5.2 optional: absent on older reports; [] means authoritatively no floor hazards. */
  nativeHazardsV5?: readonly BoardingNativeHazardV5[];
  nativeElapsedV5?: number;
  nativeDamageRemainderV5?: number;
  /** V6: only companions physically observed during the outbound HuntCanvas. */
  crewV6?: readonly BoardingCrewActorV6[];
  /** V10: eyewitness captives, individually tracked through the same hull. */
  captivesV10?: readonly BoardingReturnCaptiveV10[];
  /** V7 optional: same real 2D platforms/ladders/hazards as outbound hunt. */
  returnWorldV7?: BoardingReturnWorldV7;
  returnBodyV7?: BoardingReturnBodyV7;
  returnDamageRemainderV7?: number;
  /** A subset of the *actual* living hostiles, reverse-registered onto the
   * same physical deck; no additional enemies are invented on departure. */
  contacts: readonly BoardingHostileContactV3[];
  /** Breaches are only active once the physical reactor console is armed. */
  breaches: readonly BoardingHullPressureV3[];
  sealedBreaches: readonly string[];
  valveSeconds: number;
  oxygenPercent: number;
  pressureDamageRemainder: number;
  cleared: readonly string[];
  distance: number;
  progress: number;
  integrity: number;
  energyPercent: number;
  cloaked: boolean;
  hostileAlerts: number;
  cuttingSeconds: number;
  secondsTotal: number;
  secondsLeft: number;
  /** Closing the target hull's hatch and cycling the hunter ship's airlock
   * are real interactions, not an automatic award for reaching the x marker. */
  hatchSeconds: number;
  hatchRequiredSeconds: number;
  hatchSealed: boolean;
  /** V13 native instance: projected centre of the original insertion hatch.
   * Legacy returns keep their historical route-end contract when absent. */
  hatchAtV13?: number;
  cargoLogV19?: import("./shipBoardingCargoLogV19").BoardingCargoLogV19;
  /** Physical ship separation after cycling the hatch. The explosion timer
   * stays live until the hunter ship is safely clear of the target hull. */
  shipSeparation: number;
  requiredSeparation: number;
  /** Actual own-hull condition from the space battle; the enemy ship's hull
   * is not inferred from this number. 100 is the neutral route-contact case. */
  playerHullPercent: number;
  event: string;
}
export interface BoardingEscapeInputV2 {
  forward?: boolean;
  backward?: boolean;
  sprint?: boolean;
  interact?: boolean;
  /** Hold cloak to slip past alert-activated automated sentries; consumes
   * the real wrist energy available at the hunt exit. */
  cloak?: boolean;
  /** Push through a living hostile contact without collecting an extra trophy.
   * Does not replace the real HuntCanvas melee system. */
  repel?: boolean;
  /** Separate emergency control: hold R / gamepad Y at the armed reactor console. */
  disarm?: boolean;
  /** Radio order, wounded ally pickup, and explicit decision to leave anyone
   * behind. Never generated from a catalog without a live HuntCanvas witness. */
  recallCrew?: boolean;
  carryCrew?: boolean;
  leaveCrew?: boolean;
  /** V10: prisoner release and recovery are deliberate interactions;
   * evacuation/abandonment is never inferred from opening a ship's hangar. */
  releaseCaptive?: boolean;
  carryCaptive?: boolean;
  leaveCaptives?: boolean;
  /** V7 physical traverse on the original platform solver, not sprite-only. */
  jump?: boolean;
  climbUp?: boolean;
  climbDown?: boolean;
}
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
/** Read actual authored hazard dimensions, and include only threats physically
 * reaching the floor lane of this interim 1D retreat. Upper deck hazards remain
 * visual only until a full 2D return is hosted by HuntCanvas. */
export function projectBoardingWorldHazardsV5(
  sources: readonly BoardingWorldHazardSourceV5[], distance: number,
): readonly BoardingNativeHazardV5[] {
  const ids = new Set<string>();
  const projected: BoardingNativeHazardV5[] = [];
  for (const hazard of sources) {
    if (!hazard || !hazard.id || ids.has(hazard.id) ||
        !Number.isFinite(hazard.x) || !Number.isFinite(hazard.y) ||
        !Number.isFinite(hazard.width) || !Number.isFinite(hazard.height) ||
        !Number.isFinite(hazard.damagePerSecond) || hazard.width <= 0 ||
        hazard.height <= 0 || hazard.damagePerSecond < 0 ||
        hazard.x < 0 || hazard.x + hazard.width > distance ||
        hazard.y > 624 || hazard.y + hazard.height < 500) continue;
    ids.add(hazard.id);
    // Hazard cycles are authored by the original world and checked again by
    // save import. Never substitute seeded security doors for a floor hazard.
    const cycle = hazard.cycle && hazard.cycle.periodSeconds > 0 &&
      hazard.cycle.activeSeconds >= 0 && hazard.cycle.activeSeconds <= hazard.cycle.periodSeconds &&
      Number.isFinite(hazard.cycle.phaseSeconds) ? {
      periodSeconds: hazard.cycle.periodSeconds,
      activeSeconds: hazard.cycle.activeSeconds,
      phaseSeconds: hazard.cycle.phaseSeconds,
    } : null;
    projected.push({
      id: hazard.id, kind: hazard.kind,
      from: distance - (hazard.x + hazard.width), to: distance - hazard.x,
      damagePerSecond: clamp(hazard.damagePerSecond, 0, 100),
      cycle,
    });
  }
  return projected.sort((a, b) => a.from - b.from || a.id.localeCompare(b.id));
}


/** Reverse the ACTUAL authored boarding decks. No random fictional shortcut to the airlock. */
export function prepareBoardingEscapeV2(
  decks: readonly ShipBoardingDeckV1[], seed: number,
  method: BoardingSabotageV2, approach: BoardingApproachV2, hostileAlerts = 0,
  vitals?: { health: number; maxHealth: number; energy: number; maxEnergy: number },
  survivors: readonly {
    id: string; kind: "human" | "beast" | "yautja"; archetype: string;
    x: number; health: number; maxHealth: number; damage: number;
    yV9?: number; heightV9?: number;
  }[] = [],
  exitPosition?: { x: number; worldWidth: number },
  playerHullPercent = 100,
  /** When supplied, disable legacy invented guards/doors during the return. */
  realWorldHazardsV5?: readonly BoardingWorldHazardSourceV5[],
  realWorldElapsedV5 = 0,
  boardingCrewWitnessV6?: BoardingCrewWitnessV6,
  returnGeometryV7?: BoardingReturnWorldSourceV7,
  captiveWitnessV10?: BoardingCaptiveWitnessV10,
): BoardingEscapeStateV2 {
  if (!decks.length || !decks.every(deck => Number.isFinite(deck.width) && deck.width > 0)) {
    throw new Error("An escape needs a complete, valid boarding-deck route.");
  }
  let cursor = 0;
  const route: BoardingEscapeDeckV2[] = [...decks].reverse().map(deck => {
    const next = { kind: deck.kind, label: deck.label, from: cursor, to: cursor + deck.width };
    cursor = next.to;
    return next;
  });
  const distance = cursor;
  const real2dV7 = returnGeometryV7 === undefined ? undefined
    : projectBoardingReturnWorldV7(returnGeometryV7, distance);
  if (real2dV7 === null) throw new Error("Physical return geometry does not match the outbound hull.");
  const crewV6 = prepareBoardingCrewV6(boardingCrewWitnessV6, distance, real2dV7?.world);
  if (boardingCrewWitnessV6 && !crewV6) throw new Error("Unreliable crew testimony cannot launch an escape.");
  const captivesV10=prepareBoardingReturnCaptivesV10(captiveWitnessV10,real2dV7?.world);
  if(captiveWitnessV10 && !captivesV10)throw new Error("No authored physical captive found in outbound testimony.");
  const startProgress = exitPosition && Number.isFinite(exitPosition.x) &&
    Number.isFinite(exitPosition.worldWidth) &&
    Math.abs(exitPosition.worldWidth - distance) <= 1 &&
    exitPosition.x >= 0 && exitPosition.x <= distance
    ? clamp(distance - exitPosition.x, 0, distance) : 0;
  const nativeHazardsV5 = realWorldHazardsV5 === undefined
    ? real2dV7 ? [] : undefined
    : projectBoardingWorldHazardsV5(realWorldHazardsV5, distance);
  const hazards: BoardingEscapeHazardV2[] = [];
  // All exits remain traversable. Hazards sit on the existing deck route, not on
  // an arbitrary menu randomizer. Airlocks themselves remain clear.
  for (let index = 1; nativeHazardsV5 === undefined && index < route.length - 1; index += 1) {
    const deck = route[index];
    const hash = (Math.imul((seed | 0) ^ (index * 7117), 2654435761) >>> 0);
    const kind: BoardingHazardKindV2 =
      hostileAlerts > 0 && hash % 5 === 3 ? "sentry" :
      hash % 3 === 0 ? "steam" : hash % 2 === 0 ? "security" : "bulkhead";
    hazards.push({
      id: "deck-" + index,
      at: Math.round((deck.from + deck.to) / 2),
      kind,
      label: kind === "bulkhead" ? "Cloison de confinement" :
        kind === "security" ? "Verrou de sécurité" :
        kind === "sentry" ? "Tourelle de sécurité en alerte" : "Conduite de vapeur rompue",
      holdSeconds: kind === "security" ? (approach === "stealth" ? 1.1 : 2.1) :
        kind === "bulkhead" ? 1.4 : 0,
      damage: kind === "steam" ? 17 : kind === "sentry" ? 22 : 0,
    });
  }
  // Authentic crew reactions are driven by raised HuntCanvas alerts. A silent
  // approach with detected hostile activity receives locked fallback bulkheads;
  // no raised alert removes some security obstacles but never invents rescue NPCs.
  if (approach === "stealth" && hostileAlerts === 0) {
    for (let index = hazards.length - 1; index >= 0; index--) {
      if (hazards[index].kind === "security") hazards.splice(index, 1);
    }
  } else if (hostileAlerts > 0) {
    for (const hazard of hazards) {
      if (hazard.kind === "security") hazard.holdSeconds = Math.min(4, hazard.holdSeconds + Math.min(hostileAlerts, 4) * .35);
    }
  }
  // Sabotage is not just a duration toggle: a critical reactor overload
  // ruptures additional pipes on the engine/bridge path.
  if (method === "overload") {
    const engine = route.find(deck => deck.kind === "engine-room" || deck.kind === "bridge");
    if (engine) hazards.push({
      id: "reactor-seal", at: Math.round((engine.from + engine.to) / 2 + 120),
      kind: "steam", label: "Condensat du réacteur surchargé", holdSeconds: 0, damage: 12,
    });
  }
  hazards.sort((a, b) => a.at - b.at);
  const methodFactor: Record<BoardingSabotageV2, number> = {
    overload: 0.86, charges: 1, delayed: 1.36,
  };
  const secondsTotal = Math.ceil((48 + distance / 360 * 1.6) * methodFactor[method] +
    (approach === "stealth" ? 8 : 0));
  const commandDeck = route.find(deck => deck.kind === "engine-room" || deck.kind === "bridge");
  if (!commandDeck) throw new Error("Sabotage requires an authored engine or bridge deck.");
  const armingAt = Math.round((commandDeck.from + commandDeck.to) / 2);
  const armingRequiredSeconds: Record<BoardingSabotageV2, number> = {
    overload: 2.2, charges: 3.8, delayed: 3.2,
  };
  // Original shipboard scenarios. This does not claim that any film
  // spaceship uses these particular thermal or atmospheric thresholds.
  const breachFrom = armingAt + Math.min(115, Math.max(50, Math.round((commandDeck.to - commandDeck.from) * .17)));
  const breachTo = Math.min(commandDeck.to - 28, breachFrom + 170);
  const breachKind: BoardingHullPressureV3["kind"] = method === "overload" ? "vacuum" :
    method === "charges" ? "fire" : "coolant";
  const breaches: BoardingHullPressureV3[] = breachTo > breachFrom + 25 ? [{
    id: "reactor-" + method,
    from: breachFrom,
    to: breachTo,
    kind: breachKind,
    label: breachKind === "vacuum" ? "Dépressurisation du circuit réacteur" :
      breachKind === "fire" ? "Incendie des charges de démolition" :
        "Fuite du fluide cryogénique de refroidissement",
    damagePerSecond: breachKind === "fire" ? 18 : breachKind === "vacuum" ? 6 : 9,
    oxygenPerSecond: breachKind === "vacuum" ? 48 : breachKind === "coolant" ? 20 : 6,
    sealRequiredSeconds: breachKind === "vacuum" ? 2.7 : 2.0,
  }] : [];
  // A return contact exists ONLY if this exact enemy was alive, active and
  // physically at this position when HuntCanvas concluded the mission.
  // Limit confrontations for legibility and performance; never duplicate IDs.
  const contacts: BoardingHostileContactV3[] = [];
  const observed = new Set<string>();
  for (const enemy of survivors) {
    if (contacts.length >= 8) break;
    if (!enemy || !enemy.id || observed.has(enemy.id) || !Number.isFinite(enemy.x) ||
        !Number.isFinite(enemy.health) || !Number.isFinite(enemy.maxHealth) ||
        !Number.isFinite(enemy.damage) || enemy.maxHealth <= 0 ||
        enemy.health <= 0 || !["human", "beast", "yautja"].includes(enemy.kind)) continue;
    const at = distance - enemy.x;
    if (at <= Math.max(route[0].to + 85, startProgress + 24) ||
        at >= route[route.length - 1].from - 85) continue;
    observed.add(enemy.id);
    contacts.push({ id: enemy.id, kind: enemy.kind, archetype: enemy.archetype,
      at, healthRatio: clamp(enemy.health / enemy.maxHealth, .01, 1),
      ...(Number.isFinite(enemy.yV9) && Number.isFinite(enemy.heightV9) &&
          Number(enemy.heightV9)>0 ? {
        yV9:Number(enemy.yV9),heightV9:Number(enemy.heightV9),
      } : {}),
      damage: clamp(enemy.damage, 0, 1000), status: "active",
      encounterSeconds: 0, retaliationSeconds: 0 });
  }
  contacts.sort((a, b) => a.at - b.at);
  const integrity = vitals && Number.isFinite(vitals.health) && vitals.maxHealth > 0
    ? clamp(Math.round(vitals.health / vitals.maxHealth * 100), 0, 100) : 100;
  const energyPercent = vitals && Number.isFinite(vitals.energy) && vitals.maxEnergy > 0
    ? clamp(Math.round(vitals.energy / vitals.maxEnergy * 100), 0, 100) : 100;
  return {
    status: "running", approach, method, mission: "sabotage", route, hazards, contacts,
    ...(nativeHazardsV5 === undefined ? {} : {
      nativeHazardsV5,
      nativeElapsedV5: Number.isFinite(realWorldElapsedV5) ?
        clamp(realWorldElapsedV5, 0, 100_000) : 0,
      nativeDamageRemainderV5: 0,
    }),
    ...(crewV6 === undefined ? {} : { crewV6 }),
    ...(captivesV10 === undefined ? {} : { captivesV10 }),
    ...(real2dV7 === undefined ? {} : {
      returnWorldV7: real2dV7.world,
      returnBodyV7: real2dV7.body,
      returnDamageRemainderV7: 0,
    }),
    breaches, sealedBreaches: [], valveSeconds: 0, oxygenPercent: 100,
    pressureDamageRemainder: 0,
    cleared: hazards.filter(hazard => hazard.at <= startProgress).map(hazard => hazard.id),
    sabotageArmed: false, armingAt, armingSeconds: 0,
    disarmHoldSecondsV5: 0, reactorDisarmedV5: false,
    armingRequiredSeconds: armingRequiredSeconds[method],
    distance, progress: startProgress, integrity, energyPercent, cloaked: false,
    hostileAlerts: Math.max(0, Math.min(10000, Math.floor(hostileAlerts) || 0)), cuttingSeconds: 0,
    secondsTotal, secondsLeft: secondsTotal,
    hatchSeconds: 0, hatchRequiredSeconds: 1.65, hatchSealed: false,
    shipSeparation: 0, requiredSeparation: Math.round(320 + distance * .045),
    playerHullPercent: Number.isFinite(playerHullPercent)
      ? clamp(Math.round(playerHullPercent), 0, 100) : 100,
    event: "Rejoins la console indiquée pour armer le sabotage. Le compte à rebours n'a pas commencé.",
  };
}

/** A voluntary departure still requires traversing the same decks and docking.
 * A frontal breach can leave security doors shut, whereas a silent exit leaves
 * the route unlocked. No phantom explosion timer or reactor hazards are added. */
export function prepareBoardingReturnV2(
  decks: readonly ShipBoardingDeckV1[], seed: number, approach: BoardingApproachV2, hostileAlerts = 0,
  vitals?: { health: number; maxHealth: number; energy: number; maxEnergy: number },
  survivors: readonly {
    id: string; kind: "human" | "beast" | "yautja"; archetype: string;
    x: number; health: number; maxHealth: number; damage: number;
    yV9?: number; heightV9?: number;
  }[] = [],
  exitPosition?: { x: number; worldWidth: number },
  playerHullPercent = 100,
  /** When supplied, disable legacy invented guards/doors during the return. */
  realWorldHazardsV5?: readonly BoardingWorldHazardSourceV5[],
  realWorldElapsedV5 = 0,
  boardingCrewWitnessV6?: BoardingCrewWitnessV6,
  returnGeometryV7?: BoardingReturnWorldSourceV7,
  captiveWitnessV10?: BoardingCaptiveWitnessV10,
): BoardingEscapeStateV2 {
  const planned = prepareBoardingEscapeV2(decks, seed, "delayed", approach, hostileAlerts, vitals,
    survivors, exitPosition, playerHullPercent, realWorldHazardsV5, realWorldElapsedV5,
    boardingCrewWitnessV6, returnGeometryV7, captiveWitnessV10);
  const returnHazards = (approach === "assault" || hostileAlerts > 0)
    ? planned.hazards.filter(hazard =>
      hazard.kind === "security" || hazard.kind === "bulkhead" || hazard.kind === "sentry") : [];
  return {
    ...planned, mission: "return", method: "none", secondsTotal: 0, secondsLeft: 0,
    sabotageArmed: false, armingAt: 0, armingSeconds: 0, armingRequiredSeconds: 0,
    breaches: [], sealedBreaches: [], valveSeconds: 0,
    pressureDamageRemainder: 0, oxygenPercent: 100,
    // Never carry "cleared" ids belonging to sabotage-only or removed hazards.
    // They used to violate checkpoint monotonicity on a mid-hull withdrawal.
    hazards: returnHazards,
    cleared: planned.cleared.filter(id => returnHazards.some(hazard => hazard.id === id)),
    event: "La chasse est accomplie. Retraverse les ponts et rejoins le sas d'amarrage.",
  };
}

export function nextBoardingEscapeHazardV2(state: BoardingEscapeStateV2): BoardingEscapeHazardV2 | null {
  return state.hazards.find(hazard => !state.cleared.includes(hazard.id)) ?? null;
}

/**
 * Advance simulation by a bounded real-time step. Called at ~10 Hz by UI.
 * No React, date, hidden browser timers, or non-seeded randomness here.
 */
export function stepBoardingEscapeV2(
  state: BoardingEscapeStateV2, input: BoardingEscapeInputV2, rawDt: number,
): BoardingEscapeStateV2 {
  if (state.status !== "running" || !Number.isFinite(rawDt) || rawDt <= 0) return state;
  const dt = Math.min(rawDt, 0.15);
  if (state.hatchSealed) {
    // Movement no longer occurs inside the hostile hull. The pilot has boarded
    // their own ship, disconnected the grapple and must initiate escape thrust.
    // Time is still consumed: a ship that remains alongside the reactor dies.
    const secondsLeft = state.mission === "sabotage" && state.sabotageArmed ?
      Math.max(0, state.secondsLeft - dt) : 0;
    if (state.mission === "sabotage" && secondsLeft <= 0) {
      return { ...state, secondsLeft: 0, status: "lost",
        event: "Le bâtiment explose avant que ton navire ne sorte du rayon de débris." };
    }
    const shipSeparation = Math.min(state.requiredSeparation,
      state.shipSeparation + (input.forward ? (input.sprint ? 345 : 240) *
        (0.55 + 0.45 * state.playerHullPercent / 100) * dt : 0));
    const safelyClear = shipSeparation >= state.requiredSeparation;
    return {
      ...state, secondsLeft, shipSeparation, status: safelyClear ? "docked" : "running",
      event: safelyClear ? "Le navire franchit la distance de sécurité. Poussée stabilisée, route ouverte." :
        "Amarres larguées. Maintiens D / → pour éloigner le navire de la coque hostile.",
    };
  }
  let secondsLeft = state.mission === "sabotage" && state.sabotageArmed ?
    Math.max(0, state.secondsLeft - dt) : state.mission === "sabotage" ? state.secondsLeft : 0;
  if (state.mission === "sabotage" && state.sabotageArmed && secondsLeft === 0) return { ...state, status: "lost", secondsLeft: 0,
    event: "La coque cède avant l'extraction. Liaison avec le navire perdue." };
  const direction = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  const carryingCaptive = state.captivesV10?.some(actor => actor.status === "carried") ?? false;
  const carryingAlly = carryingCaptive ||
    (state.crewV6?.some(member => member.status === "carried") ?? false);
  const speed = carryingAlly ? (input.sprint ? 155 : 125) : input.sprint ? 365 : 235;
  let progress = clamp(state.progress + direction * speed * dt, 0, state.distance);
  let integrity = state.integrity;
  const energyPercent = clamp(state.energyPercent + (input.cloak ? -dt * 22 : dt * 7), 0, 100);
  const cloaked = !!input.cloak && energyPercent > 0;
  let cuttingSeconds = 0;
  let event = state.event;
  let contacts = state.contacts;
  const cleared = [...state.cleared];
  for (const hazard of state.hazards) {
    if (cleared.includes(hazard.id)) continue;
    // The overload's own pipe rupture does not exist until the reactor is armed.
    if (hazard.id === "reactor-seal" && !state.sabotageArmed && !state.reactorDisarmedV5) continue;
    if (hazard.kind === "steam" || hazard.kind === "sentry") {
      if (state.progress < hazard.at && progress >= hazard.at) {
        if (hazard.kind === "steam" || !cloaked) {
          integrity = Math.max(0, integrity - hazard.damage);
          event = hazard.kind === "steam" ? "Vapeur brûlante : protection endommagée." :
            "Une tourelle de bord détecte le chasseur : protection touchée.";
        } else {
          event = "Camouflage maintenu : tourelle évitée sans déclencher le tir.";
        }
        cleared.push(hazard.id);
      }
      continue;
    }
    const threshold = hazard.at - 22;
    if (progress >= threshold && state.progress <= hazard.at + 22) {
      progress = Math.min(progress, threshold);
      if (input.interact && Math.abs(progress - threshold) <= 48) {
        cuttingSeconds = state.cuttingSeconds + dt;
        if (cuttingSeconds >= hazard.holdSeconds) {
          cuttingSeconds = 0;
          cleared.push(hazard.id);
          event = hazard.kind === "security" ? "Verrou neutralisé. La coursive s'ouvre." : "Cloison forcée. Passage dégagé.";
        }
      }
      break;
    }
  }
  // Evaluate this frame's physically projected body for the vertical contact
  // gate. A survivor standing on an upper catwalk cannot block an empty lower
  // corridor merely because its X matches the hunter's position.
  const bodyForContactV9=state.returnWorldV7 && state.returnBodyV7
    ? stepBoardingReturnMotionV7(state.returnBodyV7,state.returnWorldV7,{
      desiredProgress:progress,dt,jump:!!input.jump,
      climbUp:!!input.climbUp,climbDown:!!input.climbDown,
    }).body : null;
  // Contacts are the surviving agents observed at the end of the outward hunt.
  // Human sentries can be evaded with cloaking; beasts and Yautja sense more
  // than the visible spectrum. A held push repels them but awards no second kill.
  for (const [index, hostile] of state.contacts.entries()) {
    if (hostile.status !== "active") continue;
    const threshold = hostile.at - 24;
    // A contact may only be evaded/engaged after the native platform
    // collider actually reaches its X. A blocked wall must not grant an
    // off-screen "evaded" receipt based on requested movement alone.
    const realReachV9=bodyForContactV9
      ? bodyForContactV9.x+bodyForContactV9.width/2 : progress;
    if (realReachV9 < threshold || state.progress > hostile.at + 24) continue;
    if (hostile.yV9 !== undefined && hostile.heightV9 !== undefined &&
        bodyForContactV9 && state.returnBodyV7) {
      const intersectsHeight=(body: BoardingReturnBodyV7) =>
        Math.abs(body.y+body.height/2-hostile.yV9!) <=
          (body.height+hostile.heightV9!)/2+18;
      if (!intersectsHeight(state.returnBodyV7) &&
          !intersectsHeight(bodyForContactV9)) {
        contacts=contacts.map((enemy,n)=>n===index
          ? {...enemy,status:"evaded" as const}:enemy);
        event="Survivant contourné sur un autre pont. Aucun affrontement ni trophée inventé.";
        continue;
      }
    }
    const canEvade = cloaked && hostile.kind === "human";
    if (canEvade && progress >= threshold) {
      contacts = contacts.map((contact, n) => n === index ? { ...contact, status: "evaded" as const } : contact);
      event = "Camouflage : hostile survivant contourné sans nouvel affrontement.";
      continue;
    }
    progress = Math.min(progress, threshold);
    if (state.progress >= threshold - 45) {
      const encounterSeconds = input.repel ? hostile.encounterSeconds + dt : 0;
      const retaliationSeconds = hostile.retaliationSeconds + dt;
      const required = .65 + hostile.healthRatio * 1.15;
      if (encounterSeconds >= required) {
        contacts = contacts.map((contact, n) => n === index ?
          { ...contact, status: "repelled" as const, encounterSeconds: required, retaliationSeconds: 0 } : contact);
        event = "Adversaire repoussé dans la coursive. Aucun trophée supplémentaire.";
      } else {
        const retaliation = retaliationSeconds >= 1.8 ? 0 : retaliationSeconds;
        if (retaliation === 0) {
          integrity = Math.max(0, integrity - Math.max(3, Math.min(20, Math.round(hostile.damage * .25))));
          event = "L'adversaire encore vivant riposte et bloque la fuite.";
        }
        contacts = contacts.map((contact, n) => n === index ?
          { ...contact, encounterSeconds, retaliationSeconds: retaliation } : contact);
      }
    }
    break;
  }
  // V7 uses the exact original swept 2D collision solver after the return's
  // live doors/hostile contact interlocks. Physical walls, platforms and
  // climbable shafts cannot be crossed by advancing a progress counter.
  // Console stops constrain the intended motion BEFORE the real body moves.
  // Clamping progress afterwards leaves X beyond the panel and invalidates
  // otherwise honest physical checkpoints while the player holds interact.
  // A handoff can already be on the far side of the panel. Stop a crossing,
  // never drag that body back across the ship to an earlier progress value.
  const stopAtPanel = (wanted: number, panel: number) =>
    state.progress <= panel && wanted >= panel ||
    state.progress > panel && wanted <= panel ||
    input.interact && Math.abs(state.progress - panel) < .001 ? panel : wanted;
  if (state.mission === "sabotage" && !state.sabotageArmed)
    progress = stopAtPanel(progress, state.armingAt - 24);
  if (input.interact && (state.sabotageArmed || state.reactorDisarmedV5)) {
    for (const breach of state.breaches) {
      if (state.sealedBreaches.includes(breach.id)) continue;
      const threshold = breach.from - 24;
      const intended = stopAtPanel(progress, threshold);
      if (intended === progress) continue;
      const panelBody = state.returnWorldV7 && state.returnBodyV7
        ? stepBoardingReturnMotionV7(state.returnBodyV7, state.returnWorldV7, {
          desiredProgress: intended, dt, jump: !!input.jump,
          climbUp: !!input.climbUp, climbDown: !!input.climbDown,
        }).body : null;
      const atFloor = !state.returnWorldV7 || !!panelBody && panelBody.grounded &&
        Math.abs(panelBody.y + panelBody.height - state.returnWorldV7.floorY) <= 3;
      if (atFloor) progress = intended;
    }
  }
  let returnBodyV7 = state.returnBodyV7;
  let returnTraceV13: import("./platformCollision").PlatformMotionTraceV13 | undefined;
  if (state.returnWorldV7 && returnBodyV7) {
    const physical = stepBoardingReturnMotionV7(returnBodyV7, state.returnWorldV7, {
      desiredProgress: progress, dt, jump: !!input.jump,
      climbUp: !!input.climbUp, climbDown: !!input.climbDown,
    });
    progress = physical.progress;
    returnBodyV7 = physical.body;
    returnTraceV13 = physical.trace;
    if (physical.hitWall && Math.abs(progress - state.progress) < 1)
      event = "Obstacle du vrai pont : saute ou emprunte l'échelle de l'aller.";
  }
  const atFloorConsoleV7 = !state.returnWorldV7 || !!returnBodyV7 &&
    returnBodyV7.grounded &&
    Math.abs(returnBodyV7.y + returnBodyV7.height -
      state.returnWorldV7.floorY) <= 3;
  let sabotageArmed = state.sabotageArmed;
  let armingSeconds = state.armingSeconds;
  // An armed charge is not cancellable from a menu. Returning in person to
  // its original console and holding a DIFFERENT control for 5.5 seconds is
  // the only way to save this hull; the live countdown still runs.
  let disarmHoldSecondsV5 = state.disarmHoldSecondsV5 ?? 0;
  let disarmedThisFrame = false;
  if (state.mission === "sabotage" && sabotageArmed) {
    const atConsole = atFloorConsoleV7 &&
      Math.abs(state.progress - (state.armingAt - 24)) <= 34 &&
      Math.abs(progress - state.progress) < 0.01;
    disarmHoldSecondsV5 = input.disarm && atConsole
      ? Math.min(BOARDING_REACTOR_DISARM_SECONDS_V5, disarmHoldSecondsV5 + dt) : 0;
    if (disarmHoldSecondsV5 >= BOARDING_REACTOR_DISARM_SECONDS_V5) {
      disarmedThisFrame = true;
      sabotageArmed = false;
      armingSeconds = 0;
      secondsLeft = 0;
      // Finish the physical frame as usual: shutdown must not skip the
      // hazard clock, falling casualties, damage or passenger movement.
      event = "Destruction désamorcée sur place. Attention : les brèches restent ouvertes. Rejoins le sas ou isole les fuites.";
    }
  }
  if (state.mission === "sabotage" && !sabotageArmed && !disarmedThisFrame) {
    const target = state.armingAt - 24;
    const atConsole = atFloorConsoleV7 && Math.abs(progress - target) <= 34 &&
      Math.abs(progress - state.progress) < .01;
    armingSeconds = input.interact && atConsole
      ? Math.min(state.armingRequiredSeconds, armingSeconds + dt) : 0;
    if (armingSeconds >= state.armingRequiredSeconds) {
      sabotageArmed = true;
      disarmHoldSecondsV5 = 0;
      event = "Sabotage armé aux machines : confinement rompu. Rejoins ton vaisseau avant la détonation !";
    }
  }
  let sealedBreaches = state.sealedBreaches;
  let valveSeconds = 0;
  let pressureDamageRemainder = state.pressureDamageRemainder;
  let oxygenPercent = state.oxygenPercent;
  const reactorDisarmed = state.reactorDisarmedV5 === true || disarmedThisFrame;
  const disarmSnapshotV5 = disarmedThisFrame ? {
    mission: "return" as const, method: "none" as const,
    armingAt: 0, armingRequiredSeconds: 0, secondsTotal: 0,
    reactorDisarmedV5: true as const,
  } : {};
  if ((state.mission === "sabotage" && sabotageArmed) || reactorDisarmed) {
    for (const breach of state.breaches) {
      if (sealedBreaches.includes(breach.id)) continue;
      const threshold = breach.from - 24;
      // The control panel may be activated on purpose; avoiding it instead
      // remains possible, so a burnt corridor can never become an arbitrary
      // hard-locked gate if there is not enough time on the clock.
      if (input.interact && atFloorConsoleV7 &&
          Math.abs(progress - threshold) <= 34 && Math.abs(progress - state.progress) < .01) {
        valveSeconds = Math.min(breach.sealRequiredSeconds, state.valveSeconds + dt);
        if (valveSeconds >= breach.sealRequiredSeconds) {
          sealedBreaches = [...sealedBreaches, breach.id];
          event = "Vanne de sécurité verrouillée : le compartiment est isolé.";
          valveSeconds = 0;
        }
      }
      if (!sealedBreaches.includes(breach.id)) {
        const movement = Math.abs(progress - state.progress);
        const crossed = Math.max(0,
          Math.min(Math.max(progress, state.progress), breach.to) -
          Math.max(Math.min(progress, state.progress), breach.from));
        const exposure = movement > 0
          ? dt * crossed / movement
          : progress >= breach.from && progress <= breach.to ? dt : 0;
        if (exposure > 0) {
          oxygenPercent = Math.max(0, oxygenPercent - breach.oxygenPerSecond * exposure);
          pressureDamageRemainder += exposure * (breach.damagePerSecond +
            (oxygenPercent <= 0 ? 20 : 0));
          const inflicted = Math.floor(pressureDamageRemainder);
          pressureDamageRemainder -= inflicted;
          integrity = Math.max(0, integrity - inflicted);
          event = breach.kind === "vacuum" ? "Compartiment dépressurisé : réserve atmosphérique en baisse." :
            breach.kind === "fire" ? "Incendie de machines : protection thermique sous contrainte." :
              "Vapeur cryogénique : étanchéité de combinaison sous contrainte.";
        }
      }
    }
  }
  if (oxygenPercent < 100 && !state.breaches.some(b => !sealedBreaches.includes(b.id) &&
      progress >= b.from && progress <= b.to)) {
    oxygenPercent = Math.min(100, oxygenPercent + dt * 3);
  }
  // V5.2: damage over time from hazards physically authored in the same
  // HuntCanvas hull. A hidden tab has no dt; timers use the actual mission's
  // phase, not a random replacement trap on the way back.
  let nativeDamageRemainderV5 = state.nativeDamageRemainderV5 ?? 0;
  let nativeElapsedV5 = state.nativeElapsedV5 ?? 0;
  if (state.nativeHazardsV5 !== undefined) {
    // When the full 2D source is present, its height-aware rectangles take
    // over: floor-only projections must not damage the hunter twice.
    for (const native of state.returnWorldV7 ? [] : state.nativeHazardsV5) {
      const cycle = native.cycle;
      const active = !cycle || cycle.activeSeconds > 0 &&
        ((nativeElapsedV5 + dt * .5 + cycle.phaseSeconds) % cycle.periodSeconds +
          cycle.periodSeconds) % cycle.periodSeconds < cycle.activeSeconds;
      if (!active) continue;
      const movement = Math.abs(progress - state.progress);
      const traversed = Math.max(0,
        Math.min(Math.max(state.progress, progress), native.to) -
        Math.max(Math.min(state.progress, progress), native.from));
      const exposure = movement > 0 ? dt * traversed / movement :
        progress >= native.from && progress <= native.to ? dt : 0;
      if (exposure > 0) {
        nativeDamageRemainderV5 += exposure * native.damagePerSecond;
        event = "Danger du pont réel : " + native.kind + " (relevé lors de l'abordage).";
      }
    }
    const damage = Math.floor(nativeDamageRemainderV5);
    nativeDamageRemainderV5 -= damage;
    integrity = Math.max(0, integrity - damage);
    nativeElapsedV5 = Math.min(100_000, nativeElapsedV5 + dt);
  }
  const nativeSnapshot = state.nativeHazardsV5 === undefined ? {} :
    { nativeElapsedV5, nativeDamageRemainderV5 };
  let returnDamageRemainderV7 = state.returnDamageRemainderV7 ?? 0;
  if (state.returnWorldV7 && state.returnBodyV7 && returnBodyV7) {
    const received = boardingReturnHazardDamageV7(
      state.returnWorldV7, state.returnBodyV7, returnBodyV7,
      (state.nativeElapsedV5 ?? 0), dt, returnDamageRemainderV7,
      returnTraceV13,
    );
    returnDamageRemainderV7 = received.residual;
    integrity = Math.max(0, integrity - received.damage);
    if (received.damage > 0) event = "Danger du pont original : combinaison touchée par une installation réelle.";
  }
  const physicalSnapshotV7 = state.returnWorldV7 && returnBodyV7
    ? { returnBodyV7, returnDamageRemainderV7 } : {};
  // A companion must walk across the same resolved doors, contacts and
  // recorded environmental hazards. Downed crew cannot teleport to the hatch.
  const crewV6 = state.crewV6 === undefined ? undefined : stepBoardingCrewV6(state.crewV6, {
    progress, distance: state.distance, dt,
    atHatch: progress >= state.distance && atFloorConsoleV7,
    interact: !!input.interact, recall: !!input.recallCrew,
    carry: !!input.carryCrew && !carryingCaptive, leave: !!input.leaveCrew,
    sabotageArmed, reactorDisarmed,
    hazards: state.hazards, cleared, contacts, breaches: state.breaches,
    sealedBreaches, nativeHazards: state.nativeHazardsV5,
    nativeElapsed: state.nativeElapsedV5 ?? 0,
    physicalWorldV8: state.returnWorldV7,
    physicalHunterV8: returnBodyV7,
  });
  const crewSnapshot = crewV6 === undefined ? {} : { crewV6 };
  // Both controls share the hunter's physical carrying capacity. Resolve the
  // squad first so simultaneous requests cannot attach two injured bodies.
  const carryingCrew = crewV6?.some(member => member.status === "carried") ?? false;
  const captivesV10=state.captivesV10 && state.returnWorldV7 && returnBodyV7
    ? stepBoardingReturnCaptivesV10(state.captivesV10,{
      dt,progress,distance:state.distance,elapsed:state.nativeElapsedV5 ?? 0,
      player:returnBodyV7,world:state.returnWorldV7,
      release:!!input.releaseCaptive,carry:!!input.carryCaptive && !carryingCrew,
      interact:!!input.interact,
      atHatch:progress>=state.distance && atFloorConsoleV7,
      leave:!!input.leaveCaptives,armed:sabotageArmed,
      reactorDisarmed,
      contacts,breaches:state.breaches,sealedBreaches,
    }) : state.captivesV10;
  const captiveSnapshotV10=captivesV10===undefined?{}:{captivesV10};
  if (input.carryCrew && carryingCaptive || input.carryCaptive && carryingCrew)
    event = "Tu portes déjà un blessé. Ramène-le au sas avant d'en prendre un autre.";
  if (integrity <= 0) return { ...state, ...disarmSnapshotV5, ...nativeSnapshot, ...crewSnapshot, ...captiveSnapshotV10, ...physicalSnapshotV7,
    secondsLeft, integrity: 0, progress, cleared, energyPercent, cloaked, contacts,
    sealedBreaches, valveSeconds, oxygenPercent, pressureDamageRemainder,
    sabotageArmed, armingSeconds, disarmHoldSecondsV5,
    status: "lost", cuttingSeconds: 0, event: "La protection cède dans les coursives." };
  if (progress >= state.distance) {
    // At the return lock the player must consciously secure the hatch. During
    // sabotage the countdown remains live until the hatch is sealed: arriving
    // with 0.2 s remaining is NOT an automatic escape.
    const crewAccountedFor = !crewV6 || crewV6.every(member =>
      member.status === "embarked" || member.status === "left-behind");
    const captivesAccountedFor = !captivesV10 || captivesV10.every(a=>
      a.status==="embarked"||a.status==="left-behind"||a.status==="dead");
    // Interlock only when the hunter's REAL body stands at the floor-level
    // docking hatch. Standing on an upper catwalk is not the airlock.
    const hatchFootingV7 = atFloorConsoleV7;
    const reactorReady = state.mission !== "sabotage" || sabotageArmed || disarmedThisFrame;
    const hatchSeconds = input.interact && crewAccountedFor &&
      captivesAccountedFor && hatchFootingV7 && reactorReady
      ? Math.min(state.hatchRequiredSeconds, state.hatchSeconds + dt) : 0;
    const hatchSealed = hatchSeconds >= state.hatchRequiredSeconds;
    return { ...state, ...disarmSnapshotV5, ...nativeSnapshot, ...crewSnapshot, ...captiveSnapshotV10, ...physicalSnapshotV7,
      secondsLeft, integrity, progress: state.distance,
      cleared, energyPercent, cloaked, contacts, sabotageArmed, armingSeconds, disarmHoldSecondsV5,
      sealedBreaches, valveSeconds, oxygenPercent, pressureDamageRemainder,
      cuttingSeconds: 0, hatchSeconds, hatchSealed,
      status: "running",
      event: !reactorReady ? "Sabotage non armé : rejoins la console des machines ou renonce à la destruction avant de partir." :
        !crewAccountedFor ? "Escouade incomplète au sas : rassemble les chasseurs, porte le blessé ou confirme explicitement un abandon." :
        !captivesAccountedFor ? "Captif encore à bord : escorte-le au sas, porte-le ou assume explicitement son abandon." :
        !hatchFootingV7 ? "Le sas est au niveau inférieur : descends de la passerelle sur le vrai plan 2D." :
        hatchSealed ? sabotageArmed
          ? "Sas pressurisé et verrouillé. Amarres larguées : propulse-toi hors du périmètre d'explosion."
          : "Sas pressurisé et verrouillé. Amarres larguées : éloigne ton navire de la coque jusqu'à la distance de sécurité." :
          "Sas de retour atteint. Maintiens E / A pour fermer la trappe et sécuriser l'embarquement." };
  }
  return { ...state, ...disarmSnapshotV5, ...nativeSnapshot, ...crewSnapshot, ...captiveSnapshotV10, ...physicalSnapshotV7,
    secondsLeft, integrity, progress, cuttingSeconds, cleared, energyPercent, cloaked,
    contacts, sabotageArmed, armingSeconds, disarmHoldSecondsV5, sealedBreaches, valveSeconds,
    oxygenPercent, pressureDamageRemainder, event };
}

/** The decision to sabotage can be cancelled ONLY before the actual console
 * triggers the reactor. Preserve the player's x, health, energy, recovered
 * door state and living contacts. Do not silently mint a capture or rewind. */
export function cancelBoardingSabotageV3(state: BoardingEscapeStateV2): BoardingEscapeStateV2 {
  if (state.mission !== "sabotage" || state.sabotageArmed || state.status !== "running") {
    throw new Error("An armed or completed sabotage cannot be undone without an actual disarm sequence.");
  }
  return {
    ...state, mission: "return", method: "none", sabotageArmed: false,
    armingAt: 0, armingSeconds: 0, armingRequiredSeconds: 0,
    secondsTotal: 0, secondsLeft: 0, breaches: [], sealedBreaches: [],
    valveSeconds: 0, pressureDamageRemainder: 0,
    hazards: state.hazards.filter(h => h.id !== "reactor-seal"),
    cleared: state.cleared.filter(id => id !== "reactor-seal"),
    event: "Sabotage annulé avant armement. La coque restera intacte. Retourne au sas.",
  };
}

/** A return is confirmed only at the physical final airlock on the authored
 * reversed route. A status flag alone must not mint a ship or an escape. */
export function boardingEscapeDockedV2(state: BoardingEscapeStateV2): boolean {
  const end = state.route.at(-1);
  const atHatch = state.hatchAtV13 === undefined ? state.progress >= state.distance :
    Number.isFinite(state.hatchAtV13) && state.hatchAtV13 >= 0 && state.hatchAtV13 <= state.distance &&
    Math.abs(state.progress - state.hatchAtV13) <= 95 &&
    !!state.returnWorldV7 && !!state.returnBodyV7 && state.returnBodyV7.grounded &&
    !state.returnBodyV7.climbing && Math.abs(state.returnBodyV7.y + state.returnBodyV7.height - state.returnWorldV7.floorY) <= 3;
  return state.status === "docked" && Number.isFinite(state.distance) && state.distance > 0 &&
    Number.isFinite(state.progress) && atHatch &&
    Number.isFinite(state.integrity) && state.integrity > 0 &&
    Number.isFinite(state.secondsLeft) && state.secondsLeft >= 0 &&
    state.route[0]?.from === 0 && end?.to === state.distance &&
    state.hazards.every(hazard => state.cleared.includes(hazard.id)) &&
    (state.hatchAtV13 !== undefined || state.contacts.every(hostile => hostile.status !== "active")) &&
    (!state.crewV6 || state.crewV6.every(member =>
      member.status === "embarked" || member.status === "left-behind")) &&
    (!state.captivesV10 || state.captivesV10.every(a=>
      a.status==="embarked"||a.status==="left-behind"||a.status==="dead")) &&
    state.hatchSealed === true &&
    state.hatchSeconds >= state.hatchRequiredSeconds &&
    state.hatchRequiredSeconds >= 1 &&
    Number.isFinite(state.requiredSeparation) && state.requiredSeparation >= 250 &&
    Number.isFinite(state.shipSeparation) &&
    state.shipSeparation >= state.requiredSeparation &&
    (state.mission !== "sabotage" || state.sabotageArmed);
}

/**
 * The old success result 'captured' is kept for unmodified V1 callers.
 * V2 intentionally distinguishes a captured prize, an intact ship left behind,
 * and a hull actually destroyed. Honour comes only from the existing code rules.
 */
function resolvedCrewV6(base: ShipBoardingResultV1, escape: BoardingEscapeStateV2, safe: boolean):
  Pick<ShipBoardingResultV1, "boardingCrewOutcomeV6"> {
  if (!base.boardingCrewWitnessV6) {
    if (escape.crewV6?.length) throw new Error("Unobserved companions cannot be awarded at departure.");
    return {};
  }
  if (!escape.crewV6) throw new Error("The boarding crew must be physically accounted for.");
  const receipt = boardingCrewOutcomeV6(base.boardingCrewWitnessV6, escape.crewV6, safe);
  if (!receipt) throw new Error("Invalid companion extraction roster.");
  return { boardingCrewOutcomeV6: receipt };
}

/** A real prisoner can only be claimed saved after actual authenticated
 * presence in the outward hunt and an alive physical embarkation at the hatch.
 * Neither a captured ship's name nor a cutscene awards a rescue. */
function resolvedCaptivesV10(base:ShipBoardingResultV1,escape:BoardingEscapeStateV2,safe:boolean):
  Pick<ShipBoardingResultV1,"boardingCaptivesOutcomeV10" | "cargoReturnV19"> {
  if(!base.boardingCaptivesWitnessV10){
    if(escape.captivesV10?.length)throw new Error("Unobserved captive cannot be rescued.");
    return {};
  }
  if(!escape.captivesV10)throw new Error("A witnessed prisoner must remain accountable.");
  const receipt=boardingCaptivesOutcomeV10(
    base.boardingCaptivesWitnessV10,escape.captivesV10,safe);
  if(!receipt)throw new Error("Unverifiable captive extraction report.");
  if (safe && escape.cargoLogV19) {
    if (escape.nativeElapsedV5 === undefined || !boardingEscapeDockedV2(escape))
      throw new Error("Missing native cargo departure.");
    return { boardingCaptivesOutcomeV10: receipt, cargoReturnV19: {
      copiedAt: escape.cargoLogV19.copiedAt, separation: escape.shipSeparation, elapsed: escape.nativeElapsedV5,
      captiveHealth: escape.captivesV10.find(actor => actor.status === "embarked")?.health ?? null,
    } };
  }
  return {boardingCaptivesOutcomeV10:receipt};
}

/** A real failed physical return loses any squad not confirmed on a safe ship. */
export function resolveBoardingLostV6(base: ShipBoardingResultV1, approach: BoardingApproachV2,
  escape: BoardingEscapeStateV2): ShipBoardingResultV1 {
  if (escape.status !== "lost") throw new Error("Cannot call an unfinished return a loss.");
  return { ...base, outcome: "lost", approach, shipFate: "undetermined",
    returnedToAirlock: false, ...resolvedCrewV6(base, escape, false),
    ...resolvedCaptivesV10(base,escape,false) };
}

export function resolveBoardingDepartureV2(
  base: ShipBoardingResultV1, departure: BoardingDepartureV2,
  approach: BoardingApproachV2, escape?: BoardingEscapeStateV2,
): ShipBoardingResultV1 {
  if (base.outcome !== "captured") return { ...base, approach };
  if (departure === "claim" || departure === "leave") {
    if (!escape || escape.mission !== "return" || !boardingEscapeDockedV2(escape)) {
      throw new Error("A normal departure requires a completed return to the original airlock.");
    }
    const contacts = escape.contacts.length ? { returnContactsV3: {
      evaded: escape.contacts.filter(c => c.status === "evaded").length,
      repelled: escape.contacts.filter(c => c.status === "repelled").length,
    } } : {};
    if (departure === "claim") {
      if (escape.reactorDisarmedV5) throw new Error("A disarmed reactor cannot retroactively mint a captured prize.");
      return { ...base, approach, shipFate: "prize", returnedToAirlock: true,
        ...resolvedCrewV6(base, escape, true), ...resolvedCaptivesV10(base,escape,true), ...contacts };
    }
    return { ...base, outcome: "extracted", approach, shipFate: "spared", returnedToAirlock: true,
      ...(escape.reactorDisarmedV5 ? { reactorDisarmedV5: true } : {}),
      ...resolvedCrewV6(base, escape, true), ...resolvedCaptivesV10(base,escape,true), ...contacts };
  }
  if (!escape || escape.mission !== "sabotage" || escape.method === "none" || escape.status === "running" ||
    (escape.status === "docked" && !boardingEscapeDockedV2(escape))) {
    throw new Error("Cannot settle an unfinished reactor escape.");
  }
  const returnedToAirlock = boardingEscapeDockedV2(escape);
  return {
    ...base, outcome: returnedToAirlock ? "destroyed" : "lost",
    approach,
    shipFate: returnedToAirlock || escape.secondsLeft <= 0 ? "destroyed" : "undetermined",
    sabotageMethod: escape.method,
    escapeSeconds: Math.round(escape.secondsTotal - escape.secondsLeft),
    // The persistent travel receipt stores a whole percentage; native combat
    // keeps fractional health until this final boundary. A living return must
    // remain distinguishable from a loss even below half a percent.
    escapeIntegrity: Math.max(returnedToAirlock ? 1 : 0, Math.min(100, Math.round(escape.integrity))),
    returnedToAirlock,
    ...resolvedCrewV6(base, escape, returnedToAirlock),
    ...resolvedCaptivesV10(base,escape,returnedToAirlock),
    ...(escape.contacts.length ? { returnContactsV3: {
      evaded: escape.contacts.filter(c => c.status === "evaded").length,
      repelled: escape.contacts.filter(c => c.status === "repelled").length,
    } } : {}),
  };
}


/**
 * Withdrawal is not a successful hunt: no capture, trophy, honour or sabotage
 * is granted. The player still has to get back to the original airlock from
 * their REAL position when the mission was aborted.
 */
export function resolveBoardingWithdrawalV3(
  base: ShipBoardingResultV1, approach: BoardingApproachV2, escape: BoardingEscapeStateV2,
): ShipBoardingResultV1 {
  if (base.outcome !== "withdrawn" || escape.mission !== "return" || escape.status === "running") {
    throw new Error("Cannot settle a withdrawal without a completed return attempt.");
  }
  const returnedToAirlock = boardingEscapeDockedV2(escape);
  return {
    ...base, outcome: returnedToAirlock ? "withdrawn" : "lost",
    shipFate: "undetermined", approach, returnedToAirlock,
    ...resolvedCrewV6(base, escape, returnedToAirlock),
    ...resolvedCaptivesV10(base,escape,returnedToAirlock),
    ...(escape.contacts.length ? { returnContactsV3: {
      evaded: escape.contacts.filter(c => c.status === "evaded").length,
      repelled: escape.contacts.filter(c => c.status === "repelled").length,
    } } : {}),
  };
}
