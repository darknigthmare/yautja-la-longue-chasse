/** Authored Homeworld stories. Regions, customs and events are original to this game.
 * Duration ranges are design budgets, not measured play time or franchise facts. */
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';

export type RegionalQuestTierV244 = 'surface' | 'depths' | 'elite';
export type RegionalQuestLocationV244 = 'surface' | 'upper' | 'deep' | 'elite' | 'hall';
export type RegionalQuestActivityV244 = 'inspect' | 'observe' | 'recover' | 'hunt' | 'choose' | 'return';
export interface RegionalQuestChoiceV244 {
  id: string;
  label: string;
  consequence: string;
  /** The next act really changes its required activity and displayed objective. */
  nextActivity: Exclude<RegionalQuestActivityV244, 'choose' | 'return'>;
  nextObjective: string;
  flag: string;
}
export interface RegionalQuestStageV244 {
  id: string;
  title: string;
  location: RegionalQuestLocationV244;
  activity: RegionalQuestActivityV244;
  objective: string;
  revelation: string;
  choices?: RegionalQuestChoiceV244[];
}
export interface RegionalQuestDefinitionV244 {
  id: string;
  regionId: HomeworldRegionIdV68;
  number: number;
  title: string;
  tier: RegionalQuestTierV244;
  arc: { id: string; title: string; chapter: number; total: number } | null;
  prerequisites: string[];
  discovery: { kind: 'trail' | 'signal' | 'witness' | 'encounter' | 'remains'; text: string };
  premise: string;
  giver: { name: string; role: string; motive: string; limitedKnowledge: string };
  estimatedMinutes: [number, number];
  stages: RegionalQuestStageV244[];
  delayedConsequence: string;
  failureRecovery: string;
  reward: { marks: number; recognition: string };
  culture: { status: 'original-compatible'; localRule: string; sourceIds: string[] };
  presentation: { gesture: string; line: string; environmentalCue: string };
}
