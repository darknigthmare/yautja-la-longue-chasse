import manifest from "../data/clanWarAssaultArtV234.json";
import type { ClanWarUnitFacing } from "./clanWarUnitSprites";

export type ClanWarAssaultMotionV234 = "idle" | "walk" | "attack";
export interface ClanWarAssaultFrameV234 {
  rect: [number, number, number, number];
  pivot: [number, number];
}
export interface ClanWarAssaultArtEntryV234 {
  unitId: string;
  facing: ClanWarUnitFacing;
  motion: ClanWarAssaultMotionV234;
  src: string;
  width: number;
  height: number;
  frames: ClanWarAssaultFrameV234[];
  fps: number;
}
export const CLAN_WAR_ASSAULT_ART_V234 = manifest as unknown as {
  referenceBodyHeight: number;
  entries: ClanWarAssaultArtEntryV234[];
};

/** Direction is authored, never a horizontal mirror of asymmetric equipment.
 * An unavailable attack keeps the same character's idle atlas. It must not
 * fall back to an older unmasked illustration mid-exchange. */
export function clanWarAssaultArtV234(
  unitId: string, facing: ClanWarUnitFacing, motion: ClanWarAssaultMotionV234,
): ClanWarAssaultArtEntryV234 | null {
  const valid = (entry: ClanWarAssaultArtEntryV234) =>
    entry.unitId === unitId && entry.facing === facing &&
    entry.frames.length > 0 && entry.width > 0 && entry.height > 0;
  return CLAN_WAR_ASSAULT_ART_V234.entries.find(entry => valid(entry) && entry.motion === motion)
    ?? CLAN_WAR_ASSAULT_ART_V234.entries.find(entry => valid(entry) && entry.motion === "idle") ?? null;
}

/** Attack sequences play once per real exchange; walking cycles while moving. */
export function clanWarAssaultFrameV234(entry: ClanWarAssaultArtEntryV234, seconds: number) {
  const index = Math.floor(Math.max(0, seconds) * Math.max(1, entry.fps));
  return entry.frames[entry.motion === "attack"
    ? Math.min(entry.frames.length - 1, index) : index % entry.frames.length];
}
