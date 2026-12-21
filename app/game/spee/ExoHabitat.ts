import * as T from 'three';
import {Visibility} from './Visibility';
import {FrustumBatch} from './FrustumBatch';
import {palette,type ExoChart} from './ExoGround';
import {plantSite,spatialHash,surfacePoint,rangeTo,travel,wrap,type ExoPoint} from './exoTerrain';
import type {ExoSurface} from './exoSurface';
import type {StarNode} from './starCatalog';

const extent=166,cell=10,detail=[33,83,147];
type Plant={p:T.Vector3;size:number;seed:number};
type Grazer=ExoPoint&{home:ExoPoint;heading:number;seed:number;stride:number};

/** Project a thin shell of fixed Cartesian cells to the geoid. A cell
 * keeps its identity while crossing a pole, a chart border or longitude 180. */
export function habitatSites(centre:{x:number;y:number;z:number},radius:number,seed:number){
  const n=Math.ceil(extent/cell)+1;
  const i=Math.floor(centre.x/cell),j=Math.floor(centre.y/cell),k=Math.floor(centre.z/cell);
  const sites=[];
  for(let x=i-n;x<=i+n;x++)for(let y=j-n;y<=j+n;y++)for(let z=k-n;z<=k+n;z++){
    const a=cell*(x+.1+.8*spatialHash(x,y,z,seed+21));
    const b=cell*(y+.1+.8*spatialHash(x,y,z,seed+22));
    const c=cell*(z+.1+.8*spatialHash(x,y,z,seed+23));
    if((a-centre.x)**2+(b-centre.y)**2+(c-centre.z)**2>extent**2||
       Math.abs(Math.sqrt(a*a+b*b+c*c)-radius)>cell/2)continue;
    sites.push({position:plantSite(a,b,c,radius),seed:spatialHash(x,y,z,seed+24)});
  }
  return sites;
}

/** All residents advance, including those behind the camera. A drill
 * startles the herd over a wider radius than footsteps or a low pass. */
export function graze(g:Grazer,e:ExoSurface,radius:number,time:number,dt:number){
  const visitor=rangeTo(g,e,radius),home=rangeTo(g,g.home,radius);
  const alarm=e.altitude<38&&visitor.distance<(e.alert>0?52:e.onFoot?14:23);
  const heading=alarm?visitor.bearing+Math.PI:home.distance>19?home.bearing:
    Math.sin(time*.17+g.seed*249)*1.6+g.seed*121;
  const rate=alarm?6.1:home.distance>19?1.8:.35+.28*Math.sin(time*.7+g.seed*192);
  g.heading=wrap(g.heading+wrap(heading-g.heading)*(1-Math.exp(-dt*(alarm?9:2))));
  const q=travel(g,g.heading,rate*dt,radius);
  g.lat=q.lat;g.lon=q.lon;g.heading=wrap(g.heading+q.turn);
  g.stride=(g.stride+rate*dt*3.4)%(2*Math.PI);
  return alarm;
}

function pool(geometry:T.BufferGeometry,capacity:number,glow=false){
  const draw=new T.InstancedMesh(geometry,glow?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),capacity);
  draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
  draw.frustumCulled=false;
  draw.count=0;
  return draw;
}
export class ExoHabitat{
  readonly root=new T.Group();
  private readonly stone=pool(new T.IcosahedronGeometry(1,0),2600);
  private readonly stem=pool(new T.CylinderGeometry(.56,1,1,6),1800);
  private readonly blade=pool(new T.OctahedronGeometry(1),3100);
  private readonly skin=pool(new T.IcosahedronGeometry(1,1),700);
  private readonly glow=pool(new T.OctahedronGeometry(1),1400,true);
  private readonly shadow=pool(new T.CircleGeometry(1,10).rotateX(-Math.PI/2),1500,true);
  private readonly pools=[this.stone,this.stem,this.blade,this.skin,this.glow,this.shadow];
  private readonly object=new T.Object3D();
  private readonly tint=new T.Color();
  private readonly identity=new T.Matrix4();
  private readonly batch=new FrustumBatch();
  private readonly visibility=new Visibility();
  private readonly bounds=new Float32Array(4*1600);
  private chart?:ExoChart;
  private plants:Plant[]=[];
  private herd=new Map<number,Grazer>();
  private revision=0;
  private time=0;

  constructor(){
    this.root.add(...this.pools);
    const m=this.shadow.material;
    m.transparent=true;m.opacity=.28;m.depthWrite=false;
  }
  private plant(seed:number,p:T.Vector3,size:number){
    const i=this.plants.length;
    this.plants.push({seed,p,size});
    this.bounds.set([p.x,p.y+size*.5,p.z,size*1.6],i*4);
  }
  private load(chart:ExoChart,body:StarNode){
    this.chart=chart;this.revision++;
    const {centre,terrain}=chart;
    const previous=this.herd;
    this.herd=new Map();this.plants=[];
    const lush=['jungle','fungal','swamp'].includes(body.biome);
    for(const {position,seed} of habitatSites(centre,terrain.radius,terrain.seed)){
      const {x,y,z}=position;
      if(seed<.038){
        const home=surfacePoint(position);
        this.herd.set(seed,previous.get(seed)??{...home,home,heading:seed*230,seed,stride:0});
      }else if(!terrain.cut(x,y,z)&&this.plants.length<1600){
        const p=chart.project(position,terrain.base(x,y,z));
        const size=.7+(seed*119%1)**2*(lush?7:3.7);
        this.plant(seed,p,size);
      }
    }
  }

  private part(mesh:T.InstancedMesh,color:number,x:number,y:number,z:number,
    sx:number,sy:number,sz:number,yaw=0,tilt=0,roll=0){
    if(mesh.count>=mesh.instanceMatrix.count)return;
    const o=this.object;
    o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(tilt,yaw,roll,'YXZ');
    o.updateMatrix();
    mesh.setMatrixAt(mesh.count,o.matrix);
    mesh.setColorAt(mesh.count++,this.tint.setHex(color));
  }
  private flora(plant:Plant,lod:number,tints:number[],fungus:boolean){
    const {seed,p:{x,y,z},size:h}=plant,phase=seed*97;
    const leaves=seed>.6?tints[3]:tints[4];
    if(seed<.26){
      this.part(this.stone,tints[0],x,y,z,h*.42,h*.34,h*.68,phase,.13);
      if(!lod)this.part(this.stone,tints[1],x+.6*h,y,z-.3*h,h*.25,h*.2,h*.2,phase,.4);
      return;
    }
    const crown=y+h*.79;
    this.part(this.stem,0x523d3a,x,y+.29*h,z,h*.094,h*.96,h*.094,phase);
    this.part(this.stone,leaves,x,crown,z,.42*h,(fungus?.17:.32)*h,.49*h,phase);
    if(!lod)this.part(this.shadow,0x08131d,x,y+.054,z,h*.65,1,h*.5,phase);
    if(lod>=2)return;
    const count=lod?3:7;
    for(let i=0;i<count;i++){
      const a=i*2.4+phase;
      const dx=Math.cos(a)*h,dz=Math.sin(a)*h;
      const k=.48+i*.043;
      this.part(this.blade,tints[3],x+.21*dx,y+h*k,z+.21*dz,h*.39,h*.058,h*.127,-a,0,i%2?.28:-.24);
      if(!lod&&i%2===0)this.part(this.glow,tints[4],x+.36*dx,y+h*(k+.12),z+.36*dz,h*.046,h*.084,h*.04,-a);
    }
    if(!lod)this.part(this.blade,tints[4],x,y+h*1.01,z,h*.112,h*.22,h*.11,phase);
  }
  private animal(g:Grazer,chart:ExoChart,alarm:boolean,tints:number[]){
    const p=chart.position(g);
    if(!this.visibility.sphereVisible(p.x,p.y+1,p.z,3.8))return;
    const lod=this.visibility.lod(g,this.visibility.camera.position.distanceTo(p),detail);
    if(lod>=3)return;
    const a=chart.yaw(g,g.heading),dx=Math.sin(a),dz=-Math.cos(a);
    const scale=.8+(g.seed*527%1)*.52;
    const x=p.x,y=p.y,z=p.z,hip=y+(1.08+Math.sin(g.stride*2)*.046)*scale;
    const coat=g.seed<.018?0xa6603b:0x58526a;
    const crest=alarm?0xff9f37:tints[4];
    this.part(this.skin,coat,x,hip,z,.42*scale,.45*scale,1.04*scale,-a);
    this.part(this.skin,0x352e40,x+dx*scale,hip+(alarm?.72:.42)*scale,z+dz*scale,.28*scale,.27*scale,.48*scale,-a);
    if(lod===2)return;
    this.part(this.shadow,0x08131d,x,y+.08,z,.71*scale,1,1.3*scale,-a);
    this.part(this.skin,coat,x+dx*.74*scale,hip+.2*scale,z+dz*.74*scale,.23,.61*scale,.27,-a,-.62);
    this.part(this.blade,coat,x-dx*1.25*scale,hip,z-dz*1.25*scale,.11,.14,.82*scale,-a+.18*Math.cos(g.stride),.17);
    for(let i=0;i<3;i++){
      const m=(i-1)*.59*scale;
      this.part(this.blade,crest,x+m*dx,hip+.43*scale,z+m*dz,.124,.34*scale,.14,-a,.52);
      for(const side of [-1,1]){
        const v=side*.29*scale;
        this.part(this.stem,coat,x+dx*m+dz*v,y+.55*scale,z+dz*m-dx*v,.094,1.16*scale,.094,
          -a,Math.sin(g.stride+i*Math.PI)*side*.37,side*.13);
      }
    }
    if(!lod)this.part(this.glow,crest,x+dx*1.2*scale,hip+(alarm?.78:.48)*scale,z+dz*1.2*scale,.31*scale,.05,.11,-a);
  }

  update(e:ExoSurface,body:StarNode,chart:ExoChart,camera:T.PerspectiveCamera,ship:T.Vector3,time:number){
    const dt=Math.max(0,Math.min(.1,time-this.time));this.time=time;
    this.root.visible=e.altitude<180;
    if(!this.root.visible)return;
    if(this.chart!==chart)this.load(chart,body);
    for(const m of this.pools)m.count=0;
    this.visibility.begin(camera);
    const mask=this.batch.mask(camera,this.identity,this.bounds,this.plants.length,this.revision);
    const tints=palette(body);
    for(let i=0;i<this.plants.length;i++){
      if(!mask[i])continue;
      const plant=this.plants[i],p=plant.p;
      if(p.distanceToSquared(ship)<95||p.distanceToSquared(camera.position)<5)continue;
      const lod=this.visibility.lod(plant,p.distanceTo(camera.position),detail);
      if(lod<3)this.flora(plant,lod,tints,body.biome==='fungal');
    }
    for(const animal of this.herd.values()){
      const alarm=graze(animal,e,body.radius,time,dt);
      this.animal(animal,chart,alarm,tints);
    }
    this.visibility.finish();
    for(const m of this.pools){
      if(!m.count)continue;
      m.instanceMatrix.clearUpdateRanges();
      m.instanceMatrix.addUpdateRange(0,m.count*16);
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor){
        m.instanceColor.clearUpdateRanges();
        m.instanceColor.addUpdateRange(0,m.count*3);
        m.instanceColor.needsUpdate=true;
      }
    }
  }
  dispose(){this.batch.dispose();}
}
