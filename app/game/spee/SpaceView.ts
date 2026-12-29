import * as T from 'three';
import {panels} from './hullPanels';
import {dorsalHeight} from './hullRail';
import {BoardingView} from './BoardingView';
import {courier} from './wreckOrbit';
import {primeSkin} from './shotSkin';
import {wholeShip} from './starDamage';
import {HullWalkView} from './HullWalkView';
import type { World } from './World';
import { missionJD, type SpeeState } from './simulation';
import {starLanding} from './starflight';
import { bayHeading, carrierENU, sameOrbit, helm, speed, type Helm, type SpaceLog } from './space';
import { BayCorridor } from './BayCorridor';
import { voyageInfo } from './voyage';
import { starInfo } from './starflight';
import {StationInteriorView} from './StationInteriorView';
import {ExoView} from './ExoView';
import type {HuntScene} from './exoHuntSession';
import { StarView } from './StarView';
import type {DuelScene} from './starDuelSession';
import type {FindScene} from './spaceFindsSession';
import {ShipScars, type ScarSource} from './ShipScars';
import {driveTuning} from './spaceDrive';
import {fromBody} from './voyage';
import { VoyageMarker } from './VoyageMarker';
import { VoyageSky, voyageBasis } from './VoyageSky';
import { SpaceTrails } from './SpaceTrails';
import { deckJets, spatialJets, Turbine, type Stick } from './Propulsion';
import { SpaceSurveyView } from './SpaceSurveyView';
import type { PlanetView } from './PlanetView';
import { orbitalFrame } from './ShuttleView';
import { spacePanel } from './SpacePanel';
import { Hangar } from './Hangar';
import { CLASSIC_HULL } from './hull';
import { createShip, Panels, setShipFlying } from './models';
import { PilotSeat } from './PilotSeat';
import { Deployment } from './Deployment';
import { chaseArm } from './launch';
import { dockingCamera, dockingPose } from './docking';
import {Slim} from './Slim';

const {clamp,smoothstep,lerp}=T.MathUtils;
const home=dockingPose(0);
const sides=[-1,1];
const bronze=0xac7852,iron=0x203546,steel=0x52667a,ice=0x76fff0,amber=0xffb160;

// A wide, armoured canopy for the command bridge. The skiff retains its
// original canopy and articulated controls. Both have a live orbital dial.
function bridge(){
  const b=new Panels();
  for(const s of sides){
    b.beam(iron,[s*.68,1.14,-1.92],[s*.48,1.48,-1.86],.14);
    b.beam(bronze,[s*1.36,.88,-1.82],[s*.67,1.14,-1.82],.046);
    for(let i=0;i<5;i++){
      const x=.84+.107*i;
      b.box(ice,s*x,1.054-.04*i,-1.774,.032,.011,.014,true);
    }
    b.beam(iron,[s*1.73,-1,-1.92],[s*1.38,.88,-1.92],.18);
    b.beam(bronze,[s*1.63,-1,-1.84],[s*1.28,.88,-1.84],.071);
    b.beam(ice,[s*1.59,-1,-1.82],[s*1.49,-.46,-1.82],.019,true);
    b.beam(steel,[s*1.38,.88,-1.92],[s*.68,1.14,-1.92],.14);
    b.beam(bronze,[s*.85,-.83,-1.72],[s*1.66,-.42,-1.86],.13);
    b.beam(iron,[s*.72,-.83,-1.72],[s*1.61,-.57,-1.86],.29);
    for(let i=0;i<8;i++){
      b.box(i%4?ice:amber,s*(1.07+i*.063),-.655+i*.022,-1.64,.031,.042,.02,true);
    }
    b.box(steel,s*1.65,-.79,-1.72,.22,.33,.32);
    b.box(iron,s*1.65,-.78,-1.55,.18,.28,.05);
    b.box(0x0d1a26,s*1.07,-.967,-1.482,.68,.39,.16);
    b.box(steel,s*1.07,-.948,-1.398,.655,.27,.016);
    for(let i=0;i<10;i++){
      const u=s*(.807+.059*i);
      b.box(iron,u,-.96,-1.375,.046,.202,.04);
      b.box(i%3?steel:bronze,u,-.955+Math.cos(i*4.9)*.053,-1.352,.04,.044,.025);
      b.box(i%3?ice:amber,u,-.847,-1.364,.034,.011,.02,true);
    }
    b.beam(steel,[s*1.58,-.62,-1.69],[s*2.35,-.67,-1.57],.31);
    b.beam(bronze,[s*1.58,-.52,-1.52],[s*2.35,-.57,-1.40],.031);
    b.box(iron,s*1.91,-.94,-1.72,.92,.59,.38);
  }
  b.box(iron,0,-1.114,-1.76,5.9,.61,.45);
  b.box(bronze,0,-.832,-1.52,2.95,.016,.026);
  return b.build('carrier-bridge');
}


/** The front of the scanner: a sphere that leaves the ship and crosses the sky from the nose to the stern. */
class ScanWave{
  private readonly u={age:{value:0},aspect:{value:1},focal:{value:new T.Vector2()},toShip:{value:new T.Matrix4()}};
  private readonly turn=new T.Quaternion();
  private readonly mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:this.u,transparent:true,depthTest:false,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}',
    fragmentShader:`
      varying vec2 p;uniform float age;uniform vec2 focal;uniform mat4 toShip;
      void main(){
        vec3 d=normalize(mat3(toShip)*vec3(p/focal,-1.));
        float a=acos(clamp(-d.z,-1.,1.))/3.14159,front=age*1.05;
        float edge=exp(-pow((a-front)*34.,2.)),wake=smoothstep(front-.32,front,a)*step(a,front);
        float grid=.55+.45*step(.93,fract(a*46.))+.4*step(.965,fract(atan(d.y,d.x)*7.64));
        float power=(edge*.85+wake*.13*grid)*(1.-smoothstep(.7,1.,age));
        gl_FragColor=vec4(mix(vec3(.18,.95,.82),vec3(.8,1.,.95),edge)*power,1.);
      }`}));
  constructor(){this.mesh.frustumCulled=false;}
  render(r:T.WebGLRenderer,c:T.PerspectiveCamera,ship:T.Quaternion,seconds:number){
    const age=seconds/driveTuning.scan.waveS;
    if(!(age>=0&&age<1))return;
    this.u.age.value=age;this.u.focal.value.set(c.projectionMatrix.elements[0],c.projectionMatrix.elements[5]);
    this.u.toShip.value.makeRotationFromQuaternion(this.turn.copy(ship).invert().multiply(c.quaternion));
    r.render(this.mesh,c);
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

/** Metres around the active helm. The globe and both vehicle passes share
 * one viewing direction, with independent depth ranges for each scale. */
export class SpaceView {
  private readonly slim = new Slim();
  /** The surface kept ready, for which world and which hunter, and seconds spent close to that world. */
  private exoKey='';private landed=false;private closing=0;
  private groundKey(log:SpaceLog){return [log.interstellar?.systemId,log.exo?.body??log.interstellar?.anchor,this.world.hunterId,this.world.hull?.id].join('/');}
  private readonly camera=new T.PerspectiveCamera(64,1,.05,1600);
  private readonly size=new T.Vector2();
  private readonly bayScene=new T.Scene();
  private readonly carrier=new T.Group();
  private readonly corridor:BayCorridor;
  private readonly room:Hangar;
  private readonly scene=new T.Scene();
  private readonly skiff:T.Group;
  private readonly scars:ShipScars;
  private readonly seat:PilotSeat;
  private readonly drive=new Deployment(this.scene);
  private readonly cockpit=bridge();
  private readonly dial:ReturnType<typeof spacePanel>;
  private readonly attitude=new T.Quaternion();
  private readonly angles=new T.Euler();
  private readonly world:World;
  private readonly survey=new SpaceSurveyView();
  private readonly trails=new SpaceTrails();
  private readonly rotor=new Turbine();
  private readonly marker=new VoyageMarker();
  private readonly key=new T.DirectionalLight(0xffdcc0,2.1);
  private readonly solarKey=new T.DirectionalLight(0xffeddb,0);
  private sky?:VoyageSky;
  private platform?:HullWalkView;
  private clanScars?:ShipScars;
  private readonly pristine=wholeShip();
  private stars?:StarView;
  private interior?:StationInteriorView;
  private salvage?:BoardingView;
  private exo?:ExoView;
  /** Blades and caster that moved since the last call. */
  mechanics(){return this.exo?.mechanics()??[];}
  private readonly gaze=new T.Quaternion();
  private readonly shift=new T.Vector3();
  private readonly bearing=new T.Vector3();
  private readonly pulseWave=new ScanWave();
  private still=typeof window!=='undefined'?window.matchMedia?.('(prefers-reduced-motion: reduce)'):undefined;
  /** Where the last image was seen from, measured from the ship. */
  get eye(){return {x:this.shift.x,y:this.shift.y,z:this.shift.z};}
  /** Projects a direction of the sky, from the ship, on the glass of the last image. */
  readonly glass=(d:{x:number;y:number;z:number})=>{
    const p=this.bearing.copy(d).sub(this.shift).applyQuaternion(this.gaze),m=this.camera.projectionMatrix.elements;
    if(p.z>=0)return null;
    return {x:p.x*m[0]/-p.z,y:p.y*m[5]/-p.z};
  };

  constructor(world:World){
    this.world=world;
    const spec=world.hull??CLASSIC_HULL;
    this.skiff=createShip(false,spec);
    this.scars=new ShipScars(this.skiff,spec.id);
    this.seat=new PilotSeat(this.skiff,spec);
    this.corridor=new BayCorridor(spec);
    this.dial=spacePanel(spec);
    const deck=new T.Scene();
    this.room=new Hangar(deck,world.orbit.bayMaps,world.hull);
    this.room.departure(0,0,false,0);
    this.room.exterior();
    this.carrier.add(...deck.children,this.corridor.root);
    // Keep the hangar rim lights aimed at their deck as it recedes from
    // the floating origin. Three's default target stays at the world origin.
    const targets:T.Object3D[]=[];
    this.carrier.traverse(node=>{if(node instanceof T.DirectionalLight)targets.push(node.target);});
    for(const target of targets)this.carrier.add(target);
    this.bayScene.add(this.carrier);
    this.bayScene.add(this.solarKey);
    const key=this.key;
    key.position.set(-5,4,9);
    const rim=new T.DirectionalLight(0x9fe0ff,2.7);
    rim.position.set(6,9,-8);
    this.camera.add(this.cockpit,this.dial.root);
    this.scene.add(this.camera,this.skiff,key,rim,new T.HemisphereLight(0xc9dfff,0x737289,1.36));
  }

  private aimCamera(log:SpaceLog,h:Helm,third:boolean,fast:number,distance:number,pulse:number,jump:number){
    const c=this.camera,shuttle=log.voyage?.skiff??!!log.skiff;
    const dock=!log.voyage&&shuttle&&(log.order==='return'||log.order==='align');
    const align=dock?1-smoothstep(distance,855,1220):0;
    if(log.voyage)this.attitude.identity();
    else this.attitude.setFromEuler(this.angles.set(h.pitch,-h.heading,-(h.roll??0),'YXZ'));
    this.skiff.quaternion.copy(this.attitude);
    this.cockpit.visible=!third&&!shuttle;

    if(!third){
      c.fov=64+fast*4;
      if(shuttle)c.position.copy(this.seat.eye);else c.position.set(0,46,20);
      c.position.applyQuaternion(this.attitude);
      c.quaternion.copy(this.attitude);
      c.rotateX(-.075);
    }else if(shuttle){
      // Start on the same arm as the launch shot. On return, converge
      // to dockingCamera(0) before the autopilot hands back to the bay.
      const arm=chaseArm(c.aspect,1,h.altitude,h.altitude,0);
      const lens=dockingCamera(0,c.aspect,undefined,this.world.hull);
      const back=lerp(arm.length*Math.cos(arm.elevation),home.z-lens.z,align);
      const rise=lerp(2+arm.length*Math.sin(arm.elevation),lens.y-home.y,align);
      const look=lerp(2+arm.aim,lens.lookY-home.y,align);
      c.position.set(0,rise,back).applyQuaternion(this.attitude);
      c.quaternion.copy(this.attitude);
      c.rotateX(-Math.atan2(rise-look,back));
      c.fov=lerp(64+fast*9,lens.fov,align);
    }else{
      c.fov=50+6*fast;
      const back=Math.max(650,185+342/(Math.tan(c.fov*Math.PI/360)*c.aspect));
      const rise=130+(back-650)*.24;
      c.position.set(0,rise,back).applyQuaternion(this.attitude);
      c.quaternion.copy(this.attitude);
      // The hull sits low on the glass: what the nose points at stays in sight above it.
      c.rotateX(-Math.atan2(rise-15,back-103)+.155*Math.min(1,c.aspect));
    }
    c.fov+=pulse*(third?7:4)+jump*(third?22:14);
    const lens=Math.tan(c.fov*Math.PI/360)/Math.tan(64*Math.PI/360);
    this.cockpit.scale.set(clamp(c.aspect/1.76,.23,2.2)*lens,lens,1);
    c.updateProjectionMatrix();
    // The cockpit is parented to this camera in the near scene. Refresh
    // its world transform before rendering the separate carrier scene.
    c.updateMatrixWorld();
  }

  private drawCarrier(c:T.PerspectiveCamera){
    const range=this.carrier.position.distanceTo(c.position);
    const {renderer}=this.world;
    const {near,far}=c;
    c.near=this.platform?.root.visible?.04:clamp(range/230,.12,500);
    c.far=range+1000;
    c.updateProjectionMatrix();
    renderer.clearDepth();
    this.slim.update(c,renderer.domElement.height,[this.bayScene]);
    renderer.render(this.bayScene,c);
    c.near=near;c.far=far;
    c.updateProjectionMatrix();
  }

  render(s:SpeeState,dt:number,globalView?:PlanetView,hunt?:HuntScene,duel?:DuelScene,swept=Infinity,finds?:FindScene,wounds?:ScarSource,controls?:Stick){
    const log=s.space;
    if(log?.exo){
      const key=this.groundKey(log);
      if(this.exo&&this.exoKey!==key){this.exo.dispose();this.exo=undefined;}
      if(!this.exo){this.exo=new ExoView(this.world);this.exoKey=key;}
      this.landed=true;this.exo.render(s,dt,hunt,controls);
      return;
    }
    // Close enough to go down: the ground is made ready while the world still fills the window.
    const below=log?.interstellar&&!log.interior?starLanding(log.interstellar):null;
    if(this.exo&&(this.landed||!below||this.exoKey!==this.groundKey(log!))){this.exo.dispose();this.exo=undefined;this.landed=false;this.closing=0;}
    this.closing=below?this.closing+dt:0;
    if(below&&!this.exo&&this.closing>1.5){this.exo=new ExoView(this.world);this.exoKey=this.groundKey(log!);}
    else if(below)this.exo?.warm(dt);
    if(!log||!this.world.fit(dt))return;
    if(log.boarding){
      const w=courier(log);
      if(w&&(log.boarding.phase==='deck'||log.boarding.phase==='clamp'&&log.boarding.progress>.58)){
        this.salvage??=new BoardingView();
        if(log.boarding.phase==='deck'){
          this.salvage.render(this.world,log.boarding,w);return;
        }
      }
    }else if(this.salvage){this.salvage.dispose();this.salvage=undefined;}
    if(log.interior){
      (this.interior??=new StationInteriorView()).render(this.world.renderer,log,this.stars??=new StarView(this.world.orbit.bayMaps.noise),this.world.hunterId,this.world);
      return;
    }
    if(this.interior){this.interior.dispose();this.interior=undefined;}
    this.corridor.update(log,s.time);
    const {renderer,orbit}=this.world;
    const c=this.camera,size=renderer.getSize(this.size);
    c.aspect=size.x/Math.max(1,size.y);
    const h=helm(log),v=log.voyage,stellar=log.interstellar,jd=missionJD(s);
    const shuttle=v?.skiff??!!log.skiff;
    const info=stellar?starInfo(stellar):v?voyageInfo(v,jd):undefined;
    const mode=stellar?.mode??v?.mode;
    const velocity=info?.speed??speed(h);
    const fast=smoothstep(velocity,45,shuttle?11500:8300);
    const pulse=Number(mode?mode==='boost':!!log.pulse);
    const jump=(mode==='jump'||mode==='transit')&&info?Math.sin(Math.PI*clamp(info.progress,0,1)):0;
    // Beyond the speed of any local flight the stars draw out and the field closes around the hull.
    const warp=stellar?.mode==='boost'||v?.mode==='boost'?smoothstep(Math.log10(1+velocity),4.2,8.4):0;
    const brake=Number((mode??log.order)==='brake');
    const motion={velocity:info?.relativeVelocity??{x:h.east,y:h.up,z:-h.north},
      basis:stellar?voyageBasis(stellar):v?voyageBasis(v):undefined,brake:!!brake,cockpit:!s.third};
    const bodyId=log.body??'earth';
    const terrestrial=!v&&bodyId==='earth';
    const together=v?!shuttle:sameOrbit(log);
    if(!v&&together&&shuttle){
      const fix=carrierENU(log);
      this.carrier.position.set(fix.east,fix.up,-fix.north);
      this.carrier.rotation.set(0,-(log.berth?bayHeading(log):log.carrier.heading),0,'YXZ');
    }else this.carrier.position.set(0,0,0);
    this.world.firstPerson=!s.third;
    this.aimCamera(log,h,s.third,fast,this.carrier.position.length(),pulse,Math.max(jump,warp*.62));
    // The optical channel looks out of a fixed sensor in the bow. Its
    // narrower field applies to the whole sky, contacts and reticles.
    const magnification=duel&&!duel.duel.over?duel.duel.zoom:1;
    if(magnification>1){
      c.position.set(0,shuttle?1.85:18,shuttle?-5:-12.5);
      c.quaternion.identity();
      c.fov=360/Math.PI*Math.atan(Math.tan(64*Math.PI/360)/magnification);
      c.updateProjectionMatrix();c.updateMatrixWorld();
    }
    if(s.hullWalk){
      if(!this.platform){this.platform=new HullWalkView(this.carrier.getObjectByName('carrier-hull'),this.world.hunterId);this.carrier.add(this.platform.root);}
      this.platform.update(s,c,this.attitude,wounds?.clan??wounds?.parts);
      this.cockpit.visible=false;
    }else if(this.platform)this.platform.root.visible=false;
    // Near the air the skiff shares its camera with the atmospheric view: no tremor there.
    if(pulse&&(v||!shuttle)&&!this.still?.matches){
      // The hull trembles while the drive winds up, then settles.
      const shake=.0011+.0034*smoothstep(Math.log10(1+velocity),2.6,3.6)*(1-warp);
      c.rotateZ(shake*Math.sin(s.time*61));c.rotateX(shake*.7*Math.sin(s.time*47+1.3));c.updateMatrixWorld();
    }
    {
      const flown=v??fromBody(h,log.body??'earth',jd,shuttle),basis=stellar?voyageBasis(stellar):voyageBasis(flown);
      // From the local frame of the camera to the fixed axes of the sky.
      basis.multiply(this.gaze.copy(this.attitude).invert());
      this.shift.copy(c.position).applyQuaternion(basis);
      this.gaze.copy(basis).multiply(c.quaternion).invert();
    }
    const retreat=log.berth==='exit'||log.berth==='guide';
    const jets=log.berth&&!brake?deckJets(retreat?{forward:-1,right:0,lift:0,sprint:false}:
      typeof log.berth==='object'?undefined:controls,this.attitude,bayHeading(log)+Math.PI):
      spatialJets(motion.velocity,motion.basis??this.attitude,controls,
        mode??(log.pulse?'boost':log.order),h.heading,info?.progress,h.pitch);
    const power=Math.hypot(jets.cruise,jets.side,jets.thrust);
    if(!shuttle)this.carrier.quaternion.copy(this.attitude);
    const visible=together&&(s.third||shuttle||!!s.hullWalk)&&this.carrier.position.distanceTo(c.position)<150000;
    if(visible){
      const parts=wounds?.clan??(shuttle?undefined:wounds?.parts);
      if(!this.clanScars&&parts&&Object.values(parts).some(k=>k<100)){
        const shell=this.carrier.getObjectByName('carrier-hull')!;
        this.clanScars=new ShipScars(shell,'carrier',panels.map(a=>({
          part:a.part,point:new T.Vector3(a.site[0],a.site[1]+dorsalHeight,a.site[2]+120),
          normal:new T.Vector3().fromArray(a.axis),radius:a.part==='keel'?11:8,
        })));
      }
      this.clanScars?.update({parts:parts??this.pristine,mending:!shuttle&&!!wounds?.mending},s.time,renderer,c);
      this.room.update(s.time,jd,log.carrier,shuttle,shuttle?0:jets,parts);
    }
    this.solarKey.intensity=0;
    if(globalView&&terrestrial&&shuttle){
      const entry=orbitalFrame(s,dt,jets);
      globalView.renderOrbital(entry,orbit,eye=>{
        this.trails.render(renderer,eye,this.attitude,s.time,entry.orbital?.pulse??0,0,motion);
        this.survey.render(log,renderer,eye);
        if(visible)this.drawCarrier(eye);
      });
      return;
    }
    this.skiff.visible=shuttle;
    if(shuttle){
      setShipFlying(this.skiff,true,false,true,undefined,this.rotor.sample(s.time,jets.cruise,jets.thrust),jets);
      if(wounds)this.scars.update(wounds,s.time,this.world.renderer,c);
      this.seat.update(!s.third,!s.third,c.aspect,jets.cruise,0,brake);
      // Vacuum has no condensation wake. The optical field below shows
      // inertial drift even with every nozzle closed.
      this.drive.update({time:s.time,ship:{model:this.skiff,...jets},
        environment:{vacuum:true,density:0,gravity:0,ground:'#000000'}});
    }else this.drive.hide();
    this.dial.update(s,h,shuttle,c.aspect,power,v&&info?{speed:info.speed,range:info.surface,charge:stellar?.charge??v.charge}:undefined);
    if(!shuttle&&!s.third){
      const lens=Math.tan(c.fov*Math.PI/360)/Math.tan(64*Math.PI/360);
      this.dial.root.position.y*=lens;
      this.dial.root.scale.multiply(new T.Vector3(lens,lens,1));
    }
    const reset=renderer.info.autoReset,clear=renderer.autoClear;
    renderer.info.autoReset=false;
    renderer.info.reset();
    // The solar system hands its picture over to the ground views of its worlds, which have no last passes: no jump there.
    const {finish,tier}=this.world,framed=!!stellar&&finish.begin(renderer,tier);
    try{
      this.key.position.set(-5,4,9);this.key.intensity=2.1;
      if(stellar){
        if(duel)primeSkin(duel.duel.ownShip,shuttle?this.skiff:this.carrier.getObjectByName('carrier-hull')!);
        const sky=this.stars??=new StarView(orbit.bayMaps.noise);
        sky.render(renderer,c,stellar,duel,finds,log);
        this.key.position.copy(sky.sunlight);
        this.solarKey.position.copy(sky.sunlight);
        this.solarKey.intensity=2.1;
      }else if(v){
        const sky=this.sky??=new VoyageSky(orbit.bayMaps);
        sky.render(renderer,c,v,jd,s.time);
        this.key.position.copy(sky.sunlight);
        this.key.intensity=.3+3.1*sky.shadow;
        this.solarKey.position.copy(sky.sunlight);
        this.solarKey.intensity=2.25*sky.shadow;
      }else if(terrestrial)orbit.render(dt,h.altitude,h,jd,c);
      else this.world.remoteSky(s,c,dt);
      renderer.autoClear=false;
      if(s.hullWalk){
        this.drawCarrier(c);return;
      }
      if(framed&&info&&info.surface<12000)finish.still(renderer);
      this.trails.render(renderer,c,this.attitude,s.time,pulse,Math.max(jump,warp*.7),motion);
      this.pulseWave.render(renderer,c,this.attitude,swept);
      const activeSky=stellar?this.stars:this.sky;
      if(v&&activeSky&&!duel)this.marker.render(renderer,c,activeSky.destination,s.third,shuttle,size.y);
      if(terrestrial)this.survey.render(log,renderer,c);
      if(visible&&magnification===1)this.drawCarrier(c);
      if(magnification===1&&(shuttle||!s.third)){
        c.near=.04;c.far=160;
        c.updateProjectionMatrix();
        renderer.clearDepth();
        renderer.render(this.scene,c);
      }
      if(framed)finish.end(renderer,{camera:c,tier,time:s.time,lens:false,dry:true});
    }finally{
      if(framed)finish.drop(renderer);
      renderer.autoClear=clear;
      renderer.info.autoReset=reset;
    }
  }

  dispose(){
    this.salvage?.dispose();this.interior?.dispose();this.exo?.dispose();
    this.survey.dispose();
    this.sky?.dispose();
    this.stars?.dispose();
    this.marker.dispose();this.pulseWave.dispose();
    this.trails.dispose();this.scars.dispose();this.clanScars?.dispose();
    this.corridor.dispose();
    this.platform?.dispose();this.room.dispose();
    this.drive.dispose();
    this.dial.map.dispose();
    this.scene.traverse(node=>{
      if(node instanceof T.Mesh){
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    this.scene.clear();
    this.bayScene.clear();
  }
}
