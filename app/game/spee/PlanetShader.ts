import {satelliteShader} from './globeDetail.ts';
import { earthSampling } from './earthSampling.ts';
import {cloudFunctions} from './planetWeather.ts';

export const globeVertex=`
  varying vec3 look;
  varying vec2 depthRange,skyUV;
  uniform mat3 toEarth;
  void main(){
    skyUV=position.xy*.5+.5;
    look=toEarth*transpose(mat3(viewMatrix))*vec3(
      position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
    depthRange=vec2(.5-.5*projectionMatrix[2][2],.5*projectionMatrix[3][2]);
    gl_Position=vec4(position.xy,1.,1.);
  }`;

// Bilinear taps on a rotated square reduce residual stratification noise at
// grazing angles. Premultiplication preserves thin, sunlit cloud edges.
const resolveCloud=`
vec4 cloudAt(vec2 uv){
  vec2 texel=1./vec2(textureSize(cloudImage,0));
  vec2 x=vec2(.82,.36)*texel,y=vec2(-.36,.82)*texel;
  return texture2D(cloudImage,uv)*.32+.17*(
    texture2D(cloudImage,uv+x)+texture2D(cloudImage,uv-x)+
    texture2D(cloudImage,uv+y)+texture2D(cloudImage,uv-y));
}`;

// All distances in this shader are in units of the WGS84 equatorial radius.
// Scale z only for intersections. Keep lighting and angles in physical ECEF.
export const globeFragment=`
varying vec3 look;
varying vec2 depthRange,skyUV;
uniform sampler2D cloudImage,cloudRange;
${resolveCloud}
uniform vec3 cloudSolar;
uniform sampler2D dayMap,nightMap,noiseMap,reliefMap,landMap;
uniform vec3 eye,sun,moon,galacticPole,galacticCore,haze;
uniform vec2 landCenter;
uniform float height,eyeNorm,flatten,cloudOffset,solarRadius,mist,pixelAngle,globeOpacity;
uniform bool thermal,mapped,deferred;
const float PI=3.14159265359;
const float R=6378137.;
${earthSampling}
${cloudFunctions}
${satelliteShader}

vec2 coords(vec3 n){
  return vec2(.5+atan(n.y,n.x+1.e-12)/(2.*PI),.5+atan(n.z,length(n.xy))/PI);
}
vec4 depthAt(vec2 uv) {
  vec2 resolution=vec2(textureSize(reliefMap,0));
  vec2 sampleAt=vec2(uv.x+.5/resolution.x,(1.-uv.y)*(1.-1./resolution.y)+.5/resolution.y);
  vec2 dx=dFdx(sampleAt),dy=dFdy(sampleAt);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  return textureGrad(reliefMap,sampleAt,dx,dy);
}

// The shoreline tile contains both the historical land mask and fresh water.
// Subtract white land coverage before decoding the level at a filtered edge.
// Return dry coverage, lake coverage, lake level, and weight of the local map.
vec4 shoreAt(vec2 uv){
  if(height>1500000.)return vec4(0.);
  vec2 offset=(uv-.5)*vec2(360.,180.)-landCenter;
  offset.x-=360.*floor(offset.x/360.+.5);
  float tile=1.-smoothstep(5.,7.9,max(abs(offset.x),abs(offset.y)));
  if(tile<=0.)return vec4(0.);
  vec3 mask=texture2D(landMap,.5+offset*vec2(.0625,-.0625)).rgb;
  float lake=max(0.,mask.b-mask.r);
  float level=8160.*clamp((mask.g-mask.r)/max(.001,lake),0.,1.)-512.;
  return vec4(smoothstep(.22,.78,mask.r),lake*tile*(1.-smoothstep(450000.,1500000.,height)),level,tile);
}

vec3 cosmos(vec3 ray){
  float lat=dot(ray,galacticPole);
  vec2 p=vec2(dot(ray,cross(galacticPole,galacticCore)),lat)*vec2(8.,12.);
  float dust=.53*noise(p)+.31*noise(p*2.7)+.16*noise(p*7.1);
  float veil=exp(-abs(lat+.14*(dust-.5))*9.);
  float core=.17+.83*pow(max(dot(ray,galacticCore),0.),4.);
  vec3 color=vec3(.006,.015,.039)+mix(vec3(.07,.18,.38),vec3(.45,.29,.2),core)*veil*dust*(.35+core);
  vec3 relative=moon-eye;
  vec3 tangent=(ray*dot(relative,ray)-relative)/.2724;
  float r2=dot(tangent,tangent);
  if(dot(relative,ray)>0.&&r2<1.){
    vec3 n=tangent-ray*sqrt(1.-r2);
    return vec3(.08,.095,.12)+vec3(1.,.98,.92)*sqrt(max(0.,dot(n,sun)))*(.74+.26*noise(tangent.xy*8.));
  }
  return color;
}

// Keep the angular solar radius, even if the cone of one pixel almost spans
// the disc. Short wavelengths fade first along a grazing atmospheric path.
vec3 sunlight(vec3 ray,float mass){
  float angle=length(ray-sun);
  if(angle>.34)return vec3(0.);
  vec3 relative=moon-eye;
  if(dot(relative,ray)>0.&&length(cross(relative,ray))<.2724)return vec3(0.);
  float radius=angle/solarRadius;
  float disk=1.-smoothstep(solarRadius-.5*pixelAngle,solarRadius+.5*pixelAngle,angle);
  float air=1.-exp(-.099*mass);
  vec3 tint=mix(vec3(1.,.95,.83),vec3(1.,.42,.09),air);
  float halo=.65*exp(-radius*.36)+.16*exp(-radius*.063);
  return tint*(disk*(1.72-.43*air)+halo*(1.+air));
}

vec3 sky(vec3 ray,float b,float impact,float solar) {
  // A Chapman-style slant factor with an 8 km density scale. Outgoing
  // rays see progressively less air. Tangents pass through both halves.
  float outward=exp(-max(0.,height)/8100.)/sqrt(b*b+.0011);
  float tangent=exp(-max(0.,impact)/8100.)*66.;
  float mass=b>=0.?outward:mix(outward,tangent,smoothstep(0.,.052,-b));
  float day=smoothstep(-.16,.19,solar);
  float sunward=max(dot(ray,sun),0.);
  vec3 color=cosmos(ray);
  float thick=1.-exp(-.086*mass);
  float blue=1.-exp(-.92*mass);
  float dusk=exp(-abs(solar+.045)*12.);
  vec3 tint=mix(vec3(.007,.013,.043),vec3(.075,.35,.82),day);
  tint=mix(tint,mix(vec3(.043,.08,.15),vec3(.71,.876,1.),day),pow(thick,.81));
  tint+=vec3(.84,.24,.062)*dusk*(.14+.62*thick+.69*sunward);
  tint+=vec3(.16,.033,.23)*dusk*(1.-thick);
  tint+=vec3(.52,.46,.39)*day*pow(sunward,19.)*.58;
  tint+=vec3(.5,.3,.2)*pow(sunward,142.)*(day+.4*dusk);
  float aerial=blue*(.55+.45*day);
  vec3 result=mix(color,tint,aerial);
  result+=max(color-.08,vec3(0.))*aerial*(.3+.7*day);
  // Match the local fog at a horizontal view, including low Sun.
  float horizon=exp(-abs(impact)*.00050-height*.00006-max(0.,b)*13.);
  result=mix(result,haze,horizon*(.91-.58*dusk*sunward));
  // Thin, dim airglow seen almost tangent to the night-side atmosphere.
  float layer=(impact-87500.)/15500.;
  result+=vec3(.016,.076,.059)*(1.-day)*exp(-layer*layer)*smoothstep(60000.,190000.,height);
  result+=sunlight(ray,mass)*(1.-localFront.y*.91);
  float veil=localFront.y*(1.-smoothstep(3500.,6900.,height));
  result=mix(result,haze,veil*.62)+vec3(.18,.22,.29)*localFront.z;
  if(thermal) result=vec3(.006,.022,.054)+vec3(.012,.065,.09)*thick+vec3(.83,.58,.21)*pow(sunward,2500.);
  return result;
}

vec3 surface(vec3 origin,vec3 ray,vec3 stepDir,vec3 axis,float t,float b,float incidence) {
  vec3 point=origin+stepDir*t;
  vec3 normal=normalize(point*axis);
  vec2 uv=coords(normal);
  vec4 relief=depthAt(uv);
  vec4 shore=shoreAt(uv);
  // The local meshes carry the actual close geometry. At long range
  // refine the ellipsoid hit with two elevations along the same ray.
  if(height>18000.&&(relief.r>0.||shore.y>.01)){
    for(int i=0;i<2;i++){
      float h=mix(relief.r*9000.,shore.z,shore.y)/R;
      float d=(eyeNorm-h*(2.+h))/(sqrt(max(0.,b*b-eyeNorm+h*(2.+h)))-b);
      point=origin+stepDir*d;
      normal=normalize(point*axis);
      uv=coords(normal);
      relief=depthAt(uv);
      shore=shoreAt(uv);
    }
  }
  vec3 albedo=mapped?marbleDay(uv,earthSample(dayMap,uv)):mix(vec3(.036,.16,.28),vec3(.37,.45,.255),smoothstep(.0,.012,relief.r));
  float blue=albedo.b-albedo.r;
  float water=max(smoothstep(.04,.18,blue),smoothstep(.005,.08,relief.g));
  float pole=smoothstep(.947,.986,abs(normal.z));
  float local=shore.w*(1.-smoothstep(160000.,450000.,height));
  vec3 bank=normal.z<-.8660254?vec3(.72,.81,.86):vec3(.33,.39,.2);
  albedo=mix(albedo,bank,local*shore.x*water);
  water=max(mix(water,1.-shore.x,local),shore.y);
  vec3 east=normalize(vec3(-normal.y,normal.x,1.e-8));
  vec3 north=cross(normal,east);
  vec2 slope=(relief.ba-128./255.)*2.*(1.-pole);
  // Fine shading follows the measured highlands. It does not alter the
  // intersection, alter the ground meshes or move any landing position.
  if(relief.r>.035&&height<1000000.&&pole<1.){
    vec2 scale=uv*vec2(4096.,2048.);
    vec2 warp=vec2(noise(scale),noise(scale+23.))-.5;
    vec2 crag=scale*3.+warp*1.6;
    vec2 detail=vec2(noise(crag),noise(crag+5.))-.5;
    float ridge=smoothstep(.04,.31,relief.r)*(1.-smoothstep(.42,1.5,length(fwidth(crag))))*(1.-pole);
    slope+=ridge*(warp*.38+detail*.27);
    float snowLine=mix(.565,.28,smoothstep(.0,.90,abs(normal.z)));
    albedo=mix(albedo,vec3(.85,.89,.92),.5*smoothstep(snowLine,snowLine+.17,relief.r+ridge*detail.x*.083));
  }
  // Longitude is undefined at the poles. Use a horizontal projection for
  // the grain of the Antarctic interior instead of meridional streaks.
  if(normal.z<-.947){
    vec2 polar=normal.xy*vec2(332.,584.);
    float band=noise(.27*polar);
    float drift=.48*band+.32*noise(polar+5.*band)+.20*noise(4.*polar);
    vec3 sheet=mix(vec3(.67,.79,.92),vec3(.995,1.,1.),drift);
    albedo=mix(albedo,sheet,pole*(1.-water));
  }
  if(satelliteFrame.w>.5||colourCurve.w>0.){
    vec4 survey=landPhoto(satelliteFrame.w>.5?satellitePatch(uv):vec4(0.),colourPatch(uv));
    albedo=mix(albedo,survey.rgb,survey.a*.96);
  }
  vec3 n=normalize(normal+(east*slope.x+north*slope.y)*(1.-water));
  float solar=dot(normal,sun);
  float day=smoothstep(-.13,.185,solar);
  float diffuse=sqrt(max(0.,dot(n,sun)));
  float rim=1.-clamp(incidence,.0,1.);
  // Keep the shelf and deep ocean distinct, retaining Blue Marble's
  // bathymetric colour variation near the surface.
  float shelf=exp(-relief.g*9.);
  vec3 sea=mix(vec3(.008,.066,.15),vec3(.026,.27,.39),shelf);
  sea+=max(vec3(0.),albedo-vec3(.12,.2,.3))*vec3(.03,.24,.31);
  vec3 lake=mix(vec3(.18,.48,.42),vec3(.068,.34,.39),smoothstep(.08,.99,shore.y));
  sea=mix(sea,lake,shore.y);
  float openWater=1.;
  // The polar cap is a visual approximation. Project its grain onto the
  // equatorial plane to avoid pinching at the geographic pole.
  if(normal.z>.966){
    vec2 polar=normal.xy*376.;
    float ice=.58*noise(polar)+.28*noise(polar*4.)+.14*noise(polar*17.);
    float pack=smoothstep(.967,.982,normal.z+(ice-.5)*.021);
    vec3 sheet=mix(vec3(.42,.68,.81),vec3(.96,.985,1.),smoothstep(.15,.82,ice));
    sea=mix(sea,sheet,pack);
    openWater=1.-pack;
  }
  vec2 grain=uv*vec2(16384.,8192.);
  float amount=(1.-pole)*(1.-smoothstep(.46,2.1,length(fwidth(grain))));
  float rough=.64*noise(grain)+.24*noise(grain*4.)+.12*noise(grain*11.);
  albedo*=1.+amount*(rough-.5)*.49;
  vec3 lit=albedo*(.49+.85*diffuse);
  if(water>0.){
    float dusk=exp(-abs(solar)*9.);
    vec3 mirrored=mix(vec3(.68,.82,.91),vec3(1.,.49,.21),dusk);
    float fresnel=(.03+.74*pow(rim,4.))*openWater;
    float ripple=1.+amount*(.22*(rough-.5)+.07*(noise(grain*.25)-.5));
    vec3 reflected=mix(sea*(.53+.66*diffuse)*ripple,mirrored,fresnel);
    float gloss=clamp(dot(reflect(ray,normal),sun),0.,1.);
    float glint=1.19*pow(gloss,220.)+.25*pow(gloss,39.);
    float sparkle=1.+amount*(rough-.5)*1.61;
    reflected+=mix(vec3(1.,.92,.76),vec3(1.,.51,.18),dusk)*glint*openWater*(.34+.87*rim)*sparkle;
    lit=mix(lit,reflected,water);
  }
  // Project the same moving volume to the ellipsoid. The high-altitude
  // view converges to the cloud atlas as individual cells become subpixel.
  float groundH=mix(relief.r*9000.,shore.z,shore.y);
  if(solar>.012&&groundH<cloudTop&&height>46000.){
    vec3 reach=normal+sun*(max(0.,3450.-groundH)/R/max(.115,solar));
    float cover=clouds(coords(normalize(reach)));
    float shade=overcast(point*R,cloudSolar,groundH,cover);
    shade=mix(shade,cover*smoothstep(0.,880.,cloudTop-groundH),smoothstep(52000.,181000.,height));
    lit*=1.-vec3(.31,.28,.22)*shade*smoothstep(46000.,67000.,height);
  }
  // Confine the subpixel light structure to the VIIRS footprints and avoid
  // painting city lights on a lake whose width is below one NASA texel.
  float cities=0.;
  vec3 dark=vec3(.008,.021,.046)+lit*vec3(.13,.21,.33);
  if(mapped&&(day<1.||thermal)){
    float lights=earthSample(nightMap,uv).r;
    cities=smoothstep(.047,.85,lights)*(1.-water*.96);
    float bloom=textureLod(nightMap,uv,3.8).r;
    vec3 lamps=mix(vec3(1.,.39,.076),vec3(1.,.93,.67),cities);
    float detail=mix(1.,.36+1.23*smoothstep(.36,.74,rough),amount);
    dark+=lamps*pow(cities,.68)*detail+vec3(.44,.16,.047)*bloom*(1.-water*.76);
  }
  vec3 color=mix(dark,lit,day);
  if(thermal) color=mix(vec3(.09,.34,.43),vec3(.014,.093,.21),water)*(.64+.36*diffuse)
                     +vec3(.86,.43,.09)*cities*(1.-water);
  // Surface transmission, slant optical depth and refraction-coloured dusk.
  float slant=sqrt(incidence*incidence+.0012);
  float air=(1.-exp(-t*R*slant/8200.))/slant;
  float scatter=1.-exp(-.084*air);
  vec3 horizon=mix(vec3(.043,.083,.15),mix(vec3(.12,.43,.89),vec3(.76,.92,1.),scatter),day);
  horizon+=vec3(.95,.39,.13)*exp(-abs(solar+.036)*13.)*.55;
  if(thermal) horizon=haze;
  color=mix(color,horizon,scatter*(.74+.26*rim));
  float depth=t*R*mist;
  float fog=(1.-exp(-depth*depth))*exp(-height/15500.);
  return mix(color,haze,fog);
}

void main(){
  vec3 axis=vec3(1.,1.,flatten);
  vec3 ray=normalize(look);
  vec3 rd=normalize(ray*axis),origin=eye*axis;
  float b=dot(origin,rd);
  float disc=b*b-eyeNorm;
  bool ground=disc>0.&&b<0.;
  float incidence=sqrt(max(0.,disc));
  // Stable conjugate root, including a camera only 1.86 metres above sea.
  float t=ground?eyeNorm/(incidence-b):100.;
  vec3 nearest=origin-rd*min(0.,b);
  float impact=R*(eyeNorm-min(0.,b)*min(0.,b))/(length(nearest)+1.);
  float solar=dot(normalize(nearest*axis),sun);
  vec3 color=ground?surface(origin,ray,rd,axis,t,b,incidence):sky(ray,b,impact,solar);
  if(!deferred){
    vec4 cloud=cloudAt(skyUV);
    color=color*(1.-cloud.a)+cloud.rgb;
  }
  gl_FragColor=vec4(color,globeOpacity);
}`;

// The volume is already integrated and premultiplied. Test its first
// significant optical depth against terrain and hulls at full resolution.
export const cloudComposite=`
varying vec2 depthRange,skyUV;
uniform sampler2D cloudImage,cloudRange;
${resolveCloud}
void main(){
  vec4 cloud=cloudAt(skyUV);
  if(cloud.a<.001)discard;
  // Use the nearest visible contribution within the reconstruction kernel.
  // Empty samples have the far plane, so they cannot punch holes in a
  // translucent bank where it intersects a distant ridge or a high lake.
  vec2 texel=1./vec2(textureSize(cloudImage,0));
  vec2 x=vec2(.82,.36)*texel,y=vec2(-.36,.82)*texel;
  float depth=min(texture2D(cloudRange,skyUV).r,
                  min(min(texture2D(cloudRange,skyUV+x).r,texture2D(cloudRange,skyUV-x).r),
                      min(texture2D(cloudRange,skyUV+y).r,texture2D(cloudRange,skyUV-y).r)));
  float reach=exp2(depth*28.)-1.;
  gl_FragDepth=clamp(depthRange.x+depthRange.y/max(.1,reach),0.,1.);
  gl_FragColor=cloud;
}`;
