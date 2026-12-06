/** The Isles V1 · trophies of the whole archipelago, with the rules of the free hunt of Verdant
 * (MODE_THE_ISLES_20261121.md, section 11; app/game/data/islesFreeHuntV1.json, keys `trophy` and `honor.deliveredBonus`):
 * hold T for a few seconds beside an animal or an armed adversary brought down, carry the trophy, bring it back alive to a lair
 * to keep it (+ 20 % honor). A death drops what is carried on the spot, to be picked up again before it is lost.
 * Pure and deterministic: the scene, the people and the fauna only supply positions and kills. */
import type {IslesTrophyV1} from "./islesSaveV1";

/** Timing and reach of a trophy, and the bonus of a delivery. */
export interface IslesTrophyRulesV1 { seconds: number; range: number; dropSeconds: number; deliveredBonus: number }

/** What was learnt of a kill when it happened: only those may give a trophy (animals and armed adversaries). */
export interface IslesKillV1 { kind: string; label: string; honor: number; place: string }

/** Trophies dropped where the hunter fell, until `until` (seconds of the session). */
export interface IslesTrophyDropV1 { x: number; z: number; until: number; trophies: IslesTrophyV1[] }

export interface IslesTrophyStateV1 {
  /** The trophy being taken, and for how long T has been held. */
  taking: {id: string; progress: number} | null;
  carried: IslesTrophyV1[];
  /** Bodies whose trophy is already taken. */
  taken: string[];
  kills: Record<string, IslesKillV1>;
  drops: IslesTrophyDropV1[];
}

export type IslesTrophyEventV1 =
  | {type: "taken"; trophy: IslesTrophyV1}
  | {type: "delivered"; count: number; bonus: number}
  | {type: "picked"; count: number}
  | {type: "lost"; count: number};

/** Nothing carried, nothing taken. */
export function createIslesTrophyStateV1(): IslesTrophyStateV1 {
  return {taking: null, carried: [], taken: [], kills: {}, drops: []};
}

/** Remembers a kill that may give a trophy. Only worthy prey does: a kill without honour (civilian, dog, livestock,
 * harmless bird) is ignored, for the code forbids the trophy of an unworthy kill (BIBLE_DE_CAMPAGNE.md, « Honneur, Bad Blood
 * et Enforcer » ; ISLES_HUMAINS_20261128.md, section 3.4). */
export function recordIslesKillV1(state: IslesTrophyStateV1, bodyId: string, kill: IslesKillV1): IslesTrophyStateV1 {
  if (!(kill.honor > 0)) return state;
  return recordIslesRelicV1(state, bodyId, kill);
}

/** Remembers a prize that is not a kill (a weapon or a mask of the hunter's people taken back): it is taken like a trophy,
 * even without honour. */
export function recordIslesRelicV1(state: IslesTrophyStateV1, bodyId: string, kill: IslesKillV1): IslesTrophyStateV1 {
  return {...state, kills: {...state.kills, [bodyId]: kill}};
}

/** Body next to the hunter whose trophy can be taken, if any. */
export function islesTrophyTargetV1(state: IslesTrophyStateV1, rules: IslesTrophyRulesV1, bodies: {id: string; x: number; z: number}[], at: {x: number; z: number}): string | null {
  let best: string | null = null, nearest = Infinity;
  for (const body of bodies) {
    if (!state.kills[body.id] || state.taken.includes(body.id)) continue;
    const d = Math.hypot(body.x - at.x, body.z - at.z);
    if (d < rules.range && d < nearest) { nearest = d; best = body.id; }
  }
  return best;
}

/** Advances one step. `held`: T is held; `bodies`: the dead nearby (any order); `atLair`: the hunter stands alive at a lair.
 * Returns the new state, its events, and whether taking a trophy breaks the cloak this step. */
export function stepIslesTrophyV1(state: IslesTrophyStateV1, rules: IslesTrophyRulesV1, input: {held: boolean; x: number; z: number; time: number; atLair: boolean; worldSeconds: number},
  bodies: {id: string; x: number; z: number}[], dt: number): {state: IslesTrophyStateV1; events: IslesTrophyEventV1[]; revealing: boolean} {
  const events: IslesTrophyEventV1[] = [];
  let next: IslesTrophyStateV1 = {...state, drops: state.drops.filter(drop => drop.until > input.time)};
  const expired = state.drops.filter(drop => drop.until <= input.time).reduce((sum, drop) => sum + drop.trophies.length, 0);
  if (expired) events.push({type: "lost", count: expired});
  // Dropped trophies come back on contact.
  const touched = next.drops.filter(drop => Math.hypot(drop.x - input.x, drop.z - input.z) < 2);
  if (touched.length) {
    const back = touched.flatMap(drop => drop.trophies);
    next = {...next, carried: [...next.carried, ...back], drops: next.drops.filter(drop => !touched.includes(drop))};
    events.push({type: "picked", count: back.length});
  }
  // Taking: T held for `seconds` beside the same body; letting go or moving away starts again.
  let revealing = false;
  if (!input.held) next = {...next, taking: null};
  else {
    const body = next.taking ? bodies.find(item => item.id === next.taking!.id) : undefined;
    const stillThere = body && Math.hypot(body.x - input.x, body.z - input.z) < rules.range + 0.5;
    const id = stillThere ? next.taking!.id : islesTrophyTargetV1(next, rules, bodies, input);
    if (!id) next = {...next, taking: null};
    else {
      const progress = (stillThere ? next.taking!.progress : 0) + dt;
      revealing = true;
      if (progress + 1e-9 >= rules.seconds) {
        const kill = next.kills[id];
        const trophy: IslesTrophyV1 = {id: "archipel-" + id + "-" + Math.round(input.worldSeconds), kind: kill.kind, label: kill.label, honor: kill.honor,
          takenAtSeconds: Math.round(input.worldSeconds), place: kill.place};
        next = {...next, taking: null, taken: [...next.taken, id], carried: [...next.carried, trophy]};
        events.push({type: "taken", trophy});
      } else next = {...next, taking: {id, progress}};
    }
  }
  // Delivery at a lair: the trophies are kept, with the bonus of the delivery.
  if (input.atLair && next.carried.length) {
    const bonus = Math.round(next.carried.reduce((sum, trophy) => sum + trophy.honor, 0) * rules.deliveredBonus);
    events.push({type: "delivered", count: next.carried.length, bonus});
  }
  return {state: next, events, revealing};
}

/** Trophies the delivery hands over to the profile (call after a `delivered` event), and the state emptied of them. */
export function deliverIslesTrophiesV1(state: IslesTrophyStateV1): {state: IslesTrophyStateV1; trophies: IslesTrophyV1[]} {
  return {state: {...state, carried: []}, trophies: state.carried};
}

/** The hunter fell: what he carried stays where he fell for `dropSeconds`. */
export function dropIslesTrophiesV1(state: IslesTrophyStateV1, rules: IslesTrophyRulesV1, x: number, z: number, time: number): IslesTrophyStateV1 {
  if (!state.carried.length) return {...state, taking: null};
  return {...state, taking: null, carried: [], drops: [...state.drops, {x, z, until: time + rules.dropSeconds, trophies: state.carried}]};
}
