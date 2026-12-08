import manifest from './data/hunterOfficialPartArtV215.json';

export interface HunterOfficialPartArtStudyV215 {
  readonly referenceId: string;
  readonly label: string;
  readonly slot: string;
  readonly src: string;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
  readonly sourceGitBlob: string;
  readonly crop: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  /** Preview centre only; no anatomical socket for an equipable rig is inferred. */
  readonly previewPivot: { readonly x: number; readonly y: number };
  readonly sourceUrl: string;
  readonly studyNote?: string;
  readonly status: 'generated-study';
  readonly rigReady: false;
  readonly humanArtValidated: false;
  readonly canonicalFidelity: 'not-certified-1-to-1';
}
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const positive = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0;
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const bounded = (value: unknown, maximum: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maximum;

/** Exact source-reference binding for visual studies only. Missing, duplicate or
 * invalid records fail closed. These previews cannot equip a body, grant an
 * item, certify an unseen angle or change the official reference catalogue. */
export function compileHunterOfficialPartArtStudiesV215(records: readonly unknown[]): readonly HunterOfficialPartArtStudyV215[] {
  const valid: HunterOfficialPartArtStudyV215[] = [];
  for (const value of records) {
    if (!object(value) || !text(value.referenceId) || !text(value.label) || !text(value.slot)
      || typeof value.src !== 'string' || !/^\/(?:game\/customisation\/parts\/v215|assets\/produced-customisation)\/[a-z0-9-]+\.png$/.test(value.src)
      || !positive(value.sourceWidth) || !positive(value.sourceHeight)
      || typeof value.sourceGitBlob !== 'string' || !/^[a-f0-9]{40}$/.test(value.sourceGitBlob)
      || typeof value.sourceUrl !== 'string' || !/^https:\/\/store\.necaonline\.com\//.test(value.sourceUrl)
      || value.status !== 'generated-study' || value.rigReady !== false || value.humanArtValidated !== false
      || value.canonicalFidelity !== 'not-certified-1-to-1') continue;
    if (value.studyNote !== undefined && !text(value.studyNote)) continue;
    const c = value.crop, p = value.previewPivot;
    if (!object(c) || !Number.isInteger(c.x) || !Number.isInteger(c.y) || !positive(c.width) || !positive(c.height)
      || !bounded(c.x, value.sourceWidth - c.width) || !bounded(c.y, value.sourceHeight - c.height)
      || !object(p) || !bounded(p.x, c.width) || !bounded(p.y, c.height)) continue;
    valid.push(value as unknown as HunterOfficialPartArtStudyV215);
  }
  const counts = new Map<string, number>();
  for (const value of valid) counts.set(value.referenceId, (counts.get(value.referenceId) ?? 0) + 1);
  return Object.freeze(valid.filter(value => counts.get(value.referenceId) === 1));
}
export const HUNTER_OFFICIAL_PART_ART_STUDIES_V215 = compileHunterOfficialPartArtStudiesV215(manifest.studies);
const byReference = new Map(HUNTER_OFFICIAL_PART_ART_STUDIES_V215.map(value => [value.referenceId, value]));
export function hunterOfficialPartArtStudyV215(referenceId: string): HunterOfficialPartArtStudyV215 | null {
  return byReference.get(referenceId) ?? null;
}
