import type { SaveGame } from "../types";
import { earthFieldContract } from "./earthFieldJournal";
import { inspectEarthOkavangoV171 } from "./earthOkavangoV171";
import type { RecordInfractionInputV147 } from "./honorTribunalV147";

type EarthHuntSave = Pick<SaveGame, "createdAt" | "updatedAt" | "appearance" | "earthV171" | "tribunalV147">;

/**
 * A newly played killing after an explicitly recorded disarmament can supply
 * a case under our clan's code. The campaign write has already validated the
 * successor. Reading/importing an old journal never calls this settlement.
 * The mask is the only source: no remote witness, verdict or honour loss is
 * inferred here. The player still has to present the case at the tribunal.
 */
export function earthHuntInfractionV171(
  previous: EarthHuntSave | null, requested: EarthHuntSave,
): RecordInfractionInputV147 | null {
  const before = previous?.earthV171, after = requested.earthV171;
  if (!previous || !previous.appearance.biomaskId || previous.createdAt !== requested.createdAt || !before || !after ||
      before.owner !== requested.createdAt || after.owner !== requested.createdAt ||
      before.hullInstanceId !== after.hullInstanceId || after.orders.length !== before.orders.length + 1 ||
      !before.orders.every((order, index) => JSON.stringify(order) === JSON.stringify(after.orders[index]))) return null;
  const action = after.orders.at(-1);
  if (action?.kind !== "field-act" || action.command.kind !== "hunt-act" || action.command.action !== "finish") return null;
  const prior = inspectEarthOkavangoV171(before, previous.createdAt);
  const next = inspectEarthOkavangoV171(after, requested.createdAt);
  if (prior.status !== "valid" || next.status !== "valid") return null;
  const active = prior.view.field.active, completed = next.view.field.active;
  if (!active || active.view.hunt?.phase !== "decision" || completed?.contractId !== active.contractId ||
      completed.view.hunt?.phase !== "down") return null;
  const hunt = earthFieldContract(active.contractId, active.view.argosDuel)?.hunt;
  if (!hunt?.duel?.defenselessAtDecision) return null;
  const traceId = `earth-disarmed:${active.contractId}:${after.orders.length}`;
  if ([previous.tribunalV147, requested.tribunalV147].some(tribunal =>
    tribunal?.infractions.some(infraction => infraction.traces.some(trace => trace.id === traceId)))) return null;
  return {
    kind: "kill-defenseless-or-unworthy", jurisdiction: "internal", recordedAt: requested.updatedAt,
    source: { owner: "earth-duel-v171" },
    witnesses: [], traces: [{
      id: traceId, kind: "mask-recording", shows: "act",
      label: `${hunt.target} : arme lâchée avant le coup mortel. Relevé de ton masque.`,
    }],
  };
}
