import * as T from 'three';
import {alignFrame,type ExoChart} from './ExoGround';
import {rangeTo,travel,type ExoPoint} from './exoTerrain';
import type {SoilImpact} from './digSites';

const MAX=96;
const pebble=new T.Object3D(),axis=new T.Vector3(),spot=new T.Vector3();
const yAxis=new T.Vector3(0,1,0),tone=new T.Color();

/** Loose rock follows local gravity. A fixed chart at the impact point
 * keeps trajectories continuous across a floating origin change. */
export class SoilImpactView{
  readonly root=new T.Group();
  private chips=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshLambertMaterial({flatShading:true}),MAX);
  private pulse=new T.Mesh(new T.CylinderGeometry(.026,.012,1,7),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  private halo=new T.Mesh(new T.RingGeometry(.92,1,40),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
  private anchor?:ExoPoint;
  private event?:SoilImpact;
  private offset=new T.Matrix4();
  private marks:T.Vector3[]=[];
  constructor(){
    this.root.add(this.chips,this.pulse,this.halo);this.root.visible=false;
    this.halo.rotation.x=-Math.PI*.5;
    this.chips.frustumCulled=false;this.chips.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  update(chart:ExoChart|undefined,e:ExoPoint&{heading:number},impact:SoilImpact|undefined,
    time:number,gravity:number,soil:number,still=false,low=false){
    this.root.visible=false;
    if(!chart||!impact||still)return;
    const age=time-impact.at;
    if(age<0||age>2.65||rangeTo(e,impact.marks[0],chart.terrain.radius).distance>44)return;
    if(impact!==this.event){
      this.event=impact;this.anchor={lat:e.lat,lon:e.lon};
      alignFrame(this.anchor,chart,this.offset).invert();
      this.marks=impact.marks.map(at=>chart.position(at).applyMatrix4(this.offset));
    }
    alignFrame(this.anchor!,chart,this.offset);
    const fill=impact.fill,span=.18+.049*(this.marks.length-1);
    const t=Math.min(1,age/span),target=this.marks[Math.floor(t*(this.marks.length-1))];
    const hit=spot.copy(target).applyMatrix4(this.offset);hit.y+=.16;
    this.root.visible=true;this.pulse.visible=this.halo.visible=t<1;
    if(t<1){
      this.halo.position.copy(hit);this.halo.scale.setScalar(.2+1.6*t);
      this.halo.material.color.setHex(fill?0x65efbb:0xff9a45);this.halo.material.opacity=.8*(1-t);
      const arm=chart.position(travel(e,e.heading+1.22,.55,chart.terrain.radius));arm.y+=1.02;
      axis.subVectors(hit,arm);
      this.pulse.scale.y=axis.length();this.pulse.quaternion.setFromUnitVectors(yAxis,axis.normalize());
      this.pulse.position.lerpVectors(arm,hit,.5);
      this.pulse.material.color.copy(this.halo.material.color);this.pulse.material.opacity=1-t*t;
    }
    const count=low?24:this.marks.length>1?MAX:52;
    let live=0;
    for(let i=0;i<count;i++){
      const index=i%this.marks.length,site=this.marks[index],dt=age-index*.049;
      if(dt<0)continue;
      const a=i*2.39996323,u=(i*.618033+.21)%1,k=(i*.41421356+.72)%1;
      const r=fill?Math.max(0,2.2-3*dt):.32+(1+u*3.1)*dt;
      spot.set(site.x+Math.sin(a)*r,site.y+(fill?1.7:1.9)+(fill?-1.35:2.2+3.45*k)*dt-.5*gravity*dt*dt,site.z+Math.cos(a)*r)
        .applyMatrix4(this.offset);
      if(spot.y<chart.surface(spot.x,spot.z)-.02)continue;
      const size=(.018+.12*(1-k)**2)*Math.min(1,(2.65-age)*3);
      pebble.position.copy(spot);pebble.scale.set(.55*size,size,(.78+u)*size);
      pebble.rotation.set(a+dt*(6+k*2),3.1*u,dt*(3.4+u*5));pebble.updateMatrix();
      this.chips.setMatrixAt(live,pebble.matrix);
      this.chips.setColorAt(live++,tone.setHex(soil).multiplyScalar(.5+u*.88));
    }
    this.chips.count=live;this.chips.instanceMatrix.needsUpdate=true;
    if(this.chips.instanceColor)this.chips.instanceColor.needsUpdate=true;
    this.root.visible=!!live||t<1;
  }
}
