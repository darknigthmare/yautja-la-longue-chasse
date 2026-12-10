/** A campaign slot owns its own ledger. Each entry records the last confirmed action. */
export const LOOK_PHASES = [
  "held", "first-frame", "second-frame", "third-frame", "lead", "trail", "proof",
  "verdict", "first-ending", "second-ending",
] as const;
export type LookPhase = typeof LOOK_PHASES[number];
// An entry without an edition predates the rewritten encounter. Keep its own witness and endings.
const revisedEncounters = new Set(["regard-05", "regard-09", "regard-11", "regard-12", "regard-13", "regard-16", "regard-33", "regard-35", "regard-36"]);
export type LastLooksLedger = { version: 1; records: Record<string, LookPhase>; editions?: Record<string, 2> };
export type LastLooksSector = "homeworld" | "earth" | "reserve" | "ship" | "warp" | "pit" | "clan" | "temple";
export interface LookQuest {
  edition?: 2; id: string; title: string; site: string; sector: LastLooksSector; discovery: string; owner: string;
  cast: string[]; memory: string[]; clue: string;
  steps: { verb: string; goal: string; options: string[]; correct: number; reactions?: (string | null)[]; feedback: string }[];
  endings: { action: string; result: string; reward: string }[];
  minutes: number[]; props: string[]; animation: string[]; scenery: string; sound: string; dialogue: string[];
}
export function encounterForSave(quest: LookQuest, ledger: LastLooksLedger | undefined, originals: ReadonlyMap<string, LookQuest>) {
  if (quest.edition && ledger?.records[quest.id] && !ledger.editions?.[quest.id]) return originals.get(quest.id) ?? quest;
  return quest;
}
export function isLookId(id: string) { return /^regard-(?:0[1-9]|[1-3][0-9]|40)$/.test(id); }
export function isLastLooksLedger(value: unknown): value is LastLooksLedger {
  if (!value || typeof value !== "object" || !("version" in value) || value.version !== 1 ||
      !("records" in value) || !value.records || typeof value.records !== "object" || Array.isArray(value.records)) return false;
  const records = value.records;
  if ("editions" in value && (!value.editions || typeof value.editions !== "object" || Array.isArray(value.editions) ||
      !Object.entries(value.editions).every(([id, edition]) => edition === 2 && revisedEncounters.has(id) && Object.hasOwn(records, id)))) return false;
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
    const originalEdition = before?.editions?.[id];
    if (prior[id] && originalEdition !== after.editions?.[id]) return false;
    if (prior[id] === after.records[id]) continue;
    if (++changes > 1 || !mayAdvance(prior[id], after.records[id])) return false;
  }
  return true;
}
export interface LookChange { id: string; from?: LookPhase; to: LookPhase }
export function advanceLook(before: LastLooksLedger | undefined, change: LookChange): LastLooksLedger | null {
  if (!isLookId(change.id) || before?.records[change.id] !== change.from || !mayAdvance(change.from, change.to)) return null;
  const editions = change.to === "held" && revisedEncounters.has(change.id)
    ? { ...before?.editions, [change.id]: 2 as const } : before?.editions;
  return { version: 1, records: { ...before?.records, [change.id]: change.to }, ...(editions && { editions }) };
}
export function lookDecision(quest: LookQuest, phase: LookPhase, choice: number): LookChange | null {
  const index = (["lead", "trail", "proof"] as LookPhase[]).indexOf(phase);
  if (index < 0 || quest.steps[index]?.correct !== choice) return null;
  return { id: quest.id, from: phase, to: (["trail", "proof", "verdict"] as const)[index] };
}
