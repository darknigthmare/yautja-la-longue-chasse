/** The Isles V1 · the trophy room aboard the hunter's ship (app/game/data/islesHunterTrophyRoomV1.json).
 * Decision of 13 December 2026: the room is in the ship (MODE_THE_ISLES_20261121.md, section 14.3, had it in a main lair). It
 * shows the trophies of the mode with where each comes from, and the hunters who come aboard online see it.
 * The trophies themselves are the ones brought back alive to a lair (islesTrophyV1, `profile.trophies`): this module only
 * arranges them. The number of slots comes from the reputation (islesHunterReputationV1) and the lair's improvements.
 * Pure and deterministic. */
import type {IslesTrophyV1} from "./islesSaveV1";

/** The data file. */
export interface IslesHunterTrophyRoomRulesV1 {
  room: {lengthMeters: number; widthMeters: number; wallHeightMeters: number; pedestalHeightMeters: number; spacingMeters: number; firstMeters: number};
  /** One slot in this many is a pedestal on the axis of the hold. */
  pedestalEvery: number;
  bonusSlotsMax: number;
  /** Prizes that are not kills, shown apart (x across the hold, z along it, metres from the door). */
  reliquaries: {kind: string; label: string; x: number; z: number}[];
  visit: {maxShown: number};
}

/** One place of the hold: a rack on a wall, or a pedestal. Metres from the middle of the door; `yaw` faces the aisle. */
export interface IslesHunterTrophySlotV1 { id: string; kind: "wall" | "pedestal"; x: number; y: number; z: number; yaw: number }

/** What the profile keeps: slot id → trophy id. */
export interface IslesHunterTrophyRoomV1 { placed: Record<string, string> }

/** One trophy as the room shows it. */
export interface IslesHunterTrophyShownV1 { slot: string; kind: string; label: string; plaque: string; named: boolean }

/** An empty hold. */
export function createIslesHunterTrophyRoomV1(): IslesHunterTrophyRoomV1 { return {placed: {}}; }

/** Slots of the room: those of the reputation plus the lair's bonus (at most `bonusSlotsMax`), never fewer than one. */
export function islesHunterTrophyRoomSlotsV1(rules: IslesHunterTrophyRoomRulesV1, reputationSlots: number, bonusSlots = 0): number {
  const bonus = Math.min(rules.bonusSlotsMax, Math.max(0, Math.floor(Number.isFinite(bonusSlots) ? bonusSlots : 0)));
  return Math.max(1, Math.floor(Number.isFinite(reputationSlots) ? reputationSlots : 1)) + bonus;
}

/** Where each of `slots` places stands. Racks alternate on the two walls, going deeper into the hold; one place in
 * `pedestalEvery` is a pedestal on the axis. A row past the end of the hold starts again from the door, one level higher. */
export function islesHunterTrophyRoomLayoutV1(rules: IslesHunterTrophyRoomRulesV1, slots: number): IslesHunterTrophySlotV1[] {
  const room = rules.room, out: IslesHunterTrophySlotV1[] = [];
  const rows = Math.max(1, Math.floor((room.lengthMeters - room.firstMeters * 2) / room.spacingMeters) + 1);
  let wall = 0, pedestal = 0;
  for (let index = 0; index < slots; index++) {
    if (rules.pedestalEvery > 0 && (index + 1) % rules.pedestalEvery === 0) {
      const row = pedestal % rows, tier = Math.floor(pedestal / rows);
      out.push({id: "socle-" + (pedestal + 1), kind: "pedestal", x: 0, y: room.pedestalHeightMeters * (tier + 1), z: room.firstMeters + row * room.spacingMeters, yaw: Math.PI});
      pedestal++;
    } else {
      const left = wall % 2 === 0, pair = Math.floor(wall / 2), row = pair % rows, tier = Math.floor(pair / rows);
      out.push({id: "mur-" + (wall + 1), kind: "wall", x: (left ? -1 : 1) * room.widthMeters / 2, y: room.wallHeightMeters + tier * 0.8,
        z: room.firstMeters + row * room.spacingMeters, yaw: left ? Math.PI / 2 : -Math.PI / 2});
      wall++;
    }
  }
  return out;
}

const isRelic = (rules: IslesHunterTrophyRoomRulesV1, trophy: IslesTrophyV1) => rules.reliquaries.some(item => item.kind === trophy.kind);

/** Reads any stored value; keeps only strings. What no longer fits is dropped by `fitIslesHunterTrophyRoomV1`. */
export function normalizeIslesHunterTrophyRoomV1(raw: unknown): IslesHunterTrophyRoomV1 {
  const placed: Record<string, string> = {};
  const value = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>).placed : null;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [slot, id] of Object.entries(value as Record<string, unknown>).slice(0, 200)) if (slot.length <= 20 && typeof id === "string" && id.length <= 80) placed[slot] = id;
  }
  return {placed};
}

/** Keeps what still holds: a slot the room has (a fault may have taken one back), a trophy the profile has, each trophy once.
 * What is taken down goes back to the reserve of the ship; nothing is lost. */
export function fitIslesHunterTrophyRoomV1(room: IslesHunterTrophyRoomV1, rules: IslesHunterTrophyRoomRulesV1, trophies: readonly IslesTrophyV1[], slots: number): IslesHunterTrophyRoomV1 {
  const placed: Record<string, string> = {}, used = new Set<string>();
  for (const slot of islesHunterTrophyRoomLayoutV1(rules, slots)) {
    const id = room.placed[slot.id], trophy = id === undefined ? undefined : trophies.find(item => item.id === id);
    if (!trophy || used.has(trophy.id) || isRelic(rules, trophy)) continue;
    placed[slot.id] = trophy.id; used.add(trophy.id);
  }
  return Object.keys(placed).length === Object.keys(room.placed).length && Object.entries(placed).every(([slot, id]) => room.placed[slot] === id) ? room : {placed};
}

/** Hangs a trophy at a place. A trophy already shown moves (the two swap when the place was taken). Refused for an unknown
 * place or trophy, and for a prize of the reliquaries, which has its own case. */
export function placeIslesHunterTrophyV1(room: IslesHunterTrophyRoomV1, rules: IslesHunterTrophyRoomRulesV1, trophies: readonly IslesTrophyV1[], slots: number,
  input: {trophyId: string; slotId: string}): {room: IslesHunterTrophyRoomV1; placed: boolean; message: string} {
  const trophy = trophies.find(item => item.id === input.trophyId);
  if (!trophy) return {room, placed: false, message: "Ce trophée n’est pas dans la réserve du vaisseau."};
  if (isRelic(rules, trophy)) return {room, placed: false, message: "Cette prise a son reliquaire, au fond de la soute."};
  if (!islesHunterTrophyRoomLayoutV1(rules, slots).some(slot => slot.id === input.slotId)) return {room, placed: false, message: "Cet emplacement n’est pas encore ouvert."};
  const placed = {...room.placed}, from = Object.keys(placed).find(slot => placed[slot] === trophy.id), there = placed[input.slotId];
  if (from !== undefined) { if (there !== undefined && from !== input.slotId) placed[from] = there; else delete placed[from]; }
  placed[input.slotId] = trophy.id;
  return {room: {placed}, placed: true, message: "Exposé : " + trophy.label + "."};
}

/** Takes down what hangs at a place. */
export function removeIslesHunterTrophyV1(room: IslesHunterTrophyRoomV1, slotId: string): IslesHunterTrophyRoomV1 {
  if (room.placed[slotId] === undefined) return room;
  const placed = {...room.placed}; delete placed[slotId];
  return {placed};
}

/** Fills the room by itself: named prey first, on the pedestals while there are some, then by honour (the highest first; equal
 * honour, the oldest first, then by id). */
export function arrangeIslesHunterTrophiesV1(rules: IslesHunterTrophyRoomRulesV1, trophies: readonly IslesTrophyV1[], slots: number): IslesHunterTrophyRoomV1 {
  const layout = islesHunterTrophyRoomLayoutV1(rules, slots);
  const order = (a: IslesTrophyV1, b: IslesTrophyV1) => b.honor - a.honor || a.takenAtSeconds - b.takenAtSeconds || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const shown = trophies.filter(item => !isRelic(rules, item));
  const named = shown.filter(item => item.named).sort(order), others = shown.filter(item => !item.named).sort(order);
  const placed: Record<string, string> = {}, free = layout.map(slot => slot.id);
  for (const slot of layout.filter(item => item.kind === "pedestal")) {
    const trophy = named.shift();
    if (!trophy) break;
    placed[slot.id] = trophy.id; free.splice(free.indexOf(slot.id), 1);
  }
  const rest = [...named, ...others].sort((a, b) => Number(!!b.named) - Number(!!a.named) || order(a, b));
  for (const slot of free) { const trophy = rest.shift(); if (!trophy) break; placed[slot] = trophy.id; }
  return {placed};
}

/** The plaque under a trophy: what it is, where it was taken, on which game day, and its honour. `dayOf` turns the game second
 * of the kill into a day (the world clock of the mode). */
export function islesHunterTrophyPlaqueV1(trophy: IslesTrophyV1, dayOf: (seconds: number) => number): string {
  const name = trophy.named ? trophy.named + " (" + trophy.label + ")" : trophy.label.charAt(0).toUpperCase() + trophy.label.slice(1);
  return name + " · " + trophy.place + " · jour " + (Math.floor(dayOf(trophy.takenAtSeconds)) + 1) + " · honneur " + Math.round(trophy.honor);
}

/** What the room shows, in the order of its places, then the reliquaries held: for the owner, and for a visitor online (at most
 * `visit.maxShown` entries; ids of trophies never travel). */
export function islesHunterTrophyRoomViewV1(room: IslesHunterTrophyRoomV1, rules: IslesHunterTrophyRoomRulesV1, trophies: readonly IslesTrophyV1[], slots: number,
  dayOf: (seconds: number) => number): IslesHunterTrophyShownV1[] {
  const fitted = fitIslesHunterTrophyRoomV1(room, rules, trophies, slots), out: IslesHunterTrophyShownV1[] = [];
  for (const slot of islesHunterTrophyRoomLayoutV1(rules, slots)) {
    const trophy = trophies.find(item => item.id === fitted.placed[slot.id]);
    if (trophy) out.push({slot: slot.id, kind: trophy.kind, label: trophy.label, plaque: islesHunterTrophyPlaqueV1(trophy, dayOf), named: !!trophy.named});
  }
  for (const relic of rules.reliquaries) {
    const trophy = trophies.find(item => item.kind === relic.kind);
    if (trophy) out.push({slot: "reliquaire-" + relic.kind, kind: trophy.kind, label: relic.label, plaque: islesHunterTrophyPlaqueV1(trophy, dayOf), named: true});
  }
  return out.slice(0, rules.visit.maxShown);
}
