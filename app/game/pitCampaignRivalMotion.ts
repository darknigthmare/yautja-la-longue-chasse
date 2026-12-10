import type { PitFighterState } from './systems/pitCombat';

/** Index in the six-by-four rigged sheet produced by prepare-pit-campaign-rival-art.py.
 * Attacks follow simulation phases. Idles and strides use simulation ticks so pausing
 * or replaying a duel also pauses or reproduces its motions.
 */
export function pitCampaignRivalMotionFrame(fighter: PitFighterState, simulationFrame: number): number {
  const tick = Math.floor(Math.max(0, simulationFrame));
  if (fighter.health <= 0 || fighter.phase === 'knockdown') return 23;
  if (fighter.phase === 'hitstun') return 21;
  if (fighter.action?.kind === 'throw') return 22;
  if (fighter.action?.kind === 'attack') {
    const kind = fighter.action.attack;
    if (fighter.phase === 'recovery') return 15;
    if (kind === 'technique') return fighter.phase === 'startup' ? 19 : 20;
    if (kind === 'heavy') return fighter.phase === 'startup' ? 16 : 17;
    if (fighter.phase === 'startup') return 13;
    return kind === 'medium' ? 18 : 14;
  }
  if (!fighter.grounded) return fighter.velocityY >= 0 ? 11 : 12;
  if (fighter.guard === 'low' || (fighter.phase === 'blockstun' && fighter.crouching)) return 10;
  if (fighter.guard || fighter.phase === 'blockstun') return 7 + (Math.floor(tick / 10) % 2);
  if (fighter.crouching) return 9;
  if (Math.abs(fighter.velocityX) > .25) {
    const forward = fighter.velocityX * fighter.facing > 0;
    return (forward ? 3 : 5) + Math.floor(tick / 6) % 2;
  }
  return [0, 1, 0, 2][Math.floor(tick / 10) % 4];
}
