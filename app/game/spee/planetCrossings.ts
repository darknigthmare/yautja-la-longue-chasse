import * as T from 'three';
import {zebra,type Crossing} from './osmStyles.ts';
import {planetDemRevision} from './planetDEM.ts';
import type {GroundPoint} from './osm.ts';
import type {Chart} from './planetGrid.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {streetMaterial,streetModel} from './streetModels.ts';

export type StreetMark={p:GroundPoint;kind:Crossing;dx:number;dz:number;width:number;offset:number;
  /** Where the lights lead: they hold only those who arrive, and share the clock of the junction. */
  toward?:GroundPoint};
const period=40;
const elapsed=(m:StreetMark,time:number)=>time+m.offset;
export const pedestrianPriority=(m:StreetMark,time:number)=>zebra(m.kind)&&elapsed(m,time)%period>=24;

// All approaches to the same physical junction share a clock. Two seconds
// of amber precede an all-red interval before opening the other axis.
export function light(m:StreetMark,time:number,dx:number,dz:number){
  const t=elapsed(m,time)%period-(Math.abs(dx)>Math.abs(dz)?12:0);
  return t<0||t>=11?'red':t>=9?'amber':'green';
}
const maxMarks=24,maxParts=42;
const pose=new T.Object3D(),color=new T.Color();
const colours={green:0x31ff9d,amber:0xffae19,red:0xff2a1e};

/** Someone on a crossing, for whoever draws the people of the street. */
export type Passer={x:number;y:number;z:number;heading:number;walk:boolean;seed:number};

export class CrossingBatch{
  /** Who crosses now. `sculpted`: someone else draws them. */
  readonly passers:Passer[]=[];
  sculpted=false;
  private readonly cold={value:0};
  private readonly posts=new Map<string,T.InstancedMesh>();
  private readonly post=streetMaterial({value:0},this.cold);
  private stand(kind:'signal'|'halt'|'lens',parent:T.Group){
    let mesh=this.posts.get(kind);
    if(!mesh){
      mesh=new T.InstancedMesh(kind==='lens'?new T.CylinderGeometry(.095,.095,.285,16).rotateX(Math.PI/2):streetModel(kind).body,kind==='lens'?new T.MeshBasicMaterial():this.post,maxMarks*2);
      mesh.name='OSM · '+kind;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;mesh.setColorAt(0,color);this.posts.set(kind,mesh);
    }
    if(mesh.parent!==parent)parent.add(mesh);
    return mesh;
  }
  private samples=new WeakMap<StreetMark,{chart:Chart;revision:number;ground:ReturnType<Chart['project']>[]}>();
  private mesh?:T.InstancedMesh<T.BoxGeometry,T.MeshBasicMaterial>;
  readonly stats={marks:0,pedestrians:0,walking:0};
  clear(){
    this.mesh?.removeFromParent();this.passers.length=0;
    for(const mesh of this.posts.values())mesh.removeFromParent();
    this.stats.marks=this.stats.pedestrians=this.stats.walking=0;
  }
  update(marks:Map<string,StreetMark>,f:PlanetFrame,chart:Chart,parent:T.Group,eye:GroundPoint){
    if(!marks.size){this.clear();return;}
    if(!this.mesh){
      const mesh=this.mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),maxMarks*maxParts);
      mesh.name='OSM · traversées et feux';
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.setColorAt(0,color);mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    }
    const mesh=this.mesh;
    if(mesh.parent!==parent)parent.add(mesh);
    this.passers.length=0;this.cold.value=Number(f.thermal);this.post.color.setHex(f.thermal?0x33505f:0xffffff);
    for(const mesh of this.posts.values())mesh.count=0;
    const post=(kind:'signal'|'halt'|'lens',point:{x:number;y:number;z:number},h:number,yaw:number,c=0xffffff)=>{
      const mesh=this.stand(kind,parent);if(mesh.count>=maxMarks*2)return;
      pose.position.set(point.x,point.y+h,point.z);pose.scale.set(1,1,1);pose.rotation.set(0,yaw,0,'YXZ');pose.updateMatrix();
      mesh.setMatrixAt(mesh.count,pose.matrix);mesh.setColorAt(mesh.count++,color.setHex(c));
    };
    let used=0,parts=0,pedestrians=0,walking=0;
    const revision=planetDemRevision();
    const distance=({p}:StreetMark)=>(p.x-eye.x)**2+(p.z-eye.z)**2;
    const nearby=[...marks.values()].filter(m=>distance(m)<=190**2);
    if(nearby.length>maxMarks)nearby.sort((a,b)=>distance(a)-distance(b));
    for(const m of nearby){
      if(used===maxMarks)break;
      const {p,dx,dz,width,kind}=m;
      // Fixed points are visited in the same order until the terrain changes.
      let cache=this.samples.get(m);
      if(!cache||cache.chart!==chart||cache.revision!==revision){
        cache={chart,revision,ground:[]};
        this.samples.set(m,cache);
      }
      const {ground}=cache;
      let index=0;
      const place=(d:number,s:number)=>ground[index++]??=chart.project(p.x-d*dz+s*dx,p.z+d*dx+s*dz);
      const centre=place(0,0);
      if(centre.wet)continue;
      const yaw=Math.atan2(dx,dz),half=width*.5;
      used++;
      // Submissions are bounded to 22 bars, 6 signal parts and 6 body
      // parts per site in one draw. No texture, mesh or actor per node.
      const part=(point:Pick<typeof centre,'x'|'y'|'z'>,h:number,w:number,rise:number,length:number,c:number,rotation=yaw,swing=0)=>{
        pose.position.set(point.x,point.y+h,point.z);pose.scale.set(w,rise,length);
        pose.rotation.set(swing,rotation,0,'YXZ');pose.updateMatrix();
        mesh.setMatrixAt(parts,pose.matrix);mesh.setColorAt(parts++,color.setHex(c));
      };
      if(zebra(kind)){
        const n=Math.min(22,Math.max(3,Math.floor(width/.72)));
        for(let i=0;i<n;i++)part(place(width*((i+.5)/n-.5),0),.125,width/n*.53,.018,2.7,0xbdb7a5);
      }
      if(kind!=='marked')for(const side of [-1,1]){
        const point=place((half+.52)*side,side*1.95);
        // A stop board turns its face to those who arrive; a signal is read from both sides.
        if(kind==='stop')post('halt',point,0,side===1?yaw+Math.PI:yaw);
        else{
          post('signal',point,0,yaw);
          const phase=light(m,f.time,dx,dz);
          post('lens',point,phase==='red'?3:phase==='amber'?2.75:2.5,yaw,colours[phase]);
        }
      }
      if(!zebra(kind)||width>14||f.agl>110)continue;
      const t=elapsed(m,f.time),phase=t%period,dir=Math.floor(t/period)%2?-1:1;
      const u=T.MathUtils.clamp((phase-26)/12,0,1);
      const d=(u-.5)*(width+1.4)*dir;
      const point=chart.project(p.x-d*dz,p.z+d*dx);
      const rate=.42*Math.sin(d*5.5);
      if(this.sculpted){
        const walk=u>0&&u<1;if(walk)walking++;pedestrians++;
        if(!point.wet)this.passers.push({x:point.x,y:point.y+.1,z:point.z,heading:yaw-dir*Math.PI*.5,walk,seed:m.offset*7+Math.floor(t/period)*13});
        continue;
      }
      const limb=(u:number,v:number)=>({x:point.x-u*dz+v*dx,y:point.y,z:point.z+u*dx+v*dz});
      if(point.wet)continue;
      const walk=u>0&&u<1;
      if(walk)walking++;
      pedestrians++;
      const swing=walk?rate:0,heading=yaw-dir*Math.PI*.5;
      const coat=f.thermal?0xffba39:m.offset%2?0xa7502c:0x126678;
      part(point,1.25,.44,.69,.286,coat,heading);
      part(point,1.76,.24,.31,.234,f.thermal?0xffdc56:0xb78667,heading);
      for(const side of [-1,1]){
        part(limb(side*swing*.36,side*.12),.56,.156,.83,.183,0x282f3e,heading,side*swing);
        part(limb(-side*swing*.23,side*.278),1.25,.124,.63,.145,coat,heading,-side*swing);
      }
    }
    for(const post of this.posts.values()){post.visible=post.count>0;post.instanceMatrix.needsUpdate=post.instanceColor!.needsUpdate=true;}
    mesh.count=parts;mesh.visible=parts>0;
    if(parts){mesh.instanceMatrix.needsUpdate=mesh.instanceColor!.needsUpdate=true;mesh.computeBoundingSphere();}
    this.stats.marks=used;this.stats.pedestrians=pedestrians;this.stats.walking=walking;
    return mesh;
  }
  dispose(){
    this.clear();for(const [kind,mesh] of this.posts){mesh.geometry.dispose();if(kind==='lens')(mesh.material as T.Material).dispose();mesh.dispose();}
    this.posts.clear();this.post.dispose();
    if(this.mesh){this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh.dispose();this.mesh=undefined;}
  }
}
