/** The Isles V1 · combat tactics of the bosses (Story ISLES-IA-ANIM): strafing at the range they keep, a side dodge when the
 * hunter fires, the telegraph of an attack, the stagger of a heavy blow and the roar of a new phase.
 * Tuning: `bosses` of app/game/data/islesActorMotionV1.json, by boss id; read by stepIslesBossV1 (islesBossV1) when the boss
 * definition carries `tacticsV1` (islesBossRulesWithTacticsV1). */
import motionJson from "../data/islesActorMotionV1.json";
import {islesBossPoseV1, type IslesBodyPoseV1} from "./islesActorPoseV1";

/** Tactics of one boss. */
export interface IslesBossTacticsV1 {
  /** Metres a second sideways while it holds its range, and seconds before it changes side. */
  strafeSpeed: number; strafeSeconds: number;
  /** Side jump when the hunter fires: metres, seconds, and seconds before the next one. */
  dodgeMeters: number; dodgeSeconds: number; dodgeCooldown: number;
  /** Seconds before an attack strikes during which it is telegraphed (pose only: the cadence is unchanged). */
  telegraphSeconds: number;
  /** A blow of at least this damage (after the factors of the phase) staggers it this long: no move, no attack. */
  staggerDamage: number; staggerSeconds: number;
  /** Seconds of the roar of a new phase (after the first): no move, no attack. */
  roarSeconds: number;
}

export const ISLES_BOSS_TACTICS_V1: Readonly<Record<string, IslesBossTacticsV1>> = motionJson.bosses;

/** Boss rules whose bosses listed in `tactics` carry their tactics. The rules are not changed. */
export function islesBossRulesWithTacticsV1<T extends {bosses: Record<string, object>}>(rules: T,
  tactics: Readonly<Record<string, IslesBossTacticsV1>> = ISLES_BOSS_TACTICS_V1): T {
  const bosses: Record<string, object> = {};
  for (const [id, def] of Object.entries(rules.bosses)) bosses[id] = tactics[id] ? {...def, tacticsV1: tactics[id]} : def;
  return {...rules, bosses};
}

/** The part of a fight a pose is read from (IslesBossStateV1 fits). */
export interface IslesBossPoseStateV1 {
  status: string; seconds: number;
  stagger?: number; roar?: number; dodge?: number; side?: number; windup?: string | null; attackAt?: number; moving?: boolean;
}

/** The pose of a boss in its fight (islesActorPoseV1). */
export function islesBossFightPoseV1(state: IslesBossPoseStateV1): IslesBodyPoseV1 {
  return islesBossPoseV1({status: state.status, moving: !!state.moving, stagger: state.stagger, roar: state.roar, dodge: state.dodge,
    windup: !!state.windup, side: state.side, attackAgo: state.attackAt === undefined ? undefined : state.seconds - state.attackAt});
}
