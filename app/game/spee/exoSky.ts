/** Air of a distant world: one analytic single-scattering model, written once for the
 * shaders and once for the lights, so that sky, fog, clouds and ground agree. */
export type Rgb=[number,number,number];
export type ExoAir={rayleigh:Rgb;mie:number};
const SUN=2.6;
/** Long paths of any air keep red the longest: an orange sky must not end in a cyan dusk. */
const WARM=[.5,1,1.7],OWN=.25;
const mean3=(c:Rgb)=>(c[0]+c[1]+c[2])/3;
export const duskExtinction=(air:ExoAir)=>air.rayleigh.map((b,i)=>b*OWN+mean3(air.rayleigh)*(1-OWN)*WARM[i]) as Rgb;

const linear=(v:number)=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
/** The visible tint of the air gives its scattering; mist and grit whiten it. */
export function exoAir(tint:number,fog:number,grit:number):ExoAir{
  const c=[tint>>16&255,tint>>8&255,tint&255].map(v=>linear(v/255)**1.35),top=Math.max(...c,.001);
  return {rayleigh:c.map(v=>.02+.23*v/top) as Rgb,mie:.014+.085*fog*fog+.3*grit};
}
const depth=(y:number)=>1/(Math.max(0,y)+.075);
const view=(y:number)=>1/(Math.max(0,y)+.17);
/** 0 at night, 1 in full day, for a sun at height y (sine). */
export const daylight=(y:number)=>{const t=Math.min(1,Math.max(0,(y+.2)/.34));return t*t*(3-2*t);};
/** Colour left in direct sunlight at the ground. */
export function sunTransmit(air:ExoAir,y:number){
  return duskExtinction(air).map(b=>Math.exp(-(b*.62+air.mie*.4)*depth(y))) as Rgb;
}
/** A low sun crosses so much air that its own colour, not the tint of the air, paints the sky. */
const lowSun=(y:number)=>{const t=Math.min(1,Math.max(0,y/.38));return .85*(1-t*t*(3-2*t));};
export function skyRadiance(air:ExoAir,up:number,mu:number,sun:number):Rgb{
  const high=Math.max(0,up),day=daylight(sun);
  const pr=.75*(1+mu*mu),g=.76,pm=(1-g*g)/Math.pow(1+g*g-2*g*mu,1.5);
  const dusk=duskExtinction(air),mean=mean3(air.rayleigh),low=lowSun(sun);
  // Dust is colourless: its halo takes the hue of the sunlight, never the complement of the air.
  const haze=mean+air.mie,dust=air.mie*pm/haze*(1-Math.exp(-haze*view(high)));
  return air.rayleigh.map((b,i)=>{
    const ext=b+air.mie,lit=Math.exp(-(dusk[i]+air.mie)*.62*depth(sun)*(.3+.7*(1-high)));
    return SUN*day*lit*((b+(mean-b)*low)*pr/ext*(1-Math.exp(-ext*view(high)))+dust);
  }) as Rgb;
}
/** Mean light of the dome and of its lower band, for the ambient fill. */
export function skyFill(air:ExoAir,sun:number,cover:number){
  const mean=(list:Rgb[])=>[0,1,2].map(i=>list.reduce((n,c)=>n+c[i],0)/list.length) as Rgb;
  const zenith=mean([skyRadiance(air,.95,.2,sun),skyRadiance(air,.6,.4,sun),skyRadiance(air,.6,-.4,sun)]);
  const horizon=mean([skyRadiance(air,.06,.6,sun),skyRadiance(air,.06,0,sun),skyRadiance(air,.06,-.6,sun)]);
  const direct=sunTransmit(air,sun),day=daylight(sun);
  // Under a full deck the dome turns to the grey of the light that filters through.
  const grey=(direct[0]+direct[1]+direct[2])/3*day*.62;
  const shade=(c:Rgb)=>c.map((v,i)=>v*(1-.72*cover)+.72*cover*(grey*.6+direct[i]*day*.62*.4)) as Rgb;
  return {zenith:shade(zenith),horizon:shade(horizon),direct};
}

export const AIR_GLSL=`
uniform vec3 exoSun,exoRayleigh,exoDusk,exoGrey;
uniform float exoMie,exoCover;
vec3 exoSky(vec3 d){
  float high=max(0.,d.y),mu=dot(d,exoSun);
  float day=smoothstep(-.2,.14,exoSun.y);
  float pr=.75*(1.+mu*mu),pm=.4224/pow(1.5776-1.52*mu,1.5);
  vec3 ext=exoRayleigh+exoMie;
  vec3 lit=exp(-(exoDusk+exoMie)*.62/(max(0.,exoSun.y)+.075)*(.3+.7*(1.-high)));
  float mean=dot(exoRayleigh,vec3(1./3.)),haze=mean+exoMie,view=1./(high+.17);
  float dust=exoMie*pm/haze*(1.-exp(-haze*view));
  return ${SUN.toFixed(1)}*day*lit*(mix(exoRayleigh,vec3(mean),.85*(1.-smoothstep(0.,.38,exoSun.y)))*pr/ext*(1.-exp(-ext*view))+dust);
}
// Air between the eye and the ground. Under a closed deck it takes the grey of the filtered light.
vec3 exoAirlight(vec3 d){return mix(exoSky(d),exoGrey,.4+.55*exoCover);}
`;

/** Period of the cloud field, in metres. Every octave repeats a whole number of times in it. */
export const CLOUD_PERIOD=45000;
export const CLOUD_GLSL=`
uniform highp sampler3D exoNoise;
uniform vec3 exoCloudOrigin;
uniform mat3 exoCloudBasis;
uniform vec4 exoLayer; // base, depth, cover, radius of the world
float exoAltitude(vec3 p){return p.y+dot(p.xz,p.xz)/(2.*exoLayer.w);}
float exoCloud(vec3 p,float detail){
  float a=(exoAltitude(p)-exoLayer.x)/exoLayer.y;
  if(a<=0.||a>=1.)return 0.;
  vec3 q=exoCloudOrigin+exoCloudBasis*(p/${CLOUD_PERIOD.toFixed(1)});
  float wide=texture(exoNoise,q).g*.6+texture(exoNoise,q*2.).g*.4;
  float cover=clamp(exoLayer.z+(wide-.5)*1.1,0.,1.);
  // Flat bases, towers only where the cover is dense.
  float profile=smoothstep(0.,.09,a)*(1.-smoothstep(mix(.22,.7,cover),mix(.55,1.,cover),a));
  float body=texture(exoNoise,q*6.).r*profile;
  float d=(body-(1.-cover)*.86)/max(.12,cover);
  if(d<=0.)return 0.;
  if(detail>.5){
    vec4 fine=texture(exoNoise,q*41.);
    vec4 lace=texture(exoNoise,q*97.);
    d+=.07-(1.-min(1.,d*1.3))*(.4*(1.-fine.b)+.22*(1.-fine.a)+.17*(1.-lace.b));
  }
  return clamp(d*1.6,0.,1.);
}
/** Light that reaches the ground through the deck, from one column towards the key light. */
uniform vec3 exoKey;
float exoShade(vec3 p){
  float mid=exoLayer.x+exoLayer.y*.3,h=exoAltitude(p);
  if(h>mid||exoLayer.z<.02)return 1.;
  float d=exoCloud(p+exoKey*((mid-h)/max(.16,exoKey.y)),0.);
  return mix(1.,.2,smoothstep(0.,.55,d));
}
`;
