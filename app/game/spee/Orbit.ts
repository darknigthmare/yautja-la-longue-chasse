import {dayAtlas} from './blueMarble';
import {earthAsset,lunarDisc,orbitTexture} from './localMedia.ts';
import {zoomCenter} from './globeZoom.ts';
import {satelliteShader} from './globeDetail.ts';
import { earthSampling } from './earthSampling';
import * as THREE from 'three';
import { SITES, WGS84, ecefToGeo, geoToECEF, wrapLongitude, type GeoPoint, type Site } from './geo';
import { localSun, START_JD, sunPosition } from './physics';
import { BODY, J2000, position } from './solar';
import { elevationMSL } from './elevation';
import { OrbitSurface } from './OrbitSurface';
import {localities,naturalPlaces} from './earthPlaces';
import { OrbitLabels,localLimit,type Pin } from './OrbitLabels';
import { bridgeFrame, isBridgeSite } from './BridgeAtlas';
import { isRivieraOrigin, rivieraFrame } from './RivieraAtlas';

export {earthAsset};
const RAD = Math.PI / 180;
const FOV = 43;
const HALF_VIEW = Math.tan(FOV * RAD / 2);
const INITIAL_ALTITUDE = 15_000_000;
const MIN_ALTITUDE = 150;
const MAX_ALTITUDE = 20_000_000;

// Solar ephemerides are J2000 ecliptic vectors. Undo the lunar series' mean
// precession in longitude, tilt to the equator of date, then rotate Greenwich
// to ECEF. This is the same sidereal angle and obliquity as physics.sunPosition.
function skyFrame(jd: number) {
  const days = jd - J2000;
  const earth = position('earth', jd);
  const moon = position('moon', jd);
  const transform = new THREE.Matrix4().makeRotationZ(-RAD * (280.46061837 + 360.98564736629 * days))
    .multiply(new THREE.Matrix4().makeRotationX(RAD * (23.439 - .00000036 * days)))
    .multiply(new THREE.Matrix4().makeRotationZ(RAD * 1.397 * days / 36525));
  const lunar = new THREE.Vector3(moon.x - earth.x, moon.y - earth.y, moon.z - earth.z)
    .applyMatrix4(transform).divideScalar(WGS84.a);
  const pole = new THREE.Vector3(0, 0, 1).applyMatrix4(transform);
  // Star catalogue coordinates are already equatorial at J2000.
  const stars = transform.multiply(new THREE.Matrix4().makeRotationX(-23.439 * RAD));
  return { lunar, pole, stars, sun: sunPosition(jd), solarRadius: BODY.sun.radius / Math.hypot(earth.x, earth.y, earth.z) };
}

// The distant bathymetry influences water colour only. It never replaces
// the WGS84 intersection used to select a site or the ground collision mesh.
function depthField() {
  const bytes = new Uint8Array(360 * 181);
  for (let j = 0; j < 181; j++) for (let i = 0; i < 360; i++) {
    const height = elevationMSL(j - 90, i - 180) ?? 0;
    bytes[j * 360 + i] = Math.round(THREE.MathUtils.clamp(-height / 9200, 0, 1) * 255);
  }
  const texture = new THREE.DataTexture(bytes, 360, 181, THREE.RedFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function direction(lat: number, lon: number) {
  const phi = RAD * lat, lambda = RAD * lon;
  return new THREE.Vector3(Math.cos(phi) * Math.cos(lambda), Math.cos(phi) * Math.sin(lambda), Math.sin(phi));
}

function surface(point: GeoPoint, altitude = 0) {
  const { x, y, z } = geoToECEF({ ...point, altitude });
  return new THREE.Vector3(x, y, z);
}

// Deterministic periodic noise used at six scales in the cloud shader.
function noiseField() {
  let seed = 0x53_50_45_45;
  const bytes = new Uint8Array(256 * 256);
  for (let i = 0; i < bytes.length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    bytes[i] = seed & 255;
  }
  const texture = new THREE.DataTexture(bytes, 256, 256, THREE.RedFormat);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.wrapT = texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

const screenVertex = `
varying vec2 viewPlane;
uniform vec2 viewSize;
uniform float shift;
void main() {
  viewPlane = (position.xy - vec2(shift,0.)) * viewSize;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

// Intersect an analytic ellipsoid, not a Mercator plane or faceted sphere.
// Earth radii are used only inside this shader for floating point conditioning.
// All camera and hit coordinates outside the shader remain in ECEF metres.
const globeFragment = `
varying vec2 viewPlane;
uniform sampler2D dayMap, nightMap, noiseMap, depthMap, hillMap, moonMap;
uniform vec3 eye, sun, moon, eclipticPole, galacticPole, galacticCore;
uniform sampler2D shoreline, cityMap, elevationMap;
uniform vec4 coastFrame;
uniform vec4 hillFrame, cityFrame, elevationFrame;
uniform bool fineRelief;
uniform mat3 surveyAxes;
uniform vec3 surveyEye;
uniform vec4 surveyGrid;
uniform bool localCoast, urban, riviera, crossing;
uniform mat3 bridgeAxes;
uniform vec3 bridgeOffset;
uniform float eyeNorm;
uniform vec2 stops[3];
uniform float pixelRatio;
uniform mat3 basis;
uniform float zScale, cloudOffset, lunarRadius, solarRadius;
uniform bool imagery, mappedMoon, regional;
const float PI = 3.14159265359;
// Endpoints come from the same historical origins as the pickable pins.
// Work in screen pixels so the sight lines stay legible at any map zoom.
float sightLine(vec2 point,vec2 end) {
  float along=clamp(dot(point,end)/max(.001,dot(end,end)),0.,1.);
  float dash=abs(fract(along*length(end)/11.)-.5);
  return max(length(point-end*along),12.*(dash-.22));
}

const vec3 sky = vec3(.18,.50,.95);
const vec3 sunset = vec3(1.,.44,.14);

${earthSampling}
${satelliteShader}

// Subpixel texture, not additional geographic data. Anchor it to the globe
// and fade each octave as soon as the pixel footprint is too large to sample.
float grainOctaves(vec2 p,float span) {
  if (span>1.8) return 0.;
  p += 2.4*vec2(noise(p*.25),noise(p*.25+49.));
  float coarse = (noise(p)-.5)*(1.-smoothstep(.7,1.8,span));
  float medium = (noise(p*4.)-.5)*(1.-smoothstep(.17,.48,span));
  float fine = (noise(p*16.)-.5)*(1.-smoothstep(.044,.12,span));
  float micro = span<.032 ? (noise(p*64.)-.5)*(1.-smoothstep(.012,.032,span)) : .0;
  float speck = span<.008 ? (noise(p*256.)-.5)*(1.-smoothstep(.003,.008,span)) : .0;
  return coarse*.41+medium*.35+fine*.24+micro*.24+speck*.22;
}

// A longitude grid would squeeze east-west grain by cos(latitude).
// Use a stereographic tangent plane on both caps and blend the *values*,
// leaving the imagery in the projection in which it was observed.
float surfaceGrain(vec2 uv,vec3 normal) {
  vec2 p=(uv-.5)*vec2(8192.,4096.);
  vec2 polar=normal.xy*(8192./PI)/(1.+abs(normal.z));
  vec2 dx=dFdx(p),dy=dFdy(p);
  dx.x-=8192.*floor(dx.x/8192.+.5);
  dy.x-=8192.*floor(dy.x/8192.+.5);
  float planar=length(abs(dx)+abs(dy));
  float cap=length(fwidth(polar));
  float f=smoothstep(.57,.82,abs(normal.z));
  if(f>=1.)return grainOctaves(polar,cap);
  float q=grainOctaves(p,planar);
  return f>0.?mix(q,grainOctaves(polar,cap),f):q;
}

// Resolve the elevation texture in local east, north, up. The eye is
// already in that frame. Keep the small ray root and the angular residual,
// including the meridian convergence near the poles and the date line.
vec2 surveyDelta(vec3 direction,float t) {
  vec3 hit=surveyEye+(surveyAxes*direction)*t;
  float c=surveyGrid.x,s=surveyGrid.y;
  float meridian=c*hit.z-s*hit.y;
  float radius=length(vec2(meridian,hit.x));
  float correction=meridian>0.?hit.x*hit.x/max(1e-14,radius+meridian):radius-meridian;
  float delta=radius>1e-9?atan(hit.x,meridian):0.;
  float lat=atan(hit.y-s*correction,hit.z+c*correction);
  return vec2(delta,lat)*(180./PI);
}

// Decode the signed metres before filtering. Blending the high and low
// bytes independently in an RGBA8 sampler can produce false cliffs where
// elevations cross a multiple of 256 metres.
vec3 surveyPoint(ivec2 cell) {
  vec4 q=texelFetch(elevationMap,cell,0);
  return vec3(dot(q.rg,vec2(65280.,255.))-12000.,(q.ba*255.-128.)/127.);
}
vec3 surveyRead(vec2 coord) {
  float size=surveyGrid.w-1.;
  vec2 p=clamp(.5+coord,0.,1.)*surveyGrid.w-.5;
  p=clamp(p,vec2(0.),vec2(size));
  ivec2 k=ivec2(min(floor(p),vec2(size-1.)));
  vec2 t=p-vec2(k);
  return mix(mix(surveyPoint(k),surveyPoint(k+ivec2(1,0)),t.x),
             mix(surveyPoint(k+ivec2(0,1)),surveyPoint(k+ivec2(1,1)),t.x),t.y);
}
float contour(float h,float stepM,float dh) {
  float px=dh/stepM;
  float d=abs(fract(h/stepM+.5)-.5);
  return (1.-smoothstep(.0,max(.0002,px*1.04),d))*smoothstep(.001,.004,px)
         *(1.-smoothstep(.055,.175,px));
}

void main() {
  vec3 ray = normalize(basis * vec3(viewPlane,-1.));
  vec3 axis = vec3(1.,1.,zScale);
  vec3 ro = eye*axis;
  vec3 rd = ray*axis;
  float t0 = -dot(ro,rd)/dot(rd,rd);
  // Only the forward half-ray can hit Earth. On an outward view the
  // infinite line would project a second, inverted limb above the pilot.
  // Fade the airglow smoothly as the ray turns away from the tangent.
  vec3 closest = ro + max(0.,t0)*rd;
  float away = max(0.,-t0);
  float edge = dot(closest,closest) + away*away;
  float aa = max(fwidth(edge),.00001);
  float daylight = dot(closest*axis,sun)/max(length(closest*axis),.00001);
  float twilight = exp(-abs(daylight)*12.);
  float glow = smoothstep(-.18,.36,daylight)*.87+.13;
  if (edge > 1.) {
    // The Moon has its physical angular diameter. Use perpendicular distance
    // rather than subtracting two large nearly equal squared distances.
    vec3 delta = moon - eye;
    vec3 radial = (ray * dot(ray,delta) - delta) / lunarRadius;
    float r2 = dot(radial,radial);
    if (dot(ray,delta) > 0. && r2 < 1.) {
      vec3 normal = radial - ray*sqrt(1.-r2);
      float shade = sqrt(max(dot(normal,sun),.0));
      // NASA's Moon.jpg shows the near-side disc. Use the Moon's direction
      // from Earth for synchronous rotation, ignoring small librations.
      vec3 face = -normalize(moon);
      vec3 right = normalize(cross(eclipticPole,face));
      vec3 up = cross(face,right);
      vec2 disk = vec2(.53,.49)+.39*vec2(dot(normal,right),dot(normal,up));
      vec3 rocks = mappedMoon ? texture2D(moonMap,disk).rgb : vec3(.76);
      gl_FragColor = vec4(vec3(.035,.045,.07) + rocks*(.08+1.24*shade),1.);
      return;
    }
    float solar = length(ray - sun) / solarRadius;
    if (solar < 30.) {
      float disk = 1.-smoothstep(.88,1.12,solar);
      float corona = (exp(-.25*solar)*.82+exp(-.10*solar)*.26)*(1.-smoothstep(16.,30.,solar));
      gl_FragColor = vec4(mix(vec3(1.,.72,.44),vec3(1.),disk),min(1.,disk+corona));
      return;
    }
    // A diffuse dust lane follows the same sidereal frame as the catalogue.
    // The projected dot products remain continuous at the longitude seam.
    float latitude = dot(ray,galacticPole);
    vec2 uv = vec2(dot(ray,cross(galacticPole,galacticCore)),latitude);
    vec2 p = uv*vec2(8.,12.);
    float dust = .50*noise(p)+.27*noise(p*2.7)+.15*noise(p*7.1)+.08*noise(p*15.);
    float spine = abs(latitude+.12*(dust-.5));
    float core = smoothstep(-.4,.99,dot(ray,galacticCore));
    float band = exp(-spine*8.)*(.46+core)*dust*dust;
    band *= .34+.66*smoothstep(.0,.052,spine);
    vec3 backdrop = mix(vec3(.11,.22,.46),vec3(.39,.30,.33),core)*band;
    // Height in Earth radii. A bright lower layer, a cooler stratosphere and
    // faint night airglow follow the local solar elevation around the limb.
    float h = (edge-1.)*.5;
    float haze = exp(-h*400.)*.52 + exp(-h*124.)*.36 + exp(-h*43.)*.12;
    float light = min(1.,haze + (1.-smoothstep(1.,1.+aa,edge))*.55);
    vec3 halo = sky*glow + vec3(.4,.36,.15)*exp(-h*240.)*glow;
    halo += twilight*sunset*exp(-h*95.);
    halo += vec3(.045,.15,.13)*(1.-glow)*exp(-abs(h-.015)*520.);
    // Low opacity lets catalogue points shine through the diffuse background.
    float a = min(1.,light+band*.43);
    gl_FragColor = vec4((halo*light+backdrop*(1.-light))/max(.001,a),a);
    return;
  }
  float farIntersection=t0+sqrt(max(0.,(1.-edge)/dot(rd,rd)));
  float dist=eyeNorm/max(1e-9,dot(rd,rd)*farIntersection);
  vec3 p = eye + dist*ray;
  vec3 n = normalize(p*axis*axis);
  vec2 uv = vec2(.5+atan(n.y,n.x+1.e-12)/(2.*PI),.5+atan(n.z,length(n.xy))/PI);
  float incidence = dot(n,sun);
  float exposure = smoothstep(-.12,.13,incidence);
  float dawn = exp(-abs(incidence)*15.);
  vec2 degrees = (uv-.5)*vec2(360.,180.);
  float lambert = sqrt(max(incidence,.0));
  float rim = clamp(1.-dot(-ray,n),0.,1.);
  vec3 day = imagery ? marbleDay(uv,earthSample(dayMap,uv)) : vec3(.065,.14,.22);
  vec3 night = imagery ? earthSample(nightMap,uv) : vec3(0.);
  float detail = 1.-smoothstep(.13,.75,dist);
  float grain = detail>.0 ? surfaceGrain(uv,n) : .0;
  float ocean = smoothstep(.01,.14,day.b-day.r);
  float depth = texture2D(depthMap,vec2(uv.x+.5/360.,(uv.y*180.+.5)/181.)).r;
  vec3 water = day*vec3(.18,.50,.64) + mix(vec3(.01,.10,.15),vec3(.002,.012,.06),smoothstep(.0,.68,depth));
  day = mix(day,water,ocean);
  float reliefLight=1.,terrainTone=0.;
  if (localCoast) {
    vec2 delta = degrees-coastFrame.xy;
    delta.x -= 360.*floor(delta.x/360.+.5);
    vec2 tile = delta/vec2(coastFrame.z,-abs(coastFrame.w));
    vec3 surveyMask=texture2D(shoreline,tile+.5).rgb;
    float shore=surveyMask.r;
    float shelf=degrees.y< -60.?clamp(shore-surveyMask.g,0.,1.):0.;
    bool antarctic=coastFrame.w<0.;
    if(antarctic){
      // A sub-texel crossing, filtered to roughly one screen pixel.
      float blur=clamp(.65*fwidth(surveyMask.b),.008,.5);
      shelf=clamp(shelf/max(.0001,shore),0.,1.);
      shore=smoothstep(.5-blur,.5+blur,surveyMask.b);
    }else if(coastFrame.z<=.25&&surveyMask.b>.9)shore=smoothstep(.25,.75,shore);
    float inlandWater=antarctic?0.:clamp(surveyMask.b-shore,0.,1.);
    float weight = (1.-smoothstep(.38,.5,max(abs(tile.x),abs(tile.y))))
                 * (1.-smoothstep(.10,.36,dist));
    // Near a coastline, islands smaller than a Blue Marble pixel acquire a
    // neutral land tint. Retain the satellite colour of large inland lakes.
    float inland = textureLod(shoreline,tile+.5,5.).r;
    float fill = 1.-smoothstep(.9,1.,inland);
    vec3 groundTint=degrees.y< -60.?vec3(.68,.77,.83):vec3(.31,.36,.21);
    vec3 land = mix(day,groundTint,ocean*fill*.84);
    land=mix(land,mix(vec3(.72,.814,.851),max(vec3(.53,.64,.7),day),.32),shelf);
    vec3 sea = mix(vec3(.018,.19,.28),water,ocean);
    sea=mix(sea,vec3(.039,.278,.348),inlandWater);
    day = mix(day,mix(sea,land,shore),weight);
    ocean = mix(ocean,1.-shore,weight*max(shelf,max(fill,1.-shore)));
    night *= 1.-weight*(1.-shore);
    // Signed survey posts, or the resident ETOPO5 grid while streaming.
    vec2 d=degrees-elevationFrame.xy;
    d.x-=360.*floor(d.x/360.+.5);
    bool surveyed=fineRelief&&surveyGrid.w>0.;
    if(surveyed)d=surveyDelta(ray,dist);
    vec2 grid=d*vec2(1.,-1.)/elevationFrame.zw;
    float amount=(1.-smoothstep(.325,.498,max(abs(grid.x),abs(grid.y))))
                *(1.-smoothstep(.055,.175,dist));
    vec3 profile;
    if(surveyed)profile=surveyRead(grid);
    else{
      vec4 post=texture2D(elevationMap,.5+grid);
      profile=vec3(dot(post.rg,vec2(65280.,255.))-12000.,(post.ba*255.-128.)/127.);
    }
    float h=profile.x;
    vec2 slope=profile.yz;
    float shade=clamp(dot(slope,vec2(-.83,.56))*2.45,-.55,.47);
    vec3 upland=mix(vec3(.21,.325,.167),vec3(.52,.39,.255),smoothstep(220.,2400.,h));
    upland=mix(upland,vec3(.86,.91,.94),smoothstep(2900.,5500.,h));
    float material=.31*(1.-shelf);
    if(surveyed){
      // A diffuse north-west fill keeps the ridge topology legible at
      // local noon. Direct light follows the physical solar direction.
      float rise=sqrt(max(.0,1.-dot(slope,slope)));
      vec3 normal=vec3(slope,rise);
      vec3 light=normalize(surveyAxes*sun);
      float direct=dot(normal,light)-light.z;
      float diffuse=dot(normal,vec3(-.616,.529,.584))-.584;
      shade=clamp(.62*diffuse+.44*direct,-.56,.31);
      // A blue satellite pixel over alpine snow must not turn into sea.
      ocean*=1.-amount*shore*smoothstep(100.,300.,h);
      float cover=clamp(4700.-max(.0,abs(degrees.y)-22.)*74.,380.,4700.);
      float alpine=smoothstep(cover-1300.,cover-150.,h);
      vec3 cliff=mix(vec3(.31,.28,.25),vec3(.37,.375,.385),smoothstep(3200.,5900.,h));
      float snow=smoothstep(cover-650.,cover+320.,h)*smoothstep(.28,.92,rise);
      vec3 geology=mix(cliff,vec3(.704,.79,.84),snow);
      upland=mix(upland,geology,alpine);
      material+=.48*alpine*(1.-shelf);
      // Preserve light relief beneath the separately credited imagery.
      reliefLight+=.32*shade*amount*(1.-inlandWater)*(1.-ocean);
      terrainTone=amount*alpine*(1.-inlandWater)*(1.-ocean);
    }
    vec3 seabed=mix(vec3(.043,.29,.35),vec3(.005,.045,.112),smoothstep(0.,5100.,-h));
    vec3 relief=mix(mix(day,upland,material),mix(day,seabed,.71),ocean);
    float spacing=mix(surveyed?20.:50.,250.,smoothstep(.004,.035,dist));
    float dh=fwidth(h);
    float ink=.095*contour(h,spacing,dh)+.13*contour(h,spacing*5.,dh);
    relief*=1.+shade-ink;
    relief+=vec3(.018,.037,.068)*max(0.,-shade)*2.*terrainTone;
    day=mix(day,relief,amount*(1.-inlandWater));
    night*=1.-.4*amount*ocean;
  }
  if (regional) {
    vec2 coord = (degrees-hillFrame.xy)*hillFrame.zw*vec2(1.,-1.);
    vec2 radial = coord*2.-1.;
    vec4 hill = texture2D(hillMap,coord);
    float blend = (1.-smoothstep(.70,1.,max(abs(radial.x),abs(radial.y))))*hill.a
      * (1.-smoothstep(.015,.048,dist));
    vec3 east = normalize(vec3(-n.y,n.x,0.));
    vec3 north = cross(n,east);
    vec2 slopes = (hill.rg*255.-128.)/127.;
    vec3 terrain = n*sqrt(max(.0,1.-dot(slopes,slopes)))+slopes.x*east+slopes.y*north;
    float wet = 1.-smoothstep(.002,.05,hill.b);
    vec3 hills = mix(vec3(.26,.35,.19),vec3(.53,.49,.40),smoothstep(.43,.88,hill.b));
    hills = mix(hills,vec3(.53,.49,.43),1.-smoothstep(.05,.24,hill.b));
    hills *= .28+.89*max(.0,dot(terrain,sun));
    vec3 shelf = mix(vec3(.015,.115,.22),vec3(.044,.30,.39),smoothstep(.25,.50,grain+.25));
    day = mix(day,mix(hills,shelf,wet),blend);
    ocean = mix(ocean,wet,blend);
    night *= 1.-blend*max(wet,.80*smoothstep(.15,.55,hill.b));
  }
  if(satelliteFrame.w>.5||colourCurve.w>0.) {
    // The local tangent projection preserves street detail.
    vec3 localHit=(satelliteAxes*ray)*(6378137.*dist);
    vec3 surfaceVector=vec3(localHit.x,0.,localHit.z);
    vec4 remote=satelliteFrame.w>.5?satelliteNear(uv,surfaceVector):vec4(0.);
    vec4 natural=colourCurve.w>0.?colourNear(uv,surfaceVector):vec4(0.);
    vec4 survey=landPhoto(remote,natural);
    day=mix(day,survey.rgb*reliefLight,survey.a);
    terrainTone*=1.-survey.a*(1.-natural.a);
    // Sentinel-2 supplies colour. Land/water selection remains geodetic.
    ocean*=1.-survey.a*.8;
    grain*=1.-survey.a*.9;
  }
  if (urban) {
    vec2 coord = (degrees-cityFrame.xy)*cityFrame.zw*vec2(1.,-1.);
    if(crossing) {
      coord=.5+bridgeOffset.xy+(bridgeAxes*ray).xy*dist;
    }
    vec2 radial = abs(2.*coord-1.);
    float edgeDist = max(radial.x,radial.y);
    float blend = (1.-smoothstep(riviera?.996:.81,1.,edgeDist)) * (1.-smoothstep(.002,.012,dist));
    vec4 town=texture2D(cityMap,coord);
    vec3 mapColor=town.rgb;
    blend*=town.a;
    float wet = step(.15,mapColor.b-mapColor.r);
    day = mix(day,mapColor,blend);
    ocean = mix(ocean,wet,blend);
    night = mix(night,vec3(.11+.58*mapColor.r),blend);
  }
  float glint = max(dot(reflect(ray,n),sun),0.);
  float fresnel = .14+.86*pow(rim,3.);
  vec3 sparkle = vec3(1.,.96,.89)*ocean*fresnel*(2.5*pow(glint,118.)+.44*pow(glint,18.));
  day *= 1.+detail*grain*mix(.44,.15,ocean);
  day = pow(day,vec3(.87)) * (.44 + .86*lambert);
  day += sparkle;
  // Roll off alpine highlights while preserving their blue-white hue.
  float peak=max(day.r,max(day.g,day.b));
  if(terrainTone>0.&&peak>.63){
    float exposed=.63+.355*(1.-exp(-2.817*(peak-.63)));
    day*=mix(1.,exposed/peak,terrainTone);
  }
  // VIIRS bright cores plus a wider aureole sampled from the mip pyramid.
  float lights = smoothstep(.055,.8,night.r);
  float aureole = 0.;
  if (imagery && incidence<.17) aureole = textureLod(nightMap,uv,3.8).r;
  float glowScale = mix(1.,.12+1.58*pow(smoothstep(-.07,.32,grain),2.),detail);
  vec3 lamps = mix(vec3(1.,.49,.12),vec3(1.,.91,.65),lights);
  vec3 dark = vec3(.007,.018,.042) + day*vec3(.11,.19,.31)
              + lamps*pow(lights,.63)*glowScale + vec3(.42,.22,.072)*aureole;
  vec3 color = mix(dark,day,exposure);
  // Shallow cloud shadows and grazing illumination follow the moving sun.
  if (dist>.002) {
    float cloud = clouds(uv)*smoothstep(.002,.08,dist);
    // When the shadow footprint falls below a screen pixel there is no
    // reason to trace a second full cloud sample. Use the local gradient.
    vec2 incident = vec2(dot(sun,basis[0]),dot(sun,basis[1]));
    float shadow = clamp(cloud+.52*dot(incident,vec2(dFdx(cloud),dFdy(cloud))),0.,1.);
    if (dist<1.) {
      vec3 towardSun = normalize(n+.002*sun);
      vec2 lightUV = vec2(.5+atan(towardSun.y,towardSun.x)/(2.*PI),.5+asin(clamp(towardSun.z,-1.,1.))/PI);
      float detailShadow = clouds(lightUV)*smoothstep(.002,.08,dist);
      shadow = mix(detailShadow,shadow,smoothstep(.6,1.,dist));
    }
    float ridge = clamp((cloud-shadow)*.52,-.145,.145);
    cloud = clamp(cloud*(1.+detail*grain*.75),.0,1.);
    vec3 white = mix(vec3(.046,.082,.14),vec3(.97,.98,1.)*(.56+.51*lambert+ridge),exposure);
    color *= 1.-.26*shadow*exposure;
    color = mix(color,white,cloud*.89);
  }
  // An optical path approximation in view space, with stronger short-wave
  // extinction at dusk. Keep the unlit hemisphere readable for navigation.
  float horizon = pow(rim,2.1);
  float grazing = pow(rim,6.);
  vec3 scatter = mix(sky,vec3(.67,.84,1.),grazing);
  float path = (.04+.53*horizon+.42*grazing)*glow;
  color = mix(color,scatter,path);
  color += vec3(.03,.16,.26)*grazing*glow;
  color += sunset*dawn*(.18+.58*rim);
  color += vec3(.05,.11,.21)*horizon*(1.-glow);
  float haze = (1.-smoothstep(.01,.12,dist))*smoothstep(.003,.026,dist);
  color = mix(color,mix(vec3(.035,.06,.12),vec3(.45,.64,.82),exposure),.15*haze);
  if(riviera) {
    vec2 uvTown = (degrees-cityFrame.xy)*cityFrame.zw*vec2(1.,-1.);
    vec2 pixels = 1./max(vec2(1e-7),fwidth(uvTown)*pixelRatio);
    vec2 outer = (abs(uvTown-.5)-.5)*pixels;
    float boundary = max(outer.x,outer.y);
    float corner = smoothstep(-21.,-9.,min(outer.x,outer.y));
    float edgeWidth = .55+corner;
    // The muted surroundings are outside this OSM survey.
    color *= 1.-.24*smoothstep(0.,6.,boundary);
    color = mix(color,vec3(.01,.07,.10),1.-smoothstep(edgeWidth,edgeWidth+2.,abs(boundary)));
    color = mix(color,vec3(.51,1.,.89),1.-smoothstep(edgeWidth-.4,edgeWidth+.6,abs(boundary)));
    vec2 q=(uvTown-stops[0])*pixels;
    float line=min(sightLine(q,(stops[1]-stops[0])*pixels),sightLine(q,(stops[2]-stops[0])*pixels));
    color = mix(color,vec3(.04,.07,.09),.88*(1.-smoothstep(1.3,2.4,line)));
    color = mix(color,vec3(1.,.8,.34),1.-smoothstep(.53,1.43,line));
  }
  gl_FragColor = vec4(color,1.);
}
`;

const starVertex = `
attribute float magnitude;
varying float luminosity;
uniform float pixelRatio;
void main() {
  vec4 point = projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);
  gl_Position = vec4(point.xy,0.,point.w);
  luminosity = clamp((8.2-magnitude)/6.7,.18,1.);
  gl_PointSize = (1.95 + 7.5 * luminosity*luminosity) * pixelRatio;
}
`;
const starFragment = `
varying float luminosity;
void main(){
  float d = length(gl_PointCoord-.5);
  gl_FragColor = vec4(mix(vec3(.54,.70,.9),vec3(1.,.94,.83),luminosity),
    ((1.-smoothstep(.0,.26,d))+.36*exp(-d*d*13.))*luminosity);
}
`;

// Shared between orbit and local terrain. The apparent size and parallax of
// two strata vary with height. Both cover the renderer handoff at 20 km.
const cloudFragment = `
varying vec2 viewPlane;
uniform sampler2D noiseMap;
uniform float level, coverage, solarHeight;
uniform vec2 sunward;
float sampleCloud(vec2 p) {
  vec2 f = fract(p);
  vec2 smoothUV = floor(p) + f*f*(3.-2.*f);
  return texture2D(noiseMap,(smoothUV+.5)/256.).r;
}
float billow(vec2 p) {
  float c = 0.;
  float strength = .52;
  for (int i=0; i<5; i++) {
    c += strength*sampleCloud(p);
    p = mat2(1.63,1.22,-1.22,1.63)*p + 28.;
    strength *= .5;
  }
  return c;
}
void main() {
  vec2 drift = vec2(.36,-.17)*level;
  vec2 upper = viewPlane*(.84+abs(level-1.25)*2.) + drift + vec2(15.,48.);
  vec2 lower = viewPlane*(2.2+abs(level-.63)*2.8) - drift + vec2(61.,14.);
  float top = billow(upper), base = billow(lower + top*.45);
  float mist = .62*top + .38*base;
  vec3 tone = mix(vec3(.32,.49,.63),vec3(.98,.97,.94),smoothstep(.2,.72,mist));
  float shade = billow(lower + top*.45 + sunward*.22);
  tone *= .96+clamp(.65*(base-shade),-.19,.20);
  tone *= mix(vec3(.08,.14,.25),vec3(1.),smoothstep(-.17,.23,solarHeight));
  tone += vec3(.26,.075,.015)*exp(-abs(solarHeight)*14.);
  float alpha = smoothstep(.08,.84,coverage + (mist-.5)*.8)*smoothstep(0.,.25,coverage);
  gl_FragColor = vec4(tone,mix(alpha,1.,smoothstep(.83,1.,coverage)));
}
`;

const markerVertex = `
attribute float selected;
varying float highlight;
uniform float pixelRatio;
void main() {
  highlight = selected;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  gl_PointSize = pixelRatio * mix(13.,42.,highlight);
}
`;
const markerFragment = `
varying float highlight;
void main() {
  vec2 p = gl_PointCoord-.5;
  float d = length(p);
  float alpha = 1.-smoothstep(.18,.25,d);
  float outline = 1.-smoothstep(.24,.37,d);
  if (highlight > .5) {
    float arc = 1.-smoothstep(.019,.046,abs(d-.34));
    float tick = 1.-smoothstep(.013,.034,min(abs(p.x),abs(p.y)));
    alpha = max(max(arc,tick*step(.23,d)),1.-smoothstep(.048,.09,d));
    outline = max(1.-smoothstep(.043,.08,abs(d-.34)),1.-smoothstep(.08,.132,d));
  }
  vec3 color = mix(vec3(.99,.88,.53),vec3(.40,1.,.90),highlight);

  gl_FragColor = vec4(mix(vec3(.03,.055,.10),color,alpha),max(alpha,outline*.85));
}
`;

function points(vertexShader: string, fragmentShader: string, order: number) {
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { pixelRatio: { value: 1 } },
  });
  const result = new THREE.Points(new THREE.BufferGeometry(), material);
  result.frustumCulled = false;
  result.renderOrder = order;
  return result;
}

const bridgePins=[
  {point:surface(bridgeFrame.landing),role:'landing'},
  {point:surface(bridgeFrame.pickup),role:'pickup'},
] as const;
const markers = SITES.map(site => ({ site, point: surface(site), normal: direction(site.lat, site.lon) }));

export class Orbit {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 1, 600_000_000);
  private readonly stars = points(starVertex, starFragment, 0);
  private readonly pins = points(markerVertex, markerFragment, 2);
  private readonly noise = noiseField();
  private readonly depthMap = depthField();
  private readonly ground = new OrbitSurface();
  private readonly labels = new OrbitLabels();
  private readonly visibleSites = new Set<Site>();
  private bridgeTaps:Pin[]=[];
  private towns:Pin[]=[];
  legend(layer:HTMLDivElement|null){this.labels.attach(layer);}
  private hovered: Site | null = null;
  private readonly moonMap: THREE.Texture;
  private mappedMoon = false;
  private frameJD = NaN;
  private readonly clouds = new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: cloudFragment, transparent: true,
    depthWrite: false, depthTest: false,
    uniforms: {
      viewSize: { value: new THREE.Vector2() }, shift: { value: 0 },
      noiseMap: { value: this.noise }, level: { value: 0 }, coverage: { value: 0 },
      solarHeight: { value: 1 }, sunward: { value: new THREE.Vector2() },
    },
  }));
  private readonly pending = new AbortController();
  private readonly canvas: HTMLCanvasElement;
  private readonly previousTouchAction: string;
  private readonly globe: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly daylight:ReturnType<typeof dayAtlas>;
  private readonly dayMap: THREE.Texture;
  private readonly nightMap: THREE.Texture;
  private readonly cursor = new THREE.Vector3();
  private readonly selected = new THREE.Vector3();
  private readonly view = new THREE.Vector3();
  private readonly touches = new Map<number, THREE.Vector2>();
  private press: THREE.Vector2 | null = null;
  private readonly widthHeight = new THREE.Vector2();
  private readonly axes = new THREE.Matrix4();
  private destination: GeoPoint;
  private target: GeoPoint;
  private lat: number;
  private lon: number;
  private distance = INITIAL_ALTITUDE;
  private zoomTarget = INITIAL_ALTITUDE;
  private zoomAnchor?:{point:GeoPoint;east:number;north:number};
  private locked = false;
  private halfView = HALF_VIEW;
  private shift = 0;
  private active = true;
  private disposed = false;
  private loaded = 0;
  private lastError = '';

  constructor(private readonly renderer: THREE.WebGLRenderer, initial: GeoPoint,
    private readonly onSelect: (point: GeoPoint) => void) {
    this.canvas = renderer.domElement;
    this.previousTouchAction = this.canvas.style.touchAction;
    this.canvas.style.touchAction = 'none';
    this.destination = { ...initial };
    this.target = { ...initial };
    this.lat = initial.lat;
    this.lon = initial.lon;
    this.selected.copy(surface(initial));
    if (isRivieraOrigin(initial)||isBridgeSite(initial)) {
      this.focus(initial);
      this.lat=this.target.lat;
      this.lon=this.target.lon;
      this.distance=this.zoomTarget;
    }
    this.scene.background = new THREE.Color(0x020810);
    const ready=()=>{this.loaded++;};
    const unavailable=()=>{this.lastError='Carte orbitale indisponible';};
    this.daylight=dayAtlas(renderer.capabilities.maxTextureSize,ready,unavailable);
    this.dayMap=this.daylight.map;
    this.nightMap=orbitTexture('night-2012.png',ready,unavailable);
    this.moonMap=orbitTexture(lunarDisc,()=>{this.mappedMoon=true;},
      ()=>{this.lastError='Texture lunaire indisponible';});
    this.moonMap.wrapS=THREE.ClampToEdgeWrapping;
    const material = new THREE.ShaderMaterial({
      vertexShader: screenVertex, fragmentShader: globeFragment, transparent: true,
      depthWrite: false, depthTest: false,
      uniforms: {
        dayMap: { value: this.dayMap }, nightMap: { value: this.nightMap },
        depthMap: { value: this.depthMap }, ...this.ground.uniforms,
        moonMap: { value: this.moonMap }, mappedMoon: { value: false },
        pixelRatio: { value: 1 }, imagery: { value: false }, noiseMap: { value: this.noise },
        viewSize: { value: new THREE.Vector2() }, shift: { value: 0 }, basis: { value: new THREE.Matrix3() },
        eye: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3() },
        galacticPole: { value: new THREE.Vector3() }, galacticCore: { value: new THREE.Vector3() },
        moon: { value: new THREE.Vector3() }, eclipticPole: { value: new THREE.Vector3() },
        lunarRadius: { value: BODY.moon.radius / WGS84.a }, solarRadius: { value: 0 },
        zScale: { value: WGS84.a / WGS84.b }, cloudOffset: { value: 0 },
      },
    });
    this.globe = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.globe.frustumCulled = false;
    this.clouds.frustumCulled = false;
    this.globe.renderOrder = 1;
    this.scene.add(this.globe, this.stars, this.pins, this.labels.mesh);
    this.pins.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3*(SITES.length+3+localLimit)),3));
    this.pins.geometry.setAttribute('selected', new THREE.BufferAttribute(new Float32Array(SITES.length+3+localLimit),1));
    this.pins.geometry.setDrawRange(0,0);
    this.stars.visible = false;
    void this.loadStars();
    const options = { signal: this.pending.signal };
    this.canvas.addEventListener('pointerdown',this.pointerDown,options);
    this.canvas.addEventListener('pointermove',this.pointerMove,options);
    this.canvas.addEventListener('pointerup',this.pointerUp,options);
    this.canvas.addEventListener('pointerleave',()=>{ this.hovered=null; },options);
    this.canvas.addEventListener('pointercancel',this.cancel,options);
    this.canvas.addEventListener('lostpointercapture',this.cancel,options);
    this.canvas.addEventListener('wheel',this.wheel,{...options,passive:false});
  }

  get altitude() { return this.distance; }
  // Scale at the optical axis on the tangent plane, in CSS pixels.
  get metresPerPixel(){return 2*this.halfView*this.distance/Math.max(1,this.canvas.clientHeight);}
  get reliefStatus(){return this.ground.reliefStatus;}
  get centre() { return {lat:this.lat,lon:wrapLongitude(this.lon)}; }
  // The bay borrows the orbital maps. Only the atlas owns their lifetime.
  get bayMaps() { return {day:this.dayMap,night:this.nightMap,noise:this.noise}; }

  get ready() { return this.loaded === 2; }
  get error() { return this.lastError; }

  private async loadStars() {
    try {
      const response = await fetch(earthAsset('stars.json'),{signal:this.pending.signal});
      if (!response.ok) throw new Error();
      const { data } = await response.json() as { data: [number,number,number][] };
      if (this.disposed) return;
      const coords = new Float32Array(data.length*3);
      const mags = new Float32Array(data.length);
      data.forEach(([mag,ra,dec],i) => {
        direction(dec,ra).toArray(coords,i*3);
        mags[i] = mag;
      });
      this.stars.geometry.setAttribute('position',new THREE.BufferAttribute(coords,3));
      this.stars.geometry.setAttribute('magnitude',new THREE.BufferAttribute(mags,1));
      this.stars.visible = true;
    } catch {
      if (!this.disposed) this.lastError = 'Catalogue stellaire indisponible';
    }
  }

  setActive(active: boolean) {
    this.active = active;
    if (!active) this.resetPointers();
  }

  inspect(point:GeoPoint,altitude=2500){
    if(this.disposed||!Number.isFinite(point.lat)||Math.abs(point.lat)>90||
      !Number.isFinite(point.lon)||!Number.isFinite(altitude))return;
    this.resetPointers();
    this.destination={...point};
    this.target={...point,lon:wrapLongitude(point.lon)};
    this.selected.copy(surface(point));
    this.lat=this.target.lat;
    this.lon=this.target.lon;
    this.distance=this.zoomTarget=THREE.MathUtils.clamp(altitude,MIN_ALTITUDE,MAX_ALTITUDE);
  }

  focus(point: GeoPoint) {
    this.zoomAnchor=undefined;
    this.destination = { ...point };
    this.selected.copy(surface(point));
    this.target = { ...point };
    if (isBridgeSite(point)) {
      this.target={...bridgeFrame.crossing};
      this.selected.copy(surface(this.target));
      this.zoomTarget=this.canvas.clientWidth<600?720:530;
    } else if (isRivieraOrigin(point)) {
      this.target = {...rivieraFrame.center};
      const width=this.canvas.clientWidth;
      const extent=Math.max(rivieraFrame.width,rivieraFrame.height);
      this.zoomTarget=extent/(2*HALF_VIEW*(width<600?.57:.76));
    } else this.zoomTarget=Math.max(this.zoomTarget,MIN_ALTITUDE);
  }

  private resetPointers() {
    this.zoomAnchor=undefined;
    for (const id of this.touches.keys()) {
      if (this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
    }
    this.touches.clear();
    this.press = null;
  }

  private cancel = (event: PointerEvent) => {
    this.touches.delete(event.pointerId);
    this.press = null;
  };

  private pointerDown = (event: PointerEvent) => {
    if (!this.active || this.locked || event.button !== 0 || this.touches.size >= 2) return;
    const point = new THREE.Vector2(event.clientX,event.clientY);
    this.touches.set(event.pointerId,point);
    this.press = this.touches.size === 1 ? point.clone() : null;
    this.canvas.setPointerCapture(event.pointerId);
  };

  private pointerMove = (event: PointerEvent) => {
    const point = this.touches.get(event.pointerId);
    if (!point) {
      if (this.active && !this.locked && event.pointerType==='mouse') {
        const site = this.pick(event.clientX,event.clientY);
        this.hovered = site && 'id' in site ? site as Site : null;
      }
      return;
    }
    const next = new THREE.Vector2(event.clientX,event.clientY);
    if (this.touches.size === 2) {
      const other = [...this.touches.values()].find(p => p !== point)!;
      this.zoomAt(point.distanceTo(other)/Math.max(1,next.distanceTo(other)),
        (point.x+other.x)/2,(point.y+other.y)/2,(next.x+other.x)/2,(next.y+other.y)/2);
    } else {
      if (this.press && this.press.distanceTo(next) > 5) this.press = null;
      const scale = 2*this.halfView*this.distance/(WGS84.a*Math.max(1,this.canvas.clientHeight));
      this.rotate((point.x-next.x)*scale/Math.max(.24,Math.cos(this.lat*RAD)),(next.y-point.y)*scale);
    }
    point.copy(next);
  };

  private pointerUp = (event: PointerEvent) => {
    if (!this.touches.has(event.pointerId)) return;
    const tap = this.press;
    this.cancel(event);
    if (!tap || tap.distanceTo(new THREE.Vector2(event.clientX,event.clientY)) > 5) return;
    const point = this.pick(event.clientX,event.clientY);
    if (point) { this.focus(point); this.onSelect(point); }
  };

  private wheel = (event: WheelEvent) => {
    if (!this.active || this.locked) return;
    event.preventDefault();
    this.zoomAt(Math.exp(THREE.MathUtils.clamp(event.deltaY*(event.deltaMode ? .035 : .0012),-.5,.5)),
      event.clientX,event.clientY);
  };

  /** Camera displacement in radians, positive east and north. */
  rotate(dx: number, dy: number) {
    if (!this.active || this.locked || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
    this.zoomAnchor=undefined;
    this.target.lon = wrapLongitude(this.target.lon + dx/RAD);
    this.target.lat = THREE.MathUtils.clamp(this.target.lat + dy/RAD,-90,90);
  }

  /** Multiply target altitude. A factor greater than one zooms out. */
  zoom(factor: number) {
    if (!this.active || this.locked || !(factor > 0) || !Number.isFinite(factor)) return;
    this.zoomAnchor=undefined;
    this.zoomTarget = THREE.MathUtils.clamp(this.zoomTarget*factor,MIN_ALTITUDE,MAX_ALTITUDE);
  }

  private zoomAt(factor:number,x:number,y:number,toX=x,toY=y){
    const point=this.pick(x,y);
    this.zoom(factor);
    if(!point||'id' in point)return;
    const box=this.canvas.getBoundingClientRect();
    if(!box.width||!box.height)return;
    const east=((toX-box.left)*2/box.width-1-this.shift)*this.camera.aspect*this.halfView;
    const north=(1-(toY-box.top)*2/box.height)*this.halfView;
    this.zoomAnchor={point,east,north};
  }

  // The inverse ray follows exactly the same camera and ellipsoid as the shader.
  private pick(clientX: number, clientY: number): GeoPoint | null {
    const { left, top, width, height } = this.canvas.getBoundingClientRect();
    const x = (clientX-left)/width*2-1;
    const y = 1-(clientY-top)/height*2;
    const origin = this.camera.position;
    if(isBridgeSite(this.destination)&&this.bridgeTaps.some(pin=>
      Math.hypot(pin.x-clientX+left,pin.y-clientY+top)<15)) return this.destination;
    let best = 15, nearest: GeoPoint | null = null;
    for (const {site,point} of markers) {
      if (!this.visibleSites.has(site)) continue;
      const ndc = this.cursor.copy(point).project(this.camera);
      const delta = Math.hypot((ndc.x-x)*width/2,(ndc.y-y)*height/2);
      if (delta < best) { best = delta; nearest = site; }
    }
    for(const town of this.towns){
      const d=Math.hypot(town.x-clientX+left,town.y-clientY+top);
      if(d<best&&town.place){best=d;nearest=town.place.point;}
    }
    if (nearest) return nearest;
    const caption = this.labels.pick(clientX-left,clientY-top);
    if (caption) return caption;
    const d = this.cursor.set((x-this.shift)*this.camera.aspect*this.halfView,y*this.halfView,-1)
      .applyQuaternion(this.camera.quaternion).normalize();
    const k = WGS84.a / WGS84.b;
    const r = this.view.copy(origin);
    r.z *= k; d.z *= k;
    const rayLengthSq = d.lengthSq();
    const t = -r.dot(d)/rayLengthSq;
    const gap = WGS84.a**2 - r.addScaledVector(d,t).lengthSq();
    if (gap < 0) return null;
    d.z /= k;
    const hit = this.view.copy(origin).addScaledVector(d,t-Math.sqrt(gap/rayLengthSq));
    return { ...ecefToGeo(hit,this.lon), altitude: 0 };
  }

  private updatePins(width:number, height:number) {
    const geometry = this.pins.geometry;
    const position = geometry.getAttribute('position');
    const selected = geometry.getAttribute('selected');
    this.visibleSites.clear();
    const pins:Pin[]=[];
    this.bridgeTaps.length=this.towns.length=0;
    let i=0;
    const add=(p:THREE.Vector3,site:Site|null,focus:boolean,role?:Pin['role'],place?:Pin['place'])=>{
      const ndc=this.cursor.copy(p).project(this.camera);
      const x=(ndc.x+1)*width/2, y=(1-ndc.y)*height/2;
      if(x< -20||x>width+20||y< -20||y>height+20) return;
      if(!focus && pins.some(pin=>Math.hypot(pin.x-x,pin.y-y)<(pin.focus?24:11))) return;
      if (site) this.visibleSites.add(site);
      const pin={site,x,y,focus,role,place};
      if(place)this.towns.push(pin);
      pins.push(pin);
      if(role) this.bridgeTaps.push(pin);
      position.setXYZ(i,p.x,p.y,p.z);
      selected.setX(i++,focus?1:0);
    };
    const p=this.selected;
    const normal=this.cursor.set(p.x,p.y,p.z*(WGS84.a/WGS84.b)**2);
    if(this.view.subVectors(this.camera.position,p).dot(normal)>0){
      if(isBridgeSite(this.destination)){
        add(p,this.destination,true,'crossing');
        if(this.distance<3000){
          for(const pin of bridgePins) add(pin.point,this.destination,false,pin.role);
        }
      } else {
        const site=markers.find(m=>m.point.distanceToSquared(p)<1)?.site??null;
        add(p,site,true);
      }
    }
    for(const {point,normal,site} of markers) {
      if(this.view.subVectors(this.camera.position,point).dot(normal)>0) add(point,site,false);
    }
    if(this.distance<=100000&&!this.ground.uniforms.riviera.value){
      const home=localities.at(this.destination.lat,this.destination.lon);
      const peak=naturalPlaces.at(this.destination.lat,this.destination.lon);
      const cities=[...localities.nearby(this.lat,this.lon),...naturalPlaces.nearby(this.lat,this.lon)]
        .filter(t=>t.id!==home?.id&&t.id!==peak?.id&&(!t.district||this.distance<7500)&&t.distance<=this.distance*1.7)
        .sort((a,b)=>a.distance/a.reach-b.distance/b.reach||b.population-a.population);
      const names=new Set<string>();
      for(const town of cities){
        if(this.towns.length===localLimit)break;
        if(names.has(town.name))continue;
        const point={lat:town.lat,lon:town.lon,altitude:0};
        const mark=surface(point);
        if(this.view.subVectors(this.camera.position,mark).dot(direction(point.lat,point.lon))<=0)continue;
        names.add(town.name);
        add(mark,null,false,undefined,{point,title:town.name});
      }
    }
    this.labels.draw(pins,this.destination,width,height,this.hovered,this.ground.uniforms.urban.value&&!this.ground.onlyEstimates,this.ground.uniforms.riviera.value);
    position.needsUpdate = selected.needsUpdate = true;
    geometry.setDrawRange(0,i);
  }

  render(dt: number, altitude?: number, point?: GeoPoint, jd = START_JD, pursuit?:THREE.PerspectiveCamera) {
    if (this.disposed) return;
    if (altitude===undefined && this.locked && isBridgeSite(this.destination)) {
      this.focus(this.destination);
    } else if (altitude !== undefined && !this.locked) {
      this.resetPointers();
      this.target = { ...this.destination };
      this.zoomTarget = INITIAL_ALTITUDE;
    }
    this.locked = altitude !== undefined;
    const elapsed = THREE.MathUtils.clamp(dt,0,.1);
    const ease = 1 - Math.exp(-elapsed*9);
    const size = this.renderer.getSize(this.widthHeight);
    if (!size.x || !size.y) return;
    const aspect = size.x / size.y;
    // Fit the globe to the shorter available side without changing altitude.
    // Reserve room on the left for the strategic panel on large screens.
    const goal = size.x >= 970 && !this.locked ? 140 : 0;
    const view = this.camera.view;
    const previous = view && view.fullWidth === size.x ? -view.offsetX : goal;
    const inset = pursuit ? 0 : Math.abs(goal-previous) < .1 ? goal : THREE.MathUtils.lerp(previous,goal,ease);
    const shift = 2*inset / size.x;
    // At low orbit the upper part of the image sees the limb. Pitch smoothly
    // down on approach and match the 64° local camera before the cloud deck.
    const approach = altitude === undefined ? 0 : 1 - THREE.MathUtils.smoothstep(altitude, 40_000, 450_000);
    const halfView = pursuit ? Math.tan(pursuit.fov * RAD / 2) : this.locked ? THREE.MathUtils.lerp(HALF_VIEW, Math.tan(32 * RAD), approach)
      : HALF_VIEW * Math.max(1,size.y/(size.x-2*inset));
    if (this.camera.aspect !== aspect || shift !== this.shift || halfView !== this.halfView) {
      this.shift = shift;
      this.halfView = halfView;
      this.camera.fov = 2 * Math.atan(this.halfView) / RAD;
      this.camera.setViewOffset(size.x, size.y, -inset, 0, size.x, size.y);
    }
    if (altitude !== undefined) {
      this.lat = point?.lat ?? this.target.lat;
      this.lon = point?.lon ?? this.target.lon;
      this.distance = Math.max(1000,altitude);
    } else {
      this.lat += (this.target.lat-this.lat)*ease;
      this.lon += wrapLongitude(this.target.lon-this.lon)*ease;
      this.distance += (this.zoomTarget-this.distance)*ease;
      if(this.zoomAnchor){
        const {point,east,north}=this.zoomAnchor;
        const center=zoomCenter(this.lat,point,this.distance,east,north);
        if(center){
          this.target.lat=this.lat=center.lat;
          this.target.lon=this.lon=center.lon;
        }
        if(!center||Math.abs(this.zoomTarget-this.distance)<.001)this.zoomAnchor=undefined;
      }
    }
    const right = this.cursor.set(-Math.sin(this.lon*RAD),Math.cos(this.lon*RAD),0);
    const up = direction(this.lat,this.lon);
    const north = this.view.crossVectors(up,right);
    this.camera.quaternion.setFromRotationMatrix(this.axes.makeBasis(right,north,up));
    if(pursuit) {
      // Convert local east/up/south into ECEF. The orbital camera looks
      // along the same ray as the metre-scale hull camera in the next pass.
      this.camera.rotateX(Math.PI/2);
      this.camera.quaternion.multiply(pursuit.quaternion);
    }else if (altitude !== undefined) {
      const limb = THREE.MathUtils.smoothstep(altitude, 24_000, 390_000)
        * (1 - THREE.MathUtils.smoothstep(altitude, 420_000, 1_200_000));
      this.camera.rotateX(56 * RAD * limb);
    }
    this.camera.position.copy(surface({lat:this.lat,lon:this.lon,altitude:0},this.distance));
    this.camera.updateMatrixWorld();
    const uniforms = this.globe.material.uniforms;
    if (jd !== this.frameJD) {
      const frame = skyFrame(jd);
      this.frameJD = jd;
      uniforms.sun.value.copy(frame.sun);
      uniforms.moon.value.copy(frame.lunar);
      uniforms.solarRadius.value = frame.solarRadius;
      uniforms.eclipticPole.value.copy(frame.pole);
      // Illustrative eastward drift, one revolution in 15 mission days.
      uniforms.cloudOffset.value = ((jd-START_JD) % 15) / 15;
      this.stars.quaternion.setFromRotationMatrix(frame.stars);
      // Equatorial J2000 directions of the IAU north galactic pole and centre.
      uniforms.galacticPole.value.copy(direction(27.12825,192.85948)).applyMatrix4(frame.stars);
      uniforms.galacticCore.value.copy(direction(-28.9362,266.4051)).applyMatrix4(frame.stars);
    }
    uniforms.mappedMoon.value = this.mappedMoon;
    this.daylight.refine(2*this.halfView*Math.max(1,aspect)*this.distance);
    this.ground.update(this.distance,this.lat,this.lon,point??this.destination,this.camera.position,2*this.halfView*Math.max(1,aspect),this.renderer.capabilities.maxTextureSize,
      Math.max(size.x,size.y)*this.renderer.getPixelRatio());
    uniforms.shift.value = this.shift;
    uniforms.viewSize.value.set(this.halfView*aspect,this.halfView);
    uniforms.basis.value.setFromMatrix4(this.camera.matrixWorld);
    uniforms.eye.value.copy(this.camera.position).divideScalar(WGS84.a);
    uniforms.imagery.value = this.ready;
    uniforms.pixelRatio.value = this.renderer.getPixelRatio();
    this.stars.material.uniforms.pixelRatio.value = this.pins.material.uniforms.pixelRatio.value = uniforms.pixelRatio.value;
    if(this.locked) uniforms.riviera.value=false;
    this.labels.mesh.visible=!this.locked&&!this.labels.sharp;
    this.pins.visible=!this.locked;
    if (!this.locked) this.updatePins(size.x,size.y);
    this.renderer.render(this.scene,this.camera);
    if (altitude !== undefined) this.renderClouds(altitude,jd,point);
  }

  /** Draw over either view, without changing the shared renderer's clear mode. */
  renderClouds(altitude: number, jd = START_JD, point = this.destination, maxCoverage = 1) {
    if (this.disposed || altitude <= 4_000 || altitude >= 85_000) return;
    const size = this.renderer.getSize(this.widthHeight);
    const uniforms = this.clouds.material.uniforms;
    uniforms.viewSize.value.set(size.x / Math.max(1,size.y),1);
    uniforms.level.value = altitude / 20_000;
    const sun = localSun(jd,point.lat,point.lon);
    uniforms.solarHeight.value = sun.y;
    uniforms.sunward.value.set(sun.x,-sun.z);
    uniforms.coverage.value = Math.min(maxCoverage, THREE.MathUtils.smoothstep(altitude,4_000,16_000)
      * (1-THREE.MathUtils.smoothstep(altitude,25_000,85_000)));
    const autoClear = this.renderer.autoClear;
    try {
      this.renderer.autoClear = false;
      this.renderer.render(this.clouds,this.camera);
    } finally {
      this.renderer.autoClear = autoClear;
    }
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.resetPointers();
    this.pending.abort();
    this.canvas.style.touchAction = this.previousTouchAction;
    for (const object of [this.globe,this.stars,this.pins,this.clouds]) {
      object.geometry.dispose();
      object.material.dispose();
    }
    this.dayMap.dispose();
    this.nightMap.dispose();
    this.depthMap.dispose();
    this.ground.dispose();
    this.labels.dispose();
    this.moonMap.dispose();
    this.noise.dispose();
    this.scene.clear();
  }
}
