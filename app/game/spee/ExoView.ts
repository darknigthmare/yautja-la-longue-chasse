import {skyHue} from './regionalClimate';
import {VisorView} from './VisorView';
import {digVersion,soilImpact} from './digSites';
import {SoilImpactView} from './SoilImpactView';
import {ExoEventView} from './ExoEventView';
import {ExoWrathView} from './ExoWrathView';
import {Slim} from './Slim';
import {SurfacePrograms} from './SurfacePrograms';
import {ExoMissionView,kneel} from './ExoMissionView';
import type {TitanView} from './ExoTitanView';
import {climbPose,layAgainst} from './ExoClimb';
import * as T from 'three';
import {VisibilityPass} from './VisibilityPass';
import {contactDisc} from './contactShade.ts';
import {PilotSeat} from './PilotSeat';
import {PlanetConsole} from './PlanetOptics';
import {Spray} from './Spray';
import {Deployment} from './Deployment';
import {StreetCamera} from './StreetCamera';
import {LandingCamera} from './LandingCamera';
import {RaceView} from './RaceView';
import {trailWeather} from './trailGround';
import {prize,disposePrize} from './TrailPrizes';
import {display,ferryPose,saluting} from './trailExtract';
import {FieldView} from './FieldView';
import {ExoGround,palette,type ExoChart} from './ExoGround';
import {gravityOf} from './exoLeap';
import type {ExoHuntSession} from './exoHuntSession';
import {stepBack} from './roofView';
import {galleryCamera,ExoGalleryView} from './ExoGalleryView';
import {ExoGrass} from './ExoGrass';
import {ExoHabitat} from './ExoHabitat';
import {fieldScout} from './PlanetScout';
import {become,blow,masks,unmask} from './yautjaHunter';
import huntTuning from './data/exoHuntTuning.json';
import {Medicomp} from './yautjaMedicomp';
import {careSlot,type BodySlot} from './exoBody';
import {Presence,type PresenceInput} from './yautjaPresence';
import {ExoCampView} from './ExoCampView';
import {RitesGround,wearTrophies} from './ExoRitesView';
import {siteOf} from './ExoRiteHands';
import {ExoCombatView} from './ExoCombatView';
import {ExoGadgetView} from './ExoGadgetView';
import {gadgetMarks} from './exoGadgets';
import {ExoTechView} from './ExoTechView';
import {ArenaView} from './ArenaView';
import {ExoWarView,warClearings} from './ExoWarView';
import {HomeView} from './HomeView';
import {ExoBannedView} from './ExoBannedView';
import {ExoPartyView} from './ExoPartyView';
import {ReserveRig} from './ReserveRig';
import {dropPose} from './ExoLeapView';
import {ExoPreyView,lying} from './ExoPreyView';
import {ExoRuinView} from './ExoRuinView';
import {ExoVeinView} from './ExoVeinView';
import {CityView} from './ExoCityView';
import {makeTerrain,rangeTo,travel,type ExoTerrain} from './exoTerrain';
import {drillSite,surfaceOrbit,type ExoSurface,wallAt} from './exoSurface';
import {ExoAtmosphere} from './ExoAtmosphere';
import {groundWarmth,lensOf} from './exoVision';
import {groundContrast} from './exoBestiary';
import {ExoPrecipitation,type Grain} from './ExoPrecipitation';
import {ExoStormVeil} from './ExoStormVeil';
import {climateOf} from './exoClimate';
import tuning from './data/exoSky.json';
import {exoWeather} from './exoWeather';
import {exoWind} from './exoHuntSession';
import {surfaceFrame} from './exoTerrain';
import {identityOf} from './exoIdentity';
import {StarView} from './StarView';
import {EntryFire} from './SkyShells';
import {entryHeat,seenFromAbove} from './airLayers';
import {daylight} from './exoSky';
import {mul} from './starCatalog';
import {starLanding,type StarNode} from './starflight';
import {createShip,landingConfiguration,setShipFlying} from './models';
import type {World} from './World';
import {CanopyTrail} from './ExoCanopyView';
import {LeapView,kicked,passagePose,claimPose,lowPose} from './ExoLeapView';
import {ConvoyView} from './ConvoyView';
import {SpeederView} from './SpeederView';
import {leanOnBars,releaseBars,gripsOnly} from './HunterSpeederModel';
import {offer,sit,stand} from './ExoMountView';
import type {HuntScene} from './exoHuntSession';
import {missionJD,type SpeeState} from './simulation';
import {deckJets,Turbine,type Stick} from './Propulsion';

/** Solid parts throw and receive shade; glows, glass and flat marks do not. */
function shadowed(mesh:T.Mesh){
  const solid=[mesh.material].flat().every(m=>!(m instanceof T.MeshBasicMaterial)&&!m.transparent&&!(m instanceof T.ShaderMaterial));
  mesh.receiveShadow=solid;mesh.castShadow=solid&&!mesh.userData.lawn&&mesh.name!=='lock-bands'&&mesh.name!=='claw';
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
  private readonly visor=new VisorView(this.scene);
  private readonly air=new ExoAtmosphere();
  private readonly rain=new ExoPrecipitation();
  private readonly grains=new ExoPrecipitation();
  private readonly veil=new ExoStormVeil();
  private readonly camera=new T.PerspectiveCamera(63,1,.08,48000);
  private readonly size=new T.Vector2();
  private readonly froth=new T.Color(0xe6f1f6);
  private readonly ground:ExoGround;
  private readonly galleries=new ExoGalleryView();
  private readonly life:ExoHabitat;
  private readonly sight:VisibilityPass;
  private readonly grass:ExoGrass;
  private readonly craft:T.Group;
  private readonly seat:PilotSeat;
  private readonly instruments:PlanetConsole;
  private readonly drive=new Deployment(this.scene);
  private readonly spray=new Spray(1200);
  private readonly programs=new SurfacePrograms();
  private readonly hunter:T.Group;
  private taking?:{run:string;model:T.Group};
  private readonly combat=new ExoCombatView();
  mechanics(){return this.combat.noises.splice(0);}
  private readonly rites=new RitesGround();
  /** How far the view has gone round the hunter at work, and back from what hangs. */
  private aside=0;private lofty=0;private round=0;private readonly bench=new T.Vector3();
  private readonly gadgets=new ExoGadgetView();
  private readonly tech=new ExoTechView();
  private readonly banned=new ExoBannedView();
  private readonly party=new ExoPartyView();
  private readonly street=new StreetCamera();
  private readonly mooring=new LandingCamera();
  private readonly race=new RaceView();
  private readonly convoy=new ConvoyView();
  private readonly fields=new FieldView();
  private readonly speeder=new SpeederView();
  private bars=false;
  private readonly sprayAt=new T.Vector3();
  private readonly sprayPush=new T.Vector3();
  private readonly arena=new ArenaView();
  private readonly clash=new ExoWarView();
  private readonly city=new HomeView();
  private readonly prey=new ExoPreyView();
  private rig?:ReserveRig;
  /** How far the mask of the hunter is lowered for a duel. */
  private oath=0;
  /** The gait, the postures and the bare face of the hunter; the view that comes to look at them. */
  private presence?:Presence;
  private medic?:Medicomp;
  private wounded:BodySlot='leftLeg';
  private readonly stood=new T.Vector3();
  private pace=0;
  private facing=0;
  private knee=0;
  private readonly leap=new LeapView();
  private readonly trail=new CanopyTrail();
  private readonly ruins:ExoRuinView;
  private readonly veins=new ExoVeinView();
  private readonly camps=new ExoCampView();
  private readonly missions=new ExoMissionView();
  private readonly events=new ExoEventView();
  private readonly wrath=new ExoWrathView();
  private readonly slim=new Slim();
  /** How far the hunter bows over one of their own. */
  private bow=0;
  private readonly cities=new CityView();
  private readonly tone=new T.Color();
  private readonly jolt=new T.Vector3();
  private readonly fog=new T.FogExp2(0x87ceeb,.001);
  private readonly aim=loop(48,0x72ffeb,.88);
  private readonly shadow=new T.Mesh(contactDisc(),
    new T.MeshBasicMaterial({color:0x08121c,vertexColors:true,transparent:true,opacity:.48,depthWrite:false}));
  private readonly sky:StarView;
  private readonly fire=new EntryFire();
  private readonly way=new T.Vector3();
  private flown?:{key:string;h:number};
  private terrain?:ExoTerrain;
  private revision='';
  private edited=0;
  private soilHit=new SoilImpactView();
  private clearance=0;
  private touchdown=0;

  private readonly rotor=new Turbine();
  private previousHeight?:number;

  constructor(private readonly world:World){
    this.hunter=fieldScout(world.hunterId).scout;
    this.craft=createShip(false,world.hull);
    this.seat=new PilotSeat(this.craft,world.hull);
    this.instruments=new PlanetConsole(world.hull);
    this.craft.add(this.instruments.root);
    const noise=world.orbit.bayMaps.noise;
    this.ground=new ExoGround(noise);
    this.life=new ExoHabitat(this.ground.flora);
    this.sight=new VisibilityPass(world.renderer);
    this.grass=new ExoGrass(this.ground.flora);
    this.ruins=new ExoRuinView(noise);
    this.life.cities=this.cities;
    this.sky=new StarView(noise);
    this.scene.fog=this.fog;
    this.combat.equip(this.hunter);
    this.scene.add(this.fields.root,this.convoy.root,this.speeder.root,this.race.root,this.combat.root,this.combat.flash,this.gadgets.root,this.tech.root,this.banned.root,this.party.root,this.arena.root,this.clash.root,this.city.root,this.prey.root);
    this.scene.add(this.spray.root,this.soilHit.root);
    this.scene.add(this.galleries.lamp,this.galleries.stones);
    this.scene.add(this.ground.mesh,this.ruins.root,this.veins.root,this.camps.root,this.missions.root,this.events.root,this.wrath.root,this.cities.root,this.life.root,this.grass.root,this.hunter,this.craft,this.air.key,this.air.key.target,this.air.fill,
      this.rain.mesh,this.grains.mesh,this.veil.mesh,this.shadow,this.aim,this.leap.mark,this.trail.mesh);
  }

  private side=1;
  private over=1;
  private cling=0;
  private holds=0;
  private readonly wall=new T.Vector3(0,0,-1);
  /** Hands on the rock: the body lies along the face, and the holds follow the climb. */
  private onWall(e:ExoSurface,chart:ExoChart,wall:ReturnType<typeof wallAt>|undefined,dt:number){
    const held=!!wall?.steep;
    this.cling+=((held?1:0)-this.cling)*(1-Math.exp(-dt*9));
    if(this.cling<.02)return;
    this.holds+=e.motion*dt*3.4;
    if(held){const a=chart.yaw(e,wall!.bearing);this.wall.set(Math.sin(a),wall!.slope,-Math.cos(a)).normalize();}
    const flat=new T.Vector3(this.wall.x,0,this.wall.z).normalize(),up=new T.Vector3(0,1,0).lerp(this.wall,this.cling).normalize();
    const upright=this.hunter.quaternion.clone();
    // Out of the rock by half a chest, whatever the steepness of the face.
    this.hunter.position.addScaledVector(flat,-.34*this.cling*this.wall.y);
    layAgainst(this.hunter,flat,up);
    this.hunter.quaternion.slerpQuaternions(upright,this.hunter.quaternion.clone(),this.cling);
    climbPose(this.hunter,this.holds,this.cling);
  }

  private mounted=false;
  private seated=false;
  private saddleFrame?:ExoChart;
  private hand=0;
  private readonly hop=new T.Vector3();
  private readonly last=new T.Vector3();
  private readonly slide=new T.Vector3();
  /** The jump to the hide, and the leap off it, are glides and never cuts. */
  private carried(to:T.Vector3,dt:number){
    if(!this.mounted)this.slide.copy(this.hunter.position).sub(to).clampLength(0,6);
    this.slide.multiplyScalar(Math.exp(-dt*8));
    return this.last.copy(to).add(this.slide).clone();
  }
  /** Hands in the hide of a colossus: the chest follows it, whatever it does. */
  private onHide({seat,out,up}:NonNullable<ReturnType<TitanView['hang']>>){
    if(!out||!up){climbPose(this.hunter,0,.45);return;}
    this.hunter.position.addScaledVector(out,.36).addScaledVector(up,-1.05);
    layAgainst(this.hunter,out.clone().negate(),up);
    climbPose(this.hunter,seat.travelled*3.4,1,(seat.brace?.8:0)+(seat.shaken?.35:0));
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

  private workAt({rites,hunt}:ExoHuntSession,chart:ExoChart){
    const g=rites?.gesture(),t=g&&hunt.save.takes.find(v=>v.id===g.body);if(!t)return;
    const at=chart.position(g.hold??rites!.placeOf(t)),{laid}=this.life;
    // Each gesture has its place along the body.
    if(laid.id===t.id&&!g.hold)at.addScaledVector(laid.head,siteOf(g.rite));
    return at;
  }
  /** In orbit only the next approach gets spare frames. Do not warm
   * the entire city, arena and bestiary on every landing. */
  warm(dt:number){
    const {renderer}=this.world,{toneMapping,shadowMap}=renderer,{enabled,type}=shadowMap;
    try{
      renderer.toneMapping=T.ACESFilmicToneMapping;shadowMap.enabled=true;shadowMap.type=T.PCFShadowMap;
      this.programs.step(renderer,this.camera,this.scene,false,dt,()=>[
        this.ground.mesh,this.rain.mesh,this.grains.mesh,this.grass.root,this.combat.root,this.hunter,this.craft,
      ],batch=>this.air.adopt(batch,shadowed));
    }finally{renderer.toneMapping=toneMapping;shadowMap.enabled=enabled;shadowMap.type=type;}
  }

  /** Metres per second under the feet, as drawn. A ground laid again under the hunter is no step. */
  /** The wounds on the hide, and the case that closes them. */
  private tend(session:ExoHuntSession,dt:number,time:number,surface:(x:number,z:number)=>number,free:boolean){
    if(!this.medic)this.hunter.parent!.add((this.medic=new Medicomp(this.hunter)).root);
    const {hunt,body}=session,shown=this.hunter.visible&&free,k=hunt.healUntil&&shown?1-(hunt.healUntil-session.now)/huntTuning.hunter.healTicks:0;
    // The limb is chosen when the knee goes down: the clamps close it before the hands are done.
    if(!hunt.healUntil||k<.05)this.wounded=careSlot(body.register);
    this.medic.root.visible=shown;this.medic.settle(body.register);
    this.medic.update({k:Math.max(0,k),slot:this.wounded,kit:session.kitOfCare,time,dt,surface,body:body.register,still:this.world.still.matches});
  }
  /** How far under a roof of the country the hunter stands. */
  private indoors(e:{lat:number;lon:number},radius:number,h:number){
    const q=this.terrain?.fields?.locate(e);
    if(q&&q.site.under(q.x,q.z)&&h<q.site.roof!.bottom)return 1;
    const k=this.terrain?.country;if(!k||h>12)return 0;
    const p=mul(surfaceFrame(e).up,radius),l=k.local(p.x,p.y,p.z);return l.far<k.reach?k.roof(l.x,l.z):0;
  }
  private gait(feet:T.Vector3,dt:number){
    const way=Math.hypot(feet.x-this.stood.x,feet.z-this.stood.z);this.stood.copy(feet);
    if(dt>0&&way<1.6)this.pace=T.MathUtils.damp(this.pace,Math.min(11,way/dt),12,dt);
    return this.pace;
  }
  render(s:SpeeState,dt:number,hunt?:HuntScene,controls?:Stick){
    const log=s.space!,f=log.interstellar!,e0=log.exo!,b=starLanding(f);
    const reserve=hunt?.reserve,airdrop=reserve?.fall;
    // The pre-release relay streams its own patch of terrain, never a distant,
    // coarse tile at the edge of the pilot's patch. The pilot log stays put.
    const e=airdrop?.freight?{...e0,...reserve!.country.point(airdrop.focus.x,airdrop.focus.z)}:e0;
    if(!b||!this.world.fit(dt))return;
    const {renderer}=this.world,c=this.camera,size=renderer.getSize(this.size);
    // On a colossus the view always steps back.
    const taking=e.onFoot&&hunt?.trail&&(hunt.trail.t.ritual||saluting(hunt.trail.t))?hunt.trail.t:undefined;
    const mount=e.onFoot?hunt?.wild?.titans?.seat:undefined,shows=e.onFoot&&hunt?.session.presence,posing=!!shows&&!!shows.posture&&shows.posture.id!=='perch',masking=!!shows&&shows.mask>0&&shows.mask<1,caring=e.onFoot&&!!hunt?.session.hunt.healUntil,third=!!airdrop||!!taking||s.third||!!mount||posing||masking||caring;
    this.world.firstPerson=!third;
    c.aspect=size.x/size.y;
    c.fov=third?64:72;
    c.updateProjectionMatrix();
    const foot=e.onFoot;
    if(e.phase==='landed'&&this.clearance>0&&this.clearance<=41){
      this.touchdown=Math.min(1,this.touchdown+dt/1.05);
    }else{
      this.touchdown=0;this.clearance=e.altitude;
    }
    const h=this.clearance*(1-T.MathUtils.smoothstep(this.touchdown,0,1));
    const transit=hunt?.trail&&ferryPose(hunt.trail.p,hunt.trail.t,e);
    const flying=transit?transit.y>.01:!foot&&h>.01;
    const climb=this.previousHeight!==undefined&&dt>0?(h-this.previousHeight)/dt:0;
    this.previousHeight=h;
    const terrainFade=1-T.MathUtils.smoothstep(h,5100,11700);
    const edited=digVersion(log.exoDigs),impact=soilImpact(e);
    const revision=f.systemId+'/'+b.id+'|'+
      (log.exoGalleries?.map(g=>g.sections+(g.link===undefined?'':'~'+g.link+'~'+(g.wings?.join('.')??'')+'~'+(g.slide??0))+(g.blocked?'x':'')+(g.volume?':'+g.volume.strokes.length+(g.volume.fall===undefined?'':'!'):'')).join(',')??'');
    const patch=this.revision===revision&&this.edited!==edited&&impact?.from===this.edited&&impact.to===edited?impact.marks:undefined;
    if(!this.terrain||this.revision!==revision||this.edited!==edited){
      this.terrain=makeTerrain(b,log.exoDigs,f.systemId,log.exoGalleries);this.revision=revision;this.edited=edited;
    }
    const chart=terrainFade>0?this.ground.update(e,b,this.terrain,h,patch):undefined;
    this.ground.mesh.visible=!!chart;
    this.fields.update(e,chart,h,hunt?.field,f.time,dt,this.world.still.matches,hunt?.trail,hunt?.session.vision,this.ground.flora);
    for(const skin of [this.ground.mesh.material,this.ground.far.material]){
      skin.opacity=terrainFade;
      if(skin.transparent!==(terrainFade<1)){skin.transparent=terrainFade<1;skin.needsUpdate=true;}
    }
    const pos=chart?.position(e)??new T.Vector3();
    const at=foot&&this.terrain.passage(e,e.underground);
    if(at)pos.y+=at.floor;
    // On a wall or a roof of a city, the feet leave the ground.
    else if(foot&&chart)pos.y+=this.terrain.footing(e)-this.terrain.sample(e);
    // The view does not enter what stands: works of a reserve, of the arena or of the native city.
    const {country}=this.terrain,built=(x:number,z:number)=>{
      if(!country||!chart)return 0;
      const {east,up,north}=chart.axes,q=country.local(up.x*b.radius+east.x*x-north.x*z,up.y*b.radius+east.y*x-north.y*z,up.z*b.radius+east.z*x-north.z*z);
      return q.far<country.edge?country.top(q.x,q.z):0;
    };
    const surface=(x:number,z:number)=>chart!.surface(x,z)+this.cities.roof(x,z),solid=(x:number,z:number)=>surface(x,z)+built(x,z);
    const yaw=chart?.yaw(e,e.heading)??e.heading;
    const hang=mount&&chart?this.life.titans.hang(hunt?.wild?.titans,e,{chart,radius:b.radius,time:f.time}):undefined;
    if(!hang)this.life.titans.hang(undefined,e,{chart:chart!,radius:b.radius,time:f.time});
    const jump=foot?hunt?.leap:undefined,flown=jump?.phase==='air';
    if(!this.rig&&reserve?.hunt.order.transport)this.rig=new ReserveRig(this.scene);
    const drop=this.rig?.update(e.underground?null:reserve,chart,yaw,e.heading,f.time,this.world.still.matches);
    const rise=flown?jump.high:e.perch?.lift??0;
    const ground=drop??(rise?pos.clone().setY(pos.y+rise):pos);
    const marsh=this.speeder.update(e.underground?null:hunt?.home,chart,ground,dt,this.world.still.matches);
    const truck=this.convoy.update(e.underground?null:hunt?.home,chart,ground,yaw,dt,this.world.still.matches,h);
    const bike=truck??marsh,driver=bike?.pose;
    if(driver&&!third){
      // At rest both wrists should fit under the horizon. Widen only the
      // pilot's lens in portrait. Keep the driver's eye on the neck.
      c.fov=83+17*(1-T.MathUtils.smoothstep(c.aspect,.56,1.15));
      c.updateProjectionMatrix();
    }
    if(this.bars&&!bike)releaseBars(this.hunter);
    this.bars=!!bike;
    const seat=chart?this.life.mounts.update(foot?hunt?.mounts:undefined,{chart,surface,feet:ground,time:f.time,dt,veiled:!!hunt?.session.hunt.cloaked,thermal:!!hunt?.session.thermal,airborne:!!flown,inside:!third}):undefined;
    if(chart)this.race.update(foot?hunt?.racetrack:undefined,chart,this.world.still.matches?0:f.time);
    else this.race.dispose();
    if(chart)this.life.hounds.update(foot?hunt?.hounds:undefined,{chart,surface,time:f.time,dt,thermal:!!hunt?.session.thermal});
    // The view follows the height of the saddle, never its shaking.
    const feet=bike?bike.body.position.clone().add(new T.Vector3(0,third?driver?driver.hip.y-.66:.058:driver?driver.eye.y-1.88:-.532,0)):hang?this.carried(hang.p,dt):seat?ground.clone().setY(ground.y+seat.high-.9):ground;
    const sunk=this.leap.update(jump,foot?hunt?.leapt:undefined,dt,this.world.still.matches);
    if(foot&&chart)for(const c of hunt?.leapt??[])this.life.fx.thump(c.type==='land'?pos:feet,kicked(c));
    this.mounted=!!hang;
    const clearance=foot&&!hang&&!seat&&!bike&&!flown&&!airdrop&&!at?this.fields.clearance(e,rise):Infinity;
    const cameraTarget=feet.clone().add(new T.Vector3(0,h-sunk*(third?.45:1),0));
    const load=third&&truck?.load;
    // The aft buffers are about 32 m behind the driver. Centre the
    // manoeuvre view between those buffers and the nose of the tractor.
    if(load)cameraTarget.lerp(load,.668);
    const downward=T.MathUtils.smoothstep(Math.log10(h+1),1.2,5);
    const chute=airdrop?.focus.transport==='parachute';
    const released=airdrop?1-T.MathUtils.smoothstep(airdrop.focus.landed,0,airdrop.freight?.58:1.2):0;
    const tilt=airdrop?.2+released*(chute?.15:.225):bike?third?.172:driver?.275:.197:at?(at.open?.38:.13):third?(hang?hang.seat.limb?.12:.42:foot?hunt?.2:.32:.27):foot?hunt?.06:.2:.12;
    const lean=load?T.MathUtils.clamp(e.pitch-.858,-1.42,-.697):T.MathUtils.clamp(e.pitch-tilt-downward*1.04,-1.47,1.3);
    const span=load?42.6*Math.max(1,.95/c.aspect):airdrop?(4.7+released*(chute?7.45:5.1))*Math.max(1,.89/c.aspect):third?at?3.05:(bike?(driver?.follow??7.34):hang?6.8:seat?6.3:foot?4.7:23)*Math.max(1,.95/c.aspect):0;
    // At work on a body the view goes round to see the hands; it steps back for what goes up.
    const work=foot&&third?hunt?.session.rites?.gesture():undefined;
    // A posture and a face are seen from the front.
    this.facing+=(Number((posing||masking||caring||!!taking)&&!at&&!hang&&!seat)-this.facing)*(this.world.still.matches?1:1-Math.exp(-dt*(posing||masking||caring?4.6:3.2)));
    // On one knee, the wound and the open case hold the middle of the view.
    this.knee+=(Number((caring||!!taking?.ritual)&&this.facing>.02)-this.knee)*(this.world.still.matches?1:1-Math.exp(-dt*3.6));
    this.aside+=(Number(!!work)-this.aside)*(1-Math.exp(-dt*3.4));this.lofty+=(Number(work?.rite==='hang')-this.lofty)*(1-Math.exp(-dt*2.6));
    // Low and close, across the body, facing the hands; from the side for a body that goes up.
    const spot=work&&chart?this.workAt(hunt!.session,chart):undefined,near=this.aside*(1-this.lofty);
    if(spot){
      const dx=spot.x-pos.x,dz=spot.z-pos.z,toward=Math.atan2(dx,-dz),goal=toward+(work!.rite==='hang'?-1.15:-2.15)-yaw;
      this.round=Math.atan2(Math.sin(goal),Math.cos(goal));this.bench.set(dx,0,dz).clampLength(0,2.4);
    }
    const arc=third&&!this.world.still.matches?this.rig?.turn??0:0;
    const look=yaw-arc+this.round*T.MathUtils.smoothstep(this.aside,0,1)*(foot&&third?1:0)+(foot&&third?2.72*T.MathUtils.smoothstep(this.facing,0,1):0),pitch=(lean-(.1+lean+.2)*near+.24*this.lofty)*(1-this.facing)-(.03+.15*this.knee)*this.facing,arm=span*(1-.36*near+.75*this.lofty)*(1-(masking?.6:.34)*this.facing-.05*this.knee),reach=arm*Math.cos(pitch);
    c.rotation.set(pitch,-look,0,'YXZ');
    if(!foot&&!third)c.position.copy(this.seat.eye).applyQuaternion(c.quaternion);
    else c.position.set(-Math.sin(look)*reach,(foot?(third?1.5-.84*this.knee:1.88):2)-arm*Math.sin(pitch),
      Math.cos(look)*reach);
    if(!third&&Number.isFinite(clearance))c.position.y=Math.min(c.position.y,Math.max(.26,clearance-.25));
    if(bike&&!third)c.position.add(new T.Vector3(0,0,driver?.eye.z??-.174).applyQuaternion(bike.body.quaternion));
    if(foot&&third){
      // Along a wall the view passes to the open shoulder.
      const wide=arc?1.55*(1-T.MathUtils.smoothstep(arc,0,1)):airdrop?1.55*(1-released):bike?0:at?.64:hunt?1.55:1.13;
      if(!at&&chart){
        const room=(side:number)=>{const x=c.position.x+Math.cos(look)*wide*side,z=c.position.z+Math.sin(look)*wide*side;return c.position.y-(solid(pos.x+x*.6,pos.z+z*.6)-cameraTarget.y);};
        const here=room(this.side);if(here<.7&&room(-this.side)>here+.9)this.side*=-1;
      }else this.side=1;
      this.over+=(this.side-this.over)*(1-Math.exp(-dt*7));
      const shoulder=wide*this.over*(1-this.aside)*(1-.82*this.facing);
      c.position.addScaledVector(this.bench,.5*this.aside);c.position.y-=.62*near;
      c.position.x+=Math.cos(look)*shoulder;
      c.position.z+=Math.sin(look)*shoulder;
    }
    if(chart&&foot&&third&&!load)this.convoy.clearCamera(cameraTarget,c.position);
    if(chart&&foot&&third&&this.terrain.passages.some(g=>g.distance(e)<reach+5)){
      this.world.firstPerson=!galleryCamera(c.position,e,this.terrain,look);
    }else if(chart&&foot&&third&&country&&this.indoors(e,b.radius,h)>0){
      // Under a roof there is no way over: the view steps back as far as the walls and the ceiling let it.
      const overhead=(x:number,z:number)=>{const {east,up,north}=chart.axes,q=country.local(up.x*b.radius+east.x*x-north.x*z,up.y*b.radius+east.y*x-north.y*z,up.z*b.radius+east.z*x-north.z*z);return country.ceiling(q.x,q.z);};
      const head=new T.Vector3(0,2.05,0),full=c.position.clone();
      full.y=Math.min(full.y,overhead(pos.x,pos.z)-.6);
      c.position.lerpVectors(head,full,stepBack(head,full,(x,y,z)=>{const u=pos.x+x,v=pos.z+z,up=y+cameraTarget.y;return up-solid(u,v)<.15||up-surface(u,v)>overhead(u,v)-.3;}));
      this.world.firstPerson=c.position.distanceTo(head)<.75;
    }else if(chart&&third){
      // A wall behind the hunter brings the camera closer instead of lifting it over the edge.
      const full=c.position.clone(),near=new T.Vector3(full.x*.4,Math.max(1.9,full.y*.75),full.z*.4);
      const room=(k:number)=>c.position.lerpVectors(near,full,k).y-(solid(pos.x+c.position.x,pos.z+c.position.z)-cameraTarget.y);
      let k=1;
      if(foot)while(k>0&&room(k)<.55)k=Math.max(0,k-.125);
      // Higher than his head, its edge would hide him: the view then slips against his shoulder.
      if(foot&&room(k)<-.6){full.copy(near);near.set(full.x*.1,2.5,full.z*.1);k=1;while(k>0&&room(k)<.25)k=Math.max(0,k-.125);}
      const short=Math.min(.55-room(k),foot?2.4:1e4);
      // Lifted over an edge, the view bends down: the hunter never leaves it.
      if(short>0){c.position.y+=short;c.rotation.x-=Math.min(.75,Math.atan2(short,Math.max(1.2,Math.hypot(c.position.x,c.position.z)))*.85);}
    }
    if(airdrop&&chute&&third)c.position.y+=1.46*released;
    const boots=hunt?.home?.boots;
    if(foot&&chart&&boots&&country&&third&&!e.underground&&!airdrop&&!bike&&!seat&&!hang&&!at&&!this.world.firstPerson){
      this.world.firstPerson=this.street.clip(boots,c.position,chart.yaw(country.point(0,0),0),h,dt,this.world.still.matches);
    }else this.street.release();
    if(chart&&foot&&third&&e.ship&&!transit&&!airdrop&&!at&&!this.world.firstPerson){
      this.world.firstPerson=this.mooring.clip(c.position,cameraTarget,chart.position(e.ship),
        chart.yaw(e.ship,e.ship.heading),this.craft,dt,this.world.still.matches);
    }else this.mooring.release();
    if(foot&&third&&this.rig&&!this.world.firstPerson){
      this.world.firstPerson=this.rig.clearEye(c.position,cameraTarget,dt,this.world.still.matches);
    }
    if(chart&&foot&&third&&!this.world.firstPerson)this.world.firstPerson=this.fields.clip(cameraTarget,c.position,clearance);
    const clear=renderer.autoClear,reset=renderer.info.autoReset;
    renderer.info.autoReset=false;renderer.info.reset();
    const framed=this.world.finish.begin(renderer,this.world.tier);
    try{
      this.sky.render(renderer,c,{...f,...surfaceOrbit(e,b,f.time)});
      const session=foot?hunt?.session:undefined,vision=session?.vision??'bare',lens=lensOf(vision),masked=!!lens,{air}=this;
      const tier=this.world.tier,outside=exoWeather(b,e,f.time),indoors=this.indoors(e,b.radius,h),weather=indoors?{...outside,fall:outside.fall*(1-indoors),fury:outside.fury*(1-indoors),grit:outside.grit*(1-indoors),fog:outside.fog*(1-.6*indoors),flash:outside.flash*(1-indoors)}:outside;
      const own=identityOf(b),at3=mul(surfaceFrame(e).up,b.radius),land=palette(b,this.terrain.province(at3.x,at3.y,at3.z));
      const axes=chart?.axes??surfaceFrame(e),bearing=exoWind({system:f.systemId,body:b.id},missionJD(s));
      air.update({discs:this.sky.discs,suns:this.sky.others,world:{axes,centre:chart?.centre??mul(axes.up,b.radius),radius:b.radius},sun:this.sky.sunlight,tint:skyHue(weather,land[2],h),
        vapour:(weather.slopeBlend??0)*(1-T.MathUtils.smoothstep(h,24,630)),
        weather,bearing,time:f.time,dt,coverage:1-seenFromAbove(h),lens,
        warmth:session?.thermal?groundWarmth(groundContrast(b.biome)):0,tier});
      // Under a roof the sky no longer lights anything: what is left comes from the lamps.
      if(indoors&&!masked){air.key.intensity*=1-.94*indoors;air.fill.intensity*=1-.8*indoors;}
      air.uniforms.exoHaze.value=(lens?.haze??1)*(.62+(1.1+9*(weather.slopeBlend??0))*weather.fog+2.6*weather.grit+(e.underground?0:19*weather.fury))/(3100+h*4.8);
      air.uniforms.exoMist.value=masked?0:.62*weather.fog*(1-T.MathUtils.smoothstep(h,60,500));
      air.floor.value=pos.y;
      const {soil}=this.ground,tint=land,frosty=weather.falling==='snow',dusty=weather.falling==='ash'||weather.falling==='sand';
      this.soilHit.update(chart,e,foot&&!e.underground?impact:undefined,f.time,gravityOf(b),tint[0],this.world.still.matches,tier==='eco');
      soil.turf.value.setHex(tint[3]).lerp(this.tone.setHex(tint[1]),.24);soil.turfAmount.value=own.turf??(tuning.turf as Record<string,number>)[b.biome]??.4;
      if(own.stream){soil.streamDeep.value.set(own.stream.hues[0]);soil.streamLit.value.set(own.stream.hues[1]);soil.streamGlow.value=masked?0:own.stream.glow;}
      soil.wet.value=weather.wet;soil.ripples.value=weather.falling==='sand'?1:0;
      soil.loose.value=frosty?.45*(weather.snow??1)+.4*weather.fall:dusty?.18+.3*weather.fall:0;
      soil.looseTint.value.setHex(frosty?0xe9f3f8:weather.falling==='ash'?0x4a4443:tint[1]);
      const spores=hunt?.trail?trailWeather(hunt.trail.t)?.veil??0:0;
      if(spores>0)air.uniforms.exoHaze.value+=spores*(vision==='heat'?.028:.079);
      this.fog.color.copy(air.horizon);
      if(spores>0)this.fog.color.lerp(new T.Color(0x865477),spores);
      this.fog.density=air.uniforms.exoHaze.value;

      c.position.add(cameraTarget);
      if(session)c.position.add(this.combat.shake(f.time,this.jolt));
      // The tread of a colossus is felt before it is seen.
      if(foot&&!this.world.still.matches){const q=Math.max(this.life.titans.tremor,this.events.tremor,this.wrath.tremor)**2*.16;c.position.x+=q*Math.sin(f.time*41);c.position.y+=q*Math.sin(f.time*53+1);}
      // Crossing the high air fast sets it alight and shakes the hull.
      const rise=dt>0&&this.flown?.key===b.id?(h-this.flown.h)/dt:0,heat=foot?0:entryHeat(b,h,rise);
      this.flown={key:b.id,h};
      if(heat>.01&&!this.world.still.matches){const q=heat*heat*.16;c.position.x+=q*Math.sin(f.time*71);c.position.y+=q*Math.sin(f.time*89+1);}
      c.updateMatrixWorld();
      const wetEye=this.fields.submersion(c.position,daylight(this.sky.sunlight.y));
      if(wetEye){
        const k=T.MathUtils.smoothstep(wetEye,0,.52);
        air.horizon.lerp(this.tone.setHex(0x0d5362),k);
        this.fog.color.copy(air.horizon);
        air.uniforms.exoHaze.value+=k*(.052+.008*wetEye);
        this.fog.density=air.uniforms.exoHaze.value;
        air.key.intensity*=1-k*.63;
      }
      // Everything lit on this world shares one exposure and one film curve.
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=air.exposure*(1+this.wrath.flash);
      if(h<26000)air.sky(renderer,c,masked);
      // By night the high air glows over the clear parts of the sky.
      if(h<26000&&!masked&&!e.underground)this.sky.nightGlow(renderer,b.id,h,f.time,(1-daylight(this.sky.sunlight.y))*(1-.85*weather.cover)*(1-seenFromAbove(h)));
      this.craft.visible=!e.ship||rangeTo(e,e.ship,b.radius).distance<1600;
      const seated=!foot&&!third;
      if(this.craft.visible){
        const vehicle=transit?{...transit.point,heading:transit.yaw}:e.ship??e;
        const under=e.ship&&chart?chart.position(vehicle):cameraTarget;
        this.craft.position.copy(under);if(transit)this.craft.position.y+=transit.y;
        if(seated)this.craft.quaternion.copy(c.quaternion);
        else this.craft.rotation.set(0,-(chart?.yaw(vehicle,vehicle.heading)??yaw),0);
        const config=landingConfiguration(transit?.y??h),hover=e.phase==='ascent'?.82:e.phase==='approach'?.24:.42;
        const course=transit&&chart?chart.yaw(transit.point,transit.bearing):yaw;
        const jets=transit?deckJets({forward:transit.forward,right:0,lift:0,sprint:true},
          this.craft.quaternion,course,transit.thrust):deckJets(controls,this.craft.quaternion,yaw,flying?hover:0);
        const power=flying?Math.hypot(jets.cruise,jets.side,jets.thrust):0;
        setShipFlying(this.craft,flying,foot&&!transit,true,config,this.rotor.sample(f.time,flying?jets.cruise:0,flying?jets.thrust:0),flying?jets:undefined);
        this.seat.update(seated,seated,c.aspect,flying?jets.cruise:0,0,0);
        this.instruments.update({time:f.time,heading:e.heading,pitch,agl:h,altitude:h,third:third,onFoot:foot},
          c.aspect,power,config.gear,0);
        if(flying&&(third||transit)){
          const bearing=transit?course:yaw+Math.atan2(controls?.right??0,controls?.forward??0);
          const motion=transit?.speed??e.motion;
          const velocity={x:motion*Math.sin(bearing),y:transit?.climb??climb,z:-motion*Math.cos(bearing)};
          this.drive.update({time:f.time,dust:transit?under:pos,ship:{model:this.craft,velocity,...jets},
            environment:{vacuum:h>18000,density:1-seenFromAbove(h),gravity:gravityOf(b),ground:tint[1]}});
        }
      }
      if(!this.craft.visible||!flying||!third&&!transit)this.drive.hide();
      // Water thrown up by the hull and by the stride, wherever a river runs.
      this.spray.step(dt,size.y*renderer.getPixelRatio(),air.fill.color,air.fill.intensity,air.key);
      if(masked)this.spray.root.visible=false;
      else if(e.perch?.mode==='swim'){
        if(e.motion>.08&&!wetEye&&!this.world.still.matches){
          this.tone.setHex(0x90d3c8);
          this.spray.puff('drop',feet.x,feet.y+1.23,feet.z,this.spray.share(36*e.motion,dt),
            {ring:.54,speed:.58,rise:.83,tint:this.tone});
        }
      }
      else if(!e.underground&&!at&&h<22&&Math.abs(this.terrain.stream(at3.x,at3.y,at3.z))<.95){
        this.tone.copy(soil.streamLit.value).lerp(this.froth,.6);
        if(!foot)this.spray.wash(pos.x,pos.y,pos.z,h,22,true,this.tone,dt);
        else if(marsh&&bike&&!this.world.still.matches){
          // The two fans start at the outer trailing edges at water
          // level and leave in the actual stern direction, even on return.
          for(const s of [-1,1]){
            const a=this.sprayAt.set(.53*s,0,1.08).applyQuaternion(bike.body.quaternion).add(bike.body.position);
            const v=this.sprayPush.set(1.8*s,0,2.4+bike.power*5).applyQuaternion(bike.body.quaternion);
            const rate=12+156*bike.power;
            this.spray.puff('drop',a.x,pos.y+.17,a.z,this.spray.share(rate,dt),
              {ring:.17,speed:.77,rise:.62+2.35*bike.power,push:v,tint:this.tone});
            this.spray.puff('mist',a.x,pos.y+.19,a.z,this.spray.share(.17*rate,dt),
              {ring:.24,speed:.34,rise:.32+bike.power,push:v,tint:this.tone});
          }
        }
        else if(!bike&&h<.4&&e.motion>.05){
          const quick=Math.min(1,e.motion/5);
          this.spray.puff('drop',feet.x,feet.y,feet.z,this.spray.share(50*quick,dt),{ring:.35,speed:1.5*quick,rise:2.4*quick,tint:this.tone});
          this.spray.puff('mist',feet.x,feet.y,feet.z,this.spray.share(4*quick,dt),{ring:.4,speed:.6,rise:.4,tint:this.tone});
        }
      }
      this.galleries.update(e,chart,pos);
      this.hunter.visible=foot&&!this.world.firstPerson&&!airdrop?.freight;
      if(this.hunter.visible||foot&&session?.presence.kit?.anchor){
        this.hunter.position.copy(feet);this.hunter.rotation.set(0,-yaw,0);
      }
      if(become(this.hunter,this.world.hunterId,this.world.dress))this.combat.dress(this.hunter);
      wearTrophies(this.hunter,this.world.pieces.filter(p=>p.worn));
      if(chart)this.rites.update(foot?hunt?.session:undefined,chart,c.position);
      this.combat.veil(this.hunter,f.time,e.motion>.05,!!session?.hunt.cloaked);
      const stride=foot&&!airdrop?this.gait(feet,dt):0,shown:PresenceInput|undefined=session&&this.hunter.visible?{dt,time:f.time,pace:bike||seat||hang||flown?0:stride,stealth:session.hunt.cloaked,busy:!!work||!!seat||!!hang||!!flown||!!session.hunt.blade||!!session.hunt.guard||!!session.hunt.healUntil||!!session.hands.hand,
        posture:session.presence.posture,off:session.presence.mask,leaving:session.presence.leaving,wary:Object.values(session.hunt.actors).some(a=>a.mode!=='lost'&&a.mode!=='flee')}:undefined;
      if(shown)(this.presence??=new Presence(this.hunter)).walk(shown);
      if(this.hunter.visible)stand(this.hunter);
      if(bike){if(this.hunter.visible)leanOnBars(this.hunter,bike);}
      else if(hang)this.onHide(hang);
      else if(seat){if(this.hunter.visible)sit(this.hunter,seat,yaw,chart!.yaw(e,seat.rider.heading),f.time);}
      else if(chart&&!airdrop&&this.hunter.visible)this.onWall(e,chart,at||flown||e.perch?undefined:wallAt(e,this.terrain),dt);
      if(session)session.limbs=chart&&!at&&!hang&&!seat&&!bike&&h<60?this.life.limbs(e):[];
      if(!hang&&!seat&&!bike&&this.hunter.visible){
        this.leap.pose(this.hunter);
        if(e.perch)passagePose(this.hunter,e.perch,this.world.still.matches?0:f.time,e.motion);
      }
      this.hand+=(Number(!!hunt?.mounts?.offering&&foot)-this.hand)*(1-Math.exp(-dt*5));
      if(this.hand>.01&&!seat&&!hang&&!bike)offer(this.hunter,this.hand);
      this.bow+=(Number(!!hunt?.mission?.bowing&&foot)-this.bow)*(1-Math.exp(-dt*3.5));
      if(this.bow>.01&&!seat&&!hang&&!bike)kneel(this.hunter,this.bow,f.time);
      // Up into the saddle and down from it: a bound, never a cut.
      // A save can reopen directly in the saddle. The old point is
      // meaningless after a chart change or an internal camera frame.
      const here=foot&&!hang&&this.hunter.visible?chart:undefined;
      if(!here||this.saddleFrame!==here||this.world.still.matches)this.hop.set(0,0,0);
      else if((!!seat||!!bike)!==this.seated){
        this.hop.copy(this.last).sub(this.hunter.position);
        if(this.hop.lengthSq()>16)this.hop.set(0,0,0);
      }
      this.seated=!!seat||!!bike;this.saddleFrame=here;
      this.hop.multiplyScalar(Math.exp(-dt*8));
      if(!hang){this.hunter.position.add(this.hop);this.hunter.position.y+=.35*Math.min(1,this.hop.length());this.last.copy(this.hunter.position);}
      const crown=this.ground.flora.exoCrown;crown.value+=(Number(!!jump?.canopy&&!this.world.firstPerson)-crown.value)*(1-Math.exp(-dt*7));if(crown.value<.01)crown.value=0;
      this.trail.update(jump?.canopy,chart&&!session?.presence.faceless?{chart,terrain:this.terrain,time:f.time,from:feet,tree:!jump&&session?hunt?.tree:undefined,still:this.world.still.matches}:undefined);
      this.leap.draw(jump?.aim,chart,b.radius,(x,z)=>this.cities.roof(x,z),pos);
      // A real shadow replaces the soft disc wherever the tier casts one.
      const cast=air.key.castShadow&&!at&&!masked&&h<220;
      this.shadow.visible=!airdrop&&!bike&&h<48&&!cast&&(!foot||!this.world.firstPerson);
      this.shadow.position.copy(pos);this.shadow.position.y+=.074;
      this.shadow.scale.set(foot?.57:5.7,1,foot?.43:7);
      this.shadow.rotation.y=-yaw;
      this.shadow.material.opacity=.6*(1-h/48);
      this.aim.visible=foot&&!airdrop&&!bike&&!at&&!jump&&!work&&!session?.rites?.carried&&!session?.sight&&!(session&&Object.keys(session.hunt.actors).length);
      if(this.aim.visible&&chart)this.target(e,b,chart);
      this.ruins.root.visible=!!chart&&!e.underground;
      const town=hunt?.wild?.city;
      if(chart)this.cities.update(town,chart,{time:f.time,night:masked?.35:1-T.MathUtils.smoothstep(this.sky.sunlight.y,-.05,.24),sky:air.horizon,turf:tint[3],feet:pos,still:this.world.still.matches,high:h});
      else this.cities.root.visible=false;
      const halts=[...hunt?.camp?.fires.map(n=>n.fire)??[],...hunt?.camp?.camp?[hunt.camp.camp]:[]]
        .filter(p=>rangeTo(e,p,b.radius).distance<260).map(({lat,lon})=>({lat,lon,clear:4.6}));
      this.life.clearings=[...town?[{lat:town.city.lat,lon:town.city.lon,clear:town.city.radius+3}]:[],...hunt?.ruins?.sites.map(r=>r.site)??[],...hunt?.reserve?lying(hunt.reserve):[],...halts,...ExoMissionView.clearings(hunt?.mission),...warClearings(hunt?.clash?.battle)];
      if(chart)this.ruins.update(hunt?.ruins,chart,b,f.time,vision,this.world.still.matches);
      if(chart&&!e.underground&&h<1200)this.camps.update(hunt?.camp,chart,{time:f.time,feet:pos,radius:b.radius,veiled:!!session?.hunt.cloaked,sun:air.key.color});
      else this.camps.hide();
      this.missions.update(e.underground?null:hunt?.mission,chart?{time:f.time,dt,chart,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},feet:pos,sun:air.key.color,night:masked?.35:1-T.MathUtils.smoothstep(this.sky.sunlight.y,-.05,.24),own:this.world.hunterId,still:this.world.still.matches}:null);
      this.events.update(h<1200?hunt?.event:null,chart&&!e.underground?{time:f.time,dt,chart,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:a=>chart.yaw(e,a),camera:c,night:1-T.MathUtils.smoothstep(this.sky.sunlight.y,-.08,.2),cover:weather.cover,masked,still:this.world.still.matches,fx:this.life.fx,soil:this.tone.setHex(land[1]).clone()}:null);
      this.wrath.update(h<1200?hunt?.wrath:null,chart&&!e.underground?{time:f.time,dt,chart,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:a=>chart.yaw(e,a),camera:c,night:1-T.MathUtils.smoothstep(this.sky.sunlight.y,-.08,.2),cover:weather.cover,masked,still:this.world.still.matches,fx:this.life.fx,soil:this.tone.setHex(land[1]).clone(),
        lamp:this.events.lamp,light:air.fill.color.clone().multiplyScalar(.2*air.fill.intensity).add(this.tone.copy(air.key.color).multiplyScalar(.22*air.key.intensity)),sky:air.horizon.clone(),wind:weather.wind,feet:pos,eco:tier==='eco'}:null);
      this.life.herd=foot||h<400?hunt?.event?.herd??null:null;
      this.veins.root.visible=!!chart&&!e.underground&&!!hunt?.veins?.length;
      if(chart&&hunt?.veins)this.veins.update(hunt.veins,chart,vision);
      if(chart){this.life.gravity=gravityOf(b);const a=chart.yaw(e,bearing);this.life.breeze=[Math.sin(a)*weather.gust,-Math.cos(a)*weather.gust];}
      blow(this.hunter,...chart&&foot&&!e.underground&&!this.world.still.matches?this.life.breeze:[0,0] as const);
      this.life.cast=cast;
      this.life.beginSight(this.sight,c,dt,tier,chart??undefined);
      if(chart)this.life.update(e,b,chart,c,this.craft.position,f.time,log.biosphere,session&&{session,world:{system:f.systemId,body:b.id},dt,fall:weather.fall,wet:weather.wet},{system:f.systemId,body:b.id},hunt?.wild,hunt?.companion);
      else this.life.root.visible=false;
      if(chart)this.banned.update(foot&&!e.underground?hunt?.banned:null,{dt,time:f.time,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:(p,h)=>chart.yaw(p,h),feet,camera:c,first:this.world.firstPerson,vision:session?.vision??'bare',places:this.life.places});
      if(chart)this.party.update(foot&&!e.underground?hunt?.party:undefined,{dt,eye:c.position,time:f.time,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:(p,h)=>chart.yaw(p,h),vision:session?.vision??'bare',places:this.life.places});
      if(chart)this.city.update(e.underground||h>4000?null:hunt?.home,chart,{dt,time:f.time,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:(p,h)=>chart.yaw(p,h),camera:c},this.world.still.matches);
      if(chart){this.arena.update(e.underground||h>1500?null:hunt?.arena,chart,{dt,time:f.time,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:(p,h)=>chart.yaw(p,h),feet,camera:c,first:this.world.firstPerson,vision:session?.vision??'bare',places:this.life.places},this.world.still.matches);this.life.reserve.cheer=this.world.still.matches?0:this.arena.noise;}
      if(chart)this.clash.update(e.underground||h>1500?null:hunt?.clash,chart,{dt,time:f.time,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:(p,h)=>chart.yaw(p,h),feet,camera:c,first:this.world.firstPerson,vision:session?.vision??'bare',places:this.life.places},p=>chart.terrain.sample(p));
      if(chart)this.prey.update(e.underground?null:hunt?.reserve,{dt,time:f.time,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},yaw:(p,h)=>chart.yaw(p,h),feet:pos,camera:c,vision:session?.vision??'bare',places:this.life.places});
      const sworn=!session?.presence.kit&&hunt?.banned?.foe.oath==='sworn'&&hunt.banned.foe.mode!=='dead';this.oath+=(Number(sworn)-this.oath)*(1-Math.exp(-dt*3));
      if(this.hunter.visible&&(this.oath>.004||sworn)&&masks(this.hunter))unmask(this.hunter,Math.max(session?.presence.mask??0,this.oath<.01?0:this.oath));
      if(shown&&!airdrop&&!hang&&!seat&&!bike&&!flown)this.presence!.act(shown);
      if(session&&chart&&!airdrop&&!bike)this.combat.update(e,hunt!,c,{dt,work:this.workAt(session,chart),bulk:this.life.laid.wide,at:p=>{const v=chart.position(p);return v.setY(surface(v.x,v.z));},time:f.time,first:this.world.firstPerson,yaw,feet,
        hunter:this.hunter,places:this.life.places,decoy:session.hunt.decoy?chart.position(session.hunt.decoy):undefined,
        spear:session.hunt.spear&&!hunt?.hounds?.hounds.some(h=>h.carries)?chart.position(session.hunt.spear).setY(surface(chart.position(session.hunt.spear).x,chart.position(session.hunt.spear).z)):undefined});
      else{this.combat.root.visible=false;this.combat.flash.intensity=0;}
      if(this.taking&&(!taking||taking.run!==this.taking.run)){
        disposePrize(this.taking.model);this.taking=undefined;
      }
      if(taking&&saluting(taking)&&!this.taking){
        const model=prize(taking.mission);
        model.position.set(0,-.418,0);
        this.hunter.getObjectByName('elbow1')!.add(model);
        this.taking={run:taking.run,model};
      }
      if(this.taking){
        this.taking.model.rotation.x=this.world.still.matches?0:.085*Math.sin(f.time*3);
        this.taking.model.rotation.y=Math.PI;
      }
      if(this.hunter.visible&&taking)claimPose(this.hunter,taking.ritual,display(taking));
      if(this.hunter.visible&&clearance<2.38)lowPose(this.hunter,clearance,this.world.still.matches?0:f.time,e.motion);
      if(airdrop&&this.hunter.visible)dropPose(this.hunter,airdrop.rider);
      if(shown)this.presence!.mask(shown);
      else if(foot&&session?.presence.kit?.anchor)unmask(this.hunter,session.presence.mask);
      this.visor.update(this.hunter,session?.presence.kit,p=>{
        if(!chart||p.system!==f.systemId||p.body!==b.id||p.below!==!!e.underground||h>135||
          rangeTo(e,p,b.radius).distance>105)return;
        const pos=chart.position(p),yaw=chart.yaw(p,p.heading);
        const t=chart.terrain;
        const contact=t.passage({...p,floor:p.height},p.below);
        pos.y+=contact?.underground?contact.floor:t.footing(p)-t.sample(p);
        if(contact)return {pos,yaw};
        const {x,z}=pos,d=.13;
        const soil=Math.abs(t.footing(p)-t.sample(p))<.001&&!t.builtOver(p);
        const probe=(x:number,z:number)=>soil?this.ground.visibleFloor(x,z)??surface(x,z):surface(x,z);
        if(soil)pos.y=probe(x,z);
        const clamp=(a:number)=>T.MathUtils.clamp(a,-.21,.21);
        const normal=new T.Vector3(clamp(probe(x-d,z)-probe(x+d,z)),2*d,clamp(probe(x,z-d)-probe(x,z+d))).normalize();
        return {pos,yaw,normal};
      });
      if(session&&chart)this.tend(session,dt,f.time,at?()=>feet.y:surface,!hang&&!seat&&!bike);else if(this.medic)this.medic.root.visible=false;
      if(foot&&this.aside>.02){this.shadow.position.x=this.hunter.position.x;this.shadow.position.z=this.hunter.position.z;}
      if(session&&chart&&foot&&!e.underground)this.gadgets.update(session.hunt.gadgets,session.now,{chart,ground:surface,feet:pos,camera:c,places:this.life.places,
        marks:gadgetMarks([...session.hunt.gadgets,...session.hunt.tech.falcon?[session.hunt.tech.falcon]:[],...session.hunt.tech.trail?[session.hunt.tech.trail]:[]],log,{system:f.systemId,body:b.id},session.hunt.save.tick),still:this.world.still.matches});
      else this.gadgets.root.visible=false;
      if(session&&chart&&foot&&!bike&&!e.underground)this.tech.update(hunt!,{chart,surface,feet,camera:c,hunter:this.hunter,combat:this.combat,first:this.world.firstPerson,yaw,dt,time:f.time,
        places:this.life.places,hoist:this.life.hoist,ship:e.ship?chart.position(e.ship):undefined,world:{system:f.systemId,body:b.id},still:this.world.still.matches});
      else this.tech.hide();
      air.key.castShadow=cast;
      air.follow(pos.clone().add(new T.Vector3(0,Math.min(h,160),0)));
      const yawOf=chart?chart.yaw(e,bearing):bearing;
      this.ground.breeze(yawOf,weather.wind,weather.gust,f.time,dt);
      const reach=chart&&!at?tuning.quality[tier].grass:0;
      if(chart&&reach)this.grass.update({chart,at:e,weight:this.visor.resting,biome:b.biome,bloom:tint[4],camera:c,feet:foot?pos:undefined,reach,height:h,
        craft:this.craft.visible?this.craft.position:undefined,clearings:this.life.clearings});
      else this.grass.root.visible=false;
      this.tone.copy(air.fill.color).lerp(air.key.color,.35);
      this.rain.update(weather,yawOf,pos.y,this.tone,f.time,dt,!masked&&!wetEye&&!(at&&at.underground)&&h<700,tier==='eco');
      const climate=climateOf(b),blown=weather.fury>.02&&!wetEye&&!(at&&at.underground)&&h<700;
      this.grains.update(weather,yawOf,pos.y,this.tone,f.time,dt,blown&&!masked&&!!climate.grain,tier==='eco',(climate.grain??'dust') as Grain);
      this.veil.update(weather,climate.tint,yawOf,pos.y,this.tone,f.time,dt,blown&&!masked);
      renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
      air.adopt(this.scene,shadowed);
      this.programs.step(renderer,c,this.scene,true,dt,()=>[
        this.combat.root,this.gadgets.root,this.rain.mesh,this.grains.mesh,this.grass.root,
      ],batch=>air.adopt(batch,shadowed));
      this.slim.update(c,size.y*renderer.getPixelRatio(),[this.hunter,this.craft,this.banned.root,this.party.root,this.arena.root,this.clash.root,this.city.root,this.prey.root,this.life.mounts.root,this.life.hounds.root,this.camps.root,this.missions.root,this.tech.root,this.gadgets.root,this.combat.root]);
      renderer.clearDepth();
      const restore=bike&&this.world.firstPerson?gripsOnly(this.hunter,bike):undefined;
      try{renderer.render(this.scene,c);}finally{restore?.();}
      this.sight.end();
      if(!at)air.veil(renderer,c);
      if(heat>.01&&!masked)this.fire.render(renderer,c,this.way.set(0,Math.sign(rise),0).transformDirection(c.matrixWorldInverse),heat,f.time,this.world.still.matches);
      if(framed)this.world.finish.end(renderer,{camera:c,tier,time:f.time,lens:masked,key:air.key,beam:e.underground||at?0:.2*(1-T.MathUtils.smoothstep(h,120,900))*(1-.8*weather.cover*weather.cover),
        mist:air.uniforms.exoMist.value+.5*weather.fury,exposure:renderer.toneMappingExposure,floor:pos.y});
    }finally{
      this.world.finish.drop(renderer);
      renderer.toneMapping=T.NoToneMapping;renderer.toneMappingExposure=1;renderer.shadowMap.enabled=false;
      renderer.autoClear=clear;
      renderer.info.autoReset=reset;
    }
  }

  dispose(){
    this.programs.dispose();
    disposePrize(this.taking?.model);this.fields.dispose();this.rig?.dispose();this.visor.dispose();this.sight.dispose();this.race.dispose();this.mooring.dispose();
    this.spray.dispose();this.air.dispose();this.fire.dispose();this.trail.dispose();this.ruins.dispose();this.veins.dispose();this.camps.dispose();this.missions.dispose();this.events.dispose();this.wrath.dispose();this.cities.dispose();this.combat.dispose();this.rites.dispose();this.tech.dispose();this.banned.dispose();this.party.dispose();this.arena.dispose();this.clash.dispose();this.city.dispose();this.speeder.dispose();this.convoy.dispose();this.prey.dispose();this.instruments.dispose();this.drive.dispose();this.life.mounts.dispose();this.life.hounds.dispose();this.life.dispose();this.leap.dispose();this.sky.dispose();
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
