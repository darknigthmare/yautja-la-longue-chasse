import type { SaveGame } from "../game/types";
import type { ReserveHuntContextV1 } from "../game/systems/reserveHuntV1";

/** Explicit admission for a disposable developer owner, never a fleet receipt. */
export const DEV_RESERVE_CONTEXT: Readonly<ReserveHuntContextV1> = {
  shipId: "game-preserve-ship", personalShipAvailable: true,
};

export function prepareDevReserveSave(save: SaveGame): SaveGame {
  const next = structuredClone(save);
  next.prologue = null;
  next.profile = { ...next.profile, rankId: "elite", acquiredRankIdV166: "elite", clanMarks: 3000 };
  next.loadout = { ...next.loadout, weaponIds: ["wristblades", "plasma-caster"], gearIds: ["netgun", "motion-sensor"] };
  return next;
}
