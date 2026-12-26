import * as T from 'three';
import {tangent,type Chart} from './planetGrid.ts';
import {planetDemRevision} from './planetDEM.ts';
import {surfacePoint} from './planetSurface.ts';
import {cutRevision} from './earthCuts.ts';
import {advanceGeo} from './planetGeodesy.ts';
import type {PlanetFrame} from './planetFrame.ts';
import type {FieldPatch} from './planetBiosphere.ts';
import type {Visibility} from './Visibility.ts';

const tau=2*Math.PI;
const profiles={
  forest:{green:0x397d39,height:.76,spread:.88,petals:0xa8a3ee},
  grass:{green:0x739c36,height:.87,spread:.73,petals:0xffe992},
  desert:{green:0xa29643,height:.44,spread:.9,petals:0xffb74b},
  wetland:{green:0x519452,height:1.28,spread:.66,petals:0xeca5c6},
  mountain:{green:0x688a47,height:.49,spread:.74,petals:0xb5caef},
  ice:{green:0x75908b,height:.16,spread:.57,petals:0xfaf9ee},
};
// A clump uses folded blades. Dark sheaths, a light keel and asymmetric
// tips give a readable silhouette with no alpha cards or texture fetch.
function clump(){
  const vertices:number[]=[],colors:number[]=[],index:number[]=[];
  for(let i=0;i<11;i++){
    const a=2.399963*i,c=Math.cos(a),s=Math.sin(a);
    const bend=.045+.027*i,height=.97-.041*i,width=.02+.017*(i%3);
    const v=vertices.length/3;
    const point=(r:number,side:number,y:number,light:number)=>{
      vertices.push(r*c-side*s,y,r*s+side*c);
      colors.push(light,light,.87*light);
    };
    point(.04,-width,-.04,.36);point(.04,width,-.04,.41);
    point(bend*.45,-width,height*.65,.75);point(bend*.38,0,height*.68,.95);
    point(bend*.45,width,height*.65,.82);point(bend,0,height,1);
    index.push(v,v+1,v+3,v,v+3,v+2,v+1,v+4,v+3,v+2,v+3,v+5,v+3,v+4,v+5);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(index);geo.computeVertexNormals();
  return geo;
}
function batch(name:string,geometry:T.BufferGeometry,capacity:number,blades=false){
  const material=new T.MeshLambertMaterial({vertexColors:blades,side:blades?T.DoubleSide:T.FrontSide});
  const m=new T.InstancedMesh(geometry,material,capacity);
  m.name='fauna-'+name;m.frustumCulled=false;m.count=0;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return m;
}
type Stem={x:number;y:number;z:number;seed:number};
const stems=14,limit=24,straw=new T.Color(0xc79a51);

/** Resident tufts stay geodetically fixed. Plant height and pigments follow
 * consumption, pollination and recovery. Culling only affects submitted draws. */
export class PlanetPasture{
  readonly root=new T.Group();
  private grass=batch('meadow',clump(),limit*stems,true);
  private tops=batch('flowers',new T.IcosahedronGeometry(1,0),limit*stems);
  private wings=batch('pollinators',new T.OctahedronGeometry(1),limit*6);
  private meshes=[this.grass,this.tops,this.wings];
  private base=new T.Matrix4();
  private item=new T.Matrix4();
  private pos=new T.Vector3();
  private scale=new T.Vector3();
  private rot=new T.Quaternion();
  private angles=new T.Euler();
  private color=new T.Color();
  private revision=-1;
  private roots=new Map<string,Stem[]>();
  constructor(){
    this.root.name='Sous-bois';
    this.root.add(...this.meshes);
  }

  private plant(p:FieldPatch){
    const id=p.lat+'/'+p.lon;
    let list=this.roots.get(id);
    if(list)return list;
    list=[];
    for(let i=0;i<stems;i++){
      const a=i*2.399963+p.seed*tau,r=.39*Math.sqrt(i);
      const q=advanceGeo(p,a,r),h=surfacePoint(q.lat,q.lon);
      if(h.wet||Math.abs(h.height-p.altitude)>1.2)continue;
      list.push({x:r*Math.sin(a),z:-r*Math.cos(a),y:h.height-p.altitude,seed:(i*.383+p.seed)%1});
    }
    if(this.roots.size>=64)this.roots.delete(this.roots.keys().next().value!);
    this.roots.set(id,list);
    return list;
  }
  private draw(mesh:T.InstancedMesh,x:number,y:number,z:number,w:number,h:number,d:number,yaw:number,tilt:number){
    const i=mesh.count++;
    this.pos.set(x,y,z);this.scale.set(w,h,d);
    this.rot.setFromEuler(this.angles.set(0,yaw,tilt,'YXZ'));
    this.item.compose(this.pos,this.rot,this.scale).premultiply(this.base);
    mesh.setMatrixAt(i,this.item);mesh.setColorAt(i,this.color);
  }

  update(frame:PlanetFrame,here:Chart,patches:FieldPatch[],visibility?:Visibility){
    const revision=planetDemRevision()+cutRevision();
    if(this.revision!==revision){this.revision=revision;this.roots.clear();}
    for(const m of this.meshes)m.count=0;
    let close=false;
    for(let i=0;i<Math.min(patches.length,limit);i++){
      const p=patches[i],site=tangent(p.lat,p.lon);
      this.base.multiplyMatrices(here.inverse,site.matrix).multiply(this.item.makeTranslation(0,p.altitude,0));
      const e=this.base.elements;
      if(visibility&&!visibility.sphereVisible(e[12],e[13]+.6,e[14],2.65))continue;
      const near=p.distance<22,medium=p.distance<41;
      if(near)close=true;
      if(p.remains){
        // A hide and exposed ribs at the verified contact point decompose
        // over eight simulation days. They are never a loot container.
        this.color.setHex(frame.thermal?0x345268:0x654431);
        this.draw(this.tops,0,.084,0,.49*p.remains,.14*p.remains,.23*p.remains,0,.07);
        this.color.setHex(frame.thermal?0x24495b:0xc2b290);
        if(medium)for(let k=0;k<5;k++)this.draw(this.tops,(k-2)*.103,.04+.15*p.remains,0,
          .024*p.remains,.045*p.remains,.19*p.remains,.13,.2);
        continue;
      }
      const profile=profiles[p.biome],roots=this.plant(p);
      const max=near?stems:medium?6:2;
      for(let j=0;j<Math.min(max,roots.length);j++){
        const {x,y,z,seed}=roots[j];
        const d=profile.spread*(.56+.45*seed)*(near?1:medium?1.26:1.65);
        const h=profile.height*(.5+.45*seed)*(.24+.76*p.cover);
        const sway=.09*Math.sin(frame.time*2.8+seed+x+z)+p.trampled*1.95;
        this.color.setHex(profile.green).lerp(straw,1-p.cover).multiplyScalar(.78+.36*seed);
        if(frame.thermal)this.color.setHex(0x244e65);
        this.draw(this.grass,x,y,z,d,h,d,seed*tau,sway);
        if(medium&&seed<p.bloom){
          this.color.setHex(frame.thermal?0x345779:profile.petals);
          this.draw(this.tops,x-h*sway,y+.95*h,z,.06,.045,.06,0,sway);
        }
      }
      if(near&&p.pollination>.15&&!frame.thermal){
        const insects=Math.ceil(p.pollination*3);
        for(let k=0;k<insects;k++){
          const a=frame.time*(1.9+k*.13)+p.seed*tau+k*2;
          const x=.53*Math.cos(a),y=.26+.55*p.cover+.23*Math.sin(a*2.1),z=.45*Math.sin(a);
          const flap=.37+.6*Math.sin(a*11);
          this.color.setHex(profile.petals);
          for(const side of [-1,1])this.draw(this.wings,x+side*.029,y,z,.043,.009,.02,0,side*flap);
        }
      }
    }
    this.root.visible=false;
    for(const m of this.meshes){
      m.visible=m.count>0;
      if(!m.visible)continue;
      this.root.visible=true;
      if(!close&&!frame.thermal&&m!==this.wings)visibility?.surface?.pasture?.push(m);
      for(const attr of [m.instanceMatrix,m.instanceColor!]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
  }
  dispose(){
    this.roots.clear();
    for(const mesh of this.meshes){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}
    this.root.removeFromParent();this.root.clear();
  }
}
