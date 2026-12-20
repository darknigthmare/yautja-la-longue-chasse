import * as T from 'three';
import type { PlanetFrame } from './planetFrame.ts';
import type { EarthAnimal, EarthSpecies, EarthTrack, EcologyFrame } from './planetEcology.ts';
import { tangent, type Chart } from './planetGrid.ts';
import { planetDemRevision } from './planetDEM.ts';

const {sin,cos,PI}=Math;
const {clamp,smoothstep}=T.MathUtils;
const UP=new T.Vector3(0,1,0);
const sides=[-1,1];
const herdLimit=24,trailLimit=100;
const hoof=0x291e1a,eye=0x120e0c,ivory=0xf5ebcc;

// Metres in a standing adult's frame. The snout points along local -Z.
const builds={
  deer:    {height:.87,length:.68,chest:.29,width:.22,neck:.61,coat:0x9d5730,belly:0xe9c69a,legs:0x673a23},
  reindeer:{height:.90,length:.75,chest:.32,width:.25,neck:.61,coat:0x776156,belly:0xece1cb,legs:0x483a35},
  gazelle: {height:.68,length:.49,chest:.18,width:.14,neck:.51,coat:0xd49750,belly:0xfff1d7,legs:0xb27440},
  boar:    {height:.52,length:.63,chest:.32,width:.23,neck:.30,coat:0x644d42,belly:0x4c3a36,legs:0x3c2b26},
  ibex:    {height:.67,length:.56,chest:.24,width:.19,neck:.43,coat:0x95755b,belly:0xd3be9c,legs:0x4f3b35},
} satisfies Record<EarthSpecies,object>;

// Elliptical sections from brisket to rump. The waist rises in front of the haunch.
function trunk(){
  const profile=[
    [-1,.10,.01,.01],[-.92,.1,.61,.57],[-.75,0,.98,.89],[-.57,.01,1,1],
    [-.18,-.045,.94,.99],[.23,0,.83,.94],[.46,.11,.73,.85],[.67,.08,.91,.98],
    [.88,.08,.74,.77],[.99,.16,.29,.28],[1,.16,.01,.01],
  ];
  const xyz:number[]=[],triangles:number[]=[],shading:number[]=[],n=16;
  for(const [z,y,h,w] of profile){
    const base=xyz.length/3;
    for(let i=0;i<n;i++){
      const a=i*2*PI/n;
      xyz.push(w*cos(a),y+h*sin(a),z);
      // Dorsal stripe, lighter ventral fur and a slight flank gradient.
      const shade=1.02-.42*smoothstep(sin(a),.78,1)+.72*smoothstep(-sin(a),.36,.91);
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
type Pose={time:number;cycle:number;graze:number;alert:number;run:number;seen:boolean};
type Stamp=Pick<EarthTrack,'lat'|'lon'|'altitude'|'heading'>&{matrix:T.Matrix4};

export class PlanetFauna {
  readonly root=new T.Group();
  private readonly daylight=new T.MeshLambertMaterial();
  private readonly fur=new T.MeshLambertMaterial({vertexColors:true});
  private readonly heat=heatVision();
  private readonly shade=new T.MeshBasicMaterial({
    transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1,
  });
  private readonly torso=batch('trunks',trunk(),herdLimit,this.fur);
  private readonly flesh=batch('joints',new T.IcosahedronGeometry(1,1),herdLimit*48,this.daylight);
  private readonly limb=batch('limbs',new T.CylinderGeometry(.56,1,1,7),herdLimit*40,this.daylight);
  private readonly prints=batch('prints',toe(),trailLimit*4,this.fur);
  private readonly shadows=batch('shadows',contact(),herdLimit*5,this.shade);
  private readonly meshes=[this.torso,this.flesh,this.limb,this.prints,this.shadows];
  private readonly base=new T.Matrix4();
  private readonly part=new T.Matrix4();
  private readonly rotation=new T.Matrix4();
  private readonly head=new T.Matrix4();
  private readonly center=new T.Vector3();
  private readonly axis=new T.Vector3();
  private readonly size=new T.Vector3();
  private readonly quaternion=new T.Quaternion();
  private readonly angles=new T.Euler();
  private readonly paint=new T.Color();
  private readonly poses=new Map<string,Pose>();
  private readonly stamps:Stamp[]=[];
  private revision=-1;
  private thermal=false;
  private tone=1;
  private bodyHeat=hot;

  constructor(){
    this.root.name='Faune terrestre';
    this.root.add(...this.meshes);
  }

  private mark(mesh:T.InstancedMesh,parent:T.Matrix4,tint:number,heat:number){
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

  private animal(here:Chart,a:EarthAnimal,time:number,range:number){
    const {species,state,scale}=a;
    const {height,length,width,chest,neck,coat,belly,legs}=builds[species];
    const site=this.mount(here,a);
    const near=range<48,detail=range<24;
    const boar=species==='boar',slim=species==='gazelle',polar=species==='reindeer',young=scale<.88;
    const id=individuality(a.id),phase=id*PI*2;
    this.tone=.78+.44*id;
    this.bodyHeat=polar?0xffab3d:slim?0xffe574:boar?0xffbf4b:hot;
    // Keep a continuous walk cycle per visible animal. During stance the
    // foot travels backwards in the local frame at the speed of the body.
    const graze=Number(state==='graze'),alarm=Number(state==='alert'),escape=Number(state==='flee');
    let pose=this.poses.get(a.id);
    if(!pose||time<pose.time||time-pose.time>1){
      pose={time,cycle:id,graze,alert:alarm,run:escape,seen:true};
      this.poses.set(a.id,pose);
    }
    const dt=time-pose.time;
    pose.seen=true;
    pose.time=time;
    pose.graze+=(graze-pose.graze)*(1-Math.exp(-dt*(graze?4:11)));
    pose.alert+=(alarm-pose.alert)*(1-Math.exp(-dt*9));
    pose.run+=(escape-pose.run)*(1-Math.exp(-dt*14));
    const {alert,run}=pose;
    const motion=clamp(a.speed*3,0,1);
    const duty=.57-.38*run;
    const reach=height*(.225+.20*run);
    pose.cycle=(pose.cycle+dt*Math.min(3.9,a.speed*duty/(2*reach*scale)))%1;
    const cycle=2*PI*pose.cycle;
    const grazing=pose.graze*(1-.035*(1+sin(2.7*time+phase)));
    const breath=sin(time*2.3+phase);
    const y=height+.008*breath+motion*(run*.076*cos(cycle)+(1-run)*.018*cos(2*cycle))-(state==='rest'?.03:0);
    const cs=cos(a.heading),sn=sin(a.heading);
    const floor=(x:number,z:number)=>near?(site.project((x*cs-z*sn)*scale,(x*sn+z*cs)*scale).y-a.altitude)/scale:0;
    const front=floor(0,-length*.7),rear=floor(0,length*.7);
    const tilt=clamp(Math.atan2(front-rear,1.4*length),-.48,.48);
    const depth=chest*(1+.017*breath);
    const base=this.base;
    this.ellipsoid(base,0,y,0,width,depth,length,coat,tilt,0,hot,this.torso);
    if(!this.thermal&&near)this.ellipsoid(base,0,.026,0,width*2.15,1,length*1.44,0,tilt,0,0,this.shadows);
    if(near){
      if(slim||polar)this.ellipsoid(base,0,y-depth*.43,-.04,.84*width,.57*depth,.60*length,belly,tilt);
      if(boar)this.ellipsoid(base,0,y+depth*.79,-.08,.085,.112,.44,legs,tilt+.1);
      const tail=-.37+(boar?0:run)+.20*sin(time*4+phase);
      this.ellipsoid(base,0,y+.024+rear,length*.95,.054,.143,.05,boar?legs:belly,tail,0,warm);
    }
    for(const side of sides){
      const x=width*.66*side;
      if(slim&&near)this.ellipsoid(base,side*width*.91,y-.045,0,.019,.036,.34,hoof,tilt+.04);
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
        const step=(pose.cycle+(side>0?.5-.39*run:0)+(back?0:.25+.2*run))%1;
        const airborne=clamp((step-duty)/(1-duty),0,1);
        const swing=motion*reach*(step<duty?2*step/duty-1:cos(PI*airborne));
        const lift=motion*sin(PI*airborne)*(.115+.155*run)*height;
        const z=length*.63*end;
        const stance=(1-motion)*side*end*(.045+.052*id);
        const footZ=z+swing+end*.03+stance;
        const ground=floor(x,footZ),footY=ground+.052+lift;
        const rootY=y+(back?rear:front);
        const kneeY=rootY*.47+footY*.53;
        const kneeZ=z+(swing+stance)*.54+(back?.112:-.02)+.52*lift;
        const limbWidth=width*(boar?.46:.34);
        if(near){
          // Shoulder / hindquarter, stifle and hock, then the narrow cannon.
          const joint=z+(back?-.104:.047)+swing*.26;
          const jointY=.70*rootY+.30*footY;
          this.ellipsoid(base,x,rootY-.075,z,width*.46,depth*.94,length*.235,coat,tilt+swing*.53);
          this.bone(base,x,rootY,z,x,jointY,joint,limbWidth*1.13,coat,hot);
          this.bone(base,x,jointY,joint,x,kneeY,kneeZ,limbWidth,coat);
          this.ellipsoid(base,x,kneeY,kneeZ,limbWidth*.66,.049,.043,legs,0,0,warm);
          this.ellipsoid(base,x,footY-.006,footZ-.014,.045,.047,.07,hoof,-.25,0,cool);
          if(!this.thermal&&detail&&lift<.045)
            this.ellipsoid(base,x,ground+.012,footZ,.115,1,.135,0,tilt,0,0,this.shadows);
        }
        this.bone(base,x,near?kneeY:rootY,near?kneeZ:z,x,footY,footZ,limbWidth*(near?.60:1.04),legs,warm);
      }
    }

    // Orient the entire skull around the atlas joint so the eyes, ears,
    // jaw, tusks and antlers follow the same grazing and vigilance poses.
    const startY=y+front+.22*depth,startZ=-length*.71;
    const angle=(boar?-.09+.36*alert:.84+.35*alert-.52*run)+.027*breath;
    const neckAngle=angle*(1-grazing)-(boar?.92:1.19)*grazing;
    const yaw=(.11+.18*alert)*sin(2.1*time+phase);
    const endY=startY+neck*sin(neckAngle),endZ=startZ-neck*cos(neckAngle);
    const size=boar?1.12:slim?.73:species==='ibex'?.82:1;
    const pitch=((boar?-.45:-.32)+.28*alert)*(1-grazing)-1.09*grazing;
    const under=floor(0,endZ-.34*size*cos(pitch));
    const headY=Math.max(under+size*(.115-.34*sin(pitch)),endY);
    const headX=-neck*cos(neckAngle)*sin(yaw);
    this.bone(base,0,startY,startZ,headX,headY,endZ,width*(boar?1.0:.81),polar?belly:coat,hot);
    this.head.makeRotationFromEuler(this.angles.set(pitch,yaw,0,'YXZ'))
      .scale(this.size.setScalar(size)).setPosition(headX,headY,endZ).premultiply(base);
    const p=this.head;
    this.ellipsoid(p,0,0,-.045,.129,.145,.186,coat);
    this.bone(p,0,.001,-.07,0,-.055,-.33,.115,boar?legs:coat,hot);
    this.ellipsoid(p,0,-.058,-.337,.065,.052,.044,boar?0xa57466:hoof,0,0,warm);
    if(detail){
      this.ellipsoid(p,0,-.113,-.201,.074,.035,.121,boar?legs:belly,-.12);
      if(species==='ibex')this.ellipsoid(p,0,-.189,-.144,.049,.105,.042,legs,.33,0,warm);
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

  private track(here:Chart,t:EarthTrack,i:number){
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
    const fade=clamp(t.strength,.05,1);
    const scale=builds[t.species].width*fade;
    this.tone=1;
    for(const side of sides){
      const x=side*scale*.113;
      const z=side*(t.left?.005:-.005);
      this.ellipsoid(this.base,x,.009,z,.101*scale,.005,.258*scale,0x634536,0,0,cold,this.prints);
      if(t.species==='boar')this.ellipsoid(this.base,1.6*x,.008,.068*fade+z,.012*fade,.004,.018*fade,0x634536,0,0,cold,this.prints);
    }
  }

  update(frame:PlanetFrame,snapshot?:EcologyFrame|null){
    this.thermal=frame.thermal;
    for(const pose of this.poses.values())pose.seen=false;
    for(const mesh of this.meshes)mesh.count=0;
    if(snapshot&&frame.agl<240){
      const here=tangent(frame.lat,frame.lon);
      for(const animal of snapshot.animals){
        if(this.torso.count>=herdLimit)break;
        const range=Math.hypot(animal.distance,animal.altitude-frame.altitude);
        if(range<240)this.animal(here,animal,frame.time,range);
      }
      if(frame.onFoot&&frame.agl<12){
        const revision=planetDemRevision();
        if(revision!==this.revision){
          this.revision=revision;
          this.stamps.length=0;
        }
        for(let i=0;i<Math.min(trailLimit,snapshot.tracks.length);i++){
          const track=snapshot.tracks[i];
          if(track.distance<18&&track.strength>0)this.track(here,track,i);
        }
      }
    }
    for(const [id,pose] of this.poses)if(!pose.seen)this.poses.delete(id);
    this.root.visible=false;
    for(const mesh of this.meshes){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      this.root.visible=true;
      if(mesh!==this.shadows)mesh.material=this.thermal?this.heat:mesh===this.torso||mesh===this.prints?this.fur:this.daylight;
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
