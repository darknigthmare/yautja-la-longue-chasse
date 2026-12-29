import * as T from 'three';
import {blend,identityOf} from './exoIdentity';
import {voyageBasis} from './VoyageSky';
import {starScene,type StarFlight,type StarNode,type StarSystem} from './starflight';
import {seedOf} from './starCatalog';
import {SkyShells} from './SkyShells';
import {STAR_NOISE as dust} from './starNoise';
import {seenFromAbove} from './airLayers';
import {placeOf,skyOf} from './starfield';
import {portModel,contactModel} from './starModels';
import {globeDetail,hiddenGlobe} from './stellarVisibility';
import {StarDuelView} from './StarDuelView';
import type {DuelScene} from './starDuelSession';
import {CourierView} from './CourierView';
import type {SpaceLog} from './space';
import {courier,towTime} from './wreckOrbit';
import {SpaceFindsView} from './SpaceFindsView';
import {boulder,paintRock,rockSkin} from './StarRocks';
import type {FindScene} from './spaceFindsSession';

const vec=()=>new T.Vector3();
function sky(noise:T.Texture){
  const u={noiseMap:{value:noise},tint:{value:new T.Color()},sunA:{value:vec()},sunB:{value:vec()},sunC:{value:vec()},hueC:{value:new T.Color()},third:{value:0},
    radii:{value:new T.Vector2()},hueA:{value:new T.Color()},hueB:{value:new T.Color()},offset:{value:0},pulsar:{value:0}};
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec3 sky;
      void main(){
        sky=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:dust+`
      varying vec3 sky;
      uniform vec3 tint,sunA,sunB,sunC,hueA,hueB,hueC;uniform float third;
      uniform vec2 radii;
      uniform float offset,pulsar;
      vec3 disc(vec3 direction,vec3 sun,float r,vec3 hue){
        float d=distance(direction,sun)/max(.0018,r);
        return hue*(1.55*(1.-smoothstep(.88,1.04,d))+.36*exp(-d*.28)+.12*exp(-d*.045));
      }
      void main(){
        vec3 n=normalize(sky);
        float a=terrain(n*5.+offset);
        float b=abs(dot(n,normalize(vec3(.26,.65,-.42)))+(a-.54)*.6);
        float band=exp(-b*6.)*smoothstep(.22,.72,a);
        float lane=1.-.78*exp(-b*28.)*smoothstep(.23,.71,terrain(n*29.));
        vec3 color=vec3(.004,.008,.021)+(.045+.4*band*lane)*mix(vec3(.11,.18,.33),tint,.48)*a;
        color+=disc(n,sunA,radii.x,hueA);
        if(radii.y>0.)color+=disc(n,sunB,radii.y,hueB);
        if(third>0.)color+=disc(n,sunC,third,hueC);
        if(pulsar>.5)color+=hueA*exp(-abs(n.x-sunA.x)*180.-distance(n,sunA)*7.)*.46;
        gl_FragColor=vec4(color,1.);
      }`,
  }));
  mesh.frustumCulled=false;mesh.renderOrder=-2;
  return {mesh,u};
}

function stars(){
  const points=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms:{ratio:{value:1}},vertexColors:true,depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute float light;varying vec3 hue;varying float lit;uniform float ratio;
      void main(){
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=vec4(p.xy,p.w,p.w);hue=color;lit=light;
        gl_PointSize=(1.7+4.6*light*light)*ratio;
      }`,
    fragmentShader:`
      varying vec3 hue;varying float lit;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        // A white heart, the colour of the star around it.
        gl_FragColor=vec4(mix(hue,vec3(1.),.35+.4*exp(-r*r*7.)),lit*(exp(-r*r*5.)+.2*max(0.,1.-r)));
      }`,
  }));
  points.frustumCulled=false;
  return points;
}
/** Every point is a system that exists: the pilot can aim at it and go there. */
function fillStars(points:ReturnType<typeof stars>,systemId:string){
  const from=placeOf(systemId),list=skyOf(systemId),n=list.length,tint=new T.Color();
  const at=new Float32Array(n*3),hue=new Float32Array(n*3),light=new Float32Array(n);
  list.forEach((s,i)=>{
    vec().copy(s.centreM).sub(from).normalize().toArray(at,3*i);
    tint.setHex(s.color).toArray(hue,3*i);light[i]=s.light;
  });
  points.geometry.dispose();
  points.geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(at,3))
    .setAttribute('color',new T.BufferAttribute(hue,3)).setAttribute('light',new T.BufferAttribute(light,1));
}

const palette:Record<string,[number,number,number]>={
  jungle:[0x153851,0x6a9755,0x90dafa],ice:[0x29496c,0xecfff9,0x97e2fa],
  volcano:[0xae371a,0x584344,0xf08b53],swamp:[0x344934,0x82853c,0xc0e5a5],
  desert:[0x754331,0xeab981,0xfbb969],ocean:[0x103367,0x5ecabf,0x95d3ff],
  fungal:[0x3e2651,0xa27ca7,0xf5ace4],ruins:[0x2a4156,0xc2a582,0x9de2ff],
};
const tone=(b:StarNode)=>parseInt(b.accent.slice(1),16);
function globe(b:StarNode,noise:T.Texture,geometry:T.SphereGeometry){
  // A solid world shows from orbit the colours its ground will have.
  const i=b.kind==='gas-giant'?undefined:identityOf(b),t=i?.tones[1];
  const [sea,rock,air]=t?[i.stream?blend(t[0],parseInt(i.stream.hues[0].slice(1),16),.6):blend(t[0],t[3],.35),blend(t[1],t[3],.42*i.plants.density),t[2]]:
    // A giant is banded in its own hue: dark belts, pale zones and a warm rim, never the same blue for all.
    b.kind==='gas-giant'?[blend(tone(b),0x2a1a14,.55),blend(tone(b),0x3a2418,.38),blend(tone(b),0xfff2dc,.5)]:palette[b.biome]??palette.ruins;
  const u={noiseMap:{value:noise},star:{value:vec()},sea:{value:new T.Color(sea)},rock:{value:new T.Color(rock)},
    air:{value:new T.Color(air)},base:{value:seedOf(b.id)%191},gas:{value:Number(b.kind==='gas-giant')},
    moon:{value:Number(b.kind==='moon')},phase:{value:0}};
  const mat=new T.ShaderMaterial({uniforms:u,vertexShader:`
    varying vec3 n,eye,local;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;eye=-p.xyz;local=normal;
      gl_Position=projectionMatrix*p;
    }`,fragmentShader:dust+`
    varying vec3 n,eye,local;
    uniform vec3 star,sea,rock,air;
    uniform float base,gas,moon,phase;
    void main(){
      vec3 normal=normalize(n),v=normalize(eye),q=normalize(local);
      float mu=dot(normal,star);
      float light=.081+(gas>.5?.94:.74)*pow(max(0.,mu),.67);
      float edge=pow(1.-clamp(dot(normal,v),0.,1.),3.8);
      float c=terrain(q*6.+base),f=terrain(q*44.+base);
      // Coming down, finer and finer country comes out of the same map.
      float grain=length(fwidth(q));
      vec3 seen=1.-smoothstep(.12,.45,grain*vec3(330.,2300.,15000.));
      float g=0.,puff=0.;
      if(seen.x>0.){g+=seen.x*(terrain(q*330.+base)-.5);puff+=.5*seen.x*(terrain(q*190.+vec3(base+phase*9.,7.,0.))-.5);}
      if(seen.y>0.){g+=.7*seen.y*(terrain(q*2300.+base)-.5);puff+=.36*seen.y*(terrain(q*1500.+vec3(base+phase*60.,3.,0.))-.5);}
      if(seen.z>0.)g+=.5*seen.z*(terrain(q*15000.+base)-.5);
      float land=smoothstep(.43,.58,c+.12*(f-.5)+.22*g);
      vec3 color=mix(sea,rock*(.65+.65*f),land)*(1.+1.5*g*(.25+.75*land));
      float clouds=smoothstep(.45,.71,terrain(q*16.+vec3(base+phase,0.,0.))+.18*(c-.6)+puff);
      if(gas>.5){
        float belts=.53+.26*sin(q.y*44.+c*4.)+.18*sin(q.y*138.+f*2.);
        color=mix(rock,air,belts)*(.83+.27*f);
      }else if(moon>.5)color=mix(color,vec3(.24,.23,.21),.6)*(.25+1.4*f);
      else{
        color=mix(color,vec3(.92,.94,1.),clouds*.82);
        color+=vec3(.37)*pow(max(0.,dot(reflect(-star,normal),v)),44.)*(1.-land);
      }
      color*=light;
      // The air itself is drawn over the globe. This only softens its last edge.
      color+=air*(gas>.5?1.:.3)*(1.-moon*.77)*edge*(.13+.84*smoothstep(-.33,.68,mu));
      // Bright lands and clouds keep their drawing instead of burning white.
      gl_FragColor=vec4(1.-exp(-color*(gas>.5?1.25:.9)),1.);
      #include <colorspace_fragment>
    }`});
  const body=new T.Mesh(geometry,mat);
  if(b.kind==='gas-giant'){
    const rings=new T.Mesh(new T.RingGeometry(1.27,2.1,128),new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,vertexShader:`
      varying float rad;
      void main(){rad=length(position.xy);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
      varying float rad;
      void main(){float v=.44+.13*sin(rad*91.)+.11*sin(rad*219.);
        gl_FragColor=vec4(.8,.71,.56,v*smoothstep(.01,.027,abs(rad-1.74)));}`,
    }));
    rings.rotation.x=Math.PI/2;body.add(rings);
  }
  return {body,u,b,tint:air,d:0,offset:vec(),extent:b.kind==='gas-giant'?2.1:1,detail:0};
}
function field(b:StarNode,noise:T.Texture){
  const geometry=boulder(300,9),glow=new T.InstancedBufferAttribute(new Float32Array(168*4),4);
  geometry.setAttribute('glow',glow);
  const debris=new T.InstancedMesh(geometry,rockSkin(noise),168);
  const matrix=new T.Object3D();
  for(let i=0;i<168;i++){
    const n=seedOf(b.id+'-'+i),k=b.radius;
    const r=k*(.4+(n%111)*.005);
    matrix.position.set(Math.sin(n)*r,Math.cos(n*.16)*r*.36,Math.cos(n)*r);
    const d=k*(.006+(n%65)/1350);
    matrix.scale.set(d,d*.72,d*1.5);matrix.rotation.set(n%16,n%11,n%31);
    matrix.updateMatrix();debris.setMatrixAt(i,matrix.matrix);paintRock(debris,glow,i,n%7?0:2);
  }
  return debris;
}
function release(root:T.Object3D,sharedRootGeometry=false){
  root.traverse(n=>{
    if(n instanceof T.Mesh||n instanceof T.Points){
      if(n!==root||!sharedRootGeometry)n.geometry.dispose();
      n.material.dispose();
      if(n instanceof T.InstancedMesh)n.dispose();
    }
  });
  root.clear();
}

/** One active system. Floating-origin passes put planet surfaces in radii
 * and port approaches in metres. Only the shared noise texture is borrowed. */
export class StarView{
  readonly sunlight=vec();
  /** The other suns of the system, in the frame of the ground. w: 1 when there is one. */
  readonly others=[0,1].map(()=>new T.Vector4(0,1,0,0));
  readonly destination=vec();
  private readonly camera=new T.PerspectiveCamera();
  private readonly background=new T.Scene();
  private readonly local=new T.Scene();
  private readonly worlds:ReturnType<typeof globe>[]=[];
  private readonly shells=[24,48,96].map(n=>new T.SphereGeometry(1,n,n*2/3));
  private readonly frustum=new T.Frustum();
  private readonly clip=new T.Matrix4();
  private readonly bounds=new T.Sphere();
  private readonly viewport=new T.Vector2();
  private readonly contacts:ReturnType<typeof contactModel>[]=[];
  private readonly key=new T.DirectionalLight(0xffedcd,2.7);
  private readonly dust:ReturnType<typeof sky>;
  private readonly field=stars();
  private readonly air:SkyShells;
  private readonly toSun=vec();
  /** Direction of the nearest other worlds as seen from the camera, and the sine of their apparent radius. */
  readonly discs=[0,1,2,3].map(()=>new T.Vector4(0,1,0,0));
  private readonly noise:T.Texture;
  private active?:StarSystem;
  private station?:ReturnType<typeof portModel>;
  private objects:{id:string;model:T.Object3D}[]=[];
  private duels?:StarDuelView;
  private finds?:SpaceFindsView;
  private courrier?:CourierView;
  constructor(noise:T.Texture){
    this.noise=noise;this.dust=sky(noise);this.air=new SkyShells(noise);
    this.background.add(this.dust.mesh,this.field);
  }
  private clear(){
    release(this.local);
    for(const entry of this.worlds)release(entry.body,true);
    this.worlds.length=this.contacts.length=0;
    this.objects=[];this.station=undefined;this.active=undefined;
  }
  private system(s:StarSystem,f:StarFlight){
    this.clear();this.active=s;fillStars(this.field,s.id);
    const rim=new T.DirectionalLight(0x81dafa,2.35);
    rim.position.set(1,1,-1);
    this.local.add(new T.HemisphereLight(0xb9dbff,0x644940,1.3),this.key,rim);
    this.dust.u.tint.value.set(s.accent);this.dust.u.offset.value=seedOf(s.id)%79;
    this.dust.u.pulsar.value=Number(s.starClass.includes('Pulsar'));
    for(const b of s.bodies){
      let model:T.Object3D;
      if(b.kind==='station'){this.station=portModel(b.id);model=this.station.root;}
      else if(b.kind==='asteroid-belt')model=field(b,this.noise);
      else if(b.kind==='anomaly'){
        model=new T.Group();
        for(let i=0;i<5;i++){
          const ring=new T.Mesh(new T.TorusGeometry(b.radius*(1-i*.11),90,8,90),
            new T.MeshBasicMaterial({color:b.accent,transparent:true,opacity:.6,blending:T.AdditiveBlending}));
          ring.rotation.set(i*.86,i*.47,0);model.add(ring);
        }
      }else{this.worlds.push(globe(b,this.noise,this.shells[0]));continue;}
      this.objects.push({id:b.id,model});this.local.add(model);
    }
    for(const ship of f.contacts){
      const shape=contactModel(ship);this.contacts.push(shape);this.local.add(shape.root,...shape.pods??[]);
    }
  }
  render(renderer:T.WebGLRenderer,c:T.PerspectiveCamera,f:StarFlight,duel?:DuelScene,finds?:FindScene,log?:SpaceLog){
    const {system:s,relative}=starScene(f);
    // Chart validation may have evicted and regenerated an identical system.
    if(this.active?.id!==s.id)this.system(s,f);
    const cam=this.camera,basis=voyageBasis(f);
    cam.fov=c.fov;cam.aspect=c.aspect;cam.near=.01;cam.far=5;
    cam.quaternion.copy(basis).multiply(c.quaternion);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const eye=c.position.clone().applyQuaternion(basis).add(f.position);
    const delta=(id:string)=>vec().copy(relative(id)).sub(eye);
    const u=this.dust.u,[a,b,third]=s.suns;
    this.destination.copy(delta(f.target)).normalize().transformDirection(cam.matrixWorldInverse);
    u.sunA.value.copy(delta(a.id));u.radii.value.x=a.radius/u.sunA.value.length();
    u.sunA.value.normalize();u.hueA.value.setHex(a.color);
    u.radii.value.y=0;
    if(b){
      u.sunB.value.copy(delta(b.id));u.radii.value.y=b.radius/u.sunB.value.length();
      u.sunB.value.normalize();u.hueB.value.setHex(b.color);
    }
    u.third.value=0;
    if(third){
      u.sunC.value.copy(delta(third.id));u.third.value=third.radius/u.sunC.value.length();
      u.sunC.value.normalize();u.hueC.value.setHex(third.color);
    }
    const local=basis.invert();
    this.sunlight.copy(u.sunA.value).applyQuaternion(local);
    this.others.forEach((o,i)=>{
      const v=vec().copy(i?u.sunC.value:u.sunB.value).applyQuaternion(local);
      o.set(v.x,v.y,v.z,(i?third:b)?1:0);
    });
    this.key.position.copy(u.sunA.value);this.toSun.copy(u.sunA.value);
    this.field.material.uniforms.ratio.value=renderer.getPixelRatio();
    renderer.autoClear=true;renderer.render(this.background,cam);renderer.autoClear=false;

    // All orbital passes are centred on the camera. The same normalised
    // frustum works in each body's local radii, even at interplanetary range.
    cam.near=.0000001;cam.far=4204;cam.updateProjectionMatrix();
    this.frustum.setFromProjectionMatrix(this.clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const scale=renderer.getDrawingBufferSize(this.viewport).y*cam.projectionMatrix.elements[5];
    const visible=this.worlds.filter(w=>{
      w.offset.copy(relative(w.b.id)).sub(eye).divideScalar(w.b.radius);
      w.d=w.offset.length();
      return w.d<4200&&w.d>1&&this.frustum.intersectsSphere(this.bounds.set(w.offset,w.extent));
    }).sort((a,b)=>b.d*b.b.radius-a.d*a.b.radius);
    // The nearest worlds that stand clear of the one underfoot: by day its air lets them through.
    const near=visible.filter(w=>w.d>1.05).sort((a,b)=>a.d-b.d);
    this.discs.forEach((o,i)=>{
      const w=near[i];
      if(w){const v=vec().copy(w.offset).normalize().applyQuaternion(basis);o.set(v.x,v.y,v.z,1/w.d);}else o.set(0,1,0,0);
    });
    for(const world of visible){
      if(visible.some(front=>hiddenGlobe(front,world)))continue;
      const {body,b:planet,u:uniforms,d,offset}=world;
      world.detail=globeDetail(world.detail,scale/Math.sqrt(d*d-1));
      body.geometry=this.shells[world.detail];
      cam.near=Math.max(.0000001,(d-1)*.025);cam.far=d+4;
      cam.updateProjectionMatrix();
      body.position.copy(offset);
      body.rotation.set(planet.tilt,2*Math.PI*f.time/planet.spin,0,'ZXY');
      uniforms.star.value.copy(u.sunA.value).transformDirection(cam.matrixWorldInverse);
      uniforms.phase.value=(f.time/380)%256;
      renderer.clearDepth();renderer.render(body,cam);
      // Its air, as soon as its whole depth covers more than a hair of the picture.
      const h=(d-1)*planet.radius;
      if(scale*2e5>d*planet.radius)this.air.render(renderer,cam,planet,world.tint,offset,h,this.toSun,f.time,seenFromAbove(h),1);
    }

    cam.near=.6;cam.far=400000;cam.updateProjectionMatrix();
    for(const {id,model} of this.objects){
      model.position.copy(delta(id));
      model.visible=model.position.length()<cam.far;
      if(model===this.station?.root){
        model.quaternion.setFromUnitVectors(vec().setZ(1),vec().copy(f.anchor===id?f.gate:relative(id)).normalize());
        this.station.wheel.rotation.z=f.time*.024;
        this.station.lamps.material.color.setHex(f.mode==='docked'?0x7affa4:0x64edff);
        this.station.lamps.scale.setScalar(1+.17*Math.sin(f.time*2));
      }else model.rotation.y=f.time*.027;
    }
    f.contacts.forEach((ship,i)=>{
      const {root,lamp,pods}=this.contacts[i];
      root.position.copy(ship.position).sub(eye);
      root.visible=root.position.length()<60000;
      // A pod leaves the belly, turns its nose to the world and falls until it is lost to the eye.
      pods?.forEach((pod,k)=>{
        const t=(f.time/46+k/pods.length)%1,down=vec().copy(ship.position).normalize().negate();
        pod.visible=root.visible;
        pod.position.copy(root.position).addScaledVector(down,30+2600*t*t);
        pod.lookAt(pod.position.clone().sub(down));
      });
      if(root.visible){
        root.lookAt(root.position.clone().sub(ship.velocity));
        lamp.material.color.setHex(ship.state==='yield'?0xff7048:0x92fbff);
        // Seen from afar a 33 m hull is a point: its lamp keeps a constant size on the glass.
        lamp.scale.setScalar(Math.max(1,root.position.length()/420)*(ship.state==='yield'?1.9:1)/root.scale.x);
      }
    });
    renderer.clearDepth();renderer.render(this.local,cam);
    if(finds&&(this.finds||finds.rocks.length||finds.find))(this.finds??=new SpaceFindsView(this.noise)).render(renderer,cam,eye,f,finds,u.sunA.value);
    const beacon=log&&courier(log);
    if(log&&beacon&&beacon.tender<towTime)(this.courrier??=new CourierView()).render(renderer,cam,eye,log,u.sunA.value);
    else if(this.courrier){this.courrier.dispose();this.courrier=undefined;}
    if(duel)(this.duels??=new StarDuelView()).render(renderer,cam,eye,f,duel,u.sunA.value);
    else if(this.duels){this.duels.dispose();this.duels=undefined;}
  }
  /** Lights of the high air over the night of the ground, once its sky is drawn. */
  nightGlow(renderer:T.WebGLRenderer,id:string,altitude:number,time:number,share:number){
    const w=this.worlds.find(v=>v.b.id===id);
    if(w&&share>.01)this.air.render(renderer,this.camera,w.b,w.tint,w.offset,altitude,this.toSun,time,0,share);
  }
  dispose(){
    this.clear();release(this.background);this.air.dispose();this.duels?.dispose();this.finds?.dispose();this.courrier?.dispose();
    for(const geometry of this.shells)geometry.dispose();
  }
}
