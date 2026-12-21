import {satelliteShader,satelliteUniforms} from './globeDetail.ts';
import * as T from 'three';
import type {PlanetClouds} from './PlanetClouds.ts';
import {cloudFunctions} from './planetWeather.ts';
import {swellUniforms,oceanModes,oceanReflection} from './planetOcean.ts';

export type ShoreTile={map:T.Texture;center:T.Vector2};

// Periodic height, two signed gradients and loose grit. The renderer reuses
// the same mip chain at rotated, unrelated metric scales on land and water.
function reliefNoise() {
  const size=128,mask=size-1;
  const bytes=new Uint8Array(size*size*4),signal=new Float32Array(size*size);
  let seed=3819;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let n=4;n<=size;n*=2) {
    const field=Float32Array.from({length:n*n},random);
    for(let i=0;i<signal.length;i++) {
      const x=(i&mask)*n/size,z=(i>>7)*n/size;
      const a=x|0,b=z|0,c=(a+1)%n,d=(b+1)%n;
      const u=x-a,v=z-b,t=u*u*(3-2*u),s=v*v*(3-2*v);
      signal[i]+=((field[a+n*b]*(1-t)+field[c+n*b]*t)*(1-s)+
        (field[a+n*d]*(1-t)+field[c+n*d]*t)*s-.5)/Math.pow(n,.49);
    }
  }
  const sample=(x:number,y:number)=>signal[(x&mask)+size*(y&mask)];
  const byte=(n:number)=>Math.min(255,Math.max(0,128+255*n));
  for(let i=0;i<signal.length;i++) {
    const x=i&mask,z=i>>7;
    bytes[i*4]=byte(signal[i]);
    bytes[i*4+1]=byte((sample(x+1,z)-sample(x-1,z))*5);
    bytes[i*4+2]=byte((sample(x,z+1)-sample(x,z-1))*5);
    bytes[i*4+3]=255*random();
  }
  const noise=new T.DataTexture(bytes,size,size);
  noise.magFilter=T.LinearFilter;
  noise.minFilter=T.LinearMipmapLinearFilter;
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.generateMipmaps=true;
  noise.needsUpdate=true;
  return noise;
}

const vertexShader=`
attribute vec4 coarser,stream,coarseStream;
attribute vec2 gridPoint;
attribute vec4 tint,groundData,harbour;
uniform mat4 earthBasis;
uniform vec2 center;
uniform float heightScale;
varying vec3 world,geo;
varying vec2 metric;
varying vec4 palette,waterData;
varying vec3 soil;
varying vec2 dock;
varying float cloudShade;
uniform vec3 cloudSolar,dockCenter;
uniform bool hasWeather;
${cloudFunctions}
${oceanModes}
#include <fog_pars_vertex>
void main(){
  float stepM=groundData.x;
  vec2 cells=abs(gridPoint-center)/stepM;
  float blend=smoothstep(13.,17.,max(cells.x,cells.y));
  blend=max(blend,smoothstep(1.25,2.,heightScale/stepM));
  vec3 p=mix(position,coarser.xyz,blend);
  world=(modelMatrix*vec4(p,1.)).xyz;
  geo=(earthBasis*vec4(p,1.)).xyz*vec3(1.,1.,1.006739497);
  palette=tint;
  // Morph the signed shore and the watercourse with the same triangles
  // as the ground, including when a ring disappears during ascent.
  soil=vec3(mix(groundData.y,coarser.w,blend),groundData.zw);
  waterData=mix(stream,coarseStream,blend);
  dock=mix(harbour.xy,harbour.zw,blend);
  metric=p.xz;
  cloudShade=0.;
  if(hasWeather){
    vec3 surface=geo*vec3(1.,1.,.99664719);
    cloudShade=overcast(surface,cloudSolar,dock.x,localCover);
  }
  // Bank and harbour geometry stays at chart level. Coincident ring
  // vertices use world position, never the ring index, for phase and fade.
  float wet=smoothstep(.35,6.8,-soil.x)*(1.-smoothstep(.0,.4,dock.y));
  float reach=length(cameraPosition-world);
  if(wet>.0&&reach<240.){
    float sheltered=1.-.86*smoothstep(.0,.42,waterData.y);
    if(dockCenter.z>0.)sheltered*=smoothstep(dockCenter.z,dockCenter.z+16.,length(metric-dockCenter.xy));
    world.y+=wet*waveProfile(world.xz,vec2(0.)).z*sheltered*(1.-smoothstep(42.,240.,reach));
  }
  vec4 mvPosition=viewMatrix*vec4(world,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;

const fragmentShader=`
${satelliteShader}
uniform sampler2D noiseMap,earthDay,earthNight,contacts;
uniform sampler2D shoreTile;
uniform vec2 shoreCenter;
uniform float hasTile;
uniform vec2 coverCenter;
uniform vec3 dockCenter;
uniform vec3 sunlight;
uniform float clockTime,thermal,hasMap,hasNight,fadeStart,opacity;
varying vec3 world,geo;
varying vec2 metric;
varying vec4 palette,waterData;
varying vec3 soil;
varying vec2 dock;
varying float cloudShade;
uniform int weatherTier;
${oceanModes}
${oceanReflection}
#include <fog_pars_fragment>
void main(){
  vec3 view=cameraPosition-world;
  float radius=length(world.xz);
  float mask=opacity*(1.-smoothstep(fadeStart,fadeStart*1.42,radius));
  if(mask<=.001) discard;
  float reach=length(view);
  view/=max(reach,.01);
  vec3 up=normalize(world+vec3(0.,6371000.,0.));
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  float slope=1.-clamp(dot(up,normal),0.,1.);
  float light=dot(sunlight,up);
  float day=smoothstep(-.16,.22,light);
  float farMix=smoothstep(700.,21000.,reach);
  float inland=smoothstep(.02,.48,waterData.y);
  float currentStrength=length(waterData.zw);
  float river=smoothstep(.22,.85,currentStrength);
  // The flow vector gives the tangent and its interpolated length gives
  // support for that tangent. Fade uncertain ends back into the bank.
  float offset=waterData.x+dot(metric,vec2(-waterData.w,waterData.z));
  float bank=(abs(offset)-waterData.y)/max(.002,currentStrength);
  float loss=1.-smoothstep(.08,.47,currentStrength);
  float shore=currentStrength>.08?min(soil.x,bank+loss*740.):soil.x;
  float surf=clamp(.65*fwidth(shore),.054,120.);
  float dry=smoothstep(-surf,surf,shore);
  // Where a harbour wall connects the two levels, water ends at MSL.
  // Never run the specular sea shader up the intervening triangles.
  float harbourWeight=smoothstep(.22,.96,dock.y);
  float heel=smoothstep(.015,.095,dock.x);
  float masonry=harbourWeight*(1.-smoothstep(4.,13.,dock.x));
  if(dockCenter.z>0.&&masonry>.95&&shore<0.&&dock.x>.005&&length(metric-dockCenter.xy)<dockCenter.z)discard;
  dry=mix(dry,heel,masonry);
  float beach=1.-smoothstep(.0,2.+min(1200.,reach*.019),abs(shore));
  vec3 base=palette.rgb;
  vec3 lights=vec3(0.);
  if(hasMap>.5&&reach>700.) {
    // atan of the interpolated normal avoids stretching a triangle across
    // Greenwich when its corners straddle the date line.
    vec3 n=normalize(geo);
    vec2 uv=vec2(atan(n.y,n.x+1.e-10)*.15915494,asin(clamp(n.z,-1.,1.))*.31830989)+.5;
    if(hasTile>.5&&reach>23000.) {
      // Borrow the globe's filtered lake mask where individual triangles
      // become wider than its texels. Keep the fine shore near the player.
      vec2 offset=(uv-.5)*vec2(360.,180.)-shoreCenter;
      offset.x-=360.*floor(offset.x/360.+.5);
      float tileWeight=1.-smoothstep(5.,7.9,max(abs(offset.x),abs(offset.y)));
      vec3 basin=texture2D(shoreTile,.5+offset*vec2(.0625,-.0625)).rgb;
      float lake=clamp(basin.b-basin.r,0.,1.);
      float cover=smoothstep(.15,.83,lake)*tileWeight*smoothstep(23000.,59000.,reach);
      dry=min(dry,1.-cover);
      inland=max(inland,cover);
    }
    float lod=clamp(log2(max(.001,reach/1750000.)),0.,6.);
    vec3 mapColor=textureLod(earthDay,uv,lod).rgb;
    base=mix(base,mapColor,farMix*.77);
    if(hasNight>.5) {
      vec3 city=textureLod(earthNight,uv,lod).rgb;
      lights=city*city*farMix*(1.-day);
    }
  }
  if(satelliteFrame.w>.5&&thermal<.5&&dry>0.){
    vec3 n=normalize(geo);
    vec2 uv=vec2(atan(n.y,n.x+1.e-10)*.15915494,asin(clamp(n.z,-1.,1.))*.31830989)+.5;
    vec4 survey=satelliteNear(uv,world);
    // At walking height preserve real colours where close photographs
    // resolve them. Coarser imagery contributes only at longer distances.
    float texel=satelliteCurve.w;
    float closeWeight=1.-smoothstep(.20,2.,texel);
    float resolved=mix(smoothstep(2.*texel,35.*texel,reach),.96,closeWeight);
    base=mix(base,survey.rgb,survey.a*dry*.93*resolved);
  }
  vec3 sum=vec3(0.);
  float detail=1.-farMix;
  mat2 twist=mat2(.8,.6,-.6,.8);
  if(dry>0.) {
    if(detail>0.) {
      vec2 wide=metric/3147.;
      vec2 warp=vec2(texture2D(noiseMap,wide).r,texture2D(noiseMap,twist*wide*.57).r);
      vec4 patchwork=texture2D(noiseMap,twist*metric/337.+warp*.96);
      vec4 bed=texture2D(noiseMap,metric/18.+patchwork.r*.31);
      vec4 fine=texture2D(noiseMap,twist*metric/1.76+bed.r*.14);
      float stone=smoothstep(.003,.051,slope);
      float ridge=abs(bed.r-.48);
      float veins=(1.-smoothstep(.004,.038+fwidth(bed.r),ridge))*(1.-smoothstep(.06,.45,length(fwidth(metric))));
      vec3 rock=mix(vec3(.26,.26,.27),vec3(.68,.65,.56),patchwork.r);
      rock*=1.-veins*.32;
      vec3 sand=mix(vec3(.86,.74,.54),vec3(.49,.43,.31),inland);
      vec3 ground=mix(base,rock,stone*(1.-.7*soil.z));
      if(palette.w>.01) {
        float exposed=.47*patchwork.r+.36*bed.r+.17*fine.r;
        float snow=smoothstep(.53,.71,exposed-.67*slope);
        vec3 scree=mix(vec3(.23,.27,.25),vec3(.54,.55,.57),bed.r);
        scree*=1.-veins*.36;
        ground=mix(ground,mix(scree,vec3(.79,.86,.92),snow),palette.w);
      }
      ground=mix(ground,sand,.51*beach*(1.-soil.z));
      float meadow=inland*(1.-smoothstep(1.,24.+48.*patchwork.r,abs(shore)))*(1.-beach);
      ground*=mix(vec3(1.),vec3(.69,.85,.77),meadow*(1.-soil.z));
      float wetBank=1.-smoothstep(.08,.78+surf,abs(shore));
      ground*=1.-wetBank*(.14+.15*inland);
      float ripples=sin((metric.x+metric.y*.36+bed.r*.71)*22.)*.038;
      float frost=soil.z*(1.-smoothstep(.06,.27,slope));
      float close=1.-smoothstep(.012,.14,length(fwidth(metric)));
      float middle=1.-smoothstep(.22,1.3,length(fwidth(metric)));
      float fleck=.38*(warp.x-.5)+.37*(patchwork.r-.5)+middle*(.25*(bed.r-.5)+.21*(fine.r-.5)+.27*(fine.a-.5));
      ground*=1.+(1.-frost*.6)*(fleck+soil.y*close*ripples);
      ground+=vec3(.02,.047,.07)*veins*frost;
      normal=normalize(normal+vec3(fine.g+bed.g-1.,0.,fine.b+bed.b-1.)*.22*detail);
      if(reach<19.) ground*=1.-.58*texture2D(contacts,(metric-coverCenter)/51.2+.5).r*(1.-smoothstep(11.,19.,reach));
      if(masonry>.001) {
        float apron=(1.-smoothstep(9.,14.,shore))*masonry;
        float face=max(smoothstep(.004,.14,slope),1.-smoothstep(.6,2.,dock.x));
        vec2 slabs=metric*mat2(.8,.6,-.6,.8)/vec2(2.4,1.2);
        vec2 dist=abs(fract(slabs+.5)-.5);
        vec2 pixel=max(fwidth(slabs),vec2(.0001));
        vec2 line=(1.-smoothstep(vec2(.003),vec2(.004)+pixel,dist))*(1.-smoothstep(.015,.1,pixel));
        float seams=max(line.x,line.y);
        float tide=1.-smoothstep(.08,.75,dock.x+.24*(bed.r-.5));
        vec3 stonework=mix(vec3(.54,.51,.46),vec3(.39,.405,.41),face);
        stonework*=1.+.15*(bed.r-.5)+.095*(fine.a-.5)*close-.19*seams*(1.-face);
        stonework*=1.-.41*tide;
        float stripe=(1.-smoothstep(.04,.08+surf,abs(shore-.76)))*middle;
        stonework=mix(stonework,vec3(.94,.69,.19),stripe*(1.-face)*.82);
        ground=mix(ground,stonework,apron);
      }
      base=mix(base,ground,detail);
    }
    float diffuse=max(0.,dot(sunlight,normal));
    float bounce=.33+.24*normal.y;
    vec3 warm=mix(vec3(1.,.61,.38),vec3(1.,.99,.91),smoothstep(.0,.42,light));
    sum=base*base*(vec3(.014,.025,.054)+day*(vec3(.49,.60,.82)*bounce+warm*diffuse*.94*(1.-.59*cloudShade)))+lights;
    if(farMix>0.) {
      vec2 broad=metric/118000.;
      vec2 undulation=vec2(texture2D(noiseMap,broad).r,texture2D(noiseMap,twist*broad*.63).r);
      float relief=texture2D(noiseMap,metric/6270.+undulation).r;
      sum*=1.+farMix*(.78*(relief-.5)+.64*(undulation.y-.5));
    }
  }
  if(dry<1.) {
    vec3 water=mix(vec3(.033,.26,.4),vec3(.14,.66,.68),beach);
    vec3 fresh=mix(vec3(.068,.34,.39),vec3(.18,.48,.42),max(.55*river,beach));
    water=mix(water,fresh,inland);
    vec3 wave=up;
    float froth=0.;
    float gust=0.;
    if(reach>65.) {
      // Wind streaks and sediment at flight scale. Perturb the reflection
      // without displacing the water surface away from its modelled level.
      vec2 broad=metric/25360.;
      vec2 field=vec2(texture2D(noiseMap,broad).r,texture2D(noiseMap,twist*broad*1.83).r);
      float fetch=texture2D(noiseMap,metric/vec2(3850.,872.)+field*.74+clockTime*.00056).r;
      float crosswind=texture2D(noiseMap,twist*metric/vec2(930.,390.)+field*.87).r;
      gust=dot(vec3(field.x,fetch,crosswind)-.5,vec3(.44,.36,.2))*smoothstep(65.,520.,reach);
      water*=1.+vec3(.58,.64,.41)*gust;
    }
    if(detail>0.) {
      float t=clockTime;
      float breeze=mix(1.,.51,inland);
      vec4 a=texture2D(noiseMap,metric/vec2(29.,9.)+vec2(.011,-.042)*t*breeze);
      vec4 b=texture2D(noiseMap,twist*metric/vec2(7.,4.)+vec2(-.025,.041)*t*breeze);
      if(river>.01) {
        // Two overlapping advection intervals keep bends from stretching
        // over time, including after a long flight or a restored session.
        float u=fract(t*.22),v=fract(u+.5);
        vec2 drift=waterData.zw*4.4;
        vec4 a0=texture2D(noiseMap,(metric-drift*u)/7.4);
        vec4 a1=texture2D(noiseMap,(metric-drift*v)/7.4+.37);
        b=mix(b,mix(a1,a0,1.-abs(2.*u-1.)),river);
      }
      vec2 ripple=a.gb-.5+(.49+river*.68)*(b.gb-.5);
      vec3 swellSample=waveProfile(world.xz,fwidth(world.xz));
      vec2 broadSlope=swellSample.xy*(1.-smoothstep(240.,830.,reach))*(1.-.8*inland);
      vec2 gradient=ripple*(.23-.13*inland)-broadSlope;
      wave=normalize(up+vec3(gradient.x,0.,gradient.y)*detail);
      water*=.81+.28*a.r+.12*b.r;
      float fringe=1.-smoothstep(.01,.27+surf,abs(shore));
      froth=smoothstep(.65,.89,.54*b.r+.46*a.a)*beach*(1.-.72*inland);
      // Broken shallow fronts travel along signed distance towards the
      // shoreline. Derivative filtering suppresses far-distance aliasing.
      float coast=(1.-inland)*(1.-masonry)*(1.-smoothstep(1.,11.,abs(shore)));
      float resolved=1.-smoothstep(.18,1.3,surf);
      float phase=shore*1.22-t*1.91+2.7*a.r+.88*b.r;
      float breaker=smoothstep(.53,.99,sin(phase)+.43*(b.r-.5));
      float wash=smoothstep(.31,.77,.44*a.r+.24*b.r+.32*a.a);
      froth+=coast*resolved*(.54*breaker+.26*fringe)*(.3+.70*wash);
      froth+=inland*fringe*(.05+.14*river)*smoothstep(.35,.71,a.r+b.r*.18);
    }
    if(hasMap>.5) water=mix(water,base,farMix*(.47-.39*inland));
    float fresnel=pow(1.-clamp(dot(view,wave),0.,1.),4.);
    vec3 reflected=reflect(-view,wave);
    float specular=clamp(dot(sunlight,reflected),0.,1.);
    float glitter=pow(specular,220.)+.37*pow(specular,38.)+.8*pow(specular,680.);
    vec3 sky=reflectSky(reflected,up,light);
    vec3 sea=mix(water*water,sky,.065-.035*inland+(.68+.06*inland)*fresnel);
    sea*=1.+gust*.34;
    vec3 sunTint=mix(vec3(1.,.42,.13),vec3(1.,.88,.69),smoothstep(.0,.34,light));
    sea=(sea+vec3(.67,.81,.84)*min(1.,froth))*(1.-.29*cloudShade);
    sea=(sea+sunTint*glitter*(1.-.85*cloudShade)*1.5)*(.025+day*.94);
    // Floating pack ice is a visual cover. Water remains non-landable.
    float polar=(1.-inland)*smoothstep(.963,.988,normalize(geo).z);
    if(polar>0.) {
      float floe=texture2D(noiseMap,metric/62000.).r;
      float pack=texture2D(noiseMap,twist*metric/7200.+floe*.94).r;
      float rind=mix(texture2D(noiseMap,metric/330.+pack*.4).r,.5,smoothstep(1000.,17000.,reach));
      float snow=.62*floe+.28*pack+.10*rind;
      float lead=abs(snow-.48);
      float fractured=smoothstep(.001,.013,lead);
      vec3 cap=mix(vec3(.31,.52,.62),vec3(.87,.94,.99),smoothstep(.0,.081,lead));
      cap*=.73+.27*rind;
      sea=mix(sea,cap*(.10+.83*day),polar*fractured);
    }
    sum=mix(sea,sum,dry);
  }
  if(thermal>.5) sum=vec3(.008,.025,.084)+dry*(vec3(.05,.22,.26)*(.75-.38*slope))+lights*.3;
  gl_FragColor=vec4(sum,mask);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function soilShader(contacts:T.Texture,center:T.Vector2,day?:T.Texture,night?:T.Texture,tile?:ShoreTile,weather?:PlanetClouds['shared']) {
  const noise=reliefNoise();
  const uniforms={
    ...T.UniformsUtils.clone(T.UniformsLib.fog),...satelliteUniforms,
    ...weather??{weatherTier:{value:0},cloudSolar:{value:new T.Vector3()},cloudImage:{value:null},
      cloudNoise:{value:null},cloudSpin:{value:new T.Vector2(1,0)},localCover:{value:0}},
    hasWeather:{value:!!weather},swell:{value:swellUniforms()},
    earthBasis:{value:new T.Matrix4()},center:{value:new T.Vector2()},heightScale:{value:0},
    noiseMap:{value:noise},earthDay:{value:day??noise},earthNight:{value:night??noise},
    contacts:{value:contacts},coverCenter:{value:center},dockCenter:{value:new T.Vector3()},
    shoreTile:{value:tile?.map??noise},shoreCenter:{value:tile?.center??new T.Vector2()},hasTile:{value:tile?1:0},
    hasMap:{value:day?1:0},hasNight:{value:night?1:0},clockTime:{value:0},
    sunlight:{value:new T.Vector3()},thermal:{value:0},fadeStart:{value:65000},opacity:{value:1},
  };
  const shader=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
    fog:true,transparent:true,depthWrite:true});
  shader.addEventListener('dispose',()=>noise.dispose());
  return shader;
}
