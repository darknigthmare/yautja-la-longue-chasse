import source from '../data/homeworldClanCastingV115.json';

export interface HomeworldClanNpcSourceV115 {
  readonly id: string;
  readonly npcId: string;
  readonly regionId: string;
  readonly clanId: string;
  readonly sourceIdentityId: string;
  readonly sourceRole: 'Chefs de clan';
  readonly sourceArchive: 'YAUTJA_V5_10_CLANS_190_PNJ.zip';
  readonly sourcePath: string;
  readonly pixelPolicy: 'original-bytes-preserved';
  readonly role: 'clan-representative';
  readonly fallbackRole: 'herald';
  readonly actorIdentityStatus: 'original-project-civic-host';
  readonly lifeStage: 'adult';
  readonly morphotypeId: 'classic-yautja';
  readonly src: string;
  readonly sourceWidth: number;
  readonly sourceHeight: number;
  readonly sha256: string;
  readonly alphaBounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly pivot: { readonly x: number; readonly y: number };
  readonly bodyTopY: number;
  readonly soleY: number;
  readonly bodyHeightPixels: number;
  readonly heightWorld: number;
  readonly nativeFacing: 1;
  readonly status: 'ready';
  readonly motionStatus: 'single-pose-static';
  readonly anchorMethod: 'alpha16-and-visual-estimate';
  readonly canonicalFidelity: 'not-certified-1-to-1';
}
export interface HomeworldClanCastingCatalogueV115 {
  readonly profiles: readonly HomeworldClanNpcSourceV115[];
  readonly rejected: readonly { readonly id: string; readonly reason: string }[];
}

const clanByRegion = new Map<string, string>(source.clans.map(clan => [clan.regionId, clan.clanId]));
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object';
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const nonEmpty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

function refusal(value: unknown): string | null {
  if (!object(value)) return 'invalid-record';
  if (!nonEmpty(value.regionId) || !nonEmpty(value.clanId) || clanByRegion.get(value.regionId) !== value.clanId) return 'clan-region-mismatch';
  if (value.npcId !== value.regionId + ':service:hall') return 'unbound-actor';
  if (value.sourceIdentityId !== value.clanId + '--clan-leaders-01' || value.sourceRole !== 'Chefs de clan'
    || value.role !== 'clan-representative' || value.fallbackRole !== 'herald'
    || value.actorIdentityStatus !== 'original-project-civic-host') return 'identity-or-role-mismatch';
  if (value.sourceArchive !== 'YAUTJA_V5_10_CLANS_190_PNJ.zip'
    || value.sourcePath !== 'sprites/' + value.clanId + '/clan-leaders-01.png'
    || value.pixelPolicy !== 'original-bytes-preserved') return 'invalid-provenance';
  if (value.lifeStage !== 'adult' || value.morphotypeId !== 'classic-yautja') return 'incompatible-body';
  if (!nonEmpty(value.sha256) || !/^[a-f0-9]{64}$/.test(value.sha256)
    || value.src !== '/game/imports/v85/library/' + value.sha256 + '.png'
    || value.id !== 'import-v85:clans-v5:' + value.clanId + '-clan-leaders-01:' + value.sha256.slice(0, 12)) return 'invalid-source';
  if (!finite(value.sourceWidth) || !Number.isInteger(value.sourceWidth) || value.sourceWidth <= 0
    || !finite(value.sourceHeight) || !Number.isInteger(value.sourceHeight) || value.sourceHeight <= 0) return 'invalid-source-dimensions';
  const bounds = value.alphaBounds, pivot = value.pivot;
  if (!object(bounds) || !finite(bounds.x) || !finite(bounds.y) || !finite(bounds.width) || !finite(bounds.height)
    || bounds.x < 0 || bounds.y < 0 || bounds.width <= 0 || bounds.height <= 0
    || bounds.x + bounds.width > value.sourceWidth || bounds.y + bounds.height > value.sourceHeight) return 'invalid-alpha-bounds';
  if (!object(pivot) || !finite(pivot.x) || !finite(pivot.y)
    || pivot.x < bounds.x || pivot.x > bounds.x + bounds.width || pivot.y < bounds.y || pivot.y > bounds.y + bounds.height) return 'invalid-pivot';
  if (!finite(value.bodyTopY) || !finite(value.soleY) || !finite(value.bodyHeightPixels)
    || value.bodyTopY < bounds.y || value.soleY > bounds.y + bounds.height || value.bodyTopY >= value.soleY
    || value.soleY !== pivot.y || value.bodyHeightPixels !== value.soleY - value.bodyTopY) return 'invalid-body-metrics';
  if (!finite(value.heightWorld) || value.heightWorld <= 0 || value.nativeFacing !== 1) return 'invalid-placement';
  if (value.status !== 'ready' || value.motionStatus !== 'single-pose-static'
    || value.anchorMethod !== 'alpha16-and-visual-estimate'
    || value.canonicalFidelity !== 'not-certified-1-to-1') return 'unsupported-status';
  return null;
}

/** File bytes and alpha bounds are measured by the offline audit. Anatomical
 * head/sole sockets are documented visual estimates, not canonical art review.
 * Duplicate sources or actors fail closed rather than borrowing another clan. */
export function compileHomeworldClanCastingV115(records: readonly unknown[]): HomeworldClanCastingCatalogueV115 {
  const rejected: { id: string; reason: string }[] = [];
  const candidates: HomeworldClanNpcSourceV115[] = [];
  for (const record of records) {
    const reason = refusal(record);
    if (reason) {
      rejected.push({ id: object(record) && nonEmpty(record.id) ? record.id : '(unnamed)', reason });
      continue;
    }
    candidates.push(record as unknown as HomeworldClanNpcSourceV115);
  }
  const counts = new Map<string, number>();
  for (const record of candidates) for (const key of [record.npcId, record.src]) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const profiles = candidates.filter(record => {
    if ((counts.get(record.npcId) ?? 0) > 1 || (counts.get(record.src) ?? 0) > 1) {
      rejected.push({ id: record.id, reason: 'duplicate-actor-or-source' });
      return false;
    }
    return true;
  });
  return { profiles, rejected };
}

export const HOMEWORLD_CLAN_CASTING_CATALOGUE_V115 = compileHomeworldClanCastingV115(source.bindings);
export const HOMEWORLD_CLAN_NPC_SOURCES_V115 = HOMEWORLD_CLAN_CASTING_CATALOGUE_V115.profiles;
const sourceByNpcId = new Map(HOMEWORLD_CLAN_NPC_SOURCES_V115.map(profile => [profile.npcId, profile]));

/** Both actor and region must match an authored binding. A profession label,
 * another clan's hall, a named canonical person or a royal source is no match. */
export function homeworldClanNpcSourceV115(npcId: string, regionId: string): HomeworldClanNpcSourceV115 | null {
  const profile = sourceByNpcId.get(npcId);
  return profile?.regionId === regionId ? profile : null;
}
