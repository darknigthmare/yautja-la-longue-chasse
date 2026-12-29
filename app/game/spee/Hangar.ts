import * as T from 'three';
import {inVivarium,vivarium} from './vivariumPlan';
import { earthSampling } from './earthSampling';
import { START_JD, sunPosition } from './physics';
import { Panels } from './models';
import { Carrier } from './Carrier';
import type { FlagshipHullSpec } from '../systems/flagshipHulls';
import { CLASSIC_HULL } from './hull';
import { clanBlocked, clanDeck, gateOpening } from './clanDeck';
import { clanMoods } from './clanLight';
import type { ClanRooms } from './ClanRooms';

// The outboard lanes are reserved for the docking arms. A pilot can enter
// the central aisle only from the ramp foot, never through a wing or nose.
export function hangarBlocked(x: number, z: number, spec:FlagshipHullSpec=CLASSIC_HULL,
    hatch?:import('./clanDeck').Hatch,underway=false) {
  if (z > 19||underway) return clanBlocked(x, z,clanDeck.body,hatch,underway);
  if (Math.abs(x) > 10 || z < -11) return true;
  if (Math.abs(Math.abs(x) - 2.7) < .96 && Math.abs(z - 17.4) < .83) return true;
  const sections=spec.silhouette.sections,side=Math.abs(x);
  const end=Math.max(7,sections[sections.length-1].z+.5);
  return z<end && z>sections[0].z-.5 && side<spec.dimensions.beam/2+.5 &&
    (z<.64 || side>.83 && (z<7 || side>1.4));
}

export function hangarFloor(x: number, z: number) {
  return Math.abs(x) <= .83 && z >= .64 ? T.MathUtils.clamp((7 - z) / 3, 0, 1) : 0;
}

const steel = 0x455665, bronze = 0xa97b59, blue = 0x7de9ff, gold = 0xffb565;
const iron = 0x263645, charcoal = 0x14202b;

// All dimensions are local to the berth. Its braces, deck, floor lamps
// and launch aperture are fixed fixtures and share two draw calls.
function berth() {
  const b = new Panels();
  b.box(charcoal, 0, -.2, 4, 28, .3, 35);
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 6; j++) {
      const x = i * 3, z = 3*j + .5;
      b.box(!i ? 0x415565 : i%2 ? 0x30414d : 0x354956, x, -.053, z, 2.96, .105, 2.94);
      for (const s of [-1, 1]) b.box(iron, x + s*1.35, 0, z, .065, .012, 2.38);
    }
  }
  for (const [radius, thickness, color] of [[6.5, .15, bronze], [6.8, .045, blue], [5.8, .07, charcoal], [4.5, .04, steel]]) {
    b.add(new T.RingGeometry(radius, radius + thickness, 64).rotateX(-Math.PI/2), color, 0, .009, 0, color === blue);
  }
  for(let i=0;i<80;i++) {
    const a=2*Math.PI*i/80;
    const length=i%5===0?.34:.145;
    b.beam(i%5===0?gold:steel,[6.94*Math.sin(a),.019,6.94*Math.cos(a)],
      [(6.94+length)*Math.sin(a),.019,(6.94+length)*Math.cos(a)],.036,i%5===0);
  }
  for (const s of [-1, 1]) {
    const x = 12.5*s;
    b.box(iron, x, 6, 4, .45, 13, 36);
    b.box(charcoal, x*.92, 1, 4, 1.8, 2, 35);
    b.box(bronze, x*.88, 2.05, 4, .28, .13, 35);
    b.box(steel, x*.88, 4.8, 4, 3.2, .5, 35);
    b.box(gold, x*.75, 4.76, 4, .07, .13, 35, true);
    b.box(charcoal, x*.83, 4.43, 4, 1.65, .25, 35);
    b.box(iron, 1.59*s, .012, 13, .39, .012, 12.4);
    b.box(blue, 1.59*s, .021, 13, .04, .009, 12.4, true);
    b.box(bronze, 5.17*s, .015, 0, .15, .018, 14.7);
    b.box(blue, 5.41*s, .016, 0, .044, .014, 14.7, true);
    for(let i=0;i<6;i++) {
      const z=15.8-i*4.68;
      b.box(charcoal,s*8,.016,z,2.1,.018,1.36);
      for(let j=0;j<10;j++) b.box(steel,s*8,.027,z-.58+j*.127,1.96,.008,.072);
      b.box(gold,s*6.66,.018,z,.078,.016,1.15,true);
      for(let j=0;j<5;j++) b.beam(bronze,[s*4,.014,z-.44+j*.18],[s*4.35,.014,z-.34+j*.18],.05);
    }
    // Pressure lines and suspended gantry rails stay beyond the walkable lanes.
    for(let j=0;j<4;j++) {
      b.add(new T.CylinderGeometry(.13,.13,32,12).rotateX(Math.PI/2),j===1?bronze:steel,s*10.33,2.34+.31*j,4);
      b.box(j%2?iron:charcoal,s*(2.9+j*.27),11.04,4,.21,.4,32);
    }
    for (let i = 0; i < 10; i++) {
      const z = i * 3.6 - 12;
      b.box(steel, s*11.6, 5.75, z, .85, 11.5, .68);
      b.beam(steel, [s*10.5, 2, z], [s*11.55, 6.7, z], .73);
      b.beam(bronze, [s*11.52, 5.8, z], [s*6, 11.5, z], .85);
      b.beam(blue, [s*10.4, 6.28, z], [s*7.26, 9.56, z], .1, true);
      b.box(iron, s*10.91, 6, z, 1.68, .59, 1.11);
      b.box(steel, s*6, 11.38, z, 1.05, 1, 1.06);
      b.beam(steel, [s*5.87, 11.63, z], [0, 11.63, z], .61);
      b.box(blue, 5*s, 11.2, z, 2.83, .1, .2, true);
      b.box(i % 2 ? charcoal : iron, s*11.58, 2.7, z + 1.8, 1.6, 1.6, 2.4);
      b.box(gold, 10.74*s, 2.96, z + 1.8, .08, .08, .84, true);
      b.box(charcoal, s*10.31, 2.8, z, .43,1.54,.21);
      b.box(bronze,s*10.04,2.7,z,.14,.56,.18);
      b.beam(iron,[s*9.38,4.4,z],[s*10.45,3.54,z],.24);
      b.box(iron,s*10.6,1.04,z+1.79,.24,1.6,3.36);
      b.box(steel,s*10.45,1.04,z+1.79,.09,1.41,2.98);
      for(let j=0;j<7;j++) b.box(charcoal,s*10.37,.54+j*.16,z+1.79,.08,.096,2.68);
      b.box(blue,s*10.29,1.81,z+1.79,.08,.066,1.98,true);
      b.box(iron,s*2.7,10.64,z,.46,.54,1.11);
      b.box(blue,s*2.7,10.36,z,.28,.05,.79,true);
      for (let j = 0; j < 5; j++) b.box(charcoal, s*7, .003, z + j*.2, 1.02, .014, .093);
    }
    for (let z = 8; z < 19; z += 1.8) {
      b.beam(blue, [.05*s, .025, z], [.48*s, .025, z + .3], .034, true);
      b.box(bronze, 2*s, .012, z, .38, .013, .11);
    }
    // The aft wall leaves the gate of the clan rooms free.
    b.box(iron, s*6.8, 4, 20.86, 10.4, 8, .48);
    b.box(iron, s*.8, 5.65, 20.86, 1.6, 4.7, .48);
    b.beam(bronze, [s*1.8, 0, 20.39], [s*1.8, 3.3, 20.39], .34);
    b.box(blue, s*1.8, 1.68, 20.17, .08, 3.32, .03, true);
    for (let j = 0; j < 3; j++) {
      const y = 4.1 + j*.55;
      b.beam(bronze, [s*.07, y, 20.49], [s*(j+1)*.52, y + .84, 20.49], .18);
      b.beam(gold, [s*.07, y, 20.37], [s*(j+1)*.52, y + .84, 20.37], .06, true);
    }
    for (let j = 0; j < 3; j++) {
      b.box(steel, s*(3.52 + j*3.1), 4, 20.41, .32, 8, .48);
      b.box(bronze, s*(3.52 + j*3.1), 2.6, 20.12, .43, .32, .29);
    }
    // De-brief stations flank the return path without blocking the spawn.
    b.box(steel, s*2.7, .69, 17.4, .98, 1.38, .84);
    b.box(charcoal, s*2.7, 1.45, 17.4, 1.21, .22, .96);
    b.box(iron, s*2.7, 1.57, 17.4, .99, .035, .76);
    for (let j = -2; j < 3; j++) {
      b.box(j === -1 ? gold : blue, s*(2.7 - .08*j), 1.591, 17.4 + j*.122, .5 + .11*j, .012, .04, true);
      b.box(charcoal, s*2.7, .74 + j*.12, 16.97, .68, .07, .061);
    }
    b.box(blue, s*2.7, 1.34, 16.91, .82, .065, .061, true);
    b.box(bronze, s*9.67, 5.9, -12.64, 3.7, 11.8, .74);
    b.box(blue, s*7.82, 5.7, -12.18, .16, 11.4, .13, true);
    b.beam(steel, [s*7.62, 7.7, -12], [s*4, 10.67, -12], 1.13);
    b.beam(blue, [s*7.55, 7.5, -11.4], [s*4, 10.38, -11.4], .13, true);
  }
  b.box(iron, 0, 12.16, 4, 27, .45, 36);
  b.box(iron, 0, .41, -12.55, 23, .79, .67);
  b.box(gold, 0, .89, -12.47, 21, .06, .48, true);
  b.box(iron, 0, 10.91, 20.82, 25, 6, .54);
  b.box(bronze, 0, 3.36, 20.42, 3.94, .36, .34);
  b.box(blue, 0, 3.36, 20.19, 3.65, .072, .029, true);
  const room=b.build('clan-ship-berth');
  const metal=(room.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material;
  // Panels gives this metal its grain and array texture. Keep the sampler
  // and give the deck a distinct shader, whichever hull is drawn first.
  const grain=metal.onBeforeCompile,key=metal.customProgramCacheKey();
  metal.customProgramCacheKey=()=>key+'-berth';
  metal.onBeforeCompile=function(shader,renderer){
    grain.call(this,shader,renderer);
    shader.vertexShader='varying vec3 bay;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n bay=position;');
    shader.fragmentShader='varying vec3 bay;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float pool=.5+.5*cos(bay.z*1.74533+2.);
      float lane=abs(abs(bay.x)-1.59);
      float hatch=abs(abs(bay.x)-5.41);
      float deck=1.-smoothstep(.06,.32,bay.y);
      diffuseColor.rgb*=.45+.22*pool+.35*(1.-smoothstep(0.,8.,abs(bay.x)));
      float glow=exp(-lane*4.)*step(6.7,bay.z)+exp(-hatch*3.)*step(abs(bay.z),7.);
      diffuseColor.rgb+=deck*vec3(.012,.19,.24)*glow;
    `);
  };
  metal.roughness=.37;
  return room;
}

// Une mâchoire extérieure par semelle de 59 cm, une paire sur le patin
// axial des tricycles. Les lèvres passent au-dessus des 17,4 cm de semelle.
function chocks(side:number,spec:FlagshipHullSpec){
  const b=new Panels();
  for(const {x,z} of spec.anchors.landingPads){
    if(side*x<0)continue;
    b.box(iron,x+side*.47,.094,z,.32,.188,.77);
    b.box(bronze,x+side*.373,.21,z,.28,.052,.716);
    b.box(blue,x+side*.41,.24,z,.053,.016,.64,true);
    for(const d of [-.27,.27]){
      b.add(new T.CylinderGeometry(.043,.043,.038,8),steel,x+side*.56,.2,z+d);
    }
  }
  return b.build('skid-chocks-'+side);
}

function stars() {
  const coords: number[] = [];
  for (let i = 0; i < 700; i++) {
    const x = Math.sin(i*26.44 + 17)*9627, y = Math.cos(i*15.51)*502;
    coords.push(151*(x - Math.floor(x) - .5), 76*(y - Math.floor(y)) - 4, -113);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  const field=new T.Points(geo,new T.PointsMaterial({size:1.3,sizeAttenuation:false,color:0xc3e5ff,depthWrite:false}));
  field.renderOrder=-2;
  return field;
}

const tone=new T.Color();
/** One leaf of the gate, with the chevrons it always wore. */
function gateLeaf(s:number) {
  const b=new Panels();
  b.box(charcoal,s*.76,1.62,20.62,1.5,3.22,.22);
  for(let i=0;i<5;i++)b.beam(steel,[s*.08,.35+i*.6,20.49],[s*1.4,.75+i*.6,20.49],.09);
  b.box(bronze,s*.07,1.62,20.48,.1,3.2,.08);
  b.box(blue,s*.13,1.62,20.47,.02,2.7,.03,true);
  return b.build('clan-gate-'+s);
}

export class Hangar {
  readonly root = new T.Group();
  private carrier?:Carrier;
  private locks:T.Group[];
  private lamp = new T.PointLight(0xff9a5d, 25, 9);
  private skylight=new T.HemisphereLight(0xc9dfff,0x737289,1.36);
  private rim=new T.DirectionalLight(0x9fe0ff,2.7);
  private fill=new T.DirectionalLight(0xffd0a6,1.7);
  private pad=new T.PointLight(0x6ef6ff,33,11);
  private solar=new T.Vector3();
  private shadow=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshBasicMaterial({
    color:0x060a0c,transparent:true,opacity:.63,depthWrite:false,
  }));
  private lights=new T.Group();
  private leaves=[gateLeaf(-1),gateLeaf(1)];
  private aft?:ClanRooms;
  private structure=berth();
  private sky=new T.Group();
  private axes=new T.Matrix3();
  private drift={value:0};
  constructor(scene: T.Scene,maps:{day:T.Texture;night:T.Texture;noise:T.Texture},spec:FlagshipHullSpec=CLASSIC_HULL) {
    this.locks=[chocks(-1,spec),chocks(1,spec)];
    // At 408 km the Earth's limb spans about 140 degrees. The scaled sphere
    // follows the eye, so walking on the deck introduces no local parallax.
    const scale=180/(6371+408);
    const planet=new T.Mesh(new T.SphereGeometry(6371*scale,144,96),new T.ShaderMaterial({
      uniforms:{
        dayMap:{value:maps.day},nightMap:{value:maps.night},noiseMap:{value:maps.noise},
        axes:{value:this.axes},sun:{value:this.solar},cloudOffset:this.drift,
      },
      vertexShader:`
        varying vec3 n,view;
        void main(){
          n=normal;
          vec4 pos=modelMatrix*vec4(position,1.);
          view=cameraPosition-pos.xyz;
          gl_Position=projectionMatrix*viewMatrix*pos;
          gl_Position.z=.99996*gl_Position.w;
        }
      `,
      fragmentShader:`
        uniform sampler2D dayMap,nightMap,noiseMap;
        uniform mat3 axes;
        uniform vec3 sun;
        uniform float cloudOffset;
        const float PI=3.14159265359;
        varying vec3 n,view;
        ${earthSampling}
        void main(){
          vec3 local=normalize(n);
          vec3 dir=normalize(axes*vec3(local.x,dot(local,vec3(0.,.90097,.43382)),dot(local,vec3(0.,.43382,-.90097))));
          vec2 uv=vec2(.5+atan(dir.y,dir.x)/(2.*PI),.5+asin(clamp(dir.z,-1.,1.))/PI);
          float angle=dot(dir,sun);
          float lit=smoothstep(-.13,.14,angle);
          float cover=clouds(uv);
          vec3 day=earthSample(dayMap,uv);
          float ocean=smoothstep(.01,.14,day.b-day.r);
          day=mix(day,day*vec3(.18,.50,.64)+vec3(.003,.018,.062),ocean);
          vec3 cloud=mix(day,vec3(.88,.94,1.),cover);
          vec3 city=earthSample(nightMap,uv)*vec3(1.,.72,.45)*(1.-cover*.82);
          vec3 col=mix(vec3(.002,.006,.02)+city,cloud*(.28+.86*sqrt(max(angle,0.))),lit);
          float rim=pow(clamp(1.-dot(local,normalize(view)),0.,1.),4.);
          vec3 haze=mix(vec3(.008,.048,.125),vec3(.20,.52,.97),lit);
          gl_FragColor=vec4(col+haze*rim+vec3(1.,.32,.08)*exp(-abs(angle)*16.)*(.06+rim),1.);
          #include <colorspace_fragment>
        }
      `,
    }));
    planet.renderOrder=-1;
    planet.position.set(0,-162,-78);
    planet.onBeforeRender=(_renderer,_scene,camera)=>{
      planet.position.set(0,-162,-78).setLength(180).add(camera.position);
      planet.updateMatrixWorld(true);
    };
    const {skylight,rim,fill,pad}=this;
    rim.position.set(6, 9, -8);
    fill.position.set(-5, 4, 9);
    this.lamp.position.set(0, 2.9, 3.69);
    pad.position.set(0, 4, 10);
    this.shadow.rotation.x=-Math.PI/2;
    this.shadow.position.y=.017;
    this.shadow.scale.set(spec.dimensions.beam*.55,spec.dimensions.length*.47,1);
    this.sky.add(stars(),planet);
    this.lights.add(skylight,rim,fill,this.lamp,pad);
    this.structure.add(...this.locks);
    this.root.add(...this.leaves,this.structure,this.sky,this.shadow,this.lights);
    scene.add(this.root);
  }

  // SpaceView uses the carrier from outside, even when the camera is
  // attached to the service platform aft of the hangar cutaway.
  exterior(){this.carrier?.board(false);}

  /** Streaming the full orbital background through the open bay is optional
   * for isolated room previews. The shadow must stay on the flight deck. */
  departure(z:number,opacity:number,outside:boolean,clamps=1) {
    if(!outside&&!this.carrier){
      this.carrier=new Carrier();
      this.root.add(this.carrier.root);
    }
    if(this.carrier)this.carrier.root.visible=!outside;
    this.carrier?.board(!outside);
    this.locks[0].position.x=-.83*(1-clamps);
    this.locks[1].position.x=.83*(1-clamps);
    this.sky.visible=false;
    this.structure.visible=!outside;
    for(const leaf of this.leaves)leaf.visible=!outside;
    this.shadow.visible=!outside&&opacity>0;
    this.shadow.position.z=z;
    this.shadow.material.opacity=.63*opacity;
  }

  update(time:number,jd:number,point:{lat:number;lon:number},landing=false,thrust:number|import('./Propulsion').Jets=0,parts?:import('./starDamage').ShipParts) {
    if(this.carrier?.root.visible)this.carrier.update(time,thrust,landing,parts);
    const {x,y,z}=sunPosition(jd);
    this.solar.set(x,y,z);
    this.drift.value=((jd-START_JD)%15)/15;
    // The deck looks east. Its starboard (+X) points south.
    const lat=point.lat*Math.PI/180,lon=point.lon*Math.PI/180;
    const c=Math.cos(lat),s=Math.sin(lat),u=Math.cos(lon),v=Math.sin(lon);
    this.axes.set(s*u,c*u,-v, s*v,c*v,u, -c,s,0);
    this.lamp.position.set(0,2.9,3.69);this.pad.position.set(0,4,10);
    this.lamp.intensity = 25 + 2.4*Math.sin(time * 2.3);
  }

  /** The rooms of the clan, aft of the gate: `rooms` is built once the hunter stands on the deck. */
  enter(p:{x:number;y?:number;z:number},time:number,camera:T.PerspectiveCamera,tall:number,rooms:()=>ClanRooms,watch?:import('./clanWatch').Watch,
    life?:import('./shipLife').ShipLife,underway=false,arms?:import('./exoArsenal').Loadout,bay?:import('./wildCargo').Bay,noise?:T.Texture) {
    if(!this.aft){this.aft=rooms();this.root.add(this.aft.root);}
    const open=underway?0:gateOpening(p),inside=p.z>clanDeck.gate.z;
    this.leaves.forEach((leaf,i)=>{leaf.position.x=(i?1:-1)*1.46*open;});
    this.aft.update(p,time,camera,tall,watch,life,underway,arms,bay,noise);
    const far=inside&&!open;
    this.structure.visible=!far;this.carrier?.board(true);if(this.carrier)this.carrier.root.visible=!far;
    this.shadow.visible&&=!far;
    // Once the gate closes the two bay lamps are out of sight. Reuse
    // them on fixed overhead tracks at the counters and at the witness.
    if(far){
      const inWing=Math.abs(p.x)>3 && p.z>55 && p.z<68;
      if(inVivarium(p.x,p.z)){
        const v=vivarium,room=p.x>v.left;
        const x=room?T.MathUtils.clamp(p.x,45,88):Math.max(19,p.x),z=room?p.z:v.mid;
        this.lamp.position.set(x+1.6,room?4.6:3.26,z+(room?-2.4:0));
        this.pad.position.set(x-1.6,room?5.4:3.12,z+(room?2.75:0));
      }else if(inWing){
        const x=Math.sign(p.x)*(10.3+6.6*T.MathUtils.smoothstep(Math.abs(p.x),11.2,16)+
          7*T.MathUtils.smoothstep(Math.abs(p.x),17,23)+9*T.MathUtils.smoothstep(Math.abs(p.x),24,33));
        this.lamp.position.set(x+(x>0?1.1:-1.1),3.12,59.9);
        this.pad.position.set(x+(x>0?-1.8:1.8),3.33,63.4);
      }else if(p.z>68){
        this.lamp.position.set(2.15,4,86.75);
        this.pad.position.set(-2.2,4.2,84.8);
      }
    }
    // The same five lights serve every room, so that no material is ever rebuilt on the way.
    const hall=T.MathUtils.smoothstep(p.z,56,68),bridge=T.MathUtils.smoothstep(-p.x,13,23)*(1-hall),room=T.MathUtils.smoothstep(p.z,20,29)*(1-hall)*(1-bridge),home=Math.max(0,1-hall-bridge-room);
    const parts=[[clanMoods.hangar,home],[clanMoods.trophies,room],[clanMoods.bridge,bridge],[clanMoods.hall,hall]] as const;
    const blend=(key:'sky'|'ground'|'key'|'fill',out:T.Color)=>{out.setRGB(0,0,0);for(const [m,k] of parts)if(k)out.add(tone.set(m[key]).multiplyScalar(k));};
    const sum=(key:'dome'|'keyed'|'filled')=>parts.reduce((n,[m,k])=>n+m[key]*k,0);
    blend('sky',this.skylight.color);blend('ground',this.skylight.groundColor);blend('key',this.rim.color);blend('fill',this.fill.color);
    const light=inVivarium(p.x,p.z)?T.MathUtils.smoothstep(p.x,32,49):0;
    this.skylight.intensity=sum('dome')+light*1.25;this.rim.intensity=sum('keyed')+light*1.45;this.fill.intensity=sum('filled')+light*.61;
  }

  dispose() {
    this.aft?.dispose();this.aft=undefined;
    this.carrier?.dispose();
    this.carrier=undefined;
    this.root.removeFromParent();
    this.root.traverse(object => {
      if (object instanceof T.Mesh || object instanceof T.Points) {
        object.geometry.dispose();
        object.material.dispose();
      }
    });
    this.root.clear();
  }
}
