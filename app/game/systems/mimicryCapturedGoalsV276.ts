import { ADJUTANT_FIELD_CONTRACTS } from "./earthFieldAdjutant";
import { advanceEarthField, createEarthFieldView, readEarthFieldCommand,
  type EarthFieldView } from "./earthFieldContracts";
import { inspectEarthOkavangoV171 } from "./earthOkavangoV171";
import { mimicryCapturedGoalsV275, type MimicryCaptureGoalV275,
  type MimicryCaptureJournalV275 } from "./mimicryCapturedGoalsV275";

const CONGO_CONTRACT = ADJUTANT_FIELD_CONTRACTS.find(contract => contract.id === "T-CT-07A")!;
const GOALS = ["radios-a", "radios-b"] as const;
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/** Read the campaign state admitted by inspectEarthOkavangoV171/save.ts.
 * Its native command journal outlives `last` after a withdrawal. Replay only the
 * Congo visits using the real movement, visor and interaction rules; neither a
 * command name nor a forged `completed` property can grant a voice.
 *
 * This is a read-only projection, not a second progression ledger. Other Earth
 * contracts keep their existing journal and cannot unlock these recordings. */
export function mimicryCapturedGoalsV276(
  field: MimicryCaptureJournalV275 | null | undefined, admittedCampaign: unknown, owner: string,
): MimicryCaptureGoalV275[] {
  const acquired = new Set<MimicryCaptureGoalV275>(mimicryCapturedGoalsV275(field));
  const campaign = admittedCampaign;
  if (!object(campaign) || !Object.hasOwn(campaign, "owner") || campaign.owner !== owner ||
      typeof owner !== "string" || !Number.isFinite(Date.parse(owner)) ||
      !Object.hasOwn(campaign, "version") || ![7, 8, 9].includes(campaign.version as number) ||
      !Object.hasOwn(campaign, "orders") || !Array.isArray(campaign.orders) || campaign.orders.length > 8192)
    return GOALS.filter(goal => acquired.has(goal));
  // Keep the entire canonical admission boundary, including refused preparations,
  // prerequisites and rejected earlier commands. This projection can also be
  // called while normalizing an import; a plausible command fragment is not proof.
  const inspected = inspectEarthOkavangoV171(campaign, owner);
  if (inspected.status !== "valid" || !inspected.state) return GOALS.filter(goal => acquired.has(goal));
  let visit: EarthFieldView | null = null;
  for (const order of inspected.state.orders) {
    if (!object(order) || !Object.hasOwn(order, "kind")) { visit = null; continue; }
    if (order.kind === "field-prepare") {
      visit = Object.hasOwn(order, "contractId") && order.contractId === CONGO_CONTRACT.id
        ? createEarthFieldView(CONGO_CONTRACT) : null;
      continue;
    }
    if (order.kind !== "field-act" || !visit) continue;
    const raw = Object.hasOwn(order, "command") ? order.command : null;
    const command = object(raw) ? readEarthFieldCommand(raw) : null;
    const next = command ? advanceEarthField(CONGO_CONTRACT, visit, command) : null;
    if (!next) { visit = null; continue; }
    for (const goal of GOALS) if (next.completed.includes(goal)) acquired.add(goal);
    visit = next.stage === "field" || next.stage === "ready" ? next : null;
  }
  return GOALS.filter(goal => acquired.has(goal));
}
