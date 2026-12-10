import { isShipId, shipForId, type ShipId } from '../shipCatalogue';
import type { HunterAppearance, Loadout, MissionId } from '../types';
import type { HuntInsertionOutcome } from './huntInsertion';
import { validCompanionDeathReceiptV4, sameCompanionDeathV4, type CompanionDeathReceiptV4 } from './companionDeathV4';
import type { ClanShipOperationsState } from './clanShipOperations';
import type { CompanionResidenceState } from './companionResidence';
import { CLAN_SHIP_CREW_NAMES } from './clanShipCrewNames';
import { acolyteAppearanceV1, acolyteLoadoutV1, isAcolyteCandidateV1 } from './acolyteProfilesV1';
import { NATIVE_APPRENTICES_V3, NATIVE_APPRENTICE_ATTACK_V3, NATIVE_APPRENTICE_HEALTH_V3,
  isNativeApprenticeV3, nativeApprenticeAppearanceV3, nativeApprenticeLoadoutV3 } from './apprenticeNativeV3';
import { rareHuntAppearanceV1, rareHuntLoadoutV1, rareHuntCompanionProfileV1, isRareHuntCompanionV1 } from './rareHuntCompanionsV1';
import { HISTORICAL_YOUNG_BLOODS_V1, historicalYoungBloodV1, historicalYoungBloodAppearanceV1,
  historicalYoungBloodLoadoutV1, isHistoricalYoungBloodV1 } from './historicalYoungBloodsV1';
import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1, knownYoungBloodProfileV1,
  knownYoungBloodAppearanceV1, knownYoungBloodLoadoutV1, isKnownYoungBloodV1 } from './knownYoungBloodCompanionsV1';

/** Frozen at departure and carried into the actual hunt, including a skipped montage. */
export interface PlanetInsertionPlan {
  version: 1;
  method: 'pod' | 'ship';
  team: 'solo' | 'triad';
  /** Optional on earlier archives; an optical approach never silences the engines. */
  shipCloak?: boolean;
  /** New compositions are explicit; earlier archives keep their original pair. */
  memberIds?: readonly [ExpeditionMemberId, ExpeditionMemberId];
}

export const DEFAULT_PLAN: Readonly<PlanetInsertionPlan> = Object.freeze({ version: 1, method: 'pod', team: 'solo' });
export const TRIO_MEMBERS = [
  { id: 'karhek', name: 'Ka’rhek', role: 'Éclaireur', color: '#9bb89c', invitation: 'Je lirai la piste avec toi. Donne le signal pour avancer ou tenir la position.' },
  { id: 'saketh', name: 'Sa’keth', role: 'Garde de la triade', color: '#b9a782', invitation: 'Je couvrirai notre avancée. Nous préparerons aussi le retour des trois chasseurs.' },
] as const;
const FIELD_CREW = [
  { id: 'cold-trace', name: CLAN_SHIP_CREW_NAMES['cold-trace'], role: 'Pisteur de terrain', color: '#a2bcb0',
    invitation: 'Termine le relevé de jungle, recrute le pisteur aux archives puis installe son alcôve dans ce vaisseau.' },
  { id: 'ash-scar', name: CLAN_SHIP_CREW_NAMES['ash-scar'], role: 'Vétéran de ligne', color: '#d1ac83',
    invitation: 'Termine le circuit d’entraînement, recrute le vétéran à son poste puis installe son alcôve dans ce vaisseau.' },
  { id: 'lance-fendue', name: 'Lance-Fendue', role: 'Vétéran instructeur', color: '#c6ae87',
    invitation: 'Rapporte un relevé récent d’Oseris-IV, conviens du repli avec le vétéran puis installe son alcôve sur cette coque.' },
  { id: 'cadet-sable', name: 'Saar-Kesh', role: 'Acolyte des pistes', color: '#b59a6a',
    invitation: 'Accepte son appel de Serekh-9, réalise une nouvelle chasse, réussis ses trois épreuves et installe une alcôve de cadet sur cette coque.' },
  { id: 'cadet-cendre', name: 'Vrakh-Sen', role: 'Acolyte du rempart', color: '#ae7868',
    invitation: 'Accepte son appel de Cinder-12, réalise une nouvelle chasse, accomplis ses trois épreuves et installe une alcôve de cadet sur cette coque.' },
  ...NATIVE_APPRENTICES_V3.map(({ id, name, role, color, invitation }) => ({ id, name, role, color, invitation })),
  { id: 'serpent-vanguard', name: 'Sevrak', role: 'Vétéran du Serpent (création originale)', color: '#b3a079',
    invitation: 'Atteins Elite, accomplis les dossiers de ruines et de canopée, accepte une nouvelle chasse de ruche puis l’accord personnel du Serpent.' },
  { id: 'cinder-warden', name: 'Cendre-de-Fer', role: 'Veilleur original du confinement', color: '#a2a3a0',
    invitation: 'Atteins Elite, remplis les dossiers de ruche et glace, puis mène sa contre-chasse sur Cinder-12 et installe son quartier.' },
  ...KNOWN_YOUNG_BLOOD_COMPANIONS_V1.map(profile=>({
    id:profile.id,name:profile.name,role:profile.discipline,color:'#aaa6a0',
    invitation:'Termine ses chasses, les trois épreuves et l’alcôve. '+profile.sourceContinuity+
      ' : recrue mémorielle originale ou allié invité de fan-game ; aucun personnage mort n’est ressuscité.',
  })),
  ...HISTORICAL_YOUNG_BLOODS_V1.map(person=>({
    id:person.id,name:person.name,role:'Young Blood historique avant '+person.fateYear,color:'#aea38f',
    invitation:'Contrat temporaire avant '+person.sourceContinuity+' ('+person.fateYear+
      ') : chasse, trois décisions, alcôve et respect de son propre départ historique.',
  })),
] as const;
export const EXPEDITION_MEMBERS = [...TRIO_MEMBERS, ...FIELD_CREW] as const;
export type ExpeditionMemberId = typeof EXPEDITION_MEMBERS[number]['id'];
export type ExpeditionCrewId = typeof FIELD_CREW[number]['id'];
export const isExpeditionCrewId = (id: unknown): id is ExpeditionCrewId => FIELD_CREW.some(member => member.id === id);
export const expeditionMember = (id: unknown) => EXPEDITION_MEMBERS.find(member => member.id === id);
const DEFAULT_MEMBER_IDS = [TRIO_MEMBERS[0].id, TRIO_MEMBERS[1].id] as const;

/** Shared final positions: cinematic and simulation meet at the same world coordinates. */
export const TRIO_INSERTION_OFFSETS = Object.freeze({ karhek: 160, saketh: 320 });
export const EXPEDITION_SLOT_OFFSETS = [TRIO_INSERTION_OFFSETS.karhek, TRIO_INSERTION_OFFSETS.saketh] as const;
export const EXPEDITION_MEMBER_SIZE = Object.freeze({ width: 64, height: 112 });
export const EXPEDITION_MEMBER_HEALTH: Readonly<Record<ExpeditionMemberId, number>> = Object.freeze({
  karhek: 100, saketh: 120, 'cold-trace': 90, 'ash-scar': 135, 'lance-fendue': 125,
  'cadet-sable': 78, 'cadet-cendre': 92,
  ...NATIVE_APPRENTICE_HEALTH_V3,
  'serpent-vanguard': rareHuntCompanionProfileV1('serpent-vanguard')!.health,
  'cinder-warden': rareHuntCompanionProfileV1('cinder-warden')!.health,
  'avp-scar-memory': knownYoungBloodProfileV1('avp-scar-memory')!.health,
  'avp-celtic-memory': knownYoungBloodProfileV1('avp-celtic-memory')!.health,
  'avp-chopper-memory': knownYoungBloodProfileV1('avp-chopper-memory')!.health,
  'phg-exalted-guest': knownYoungBloodProfileV1('phg-exalted-guest')!.health,
  'avp-dark-guest': knownYoungBloodProfileV1('avp-dark-guest')!.health,
  'avp-scar-pre2004': historicalYoungBloodV1('avp-scar-pre2004')!.health,
  'avp-celtic-pre2004': historicalYoungBloodV1('avp-celtic-pre2004')!.health,
  'avp-chopper-pre2004': historicalYoungBloodV1('avp-chopper-pre2004')!.health,
  'pred-jungle-pre1987': historicalYoungBloodV1('pred-jungle-pre1987')!.health,
  'pred2-city-pre1997': historicalYoungBloodV1('pred2-city-pre1997')!.health,
  'pred-jungle-memory': knownYoungBloodProfileV1('pred-jungle-memory')!.health,
  'pred2-city-memory': knownYoungBloodProfileV1('pred2-city-memory')!.health,
  'avpr-wolf-pre2004': historicalYoungBloodV1('avpr-wolf-pre2004')!.health,
  'pred-crucified-pre2010': historicalYoungBloodV1('pred-crucified-pre2010')!.health,
  'pred-berserker-pre2010': historicalYoungBloodV1('pred-berserker-pre2010')!.health,
  'pred-falconer-pre2010': historicalYoungBloodV1('pred-falconer-pre2010')!.health,
  'pred-tracker-pre2010': historicalYoungBloodV1('pred-tracker-pre2010')!.health,
  'pred-fugitive-pre2018': historicalYoungBloodV1('pred-fugitive-pre2018')!.health,
  'pred-upgrade-pre2018': historicalYoungBloodV1('pred-upgrade-pre2018')!.health,
  'avpr-wolf-memory': knownYoungBloodProfileV1('avpr-wolf-memory')!.health,
  'pred-crucified-memory': knownYoungBloodProfileV1('pred-crucified-memory')!.health,
  'pred-berserker-memory': knownYoungBloodProfileV1('pred-berserker-memory')!.health,
  'pred-falconer-memory': knownYoungBloodProfileV1('pred-falconer-memory')!.health,
  'pred-tracker-memory': knownYoungBloodProfileV1('pred-tracker-memory')!.health,
  'pred-fugitive-memory': knownYoungBloodProfileV1('pred-fugitive-memory')!.health,
  'pred-upgrade-memory': knownYoungBloodProfileV1('pred-upgrade-memory')!.health,
});
export const EXPEDITION_MEMBER_ATTACK: Readonly<Record<ExpeditionMemberId, { cooldown: number; damage: number }>> = Object.freeze({
  karhek: { cooldown: 1.55, damage: 9 }, saketh: { cooldown: 1.8, damage: 12 },
  'cold-trace': { cooldown: 1.3, damage: 8 }, 'ash-scar': { cooldown: 2.1, damage: 15 },
  'lance-fendue': { cooldown: 1.75, damage: 11 },
  'cadet-sable': { cooldown: 2.15, damage: 5 }, 'cadet-cendre': { cooldown: 2.4, damage: 6 },
  ...NATIVE_APPRENTICE_ATTACK_V3,
  'serpent-vanguard': { ...rareHuntCompanionProfileV1('serpent-vanguard')!.attack },
  'cinder-warden': { ...rareHuntCompanionProfileV1('cinder-warden')!.attack },
  'avp-scar-memory': { ...knownYoungBloodProfileV1('avp-scar-memory')!.attack },
  'avp-celtic-memory': { ...knownYoungBloodProfileV1('avp-celtic-memory')!.attack },
  'avp-chopper-memory': { ...knownYoungBloodProfileV1('avp-chopper-memory')!.attack },
  'phg-exalted-guest': { ...knownYoungBloodProfileV1('phg-exalted-guest')!.attack },
  'avp-dark-guest': { ...knownYoungBloodProfileV1('avp-dark-guest')!.attack },
  'avp-scar-pre2004': { ...historicalYoungBloodV1('avp-scar-pre2004')!.attack },
  'avp-celtic-pre2004': { ...historicalYoungBloodV1('avp-celtic-pre2004')!.attack },
  'avp-chopper-pre2004': { ...historicalYoungBloodV1('avp-chopper-pre2004')!.attack },
  'pred-jungle-pre1987': { ...historicalYoungBloodV1('pred-jungle-pre1987')!.attack },
  'pred2-city-pre1997': { ...historicalYoungBloodV1('pred2-city-pre1997')!.attack },
  'pred-jungle-memory': { ...knownYoungBloodProfileV1('pred-jungle-memory')!.attack },
  'pred2-city-memory': { ...knownYoungBloodProfileV1('pred2-city-memory')!.attack },
  'avpr-wolf-pre2004': { ...historicalYoungBloodV1('avpr-wolf-pre2004')!.attack },
  'pred-crucified-pre2010': { ...historicalYoungBloodV1('pred-crucified-pre2010')!.attack },
  'pred-berserker-pre2010': { ...historicalYoungBloodV1('pred-berserker-pre2010')!.attack },
  'pred-falconer-pre2010': { ...historicalYoungBloodV1('pred-falconer-pre2010')!.attack },
  'pred-tracker-pre2010': { ...historicalYoungBloodV1('pred-tracker-pre2010')!.attack },
  'pred-fugitive-pre2018': { ...historicalYoungBloodV1('pred-fugitive-pre2018')!.attack },
  'pred-upgrade-pre2018': { ...historicalYoungBloodV1('pred-upgrade-pre2018')!.attack },
  'avpr-wolf-memory': { ...knownYoungBloodProfileV1('avpr-wolf-memory')!.attack },
  'pred-crucified-memory': { ...knownYoungBloodProfileV1('pred-crucified-memory')!.attack },
  'pred-berserker-memory': { ...knownYoungBloodProfileV1('pred-berserker-memory')!.attack },
  'pred-falconer-memory': { ...knownYoungBloodProfileV1('pred-falconer-memory')!.attack },
  'pred-tracker-memory': { ...knownYoungBloodProfileV1('pred-tracker-memory')!.attack },
  'pred-fugitive-memory': { ...knownYoungBloodProfileV1('pred-fugitive-memory')!.attack },
  'pred-upgrade-memory': { ...knownYoungBloodProfileV1('pred-upgrade-memory')!.attack },
});

export function expeditionMemberIds(plan: Pick<PlanetInsertionPlan, 'team' | 'memberIds'>): readonly ExpeditionMemberId[] {
  return plan.team === 'triad' ? plan.memberIds ?? DEFAULT_MEMBER_IDS : [];
}
export const EXPEDITION_CARE_COST = Object.freeze({ recovering: 20, missing: 60 });

/** Original campaign characters use existing modular parts, never a named film likeness. */
export function expeditionMemberAppearance(id: ExpeditionMemberId): HunterAppearance {
  if (isAcolyteCandidateV1(id)) return acolyteAppearanceV1(id);
  if (isNativeApprenticeV3(id)) return nativeApprenticeAppearanceV3(id);
  if (isRareHuntCompanionV1(id)) return rareHuntAppearanceV1(id);
  if (isKnownYoungBloodV1(id)) return knownYoungBloodAppearanceV1(id);
  if (isHistoricalYoungBloodV1(id)) return historicalYoungBloodAppearanceV1(id);
  const tracker = id === 'karhek' || id === 'cold-trace';
  const instructor = id === 'lance-fendue';
  return { presetId: 'custom', bodyMorphId: instructor ? 'elder' : 'classic', headStyleId: 'legacy-clan',
    skinId: tracker ? 'ashen-mottle' : 'ochre-mottle', biomaskId: 'jungle',
    dreadStyleId: instructor ? 'veteran' : id === 'karhek' || id === 'ash-scar' ? 'braided' : 'ringed',
    dreadTintId: instructor ? 'ashen' : 'obsidian',
    armorStyleId: 'classic', armorTintId: tracker || instructor ? 'gunmetal' : 'bronze',
    trophyAdornmentId: 'none', laserColorId: tracker ? 'cyan' : 'amber' };
}

export function expeditionMemberLoadout(id: ExpeditionMemberId): Loadout {
  if (isAcolyteCandidateV1(id)) return acolyteLoadoutV1(id);
  if (isNativeApprenticeV3(id)) return nativeApprenticeLoadoutV3(id);
  if (isRareHuntCompanionV1(id)) return rareHuntLoadoutV1(id);
  if (isKnownYoungBloodV1(id)) return knownYoungBloodLoadoutV1(id);
  if (isHistoricalYoungBloodV1(id)) return historicalYoungBloodLoadoutV1(id);
  const tracker = id === 'karhek' || id === 'cold-trace';
  return { armorId: tracker ? 'scout' : 'hunter', weaponIds: ['combistick', 'wristblades'],
    gearIds: tracker ? ['motion-sensor', 'audio-decoy'] : ['snare', 'motion-sensor'] };
}

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null) &&
  Reflect.ownKeys(value).every(key => typeof key === 'string' && Object.getOwnPropertyDescriptor(value, key)?.enumerable &&
    'value' in Object.getOwnPropertyDescriptor(value, key)!);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Reflect.ownKeys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));

export function normalizePlanetInsertionPlan(value: unknown): PlanetInsertionPlan | null {
  if (value === undefined) return { ...DEFAULT_PLAN };
  if (!record(value) || Object.keys(value).some(key => !['version', 'method', 'team', 'shipCloak', 'memberIds'].includes(key)) ||
      value.version !== 1 || (value.method !== 'pod' && value.method !== 'ship') ||
      (value.team !== 'solo' && value.team !== 'triad') ||
      (Object.hasOwn(value, 'shipCloak') && typeof value.shipCloak !== 'boolean') ||
      (value.shipCloak === true && value.method !== 'ship')) return null;
  let memberIds: PlanetInsertionPlan['memberIds'];
  if (Object.hasOwn(value, 'memberIds')) {
    const ids = value.memberIds;
    if (value.team !== 'triad' || !Array.isArray(ids) || ids.length !== 2 || ids[0] === ids[1] ||
        !expeditionMember(ids[0]) || !expeditionMember(ids[1])) return null;
    if (ids[0] !== DEFAULT_MEMBER_IDS[0] || ids[1] !== DEFAULT_MEMBER_IDS[1])
      memberIds = [ids[0], ids[1]];
  }
  return { version: 1, method: value.method, team: value.team,
    ...(value.shipCloak === true ? { shipCloak: true } : {}), ...(memberIds ? { memberIds } : {}) };
}

export function samePlanetInsertion(left: unknown, right: unknown): boolean {
  const a = normalizePlanetInsertionPlan(left), b = normalizePlanetInsertionPlan(right);
  return !!a && !!b && a.method === b.method && a.team === b.team && !!a.shipCloak === !!b.shipCloak &&
    expeditionMemberIds(a).every((id, index) => id === expeditionMemberIds(b)[index]);
}

/** Balance rules for this game, not claims about the dimensions of film spacecraft. */
export function planetInsertionPressure(plan: PlanetInsertionPlan) {
  const triad = plan.team === 'triad';
  if (plan.method === 'ship' && plan.shipCloak) {
    return { initialSuspicion: triad ? .40 : .32, extraPatrols: triad ? 2 : 1, searchSeconds: 18 };
  }
  return plan.method === 'ship'
    ? { initialSuspicion: triad ? .72 : .64, extraPatrols: triad ? 4 : 3, searchSeconds: 35 }
    : { initialSuspicion: triad ? .18 : 0, extraPatrols: triad ? 1 : 0, searchSeconds: triad ? 10 : 0 };
}

export function shipSupportsSurfaceInsertion(shipId: ShipId): boolean {
  return !['avp-predator-drop-pod', 'project-original-avp-predator-drop-pod'].includes(shipId) &&
    !['mothership', 'carrier', 'fleet', 'escape-pod'].includes(shipForId(shipId).role);
}

export function triadRecommendedForMission(missionId: MissionId): boolean {
  return ['fungal-hivemind', 'ruins-ancient-guardian', 'volcano-bad-blood'].includes(missionId);
}

export const EXPEDITION_ROSTER_VERSION = 2 as const;

/** Recruitment and hull assignment are independent; null assignment means reserve. */
export interface ExpeditionRoster {
  version: typeof EXPEDITION_ROSTER_VERSION;
  ownerCreatedAt: string;
  members: { id: ExpeditionMemberId; assignedShipId: ShipId | null; availability: 'ready' | 'recovering' | 'missing' | 'dead';
    /** Additive V4 receipt; absent from all earlier living and missing records. */
    deathV4?: CompanionDeathReceiptV4 }[];
  /** A repeated completion cannot heal, lose or debit the same hunters twice. */
  settledRunIds: string[];
}

/** Preserve v1 agreements and assignments; never infer recruitment from a catalogue. */
export function inspectExpeditionRoster(value: unknown, owner: string): {
  status: 'absent' | 'valid' | 'invalid-save' | 'future-version'; state: ExpeditionRoster | null;
} {
  if (value === undefined || value === null) return { status: 'absent', state: null };
  if (record(value) && typeof value.version === 'number' && value.version > EXPEDITION_ROSTER_VERSION) return { status: 'future-version', state: null };
  const invalid = { status: 'invalid-save' as const, state: null };
  if (!record(value) || !exact(value, ['version', 'ownerCreatedAt', 'members', 'settledRunIds']) ||
      (value.version !== 1 && value.version !== EXPEDITION_ROSTER_VERSION) ||
      value.ownerCreatedAt !== owner || !owner || !Array.isArray(value.members) || value.members.length > EXPEDITION_MEMBERS.length ||
      !Array.isArray(value.settledRunIds) || value.settledRunIds.length > 64 ||
      value.settledRunIds.some(id => typeof id !== 'string' || !id || id.length > 160 || /[\x00-\x1f\x7f]/.test(id)) ||
      new Set(value.settledRunIds).size !== value.settledRunIds.length) return invalid;
  const members: ExpeditionRoster['members'] = [];
  for (const raw of value.members) {
    if (record(raw) && record(raw.deathV4) && typeof raw.deathV4.version === 'number' && raw.deathV4.version > 1)
      return { status: 'future-version', state: null };
    if (!record(raw) || !exact(raw, ['id', 'assignedShipId', 'availability', ...(Object.hasOwn(raw, 'deathV4') ? ['deathV4'] : [])]) || !expeditionMember(raw.id) ||
        (value.version === 1 && isExpeditionCrewId(raw.id)) ||
        (!isShipId(raw.assignedShipId) && !(value.version === EXPEDITION_ROSTER_VERSION && raw.assignedShipId === null)) ||
        !['ready', 'recovering', 'missing', 'dead'].includes(raw.availability as string) ||
        (raw.availability === 'dead') !== Object.hasOwn(raw, 'deathV4') ||
        Object.hasOwn(raw, 'deathV4') && (value.version !== EXPEDITION_ROSTER_VERSION || !validCompanionDeathReceiptV4(raw.deathV4, { memberId: raw.id as string })) ||
        members.some(member => member.id === raw.id)) return invalid;
    members.push({ id: raw.id as ExpeditionMemberId, assignedShipId: raw.assignedShipId as ShipId | null,
      availability: raw.availability as ExpeditionRoster['members'][number]['availability'],
      ...(raw.deathV4 ? { deathV4: { ...raw.deathV4 as CompanionDeathReceiptV4 } } : {}) });
  }
  return { status: 'valid', state: { version: EXPEDITION_ROSTER_VERSION, ownerCreatedAt: owner, members, settledRunIds: [...value.settledRunIds] as string[] } };
}

/** Accept an explicit agreement without creating an occupant aboard any hull. */
export function recruitExpeditionMember(roster: ExpeditionRoster | null | undefined, owner: string, id: ExpeditionMemberId,
  clan?: ClanShipOperationsState | null, residence?: CompanionResidenceState | null): ExpeditionRoster {
  if (!owner || !expeditionMember(id)) throw new TypeError('Recrutement de triade invalide.');
  if (isExpeditionCrewId(id)) {
    const authoredPilot = id === 'lance-fendue' || isAcolyteCandidateV1(id) || isNativeApprenticeV3(id) ||
      isRareHuntCompanionV1(id) || isKnownYoungBloodV1(id) || isHistoricalYoungBloodV1(id);
    const agreed = authoredPilot
      ? residence?.ownerCreatedAt === owner && residence.contacts.some(contact => contact.id === id && contact.stage === 'recruited')
      : clan?.ownerCreatedAt === owner && clan.recruitedNpcIds.includes(id);
    if (!agreed) throw new TypeError('Recrutement de triade invalide.');
  }
  const current = inspectExpeditionRoster(roster, owner);
  if (current.status === 'invalid-save' || current.status === 'future-version') throw new TypeError('Registre de triade incompatible.');
  if (current.state?.members.some(member => member.id === id)) return current.state;
  return { version: EXPEDITION_ROSTER_VERSION, ownerCreatedAt: owner, settledRunIds: current.state?.settledRunIds ?? [], members: [
    ...(current.state?.members ?? []), { id, assignedShipId: null, availability: 'ready' as const },
  ].sort((a, b) => a.id.localeCompare(b.id)) };
}

/** Assign only an already recruited hunter; moving hull never changes availability. */
export function assignExpeditionMember(roster: ExpeditionRoster | null | undefined, owner: string, shipId: ShipId, id: ExpeditionMemberId): ExpeditionRoster {
  if (!owner || !isShipId(shipId) || !expeditionMember(id)) throw new TypeError('Affectation de triade invalide.');
  const current = inspectExpeditionRoster(roster, owner).state;
  if (!current?.members.some(member => member.id === id)) throw new TypeError('Un compagnon recruté est requis avant son affectation.');
  if (current.members.some(member => member.id === id && member.availability === 'dead')) throw new TypeError('Un décès enregistré ne permet aucune nouvelle affectation.');
  return { ...current, members: current.members.map(member => member.id === id ? { ...member, assignedShipId: shipId } : member) };
}

/** Voluntary reserve keeps the agreement and all care/rescue debts, without a hull. */
export function reserveExpeditionMember(roster: ExpeditionRoster | null | undefined, owner: string, id: ExpeditionMemberId): ExpeditionRoster {
  const current = inspectExpeditionRoster(roster, owner).state;
  if (!current?.members.some(member => member.id === id)) throw new TypeError('Un compagnon recruté est requis pour la mise en réserve.');
  return { ...current, members: current.members.map(member => member.id === id ? { ...member, assignedShipId: null } : member) };
}

export function expeditionTrioReady(roster: ExpeditionRoster | null | undefined, owner: string, shipId: ShipId,
  plan: PlanetInsertionPlan = { ...DEFAULT_PLAN, team: 'triad' }): boolean {
  const state = inspectExpeditionRoster(roster, owner).state;
  const normalized = normalizePlanetInsertionPlan(plan);
  if (!state || normalized?.team !== 'triad') return false;
  return expeditionMemberIds(normalized).every(id => state.members.some(entry => entry.id === id &&
    entry.assignedShipId === shipId && entry.availability === 'ready'));
}

export function getExpeditionDeathsV4(roster: unknown, owner: string): CompanionDeathReceiptV4[] {
  return inspectExpeditionRoster(roster, owner).state?.members.flatMap(member => member.deathV4 ? [{ ...member.deathV4 }] : []) ?? [];
}

/** Ordinary writes may add an observed death, never remove, replace or heal a
 * previously committed one. Importing another campaign keeps its own owner. */
export function expeditionDeathsPreservedV4(previous: unknown, next: unknown, owner: string): boolean {
  const before = inspectExpeditionRoster(previous, owner), after = inspectExpeditionRoster(next, owner);
  if (before.status === 'invalid-save' || before.status === 'future-version' || after.status === 'invalid-save' || after.status === 'future-version') return false;
  return (before.state?.members ?? []).every(member => !member.deathV4 ||
    after.state?.members.some(row => row.id === member.id && row.availability === 'dead' && row.deathV4 && sameCompanionDeathV4(member.deathV4!, row.deathV4)));
}

/** An already completed insertion can keep its own casualty. This is never
 * used as a departure gate: expeditionTrioReady remains strictly living. */
export function expeditionInsertionContinuityV4(roster: unknown, owner: string, shipId: ShipId,
  plan: PlanetInsertionPlan, binding: { status: string; runId: string; missionId: string; encounterRun: number }): boolean {
  const current = inspectExpeditionRoster(roster, owner).state, normalized = normalizePlanetInsertionPlan(plan);
  if (!current || normalized?.team !== 'triad') return false;
  return expeditionMemberIds(normalized).every(id => current.members.some(member => member.id === id && member.assignedShipId === shipId &&
    (member.availability === 'ready' || binding.status === 'complete' && member.availability === 'dead' &&
      validCompanionDeathReceiptV4(member.deathV4, { memberId: id, runId: binding.runId, missionId: binding.missionId, encounterRun: binding.encounterRun }))));
}

/** The host supplies receipts from the fully decoded native checkpoint, then
 * commits this registry before acknowledging the simulation's terminal fact. */
export function recordExpeditionDeathsV4(roster: unknown, owner: string, runId: string,
  plan: PlanetInsertionPlan, shipId: ShipId, receipts: readonly CompanionDeathReceiptV4[]): ExpeditionRoster | null {
  const current = inspectExpeditionRoster(roster, owner).state, normalized = normalizePlanetInsertionPlan(plan);
  if (!current || normalized?.team !== 'triad' || !Array.isArray(receipts) || receipts.length > 2 ||
      new Set(receipts.map(row => row.memberId)).size !== receipts.length) return null;
  const selected = expeditionMemberIds(normalized);
  if (receipts.some(row => !validCompanionDeathReceiptV4(row, { runId }) || !selected.includes(row.memberId)) ||
      selected.some(id => !current.members.some(member => member.id === id && member.assignedShipId === shipId &&
        (member.availability === 'ready' || member.availability === 'dead' && member.deathV4?.runId === runId)))) return null;
  for (const receipt of receipts) {
    const member = current.members.find(member => member.id === receipt.memberId)!;
    if (member.deathV4 && !sameCompanionDeathV4(member.deathV4, receipt)) return null;
  }
  return { ...current, members: current.members.map(member => {
    const receipt = receipts.find(row => row.memberId === member.id);
    return receipt ? { ...member, availability: 'dead', deathV4: { ...receipt } } : member;
  }) };
}

/** Campaign consequences are applied in the same transaction as the mission result. */
export function settleExpeditionOutcome(roster: ExpeditionRoster | null | undefined, owner: string,
  expectedRunId: string, expectedPlan: PlanetInsertionPlan, shipId: ShipId, outcome: HuntInsertionOutcome | undefined): ExpeditionRoster | null {
  const current = inspectExpeditionRoster(roster, owner).state;
  if (!current || !record(outcome) || outcome.version !== 1 || outcome.runId !== expectedRunId || expectedPlan.team !== 'triad' ||
      !samePlanetInsertion(outcome.plan, expectedPlan) || current.settledRunIds.includes(expectedRunId)) return null;
  const selected = expeditionMemberIds(expectedPlan);
  if (!selected.every(id => current.members.some(member => member.id === id && member.assignedShipId === shipId &&
      (member.availability === 'ready' || member.availability === 'dead' && member.deathV4?.runId === expectedRunId))) ||
      !Array.isArray(outcome.members) || outcome.members.length !== 2 ||
      !Array.isArray(outcome.extracted) || !Array.isArray(outcome.leftBehind) || !Array.isArray(outcome.injured)) return null;
  if (outcome.members.some(member => !record(member) || !selected.includes(member.id) ||
      !['extracted', 'left-behind', 'dead'].includes(member.status) || !Number.isFinite(member.health) ||
      (member.status === 'dead') !== Object.hasOwn(member, 'deathV4') ||
      member.status === 'dead' && (member.health !== 0 || !validCompanionDeathReceiptV4(member.deathV4, { memberId: member.id, runId: expectedRunId }) ||
        !current.members.some(row => row.id === member.id && row.availability === 'dead' && row.deathV4 && sameCompanionDeathV4(row.deathV4, member.deathV4!))) ||
      current.members.some(row => row.id === member.id && row.availability === 'dead') && member.status !== 'dead' ||
      member.maxHealth !== EXPEDITION_MEMBER_HEALTH[member.id] ||
      member.health < 0 || member.health > member.maxHealth || (member.status === 'extracted' && member.health === 0 &&
        !expectedRunId.startsWith('boarding-v6:'))) ||
      new Set(outcome.members.map(member => member.id)).size !== 2) return null;
  const matches = (actual: ExpeditionMemberId[], expected: ExpeditionMemberId[]) => actual.length === expected.length &&
    new Set(actual).size === actual.length && actual.every(id => expected.includes(id));
  if (!matches(outcome.extracted, outcome.members.filter(member => member.status === 'extracted').map(member => member.id)) ||
      !matches(outcome.leftBehind, outcome.members.filter(member => member.status === 'left-behind').map(member => member.id)) ||
      !matches(outcome.injured, outcome.members.filter(member => member.status === 'extracted' && member.health < member.maxHealth).map(member => member.id))) return null;
  return { ...current, settledRunIds: [...current.settledRunIds, expectedRunId].slice(-64), members: current.members.map(member => ({
    ...member, availability: !selected.includes(member.id) || member.availability === 'dead' ? member.availability
      : outcome.leftBehind.includes(member.id) ? 'missing' : outcome.injured.includes(member.id) ? 'recovering' : 'ready',
  })) };
}

/** Explicit paid clan services; no combat victory, rite or player rescue is fabricated. */
export function careForExpeditionMember(roster: ExpeditionRoster | null | undefined, owner: string,
  id: ExpeditionMemberId, clanMarks: number, expectedAvailability: 'recovering' | 'missing'): { roster: ExpeditionRoster; clanMarks: number; cost: number } | null {
  const current = inspectExpeditionRoster(roster, owner).state;
  const member = current?.members.find(entry => entry.id === id);
  if (!current || !member || member.availability === 'ready' || member.availability === 'dead' || member.availability !== expectedAvailability || !Number.isSafeInteger(clanMarks)) return null;
  const cost = EXPEDITION_CARE_COST[member.availability];
  if (clanMarks < cost) return null;
  return { cost, clanMarks: clanMarks - cost, roster: { ...current, members: current.members.map(entry => entry.id === id
    ? { ...entry, availability: member.availability === 'missing' ? 'recovering' : 'ready' } : entry) } };
}
