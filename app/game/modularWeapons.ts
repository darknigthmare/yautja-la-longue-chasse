import manifest from './data/modularWeaponKits.json';
import { multiplyAffine, type AffineMatrix } from './hunterRig';

export interface WeaponPartPoint { readonly x: number; readonly y: number }
export interface WeaponPartJoint {
  readonly type: 'fixed' | 'hinge' | 'slide' | 'chain' | 'recoil';
  readonly minimum?: number; readonly maximum?: number;
  readonly closedDegrees?: number; readonly openDegrees?: number;
  readonly axis?: WeaponPartPoint; readonly travel?: number; readonly phaseOffset?: number;
}
export interface ModularWeaponPart {
  readonly id: string; readonly label: string; readonly parentId: string | null; readonly src: string;
  readonly sourceRect: WeaponPartPoint & { readonly width: number; readonly height: number };
  readonly pivot: WeaponPartPoint; readonly joint: WeaponPartJoint; readonly z: number;
  readonly role: string;
  readonly sha256: string; readonly bytes: number; readonly visiblePixels: number;
}
export interface ModularWeaponKit {
  readonly id: string; readonly modelId: string; readonly visualId: string;
  readonly width: number; readonly height: number; readonly sourceScale: 1;
  readonly masterSrc: string; readonly masterSha256: string; readonly sourcePixelUnit: 'native-pixel';
  readonly includesMount: boolean; readonly includesHousing: boolean;
  readonly sourceView: string; readonly hiddenSurfaceStatus: string;
  readonly artStatus: 'generated-unvalidated'; readonly canonicalFidelity: 'not-certified-1-to-1';
  readonly maxAlphaError: 0; readonly maxVisibleChannelError: 0;
  readonly parts: readonly ModularWeaponPart[];
}
export interface ModularWeaponPose {
  readonly deployment?: number; readonly recoil?: number; readonly attack?: number;
  readonly phase?: number; readonly explode?: number;
  readonly projectileVisible?: boolean;
  /** Opt-in shoulder aiming in master-source space. Only the single barrel
   * branch turns; the base and support retain their own mechanical joints. */
  readonly barrelAimRadians?: number;
}
const identity = (): AffineMatrix => ({a:1,b:0,c:0,d:1,e:0,f:0});
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const clamp = (n: unknown, min: number, max: number, fallback=0) => finite(n) ? Math.min(max,Math.max(min,n)) : fallback;
const isObject = (v: unknown): v is Record<string,unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const point = (p: unknown): p is WeaponPartPoint => isObject(p)&&finite(p.x)&&finite(p.y);
const id = (v: unknown): v is string => typeof v==='string' && /^[a-z0-9][a-z0-9-]*$/.test(v);
/** Fail closed: malformed/cyclic graphs never reach either renderer. */
export function compileModularWeaponKits(raw: unknown): readonly ModularWeaponKit[] {
  if(!isObject(raw)||raw.schemaVersion!==1||!Array.isArray(raw.kits))return [];
  const counts=new Map<string,number>(),visualCounts=new Map<string,number>();
  for(const k of raw.kits)if(isObject(k)){
    if(typeof k.id==='string')counts.set(k.id,(counts.get(k.id)??0)+1);
    if(typeof k.visualId==='string')visualCounts.set(k.visualId,(visualCounts.get(k.visualId)??0)+1);
  }
  const result:ModularWeaponKit[]=[];
  for(const k of raw.kits){
    if(!isObject(k)||!id(k.id)||!id(k.modelId)||k.visualId!==k.id||counts.get(k.id)!==1||visualCounts.get(k.visualId)!==1
      ||!Number.isInteger(k.width)||!Number.isInteger(k.height)||!finite(k.width)||!finite(k.height)||k.width<=0||k.height<=0||k.sourceScale!==1
      ||k.sourcePixelUnit!=='native-pixel'||k.artStatus!=='generated-unvalidated'||k.canonicalFidelity!=='not-certified-1-to-1'
      ||typeof k.includesMount!=='boolean'||typeof k.includesHousing!=='boolean'
      ||k.masterSrc!==`/assets/produced-arsenal/${k.id}.png`||k.maxAlphaError!==0||k.maxVisibleChannelError!==0
      ||!Array.isArray(k.parts)||!k.parts.length||k.parts.length>96)continue;
    const seen=new Set<string>(); let valid=true;
    for(const p of k.parts){
      if(!isObject(p)||!id(p.id)||seen.has(p.id)||typeof p.label!=='string'
        ||p.src!==`/assets/modular-weapons/${k.id}/${p.id}.png`
        ||!point(p.pivot)||p.pivot.x<0||p.pivot.x>k.width||p.pivot.y<0||p.pivot.y>k.height
        ||!isObject(p.sourceRect)||!point(p.sourceRect)||!finite(p.sourceRect.width)||!finite(p.sourceRect.height)
        ||![p.sourceRect.x,p.sourceRect.y,p.sourceRect.width,p.sourceRect.height].every(Number.isInteger)
        ||p.sourceRect.width<=0||p.sourceRect.height<=0||p.sourceRect.x<0||p.sourceRect.y<0
        ||p.sourceRect.x+p.sourceRect.width>k.width||p.sourceRect.y+p.sourceRect.height>k.height
        ||p.parentId!==null&&(!id(p.parentId)||!seen.has(p.parentId))||!finite(p.z)||!id(p.role)
        ||!isObject(p.joint)||!['fixed','hinge','slide','chain','recoil'].includes(String(p.joint.type))){valid=false;break;}
      const joint=p.joint;
      if(['minimum','maximum','closedDegrees','openDegrees','travel','phaseOffset'].some(key=>joint[key]!==undefined&&!finite(joint[key]))
        ||joint.axis!==undefined&&!point(joint.axis)
        ||finite(joint.minimum)&&finite(joint.maximum)&&joint.minimum>joint.maximum){valid=false;break;}
      seen.add(p.id);
    }
    if(valid)result.push(k as unknown as ModularWeaponKit);
  }
  return Object.freeze(result);
}
export const MODULAR_WEAPON_KITS=compileModularWeaponKits(manifest);
const byVisual=new Map(MODULAR_WEAPON_KITS.map(k=>[k.visualId,k]));
export const modularWeaponKit=(visualId:unknown):ModularWeaponKit|null=>typeof visualId==='string'?byVisual.get(visualId)??null:null;

/** Every crop is transformed in its master's pixel space; parts never acquire individual scales. */
export function solveModularWeapon(kit:ModularWeaponKit, pose:ModularWeaponPose={}) {
  const deployment=clamp(pose.deployment,0,1,1),recoil=clamp(pose.recoil,0,1),attack=clamp(pose.attack,0,1);
  const phase=finite(pose.phase)?pose.phase:0,explode=clamp(pose.explode,0,1);
  const parents=new Map<string,AffineMatrix>();
  return kit.parts.map((part,index)=>{
    const joint=part.joint,pivot=part.pivot;let rotation=0,dx=0,dy=0;
    if(joint.type==='hinge')rotation=(joint.closedDegrees??0)*(1-deployment)+(joint.openDegrees??0)*deployment;
    if(joint.type==='chain')rotation=Math.sin(phase*Math.PI*2-(joint.phaseOffset??index*.45))*attack*(joint.maximum??18);
    if(joint.type==='slide'||joint.type==='recoil'){
      const travel=(joint.travel??0)*(joint.type==='slide'?1-deployment:recoil);
      dx=(joint.axis?.x??-1)*travel;dy=(joint.axis?.y??0)*travel;
    }
    rotation=clamp(rotation,joint.minimum??-180,joint.maximum??180);
    if(part.role==='barrel'&&finite(pose.barrelAimRadians)){
      const parent=part.parentId?parents.get(part.parentId):undefined;
      const parentRotation=parent?Math.atan2(parent.b,parent.a):0;
      const current=parentRotation+rotation*Math.PI/180;
      const change=Math.atan2(Math.sin(pose.barrelAimRadians-current),Math.cos(pose.barrelAimRadians-current));
      rotation+=change*deployment*180/Math.PI;
    }
    const radians=rotation*Math.PI/180,cos=Math.cos(radians),sin=Math.sin(radians);
    const own={a:cos,b:sin,c:-sin,d:cos,e:pivot.x-cos*pivot.x+sin*pivot.y+dx,f:pivot.y-sin*pivot.x-cos*pivot.y+dy};
    const masterMatrix=multiplyAffine(part.parentId?parents.get(part.parentId)??identity():identity(),own);
    parents.set(part.id,masterMatrix);
    const spread=explode*Math.min(kit.width,kit.height)*.24;
    const angle=Math.PI*2*index/kit.parts.length;
    const offset={a:1,b:0,c:0,d:1,e:part.sourceRect.x+Math.cos(angle)*spread,f:part.sourceRect.y+Math.sin(angle)*spread};
    return {part,matrix:multiplyAffine(masterMatrix,offset),masterMatrix};
  }).filter(({part})=>pose.projectileVisible!==false||part.role!=='projectile').sort((a,b)=>a.part.z-b.part.z);
}
