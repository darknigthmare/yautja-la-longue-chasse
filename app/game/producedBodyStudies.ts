import manifest from "./data/producedBodyStudies.json";
import { HUNTER_ALLOWED_BUILDS_V180 } from "./hunterCustomizationV180";
import { HUNTER_MORPHOLOGY_PROFILES_V185 } from "./hunterMorphologyProfilesV185";
import { PHG_BODY_REFERENCES_V177 } from "./phgCustomizationReferencesV177";
import type { HunterAppearance, HunterBodyBuildIdV180, HunterBodyMorphId } from "./types";

/** An independent full-body image is an inspection study, never an animated equipment rig.
 * Profile names denote the visible anatomical side: left faces image-left, right faces image-right.
 */
export type ProducedBodyView = "front" | "three-quarter" | "profile-left" | "profile-right" | "rear";
export type ProducedBodyRole = "neutral-working-template" | "equipped-study";
export type ProducedBodyStudyDisposition = "active" | "archived-noncanonical-clothing" | "archived-reference-mismatch";
interface ProducedBodyStudySource {
  readonly id: string;
  readonly studyId: string;
  readonly label: string;
  readonly bodyMorphId: HunterBodyMorphId;
  readonly buildId: HunterBodyBuildIdV180;
  readonly profileIds: readonly string[];
  readonly phgReferenceIds?: readonly string[];
  readonly matchWithoutProfile: boolean;
  readonly bodyRole: ProducedBodyRole;
  readonly view: ProducedBodyView;
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly sha256: string;
  readonly sourceUrls: readonly string[];
  readonly note: string;
  readonly artStatus: "generated-unvalidated";
  readonly canonicalFidelity: "not-certified-1-to-1";
}
export interface ProducedBodyStudyAsset extends ProducedBodyStudySource {
  readonly phgReferenceIds: readonly string[];
  readonly disposition: ProducedBodyStudyDisposition;
  readonly dispositionReason?: string;
}
export interface ProducedBodyStudy {
  readonly id: string;
  readonly label: string;
  readonly bodyRole: ProducedBodyRole;
  readonly views: readonly ProducedBodyStudyAsset[];
}

export const PRODUCED_BODY_VIEW_LABELS: Readonly<Record<ProducedBodyView, string>> = Object.freeze({
  front: "Face", "three-quarter": "Trois quarts", "profile-left": "Profil gauche",
  "profile-right": "Profil droit", rear: "Dos",
});
const VIEW_ORDER = Object.keys(PRODUCED_BODY_VIEW_LABELS) as ProducedBodyView[];
const object = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9-]*$/.test(value);
const words = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const dimension = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value > 0;
const profiles = new Map(HUNTER_MORPHOLOGY_PROFILES_V185.map(profile => [String(profile.id), profile]));
const phgReferences = new Map(PHG_BODY_REFERENCES_V177.map(reference => [reference.id, reference]));

function validAsset(value: unknown): value is ProducedBodyStudySource {
  if (!object(value) || !id(value.id) || !id(value.studyId) || !words(value.label)
    || !words(value.bodyMorphId) || !Object.hasOwn(HUNTER_ALLOWED_BUILDS_V180, value.bodyMorphId)
    || !HUNTER_ALLOWED_BUILDS_V180[value.bodyMorphId as HunterBodyMorphId].includes(value.buildId as HunterBodyBuildIdV180)
    || !Array.isArray(value.profileIds) || !value.profileIds.every(profileId =>
      typeof profileId === "string" && profiles.get(profileId)?.bodyMorphId === value.bodyMorphId)
    || new Set(value.profileIds).size !== value.profileIds.length
    || (value.phgReferenceIds !== undefined && (!Array.isArray(value.phgReferenceIds)
      || !value.phgReferenceIds.every(referenceId => typeof referenceId === "string"
        && phgReferences.get(referenceId)?.closestRuntimeMorph === value.bodyMorphId)
      || new Set(value.phgReferenceIds).size !== value.phgReferenceIds.length
      || (value.phgReferenceIds.length > 0 && (value.matchWithoutProfile || value.profileIds.length > 0))))
    || typeof value.matchWithoutProfile !== "boolean"
    || (value.bodyRole !== "neutral-working-template" && value.bodyRole !== "equipped-study")
    || !VIEW_ORDER.includes(value.view as ProducedBodyView)
    || value.src !== `/assets/produced-bodies/${value.id}.png`
    || !dimension(value.width) || !dimension(value.height)
    || typeof value.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(value.sha256)
    || !Array.isArray(value.sourceUrls) || !value.sourceUrls.every(url => typeof url === "string" && /^https:\/\//.test(url))
    || !words(value.note) || value.artStatus !== "generated-unvalidated"
    || value.canonicalFidelity !== "not-certified-1-to-1") return false;
  return value.matchWithoutProfile || value.profileIds.length > 0 || (value.phgReferenceIds?.length ?? 0) > 0;
}

/** Reject ambiguous identities and impossible morph/build pairings instead of showing the wrong body. */
export function compileProducedBodyStudies(raw: unknown): readonly ProducedBodyStudyAsset[] {
  if (!object(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.assets)) return [];
  const policies = new Map<string, { disposition: ProducedBodyStudyDisposition; reason: string }>();
  if (raw.studyPolicies !== undefined) {
    if (!Array.isArray(raw.studyPolicies)) return [];
    for (const policy of raw.studyPolicies) {
      if (!object(policy) || !id(policy.studyId) || policies.has(policy.studyId)
        || (policy.disposition !== "archived-noncanonical-clothing" && policy.disposition !== "archived-reference-mismatch")
        || !words(policy.reason)
        || !raw.assets.some(asset => object(asset) && asset.studyId === policy.studyId)) return [];
      policies.set(policy.studyId, { disposition: policy.disposition, reason: policy.reason });
    }
  }
  const counts = new Map<string, number>();
  for (const asset of raw.assets) if (object(asset) && typeof asset.id === "string") {
    counts.set(asset.id, (counts.get(asset.id) ?? 0) + 1);
  }
  const candidates = raw.assets.filter(validAsset).filter(asset => counts.get(asset.id) === 1);
  const invalidStudies = new Set<string>();
  const groups = new Map<string, ProducedBodyStudySource>();
  const views = new Set<string>();
  for (const asset of candidates) {
    const first = groups.get(asset.studyId);
    const key = `${asset.studyId}:${asset.view}`;
    if (views.has(key) || (first && (first.bodyMorphId !== asset.bodyMorphId || first.buildId !== asset.buildId
      || first.bodyRole !== asset.bodyRole || first.label !== asset.label
      || first.matchWithoutProfile !== asset.matchWithoutProfile
      || JSON.stringify([...first.profileIds].sort()) !== JSON.stringify([...asset.profileIds].sort())
      || JSON.stringify([...(first.phgReferenceIds ?? [])].sort()) !== JSON.stringify([...(asset.phgReferenceIds ?? [])].sort())))) {
      invalidStudies.add(asset.studyId);
    }
    groups.set(asset.studyId, asset);
    views.add(key);
  }
  return Object.freeze(candidates.filter(asset => !invalidStudies.has(asset.studyId)).map(asset => Object.freeze({
    ...asset, profileIds: Object.freeze([...asset.profileIds]), sourceUrls: Object.freeze([...asset.sourceUrls]),
    phgReferenceIds: Object.freeze([...(asset.phgReferenceIds ?? [])]),
    disposition: policies.get(asset.studyId)?.disposition ?? "active",
    dispositionReason: policies.get(asset.studyId)?.reason,
  })));
}

export const PRODUCED_BODY_STUDIES = compileProducedBodyStudies(manifest);
export const PRODUCED_BODY_ARCHETYPES = Object.freeze(Object.entries(HUNTER_ALLOWED_BUILDS_V180).flatMap(([morph, builds]) =>
  builds.map(buildId => Object.freeze({ key: `${morph}-${buildId}`, bodyMorphId: morph as HunterBodyMorphId, buildId }))));

/** Named anatomy references never silently borrow another individual's body. */
export function producedBodyStudiesFor(
  appearance: Pick<HunterAppearance, "bodyMorphId" | "bodyBuildIdV180" | "morphologyProfileIdV185" | "phgBodyReferenceIdV177">,
  catalogue: readonly ProducedBodyStudyAsset[] = PRODUCED_BODY_STUDIES,
): readonly ProducedBodyStudy[] {
  const buildId = appearance.bodyBuildIdV180 ?? "balanced";
  const assets = catalogue.filter(asset => asset.disposition === "active"
    && asset.bodyMorphId === appearance.bodyMorphId && asset.buildId === buildId
    && (appearance.phgBodyReferenceIdV177
      ? asset.phgReferenceIds.includes(appearance.phgBodyReferenceIdV177)
      : appearance.morphologyProfileIdV185
        ? asset.profileIds.includes(appearance.morphologyProfileIdV185) : asset.matchWithoutProfile));
  const groups = new Map<string, ProducedBodyStudyAsset[]>();
  for (const asset of assets) groups.set(asset.studyId, [...(groups.get(asset.studyId) ?? []), asset]);
  return [...groups].map(([studyId, studyViews]) => ({ id: studyId, label: studyViews[0].label,
    bodyRole: studyViews[0].bodyRole, views: [...studyViews].sort((a, b) => VIEW_ORDER.indexOf(a.view) - VIEW_ORDER.indexOf(b.view)),
  })).sort((a, b) => Number(b.bodyRole === "equipped-study") - Number(a.bodyRole === "equipped-study"));
}

/** Only real views are selectable; no reflection or generic-body fallback is manufactured. */
export function producedBodyStudyView(study: ProducedBodyStudy, preferredView: ProducedBodyView): ProducedBodyStudyAsset {
  return study.views.find(asset => asset.view === preferredView) ?? study.views[0];
}
