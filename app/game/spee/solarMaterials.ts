import * as T from 'three';
import { profile } from './worlds';
import { WGS84 } from './geo';
import { bodyRaster,demIterations,hasBodyDEM } from './bodyDEM';
import { earthAsset } from './Orbit';
import type { SolarBody } from './solar';
import manifest from '../../../public/game/spee/solar/manifest.json' with { type: 'json' };

const palette: Record<string,string> = {
  sun:'#ffcf73', mercury:'#c8b6a4', venus:'#ffd18b', earth:'#54e4ff', mars:'#ff8a62',
  jupiter:'#f3b78b', saturn:'#ffe29f', uranus:'#92e9ed', neptune:'#76aaff',
  pluto:'#dbbc9b', ceres:'#ac9a90', eris:'#cde7ed', makemake:'#bd6d46', haumea:'#c3ae99',
  io:'#e4af53', europa:'#e1bc97', titan:'#f39832', triton:'#afbbd3', moon:'#dddddf',
  phobos:'#ae866c', deimos:'#b69275', enceladus:'#d6f1ff', ganymede:'#9f947e',
};
export const tint = (id: string) => palette[id] ?? '#bdb8b1';

// Approximate inner/outer extents in km of the visible main ring systems.
const rings: Record<string,[number,number,number]> = {
  saturn:[66_900,140_220,.95], uranus:[37_000,51_200,.60],
  neptune:[41_900,62_900,.21], jupiter:[92_000,129_000,.095],
};

const vertexShader = `
varying vec3 localPos, normalWorld, eye;
#ifdef PILOT_VIEW
uniform float envelope;
#endif
void main(){
  localPos = position;
  vec4 world = modelMatrix * vec4(position,1.);
#ifdef PILOT_VIEW
  world = modelMatrix * vec4(position*envelope,1.);
#endif
  normalWorld = normalize(mat3(modelMatrix)*normal);
  eye = cameraPosition-world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

const ringModel = `
uniform vec3 belt;
float density(float r) {
  float t = (r - belt.x) / max(.001, belt.y - belt.x);
  float opacity = smoothstep(0.,.04,t)*(1.-smoothstep(.97,1.,t));
  if (belt.z>.9) {
    // Broad B ring and Cassini Division, from 117,580 to 122,170 km.
    opacity *= mix(.22,1.,smoothstep(.28,.35,t))*(1.-.94*smoothstep(.684,.693,t)*(1.-smoothstep(.746,.755,t)));
    opacity *= 1.-.64*smoothstep(.78,.97,t);
  } else {
    opacity *= .11+.89*pow(.5+.5*cos(t*30.),7.);
  }
  return opacity * belt.z * (.85+.08*cos(t*112.)+.07*sin(680.*t));
}`;

const surfaceShader = `
varying vec3 localPos, normalWorld, eye;
uniform sampler2D surface, night, field;
uniform vec3 tone, sunlight, pole;
uniform int kind;
uniform bool mapped, atlas;
uniform float time, seed, atmosphere, detail, coverage, textureScale;
#ifdef PILOT_VIEW
uniform vec3 center, airTint, inverseAxes;
uniform float scaleHeight;
uniform mat4 clip;
uniform mat3 toBody;
#endif
const float PI = 3.14159265359;
${ringModel}
#ifdef ALTIMETRY
uniform sampler2D altimetry;
uniform vec3 regolith;
uniform float heightScale;
// PDS longitudes start at 0 E. Pixel centres are half a cell in from
// either edge, with the two extra rows at the poles (bodyDEM.ts).
vec3 demValue(vec3 n){
  float u=atan(n.y,n.x)/(2.*PI);
  float v=(.5-asin(clamp(n.z,-1.,1.))/PI)*720.;
  v=v<.5?2.*v:v>719.5?721.-2.*(720.-v):v+.5;
  return textureLod(altimetry,vec2(u,(v+.5)/722.),0.).rgb;
}
// The local atlas and pilot pass refine a ray against the signed
// elevation. Fade at grazing incidence to keep the analytic limb stable.
float demDepth(vec3 n,float radial2){
  vec2 h=demValue(n).rg;
  float relativeHeight=(dot(h,vec2(256.,1.))*255.-32768.)*heightScale;
  float radius=1.+relativeHeight*(1.-smoothstep(.93,.99,radial2));
  return sqrt(max(0.,radius*radius-radial2));
}
#endif

float grain(vec3 p){
  vec2 q = p.xy + floor(p.z)*vec2(37.,17.);
  return mix(texture2D(field,q/256.).r,texture2D(field,(q+vec2(37.,17.))/256.).r,fract(p.z));
}
float clouds(vec3 p) {
  float a = 0., w = .52;
  for(int i=0;i<5;i++){
    a += grain(p)*w;
    p = p.yzx*2.15+11.6;
    w *= .51;
  }
  return a;
}
vec3 geology(vec3 n){
  vec3 p = n*4. + seed;
  float noise = clouds(p) + .25*clouds(p*17.);
  float relief = noise;
  // Distributed impact bowls with thin raised rims, in local body space.
  for(int i=0;i<3;i++){
    vec3 cell = floor(p)+.5;
    vec3 jitter = vec3(grain(cell+7.),grain(cell+11.),grain(cell+17.))-.5;
    vec3 wheel = fract(p)-.5-jitter*.40;
    float size = grain(cell);
    float d = length(wheel)/(.04+.25*size);
    relief += (.16*exp(-25.*(d-1.)*(d-1.))-.18*(1.-smoothstep(.58,1.,d)))*size;
    p = p.yzx*3.25;
  }
  return tone * (.21 + relief*.91);
}
// Below the source resolution, add deterministic, body-fixed surface detail.
// This only shades the descent. Collision elevations come from local terrain.
float approachRelief(vec3 n){
  const mat3 turn = mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
  vec3 p = turn*(n*textureScale + seed);
  float rock = clouds(p*.55+grain(p*.79));
  float fissures = abs(clouds(p*2.5+rock)*2.-1.);
  float ridges = 1.-abs(rock-.5)*2.;
  float relief = (ridges-.77)*.56 + (.22-fissures)*.32 + (grain(p*41.)-.5)*.12;
  p += .36*vec3(rock,fissures,grain(p*.63));
  for(int i=0;i<2;i++){
    float r = grain(floor(p)+.5);
    vec3 center = .5+.43*(fract(vec3(73.,47.,31.)*r)-.5);
    vec3 offset = (fract(p)-center)/(.072+.166*fract(r*19.));
    float d = length(offset);
    float rim = exp(-32.*(d-1.)*(d-1.));
    float strength = smoothstep(.60,.82,r);
    relief += strength*(rim*(.17+.15*offset.y)-.31*(1.-smoothstep(.42,.97,d)));
    p = turn*p.zxy*2.36+17.;
  }
  return relief;
}
void main() {
  vec3 n = normalize(localPos), N = normalize(normalWorld), V = normalize(eye);
#ifdef PILOT_VIEW
  // The mesh bounds the visible pixels only. Resolve the physical sphere
  // analytically even when the eye is inside its atmospheric envelope.
  vec3 ray=V, target=center;
  if(kind==2){
    // WGS84 is oblate. Transform both the eye vector and the ray into
    // scaled Earth-fixed space and transform the normal separately.
    ray=normalize((toBody*V)*inverseAxes);
    target=(toBody*center)*inverseAxes;
  }
  float along=-dot(target,ray);
  vec3 closest=-target-along*ray;
  float radial=length(closest);
  if(along<=0.)discard;
  if(radial>1.){
    gl_FragDepth=1.;
    if(kind==1){
      float height=radial-1.;
      vec3 corona=mix(vec3(1.,.51,.19),vec3(1.,.97,.80),exp(-height*5.));
      gl_FragColor=vec4(corona,.74*exp(-height*6.)+.18*exp(-height*1.6));
    }else{
      if(scaleHeight<=0.)discard;
      float altitude=(radial-1.)/scaleHeight;
      vec3 limb=kind==2?(closest*inverseAxes)*toBody:closest;
      float light=dot(normalize(limb),sunlight);
      float day=smoothstep(-.18,.19,light);
      vec3 haze=mix(airTint,vec3(1.,.41,.13),.71*exp(-abs(light)*15.));
      float density=.64*exp(-altitude*.49)+.31*exp(-altitude*2.);
      gl_FragColor=vec4(haze,(.085+.915*day)*density);
    }
    return;
  }
  vec3 offset=normalize(closest+ray*sqrt(max(0.,1.-radial*radial)));
#ifdef ALTIMETRY
  if(heightScale>0.)for(int i=0;i<DEM_ITERATIONS;i++){
    offset=closest+ray*demDepth(toBody*normalize(offset),radial*radial);
  }
#endif
  if(kind==2){
    n=normalize(offset*inverseAxes);
    N=n*toBody;
    offset=(offset/inverseAxes)*toBody;
  }else{
    N=normalize(offset);
    n=toBody*N;
  }
  vec4 hit=clip*vec4(center+offset,1.);
  gl_FragDepth=clamp(.5+.5*hit.z/hit.w,0.,1.);
#endif
  if(atlas) {
    // The local atlas has a unit body at the origin. Use the same analytic
    // intersection for UVs as for picking, including at grazing angles.
    vec3 nearest = cameraPosition - V*dot(V,cameraPosition);
    n = normalize(nearest + V*sqrt(max(0.,1.-dot(nearest,nearest))));
#ifdef ALTIMETRY
    if(heightScale>0.)for(int i=0;i<DEM_ITERATIONS;i++){
      n=normalize(nearest+V*demDepth(n,dot(nearest,nearest)));
    }
#endif
    N = n;
  }
  float rim = clamp(1.-dot(N,V),0.,1.);
  vec2 uv = vec2(.5+atan(n.y,n.x)/(2.*PI),.5+asin(clamp(n.z,-1.,1.))/PI);
  float mu = dot(N,sunlight);
  float lit = smoothstep(-.16,.11,mu);
  if(kind==1){
    vec3 flow = n*4.+time*.045;
    float heat = clouds(flow+clouds(flow))*.65 + grain(flow*66.)*.19 + clouds(flow*8.)*.46;
    vec3 plasma = mix(vec3(1.,.26,.015),vec3(1.,.98,.65),smoothstep(.32,.89,heat));
    gl_FragColor = vec4(plasma*(1.-rim*.32)+vec3(.27,.12,0.)*rim,1.);
    return;
  }
  vec3 albedo;
  if (kind==3) {
    // NASA's Moon.jpg is a single disc. Preserve the observed near-side
    // albedo and use the LOLA terrain on both hemispheres.
    albedo = vec3(.592,.580,.569);
    if(mapped){
      vec2 disk = vec2(.53,.49)+n.yz*.39;
      float limb = smoothstep(.01,.53,n.x+.22*(clouds(n*9.)-.5));
      albedo = mix(albedo,texture2D(surface,disk).rgb,limb);
    }
  } else if (mapped){
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x+.5);
    dy.x -= floor(dy.x+.5);
    albedo = textureGrad(surface,uv,dx,dy).rgb;
    if(kind==2) {
      float water = smoothstep(.015,.16,albedo.b-albedo.r);
      albedo = mix(albedo,albedo*vec3(.26,.64,.76)+vec3(.02,.075,.15),water);
      vec3 p = n*10.;
      p.z *= 1.65;
      float cloud = smoothstep(.50,.8,clouds(p+grain(p*1.72)));
      if(detail>.0) cloud = mix(cloud,smoothstep(.35,.8,.67*grain(n*96.)+.33*grain(n*209.)),.36*detail);
#ifdef PILOT_VIEW
      float close=1.-smoothstep(.085,.65,length(center+offset));
      if(close>0.){
        vec3 delta=n*1750.+grain(n*305.);
        float slope=clouds(delta);
        albedo*=1.+close*(1.-water)*(.38*(slope-.5)+.12*(grain(n*32768.)-.5));
        vec3 vapor=n*316.+.62*clouds(n*138.);
        float bank=clouds(vapor);
        cloud=smoothstep(.15,.83,cloud+.83*(bank-.5)*close);
        albedo*=1.-close*.13*cloud;
      }
#endif
      albedo = mix(albedo,vec3(1.),cloud*.92);
      albedo += .48*water*pow(max(0.,dot(reflect(-V,N),sunlight)),90.);
    }
    if(kind==4) albedo *= .94+.09*grain(vec3(n.xy*4.,n.z*230.));
  } else if(kind==4) {
    float bands = sin(n.z*63.+.2*grain(n*11.))*.024 + .07*grain(vec3(n.xy*2.,n.z*28.));
    albedo = tone*(.8+bands) + vec3(.08)*abs(n.z);
  } else albedo = geology(n);
#ifdef ALTIMETRY
  if(heightScale>0.){
    vec3 dem=demValue(n);
    float exposure=.58+.72*dem.b;
    if(!mapped)albedo=regolith;
    float close=detail;
#ifdef PILOT_VIEW
    close*=1.-smoothstep(.06,.25,length(center+offset));
#else
    if(atlas)close*=1.-smoothstep(1.035,1.20,length(cameraPosition));
#endif
    albedo=mix(albedo,regolith,.14+.64*close)*exposure;
    if(detail>0.){
      // Sub-cell roughness is fixed to the body, even through a handoff.
      // Keep the large basins and regional shading entirely DEM-driven.
      vec3 rock=n*textureScale;
      float fissure=1.-abs(2.*clouds(rock*6.+clouds(rock*1.7)) - 1.);
      float dust=grain(rock*47.+grain(rock*13.))-.5;
      float roughness=.47*approachRelief(n)+.32*(fissure-.75)+.19*dust;
      albedo*=1.+detail*(.63+.37*close)*roughness;
    }
  }
#else
  if(atlas&&detail>.0) albedo *= 1.+detail*approachRelief(n);
#ifdef PILOT_VIEW
  if(detail>.0&&kind!=4&&kind!=2)albedo*=1.+detail*approachRelief(n);
  if(detail>.0&&kind==4)albedo*=.92+.19*clouds(n*110.+seed);
#endif
#endif
  float brightness = .10 + lit*(.20 + .86*sqrt(max(0.,mu)));
  if(atlas) brightness = .45 + lit*(.17+.55*sqrt(max(0.,mu)));
  if (belt.z>.0 && abs(dot(pole,sunlight))>.001){
    float t = -dot(pole,N)/dot(pole,sunlight);
    if(t>0.) brightness *= (1.-.68*density(length(N+t*sunlight)));
  }
  vec3 color = albedo*brightness;
  if(atlas) {
    // Cool cartographic fill keeps the unlit hemisphere readable.
    color += (1.-lit)*vec3(.012,.036,.070);
    vec2 meridians = uv*vec2(12.,6.);
    vec2 grid = abs(fract(meridians+.5)-.5)/max(fwidth(meridians),vec2(.0001));
    color += vec3(.034,.064,.071)*(1.-smoothstep(.0,.84,min(grid.x,grid.y)))*(1.-rim);
  }
  if(kind==2) color += (1.-lit)*vec3(1.,.58,.27)*smoothstep(.065,.75,texture2D(night,uv).r);
  if(kind==2) color += vec3(.12,.28,.59)*pow(rim,2.)*(.25+.75*lit);
  color += (.11+.89*lit)*pow(rim,2.7)*atmosphere;
  color += tone*pow(rim,5.)*(atlas?atmosphere*.38:.17);
#ifdef PILOT_VIEW
  if(kind==2)color=mix(color,vec3(.39,.66,1.)*lit,.29*pow(rim,2.));
  color=clamp(color,0.,1.);
#endif
  gl_FragColor = vec4(color,coverage);
}`;

const ringShader = `
varying vec3 localPos;
uniform vec3 light;
${ringModel}
void main(){
  float r = length(localPos);
  float shadow = step(0.,-dot(localPos,light))*(1.-smoothstep(.95,1.04,length(cross(localPos,light))));
  vec3 dust = mix(vec3(.64,.53,.42),vec3(1.,.94,.83),.54+.34*cos(r*17.)+.1*cos(r*45.));
  gl_FragColor = vec4(dust*(1.-.78*shadow),density(r));
}`;

const files = new Map(manifest.sources.map(({file})=>[file.replace(/\.jpg$/,''),file]));
files.set('earth','blue-marble-200405.jpg');

export class SolarMaterials {
  private sphere = new T.SphereGeometry(1,128,80).rotateX(Math.PI/2);
  private maps = new Map<string,T.Texture>();
  private field: T.DataTexture;
  private disposed = false;
  private frame = 0;

  constructor(private invalidate:()=>void){
    const pixels = new Uint8Array(256*256);
    let seed = 0x53504545;
    for(let i=0;i<pixels.length;i++){
      seed = Math.imul(1664525,seed)+1013904223;
      pixels[i] = seed>>>24;
    }
    this.field = new T.DataTexture(pixels,256,256,T.RedFormat);
    this.field.wrapS = this.field.wrapT = T.RepeatWrapping;
    this.field.minFilter = this.field.magFilter = T.LinearFilter;
    this.field.needsUpdate = true;
  }

  private release(map:T.Texture) {
    map.dispose();
    map.image=null;
  }

  private texture(name: string) {
    let map = this.maps.get(name);
    if (!map) {
      map = new T.TextureLoader().load(earthAsset(name),t => {
        if(this.disposed||this.maps.get(name)!==t) this.release(t);
        else this.invalidate();
      });
      map.wrapS = T.RepeatWrapping;
      this.maps.set(name,map);
    }
    map.userData.frame=this.frame;
    return map;
  }

  private relief(id:string){
    const key='@'+id;
    let texture=this.maps.get(key);
    if(!texture){
      const raster=bodyRaster(id)!;
      texture=new T.DataTexture(raster.data,raster.width,raster.height,T.RGBAFormat);
      texture.minFilter=texture.magFilter=T.LinearFilter;
      texture.wrapS=T.RepeatWrapping;
      texture.userData.scale=raster.scale;
      texture.needsUpdate=true;
      this.maps.set(key,texture);
    }
    texture.userData.frame=this.frame;
    return texture;
  }

  // Keep the active textures plus a few recent inspections. Satellite maps
  // stay compressed on disk until the corresponding disc becomes legible.
  finishFrame(){
    if(this.maps.size>5){
      const byAge=[...this.maps].sort((a,b)=>a[1].userData.frame-b[1].userData.frame);
      for(const [name,map] of byAge){
        if(this.maps.size<=5||map.userData.frame===this.frame) break;
        this.maps.delete(name);
        this.release(map);
      }
    }
    this.frame++;
  }

  create(body: SolarBody, atlasAtmosphere?: number, pilot?:{
    clip:T.Matrix4;scaleHeight:number;airTint:number;day:T.Texture;night:T.Texture;
  }){
    const id = body.id,measured=hasBodyDEM(id);
    const file = files.get(id);
    const ring = rings[id];
    const belt = ring ? new T.Vector3(ring[0]*1000/body.radius,ring[1]*1000/body.radius,ring[2]) : new T.Vector3();
    const kind = id==='sun'?1:id==='earth'?2:id==='moon'?3:ring||id==='titan'?4:0;
    const sphere = new T.Mesh(this.sphere,new T.ShaderMaterial({
      vertexShader,fragmentShader:surfaceShader,
      defines:{...(pilot?{PILOT_VIEW:1}:{}),...(measured?{ALTIMETRY:1,DEM_ITERATIONS:demIterations(id)}:{})},
      // Near the Ceres poles the atlas camera can be inside the mean
      // sphere while still kilometres above the actual ground. The far
      // faces cover the pixels and the shader resolves the near hit.
      side:pilot||measured&&atlasAtmosphere!==undefined?T.BackSide:T.FrontSide,transparent:!!pilot,
      uniforms:{
        altimetry:{value:null},heightScale:{value:0},
        regolith:{value:measured?new T.Color(profile(id).ground).convertLinearToSRGB():null},
        surface:{value:null},night:{value:null},field:{value:this.field},mapped:{value:false},
        atlas:{value:atlasAtmosphere!==undefined},coverage:{value:1},
        kind:{value:kind},seed:{value:body.radius%251},time:{value:0},detail:{value:0},
        textureScale:{value:body.radius/Math.min(2900,body.radius*.012)},
        tone:{value:new T.Color(tint(id)).convertLinearToSRGB()},
        sunlight:{value:new T.Vector3()},pole:{value:new T.Vector3()},belt:{value:belt},
        atmosphere:{value:atlasAtmosphere??(id==='earth'?.53:kind===4||id==='venus'?.32:.035)},
      },
    }));
    if(pilot){
      Object.assign(sphere.material.uniforms,{
        envelope:{value:id==='sun'?5:1.002+pilot.scaleHeight*11},
        scaleHeight:{value:pilot.scaleHeight},airTint:{value:new T.Color(pilot.airTint).convertLinearToSRGB()},
        inverseAxes:{value:new T.Vector3(body.radius/WGS84.a,body.radius/WGS84.a,body.radius/WGS84.b)},
        center:{value:sphere.position},clip:{value:pilot.clip},toBody:{value:new T.Matrix3()},
      });
      sphere.frustumCulled=false;
    }
    const disc = ring ? new T.Mesh(new T.RingGeometry(belt.x,belt.y,256),new T.ShaderMaterial({
      vertexShader,fragmentShader:ringShader,transparent:true,side:T.DoubleSide,depthWrite:false,
      uniforms:{belt:{value:belt},light:{value:new T.Vector3()}},
    })) : null;
    if (disc){
      if(pilot)disc.renderOrder=1;
      sphere.add(disc);
    }
    const inverse = new T.Quaternion();
    const update = (sun: T.Vector3, angle: number, time: number, pixels: number, poleTilt?:number, basis?:T.Quaternion) => {
      const uniforms = sphere.material.uniforms;
      if(measured){
        const map=pixels>10?this.relief(id):null;
        uniforms.altimetry.value=map;
        uniforms.heightScale.value=map?map.userData.scale/body.radius:0;
      }
      if (id==='earth'&&pilot){
        uniforms.surface.value=pilot.day;
        uniforms.night.value=pilot.night;
        uniforms.mapped.value=!!(pilot.day.image&&pilot.night.image);
      } else if (file && pixels>10) {
        const texture = this.texture(file);
        uniforms.surface.value = texture;
        uniforms.mapped.value = !!texture.image;
        if(id==='earth') uniforms.night.value = this.texture('night-2012.png');
      } else {
        uniforms.surface.value = uniforms.night.value = null;
        uniforms.mapped.value = false;
      }
      const tilt=poleTilt??((body.tilt>90?body.tilt-180:body.tilt)*Math.PI/180);
      if(basis) sphere.quaternion.copy(basis);
      else if(atlasAtmosphere===undefined) sphere.rotation.set(tilt,0,angle,'XYZ');
      uniforms.time.value = time;
      uniforms.detail.value = T.MathUtils.smoothstep(pixels,700,1400);
      uniforms.pole.value.set(0,0,1).applyQuaternion(sphere.quaternion);
      uniforms.sunlight.value.copy(sun);
      if(pilot){
        sphere.updateMatrix();
        uniforms.toBody.value.setFromMatrix4(sphere.matrix).transpose();
      }
      if(disc) disc.material.uniforms.light.value.copy(sun).applyQuaternion(inverse.copy(sphere.quaternion).invert());
    };
    return {sphere,update,dispose(){
      disc?.material.dispose();
      disc?.geometry.dispose();
      sphere.material.dispose();
    }};
  }

  dispose() {
    this.disposed = true;
    this.field.dispose();
    this.sphere.dispose();
    for(const map of this.maps.values()) this.release(map);
    this.maps.clear();
  }
}
