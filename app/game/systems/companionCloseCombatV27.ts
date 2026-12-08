import type { WeaponId } from "../types";
import { expeditionMemberLoadout, type ExpeditionMemberId } from "./planetInsertion";
import type { HuntTacticalOrderV25 } from "./huntTacticalOrdersV25";

/**
 * V27: close combat MAY use only the two weapons already recorded in the
 * recruited character's real Loadout. Historic smart discs, plasma guns,
 * bow and source-specific Exalted/Dark gear remain in their OWN equipment
 * categories; they are not converted into phantom "melee projectiles".
 *
 * Physical reach is measured from the real actor/hostile collision centers.
 * The existing line-of-sight and engaged-hostile gates remain mandatory.
 */
export const HUNT_CLOSE_COMBAT_REACH_V27 = Object.freeze({
  wristblades: 108,
  combistick: 146,
  unverified: 108,
});

export type HuntCloseWeaponV27 = "wristblades" | "combistick" | null;
export interface HuntCloseCombatKitV27 {
  id: ExpeditionMemberId;
  weaponId: HuntCloseWeaponV27;
  /** A real 0/1 slot in the original personal loadout; no weapon purchase. */
  weaponSlot: 0 | 1;
  reach: number;
  /** Silhouette choice in the already existing modular hunter rig only. */
  bladeExtensionOnStrike: boolean;
  /** No copied historic equipment or upgrade claim. */
  signatureArt1to1Certified: false;
  source: "recorded-loadout" | "unverified-close-defence";
}

type LoadoutMelee = readonly [WeaponId, WeaponId];

function orderedMelee(
  weaponIds: LoadoutMelee,
  order: HuntTacticalOrderV25,
): { weaponId: HuntCloseWeaponV27; weaponSlot: 0|1 } {
  const wristSlot=weaponIds.indexOf("wristblades");
  const spearSlot=weaponIds.indexOf("combistick");
  const wantSpear=order==="follow" || order==="guard";
  if (wantSpear && spearSlot>=0)
    return {weaponId:"combistick",weaponSlot:spearSlot as 0|1};
  if (wristSlot>=0)
    return {weaponId:"wristblades",weaponSlot:wristSlot as 0|1};
  if (spearSlot>=0)
    return {weaponId:"combistick",weaponSlot:spearSlot as 0|1};
  // This companion may still defend at the existing baseline range, but
  // its source-locked sword/disc/bow/plasma weapon is NOT represented as
  // an invented wristblade or combistick.
  return {weaponId:null,weaponSlot:0};
}

export function companionCloseCombatKitV27(
  id:ExpeditionMemberId,order:HuntTacticalOrderV25,
):HuntCloseCombatKitV27 {
  const loadout=expeditionMemberLoadout(id);
  const selected=orderedMelee(loadout.weaponIds,order);
  return {
    id,...selected,
    reach:selected.weaponId===null
      ? HUNT_CLOSE_COMBAT_REACH_V27.unverified
      : HUNT_CLOSE_COMBAT_REACH_V27[selected.weaponId],
    bladeExtensionOnStrike:selected.weaponId==="wristblades",
    signatureArt1to1Certified:false,
    source:selected.weaponId ? "recorded-loadout":"unverified-close-defence",
  };
}

export function companionCloseCombatLabelV27(kit:HuntCloseCombatKitV27):string {
  return kit.weaponId==="combistick" ? "Combistick de l'équipement"
    : kit.weaponId==="wristblades" ? "Wristblades de l'équipement"
    : "Défense rapprochée (arme signature non certifiée)";
}

/**
 * One physical target, no reach multipliers or ranged conversion:
 * covers, collision, active enemy and target locks remain in huntInsertion.
 */
export const companionStrikeInReachV27 = (
  kit:HuntCloseCombatKitV27,source:{x:number;y:number},target:{x:number;y:number},
):boolean =>
  Number.isFinite(source.x)&&Number.isFinite(source.y)&&
  Number.isFinite(target.x)&&Number.isFinite(target.y)&&
  Math.hypot(source.x-target.x,source.y-target.y) <= kit.reach;


/**
 * V27.1: no spear/lame can travel THROUGH the living (or physically downed)
 * second member to strike a target. This checks only collision geometry,
 * without giving allies invulnerability or fabricating actual friendly damage.
 */
export interface CompanionMeleeFriendV271 {
  x:number;y:number;width:number;height:number;
  status:"active"|"downed"|"left-behind"|"boarding"|"extracted";
}

function finitePointV271(value:{x:number;y:number}):boolean {
  return Number.isFinite(value.x)&&Number.isFinite(value.y);
}

/** Liang-Barsky / slab clipping of a line segment to a rectangular body. */
function segmentCrossesBodyV271(
  start:{x:number;y:number},end:{x:number;y:number},
  body:CompanionMeleeFriendV271,
):boolean {
  let enter=0,exit=1;
  for(const axis of ["x","y"] as const) {
    const low=body[axis]-5;
    const high=body[axis]+(axis==="x"?body.width:body.height)+5;
    const span=end[axis]-start[axis];
    if(Math.abs(span)<1e-9){
      if(start[axis]<low||start[axis]>high)return false;
      continue;
    }
    const a=(low-start[axis])/span;
    const b=(high-start[axis])/span;
    enter=Math.max(enter,Math.min(a,b));
    exit=Math.min(exit,Math.max(a,b));
    if(enter>exit)return false;
  }
  // Ignore a body strictly beyond the intended target or entirely behind
  // the weapon origin; an actor in the actual stroke lane blocks the stroke.
  return enter<=0.98 && exit>=0.02;
}

/** Pure physical safety check, irrespective of gear tier or mastery XP. */
export function companionMeleeCorridorClearV271(
  source:{x:number;y:number},target:{x:number;y:number},
  comrades:readonly CompanionMeleeFriendV271[],
):boolean {
  if(!finitePointV271(source)||!finitePointV271(target))return false;
  for(const body of comrades){
    if(body.status==="extracted"||body.status==="boarding")continue;
    if(!finitePointV271(body)||!Number.isFinite(body.width)||!Number.isFinite(body.height)||
       body.width<=0||body.height<=0)return false;
    if(segmentCrossesBodyV271(source,target,body))return false;
  }
  return true;
}
