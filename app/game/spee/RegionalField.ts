import * as T from 'three';
import {
  HOMEWORLD_REGION_HAZARD_V68 as hazard,HOMEWORLD_REGION_TRACES_V68 as traces,
  REGION_WARD_POSTS_V68 as posts,REGION_WARD_IDS_V68 as wards,
  regionHazardPhaseV68 as phase,type HomeworldRegionStateV68 as Run,
} from '../systems/homeworldRegionsV68';
import {U,type Town,type RegionId} from './regionalLand';
import {buildAnimal,silhouettes} from './regionalFauna';

const {PI,sin,cos,hypot}=Math;
const r=hazard.radius*U;
const left=(x:number)=>(x-hazard.x)*U,ahead=(y:number)=>(y-hazard.y)*U;
const warning=0xffb03d,hot=0xff4a20,clear=0x6ddbbe,white=0xe6d7b4;
function halo(radius:number,thick:number,tone:number){
  const ring=new T.Mesh(new T.RingGeometry(radius-thick,radius,80).rotateX(-PI*.5),
    new T.MeshBasicMaterial({color:tone,transparent:true,opacity:.93,depthWrite:false,side:T.DoubleSide}));
  return ring;
}
function prints(x:number,y:number,i:number){
  const root=new T.Group();
  const bronze=new T.MeshStandardMaterial({color:0x8b6842,roughness:.7,metalness:.45});
  const print=new T.Mesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:0x34261f,roughness:.89}));
  print.scale.set(.18,.041,.108);
  for(let j=0;j<4;j++){
    const p=print.clone();
    p.position.set(j*.42-.66,-.045,j%2?.21:-.21);p.rotateY(sin(j)*.15);root.add(p);
  }
  const lamp=halo(.88,.057,warning);root.add(lamp);
  const post=new T.Mesh(new T.CylinderGeometry(.041,.094,1.11,7),bronze);
  const stone=new T.Mesh(new T.CylinderGeometry(.119,.18,.221,8),bronze);
  post.position.set(0,.491,-1.23);stone.position.set(0,.054,-1.23);root.add(post,stone);
  for(let j=0;j<=i;j++){
    const mark=new T.Mesh(new T.OctahedronGeometry(.086),lamp.material);
    mark.position.set(0,1.18+j*.209,-1.23);root.add(mark);
  }
  root.position.set(left(x),0,ahead(y));
  return {root,light:lamp.material};
}
function lane(){
  const root=new T.Group();
  const surface=new T.MeshBasicMaterial({color:hot,transparent:true,depthWrite:false,opacity:.22});
  const frame=new T.MeshBasicMaterial({color:0xff6a32,transparent:true,depthWrite:false});
  root.add(new T.Mesh(new T.PlaneGeometry(740*U,156*U).rotateX(-PI*.5),surface));
  for(const s of [-1,1]){
    const q=new T.Mesh(new T.BoxGeometry(740*U,.021,.063),frame);
    q.position.set(0,0,s*78*U);root.add(q);
    for(let i=0;i<6;i++){
      const chevron=new T.Mesh(new T.BoxGeometry(1.34,.016,.083),frame);
      chevron.rotation.y=-s*.85;chevron.position.set(-7+i*2.6,.02,s*.504);root.add(chevron);
    }
  }
  return {root,surface,frame};
}

const wind:Record<RegionId,[number,number,number]>={
  'ash-marches':[0xf59a52,2.1,1],'glass-desert':[0xffd294,1.26,1],
  'luminous-marshes':[0x74d6c6,.82,2],'leviathan-coast':[0x9fe0fa,1.86,2],
  'storm-chain':[0xbde8f9,3.8,1],'pillar-jungle':[0xb9c973,2.94,1],
  'thermal-caves':[0xffe6c6,4.14,0],'cold-crown':[0xc5eafa,5.51,3],
  'first-city-ruins':[0xffc486,2.19,4],'forbidden-reserve':[0xfcb6ff,2.14,4],
};
/** A single point batch. Each gust uses the live V68 phase rather than
 * wall time so pausing freezes its boundary, direction and deadline. */
function gust(id:RegionId){
  const n=612,raw=new Float32Array(3*n),m=new T.BufferGeometry();
  const [tone,height,kind]=wind[id];
  for(let i=0;i<n;i++){
    const radius=r*Math.sqrt((i+.5)/n),a=i*2.399963;
    raw[i*3]=radius*sin(a);raw[i*3+1]=(i*.75487766)%1;raw[i*3+2]=radius*cos(a);
  }
  m.setAttribute('position',new T.BufferAttribute(raw,3));
  m.boundingSphere=new T.Sphere(new T.Vector3(),11);
  const uniforms={tint:{value:new T.Color(tone)},time:{value:0},level:{value:height},flow:{value:kind},gain:{value:0}};
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time,level,flow,gain;
      varying float strength;
      void main(){
        float n=fract(position.y+time*(.62+position.y*.25));
        vec3 p=position;
        p.y=.11+n*level*gain;
        if(flow==1.)p.x=mod(p.x+8.-time*6.4,16.)-8.;
        if(flow==2.)p.y=.13+gain*(.24+n*level*.39+.73*sin(p.z-time*5.));
        if(flow==3.)p.y=.12+(1.-n)*level*gain;
        if(flow==4.)p.y=.12+(level-.25)*(.5+.5*sin(time*4.))+.18*n;
        strength=gain*(1.-smoothstep(7.31,7.82,length(p.xz)))*(.4+.56*sin(n*3.14159));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((flow==0.?145.:64.)/max(1.,-mv.z),1.,37.);
      }
    `,
    fragmentShader:`
      uniform vec3 tint;
      varying float strength;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float a=1.-dot(p,p);if(a<.0)discard;
        gl_FragColor=vec4(tint,a*a*strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `});
  return {effect:new T.Points(m,material),uniforms};
}
type Animal=NonNullable<ReturnType<ReturnType<typeof buildAnimal>['next']>['value']>;
export class RegionalField{
  readonly root=new T.Group();
  private readonly gust;
  private readonly warning=halo(r,.084,warning);
  private readonly wave=halo(r,.38,warning);
  private readonly prints=traces.map((p,i)=>prints(p.x,p.y,i));
  private readonly lane=lane();
  private readonly shake=halo(1.52,.083,white);
  private readonly ward=posts.map(p=>{
    const q=halo(1.48,.078,clear);q.position.set(left(p.x),0,ahead(p.y));return q;
  });
  private readonly shadow=new T.Mesh(new T.CircleGeometry(1,28).rotateX(-PI*.5),
    new T.MeshBasicMaterial({transparent:true,opacity:.27,depthWrite:false,color:0x110e15}));
  private readonly job;
  private body?:Animal;
  private memory?:{serial:string;tick:number;x:number;y:number;fromX:number;fromY:number};
  private readonly still=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor(readonly town:Town){
    this.root.name='Poste · '+town.r.name;
    this.gust=gust(town.id);
    this.job=silhouettes[town.id]?buildAnimal(town.id):undefined;
    this.root.add(this.warning,this.wave,this.gust.effect,this.shake,...this.prints.map(q=>q.root),this.lane.root,this.shadow);
    if(wards.includes(town.id))this.root.add(...this.ward);
    else this.ward.forEach(q=>{q.geometry.dispose();q.material.dispose();});
    this.shadow.visible=this.shake.visible=false;this.shadow.scale.set(1.72,1,.96);
  }
  /** One chunk per available frame. Never start generating an animal
   * just because the field came into the camera frustum. */
  prepare(){
    if(!this.job||this.body)return false;
    const job=this.job.next();
    if(job.done&&job.value){
      this.body=job.value;
      this.root.add(job.value.root);
    }
    return true;
  }
  update(r:Run,level:number,radius:number,ratio:number){
    const t=this.town,o=t.at(hazard),q=phase(r.tick),clock=r.tick/60;
    const a=hazard.warningTicks,b=hazard.activeTicks,duration=a+b+hazard.calmTicks;
    const u=r.tick%duration;
    const progress=q==='warning'?u/a:q==='active'?(u-a)/b:0;
    const pulse=this.still?.69:.64+.33*sin(clock*7.81);
    this.root.position.set(o.x*ratio,level-(o.x*o.x+o.z*o.z)*ratio/(2*radius)+.066,o.z*ratio);
    this.root.scale.set(ratio,1,ratio);this.root.rotation.y=-t.angle;
    this.warning.material.color.setHex(q==='calm'?parseInt(t.r.accent.slice(1),16):q==='active'?hot:warning);
    this.warning.material.opacity=q==='calm'?.42:.93;
    this.wave.visible=q!=='calm';this.wave.material.color.copy(this.warning.material.color);
    this.wave.material.opacity=q==='active'?.8:pulse;
    this.wave.scale.setScalar(this.still?.92:q==='active'?progress:1-progress);
    this.gust.effect.visible=q==='active'||q==='warning';
    this.gust.uniforms.gain.value=(this.still?.63:1)*(q==='warning'?.34*progress:q==='active'?1:0);
    this.gust.uniforms.time.value=this.still?0:clock;
    const f=r.fauna;
    for(const [i,p] of this.prints.entries()){
      const done=i<r.traces.length;
      p.light.color.setHex(done?clear:i===r.traces.length?warning:white);
      p.light.opacity=done?.63:i===r.traces.length?pulse:.33;
    }
    for(const [i,ring] of this.ward.entries()){
      const done=r.protectedPosts.includes(posts[i].id);
      ring.material.color.setHex(done?clear:q==='warning'?warning:white);
      ring.material.opacity=done?.63:q==='warning'?pulse:.34;
    }
    const l=this.lane;
    l.root.visible=f.phase==='warning'||f.phase==='charge';
    l.root.position.set(left(6860+370),.025,ahead(f.targetY));
    l.surface.opacity=f.phase==='warning'?.216:.091;l.frame.opacity=pulse;
    this.animate(r);
  }
  private animate(r:Run){
    const g=this.body;if(!g)return;
    const f=r.fauna,time=r.tick/60;
    if(f.phase==='retreated'){
      g.root.visible=this.shadow.visible=this.shake.visible=false;
      return;
    }
    let x=f.x,y=f.y,turn=0;
    const last=this.memory;
    // The rules reposition for the next attack at the first warning
    // tick. Let the body turn and circle back before the live hit window.
    const continuous=last&&last.serial===r.runId&&r.tick>=last.tick&&r.tick-last.tick<60;
    const start=continuous&&f.phase==='warning'&&this.memory!.tick<=r.tick-f.ticks;
    const fromX=start?last.x:continuous?last.fromX:x,fromY=start?last.y:continuous?last.fromY:y;
    if(f.phase==='warning'&&f.ticks<62&&continuous){
      const u=f.ticks/62,alpha=u*u*(3-2*u);
      x=fromX+(x-fromX)*alpha;
      y=fromY+(y-fromY)*alpha+sin(PI*u)*Math.min(113,hypot(fromX-f.x,fromY-f.y)*.25);
      turn=Math.atan2(f.y-fromY,fromX-f.x)*Math.min(1,u*7,(1-u)*7)*Math.min(1,hypot(f.x-fromX,f.y-fromY)/222);
    }
    this.memory={serial:r.runId,tick:r.tick,x,y,fromX,fromY};
    const run=f.phase==='charge';
    const moving=run||f.phase==='warning'&&f.ticks<62;
    g.root.visible=this.shadow.visible=true;
    g.root.position.set(left(x),g.air-.052,ahead(y));
    g.root.rotation.y=turn;
    g.act(time,f.phase,moving?1:0);
    this.shadow.position.set(left(x),-.023,ahead(y));
    this.shake.visible=f.phase==='recovery';
    this.shake.position.set(left(x),.031,ahead(y));
    this.shake.material.color.setHex(f.touchedThisRecovery?clear:warning);
    this.shake.scale.setScalar(160*U/1.52);
  }
}
