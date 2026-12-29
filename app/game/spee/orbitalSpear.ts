/** Model 23, Drop Spear. Source dimensions in the mobility catalogue.
 * The mass, ballistic coefficient, heat and retrorocket limits are game
 * tuning. Positions, air density and projected area use SI units. */
import {atmosphere} from './physics.ts';
import {inverseGeo,type LatLon} from './planetGeodesy.ts';

export const spearSize={height:3.1,radius:.55,hinge:.47,base:.38,angle:1.09};
export const spearEnvelope={mass:495,area:Math.PI*spearSize.radius**2*.67,brake:38,speed:1270,release:120000};
export const spearPressure=28000;
export const spearAngles=[0,2*Math.PI/3,4*Math.PI/3];
export type SpearSite=LatLon&{heading:number;at:number;used:boolean};

const max=60000,stride=100;
let approach:Float64Array|undefined;
export function spearSpeed(msl:number){
  // Look ahead through the entire atmosphere. Waiting to brake until the
  // local pressure threshold would overshoot it on entering the lower air.
  if(msl>max)return spearEnvelope.speed;
  if(!approach){
    approach=new Float64Array(max/stride+6);
    let allowed=0;
    for(let i=0;i<approach.length;i++){
      const air=atmosphere(i*stride-500);
      // A 0.1% pressure reserve covers the lapse-rate changes between
      // samples and the change in density over one integrator step.
      const local=Math.sqrt(2*.999*spearPressure/air.density);
      allowed=Math.min(local,i?Math.sqrt(allowed**2+1.6*spearEnvelope.brake*stride):local,spearEnvelope.speed);
      approach[i]=allowed;
    }
  }
  const t=Math.max(0,(msl+500)/stride),i=Math.floor(t);
  return approach[i]+((approach[i+1]??approach[i])-approach[i])*(t-i);
}
export function spearHeat(density:number,speed:number){
  return Math.min(1,Math.sqrt(Math.max(0,density))*(Math.abs(speed)/593)**3);
}
export function validSpear(p:SpearSite,time:number){
  return !!p&&typeof p==='object'&&Object.keys(p).length===5&&
    Number.isFinite(p.lat)&&p.lat>=-90&&p.lat<=90&&Number.isFinite(p.lon)&&p.lon>=-180&&p.lon<180&&
    Number.isFinite(p.heading)&&p.heading>=0&&p.heading<2*Math.PI&&typeof p.used==='boolean'&&
    Number.isFinite(p.at)&&p.at>=0&&p.at<=time;
}

// Capsule-shaped sweeps along the three deployed ribs. The walkable gaps
// between adjacent sectors include the exit directly along the heading.
export function spearBlocks(site:SpearSite|undefined,p:LatLon,body=.42){
  if(!site||Math.abs(site.lat-p.lat)>(4+body)/108000)return false;
  const {metres,heading}=inverseGeo(site,p);
  if(metres>3.18+body)return false;
  if(metres<spearSize.radius+body)return true;
  const reach=spearSize.base+(spearSize.height-spearSize.hinge)*Math.sin(spearSize.angle);
  for(const a of spearAngles){
    const phi=heading-site.heading-Math.PI+a;
    const axis=metres*Math.cos(phi),off=metres*Math.sin(phi);
    const along=Math.min(reach,Math.max(spearSize.base,axis));
    const r=body+(along>2?.24:.43);
    if(off**2+(axis-along)**2<r*r)return true;
  }
  return false;
}
