import * as T from 'three';
import {alignFrame,type ExoChart} from './ExoGround';
import {figures} from './FigureStream';
import {stepBack} from './roofView';
import {obstructed} from './fieldSight';
import type {FieldSite} from './fieldAtlas';
import type {ExoSurface} from './exoSurface';
import type {surveyStatus} from './fieldSurvey';
import {LaneWater} from './LaneWater';
import {insideLane,overhead,shoreHeight} from './fieldLanes';
import type {FloraUniforms} from './exoFlora';
import type {ExoVision} from './exoVision';
import type {HuntScene} from './exoHuntSession';
import {TrailForces} from './TrailForces';
import {TrailSignals} from './TrailSignals';
import {TrailMarkers} from './TrailMarkers';
import {FieldFigures} from './FieldFigures';
import {fieldArt} from './FieldMeshes';
import {fieldBand,fieldLayout,fieldX,type FieldLayout} from './fieldLayout';

type Reading=ReturnType<typeof surveyStatus>;
const {PI,cos,sin}=Math;
const origin=new T.Vector3(),rotation=new T.Matrix4(),scale=new T.Matrix4();
/** X points along the route, Z to starboard. The small horizontal
 * scale factor is the difference between the geoid and its level. */
export function alignSite(g:FieldSite,chart:ExoChart,m:T.Matrix4){
  const k=1+g.origin.level/g.radius;
  return alignFrame(g.origin,chart,m)
    .multiply(rotation.makeRotationY(PI/2-g.origin.heading))
    .multiply(scale.makeScale(k,1,k).setPosition(0,g.origin.level,0));
}
export function disposeField(group:T.Object3D){
  group.removeFromParent();
  group.traverse(o=>{
    if(o instanceof T.Mesh){
      o.geometry.dispose();
      if(o instanceof T.InstancedMesh)o.dispose();
      for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();
    }
  });
  group.clear();
}

function signal(){
  const ring=new T.Mesh(new T.RingGeometry(.924,1,42).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0x74ffda,side:T.DoubleSide,toneMapped:false}));
  const jewel=new T.Mesh(new T.OctahedronGeometry(.205).scale(1,1.58,1),
    new T.MeshBasicMaterial({color:0xb7ffe5,toneMapped:false,wireframe:true}));
  const crown=new T.Mesh(new T.RingGeometry(.86,1,40,1,0,PI*2).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xffbc62,side:T.DoubleSide,toneMapped:false}));
  const group=new T.Group();
  group.name='Repère du carnet';group.add(ring,jewel,crown);
  return {group,ring,jewel,crown};
}
function threshold(){
  const gas=new T.InstancedMesh(new T.IcosahedronGeometry(.09),
    new T.MeshBasicMaterial({color:0xff833d,toneMapped:false,transparent:true,opacity:.76,depthWrite:false}),28);
  gas.instanceMatrix.setUsage(T.DynamicDrawUsage);
  gas.boundingSphere=new T.Sphere(new T.Vector3(),10);
  const strip=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),
    new T.MeshBasicMaterial({color:0xeb9941,toneMapped:false,transparent:true,opacity:.26,depthWrite:false}));
  const group=new T.Group();
  group.name='Aléa cyclique';group.add(strip,gas);
  return {group,strip,gas};
}
const eye=new T.Vector3(0,1.92,0);
const vertex=new T.Vector3(),matrix=new T.Matrix4();

export class FieldView{
  readonly root=new T.Group();
  private site?:FieldSite;
  private u?:FieldLayout;
  private shell?:T.Group;
  private channel?:LaneWater;
  private detail?:T.Group;
  private crowd=new FieldFigures();
  private hunt?:{run:string;forces:TrailForces;signals:TrailSignals;markers:TrailMarkers};
  private cue=signal();
  private bad=threshold();
  private away=0;
  private inverse=new T.Matrix4();
  private underfoot?:ExoChart;
  private get landed(){return this.root.visible&&this.site&&this.underfoot;}
  constructor(){
    this.root.visible=false;this.root.matrixAutoUpdate=false;
    this.root.add(this.cue.group,this.bad.group,this.crowd.root);
  }
  submersion(camera:T.Vector3,day:number){
    const l=this.site?.lanes;
    if(!this.root.visible||!this.channel||!l?.channels.length)return 0;
    this.channel.light(day);
    const p=vertex.copy(camera).applyMatrix4(this.inverse);
    return p.y<0&&shoreHeight(l,p.x,p.z)<-.024?Math.max(0,-p.y):0;
  }
  clearance(e:ExoSurface,rise:number){
    const g=this.site;
    if(!this.landed||!g?.lanes)return Infinity;
    const {x,z}=g.local(e);
    return overhead(g.lanes,x,z,e.floor-g.origin.level+rise,.31);
  }
  /** Stop the eye before a wall or lintel, even through the side of
   * the doorway. A solid roof also protects the player from the weather. */
  clip(p:T.Vector3,offset:T.Vector3,room=Infinity){
    const g=this.site,chart=this.landed;
    if(!g||!chart)return false;
    eye.y=Math.min(1.92,Math.max(.26,room-.25));
    const k=stepBack(eye,offset,(x,y,z)=>{
      const u=x+p.x,v=z+p.z;
      const local=vertex.set(u,y+p.y,v).applyMatrix4(this.inverse);
      if(g.lanes?.decks.some(d=>local.y>d.y-d.h-.09&&local.y<d.y+.09&&insideLane(d,local.x,local.z,.14)))return true;
      if(this.detail?.visible)for(const m of this.detail.children){
        if(m instanceof T.Mesh&&obstructed(m.geometry,local))return true;
      }
      const roof=g.under(local.x,local.z,.14);
      if(roof&&local.y>roof.bottom-.18&&local.y<roof.top+.18)return true;
      const box=g.solid(local.x,local.z,.18);
      return y+p.y<chart.surface(u,v)+(box?.h??0)+.17;
    });
    offset.lerp(eye,1-k);
    return offset.distanceTo(eye)<.68;
  }
  update(e:ExoSurface,chart:ExoChart|undefined,h:number,c:Reading,time:number,dt:number,still:boolean,
    trail?:HuntScene['trail'],vision:ExoVision='bare',flora?:FloraUniforms){
    const found=h<1250&&!e.underground&&chart?.terrain.fields?.locate(e,1090);
    this.root.visible=!!found;
    this.underfoot=undefined;
    if(!chart||!found){
      if(this.shell&&(this.away+=dt)>6)this.clear();
      return;
    }
    const {site:g,x,z}=found;
    if(this.site!==g){
      this.clear();this.u=fieldLayout(g);this.site=g;
      this.shell=fieldArt(this.u);
      this.root.add(this.shell);
      if(g.lanes){this.channel=new LaneWater(g);this.root.add(this.channel.root);}
    }
    this.away=0;
    const d=Math.hypot(g.margin(x,z)>0?g.margin(x,z):0,h);
    alignSite(g,chart,this.root.matrix);this.root.matrixWorldNeedsUpdate=true;
    this.inverse.copy(this.root.matrix).invert();
    this.channel?.update(e,still?0:time,d);
    if(d<15&&e.onFoot)this.underfoot=chart;
    if(!this.detail&&d<466){
      const parts=figures.statue({cast:g.id,layout:this.u!,style:'site'},d*d);
      if(parts){
        this.detail=fieldArt(this.u!,parts);this.root.add(this.detail);
        for(const m of this.detail.children){
          if(m instanceof T.Mesh&&m.material instanceof T.MeshStandardMaterial)m.castShadow=m.receiveShadow=true;
        }
      }
    }
    if(this.detail)this.detail.visible=d<(this.detail.visible?282:235);
    this.shell!.visible=!this.detail?.visible;
    const q=trail?.p.site.id===g.id&&e.onFoot&&d<138?trail:undefined;
    if(this.hunt&&this.hunt.run!==q?.t.run)this.endTrail();
    if(q&&flora){
      if(!this.hunt){
        const forces=new TrailForces(flora),signals=new TrailSignals(),markers=new TrailMarkers(q.p);
        this.hunt={run:q.t.run,forces,signals,markers};
        this.root.add(markers.root,signals.root,forces.root);
      }
      const {markers,signals,forces}=this.hunt;
      const clock=still?0:time;
      forces.update(q.p,q.t,{x,z},clock,dt,vision);
      signals.update(q.p,q.t,clock);
      markers.update(q.p,q.t,clock);
    }
    const reading=c?.site.id===g.id?c:undefined;
    this.crowd.update(h<125&&e.onFoot?reading:undefined,
      (x,z)=>chart.terrain.sample(g.point(x,z))-g.origin.level,still?0:time,dt);
    this.cue.group.visible=!!reading;
    this.bad.group.visible=false;
    if(!reading)return;
    const {way,w,goal,reached}=reading,clock=still?0:time;
    const a=reading.target,p=g.local(a),{group,ring,jewel,crown}=this.cue;
    const top=chart.terrain.sample(a)-g.origin.level;
    const radius=goal?.radius??(e.onFoot?5.8:8.61);
    const glint=1+Math.sin(4*clock)*.087;
    group.position.set(p.x,top+.123,p.z);
    group.visible=p.range<248&&!(e.onFoot&&!goal&&way.distance<11)&&!w.aboard;
    ring.scale.setScalar(radius);
    jewel.scale.setScalar(glint*Math.max(1,Math.min(18,h*.054)));
    jewel.rotation.y=clock;
    jewel.position.y=(e.onFoot?1.9:5.7)+.094*Math.sin(clock*4);
    jewel.visible=!reached;
    crown.visible=!!goal?.hold&&reached;
    if(crown.visible){
      crown.scale.setScalar(radius*.87);
      crown.geometry.setDrawRange(0,Math.floor(w.held/goal!.hold*40)*6);
    }
    ring.material.color.setHex(reached?0xffbe64:0x6aefd9);
    const danger=reading.plan.trap;
    if(!e.onFoot||reading.pilot.range>160)return;
    const {strip,gas}=this.bad;
    const length=danger.width/60;
    const {trap}=reading;
    this.bad.group.visible=true;
    this.bad.group.position.set(fieldX(danger.x)+length*.5,.087,fieldBand);
    strip.scale.set(length,1,4.12);
    strip.material.opacity=trap.active?.38:trap.ahead?.24+.16*sin(clock*12):.067;
    gas.visible=trap.active||trap.ahead;
    if(!gas.visible)return;
    gas.material.color.setHex(trap.active?0xff733b:0xf9df64);
    for(let i=0;i<gas.count;i++){
      const u=(i*.618+clock*.81)%1;
      origin.set(.476*length*cos(i*11.87),.12+u**1.7*(trap.active?1.81:.46),1.83*sin(i*25.71));
      gas.setMatrixAt(i,matrix.makeScale(.65,1.85*(1-u),.65).setPosition(origin));
    }
    gas.instanceMatrix.needsUpdate=true;
  }
  private endTrail(){
    this.hunt?.signals.dispose();this.hunt?.markers.dispose();this.hunt?.forces.dispose();
    this.hunt=undefined;
  }
  private clear(){
    this.endTrail();
    this.crowd.dispose();
    if(this.channel)disposeField(this.channel.root);
    this.channel=undefined;
    if(this.detail)disposeField(this.detail);
    if(this.shell)disposeField(this.shell);
    this.site=undefined;this.u=undefined;this.detail=undefined;this.shell=undefined;
    this.away=0;
  }
  dispose(){
    this.clear();disposeField(this.root);
  }
}
