import type {WeaponBurnStateV275} from "../systems/phgWeaponBurnV275";
import type {WeaponBleedState} from "../systems/weaponModelGameplay";

/** Local feedback for accepted equipment actions. No combat, asset identity or
 * resource is created by a visual sample. Distances are Isles metres. */
export interface IslesWeaponEffectV284 {
  kind:"sonic"|"shield"|"targeting"|"stabilizer"|"recon"|"drone"|"burn"|"bleed";
  radius:number;
  progress:number;
  opacity:number;
  modelId?:string;
  burn?:Readonly<WeaponBurnStateV275>;
  bleed?:Readonly<WeaponBleedState>;
}
export interface IslesAcceptedActivationV284 {
  kind:"sonic"|"targeting"|"shield"|"stabilizer"|"recon";
  weapon:string;
  modelId:string;
  origin:{x:number;y:number;z:number};
  radius:number;
  targetIds:readonly string[];
  duration:number;
  action?:"activate"|"pulse"|"recall"|"returned"|"landed"|"spent"|"damaged";
}
export interface IslesWeaponFeedbackV284 {
  serial:number;
  activations:(IslesAcceptedActivationV284 & {serial:number;at:number;facing:number})[];
}
export const createIslesWeaponFeedbackV284=():IslesWeaponFeedbackV284=>({serial:0,activations:[]});

export function recordIslesWeaponActivationsV284(state:IslesWeaponFeedbackV284,
  activations:readonly IslesAcceptedActivationV284[],at:number,facing:number):void {
  if(!Number.isFinite(at)||!Number.isFinite(facing))return;
  for(const activation of activations){
    if(![activation.origin.x,activation.origin.y,activation.origin.z,activation.radius,activation.duration].every(Number.isFinite))continue;
    state.activations.push({...activation,origin:{...activation.origin},targetIds:[...activation.targetIds],serial:++state.serial,at,facing});
  }
  state.activations=state.activations.slice(-32);
}

/** The simulation clock owns the wave. Rendering twice, pause or wall time
 * cannot move it; an expired or future event produces no visual. */
export function sampleIslesWeaponFeedbackV284(state:IslesWeaponFeedbackV284,now:number,reducedMotion=false) {
  if(!Number.isFinite(now))return [];
  return state.activations.flatMap(activation=>{
    // Shield/stabilizer are sampled from their live mechanism, including cancellation.
    if(activation.kind==="shield"||activation.kind==="stabilizer")return [];
    if(activation.action&&activation.action!=="activate"&&activation.action!=="pulse")return [];
    const lifetime=activation.kind==="sonic"?.65:.5,age=now-activation.at;
    if(age<0||age>=lifetime)return [];
    const progress=age/lifetime;
    return [{id:`weapon-feedback:${activation.serial}`,x:activation.origin.x,y:activation.origin.y+.08,z:activation.origin.z,
      facing:activation.facing,effect:{kind:activation.kind,radius:Math.max(.15,activation.radius),
        progress:reducedMotion?1:progress,opacity:(reducedMotion?.22:.65)*(1-progress),modelId:activation.modelId} satisfies IslesWeaponEffectV284}];
  });
}
