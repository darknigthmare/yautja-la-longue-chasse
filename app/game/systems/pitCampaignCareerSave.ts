import type { SaveGame } from "../types";
import { creditPitCareerTitleV169 } from "./honorSourcesV169";

export const PIT_CAREER_RULES_VERSION = 1 as const;

export const PIT_CAREER_TITLES = [
  "Gardien du seuil", "Lame des passerelles", "Sentinelle de la fournaise",
  "Maître de la mêlée", "Fléau des champions", "Champion de la Fosse",
] as const;
export const PIT_CAREER_EVENT_COUNT = PIT_CAREER_TITLES.length * 3;
export interface PitCareerProgress {
  version: 1;
  owner: string;
  completedEvents: number;
}

export function isPitCareerProgress(value: unknown, owner: string): value is PitCareerProgress {
  if (typeof value !== "object" || !value) return false;
  const progress = value as Partial<PitCareerProgress>;
  return progress.version === 1 && progress.owner === owner &&
    Number.isInteger(progress.completedEvents) && progress.completedEvents! >= 0 &&
    progress.completedEvents! <= PIT_CAREER_EVENT_COUNT;
}

export function pitCareerHonor(tier: number): number { return 10 * tier; }

export function settlePitCareerWin(save: SaveGame, owner: string, eventIndex: number): SaveGame | null {
  if (save.createdAt !== owner || !Number.isInteger(eventIndex) || eventIndex < 0 || eventIndex >= PIT_CAREER_EVENT_COUNT) return null;
  if (save.pitCareer !== undefined && !isPitCareerProgress(save.pitCareer, owner)) return null;
  const completed = save.pitCareer?.completedEvents ?? 0;
  if (completed > eventIndex) return save;
  if (completed !== eventIndex) return null;
  const count = completed + 1;
  const next: SaveGame = { ...save, pitCareer: { version: PIT_CAREER_RULES_VERSION, owner, completedEvents: count } };
  return count % 3 === 0 ? creditPitCareerTitleV169(next, count / 3, pitCareerHonor(count / 3)) : next;
}

/**
 * Recompute the only permissible progression from the durable campaign. The
 * cursor survives a rolling Pit match cache, including on legacy V1 saves
 * with no outside-honour entry. Never pay a historical title retroactively.
 * The caller compares the requested ledger to this authoritative basis.
 */
export function pitCareerWriteBasis(previous: SaveGame, requested: SaveGame): SaveGame | null {
  if (requested.createdAt !== previous.createdAt) return null;
  const before = previous.pitCareer?.completedEvents ?? 0;
  const after = requested.pitCareer?.completedEvents ?? 0;
  if (after === before) return previous;
  if (after !== before + 1) return null;
  const expected = settlePitCareerWin(previous, previous.createdAt, before);
  return expected && expected.profile.honor === requested.profile.honor ? expected : null;
}
