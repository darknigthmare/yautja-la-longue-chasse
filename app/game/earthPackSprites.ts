import type { EarthPackOrder } from "./systems/earthPackOuting";

export function earthPackSprite(
  order: EarthPackOrder, station: number, leaderStation: number, returning: boolean,
) {
  const hiding = order === "cacher";
  // At opposite ends of the arc the recruits face back towards each other.
  const west = order === "encercler" ? station === 4
    : station === leaderStation ? returning : station > leaderStation;
  const pose = hiding ? "couvert" : "pas";
  return "/game/interface/v213/pack/" + pose + (west ? "-ouest.webp" : "-est.webp");
}
