import type { ShipInteriorPlanV5 } from "./shipInteriorPlanV5";

/**
 * Original-ship security doctrines during extraction, after the HuntCanvas
 * boss fight. These are NOT named marines or historical movie characters.
 * Contacts have their own sight/reaction ranges and damage, so the hull class
 * changes actual gameplay rather than simply the colour of a guard.
 */
export type ShipEscapeCrewDoctrineV10 = "colonial" | "synthetic" | "bad-blood" | "generic";
export interface ShipEscapeCrewContactV10 {
  id: string;
  roomId: string;
  x: number;
  doctrine: ShipEscapeCrewDoctrineV10;
  label: string;
  detectionRange: number;
  crouchDetectionRange: number;
  attackRange: number;
  damagePerSecond: number;
  alertMultiplier: number;
  reinforcement: boolean;
}
const DOCTRINES:Readonly<Record<ShipEscapeCrewDoctrineV10,{
  label:string;detectionRange:number;crouchDetectionRange:number;attackRange:number;
  damagePerSecond:number;alertMultiplier:number;patrolSpeed:number;
}>>=Object.freeze({
  colonial:{label:"Garde colonial armé",detectionRange:158,crouchDetectionRange:65,
    attackRange:96,damagePerSecond:11,alertMultiplier:1.1,patrolSpeed:1.08},
  synthetic:{label:"Drone de défense autonome",detectionRange:195,crouchDetectionRange:111,
    attackRange:90,damagePerSecond:13,alertMultiplier:1.25,patrolSpeed:.8},
  "bad-blood":{label:"Traqueur Bad Blood",detectionRange:148,crouchDetectionRange:94,
    attackRange:63,damagePerSecond:17,alertMultiplier:1.35,patrolSpeed:1.35},
  generic:{label:"Gardien de coursive",detectionRange:125,crouchDetectionRange:43,
    attackRange:55,damagePerSecond:10,alertMultiplier:1,patrolSpeed:1},
});
export function shipEscapeDoctrineV10(classId:string):ShipEscapeCrewDoctrineV10 {
  if(classId==="escorte-coloniale")return "colonial";
  if(classId==="transport-synth")return "synthetic";
  if(classId==="brouilleur-renegat")return "bad-blood";
  return "generic";
}
/** Pure, bounded chase roster, deterministic in the ship's elapsed time. */
export function shipEscapeCrewContactsV10(
  plan:ShipInteriorPlanV5,
  elapsed:number,
  approach:"furtif"|"assaut"="furtif",
  alarm=0,
):ShipEscapeCrewContactV10[] {
  const doctrine=shipEscapeDoctrineV10(plan.classId);
  const profile=DOCTRINES[doctrine];
  const t=Number.isFinite(elapsed)?Math.max(0,Math.min(86_400,elapsed)):0;
  const danger=Number.isFinite(alarm)?Math.max(0,Math.min(100,alarm)):0;
  const contacts:ShipEscapeCrewContactV10[]=[];
  for(const [i,room] of plan.rooms.entries()){
    if(["airlock","extraction","medbay","crew"].includes(room.kind)||room.width<240)continue;
    const base=i%3===1;
    const reinforce=doctrine!=="generic"&&danger>=75&&approach==="assaut"&&i%4===2;
    if(!base&&!reinforce)continue;
    const radius=Math.min(75,room.width*.18);
    const offset=reinforce?Math.PI*.63:0;
    const patrol=Math.sin(t*1.75*profile.patrolSpeed+i+offset)*radius;
    const x=room.startX+room.width*(reinforce ? 0.32 : 0.54)+patrol;
    contacts.push({
      id:"security-"+i+(reinforce?"-reinforcement":""),
      roomId:room.id,
      x:Math.max(room.startX+22,Math.min(room.startX+room.width-22,x)),
      doctrine,label:profile.label,
      detectionRange:profile.detectionRange,
      crouchDetectionRange:profile.crouchDetectionRange,
      attackRange:profile.attackRange,
      damagePerSecond:profile.damagePerSecond*(approach==="assaut"?1.1:.85),
      alertMultiplier:profile.alertMultiplier,
      reinforcement:reinforce,
    });
  }
  return contacts.slice(0,24);
}
export function auditShipEscapeCrewV10():string[] {
  const issues:string[]=[];
  for(const [id,profile] of Object.entries(DOCTRINES)){
    if(profile.attackRange<=0||profile.detectionRange<profile.attackRange||
      profile.crouchDetectionRange<=0||profile.damagePerSecond<=0||
      !Number.isFinite(profile.patrolSpeed))
      issues.push("invalid security doctrine: "+id);
  }
  return issues;
}
