import * as T from 'three';
import {fieldX,FIELD_SCALE as U} from './fieldAtlas';
import type {TrailPlan} from './trailPlan';
import {deployed,type Trail} from './trailState';
import {trailWeather} from './trailGround';
import {timing} from './trailFight';
import {breach} from './trailBreach';

const {sin,cos,PI}=Math;
const cold=0x65e5ff,pulse=0x88ffe0,ember=0xff7943,honey=0xffd469;
const at=new T.Object3D(),tone=new T.Color(),up=new T.Vector3(0,1,0),ray=new T.Vector3();
const band=(c:string)=>/bile|bloom|spore|flora|acid|snare/.test(c)?0xc7fa54:
  /lightning|laser|nanite|electric/.test(c)?0xcc8dff:
  /wave|tide|tidal|swell|vent|leap|ambush/.test(c)?cold:ember;

/** Fixed GPU capacities cover the entire local simulation. There is no
 * transparent full-screen warning behind the player or through a roof. */
class Batch{
  private readonly mesh:T.InstancedMesh<T.BufferGeometry,T.MeshBasicMaterial>;
  constructor(root:T.Group,shape:T.BufferGeometry,size:number,opacity:number){
    const material=new T.MeshBasicMaterial({transparent:opacity<1,opacity,depthWrite:opacity>=1,
      side:T.DoubleSide,toneMapped:false,fog:false,forceSinglePass:true});
    const mesh=this.mesh=new T.InstancedMesh(shape,material,size);
    mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,tone.setHex(0xffffff));mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    root.add(mesh);
  }
  clear(){this.mesh.count=0;}
  add(c:number,x:number,y:number,z:number,w:number,h=w,d=w,yaw=0,v?:T.Vector3){
    const m=this.mesh,i=m.count;
    if(i===m.instanceMatrix.count)return;
    at.position.set(x,y,z);
    if(v)at.quaternion.setFromUnitVectors(up,v);
    else at.rotation.set(0,yaw,0);
    at.scale.set(w,h,d);at.updateMatrix();
    m.setMatrixAt(i,at.matrix);m.setColorAt(i,tone.setHex(c));m.count++;
  }
  finish(){
    const m=this.mesh;
    m.visible=!!m.count;
    if(!m.visible)return;
    for(const a of [m.instanceMatrix,m.instanceColor!]){
      a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;
    }
  }
  dispose(){
    const m=this.mesh;
    m.geometry.dispose();m.material.dispose();m.dispose();
    m.removeFromParent();
  }
}
export class TrailSignals{
  readonly root=new T.Group();
  private pool=new Batch(this.root,new T.BoxGeometry(1,1,1),44,.208);
  private arc=new Batch(this.root,new T.RingGeometry(.913,1,44).rotateX(-PI*.5),96,.81);
  private glow=new Batch(this.root,new T.IcosahedronGeometry(1,0),480,.74);
  private line=new Batch(this.root,new T.CylinderGeometry(.401,.6,1,6),122,.95);
  private mist=new Batch(this.root,new T.OctahedronGeometry(1),130,.16);
  private all=[this.pool,this.arc,this.glow,this.line,this.mist];
  update(p:TrailPlan,t:Trail,now:number){
    for(const b of this.all)b.clear();
    const weather=trailWeather(t),{site}=p;
    const floor=(x:number,z:number)=>site.height(x,z)-site.origin.level;
    const b=t.boss,ground=floor(b.x,b.z);
    const pulseWave=.5+.5*sin(now*7);
    const leap=breach(b);
    if(leap&&leap.u>0){
      const onWater=ground<-.07||!!weather?.water.some(w=>b.x>=fieldX(w.x)&&b.x<fieldX(w.x+w.width));
      const release=leap.u<1,phase=release?leap.u:leap.impact;
      const color=release||onWater?0xa9dce6:0xb5a082;
      const height=release?ground+b.lift:Math.max(0,ground);
      const pulse=release?1:.9*(1-phase);
      if(!release)this.arc.add(color,b.x,height+.06,b.z,.49+2.7*phase);
      for(let i=0;i<46;i++){
        const s=(.633*i)%1,theta=2.4*i;
        const r=release?Math.min(1,phase*6)*(.25+.76*s):.61+phase*(2.06+.9*s);
        const fall=release?phase*(s*1.63+.8):0;
        const y=height+(release?.22*s-fall:.1+Math.sin(phase*PI)*(.45+s));
        const x=b.x+r*cos(theta)-fall*cos(b.face),z=b.z+r*sin(theta)-fall*sin(b.face);
        if(y<floor(x,z))continue;
        const size=pulse*(.014+.026*s);
        this.glow.add(color,x,y,z,size,size*(release?2.45:1.55),size);
        if(!release&&i%3===0)this.mist.add(color,x,y,z,.27,.11+.16*phase,.22);
      }
    }
    if(b.buried){
      this.arc.add(honey,b.x,ground+.066,b.z,p.boss.width*.48);
      for(let i=0;i<23;i++){
        const phase=(now*2+i*.139)%1,a=3.63*i+.35*now,w=.069+.092*phase;
        this.glow.add(t.mission==='ice-cryostalker'?cold:honey,b.x+cos(a)*phase,ground+.067+.49*sin(PI*phase),
          b.z+sin(a)*phase,w,w*.6,w);
      }
    }
    if(t.entry!==null&&b.hp&&b.warn){
      const move=p.mission.boss.attacks.find(a=>a.id===b.move)!;
      const wind=1-b.warn/(.06*move.telegraphMs);
      const color=wind>.7?ember:honey;
      const base=ground+.11+b.lift;
      const radius=move.rangePx*U;
      if(move.behavior==='area'){
        this.arc.add(color,b.x,base,b.z,radius);
        this.arc.add(ember,b.x,base+.008,b.z,radius*Math.max(.024,wind));
      }else if(move.behavior==='charge'){
        this.pool.add(color,b.x+radius*.5*cos(b.face),base,b.z+radius*.5*sin(b.face),radius,.038,p.boss.width,-b.face);
      }else {
        this.arc.add(color,b.aim.x,floor(b.aim.x,b.aim.z)+.064,b.aim.z,.66+.6*(1-wind));
      }
      this.arc.add(color,b.x,base,b.z,p.boss.width*.61+.18*pulseWave);
    }
    for(const [i,v] of t.party.entries()){
      const q=p.force[i];
      if(!v.hp||!deployed(p,t,q))continue;
      if(v.attack.pendingAttackId){
        const left=v.attack.telegraphSeconds/timing(q).telegraphSeconds;
        const x=v.aim.x,z=v.aim.z,c=left<.29?ember:honey;
        this.arc.add(c,x,floor(x,z)+.073,z,q.ranged?.36+.57*left:1.39);
        this.arc.add(c,v.x,floor(v.x,v.z)+.081+q.y,v.z,Math.max(.49,q.width*.61)*(.94+.3*left));
      }
    }
    for(const [i,pier] of p.pillars.entries()){
      if(!b.impact.includes(pier.id))continue;
      const y=floor(pier.x,pier.z);
      for(let j=0;j<7;j++){
        const a=i*5+j*3.393,w=.057+.036*sin(j*8);
        this.glow.add(cold,pier.x+cos(a)*pier.w*.7,y+w,pier.z+sin(a)*pier.d,w,w*1.41,w,a);
      }
    }
    for(const q of t.bolts){
      const color=q.owner.includes('spit')?0xcdff57:q.owner.includes('disc')?pulse:ember;
      const d=q.owner.includes('disc')?.16:.067;
      ray.set(q.vx,q.vy,q.vz).normalize();
      this.glow.add(color,q.x,q.y,q.z,d*1.32,d*.82,d*1.32);
      this.line.add(color,q.x-.19*ray.x,q.y-.19*ray.y,q.z-.19*ray.z,d,.38,d,0,ray);
    }
    if(weather){
      for(const water of weather.water){
        const z=0,x=fieldX(water.x+water.width*.5),h=water.depth*U;
        this.pool.add(0x338780,x,h*.5,z,water.width*U,h,29);
        for(let i=0;i<9;i++){
          const w=.43+.19*sin(i*.36);
          this.glow.add(0x99ddc1,x+sin(25*i)*water.width*U*.42,h+.01,12.5*sin(6.76*i+now*.391),w,.012,.036);
        }
      }
      for(const zone of weather.zones){
        const {x,z,w,h,d,kind,progress,alert}=zone;
        const c=alert?honey:band(kind);
        const y=zone.y-h,base=y+.086;
        this.pool.add(c,x,alert?base:y+h*.5,z,w,alert?.026:Math.max(h,.096),d);
        for(const k of [-1,1]){
          this.pool.add(c,x,base+.025,z+k*d*.5,w,.036,.089);
          this.pool.add(c,x+k*w*.5,base+.025,z,.088,.036,d);
        }
        const ice=kind==='lightning'||kind==='electrical-surge';
        const length=ice?.3:.151;
        for(let i=0;i<28;i++){
          const t=(now*(ice?2.16:.75)+i*.176)%1;
          const vx=x+w*(.943*((i*.633)%1)-.474);
          const vz=z+(i%2?-1:1)*(.454+.02*sin(i*8))*d*(alert?1:cos(i*8.15));
          const u=alert?.05+Math.max(progress,.4*pulseWave)*.116:Math.max(.1,h*t);
          const size=(alert?.037:.043+.024*sin(i))+.014*pulseWave;
          this.glow.add(c,vx,base+u,vz,size,length*(.8+.41*sin(2*now+2*i)),size);
          if(!alert&&i%4===0)this.mist.add(c,vx,base+u,vz,.24,.31+.29*t,.34);
        }
      }
    }
    for(const m of this.all)m.finish();
  }
  dispose(){for(const b of this.all)b.dispose();this.root.removeFromParent();}
}
