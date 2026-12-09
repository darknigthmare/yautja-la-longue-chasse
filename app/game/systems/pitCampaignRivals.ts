import roster from '../data/pitCampaignRivals.json';
import { PIT_FIRST_EDITION_FIGHTERS, type PitEditionFighterDefinition, type PitFirstEditionArenaId, type PitFirstEditionFighterId } from './pitFirstEdition';

export type PitCampaignRivalId = `campaign-${string}`;
export interface PitCampaignRival {
  readonly id: PitCampaignRivalId;
  readonly name: string;
  readonly tier: 1 | 2 | 3 | 4 | 5 | 6;
  readonly race: string;
  readonly outfit: string;
  readonly style: string;
  readonly stageId: PitFirstEditionArenaId;
  readonly archetype: PitFirstEditionFighterId;
  readonly art: {
    readonly src: string;
    readonly portrait: string;
    readonly motion: string;
    readonly width: number;
    readonly height: number;
    readonly pivot: readonly [number, number];
    readonly bodyTopY: number;
    readonly nativeFacing: 'right';
    readonly sha256: string;
    readonly portraitBytes: number;
    readonly portraitSha256: string;
    readonly motionSha256: string;
    readonly source: string;
    readonly sourceSha256: string;
  };
}

export const PIT_CAMPAIGN_RIVALS = roster as unknown as readonly PitCampaignRival[];
const rivalsById = new Map(PIT_CAMPAIGN_RIVALS.map(rival => [rival.id as string, rival]));
export const PIT_CAMPAIGN_RIVAL_IDS = PIT_CAMPAIGN_RIVALS.map(rival => rival.id);
export function getPitCampaignRival(id: unknown): PitCampaignRival | undefined {
  return typeof id === 'string' ? rivalsById.get(id) : undefined;
}
export function isPitCampaignRivalId(id: unknown): id is PitCampaignRivalId {
  return typeof id === 'string' && rivalsById.has(id);
}

type RivalProfile = Omit<PitEditionFighterDefinition, 'id'> & { readonly id: PitCampaignRivalId; readonly canCloak: false };
const bodyTypes: Readonly<Record<string, readonly [number, number]>> = {
  'Quatre-bras': [1.13, 1.06], 'Super Predator': [1.14, 1.1], 'Augmenté': [1.16, 1.13],
  'Sha-Rhess': [.92, .96], Feral: [.96, 1.02], Hornhead: [1.06, 1.05],
};
function makeRivalProfile(rival: PitCampaignRival): RivalProfile {
  const base = PIT_FIRST_EDITION_FIGHTERS[rival.archetype];
  const [width, height] = bodyTypes[rival.race] ?? [1, 1];
  const isCounter = ['enforcer', 'scar', 'falconer'].includes(rival.archetype);
  const contact = PIT_FIRST_EDITION_FIGHTERS[isCounter ? 'enforcer' : 'celtic'];
  return {
    ...base, id: rival.id, name: rival.name, epithet: rival.outfit, sourcePresetId: rival.id,
    sourceWork: 'Yautja · La Longue Chasse — Carrière du Cercle', continuity: 'expanded', rivalId: null,
    difficulty: Math.min(5, rival.tier) as RivalProfile['difficulty'], runtimeStatus: 'authored', canCloak: false,
    maxHealth: base.maxHealth + (rival.tier - 3) * 18, bodyWidth: Math.round(base.bodyWidth * width),
    bodyHeight: Math.round(base.bodyHeight * height), crouchHeight: Math.round(base.crouchHeight * height),
    attacks: {
      light: { ...base.attacks.light, label: 'Direct de garde' },
      medium: { ...base.attacks.medium, label: 'Taille de traverse' },
      heavy: { ...base.attacks.heavy, label: 'Frappe d’appui' },
      technique: { ...contact.attacks.technique, label: rival.style },
    },
    technique: { ...contact.technique, id: rival.id + (isCounter ? '-riposte' : '-heurt') },
    arcadeIntro: rival.name + ' entre dans le Cercle avec sa tenue « ' + rival.outfit + ' ». Son école enseigne « ' + rival.style + ' ».',
    arcadeEnding: 'Le résultat du combat rejoint le parcours du Cercle dans la carrière de campagne.',
  };
}
export const PIT_CAMPAIGN_RIVAL_FIGHTERS = Object.fromEntries(
  PIT_CAMPAIGN_RIVALS.map(rival => [rival.id, makeRivalProfile(rival)]),
) as Readonly<Record<PitCampaignRivalId, RivalProfile>>;
