import * as T from 'three';
import type {FieldScene} from './earthCast';
import type {StageFrame} from './EarthCompany';
import {marshOf,type Marsh,waterline} from './earthShallows';
import {WADE} from './earthFlood';

const {sin,cos,PI}=Math;
const height=WADE-.022;
function flood(sheet:Marsh){
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},heat:{value:0},day:{value:1},level:{value:0},span:{value:sheet.radius},
      maximum:{value:height},wake:{value:new T.Vector2()},impact:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
    uniform float span,level,clock,maximum,impact;
    uniform vec2 wake;
    varying float h,swell;
    varying vec2 ground;
    varying vec3 eye;
    void main(){
      vec3 p=position;
      float d=length(p.xz)/span;
      float a=atan(p.x,-p.z);
      float bank=1.-d+.064*sin(a*4.)+.036*sin(a*7.+1.443);
      h=min(maximum,min(level-p.y,bank*1.13));
      ground=p.xz;
      float wave=length(ground-wake);
      swell=sin(wave*11.-clock*7.)*exp(-wave*.84)*impact;
      p.y+=h+(.011*sin(3.2*p.x-1.42*clock)*cos(p.z*2.7+clock)+.064*swell)*smoothstep(.0,.08,h);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      eye=-mv.xyz;
    }`,
    fragmentShader:`
    uniform float heat,clock,day;
    varying float h,swell;
    varying vec2 ground;
    varying vec3 eye;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),u=fract(p);
      u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),u.x),u.y);
    }
    void main(){
      if(h<=.004)discard;
      vec2 p=ground+vec2(.085,-.11)*clock;
      float small=noise(p*vec2(2.8,11.3));
      float ripple=noise(p*vec2(2.45,3.8))+small*.36+.21*noise(ground*vec2(4.,17.)-clock*.43);
      vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
      float v=clamp(abs(dot(n,normalize(eye)))+.34*(ripple-.74),0.,1.);
      float reflection=.129+.794*pow(1.-v,3.);
      vec3 bed=mix(vec3(.092,.083,.045),vec3(.029,.086,.073),smoothstep(.04,.31,h));
      vec3 tint=mix(bed,vec3(.286,.396,.443),reflection);
      float froth=(1.-smoothstep(.004,.085,h))*.62+abs(swell)*.65;
      float glint=smoothstep(1.01,1.26,ripple);
      tint+=vec3(.42,.51,.47)*froth*(.28+small)+.36*glint;
      gl_FragColor=vec4(mix(tint*day,vec3(.045,.018,.105)+ripple*.025,heat),
        smoothstep(.001,.043,h)*clamp(.42+h+reflection*.36+glint,.0,.96));
      #include <colorspace_fragment>
    }`,
  });
  const w=sheet.radius*2.28;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,w,46,46).rotateX(-PI*.5),mat);
  mesh.name='Eaux temporaires';mesh.renderOrder=2;
  return mesh;
}
function reeds(){
  const p:number[]=[],col:number[]=[];
  // Ribbon blades curve away from the crown. Each section shares the same
  // width axis, so there are no isolated dark triangles or open seams.
  for(let i=0;i<38;i++){
    const a=2.39996323*i,c=cos(a),s=sin(a),radius=.39*Math.sqrt((i+.5)/38);
    const h=.98+.251*sin(i*91)+.21*cos(i*24)-radius*.88;
    const bend=.135+radius*.67,tone=.77+.24*sin(i*1.41),gold=i%8===0;
    const point=(t:number,side:number)=>{
      const r=radius+bend*t*t,w=.0165*(1-t*t)*side;
      p.push(r*c+w*s,-.087+h*(t-.073*t**3),r*s-w*c);
      col.push(tone*(.036+t*t*(gold?.493:.241)),tone*(.056+t*(gold?.331:.216)),tone*(.008+t*t*.061));
    };
    for(let j=0;j<3;j++){
      const lo=j/3,hi=(j+1)/3;
      point(lo,-1);point(lo,1);point(hi,-1);
      if(j<2){point(lo,1);point(hi,1);point(hi,-1);}
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
  return geo;
}

function grass(){
  return new T.ShaderMaterial({
    vertexColors:true,side:T.DoubleSide,
    uniforms:{clock:{value:0},heat:{value:0},day:{value:1}},
    vertexShader:`
    uniform float clock;
    varying vec3 straw;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      float m=max(0.,position.y);
      p.x+=m*m*(.093*sin(1.7*clock+p.x*1.1+p.z*.5)+.028*sin(clock*3.1-p.z));
      straw=color;
      #ifdef USE_INSTANCING_COLOR
        straw*=instanceColor;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,
    fragmentShader:`
    varying vec3 straw;
    uniform float heat,day;
    void main(){
      gl_FragColor=vec4(mix(straw*day,vec3(.029,.011,.086)+straw*.058,heat),1.);
      #include <colorspace_fragment>
    }`,
  });
}

/** A level anchored to the terrain at the pool centre. Falling shores taper
 * the sheet before the ford limit. A ridge above the waterline stays dry. */
export class EarthBank{
  readonly root=new T.Group();
  private pool:ReturnType<typeof flood>;
  private patch=new T.InstancedMesh(reeds(),grass(),128);
  private bank=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshStandardMaterial({color:0x9c7658,roughness:.937,flatShading:true}),62);
  private pieces=new T.Object3D();
  private centre=new T.Vector3();
  private cursor=0;
  private terrain=true;
  static create(site:FieldScene){
    const sheet=marshOf(site);
    return sheet?new EarthBank(sheet):undefined;
  }
  constructor(readonly sheet:Marsh){
    this.pool=flood(sheet);
    this.patch.count=this.bank.count=0;
    this.patch.name='Roselière';this.bank.name='Grès de la berge';
    this.root.add(this.pool,this.patch,this.bank);
  }
  illuminate(day:number){
    const brightness=.065+day*.935;
    this.patch.material.uniforms.day.value=this.pool.material.uniforms.day.value=brightness;
  }
  update(stage:StageFrame,site:FieldScene,changed:boolean){
    const {view:f,origin}=stage;
    if(changed){
      this.centre.copy(stage.project(this.sheet.centre));this.pool.position.copy(this.centre);
      this.terrain=true;this.cursor=this.patch.count=this.bank.count=0;
    }
    const p=this.centre,near=Math.hypot(stage.pilot.x-p.x,stage.pilot.z-p.z);
    this.root.visible=near<170&&f.agl<145;
    if(!this.root.visible)return;
    const geo=this.pool.geometry.attributes.position;
    if(this.terrain){
      const road=origin.project(p.x,p.z);
      // A low-frequency sampling grid only. The shader handles the waves.
      const k=2,side=47;
      for(let j=0;j<side;j+=k)for(let i=0;i<side;i+=k){
        const index=i+j*side;
        const h=origin.project(p.x+geo.getX(index),p.z+geo.getZ(index)).y-road.y;
        geo.setY(index,h);
      }
      for(let j=0;j<side;j+=2)for(let i=1;i<side;i+=2){
        const m=i+j*side;geo.setY(m,.5*(geo.getY(m-1)+geo.getY(m+1)));
      }
      for(let j=1;j<side;j+=2)for(let i=0;i<side;i++){
        const m=i+j*side;geo.setY(m,.5*(geo.getY(m-side)+geo.getY(m+side)));
      }
      geo.needsUpdate=true;
      this.pool.geometry.computeBoundingSphere();
      this.terrain=false;
    }
    if(this.cursor<190){
      const end=Math.min(190,this.cursor+38),o=this.pieces;
      for(;this.cursor<end;this.cursor++){
        const i=this.cursor,a=2.39996323*i,k=.5+.5*sin(i*4.92+PI);
        const rock=i%3===0&&this.bank.count<62;
        const radius=this.sheet.radius*(rock?1.12+.35*sin(i*8.15):.91+.18*sin(i*7.7));
        const x=p.x+radius*cos(a),z=p.z+radius*sin(a);
        const clearance=(x-p.x)*cos(site.g.heading)+(z-p.z)*sin(site.g.heading);
        if(Math.abs(clearance)<2.78)continue;
        const t=origin.project(x,z);
        const mesh=rock?this.bank:this.patch;
        if(mesh.count>=mesh.instanceMatrix.count)continue;
        o.position.set(x,t.y+(rock?.095:.012),z);o.rotation.set(rock?.15:0,1.618*i,.21*cos(i));
        if(rock)o.scale.set(.35+k,.3+k*.766,.436+k*.77);
        else o.scale.set(1+.57*k,.77+k,1+.58*k);
        o.updateMatrix();
        mesh.setMatrixAt(mesh.count,o.matrix);
        mesh.setColorAt(mesh.count++,new T.Color().setScalar(.46+.62*k));
      }
      for(const m of [this.bank,this.patch]){
        if(!m.count)continue;
        m.instanceColor!.needsUpdate=true;m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();
      }
    }
    const u=this.pool.material.uniforms;
    u.clock.value=f.time%4600;u.level.value=waterline(this.sheet,site)-p.y;u.heat.value=f.thermal?1:0;
    const blades=this.patch.material.uniforms;
    blades.clock.value=u.clock.value;blades.heat.value=u.heat.value;
    u.wake.value.set(stage.pilot.x-p.x,stage.pilot.z-p.z);
    u.impact.value=near>this.sheet.radius?0:Math.min(1,f.speed*.24+(site.v?.hunt?.phase==='duel'?.89:.12));
  }
  dispose(){
    this.patch.dispose();this.bank.dispose();
  }
}
