import * as T from 'three';
import {earthSampling} from './earthSampling.ts';
import {cloudFunctions,cloudSize,weatherBudget,weatherVolume,weatherDensity,cloudTop,cloudCover} from './planetWeather.ts';
import {WeatherTiming} from './weatherTiming.ts';
import type {Weather} from './weather.ts';
import type {PlanetFrame} from './planetFrame.ts';
import type {Quality} from './fieldCamera.ts';

const radius=6378137;
const march=`
varying vec3 look;
uniform sampler2D noiseMap;
uniform vec3 sun,eye,haze;
uniform int samples;
uniform vec3 windShear;
uniform bool thermal;
uniform float height,cloudOffset,flatten,eyeNorm,groundHeight;
const float PI=3.14159265359;
const float R=${radius}.;
${earthSampling}
${cloudFunctions}

vec2 weatherUV(vec3 n){
  return vec2(.5+atan(n.y,n.x+1.e-12)/(2.*PI),.5+asin(clamp(n.z,-1.,1.))/PI);
}
vec2 roots(float b,float h){
  float x=h/R;
  float c=eyeNorm-x*(2.+x);
  float d=b*b-c;
  if(d<=0.)return vec2(-1.);
  // Use the conjugate branch on the near root to retain precision when
  // entering from a few metres above, or looking up from inside the layer.
  float a=-b-sign(b==0.?1.:b)*sqrt(d);
  return vec2(min(a,c/a),max(a,c/a));
}

void main(){
  gl_FragColor=vec4(0.);
  gl_FragDepth=1.;
  vec3 axis=vec3(1.,1.,flatten);
  vec3 origin=eye*axis,ray=normalize(look*axis);
  float b=dot(origin,ray);
  vec2 outer=roots(b,cloudTop);
  if(outer.y<=0.)return;
  float start=max(0.,outer.x),end=outer.y;
  vec2 ground=roots(b,0.);
  if(ground.x>0.)end=min(end,ground.x);
  if(end<=start)return;
  // A tangent can cross two distinct pieces of the cloud shell. Compress
  // just the clear gap between them, never integrate the far side of Earth.
  vec2 inner=clamp(roots(b,cloudBase),start,end);
  float gap=inner.y-inner.x,span=end-start-gap;
  if(span<=0.)return;
  float centre=start+min(span*.46,17000./R);
  if(centre>=inner.x)centre+=gap;
  vec3 anchor=normalize((origin+ray*centre)*axis);
  // Resolve a near front progressively toward the shared orbital texture.
  float cover=mix(clouds(weatherUV(anchor)),localFront.x,localFront.w);
  float farField=smoothstep(52000.,181000.,height);
  float day=smoothstep(-.13,.185,dot(anchor,sun));
  float dusk=exp(-abs(dot(anchor,sun)+.012)*13.);
  float toward=max(dot(normalize(look),sun),0.);
  float forwardScatter=.43*pow(toward,12.)+.56*pow(toward,120.);
  vec3 ambient=mix(vec3(.026,.049,.107),vec3(.354,.443,.565),day);
  vec3 beam=mix(vec3(.95,.37,.11),vec3(.99,.97,.925),smoothstep(.012,.34,dot(anchor,sun)));
  beam*=smoothstep(-.075,.07,dot(anchor,sun));
  float rain=localFront.y;
  beam*=1.-.53*rain;
  ambient*=1.-.38*rain;
  ambient+=vec3(.39,.46,.56)*localFront.z;
  // Stable per-pixel stratification. The camera can stop without temporal
  // noise, history reprojection or disocclusion streaks.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float lengthM=min(span*R,mix(63000.,550000.,farField));
  float count=max(1.,float(samples));
  float nearWeight=1.-smoothstep(60000.,179000.,start*R);
  // Spend most of the steps in the first few kilometres at grazing angles.
  // The linear tail keeps the distant horizon continuous.
  float bias=smoothstep(5000.,35000.,lengthM)*nearWeight*.88;
  float startM=start*R;
  float first=0.,trans=1.;
  vec3 color=vec3(0.);
  vec3 lightDir=windFrame(sun*axis);
  vec3 startWind=windFrame((origin+ray*start)*R),windRay=windFrame(ray);

  for(int i=0;i<24;i++){
    if(i>=samples||trans<.016)break;
    float k=float(i);
    float stepM=lengthM/count*(1.-bias+bias*(2.*k+1.)/count);
    float x=lengthM*k/count*(1.-bias+bias*k/count)+(.5+.32*(jitter-.5))*stepM;
    if(x>=(inner.x-start)*R)x+=gap*R;
    float metres=startM+x;
    float t=metres/R;
    float q=eyeNorm+t*(2.*b+t);
    float h=R*q/(1.+sqrt(max(0.,1.+q)));
    // Fade the part of a cloud column below a nearby plateau or lake.
    // Avoid a hard cut when the local elevation changes on a steep slope.
    float floorH=groundHeight*(1.-smoothstep(22000.,55000.,metres));
    float column=columnAt(h)*smoothstep(-110.,610.,h-floorH);
    if(column<=.001)continue;
    vec3 p=startWind+x*windRay;
    float shape=formation(p);
    if(weatherTier>0&&metres<39000.){
      vec3 eddies=p+windShear*(.24+.76*column);
      float erosion=textureLod(cloudNoise,eddies/8940.,0.).r-.5;
      if(weatherTier>1&&metres<14500.)erosion+=.53*(textureLod(cloudNoise,(eddies+.38*windShear)/3020.,0.).r-.5);
      shape+=erosion*.133*nearWeight;
    }
    // A long ray crosses more cells than it can resolve. Dampen sub-step
    // peaks and extinction beyond the local visibility of the air column.
    float localAir=1.-smoothstep(6000.,29000.,height);
    float distant=smoothstep(820.,5500.,stepM);
    shape=mix(shape,.51,distant*.48);
    float d=massAt(column,shape,cover);
    d*=1.-localAir*smoothstep(12000.,53000.,metres);
    if(d<.003)continue;
    float a=1.-exp(-d*stepM*.00114);
    if(first==0.&&a>.016)first=metres;
    float high=clamp((h-cloudBase)/(cloudTop-cloudBase),0.,1.);
    float shade=column;
    if(weatherTier>0&&day>.01){
      float above=columnAt(h+dot(sun,anchor)*610.);
      shade=massAt(above,formation(p+lightDir*610.),cover);
      if(weatherTier>1){
        float farther=columnAt(h+dot(sun,anchor)*1680.);
        shade+=.48*massAt(farther,formation(p+lightDir*1680.),cover);
      }
    }
    // Approximate a second diffuse scattering event in thick formations.
    float transmission=exp(-shade*1.72);
    float direct=transmission*(1.-.27*d)+.17*high;
    float multiple=(1.-transmission)*(.084+.11*high)*(.6+.4*d);
    vec3 tint=ambient*(.88+.34*high)+beam*(.114+.47*direct+forwardScatter*(.19+.394*direct));
    tint+=beam*multiple+vec3(.27,.064,.023)*dusk*(.32+high);
    vec3 excess=max(vec3(0.),tint-.842);
    tint=min(tint,vec3(.842))+excess/(1.+excess*6.33);
    if(thermal)tint=vec3(.093,.27,.39)+vec3(.104,.156,.13)*(1.-high);
    float aerial=(1.-exp(-metres*.000030))*exp(-max(0.,height)*.000084);
    tint=mix(tint,haze,aerial*.92);
    color+=trans*a*tint;
    trans*=1.-a;
  }
  float alpha=1.-trans;
  // The far atlas takes over with the same synoptic noise, wind and clock.
  // Subpixel towers converge to fractional cover instead of flickering.
  if(farField>0.){
    vec3 tint=mix(vec3(.064,.103,.155),vec3(.91,.947,.985),day);
    tint+=vec3(.62,.27,.10)*dusk;
    if(thermal)tint=vec3(.23,.41,.49);
    float distant=cover*mix(.53,.87,smoothstep(130000.,940000.,height));
    color=mix(color,tint*distant,farField);
    alpha=mix(alpha,distant,farField);
  }
  float horizon=mix(1.-smoothstep(46000.,123000.,startM),1.,smoothstep(9000.,47000.,height));
  gl_FragColor=vec4(color,alpha)*horizon;
  if(gl_FragColor.a>.004)gl_FragDepth=log2(1.+(first>0.?first:centre*R)/length(look*axis))/28.;
}`;

// Both render targets are owned by this pass. Depth holds a logarithmic
// camera distance, independent of the two projection ranges used for flight.
export class PlanetClouds {
  private scene=new T.Scene();
  private volume:T.Data3DTexture;
  private field=weatherVolume();
  private material:T.ShaderMaterial;
  private target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,
  });
  private timing=new WeatherTiming();
  private lastView=new T.Matrix4();
  private lastBasis=new T.Matrix3();
  private lastLens=new T.Matrix4();
  private lastDate=NaN;
  private lastFloor=NaN;
  private lastThermal=false;
  private quality:Quality='auto';
  private noise:Uint8Array;
  private centre=new T.Vector3();
  private reach=new T.Vector3();
  readonly shared;
  readonly stats={width:0,height:0,steps:0,coverage:0,shade:0,immersion:0,
    timing:this.timing.stats,passes:0,reused:0,precipitation:0};

  constructor(screen:T.PlaneGeometry,vertexShader:string,uniforms:Record<string,T.IUniform>){
    this.noise=uniforms.noiseMap.value.image.data;
    const texture=this.volume=new T.Data3DTexture(this.field,cloudSize,cloudSize,cloudSize);
    texture.format=T.RedFormat;texture.type=T.UnsignedByteType;
    texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping;
    texture.minFilter=texture.magFilter=T.LinearFilter;
    texture.needsUpdate=true;
    this.shared={
      weatherTier:{value:1},cloudNoise:{value:texture},cloudSpin:{value:new T.Vector2(1,0)},
      localFront:{value:new T.Vector4()},indirect:{value:new T.Vector4(0,0,0,1)},
      localCover:{value:0},cloudSolar:{value:new T.Vector3()},cloudImage:{value:this.target.texture},
    };
    this.material=new T.ShaderMaterial({
      vertexShader,fragmentShader:march,depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth,
      uniforms:{...uniforms,...this.shared,samples:{value:14},windShear:{value:new T.Vector3()},groundHeight:{value:0}},
    });
    const plane=new T.Mesh(screen,this.material);
    plane.frustumCulled=false;
    this.scene.add(plane);
    Object.assign(uniforms,this.shared,{cloudRange:{value:this.target.depthTexture}});
  }

  setQuality(mode:Quality){
    if(mode!==this.quality)this.lastDate=NaN;
    this.timing.modeChanged(mode);
    this.quality=mode;
  }

  update(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,frame:PlanetFrame,w:Weather|undefined){
    const {lat,lon,jd,thermal,dt}=frame;
    const floor=frame.altitude-frame.agl;
    const u=this.material.uniforms,height=u.height.value,offset=u.cloudOffset.value;
    const {width,height:h}=renderer.domElement;
    const gl=renderer.getContext() as WebGL2RenderingContext;
    if(height<42000&&dt>0)this.timing.prepare(gl,dt);
    const pressure=this.timing.stats.pressure;
    const budget=weatherBudget(this.quality,width,h,height,pressure);
    const sameBudget=this.stats.width===budget.width&&this.stats.height===budget.height&&this.stats.steps===budget.steps;
    u.groundHeight.value=floor;
    const sun=u.sun.value;
    const axis=u.flatten.value;
    this.shared.cloudSpin.value.set(Math.cos(offset*Math.PI*2),Math.sin(offset*Math.PI*2));
    this.shared.weatherTier.value=pressure>=2?0:budget.tier;
    this.shared.cloudSolar.value.set(sun.x,sun.y,sun.z*axis);
    this.stats.width=budget.width;this.stats.height=budget.height;
    this.stats.steps=u.samples.value=budget.steps;
    const front=this.shared.localFront.value;
    const near=1-T.MathUtils.smoothstep(height,6400,38500);
    const rain=this.stats.precipitation=(w?.precipitation??0)*near;
    front.set(w?.cloud??0,rain,thermal?0:(w?.lightning??0)*near,.64*near);
    const phase=((jd-2451545)*86400/45)%(2*Math.PI);
    u.windShear.value.set(w?.windX??0,0,w?.windZ??0)
      .applyMatrix3(u.toEarth.value).multiplyScalar(45*near*Math.sin(phase));
    const cover=T.MathUtils.lerp(cloudCover(this.noise,lat,lon,offset),front.x,front.w);
    this.stats.coverage=this.shared.localCover.value=cover;
    const p=this.centre.copy(u.eye.value).multiplyScalar(radius);
    p.z*=axis;
    const mu=this.shared.cloudSolar.value.dot(p)/p.length();
    const level=Math.max(3450,height);
    const projected=this.reach.copy(p).addScaledVector(this.shared.cloudSolar.value,(level-height)/Math.max(.115,mu));
    this.stats.shade=height<cloudTop?
      T.MathUtils.smoothstep(mu,.012,.19)*weatherDensity(this.field,projected,level,cover,offset,rain):0;
    this.stats.immersion=weatherDensity(this.field,p,height,cover,offset,rain)*
      T.MathUtils.smoothstep(height-floor,-110,610);
    if(!u.globeOpacity.value){this.lastDate=NaN;return;}
    // A stationary view can share one integration for up to a metre of
    // high-altitude wind travel. Never reuse through motion, fog or flashes.
    const delta=Math.abs(jd-this.lastDate)*86400;
    if(sameBudget&&this.lastThermal===thermal&&this.lastFloor===floor&&
      (delta===0||delta<1/30&&this.stats.immersion===0&&front.z===0&&this.stats.precipitation<.005)&&
      this.lastView.equals(camera.matrixWorld)&&this.lastLens.equals(camera.projectionMatrix)&&
      this.lastBasis.equals(u.toEarth.value)&&!gl.isContextLost()){
      this.stats.reused++;
      return;
    }
    const saved=renderer.getRenderTarget(),auto=renderer.autoClear;
    const face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel();
    try{
      this.target.setSize(budget.width,budget.height);
      renderer.setRenderTarget(this.target);
      renderer.autoClear=false;
      if(height<42000&&dt>0)this.timing.begin();
      renderer.render(this.scene,camera);
      this.stats.passes++;
      this.lastView.copy(camera.matrixWorld);
      this.lastLens.copy(camera.projectionMatrix);
      this.lastBasis.copy(u.toEarth.value);
      this.lastDate=jd;
      this.lastThermal=thermal;
      this.lastFloor=floor;
    }finally{
      this.timing.end();
      renderer.setRenderTarget(saved,face,mip);
      renderer.autoClear=auto;
    }
  }

  dispose(){this.timing.dispose();this.material.dispose();this.volume.dispose();this.target.dispose();this.scene.clear();}
}
