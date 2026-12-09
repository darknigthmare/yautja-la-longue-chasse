import type { MissionResult } from '../types';

export interface BadlandsNativeProgressV1 {
  version: 1; ownerCreatedAt: string; attempts: number; victories: number; scans: number; kills: number;
  observedSpecies: string[]; lastOutcome: MissionResult['outcome']; lastPlayedAt: string; receipts: string[];
}
const species = ['badlands--prime-beetle', 'badlands--prime-scorpion', 'badlands--prime-lizard', 'badlands--prime-serpent'];
const outcomes = ['success', 'failed', 'abandoned'];
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 999999;
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export function normalizeBadlandsNativeProgressV1(value: unknown, owner: string): BadlandsNativeProgressV1 | undefined {
  if (!record(value) || value.version !== 1 || value.ownerCreatedAt !== owner ||
    !count(value.attempts) || value.attempts < 1 || !count(value.victories) || value.victories > value.attempts ||
    !count(value.scans) || !count(value.kills) || !outcomes.includes(String(value.lastOutcome)) ||
    typeof value.lastPlayedAt !== 'string' || value.lastPlayedAt.length > 40 || !Number.isFinite(Date.parse(value.lastPlayedAt)) ||
    !Array.isArray(value.observedSpecies) || value.observedSpecies.some(id => !species.includes(String(id))) || new Set(value.observedSpecies).size !== value.observedSpecies.length ||
    !Array.isArray(value.receipts) || !value.receipts.length || value.receipts.length > 16 || value.receipts.some(id => typeof id !== 'string' || id.length > 128) || new Set(value.receipts).size !== value.receipts.length) return undefined;
  return { version: 1, ownerCreatedAt: owner, attempts: value.attempts, victories: value.victories, scans: value.scans, kills: value.kills,
    observedSpecies: [...value.observedSpecies] as string[], lastOutcome: value.lastOutcome as MissionResult['outcome'], lastPlayedAt: value.lastPlayedAt, receipts: [...value.receipts] as string[] };
}

/** The native host alone submits its real terminal report. This ledger never
 * calls campaign rewards or pretends the host Sandmaw mission was completed. */
export function recordBadlandsNativeReportV1(previous: unknown, owner: string, result: MissionResult): BadlandsNativeProgressV1 | null {
  if (result.missionId !== 'desert-sandmaw' || !outcomes.includes(result.outcome) || !count(result.kills) || !count(result.scans) ||
    !Number.isFinite(result.elapsedSeconds) || result.elapsedSeconds < 0 || !Number.isFinite(Date.parse(result.completedAt))) return null;
  const current = normalizeBadlandsNativeProgressV1(previous, owner);
  const receipt = `${result.completedAt}:${result.outcome}:${result.elapsedSeconds.toFixed(3)}`;
  if (current?.receipts.includes(receipt)) return current;
  const verifiedSuccess = result.outcome === 'success' && ['scan', 'hunt', 'boss', 'extract'].every(kind => result.completedObjectiveIds.includes(`desert-sandmaw-${kind}`));
  if (result.outcome === 'success' && !verifiedSuccess) return null;
  return { version: 1, ownerCreatedAt: owner, attempts: Math.min(999999, (current?.attempts ?? 0) + 1),
    victories: Math.min(999999, (current?.victories ?? 0) + (verifiedSuccess ? 1 : 0)),
    scans: Math.min(999999, (current?.scans ?? 0) + result.scans), kills: Math.min(999999, (current?.kills ?? 0) + result.kills),
    observedSpecies: [...new Set([...(current?.observedSpecies ?? []), ...(result.discoveredEnemyIds ?? []).filter(id => species.includes(id))])],
    lastOutcome: result.outcome, lastPlayedAt: result.completedAt, receipts: [...(current?.receipts ?? []), receipt].slice(-16) };
}
