/** The appearance worn for a sortie is paid/confirmed with its existing launch
 * transaction. It is presentation data only: no inventory, attack or stat is
 * awarded by the cargo card, an acolyte outfit or a renderer. */
import type { GearId, HunterAppearance, Loadout, SaveGame, WeaponId } from '../types';
import { ARMOR_BY_ID, GEAR_BY_ID, WEAPON_BY_ID } from '../data';
import { normalizeHunterAppearanceV146 } from '../save';
import { hunterAppearanceHasMask } from '../userHunterVariants';
import { clearFeralBackpackV253 } from '../hunterFeralBackpackV253';
import { HUNTER_PIECE_IDS_V146 } from '../hunterPiecesV146';
import { appearanceForModeV147 } from './hunterModeAppearanceV147';
import { normalizeCustomizationV146, type CustomizationV146 } from './hunterCustomizationV146';
import { DEFAULT_GAUNTLET_ID_V132, gauntletByIdV132, normalizeGauntletV132 } from './clanWarGauntletCatalogV132';
import { expeditionMember, expeditionMemberAppearance, expeditionMemberLoadout, type ExpeditionMemberId } from './planetInsertion';
import { companionWardrobeAppearanceV21, companionWardrobeForV21, isOriginalYautjaWardrobeEligibleV21 } from './companionWardrobeV21';
import { acolyteBracerAppearanceV24, acolyteBracerForV24 } from './companionBracerV24';
import type { ReserveHuntFieldV1 } from './reserveHuntSimulationV1';

export const RESERVE_PRESENTATION_RULES_V1 = 'loadout-v1' as const;
export interface ReservePlayerPresentationV1 {
  name: string; appearance: HunterAppearance; outfitName: string | null;
  gauntletVariantId: string; heavyWear: CustomizationV146['heavyWear'];
}
export interface ReserveAcolytePresentationV1 {
  id: ExpeditionMemberId; name: string; appearance: HunterAppearance; loadout: Loadout;
}
export interface ReserveHuntPresentationV1 {
  version: 1; rules: typeof RESERVE_PRESENTATION_RULES_V1; runId: string;
  player: ReservePlayerPresentationV1; acolytes: ReserveAcolytePresentationV1[];
}
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
  && [Object.prototype, null].includes(Object.getPrototypeOf(value));
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const nameValid = (value: unknown, limit = 100): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= limit && !/[\x00-\x1f\x7f]/.test(value);
/** Reject executable/non-finite/future import data before invoking the shared
 * normalizer. Real appearances include nested paint, assemblies and mask fits. */
function jsonValue(value: unknown, depth = 0, budget = { remaining: 10000 }): boolean {
  if (depth > 20 || --budget.remaining < 0) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.length <= 2048;
  if (Array.isArray(value)) return value.length <= 1000 && value.every(item => jsonValue(item, depth + 1, budget));
  if (!record(value) || Reflect.ownKeys(value).length !== Object.keys(value).length) return false;
  return Object.keys(value).every(key => !['__proto__', 'constructor', 'prototype'].includes(key)
    && Object.hasOwn(Object.getOwnPropertyDescriptor(value, key) ?? {}, 'value') && jsonValue(value[key], depth + 1, budget));
}
function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((value, index) => sameJson(value, b[index]));
  if (!record(a) || !record(b)) return false;
  return Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(key => Object.hasOwn(b, key) && sameJson(a[key], b[key]));
}
function appearanceValid(value: unknown): value is HunterAppearance {
  return record(value) && jsonValue(value) && sameJson(value, normalizeHunterAppearanceV146(value));
}
function loadoutValid(value: unknown): value is Loadout {
  return record(value) && exact(value, ['armorId', 'weaponIds', 'gearIds']) && typeof value.armorId === 'string' && Object.hasOwn(ARMOR_BY_ID, value.armorId)
    && Array.isArray(value.weaponIds) && value.weaponIds.length === 2 && value.weaponIds.every(id => typeof id === 'string' && Object.hasOwn(WEAPON_BY_ID, id))
    && Array.isArray(value.gearIds) && value.gearIds.length === 2 && value.gearIds.every(id => typeof id === 'string' && Object.hasOwn(GEAR_BY_ID, id));
}
export function reserveHuntPresentationValidV1(value: unknown, field: Pick<ReserveHuntFieldV1, 'runId' | 'supports' | 'loadout'>): value is ReserveHuntPresentationV1 {
  if (!record(value) || !exact(value, ['version', 'rules', 'runId', 'player', 'acolytes']) || value.version !== 1 || value.rules !== RESERVE_PRESENTATION_RULES_V1
    || value.runId !== field.runId || !loadoutValid(field.loadout) || !Array.isArray(field.supports) || !record(value.player)
    || !exact(value.player, ['name', 'appearance', 'outfitName', 'gauntletVariantId', 'heavyWear']) || !nameValid(value.player.name)
    || !appearanceValid(value.player.appearance) || !(value.player.outfitName === null || nameValid(value.player.outfitName, 40))
    || typeof value.player.gauntletVariantId !== 'string' || !gauntletByIdV132(value.player.gauntletVariantId) || !record(value.player.heavyWear)
    || !Object.entries(value.player.heavyWear).every(([key, n]) => (HUNTER_PIECE_IDS_V146 as readonly string[]).includes(key) && Number.isInteger(n) && Number(n) >= 1 && Number(n) <= 3)
    || !Array.isArray(value.acolytes)) return false;
  const actors = field.supports.filter(actor => actor?.kind === 'acolyte');
  return value.acolytes.length === actors.length && value.acolytes.every((actor, index) => record(actor)
    && exact(actor, ['id', 'name', 'appearance', 'loadout']) && actor.id === actors[index].id && !!expeditionMember(actor.id)
    && actor.name === actors[index].name && nameValid(actor.name) && appearanceValid(actor.appearance) && loadoutValid(actor.loadout));
}
/** Preview exactly the appearance that a new departure will freeze. */
export function reserveHuntAcolytePreparationV7(save: SaveGame, id: ExpeditionMemberId, name = expeditionMember(id)!.name): ReserveAcolytePresentationV1 {
  const appearance = acolyteBracerAppearanceV24(companionWardrobeAppearanceV21(expeditionMemberAppearance(id),
    isOriginalYautjaWardrobeEligibleV21(id) ? companionWardrobeForV21(save.companionResidence, id) : null),
  acolyteBracerForV24(save.companionResidence, id));
  return { id, name, appearance: normalizeHunterAppearanceV146(appearance), loadout: expeditionMemberLoadout(id) };
}
export function enableReserveHuntPresentationV1(field: ReserveHuntFieldV1, save: SaveGame): ReserveHuntFieldV1 {
  if (!field.hybrid || field.tick !== 0 || field.phase !== 'insertion') throw new TypeError('La tenue se fixe au départ de la chasse.');
  if (field.presentationV1) return structuredClone(field);
  const customization = normalizeCustomizationV146(save.customizationV146, raw => ({ ...normalizeHunterAppearanceV146(raw) }));
  const worn = appearanceForModeV147({ appearance: save.appearance, customizationV146: customization }, 'campaign', normalizeHunterAppearanceV146);
  const gauntlet = save.gauntletV134?.ownerCreatedAt === save.createdAt ? save.gauntletV134 : null;
  const presentation: ReserveHuntPresentationV1 = { version: 1, rules: RESERVE_PRESENTATION_RULES_V1, runId: field.runId,
    player: { name: save.profile.hunterName, appearance: normalizeHunterAppearanceV146(worn.appearance), outfitName: worn.outfitName,
      gauntletVariantId: gauntlet ? normalizeGauntletV132(gauntlet.equippedId, save.profile.rankId, gauntlet.claimedStudies) : DEFAULT_GAUNTLET_ID_V132,
      heavyWear: customization.heavyWear },
    acolytes: field.supports.filter(actor => actor.kind === 'acolyte').map(actor => {
      const id = actor.id as ExpeditionMemberId;
      return reserveHuntAcolytePreparationV7(save, id, actor.name);
    }) };
  if (!reserveHuntPresentationValidV1(presentation, field)) throw new TypeError('Le paquetage de départ contient une tenue incompatible.');
  return { ...structuredClone(field), presentationV1: structuredClone(presentation) };
}

/** Legacy saves keep their original rendering contract. A new manifest never
 * reads live campaign appearance, wardrobe, gauntlet or wear after departure. */
export function reserveHuntPlayerPresentationV1(field: ReserveHuntFieldV1, save: SaveGame) {
  const frozen = field.presentationV1?.player;
  const appearance = frozen?.appearance ?? save.appearance;
  return { name: frozen?.name ?? save.profile.hunterName,
    appearance: frozen && field.draft.equipment !== 'standard' ? clearFeralBackpackV253(appearance) : appearance,
    outfitName: frozen?.outfitName ?? null, gauntletVariantId: frozen?.gauntletVariantId, heavyWear: frozen?.heavyWear };
}
export function reserveHuntAcolytePresentationV1(field: ReserveHuntFieldV1, id: ExpeditionMemberId): ReserveAcolytePresentationV1 {
  return field.presentationV1?.acolytes.find(actor => actor.id === id)
    ?? { id, name: expeditionMember(id)!.name, appearance: expeditionMemberAppearance(id), loadout: expeditionMemberLoadout(id) };
}
export function reserveHuntEquipmentReadoutV1(field: ReserveHuntFieldV1, appearance: HunterAppearance) {
  const standard = field.draft.equipment === 'standard';
  const weaponIds: readonly WeaponId[] = standard ? field.loadout.weaponIds : field.draft.equipment === 'blades' ? ['wristblades'] : [];
  const gearIds: readonly GearId[] = standard ? field.loadout.gearIds : [];
  return { standard, weaponIds, gearIds, maskWorn: standard && hunterAppearanceHasMask(appearance),
    title: standard ? 'Équipement personnel' : field.draft.equipment === 'blades' ? 'Lames seules' : 'Sans armement',
    armor: standard ? ARMOR_BY_ID[field.loadout.armorId]?.name ?? field.loadout.armorId : 'Armure laissée à bord',
    weapons: weaponIds.map(id => WEAPON_BY_ID[id]?.name ?? id), gear: gearIds.map(id => GEAR_BY_ID[id]?.name ?? id),
    restriction: standard ? 'La caisse accompagne le paquetage déjà engagé.' : field.draft.equipment === 'blades'
      ? 'Lames de poignet uniquement. Masque et appareils laissés à bord.' : 'Armes, masque, armure et appareils laissés à bord.' };
}
