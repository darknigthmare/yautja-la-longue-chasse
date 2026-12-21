import { BODY } from './solar.ts';
import { bodyFineRelief,bodyRelief } from './bodyDEM.ts';
import { profile } from './worlds.ts';

type Field = (x:number,z:number,seed:number)=>number;

function ramp(t:number) {
  const a=Math.max(0,Math.min(1,t));
  return a*a*(3-2*a);
}

// Bowl depth, raised rim and ejecta apron, in units of impact radius.
function impact(t:number) {
  if (t>=1.45) return 0;
  const bowl=1-ramp((t-.34)/.66);
  const ridge=Math.max(0,1-Math.abs(t-1)/.32);
  return -.39*bowl+.16*ridge*ridge+.045*(1-ramp((t-1)/.45));
}

/** LRO/MGS elevations on the Moon and Mars. The remaining small bodies
 * use synthetic geology constrained by the astronomical radius. */
export function geology(id:string, seed:number, hash:Field, noise:Field,origin:{lat:number;lon:number}) {
  const measured=bodyRelief(id,origin),fine=bodyFineRelief(id,origin);
  const body=BODY[id], material=profile(id);
  const {kind}=material;
  const {radius}=body;
  const bearing=hash(0,0,seed)*Math.PI*2;
  const c=Math.cos(bearing), s=Math.sin(bearing);
  const cratered=kind==='rock' || kind==='dust' && material.vacuum ||
    ['mimas','callisto','rhea','iapetus','oberon'].includes(id);
  const ruggedness=.74+hash(0,1,seed)*.55;
  const crater=(u:number,v:number,span:number) => {
    const i=Math.floor(u/span), j=Math.floor(v/span);
    const dx=u/span-i-.39-.22*hash(i,j,seed+span);
    const dz=v/span-j-.39-.22*hash(i,j,seed+span+1);
    const r=.11+.15*hash(i,j,seed+span+2);
    return impact(Math.sqrt(dx*dx+dz*dz)/r)*r*span;
  };
  // Keep the entire walkable grid in the local tangent frame. Outside it,
  // project the rings towards the limb instead of extending a horizontal
  // plane beyond the radius of a small body such as Deimos.
  function horizontalScale(x:number,z:number) {
    const d2=x*x+z*z;
    if (d2<=560**2) return 1;
    const weight=ramp((Math.sqrt(d2)-560)/480);
    return 1+weight*(1/Math.sqrt(1+d2/(radius*radius))-1);
  }
  function height(x:number,z:number) {
    const d=Math.sqrt(x*x+z*z);
    if (d<=14) return 0;
    if(measured&&fine){
      // Preserve the short playable ramp and the three survey stops, even
      // at a steep crater wall. Outside the strip the DEM sets the grade.
      const track=Math.max(Math.abs(x)-44,-z-4,z-64,0);
      const blend=ramp(track/128);
      const grain=fine(x,z);
      return ramp((d-14)/16)*(grain*.08+blend*(measured(x,z)+grain*.92));
    }
    const u=x*c-z*s, v=x*s+z*c;
    const scale=horizontalScale(x,z);
    const lateral=d*scale;
    const drop=lateral*lateral/(radius+Math.sqrt(Math.max(0,radius*radius-lateral*lateral)));
    const strength=ramp((d-14)/16);
    const track=Math.max(Math.abs(x)-44,-z-4,z-64,0);
    const weight=ramp(track/40);
    const dust=(noise(x/12,z/12,seed)-.5)*.57;
    if (!weight) return strength*(dust-drop);

    const small=noise(x/34,z/34,seed+1);
    const rough=16*(small-.5)+41*(noise(x/130,z/130,seed+2)-.45);
    const strata=noise(u/530,v/350,seed+3);
    const ridge=1-Math.abs(2*strata-1);
    const mesa=74*ridge*ridge + (id==='mars'?53:29)*ramp((strata-.55)/.075);
    const relief=(rough+mesa*ramp((d-74)/195))*(cratered?.45:1);
    const basins=crater(u,v,86)+crater(u+217,v+80,310)+crater(u+1200,v-800,1536);
    let detail=basins*(cratered?1.12:.45);
    // A landmark within sight of the landing strip.
    const r=Math.hypot(x-85,z-119);
    if (kind==='volcanic') {
      detail+=Math.max(0,82-.42*r)+impact(r/46)*83;
    } else {
      detail+=impact(r/56)*65;
    }
    if (kind==='ice') {
      const fault=Math.abs(Math.sin(v*.034+1.6*noise(u/59,v/61,seed+8)));
      detail+=(13*ramp((fault-.35)/.09)-19*(1-ramp(fault/.19)))*(cratered?.35:1);
    }
    if (id==='mars'||id==='titan') {
      detail+=5*Math.sin(v*.21+small*5)+14*Math.sin(u*.035+strata*12);
    }
    const mountains=(noise(x/3100,z/3100,seed+12)-.4)*760+
      (noise(x/19600,z/19600,seed+13)-.5)*1950+crater(u,v,7900);
    const macro=relief*ruggedness+detail+mountains*ramp((d-300)/3400);
    return strength*(dust-drop+weight*Math.min(1,radius/42000)*macro*scale);
  }
  return {body,material,cratered,horizontalScale,height};
}

export type Geology = ReturnType<typeof geology>;
