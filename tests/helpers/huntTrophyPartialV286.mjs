import {createConservationScenarioV285} from './huntTrophyConservationV285.mjs';

/** A whole control and four real child-before-parent harvests. The shared
 * scenario uses production rites, field capacity, delivery and conservation.
 * It never assigns a specimen, exclusion, preparation stage or receipt. */
export const PARTIAL_TROPHY_CASES_V286=Object.freeze([
  {id:'v286-whole-mandible',speciesId:'bad-blood-duelist',partId:'mandible'},
  {id:'v286-partial-mandible',speciesId:'bad-blood-duelist',partId:'mandible',child:'tooth'},
  {id:'v286-partial-inner-jaw',speciesId:'xeno-drone',partId:'jaw',child:'tooth'},
  {id:'v286-partial-hound-jaw',speciesId:'hell-hound-stalker',partId:'jaw',child:'tooth'},
  {id:'v286-partial-synth-head',speciesId:'weyland-synth',partId:'head',child:'eye'},
]);

export function createPartialTrophyScenarioV286(){
  return createConservationScenarioV285({cases:PARTIAL_TROPHY_CASES_V286});
}
