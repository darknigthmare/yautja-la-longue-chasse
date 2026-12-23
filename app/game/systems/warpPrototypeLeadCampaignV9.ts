import type { SaveGame } from '../types';
import type { ChronicleAccessContext } from './clanChronicle';
import { activeLifeActivityV2 } from './lifeActivitiesV2';
import { lifePathRetiredV1 } from './lifePathsV1';
import { firstInterstellarInFlightV173 } from './firstInterstellarV173';
import { shipReceiptV161 } from './shipReceiptV161';
import { createWarpEpochsV165, warpAccessContextFromSaveV165 } from './warpEpochsV165';
import { mergeLegacyTantalusV167 } from './tantalusV164';
import { isWarpPrototypeLeadSuccessorV9, type WarpPrototypeLeadContextV9 } from './warpPrototypeLeadV9';

/** One campaign-derived access projection shared by the scene and storage.
 * Existing notes remain readable when their author cannot act. */
export function warpPrototypeLeadContextV9(save: SaveGame, ship: ChronicleAccessContext): WarpPrototypeLeadContextV9 {
  const merged = mergeLegacyTantalusV167(save.warpEpochsV165, save.tantalusV164, save.createdAt);
  const blockedReason = save.hardcoreV155?.death || save.blackGodV162?.sacrifice || save.exileFinaleV1?.lastHunt || lifePathRetiredV1(save)
    ? 'Cette chronique est close. Le relevé reste consultable.'
    : save.justice?.detention
      ? 'La détention doit être résolue avant de rejoindre l’Observatoire ou de repartir avec ta coque.'
    : activeLifeActivityV2(save)
      ? 'Termine ou suspends le parcours de vie engagé avant de rejoindre l’Observatoire.'
      : save.amengiCampaignV1?.activeRun || save.reserveHuntV1?.active ||
          save.reserveCaptureExpeditionV2 && save.reserveCaptureExpeditionV2.status !== 'settled'
        ? 'Termine la chasse ou l’expédition engagée avant de rejoindre l’Observatoire.'
      : save.spaceRoutesV159?.trip || save.planetArrival || save.planetArrivalRun || save.spaceBoardingResumeV4 ||
          firstInterstellarInFlightV173(save.firstInterstellarV173, save.createdAt)
        ? 'Achève le déplacement engagé avant de rejoindre l’Observatoire.'
        : merged.state?.activeWarpTripId || merged.pendingLegacy
          ? 'Reviens par le retour réservé avant de rejoindre l’Observatoire.'
          : undefined;
  return { ...warpAccessContextFromSaveV165(save, ship),
    ownerCreatedAt: save.createdAt, hullInstanceId: shipReceiptV161(save).receipt?.instanceId ?? null,
    ...(blockedReason ? { blockedReason } : {}) };
}

/** A field command advances one exact journal revision and no other activity.
 * The established V167 legacy import is the sole permitted companion change. */
export function warpPrototypeLeadWriteAllowedV9(
  previous: SaveGame, requested: SaveGame, ship: ChronicleAccessContext,
): boolean {
  const before = previous.warpEpochsV165?.prototypeLeadV9;
  const after = requested.warpEpochsV165?.prototypeLeadV9;
  if (JSON.stringify(before) === JSON.stringify(after)) return true;
  if (previous.createdAt !== requested.createdAt ||
      !isWarpPrototypeLeadSuccessorV9(before, after, warpPrototypeLeadContextV9(previous, ship))) return false;
  const merged = mergeLegacyTantalusV167(previous.warpEpochsV165, previous.tantalusV164, previous.createdAt);
  const base = merged.state ?? previous.warpEpochsV165 ?? createWarpEpochsV165(previous.createdAt);
  const expected: SaveGame = { ...previous, warpEpochsV165: { ...base, prototypeLeadV9: after },
    ...(merged.importedLegacy ? { tantalusV164: null } : {}) };
  const relevant = (save: SaveGame) => {
    const { updatedAt: _updatedAt, settings: _settings, ...rest } = save;
    void _updatedAt; void _settings;
    return { ...rest, profile: { ...rest.profile, playTimeSeconds: 0 } };
  };
  const canonical = (value: unknown): unknown => Array.isArray(value) ? value.map(canonical)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
        .map(([key, item]) => [key, canonical(item)]))
      : value;
  return JSON.stringify(canonical(relevant(expected))) === JSON.stringify(canonical(relevant(requested)));
}

