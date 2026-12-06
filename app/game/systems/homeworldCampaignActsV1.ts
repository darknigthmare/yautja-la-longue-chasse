import rawData from "../data/homeworldCampaignActsV1.json";
import type { HomeworldProgress } from "./homeworld";

/**
 * Homeworld campaign in five acts (V1).
 *
 * Implements the 2026-12-06 decision "make the five recovered acts playable as
 * a campaign layer over the existing hub and the regional hunts". The act
 * titles and intents are the recovered outline `HOMEWORLD_CAMPAIGN_ACTS`
 * (systems/homeworld.ts); the ordered steps, names and texts live in
 * `app/game/data/homeworldCampaignActsV1.json` and are original to this game.
 *
 * Three kinds of step:
 * - `city`: completed by an existing city scene (evidence, expedition report,
 *   first audience, a stage of the counter-inquiry). Never stored: it is read
 *   from the live homeworld progress.
 * - `hunt`: a regional hunt played on the real-time engine with a campaign
 *   briefing (`createHomeworldRegionHuntV1({ campaignStepId })`). Completed
 *   only by a taken trophy in its own region, within its dishonour limit,
 *   while it is the current step.
 * - `choice`: a decision among the step's options, kept once made.
 *
 * State machine: the steps of all acts form one ordered list; the current step
 * is the first incomplete one, the act holding it is `current`, earlier acts
 * are `done`, later ones `locked`. The last step is the verdict on the
 * Porte-Cendres (duel, capture or public exposure); no step crowns anyone.
 *
 * Save: optional `save.homeworld.campaignActsV1` (normalised by
 * `normalizeHomeworldProgress`, like `regionHuntsV1`). Old saves have no field
 * and nothing migrates. Act rewards are recorded titles shown in the panel;
 * they do not grant honour, marks or a mount (the mount pass reads the
 * "licence-des-enclos" reward).
 *
 * Pure: no React, storage, clock or randomness; callers pass `at`.
 *
 * @example
 * const status = homeworldCampaignStatusV1(save.homeworld);
 * const stepId = homeworldCampaignHuntStepForRegionV1(save.homeworld, "ash-marches");
 */

export type HomeworldCampaignStepKindV1 = "city" | "hunt" | "choice";
export type HomeworldCampaignCityRequirementV1 =
  | { kind: "evidence"; id: string }
  | { kind: "expedition"; regionId: "ash-marches" | "glass-desert" }
  | { kind: "audience" }
  | { kind: "inquiry"; stage: "convoy" | "archives" | "approach" | "followup" | "audience" };
export interface HomeworldCampaignOptionV1 { id: string; label: string; consequence: string }
export interface HomeworldCampaignStepDefV1 {
  id: string; kind: HomeworldCampaignStepKindV1; title: string; hint: string;
  requires?: HomeworldCampaignCityRequirementV1;
  regionId?: string; maxDishonour?: number; alphaTitle?: string; lead?: string; objective?: string;
  options?: HomeworldCampaignOptionV1[]; final?: boolean;
}
export interface HomeworldCampaignRewardV1 { id: string; label: string; description: string }
export interface HomeworldCampaignActDefV1 {
  id: string; title: string; summary: string; reward: HomeworldCampaignRewardV1; steps: HomeworldCampaignStepDefV1[];
}
interface CampaignData { version: number; acts: HomeworldCampaignActDefV1[] }

/** Parsed campaign data. Treat as read-only. */
export const HOMEWORLD_CAMPAIGN_ACTS_DATA_V1 = rawData as unknown as CampaignData;
const D = HOMEWORLD_CAMPAIGN_ACTS_DATA_V1;

/** One stored step: a hunt (seed, dishonour) or a choice (option id). */
export type HomeworldCampaignEntryV1 =
  | { at: string; seed: number; dishonour: number }
  | { at: string; choice: string };
/** Optional ledger `save.homeworld.campaignActsV1`. */
export interface HomeworldCampaignActsV1 { version: 1; steps: Record<string, HomeworldCampaignEntryV1> }

/** The homeworld progress fields the campaign reads. */
export type HomeworldCampaignProgressV1 = Pick<HomeworldProgress, "evidenceIds" | "expeditions" | "audienceOutcome" | "inquiry"> & {
  campaignActsV1?: unknown;
};

export interface HomeworldCampaignStepStatusV1 {
  id: string; kind: HomeworldCampaignStepKindV1; title: string; hint: string;
  status: "done" | "current" | "locked"; regionId: string | null; choice: string | null;
}
export interface HomeworldCampaignActStatusV1 {
  id: string; title: string; summary: string; status: "done" | "current" | "locked";
  reward: HomeworldCampaignRewardV1; steps: HomeworldCampaignStepStatusV1[];
}
export interface HomeworldCampaignStatusV1 {
  acts: HomeworldCampaignActStatusV1[];
  /** The next step to play; null once the verdict is recorded. */
  current: { actId: string; stepId: string; kind: HomeworldCampaignStepKindV1; regionId: string | null } | null;
  /** Option ids of the decisions taken, by step id. */
  choices: Record<string, string>;
  /** The final decision, or null. */
  verdict: string | null;
  rewards: HomeworldCampaignRewardV1[];
  complete: boolean;
}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EVIDENCE = ["suspect-trophy", "memory-register", "undercity-testimony"];
const EXPEDITIONS = ["ash-marches", "glass-desert"];
const STAGES = ["convoy", "archives", "approach", "followup", "audience"];
const MAX_TIMESTAMP = 40;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isTimestamp = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= MAX_TIMESTAMP && Number.isFinite(Date.parse(value));
const isSeed = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
const steps = (data: CampaignData = D) => data.acts.flatMap((act) => act.steps.map((step) => ({ act, step })));
const stepDef = (stepId: unknown) => steps().find((entry) => entry.step.id === stepId);

/**
 * Check the campaign data. Pass `regionIds` (regions with an authored hunt) to
 * check hunt regions; defaults to the region ids the campaign itself uses.
 * Returns human-readable errors; empty means usable. Never throws.
 */
export function validateHomeworldCampaignActsDataV1(data: unknown = rawData,
  regionIds: readonly string[] = HOMEWORLD_CAMPAIGN_HUNT_REGIONS_V1): readonly string[] {
  const errors: string[] = [];
  try {
    const d = data as CampaignData;
    if (d.version !== 1) errors.push("version must be 1");
    if (!Array.isArray(d.acts) || d.acts.length !== 5) errors.push("exactly five acts are required");
    const seen = new Set<string>();
    for (const act of d.acts) {
      if (!ID.test(act.id) || !act.title?.trim() || !act.summary?.trim()) errors.push(`act ${act.id}: id, title and summary are required`);
      if (!ID.test(act.reward?.id ?? "") || !act.reward.label?.trim() || !act.reward.description?.trim()) errors.push(`act ${act.id}: reward is invalid`);
      if (!act.steps?.length) errors.push(`act ${act.id}: needs steps`);
      for (const step of act.steps ?? []) {
        const at = `step ${step.id}`;
        if (!ID.test(step.id)) errors.push(`${at}: id must be kebab-case ASCII`);
        if (seen.has(step.id)) errors.push(`${at}: duplicate step`);
        seen.add(step.id);
        if (!step.title?.trim() || !step.hint?.trim()) errors.push(`${at}: title and hint are required`);
        if (step.kind === "city") {
          const r = step.requires;
          const valid = r && ((r.kind === "evidence" && EVIDENCE.includes(r.id)) || (r.kind === "expedition" && EXPEDITIONS.includes(r.regionId)) ||
            r.kind === "audience" || (r.kind === "inquiry" && STAGES.includes(r.stage)));
          if (!valid) errors.push(`${at}: unknown city requirement ${r?.kind === "evidence" ? `evidence ${r.id}` : JSON.stringify(r)}`);
        } else if (step.kind === "hunt") {
          if (!regionIds.includes(step.regionId ?? "")) errors.push(`${at}: region ${step.regionId} has no hunt`);
          if (!(Number.isInteger(step.maxDishonour) && (step.maxDishonour as number) >= 0)) errors.push(`${at}: maxDishonour must be a non-negative integer`);
          if (!step.alphaTitle?.trim() || !step.lead?.trim() || !step.objective?.trim()) errors.push(`${at}: alphaTitle, lead and objective are required`);
        } else if (step.kind === "choice") {
          if (!step.options?.length || step.options.length < 2) errors.push(`${at}: a choice needs options`);
          const ids = new Set((step.options ?? []).map((option) => option.id));
          if (ids.size !== (step.options ?? []).length || (step.options ?? []).some((option) => !ID.test(option.id) || !option.label?.trim() || !option.consequence?.trim())) {
            errors.push(`${at}: options are invalid`);
          }
        } else errors.push(`${at}: kind must be city, hunt or choice`);
      }
    }
    const last = d.acts.at(-1)?.steps.at(-1);
    if (!(last?.kind === "choice" && last.final === true)) errors.push("the campaign must end on the final choice");
  } catch (error) {
    errors.push(`data could not be read: ${error instanceof Error ? error.message : "unknown"}`);
  }
  return errors;
}

/** Regions the campaign sends the hunter to, in step order (with repeats removed). */
export const HOMEWORLD_CAMPAIGN_HUNT_REGIONS_V1: readonly string[] = [...new Set(steps()
  .filter(({ step }) => step.kind === "hunt").map(({ step }) => step.regionId as string))];

function normalizeEntry(step: HomeworldCampaignStepDefV1, value: unknown): HomeworldCampaignEntryV1 | null {
  if (!isRecord(value) || !isTimestamp(value.at)) return null;
  const keys = Object.keys(value).sort().join(",");
  if (step.kind === "hunt") {
    if (keys !== "at,dishonour,seed" || !isSeed(value.seed)) return null;
    const dishonour = value.dishonour;
    if (!(typeof dishonour === "number" && Number.isInteger(dishonour) && dishonour >= 0 && dishonour <= (step.maxDishonour ?? 0))) return null;
    return { at: value.at, seed: value.seed, dishonour };
  }
  if (step.kind === "choice") {
    if (keys !== "at,choice" || !step.options?.some((option) => option.id === value.choice)) return null;
    return { at: value.at, choice: value.choice as string };
  }
  return null;
}

/**
 * Normalise the optional ledger: unknown steps, city steps and malformed or
 * inconsistent entries are dropped. Returns `undefined` when nothing valid
 * remains (the field is then omitted). Never throws.
 */
export function normalizeHomeworldCampaignActsV1(value: unknown): HomeworldCampaignActsV1 | undefined {
  if (!isRecord(value) || value.version !== 1 || !isRecord(value.steps)) return undefined;
  const clean: Record<string, HomeworldCampaignEntryV1> = {};
  for (const { step } of steps()) {
    if (!Object.prototype.hasOwnProperty.call(value.steps, step.id)) continue;
    const entry = normalizeEntry(step, value.steps[step.id]);
    if (entry) clean[step.id] = entry;
  }
  return Object.keys(clean).length ? { version: 1, steps: clean } : undefined;
}

function cityDone(progress: HomeworldCampaignProgressV1, requirement: HomeworldCampaignCityRequirementV1 | undefined): boolean {
  if (!requirement) return false;
  const inquiry = progress.inquiry;
  switch (requirement.kind) {
    case "evidence": return Array.isArray(progress.evidenceIds) && progress.evidenceIds.includes(requirement.id as never);
    case "expedition": return Boolean(progress.expeditions?.[requirement.regionId]);
    case "audience": return Boolean(progress.audienceOutcome);
    case "inquiry":
      return requirement.stage === "convoy" ? inquiry?.convoyReviewed === true
        : requirement.stage === "archives" ? inquiry?.archiveReviewed === true
          : requirement.stage === "approach" ? Boolean(inquiry?.approach)
            : requirement.stage === "followup" ? inquiry?.followupVerified === true
              : inquiry?.audienceFiled === true;
    default: return false;
  }
}

/**
 * Where the campaign stands: every act and step with its status, the current
 * step, the decisions taken, the verdict and the rewards of completed acts.
 * Pure; never throws on malformed progress.
 */
export function homeworldCampaignStatusV1(progress: HomeworldCampaignProgressV1): HomeworldCampaignStatusV1 {
  const ledger = normalizeHomeworldCampaignActsV1(progress?.campaignActsV1)?.steps ?? {};
  const done = (step: HomeworldCampaignStepDefV1) => step.kind === "city" ? cityDone(progress, step.requires) : Boolean(ledger[step.id]);
  let current: HomeworldCampaignStatusV1["current"] = null;
  const choices: Record<string, string> = {};
  const rewards: HomeworldCampaignRewardV1[] = [];
  const acts = D.acts.map((act): HomeworldCampaignActStatusV1 => {
    const stepStatuses = act.steps.map((step): HomeworldCampaignStepStatusV1 => {
      const entry = ledger[step.id];
      const choice = entry && "choice" in entry ? entry.choice : null;
      let status: HomeworldCampaignStepStatusV1["status"] = "locked";
      if (!current && done(step)) {
        status = "done";
        if (choice) choices[step.id] = choice;
      } else if (!current) {
        status = "current";
        current = { actId: act.id, stepId: step.id, kind: step.kind, regionId: step.regionId ?? null };
      }
      return { id: step.id, kind: step.kind, title: step.title, hint: step.hint, status, regionId: step.regionId ?? null, choice: status === "done" ? choice : null };
    });
    const status = stepStatuses.every((step) => step.status === "done") ? "done"
      : stepStatuses.some((step) => step.status === "current") ? "current" : "locked";
    if (status === "done") rewards.push({ ...act.reward });
    return { id: act.id, title: act.title, summary: act.summary, status, reward: { ...act.reward }, steps: stepStatuses };
  });
  const finalStep = D.acts.at(-1)?.steps.at(-1);
  const verdict = finalStep ? choices[finalStep.id] ?? null : null;
  return { acts, current, choices, verdict, rewards, complete: current === null };
}

/** The current hunt step if it takes place in `regionId`, otherwise null. */
export function homeworldCampaignHuntStepForRegionV1(progress: HomeworldCampaignProgressV1, regionId: unknown): string | null {
  const current = homeworldCampaignStatusV1(progress).current;
  return current?.kind === "hunt" && current.regionId === regionId ? current.stepId : null;
}

/** What a campaign hunt step changes in its regional hunt; null for any other id. */
export function homeworldCampaignHuntBriefingV1(stepId: unknown): {
  stepId: string; actId: string; actTitle: string; stepTitle: string; regionId: string;
  alphaTitle: string; lead: string; objective: string; maxDishonour: number;
} | null {
  const entry = stepDef(stepId);
  if (!entry || entry.step.kind !== "hunt") return null;
  const { act, step } = entry;
  return { stepId: step.id, actId: act.id, actTitle: act.title, stepTitle: step.title, regionId: step.regionId as string,
    alphaTitle: step.alphaTitle as string, lead: step.lead as string, objective: step.objective as string,
    maxDishonour: step.maxDishonour as number };
}

export interface HomeworldCampaignWriteV1 {
  ok: boolean;
  /** French line for the hunter. */
  message: string;
  /** The ledger to persist when `ok`; undefined otherwise. */
  ledger?: HomeworldCampaignActsV1;
}

function write(progress: HomeworldCampaignProgressV1, stepId: string, entry: HomeworldCampaignEntryV1): HomeworldCampaignActsV1 {
  const previous = normalizeHomeworldCampaignActsV1(progress.campaignActsV1);
  return { version: 1, steps: { ...(previous?.steps ?? {}), [stepId]: entry } };
}

/**
 * Take a decision on the current choice step. Refused (ok false, no ledger)
 * when the step is not current, not a choice, or the option is unknown.
 */
export function chooseHomeworldCampaignStepV1(progress: HomeworldCampaignProgressV1, stepId: string, optionId: string, at: string): HomeworldCampaignWriteV1 {
  const entry = stepDef(stepId);
  if (!entry || entry.step.kind !== "choice") return { ok: false, message: "Cette décision n’existe pas dans la campagne." };
  if (homeworldCampaignStatusV1(progress).current?.stepId !== stepId) return { ok: false, message: "Cette décision n’est pas encore, ou plus, à prendre." };
  const option = entry.step.options?.find((item) => item.id === optionId);
  if (!option) return { ok: false, message: "Ce choix n’est pas proposé." };
  if (!isTimestamp(at)) return { ok: false, message: "Horodatage invalide : rien n’est consigné." };
  return { ok: true, message: option.consequence, ledger: write(progress, stepId, { at, choice: option.id }) };
}

/**
 * Fold a regional hunt result into the current campaign hunt step. Refused when
 * the step is not current, the region differs, the trophy was not taken or the
 * dishonour exceeds the step's limit; the regional ledger still records the hunt.
 */
export function recordHomeworldCampaignHuntV1(
  progress: HomeworldCampaignProgressV1, stepId: string,
  result: { regionId: string; outcome: string; dishonour: number } | null | undefined,
  hunt: { seed: number; at: string },
): HomeworldCampaignWriteV1 {
  const entry = stepDef(stepId);
  if (!entry || entry.step.kind !== "hunt" || !result) return { ok: false, message: "Aucune étape de campagne n’attendait cette chasse." };
  const step = entry.step;
  if (homeworldCampaignStatusV1(progress).current?.stepId !== stepId) return { ok: false, message: "Cette étape de campagne n’est pas la suivante." };
  if (result.regionId !== step.regionId) return { ok: false, message: "Cette chasse n’a pas eu lieu dans la région de l’étape." };
  if (!isSeed(hunt.seed) || !isTimestamp(hunt.at)) return { ok: false, message: "Chasse illisible : rien n’est consigné pour la campagne." };
  if (result.outcome !== "trophy-taken") return { ok: false, message: `${step.title} : le trophée n’a pas été pris ; l’étape reste ouverte.` };
  const dishonour = Number.isFinite(result.dishonour) ? Math.max(0, Math.round(result.dishonour)) : Number.POSITIVE_INFINITY;
  if (dishonour > (step.maxDishonour ?? 0)) {
    return { ok: false, message: `${step.title} : trop de marques de déshonneur (${dishonour} pour ${step.maxDishonour} admise${(step.maxDishonour ?? 0) > 1 ? "s" : ""}) ; l’étape reste ouverte.` };
  }
  return { ok: true, message: `${entry.act.title} · ${step.title} : étape accomplie.`, ledger: write(progress, stepId, { at: hunt.at, seed: hunt.seed, dishonour }) };
}

/** Reward id of Act I that opens mounted trails (read by the mounts pass). */
export const HOMEWORLD_CAMPAIGN_RIDING_LICENCE_V1 = "licence-des-enclos";

/**
 * True once Act I is complete, which grants the « Licence des enclos »: the
 * hunter may ride on regional trails (an accepting mount is still required).
 * Pure; false for absent or malformed progress.
 *
 * @example
 * if (homeworldCampaignHasRidingLicenceV1(save.homeworld)) offerMountedTrail();
 */
export function homeworldCampaignHasRidingLicenceV1(homeworld: HomeworldCampaignProgressV1 | null | undefined): boolean {
  if (!homeworld || typeof homeworld !== "object") return false;
  try {
    return homeworldCampaignStatusV1(homeworld).rewards.some((reward) => reward.id === HOMEWORLD_CAMPAIGN_RIDING_LICENCE_V1);
  } catch {
    return false;
  }
}
