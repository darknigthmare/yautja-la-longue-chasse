import {BAY_CLEARANCE,SILL_Z} from './launch.ts';
import {bankAngle} from './planetFrame.ts';
import type {Controls} from './simulation';

export const CATCH_Z=-3.25;
export const OUTER_Z=-56;
export const MAX_RANGE=3000;
export const GATES=[-1200,-620,-300,-145,-90,OUTER_Z,-34,-22,SILL_Z,CATCH_Z] as const;
export type Capture={x:number;y:number;vx:number;vy:number;vz:number;yaw:number;pitch:number;roll:number};
export type BayMode='pilot'|'orient'|'exit'|'guide'|Capture;
export type BayFrame=Capture&{z:number};
const degree=Math.PI/180;
const near=(x:number,end:number,amount:number)=>x+Math.max(-amount,Math.min(amount,end-x));
const wrap=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v));

// The aperture has to clear the whole hull before the pilot reaches the sill.
// Keep the tightest attitude and position limits from the nose crossing onward.
export function bayLimits(z:number){
  const outside=Math.max(0,OUTER_Z-z),inside=Math.max(0,CATCH_Z-z);
  const u=Math.min(1,inside/24);
  return {x:.20+.58*u+outside*.086,y:.14+.32*u+outside*.055,
    yaw:degree*Math.min(35,2+2*u+outside*.08),pitch:degree*Math.min(28,1.6+1.4*u+outside*.06),
    roll:degree*Math.min(28,2.4+1.6*u+outside*.07),
    speed:Math.min(96,Math.sqrt(4+3.8*inside+.0009*inside*inside)),
    drift:Math.min(12,.21+.029*inside)};
}

export function bayReading(p:BayFrame){
  const limit=bayLimits(p.z),dy=p.y-BAY_CLEARANCE,drift=Math.hypot(p.vx,p.vy);
  const speed=Math.hypot(drift,p.vz);
  const close=CATCH_Z-p.z;
  const aligned=Math.abs(p.yaw)<=limit.yaw&&Math.abs(p.pitch)<=limit.pitch&&Math.abs(p.roll)<=limit.roll;
  const offset=Math.abs(p.x)<=limit.x&&Math.abs(dy)<=limit.y;
  const steady=drift<=limit.drift&&p.vz<=limit.speed;
  const cue=!aligned?'Orienter le nez · R':!offset?Math.abs(p.x)/limit.x>Math.abs(dy)/limit.y?
    p.x>0?'Droite · D':'Gauche · Q':dy>0?'Descendre · C':'Monter · Espace':
    !steady?'Freiner · X':close<.01?'Prise mécanique':close<16?'Avancer en douceur':'Avancer · Z / W';
  return {limit,dy,drift,speed,close,aligned,offset,steady,safe:aligned&&offset&&steady,cue};
}
export function locked(p:BayFrame){
  const {x,y,vx,vy,vz,yaw,pitch,roll}=p;
  return {x,y,vx,vy,vz,yaw,pitch,roll};
}
export function validBay(p:BayFrame,mode:BayMode){
  if(Math.hypot(p.x,p.y,p.z)>MAX_RANGE+1||p.z>CATCH_Z+.0001||Math.hypot(p.vx,p.vy,p.vz)>125)return false;
  if(p.z>OUTER_Z+.0001){
    const l=bayLimits(p.z);
    if(Math.abs(p.x)>l.x+.0001||Math.abs(p.y-BAY_CLEARANCE)>l.y+.0001||
        Math.abs(p.yaw)>l.yaw+.0001||Math.abs(p.pitch)>l.pitch+.0001||Math.abs(p.roll)>l.roll+.0001)return false;
  }
  if(typeof mode!=='object')return ['pilot','orient','exit','guide'].includes(mode);
  const expected=locked(p);
  return !!mode&&Math.abs(p.z-CATCH_Z)<.0001&&Math.abs(p.vz)<=2.001&&p.vz>=0&&Math.hypot(p.vx,p.vy)<.211&&
    Object.keys(mode).length===8&&(Object.keys(expected) as (keyof Capture)[]).every(k=>
      Number.isFinite(mode[k])&&Math.abs(mode[k]-expected[k])<.0001);
}

// Translation is commanded in deck axes. Position never converges automatically.
// R trims attitude only. An explicit withdrawal backs along the cleared tunnel.
export function stepBay(p:BayFrame,mode:BayMode,c:Controls,seconds:number,braking:boolean){
  if(typeof mode==='object')return {mode,warning:'',clear:false};
  const leaving=mode==='exit'||mode==='guide';
  if(mode==='orient'&&(c.yaw||c.pitch||c.roll))mode='pilot';
  const trim=mode==='orient'||leaving;
  let warning='',held=false;
  const count=Math.max(1,Math.ceil(seconds*120)),dt=seconds/count;
  for(let i=0;i<count;i++){
    const inside=p.z>OUTER_Z+.00001,limit=bayLimits(p.z);
    const fine=Math.max(0,Math.min(1,(-p.z-20)/135));
    const turn=(.08+.7*fine)*dt;
    p.yaw=trim?near(p.yaw,0,1.65*dt):wrap(p.yaw+c.yaw*turn);
    p.pitch=trim?near(p.pitch,0,dt):near(0,p.pitch+c.pitch*turn,1.57);
    p.roll=trim?near(p.roll,0,2*dt):bankAngle(p.roll,{roll:(c.roll??0)*(.09+.91*fine),yaw:0,right:0},dt);
    if(inside){
      p.yaw=near(0,p.yaw,limit.yaw);p.pitch=near(0,p.pitch,limit.pitch);p.roll=near(0,p.roll,limit.roll);
    }
    const throttle=leaving||braking?0:1;
    const shift=Math.min(30,.58+Math.max(0,-p.z-20)*.048)*(c.sprint?2:1);
    const accel=dt*(braking?65:Math.min(32,6+.12*Math.abs(p.z)));
    p.vx=near(p.vx,-c.right*shift*throttle,accel);
    p.vy=near(p.vy,c.lift*shift*throttle,accel);
    const requested=held?0:c.forward*throttle*limit.speed*(c.sprint?1.35:.82);
    const command=leaving?-Math.min(12,Math.sqrt(5*Math.max(0,74+p.z))):requested;
    p.vz=near(p.vz,command,dt*(braking?85:Math.min(45,5+.15*Math.abs(p.z))));
    const ratio=Math.max(1,Math.hypot(p.vx,p.vy,p.vz)/120);
    p.vx/=ratio;p.vy/=ratio;p.vz/=ratio;
    const x=p.x+p.vx*dt,y=p.y+p.vy*dt;
    if(inside&&Math.abs(x)>limit.x){p.vx=0;warning='Dérive latérale limitée';}else p.x=x;
    if(inside&&Math.abs(y-BAY_CLEARANCE)>limit.y){p.vy=0;warning='Dérive verticale limitée';}else p.y=y;
    const z=Math.min(CATCH_Z,p.z+p.vz*dt);
    if(z===CATCH_Z&&(leaving||braking||c.forward<0)){p.vz=0;continue;}
    if(p.vz>0){
      const trial=bayReading({...p,z});
      if(!trial.safe&&(z>OUTER_Z||inside||!trial.aligned&&Math.abs(p.yaw)>1.4)){
        warning=trial.cue;held=true;
        p.vz=0;
        continue;
      }
    }
    p.z=z;
    if(p.z>=CATCH_Z&&p.vz>0)return {mode:locked(p),warning:'',clear:false};
    if(leaving&&p.z<=-73.9)return {mode,warning:'',clear:true};
  }
  if(mode==='orient'&&!p.yaw&&!p.pitch&&!p.roll)mode='pilot';
  return {mode,warning,clear:false};
}
