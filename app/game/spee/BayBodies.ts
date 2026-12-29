import * as T from 'three';
import {Panels} from './Panels';
import {LivingPools,dress,type LivePose} from './ExoLife';
import {beastMetres} from './beastMetres';
import {bodyOf,growth,sizeOf,type Bay,type Pet} from './wildCargo';
import type {BayPose} from './BaySession';
import {ecologyOf} from './exoLineages';
import {exoHuntBody} from './exoBestiary';
import {crowdBody} from './arenaBodies';
import type {Niche} from './exoBestiary';
import type {Beast} from './exoLineages';
import type {ExoChart} from './ExoGround';
import {boutOf,trialPose} from './trialCircle';
import {paddocks,vivarium} from './vivariumPlan';

const live=new T.Object3D(),dusk=new T.Object3D(),pale=new T.Color(1,1,1);
type Shape=ReturnType<typeof beastMetres>;

/** Centre on the *measured* footprint. A very long tail would otherwise
 * stick through the back of a carrier even if its dimensions pass the gate. */
function present(pools:LivingPools,l:Beast,variant:string,g:Shape,seed:number,k:number,
  x:number,y:number,z:number,yaw:number,pose:LivePose,distance:number,hot?:number){
  const {me,tint}=dress(l,seed);
  live.position.set(x,y+g.base*k,z);live.rotation.set(0,yaw,0);
  live.translateZ(-g.centreZ*k);live.translateX(-g.centreX*k);
  live.scale.set(g.scale*k*g.girth,g.scale*k,g.scale*k);
  live.updateMatrix();
  pools.add(l,distance<29?0:distance<61?1:2,live.matrix,tint,{seed,...pose},me.mark,g.scale*k,hot,undefined,variant);
}
const variantOf=(m:Pet)=>'ward/'+m.from.system+'/'+m.from.body+'/'+m.kind;

export class WardBodies {
  readonly root=new T.Group();
  private readonly time={value:0};
  private readonly live:LivingPools;
  private readonly shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.ShaderMaterial({transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.006,.011,.016,.65*(1.-smoothstep(.19,1.,dot(v,v))));}'}),9);
  private readonly pods=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),
    new T.MeshStandardMaterial({roughness:.52,color:0xe9ca99,emissive:0x9b491f,emissiveIntensity:.42}),3);
  private roster='';
  constructor(noise?:T.Texture){
    this.live=new LivingPools({indoorLight:{value:1},exoClock:this.time,exoGust:{value:0},wet:{value:0},loose:{value:0},
      looseTint:{value:new T.Color()},exoCrown:{value:0},grainMap:{value:noise??null}});
    for(const o of [this.shadows,this.pods]){
      o.count=0;o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    }
    this.root.add(this.live.root,this.shadows,this.pods);
  }
  private draw(l:Beast,key:string,n:Niche,seed:number,k:number,p:{x:number;z:number;yaw:number},ground:number,pose:LivePose,eye:T.Vector3){
    const g=beastMetres(l,n,seed);
    const d=Math.hypot(p.x-eye.x,p.z-eye.z);
    present(this.live,l,key,g,seed,k,p.x,ground,p.z,p.yaw,pose,d);
    dusk.position.set(p.x,ground+.011,p.z);dusk.rotation.set(-Math.PI/2,p.yaw,0,'YXZ');
    dusk.scale.set(Math.max(.45,g.width*1.35*k),g.length*1.14*k,1);dusk.updateMatrix();
    this.shadows.setMatrixAt(this.shadows.count++,dusk.matrix);
  }
  /** Native foliage along the protected perimeter, away from the animal's
   * circuit. One mid and one low plant sculpt per native range. */
  private border(m:Pet,eye:T.Vector3){
    const home=exoHuntBody(m.from)!,all=ecologyOf(m.from,home.biome).plants;
    const p=paddocks[m.stall],distance=Math.hypot(p.x-eye.x,p.z-eye.z);
    const side=m.stall<3?1:-1;
    if(distance>48)return;
    for(let i=0;i<17;i++){
      const tall=i%5===1,l=all[tall?1:0][m.stall%3];
      if(!l)continue;
      const n=(m.seed*97+i*.381966)%1;
      const g=1.1*(.8+.5*n)*(tall?1.77:.49);
      const x=i<11?(i-5)*1.21:i<14?-6.65:6.65,z=i<11?-4.72:(i%3)*2.22-2.1;
      live.position.set(p.x+x,.37,p.z+side*(z+n*.43));
      live.rotation.set(0,i*1.6+n*4,0);live.scale.setScalar(g);live.updateMatrix();
      const {me,tint}=dress(l,n);
      this.live.add(l,distance<22?1:2,live.matrix,tint,{seed:n,warn:.28},me.mark,g,undefined,undefined,
        'ward-garden/'+m.from.system+'/'+m.from.body+'/'+l.id);
    }
  }
  private observers(r:ReturnType<typeof boutOf>,time:number){
    const k=r.moving?0:r.last?1:.1;
    for(let n=0;n<6;n++){
      const z=vivarium.track.z+(n%3-1)*4.52,side=n<3?1:-1;
      live.position.set(side>0?90:43,6.17,z);live.rotation.set(0,-side*Math.PI/2,0);
      live.scale.set(1,1+k*.031*Math.sin(time*(3+n)+n),1);live.updateMatrix();
      const form=n%3;
      this.live.thing('ward-stand/'+form,1,2,d=>crowdBody(form,d),live.matrix,
        pale,'#caa96b',.4,.5,{kind:'crowd',form},30);
    }
  }
  update(time:number,eye:T.Vector3,b?:Bay){
    this.time.value=time%4096;
    const t=b?.trial,m=t&&b!.residents.find(m=>m.id===t.id),r=t&&m&&boutOf(t,m);
    const roster=(b?.residents.map(variantOf).join('|')??'')+(r?r.foe.id:'');
    if(roster!==this.roster){this.roster=roster;this.live.clear();}
    this.live.begin();
    this.pods.count=0;this.shadows.count=0;
    for(const n of b?.residents??[]){
      if(n.bed==='egg'){
        const s=this.pods.count,at=vivarium.nest;
        const w=Math.min(.91,.42+sizeOf(n).width*.21);
        live.position.set(at.x,1.09+w*1.26+.034*Math.sin(time+n.seed*9),at.z+(s-1)*4.2);
        live.scale.set(w,w*1.26,w);live.rotation.set(.16,time*.15,.1);live.updateMatrix();
        this.pods.setMatrixAt(this.pods.count++,live.matrix);continue;
      }
      if(n.bed==='pen')this.border(n,eye);
      if(n.bed!=='pen'||n===m)continue;
      const p=paddocks[n.stall],g=sizeOf(n),k=growth(n),l=bodyOf(n);
      const rest=n.rest>0||n.quarantine>0||n.health<34;
      const a=time*(.3+.12*n.traits.pace)+n.seed*3000;
      const dx=Math.min(3.9,6.83-g.length*k*.51),dz=Math.max(0,Math.min(1.38,4.77-g.length*k*.51));
      const x=p.x+(rest?0:dx*Math.sin(a)),z=p.z+(rest?(n.stall<3?1:-1)*.86:dz*Math.sin(a*2));
      const yaw=rest?(n.stall<3?Math.PI:0)+.72:Math.atan2(-dx*Math.cos(a),-2*dz*Math.cos(a*2));
      const pose={stride:a*8,walk:rest?0:.32+.24*Math.abs(Math.cos(a)),pitch:rest?-.12:Math.sin(a*1.6)*.059,
        crouch:rest?.19*g.height*k:0,gape:rest?0:.23*Math.pow(.5+.5*Math.sin(2*a),18)};
      this.draw(l,variantOf(n),n.niche,n.seed,k,{x,z,yaw},.38,pose,eye);
    }
    if(t&&r&&m){
      this.observers(r,time);
      const a=trialPose(t,r,-1,sizeOf(m).length),p=trialPose(t,r,1,beastMetres(r.foe,'stalker',r.seed).length);
      this.draw(bodyOf(m),variantOf(m),m.niche,m.seed,1,a,.081,a,eye);
      this.draw(r.foe,'contender/'+r.foe.id,'stalker',r.seed,1,p,.081,p,eye);
    }
    for(const q of [this.pods,this.shadows]){q.visible=q.count>0;q.instanceMatrix.needsUpdate=q.visible;}
    this.live.finish();
  }
  dispose(){
    this.root.removeFromParent();this.live.dispose();
    for(const q of [this.pods,this.shadows]){q.geometry.dispose();q.material.dispose();q.dispose();}
  }
}

/** Metric stasis rack, open enough to recognise the individual behind the bars. */
export function carrierFrame(g:Shape){
  const p=new Panels(),box=p.box.bind(p);
  const w=g.width+.23,h=g.height+.17,d=g.length+.23;
  const steel=0x456166,dark=0x152124,trim=0xa3744a,light=0x71ebd3;
  box(dark,0,.017,0,w,.079,d);
  for(const s of [-1,1]){
    for(const y of [.08,h-.05]){
      box(steel,s*(w/2-.05),y,0,.1,.095,d);
      box(trim,0,y,s*(d/2-.05),w,.095,.1);
      box(light,0,y,s*(d/2+.001),w*.65,.024,.009,true);
    }
    const n=Math.max(3,Math.floor(d/.53));
    for(let i=0;i<=n;i++){
      const z=(i/n-.5)*(d-.12);
      box(i%3?steel:trim,s*(w/2-.045),h/2,z,.085,h,.081);
      box(light,s*(w/2-.002),h*.66,z,.007,.077,.064,true);
    }
    for(let i=1;i<Math.max(3,Math.floor(w/.42));i++){
      box(steel,(i/Math.max(3,Math.floor(w/.42))-.5)*w,h/2,s*(d/2-.052),.063,h,.066);
    }
    for(const t of [-1,1]){
      const x=s*w*.33,z=t*d*.29;
      p.add(new T.CylinderGeometry(.13,.092,.147,8),steel,x,-.086,z);
      box(light,x,-.159,z,.11,.016,.11,true);
    }
  }
  for(const f of [-.32,-.13,.13,.32])box(steel,0,h-.063,d*f,w,.075,.075);
  return p.build('caisson-vivant',{metalness:.65,roughness:.37});
}
export class FieldBody{
  readonly root=new T.Group();
  private carrier?:T.Group;
  private previous='';
  update(pools:LivingPools,pose:BayPose|undefined,chart:ExoChart,time:number,eye:T.Vector3){
    const key=pose?.m.bed==='cradle'?pose.m.id:'';
    if(key!==this.previous){
      this.dispose();this.previous=key;
      if(key){this.carrier=carrierFrame(sizeOf(pose!.m));this.root.add(this.carrier);}
    }
    this.root.visible=false;
    if(!pose)return;
    const p=chart.position(pose.at),distance=p.distanceTo(eye);
    if(distance>170)return;
    const {m}=pose,g=sizeOf(m),yaw=-chart.yaw(pose.at,pose.heading),atRest=!!this.carrier;
    if(this.carrier){
      this.root.visible=true;this.root.position.copy(p);
      const base=chart.surface(p.x,p.z);
      let high=base;
      for(const s of [-1,1])for(const t of [-1,1]){
        const x=s*(g.width+.23)*.5,z=t*(g.length+.23)*.5;
        high=Math.max(high,chart.surface(p.x+x*Math.cos(yaw)+z*Math.sin(yaw),p.z-x*Math.sin(yaw)+z*Math.cos(yaw)));
      }
      this.root.position.y=high+.56+.055*Math.sin(time*2.7);this.root.rotation.y=yaw;p.y=this.root.position.y+.071;
    }
    present(pools,bodyOf(m),variantOf(m),g,m.seed,1,p.x,p.y,p.z,yaw,
      {walk:atRest?0:pose.walk,stride:atRest?0:pose.stride,crouch:atRest?.12*g.height:0,pitch:atRest?-.04:0},distance,0xffbb61);
  }
  dispose(){
    if(!this.carrier)return;
    this.carrier.removeFromParent();this.carrier.traverse(v=>{
      if(v instanceof T.Mesh){v.geometry.dispose();for(const m of [v.material].flat())m.dispose();}
    });
    this.carrier=undefined;this.previous='';
  }
}
