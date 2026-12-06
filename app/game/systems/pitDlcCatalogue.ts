import data from './pitDlcCatalogue.generated.json';
import campaignRivals from '../data/pitCampaignRivals.json';
import type { PitRuntimeArenaId } from './pitArenaExtensions';

export type PitDlcStageId = `arena-dlc-${string}`;
export type PitDlcChallengeKind = 'victory' | 'perfect' | 'time-limit' | 'technique-hits' | 'throws' | 'parries';
export interface PitDlcChallenge {
  id: string; title: string; objective: string; kind: PitDlcChallengeKind; target: number; cosmeticReward: string;
}
export interface PitDlcStage {
  id: PitDlcStageId; slug: string; name: string; setting: string; sector: 0 | 1;
  visualTheme: string; landmarks: readonly string[]; canonicalStatus: string;
  palette?: { sky: string; ground: string; accent: string };
}
export interface PitDlcPack {
  id: string; fighterId: string; title: string; stageIds: readonly PitDlcStageId[];
  silhouetteKind: 'human' | 'yautja'; manifestSha256: string;
  sourceWork: string; sourceUrls: readonly string[]; continuityNote: string;
  intro: string; ending: string; stages: readonly PitDlcStage[];
  challenges: readonly PitDlcChallenge[]; rewards: readonly string[];
  role: 'fighter' | 'boss'; artStatus: 'generated' | 'not-generated';
  runtimeArenaId?: PitRuntimeArenaId;
  panorama?: { width: number; height: number; groundRatio: number; viewportWidthRatio: number; sectorOffsets: readonly number[] };
  rewardDefinitions: readonly {id:string;type:'title'|'banner'|'profile-frame';label:string;description:string}[];
}
export interface PitDlcCatalogue {
  schemaVersion: 1; gameId: 'yautja-the-pit'; contentVersion: 'pit-dlc-v1'; packs: readonly PitDlcPack[];
}
// Keep the original V43 manifest and cosmetic IDs usable on existing installs.
const sourceCatalogue = data as unknown as PitDlcCatalogue;
export const PIT_DLC_CATALOGUE: PitDlcCatalogue = {
  ...sourceCatalogue,
  packs: sourceCatalogue.packs.map(pack => pack.fighterId !== 'tracker' ? pack : {
    ...pack,
    challenges: pack.challenges.map(challenge => challenge.id !== 'tracker-challenge-2' ? challenge : {
      ...challenge, kind: 'technique-hits', title: 'Lâcher la meute',
      objective: 'Remporter le match après trois touches confirmées de la technique du Hellhound.',
    }),
  }),
};
const baseFighterIds = new Set<string>(campaignRivals.map(rival => rival.id));
export const PIT_CAMPAIGN_STAGE_IDS: ReadonlySet<string> = new Set(campaignRivals.map(rival => rival.stageId));
export const isPitBaseFighter = (fighterId: string): boolean => baseFighterIds.has(fighterId);
export const PIT_OPTIONAL_DLC_PACKS = PIT_DLC_CATALOGUE.packs;
export function pitPackAssetRoot(pack: PitDlcPack): string {
  return `/game/dlc/the-pit/${pack.id}/assets`;
}
const packById = new Map(PIT_DLC_CATALOGUE.packs.flatMap(pack => [[pack.id, pack], [pack.fighterId, pack]] as const));
const stageById = new Map(PIT_DLC_CATALOGUE.packs.flatMap(pack => pack.stages.map(stage => [stage.id as string, stage] as const)));
const stagePackById = new Map(PIT_DLC_CATALOGUE.packs.flatMap(pack => pack.stageIds.map(id => [id as string, pack] as const)));
export function getPitDlcPack(id: string): PitDlcPack | undefined {
  return packById.get(id);
}
export function getPitDlcStage(id: string): PitDlcStage | undefined {
  return stageById.get(id);
}
export function getPitDlcStagePack(id: string): PitDlcPack | undefined {
  return stagePackById.get(id);
}
export const PIT_DLC_STAGE_IDS = PIT_DLC_CATALOGUE.packs.flatMap(pack => pack.stageIds);
export const PIT_DLC_ARENAS = Object.fromEntries(PIT_DLC_CATALOGUE.packs.flatMap(pack => pack.stages.map(stage => [stage.id, {
  id: stage.id, name: stage.name, setting: stage.setting,
  width: 960 as const, height: 540 as const, groundY: 430 as const,
  leftWall: 54 as const, rightWall: 906 as const, spawnX: [300, 660] as const,
  competitiveHazards: false as const, palette: stage.palette ?? { sky: '#0b1113', ground: '#25292a', accent: '#b4c3aa' },
  layers: [],
}])));
export function pitDlcStageArtUrl(id: string): string | undefined {
  const pack = getPitDlcStagePack(id);
  return pack?.panorama ? `${pitPackAssetRoot(pack)}/stages/panorama.png` : undefined;
}
