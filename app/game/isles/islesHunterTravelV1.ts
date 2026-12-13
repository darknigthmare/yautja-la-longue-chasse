/** The Isles V1 · fast travel by the hunter's own ship (app/game/data/islesHunterTravelV1.json).
 * MODE_THE_ISLES_20261121.md, section 10 (decision): the ship carries the hunter to a lair he has discovered, never to Calder
 * nor to Ironhook. Decision of 13 December 2026 (answer 32): fast travel goes through the hunter's ship, which also holds the
 * trophy room (islesHunterTrophyRoomV1).
 * The hunter calls the ship under an open sky, with no alert on him; it lands after a delay (shorter with a larger lair), waits
 * a while, and flies him to the lair he names. Arriving at a lair alive is coming home: the caller delivers the trophies carried.
 * Pure and deterministic: the time is given by the caller. */

/** A lair of the archipelago: its island, the zone it is in, and whether the ship may come there. */
export interface IslesHunterLairV1 { id: string; island: string; zone: string; name: string; ship: boolean }

/** The data file. */
export interface IslesHunterTravelRulesV1 {
  forbiddenIslands: string[];
  lairs: IslesHunterLairV1[];
  call: {arrivalSeconds: number; arrivalFactorPerLairTier: number; minArrivalSeconds: number; maxAlert: number; boardMeters: number; waitSeconds: number; cooldownSeconds: number};
  flight: {baseSeconds: number; secondsPerKm: number};
}

/** Where the ship is: away, coming, landed and waiting, or flying the hunter. `untilSeconds` ends the phase. */
export interface IslesHunterTravelStateV1 {
  phase: "idle" | "called" | "landed" | "flying";
  untilSeconds: number;
  /** Where it lands, or landed. */
  pad: {x: number; z: number} | null;
  /** Lair it flies to. */
  to: string | null;
  /** Game second from which it may be called again. */
  readyAtSeconds: number;
}

/** Where the hunter stands when he calls. `island`: id of the island under him (null at sea); `openSky`: outdoors, not under a
 * roof nor underground; `busy`: swimming, clinging to a vehicle, dead or in a duel. */
export interface IslesHunterTravelContextV1 { timeSeconds: number; x: number; z: number; island: string | null; openSky: boolean; alert: number; busy: boolean; lairTier: number }

export type IslesHunterTravelEventV1 =
  | {type: "landed"; x: number; z: number}
  | {type: "left"; why: "wait" | "alert"}
  | {type: "arrived"; lair: IslesHunterLairV1};

/** The ship is away and may be called. */
export function createIslesHunterTravelV1(): IslesHunterTravelStateV1 { return {phase: "idle", untilSeconds: 0, pad: null, to: null, readyAtSeconds: 0}; }

/** Whether the ship may land on an island. */
export function islesHunterShipAllowedV1(rules: IslesHunterTravelRulesV1, island: string | null): boolean {
  return island !== null && !rules.forbiddenIslands.includes(island);
}

/** Lairs the ship can fly to: discovered, open to the ship, on an island it may land on. */
export function islesHunterTravelDestinationsV1(rules: IslesHunterTravelRulesV1, discovered: readonly string[]): IslesHunterLairV1[] {
  return rules.lairs.filter(lair => discovered.includes(lair.id) && lair.ship && islesHunterShipAllowedV1(rules, lair.island));
}

/** Seconds the ship takes to come, for a lair of that size. */
export function islesHunterShipArrivalSecondsV1(rules: IslesHunterTravelRulesV1, lairTier: number): number {
  const tier = Math.max(1, Math.floor(Number.isFinite(lairTier) ? lairTier : 1));
  return Math.max(rules.call.minArrivalSeconds, rules.call.arrivalSeconds * Math.pow(rules.call.arrivalFactorPerLairTier, tier - 1));
}

/** Game seconds of a flight of `km` kilometres. */
export function islesHunterFlightSecondsV1(rules: IslesHunterTravelRulesV1, km: number): number {
  return rules.flight.baseSeconds + rules.flight.secondsPerKm * Math.max(0, Number.isFinite(km) ? km : 0);
}

/** The hunter calls his ship where he stands. */
export function callIslesHunterShipV1(state: IslesHunterTravelStateV1, rules: IslesHunterTravelRulesV1, context: IslesHunterTravelContextV1, discovered: readonly string[]):
  {state: IslesHunterTravelStateV1; accepted: boolean; message: string} {
  const refuse = (message: string) => ({state, accepted: false, message});
  if (state.phase !== "idle") return refuse("Le vaisseau est déjà en route.");
  if (context.busy) return refuse("Impossible d’appeler le vaisseau maintenant.");
  if (context.timeSeconds < state.readyAtSeconds) return refuse("Le vaisseau se remet en veille : encore " + Math.ceil(state.readyAtSeconds - context.timeSeconds) + " s.");
  if (!islesHunterShipAllowedV1(rules, context.island)) return refuse(context.island === null ? "Le vaisseau ne se pose pas sur l’eau." : "Le ciel de cette île est trop surveillé : le vaisseau n’y vient jamais.");
  if (!context.openSky) return refuse("Le vaisseau a besoin d’un ciel ouvert.");
  if (context.alert > rules.call.maxAlert) return refuse("Les humains te cherchent : perds l’alerte avant d’appeler le vaisseau.");
  if (!islesHunterTravelDestinationsV1(rules, discovered).length) return refuse("Aucun repaire découvert où le vaisseau puisse te porter.");
  const seconds = islesHunterShipArrivalSecondsV1(rules, context.lairTier);
  return {state: {...state, phase: "called", untilSeconds: context.timeSeconds + seconds, pad: {x: context.x, z: context.z}, to: null}, accepted: true,
    message: "Vaisseau appelé : il se pose dans " + Math.round(seconds) + " s."};
}

/** The hunter boards the landed ship for a lair. `km`: distance from here to that lair. */
export function boardIslesHunterShipV1(state: IslesHunterTravelStateV1, rules: IslesHunterTravelRulesV1,
  input: {timeSeconds: number; x: number; z: number; to: string; km: number; discovered: readonly string[]}): {state: IslesHunterTravelStateV1; accepted: boolean; message: string} {
  const refuse = (message: string) => ({state, accepted: false, message});
  if (state.phase !== "landed" || !state.pad) return refuse("Le vaisseau n’est pas posé.");
  if (Math.hypot(input.x - state.pad.x, input.z - state.pad.z) > rules.call.boardMeters) return refuse("Rejoins le vaisseau pour monter à bord.");
  const lair = islesHunterTravelDestinationsV1(rules, input.discovered).find(item => item.id === input.to);
  if (!lair) return refuse("Le vaisseau ne va qu’à un repaire découvert, jamais à Calder ni à Ironhook.");
  return {state: {...state, phase: "flying", untilSeconds: input.timeSeconds + islesHunterFlightSecondsV1(rules, input.km), to: lair.id}, accepted: true,
    message: "Cap sur " + lair.name + "."};
}

/** Whether the hunter is aboard or beside the landed ship: the trophy room is open to him (and to his visitors). */
export function islesHunterShipOpenV1(state: IslesHunterTravelStateV1, rules: IslesHunterTravelRulesV1, at: {x: number; z: number}): boolean {
  return state.phase === "flying" || (state.phase === "landed" && !!state.pad && Math.hypot(at.x - state.pad.x, at.z - state.pad.z) <= rules.call.boardMeters);
}

/** Advances the ship. An alert rising while it comes or waits sends it away; landed, it leaves after `waitSeconds` alone;
 * flying, it arrives: the caller then sets the hunter at the lair (`arrived`). */
export function stepIslesHunterTravelV1(state: IslesHunterTravelStateV1, rules: IslesHunterTravelRulesV1, input: {timeSeconds: number; alert: number}):
  {state: IslesHunterTravelStateV1; events: IslesHunterTravelEventV1[]} {
  const now = input.timeSeconds, away = (): IslesHunterTravelStateV1 => ({phase: "idle", untilSeconds: 0, pad: null, to: null, readyAtSeconds: now + rules.call.cooldownSeconds});
  if (state.phase === "idle") return {state, events: []};
  if (state.phase !== "flying" && input.alert > rules.call.maxAlert) return {state: away(), events: [{type: "left", why: "alert"}]};
  if (now < state.untilSeconds) return {state, events: []};
  if (state.phase === "called" && state.pad) return {state: {...state, phase: "landed", untilSeconds: state.untilSeconds + rules.call.waitSeconds}, events: [{type: "landed", x: state.pad.x, z: state.pad.z}]};
  if (state.phase === "flying") {
    const lair = rules.lairs.find(item => item.id === state.to);
    return {state: away(), events: lair ? [{type: "arrived", lair}] : []};
  }
  return {state: away(), events: [{type: "left", why: "wait"}]};
}

/** Reads a stored state. A flight is never kept across sessions: anything but a valid cooldown gives the ship away. */
export function normalizeIslesHunterTravelV1(raw: unknown): IslesHunterTravelStateV1 {
  const ready = raw && typeof raw === "object" ? (raw as Record<string, unknown>).readyAtSeconds : 0;
  return {...createIslesHunterTravelV1(), readyAtSeconds: typeof ready === "number" && Number.isFinite(ready) && ready > 0 ? ready : 0};
}
