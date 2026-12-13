import {heightAtV1,kindAtV1,isShrubKindV1,type IslesMapV1} from "./islesMapV1";

/** The native hunt's visibleHuntCompanionTarget rule, expressed in Isles metres. */
export interface IslesCompanionTargetV268 {id:string;x:number;y:number;z:number;health:number;cloaked?:boolean;
  /** Aim offset above the actual y, normally one metre above companion feet.
   * Airborne scouts supply their centre as y and an explicit zero offset. */
  aimHeight?:number}
export function visibleIslesCompanionTargetV268(enemy:{x:number;y:number;z:number;facing:number},hunter:{x:number;y:number;z:number;cloaked?:boolean},
  companions:readonly IslesCompanionTargetV268[]|undefined,clear:(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>boolean):IslesCompanionTargetV268|null {
  // No companion in the field (the usual case): nothing to look for, and no line of sight to trace (ISLES-VIE-PERF).
  if(!companions?.length)return null;
  const self={...enemy,y:enemy.y+1},player={...hunter,y:hunter.y+1};
  const distance=(p:{x:number;y:number;z:number})=>Math.hypot(p.x-self.x,p.y-self.y,p.z-self.z);
  const aim=(member:IslesCompanionTargetV268)=>({...member,y:member.y+(member.aimHeight??1)});
  // The hunter's own distance is traced only for a companion already within reach: the same answer, fewer sight lines.
  let seenPlayer:number|null=null;
  const playerDistance=()=>seenPlayer??=(!hunter.cloaked&&clear(self,player)?distance(player):Infinity);
  return companions.filter(member=>{
    const center=aim(member),range=distance(center);
    return member.health>0&&!member.cloaked&&range<460/40&&range<playerDistance()&&
      ((center.x-self.x)*Math.sin(enemy.facing)+(center.z-self.z)*Math.cos(enemy.facing)>=0||range<=145/40)&&clear(self,center);
  }).sort((a,b)=>distance(aim(a))-distance(aim(b)))[0]??null;
}

/** The same column/vegetation obstruction used by the living world's eyes. */
export function islesCompanionLineOfSightV268(map:IslesMapV1,a:{x:number;y:number;z:number},b:{x:number;y:number;z:number}):boolean {
  const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(map.tileMeters/2)));
  const ax=Math.floor(a.x/map.tileMeters),az=Math.floor(a.z/map.tileMeters),bx=Math.floor(b.x/map.tileMeters),bz=Math.floor(b.z/map.tileMeters);
  for(let i=1;i<steps;i++){const t=i/steps,x=Math.floor((a.x+(b.x-a.x)*t)/map.tileMeters),z=Math.floor((a.z+(b.z-a.z)*t)/map.tileMeters);
    if(x===ax&&z===az||x===bx&&z===bz)continue;
    if(a.y+(b.y-a.y)*t<heightAtV1(map,x,z)+(isShrubKindV1(kindAtV1(map,x,z))?1.1:0))return false;
  }
  return true;
}
