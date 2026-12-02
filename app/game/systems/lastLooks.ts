/** A campaign slot owns its own ledger. Each entry records the last confirmed action. */
export const LOOK_PHASES = [
  "held", "first-frame", "second-frame", "third-frame", "lead", "trail", "proof",
  "verdict", "first-ending", "second-ending",
] as const;
export type LookPhase = typeof LOOK_PHASES[number];
export type LastLooksLedger = { version: 1; records: Record<string, LookPhase> };
export type LastLooksSector = "homeworld" | "earth" | "reserve" | "ship" | "warp" | "pit" | "clan" | "temple";
export interface LookQuest {
  id: string; title: string; site: string; sector: LastLooksSector; discovery: string; owner: string;
  cast: string[]; memory: string[]; clue: string;
  steps: { verb: string; goal: string; options: string[]; correct: number; reactions?: (string | null)[]; feedback: string }[];
  endings: { action: string; result: string; reward: string }[];
  minutes: number[]; props: string[]; animation: string[]; scenery: string; sound: string; dialogue: string[];
}
export function isLookId(id: string) { return /^regard-(?:0[1-9]|[1-3][0-9]|40)$/.test(id); }
export function isLastLooksLedger(value: unknown): value is LastLooksLedger {
  if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1 ||
      !("records" in value) || !value.records || typeof value.records !== "object" || Array.isArray(value.records)) return false;
  return Object.entries(value.records).every(([id, phase]) => isLookId(id) && LOOK_PHASES.includes(phase));
}
export function endingIndex(phase?: LookPhase) {
  return phase === "first-ending" ? 0 : phase === "second-ending" ? 1 : -1;
}
function mayAdvance(from: LookPhase | undefined, to: LookPhase | undefined) {
  if (!from) return to === "held";
  if (from === "verdict") return endingIndex(to) !== -1;
  return endingIndex(from) === -1 && to === LOOK_PHASES[LOOK_PHASES.indexOf(from) + 1];
}
/** Reject stale tabs, diverging verdicts, skipped acts and the loss of an earlier entry. */
export function lastLooksSuccessor(before?: LastLooksLedger, after?: LastLooksLedger) {
  if (!after) return !before;
  if (!isLastLooksLedger(after)) return false;
  const prior = before?.records ?? {};
  const ids = new Set([...Object.keys(prior), ...Object.keys(after.records)]);
  let changes = 0;
  for (const id of ids) {
    if (prior[id] === after.records[id]) continue;
    if (++changes > 1 || !mayAdvance(prior[id], after.records[id])) return false;
  }
  return true;
}
export interface LookChange { id: string; from?: LookPhase; to: LookPhase }
export function advanceLook(before: LastLooksLedger | undefined, change: LookChange): LastLooksLedger | null {
  if (!isLookId(change.id) || before?.records[change.id] !== change.from || !mayAdvance(change.from, change.to)) return null;
  return { version: 1, records: { ...before?.records, [change.id]: change.to } };
}
export function lookDecision(quest: LookQuest, phase: LookPhase, choice: number): LookChange | null {
  const index = (["lead", "trail", "proof"] as LookPhase[]).indexOf(phase);
  if (index < 0 || quest.steps[index]?.correct !== choice) return null;
  return { id: quest.id, from: phase, to: (["trail", "proof", "verdict"] as const)[index] };
}
