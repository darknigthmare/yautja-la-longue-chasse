import type { EarthFieldJournal } from "./earthFieldJournal";

export type MimicryCaptureGoalV275 = "radios-a" | "radios-b";
export type MimicryCaptureJournalV275 = Pick<EarthFieldJournal, "active" | "last" | "archives">;
const CONGO_CONTRACT = "T-CT-07A";
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Read the normalized Earth journal. Other contracts cannot grant Congo voices.
 * A captured frequency survives a withdrawal or a later visit to another hunt. */
export function mimicryCapturedGoalsV275(
  field: MimicryCaptureJournalV275 | null | undefined,
): MimicryCaptureGoalV275[] {
  if (!object(field)) return [];
  const captured = new Set<MimicryCaptureGoalV275>();
  const readView = (view: unknown) => {
    if (!object(view) || !Object.hasOwn(view, "completed") || !Array.isArray(view.completed)) return;
    for (const goal of view.completed) {
      if (goal === "radios-a" || goal === "radios-b") captured.add(goal);
    }
  };
  for (const key of ["active", "last"] as const) {
    const visit = Object.hasOwn(field, key) ? field[key] : null;
    if (object(visit) && visit.contractId === CONGO_CONTRACT) readView(visit.view);
  }
  const archives = Object.hasOwn(field, "archives") ? field.archives : null;
  if (object(archives) && Object.hasOwn(archives, CONGO_CONTRACT)) readView(archives[CONGO_CONTRACT]);
  return (["radios-a", "radios-b"] as const).filter(goal => captured.has(goal));
}
