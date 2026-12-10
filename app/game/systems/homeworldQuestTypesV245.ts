/** V245 hunting stories have their own immutable authoring and replay contract.
 * V244 definitions remain available to every historical saved outing. */
import type { RegionalQuestDefinitionV244, RegionalQuestLocationV244, RegionalQuestTierV244 } from './homeworldQuestTypesV244';

export type RegionalQuestTierV245 = RegionalQuestTierV244;
export type RegionalQuestLocationV245 = RegionalQuestLocationV244;
export type RegionalQuestActivityV245 = 'inspect' | 'observe' | 'recover' | 'hunt' | 'choose' | 'talk' | 'return';
export type RegionalQuestContactRoleV245 = 'hunter' | 'guard' | 'instructor' | 'artisan' | 'healer' | 'archivist' | 'porter' | 'guide';
export interface RegionalQuestContactV245 { name: string; role: string; visualRole: RegionalQuestContactRoleV245 }
export interface RegionalQuestDialogueLineV245 { speaker: 'hunter' | 'contact'; text: string }
export interface RegionalQuestEncounterV245 { role: 'guard'; count: 1 | 2 | 3 }
export interface RegionalQuestChoiceV245 {
  id: string; label: string; consequence: string;
  nextActivity: Exclude<RegionalQuestActivityV245, 'choose' | 'talk' | 'return'>;
  nextObjective: string;
  /** Required when nextActivity is hunt; absent on every other branch. */
  nextEncounter?: RegionalQuestEncounterV245;
  nextCommentary?: string;
  flag: string;
}
export interface RegionalQuestStageV245 {
  id: string; title: string; location: RegionalQuestLocationV245;
  activity: RegionalQuestActivityV245; objective: string; revelation: string;
  /** The hunter's own spoken/thought reaction, shown only after this act. */
  commentary: string;
  choices?: RegionalQuestChoiceV245[];
  /** Physical conversation at this story's hall contact; 3–6 native E presses. */
  dialogue?: RegionalQuestDialogueLineV245[];
  encounter?: RegionalQuestEncounterV245;
}
export interface RegionalQuestDefinitionV245 extends Omit<RegionalQuestDefinitionV244, 'stages'> {
  actionProfile: 'hunt' | 'respite';
  contact: RegionalQuestContactV245;
  stages: RegionalQuestStageV245[];
}
