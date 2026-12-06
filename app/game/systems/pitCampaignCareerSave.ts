import type { SaveGame } from "../types";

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
  return { ...save, pitCareer: { version: 1, owner, completedEvents: count },
    ...(count % 3 === 0 ? { profile: { ...save.profile, honor: save.profile.honor + pitCareerHonor(count / 3) } } : {}) };
}
