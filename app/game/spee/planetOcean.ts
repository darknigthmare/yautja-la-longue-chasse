import * as T from 'three';

// Independent deep-water modes. Their phases are derived in double
// precision from the current ECEF origin, then evaluated in local metres.
// Rebuilding a tangent chart cannot restart the swell.
const tau=2*Math.PI;
const modes=[
  [34,.173,.89,-.21,.41],
  [17,.090,.44,.74,.51],
  [8.6,.044,-.23,-.81,.53],
  [4.1,.021,.64,-.42,-.64],
].map(([length,amplitude,x,y,z])=>{
  const k=tau/length;
  return {amplitude,k,axis:new T.Vector3(x,y,z).normalize().multiplyScalar(k)};
});
export const maxSwell=modes.reduce((height,m)=>height+m.amplitude,0);
export const swellUniforms=()=>modes.map(()=>new T.Vector4());
export function updateSwell(values:T.Vector4[],basis:T.Matrix4,seconds:number){
  const m=basis.elements;
  for(let i=0;i<values.length;i++){
    const {amplitude,k,axis:{x,y,z}}=modes[i];
    const kx=x*m[0]+y*m[1]+z*m[2],kz=x*m[8]+y*m[9]+z*m[10];
    const phase=x*m[12]+y*m[13]+z*m[14];
    // Keep the source frequency fixed. Projecting it again in each local
    // chart would multiply a tiny recentering error by the whole flight time.
    const omega=Math.sqrt(9.80665*k);
    values[i].set(kx,kz,(phase-omega*seconds)%tau,amplitude);
  }
}

export const oceanModes=`
uniform vec4 swell[4];
vec3 waveProfile(vec2 point,vec2 footprint){
  vec3 wave=vec3(0.);
  for(int i=0;i<4;i++){
    if(i>weatherTier+1)break;
    vec4 mode=swell[i];
    float angle=dot(point,mode.xy)+mode.z;
    float visible=1.-smoothstep(.85,2.9,dot(abs(mode.xy),footprint));
    wave+=vec3(cos(angle)*mode.xy,sin(angle))*mode.w*visible;
  }
  return wave;
}`;

export const oceanReflection=`
uniform mat4 projectionMatrix;
uniform sampler2D cloudImage;
vec3 reflectSky(vec3 direction,vec3 up,float elevation){
  float horizon=clamp(dot(up,direction),0.,1.);
  float sunset=exp(-abs(elevation)*10.);
  float halo=pow(max(0.,dot(direction,sunlight)),14.);
  vec3 reflected=mix(vec3(.48,.68,.82),vec3(.076,.29,.68),smoothstep(.0,.68,horizon));
  reflected=mix(reflected,vec3(.95,.31,.095),sunset*(.37+.52*halo));
  reflected+=vec3(.42,.34,.23)*halo;
  if(weatherTier==0)return reflected;
  // Project the specular ray into the current sky, using the directional
  // fallback when it leaves the viewport. Never reflect HUD or hull pixels.
  vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*direction,0.);
  if(q.w<=0.)return reflected;
  vec2 ndc=q.xy/q.w;
  float edge=max(abs(ndc.x),abs(ndc.y));
  if(edge>=1.)return reflected;
  vec4 layer=texture2D(cloudImage,ndc*.5+.5);
  vec3 sky=layer.rgb/max(.001,layer.a);
  return mix(reflected,sky*sky,layer.a*(1.-smoothstep(.73,1.,edge)));
}
`;

/** Shallow water, breakers and wind foam. Everything is keyed to the signed shore distance
 * (metres, negative at sea) and fades once a pattern gets narrower than the pixels. */
export const oceanShore=`
const float breakerRate=.92,breakerWidth=.68;
float lace(float field,float width){return 1.-smoothstep(width*.25,width,abs(field-.5));}
// The sheet of water that climbs the sand after each front, in metres.
float swashReach(float along,float time){return .34+.92*sin(along*5.1-time*breakerRate);}
// Sharp on the landward side, dissolving on the seaward side.
float breakerFront(float shore,float along,float time){
  float phase=fract((shore*breakerWidth+along*5.1-time*breakerRate)*.15915494);
  return phase*phase*(1.-smoothstep(.93,1.,phase));
}
// Red disappears within a metre or two, blue last.
vec3 waterClarity(float depth,float facing){return exp(-vec3(.62,.150,.115)*depth*(1.+1./max(.24,facing)));}
`;
