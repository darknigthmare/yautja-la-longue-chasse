import * as T from 'three';
import type { Visibility } from './Visibility.ts';
import type { PlanetFrame } from './planetFrame.ts';
import type { EarthAnimal, EarthSpecies, EarthTrack, EcologyFrame } from './planetEcology.ts';
import { tangent, type Chart } from './planetGrid.ts';
import { planetDemRevision } from './planetDEM.ts';
import { inverseGeo } from './planetGeodesy.ts';
import { PlanetPasture } from './PlanetPasture.ts';
import {measured,herdSkin} from './regionalMeasures.ts';
import {footprints} from './regionalTracks.ts';
import {regionalPose,type Motion as Pose} from './regionalPose.ts';
import {mammals} from './regionalSpecies.ts';
import {WildlifeLod} from './WildlifeLod.ts';
import { EarthHerd, type Step } from './EarthHerd.ts';

const {sin,cos,PI}=Math;
const {clamp,smoothstep}=T.MathUtils;
const UP=new T.Vector3(0,1,0);
const sides=[-1,1];
const detailLevels=[24,48];
const herdLimit=24,trailLimit=100;
const hoof=0x291e1a,eye=0x120e0c,ivory=0xf5ebcc;

// Metres in a standing adult's frame. The snout points along local -Z.
const builds={
  deer:    {height:.87,length:.68,chest:.29,width:.22,neck:.61,coat:0x9d5730,belly:0xe9c69a,legs:0x673a23},
  reindeer:{height:.90,length:.75,chest:.32,width:.25,neck:.61,coat:0x776156,belly:0xece1cb,legs:0x483a35},
  gazelle: {height:.68,length:.49,chest:.18,width:.14,neck:.51,coat:0xd49750,belly:0xfff1d7,legs:0xb27440},
  boar:    {height:.52,length:.63,chest:.32,width:.23,neck:.30,coat:0x644d42,belly:0x4c3a36,legs:0x3c2b26},
  ibex:    {height:.67,length:.56,chest:.24,width:.19,neck:.43,coat:0x95755b,belly:0xd3be9c,legs:0x4f3b35},
  wolf:    {height:.61,length:.50,chest:.21,width:.16,neck:.31,coat:0x746e64,belly:0xe6d8bc,legs:0xb89c7c},
} satisfies Record<EarthSpecies,object>;

// Elliptical sections along local Z, each with a centre height and two
// radii. The wolf's cheeks widen at the orbit, then taper into the neck.
function anatomy(skull=false){
  const profile=skull?[
    [-.249,-.023,.008,.01],[-.231,-.028,.036,.044],[-.207,-.028,.042,.054],
    [-.17,-.021,.049,.061],[-.146,-.009,.061,.071],[-.128,.002,.078,.081],
    [-.105,.008,.094,.1],[-.062,.006,.111,.117],[-.022,0,.117,.127],
    [.023,-.01,.107,.116],[.068,-.016,.087,.094],[.11,-.019,.015,.013],
  ]:[
    [-1,.10,.01,.01],[-.92,.1,.61,.57],[-.75,0,.98,.89],[-.57,.01,1,1],
    [-.18,-.045,.94,.99],[.23,0,.83,.94],[.46,.11,.73,.85],[.67,.08,.91,.98],
    [.88,.08,.74,.77],[.99,.16,.29,.28],[1,.16,.01,.01],
  ];
  const xyz:number[]=[],triangles:number[]=[],shading:number[]=[],n=skull?24:16;
  for(const [z,y,h,w] of profile){
    const base=xyz.length/3;
    for(let i=0;i<n;i++){
      const a=i*2*PI/n;
      const vertical=sin(a);
      xyz.push(w*cos(a),y+h*vertical,z);
      // The mask runs from the bridge to the eyes and breaks above the
      // cheek. Its light underside stays continuous across the muzzle.
      const cheek=.02+.43*smoothstep(z,-.18,-.07);
      const shade=skull?.55+1.68*smoothstep(cheek-vertical,0,.44)+.42*smoothstep(vertical,.6,1)
        :1.02-.56*smoothstep(vertical,.34,1)+.72*smoothstep(-vertical,.36,.91);
      shading.push(shade,shade,shade);
      if(!base)continue;
      const j=base+i,k=base+(i+1)%n;
      triangles.push(j-n,k-n,j,k-n,k,j);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(shading,3));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  return geo;
}

function contact(){
  const geo=new T.CircleGeometry(1,18).rotateX(-PI/2);
  const rgba=new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count*4),4);
  rgba.setXYZW(0,0,0,0,.61);
  geo.setAttribute('color',rgba);
  return geo;
}

// A toe narrows towards the leading edge. Two rings suggest a pressed
// centre and displaced earth at the rim without editing the height field.
function toe(){
  const xyz=[0,0,0],shading=[.27,.23,.21],indices:number[]=[],n=12;
  for(let ring=0;ring<2;ring++){
    const r=ring?1:.73;
    for(let i=0;i<n;i++){
      const a=i*2*PI/n,z=sin(a);
      xyz.push(r*cos(a)*(.92+.31*z),ring?1:0,r*z);
      const shade=ring?1.55:.36;
      shading.push(shade,shade,shade);
      const j=1+ring*n+i,k=1+ring*n+(i+1)%n;
      if(ring)indices.push(j-n,k-n,j,k-n,k,j);
      else indices.push(0,k,j);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(shading,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Instance colours carry the thermal palette, with cooler horns and feet.
// The regular depth buffer still hides an animal behind a ridge.
function heatVision(){
  return new T.ShaderMaterial({
    vertexShader:`
      varying vec3 heat;
      void main(){
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        mat3 basis=mat3(instanceMatrix);
        vec3 scale2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
        vec3 n=normalize(normalMatrix*(basis*(normal/max(scale2,vec3(1e-8)))));
        heat=instanceColor*(.38+.62*max(0.,dot(n,normalize(-p.xyz))));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 heat;
      void main(){
        gl_FragColor=vec4(heat,1.);
        #include <colorspace_fragment>
      }`,
  });
}

function batch(name:string,geometry:T.BufferGeometry,capacity:number,material:T.Material){
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.name='fauna-'+name;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count=0;
  return mesh;
}

function individuality(id:string){
  let h=0;
  for(let i=0;i<id.length;i++)h=Math.imul(31,h)+id.charCodeAt(i)|0;
  return (Math.imul(h^(h>>>16),0x45d9f3b)>>>0)%997/997;
}

const hot=0xffdb55,warm=0xff7020,cool=0x842642,cold=0x25516e;
type Stamp=Pick<EarthTrack,'lat'|'lon'|'altitude'|'heading'>&{matrix:T.Matrix4};

export class PlanetFauna {
  readonly stats={resident:0,drawn:0,tracks:0,visibleTracks:0,near:0,detailed:0};
  readonly root=new T.Group();
  private readonly daylight=new T.MeshLambertMaterial();
  private readonly fur=new T.MeshLambertMaterial({vertexColors:true});
  private readonly heat=heatVision();
  private readonly shade=new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1,
  });
  private readonly torso=batch('trunks',anatomy(),herdLimit,this.fur);
  private readonly skull=batch('skulls',anatomy(true),herdLimit,this.fur);
  private readonly flesh=batch('joints',new T.IcosahedronGeometry(1,2),herdLimit*48,this.daylight);
  private readonly limb=batch('limbs',new T.CylinderGeometry(.56,1,1,7),herdLimit*40,this.daylight);
  private readonly prints=batch('prints',toe(),trailLimit*7,this.fur);
  private readonly shadows=batch('shadows',contact(),herdLimit*5,this.shade);
  private readonly meshes=[this.torso,this.flesh,this.limb,this.prints,this.shadows,this.skull];
  private readonly base=new T.Matrix4();
  private readonly part=new T.Matrix4();
  private readonly rotation=new T.Matrix4();
  private readonly head=new T.Matrix4();
  private readonly tail=new T.Matrix4();
  private readonly center=new T.Vector3();
  private readonly axis=new T.Vector3();
  private readonly size=new T.Vector3();
  private readonly quaternion=new T.Quaternion();
  private readonly angles=new T.Euler();
  private readonly paint=new T.Color();
  private readonly summer=new T.Color();
  private readonly winter=new T.Color();
  private readonly poses=new Map<string,Pose>();
  private readonly stamps:Stamp[]=[];
  private revision=-1;
  private thermal=false;
  private tone=1;
  private bodyHeat=hot;
  private pasture?:PlanetPasture;
  private readonly herd=new EarthHerd();
  private readonly lod=new WildlifeLod(this.heat);
  // Right fore, right hind, left fore, left hind: the order of the legs in the sculpted files.
  private readonly steps:Step[]=Array.from({length:4},()=>({ahead:0,height:0}));
  private sculpted=false;

  constructor(){
    this.root.name='Faune terrestre';
    this.root.add(...this.meshes);
  }

  private mark(mesh:T.InstancedMesh,parent:T.Matrix4,tint:number,heat:number){
    // A sculpted body replaces every simple volume; only its contact shadows remain.
    if(this.sculpted&&mesh!==this.shadows)return;
    this.part.compose(this.center,this.quaternion,this.size).premultiply(parent);
    mesh.setMatrixAt(mesh.count,this.part);
    if(mesh!==this.shadows){
      this.paint.setHex(this.thermal?(heat===hot?this.bodyHeat:heat):tint);
      if(!this.thermal)this.paint.multiplyScalar(this.tone);
      mesh.setColorAt(mesh.count,this.paint);
    }
    mesh.count++;
  }

  private ellipsoid(parent:T.Matrix4,x:number,y:number,z:number,w:number,h:number,d:number,tint:number,
    pitch=0,roll=0,heat=hot,mesh=this.flesh){
    this.center.set(x,y,z);
    this.size.set(w,h,d);
    this.quaternion.setFromEuler(this.angles.set(pitch,0,roll));
    this.mark(mesh,parent,tint,heat);
  }

  // With the widest end at A, join the two anatomical landmarks exactly.
  private bone(parent:T.Matrix4,x:number,y:number,z:number,u:number,v:number,w:number,r:number,color:number,heat=warm){
    this.center.set((x+u)/2,(y+v)/2,(z+w)/2);
    this.axis.set(u-x,v-y,w-z);
    this.size.set(r,this.axis.length()+.2*r,r);
    this.quaternion.setFromUnitVectors(UP,this.axis.normalize());
    this.mark(this.limb,parent,color,heat);
  }

  private mount(here:Chart,p:EarthAnimal){
    const site=tangent(p.lat,p.lon);
    this.base.multiplyMatrices(here.inverse,site.matrix)
      .multiply(this.rotation.makeTranslation(0,p.altitude,0))
      .multiply(this.rotation.makeRotationY(-p.heading))
      .scale(this.size.setScalar(p.scale));
    return site;
  }

  private crown(species:EarthSpecies,side:number,s:number){
    const p=this.head;
    if(species==='boar'){
      this.bone(p,side*.074,-.068,-.19,side*.142,.012,-.24,.024,ivory,cool);
      return;
    }
    const gazelle=species==='gazelle',ibex=species==='ibex';
    if(gazelle||ibex){
      const horn=gazelle?0x302529:0x625246;
      let x=side*.067,y=.09,z=.02;
      for(let j=1;j<=7;j++){
        const a=j/7;
        const u=side*(.067+(ibex?.105*a:.075*sin(a*PI*.88)));
        const v=.09+s*(ibex?.38*sin(a*2.00):a*.32);
        const w=.02+s*(ibex?.45*(1-cos(a*1.77)):.12*sin(a*PI));
        this.bone(p,x,y,z,u,v,w,(1-a*.83)*(ibex?.052:.026),horn,cool);
        x=u;y=v;z=w;
      }
    }else{
      const pale=species==='reindeer',color=pale?0xad8762:0xb88d62;
      const mid=.07+.17*s,tip=mid+.11*s;
      this.bone(p,side*.07,.08,0,side*mid,.31*s,.07,.035,color,cool);
      this.bone(p,side*mid,.31*s,.07,side*tip,.54*s,.30,.028,color,cool);
      this.bone(p,side*.13,.18*s,.04,side*.21,.28*s,-.14,.017,color,cool);
      this.bone(p,side*mid,.31*s,.07,side*(mid+.03),.55*s,-.02,.022,color,cool);
      this.bone(p,side*(mid+.055*s),.425*s,.185,side*tip,.65*s,.13,.017,color,cool);
      if(pale){
        this.ellipsoid(p,side*tip,.51*s,.27,.021,.068,.11,color,-.74,0,cool);
        this.bone(p,side*tip,.54*s,.30,side*(tip-.025),.72*s,.38,.021,color,cool);
        this.bone(p,side*tip,.54*s,.30,side*(tip+.026),.68*s,.22,.022,color,cool);
      }
    }
  }

  // The brush hangs to the hock at rest. The base follows the pelvis
  // and lifts for balance at speed, with a delayed swing at the tip.
  private brush(y:number,z:number,tilt:number,pose:Pose,wave:number,coat:number,young:boolean,near:boolean){
    const tail=this.tail;
    const pitch=tilt+.98-.72*pose.run-.37*pose.stalk-.5*pose.display;
    const swing=(.17-.09*pose.stalk)*sin(wave);
    tail.makeRotationFromEuler(this.angles.set(pitch,swing,0,'YXZ'))
      .setPosition(0,y,z).scale(this.size.set(1,1,young?.72:1)).premultiply(this.base);
    this.ellipsoid(tail,0,0,.19,.081,.09,.264,coat,0,0,warm);
    if(near){
      this.ellipsoid(tail,0,.054,.21,.062,.047,.227,0x514f4d,.06,0,warm);
      this.ellipsoid(tail,.034*sin(wave-.5),-.022,.389,.061,.071,.165,0x403e3d,.12,0,cool);
    }
  }

  private wolfHead(pose:Pose,wave:number,coat:number,young:boolean,detail:boolean){
    const {belly}=builds.wolf;
    const p=this.head;
    const jaw=.004+pose.run*(.025+.007*sin(wave*3))+.043*pose.display+pose.graze*(.009+.006*sin(wave*5));
    const muzzle=young?.198:.235;
    this.ellipsoid(p,0,0,0,1,1,muzzle/.235,coat,0,0,hot,this.skull);
    this.ellipsoid(p,0,-.018,-muzzle-.005,.042,.029,.03,0x19181a,0,0,cool);
    if(detail){
      this.ellipsoid(p,0,-.067-jaw*.38,-muzzle*.69,.054,.008+jaw*.43,muzzle*.34,0x2a1819,-jaw*3,0,warm);
      this.ellipsoid(p,0,-.079-jaw,-muzzle*.60,.052,.023,muzzle*.42,belly,-jaw*4);
    }
    for(const side of sides){
      const x=.065*side;
      const fold=.038*(pose.run+pose.stalk)+.012*sin(wave+side);
      // Three contiguous tapers form the pointed pinna. A wolf pup's
      // shorter ear has a rounded tip and a broader skull in proportion.
      this.bone(p,x,.072,-.008,x*1.23,.139,.009+fold,.052,coat,warm);
      this.bone(p,x*1.23,.139,.009+fold,x*1.34,.179,.018+fold*1.5,.029,coat,warm);
      if(!young)this.bone(p,x*1.34,.179,.018+fold*1.5,x*1.43,.2,.026+fold*1.7,.016,0x444243,cool);
      if(detail){
        this.ellipsoid(p,x*1.12,.129,-.018+fold*.75,.018,.041,.013,0x554340,.16+fold*6,-side*.19,warm);
        const orbit=-muzzle*.553;
        this.ellipsoid(p,x,.03,orbit,.023,.013,.014,0x373230,0,side*.28);
        this.ellipsoid(p,x,.03,orbit-.011,.011,.009,.009,0xf4af37,0,0,0xffed96);
        this.ellipsoid(p,x,.03,orbit-.018,.005,.006,.004,eye,0,0,0xffed96);
        if(jaw>.015)this.bone(p,side*.037,-.059,-muzzle*.88,side*.037,-.082,-muzzle*.89,.007,ivory,warm);
      }
    }
  }

  private animal(site:Chart,a:EarthAnimal,time:number,level:number,season:number,prey?:EarthAnimal){
    const {species,state,scale}=a;
    const {height,width,chest,neck,belly,legs}=builds[species];
    const near=level<2,detail=level===0;
    const body=a.kind?(level>2?null:this.herd.takeNamed(a.id,herdSkin(a.kind,a.juvenile))):
      this.herd.take(a.id,species,a.juvenile===true);
    this.sculpted=!!body;
    this.stats.drawn++;
    if(near)this.stats.near++;
    if(detail)this.stats.detailed++;
    const boar=species==='boar',slim=species==='gazelle',polar=species==='reindeer';
    const wolf=species==='wolf',young=a.juvenile===true;
    const youth=young?1-.69*smoothstep(scale,.51,.89):0;
    const length=builds[species].length*(1-.12*youth);
    // The local winter lightens the guard hairs most in northern packs.
    // Mirror northern seasons below the equator and leave the tropics alone.
    const winter=smoothstep(Math.abs(a.lat),26,64)*(.5-.5*season*Math.sign(a.lat));
    const pale=wolf?0xa9a8a4:polar?0xc1ac94:0x9a8673;
    const colour=boar&&young?0xa66033:builds[species].coat;
    const coat=this.summer.setHex(colour).lerp(this.winter.setHex(pale),
      winter*(wolf||polar?.8:boar||slim?0:.28)).getHex();
    const id=individuality(a.id),phase=id*PI*2;
    this.tone=.78+.44*id;
    this.bodyHeat=wolf?this.summer.setHex(0xffc044).lerp(this.winter.setHex(0xff9632),winter).getHex():
      polar?0xffab3d:slim?0xffe574:boar?0xffbf4b:hot;
    // Keep a continuous walk cycle per visible animal. During stance the
    // foot travels backwards in the local frame at the speed of the body.
    const graze=Number(state==='graze'||state==='feed'),alarm=Number(state==='alert');
    const escape=Number(state==='flee'||state==='chase'),stalk=Number(state==='stalk'),display=Number(state==='display');
    let pose=this.poses.get(a.id);
    if(!pose||time<pose.time||time-pose.time>1){
      pose={time,cycle:id,graze,alert:alarm,run:escape,stalk,display,seen:true};
      this.poses.set(a.id,pose);
    }
    const dt=time-pose.time;
    pose.seen=true;
    pose.time=time;
    pose.graze+=(graze-pose.graze)*(1-Math.exp(-dt*(graze?4:11)));
    pose.alert+=(alarm-pose.alert)*(1-Math.exp(-dt*9));
    pose.run+=(escape-pose.run)*(1-Math.exp(-dt*14));
    pose.stalk+=(stalk-pose.stalk)*(1-Math.exp(-dt*8));
    pose.display+=(display-pose.display)*(1-Math.exp(-dt*6));
    if(a.kind){
      const metric=measured[a.kind],cs=cos(a.heading),sn=sin(a.heading);
      const floor=(x:number,z:number)=>near?(site.project((x*cs-z*sn)*scale,(x*sn+z*cs)*scale).y-a.altitude)/scale:0;
      const frame=regionalPose(a.kind,body,pose,this.steps,floor,dt,a.speed,scale,
        time*2.8+phase,sin(time*2.3+phase),state==='rest',wolf);
      let yaw=(.104+.167*pose.alert+.255*pose.display)*sin(2.1*time+phase);
      if(prey&&(state==='stalk'||state==='chase')){
        const bearing=a.heading-inverseGeo(a,prey).heading;
        yaw+=clamp(Math.atan2(sin(bearing),cos(bearing)),-.49,.49);
      }
      const heat=this.thermal?this.paint.setHex(this.bodyHeat):null;
      const frost=winter*(a.kind==='renne'||a.kind==='renard-arctique'?.81:.105);
      const posed={...frame,matrix:this.base,level,yaw,youth,tone:.89+.22*id,frost,heat};
      if(body)this.herd.pose(body,posed);else this.lod.draw(a.kind,posed);
      if(near&&!this.thermal){
        const {length:l,width:w,hip}=metric;
        this.ellipsoid(this.base,0,.026+floor(0,0),0,w*1.76,1,l*1.18,0,frame.tilt,0,0,this.shadows);
        if(detail)for(let i=0;i<4;i++){
          if(frame.bound!==undefined&&i%2===0)continue;
          const x=(i<2?-1:1)*hip[0];
          const z=-(body?.legs[i].z??hip[i%2===0?2:4])-frame.steps[i].ahead;
          const y=floor(x,z),pad=Math.min(mammals[a.kind].foot*.844,w);
          if(frame.steps[i].height-y<.055)
            this.ellipsoid(this.base,x,y+.012,z,pad,1,1.22*pad,0,frame.tilt,0,0,this.shadows);
        }
      }
      this.sculpted=false;
      return;
    }
    const {alert,run}=pose;
    const motion=clamp(a.speed*3,0,1);
    const trot=wolf?smoothstep(a.speed,1.3,3.8)*(1-run):0;
    const duty=.57-.38*run-.11*trot+.09*pose.stalk;
    const reach=height*(.225+.20*run+(wolf?.14*run+.12*trot:0));
    pose.cycle=(pose.cycle+dt*Math.min(3.9,a.speed*duty/(2*reach*scale)))%1;
    const cycle=2*PI*pose.cycle;
    const grazing=pose.graze*(1-.035*(1+sin((2.1+1.2*(a.forage??.5))*time+phase)));
    const breath=sin(time*2.3+phase);
    const parade=pose.display*(.8+.2*sin(time*3+phase));
    const y=height+.008*breath+motion*(run*.076*cos(cycle)+(1-run)*.018*cos(2*cycle))
      -(state==='rest'?.03:0)+.036*parade-(wolf?.108*pose.stalk+.093*grazing:0);
    const cs=cos(a.heading),sn=sin(a.heading);
    const floor=(x:number,z:number)=>near?(site.project((x*cs-z*sn)*scale,(x*sn+z*cs)*scale).y-a.altitude)/scale:0;
    const front=floor(0,-length*.7),rear=floor(0,length*.7);
    const tilt=clamp(Math.atan2(front-rear,1.4*length),-.48,.48);
    const depth=chest*(1+.017*breath+.055*parade+(wolf||polar?.046*winter:0));
    const base=this.base;
    this.ellipsoid(base,0,y,0,width,depth,length,coat,tilt,0,hot,this.torso);
    if(!this.thermal&&near)this.ellipsoid(base,0,.026,0,width*2.15,1,length*1.44,0,tilt,0,0,this.shadows);
    if(near){
      if(slim||polar||wolf)this.ellipsoid(base,0,y-depth*.43,-.04,.84*width,.57*depth,.60*length,belly,tilt);
      if(boar)this.ellipsoid(base,0,y+depth*.79,-.08,.085,.112,.44,legs,tilt+.1);
      if(!wolf){
        const tail=-.37+(boar?0:run)+.20*sin(time*4+phase)+.42*parade;
        this.ellipsoid(base,0,y+.024+rear,length*.95,.054,.143,.05,boar?legs:belly,tail,0,warm);
      }
    }
    if(wolf)this.brush(y+rear+.057,.87*length,tilt,pose,time*2.8+phase,coat,young,near);
    for(const side of sides){
      const x=width*.66*side;
      if(slim&&near)this.ellipsoid(base,side*width*.91,y-.045,0,.019,.036,.34,hoof,tilt+.04);
      if(detail&&young&&boar){
        this.ellipsoid(base,side*width*.91,y+.026,0,.018,.021,.55*length,0xf2c981,tilt);
        this.ellipsoid(base,side*width*.82,y+.134,0,.022,.021,.63*length,0xf2c981,tilt);
      }
      if(detail&&young&&species==='deer'){
        for(let i=0;i<6;i++){
          const z=length*(i*.13-.39),dy=depth*(i%2?.14:.43),w=.97-.07*(i/5);
          this.ellipsoid(base,side*width*w*Math.sqrt(1-(dy/depth)**2),
            y+dy*cos(tilt)-z*sin(tilt),z*cos(tilt)+dy*sin(tilt),.014,.018,.026,belly,tilt);
        }
      }
      for(const end of sides){
        // Four beats at a walk. Hind and fore pairs gather in a gallop.
        const back=end>0;
        const step=(pose.cycle+(side>0?.5-.39*run:0)+(back?0:.25+.2*run+.25*trot))%1;
        const airborne=clamp((step-duty)/(1-duty),0,1);
        const swing=motion*reach*(step<duty?2*step/duty-1:cos(PI*airborne));
        const lift=motion*sin(PI*airborne)*(.115+.155*run-.071*pose.stalk+.09*parade)*height;
        const z=length*.63*end;
        const stance=(1-motion)*side*end*(.045+.052*id);
        const footZ=z+swing+end*(.03+.048*pose.stalk)+stance;
        const ground=floor(x,footZ),footY=ground+(wolf?.038:.052)+lift;
        const rootY=y+(back?rear:front);
        const kneeY=rootY*(wolf?.34:.47)+footY*(wolf?.66:.53);
        const kneeZ=z+(swing+stance)*.54+(back?.112:-.02)+.52*lift;
        const step4=this.steps[(side>0?0:2)+(back?1:0)];
        step4.ahead=-swing-stance;step4.height=ground+lift;
        const limbWidth=width*(boar?.46:wolf?.41:.34);
        if(near){
          // Shoulder / hindquarter, stifle and hock, then the narrow cannon.
          const joint=z+(back?-.104:.047)+swing*.26;
          const jointY=.70*rootY+.30*footY;
          this.ellipsoid(base,x,rootY-.075,z,width*.46,depth*.94,length*.235,coat,tilt+swing*.53);
          this.bone(base,x,rootY,z,x,jointY,joint,limbWidth*(wolf?.87:1.04),coat,hot);
          this.bone(base,x,jointY,joint,x,kneeY,kneeZ,limbWidth,coat);
          if(wolf)this.ellipsoid(base,x,jointY,joint,limbWidth,.067,.068,coat);
          this.ellipsoid(base,x,kneeY,kneeZ,limbWidth*.66,.049,.043,legs,0,0,warm);
          if(wolf){
            this.ellipsoid(base,x,footY-.003,footZ-.021,.049,.036,.073,belly,-.12,0,warm);
            if(detail)for(const toe of sides)
              this.ellipsoid(base,x+toe*.019,footY-.01,footZ-.066,.024,.024,.035,legs,-.11,0,cool);
          }else this.ellipsoid(base,x,footY-.006,footZ-.014,.045,.047,.07,hoof,-.25,0,cool);
          if(!this.thermal&&detail&&lift<.045)
            this.ellipsoid(base,x,ground+.012,footZ,.115,1,.135,0,tilt,0,0,this.shadows);
        }
        this.bone(base,x,near?kneeY:rootY,near?kneeZ:z,x,footY,footZ,limbWidth*(near?.60:1.04),legs,warm);
      }
    }

    // Orient the entire skull around the atlas joint so the eyes, ears,
    // jaw, tusks and antlers follow the same grazing and vigilance poses.
    const startY=y+front+.22*depth,startZ=-length*.71;
    const angle=(wolf?.41+.33*alert-.36*run-.6*pose.stalk+.53*parade:
      boar?-.09+.36*alert+.26*parade:.84+.35*alert-.52*run+.48*parade)+.027*breath;
    const neckAngle=angle*(1-grazing)-(boar?.92:1.19)*grazing;
    let yaw=(.11+.18*alert+.28*parade)*sin(2.1*time+phase)*(wolf?1-.83*(run+pose.stalk):1);
    if(prey&&(state==='stalk'||state==='chase')){
      // Positive local yaw turns to the left, while bearings turn right.
      const bearing=a.heading-inverseGeo(a,prey).heading;
      yaw+=clamp(Math.atan2(sin(bearing),cos(bearing)),-.49,.49);
    }
    const endY=startY+neck*sin(neckAngle),endZ=startZ-neck*cos(neckAngle);
    if(body){
      const up=(wolf?.28*alert+.93*parade:.28*alert+.54*parade)-.12*run;
      this.herd.pose(body,{matrix:base,level,rise:y-height+(front+rear)/2,tilt,neck:angle-(wolf?.41:boar?-.09:.84),
        head:up,yaw,graze:grazing,run,wave:time*2.8+phase,youth,steps:this.steps,tone:.86+.28*id,frost:winter*(wolf||polar?.8:boar||slim?0:.28),
        heat:this.thermal?this.paint.setHex(this.bodyHeat):null});
      this.sculpted=false;
      return;
    }
    const size=(boar?1.12:slim?.73:species==='ibex'?.82:1)*(1+.18*youth);
    const pitch=((wolf?-.14:boar?-.45:-.32)+.28*alert+(wolf?.93:.54)*parade)*(1-grazing)-1.09*grazing;
    const muzzle=(wolf?.245:.34)*size;
    const under=floor(0,endZ-muzzle*cos(pitch));
    const headY=Math.max(under+(wolf?.065:.115)*size-muzzle*sin(pitch),endY);
    const headX=-neck*cos(neckAngle)*sin(yaw);
    this.bone(base,0,startY,startZ,headX,headY,endZ,width*(wolf||boar?1.0:.81),polar?belly:coat,hot);
    this.head.makeRotationFromEuler(this.angles.set(pitch,yaw,0,'YXZ'))
      .scale(this.size.setScalar(size)).setPosition(headX,headY,endZ).premultiply(base);
    if(wolf){
      if(near){
        const midY=(startY+headY)/2,midZ=(startZ+endZ)/2;
        this.ellipsoid(base,headX*.5,midY,midZ,.157,.246,.173,coat,neckAngle-PI/2);
        this.ellipsoid(base,headX*.5,midY-.082,midZ-.046,.112,.206,.098,belly,neckAngle-PI/2);
      }
      this.wolfHead(pose,time*2.7+phase,coat,young,detail);
      return;
    }
    const p=this.head;
    this.ellipsoid(p,0,0,-.045,.129,.145,.186,coat);
    this.bone(p,0,.001,-.07,0,-.055,-.33,.115,boar?legs:coat,hot);
    this.ellipsoid(p,0,-.058,-.337,.065,.052,.044,boar?0xa57466:hoof,0,0,warm);
    if(detail){
      this.ellipsoid(p,0,-.113,-.201,.074,.035,.121,boar?legs:belly,-.12);
      if(species==='ibex'&&!young)this.ellipsoid(p,0,-.189,-.144,.049,.105,.042,legs,.33,0,warm);
    }
    for(const side of sides){
      const flick=.17*sin(phase+time*3+side);
      const roll=side*(-.71+flick);
      this.ellipsoid(p,side*.135,.157,.041,.048,boar?.083:.126,.062,coat,.27,roll,warm);
      if(!young&&(near||!boar))this.crown(species,side,.82+id*.35);
      if(detail){
        this.ellipsoid(p,side*.11,.026,-.132,.024,.021,.029,eye,0,0,hot);
        this.ellipsoid(p,side*.129,.031,-.142,.006,.006,.007,ivory);
        this.ellipsoid(p,side*.135,.155,-.01,.028,boar?.05:.087,.018,belly,.26,roll,warm);
        this.ellipsoid(p,side*.075,-.022,-.235,.028,.022,.098,slim?hoof:belly,-.22);
        if(slim)this.ellipsoid(p,side*.087,.063,-.147,.026,.018,.088,belly,-.43);
      }
    }
  }

  private track(here:Chart,t:EarthTrack,i:number,visibility?:Visibility){
    // Keep the ground normal and geographic transform while a print fades.
    // A changed sort order or DEM tile must never reuse another contact.
    const {lat,lon,altitude,heading}=t;
    let stamp=this.stamps[i];
    if(!stamp||stamp.lat!==lat||stamp.lon!==lon||stamp.altitude!==altitude||stamp.heading!==heading){
      const site=tangent(lat,lon),h=.12;
      const east=(site.project(h,0).y-site.project(-h,0).y)/(2*h);
      const south=(site.project(0,h).y-site.project(0,-h).y)/(2*h);
      this.quaternion.setFromUnitVectors(UP,this.axis.set(-east,1,-south).normalize());
      const matrix=site.matrix.multiply(this.rotation.makeTranslation(0,altitude,0))
        .multiply(this.rotation.makeRotationFromQuaternion(this.quaternion))
        .multiply(this.rotation.makeRotationY(-heading));
      stamp=this.stamps[i]={lat,lon,altitude,heading,matrix};
    }
    this.base.multiplyMatrices(here.inverse,stamp.matrix);
    const e=this.base.elements;
    if(visibility&&!visibility.sphereVisible(e[12],e[13],e[14],.4*(t.scale??1)))return;
    this.stats.visibleTracks++;
    const fade=clamp(t.strength,.05,1)*(t.scale??1);
    const scale=builds[t.species].width*fade;
    this.tone=1;
    if(t.kind){
      const {print,foot}=mammals[t.kind],size=foot*fade;
      for(const [x,z,w,d] of footprints[print]){
        this.ellipsoid(this.base,(t.left?-x:x)*size,.009,z*size,w*size,.005,d*size,
          print==='feline'||print==='pad'?0x523b30:0x634536,0,0,cold,this.prints);
      }
      return;
    }
    if(t.species==='wolf'){
      // The broad metacarpal pad sits behind four toes. The two middle
      // claws project ahead of the track and reveal the direction of travel.
      this.ellipsoid(this.base,0,.009,.023*fade,.032*fade,.005,.024*fade,0x523b30,0,0,cold,this.prints);
      for(const side of sides){
        const dz=side*(t.left?.002:-.002);
        this.ellipsoid(this.base,side*.037*fade,.009,(-.006+dz)*fade,.012*fade,.005,.018*fade,0x634536,0,0,cold,this.prints);
        this.ellipsoid(this.base,side*.014*fade,.009,(-.028+dz)*fade,.012*fade,.005,.02*fade,0x634536,0,0,cold,this.prints);
        this.ellipsoid(this.base,side*.014*fade,.009,(-.055+dz)*fade,.004*fade,.004,.008*fade,hoof,0,0,cold,this.prints);
      }
      return;
    }
    for(const side of sides){
      const x=side*scale*.113;
      const z=side*(t.left?.005:-.005)*fade;
      this.ellipsoid(this.base,x,.009,z,.101*scale,.005,.258*scale,0x634536,0,0,cold,this.prints);
      if(t.species==='boar')this.ellipsoid(this.base,1.6*x,.008,.068*fade+z,.012*fade,.004,.018*fade,0x634536,0,0,cold,this.prints);
    }
  }

  update(frame:PlanetFrame,snapshot?:EcologyFrame|null,visibility?:Visibility){
    const stats=this.stats;
    stats.resident=stats.drawn=stats.tracks=stats.visibleTracks=stats.near=stats.detailed=0;
    this.thermal=frame.thermal;
    if(this.pasture)this.pasture.root.visible=false;
    for(const pose of this.poses.values())pose.seen=false;
    for(const mesh of this.meshes)mesh.count=0;
    this.herd.begin();
    this.lod.begin();
    let drawn=0;
    if(snapshot&&frame.agl<240){
      const here=tangent(frame.lat,frame.lon);
      if(snapshot.patches?.length&&frame.agl<55){
        if(!this.pasture){this.pasture=new PlanetPasture();this.root.add(this.pasture.root);}
        this.pasture.update(frame,here,snapshot.patches,visibility);
      }
      const season=sin(2*PI*(frame.jd-2451545-79)/365.2422);
      for(const animal of snapshot.animals){
        const range=Math.hypot(animal.distance,animal.altitude-frame.altitude);
        if(range<240){
          stats.resident++;
          // Keep the distance band for every neighbour when the hunter
          // turns away. The ecological simulation owns the full snapshot.
          const metric=animal.kind?measured[animal.kind]:undefined;
          const bands=metric?.levels??detailLevels;
          const level=visibility?visibility.lod(animal.id,range,bands):
            range<bands[0]?0:range<bands[1]?1:bands.length===3&&range>=bands[2]?3:2;
          if(animal.kind&&(level<3||range<bands[2]*1.29))
            this.herd.preload(herdSkin(animal.kind,animal.juvenile));
          if(drawn>=herdLimit)continue;
          const site=this.mount(here,animal),e=this.base.elements;
          if(visibility&&!visibility.sphereVisible(e[12],e[13],e[14],(metric?.radius??3.5)*animal.scale)){
            const pose=this.poses.get(animal.id);
            if(pose)pose.seen=true;
            continue;
          }
          drawn++;
          const prey=animal.preyId?snapshot.animals.find(a=>a.id===animal.preyId):undefined;
          this.animal(site,animal,frame.time,level,season,prey);
        }
      }
      if(frame.onFoot&&frame.agl<12){
        const revision=planetDemRevision();
        if(revision!==this.revision){
          this.revision=revision;
          this.stamps.length=0;
        }
        for(let i=0;i<Math.min(trailLimit,snapshot.tracks.length);i++){
          const track=snapshot.tracks[i];
          if(track.distance<18&&track.strength>0){
            stats.tracks++;
            this.track(here,track,i,visibility);
          }
        }
      }
    }
    for(const [id,pose] of this.poses)if(!pose.seen)this.poses.delete(id);
    this.herd.end();
    this.lod.end();
    if(this.lod.root.visible&&!this.lod.root.parent)this.root.add(this.lod.root);
    if(this.herd.root.visible&&!this.herd.root.parent)this.root.add(this.herd.root);
    this.root.visible=!!this.pasture?.root.visible||this.herd.root.visible||this.lod.root.visible;
    for(const mesh of this.meshes){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      this.root.visible=true;
      if(mesh!==this.shadows)mesh.material=this.thermal?this.heat:mesh===this.flesh||mesh===this.limb?this.daylight:this.fur;
      if(!stats.near&&!this.thermal&&mesh!==this.shadows&&mesh!==this.prints)
        visibility?.surface?.creatures.push(mesh);
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0,16*mesh.count);
      mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor){
        mesh.instanceColor.clearUpdateRanges();
        mesh.instanceColor.addUpdateRange(0,3*mesh.count);
        mesh.instanceColor.needsUpdate=true;
      }
    }
  }

  dispose(){
    this.pasture?.dispose();
    this.herd.dispose();
    this.lod.dispose();
    this.poses.clear();
    this.stamps.length=0;
    this.root.removeFromParent();
    for(const mesh of this.meshes){
      mesh.geometry.dispose();
      mesh.dispose();
    }
    this.daylight.dispose();
    this.fur.dispose();
    this.heat.dispose();
    this.shade.dispose();
    this.root.clear();
  }
}
