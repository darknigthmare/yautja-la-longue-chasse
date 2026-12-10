import { ecologyV8EnemyForId } from "../ecologyV8";
import type { MissionDefinition } from "../types";
import type { HuntCustomLevelV1 } from "./huntCustomLevelV1";

/** Hostile ecology for boarding geometry. This data-only dependency must not
 * load allied campaign rosters while routes and their chronology initialize. */
export const SHIP_BOARDING_CREWS_V6 = [
  { classId:"escorte-coloniale", doctrine:"security", wave:"oseris-iv--vey-jungle-marine",
    boss:"oseris-iv--corporate-juggernaut", speed:1.04, damage:1.13,
    attacks:["burst","projectile","melee"] },
  { classId:"transport-synth", doctrine:"automated", wave:"acheron-sigma--sentinel-drone",
    boss:"acheron-sigma--war-construct", speed:0.94, damage:1.2,
    attacks:["projectile","area","charge"] },
  { classId:"brouilleur-renegat", doctrine:"infiltration", wave:"cinder-12--bad-blood-cloaked-stalker",
    boss:"cinder-12--bad-blood-duelist", speed:1.18, damage:1.08,
    attacks:["plasma","disc","melee"] },
] as const;
export const shipBoardingCrewForV6 = (classId:string) =>
  SHIP_BOARDING_CREWS_V6.find(item=>item.classId===classId) ?? null;

/** Real wave combat numbers, boss attack logic and V8 ecology behavior. */
export function applyShipBoardingCrewV6(classId:string, mission:MissionDefinition, level:HuntCustomLevelV1):{
  mission:MissionDefinition;level:HuntCustomLevelV1;errors:string[];
} {
  const profile=shipBoardingCrewForV6(classId);
  if(!profile) return {mission,level,errors:[]};
  const wave=ecologyV8EnemyForId(profile.wave),boss=ecologyV8EnemyForId(profile.boss);
  if(!wave || !boss || wave.category==="flora" || boss.category==="flora")
    return {mission,level,errors:["crew species missing or noncombatant"]};
  const enemyWaves=mission.enemyWaves.map(item=>({...item,
    damage:Math.round(item.damage*profile.damage),
    moveSpeed:Math.round(item.moveSpeed*profile.speed)}));
  const classBoss:MissionDefinition["boss"]={...mission.boss,name:boss.name,title:boss.role,
    silhouette:boss.category==="humanoid"?"human":boss.category==="bad-blood"?"yautja":"beast",
    moveSpeed:Math.round(mission.boss.moveSpeed*profile.speed),
    attacks:mission.boss.attacks.map((attack,i)=>({...attack,
      behavior:profile.attacks[i%profile.attacks.length] as MissionDefinition["boss"]["attacks"][number]["behavior"],
      damage:Math.round(attack.damage*profile.damage)}))};
  return {
    mission:{...mission,targetName:boss.name,
      targetKind:boss.category==="humanoid"?"human":boss.category==="bad-blood"?"yautja":"beast",
      enemyWaves,boss:classBoss,trophy:{...mission.trophy,targetName:boss.name}},
    level:{...level,roster:{...level.roster,
      waveSpecies:Object.fromEntries(enemyWaves.map(item=>[item.id,profile.wave])),
      bossSpecies:profile.boss}},errors:[]
  };
}
