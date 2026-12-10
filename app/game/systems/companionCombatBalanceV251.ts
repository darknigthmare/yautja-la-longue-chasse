/**
 * V25.1 — convergence contract for the two independent *earned* mastery
 * tracks (field extraction V22 and personal loyalty V23).
 *
 * They are two forms of training, not stackable duplicate damage modifiers.
 * The existing pledged +2 finale remains separate and can apply only after
 * the actual six chapters/choice. This module does not grant loyalty, XP,
 * perks, equipment, actor rights or any SaveGame fields.
 */
export const COMPANION_DAMAGE_CAPS_V251 = Object.freeze({
  fieldMastery: 4,
  loyaltyMastery: 3,
  pledged: 2,
  earnedMax: 4,
  combinedMax: 6,
});

const bounded = (value:unknown,max:number):number =>
  typeof value==="number"&&Number.isSafeInteger(value)&&value>=0&&value<=max
    ? value : 0;

export interface CompanionCombatBonusV251 {
  field: number;
  loyalty: number;
  earned: number;
  pledged: number;
  total: number;
}

/** Never stack both XP sources: use the better genuine mastery; add a
 * verified pledge separately. An absent future V23 source means zero.
 */
export function combineCompanionCombatBonusesV251(input:{
  fieldMasteryDamage:unknown;
  loyaltyMasteryDamage?:unknown;
  pledged:boolean;
}):CompanionCombatBonusV251 {
  const field=bounded(input.fieldMasteryDamage,COMPANION_DAMAGE_CAPS_V251.fieldMastery);
  const loyalty=bounded(input.loyaltyMasteryDamage,COMPANION_DAMAGE_CAPS_V251.loyaltyMastery);
  const earned=Math.min(COMPANION_DAMAGE_CAPS_V251.earnedMax,Math.max(field,loyalty));
  const pledged=input.pledged===true?COMPANION_DAMAGE_CAPS_V251.pledged:0;
  return {field,loyalty,earned,pledged,total:earned+pledged};
}
