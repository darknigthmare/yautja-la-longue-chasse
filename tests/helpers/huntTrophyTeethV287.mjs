import {createConservationScenarioV285} from './huntTrophyConservationV285.mjs';

/** Three real donors, each yielding its selected tooth before its remaining
 * jaw. The shared harness calls production rites, delivery and conservation;
 * it does not manufacture specimens, exclusions, stages or tool receipts. */
export const TOOTH_TROPHY_CASES_V287=Object.freeze([
  {id:'v287-badblood',speciesId:'bad-blood-duelist',partId:'mandible',child:'tooth'},
  {id:'v287-drone',speciesId:'xeno-drone',partId:'jaw',child:'tooth'},
  {id:'v287-hellhound',speciesId:'hell-hound-stalker',partId:'jaw',child:'tooth'},
]);

export function createToothTrophyScenarioV287(){
  return createConservationScenarioV285({cases:TOOTH_TROPHY_CASES_V287});
}
