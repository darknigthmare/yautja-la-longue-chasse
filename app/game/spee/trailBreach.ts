import tuning from '../data/huntCourseV1.json';
import {FIELD_SCALE as U} from './fieldAtlas';
import {clamp,dt,type Leader} from './trailState';

const leap=tuning.boss['ocean-leviathan'].leap;
const phase=(age:number)=>clamp((age-leap.warnSeconds)/leap.flightSeconds,0,1);

/** Match the mission's horizontal interpolation and sinusoidal height.
 * Recover the remaining depth from the saved feet, even halfway through
 * a crossing. Telegraphing an attack never moves the attacker sideways. */
export function breach(b:Leader){
  const m=b.memory,action='signature' in m&&m.signature?.action;
  if(!b.hp||!action||action.kind!=='leap')return;
  const u=phase(action.age),v=phase(action.age-dt);
  const xSpeed=Math.abs(action.toX-action.x)*U/leap.flightSeconds;
  const rise=Math.PI*leap.lift*U*Math.cos(Math.PI*u)/leap.flightSeconds;
  const turn=Math.min(1,Math.min(1-u,u)*6);
  return {
    u,z:v>=1?b.depth:b.z+(b.depth-b.z)*(u-v)/(1-v),
    pitch:turn*clamp(Math.atan2(rise,xSpeed),-.69,.69),
    // Keep an impact for the authored active interval only.
    impact:clamp((action.age-leap.warnSeconds-leap.flightSeconds)/leap.activeSeconds,0,1),
  };
}
