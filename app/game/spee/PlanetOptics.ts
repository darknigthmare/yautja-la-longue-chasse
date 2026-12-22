import * as T from 'three';
import type {ShuttleFrame} from './ShuttleView';
import {spacePanel} from './SpacePanel';
import type {FlagshipHullSpec} from '../systems/flagshipHulls';
import {CLASSIC_HULL,pilotEye} from './hull';
import { Panels } from './models';
import type { PlanetFrame } from './planetFrame';

// A brushed finish bonded to the rigid joints. Fade its grooves below
// pixel scale so they cannot strobe on the distant scout.
function brushedMetal(material:T.MeshStandardMaterial) {
  material.customProgramCacheKey=()=>'planet-scout-alloy';
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 alloyPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      alloyPoint=position;
    `);
    shader.fragmentShader='varying vec3 alloyPoint;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float cut=dot(alloyPoint,vec3(197.,689.,421.));
        float finish=sin(cut+.34*sin(cut*1.72))*(1.-smoothstep(.42,2.9,fwidth(cut)));
        float facet=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
        diffuseColor.rgb*=1.+.09*finish+.23*pow(clamp(facet,0.,1.),3.);
      `).replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.085*finish,.25,.78);
      `);
  };
}

// Alternate material for the existing articulated model. Keep the original
// materials alive so switching vision never rebuilds or duplicates geometry.
export class PlanetOptics {
  private readonly originals=new Map<T.Mesh,T.Material>();
  private readonly lens:T.ShaderMaterial;
  private active=false;
  constructor(actor:T.Group,wearer:boolean,borrowed?:T.Group) {
    for(const root of borrowed?[actor,borrowed]:[actor])root.traverse(mesh=>{
      if(!(mesh instanceof T.Mesh)||!mesh.geometry.hasAttribute('color'))return;
      this.originals.set(mesh,mesh.material);
      if(wearer&&mesh.material instanceof T.MeshStandardMaterial)brushedMetal(mesh.material);
    });
    this.lens=new T.ShaderMaterial({
      vertexColors:true,transparent:true,
      uniforms:{heat:{value:wearer?.87:.43},thermal:{value:false},cloak:{value:0},clock:{value:0}},
      vertexShader:`
        varying vec3 tint;
        varying float facing;
        varying vec3 view;
        void main(){
          view=(modelViewMatrix*vec4(position,1.)).xyz;
          facing=clamp(dot(normalize(normalMatrix*normal),normalize(-view)),0.,1.);
          tint=color;
          gl_Position=projectionMatrix*vec4(view,1.);
        }`,
      fragmentShader:`
        varying vec3 tint;
        varying float facing;
        varying vec3 view;
        uniform float heat,cloak,clock;
        uniform bool thermal;
        void main(){
          float edge=pow(1.-facing,2.);
          float light=dot(tint,vec3(.3,.55,.15));
          if(thermal){
            float energy=clamp(heat*(.49+.43*facing)+light*.52,0.,1.);
            vec3 c=mix(vec3(.24,.008,.025),vec3(1.,.154,.019),smoothstep(.15,.55,energy));
            c=mix(c,vec3(1.,1.,.4),smoothstep(.56,1.,energy));
            gl_FragColor=vec4(c,1.);
          }else{
            // Lightweight cloak. A travelling edge glints on the actual
            // silhouette without sampling a second full-screen render.
            float distort=sin(view.x*14.+clock)*.025+sin(dot(view,vec3(9.,4.,11.)))*.023;
            float band=fract(view.y*.55+clock*.82+distort);
            float glint=1.-smoothstep(.004,.045,abs(band-.46));
            float shimmer=sin(21.*view.x+17.*view.y+view.z*4.-clock*4.)*.5+.5;
            float fringe=.024+.31*edge+.22*glint;
            float wipe=smoothstep(.03,.94,cloak+(.5-shimmer)*cloak*(1.-cloak));
            vec3 spectral=mix(vec3(.12,.48,.59),vec3(.39,.92,1.),shimmer);
            vec3 c=mix(tint,spectral+glint*.25,wipe);
            gl_FragColor=vec4(c,mix(1.,fringe,wipe));
          }
          #include <colorspace_fragment>
        }`,
    });
  }

  update(thermal:boolean,cloak:number,time:number) {
    const active=thermal||cloak>0;
    if(active!==this.active){
      this.active=active;
      for(const [mesh,material] of this.originals) mesh.material=active?this.lens:material;
    }
    const u=this.lens.uniforms;
    u.thermal.value=thermal;
    u.cloak.value=cloak;
    u.clock.value=time%1000;
  }

  dispose() {
    this.update(false,0,0);
    this.originals.clear();
    this.lens.dispose();
  }
}

// The chart and numeric telemetry live in the global HUD. The physical
// instrument shows attitude, motion, clearance and gear travel without text.
export class PlanetConsole {
  private readonly eye:T.Vector3;
  private dial?:ReturnType<typeof spacePanel>;
  readonly root=new T.Group();
  private readonly glass=new T.ShaderMaterial({
    uniforms:{mint:{value:new T.Color()},amber:{value:new T.Color()},orbital:{value:null as T.Texture|null},swap:{value:0},pitch:{value:0},bank:{value:0},heading:{value:0},power:{value:0},clearance:{value:0},gear:{value:0},brake:{value:0},entry:{value:0},sweep:{value:0},charge:{value:1}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=(uv-.5)*vec2(8.,2.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D orbital;
      uniform float swap;
      uniform float pitch,bank,heading,power,clearance,gear,brake,entry,sweep,charge;
      uniform vec3 mint,amber;
      float line(float d,float width){return 1.-smoothstep(width,width+max(.012,fwidth(d)),abs(d));}
      void main(){
        vec2 p=coord;
        vec2 a=abs(p);
        vec3 c=vec3(.004,.014,.025);
        float r=length(p);
        // The amber datum belongs to the airframe. Roll the horizon and
        // ladder around its centre, keeping the display parallel to the seat.
        vec2 level=mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*p;
        float h=level.y+clamp(pitch*1.73,-.72,.72);
        if(r<.812){
          c=h>0.?vec3(.015,.139,.256):vec3(.18,.062,.025);
          c+=line(h,.012)*mint;
          c+=line(fract(h*3.2)-.5,.022)*.44*step(abs(level.x),.24);
        }
        c+=line(r-.835,.014)*vec3(.3,.71,.76);
        if(sweep>0.){
          c+=line(r-.71*sweep,.014)*mint*(1.-sweep);
          float x=(a.x-.95)*3.2;
          if(x>0.&&x<1.&&a.y<.35)
            c+=line(a.y-.26,.056)*step(.21,fract(x*6.))*step(x,charge)*mix(amber,mint,step(.25,charge));
        }
        c+=line(a.y,.018)*step(.18,a.x)*step(a.x,1.1)*amber;
        c+=line(r-.075,.017)*amber;
        if(a.x>1.3&&a.x<3.7){
          float t=(a.x-1.3)/2.4;
          float ticks=step(.24,fract(t*12.));
          float amount=p.x<0.?clearance:power;
          vec3 tone=p.x<0.?mix(mint,amber,smoothstep(.71,.95,clearance)):mix(mint,amber,brake);
          if(a.y<.34) c+=tone*ticks*mix(.066,1.,step(t,amount));
          if(p.y<-.56) c+=line(p.y+.66,.033)*mix(.09,1.,step(t,gear))*mint;
          float tick=fract((p.x-heading*2.)*3.);
          if(p.y>.46&&p.y<.75) c+=.38*line(tick-.5,.03)*mint;
        }
        c+=mix(amber,vec3(1.,.049,.005),entry)*entry*line(a.y-.914,.039)*step(.3,fract(p.x*3.4));
        // One illuminated surface throughout the transfer. Each row
        // changes its source once, without shrinking either interface.
        if(swap>0.){
          vec2 uv=p/vec2(8.,2.)+.5;
          float y=1.-uv.y;
          float reveal=smoothstep(y,y+.07,swap*1.07);
          c=mix(c,texture2D(orbital,uv).rgb,reveal);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  constructor(private readonly spec:FlagshipHullSpec=CLASSIC_HULL) {
    this.root.name='planet-console';
    this.eye=new T.Vector3().copy(pilotEye(spec));
    const {palette,cockpit:{displays}}=spec;
    const u=this.glass.uniforms;
    u.mint.value.set(displays[1]);u.amber.value.set(displays[0]);
    const b=new Panels();
    b.box(new T.Color(palette.hull).getHex(),0,0,-.046,1.64,.45,.082);
    b.box(new T.Color(palette.plate).getHex(),0,0,-.091,1.71,.31,.12);
    for(const s of [-1,1]){
      b.box(new T.Color(palette.trim).getHex(),0,s*.22,-.027,1.52,.021,.023);
      b.box(u.mint.value.getHex(),s*.79,0,0,.013,.26,.011,true);
      for(let i=0;i<4;i++) b.box(0x8db6bc,s*(.634+.03*i),-.208,-.008,.016,.024,.021);
    }
    const screen=new T.Mesh(new T.PlaneGeometry(1.51,.376),this.glass);
    screen.name='planet-attitude';
    this.root.add(b.build('instrument-frame'),screen);
    this.root.position.set(0,-.456,-1.23).add(this.eye);
    this.root.rotation.x=-.312;
  }
  update(f:Pick<ShuttleFrame,'time'|'heading'|'pitch'|'roll'|'onFoot'|'third'|'agl'|'altitude'|'orbital'|'recall'|'entryHeat'|'scan'|'mask'|'charge'>,
    aspect:number,power:number,gear:number,brake:number) {
    this.root.visible=!f.onFoot&&!f.third||!!f.recall?.seat;
    if(!this.root.visible) return;
    const u=this.glass.uniforms;
    const orbit=f.orbital,swap=orbit?T.MathUtils.smoothstep(f.altitude,161_000,219_000):0;
    u.swap.value=swap;
    if(orbit&&swap>0){
      if(!this.dial){
        this.dial=spacePanel(this.spec);
        this.root.add(this.dial.root);
        u.orbital.value=this.dial.map;
      }
      this.dial.update(f,orbit.helm,true,aspect,orbit.power);
      this.dial.root.visible=false;
    }
    const compact=Math.min(.84,aspect*.92);
    this.root.scale.set(T.MathUtils.lerp(Math.min(1,aspect*.87),1.25/1.51*compact,swap),
      T.MathUtils.lerp(1,.2344/.376*(.78+.22*compact),swap),1);
    // Convert the camera-relative orbital dial to the fixed seat pose.
    const co=Math.cos(.075),si=Math.sin(.075);
    this.root.position.set(0,T.MathUtils.lerp(-.456,-.493*co-1.17*si,swap),
      T.MathUtils.lerp(-1.23,.493*si-1.17*co,swap)).add(this.eye);
    this.root.rotation.x=T.MathUtils.lerp(-.312,-.39,swap);
    u.pitch.value=f.pitch;
    u.bank.value=f.roll??0;
    u.heading.value=f.heading;
    u.power.value=power;
    u.clearance.value=1-T.MathUtils.smoothstep(f.agl,3,90);
    u.gear.value=gear;
    u.brake.value=brake;
    u.entry.value=f.entryHeat??0;
    u.sweep.value=f.scan&&f.mask!==false?.04+.96*((f.time*1.6)%1):0;
    u.charge.value=T.MathUtils.clamp((f.charge??100)/100,0,1);
  }
  dispose(){
    this.dial?.map.dispose();
  }
}

// Narrow ribbons tied to the air-relative velocity. Each is a native
// three-dimensional strip in the bow flow, with no HUD or full-screen pass.
function plasmaThreads(){
  const geometry=new T.InstancedBufferGeometry();
  geometry.instanceCount=104;
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -1,0,0,1,0,0,-1,.49,0,1,.49,0,-1,1,0,1,1,0,
  ],3));
  geometry.setIndex([0,2,1,1,2,3,2,4,3,3,4,5]);
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{amount:{value:0},clock:{value:0},vertical:{value:0},speed:{value:0}},
    vertexShader:`
      uniform float amount,clock,vertical,speed;
      varying vec2 trail;
      varying float flash;
      float hash(float n){return fract(sin(n*71.37)*43758.54);}
      void main(){
        float id=float(gl_InstanceID)+1.;
        float seed=hash(id);
        float angle=id*2.399963;
        float age=fract(seed+clock*(.74+1.4*speed+.37*hash(id+8.)));
        float along=position.y;
        float t=age+.044*(along-.5)*(1.+speed*2.);
        vec2 radial=vec2(cos(angle),sin(angle));
        vec2 side=vec2(-radial.y,radial.x);
        float width=1.9+5.23*sqrt(smoothstep(.0,.37,t))+t*1.82+hash(id+3.);
        vec2 v=radial*width+side*(.056*position.x+.14*sin(t*16.+id));
        vec3 point=vec3(v,mix(-7.8,-4.95,vertical)+t*(15.+speed*17.));
        point.y*=mix(.53,1.,vertical);
        flash=amount*smoothstep(0.,.115,age)*(1.-smoothstep(.26,.9,age))*(.21+.53*seed);
        trail=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec2 trail;
      varying float flash;
      void main(){
        float a=(1.-abs(trail.x))*sin(3.14159265*trail.y)*flash;
        gl_FragColor=vec4(mix(vec3(1.,.809,.35),vec3(1.,.069,.004),trail.y),a);
        #include <colorspace_fragment>
      }`,
  });
  const result=new T.Mesh(geometry,material);
  result.name='planet-plasma-threads';
  result.frustumCulled=false;
  material.forceSinglePass=true;
  return result;
}

// One open shell, entrained along the velocity vector. A vertical descent
// lights the underside and trails upwards while horizontal flight sweeps aft.
const aft=new T.Vector3(0,0,1);
export class EntryWake {
  private readonly threads=plasmaThreads();
  readonly shell=new T.Mesh(
    new T.CylinderGeometry(1,1,1,48,32,true).rotateX(Math.PI/2).translate(0,0,.5),
    new T.ShaderMaterial({
      depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,
      uniforms:{heat:{value:0},clock:{value:0},vertical:{value:0}},
      vertexShader:`
        uniform float heat,clock,vertical;
        varying float along;
        varying vec2 azimuth;
        void main(){
          float t=position.z;
          along=t;
          azimuth=position.xy;
          float width=1.2+5.25*sqrt(smoothstep(0.,.31,t))+t*1.34;
          float ripple=sin(dot(position.xy,vec2(12.,15.))+t*17.-clock*5.)*t*.13;
          vec3 point=vec3(position.xy*width*(1.+ripple),mix(-7.3,-4.7,vertical)+t*(17.+heat*15.));
          point.y*=mix(.53,1.,vertical);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
        }`,
      fragmentShader:`
        uniform float heat,clock;
        varying float along;
        varying vec2 azimuth;
        void main(){
          float t=along;
          float roll=dot(azimuth,vec2(29.,34.));
          float eddy=sin(roll*.4-t*36.+clock*8.);
          float strand=.5+.5*sin(roll*1.7+t*14.-clock*3.+eddy*.84);
          float trail=pow(strand,4.)*max(0.,1.-t);
          float bow=1.-smoothstep(.18,.48,t);
          float fade=smoothstep(.0,.13,t)*(1.-smoothstep(.29,1.,t));
          float alpha=(.14+.27*bow+.36*trail+.06*eddy)*heat*fade;
          vec3 glow=mix(vec3(1.,.049,.004),vec3(1.,.62,.16),bow*.61+trail*.29+.08*heat);
          gl_FragColor=vec4(glow,alpha);
          #include <colorspace_fragment>
        }`,
    }),
  );
  constructor(){
    this.shell.name='planet-entry-wake';
    this.shell.add(this.threads);
    this.shell.visible=false;
    this.shell.frustumCulled=false;
    this.shell.material.forceSinglePass=true;
  }
  update(f:PlanetFrame,ship:T.Group,vx:number,climb:number,vz:number){
    const heat=f.onFoot?0:T.MathUtils.clamp(f.entryHeat??0,0,1);
    const hull=ship.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
    if(hull.material.isMeshStandardMaterial){
      hull.material.emissive.setHex(0xff4312);
      hull.material.emissiveIntensity=heat*.34;
    }
    const {shell}=this;
    shell.visible=heat>.008;
    if(!shell.visible)return;
    const u=shell.material.uniforms;
    u.heat.value=heat;
    u.clock.value=f.time%1000;
    const direction=shell.position.set(-vx,-climb,-vz);
    if(direction.lengthSq()<1e-8)direction.set(0,1,0);
    direction.normalize();
    u.vertical.value=Math.abs(direction.y);
    const stream=this.threads.material.uniforms;
    this.threads.visible=heat>.041;
    stream.amount.value=heat;
    stream.vertical.value=u.vertical.value;
    stream.speed.value=T.MathUtils.smoothstep(Math.hypot(vx,vz,climb),250,8200);
    stream.clock.value=u.clock.value;
    shell.quaternion.setFromUnitVectors(aft,direction);
    shell.position.copy(ship.position);
    shell.position.y+=2;
  }
}
