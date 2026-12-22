import * as T from 'three';
import {Visibility} from './Visibility';
import {FrustumBatch} from './FrustumBatch';
import {palette,type ExoChart} from './ExoGround';
import {habitatSites,plotIndex,regionKey,regionOf} from './habitatCells';
import {MATURITY,SENSE_RANGE,localHabitats,residentPose,type Biosphere,type Plot,type Resident} from './biosphere';
import {clearingKey,plantSite,rangeTo,surfaceFrame,wrap,type ExoClearing} from './exoTerrain';
import {exoNiche,exoSpecies,sameExoWorld,type ExoSpecies,type ExoWorld,type Niche} from './exoBestiary';
import {exoResidentId} from './exoTrophies';
import {boulderGeometry,capGeometry,columnGeometry,crownGeometry,floraMaterial,frondGeometry,trunkGeometry,type FloraUniforms} from './exoFlora';
import {bone,crestGeometry,footGeometry,grazerHead,grazerTorso,hideMaterial,hunterHead,hunterJaw,hunterTorso,knee,neckGeometry,shankGeometry,tailGeometry,thighGeometry} from './exoFauna';
import tuning from './data/exoHuntTuning.json';
import vision from './data/exoVisionTuning.json';
import {heatContrast,printLeft} from './exoVision';
import type {ExoHuntSession} from './exoHuntSession';
import type {ExoSurface} from './exoSurface';
import type {StarNode} from './starCatalog';
import type {Vec3} from './solar';
export {habitatSites} from './habitatCells';
export {graze} from './biosphere';

const detail=[33,83,SENSE_RANGE],leanDetail=[15,46,SENSE_RANGE];
const joint=new T.Vector3(),other=new T.Vector3(),between=new T.Vector3(),turn=new T.Vector3();
type Plant={p:T.Vector3;size:number;seed:number;region:string;plot:number;tufts:T.Vector3[]};

/** What the hunt changes in the drawing of the wildlife. */
export type HuntedWildlife={session:ExoHuntSession;world:ExoWorld;dt:number;fall:number;wet:number};

function pool(geometry:T.BufferGeometry,capacity:number,glow=false,material:T.MeshBasicMaterial|T.MeshLambertMaterial=glow?new T.MeshBasicMaterial():new T.MeshLambertMaterial()){
  const draw=new T.InstancedMesh(geometry,material,capacity);
  draw.instanceMatrix.setUsage(T.DynamicDrawUsage);
  draw.frustumCulled=false;
  draw.count=0;
  return draw;
}
/** A body read by its heat: hot where the flesh is thick, cooler along its edges. */
function heatMaterial(){
  const m=new T.MeshBasicMaterial();
  m.onBeforeCompile=shader=>{
    shader.vertexShader='varying float vHeat;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec3 heatScale=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
      vec3 heatNormal=normalize((modelViewMatrix*instanceMatrix*vec4(position/heatScale,0.)).xyz);
      vHeat=max(0.,dot(heatNormal,normalize(-mvPosition.xyz)));`);
    shader.fragmentShader='varying float vHeat;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.42,.1,.3)+vec3(.02,0.,.07),diffuseColor.rgb,smoothstep(.12,.92,vHeat));`);
  };
  m.customProgramCacheKey=()=>'exo-heat';
  return m;
}
export class ExoHabitat{
  readonly root=new T.Group();
  private readonly stone=pool(new T.IcosahedronGeometry(1,0),2600);
  private readonly stem=pool(new T.CylinderGeometry(.56,1,1,6),1800);
  private readonly skin=pool(new T.IcosahedronGeometry(1,1),700);
  private readonly glow=pool(new T.OctahedronGeometry(1),1400,true);
  private readonly shadow=pool(new T.CircleGeometry(1,10).rotateX(-Math.PI/2),1500,true);
  private readonly heat=pool(new T.IcosahedronGeometry(1,2),1600,true,heatMaterial());
  /** Drawn on the ground: pulled towards the eye so that a slope never cuts a print. */
  private readonly marks=pool(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),2000,true,
    new T.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-60}));
  private readonly boulder:T.InstancedMesh;
  private readonly trunk:T.InstancedMesh;
  private readonly column:T.InstancedMesh;
  private readonly cap:T.InstancedMesh;
  private readonly crown:T.InstancedMesh;
  private readonly canopy:T.InstancedMesh;
  private readonly frond:T.InstancedMesh;
  private readonly torso:T.InstancedMesh;
  private readonly barrel:T.InstancedMesh;
  private readonly skull:T.InstancedMesh;
  private readonly muzzle:T.InstancedMesh;
  private readonly jaw:T.InstancedMesh;
  private readonly neck:T.InstancedMesh;
  private readonly thigh:T.InstancedMesh;
  private readonly shank:T.InstancedMesh;
  private readonly foot:T.InstancedMesh;
  private readonly tail:T.InstancedMesh;
  private readonly crest:T.InstancedMesh;
  private readonly pools:T.InstancedMesh[];
  /** Feet of every drawn or recently drawn resident, in chart metres. */
  readonly places=new Map<string,T.Vector3>();
  private hunted?:HuntedWildlife;
  private known=new Map<Niche,ExoSpecies>();
  private viewer?:ExoSurface;
  private readonly object=new T.Object3D();
  private readonly tint=new T.Color();
  private readonly other=new T.Color();
  private readonly cards=new Map<string,ExoSpecies|undefined>();
  private readonly identity=new T.Matrix4();
  private readonly batch=new FrustumBatch();
  private readonly visibility=new Visibility();
  private readonly bounds=new Float32Array(4*1600);
  private chart?:ExoChart;
  private plants:Plant[]=[];
  private revision=0;

  constructor(flora:FloraUniforms={}){
    const leaf=floraMaterial('leaf',flora),solid=floraMaterial('solid',flora);
    this.boulder=pool(boulderGeometry(),700,false,solid);
    this.trunk=pool(trunkGeometry(),900,false,solid);
    this.column=pool(columnGeometry(),500,false,solid);
    this.cap=pool(capGeometry(),700,false,solid);
    this.crown=pool(crownGeometry(),900,false,leaf);
    this.frond=pool(frondGeometry(),2600,false,leaf);
    const hide=hideMaterial(flora),flesh=(g:T.BufferGeometry,n:number)=>pool(g,n,false,hide);
    this.torso=flesh(hunterTorso(),160);this.barrel=flesh(grazerTorso(),200);
    this.skull=flesh(hunterHead(),160);this.muzzle=flesh(grazerHead(),200);this.jaw=flesh(hunterJaw(),160);
    this.neck=flesh(neckGeometry(),300);this.tail=flesh(tailGeometry(),300);this.crest=flesh(crestGeometry(),1100);
    this.thigh=flesh(thighGeometry(),1300);this.shank=flesh(shankGeometry(),1500);this.foot=flesh(footGeometry(),1300);
    this.canopy=pool(crownGeometry(260,.6),420,false,leaf);
    this.pools=[this.torso,this.barrel,this.skull,this.muzzle,this.jaw,this.neck,this.thigh,this.shank,this.foot,this.tail,this.crest,this.canopy,this.stone,this.stem,this.skin,this.glow,this.shadow,this.heat,this.marks,this.boulder,this.trunk,this.column,this.cap,this.crown,this.frond];
    this.root.add(...this.pools);
    const m=this.shadow.material;
    m.transparent=true;m.opacity=.28;m.depthWrite=false;
  }
  private plant(seed:number,p:T.Vector3,size:number,pos:Vec3,chart:ExoChart){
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
    this.plants.push({seed,p,size,region:regionKey(regionOf(pos)),plot:plotIndex(pos),tufts});
    this.bounds.set([p.x,p.y+size*.5,p.z,Math.max(size*1.6,tufts.length?7:0)],i*4);
  }
  /** Nothing grows through the paved ground of a ruin. */
  clearings:readonly ExoClearing[]=[];
  private cleared='';
  /** The scene casts real shadows: keep close growth behind the eye, drop the painted discs. */
  cast=false;
  /** Economy: detailed plants stay close to the eye. */
  lean=false;
  private load(chart:ExoChart,body:StarNode){
    this.chart=chart;this.revision++;
    const {centre,terrain}=chart;
    const bare=this.clearings.map(p=>({...chart.position(p),r:(p.clear??16)+1}));
    this.plants=[];
    const lush=['jungle','fungal','swamp'].includes(body.biome);
    for(const {position,seed} of habitatSites(centre,terrain.radius,terrain.seed)){
      const {x,y,z}=position;
      if(seed>=.038&&!terrain.cut(x,y,z)&&!terrain.opening?.(x,y,z)&&this.plants.length<1600){
        const p=chart.project(position,terrain.base(x,y,z));
        if(bare.some(c=>(c.x-p.x)**2+(c.z-p.z)**2<c.r**2))continue;
        const size=.7+(seed*119%1)**2*(lush?7:3.7);
        this.plant(seed,p,size,position,chart);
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
  private flora(plant:Plant,lod:number,tints:number[],biome:string,plot:Plot|null|undefined,time:number){
    const {seed,p:{x,y,z}}=plant,phase=seed*97;
    const vigor=plot?plot.food*(1-.64*plot.stress):.85;
    if(lod===0)for(let j=0;j<plant.tufts.length;j++){
      const origin=plant.tufts[j],angle=phase+j*2.4;
      const size=(.26+.5*((seed*57+j*.61)%1))*vigor;
      if(size<.09)continue;
      for(let k=0;k<4;k++){
        const a=angle+k*2.4;
        this.part(this.frond,k===3&&j%2?tints[4]:tints[3],origin.x+.17*Math.sin(a),origin.y+.37*size,
          origin.z+.17*Math.cos(a),.12*size,.68*size,.18*size,a,.32+.1*k+.13*Math.cos(time*2+phase));
      }
    }
    let h=plant.size;
    if(seed<.26){
      this.part(lod<2?this.boulder:this.stone,tints[0],x,y,z,h*.42,h*.34,h*.68,phase,.13);
      if(!lod)this.part(this.boulder,tints[1],x+.6*h,y,z-.3*h,h*.25,h*.2,h*.2,phase,.4);
      return;
    }
    h*=.34+.66*vigor;
    const variant=seed*253%1,flowering=variant<vigor;
    const leaves=vigor<.27?tints[0]:seed>.6?tints[3]:tints[4];
    const fungus=biome==='fungal'||biome==='swamp'&&variant<.35||biome==='ruins'&&variant<.25;
    const thorn=biome==='desert'||biome==='volcano'||biome==='ice'&&variant<.7||biome==='ruins'&&variant>.65;
    const sway=lod?0:Math.sin(time*1.35+phase)*h*.028;
    if(thorn){
      this.part(lod<2?this.column:this.stem,leaves,x,y+.31*h,z,.16*h,h*.83,.16*h,phase,.13);
      if(lod===2)return;
      for(let i=0;i<(lod?3:6);i++){
        const a=i*2.4+phase,dx=Math.sin(a)*h,dz=Math.cos(a)*h;
        this.part(this.frond,tints[3],x+.21*dx,y+.32*h,z+.21*dz,.106*h,.38*h,.13*h,a,.78);
      }
      if(flowering)this.part(this.glow,tints[4],x,y+.77*h,z,.11*h,.12*h,.11*h,phase);
      return;
    }
    const crown=y+h*.79;
    this.part(lod<2?this.trunk:this.stem,0x6a5048,x,y+.29*h,z,h*.094,h*.96,h*.094,phase);
    if(lod>=2)this.part(this.stone,leaves,x+sway,crown,z,(fungus?.63:.42)*h,(fungus?.17:.32)*h,(fungus?.62:.49)*h,phase);
    else if(fungus)this.part(this.cap,leaves,x+sway,crown,z,.63*h,.2*h,.62*h,phase);
    if(!lod)this.part(this.shadow,0x08131d,x,y+.054,z,h*.65,1,h*.5,phase);
    if(lod>=2)return;
    if(fungus){
      if(!lod&&flowering)for(let i=0;i<5;i++){
        const a=phase+i*1.257;
        this.part(this.glow,tints[4],x+sway+Math.sin(a)*h*.35,crown+.13*h,z+Math.cos(a)*h*.35,
          h*.065,h*.055,h*.06,a);
      }
      return;
    }
    // One main crown and lower boughs. Each one is a volume of leaves.
    const leafy=lod?this.crown:this.canopy;
    this.part(leafy,leaves,x+sway,crown,z,.47*h,.36*h,.53*h,phase);
    for(let i=0;i<(lod?2:4);i++){
      const a=i*2.4+phase,r=(.26+.05*i)*h;
      this.part(leafy,i%2?leaves:tints[3],x+sway+Math.cos(a)*r,y+h*(.6+.09*i),z+Math.sin(a)*r,h*(.29-.02*i),h*(.2+.01*i),h*(.29-.02*i),a+i);
    }
    if(!lod)for(let i=0;i<7;i+=2){
      const a=i*2.4+phase;
      const dx=Math.cos(a)*h,dz=Math.sin(a)*h;
      const k=.48+i*.043;
      if(flowering)this.part(this.glow,tints[4],x+.36*dx,y+h*(k+.12),z+.36*dz,h*.046,h*.084,h*.04,-a);
    }
  }
  /** A living part: lit skin, or its heat when the mask reads temperature. */
  private flesh(mesh:T.InstancedMesh,color:number,heat:number,x:number,y:number,z:number,
    sx:number,sy:number,sz:number,yaw=0,tilt=0,roll=0){
    if(this.hunted?.session.thermal)this.part(this.heat,heat,x,y,z,sx,sy,sz,yaw,tilt,roll);
    else this.part(mesh,color,x,y,z,sx,sy,sz,yaw,tilt,roll);
  }
  /** A part stretched between two joints, turned with the body. */
  private limb(mesh:T.InstancedMesh,color:number,heat:number,a:T.Vector3,b:T.Vector3,width:number,yaw:number){
    const hot=!!this.hunted?.session.thermal,draw=hot?this.heat:mesh;
    if(draw.count>=draw.instanceMatrix.count)return;
    bone(this.object,a,b,width,yaw);this.object.updateMatrix();
    draw.setMatrixAt(draw.count,this.object.matrix);
    draw.setColorAt(draw.count++,this.tint.setHex(hot?heat:color));
  }
  /** Bodies stay where they fell. A taken skull leaves the carcass headless. */
  private fallen(chart:ExoChart,camera:T.Vector3,time:number){
    const {session,world}=this.hunted!,{save}=session.hunt,{radius}=chart.terrain;
    for(const t of save.takes){
      if(!sameExoWorld(t,world)||rangeTo(this.viewer!,t,radius).distance>170)continue;
      const age=save.tick-t.tick,taken=t.takenJd!==null;
      if(taken&&age>tuning.clock.hz*600)continue;
      const p=chart.position(t),{x,y,z}=p;
      if(p.distanceTo(camera)>130)continue;
      const drop=Math.min(1,age/16),big=t.niche==='alpha'?1.32:t.niche==='stalker'?1.08:.95;
      const a=t.tick*.7%6.28,dx=Math.sin(a),dz=-Math.cos(a),h=big*(.92-.62*drop*drop);
      const coat=t.niche==='alpha'?0x3b2f46:t.niche==='stalker'?0x304559:0x8a5a3e;
      const cold=Math.max(0,1-age/(tuning.clock.hz*240)),heat=this.tint.setHex(0x3a2a9a).lerp(new T.Color(0xff7a2c),cold).getHex();
      this.part(this.shadow,0x3c0710,x,y+.05,z,1.5*big*drop,1,1.1*big*drop,-a);
      this.flesh(t.niche==='alpha'||t.niche==='stalker'?this.torso:this.barrel,coat,heat,x,y+h,z,.43*big,.4*big,1.05*big,-a,0,.9*drop);
      if(!taken)this.flesh(t.niche==='alpha'||t.niche==='stalker'?this.skull:this.muzzle,coat,heat,x+dx*1.25*big,y+h*.72,z+dz*1.25*big,.27*big,.26*big,.46*big,-a+.5,.2,.8);
      this.flesh(this.tail,coat,heat,x-dx*1.5*big,y+.2*big,z-dz*1.5*big,.17*big,.17*big,.7*big,-a-.35);
      for(let i=0;i<6;i++){
        const m=(i%3-1)*.62*big,s=i<3?1:-1;
        this.flesh(this.shank,coat,heat,x+dx*m+dz*s*.62*big,y+(.16+.2*(i%2))*big,z+dz*m-dx*s*.62*big,.11*big,.5*big,.11*big,
          -a,.2*(i-2),s*(1.25+.1*i));
      }
      if(!taken&&t.value>0)this.part(this.glow,0x89efdc,x,y+1.45*big+.07*Math.sin(time*2.6),z,.075,.15,.075,time);
    }
  }
  private blood(chart:ExoChart){
    const {session}=this.hunted!,now=session.hunt.save.tick;
    for(const t of session.hunt.tracks){
      const p=chart.position(t),left=1-(now-t.tick)/tuning.wound.fadeTicks;
      if(left<=0||!this.visibility.sphereVisible(p.x,p.y,p.z,.6))continue;
      const mode=session.vision,color=mode==='heat'?left>.5?0xff9a3a:0xb0337a:mode==='trace'?0xff4fd0:mode==='relief'?0x2f7a58:0x5e0b12;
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
    if(session.vision!=='trace')return;
    const {prints}=session.steps,eye=this.visibility.camera.position,far=vision.prints.drawM;
    for(let i=0;i<prints.length;i++){
      const t=prints[i],left=printLeft(now-t.tick,wet,session.steps.keep);
      if(left<=.03)continue;
      const p=chart.position(t);
      if(p.distanceToSquared(eye)>far*far||!this.visibility.sphereVisible(p.x,p.y,p.z,.6))continue;
      const a=chart.yaw(t,t.heading),s=i%2?.3:-.3,k=(t.hunter?1.6:1.3)*(.6+.4*left);
      const color=this.tint.setHex(t.hunter?0xff7a12:0x1fd06a).multiplyScalar(.25+.75*left).getHex();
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
  private weakPoint(card:ExoSpecies,entity:Resident,p:T.Vector3,dx:number,dz:number,scale:number,hip:number,time:number){
    const radius=this.chart!.terrain.radius;
    const angle=Math.abs(wrap(rangeTo(entity,this.viewer!,radius).bearing-entity.heading));
    const side=card.weakSide==='front'?0:card.weakSide==='flank'?Math.PI/2:Math.PI;
    const open=Math.abs(angle-side)<=tuning.aim.weakHalfArcDeg*Math.PI/180;
    const size=(open?.13:.08)*(1+.16*Math.sin(time*7)),color=open?0xffd25a:0x89efdc;
    const mark=(x:number,y:number,z:number)=>this.part(this.glow,color,x,y,z,size,size*1.5,size,time*2);
    if(card.weakSide==='front')mark(p.x+dx*1.12*scale,hip+.02*scale,p.z+dz*1.12*scale);
    else if(card.weakSide==='back')mark(p.x+dx*.5*scale,hip+.86*scale,p.z+dz*.5*scale);
    else for(const s of [-1,1])mark(p.x+dz*s*.58*scale,hip+.08*scale,p.z-dx*s*.58*scale);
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
  private animal(entity:Resident,chart:ExoChart,tints:number[],fraction:number,id='',time=0){
    // Reject far residents before evaluating local relief and cuts. Their
    // motion and interactions have already advanced on the fixed clock.
    const up=surfaceFrame(entity).up,r=chart.terrain.radius,c=chart.centre;
    if((up.x*r-c.x)**2+(up.y*r-c.y)**2+(up.z*r-c.z)**2>206**2)return;
    const g=residentPose(entity,fraction),alarm=entity.activity==='flee';
    const {hunter,age,activity}=entity,session=this.hunted?.session;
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
    if(!this.visibility.sphereVisible(p.x,p.y+1,p.z,3.8))return;
    const lod=this.visibility.lod(entity,this.visibility.camera.position.distanceTo(p),detail);
    if(lod>=3)return;
    const a=chart.yaw(g,g.heading),dx=Math.sin(a),dz=-Math.cos(a);
    const niche=id?exoNiche(this.hunted!.world,entity):undefined;
    const scale=(.8+(entity.seed*527%1)*.52)*(.48+.52*Math.min(1,age/MATURITY))*(hunter?1.12:1)*(niche==='alpha'?1.24:1);
    const mode=actor?.mode,now=id?this.hunted!.session.now:0,hurt=!!actor?.woundTick&&now-actor.woundTick<7;
    const tell=mode==='tell',rush=mode==='charge',spent=mode==='recover';
    const crouch=(tell?-.3+.03*Math.sin(time*34):rush?-.12:spent?-.2+.05*Math.sin(time*9):0)*scale;
    const stretch=rush?1.2:tell?.86:1;
    const x=p.x,y=p.y,z=p.z,hip=crouch+y+((hunter?.89:1.08)+Math.sin(g.stride*2)*.046)*scale;
    const coat=hurt?0xf0d9c4:this.other.setHex(niche==='alpha'?0x5a4660:hunter?0x50687a:entity.seed*37%1<.52?0x9a6242:0x6a6170).lerp(this.tint.setHex(tints[1]),hunter?.16:.24).getHex();
    const crest=tell||rush?0xff2f1c:alarm?0xff9f37:activity==='hunt'?0xfe6755:hunter?0x89e2db:tints[4];
    const head=tell?.62:rush?-.12:spent?-.3:alarm?.72:activity==='graze'?-.25:hunter?.1:.42;
    const body=session?.thermal?this.cardOf(exoNiche(this.hunted!.world,entity)):undefined;
    const core=hurt?0xffffff:this.warm(body,0xffd84a),limb=this.warm(body,0xe8472e),face=this.warm(body,0xfff1b0);
const neck=(hunter?1.12:1.06)*scale*stretch,long=(hunter?1.04:.94)*scale*stretch,wide=(hunter?.4:.47)*scale,tall=(hunter?.44:.5)*scale;
    const hx=x+dx*neck,hy=hip+(head+(hunter?.14:.1))*scale,hz=z+dz*neck;
    const card=niche&&this.known.get(niche),reach=session?.vision==='relief'?vision.weakPointM.relief:vision.weakPointM.plain;
    if(card&&this.visibility.camera.position.distanceToSquared(p)<reach*reach)this.weakPoint(card,entity,p,dx,dz,scale,hip,time);
    if(lod===2){
      this.flesh(this.skin,coat,core,x,hip,z,wide*.86,tall*.86,long,-a,tell?-.16:0);
      this.flesh(this.skin,coat,face,hx,hy,hz,.24*scale,.24*scale,.42*scale,-a,tell?.3:0);
      return;
    }
    const nod=tell?.3:activity==='graze'?-.75:-.12;
    this.flesh(hunter?this.torso:this.barrel,coat,core,x,hip,z,wide,tall,long,-a,tell?-.16:0);
    this.flesh(hunter?this.skull:this.muzzle,coat,face,hx,hy,hz,.27*scale,.27*scale,.45*scale,-a,nod);
    this.part(this.shadow,0x08131d,x,y+.08,z,.71*scale,1,1.3*scale,-a);
    this.limb(this.neck,coat,core,joint.set(x+dx*(neck-.3*scale),hy-.02*scale,z+dz*(neck-.3*scale)),
      other.set(x+dx*.58*long,hip+.1*scale,z+dz*.58*long),(hunter?.27:.33)*scale,-a);
    this.flesh(this.tail,coat,limb,x-dx*(long+.42*scale),hip+.04*scale,z-dz*(long+.42*scale),.17*scale,.19*scale,(hunter?.66:.46)*scale,
      -a+.18*Math.cos(g.stride)+(tell?.3*Math.sin(time*11):.05*Math.sin(time*1.1+entity.seed*90)),.06+(tell?-.4:0));
    // Eyes: a dark bead for the grazers, a warning light for what hunts.
    const lit=hunter||alarm,eye=(lit?.036:.03)*scale;
    for(const side of [-1,1]){
      const v=side*(hunter?.185:.205)*scale,u=(hunter?.07:.03)*scale;
      this.part(this.glow,lit?crest:0x0d0807,hx+dx*u+dz*v,hy+.1*scale+u*Math.sin(nod),hz+dz*u-dx*v,eye,eye*.8,eye*1.5,-a);
    }
    if(hunter){
      const gape=tell||rush?.55:.06;
      this.part(this.jaw,coat,hx+.03*dx*scale,hy-(.17+gape*.16)*scale,hz+.03*dz*scale,.2*scale,.1*scale,.38*scale,-a,nod-gape);
      if(niche==='alpha')for(const side of [-1,1])
        this.part(this.crest,0xceb997,hx-.2*dx*scale+side*.15*dz*scale,hy+.33*scale,hz-.2*dz*scale-side*.15*dx*scale,.06*scale,.22*scale,.15*scale,-a+side*.3,-.5);
    }
    const plates=hunter?5:3;
    for(let i=0;i<plates;i++){
      const u=(i/(plates-1)-.5)*1.35*long,k=(1-.45*Math.abs(i/(plates-1)-.55))*(hunter?1:.7)*(tell?1.5:1);
      this.part(this.crest,crest,x+u*dx,hip+tall*.8+.13*k*scale+(tell?u*-.16:0),z+u*dz,.05*scale*k,.2*scale*k,.15*scale*k,-a);
    }
    // Three pairs of legs. Knees bend with the crouch, feet leave the ground only when they step.
    const step=(rush?.55:.34)*scale,moving=!!actor||activity==='flee'||activity==='hunt'||activity==='migrate',bones=(hunter?.55:.64)*scale;
    for(let i=0;i<3;i++){
      const m=(i-1)*.6*long;
      for(const side of [-1,1]){
        const beat=g.stride+i*Math.PI+(side>0?Math.PI:0),v=side*wide*.72,w=v+side*(tell?.22:.09)*scale,u=m+Math.sin(beat)*step;
        const top=joint.set(x+dx*m+dz*v,hip-.06*scale,z+dz*m-dx*v);
        const sole=other.set(x+dx*u+dz*w,y+(.09+(moving?.15*Math.max(0,Math.cos(beat)):0))*scale,z+dz*u-dx*w);
        const bend=i===0?1:i===1?.25:-1;
        const mid=knee(top,sole,bones,turn.set(dx*bend+dz*side*(i===1?1:.25),.1,dz*bend-dx*side*(i===1?1:.25)),between);
        this.limb(this.thigh,coat,limb,top,mid,(hunter?.16:.18)*scale,-a);
        this.limb(this.shank,coat,limb,mid,sole,.092*scale,-a);
        this.flesh(this.foot,coat,limb,sole.x+dx*.07*scale,sole.y-.01*scale,sole.z+dz*.07*scale,.11*scale,.085*scale,.18*scale,-a);
      }
    }
  }

  update(e:ExoSurface,body:StarNode,chart:ExoChart,camera:T.PerspectiveCamera,ship:T.Vector3,time:number,life?:Biosphere,hunted?:HuntedWildlife){
    this.hunted=hunted;this.viewer=e;
    this.root.visible=e.altitude<180&&!e.underground;
    if(!this.root.visible)return;
    const cleared=clearingKey(this.clearings);
    if(this.chart!==chart){this.cleared=cleared;this.load(chart,body);this.places.clear();}
    // A camp was raised or folded: only the plants change.
    else if(this.cleared!==cleared){this.cleared=cleared;this.load(chart,body);}
    this.surveyed();
    for(const m of this.pools)m.count=0;
    this.visibility.begin(camera);
    this.shadow.visible=!this.cast;
    const mask=this.batch.mask(camera,this.identity,this.bounds,this.plants.length,this.revision);
    const tints=palette(body);
    const regions=localHabitats(life,e,body);
    const plots=new Map(regions.map(h=>[regionKey(h),h.plots]));
    for(let i=0;i<this.plants.length;i++){
      const plant=this.plants[i],p=plant.p;
      if(!mask[i]&&!(this.cast&&p.distanceToSquared(camera.position)<45*45))continue;
      if(p.distanceToSquared(ship)<95||p.distanceToSquared(camera.position)<5)continue;
      const lod=this.visibility.lod(plant,p.distanceTo(camera.position),this.lean?leanDetail:detail);
      if(lod<3)this.flora(plant,lod,tints,body.biome,plots.get(plant.region)?.[plant.plot],time);
    }
    for(const region of regions)for(const animal of region.animals){
      this.animal(animal,chart,tints,life!.fraction,hunted&&animal.age>=MATURITY?exoResidentId(region,animal.seed):'',time);
    }
    if(hunted){this.fallen(chart,camera.position,time);this.blood(chart);this.prints(chart);}
    if(this.places.size>400)this.places.clear();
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
  dispose(){this.batch.dispose();this.visibility.dispose();}
}
