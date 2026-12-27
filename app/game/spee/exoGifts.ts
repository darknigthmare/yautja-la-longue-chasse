import tuning from './data/exoGifts.json';
import campaign from './data/exoCampaignBeasts.json';
import {ecologyOf} from './exoLineages';
import type {ExoWorld, Niche} from './exoBestiary';

/** What a few beasts of the campaign do that no other does: they fly, they hunt from under the ground, or their wounds close. */
export type Gift = 'fly' | 'burrow' | 'regrow';
export const giftTuning = tuning;
type Own = {gift?: Gift; vigor?: number; temper?: string; says?: string};
const own = (kin?: string) => kin ? (campaign.beasts as Record<string, Own>)[kin] : undefined;
export const giftOfKin = (kin?: string) => own(kin)?.gift;
/** Its own words and strength, for the card of its species. */
export const campaignCard = (w: ExoWorld, biome: string, niche: Niche): Own => own(ecologyOf(w, biome).beasts[niche].kin) ?? {};

/** Metres over the ground that suit it now. Negative: under it. */
export function giftGoal(gift: Gift | undefined, mode: string | undefined, activity: string) {
  if (gift === 'fly') {
    const {roamM, circleM, tellM, fleeM} = tuning.fly;
    return mode === 'circle' ? circleM : mode === 'tell' ? tellM : mode === 'flee' ? fleeM : mode === 'charge' || mode === 'recover' || mode === 'held' ? 0
      // Unaware, it comes down to rest: that is when a blade can reach it.
      : activity === 'rest' || activity === 'graze' ? 0 : activity === 'flee' ? fleeM : roamM;
  }
  if (gift === 'burrow') {
    const {restM, underM, tellM} = tuning.burrow;
    return mode === 'circle' || mode === 'flee' ? -underM : mode === 'tell' ? -tellM : mode === 'charge' || mode === 'recover' || mode === 'held' ? 0 : activity === 'rest' ? -restM : 0;
  }
  return 0;
}
/** One instant of the way there. */
export function giftStep(gift: Gift, height: number, goal: number, mode: string | undefined, seconds: number) {
  const {fly, burrow} = tuning, up = goal > height;
  const mps = gift === 'fly' ? up ? fly.climbMps : mode === 'charge' ? fly.diveMps : fly.fallMps : up ? burrow.burstMps : burrow.digMps;
  return up ? Math.min(goal, height + mps * seconds) : Math.max(goal, height - mps * seconds);
}
/** Earth over its back: no eye, no shot and no blade gets through, except a blow that shakes the ground. */
export const buried = (height: number) => height < -tuning.burrow.coverM;
