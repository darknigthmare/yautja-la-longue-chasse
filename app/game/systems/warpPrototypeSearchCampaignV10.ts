import type { SaveGame } from '../types';
import type { ChronicleAccessContext } from './clanChronicle';
import { shipReceiptV161 } from './shipReceiptV161';
import { getHunterSocialStandingV1 } from './hunterSocialStandingV1';
import { inspectSpaceRoutesV159 } from './spaceRoutesV159';
import { spaceRescuePlayerPresenceR1EE } from './spaceRescuePresenceR1EE';
import { activeSpaceRescuePresenceR1EF } from './spaceRescuePresenceR1EF';
import { mergeLegacyTantalusV167 } from './tantalusV164';
import { createWarpEpochsV165 } from './warpEpochsV165';
import { warpPrototypeLeadContextV9 } from './warpPrototypeLeadCampaignV9';
import {
  isWarpPrototypeSearchSuccessorV10, warpPrototypeSearchActiveV10, warpPrototypeSearchAccessV10,
  warpPrototypeSearchSourceMatchesV10, type WarpPrototypeSearchContextV10,
} from './warpPrototypeSearchV10';

/** A local sortie needs the current V159 location and the acquired hull. A
 * navigation fallback is never proof that this hunter is already in Oseris. */
export function warpPrototypeSearchContextV10(
  save: SaveGame, ship: ChronicleAccessContext,
): WarpPrototypeSearchContextV10 {
  const lead = warpPrototypeLeadContextV9(save, ship);
  const standing = getHunterSocialStandingV1(save);
  const routes = inspectSpaceRoutesV159(save.spaceRoutesV159, save.createdAt);
  const rescue = spaceRescuePlayerPresenceR1EE(save);
  const location = routes.state?.location;
  const currentSystemId = routes.status === 'valid' && location?.kind === 'system'
    ? location.systemId : null;
  const blockedReason = lead.blockedReason ?? (
    routes.state?.spaceHuntsV4?.active || routes.state?.stationPortV6?.active
      ? 'Reviens de la chasse spatiale ou quitte le port avant de rejoindre Saal.'
      : save.mobilityV1?.active || save.mountRidesV156?.active
        ? 'Ramène le véhicule ou la monture avant de rejoindre ta coque.'
        : save.buriedCradle && ['active', 'suspended'].includes(save.buriedCradle.status)
          ? 'Reviens de l’expédition du Berceau avant de rejoindre ta coque.'
          : !rescue.onPersonalHull || rescue.activeTransfer ||
              activeSpaceRescuePresenceR1EF(save)?.interventionActive
            ? 'Achève le secours et retrouve ta coque personnelle avant cette sortie.'
            : save.clanShipDocking && save.clanShipDocking.status !== 'free-flight' ||
                save.wolfCastle && save.wolfCastle.status !== 'departed'
              ? 'Regagne ta coque et quitte son amarrage avant de rejoindre Saal.'
              : routes.status !== 'valid'
                ? 'Le registre des routes doit confirmer la position de ta coque dans Oseris. Rejoins ce système depuis la carte spatiale avant de partir.'
                : currentSystemId !== 'system-oseris'
                  ? 'Rejoins le système Oseris par une route réelle avant de rechercher la signature dans Saal.'
                  : undefined
  );
  return {
    ownerCreatedAt: save.createdAt, hullInstanceId: lead.hullInstanceId,
    leadRecord: save.warpEpochsV165?.prototypeLeadV9, currentSystemId,
    shipAvailable: lead.personalShip && lead.hullInstanceId !== null,
    councilAllowed: lead.adjutant && standing.clanOfficeAllowed, ...(blockedReason ? { blockedReason } : {}),
  };
}

/** Read-only projection used by navigation and reload. Pausing does not return
 * the hunter to a second scene or release the occupied campaign. */
export function activeWarpPrototypeSearchV10(save: SaveGame): boolean {
  return warpPrototypeSearchActiveV10(save.warpEpochsV165?.prototypeSearchV10, save.createdAt);
}

/** Completed reports remain readable after later travel or retirement. Only
 * an unfinished sortie must still occupy its original system and hull. */
export function warpPrototypeSearchCampaignMatchesV10(save: SaveGame): boolean {
  const raw = save.warpEpochsV165?.prototypeSearchV10;
  if (raw == null) return true;
  const context = warpPrototypeSearchContextV10(save, {
    personalShipAvailable: shipReceiptV161(save).receipt !== null,
  });
  return warpPrototypeSearchSourceMatchesV10(raw, context) &&
    (!activeWarpPrototypeSearchV10(save) || warpPrototypeSearchAccessV10(context, raw) === null);
}

const canonical = (value: unknown): unknown => Array.isArray(value) ? value.map(canonical)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([key, item]) => [key, canonical(item)]))
    : value;
const same = (left: unknown, right: unknown) =>
  JSON.stringify(canonical(left)) === JSON.stringify(canonical(right));
const campaignFacts = (save: SaveGame) => {
  const { updatedAt: _updatedAt, settings: _settings, ...rest } = save;
  void _updatedAt; void _settings;
  return { ...rest, profile: { ...rest.profile, playTimeSeconds: 0 } };
};

/** One exact command, one campaign transaction. An active physical sortie
 * also rejects unrelated writers that would otherwise bypass its UI lock. */
export function warpPrototypeSearchWriteAllowedV10(
  previous: SaveGame, requested: SaveGame, ship: ChronicleAccessContext,
): boolean {
  const before = previous.warpEpochsV165?.prototypeSearchV10;
  const after = requested.warpEpochsV165?.prototypeSearchV10;
  if (same(before, after)) return !activeWarpPrototypeSearchV10(previous) ||
    same(campaignFacts(previous), campaignFacts(requested));
  if (previous.createdAt !== requested.createdAt ||
      !isWarpPrototypeSearchSuccessorV10(before, after, warpPrototypeSearchContextV10(previous, ship))) return false;
  const merged = mergeLegacyTantalusV167(previous.warpEpochsV165, previous.tantalusV164, previous.createdAt);
  const base = merged.state ?? previous.warpEpochsV165 ?? createWarpEpochsV165(previous.createdAt);
  const expected: SaveGame = { ...previous, warpEpochsV165: { ...base, prototypeSearchV10: after },
    ...(merged.importedLegacy ? { tantalusV164: null } : {}) };
  return same(campaignFacts(expected), campaignFacts(requested));
}
