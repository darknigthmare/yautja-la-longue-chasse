import {ALPHA_GLSL} from './Finish';
import * as T from 'three';
import {aired} from './yautjaVeil';
import tuning from './data/exoSky.json';
import {AIR_GLSL,CLOUD_GLSL,CLOUD_PERIOD,daylight,duskExtinction,exoAir,skyFill,type Rgb} from './exoSky';
import type {ExoWeather} from './exoWeather';
import type {Vec3} from './solar';
import type {Lens} from './exoVision';

export type SkyTier=keyof typeof tuning.quality;
const screen=`
varying vec3 sky;varying vec2 at;
void main(){
  at=position.xy*.5+.5;
  sky=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
  gl_Position=vec4(position.xy,exoDepth,1.);
}`;
const quad=()=>new T.PlaneGeometry(2,2);

/** Tiling 3D field drawn once on the GPU: billows, wide weather, then two fine erosions. */
function bakeNoise(renderer:T.WebGLRenderer){
  const n=64,target=new T.WebGL3DRenderTarget(n,n,n,{depthBuffer:false});
  const map=target.texture;
  map.minFilter=map.magFilter=T.LinearFilter;map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping;
  const material=new T.ShaderMaterial({uniforms:{slice:{value:0}},depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 at;uniform float slice;
      vec3 rnd(vec3 p){
        uvec3 v=uvec3(ivec3(p)+ivec3(7919))*uvec3(1664525u,22695477u,1103515245u)+1013904223u;
        v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;
        v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;
        return vec3(v>>8u)/16777215.;
      }
      float cells(vec3 p,float f){
        p*=f;vec3 i=floor(p),u=fract(p);float best=1.;
        for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){
          vec3 o=vec3(x,y,z),d=o+rnd(mod(i+o,f))-u;
          best=min(best,dot(d,d));
        }
        return 1.-sqrt(best);
      }
      float soft(vec3 p,float f){
        p*=f;vec3 i=floor(p),u=fract(p);u=u*u*u*(u*(u*6.-15.)+10.);
        float r=0.;
        for(int k=0;k<8;k++){
          vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1);
          vec3 g=rnd(mod(i+o,f)+31.)*2.-1.,w=mix(1.-u,u,o);
          r+=dot(g,fract(p)-o)*w.x*w.y*w.z;
        }
        return r;
      }
      void main(){
        vec3 p=vec3(at,slice);
        float wide=clamp(.5+.95*(soft(p,3.)+.5*soft(p,6.)+.25*soft(p,12.)),0.,1.);
        float w1=cells(p,4.)*.6+cells(p,8.)*.28+cells(p,16.)*.12;
        float haze=clamp(.5+.9*(soft(p,4.)+.5*soft(p,8.)+.25*soft(p,16.)),0.,1.);
        float billow=clamp(mix(haze,1.,w1*.62)-.18*(1.-w1),0.,1.);
        float w2=cells(p,6.)*.65+cells(p,12.)*.35;
        gl_FragColor=vec4(billow,wide,w2,cells(p,15.));
      }`});
  const scene=new T.Scene(),camera=new T.Camera(),mesh=new T.Mesh(quad(),material);
  mesh.frustumCulled=false;scene.add(mesh);
  const before=renderer.getRenderTarget();
  for(let i=0;i<n;i++){
    material.uniforms.slice.value=(i+.5)/n;
    renderer.setRenderTarget(target,i);renderer.render(scene,camera);
  }
  renderer.setRenderTarget(before);
  mesh.geometry.dispose();material.dispose();
  return target;
}

const lit=T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight );\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color*=exoSunShade;\n#endif');

export type SkyFrame={
  world:{centre:Vec3;axes:{east:Vec3;up:Vec3;north:Vec3};radius:number};
  sun:T.Vector3;tint:number;vapour?:number;weather:ExoWeather;bearing:number;time:number;dt:number;
  /** 1 on the ground, 0 once the world is seen from space. */
  coverage:number;lens?:Lens;
  /** Near worlds: direction and sine of the apparent radius. */
  discs?:readonly T.Vector4[];
  /** The other suns of the system. w: 1 when there is one. */
  suns?:readonly T.Vector4[];
  /** How much hotter than its animals the soil is, 0 to 1. */
  warmth?:number;tier:SkyTier;
};

/** Sky, clouds, light and distance of a distant world, all from the same air and weather. */
export class ExoAtmosphere{
  readonly key=new T.DirectionalLight(0xffffff,1);
  readonly fill=new T.HemisphereLight(0xffffff,0x888888,1);
  readonly horizon=new T.Color();
  day=1;
  exposure=0;
  private noise?:T.WebGL3DRenderTarget;
  private readonly blank=new T.Data3DTexture(new Uint8Array(4),1,1,1);
  /** Shared by reference with every patched material. */
  readonly uniforms={
    exoSun:{value:new T.Vector3(0,1,0)},exoKey:{value:new T.Vector3(0,1,0)},exoRayleigh:{value:new T.Vector3()},exoDusk:{value:new T.Vector3()},
    exoGrey:{value:new T.Vector3()},exoMie:{value:.02},exoCover:{value:0},
    exoNoise:{value:this.blank as T.Texture},exoCloudOrigin:{value:new T.Vector3()},exoCloudBasis:{value:new T.Matrix3()},
    exoLayer:{value:new T.Vector4(1500,1500,.4,6e6)},
    exoHaze:{value:.0008},exoMist:{value:0},exoCold:{value:0},exoColdAir:{value:new T.Color(0x0b0f43)},
    exoLens:{value:new T.Vector4()},exoLines:{value:0},exoMetal:{value:0},
  };
  private readonly own={
    aerosols:{value:new T.Color()},march:{value:26},lightSteps:{value:3},keyLight:{value:new T.Color()},above:{value:new T.Color()},below:{value:new T.Color()},
    clouds:{value:null as T.Texture|null},pixel:{value:new T.Vector2()},frame:{value:0},flash:{value:0},
    coverage:{value:1},exoDiscs:{value:[0,1,2,3].map(()=>new T.Vector4(0,1,0,0))},exoSuns:{value:[0,1].map(()=>new T.Vector4(0,1,0,0))},exoZenith:{value:new T.Vector3()},exoRim:{value:new T.Vector3()},night:{value:new T.Color(0x02040b)},hasClouds:{value:0},
  };
  private readonly scene=new T.Scene();
  private readonly quad=quad();
  private readonly mesh=new T.Mesh<T.BufferGeometry,T.Material>(this.quad);
  private readonly target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false});
  private readonly drift=new T.Vector3();
  private started=false;
  private readonly seen=new WeakSet<T.Mesh>();
  private readonly size=new T.Vector2();
  private readonly cloudPass:T.ShaderMaterial;
  private readonly skyPass:T.ShaderMaterial;
  private readonly veilPass:T.ShaderMaterial;
  private tier:SkyTier='auto';

  constructor(){
    this.blank.needsUpdate=true;
    this.mesh.frustumCulled=false;this.scene.add(this.mesh);
    const {key}=this,s=key.shadow,r=tuning.shadowRadius;
    s.camera.left=s.camera.bottom=-r;s.camera.right=s.camera.top=r;s.camera.near=1;s.camera.far=460;
    s.bias=-.0004;s.normalBias=.07;s.radius=2.2;
    const uniforms={...this.uniforms,...this.own};
    const pass=(fragmentShader:string,depth:string,options:T.ShaderMaterialParameters)=>new T.ShaderMaterial({uniforms,
      vertexShader:screen.replace('exoDepth',depth),depthWrite:false,fragmentShader,...options});
    this.cloudPass=pass(`
      varying vec3 sky;varying vec2 at;
      ${AIR_GLSL}${CLOUD_GLSL}
      uniform vec3 keyLight,above,below;uniform float march,lightSteps,frame,flash;
      float hg(float mu,float g){return (1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);}
      // Both crossings of the shell at height h, seen from a height close to the camera's.
      vec2 shell(float y,float slope,float h){
        float a=(1.-slope*slope)/(2.*exoLayer.w),c=y-h,disc=slope*slope-4.*a*c;
        if(disc<0.)return vec2(-1.);
        float s=sqrt(disc),q=-.5*(slope+(slope<0.?-s:s));
        vec2 t=vec2(q/max(a,1e-12),c/(abs(q)<1e-9?1e-9:q));
        return vec2(min(t.x,t.y),max(t.x,t.y));
      }
      void main(){
        vec3 d=normalize(sky);
        float y=exoAltitude(cameraPosition),base=exoLayer.x,top=base+exoLayer.y,from=0.,to=0.;
        vec2 lo=shell(y,d.y,base),hi=shell(y,d.y,top);
        vec2 floorHit=shell(y,d.y,-60.);
        float ground=floorHit.x>0.?floorHit.x:1e9;
        if(y<base){from=lo.y;to=hi.y;}
        else if(y>top){if(hi.x<0.){gl_FragColor=vec4(0.,0.,0.,1.);return;}from=hi.x;to=lo.x>0.?lo.x:hi.y;}
        else{from=0.;to=lo.x>0.?lo.x:hi.y;}
        if(from<0.||from>=ground&&y<base||from>70000.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
        to=min(min(to,ground),from+16000.);
        float n=march,span=(to-from)/n;
        // Interleaved gradient noise hides the slices without a history buffer.
        float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float mu=dot(d,exoKey),through=1.,far=0.,weight=0.;
        vec3 sum=vec3(0.);
        vec3 lobe=vec3(mix(hg(mu,-.25),hg(mu,.72),.62),mix(hg(mu,-.12),hg(mu,.36),.62),1.);
        float reach=exoLayer.y*.085;
        for(int i=0;i<64;i++){
          if(float(i)>=n||through<.015)break;
          float t=from+(float(i)+jitter)*span;
          vec3 p=cameraPosition+d*t;
          float rho=exoCloud(p,t<26000.?1.:0.);
          if(rho<=.003)continue;
          float tau=0.,k=reach;vec3 s=p;
          for(int j=0;j<6;j++){
            if(float(j)>=lightSteps)break;
            s+=exoKey*k;tau+=exoCloud(s,0.)*k;k*=1.75;
          }
          tau*=.018;
          // Three orders of scattering: the last ones keep thick clouds from turning black.
          vec3 beer=vec3(exp(-tau),exp(-tau*.32)*.5,exp(-tau*.09)*.22);
          float powder=1.-.12*exp(-rho*6.);
          float high=clamp((exoAltitude(p)-base)/exoLayer.y,0.,1.);
          vec3 glow=keyLight*dot(beer,lobe)*powder*.42+mix(below,above,.45+.55*sqrt(high))*(.85+.15*high);
          glow+=vec3(.75,.85,1.)*flash*(.5+rho);
          float step_=exp(-rho*span*.014);
          sum+=through*(1.-step_)*glow;
          far+=through*(1.-step_)*t;weight+=through*(1.-step_);
          through*=step_;
        }
        if(weight>0.){
          // Distant banks sink into the same air as the hills.
          float air=1.-exp(-far/weight/21000.*(1.+6.*exoMie));
          sum=mix(sum,exoAirlight(d)*(1.-through),air);
          float edge=smoothstep(70000.,42000.,from);
          sum*=edge;through=mix(1.,through,edge);
        }
        gl_FragColor=vec4(sum,through);
      }`,'0.',{depthTest:false});
    const composite=`
      uniform sampler2D clouds;uniform vec2 pixel;uniform float hasClouds;
      vec4 bank(){
        vec2 o=pixel*.75;
        return (texture2D(clouds,at+o*vec2(-1.,-.35))+texture2D(clouds,at+o*vec2(.35,-1.))+
          texture2D(clouds,at+o*vec2(1.,.35))+texture2D(clouds,at+o*vec2(-.35,1.)))*.25;
      }`;
    this.skyPass=pass(`
      varying vec3 sky;varying vec2 at;
      ${AIR_GLSL}${CLOUD_GLSL}${composite}
      uniform vec3 keyLight,above,below,night,aerosols;uniform vec3 exoZenith,exoRim;uniform float coverage,exoCold,flash;uniform vec4 exoDiscs[4],exoSuns[2];
      void main(){
        vec3 d=normalize(sky);
        float day=smoothstep(-.2,.14,exoSun.y);
        vec4 c=vec4(0.,0.,0.,1.);
        if(hasClouds>.5)c=bank();
        else if(d.y>.015){
          // Light tier: one slice of the very same field, lit from its slope towards the sun.
          float t=(exoLayer.x+exoLayer.y*.3-cameraPosition.y)/d.y;
          if(t>0.&&t<60000.){
            vec3 p=cameraPosition+d*t;
            float a=exoCloud(p,1.),b=exoCloud(p+exoKey*420.,0.);
            float o=smoothstep(.0,.5,a)*smoothstep(60000.,25000.,t);
            vec3 glow=mix(below*.8+keyLight*.25,above*.7+keyLight*.95,clamp(.75-b+.4*a,0.,1.));
            c=vec4(mix(glow,exoAirlight(d),1.-exp(-t/21000.))*o,1.-o);
          }
        }
        vec3 dry=exoSky(d)*(1.-.35*exoCover);
        // The disc and its glow stay behind the clouds.
        float mu=dot(d,exoSun);
        vec3 tint=exp(-(exoDusk*.62+exoMie*.4)/(max(0.,exoSun.y)+.075));
        dry+=tint*(38.*smoothstep(.99972,.99984,mu)+.5*pow(max(0.,mu),900.)+.1*pow(max(0.,mu),70.))*step(-.03,exoSun.y);
        // The other suns of the system: a disc and its glow, without a light of their own on the ground.
        for(int i=0;i<2;i++){
          vec4 o=exoSuns[i];if(o.w<.5)continue;
          float nu=dot(d,o.xyz);vec3 warm=exp(-(exoDusk*.62+exoMie*.4)/(max(0.,o.y)+.075));
          dry+=warm*(30.*smoothstep(.99978,.99988,nu)+.42*pow(max(0.,nu),900.)+.06*pow(max(0.,nu),70.))*step(-.03,o.y);
        }
        vec3 color=dry*c.a+c.rgb+night*(1.-day)*(.6+.8*exp(-max(0.,d.y)*4.));
        // Near-ground vapour preferentially absorbs the local mineral
        // or pollen bands. Its depth vanishes toward the zenith.
        color*=mix(vec3(1.),aerosols,day*(1.-smoothstep(.1,.76,d.y)));
        color+=vec3(.5,.6,.8)*flash*.12;
        // At night the true stars of the chart shine through the clear parts.
        float veil=coverage*max(max(smoothstep(0.,.45,day),1.-c.a),.86*exp(-max(0.,d.y)*7.));
        vec3 frozen=mix(exoZenith,exoRim,exp(-max(0.,d.y)*3.2));
        color=mix(color,frozen,exoCold);veil=mix(veil,coverage,exoCold);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // A near world shows by day too, paler towards the horizon and behind the clouds. Stars stay drowned.
        float through=0.;
        for(int i=0;i<4;i++){
          vec4 o=exoDiscs[i];
          float off=length(cross(d,o.xyz)),edge=fwidth(off)+1e-5;
          if(o.w>0.&&dot(d,o.xyz)>0.)through=max(through,1.-smoothstep(o.w-edge,o.w+edge,off));
        }
        through*=.66*c.a*(1.-.6*exp(-max(0.,d.y)*7.))*(1.-exoCold);
        gl_FragColor=vec4(gl_FragColor.rgb*veil*(1.-.7*through),veil*(1.-through));
      }`,'1.',{depthTest:false,transparent:true,premultipliedAlpha:true});
    this.veilPass=pass(`
      varying vec3 sky;varying vec2 at;
      ${composite}
      uniform float coverage;
      void main(){
        vec4 c=bank();float a=1.-c.a;
        if(a<.004)discard;
        gl_FragColor=vec4(c.rgb/a,a*coverage);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,'exoFront',{depthTest:true,transparent:true});
    this.veilPass.vertexShader='uniform float exoFront;\n'+this.veilPass.vertexShader;
    this.veilPass.uniforms.exoFront=this.front;
  }
  private readonly front={value:0};

  /** Values of the frame, before anything is drawn. */
  update(f:SkyFrame){
    const {weather:w,sun}=f,u=this.uniforms,o=this.own;
    this.tier=f.tier;
    const air=exoAir(f.tint,w.fog,w.grit),day=this.day=daylight(sun.y);
    const fill=skyFill(air,sun.y,w.cover),white=[1,1,1] as Rgb;
    u.exoSun.value.copy(sun);u.exoRayleigh.value.fromArray(air.rayleigh);u.exoDusk.value.fromArray(duskExtinction(air));u.exoMie.value=air.mie;u.exoCover.value=w.cover;
    const {horizon,zenith,direct}=fill;
    // At night a cold light from above keeps the relief readable.
    const moon:Rgb=[.3,.42,.66],mix=(a:Rgb,b:Rgb,t:number)=>a.map((v,i)=>v+(b[i]-v)*t) as Rgb;
    const lift=(c:Rgb,k:number,n:number)=>c.map((v,i)=>v*k+n*moon[i]*(1-day)) as Rgb;
    const sunny=T.MathUtils.smoothstep(sun.y,-.06,.12);
    this.key.position.copy(sun);
    if(sunny<=0)this.key.position.set(-.6,.57,-.8).normalize();
    u.exoKey.value.copy(this.key.position);u.exoKey.value.y=Math.max(.04,u.exoKey.value.y);u.exoKey.value.normalize();
    const keyed=sunny>0?direct.map((v,i)=>v*sunny*white[i]) as Rgb:moon.map(v=>v*(1-day)*.9) as Rgb;
    o.keyLight.value.setRGB(keyed[0]*2.7,keyed[1]*2.7,keyed[2]*2.7);
    this.key.color.setRGB(...keyed);this.key.intensity=4.1;
    const dome=mix(zenith,horizon,.45),lifted=lift(dome,1,.5);
    this.fill.color.setRGB(...lifted);
    // One warm bounce of the sun on the ground replaces a constant grey floor.
    const bounce=lifted.map((v,i)=>v*.3+keyed[i]*.2*(1-.6*w.cover)) as Rgb;
    this.fill.groundColor.setRGB(...bounce);this.fill.intensity=1.75+.4*w.flash*4;
    const low=lift(horizon,1,.05);
    const filter=o.aerosols.value.setRGB(1,1,1);
    if(f.vapour&&!f.lens){
      filter.setHex(f.tint);
      const power=f.vapour*(.36+.56*w.fog);
      filter.setRGB(1-power+.95*power*filter.r,1-power+power*filter.g,1-power+power*filter.b);
      this.fill.color.lerp(this.horizon.copy(this.fill.color).multiply(filter),.56);
    }
    this.horizon.setRGB(...low).multiply(filter);
    u.exoGrey.value.set(this.horizon.r,this.horizon.g,this.horizon.b);
    o.above.value.setRGB(...lift(zenith,1,.12));o.below.value.setRGB(...lift(bounce,.9,.04));
    o.flash.value=w.flash;o.coverage.value=f.coverage;f.discs?.forEach((v,i)=>o.exoDiscs.value[i].copy(v));f.suns?.forEach((v,i)=>o.exoSuns.value[i].copy(v));u.exoCold.value=f.lens?1:0;
    const {east,north,up}=f.world.axes,wind=w.wind*f.dt,P=CLOUD_PERIOD;
    if(!this.started){this.started=true;this.drift.setScalar((f.time*3.1)%P);}
    const s=Math.sin(f.bearing)*wind*1.8,c=Math.cos(f.bearing)*wind*1.8;
    this.drift.x=(this.drift.x-east.x*s-north.x*c)%P;this.drift.y=(this.drift.y-east.y*s-north.y*c)%P;
    this.drift.z=(this.drift.z-east.z*s-north.z*c)%P;
    const m=f.world.centre,wrap=(v:number)=>((v%P)+P)%P/P;
    u.exoCloudOrigin.value.set(wrap(m.x+this.drift.x),wrap(m.y+this.drift.y),wrap(m.z+this.drift.z));
    u.exoCloudBasis.value.set(east.x,up.x,-north.x,east.y,up.y,-north.y,east.z,up.z,-north.z);
    u.exoLayer.value.set(w.base,w.depth,w.cover,f.world.radius);
    // The eye opens under a storm or at night, and never all the way.
    const lum=(c:T.Color)=>.21*c.r+.72*c.g+.07*c.b;
    const level=(lum(this.fill.color)*1.75+lum(this.key.color)*4.1*Math.max(.25,u.exoKey.value.y)*(1-.75*w.cover))/Math.PI;
    const wanted=f.lens?1.25:T.MathUtils.clamp(.98*Math.pow(1.1/Math.max(.02,level),.55),.9,2.5);
    this.exposure=this.exposure?this.exposure+(wanted-this.exposure)*(1-Math.exp(-f.dt*1.6)):wanted;
    if(f.lens){
      const {lens}=f,warm=f.warmth??0,hot=this.ember;
      this.exposure=wanted;
      this.key.color.set(lens.key).lerp(hot.set(0xff6a3a),warm*.8);this.key.intensity=.8;
      this.fill.color.set(lens.fill).lerp(hot.set(0xd8443a),warm*.8);this.fill.groundColor.set(lens.floor).lerp(hot.set(0x5a1424),warm*.8);
      this.fill.intensity=2;
      this.horizon.set(lens.air);u.exoColdAir.value.set(lens.air);
      u.exoLens.value.fromArray(lens.lens);u.exoLines.value=lens.lines;u.exoMetal.value=lens.metal;
      o.exoZenith.value.fromArray(lens.zenith);o.exoRim.value.fromArray(lens.rim);
    }else{u.exoLens.value.w=0;u.exoLines.value=0;u.exoMetal.value=0;}
    const q=tuning.quality[f.tier];
    o.march.value=q.steps;o.lightSteps.value=q.light;
    if(this.key.castShadow!==!!q.shadow)this.key.castShadow=!!q.shadow;
    if(q.shadow&&this.key.shadow.mapSize.x!==q.shadow){
      this.key.shadow.mapSize.setScalar(q.shadow);this.key.shadow.map?.dispose();this.key.shadow.map=null;
    }
  }

  /** Aim the shadow box at the hunter, snapped to its own texels so that edges hold still. */
  follow(p:T.Vector3){
    const {key}=this,d=this.uniforms.exoKey.value,size=2*tuning.shadowRadius/Math.max(1,key.shadow.mapSize.x);
    const x=new T.Vector3(0,1,0).cross(d).normalize(),y=new T.Vector3().crossVectors(d,x);
    const a=Math.round(p.dot(x)/size)*size-p.dot(x),b=Math.round(p.dot(y)/size)*size-p.dot(y);
    key.target.position.copy(p).addScaledVector(x,a).addScaledVector(y,b);
    key.position.copy(key.target.position).addScaledVector(d,230);
  }

  /** Give every new material of the scene the shade of the clouds and the distance of the air. */
  adopt(root:T.Object3D,first?:(mesh:T.Mesh)=>void){
    root.traverseVisible(node=>{
      if(!(node instanceof T.Mesh))return;
      if(first&&!this.seen.has(node)){this.seen.add(node);first(node);}
      for(const m of [node.material].flat() as T.Material[])if(!aired.has(m)){aired.add(m);this.patch(m);}
    });
  }
  private patch(m:T.Material){
    const lambert=m instanceof T.MeshLambertMaterial||m instanceof T.MeshPhongMaterial||m instanceof T.MeshStandardMaterial;
    if(!lambert&&!(m instanceof T.MeshBasicMaterial)||!(m as T.MeshBasicMaterial).fog)return;
    const before=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.onBeforeCompile=(shader,renderer)=>{
      before.call(m,shader,renderer);
      Object.assign(shader.uniforms,this.uniforms);
      const head=`${ALPHA_GLSL}float finishSoak=0.;${AIR_GLSL}uniform float exoHaze,exoMist,exoCold,exoLines,exoMetal;uniform vec3 exoColdAir;uniform vec4 exoLens;\n`;
      if(!lambert){
        shader.fragmentShader=head+shader.fragmentShader.replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>',`
          gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(exoGrey,exoColdAir,exoCold),1.-exp(-pow(vFogDepth*exoHaze,1.35)));
          #ifdef OPAQUE
          gl_FragColor.a=finishLight(gl_FragColor.rgb);
          #endif
          #include <tonemapping_fragment>`);
        return;
      }
      shader.fragmentShader=head+CLOUD_GLSL+shader.fragmentShader
        .replace('#include <lights_fragment_begin>',`
          vec3 exoFrom=(vec4(-vViewPosition,0.)*viewMatrix).xyz;
          float exoSunShade=exoCold>.5?1.:exoShade(cameraPosition+exoFrom);
          ${lit}`)
        .replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>',`
          float exoRange=length(exoFrom);
          vec3 exoDir=exoFrom/max(.001,exoRange);
          if(exoLens.w>0.){
            // One sensor, one hue: only light and shape remain.
            float exoLum=dot(gl_FragColor.rgb,vec3(.21,.72,.07));
            vec3 exoSeen=exoLens.rgb*(.03+1.5*pow(exoLum,.8));
            if(exoLines>0.){
              // Edges where the surface turns, and a level every metre and a half.
              float exoTurn=smoothstep(.22,.75,length(fwidth(normal)))*exp(-exoRange*.022);
              float exoLevel=(cameraPosition.y+exoFrom.y)/1.5,exoWide=fwidth(exoLevel);
              float exoLine=(1.-smoothstep(exoWide*.7,exoWide*1.7,abs(fract(exoLevel-.5)-.5)))*(1.-smoothstep(.05,.2,exoWide))*exp(-exoRange*.012);
              exoSeen+=exoLens.rgb*exoLines*(.5*exoTurn+.42*exoLine);
            }
            gl_FragColor.rgb=mix(gl_FragColor.rgb,exoSeen,exoLens.w);
            // What carries a current stands out: lamps, engines, and worked metal.
            if(exoMetal>0.){
              float exoLive=dot(totalEmissiveRadiance,vec3(.4));
              #ifdef STANDARD
              exoLive+=smoothstep(.16,.3,metalnessFactor)*(.12+1.1*exoLum);
              #endif
              gl_FragColor.rgb+=vec3(.72,1.,.96)*min(1.4,exoLive)*exoMetal*exp(-exoRange*.012);
            }
          }
          float exoVeil=1.-exp(-pow(exoRange*exoHaze,1.35));
          // Mist lies in the hollows and thins with height.
          float exoLow=exoMist*exp(-max(0.,cameraPosition.y+exoFrom.y-exoFloor)*.045);
          exoVeil=max(exoVeil,(1.-exp(-exoRange*.011))*exoLow);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(exoAirlight(exoDir),exoColdAir,exoCold),exoVeil);
          #ifdef OPAQUE
          gl_FragColor.a=(finishSoak>.02?finishWet(finishSoak):finishLight(totalEmissiveRadiance))*(1.-exoVeil)+exoVeil;
          #endif
          #include <tonemapping_fragment>`);
      shader.fragmentShader='uniform float exoFloor;\n'+shader.fragmentShader;
      shader.uniforms.exoFloor=this.floor;
    };
    m.customProgramCacheKey=()=>key+'-exo-air-4';
    m.needsUpdate=true;
  }
  private readonly ember=new T.Color();
  /** Height of the ground at the hunter's feet: the mist starts there. */
  readonly floor={value:0};

  /** Clouds in a reduced buffer, then the sky. The scene is drawn over them. */
  sky(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,masked:boolean){
    if(!this.noise){this.noise=bakeNoise(renderer);this.uniforms.exoNoise.value=this.noise.texture;}
    const q=tuning.quality[this.tier],o=this.own,volume=q.steps>0&&!masked;
    o.hasClouds.value=volume?1:0;
    if(volume){
      const size=renderer.getDrawingBufferSize(this.size),w=Math.max(8,Math.ceil(size.x*q.scale)),h=Math.max(8,Math.ceil(size.y*q.scale));
      if(this.target.width!==w||this.target.height!==h)this.target.setSize(w,h);
      o.pixel.value.set(1/w,1/h);o.clouds.value=this.target.texture;
      const before=renderer.getRenderTarget(),auto=renderer.autoClear;
      renderer.autoClear=false;
      renderer.setRenderTarget(this.target);this.draw(renderer,camera,this.cloudPass);
      renderer.setRenderTarget(before);renderer.autoClear=auto;
    }
    this.draw(renderer,camera,this.skyPass);
  }
  /** Seen from above, the deck lies in front of the ground but behind the craft. */
  veil(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
    const above=camera.position.y>this.uniforms.exoLayer.value.x;
    if(!above||!this.own.hasClouds.value)return;
    const near=70,{near:n,far:f}=camera;
    this.front.value=(f+n)/(f-n)-2*f*n/((f-n)*near);
    this.draw(renderer,camera,this.veilPass);
  }
  private draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,material:T.Material){
    this.mesh.material=material;
    renderer.render(this.scene,camera);
  }
  dispose(){
    this.noise?.dispose();this.blank.dispose();this.target.dispose();this.quad.dispose();
    this.cloudPass.dispose();this.skyPass.dispose();this.veilPass.dispose();this.key.dispose();this.fill.dispose();
  }
}
