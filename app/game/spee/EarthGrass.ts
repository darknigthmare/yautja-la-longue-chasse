import * as T from 'three';
import {cellSize} from './grassBlades.ts';
import {paving} from './earthPaving.ts';
import {groundAt} from './streamedRegions.ts';
import {growthOf,parcelAt,type Growth} from './farmland.ts';
import {cityPaving,citySurveys} from './planetObstacles.ts';
import {cleared,type Yard} from './earthForest.ts';
import {bedAt,bed,type Bed} from './earthFloor.ts';
import {tuftGeometry,grassSeason,meadows,Tread} from './earthTufts.ts';
import {tuftMaterial} from './earthTuftMaterial.ts';
import type {Chart} from './planetGrid.ts';

type Corner={x:number;y:number;z:number;id:Bed;free:boolean;crop?:Growth|null};
type Patch={matrix:T.Matrix4;x:number;y:number;z:number;radius:number;thick:T.Vector4;habit:T.Vector3;tint:T.Color};
type Spot={i:number;j:number;r:number};
const capacity=1300,near=7.8,mid=15.3;
const key=(i:number,j:number)=>i+j*65536;
const spots=new Map<number,Spot[]>();
function around(n:number){
  const known=spots.get(n);
  if(known)return known;
  const cells:Spot[]=[];
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
    const r=(i+.5)**2+(j+.5)**2;
    if(r<=n*n)cells.push({i,j,r});
  }
  cells.sort((a,b)=>a.r-b.r);
  const list=cells.slice(0,capacity);
  spots.set(n,list);
  return list;
}
const frac=(s:number)=>s-Math.floor(s);


/** Radial grass streaming is independent of the camera. Only the
 * instance lists are culled. Keep planted cells across short steps. */
export class EarthGrass{
  readonly root=new T.Group();
  reach=0;
  day=2461120;
  yards:readonly Yard[]=[];
  readonly stats={cached:0,waiting:0,prepared:0,drawn:0,triangles:0};
  private readonly corners=new Map<number,Corner>();
  private readonly known=new Map<number,Patch|null>();
  private readonly patches:Patch[]=[];
  private chart?:Chart;
  private at='';
  private readonly tread=new Tread();
  private readonly look=tuftMaterial(this.tread);
  private readonly pools:T.InstancedMesh[];
  private pending:Spot[]=[];
  private cursor=0;
  private season=grassSeason(0,0);
  private surveys:ReturnType<typeof citySurveys>=[];
  private readonly eye=new T.Vector3();
  private readonly frustum=new T.Frustum();
  private readonly ball=new T.Sphere();
  private readonly test=new T.Matrix4();
  private readonly u=new T.Vector3();
  private readonly v=new T.Vector3();
  private readonly up=new T.Vector3();

  constructor(){
    this.root.name='Prairie';
    this.pools=([0,1,2] as const).map(lod=>{
      const g=tuftGeometry(lod);
      const floats=(n:number)=>new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
      g.setAttribute('thick',floats(4));
      g.setAttribute('habit',floats(3));
      const m=new T.InstancedMesh(g,this.look.material,capacity);
      m.name='Prairie · '+lod;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      m.instanceColor=floats(3);
      m.frustumCulled=false;m.count=0;m.receiveShadow=true;
      this.root.add(m);
      return m;
    });
  }

  private plan(chart:Chart,x:number,z:number){
    const changed=this.chart!==chart;
    if(changed||this.known.size>6800||this.corners.size>9000){
      this.known.clear();this.corners.clear();
    }
    if(changed)this.tread.clear();
    this.chart=chart;this.cursor=0;this.patches.length=0;this.pending=[];
    const n=Math.ceil((this.reach+3)/cellSize),i0=Math.round(x/cellSize),j0=Math.round(z/cellSize);
    const middle=chart.foot(x,z);
    this.surveys=citySurveys(middle.lat,middle.lon,this.reach+10);
    this.season=grassSeason(middle.lat,this.day);
    for(const offset of around(n)){
      const i=i0+offset.i,j=j0+offset.j,patch=this.known.get(key(i,j));
      if(patch)this.patches.push(patch);
      else if(patch===undefined)this.pending.push({i,j,r:offset.r});
    }
  }

  private corner(i:number,j:number){
    const k=key(i,j),known=this.corners.get(k);
    if(known)return known;
    const p=this.chart!.project(i*cellSize,j*cellSize);
    const land=p.wet?'':groundAt(p.lat,p.lon)?.kind??'';
    const urban=p.wet?1:paving(p.lat,p.lon,land);
    const parcel=!p.wet&&(!land||land==='field'||land==='vineyard')?parcelAt(p.lat,p.lon):undefined;
    const id=bedAt(p,land,urban,!!parcel);
    const crop=parcel&&growthOf(parcel,p.lat,this.day);
    const free=(!p.wet&&urban<.48&&p.shore>4&&!(p.harbour&&p.harbour>.45&&p.height<13&&p.shore<13)
      &&(!this.yards.length||!cleared(p,this.yards))&&!cityPaving(p.lat,p.lon,this.surveys));
    const c={x:p.x,y:p.y,z:p.z,id,crop,free};
    this.corners.set(k,c);
    return c;
  }

  private plant(i:number,j:number):Patch|null{
    const a=this.corner(i,j),crop=a.crop;
    if(!a.free)return null;
    const kind=crop?crop.form==='blade'&&crop.tall>.05?
      {tall:crop.tall*1.12,full:crop.cover,tint:crop.tint,straw:.03,flowers:0,wide:1.55}:undefined:meadows[a.id];
    if(!kind)return null;
    const b=this.corner(i+1,j),c=this.corner(i,j+1),d=this.corner(i+1,j+1);
    if(!b.free||!c.free||!d.free||b.id===bed.bare||c.id===bed.bare||d.id===bed.bare)return null;
    const {u,v,up}=this;
    u.set(b.x-a.x,b.y-a.y,b.z-a.z).normalize();
    v.set(c.x-a.x,c.y-a.y,c.z-a.z);
    up.crossVectors(v,u).normalize();v.crossVectors(u,up);
    const steep=T.MathUtils.smoothstep(up.y,.76,.92);
    if(steep<=0)return null;
    const s=frac(Math.sin(i*127.1+j*311.7)*43758.55),r=frac(Math.sin(j*213.1-i*173.7)*31232.76);
    const x=(a.x+d.x)/2,y=(a.y+b.y+c.y+d.y)/4,z=(a.z+d.z)/2;
    const tall=kind.tall*(.81+.38*s)*(crop?1:this.season.growth);
    const tint=new T.Color(kind.tint).multiplyScalar(.91+.14*r);
    const straw=crop?kind.straw:Math.min(.9,kind.straw+this.season.faded*.6);
    return {matrix:new T.Matrix4().makeBasis(u,up,v).setPosition(x,y-.014,z),x,y,z,
      radius:cellSize*Math.SQRT1_2+2.2*tall+.08,tint,
      thick:new T.Vector4(kind.full*steep+(crop?2:0),tall,s,r),
      habit:new T.Vector3(straw,kind.flowers*this.season.blossom,kind.wide)};
  }

  private prepare(all:boolean){
    this.stats.prepared=0;
    const until=performance.now()+1.1;
    while(this.cursor<this.pending.length){
      const {i,j,r}=this.pending[this.cursor];
      // The inner few metres are guaranteed. A cold outer ring is
      // split across frames even when every neighbouring cell is empty.
      if(!all&&r>8&&(this.stats.prepared>=112||
        (this.stats.prepared%8===0&&performance.now()>=until)))break;
      const patch=this.plant(i,j);
      this.known.set(key(i,j),patch);
      if(patch)this.patches.push(patch);
      this.cursor++;this.stats.prepared++;
    }
    this.stats.waiting=this.pending.length-this.cursor;
    this.stats.cached=this.known.size;
  }

  /** A change to the DEM, a survey, a field or a building invalidates roots. */
  uproot(){
    this.corners.clear();this.known.clear();this.at='';
    this.patches.length=0;this.pending.length=0;this.cursor=0;
  }

  update(chart:Chart,east:number,south:number,agl:number,time:number,thermal:boolean,onFoot:boolean,
    camera?:T.Camera,hull?:Pick<T.Vector3,'x'|'z'>|null){
    this.root.visible=false;
    const stats=this.stats;
    stats.drawn=stats.triangles=stats.prepared=0;
    if(this.reach<=0||agl>=72)return;
    const at=Math.round(east/cellSize)+':'+Math.round(south/cellSize)+':'+this.reach;
    if(this.chart!==chart||this.at!==at){this.at=at;this.plan(chart,east,south);}
    this.prepare(!camera);
    this.tread.step(east,south,time,onFoot);
    if(thermal||agl>=30)return;
    const {u}=this.look;
    u.reach.value=this.reach;u.breeze.value=time%4096;
    u.feet.value.set(east,0,south,onFoot?1:0);
    const eye=this.eye.set(east,0,south),{frustum,ball}=this;
    this.root.updateWorldMatrix(true,false);
    if(camera){
      frustum.setFromProjectionMatrix(this.test.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.root.matrixWorld));
      eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(this.test.copy(this.root.matrixWorld).invert());
    }
    for(const m of this.pools)m.count=0;
    for(const p of this.patches){
      const d=(p.x-eye.x)**2+(p.z-eye.z)**2;
      if(d>(this.reach+2.5)**2||camera&&!frustum.intersectsSphere(ball.set(ball.center.set(p.x,p.y,p.z),p.radius)))continue;
      if(hull&&onFoot&&(p.x-hull.x)**2+(p.z-hull.z)**2<16)continue;
      const m=this.pools[d<near*near?0:d<mid*mid?1:2],k=m.count++;
      m.setMatrixAt(k,p.matrix);m.setColorAt(k,p.tint);
      (m.geometry.getAttribute('thick') as T.BufferAttribute).setXYZW(k,p.thick.x,p.thick.y,p.thick.z,p.thick.w);
      (m.geometry.getAttribute('habit') as T.BufferAttribute).setXYZ(k,p.habit.x,p.habit.y,p.habit.z);
    }
    for(const m of this.pools){
      m.visible=m.count>0;
      if(!m.visible)continue;
      stats.drawn+=m.count;stats.triangles+=m.count*m.geometry.index!.count/3;
      for(const a of [m.instanceMatrix,m.instanceColor!,m.geometry.getAttribute('thick') as T.BufferAttribute,
        m.geometry.getAttribute('habit') as T.BufferAttribute]){
        a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true;
      }
    }
    this.root.visible=stats.drawn>0;
  }

  dispose(){
    this.uproot();
    for(const m of this.pools){m.dispose();m.geometry.dispose();}
    this.look.material.dispose();
  }
}
