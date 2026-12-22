import * as T from 'three';
import {PilotSeat} from './PilotSeat';
import {PlanetConsole} from './PlanetOptics';
import {Deployment} from './Deployment';
import {ExoGround,palette,type ExoChart} from './ExoGround';
import {galleryCamera,ExoGalleryView} from './ExoGalleryView';
import {ExoGrass} from './ExoGrass';
import {ExoHabitat} from './ExoHabitat';
import {fieldScout} from './PlanetScout';
import {ExoCampView} from './ExoCampView';
import {ExoCombatView} from './ExoCombatView';
import {ExoRuinView} from './ExoRuinView';
import {ExoVeinView} from './ExoVeinView';
import {makeTerrain,rangeTo,travel,type ExoTerrain} from './exoTerrain';
import {drillSite,surfaceOrbit,type ExoSurface} from './exoSurface';
import {ExoAtmosphere} from './ExoAtmosphere';
import {groundWarmth,lensOf} from './exoVision';
import {groundContrast} from './exoBestiary';
import {ExoPrecipitation} from './ExoPrecipitation';
import tuning from './data/exoSky.json';
import {exoWeather} from './exoWeather';
import {exoWind} from './exoHuntSession';
import {surfaceFrame} from './exoTerrain';
import {StarView} from './StarView';
import {mul} from './starCatalog';
import {starLanding,type StarNode} from './starflight';
import {createShip,landingConfiguration,setShipFlying} from './models';
import type {World} from './World';
import type {HuntScene} from './exoHuntSession';
import {missionJD,type SpeeState} from './simulation';

/** Solid parts throw and receive shade; glows, glass and flat marks do not. */
function shadowed(mesh:T.Mesh){
  const solid=[mesh.material].flat().every(m=>!(m instanceof T.MeshBasicMaterial)&&!m.transparent&&!(m instanceof T.ShaderMaterial));
  mesh.receiveShadow=solid;mesh.castShadow=solid&&!mesh.userData.lawn;
}

function loop(count:number,color:number,opacity:number){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
  const line=new T.LineLoop(geo,new T.LineBasicMaterial({color,opacity,transparent:true,depthWrite:false}));
  line.frustumCulled=false;
  return line;
}

/** StarView owns the orbital pass. The local terrain, wildlife and ship use
 * metre-scale depth, with a floating chart origin and no cut to a loading UI. */
export class ExoView{
  private readonly scene=new T.Scene();
  private readonly air=new ExoAtmosphere();
  private readonly rain=new ExoPrecipitation();
  private readonly camera=new T.PerspectiveCamera(63,1,.08,48000);
  private readonly size=new T.Vector2();
  private readonly ground:ExoGround;
  private readonly galleries=new ExoGalleryView();
  private readonly life:ExoHabitat;
  private readonly grass:ExoGrass;
  private readonly craft:T.Group;
  private readonly seat:PilotSeat;
  private readonly instruments:PlanetConsole;
  private readonly drive=new Deployment(this.scene);
  private warmed=false;
  private readonly hunter=fieldScout().scout;
  private readonly combat=new ExoCombatView();
  private readonly ruins:ExoRuinView;
  private readonly veins=new ExoVeinView();
  private readonly camps=new ExoCampView();
  private readonly tone=new T.Color();
  private readonly jolt=new T.Vector3();
  private readonly fog=new T.FogExp2(0x87ceeb,.001);
  private readonly aim=loop(48,0x72ffeb,.88);
  private readonly shadow=new T.Mesh(new T.CircleGeometry(1,32).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x08121c,transparent:true,opacity:.48,depthWrite:false}));
  private readonly sky:StarView;
  private terrain?:ExoTerrain;
  private revision='';
  private clearance=0;
  private touchdown=0;

  constructor(private readonly world:World){
    this.craft=createShip(false,world.hull);
    this.seat=new PilotSeat(this.craft,world.hull);
    this.instruments=new PlanetConsole(world.hull);
    this.craft.add(this.instruments.root);
    const noise=world.orbit.bayMaps.noise;
    this.ground=new ExoGround(noise);
    this.life=new ExoHabitat(this.ground.flora);
    this.grass=new ExoGrass(this.ground.flora);
    this.ruins=new ExoRuinView(noise);
    this.sky=new StarView(noise);
    this.scene.fog=this.fog;
    this.combat.equip(this.hunter);
    this.scene.add(this.combat.root,this.combat.flash);
    this.scene.add(this.galleries.lamp,this.galleries.stones);
    this.scene.add(this.ground.mesh,this.ruins.root,this.veins.root,this.camps.root,this.life.root,this.grass.root,this.hunter,this.craft,this.air.key,this.air.key.target,this.air.fill,
      this.rain.mesh,this.shadow,this.aim);
  }

  private target(e:ExoSurface,b:StarNode,chart:ExoChart){
    const site=drillSite(e,b),line=this.aim.geometry.getAttribute('position');
    for(let i=0;i<line.count;i++){
      const p=chart.position(travel(site,2*Math.PI*i/line.count,.47,b.radius));
      line.setXYZ(i,p.x,p.y+.067,p.z);
    }
    line.needsUpdate=true;
    this.aim.material.color.setHex(e.alert>5?0xffae5f:0x72ffeb);
  }

  render(s:SpeeState,dt:number,hunt?:HuntScene){
    const log=s.space!,f=log.interstellar!,e=log.exo!,b=starLanding(f);
    if(!b||!this.world.fit(dt))return;
    const {renderer}=this.world,c=this.camera,size=renderer.getSize(this.size);
    this.world.firstPerson=!s.third;
    c.aspect=size.x/size.y;
    c.fov=s.third?64:72;
    c.updateProjectionMatrix();
    const foot=e.onFoot;
    if(e.phase==='landed'&&this.clearance>0&&this.clearance<=41){
      this.touchdown=Math.min(1,this.touchdown+dt/1.05);
    }else{
      this.touchdown=0;this.clearance=e.altitude;
    }
    const h=this.clearance*(1-T.MathUtils.smoothstep(this.touchdown,0,1));
    const flying=!foot&&h>.01;
    const terrainFade=1-T.MathUtils.smoothstep(h,5100,11700);
    const revision=(log.exoDigs?.reduce((n,d)=>n+d.depth,0)??0)+'|'+
      (log.exoGalleries?.map(g=>g.sections+(g.blocked?'x':'')).join(',')??'');
    if(!this.terrain||this.revision!==revision){
      this.terrain=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries);this.revision=revision;
    }
    const chart=terrainFade>0?this.ground.update(e,b,this.terrain,h):undefined;
    this.ground.mesh.visible=!!chart;
    const skin=this.ground.mesh.material;
    skin.opacity=terrainFade;
    if(skin.transparent!==(terrainFade<1)){skin.transparent=terrainFade<1;skin.needsUpdate=true;}
    const pos=chart?.position(e)??new T.Vector3();
    const at=foot&&this.terrain.passage(e,e.underground);
    if(at)pos.y+=at.floor;
    const yaw=chart?.yaw(e,e.heading)??e.heading;
    const cameraTarget=pos.clone().add(new T.Vector3(0,h,0));
    const downward=T.MathUtils.smoothstep(Math.log10(h+1),1.2,5);
    const tilt=at?(at.open?.38:.13):s.third?(foot?hunt?.2:.32:.27):foot?hunt?.06:.2:.12;
    const pitch=T.MathUtils.clamp(e.pitch-tilt-downward*1.04,-1.47,1.3);
    const arm=s.third?at?3.05:(foot?4.7:23)*Math.max(1,.95/c.aspect):0;
    const reach=arm*Math.cos(pitch);
    c.rotation.set(pitch,-yaw,0,'YXZ');
    if(!foot&&!s.third)c.position.copy(this.seat.eye).applyQuaternion(c.quaternion);
    else c.position.set(-Math.sin(yaw)*reach,(foot?(s.third?1.5:1.88):2)-arm*Math.sin(pitch),
      Math.cos(yaw)*reach);
    if(foot&&s.third){
      const shoulder=at?.64:hunt?1.55:1.13;
      c.position.x+=Math.cos(yaw)*shoulder;
      c.position.z+=Math.sin(yaw)*shoulder;
    }
    if(chart&&foot&&s.third&&this.terrain.passages.some(g=>g.distance(e)<reach+5)){
      this.world.firstPerson=!galleryCamera(c.position,e,this.terrain,yaw);
    }else if(chart&&s.third){
      const lookBehind=travel(e,e.heading+Math.PI,reach,b.radius);
      c.position.y=Math.max(c.position.y,chart.position(lookBehind).y-cameraTarget.y+.9);
    }
    const clear=renderer.autoClear,reset=renderer.info.autoReset;
    renderer.info.autoReset=false;renderer.info.reset();
    try{
      this.sky.render(renderer,c,{...f,...surfaceOrbit(e,b,f.time)});
      const session=foot?hunt?.session:undefined,vision=session?.vision??'bare',lens=lensOf(vision),masked=!!lens,{air}=this;
      const tier=this.world.tier,weather=exoWeather(b,e,f.time);
      const axes=chart?.axes??surfaceFrame(e),bearing=exoWind({system:f.systemId,body:b.id},missionJD(s));
      air.update({world:{axes,centre:chart?.centre??mul(axes.up,b.radius),radius:b.radius},sun:this.sky.sunlight,tint:palette(b)[2],
        weather,bearing,time:f.time,dt,coverage:1-T.MathUtils.smoothstep(h,9000,26000),lens,
        warmth:session?.thermal?groundWarmth(groundContrast(b.biome)):0,tier});
      air.uniforms.exoHaze.value=(lens?.haze??1)*(.62+1.1*weather.fog+2.6*weather.grit)/(1500+h*4.8);
      air.uniforms.exoMist.value=masked?0:.62*weather.fog*(1-T.MathUtils.smoothstep(h,60,500));
      air.floor.value=pos.y;
      const {soil}=this.ground,tint=palette(b),frosty=weather.falling==='snow',dusty=weather.falling==='ash'||weather.falling==='sand';
      soil.turf.value.setHex(tint[3]).lerp(this.tone.setHex(tint[1]),.24);soil.turfAmount.value=(tuning.turf as Record<string,number>)[b.biome]??.4;
      soil.wet.value=weather.wet;soil.ripples.value=weather.falling==='sand'?1:0;
      soil.loose.value=frosty?.45+.4*weather.fall:dusty?.18+.3*weather.fall:0;
      soil.looseTint.value.setHex(frosty?0xe9f3f8:weather.falling==='ash'?0x4a4443:tint[1]);
      this.fog.color.copy(air.horizon);this.fog.density=air.uniforms.exoHaze.value;

      c.position.add(cameraTarget);
      if(session)c.position.add(this.combat.shake(f.time,this.jolt));
      // The tread of a colossus is felt before it is seen.
      if(foot&&!this.world.still.matches){const q=this.life.titans.tremor**2*.16;c.position.x+=q*Math.sin(f.time*41);c.position.y+=q*Math.sin(f.time*53+1);}
      c.updateMatrixWorld();
      // Everything lit on this world shares one exposure and one film curve.
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=air.exposure;
      if(h<26000)air.sky(renderer,c,masked);
      this.craft.visible=!e.ship||rangeTo(e,e.ship,b.radius).distance<1600;
      const seated=!foot&&!s.third;
      if(this.craft.visible){
        const vehicle=e.ship??e;
        this.craft.position.copy(e.ship&&chart?chart.position(e.ship):cameraTarget);
        if(seated)this.craft.quaternion.copy(c.quaternion);
        else this.craft.rotation.set(0,-(chart?.yaw(vehicle,vehicle.heading)??yaw),0);
        const config=landingConfiguration(h),power=flying?.56:0;
        setShipFlying(this.craft,flying,foot,true,config,f.time*5);
        this.seat.update(seated,seated,c.aspect,power,0,0);
        this.instruments.update({time:f.time,heading:e.heading,pitch,agl:h,altitude:h,third:s.third,onFoot:foot},
          c.aspect,power,config.gear,0);
      }
      if(flying&&s.third)this.drive.update({time:f.time,ship:{model:this.craft,thrust:.56},dust:pos});
      else this.drive.hide();
      this.galleries.update(e,chart,pos);
      this.hunter.visible=foot&&!this.world.firstPerson;
      if(this.hunter.visible){
        this.hunter.position.copy(pos);this.hunter.rotation.y=-yaw;
      }
      this.combat.veil(this.hunter,f.time,e.motion>.05,!!session?.hunt.cloaked);
      // A real shadow replaces the soft disc wherever the tier casts one.
      const cast=air.key.castShadow&&!at&&!masked&&h<220;
      this.shadow.visible=h<48&&!cast&&(!foot||!this.world.firstPerson);
      this.shadow.position.copy(pos);this.shadow.position.y+=.074;
      this.shadow.scale.set(foot?.57:5.7,1,foot?.43:7);
      this.shadow.rotation.y=-yaw;
      this.shadow.material.opacity=.38*(1-h/48);
      this.aim.visible=foot&&!at&&!session?.sight&&!(session&&Object.keys(session.hunt.actors).length);
      if(this.aim.visible&&chart)this.target(e,b,chart);
      this.ruins.root.visible=!!chart&&!e.underground;
      const halts=[...hunt?.camp?.fires.map(n=>n.fire)??[],...hunt?.camp?.camp?[hunt.camp.camp]:[]]
        .filter(p=>rangeTo(e,p,b.radius).distance<260).map(({lat,lon})=>({lat,lon,clear:4.6}));
      this.life.clearings=[...hunt?.ruins?.sites.map(r=>r.site)??[],...halts];
      if(chart)this.ruins.update(hunt?.ruins,chart,b,f.time,vision,this.world.still.matches);
      if(chart&&!e.underground&&h<1200)this.camps.update(hunt?.camp,chart,{time:f.time,feet:pos,radius:b.radius,veiled:!!session?.hunt.cloaked,sun:air.key.color});
      else this.camps.hide();
      this.veins.root.visible=!!chart&&!e.underground&&!!hunt?.veins?.length;
      if(chart&&hunt?.veins)this.veins.update(hunt.veins,chart,vision);
      if(chart)this.life.update(e,b,chart,c,this.craft.position,f.time,log.biosphere,session&&{session,world:{system:f.systemId,body:b.id},dt,fall:weather.fall,wet:weather.wet},{system:f.systemId,body:b.id},hunt?.wild);
      else this.life.root.visible=false;
      if(session&&chart)this.combat.update(e,hunt!,c,{dt,time:f.time,first:this.world.firstPerson,yaw,feet:pos,
        hunter:this.hunter,places:this.life.places,decoy:session.hunt.decoy?chart.position(session.hunt.decoy):undefined});
      else{this.combat.root.visible=false;this.combat.flash.intensity=0;}
      // Blades, bolt and blood are hidden on arrival. Build their shaders now, not at the first shot.
      air.key.castShadow=cast;
      this.life.cast=cast;this.life.lean=tier==='eco';
      air.follow(pos.clone().add(new T.Vector3(0,Math.min(h,160),0)));
      const yawOf=chart?chart.yaw(e,bearing):bearing;
      this.ground.breeze(yawOf,weather.wind,weather.gust,f.time,dt);
      const reach=chart&&!at?tuning.quality[tier].grass:0;
      if(chart&&reach)this.grass.update({chart,at:e,biome:b.biome,bloom:tint[4],camera:c,feet:foot?pos:undefined,reach,height:h,
        craft:this.craft.visible?this.craft.position:undefined,clearings:this.life.clearings});
      else this.grass.root.visible=false;
      this.tone.copy(air.fill.color).lerp(air.key.color,.35);
      this.rain.update(weather,yawOf,pos.y,this.tone,f.time,dt,!masked&&!(at&&at.underground)&&h<700,tier==='eco');
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
      air.adopt(this.scene,shadowed);
      if(!this.warmed){this.warmed=true;renderer.compile(this.scene,c);}
      renderer.clearDepth();
      renderer.render(this.scene,c);
      if(!at)air.veil(renderer,c);
    }finally{
      renderer.toneMapping=T.NoToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=false;
      renderer.autoClear=clear;
      renderer.info.autoReset=reset;
    }
  }

  dispose(){
    this.air.dispose();this.ruins.dispose();this.veins.dispose();this.camps.dispose();this.combat.dispose();this.instruments.dispose();this.drive.dispose();this.life.dispose();this.sky.dispose();
    for(const root of [this.scene]){
      root.traverse(o=>{
        if(o instanceof T.Mesh||o instanceof T.Line){
          o.geometry.dispose();
          if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());
          else o.material.dispose();
          if(o instanceof T.InstancedMesh)o.dispose();
        }
      });
      root.clear();
    }
  }
}
