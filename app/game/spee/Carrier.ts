import * as T from 'three';
import {cannonMouths} from './duelSockets';
import { Panels } from './models.ts';
import {partState,type ShipParts} from './starDamage';
import type { Jets } from './Propulsion';

type Point=[number,number,number];
type Ring=Point[];
type Section=[z:number,x:number,y:number,width:number,height:number];
const {sin,cos,PI}=Math;
const TAU=2*PI;
const sides=[-1,1];
const black=0x101c26,iron=0x263947,steel=0x526777,slate=0x374957;
const bronze=0xb0794e,copper=0x845138,brass=0xe0b57d;
const ice=0x7affed,white=0xe3ffff,amber=0xffb664;
const count=32;
const shape=(n:number,power:number)=>Math.sign(n)*Math.abs(n)**power;

// The hull carries over a thousand struts. Stream their transformed box
// vertices into one buffer per finish instead of allocating that many meshes.
class Plating extends Panels {
  private readonly paints=new Map<number,number[]>();
  private readonly cube=new T.BoxGeometry().toNonIndexed();
  private readonly point=new T.Vector3();
  private readonly along=new T.Vector3(0,0,1);
  private readonly axis=new T.Vector3();
  private readonly rotation=new T.Quaternion();
  private readonly transform=new T.Matrix4();

  override beam(color:number,a:Point,b:Point,width:number,lit=false){
    const key=lit?color+0x1000000:color;
    let data=this.paints.get(key);
    if(!data)this.paints.set(key,data=[]);
    const axis=this.axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const d=axis.length();
    this.rotation.setFromUnitVectors(this.along,axis.normalize());
    this.transform.makeRotationFromQuaternion(this.rotation).scale(axis.set(width,width,d));
    this.transform.setPosition((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    const p=this.cube.attributes.position;
    for(let i=0;i<p.count;i++){
      const v=this.point.fromBufferAttribute(p,i).applyMatrix4(this.transform);
      data.push(v.x,v.y,v.z);
    }
  }

  override build(name:string){
    for(const [key,data] of this.paints){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(data,3));
      geo.computeVertexNormals();
      this.add(geo,key&0xffffff,0,0,0,key>0xffffff);
    }
    this.paints.clear();
    this.cube.dispose();
    return super.build(name);
  }
}

// A station is an ellipse, or a chamfered superellipse for pressure hulls.
// All dimensions are metres, measured from the shuttle's cradle.
function station([z,x,y,w,h]:Section,power=.77):Ring {
  return Array.from({length:count},(_,i)=>{
    const a=TAU*i/count;
    return [x+w*shape(cos(a),power),y+h*shape(sin(a),power),z];
  });
}

// Keep seams between the armour courses, including the inside of a duct.
// Only the two ends of a solid loft get a cap.
function join(b:Panels,a:Ring,c:Ring,tint:number,lit=false,from=0,to=count){
  const vertices:number[]=[];
  for(let i=from;i<to;i++){
    const j=i%count,k=(i+1)%count;
    if(a[j]!==a[k])vertices.push(...a[j],...a[k],...c[k]);
    if(c[j]!==c[k])vertices.push(...a[j],...c[k],...c[j]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  b.add(geo,tint,0,0,0,lit);
}

function shell(b:Panels,sections:Section[],tints:number[],power=.77){
  const rings=sections.map(p=>station(p,power));
  const centre=(i:number):Ring=>{
    const [z,x,y]=sections[i];
    return Array(count).fill([x,y,z]);
  };
  join(b,centre(0),rings[0],tints[0]);
  for(let i=1;i<rings.length;i++)join(b,rings[i-1],rings[i],tints[(i-1)%tints.length]);
  join(b,rings.at(-1)!,centre(rings.length-1),tints.at(-1)!);
}

function strip(b:Panels,p:Ring,thickness:number,tint:number,lit=false,from=0,to=count){
  for(let i=from;i<to;i++)b.beam(tint,p[i%count],p[(i+1)%count],thickness,lit);
}

// The exterior portal surrounds the existing berth. No cap or transparent
// plate crosses its sight line. The first transverse bulkhead is aft of it.
function gate(b:Panels,approach:Panels){
  const bore=(z:number):Ring=>Array.from({length:count},(_,i)=>{
    const a=TAU*i/count;
    const scale=1/Math.max(Math.abs(cos(a)),Math.abs(sin(a)));
    return [15*cos(a)*scale,6.6+7.8*sin(a)*scale,z];
  });
  const lip=bore(-12.15);
  const ledge=station([-12.15,0,6.6,20,11.6],.33);
  const mantle=station([-9,0,6,36,19],.54);
  const breast=station([23,0,7,93,39]);
  join(b,bore(23),lip,iron);
  join(b,lip,ledge,bronze);
  join(b,ledge,mantle,slate);
  join(b,mantle,breast,iron);
  strip(b,lip,.34,ice,true);
  strip(b,ledge,.49,black);
  strip(b,mantle,1.3,bronze);
  for(const s of sides){
    for(let i=0;i<4;i++){
      const x=s*(23.5+3.1*i),z=-11.69+i*.54;
      b.beam(black,[x+s*1.95,1,z+.26],[x,6,z+.26],1.22);
      b.beam(black,[x+s*1.95,11,z+.26],[x,6,z+.26],1.22);
      approach.beam(ice,[x+s*1.95,1,z-.48],[x,6,z-.48],.66,true);
      approach.beam(ice,[x+s*1.95,11,z-.48],[x,6,z-.48],.66,true);
    }
    for(let i=0;i<9;i++){
      b.box(black,17.46*s,6.6+(i-4)*1.49,-12.24,2.4,.85,.25);
      b.box(i%2?amber:ice,17.46*s,6.6+(i-4)*1.49,-12.41,1.56,.36,.15,true);
    }
    for(let i=0;i<6;i++){
      const x=s*(2+i*2.15);
      b.box(black,x,-2.62,-12.28,1.52,1.56,.26);
      b.box(amber,x,-2.62,-12.46,1.07,.27,.12,true);
      b.box(steel,x,16.3,-12.26,1.85,2.3,.28);
      b.box(ice,x,16.3,-12.44,1.17,.23,.09,true);
    }
    b.beam(amber,[4*s,22.3,-9.6],[0,19.5,-11.6],.73,true);
    b.beam(amber,[7*s,23.4,-9.3],[0,18.3,-11.9],.4,true);
  }
  for(let i=1;i<=5;i++){
    const t=i/6,z=-9+32*t;
    const edge=station([z,0,6+t,36+57*t,19+20*t],.54+.23*t);
    for(const start of [2,10,18,26]){
      strip(b,edge,2.1,i%2?steel:bronze,false,start,start+4);
    }
  }
}

// The leading edge stays near the bay. The trailing edge sweeps forward
// and rolls up into the two outboard engine housings.
function wing(b:Panels,s:number){
  function rib(t:number,extra=0):Ring{
    const x=20+t*230;
    const y=5+23*t**3-15*sin(PI*t);
    const front=47-49*t**1.4;
    const back=214-126*t**1.56;
    const h=32-11*t+10*t**6;
    const half=(back-front)*.5;
    return Array.from({length:count},(_,i)=>{
      const a=s*TAU*i/count;
      return [s*x,y+(h+extra)*shape(sin(a),.78),half+front-(half+extra)*shape(cos(a),.8)];
    });
  }
  const panels=15;
  join(b,Array(count).fill([s*20,5,124]),rib(0),iron);
  for(let i=0;i<panels;i++){
    const a=i/panels,c=(i+1)/panels;
    join(b,rib(a),rib(c),black);
    const l=rib(a+.002,1.9),r=rib(c-.002,1.9);
    join(b,rib(a),l,slate);
    join(b,l,r,i%4===0?steel:i%2?slate:iron);
    join(b,r,rib(c),iron);
    // Two copper rails wrap each section, without crossing its centre.
    if(i%3===0)strip(b,r,1.32,bronze);
    for(const k of [0,16]){
      const mid=rib(a+.033,2.31)[k];
      const end=rib(c-.009,2.31)[k];
      b.beam(ice,mid,end,1.12,true);
      b.beam(amber,[mid[0],mid[1]-3.4,mid[2]],[end[0],end[1]-3.4,end[2]],.43,true);
    }
    for(const flank of [-1,1]){
      const k=(count+s*flank*6)%count;
      const p=rib(a+.008,2.2)[k],q=rib(c-.008,2.2)[k];
      b.beam(bronze,p,q,1.85);
      const j=(count+s*flank*12)%count;
      b.beam(black,rib(a+.01,2.75)[j],rib(c-.011,2.75)[j],3.7);
      b.beam(i%5?amber:ice,rib(a+.014,4.4)[j],rib(c-.023,4.4)[j],.92,true);
      if(i>3&&i<13){
        const k=(count+s*flank*3)%count;
        const panel=rib(a+.026,2.81);
        const end=(count+k+s*flank)%count;
        b.beam(black,panel[k],panel[end],4.6);
        b.beam(steel,rib(a+.019,5)[k],rib(a+.019,5)[end],1.46);
        b.beam(amber,rib(a+.03,5)[k],rib(a+.03,5)[end],.68,true);
      }
    }
  }
  join(b,rib(1),Array(count).fill([s*250,28,55]),iron);
}

function nacelle(b:Panels,s:number){
  const x=s*246;
  shell(b,[[-10,257*s,21,5,4],[-3,255*s,20,17,14],[18,254*s,21,31,24],
    [53,248*s,22,47,37],[86,x,23,54,44],[124,x,21,52,43],
    [154,x,19,44,37],[168,x,19,32,31]],[bronze,copper,steel,iron,slate,iron,black]);
  // Raised dorsal and ventral scutes break the profile of the housing.
  for(const side of sides){
    shell(b,[[7,255*s,20+side*15,5,3],[53,250*s,22+side*33,24,10],
      [89,x,23+side*40,27,11],[134,x,20+side*35,23,9],
      [161,x,19+side*28,8,2]],[bronze,copper,bronze,steel]);
    b.beam(ice,[250*s,22+side*43,54],[x,23+side*51,89],1.08,true);
    b.beam(ice,[x,23+side*51,89],[x,20+side*44,134],1.08,true);
  }
  for(let i=0;i<6;i++){
    const z=107+8*i,w=54-.18*(z-107),h=46-.17*(z-107);
    const ring=station([z,x,22-.08*(z-107),w,h]);
    strip(b,ring,i%2?1.46:2.1,i%2?black:bronze,false,2,14);
    strip(b,ring,1.49,bronze,false,18,30);
  }
  // Forward scoops and running lights, including port/starboard colours.
  for(const j of sides){
    b.beam(iron,[257*s,21,-10],[274*s,20+j*13,-3],3.8);
    b.beam(ice,[257*s,21,-11.2],[274*s,20+j*13,-5.24],1.42,true);
    b.beam(bronze,[274*s,20+j*13,-3],[287*s,21+j*19,46],4);
    b.beam(black,[290*s,22+j*11,46],[297*s,22+j*11,82],4);
    b.beam(ice,[292*s,22+j*11,46],[299*s,22+j*11,82],1.54,true);
    for(let i=0;i<5;i++){
      const y=22+j*5.2,z=85+i*6;
      b.box(black,297*s,y,z,4.5,8,4.8);
      b.box(i%2?amber:ice,299.3*s,y,z,.9,6.4,1.66,true);
    }
  }
  b.add(new T.SphereGeometry(1.95,10,6),s<0?0xff5847:0x42ff9b,s*281,21,17,true);
}

function spine(b:Panels){
  shell(b,[[23,0,7,93,39],[65,0,10,109,48],[128,0,11,113,54],[174,0,9,98,50],
    [206,0,8,79,41],[222,0,7,66,33]],[iron,slate,steel,iron,black]);
  // Raised command deck and the ventral keel are different silhouettes.
  shell(b,[[5,0,23,11,4],[33,0,39,33,13],[104,0,57,62,18],[138,0,58,60,21],
    [182,0,50,45,19],[199,0,46,19,7]],[bronze,copper,steel,slate,iron]);
  shell(b,[[24,0,-28,6,3],[74,0,-36,36,13],[139,0,-42,33,16],
    [201,0,-31,17,5]],[steel,iron,copper]);
  for(const s of sides){
    shell(b,[[22,s*14,28,2,2],[77,s*28,62,6,9],[142,s*39,69,9,17],
      [193,s*24,61,4,10],[210,s*18,47,1,1]],[bronze,steel,bronze,iron]);
    b.beam(brass,[s*28,71,77],[s*39,86,142],1.2);
    b.beam(ice,[s*39,86,142],[s*24,71,193],1.1,true);
    b.beam(black,[s*38,50,180],[s*6,39,205],8);
    b.beam(amber,[s*38,50,184],[s*6,39,209],2.08,true);
    // Long stepped arcades break up the large lateral faces.
    for(let i=0;i<15;i++){
      const t=i/14,x=s*(22+66*t),y=31-12*t*t,z=221-32*t*t;
      b.box(black,x,y,z,4.4,6,4.2);
      for(const row of [-1,1])b.box((i+row)%4?ice:amber,x,y+row*1.41,z+2.18,3.54,.8,.42,true);
      b.box(bronze,x,13-y,z,3.95,6,4.6);
      b.box(amber,x,13-y,z+2.38,1.81,1.5,.4,true);
    }
    for(let i=0;i<8;i++){
      const t=i/7,x=s*(26+52*t),y=21+3*sin(t*PI),z=5+23*t;
      b.beam(black,[x,y,z],[x+5*s,y+.4,z+2.7],4.24);
      b.beam(ice,[x,y,z-2.6],[x+4*s,y+.24,z-.44],1.44,true);
    }
    for(let i=0;i<7;i++){
      const x=s*(4+i*3.48),y=50-.31*i,z=197-.7*i;
      b.box(black,x,y,z,3.3,5.6,3);
      b.box(ice,x,y,z+1.6,2.84,2.17,.54,true);
    }
    for(let i=0;i<5;i++){
      const x=s*(3.25+3.4*i);
      b.box(black,x,46,28+1.4*i,3.19,7,5.7);
      b.box(amber,x,46,24.78+1.4*i,2.92,2.24,1.16,true);
    }
  }
  // Bakelite service panel and a three-notch motif above the centreline.
  shell(b,[[218,0,8,15,28],[225,0,9,13,22],[227,0,10,7,17]],[steel,iron]);
  for(const s of sides)for(let i=0;i<3;i++){
    const y=19-7*i;
    b.beam(bronze,[s*9,y+6,226],[0,y,227],2.65);
    b.beam(i===1?amber:ice,[s*9,y+6,227.5],[0,y,228.58],1.15,true);
  }
  for(const y of [59,66,73]){
    const z=181-(y-59)*1.69;
    b.beam(black,[-16,y,z],[16,y,z],5.2);
    b.beam(ice,[-13,y,z+2.88],[13,y,z+2.88],1.26,true);
  }
  for(let i=0;i<9;i++){
    const z=75+11*i,y=z<112?70+(z-75)*.18:77-Math.max(0,z-142)*.24;
    b.box(black,0,y,z,39,4,7);
    b.box(i%3?steel:bronze,0,y+2,z-3,42,3.4,2.5);
    b.box(ice,0,y+2.2,z+1.63,27,.56,.59,true);
  }
}

const engines:Section[]=[];
for(const s of sides){
  engines.push([158,s*246,19,32,32],[215,s*38,6,21,21],[170,s*142,-6,12,12]);
}

function nozzle(b:Panels,[z,x,y,r]:Section){
  const ring=(d:number,w:number)=>station([z+d*r,x,y,r*w,r*w],1);
  // Nested ceramic throat, bronze shroud and recessed emitter.
  const a=ring(-.5,1.09),base=ring(.24,1.13),rim=ring(.55,.98);
  const lip=ring(.55,.84),throat=ring(.36,.66);
  join(b,a,base,steel);
  join(b,base,rim,iron);
  join(b,rim,lip,bronze);
  join(b,lip,throat,black);
  strip(b,base,.058*r,black);
  strip(b,rim,.043*r,brass);
  strip(b,ring(.482,.77),.041*r,ice,true);
  b.add(new T.RingGeometry(.47*r,.666*r,count),0x198b99,x,y,z+.36*r,true);
  b.add(new T.RingGeometry(.28*r,.47*r,count),ice,x,y,z+.36*r,true);
  b.add(new T.CircleGeometry(.28*r,count),white,x,y,z+.36*r,true);
  const inner=ring(.562,.88),outer=ring(.562,1.0),cap=ring(.24,1.143);
  for(let i=0;i<count;i+=2){
    b.beam(steel,cap[i],outer[i],.091*r);
    b.beam(i%4?ice:amber,inner[i],outer[i],.047*r,true);
  }
}

// There are six aft drives. The other banks sit on the two nacelles,
// leaving the ship's central launch and docking corridor entirely free.
const axis=new T.Vector3(0,0,1);
type Bank=keyof Jets;
function port(bank:Bank,sign:number,x:number,y:number,z:number,r:number){
  const direction=bank==='cruise'?new T.Vector3(0,0,sign):bank==='side'?
    new T.Vector3(-sign,0,0):new T.Vector3(0,-sign,0);
  const rotation=new T.Quaternion().setFromUnitVectors(axis,direction);
  const transform=new T.Matrix4().compose(new T.Vector3(x,y,z),rotation,new T.Vector3(r,r,r));
  return {bank,sign,x,y,z,r,rotation,transform};
}
const ports=engines.map(([z,x,y,r])=>port('cruise',1,x,y,z+.41*r,r));
for(const s of sides){
  ports.push(port('cruise',-1,s*257,21,-12.15,10.6));
  for(const z of [77,112])ports.push(port('side',-s,s*299.85,22,z,8));
  for(const up of sides)ports.push(port('thrust',-up,s*246,23+up*52,89,11));
}

function jets(){
  const geo=new T.CylinderGeometry(.13,.74,1,24,1,true).rotateX(PI/2).translate(0,0,.5);
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    uniforms:{clock:{value:0},power:{value:0}},
    vertexShader:`
      varying vec2 plume,drive;
      void main(){
        plume=uv;
        drive=instanceColor.rg;
        vec3 p=position;
        p.z*=.18+drive.x*2.7;
        p.xy*=.65+.35*drive.x;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float clock;
      varying vec2 plume,drive;
      void main(){
        float fade=pow(1.-plume.y,1.7);
        float jet=.85+.15*sin(plume.y*31.-clock*10.+sin(plume.x*50.2655));
        vec3 tint=mix(vec3(.035,.26,1.),vec3(.17,1.,.73),fade);
        tint=mix(tint,mix(vec3(.96,.15,.02),vec3(1.,.82,.38),fade),drive.y);
        gl_FragColor=vec4(tint,jet*fade*(.085+.43*drive.x));
        #include <colorspace_fragment>
      }`,
  });
  mat.forceSinglePass=true;
  const mesh=new T.InstancedMesh(geo,mat,ports.length);
  mesh.count=engines.length;
  for(let i=0;i<mesh.count;i++)mesh.setMatrixAt(i,ports[i].transform);
  mesh.setColorAt(0,new T.Color(0,0,0));
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.visible=false;
  mesh.name='carrier-exhaust';
  mesh.frustumCulled=false;
  return mesh;
}

export class Carrier {
  readonly root=new T.Group();
  private readonly plume=jets();
  private readonly drive=new T.Color();
  private readonly approach={value:0};
  /** 1 while someone stands aboard: the hull shell then leaves the rooms aft of the hangar clear. */
  private readonly aboard={value:0};
  private readonly clock=this.plume.material.uniforms.clock;

  constructor(){
    const b=new Plating(),guides=new Panels();
    gate(b,guides);
    // Recessed plasma tubes above the approach chevrons, clear of the airlock.
    const [x,y,z]=cannonMouths.carrier;
    for(const s of sides){
      const tube=(r:number,length:number,depth:number,colour:number,open=false)=>
        b.add(new T.CylinderGeometry(r*.96,r,length,16,1,open).rotateX(Math.PI/2),colour,x*s,y,z+depth);
      tube(1.7,6,6.1,iron);
      tube(1.22,5,3.8,black);
      for(let i=0;i<5;i++)tube(1.26+i*.08,.31,1.3+.68*i,i%2?steel:bronze,true);
      tube(.99,1.45,.725,steel,true);
      b.add(new T.CircleGeometry(.82,18).rotateY(Math.PI),ice,x*s,y,z+.38,true);
      b.add(new T.RingGeometry(.98,1.18,20).rotateY(Math.PI),bronze,x*s,y,z);
    }
    spine(b);
    for(const s of sides){
      wing(b,s);
      nacelle(b,s);
    }
    for(const engine of engines)nozzle(b,engine);
    for(const p of ports.slice(engines.length)){
      const {x,y,z,r,rotation}=p;
      b.add(new T.CylinderGeometry(r*.88,r,r*.44,16).rotateX(PI/2).translate(0,0,-r*.23)
        .applyQuaternion(rotation),iron,x,y,z);
      b.add(new T.RingGeometry(r*.62,r*.86,16).applyQuaternion(rotation),bronze,x,y,z);
      b.add(new T.RingGeometry(r*.52,r*.61,16).applyQuaternion(rotation),p.bank==='cruise'?amber:ice,x,y,z,true);
    }
    const hull=b.build('carrier-hull'),runway=guides.build('carrier-guidance');
    // Both orbital views share this hull. A texture-free material keeps
    // the solar atlas free of renderer-owned environment lookup tables.
    const body=hull.children[0] as T.Mesh<T.BufferGeometry,T.Material>;
    const metal=new T.MeshPhongMaterial({vertexColors:true,specular:0x374957,shininess:27});
    body.material.dispose();
    body.material=metal;
    // Shallow machining grooves are anchored to the model, so they also
    // survive the solar viewer's moving origin and metre-to-view scaling.
    metal.onBeforeCompile=shader=>{
      shader.uniforms.aboard=this.aboard;
      shader.vertexShader='varying vec3 plate;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n plate=position;');
      shader.fragmentShader=`varying vec3 plate;uniform float aboard;
        float skinHash(vec2 q){
          vec3 a=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
          a+=dot(a,a.yzx+33.33);
          return fract((a.x+a.y)*a.z);
        }
        float skinGrain(vec2 q){
          vec2 n=floor(q),p=fract(q);p=p*p*(3.-2.*p);
          return mix(mix(skinHash(n),skinHash(n+vec2(1.,0.)),p.x),
                     mix(skinHash(n+vec2(0.,1.)),skinHash(n+1.),p.x),p.y);
        }
        float plateRidge=0.;
      `+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(aboard*plate.z>21.)discard;
        vec2 st=vec2(plate.z*.091+plate.y*.041,abs(plate.x)*.063+plate.y*.026);
        vec2 fw=max(fwidth(st),vec2(.0001));
        vec2 d=abs(fract(st)-.5);
        vec2 seam=(1.-smoothstep(vec2(.005),.007+fw,d))*(1.-smoothstep(vec2(.03),vec2(.35),fw));
        float tile=fract(sin(dot(mod(floor(st+.5),32.),vec2(17.2,91.3)))*461.21);
        diffuseColor.rgb*=.88+.12*tile-.36*max(seam.x,seam.y);
        // Metre-sized outer plating and hairline fasteners. Only the near
        // view pays for the smaller detail. Fades before the Nyquist limit.
        vec3 dx=dFdx(plate),dy=dFdy(plate);
        float px=max(length(dx),length(dy));
        vec3 axis=abs(cross(dx,dy));
        vec2 face=axis.y>max(axis.x,axis.z)?plate.xz:(axis.x>axis.z?plate.zy:plate.xy);
        float fade=1.-smoothstep(.06,.38,px);
        if(fade>0.){
          vec2 local=vec2(abs(face.x),face.y);
          local.y+=.21*local.x+.76*sin(local.x*.13);
          vec2 cell=local/vec2(7.84,3.69);
          cell.x+=.32*mod(floor(cell.y),3.);
          float seed=skinHash(floor(cell));
          vec2 edge=min(fract(cell),1.-fract(cell))*vec2(7.84,3.69);
          float bevel=min(min(edge.x,edge.y),(edge.x+edge.y-.42)*.707);
          float joinery=1.-smoothstep(.009,.021+px,abs(bevel));
          float lip=1.-smoothstep(.02,.031+px,abs(bevel-.034));
          float detail=1.-smoothstep(.012,.065,px);
          float bolt=length(edge-vec2(.363,.26));
          float seat=1.-smoothstep(.023,.036+px,bolt);
          float stud=1.-smoothstep(.012,.018+px,bolt);
          vec2 mill=local*vec2(4.5,73.)+seed;
          float grain=skinGrain(local*1.6)*.64+skinGrain(local*6.7)*.36;
          float wear=(skinGrain(mill)-.5)*detail;
          float scale=.82+.17*seed+.15*grain+.14*wear;
          diffuseColor.rgb*=mix(1.,scale-.51*joinery+.17*lip+detail*(.61*stud-.68*seat),fade);
          diffuseColor.rgb+=vec3(.034,.026,.014)*fade*lip*grain*detail;
          plateRidge=fade*(.003*grain-.017*joinery+.007*lip+detail*(.005*stud-.006*seat+.0014*wear));
        }
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 a=-dFdx(vViewPosition),b=-dFdy(vViewPosition),r=cross(b,normal),q=cross(normal,a);
        float det=dot(a,r);
        vec3 slope=sign(det)*(dFdx(plateRidge)*r+dFdy(plateRidge)*q);
        normal=normalize(normal-slope/max(abs(det),.0000001));
      `);
    };
    const markers=(runway.children[0] as T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>).material;
    markers.onBeforeCompile=shader=>{
      shader.uniforms.clock=this.clock;
      shader.uniforms.aboard=this.aboard;
      shader.uniforms.landing=this.approach;
      shader.vertexShader='varying float lane,stern;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n lane=abs(position.x);stern=position.z;');
      shader.fragmentShader='varying float lane,stern; uniform float clock,landing,aboard;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(aboard*stern>21.)discard;
        float wave=pow(.5+.5*cos(clock*6.+lane*.51),3.);
        diffuseColor.rgb=mix(vec3(.41,.19,.035),vec3(.17,1.,.83)*(.22+wave),landing);
      `);
    };
    this.root.name='clan-ship-carrier';
    this.root.add(hull,runway,this.plume);
  }

  update(time:number,command:number|Jets,landing:boolean,parts?:ShipParts){
    this.clock.value=time%4096;
    const plume=this.plume;
    plume.count=0;
    for(const port of ports){
      const demand=typeof command==='number'?(port.bank==='cruise'?command:0):command[port.bank];
      const part=Math.abs(port.x)<60?'keel':port.x<0?'port':'starboard';
      const condition=parts?partState(parts[part]):'whole';
      const strength=T.MathUtils.clamp(demand*port.sign,0,1)*(condition==='out'?0:condition==='damaged'?.55:1);
      if(strength<.016)continue;
      plume.setMatrixAt(plume.count,port.transform);
      plume.setColorAt(plume.count++,this.drive.setRGB(strength,Number(port.bank==='cruise'&&port.sign<0),0));
    }
    plume.visible=plume.count>0;
    if(plume.visible)plume.instanceMatrix.needsUpdate=plume.instanceColor!.needsUpdate=true;
    plume.material.uniforms.power.value=T.MathUtils.clamp(typeof command==='number'?command:command.cruise,0,1);
    this.approach.value=Number(landing);
  }

  /** Clears the hull aft of the gate for the rooms, or closes it again for the views from space. */
  board(on:boolean){this.aboard.value=Number(on);}

  dispose(){
    this.root.removeFromParent();
    this.root.traverse(node=>{
      if(node instanceof T.InstancedMesh)node.dispose();
      if(node instanceof T.Mesh){
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    this.root.clear();
  }
}
