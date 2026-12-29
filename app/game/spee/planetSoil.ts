import {bedUniforms} from './EarthBeds.ts';
import {bedVertex,bedsGLSL,bedsDetail} from './earthFloorShader.ts';
import {horizonShader,satelliteShader,satelliteUniforms} from './globeDetail.ts';
import * as T from 'three';
import type {PlanetClouds} from './PlanetClouds.ts';
import {cloudFunctions} from './planetWeather.ts';
import {swellUniforms,oceanModes,oceanReflection,oceanShore} from './planetOcean.ts';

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
attribute vec4 tint,harbour;
attribute vec2 groundData,soilFlags;
uniform vec3 bedIds;
varying vec3 bedWeights,bedAlternatives;
varying vec2 soilLife;
attribute vec3 fineNormal,parentNormal;
varying vec3 hillside;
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
  // A floating shelf ends in a vertical wall. Its two surfaces cannot
  // be averaged into a single ramp when one parent corner is underwater.
  if(min(harbour.y,harbour.w)<-.001&&abs(harbour.y-harbour.w)>.001)blend=0.;
  vec3 p=mix(position,coarser.xyz,blend);
  world=(modelMatrix*vec4(p,1.)).xyz;
  hillside=mat3(modelMatrix)*mix(fineNormal,parentNormal,blend);
  geo=(earthBasis*vec4(p,1.)).xyz*vec3(1.,1.,1.006739497);
  palette=tint;
  // Morph the signed shore and the watercourse with the same triangles
  // as the ground, including when a ring disappears during ascent.
${bedVertex}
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
${horizonShader}
${bedsGLSL}
uniform sampler2D noiseMap,earthDay,earthNight,contacts;
uniform sampler2D shoreTile;
uniform vec2 shoreCenter;
uniform float hasTile;
uniform vec2 coverCenter;
uniform vec3 dockCenter;
uniform vec3 sunlight;
uniform float clockTime,thermal,hasMap,hasNight,fadeStart,opacity;
varying vec3 world,geo,hillside;
varying vec2 metric;
varying vec4 palette,waterData;
varying vec3 soil;
varying vec2 dock;
varying float cloudShade;
uniform int weatherTier;
uniform vec4 localFront,indirect;
#ifdef SUN_SHADOW
uniform highp sampler2DShadow sunShadow;
uniform mat4 sunShadowAt;
#endif
// Share of the sun that reaches the ground past what stands on it.
float sunOpen(){
#ifdef SUN_SHADOW
  vec4 c=sunShadowAt*vec4(world,1.);
  vec2 rim=smoothstep(vec2(0.),vec2(.06),c.xy)*smoothstep(vec2(1.),vec2(.94),c.xy);
  if(rim.x*rim.y<=0.||c.z>1.)return 1.;
  float turn=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.;
  for(int i=0;i<8;i++){
    float a=turn+float(i)*2.3999632;
    sum+=texture(sunShadow,vec3(c.xy+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/8.)*.0011,c.z-.0006));
  }
  return mix(1.,sum/8.,rim.x*rim.y);
#else
  return 1.;
#endif
}
${oceanModes}
${oceanReflection}
${oceanShore}
#include <fog_pars_fragment>
void main(){
  vec3 view=cameraPosition-world;
  float radius=length(world.xz);
  float mask=opacity*(1.-smoothstep(fadeStart,fadeStart*1.42,radius));
  if(mask<=.001) discard;
  float reach=length(view);
  view/=max(reach,.01);
  vec3 up=normalize(world+vec3(0.,6371000.,0.));
  // A quay wall keeps its geometric normal. On natural slopes follow
  // the measured neighbours, including across a ring's moving boundary.
  vec3 faceNormal=normalize(cross(dFdx(world),dFdy(world)));
  float shelf=smoothstep(.0001,.004,-dock.y);
  float escarpment=shelf*(1.-smoothstep(.17,.79,dot(faceNormal,up)));
  vec3 normal=normalize(mix(hillside,faceNormal,max(escarpment,smoothstep(.22,.96,dock.y))));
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
  // The last wave runs up the sand and drains; the modelled shore, and what the hunter may walk on, stay put.
  float tide=shore,along=.5,swash=0.;
  float sandy=(1.-inland)*(1.-river)*(1.-smoothstep(.0,.3,dock.y))*(1.-shelf);
  if(weatherTier>0&&sandy>.01&&reach<190.&&abs(shore)<40.){
    along=textureLod(noiseMap,metric/47.,0.).r;
    swash=swashReach(along,clockTime)*sandy*(1.-smoothstep(70.,190.,reach));
    shore-=swash;
  }
  float dry=smoothstep(-surf,surf,shore);
  // Where a harbour wall connects the two levels, water ends at MSL.
  // Never run the specular sea shader up the intervening triangles.
  float harbourWeight=smoothstep(.22,.96,dock.y);
  float heel=smoothstep(.015,.095,dock.x);
  float masonry=harbourWeight*(1.-smoothstep(4.,13.,dock.x));
  if(dockCenter.z>0.&&masonry>.95&&shore<0.&&dock.x>.005&&length(metric-dockCenter.xy)<dockCenter.z)discard;
  dry=mix(dry,heel,masonry);
  // Only the lowest decimetres of an exposed front meet the water.
  dry=mix(dry,smoothstep(.025,.16,dock.x),shelf);
  float beach=1.-smoothstep(.0,2.+min(1200.,reach*.019),abs(shore));
  vec3 base=palette.rgb;
  vec3 lights=vec3(0.);
  if(hasMap>.5&&reach>700.) {
    // atan of the interpolated normal avoids stretching a triangle across
    // Greenwich when its corners straddle the date line.
    vec3 n=normalize(geo);
    vec2 uv=vec2(atan(n.y,n.x+1.e-10)*.15915494,atan(n.z,length(n.xy))*.31830989)+.5;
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
  float photo=0.;
  if((satelliteFrame.w>.5||colourCurve.w>0.)&&thermal<.5&&dry>0.){
    vec3 n=normalize(geo);
    vec2 uv=vec2(atan(n.y,n.x+1.e-10)*.15915494,atan(n.z,length(n.xy))*.31830989)+.5;
    vec4 survey=satelliteFrame.w>.5?satelliteNear(uv,world):vec4(0.);
    if(survey.a<.999&&horizonFrame.w>.5){
      vec4 wide=horizonNear(uv,world);
      survey=vec4(mix(wide.rgb,survey.rgb,survey.a),max(survey.a,wide.a));
    }
    vec4 natural=colourCurve.w>0.?colourNear(uv,world):vec4(0.);
    float remoteWeight=survey.a;
    survey=landPhoto(survey,natural);
    // At walking height preserve real colours where close photographs
    // resolve them. Coarser imagery contributes only at longer distances.
    float texel=satelliteFrame.w>.5?satelliteCurve.w:10.;
    texel=mix(texel,10.,natural.a*(colourBehind?1.-remoteWeight:1.));
    float closeWeight=1.-smoothstep(.20,2.,texel);
    float resolved=mix(smoothstep(2.*texel,35.*texel,reach),.96,closeWeight);
    photo=survey.a*dry*resolved;
    // Woods come out nearly black and blue in these pictures: give the shade of the leaves some light back.
    float luma=dot(survey.rgb,vec3(.3,.6,.1));
    survey.rgb+=vec3(.016,.024,.002)*(1.-smoothstep(.01,.09,luma));
    base=mix(base,survey.rgb,photo*.93);
  }
  vec3 sum=vec3(0.);
  float detail=1.-farMix;
  mat2 twist=mat2(.8,.6,-.6,.8);
  float soaked=0.,gloss=0.;
  if(dry>0.) {
    if(detail>0.) {
      vec2 wide=metric/3147.;
      vec2 warp=vec2(texture2D(noiseMap,wide).r,texture2D(noiseMap,twist*wide*.57).r);
      vec4 patchwork=texture2D(noiseMap,twist*metric/337.+warp*.96);
      vec4 bed=texture2D(noiseMap,metric/18.+patchwork.r*.31);
      vec4 fine=texture2D(noiseMap,twist*metric/1.76+bed.r*.14);
      // Turf and woods hold up to some twenty degrees; a photograph already shows its own rock.
      float stone=smoothstep(.05,.2,slope)*(1.-.8*photo);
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
        ground=mix(ground,mix(scree,vec3(.79,.86,.92),snow),palette.w*(1.-.85*photo));
      }
      ground=mix(ground,sand,.51*beach*(1.-soil.z));
      // A strand a few metres wide, its edge broken by the dune grass.
      float strand=sandy*(1.-soil.z)*(1.-smoothstep(2.4,6.5+9.*patchwork.r,tide+3.*(bed.r-.5)))*(1.-smoothstep(260.,900.,reach));
      ground=mix(ground,sand*vec3(.93,.92,.90),.82*strand);
      float meadow=inland*(1.-smoothstep(1.,24.+48.*patchwork.r,abs(shore)))*(1.-beach);
      ground*=mix(vec3(1.),vec3(.69,.85,.77),meadow*(1.-soil.z));
      float wetBank=1.-smoothstep(.08,.78+surf,abs(shore));
      ground*=1.-wetBank*(.14+.15*inland);
      // Sand stays dark and shiny below the highest run-up, and a thread of foam marks where it stopped.
      if(weatherTier>0){
        soaked=sandy*(1.-smoothstep(.95,2.3,tide+.8*(bed.r-.5)))*(1.-smoothstep(60.,190.,reach));
        ground*=1.-.40*soaked;
        float mark=1.-smoothstep(.05,.24+surf,abs(tide-1.42-.5*(along-.5)));
        ground=mix(ground,vec3(.93),.42*mark*sandy*lace(fine.r,.26)*(1.-smoothstep(12.,60.,reach)));
      }
      float ripples=sin((metric.x+metric.y*.36+bed.r*.71)*22.)*.038;
      float frost=soil.z*(1.-smoothstep(.06,.27,slope));
      float close=1.-smoothstep(.012,.14,length(fwidth(metric)));
      float middle=1.-smoothstep(.22,1.3,length(fwidth(metric)));
      float fleck=.38*(warp.x-.5)+.37*(patchwork.r-.5)+middle*(.25*(bed.r-.5)+.21*(fine.r-.5)+.27*(fine.a-.5));
      ground*=1.+(1.-frost*.6)*(fleck+soil.y*close*ripples);
      ground+=vec3(.02,.047,.07)*veins*frost;
      normal=normalize(normal+vec3(fine.g+bed.g-1.,0.,fine.b+bed.b-1.)*.22*detail);
${bedsDetail}
      if(reach<19.) ground*=1.-.58*texture2D(contacts,(metric-coverCenter)/51.2+.5).r*(1.-smoothstep(11.,19.,reach));
      if(shelf>.001){
        // Wind sculpts long ridges into the snow. On a vertical face,
        // project the strata along the surveyed edge and height above sea.
        vec2 drift=twist*metric;
        float fluting=texture2D(noiseMap,drift/vec2(2.4,18.)+.31*bed.r).r;
        vec4 furrow=texture2D(noiseMap,drift/vec2(.51,7.3)+.21*fluting).rgba;
        vec3 cap=mix(vec3(.64,.776,.846),vec3(.967,.982,1.),smoothstep(.12,.87,
          .38*fluting+.23*patchwork.r+.23*bed.r+.16*furrow.r));
        cap+=.061*(fine.r+furrow.a-1.)*close;
        ground=mix(ground,cap,shelf*(1.-photo*.91));
        normal=normalize(normal+shelf*vec3(furrow.g-.5,0.,.26*(furrow.b-.5))*.15*close);
        if(escarpment>.001){
          vec2 wall=vec2(dot(metric,vec2(.819,.574)),dock.x);
          vec2 bend=vec2(texture2D(noiseMap,wall/vec2(63.,121.)).r,
            texture2D(noiseMap,wall/vec2(119.,55.)+vec2(.42,.18)).r)-.5;
          wall+=bend*vec2(2.4,1.3);
          vec4 mass=texture2D(noiseMap,wall/vec2(31.3,96.)+bend.y*.14);
          vec4 column=texture2D(noiseMap,wall/vec2(14.,42.)+.102*mass.r);
          vec4 layers=texture2D(noiseMap,wall/vec2(47.,3.75)+column.r*vec2(.08,.127));
          vec4 ribs=texture2D(noiseMap,wall/vec2(2.67,17.4)+.17*column.r+.008*layers.r);
          float cleft=abs(.67*column.r+.33*mass.r-.385+.03*(ribs.r-.5));
          float fissure=(1.-smoothstep(.007,.026+fwidth(cleft),cleft))*smoothstep(.13,.5,mass.r);
          float whitening=smoothstep(.04,.975,.46*mass.r+.31*column.r+.13*layers.r+.10*ribs.r);
          float chill=1.-smoothstep(.12,15.,dock.x+1.6*mass.r);
          vec3 blueIce=mix(vec3(.29,.571,.678),vec3(.943,.969,.988),whitening);
          blueIce*=vec3(1.)-chill*vec3(.41,.19,.09);
          blueIce*=1.+.145*(layers.r-.5)+.058*(ribs.a-.5)-.28*fissure;
          float foam=1.-smoothstep(.09,.65,dock.x+.24*(ribs.r-.4));
          ground=mix(ground,mix(blueIce,vec3(.865,.94,.984),foam*.7),escarpment);
          vec3 tangent=normalize(cross(up,faceNormal));
          normal=normalize(faceNormal+tangent*(ribs.g-.5)*.24+up*(layers.b-.5)*.15);
        }
      }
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
    float open=sunOpen();
    float diffuse=max(0.,dot(sunlight,normal));
    // Nearby upward slopes see the sky, tilted faces see more of the
    // surrounding soil. Fade the camera probe before the distant rings.
    float localLight=1.-smoothstep(80.,1600.,reach);
    float bounce=(.33+.24*normal.y)*mix(1.,indirect.w,localLight*.72);
    vec3 fill=indirect.rgb*localLight*(.08+.39*slope);
    float wet=localFront.y*(1.-soil.z)*(1.-smoothstep(250.,3500.,reach));
    vec3 warm=mix(vec3(1.,.61,.38),vec3(1.,.99,.91),smoothstep(.0,.42,light));
    sum=base*base*(1.-.29*wet)*(vec3(.014,.025,.054)+fill+vec3(.22,.26,.34)*localFront.z+
      day*(vec3(.49,.60,.82)*bounce+warm*diffuse*.94*(1.-.59*cloudShade)*(1.-.32*localFront.y)*open))+lights;
    if(gloss>.001){
      float reflection=max(0.,dot(sunlight,reflect(-view,normal)));
      float gleam=mix(.022,.23,wet)*gloss*open*day*(1.-cloudShade);
      sum+=warm*gleam*pow(reflection,12.+60.*gloss);
    }
    if(wet>.01)sum+=day*wet*(1.-soaked)*vec3(.18,.22,.29)*pow(1.-clamp(dot(normal,view),0.,1.),4.);
    if(soaked>.01){
      vec3 film=normalize(mix(up,normal,.25));
      float sheen=pow(1.-clamp(dot(view,film),0.,1.),4.)*soaked;
      vec3 mirrored=reflect(-view,film);
      sum=mix(sum,reflectSky(mirrored,up,light)*(.03+.9*day),.58*sheen);
      sum+=warm*pow(clamp(dot(sunlight,mirrored),0.,1.),90.)*soaked*day*(1.-.85*cloudShade)*.5*open;
    }
    if(farMix>0.) {
      vec2 broad=metric/118000.;
      vec2 undulation=vec2(texture2D(noiseMap,broad).r,texture2D(noiseMap,twist*broad*.63).r);
      float relief=texture2D(noiseMap,metric/6270.+undulation).r;
      sum*=1.+farMix*(.78*(relief-.5)+.64*(undulation.y-.5));
    }
  }
  if(dry<1.) {
    vec3 water=mix(vec3(.030,.235,.375),vec3(.10,.50,.55),beach*.8);
    // Rivers carry silt: green and brown in the plain, clearer on the shoals.
    vec3 fresh=mix(mix(vec3(.068,.34,.39),vec3(.18,.48,.42),beach),mix(vec3(.155,.265,.235),vec3(.27,.36,.27),beach),max(river,smoothstep(1.05,1.6,waterData.y)));
    water=mix(water,fresh,inland);
    vec3 wave=up;
    float froth=0.;
    float gust=0.;
    float glow=0.;
    float facing=clamp(dot(view,up),0.,1.);
    // Waves smaller than a pixel widen the sun's path instead of flickering in it.
    float rough=smoothstep(.02,2.6,length(fwidth(metric)));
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
      // Swell travels in sets: calmer and steeper patches, never a ruled surface.
      float sets=weatherTier>0?.42+1.16*texture2D(noiseMap,twist*metric/210.+t*.0011).r:1.;
      vec2 broadSlope=swellSample.xy*sets*(1.-smoothstep(240.,830.,reach))*(1.-.8*inland);
      vec2 gradient=ripple*(.23-.13*inland)-broadSlope;
      wave=normalize(up+vec3(gradient.x,0.,gradient.y)*detail);
      water*=.81+.28*a.r+.12*b.r;
      float fringe=1.-smoothstep(.01,.27+surf,abs(shore));
      float resolved=1.-smoothstep(.18,1.3,surf);
      if(weatherTier>0) {
        // Bed seen through the water column: sand or silt, weed, then nothing but blue.
        float offshore=max(0.,-shore);
        float depth=offshore*mix(.105,.17,inland)*(.70+.60*a.r)+.02;
        float near=(1.-masonry)*(1.-.55*river)*(1.-smoothstep(130.,620.,reach));
        vec3 clear=waterClarity(depth*(1.+.9*inland),facing)*near;
        if(clear.b>.01) {
          vec2 seen=metric-gradient*min(depth,2.2)*1.6;
          vec4 grain=texture2D(noiseMap,seen/5.3);
          vec3 floorTone=mix(vec3(.80,.72,.55),vec3(.40,.39,.29),inland);
          floorTone*=.80+.40*grain.r;
          float weed=smoothstep(.50,.74,.7*texture2D(noiseMap,twist*seen/19.).r+.3*grain.r)*smoothstep(.35,1.3,depth);
          floorTone=mix(floorTone,vec3(.20,.29,.20),.42*weed);
          // Light focused by the waves above: two drifting networks, kept where both agree.
          float fine=1.-smoothstep(.02,.11,length(fwidth(metric)));
          float netA=texture2D(noiseMap,seen/2.9+vec2(.031,-.022)*t).r;
          float netB=texture2D(noiseMap,twist*seen/2.3+vec2(-.027,.033)*t).r;
          float caustic=lace(netA,.17)*lace(netB,.21)*fine*smoothstep(.04,.4,depth)*exp(-.55*depth);
          floorTone*=1.+(.95*caustic-.10*fine)*day*(1.-.8*cloudShade);
          water=mix(water,floorTone,clear);
        }
        // Fronts roll in over the shelf, break, and leave a net of foam behind.
        float coast=sandy*(1.-masonry)*(1.-smoothstep(5.,23.,offshore))*step(shore,surf);
        float front=breakerFront(tide,along,t);
        vec2 adrift=vec2(b.g,b.b)*.21;
        float netting=max(lace(texture2D(noiseMap,metric/3.7+adrift).r,.13),.78*lace(texture2D(noiseMap,twist*metric/1.55+adrift).r,.17));
        netting=mix(.42,netting,1.-smoothstep(.02,.16,length(fwidth(metric))));
        float churn=smoothstep(.62,.93,front+.42*(a.r-.5)+.2*(b.r-.5));
        froth=coast*resolved*(churn*(.46+.54*netting)+.50*front*netting);
        froth+=sandy*(1.-smoothstep(.03,.62+surf,offshore))*resolved*(.16+.62*netting);
        glow=coast*resolved*front*.42;
        // Open water: the steepest crests of a set spill, more under the gusts.
        float open=(1.-inland)*smoothstep(18.,60.,offshore)*(1.-smoothstep(150.,430.,reach));
        float crest=smoothstep(.10,.235,swellSample.z*sets);
        float spill=smoothstep(.60,.76,.62*texture2D(noiseMap,twist*metric/61.+vec2(.006,.004)*t).r+.38*b.r);
        froth+=open*crest*spill*(.22+.78*netting)*.8;
        // Low sun shines through the thin top of a wave standing between it and the eye.
        glow+=(1.-inland)*smoothstep(-.03,.24,swellSample.z*sets)*(1.-smoothstep(60.,260.,reach))*.5;
        glow*=pow(clamp(dot(normalize(-view+up*.25),sunlight),0.,1.),3.)*(1.-.8*cloudShade)*(1.-facing);
      } else {
        froth=smoothstep(.65,.89,.54*b.r+.46*a.a)*beach*(1.-.72*inland);
        float coast=(1.-inland)*(1.-masonry)*(1.-smoothstep(1.,11.,abs(shore)));
        float phase=shore*1.22-t*1.91+2.7*a.r+.88*b.r;
        float breaker=smoothstep(.53,.99,sin(phase)+.43*(b.r-.5));
        float wash=smoothstep(.31,.77,.44*a.r+.24*b.r+.32*a.a);
        froth+=coast*resolved*(.54*breaker+.26*fringe)*(.3+.70*wash);
      }
      froth+=inland*fringe*(.05+.14*river)*smoothstep(.35,.71,a.r+b.r*.18);
    }
    if(hasMap>.5) water=mix(water,base,farMix*(.47-.39*inland));
    float fresnel=pow(1.-clamp(dot(view,wave),0.,1.),4.)*(1.-.24*rough);
    vec3 reflected=reflect(-view,wave);
    float specular=clamp(dot(sunlight,reflected),0.,1.);
    float glitter=mix(pow(specular,220.)+.8*pow(specular,680.),.50*pow(specular,74.),rough)+.37*pow(specular,38.);
    vec3 sky=reflectSky(reflected,up,light);
    vec3 sea=mix(water*water,sky,.065-.035*inland+(.68+.06*inland)*fresnel);
    sea*=1.+gust*.34-.17*localFront.y;
    sea+=vec3(.18,.23,.31)*localFront.z;
    sea+=vec3(.045,.34,.27)*glow*(1.-fresnel);
    vec3 sunTint=mix(vec3(1.,.42,.13),vec3(1.,.88,.69),smoothstep(.0,.34,light));
    sea=(sea+vec3(.67,.81,.84)*min(1.,froth))*(1.-.29*cloudShade);
    sea=(sea+sunTint*glitter*(1.-.85*cloudShade)*1.5*sunOpen())*(.025+day*.94);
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
  if(dry>0.&&soil.z>0.){
    float snowPeak=max(max(sum.r,sum.g),sum.b);
    if(snowPeak>.58){
      float snowLight=.58+.39*(1.-exp(-2.565*(snowPeak-.58)));
      sum*=mix(1.,snowLight/snowPeak,dry*soil.z);
    }
  }
  if(thermal>.5) sum=vec3(.008,.025,.084)+dry*(vec3(.05,.22,.26)*(.75-.38*slope))+lights*.3;
  gl_FragColor=vec4(sum,mask);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function soilShader(contacts:T.Texture,center:T.Vector2,day?:T.Texture,night?:T.Texture,tile?:ShoreTile,weather?:PlanetClouds['shared']) {
  const noise=reliefNoise();
  const uniforms={
    ...T.UniformsUtils.clone(T.UniformsLib.fog),...satelliteUniforms,...bedUniforms(noise),
    ...weather??{indirect:{value:new T.Vector4(0,0,0,1)},localFront:{value:new T.Vector4()},weatherTier:{value:0},cloudSolar:{value:new T.Vector3()},cloudImage:{value:null},
      cloudNoise:{value:null},cloudSpin:{value:new T.Vector2(1,0)},localCover:{value:0}},
    hasWeather:{value:!!weather},swell:{value:swellUniforms()},
    earthBasis:{value:new T.Matrix4()},center:{value:new T.Vector2()},heightScale:{value:0},
    noiseMap:{value:noise},earthDay:{value:day??noise},earthNight:{value:night??noise},
    contacts:{value:contacts},coverCenter:{value:center},dockCenter:{value:new T.Vector3()},
    shoreTile:{value:tile?.map??noise},shoreCenter:{value:tile?.center??new T.Vector2()},hasTile:{value:tile?1:0},
    hasMap:{value:day?1:0},hasNight:{value:night?1:0},clockTime:{value:0},
    sunShadow:{value:null as T.Texture|null},sunShadowAt:{value:new T.Matrix4()},
    sunlight:{value:new T.Vector3()},thermal:{value:0},fadeStart:{value:65000},opacity:{value:1},
  };
  const shader=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,
    fog:true,transparent:true,depthWrite:true});
  shader.addEventListener('dispose',()=>noise.dispose());
  return shader;
}
