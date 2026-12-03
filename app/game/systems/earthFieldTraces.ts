import type { EarthFieldContract, EarthFieldPoint, EarthFieldView } from "./earthFieldContracts";

export type EarthResidue = "blood" | "body";
export type EarthFieldResidue = EarthFieldPoint & { kind: EarthResidue };
export const EARTH_SOLVENT_DOSES = 2;

export function earthResidueAt(traces: readonly EarthFieldResidue[], point: EarthFieldPoint, kind: EarthResidue) {
  return traces.some(trace => trace.kind === kind && trace.x === point.x && trace.lane === point.lane);
}

export function depositEarthResidue(view: EarthFieldView, point: EarthFieldPoint, kind: EarthResidue): EarthFieldView {
  const traces = view.residue ?? [];
  if (earthResidueAt(traces, point, kind)) return view;
  return { ...view, residue: [...traces, { x: point.x, lane: point.lane, kind }] };
}

export function earthFieldDevices(contract: EarthFieldContract, view: EarthFieldView) {
  return (contract.hazards ?? []).flatMap(hazard => {
    if (!hazard.device || !hazard.until || view.completed.includes(hazard.until)) return [];
    const goal = contract.goals.find(item => item.id === hazard.until);
    return goal ? [{ name: hazard.device, at: goal.at, control: goal.label }] : [];
  });
}
