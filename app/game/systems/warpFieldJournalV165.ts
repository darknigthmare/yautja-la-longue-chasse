import { W05_AIRFIELD_BRANCH, W05_AIRFIELD_STAGES } from "./warpAirfieldW05";
import { WGB_GREYBACK_STAGES } from "./warpGreybackWGB";

export interface WarpFieldRule<S extends string = string> {
  readonly branch: "W-05" | "W-GB";
  readonly marker: string;
  readonly stages: readonly S[];
}

export interface WarpFieldRecord<S extends string = string> {
  tripId: string;
  stage: S;
}

export const W05_AIRFIELD_JOURNAL = {
  branch: W05_AIRFIELD_BRANCH,
  marker: "w05-airfield",
  stages: W05_AIRFIELD_STAGES,
} as const satisfies WarpFieldRule;

export const WGB_GREYBACK_JOURNAL = {
  branch: "W-GB",
  marker: "wgb-greyback",
  stages: WGB_GREYBACK_STAGES,
} as const satisfies WarpFieldRule;

export const WARP_FIELD_JOURNALS: readonly WarpFieldRule[] = [W05_AIRFIELD_JOURNAL, WGB_GREYBACK_JOURNAL];

const TRIP_ID = /^warp-trip-[1-9]\d*$/;

export function readWarpFieldRecord<S extends string>(rule: WarpFieldRule<S>, value: unknown): WarpFieldRecord<S> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).length !== 2) return undefined;
  const { tripId, stage } = value as Record<string, unknown>;
  if (typeof tripId !== "string" || !TRIP_ID.test(tripId) || typeof stage !== "string") return undefined;
  const knownStage = rule.stages.find(step => step === stage);
  return knownStage ? { tripId, stage: knownStage } : undefined;
}

export function warpFieldEvent(tripId: string, rule: WarpFieldRule, stage: string): string {
  return `trip:${tripId}:${rule.marker}:${stage}`;
}

interface FieldVisitView {
  visits: number;
  fieldSurvey?: WarpFieldRecord;
}

interface FieldLedgerContext {
  activeTripId: unknown;
  activeBranch: unknown;
  moduleInstalled: boolean;
  tripCount: number;
  visits: Partial<Record<WarpFieldRule["branch"], FieldVisitView>>;
}

export function isWarpFieldLedgerV165(eventIds: readonly string[], context: FieldLedgerContext): boolean {
  const allFieldTrips = new Set<string>();
  for (const rule of WARP_FIELD_JOURNALS) {
    const byTrip = new Map<string, { stage: string; index: number }[]>();
    for (const [index, event] of eventIds.entries()) {
      const [prefix, tripId, marker, stage, ...extra] = event.split(":");
      if (marker !== rule.marker) continue;
      if (prefix !== "trip" || extra.length || !TRIP_ID.test(tripId) || !rule.stages.includes(stage) ||
          Number(tripId.slice(10)) > context.tripCount) return false;
      const steps = byTrip.get(tripId) ?? [];
      steps.push({ stage, index });
      byTrip.set(tripId, steps);
    }

    const visit = context.visits[rule.branch];
    if (byTrip.size > (visit?.visits ?? 0) || (byTrip.size > 0 && !context.moduleInstalled)) return false;
    let report: WarpFieldRecord | undefined;
    for (const [tripId, steps] of byTrip) {
      if (allFieldTrips.has(tripId)) return false;
      allFieldTrips.add(tripId);
      const departure = eventIds.indexOf(`trip:${tripId}:depart`);
      const arrival = eventIds.indexOf(`trip:${tripId}:return`);
      if (departure === -1 || steps.some((step, index) => step.stage !== rule.stages[index] || step.index <= departure)) return false;

      const last = steps[steps.length - 1];
      if (last.stage === "returned") {
        if (report || context.activeTripId === tripId || arrival <= (steps[steps.length - 2]?.index ?? departure) ||
            arrival >= last.index) return false;
        report = { tripId, stage: last.stage };
      } else if (arrival === -1) {
        if (report || context.activeTripId !== tripId || context.activeBranch !== rule.branch) return false;
        report = { tripId, stage: last.stage };
      } else if (arrival <= last.index || context.activeTripId === tripId) return false;
    }
    if (visit?.fieldSurvey?.stage !== report?.stage || visit?.fieldSurvey?.tripId !== report?.tripId) return false;
  }
  return true;
}
