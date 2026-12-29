import {adultScale} from './beastMetres';
import {bestHolds,holdsOf,holdTuning,perchesOf,type Hold,type Perch,type Support} from './exoAnchors';
import {canopyTuning,type Limb} from './exoCanopy';
import {RopeRig} from './ExoRopeView';
import {lineageBody} from './exoBodies';
import {landmarkShape} from './ExoLandmarkView';
import * as T from 'three';
import {onEstate,oldPoint,nearRoads} from './regionalLand';
import {pavedAt} from './regionalRelief';
import {OPEN_WORLD_V231 as atlas} from '../systems/homeworldTerrainV231';
import {contactDisc} from './contactShade.ts';
import {drawHerd} from './ExoEventView';
import type {EventScene} from './exoEventSession';
import {Visibility} from './Visibility';
import type {VisibilityPass} from './VisibilityPass';
import type {Quality} from './fieldCamera';
import {FrustumBatch} from './FrustumBatch';
import {palette,type ExoChart} from './ExoGround';
import {habitatSites,plotIndex,regionKey,regionOf} from './habitatCells';
import {MATURITY,SENSE_RANGE,localHabitats,residentPose,type Biosphere,type Habitat,type Plot,type Resident} from './biosphere';
import {add,mul} from './starCatalog';
import {clearingKey,plantSite,rangeTo,spatialHash,surfaceFrame,surfacePoint,wrap,type ExoClearing} from './exoTerrain';
import {analyseExoAnimal,exoNiche,exoSpecies,sameExoWorld,type ExoSpecies,type ExoWorld,type Niche} from './exoBestiary';
import {exoResidentId} from './exoTrophies';
import {boulderGeometry,floraMaterial,frondGeometry,type FloraUniforms} from './exoFlora';
import {beastBuild} from './exoBeasts';
import {bodyPose,monsterTuning,planOf} from './exoMonsters';
import {MonsterFx,stance} from './ExoMonsterFx';
import {TitanView} from './ExoTitanView';
import {MountView} from './ExoMountView';
import {FieldBody} from './BayBodies';
import {HoundView} from './ExoHoundView';
import {ReserveView} from './ExoReserveView';
import {LandmarkView} from './ExoLandmarkView';
import {feet} from './exoLandmarks';
import {identityOf} from './exoIdentity';
import {LivingPools,WildLife,dress,type LivePose} from './ExoLife';
import {ecologyOf,plantAt,type Ecology,type Plant as Growth} from './exoLineages';
import {hamletsNear,naturalistTuning} from './exoNaturalist';
import type {WildScene} from './exoWildSession';
import type {CityView} from './ExoCityView';
import {cityLocal} from './exoCityPlan';
import tuning from './data/exoHuntTuning.json';
import vision from './data/exoVisionTuning.json';
import {heatContrast,livingTone,printLeft,readsBodies} from './exoVision';
import type {ExoHuntSession} from './exoHuntSession';
import {techTuning} from './exoTech';
import type {ExoSurface} from './exoSurface';
import type {StarNode} from './starCatalog';
import type {Vec3} from './solar';
export {habitatSites} from './habitatCells';
export {graze} from './biosphere';

const detail=[33,83,SENSE_RANGE],leanDetail=[15,46,SENSE_RANGE];
type Plant={p:T.Vector3;size:number;seed:number;region:string;plot:number;tufts:T.Vector3[];kind?:Growth};

/** What the hunt changes in the drawing of the wildlife. */
export type HuntedWildlife={session:ExoHuntSession;world:ExoWorld;dt:number;fall:number;wet:number};

function pool(geometry:T.BufferGeometry,capacity:number,glow=false,material:T.MeshBasicMaterial|T.MeshLambertMaterial=glow?new T.MeshBasicMaterial():new T.MeshLambertMaterial()){
  const draw=new T.InstancedMesh(geometry,material,capacity);
  draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
  draw.frustumCulled=false;
  draw.count=0;
  return draw;
}
export class ExoHabitat{
  readonly root=new T.Group();
  private readonly stone=pool(new T.IcosahedronGeometry(1,0),2600);
  private readonly glow=pool(new T.OctahedronGeometry(1),1400,true);
  private readonly shadow=pool(contactDisc(),1500,true,new T.MeshBasicMaterial({vertexColors:true}));
  /** Drawn on the ground: pulled towards the eye so that a slope never cuts a print. */
  private readonly marks=pool(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),2000,true,
    new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-60}));
  private readonly boulder:T.InstancedMesh;
  private readonly frond:T.InstancedMesh;
  /** One batch per species: every plant and animal of this world. */
  private readonly living:LivingPools;
  private readonly companion=new FieldBody();
  private readonly wilds:WildLife;
  readonly titans:TitanView;
  readonly mounts=new MountView();
  readonly hounds=new HoundView();
  readonly fx=new MonsterFx();
  /** Bodies hung by the hunter, each at the end of its own rope. */
  readonly ropes=new RopeRig();
  readonly landmarks:LandmarkView;
  readonly reserve:ReserveView;
  private ecology?:Ecology;
  private native='';
  private readonly pools:T.InstancedMesh[];
  /** Feet of every drawn or recently drawn resident, in chart metres. */
  readonly places=new Map<string,T.Vector3>();
  /** Where the wire holds the hind legs of a hoisted body. */
  readonly hoist=new T.Vector3();
  private hunted?:HuntedWildlife;
  private known=new Map<Niche,ExoSpecies>();
  private viewer?:ExoSurface;
  private readonly object=new T.Object3D();
  private readonly tint=new T.Color();
  private readonly other=new T.Color();
  private readonly cards=new Map<string,ExoSpecies|undefined>();
  private readonly identity=new T.Matrix4();
  private readonly shift=new T.Matrix4();
  private readonly batch=new FrustumBatch();
  private readonly visibility=new Visibility();
  private pass?:VisibilityPass;
  private streamed=-1;
  beginSight(pass:VisibilityPass,camera:T.PerspectiveCamera,dt:number,tier:Quality,chart?:ExoChart){
    this.visibility.adapt(dt,tier);this.lean=tier==='eco';
    // Switching charts changes the origin. A coarse model gaining its final
    // windows also invalidates the depth queries of the previous view.
    if(this.chart!==chart||this.streamed!==this.living.stream.stats.built){
      pass.invalidate();this.streamed=this.living.stream.stats.built;
    }
    this.pass=chart?.terrain.country?pass:undefined;
    camera.updateWorldMatrix(true,false);
    pass.begin(camera,!!this.pass,this.visibility.detailScale,dt);
  }
  private readonly bounds=new Float32Array(4*1600);
  private chart?:ExoChart;
  private plants:Plant[]=[];
  private revision=0;

  constructor(flora:FloraUniforms={}){
    const leaf=floraMaterial('leaf',flora),solid=floraMaterial('solid',flora);
    this.boulder=pool(boulderGeometry(),700,false,solid);
    this.frond=pool(frondGeometry(),2600,false,leaf);
    this.living=new LivingPools(flora);this.wilds=new WildLife(this.living);this.titans=new TitanView(this.living);this.landmarks=new LandmarkView(this.living);this.reserve=new ReserveView(this.living);
    this.pools=[this.stone,this.glow,this.shadow,this.marks,this.boulder,this.frond];
    this.root.add(this.companion.root,...this.pools,this.living.root,this.wilds.root,this.titans.root,this.mounts.root,this.hounds.root,this.fx.root,this.ropes.root);
    const m=this.shadow.material;
    m.transparent=true;m.opacity=.55;m.depthWrite=false;
  }
  private plant(seed:number,p:T.Vector3,size:number,pos:Vec3,chart:ExoChart,kind?:Growth){
    const i=this.plants.length;
    const tufts:T.Vector3[]=[];
    // The small growth is attached to the same geocentric parent cell.
    // Ground probing is done on chart changes, never during the draw loop.
    if(p.x*p.x+p.z*p.z<76*76){
      const terrain=chart.terrain;
      for(let j=0;j<5;j++){
        const angle=seed*468+j*2.4,r=1.1+j*.68;
        const {x,y,z}=plantSite(pos.x+r*Math.sin(angle),pos.y+r*Math.cos(angle),
          pos.z+r*Math.sin(1.7*angle),terrain.radius);
        if(!terrain.cut(x,y,z)&&!terrain.opening(x,y,z))tufts.push(chart.project({x,y,z},terrain.base(x,y,z)));
      }
    }
    this.plants.push({seed,p,size,region:regionKey(regionOf(pos)),plot:plotIndex(pos),tufts,kind});
    this.bounds.set([p.x,p.y+size*.5,p.z,Math.max(size*1.6,tufts.length?7:0)],i*4);
  }
  /** Nothing grows through the paved ground of a ruin. */
  clearings:readonly ExoClearing[]=[];
  /** The city in sight draws its people with the living things of its world. */
  cities?:CityView;
  private cleared='';
  /** The scene casts real shadows: keep close growth behind the eye, drop the painted discs. */
  cast=false;
  /** Economy: detailed plants stay close to the eye. */
  lean=false;
  /** What grows and lives here. Another world empties the batches of the last one. */
  private settle(world:ExoWorld,body:StarNode){
    const key=world.system+'/'+world.body;
    if(this.native!==key){this.native=key;this.living.clear();this.ecology=ecologyOf(world,body.biome);}
    return this.ecology!;
  }
  private load(chart:ExoChart,body:StarNode,world:ExoWorld){
    this.chart=chart;this.revision++;
    const {centre,terrain}=chart;
    const bare=this.clearings.filter(p=>(p.clear??16)<200).map(p=>({...chart.position(p),r:(p.clear??16)+1}));
    const life=this.settle(world,body);
    this.plants=[];
    const own=identityOf(body),{density,size:lofty}=own.plants,lush=['jungle','fungal','swamp'].includes(body.biome)||density>.8;
    // Paths and doorsteps stay open around the hearth of a hamlet.
    for(const {site} of hamletsNear(world,surfacePoint(centre),280,terrain))bare.push({...chart.position(site),r:naturalistTuning.peoples.clearM});
    // Nor inside the foot of an arch or of a giant tree.
    for(const l of this.landmarks.near(world,{...surfacePoint(centre)} as ExoSurface,chart))
      bare.push({...chart.position(l),r:Math.max(...feet(l.kind,l.form).map(([x,z,r])=>Math.hypot(x,z)+r))*l.size+.6});
    for(const {position,seed} of habitatSites(centre,terrain.radius,terrain.seed)){
      const {x,y,z}=position;
      if(seed>=.038&&(seed<.2||seed*53.7%1<density)&&Math.abs(terrain.stream(x,y,z))>1.3&&!terrain.cut(x,y,z)&&!terrain.opening?.(x,y,z)&&this.plants.length<1600){
        // In a city, only the gardens are planted.
        if(terrain.fields?.at(x,y,z,4))continue;
        const town=terrain.cities.at(x,y,z);
        if(town){const q=cityLocal(town,position);if(Math.hypot(q.x,q.z)<town.radius+3&&!town.lots.some(l=>l.kind==='jardin'&&Math.max(Math.abs(q.x-l.x),Math.abs(q.z-l.z))<14))continue;}
        // The works and the trodden ground of a reserve stay clear.
        if(terrain.country){
          const k=terrain.country,q=k.local(x,y,z);
          if(k.world.settled&&q.far<k.edge&&(q.far<k.reach||onEstate(q.x,q.z,3)||pavedAt(q.x,q.z)>.025))continue;
          if(k.world.settled&&q.far<k.edge&&q.far>=k.reach){
            const u=oldPoint(q.x,q.z);
            if(u.x>=0&&u.x<atlas.width&&u.y>=0&&u.y<atlas.height||nearRoads(q.x,q.z).length)continue;
          }
          if(q.far<k.reach&&(k.calm(q.x,q.z)>.45||k.roof(q.x,q.z)>0||k.near(q.x,q.z,2.4)))continue;
        }
        const p=chart.project(position,terrain.base(x,y,z));
        if(bare.some(c=>(c.x-p.x)**2+(c.z-p.z)**2<c.r**2))continue;
        const patch=Math.floor(spatialHash(Math.floor(x/26),Math.floor(y/26),Math.floor(z/26),7141)*1e6);
        const rooted=seed<.2?undefined:plantAt(life,seed,patch,terrain.province(x,y,z)),grown=seed*119%1;
        // Bare walls: only what is small clings to a cliff.
        const lean=rooted&&Math.max(Math.abs(terrain.base(x+1.2,y,z)-terrain.base(x-1.2,y,z)),Math.abs(terrain.base(x,y+1.2,z)-terrain.base(x,y-1.2,z)),Math.abs(terrain.base(x,y,z+1.2)-terrain.base(x,y,z-1.2)))/2.4;
        const kind=rooted;
        if(lean!==undefined&&lean>.95&&rooted!.storey)continue;
        const [low,high]=kind?[[.45,1.25],[1.5,3.9],lush?[5.6,13.5]:[3.6,8]][kind.storey]:[.7,lush?4.6:3.4];
        this.plant(seed,p,(low+(high-low)*grown**1.6)*(kind?kind.size*lofty:1),position,chart,kind);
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
  private readonly grips=new Map<string,Hold[]>();
  private supported?:{chart:ExoChart;x:number;z:number;revision:number;list:Support[]};
  private grip(key:string,size:number,body:()=>T.BufferGeometry){
    const step=Math.max(1,Math.round(size)),id=key+'/'+step;let list=this.grips.get(id);
    if(!list){const g=body();list=holdsOf(g,holdTuning.clearM/step);g.dispose();this.grips.set(id,list);}
    return list;
  }
  /** Everything around that can hold a rope, nearest first: limbs of tall trees, arches and ribs, as they are drawn. */
  supports(world:ExoWorld,e:ExoSurface):readonly Support[]{
    const {chart}=this;if(!chart)return [];
    const eye=chart.position(e),old=this.supported;
    if(old&&old.chart===chart&&old.revision===this.revision&&Math.hypot(old.x-eye.x,old.z-eye.z)<4)return old.list;
    const list:Support[]=[],o=new T.Object3D(),v=new T.Vector3(),{radius}=chart.terrain,{axes}=chart;
    const spot=(x:number,z:number)=>surfacePoint(add(add(mul(axes.up,Math.sqrt(radius*radius-x*x-z*z)),axes.east,x),axes.north,-z));
    const take=(holds:readonly Hold[],wide:number,tall:number,name:string,trunk:boolean)=>{
      for(const h of bestHolds(holds,wide,tall)){
        v.set(h.x,h.y,h.z).applyMatrix4(o.matrix);const ground=chart.surface(v.x,v.z),high=v.y-ground;
        if(high<holdTuning.lowM||high>holdTuning.highM)continue;
        const at=spot(v.x,v.z),away=Math.hypot(v.x-o.position.x,v.z-o.position.z)||1,out=.045*wide/away;
        list.push({...at,high,name,thick:h.r*tall,spike:h.r*tall>holdTuning.loopM,top:[v.x,v.y,v.z],
          ...(trunk&&{tie:[o.position.x+(v.x-o.position.x)*out-v.x,1.15+chart.surface(o.position.x,o.position.z)-ground,o.position.z+(v.z-o.position.z)*out-v.z] as [number,number,number]})});
      }
    };
    for(const plant of this.plants){
      const {kind,p}=plant;if(kind?.storey!==2||Math.hypot(p.x-eye.x,p.z-eye.z)>holdTuning.seekM)continue;
      const {h,me}=this.grown(plant,1);
      // Placed exactly as it is drawn.
      this.rooted(o,plant,h,me);
      take(this.grip(kind.id,h,()=>lineageBody(kind,1)),h*me.girth,h,'Branche',true);
    }
    for(const l of this.landmarks.near(world,e,chart)){
      const p=chart.position(l);p.y+=l.floor-chart.terrain.sample(l);if(Math.hypot(p.x-eye.x,p.z-eye.z)>holdTuning.seekM+l.size)continue;
      o.position.copy(p);o.rotation.set(0,-chart.yaw(l,l.heading),0);o.scale.setScalar(l.size);o.updateMatrix();
      take(this.grip(l.kind+l.form,l.size,()=>landmarkShape(l.kind,l.form)),l.size,l.size,l.kind==='ossements'?'Côte géante':l.kind==='tronc'?'Grand tronc':'Voûte de roche',false);
    }
    const far=(s:Support)=>Math.hypot(s.top[0]-eye.x,s.top[2]-eye.z);list.sort((a,b)=>far(a)-far(b));
    this.supported={chart,x:eye.x,z:eye.z,revision:this.revision,list};return list;
  }
  private readonly tops=new Map<string,Perch[]>();
  private crowns?:{chart:ExoChart;x:number;z:number;revision:number;list:Limb[]};
  /** Limbs and caps that carry feet, of the tall trees around, exactly as they are drawn. */
  limbs(e:ExoSurface):readonly Limb[]{
    const {chart}=this;if(!chart)return [];
    const eye=chart.position(e),old=this.crowns;
    if(old&&old.chart===chart&&old.revision===this.revision&&Math.hypot(old.x-eye.x,old.z-eye.z)<6)return old.list;
    const list:Limb[]=[],o=new T.Object3D(),v=new T.Vector3(),{terrain,axes}=chart,{radius}=terrain,[low,high]=canopyTuning.highM;let reads=1,missed=false;
    const spot=(x:number,z:number)=>surfacePoint(add(add(mul(axes.up,Math.sqrt(radius*radius-x*x-z*z)),axes.east,x),axes.north,-z));
    for(const plant of this.plants){
      const {kind,p}=plant;if(kind?.storey!==2||Math.hypot(p.x-eye.x,p.z-eye.z)>holdTuning.seekM)continue;
      const {h,me}=this.grown(plant,1),step=Math.max(1,Math.round(h)),id=kind.id+'/'+step;let tops=this.tops.get(id);
      if(!tops){
        // One new shape a frame, so that no frame stalls.
        if(reads--<=0){missed=true;continue;}
        const g=lineageBody(kind,1);tops=perchesOf(g,1/step,low/step,high/step);g.dispose();this.tops.set(id,tops);
      }
      this.rooted(o,plant,h,me);
      for(const t of tops){
        v.set(t.x,t.y,t.z).applyMatrix4(o.matrix);const at=spot(v.x,v.z),up=v.y-chart.surface(v.x,v.z);if(up<low||up>high)continue;
        const dx=v.x-p.x,dz=v.z-p.z,away=Math.hypot(dx,dz)||1,out=Math.min(away,.045*h*me.girth+.3);
        list.push({...at,y:terrain.footing(at)+up,root:spot(p.x+dx/away*out,p.z+dz/away*out),stem:spot(p.x,p.z),bark:.045*h*me.girth+.34,rim:t.rim*h*me.girth});
      }
    }
    this.crowns=missed?undefined:{chart,x:eye.x,z:eye.z,revision:this.revision,list};return list;
  }
  /** Size and stance of a plant. The wood of a tall tree does not shrink with one bad season: ropes hang from it. */
  private grown(plant:Plant,vigor:number){
    const {kind,seed}=plant;return {h:plant.size*(kind!.storey===2?.925:.5+.5*vigor),...dress(kind!,seed)};
  }
  private rooted(o:T.Object3D,{p,seed}:Plant,h:number,me:ReturnType<typeof dress>['me']){
    o.position.set(p.x,p.y-.03*h,p.z);o.rotation.set(.05*me.tint,seed*97,.04*me.phase/3.14,'YXZ');o.scale.set(h*me.girth,h,h*me.girth);o.updateMatrix();
  }
  private flora(plant:Plant,lod:number,tints:number[],plot:Plot|null|undefined,time:number){
    const {seed,p:{x,y,z}}=plant,phase=seed*97;
    const scar=plot?.scar??0;
    const cover=plot?.cover;
    const vigor=plot?plot.food*(1-.64*plot.stress)*(1-.34*scar)*(cover===undefined?1:.6+.4*cover):.85;
    if(lod===0)for(let j=0;j<plant.tufts.length;j++){
      const origin=plant.tufts[j],angle=phase+j*2.4;
      const size=(.26+.5*((seed*57+j*.61)%1))*vigor;
      if(size<.09)continue;
      for(let k=0;k<4;k++){
        const a=angle+k*2.4;
        this.part(this.frond,cover!==undefined&&cover>.78&&k===3?0xb7e7c2:scar>.44&&k===3?0xe8c777:k===3&&j%2?tints[4]:tints[3],origin.x+.17*Math.sin(a),origin.y+.37*size,
          origin.z+.17*Math.cos(a),.12*size,.68*size,.18*size,a,.32+.1*k+.13*Math.cos(time*2+phase));
      }
    }
    let h=plant.size;
    const {kind}=plant;
    if(!kind){
      this.part(lod<2?this.boulder:this.stone,tints[0],x,y,z,h*.42,h*.34,h*.68,phase,.13);
      if(!lod)this.part(this.boulder,tints[1],x+.6*h,y,z-.3*h,h*.25,h*.2,h*.2,phase,.4);
      return;
    }
    const {me,tint,h:tall}=this.grown(plant,vigor),o=this.object;h=tall;
    // A starved patch yellows before it thins out.
    if(vigor<.5)tint.lerp(this.other.setRGB(1.15,.86,.5),.8*(1-vigor*2));
    if(cover!==undefined)tint.lerp(this.other.setRGB(.68,1.13,.89),cover*.47);
    if(scar)tint.lerp(this.other.setRGB(.84,1.08,.46),scar*.6);
    this.rooted(o,plant,h,me);
    this.living.add(kind,lod,o.matrix,tint,{seed,warn:.35},me.mark,h);
    if(!lod)this.part(this.shadow,0x08131d,x,y+.054,z,h*.4,1,h*.36,phase);
  }
  /** Bodies stay where they fell. A taken skull leaves the carcass headless. */
  private fallen(chart:ExoChart,camera:T.Vector3,time:number){
    const {rites}=this.hunted!.session;
    if(rites)rites.around=rites.seeking(this.hunted!.session.hunt,this.viewer!)?this.supports(this.hunted!.world,this.viewer!):[];
    this.ropes.begin(chart,this.hunted!.dt,this.gravity,this.breeze,this.viewer!);
    this.bodies(chart,camera,time);
    this.ropes.finish(rites?.around??[],!!rites?.wantsRope&&!rites.gesture(),time);
  }
  /** Of this world, and the air that moves what hangs: metres per second along the chart. */
  /** The body under the hands: from its middle to its head, and how thick it lies. */
  readonly laid={id:'',head:new T.Vector3(),wide:0};
  gravity=9.8;breeze:readonly [number,number]=[0,0];
  private bodies(chart:ExoChart,camera:T.Vector3,time:number){
    const {session,world}=this.hunted!,{save}=session.hunt,{radius}=chart.terrain;
    for(const t of save.takes){
      const borne=session.rites?.carried===t.id,spot=borne?this.viewer!:session.rites?.placeOf(t)??t;
      if(!sameExoWorld(t,world)||rangeTo(this.viewer!,spot,radius).distance>170)continue;
      const age=save.tick-t.tick,taken=t.takenJd!==null,rites=session.rites?.doneOn(t.id)??[],hung=rites.includes('hang'),flayed=rites.includes('flay');
      if(rites.includes('erase'))continue;
      if(taken&&age>tuning.clock.hz*600)continue;
      const gone=session.hunt.tech.melted.find(m=>m.lat===t.lat&&m.lon===t.lon),left=gone?1-(save.tick-gone.tick)/techTuning.solvent.meltTicks:1;
      if(left<=0)continue;
      const p=chart.position(spot);
      if(p.distanceTo(camera)>130)continue;
      // Struck in the air, it drops from there; struck under the earth, it is thrown out of it.
      p.y+=(this.highs.get(t.id)??0)*Math.max(0,1-(age/16)**2);
      const {x,y,z}=p;
      const drop=Math.min(1,age/16),l=this.ecology!.beasts[t.niche],b=beastBuild(l),big=(t.niche==='alpha'?1.24:1)*l.size*1.06*(.25+.75*left);
      const a=t.tick*.7%6.28,side=t.tick%2?1:-1,fell=drop*drop*(3-2*drop),work=session.rites?.gesture(t.id),hoist=!borne&&(hung||work?.rite==='hang')?this.ropes.hold(t.id,spot,session.rites!,{chart,half:b.long*big,girth:b.wide*.6*big,lies:p,yaw:-a}):undefined;
      if(work){this.laid.id=t.id;this.laid.head.set(Math.sin(a),0,-Math.cos(a)).multiplyScalar(b.long*big);this.laid.wide=b.wide*big;}
      const cold=Math.max(0,1-age/(tuning.clock.hz*240)),heat=this.tint.setHex(0x3a2a9a).lerp(new T.Color(0xff7a2c),cold).getHex();
      this.part(this.shadow,0x3c0710,x,y+.05,z,1.5*big*drop,1,1.1*big*drop,-a);
      // It rolls onto its flank and stays there. A taken skull is no longer drawn.
      const o=this.object,{me,tint}=dress(l,(t.tick%997)/997);
      tint.multiplyScalar(1-.3*fell);
      // Without its hide, the red of the muscles.
      // Across the shoulders, behind the neck.
      if(borne){const h=chart.yaw(this.viewer!,this.viewer!.heading);o.position.set(x-.16*Math.sin(h),y+1.74,z+.16*Math.cos(h));o.rotation.set(0,-h-Math.PI/2,1.42,'YXZ');}
      else if(hoist){o.position.copy(hoist.at);o.quaternion.copy(hoist.turn);}
      else{o.position.set(x,y+(b.wide*.86*fell)*big,z);o.rotation.set(0,-a,side*1.42*fell,'YXZ');}o.scale.setScalar(big);
      o.updateMatrix();
      // The body turns around its own spine, not around its feet.
      o.matrix.multiply(this.shift.makeTranslation(0,-b.hip*fell,0));
      this.living.add(l,p.distanceTo(camera)<33?0:1,o.matrix,tint,{stride:.7,walk:.34*fell,pitch:-.3*fell,gape:taken?-1:.34*fell,crouch:0,seed:.5,warn:-.5,flayed:flayed?1:work?.rite==='flay'?work.k:0},me.mark,big,heat);
      if(!taken&&t.value>0&&!hung&&!work)this.part(this.glow,0x89efdc,x,y+1.45*big+.07*Math.sin(time*2.6),z,.075,.15,.075,time);
    }
  }
  private blood(chart:ExoChart){
    const {session}=this.hunted!,now=session.hunt.save.tick;
    for(const t of session.hunt.tracks){
      const p=chart.position(t),left=1-(now-t.tick)/(tuning.wound.fadeTicks*session.air.marks);
      if(left<=0||!this.visibility.sphereVisible(p.x,p.y,p.z,.6))continue;
      const mode=session.vision,color=mode==='heat'?left>.5?0xff9a3a:0xb0337a:mode==='trace'?0xff4fd0:mode==='relief'?0x2f7a58:mode==='current'?0x0a4a44:mode==='living'?0xd8301a:0x5e0b12;
// Drops thrown along the flight: one wide, then smaller and further ones.
      for(let i=0;i<6;i++){
        const a=t.heading+(i%2?.5:-.5)*(1+.4*Math.sin(t.tick+i)),d=i*.13+.05*Math.sin(t.tick*1.7+i*2.2),r=(.15-.021*i)*(.45+.55*left);
        this.part(this.marks,color,p.x+d*Math.sin(a),p.y+.06+.003*i,p.z-d*Math.cos(a),r,1,r*(1.2+.5*(i%3)),-a);
      }
    }
  }
  /** Fresh steps, two by two, only through the lens that reads them. */
  private prints(chart:ExoChart){
    const {session,wet}=this.hunted!,now=session.hunt.save.tick;
    const {trail}=session.hunt.tech,trace=session.vision==='trace';
    if(!trace&&!(trail&&session.vision!=='bare'))return;
    const {prints}=session.steps,eye=this.visibility.camera.position,far=vision.prints.drawM;
    for(let i=0;i<prints.length;i++){
      const t=prints[i],left=printLeft(now-t.tick,wet,session.steps.keep);
      const mine=!!trail&&!!t.id&&t.id in trail.marks;
      if(left<=.03||!trace&&!mine)continue;
      const p=chart.position(t);
      if(p.distanceToSquared(eye)>far*far||!this.visibility.sphereVisible(p.x,p.y,p.z,.6))continue;
      const a=chart.yaw(t,t.heading),s=i%2?.3:-.3,k=(t.hunter?1.6:1.3)*(.6+.4*left);
      const color=this.tint.setHex(mine?0x9dff3a:t.hunter?0xff7a12:0x1fd06a).multiplyScalar(.25+.75*left).getHex();
      // The scent links the steps, faint and low.
      this.part(this.marks,this.tint.setHex(color).multiplyScalar(.45).getHex(),p.x,p.y+.1,p.z,.05*k,1,.62,-a);
      // A pad and two toes: the print points where the animal went.
      for(const [ahead,side,size] of [[0,0,.17],[.24,-.1,.085],[.24,.1,.085]]){
        const dx=Math.sin(a),dz=-Math.cos(a),v=s+side;
        this.part(this.marks,color,p.x+dx*ahead*k-dz*v,p.y+.11,p.z+dz*ahead*k+dx*v,size*k,1,size*1.35*k,-a);
      }
    }
  }
  /** Colour of a living body. Warmer than its ground it glows, colder it sinks. */
  private warm(card:ExoSpecies|undefined,color:number){
    if(!card||!this.hunted)return color;
    const c=heatContrast(card.thermalDeltaK,this.hunted.fall),cold=card.thermalDeltaK<0;
    return this.tint.setHex(cold?0x5a3aa8:0x3b3fc4).lerp(this.other.setHex(cold?0x07103f:color),c).getHex();
  }
  /** Species whose weak side the mask may show, only once analysed on this world. */
  private surveyed(){
    this.known.clear();
    if(!this.hunted)return;
    const {session,world}=this.hunted;
    for(const {niche} of session.hunt.save.catalogue.find(s=>sameExoWorld(s,world))?.sightings??[]){
      const card=exoSpecies(world,niche);
      if(card)this.known.set(niche,card);
    }
  }
  private weakPoint(card:ExoSpecies,entity:Resident,p:T.Vector3,dx:number,dz:number,scale:number,hip:number,time:number,b:ReturnType<typeof beastBuild>){
    const radius=this.chart!.terrain.radius;
    const angle=Math.abs(wrap(rangeTo(entity,this.viewer!,radius).bearing-entity.heading));
    const side=card.weakSide==='front'?0:card.weakSide==='flank'?Math.PI/2:Math.PI;
    const open=Math.abs(angle-side)<=tuning.aim.weakHalfArcDeg*Math.PI/180;
    const size=(open?.13:.08)*(1+.16*Math.sin(time*7)),color=open?0xffd25a:0x89efdc;
    const mark=(x:number,y:number,z:number)=>this.part(this.glow,color,x,y,z,size,size*1.5,size,time*2);
    if(card.weakSide==='front')mark(p.x+dx*(b.long+.12)*scale,hip-.05*scale,p.z+dz*(b.long+.12)*scale);
    else if(card.weakSide==='back')mark(p.x+dx*b.long*.6*scale,hip+(b.tall+.3)*scale,p.z+dz*b.long*.6*scale);
    else for(const s of [-1,1])mark(p.x+dz*s*(b.wide+.16)*scale,hip+.08*scale,p.z-dx*s*(b.wide+.16)*scale);
  }
  /** Rules treat animals as points. Never draw a long body through the hunter. */
  private keepClear(entity:Resident,p:T.Vector3,chart:ExoChart){
    const feet=chart.position(this.viewer!),dx=p.x-feet.x,dz=p.z-feet.z,d=Math.hypot(dx,dz);
    if(d>5||d<.01)return;
    const turn=rangeTo(entity,this.viewer!,chart.terrain.radius).bearing-entity.heading;
    const need=1.15+1.65*Math.abs(Math.cos(turn))+.35*Math.abs(Math.sin(turn));
    if(d>=need)return;
    p.x+=dx*(need/d-1);p.z+=dz*(need/d-1);
  }
  private cardOf(niche:Niche){
    const {world}=this.hunted!,key=world.system+'/'+world.body+'/'+niche;
    if(!this.cards.has(key)){if(this.cards.size>32)this.cards.clear();this.cards.set(key,exoSpecies(world,niche));}
    return this.cards.get(key);
  }
  private regionOf?:Habitat;
  /** Drawn height of what flies or digs, eased between two rule ticks; colour of the earth it lifts. */
  private highs=new Map<string,number>();private earth=0;
  private animal(entity:Resident,chart:ExoChart,world:ExoWorld,fraction:number,id='',time=0){
    // Reject far residents before evaluating local relief and cuts. Their
    // motion and interactions have already advanced on the fixed clock.
    const up=surfaceFrame(entity).up,r=chart.terrain.radius,c=chart.centre;
    if((up.x*r-c.x)**2+(up.y*r-c.y)**2+(up.z*r-c.z)**2>206**2)return;
    if(chart.terrain.builtOver(entity))return;
    const g=residentPose(entity,fraction);
    const {age,activity}=entity,session=this.hunted?.session;
    const p=chart.position(g);
    const actor=id?this.hunted!.session.hunt.actors[id]:undefined;
    if(id){
      // The rules run at 40 Hz: ease the drawn feet of an engaged animal.
      const last=this.places.get(id);
      if(actor&&last&&last.distanceToSquared(p)<9)last.lerp(p,1-Math.exp(-this.hunted!.dt*26));
      else if(last)last.copy(p);
      else this.places.set(id,p.clone());
      p.copy(this.places.get(id)!);
      if(actor)this.keepClear(entity,p,chart);
    }
    const ground=p.y,goal=id?this.hunted!.session.hunt.rise[id]??0:0,was=id?this.highs.get(id):undefined,high=was===undefined?goal:was+(goal-was)*(1-Math.exp(-this.hunted!.dt*18));
    if(id&&(goal||was!==undefined)){if(this.highs.size>300)this.highs.clear();this.highs.set(id,high);}
    p.y+=high;
    if(!this.visibility.sphereVisible(p.x,p.y+1,p.z,3.8))return;
    const lod=this.visibility.lod(entity,this.visibility.camera.position.distanceTo(p),detail);
    if(lod>=3)return;
    const a=chart.yaw(g,g.heading),dx=Math.sin(a),dz=-Math.cos(a);
    // The rules tell the four roles apart; the world decides which species plays each.
    const niche=exoNiche(world,entity),l=this.ecology!.beasts[niche],b=beastBuild(l),{me}=dress(l,entity.seed);
    const foe=id&&session?.known?.id===id?session.known:undefined;
    const scale=(foe?.size??1)*adultScale(l,niche,me.size)*(.48+.52*Math.min(1,age/MATURITY));
    const now=id?this.hunted!.session.now:0,hurt=!!actor?.woundTick&&now-actor.woundTick<7,watched=id?session?.monsters.states.get(id):undefined;
    const mode=actor?.mode,plan=planOf(l),flinch=actor?.woundTick?Math.max(0,1-(now-actor.woundTick)/monsterTuning.motion.flinchTicks):0;
    const body=bodyPose(plan,{mode,age:watched?now-watched.since:0,niche,outcome:watched?.outcome??null,fled:mode==='flee',activity,moving:watched?watched.pace>.5:['flee','hunt','migrate'].includes(activity),
      stride:g.stride,lean:watched?.lean??0,flinch,time,seed:entity.seed});
    // Off the ground the wings beat, and the body leans into its turn; a glide holds them still.
    const aloft=l.plan==='voilier'?Math.min(1,Math.max(0,high)/1.6):0;
    if(l.plan==='voilier')p.y+=.42*scale*(1-aloft);
    if(aloft){const glide=mode==='charge'?.25:.62+.38*Math.sin(time*.7+entity.seed*40);body.walk=Math.max(body.walk,aloft*glide);body.roll+=.3*aloft*(mode==='circle'?1:.5);body.rear=(mode==='charge'?-.42:mode==='tell'?.38:0)*aloft;body.crouch=0;}
    const crouch=body.crouch*b.hip*scale;
    const pose:LivePose={scars:foe?.scars,stride:aloft?time*(mode==='tell'?11:mode==='flee'?9:6.2)+entity.seed*60:g.stride,walk:body.walk,crouch,seed:entity.seed,pitch:body.head,gape:body.gape,stir:body.stir,warn:body.warn};
    const x=p.x,y=p.y,z=p.z,hip=y+b.hip*scale-crouch,known=this.known.get(niche),card=id?known:undefined;
    const reach=session?.vision==='relief'||session?.vision==='living'?vision.weakPointM.relief:vision.weakPointM.plain;
    const hung=id&&session?.hunt.tech.hung?.id===id?session.hunt.tech.hung:undefined;
    if(card&&!hung&&this.visibility.camera.position.distanceToSquared(p)<reach*reach)this.weakPoint(card,entity,p,dx,dz,scale,hip,time,b);
    const {tint}=dress(l,entity.seed,hurt),o=this.object,heat=this.living.film?hurt?0xffffff:this.warm(this.cardOf(niche),0xffd84a):undefined;
    o.position.set(x,y,z);o.rotation.set(0,-a-body.yaw,-body.roll,'YXZ');o.scale.set(scale*me.girth,scale,scale*(mode==='charge'?1.05:1));o.updateMatrix();
    stance(o.matrix,body,b);
    if(hung)this.hang(chart.position(hung.at),p,Math.min(1,(now-hung.from)/9),b.long*scale,plan.feet,time);
    this.living.add(l,lod,o.matrix,tint,pose,me.mark,scale,heat,this.living.film==='living'?hurt?0xffffff:livingTone(mode??(activity==='flee'?'flee':undefined),age<MATURITY||analyseExoAnimal(this.regionOf!,entity)?.protection!=='worthy'):undefined);
    if(high<-.12){
      // Its back lifts the soil: a ridge of broken earth that travels, and falls apart behind it.
      const deep=Math.min(1,-high/.7),moves=(watched?.pace??0)>.5||mode==='circle';
      for(let i=0;i<9;i++){
        const h=(n:number)=>spatialHash(i,n,Math.floor(entity.seed*1e6)%997,83),back=(i/8-.35)*b.long*2.1*scale,side=(h(1)-.5)*b.wide*2.4*scale,big=(.13+.17*h(2))*scale*deep*(1-.5*Math.abs(i/8-.4));
        this.part(this.boulder,this.tint.setHex(this.earth).multiplyScalar(.55+.35*h(3)).getHex(),x-dx*back-dz*side,ground+big*(.25+(moves?.16*Math.sin(time*13+i*2.1):0)),z-dz*back+dx*side,big*1.5,big,big*1.3,h(4)*6.3+(moves?time*1.5:0),h(5));
      }
      if(moves&&Math.floor(time*7)!==Math.floor((time-this.hunted!.dt)*7))this.fx.puff(new T.Vector3(x-dx*b.long*scale*.6,ground+.1,z-dz*b.long*scale*.6),.32,undefined,.5);
    }
    if(lod<2&&high>-.5)this.part(this.shadow,0x08131d,x,ground+.08,z,b.wide*1.8*scale*(1+aloft),1,b.long*1.4*scale,-a);
  }
  /** Caught by the wire: the hind legs go up, the head hangs down and the whole body swings. */
  private hang(peg:T.Vector3,p:T.Vector3,age:number,long:number,feet:number[][],time:number){
    const k=age*age*(3-2*age),o=this.object,sway=.09*Math.sin(time*1.7)*k,foot=Math.max(0,...feet.map(q=>q[1]))*.58,biped=feet.length===2&&foot>0,hind=new T.Vector3(0,.04*long,foot*long);
    o.rotation.x=-(biped?2.5:1.42)*k+.07*Math.sin(time*5.1)*k;o.rotation.z+=sway;o.rotation.y+=.3*Math.sin(time*.7)*k;
    const from=p.clone().add(hind.clone().applyEuler(new T.Euler(0,o.rotation.y,0,'YXZ')));
    hind.applyEuler(o.rotation);
    this.hoist.set(peg.x+sway*2,peg.y+techTuning.noose.liftM+long*.95,peg.z).lerp(from,1-k);
    o.position.copy(this.hoist).sub(hind);o.updateMatrix();
  }
  /** The great migration that crosses the place, when there is one. */
  herd:EventScene['herd']=null;
  /** Small lives that nobody hunts: what crosses the sky, what runs between the roots. */
  private ambient(chart:ExoChart,time:number){
    const {sky,floor}=this.ecology!,eye=this.visibility.camera.position,o=this.object;
    let flocks=0,runs=0;
    for(const plant of this.plants){
      const {seed,p}=plant,pick=seed*7919%1,far=Math.hypot(p.x-eye.x,p.z-eye.z);
      if(pick<.02&&sky.length&&far<170&&flocks<7){
        flocks++;
        const l=sky[flocks%sky.length],drift=l.plan==='flotteur',n=drift?3:5,wing=l.size*(drift?1.2:.95);
        for(let i=0;i<n;i++){
          const speed=drift?.05:.24,t=time*speed*(1+.1*i)+seed*90+i*(drift?2.1:.34),r=(drift?7:17)+4*Math.sin(i*2.3+seed*50),bank=drift?0:.34;
          const x=p.x+Math.sin(t)*r,z=p.z-Math.cos(t)*r,y=p.y+(drift?4.4:15)+i*.8+1.6*Math.sin(time*.4+i*2);
          if(!this.visibility.sphereVisible(x,y,z,3*wing))continue;
          const d=Math.hypot(x-eye.x,y-eye.y,z-eye.z),{tint,me}=dress(l,(seed*13+i*.618)%1);
          o.position.set(x,y,z);o.rotation.set(0,-(t+Math.PI/2),-bank,'YXZ');o.scale.setScalar(wing);o.updateMatrix();
          this.living.add(l,d<24?0:d<70?1:2,o.matrix,tint,{stride:time*(drift?1.6:4.6)+i*1.7,walk:drift?.5:.55+.35*Math.sin(time*.5+i),seed:(seed*9+i*.3)%1,warn:.7},me.mark,wing,0xe8752e);
        }
      }else if(pick>.955&&floor.length&&far<62&&runs<12){
        runs++;
        // It runs, stops, listens, and runs again around its burrow.
        const l=floor[runs%floor.length],cycle=time*.5+seed*300,leg=Math.floor(cycle),k=Math.min(1,(cycle-leg)*2.6),at=(n:number)=>({a:spatialHash(n,Math.floor(seed*1e6),1,5)*6.283,r:1.2+3.4*spatialHash(n,Math.floor(seed*1e6),2,5)});
        const u=at(leg),v=at(leg+1),x0=Math.sin(u.a)*u.r,z0=Math.cos(u.a)*u.r,dx=Math.sin(v.a)*v.r-x0,dz=Math.cos(v.a)*v.r-z0,x=p.x+x0+dx*k,z=p.z+z0+dz*k;
        if(!this.visibility.sphereVisible(x,p.y,z,1.2))continue;
        const s=l.size*.34,{tint,me}=dress(l,seed*31%1),q=chart.surface(x,z),go=k<1;
        o.position.set(x,q,z);o.rotation.set(0,-Math.atan2(dx,-dz),0,'YXZ');o.scale.setScalar(s);o.updateMatrix();
        this.living.add(l,far<13?0:far<30?1:2,o.matrix,tint,{stride:cycle*24,walk:go?.55:.02,pitch:go?0:.2,seed:seed*17%1,stir:.05,warn:.4},me.mark,s,0xe8752e);
      }
    }
  }

  update(e:ExoSurface,body:StarNode,chart:ExoChart,camera:T.PerspectiveCamera,ship:T.Vector3,time:number,life?:Biosphere,hunted?:HuntedWildlife,
    world:ExoWorld=hunted?.world??{system:'',body:body.id},wild?:WildScene,companion?:import('./BaySession').BayPose){
    this.hunted=hunted;this.viewer=e;
    this.root.visible=e.altitude<180&&!e.underground;
    if(!this.root.visible)return;
    const cleared=clearingKey(this.clearings);
    if(this.chart!==chart){this.cleared=cleared;this.load(chart,body,world);this.places.clear();this.fx.clear();}
    // A camp was raised or folded: only the plants change.
    else if(this.cleared!==cleared){this.cleared=cleared;this.load(chart,body,world);}
    this.surveyed();
    for(const m of this.pools)m.count=0;
    this.settle(world,body);
    this.living.begin();this.living.film=hunted&&readsBodies(hunted.session.vision)?hunted.session.vision as 'heat':null;
    this.visibility.begin(camera,this.pass);
    this.shadow.visible=!this.cast;
    const mask=this.batch.mask(camera,this.identity,this.bounds,this.plants.length,this.revision);
    const tints=palette(body);this.earth=tints[0];
    const regions=localHabitats(life,e,body);
    const plots=new Map(regions.map(h=>[regionKey(h),h.plots]));
    for(let i=0;i<this.plants.length;i++){
      const plant=this.plants[i],p=plant.p;
      if(!mask[i]&&!(this.cast&&p.distanceToSquared(camera.position)<45*45))continue;
      if(p.distanceToSquared(ship)<95||p.distanceToSquared(camera.position)<Math.max(5,plant.kind?.storey===1?plant.size**2*.2:0))continue;
      // A tall tree keeps its leaves further than a shrub does.
      const lod=this.visibility.lod(plant,p.distanceTo(camera.position)*(plant.kind?Math.min(1.5,Math.max(.72,4.4/plant.size)):1),this.lean?leanDetail:detail);
      if(lod<3)this.flora(plant,lod,tints,plots.get(plant.region)?.[plant.plot],time);
    }
    for(const region of regions)for(const animal of region.animals){
      this.regionOf=region;
      this.animal(animal,chart,world,life!.fraction,hunted&&animal.age>=MATURITY?exoResidentId(region,animal.seed):'',time);
    }
    this.ambient(chart,time);
    this.wilds.update(wild,{chart,visibility:this.visibility,radius:chart.terrain.radius,time,reach:this.lean?leanDetail:detail,relief:hunted?.session.vision==='relief'||hunted?.session.vision==='living'});
    this.cities?.people(wild?.city,this.living,{visibility:this.visibility,time,reach:this.lean?leanDetail:detail});
    this.landmarks.update(world,e,body,chart,this.visibility,this.lean);
    this.reserve.time=time;this.reserve.update(body,chart,this.visibility,this.lean);
    this.titans.update(wild?.titans,{chart,visibility:this.visibility,radius:chart.terrain.radius,time,reach:this.lean?leanDetail:detail,relief:hunted?.session.vision==='relief',dust:tints[1]});
    this.mounts.draw(this.living,this.visibility,time,this.living.film?0xffd84a:undefined);
    if(this.herd)drawHerd(this.living,this.herd,{chart,visibility:this.visibility,time,warm:this.living.film?this.warm(this.cardOf('grazer'),0xffd84a):undefined,reach:this.lean?leanDetail:detail,fx:this.fx,dust:p=>this.fx.puff(p,.34),shade:(x,y,z,wide,long,yaw)=>this.part(this.shadow,0x08131d,x,y+.08,z,wide,1,long,-yaw)});
    this.fx.update(hunted?.session.monsters.cues??[],{chart,camera,time,dust:tints[1],frost:body.biome==='ice'});
    if(hunted){this.fallen(chart,camera.position,time);this.blood(chart);this.prints(chart);}
    if(this.places.size>400)this.places.clear();
    this.companion.update(this.living,companion,chart,time,camera.position);
    this.visibility.finish();this.living.finish();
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
  dispose(){this.companion.dispose();this.ropes.dispose();this.living.dispose();this.wilds.dispose();this.titans.dispose();this.fx.dispose();this.batch.dispose();this.visibility.dispose();}
}
