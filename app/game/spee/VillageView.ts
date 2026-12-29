import * as T from 'three';
import {alignFrame,type ExoChart} from './ExoGround';
import {figures} from './FigureStream';
import {RegionalCover} from './RegionalCover';
import {contactDisc} from './contactShade';
import {escarpment} from './regionalEscarpment';
import {naturalModel} from './regionalPlants';
import {wear,type FloraId,type VistaId} from './regionalScenery';
import {stations} from './regionalStations';
import type {Travels} from './regionalTravels';
import {stationModel,stationProxy,stationLight} from './regionalStationArt';
import {RegionalField} from './RegionalField';
import {Panels} from './Panels';
import {civilHeight,residentBody,setAttributePose,villageRole} from './civicCostumes';
import {animateHunter} from './models';
import {regionResidentPositionV68,type HomeworldRegionStateV68,type RegionResidentVisitV68} from '../systems/homeworldRegionsV68';
import {flood} from './marshBanks';
import {U,towns,spans,type RegionId,type Town,type XZ} from './regionalLand';
import {facade,span,exhibit,marker} from './regionalMasonry';
import type {ReserveCountry} from './exoReserve';

export interface VillageScene{
  region:RegionId;
  run?:HomeworldRegionStateV68;
  guests?:readonly RegionResidentVisitV68[];
  speaker?:string;
}
type Model={last:number;meshes:T.InstancedMesh[]};
type Making={name:string;capacity:number;draw:()=>T.Group;distance:number};
type Citizen={id:string;body:T.Group;turn:number;walk:number;last:number};
const dispose=(g:T.Object3D)=>{
  g.removeFromParent();
  g.traverse(n=>{
    if(n instanceof T.Mesh){
      n.geometry.dispose();
      if(n instanceof T.InstancedMesh)n.dispose();
      if(n instanceof T.SkinnedMesh)n.skeleton.dispose();
      for(const m of Array.isArray(n.material)?n.material:[n.material])m.dispose();
    }
  });
};
const remembered=new T.Color(0x82e0bc),marked=new T.Color(0xffc15a);
const stationTints=towns.map(t=>new T.Color(t.r.accent));
const d=(a:XZ,b:XZ)=>Math.hypot(a.x-b.x,a.z-b.z);
const rig=(x:number,y:number,z:number,radius:number)=>new T.Sphere(new T.Vector3(x,y,z),radius);
const mat=new T.Matrix4(),eye=new T.Vector3(),o=new T.Object3D(),volume=rig(0,0,0,0);
const place=(x:number,y:number,z:number,angle:number,u=1,v=1,w=1)=>{
  o.position.set(x,y,z);o.rotation.set(0,-angle,0);o.scale.set(u,v,w);o.updateMatrix();return o.matrix;
};
const simple=(color:number,height=1)=>{
  const g=new T.Group();
  g.add(new T.Mesh(new T.BoxGeometry(1,height,1).translate(0,height/2,0),new T.MeshStandardMaterial({color,roughness:.88})));
  return g;
};
/** Embedded way lights on the V68 routes. Resample each authored
 * segment by length, never by its horizontal component. Bridges already
 * have side rails. The studs at a ford emerge from the flood. */
function roadStuds(t:Town){
  const lights=[];
  for(let i=1;i<t.route.length;i++){
    const a=t.route[i-1],b=t.route[i],du=b.u-a.u,dv=b.v-a.v;
    const length=Math.hypot(du,dv),steps=Math.ceil(length/5.15);
    const angle=t.angle+Math.atan2(dv,du);
    for(let j=0;j<steps;j++){
      const u=a.u+(j+.5)*du/steps,v=a.v+(j+.5)*dv/steps;
      if(u<11||u>t.length-11||t.bridges.some(q=>u>q.from-.5&&u<q.to+.5))continue;
      for(const side of [-1,1]){
        const mid=t.local(u-side*dv*2.35/length,v+side*du*2.35/length);
        const drowned=t.id==='luminous-marshes'&&flood(mid.x,mid.z)<1.02;
        lights.push({...mid,angle,high:drowned});
      }
    }
  }
  return lights;
}
const edges=new Map(towns.map(t=>[t.id,roadStuds(t)]));
function roadLamp(){
  const p=new Panels();
  p.add(new T.BoxGeometry(1.43,.081,.178),0x554539,0,.029,0);
  p.add(new T.BoxGeometry(1.31,.04,.109),0xba9866,0,.073,0);
  p.add(new T.BoxGeometry(.85,.038,.061),0xfff0a3,0,.092,0,true);
  return p.build('Feu de rive');
}
function grounding(){
  const g=new T.Group();
  g.add(new T.Mesh(contactDisc(),new T.MeshBasicMaterial({color:0x100f16,transparent:true,opacity:.46,
    vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,depthWrite:false})));
  return g;
}
function townFromAbove(){
  const m=new Panels();
  m.box(0x474142,0,.389,-.5,.932,.807,.916);
  m.box(0x76604a,0,.839,-.5,.994,.12,.984);
  m.box(0x463d38,0,.942,-.5,.83,.116,.71);
  for(const s of [-1,1]){
    m.box(0x645244,s*.368,.39,-.083,.113,.867,.17);
    m.box(0xfaa443,s*.187,.397,-.027,.023,.163,.07,true);
  }
  m.box(0x141519,0,.24,-.03,.22,.477,.094);
  return m.build('Maisons · silhouette');
}
export function humanFromFar(){
  const g=new T.Group(),m=new T.MeshStandardMaterial({vertexColors:true,roughness:.97});
  const p=new Panels();
  const limb=(x:number,y:number,z:number,r:number,h:number,tone:number)=>p.add(new T.DodecahedronGeometry(r).scale(.92,h/r,1),tone,x,y,z);
  for(const s of [-1,1]){
    limb(s*.131,.742,0,.074,.073,0x765540);
    limb(s*.19,.457,-.047,.048,.077,0x704734);
    limb(s*.087,.311,0,.074,.14,0x574034);limb(s*.079,.041,-.044,.05,.043,0x402c20);
    limb(s*.09,.158,.005,.056,.11,0x6c5a4a);
    for(let i=0;i<5;i++){
      const u=i*.021;
      p.beam(0x261f20,[s*(.074-u),.946,.02],[s*(.131-u),.697-i*.027,.059+i*.018],.034);
    }
    p.add(new T.OctahedronGeometry(.035).scale(.8,1.26,.84),0xc19765,s*.043,.84,-.09);
  }
  p.add(new T.CylinderGeometry(.113,.149,.134,8),0x76604a,0,.472,0);
  p.add(new T.DodecahedronGeometry(.103).scale(.98,1.12,1),0x935f34,0,.893,-.016);
  p.add(new T.DodecahedronGeometry(.19).scale(.77,1,.62),0x604938,0,.661,0);
  for(const s of [-1,1]){
    p.beam(0x503b31,[.067*s,.496,0],[.092*s,.032,0],.083);
    p.beam(0x916337,[.132*s,.739,0],[.214*s,.392,-.05],.065);
  }
  const proxy=p.build('Habitant · silhouette').children[0] as T.Mesh;
  (proxy.material as T.Material).dispose();proxy.material=m;g.add(proxy);
  return g;
}
/** Assets load in a radius even behind the hunter. An exact moving frustum
 * selects instances only after this decision. One heavy sculpt per frame. */
export class VillageView{
  readonly root=new T.Group();
  private readonly models=new Map<string,Model>();
  private readonly actors=new Map<string,Citizen>();
  private readonly desired=new Map<string,Making>();
  private readonly cover=new RegionalCover();
  private readonly lichen=new T.Color();
  private readonly clip=new T.Frustum();
  private readonly inverse=new T.Matrix4();
  private readonly ground=new T.Matrix4();
  private r=1;
  private now=0;
  private level=0;
  private mult=1;
  private budget=0;
  private post?:RegionalField;
  constructor(){
    this.root.matrixAutoUpdate=false;
    this.root.name='Régions · monde natal';
  }
  private load(id:string,n:number,g:T.Group){
    const meshes:T.InstancedMesh[]=[];
    g.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const m=new T.InstancedMesh(o.geometry,o.material,n);
      m.name='Régions · '+id;m.count=0;m.frustumCulled=false;
      m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      meshes.push(m);this.root.add(m);
    });
    const data={last:this.now,meshes};this.models.set(id,data);return data;
  }
  private need(id:string,capacity:number,draw:()=>T.Group,distance=0){
    const model=this.models.get(id);
    if(model){model.last=this.now;return model;}
    if(distance===0)return this.load(id,capacity,draw());
    const pending=this.desired.get(id);
    if(!pending||distance<pending.distance)this.desired.set(id,{name:id,capacity,draw,distance});
  }
  private sits(x:number,y:number,z:number,r:number){
    volume.center.set(x,y,z);volume.radius=r;return this.clip.intersectsSphere(volume);
  }
  private put(model:Model|undefined,matrix:T.Matrix4,tone?:T.Color){
    if(!model)return;
    for(const g of model.meshes){
      if(g.count>=g.instanceMatrix.count)continue;
      if(tone)g.setColorAt(g.count,tone);
      g.setMatrixAt(g.count++,matrix);
    }
  }
  private y(x:number,z:number){
    return this.level-(x*x+z*z)*this.mult/(2*this.r);
  }
  private quays(t:Town){
    const spanRange=d(t.gate,eye);
    if(spanRange>1420)return;
    if(spanRange<626&&Math.abs(t.side(eye.x,eye.z))<156){
      const lamp=this.need('feu de rive',320,roadLamp);
      for(const l of edges.get(t.id)!){
        if((l.x-eye.x)**2+(l.z-eye.z)**2>136**2)continue;
        const h=this.y(l.x,l.z);
        if(this.sits(l.x,h,l.z,1))this.put(lamp,place(l.x*this.mult,h,l.z*this.mult,l.angle,1,l.high?3.7:1,1));
      }
    }
    for(const b of t.bridges){
      const p=t.local((b.from+b.to)*.5,b.side);
      const far=d(p,eye);
      if(far>940)continue;
      const detailed=far<247&&this.need('viaduc',50,span,.1+Math.max(1,far-31));
      const y=this.y(p.x,p.z);
      if(!this.sits(p.x,y-3,p.z,(b.to-b.from)*.58))continue;
      if(!detailed||far>202){
        const body=this.need('tablier',20,()=>simple(0x665245));
        this.put(body,place(p.x*this.mult,y-1.42,p.z*this.mult,t.angle,b.to-b.from,1.43,spans.deck));
        continue;
      }
      for(let i=0;i<b.modules;i++){
        const point=t.local(b.from+spans.beam*(i+.5),b.side);
        this.put(detailed,place(point.x*this.mult,this.y(point.x,point.z),point.z*this.mult,t.angle,this.mult,1,this.mult));
      }
    }
    const tone=new T.Color(t.r.accent);
    for(const {at:p,i} of t.route){
      const distance=d(eye,p);
      if(distance>286)continue;
      const u=t.axis(p.x,p.z),v=t.side(p.x,p.z);
      const edge=t.local(u,v+4.41),h=this.y(edge.x,edge.z);
      const mark=distance<114&&this.need('borne',80,()=>marker(0xffc270),1+distance*1.35);
      if(!this.sits(edge.x,h+1.18,edge.z,1.73))continue;
      if(mark)this.put(mark,place(edge.x*this.mult,h,edge.z*this.mult,t.angle));
      else this.put(this.need('pierre',86,()=>simple(0xd0bfa5)),place(edge.x,h,edge.z,t.angle,.78,2.38,.79),tone);
      if(i===0||i===5){
        this.put(this.need('fanion',20,()=>simple(0xe4cfa8)),place(edge.x,h+2.34,edge.z,t.angle,1.33,2.39,.113),tone);
      }
    }
  }

  private homes(t:Town){
    const dist=d(t.hub,eye);
    if(dist>1610)return;
    for(const f of t.doorways){
      const p=t.at({x:f.building.x,y:f.foot.bottom}),far=d(p,eye);
      const shape=far<191&&this.need(f.building.artId,80,()=>facade(f),Math.max(.5,far-15));
      const y=this.y(p.x,p.z);
      if(!this.sits(p.x,y+f.rise/2,p.z,Math.hypot(f.width*.5,f.rise*.5,f.depth)))continue;
      if(shape&&far<146)this.put(shape,place(p.x*this.mult,y,p.z*this.mult,t.angle,this.mult,1,this.mult));
      else this.put(this.need('bâti',120,townFromAbove),
        place(p.x*this.mult,y,p.z*this.mult,t.angle,f.width*this.mult,f.rise,f.depth*this.mult));
    }
    if(dist>278)return;
    for(const f of t.fixtures){
      const p=t.at({x:f.x,y:f.y-.5*f.d/U}),far=d(p,eye);
      if(far>124)continue;
      const shape=this.need(f.id.startsWith('ward')?'garde':f.artId,30,()=>exhibit(f),far+11);
      const y=this.y(p.x,p.z);
      if(!this.sits(p.x,y+f.h/2,p.z,f.w+f.h))continue;
      if(shape)this.put(shape,place(p.x*this.mult,y,p.z*this.mult,t.angle));
      else this.put(this.need('objets',106,()=>simple(0x65523d)),place(p.x*this.mult,y,p.z*this.mult,t.angle,f.w,f.h,f.d));
    }
  }
  private people(t:Town,time:number,dt:number,v?:VillageScene){
    if(d(t.hub,eye)>244)return;
    const tick=v?.run?.tick??time*60;
    const people=t.r.residents.map(n=>{
      const visit=v?.guests?.find(u=>u.residentId===n.id);
      if(visit?.inside)return;
      const u=visit??regionResidentPositionV68(n,tick),p=t.at(u);
      const moving=visit?visit.moving:n.route.length>1,at=t.at(regionResidentPositionV68(n,tick+2));
      return {id:n.id,p,at,delta:d(p,eye),moving};
    }).filter(a=>a!==undefined);
    const envoy=v?.guests?.find(u=>u.residentId==='foreign-keeper'&&!u.inside);
    if(envoy){
      const p=t.at(envoy);
      people.push({id:envoy.residentId,p,at:t.hub,delta:d(p,eye),moving:true});
    }
    people.sort((a,b)=>a.delta-b.delta);
    for(let i=0;i<people.length;i++){
      const {id,p,at,delta,moving}=people[i];
      if(delta>183)break;
      const type=villageRole(id),key=t.id+'/'+id,speak=v?.speaker===id;
      const front=delta<4.2||speak;
      const a=front?Math.atan2(p.x-eye.x,p.z-eye.z):moving?Math.atan2(p.x-at.x,p.z-at.z):Math.PI-t.angle;
      const x=p.x*this.mult,z=p.z*this.mult,y=this.y(p.x,p.z),height=civilHeight(type);
      const show=this.sits(x,y+height*.48,z,height*.66);
      let part=this.actors.get(key);
      const full=speak||i<2&&delta<(part?20:16);
      const ready=!!part||delta<82&&figures.request({role:type},speak?0:delta);
      if(full&&ready&&!part&&this.budget>0&&this.actors.size<7){
        part={id:key,body:residentBody(type),walk:i,turn:a,last:this.now};
        this.actors.set(key,part);this.root.add(part.body);this.budget--;
      }
      if(full&&part){
        part.last=this.now;part.turn+=Math.atan2(Math.sin(a-part.turn),Math.cos(a-part.turn))*(1-Math.exp(-dt*6.4));
        part.walk+=dt*(moving?1.073:.691);
        const g=part.body;g.visible=show;
        if(!show)continue;
        g.rotation.y=part.turn;g.position.set(x,y,z);
        const hair=g.userData.live.head.locks;if(hair)hair.far=speak?delta:i===0&&delta<5?delta:delta<10?18:37;
        animateHunter(g,part.walk,moving,false,moving?1.25:0);
        setAttributePose(g,type);
        if(speak)g.getObjectByName('planet-neck')!.rotation.x=.081*Math.sin(time*2.35);
      }else if(show){
        const scale=height/2.3;
        this.put(this.need('lointains',120,humanFromFar),place(x,y,z,-a,scale*2.15,height,scale*2.15));
      }
    }
  }
  private landscape(k:ReserveCountry,chart:ExoChart){
    const tint=this.lichen;
    this.cover.update(k,chart,eye.x,Math.abs(eye.y-this.level),eye.z,({s,h,grade},d2)=>{
      const far=Math.sqrt(d2),grand=s.grand,r=s.width;
      const limit=grand?252:14+Math.min(r,5)*2;
      const damage=grand?0:wear(s.art as FloraId,s.variant),model=damage?s.art+' · '+damage:s.art;
      const simple=this.need(model,grand?5:1620,
        ()=>grand?escarpment(s.art as VistaId,false):naturalModel(s.art as FloraId,false,damage),
        .12+far*(grand?.11:.14));
      const fine=far<limit*1.35&&this.need(model+' · proche',grand?5:190,
        ()=>grand?escarpment(s.art as VistaId,true):naturalModel(s.art as FloraId,true,damage),
        2.4+far*(grand?.145:.433));
      const ratio=1+h/this.r;
      const x=s.x*ratio,z=s.z*ratio,y=h-(s.x*s.x+s.z*s.z)*ratio/(2*this.r);
      if(!this.sits(x,y+s.height*.4,z,Math.hypot(s.height*.72,r*.74)))return;
      const piece=far<limit&&fine?fine:simple;
      if(!piece)return;
      const shade=.849+.325*s.variant;
      tint.setRGB(shade*1.02,shade,.809+.372*s.variant);
      const open=grand?1:1-T.MathUtils.smoothstep(far,75+15*s.variant,109);
      if(open<.002)return;
      const orient=(m:T.Matrix4,strength:number)=>{
        if(grade&&strength>.001){
          const a=m.elements;
          a[1]+=strength*(a[0]*grade.x+a[2]*grade.z);
          a[9]+=strength*(a[8]*grade.x+a[10]*grade.z);
        }
        return m;
      };
      const bend=(1-T.MathUtils.smoothstep(s.height/r,.16,.74))*(1-T.MathUtils.smoothstep(far,32,48));
      this.put(piece,orient(place(x,y,z,s.turn,r*ratio,s.height*open,s.depth*ratio),bend),tint);
      if(far<31&&!grand){
        const shadow=this.need('pénombre',192,grounding);
        this.put(shadow,orient(place(x,y+.039,z,s.turn,s.width*.413,1,s.depth*.47),1));
      }
    });
  }
  private posts(k:ReserveCountry,b?:Travels){
    for(const s of stations){
      const p=s.center,q=s.site,dx=eye.x-p.x,dz=eye.z-p.z;
      if(dx*dx+dz*dz>365**2)continue;
      const far=Math.hypot(dx,dz,eye.y-this.level);
      if(far>375)continue;
      const known=b?.survey?.filed.includes(q.id)||b?.survey?.current.includes(q.id),target=q.id===b?.mark?.goal;
      // Warm the detailed mesh behind the hunter, even if it is
      // currently outside the frustum. Two stations share each cache rig.
      const piece=far<133&&this.need(q.spriteId,2,()=>stationModel(s),.15+far*.78);
      const h=k.floor(s.at.x,s.at.z),mult=1+h/this.r;
      const x=p.x*mult,z=p.z*mult,y=h-(p.x*p.x+p.z*p.z)*mult/(2*this.r);
      if(!this.sits(x,y+s.height*.5,z,s.width*.92))continue;
      if(piece&&far<98)this.put(piece,place(x,y,z,s.angle,mult,1,mult));
      else this.put(this.need('terrain-'+q.kind,20,()=>stationProxy(q.kind)),place(x,y,z,s.angle,s.width,s.height,s.depth),
        stationTints[towns.findIndex(t=>t.id===q.region)]);
      if(target||known&&far<54){
        const scale=Math.max(.098,Math.min(.6,far*.0042));
        this.put(this.need('relevé',60,stationLight),place(x,y+s.height+.18+scale,z,s.angle,scale,scale*1.72,scale),target?marked:remembered);
      }
    }
  }
  update(k:ReserveCountry,chart:ExoChart,camera:T.PerspectiveCamera,time:number,dt:number,v?:VillageScene,b?:Travels){
    this.now+=Math.min(.25,dt);
    this.desired.clear();this.budget=1;
    this.r=k.radius;this.level=k.world.level;this.mult=1+this.level/this.r;
    alignFrame(k.point(0,0),chart,this.ground);
    this.root.matrix.copy(this.ground);this.root.matrixWorldNeedsUpdate=true;
    this.root.updateWorldMatrix(true,false);camera.updateMatrixWorld();
    eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.inverse.copy(this.root.matrixWorld).invert());
    mat.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.root.matrixWorld);
    this.clip.setFromProjectionMatrix(mat);
    for(const model of this.models.values())for(const g of model.meshes)g.count=0;
    for(const n of this.actors.values())n.body.visible=false;
    if(Math.abs(eye.y)<474)this.posts(k,b);
    this.landscape(k,chart);
    if(Math.abs(eye.y)<3800)for(const t of towns){
      this.quays(t);this.homes(t);this.people(t,time,dt,v?.region===t.id?v:undefined);
    }
    const trip=v?.run&&towns.find(t=>t.id===v.region);
    const near=trip&&d(eye,trip.field)<143;
    if(this.post&&(!near||trip!==this.post.town)){
      dispose(this.post.root);this.post=undefined;
    }
    if(near&&v?.run){
      if(!this.post){
        this.post=new RegionalField(trip);this.root.add(this.post.root);
      }
      if(this.budget&&this.post.prepare())this.budget--;
      this.post.update(v.run,this.level,this.r,this.mult);
    }
    const job=Array.from(this.desired.values()).sort((a,b)=>a.distance-b.distance)[0];
    if(job&&this.budget)this.load(job.name,job.capacity,job.draw());
    for(const [id,m] of this.models){
      for(const g of m.meshes)if((g.visible=g.count>0)){
        g.instanceMatrix.needsUpdate=true;
        if(g.instanceColor)g.instanceColor.needsUpdate=true;
      }
      if(this.now-m.last>26){for(const g of m.meshes)dispose(g);this.models.delete(id);}
    }
    for(const [id,n] of this.actors)if(this.now-n.last>1.7){dispose(n.body);this.actors.delete(id);}
  }
  dispose(){
    dispose(this.root);this.root.clear();this.cover.clear();this.post=undefined;this.models.clear();this.actors.clear();this.desired.clear();
  }
}
