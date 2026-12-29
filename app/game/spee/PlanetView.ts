import {satelliteUniforms,updateGlobeDetail} from './globeDetail.ts';
import * as T from 'three';
import { type Orbit, earthAsset } from './Orbit.ts';
import {PassageView} from './PassageView.ts';
import {Visibility} from './Visibility.ts';
import {VisibilityPass} from './VisibilityPass.ts';
import {IndirectSurface,surfaceLimit} from './VisibilitySurface.ts';
import {IndirectStars} from './VisibilityStars.ts';
import {planetStreets} from './planetStreets.ts';
import {SkylineView} from './SkylineView.ts';
import {PlanetCity} from './PlanetCity.ts';
import {StreetFurniture,furnished} from './StreetFurniture.ts';
import {EarthPursuit} from './EarthPursuit';
import {EarthLandmarks} from './EarthLandmarks.ts';
import {FieldObjects} from './FieldObjects.ts';
import {EarthMonuments} from './EarthMonuments.ts';
import {kindle,type Finish,type FinishTier} from './Finish.ts';
import {farms} from './EarthCrops.ts';
import {woods} from './EarthWoods.ts';
import {Spray} from './Spray.ts';
import {surfacePoint} from './planetSurface.ts';
import {fieldKit} from './fieldKit.ts';
import {occupiedAt} from './planetWalk.ts';
import {baseRoof,walkSurface} from './fieldHabitat.ts';
import {advanceGeo} from './planetGeodesy.ts';
import {PlanetFauna} from './PlanetFauna.ts';
import type {EcologyFrame} from './planetEcology.ts';
import type {ShuttleFrame} from './ShuttleView.ts';
import { PlanetActors } from './PlanetRig.ts';
import { PlanetGround } from './PlanetTerrain.ts';
import { PlanetMaps } from './PlanetMaps.ts';
import {surfaceWeather} from './planetForecast.ts';
import {PlanetPrecipitation} from './PlanetPrecipitation.ts';
import { EarthLightProbe,cloudMist,planetHaze } from './PlanetLighting.ts';
import {PlanetClouds} from './PlanetClouds.ts';
import type {Quality} from './fieldCamera.ts';
import {cloudBase} from './planetWeather.ts';
import { globeFragment, globeVertex, cloudComposite } from './PlanetShader.ts';
import { tangent, type Chart } from './planetGrid.ts';
import { START_JD, sunPosition } from './physics.ts';
import { BODY, J2000, position } from './solar.ts';
import { WGS84 } from './geo.ts';
import {groundECEF} from './earthDatum.ts';
import { waterPolygons } from './planetWater.ts';

const RAD=Math.PI/180;
const warmSun=new T.Color(0xfff1de);
const distantKey=new T.Vector3(-5,4,9).normalize(),distantRim=new T.Vector3(6,9,-8).normalize();
/** Half width in metres of the lit square around the hunter, and the height above which the picture has no finish. */
export const nearLight={foot:46,flight:150,most:420,top:750} as const;
type OrbitalPass={orbit:Orbit;afterSky?:(camera:T.PerspectiveCamera)=>void};

/** Reuse the live 16° shoreline texture. Existing white land and black ocean
 * remain unchanged. Lakes use blue plus one green step per 32 m MSL. */
function updateShore(shore:PlanetMaps['shore'],eyeLat:number,eyeLon:number){
  const {map}=shore,previous=map.version;
  shore.update(eyeLat,eyeLon);
  const {x:lon,y:lat}=shore.center;
  if(map.version===previous)return;
  const canvas=map.image as HTMLCanvasElement;
  const context=canvas.getContext('2d')!;
  const north=lat+8,scale=canvas.width/16e6;
  context.save();
  for(const {bbox,rings,level} of waterPolygons()){
    if(bbox[1]>north||bbox[3]<north-16)continue;
    const sheet=360*Math.round((lon-(bbox[0]+bbox[2])*.5)/360);
    const west=lon-8-sheet;
    if(bbox[2]<west||bbox[0]>west+16)continue;
    context.beginPath();
    for(const ring of rings){
      let x=ring[0]-west*1e6,y=north*1e6-ring[1];
      context.moveTo(x*scale,y*scale);
      for(let i=2;i<ring.length;i+=2){
        x+=ring[i];y-=ring[i+1];
        context.lineTo(x*scale,y*scale);
      }
      context.closePath();
    }
    context.fillStyle='rgb(0,'+Math.round((level+512)/32)+',255)';
    context.fill('evenodd');
  }
  context.restore();
}

function equatorial(ra:number,dec:number){
  return new T.Vector3(Math.cos(dec*RAD)*Math.cos(ra*RAD),Math.cos(dec*RAD)*Math.sin(ra*RAD),Math.sin(dec*RAD));
}

function catalog(){
  const geometry=new T.BufferGeometry();
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{
      eye:{value:new T.Vector3()},eyeNorm:{value:0},pixelRatio:{value:1},flatten:{value:WGS84.a/WGS84.b},
      exposure:{value:0},starFrame:{value:new T.Matrix3()},localFrame:{value:new T.Matrix3()},
      solar:{value:new T.Vector3()},lunar:{value:new T.Vector3()},
    },
    vertexShader:`
      attribute float mag;
      uniform vec3 eye,solar,lunar;
      uniform float eyeNorm,pixelRatio,exposure,flatten;
      uniform mat3 starFrame,localFrame;
      varying float flux;
      void main(){
        vec3 ray=starFrame*position;
        vec3 axis=vec3(1.,1.,flatten);
        float b=dot(eye*axis,normalize(ray*axis));
        float edge=b+sqrt(max(eyeNorm,0.));
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*localFrame*ray,1.);
        gl_Position=vec4(p.xy,.99*p.w,p.w);
        float light=clamp((8.-mag)/6.7,.16,1.);
        float clearSun=smoothstep(.006,.048,length(ray-solar));
        float clearMoon=smoothstep(.0046,.0055,length(ray-lunar));
        flux=light*exposure*smoothstep(.002,.038,edge)*clearSun*clearMoon;
        gl_PointSize=(1.68+5.8*light*light)*pixelRatio;
      }`,
    fragmentShader:`
      varying float flux;
      void main(){
        float d=length(gl_PointCoord-.5);
        vec3 tint=mix(vec3(.48,.69,.97),vec3(1.,.91,.73),flux);
        gl_FragColor=vec4(tint,flux*((1.-smoothstep(.0,.28,d))+.28*exp(-d*d*13.)));
      }`,
  });
  const points=new T.Points(geometry,material);
  points.frustumCulled=points.visible=false;
  points.renderOrder=-999;
  return points;
}

export class PlanetView {
  private tunnel?:PassageView;
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(64,1,.075,1_550_000);
  private size=new T.Vector2();
  private helmCamera=new T.PerspectiveCamera();
  private sun=new T.Vector3();
  private key=new T.DirectionalLight();
  private ambient=new T.HemisphereLight(0xdbf2ff,0x645c57);
  private fill=new T.DirectionalLight(0x9dcafb,.72);
  private fog=new T.FogExp2(0xaccfe4);
  private maps:PlanetMaps;
  private globe:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private readonly weather:PlanetClouds;
  private readonly indirect=new EarthLightProbe();
  private readonly precipitation=new PlanetPrecipitation();
  private clouds:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
  private stars=catalog();
  private indirectStars=new IndirectStars();
  private surface=new IndirectSurface();
  private surfaceLights={key:this.key,fill:this.fill,ambient:this.ambient};
  private actors:PlanetActors;
  private readonly visibility=new Visibility();
  private readonly pass:VisibilityPass;
  private city=new PlanetCity();
  private skyline=new SkylineView();
  private street=new StreetFurniture();
  readonly landmarks=new EarthLandmarks();
  readonly pursuit=new EarthPursuit();
  readonly monuments=new EarthMonuments();
  private field=new FieldObjects();
  private fauna=new PlanetFauna();
  private ground:PlanetGround;
  private backdrop=new T.Group();
  private pending=new AbortController();
  private lastJD=NaN;
  private source?:boolean;
  private actorTime=0;
  private offset=0;
  /** Last passes of the picture, shared with the other worlds. Without them the image is drawn as before. */
  film?:{finish:Finish;tier:FinishTier};
  private readonly spray=new Spray();
  private sprayAt?:Chart;
  private frames=0;
  private hollow=false;
  private readonly dust=new T.Color();
  /** Another hunter, in the same ship. */
  wear(hunter?:string){this.actors.wear(hunter);}

  constructor(private renderer:T.WebGLRenderer,borrowed?:Orbit['bayMaps'],spec?:import('../systems/flagshipHulls').FlagshipHullSpec,hunter?:string){
    this.actors=new PlanetActors(spec,hunter);
    this.pass=new VisibilityPass(renderer);
    const maps=this.maps=new PlanetMaps(borrowed,renderer.capabilities.maxTextureSize);
    const uniforms={
      ...satelliteUniforms,
      dayMap:{value:maps.day},nightMap:{value:maps.night},reliefMap:{value:maps.relief},noiseMap:{value:maps.noise},
      landMap:{value:maps.shore.map},landCenter:{value:maps.shore.center},
      globeOpacity:{value:1},mapped:{value:false},thermal:{value:false},deferred:{value:false},
      eye:{value:new T.Vector3()},flatten:{value:WGS84.a/WGS84.b},eyeNorm:{value:0},height:{value:0},
      toEarth:{value:new T.Matrix3()},haze:{value:new T.Color()},mist:{value:0},
      moon:{value:new T.Vector3()},sun:{value:new T.Vector3()},solarRadius:{value:0},cloudOffset:{value:0},
      pixelAngle:{value:0},
      galacticPole:{value:new T.Vector3()},galacticCore:{value:new T.Vector3()},
    };
    const screen=new T.PlaneGeometry(2,2);
    this.weather=new PlanetClouds(screen,globeVertex,uniforms);
    this.ground=new PlanetGround(maps.day,maps.night,maps.shore,this.weather.shared);
    const settings={uniforms,vertexShader:globeVertex,fragmentShader:globeFragment,depthWrite:false,depthTest:false};
    this.globe=new T.Mesh(screen,new T.ShaderMaterial(settings));
    this.clouds=new T.Mesh(screen,new T.ShaderMaterial({...settings,fragmentShader:cloudComposite,transparent:true,depthTest:true,premultipliedAlpha:true}));
    this.globe.renderOrder=-1000;
    this.clouds.renderOrder=500;
    this.clouds.frustumCulled=this.globe.frustumCulled=false;
    this.fill.position.set(-.6,.4,-.78);
    this.backdrop.add(this.visibility.preload,this.globe,this.stars,this.indirectStars.mesh,this.surface.mesh,this.ground.root,this.skyline.root,this.city.root,this.street.root,this.field.root,this.landmarks.root,this.pursuit.root,this.monuments.root,this.fauna.root,this.spray.root,this.clouds,this.precipitation.mesh);
    this.spray.root.matrixAutoUpdate=false;
    this.key.shadow.mapSize.set(2048,2048);this.key.shadow.normalBias=.03;this.key.shadow.bias=-.0004;this.key.shadow.radius=2.2;
    this.scene.add(this.key,this.key.target,this.ambient,this.fill,this.backdrop,this.actors.root);
    this.scene.fog=this.fog;
    void this.loadCatalog();
  }

  private async loadCatalog(){
    const {signal}=this.pending;
    try{
      const response=await fetch(earthAsset('stars.json'),{signal});
      if(!response.ok)return;
      const {data}=await response.json() as {data:[number,number,number][]};
      if(signal.aborted)return;
      const xyz=new Float32Array(data.length*3),mags=new Float32Array(data.length);
      data.forEach(([mag,ra,dec],i)=>{
        equatorial(ra,dec).toArray(xyz,i*3);
        mags[i]=mag;
      });
      this.stars.geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
      this.stars.geometry.setAttribute('mag',new T.BufferAttribute(mags,1));
    }catch{ /* The procedural sky still works without the optional catalogue. */ }
  }

  private sky(jd:number){
    if(jd===this.lastJD)return;
    this.lastJD=jd;
    const days=jd-J2000,u=this.globe.material.uniforms;
    const frame=new T.Matrix4().makeRotationZ(-RAD*(280.46061837+360.98564736629*days))
      .multiply(new T.Matrix4().makeRotationX(RAD*(23.439-.00000036*days)))
      .multiply(new T.Matrix4().makeRotationZ(RAD*1.397*days/36525));
    const earth=position('earth',jd),moon=position('moon',jd);
    u.moon.value.set(moon.x-earth.x,moon.y-earth.y,moon.z-earth.z).applyMatrix4(frame).divideScalar(WGS84.a);
    frame.multiply(new T.Matrix4().makeRotationX(-23.439*RAD));
    this.stars.material.uniforms.starFrame.value.setFromMatrix4(frame);
    u.galacticPole.value.copy(equatorial(192.85948,27.12825)).applyMatrix4(frame);
    u.galacticCore.value.copy(equatorial(266.4051,-28.9362)).applyMatrix4(frame);
    u.solarRadius.value=BODY.sun.radius/Math.hypot(earth.x,earth.y,earth.z);
    u.sun.value.copy(sunPosition(jd));
    u.cloudOffset.value=((jd-START_JD)%15)/15;
  }

  private viewpoint(f:ShuttleFrame,here:Chart){
    const c=this.camera,size=this.renderer.getSize(this.size);
    c.aspect=size.x/Math.max(1,size.y);
    c.fov=c.aspect<1?72:64;
    c.near=.075;
    c.far=1_550_000;
    c.updateProjectionMatrix();
    const h=f.altitude,lower=(f.pursuit?.low??0)*.39;
    if(!f.third){
      c.position.set(0,h+(f.onFoot?1.86-lower:this.actors.eye.y),0);
      c.rotation.set(f.pitch,-f.heading,0,'YXZ');
    }else{
      // Follow the look direction without clipping through the ground when
      // the player pitches up. The chase arm widens on narrow displays.
      const orbit=T.MathUtils.smoothstep(h,120_000,9_000_000);
      const distance=f.passenger?18:f.onFoot?4.3:T.MathUtils.clamp(21/Math.min(1,c.aspect),21,31)+26*orbit;
      const pivot=f.passenger?2.45:f.onFoot?1.48-lower:2.35;
      // Keep the ground track in the centre and the hull in the lower third.
      // Looking straight down from orbit, move ahead of the ship far enough
      // that its silhouette cannot hide the entire Earth.
      const offset=f.onFoot?.075:.125+.22*orbit;
      const tilt=f.pitch-offset;
      const lift=Math.max(f.passenger?3.7:-f.agl+.54-pivot,-distance*Math.sin(tilt));
      const back=Math.sign(Math.cos(tilt))*Math.sqrt(Math.max(0,distance*distance-lift*lift));
      c.position.set(-Math.sin(f.heading)*back,h+pivot+lift,Math.cos(f.heading)*back);
      if(f.agl<60) {
        const floor=here.project(c.position.x,c.position.z).y;
        c.position.y=Math.max(c.position.y,floor+.54);
      }
      c.rotation.set(-Math.atan2(c.position.y-h-pivot,back)+offset,-f.heading,0,'YXZ');
      // Keep the entire contact point in sight at blade range. The player's
      // heading is untouched. Only the view slides behind the right shoulder.
      const close=f.pursuit?.guard??0;
      if(close>.002&&f.onFoot&&!f.passenger&&!f.deck){
        const ahead=2.12,lateral=Math.min(2.15,1.43+.58*c.aspect);
        const s=Math.sin(f.heading),v=Math.cos(f.heading);
        const u=f.pitch-.175,z=2.61*Math.cos(u),y=Math.max(.92,1.49-lower-2.95*Math.sin(u));
        const x=-s*z+v*lateral,w=v*z+s*lateral;
        const to=new T.Vector3(x,Math.max(h+y,here.project(x,w).y+.51),w);
        const q=new T.Quaternion().setFromEuler(new T.Euler(
          -Math.atan2(to.y-h-1.024+lower,Math.hypot(z+ahead,lateral))+.43*f.pitch,
          Math.atan2(lateral,z+ahead)-f.heading,0,'YXZ'));
        c.position.lerp(to,close);c.quaternion.slerp(q,close);
      }
    }
    // The survey clock starts at zero while orbital time is mission time.
    // Carry only the animation phase across the change, never the JD.
    const source=!!f.orbital;
    if(this.source!==undefined&&source!==this.source)this.offset=this.actorTime+f.dt-f.time;
    this.source=source;
    this.actorTime=f.time+this.offset;
    this.actors.update(this.offset?{...f,time:this.actorTime}:f,this.sun,c);
    if(f.manual&&f.third&&f.agl<60&&!f.onFoot&&!f.payload){
      const floor=here.project(c.position.x,c.position.z).y;
      if(c.position.y<floor+.54){
        c.position.y=floor+.54;
        c.lookAt(0,h+2.35,0);
      }
    }
    c.updateMatrixWorld();
    // The carrier remains in a separate metre-scale scene centred on the
    // helm, whereas the planet uses heights measured above the ellipsoid.
    this.helmCamera.copy(c,false);
    this.helmCamera.position.y-=h;
    this.helmCamera.updateMatrixWorld();

  }

  /** The sun's shadow follows the hunter; everything solid that stands near them throws and takes it. */
  private cast(f:ShuttleFrame,on:boolean){
    const {key}=this;
    key.castShadow=on;
    if(!on)return;
    const c=key.shadow.camera,half=f.onFoot?nearLight.foot:T.MathUtils.clamp(60+f.agl*1.4,nearLight.flight*.6,nearLight.most);
    key.target.position.set(0,f.altitude-f.agl,0);
    key.position.multiplyScalar(half*3).add(key.target.position);
    if(c.right!==half){c.left=c.bottom=-half;c.right=c.top=half;c.near=1;c.far=half*7;c.updateProjectionMatrix();}
    const inside=!f.onFoot&&!f.payload&&!f.third;
    if(this.frames++%12&&inside===this.hollow)return;
    this.hollow=inside;
    kindle(this.field.root);kindle(this.landmarks.root);kindle(this.pursuit.root);
    for(const root of [this.city.root,this.field.root,this.landmarks.root,this.pursuit.root,this.monuments.root,this.fauna.root,this.actors.root])root.traverse(o=>{
      if(!(o instanceof T.Mesh)||o instanceof T.Points)return;
      const m=([o.material].flat() as T.Material[])[0],solid=!m.transparent&&!(m instanceof T.MeshBasicMaterial);
      // From the seat, the hull would only darken its own cabin.
      o.castShadow=solid&&!(inside&&root===this.actors.root);o.receiveShadow=solid;
    });
    this.ground.root.traverse(o=>{if(o instanceof T.Mesh&&!(o.material instanceof T.ShaderMaterial))o.receiveShadow=true;});
  }

  /** Spray under a hovering hull, splashes in the shallows, dust under a run. */
  private blow(f:ShuttleFrame,here:Chart,eco:EcologyFrame|undefined,height:number){
    const {spray}=this;
    if(!this.sprayAt||Math.hypot(...new T.Vector3().setFromMatrixPosition(here.matrix).applyMatrix4(this.sprayAt.inverse).toArray())>400)this.sprayAt=here;
    const chart=this.sprayAt;
    spray.root.matrix.multiplyMatrices(here.inverse,chart.matrix);spray.root.matrixWorldNeedsUpdate=true;
    spray.step(f.dt,height,this.ambient.color,this.ambient.intensity,this.key);
    // The key light turns with the chart of the hunter; so do the rays through the spray.
    if(f.thermal||f.dt<=0||f.agl>40)return;
    const put=(lat:number,lon:number,altitude:number)=>new T.Vector3().copy(groundECEF({lat,lon,altitude})).applyMatrix4(chart.inverse);
    const soil=(lat:number,altitude:number)=>this.dust.setHex(Math.abs(lat)>66||altitude>3600?0xe8eef4:0xa8906c);
    const water=new T.Color(0xdfeaf0);
    if(!f.onFoot){
      const g=surfacePoint(f.lat,f.lon),p=put(f.lat,f.lon,g.height);
      spray.wash(p.x,p.y,p.z,f.agl+(f.payload?.gap??0),g.wet?22:15,g.wet,g.wet?water:soil(f.lat,g.height),f.dt);
      return;
    }
    if(f.speed>.6){
      const g=surfacePoint(f.lat,f.lon),p=put(f.lat,f.lon,f.altitude),quick=Math.min(1,f.speed/6);
      if(g.wet){spray.puff('drop',p.x,p.y,p.z,spray.share(46*quick,f.dt),{ring:.35,speed:1.4*quick,rise:2.4*quick,tint:water});spray.puff('mist',p.x,p.y,p.z,spray.share(4*quick,f.dt),{ring:.4,speed:.6,rise:.4,tint:water});}
      else if(f.speed>2.4)spray.puff('dust',p.x,p.y,p.z,spray.share(7*quick,f.dt),{ring:.25,speed:.5,rise:.35,tint:soil(f.lat,f.altitude)});
    }
    for(const a of eco?.animals??[]){
      if(a.distance>55||a.speed<3)continue;
      const p=put(a.lat,a.lon,a.altitude);
      spray.puff('dust',p.x,p.y,p.z,spray.share(9*a.scale,f.dt),{ring:.5*a.scale,speed:.7,rise:.5,tint:soil(a.lat,a.altitude)});
    }
  }

  private qualityMode:Quality='auto';
  private lastLat=NaN;
  private lastLon=NaN;
  quality(mode:Quality){this.qualityMode=mode;this.weather.setQuality(mode);}
  get weatherStats(){return this.weather.stats;}
  get visibilityStats(){
    return {stars:this.indirectStars.stats,surface:this.surface.stats,woodland:this.ground.woodlandStats,scans:this.ground.scanStats,weather:this.weather.stats,gpu:this.pass.stats,cover:this.ground.coverStats,city:this.city.stats,skyline:this.skyline.stats,street:this.street.stats,
      terrain:this.ground.stats,fauna:this.fauna.stats,stream:planetStreets.metrics,view:this.visibility.stats};
  }

  invalidateTerrain(){this.indirect.invalidate();this.pass.invalidate();this.ground.invalidate();}

  // The planet and its vehicle are the same render objects on both sides
  // of 120 km. Only the distant cartographic sky is faded above 160 km.
  renderOrbital(frame:ShuttleFrame,orbit:Orbit,afterSky?:OrbitalPass['afterSky']){
    this.landmarks.root.visible=false;this.pursuit.root.visible=false;
    this.render(frame,undefined,{orbit,afterSky});
    return this.helmCamera;
  }

  render(frame:ShuttleFrame,eco?:EcologyFrame,space?:OrbitalPass){
    if(this.pending.signal.aborted)return;
    const {lat,lon,jd,agl}=frame;
    const r=this.renderer,c=this.camera,u=this.globe.material.uniforms;
    const here=tangent(lat,lon);
    const orbitHeight=frame.orbital?.helm.altitude??frame.altitude+here.geoidHeight;
    const orbital=space?T.MathUtils.smoothstep(orbitHeight,160_000,226_000):0;
    this.sky(jd);
    u.toEarth.value.setFromMatrix4(here.matrix);
    this.sun.copy(u.sun.value).transformDirection(here.inverse);
    // Raised urban surfaces and PLY have their own physical altitude.
    // Avoid moving a chase camera through a ceiling, wall or overpass.
    let visual=frame,sheltered=false;
    if(frame.onFoot){
      const kit=fieldKit().snapshot();
      const deck=frame.deck?undefined:walkSurface(kit,frame);
      sheltered=!!deck||frame.deck==='train'||!!frame.deck&&occupiedAt(frame,frame.altitude+2.42,frame.altitude+65,.08);
      let close=!!deck;
      if(!close&&frame.third&&baseRoof(kit,frame,5)!==null){
        for(let i=1;i<=9&&!close;i++){
          const q=advanceGeo(frame,frame.heading+Math.PI,i*.5);
          close=!!walkSurface(kit,q);
        }
      }
      if(!close&&frame.third){
        const lift=Math.max(-.94,-4.3*Math.sin(frame.pitch-.075));
        const back=Math.sqrt(4.3**2-lift*lift)*Math.sign(Math.cos(frame.pitch-.075));
        for(let i=1;i<=9&&!close;i++){
          const q=advanceGeo(frame,frame.heading+(back<0?0:Math.PI),Math.abs(back)*i/9);
          const y=frame.altitude+1.48+lift*i/9;
          close=occupiedAt(q,y-.25,y+.25,.25);
        }
      }
      if(close)visual={...frame,third:false,altitude:deck?.altitude??frame.altitude};
    }
    if(frame.passage){
      sheltered=true;
      visual={...frame,third:false};
    }else this.tunnel?.clear();
    this.viewpoint(visual,here);
    const tunnel=frame.passage?(this.tunnel??=new PassageView()):undefined;
    const opening=frame.passage?tunnel!.prepare(frame.passage,here,c,T.MathUtils.smoothstep(this.sun.y,-.13,.53),frame.thermal):undefined;
    if(tunnel&&!opening){
      tunnel.draw(r,c,false);
      return;
    }
    // Keep a useful approach footprint even when the camera is at eye level.
    const span=Math.max(frame.onFoot?20:95,2.4*agl*Math.max(1,c.aspect),frame.speed*2);
    updateGlobeDetail(lat,lon,span,r.capabilities.maxTextureSize);
    this.maps.refine(span);
    const local=frame.altitude<39000?surfaceWeather(frame,jd,frame.altitude-agl):undefined;
    const fog=planetHaze(frame,this.sun,local);
    this.fog.color.copy(fog.color);
    u.haze.value.copy(fog.color).convertLinearToSRGB();
    u.mist.value=fog.density;
    u.mapped.value=!!(this.maps.day.image&&this.maps.night.image);
    u.thermal.value=frame.thermal;
    u.height.value=c.position.y;
    u.pixelAngle.value=2*Math.tan(c.fov*RAD/2)/Math.max(1,this.size.y*r.getPixelRatio());
    // The full-screen globe intersects a reference ellipsoid. Within a
    // depression place that ellipsoid below the eye. Local terrain and all
    // physical poses stay on their original signed mean-sea-level datum.
    const bottom=Math.min(0,frame.altitude-agl)*(1-T.MathUtils.smoothstep(c.position.y,500,5000));
    const p=u.eye.value.copy(c.position);
    // The analytic ocean meets the local water at low altitude. Once the
    // horizon spans several meridians, the orbit view uses the ellipsoid.
    const blend=T.MathUtils.smoothstep(p.y,500,12000);
    p.y=Math.max(.02,p.y-bottom)-(1-blend)*here.geoidHeight;
    p.applyMatrix4(here.matrix).divideScalar(WGS84.a);
    // Evaluate the constant term in binary64, before conversion to uniforms.
    u.eyeNorm.value=p.x*p.x+p.y*p.y+(p.z*WGS84.a/WGS84.b)**2-1;
    if(frame.altitude<1_500_050)updateShore(this.maps.shore,lat,lon);
    const stars=this.stars.material.uniforms;
    stars.eye.value.copy(p);
    stars.solar.value.copy(u.sun.value);
    stars.lunar.value.copy(u.moon.value).sub(p).normalize();
    stars.eyeNorm.value=u.eyeNorm.value;
    stars.localFrame.value.setFromMatrix4(here.inverse);
    stars.pixelRatio.value=r.getPixelRatio();
    const daylight=T.MathUtils.smoothstep(this.sun.y,-.19,.08);
    this.pursuit.illuminate(daylight);
    stars.exposure.value=(1-orbital)*(1-daylight*(1-T.MathUtils.smoothstep(c.position.y,15000,60000)));
    u.globeOpacity.value=1-orbital;
    this.globe.material.transparent=this.stars.material.transparent=orbital>0;
    this.globe.visible=orbital<1;
    this.stars.visible=!!this.stars.geometry.attributes.mag&&!frame.thermal&&stars.exposure.value>.02;
    this.key.position.copy(this.sun);this.key.target.position.set(0,0,0);
    // At great heights the small-altitude horizon approximation can light
    // the hull through the planet. Test the actual scaled WGS84 tangent.
    const scale=WGS84.a/WGS84.b,s=u.sun.value;
    const elevation=(p.x*s.x+p.y*s.y+p.z*s.z*scale*scale)/Math.hypot(s.x,s.y,s.z*scale)
      +Math.sqrt(Math.max(0,u.eyeNorm.value));
    const direct=T.MathUtils.smoothstep(elevation,-u.solarRadius.value,.017);
    this.key.color.set(0xff9254).lerp(warmSun,T.MathUtils.smoothstep(elevation,-.005,.19));
    this.weather.update(r,c,frame,local);
    this.precipitation.update(frame,c,here,local,this.weather.shared.weatherTier.value,daylight,sheltered);
    const air=this.weather.stats;
    this.fog.density=cloudMist(fog.density,air.immersion);
    const probe=this.indirect,front=this.weather.shared.localFront.value;
    probe.update(here,frame,this.sun,daylight,air.shade,front);
    this.weather.shared.indirect.value.set(probe.bounce.r,probe.bounce.g,probe.bounce.b,probe.stats.openness);
    this.key.intensity=3.1*direct*(1-.59*air.shade)*(1-.32*front.y);
    this.ambient.intensity=.54+daylight*(.94-.08*air.shade);
    this.fill.position.set(-.6,.4,-.78).normalize();
    this.fill.color.set(0x9dcafb);
    this.fill.intensity=.55+.47*(1-daylight);
    this.ambient.color.copy(probe.sky);
    this.ambient.groundColor.copy(probe.groundLight);
    if(orbital>0){
      this.key.position.lerp(distantKey,orbital);
      this.key.color.lerp(new T.Color(0xffdcc0),orbital);
      this.key.intensity=T.MathUtils.lerp(this.key.intensity,2.1,orbital);
      this.fill.position.lerp(distantRim,orbital);
      this.fill.color.lerp(new T.Color(0x9fe0ff),orbital);
      this.fill.intensity=T.MathUtils.lerp(this.fill.intensity,2.7,orbital);
      this.ambient.color.lerp(new T.Color(0xc9dfff),orbital);
      this.ambient.groundColor.lerp(new T.Color(0x737289),orbital);
      this.ambient.intensity=T.MathUtils.lerp(this.ambient.intensity,1.36,orbital);
    }
    const split=agl>750;
    if(split){
      c.near=Math.min(500,agl*.018);
      c.updateProjectionMatrix();
    }
    this.visibility.adapt(frame.dt,this.qualityMode);
    this.indirectStars.update(r,c,this.stars,this.visibility.stats.pressure?6*1048576:26*1048576);
    this.visibility.begin(c,this.pass);
    // The local camera may be stationary while its tangent frame is moving.
    this.pass.begin(c,!split&&lat===this.lastLat&&lon===this.lastLon,this.visibility.detailScale,frame.dt);
    this.lastLat=lat;this.lastLon=lon;
    this.ground.woods.reach=woods[this.film?.tier??'eco'];
    this.ground.crops.reach=farms[this.film?.tier??'eco'];
    this.ground.woodland.reach={eco:224,auto:480,high:760}[this.film?.tier??'eco'];
    this.ground.bedLimit={eco:1,auto:2,high:3}[this.film?.tier??'eco'];
    this.ground.grass.reach=this.film?.tier==='high'?44:this.film?.tier==='auto'?30:0;
    this.ground.update(frame,this.sun,frame.time,this.visibility);
    this.city.extent(this.film?.tier??'eco');
    this.skyline.streets.begin();
    this.city.update(frame.passenger?visual:frame,this.visibility,this.skyline.streets.mark);
    this.skyline.update(frame.passenger?visual:frame,this.film?.tier??'eco',this.sun.y,this.visibility);
    this.street.reach=furnished[this.film?.tier??'eco'];
    this.street.update(frame,this.visibility);
    this.monuments.update(frame,this.film?.tier??'eco');
    this.field.update(frame);
    this.fauna.update(frame,eco,this.visibility);
    this.visibility.finish();
    this.surface.update(r,c,this.surfaceLights,this.visibility.surface,frame.time,
      split||frame.thermal?0:surfaceLimit(this.visibility.stats.pressure,this.qualityMode==='high'));
    this.clouds.visible=u.deferred.value=c.position.y>cloudBase-220&&agl<110000;
    const film=space||split||tunnel||this.film?.tier==='eco'?undefined:this.film;
    this.cast(visual,!!film&&!frame.thermal&&direct>.01);
    this.ground.shade(this.key);
    this.blow(visual,here,eco,this.size.y*r.getPixelRatio());
    if(!split){
      const shadows=r.shadowMap.enabled,type=r.shadowMap.type,framed=!!film&&film.finish.begin(r,film.tier);
      const fade=1-T.MathUtils.smoothstep(agl,nearLight.top*.45,nearLight.top);
      try{
        if(film){r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;}
        if(tunnel&&opening){
          const planes=r.clippingPlanes;
          try{r.clippingPlanes=[opening];r.render(this.scene,c);}
          finally{r.clippingPlanes=planes;}
          tunnel.draw(r,c,true);
        }else r.render(this.scene,c);
        this.pass.end();
        // Dawn and mist thicken the air that the beams cross.
        if(framed)film!.finish.end(r,{camera:c,tier:film!.tier,time:frame.time,lens:frame.thermal,dry:true,key:this.key,film:frame.thermal?0:.7*fade*Math.min(1,direct*2.5),
          beam:frame.agl>nearLight.top?0:.13*fade*(1-.6*air.shade),mist:.35+.65*(1-T.MathUtils.smoothstep(this.sun.y,.05,.45))+Math.min(1,air.immersion),floor:frame.altitude-frame.agl});
      }finally{film?.finish.drop(r);r.shadowMap.enabled=shadows;r.shadowMap.type=type;this.surface.restore();}
      return;
    }
    // Fit the near plane to the terrain while high above it. A second depth
    // range keeps the instruments, pilot and ship precise even at 20,000 km.
    const auto=r.autoClear,reset=r.info.autoReset;
    try{
      if(space&&orbital>0){
        space.orbit.render(frame.dt,orbitHeight,frame,jd,this.helmCamera);
        r.autoClear=false;
        r.clearDepth();
        r.info.autoReset=false;
      }
      this.actors.root.visible=false;
      r.render(this.scene,c);
      r.info.autoReset=false;
      r.autoClear=false;
      r.clearDepth();
      if(space?.afterSky){
        space.afterSky(this.helmCamera);
        r.clearDepth();
      }
      c.near=.075;
      c.far=500;
      c.updateProjectionMatrix();
      this.backdrop.visible=false;
      this.actors.root.visible=true;
      r.render(this.scene,c);
    }finally{
      r.autoClear=auto;
      r.info.autoReset=reset;
      this.actors.root.visible=this.backdrop.visible=true;
    }
  }

  dispose(){
    if(this.pending.signal.aborted)return;
    this.pending.abort();
    this.surface.dispose();this.visibility.dispose();
    this.pass.dispose();
    this.tunnel?.dispose();
    this.actors.dispose();
    this.city.dispose();this.skyline.dispose();this.street.dispose();
    this.landmarks.dispose();this.pursuit.dispose();this.monuments.dispose();
    this.field.dispose();
    this.fauna.dispose();
    this.spray.dispose();
    this.key.shadow.dispose();
    this.ground.dispose();
    this.indirectStars.dispose();
    this.stars.geometry.dispose();
    this.stars.material.dispose();
    this.weather.dispose();
    this.precipitation.dispose();
    this.globe.geometry.dispose();
    this.globe.material.dispose();
    this.clouds.material.dispose();
    this.maps.dispose();
    this.scene.clear();
  }
}
