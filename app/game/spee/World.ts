import {Finish,kindle} from './Finish';
import * as T from 'three';
import { Orbit } from './Orbit';
import { RemoteTerrain, NEAR_SURFACE, FAR_SURFACE } from './RemoteTerrain';
import { remoteCamera } from './RemoteCamera';
import { mappedBody, meridianTurn, roaming } from './remoteFlight';
import { deckJets,signedDrive,Turbine,type Stick } from './Propulsion';
import { berthOffset, helm } from './space';
import { BodyOrbit } from './BodyOrbit';
import { Cockpit } from './Cockpit';
import { Hangar, hangarBlocked } from './Hangar';
import { ClanRooms } from './ClanRooms';
import { clanBlocked, clanDeck, clanRoof, gateOpening } from './clanDeck';
import {PieceShelf,wearTrophies} from './ExoRitesView';
import {ExoBenchView,type BenchWork} from './ExoBenchView';
import type {Piece} from './exoRites';
import {TrailPrizes} from './TrailPrizes';
import { wallBays, TrophyWall } from './TrophyWall';
import { atTrophyWall, type ExoTake } from './exoTrophies';
import {become,unmask} from './yautjaHunter';
import {VisorView} from './VisorView';
import {droppedAt} from './sortieVisor';
import {maskGesture} from './visor';
import type {DressView} from './yautjaFittings';
import { animateHunter, createShip, createHunter, FlightPose, landingConfiguration, setShipFlying, showSamples } from './models';
import { Deployment, type DeploymentFrame } from './Deployment';
import { Terrain } from './Terrain';
import { createTerrain, releaseVerdant, type TerrainModel } from './terrainModel';
import { ORBIT_HEIGHT, destination, approachHeight, trajectory, isOutside, localTerrain, missionJD, siteFor, SOCKET, type SpeeState } from './simulation';
import { vehicle, orbitArc } from './physics';
import { releaseHeight } from './spaceflight';
import {arcHeading,bayPose,chaseArm} from './launch';
import {capture,dockingCamera,dockingPose} from './docking';
import { worldSite, bodyId, profile, surfaceSun, worldAir, sitePosition } from './worlds';
import type { GeoPoint, Site } from './geo';
import { expeditionHull, footprintRadius, pilotEye } from './hull';
import type { FlagshipHullSpec } from '../systems/flagshipHulls';

export class World {
  readonly renderer:T.WebGLRenderer;
  private slowFrames=0;
  private fastFrames=0;
  private nativeRatio=Math.min(window.devicePixelRatio || 1,1.5);
  private mode:'auto'|'eco'|'high'='auto';
  /** Automatic play gives up volumes and cast shadows once the smallest buffer is still too slow. */
  private strained=false;
  get tier(){return this.mode==='auto'&&this.strained?'eco' as const:this.mode;}
  private instruments?:Cockpit;
  private size=new T.Vector2();
  readonly orbit:Orbit;
  readonly other:BodyOrbit;
  private backgroundCamera=new T.PerspectiveCamera();
  private camera=new T.PerspectiveCamera(64,1,.04,1400);
  private scene=new T.Scene();
  private readonly plate=new VisorView(this.scene);
  /** Last passes of the picture, shared by every view: one buffer for all. */
  readonly finish=new Finish();private kindled=0;
  private hunter?:T.Group;
  /** The hunter that the player has chosen, for every view. */
  hunterId?:string;
  dress?:DressView;
  private suited?:T.Group;
  private wall?:TrophyWall;
  private readonly prizes=new TrailPrizes();
  readonly still=window.matchMedia?.('(prefers-reduced-motion: reduce)')??{matches:false};
  /** Register of the hunt, shown on the aft wall of the hangar. */
  takes:readonly ExoTake[]=[];
  /** Pieces worked at the bench: on the ledges, or worn. */
  pieces:readonly Piece[]=[];
  private shelf?:PieceShelf;
  /** The work under way at the bench: it takes the whole picture. */
  bench:BenchWork|null=null;
  private benchView?:ExoBenchView;
  get sighted(){return this.wall?.sight;}
  private lamp=new T.SpotLight(0xe4fdff,145,30,.64,.78);
  private eva=false;
  private ship?:T.Group;
  private get craft(){return this.ship??=createShip(false,this.spec);}
  private spec:FlagshipHullSpec;
  get hull(){return this.spec;}

  // Une copie importée peut changer d'appareil sans recréer le renderer,
  // les globes ni les gestionnaires d'entrée de l'expédition.
  setHull(spec:FlagshipHullSpec) {
    if(spec===this.spec)return;
    this.instruments?.dispose();this.instruments=undefined;
    this.prizes.dispose();this.wall?.dispose();this.wall=undefined;this.room?.dispose();this.room=undefined;
    this.deployment?.dispose();this.deployment=undefined;
    this.ship?.removeFromParent();
    this.ship?.traverse(obj=>{
      if(obj instanceof T.Mesh){
        obj.geometry.dispose();
        for(const m of [obj.material].flat())m.dispose();
      }
    });
    this.ship=undefined;
    this.spec=spec;
  }
  private readonly pose=new FlightPose();
  private readonly rotor=new Turbine();
  private room?:Hangar;
  private surface?:Terrain;
  private relief?:RemoteTerrain;
  private deployment?:Deployment;
  private modelSite='';
  ground?:TerrainModel;
  firstPerson=false;

  quality(mode:'auto'|'eco'|'high') {
    if(this.mode===mode) return;
    this.mode=mode;
    this.slowFrames=this.fastFrames=0;this.strained=false;
    this.nativeRatio=Math.min(window.devicePixelRatio||1,mode==='high'?2:mode==='eco'?.8:1.5);
    this.renderer.setPixelRatio(this.nativeRatio);
  }

  get stats() {
    const {calls,triangles}=this.renderer.info.render;
    const blocks=this.surface?.buildingStats;
    return {calls,triangles,ratio:this.renderer.getPixelRatio(),blocks:blocks?{...blocks}:undefined};
  }

  constructor(private canvas:HTMLCanvasElement,s:SpeeState,select:(point:GeoPoint)=>void) {
    this.spec=expeditionHull(s);
    // Request a matching D24S8 depth attachment for the terrestrial Hi-Z copy.
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,stencil:true});
    this.renderer.setPixelRatio(this.nativeRatio);
    this.orbit=new Orbit(this.renderer,siteFor(s),select);
    this.other=new BodyOrbit(this.renderer,select);
    this.lamp.visible=false;
    this.scene.add(this.lamp,this.lamp.target);
    this.scene.background=new T.Color(0x02070d);
  }

  prepare(s:SpeeState,checkPad=false) {
    if (this.modelSite!==s.siteId) {
      this.surface?.dispose();
      this.surface=undefined;
      this.ground=undefined;
      this.modelSite=s.siteId;
    }
    if (!this.ground && (checkPad||s.phase==='launch'||s.phase==='descent'||s.phase==='ascent'||localTerrain(s))) this.ground=createTerrain(siteFor(s),s.solarCuts);
    else this.ground?.setCuts(s.solarCuts);
  }

  // Same planet-fixed relief, sun and parent-body sky on either side of
  // the local navigation gate. SpaceView retains its own foreground pass.
  remoteSky(s:SpeeState,camera:T.PerspectiveCamera,dt:number){
    const log=s.space!,h=helm(log),bodyId=log.body!;
    const site:Site={...h,bodyId,id:'',name:profile(bodyId).id,biome:'ice',fictional:false};
    const height=h.altitude,jd=missionJD(s);
    const close=mappedBody(bodyId)&&height<FAR_SURFACE;
    this.other.render(dt,height,site,jd,camera,close&&height<=NEAR_SURFACE);
    if(close){
      this.relief??=new RemoteTerrain();
      // Project even the last centimetres of the orbital pass into the
      // exact rounded map frame used by the local collision solver.
      const origin=worldSite(bodyId,h.lat,h.lon)!;
      const offset=berthOffset(h,{...h,...origin,heading:0},bodyId);
      const turn=meridianTurn(origin,h);
      const pos=camera.position.clone(),q=camera.quaternion.clone();
      try{
        camera.position.applyAxisAngle(T.Object3D.DEFAULT_UP,turn);
        camera.position.x+=offset.x;camera.position.z+=offset.z;
        camera.position.y+=offset.y-height;
        camera.rotateOnWorldAxis(T.Object3D.DEFAULT_UP,turn);
        this.relief.render(this.renderer,camera,origin,jd,height,s);
      }finally{
        camera.position.copy(pos);camera.quaternion.copy(q);camera.updateMatrixWorld();
      }
    }
  }

  private scout(s:SpeeState,moving:boolean) {
    const actor=this.eva?(this.suited??=createHunter(true)):(this.hunter??=createHunter(false,this.hunterId));
    if(!this.eva){
      become(actor,this.hunterId,this.dress);wearTrophies(actor,this.pieces.filter(p=>p.worn));
      const k=s.survivor?.mask;
      if(k){
        unmask(actor,Math.max(maskGesture(k).off,s.phase==='foot'&&!s.mask?1:0));

      }
    }
    if (!actor.parent) this.scene.add(actor);
    if(this.eva) showSamples(actor,s.samples);
    actor.visible=true;
    actor.position.copy(s.player);
    actor.rotation.y=-s.yaw;
    animateHunter(actor,s.time,moving,s.cloak,4.4);
    if(!this.eva)this.plate.update(actor,s.survivor?.mask,p=>{
      const m=this.ground;
      if(!m||m.site.id!==s.siteId||!isOutside(s))return;
      const at=droppedAt(m,p);
      if(!at||Math.hypot(s.player.x-at.x,s.player.z-at.z)>125)return;
      const {x,y,z,yaw}=at,r=.12;
      const normal=new T.Vector3(m.floor(x-r,z)-m.floor(x+r,z),2*r,m.floor(x,z-r)-m.floor(x,z+r)).normalize();
      return {pos:new T.Vector3(x,y,z),yaw,normal};
    });
    return actor;
  }

  private walk(s:SpeeState,moving:boolean,hangar:boolean) {
    const actor=this.scout(s,moving);
    const p=s.player, cam=this.camera;
    cam.rotation.set(s.pitch,-s.yaw,0,'YXZ');
    cam.position.set(p.x,p.y+1.86,p.z);
    const forward=cam.getWorldDirection(new T.Vector3());
    // At sampling range the helmet would hide the deposit. Offset the EVA
    // view over the right shoulder and aim it at the centre of the work area.
    const shoulder=this.eva?.29*Math.min(1,cam.aspect):0;
    const dx=Math.cos(s.yaw)*shoulder-forward.x, dz=Math.sin(s.yaw)*shoulder-forward.z;
    // Probe the camera arm, including the space behind the character at the ramp.
    let length=0;
    for (let d=.15;s.third && d<4.2;d+=.15) {
      const x=p.x+dx*d,z=p.z+dz*d,y=p.y+1.86+(.21-forward.y)*d;
      const {beam,height}=this.spec.dimensions;
      if (hangar ? (z>20.04||p.z>19.4?clanBlocked(x,z,.24,s.shipLife,!!s.underway)||y>clanRoof(x,z)||y<.25:z>(Math.abs(x)>3.5?19.45:20.04)||hangarBlocked(x,Math.min(z,19),this.spec)||z<6.8 && Math.abs(x)<beam/2+.5||y<.25) :
        (Math.abs(x-s.ship.x)<beam/2+.5 && Math.abs(z-s.ship.z)<Math.max(7,-this.spec.silhouette.sections[0].z) && y>s.ship.y-.2 && y<s.ship.y+height+.2 ||
          s.insertion==='pod' && Math.hypot(x-s.zone.x,z-s.zone.z)<1.76 && y<s.zone.y+3.9 ||
          this.ground!.blocked(x,z,y-1.6)||y<this.ground!.floor(x,z,p.y)+.2)) break;
      length=d;
    }
    actor.visible=length>=1.55 && (!hangar||p.z>6.8||Math.abs(p.x)>this.spec.dimensions.beam/2+.5);
    this.firstPerson=!actor.visible;
    if (actor.visible) {
      cam.position.set(p.x+dx*length,p.y+1.86+(.21-forward.y)*length,p.z+dz*length);
      cam.rotateX(-.11);
      if(shoulder) cam.rotateY(Math.atan2(shoulder*length,length+5));
    }
    return actor;
  }

  private trail(s:SpeeState,yaw:number,clear=1) {
    const cam=this.camera, {x,y,z}=s.ship;
    const orbit=s.phase==='launch'?ORBIT_HEIGHT:s.orbitHeight;
    const h=s.phase==='launch'?orbit:y-s.zone.y;
    const arm=chaseArm(cam.aspect,clear,h,orbit,releaseHeight(destination(s),s.insertion));
    const distance=arm.length*Math.cos(arm.elevation);
    cam.position.set(x-Math.sin(yaw)*distance,y+2+arm.length*Math.sin(arm.elevation),z+Math.cos(yaw)*distance);
    cam.lookAt(x,y+2+arm.aim,z);
    this.firstPerson=false;
  }

  private fly(s:SpeeState,yaw:number) {
    const {x,y,z}=s.ship;
    const flying=s.phase==='flight', landing=s.phase==='landing';
    const cam=this.camera;
    if (!s.third&&(flying||landing||s.phase==='landed'||s.phase==='descent'||s.phase==='ascent')) {
      this.firstPerson=true;
      const craft=this.ship!;
      cam.position.copy(pilotEye(this.spec)).applyQuaternion(craft.quaternion).add(craft.position);
      cam.quaternion.copy(craft.quaternion);
      cam.rotateX(flying?T.MathUtils.clamp(s.pitch*.48,-.146,.01):-.095);
    } else if(s.phase==='descent'||s.phase==='ascent') {
      this.trail(s,yaw);
    } else {
      this.firstPerson=false;
      const landingView=landing||s.phase==='landed';
      const clearance=y-this.ground!.height(x,z);
      const close=landingView?1-T.MathUtils.smoothstep(clearance,0,27):0;
      const elevation=flying?T.MathUtils.clamp(-s.pitch+.24,.19,1.44):
        landingView?.54-.28*close:.54+.86*T.MathUtils.smoothstep(y,42,1200);
      const distance=chaseArm(cam.aspect,1,0,1,0).length-2.4*close;
      const angle=yaw;
      cam.position.set(x-Math.sin(angle)*distance*Math.cos(elevation),
        y+2+distance*Math.sin(elevation),z+Math.cos(angle)*distance*Math.cos(elevation));
      cam.lookAt(x,y+2+.91*this.pose.speed-.85*close,z);
    }
  }

  // Keep the frame on the load, then widen to show the full paid-out cable.
  // Distances are measured from the payload, independent of the pilot's yaw.
  private deploymentCamera(s:SpeeState,actor?:T.Group) {
    const cam=this.camera, a=s.ship, p=s.player;
    const pod=s.insertion==='pod';
    const portrait=T.MathUtils.clamp(1/cam.aspect,1,1.7);
    this.firstPerson=false;
    const frame=(x:number,y:number,z:number,dx:number,dy:number,dz:number)=>{
      cam.position.set(x+dx*portrait,y+dy*portrait,z+dz*portrait);
      const m=this.ground!;
      cam.position.y=Math.max(cam.position.y,m.height(cam.position.x,cam.position.z)+.6);
      // The load can be clear while the camera arm cuts across the viaduct.
      // Clip the arm against the actual deck, rails and piers in either level.
      if(m.bridge && m.bridge.occludes({x,y,z},cam.position)) {
        const pivot=new T.Vector3(x,y,z),probe=new T.Vector3();
        let lo=0,hi=1;
        for(let i=0;i<8;i++) {
          const t=(lo+hi)*.5;
          probe.lerpVectors(pivot,cam.position,t);
          if(m.bridge.occludes(pivot,probe)) hi=t; else lo=t;
        }
        const pad=.22/Math.max(.22,pivot.distanceTo(cam.position));
        cam.position.lerp(pivot,1-Math.max(.015,lo-pad));
      }
      cam.lookAt(x,y,z);
    };
    if(s.phase==='release') {
      frame(a.x,a.y+.3,a.z+2.7,6,2,13);
    } else if(s.phase==='fall') {
      const high=T.MathUtils.smoothstep(p.y-s.zone.y,6,80);
      if(pod&&!s.third){
        this.firstPerson=true;
        cam.position.set(p.x,p.y+1.96,p.z-.14);
        cam.rotation.set(s.pitch,-s.yaw,0,'YXZ');
      }else if(!s.third&&actor) {
        this.firstPerson=true;
        actor.visible=false;
        cam.position.set(p.x,p.y+1.67,p.z);
        cam.rotation.set(-.35-.85*high,-s.yaw,0,'YXZ');
      } else {
        const radius=pod?7.2:4.7;
        const tilt=.17+high*.88;
        frame(p.x,p.y+(pod?1.69:.92),p.z,.26*radius,radius*Math.sin(tilt),radius*Math.cos(tilt));
      }
    } else if(s.phase==='opening') {
      frame(s.zone.x,s.zone.y+1.67,s.zone.z,1.6,1.32,6.1);
    } else if(s.phase==='board'||s.phase==='disembark') {
      if(!s.third&&actor) {
        this.firstPerson=true;
        actor.visible=false;
        cam.position.set(p.x,p.y+1.86,p.z);
        cam.rotation.set(-.16,-s.yaw,0,'YXZ');
      } else {
        const base=pod?s.zone:a;
        const outside=s.phase==='board'?1-s.progress:s.progress;
        frame(p.x,p.y+1.14,p.z,(pod?1.5:.6)+1.4*outside,1.18,
          Math.max(4.2,base.z+(pod?6.7:11)-p.z));
      }
    } else {
      const separation=Math.hypot(p.x-a.x,p.z-a.z-SOCKET,a.y-p.y);
      const far=T.MathUtils.smoothstep(separation,20,45);
      const focus=.5+.5*far;
      const span=Math.min(23,separation)*(1-far);
      const grip=s.phase==='winch'?T.MathUtils.smoothstep(s.progress,.22,.46)*
        (1-T.MathUtils.smoothstep(s.progress,.54,.73)):0;
      const focusY=T.MathUtils.lerp(p.y,a.y+3,focus);
      const rigHeight=pod?3.56:1.55;
      frame(T.MathUtils.lerp(p.x,a.x,focus),T.MathUtils.lerp(focusY,p.y+rigHeight,grip),
        T.MathUtils.lerp(p.z,a.z,focus*(1-grip)),
        T.MathUtils.lerp(5+3*far,pod?2.45:1.9,grip),1+4*far,
        T.MathUtils.lerp(12+.58*span,pod?3.63:2.5,grip));
    }
  }

  private local(s:SpeeState,moving:boolean,id:string,controls?:Stick) {
    const craft=this.craft;
    const deployment=this.deployment??=new Deployment(this.scene);
    if(!craft.parent) this.scene.add(craft);
    const {phase,player:p,ship:a,zone}=s;
    const pod=s.insertion==='pod', fall=phase==='fall', winch=phase==='winch', recall=phase==='recall';
    const transit=phase==='disembark'||phase==='board';
    const inAir=phase!=='landing'&&phase!=='landed'&&!(s.insertion==='ship'&&(transit||phase==='foot'));
    const arc=trajectory(s);
    const guided=phase==='descent'||phase==='ascent';
    const target=sitePosition(siteFor(s),{...a,y:0});
    const course=arc?arcHeading(arc.point,target,phase==='ascent'&&!s.abort):Math.PI/2;
    const final=s.insertion==='ship'&&phase==='descent'?Math.PI:0;
    const align=T.MathUtils.smoothstep(a.y-zone.y,releaseHeight(id,s.insertion),
      Math.max(releaseHeight(id,s.insertion)+1,profile(id).interfaceHeight*.92));
    const yaw=phase==='flight'||phase==='landing'?s.yaw:guided?T.MathUtils.lerp(final,course,align):0;
    // A winched pilot moves over the aft sill after the physics handoff. The
    // short walk is relative to the moving airframe, also on a mid-ascent load.
    const stowing=phase==='ascent'&&!pod&&s.visited&&s.elapsed<1.65&&
      Math.abs(p.z-a.z-SOCKET)<.01&&Math.abs(p.x-a.x)<.01;
    craft.visible=true;
    craft.position.copy(a);
    const level=this.ground!.height(a.x,a.z);
    const clearance=a.y-level;
    this.pose.sample(s.time,yaw,s.vx,s.vz,phase==='flight'?clearance:0);
    const nose=guided?Math.max(-.26,Math.min(.18,s.vertical/2600)):0;
    craft.rotation.set(this.pose.pitch+nose,-yaw,this.pose.roll,'YXZ');
    const mapped=roaming(s);
    if(mapped&&(phase==='flight'||phase==='landing'||phase==='landed')){
      remoteCamera(s,this.ground!,this.camera,craft);
      this.firstPerson=!s.third;
    }
    const world=this.eva?profile(id):undefined;
    const air=world?worldAir(id,fall?p.y:a.y):undefined;
    const retrieval=s.visited&&Math.abs(p.z-a.z-SOCKET)<.01&&Math.abs(p.x-a.x)<.01;
    const low=phase==='landing'||phase==='flight'||phase==='ascent'&&!retrieval&&s.insertion==='ship';
    const config=landingConfiguration(low?clearance:inAir?26:0);
    const powered=['flight','landing','descent','ascent'].includes(phase);
    const brake=vehicle[fall?s.insertion:'ship'].brake;
    const thrust=(air||fall&&pod)&&s.thrust<0?Math.max(-1,s.thrust/brake):
      T.MathUtils.clamp(s.thrust/((air?.gravity??9.81)+brake),0,1);
    const velocity={x:s.vx,y:s.vertical,z:s.vz};
    const manual=phase==='flight'&&!s.auto&&controls;
    // Mapped flight actively arrests residual speed on stick release.
    const jets=manual?deckJets({...manual,lift:0},craft.quaternion,s.yaw,thrust,mapped?velocity:undefined):undefined;
    const cruise=phase==='flight'?jets?.cruise??this.pose.drive:
      guided?.38+.48*Math.min(1,Math.abs(s.vertical)/850):0;
    const lift=powered?jets?.thrust??thrust:inAir?.37:0;
    const axial=signedDrive(cruise,phase==='flight'&&!jets?this.pose.brake:0);
    const power=Math.min(1,Math.hypot(lift,axial,jets?.side??0));
    setShipFlying(craft,inAir,stowing,true,config,this.rotor.sample(s.time,axial,lift),jets);
    const surface=fall?zone:{x:a.x,y:level,z:a.z};
    const f:DeploymentFrame={
      time:s.time, dust:surface,
      latched:winch?T.MathUtils.smoothstep(s.progress,.456,.5):1,
      environment:world&&air?{vacuum:world.vacuum,ground:world.ground,gravity:air.gravity,density:air.density}:undefined,
      ship:{model:craft,thrust:lift,velocity:powered?velocity:undefined,
        cruise:axial,side:jets?.side},
    };
    const attached={x:a.x,y:a.y-(pod?3.45:1.75),z:a.z+SOCKET};
    const carried=phase==='release'||phase==='descent'||phase==='ascent';
    const height=this.ground!.height;
    if(fall||winch||pod&&!carried) {
      const base=fall||winch?p:zone;
      // A deck pickup projects onto the deck instead of the road below.
      const bridge=this.ground!.bridge;
      const surfaceHeight=bridge?.onDeck(zone.x,zone.z,zone.y)?bridge.deckY:height;
      f.landing={ground:zone,height:surfaceHeight,size:pod?3:1.62,clearance:base.y-zone.y,active:fall||winch};
    } else if(s.insertion==='ship'&&(!inAir||phase==='ascent'&&!retrieval)) {
      f.landing={ground:surface,height,size:footprintRadius(this.spec),clearance,active:phase==='landing'||phase==='ascent'};
    }
    if(pod) {
      const position=carried?attached:fall||winch?p:zone;
      const open=phase==='opening'?s.progress:recall?1-T.MathUtils.smoothstep(s.progress,0,.22):
        transit||phase==='foot'?1:0;
      f.pod={position,open,thrust:fall?thrust:0,velocity:fall||carried&&powered?velocity:undefined};
      if(carried) f.hook={...position,y:position.y+3.76};
    }
    let actor:T.Group|undefined;
    if(phase==='foot') {
      actor=this.walk(s,moving,false);
      if(s.insertion==='drop') f.hunter={model:actor,pose:'walk',thrust:0};
    } else if(transit) {
      actor=this.scout(s,true);
    } else if(!pod&&(fall||winch||recall||phase==='release'||stowing)) {
      actor=this.scout(s,stowing&&s.elapsed>.8);
      const latch=phase==='release'||stowing;
      const lifted=phase==='release'||winch&&s.progress>=.5||stowing&&s.elapsed<.8;
      if(winch) actor.rotation.y*=1-T.MathUtils.smoothstep(s.progress,.72,1);
      if(latch) {
        actor.position.copy(attached);
        actor.rotation.y=0;
        if(stowing) {
          actor.position.y+=2.75*T.MathUtils.smoothstep(s.elapsed,0,.8);
          actor.position.z-=2.55*T.MathUtils.smoothstep(s.elapsed,.8,1.65);
        }
      }
      f.hunter={model:actor,pose:fall?(thrust>.92?'brake':'fall'):lifted?'lift':'walk',
        thrust:fall?thrust:0,velocity:fall?velocity:undefined};
      if(phase==='release'||stowing&&s.elapsed<.3) {
        f.hook={x:a.x,y:actor.position.y+1.59,z:attached.z+.36};
      }
    }
    if(!pod&&(recall||winch||s.insertion==='drop'&&phase==='foot')) f.beacon=zone;
    if(winch) {
      const t=T.MathUtils.smoothstep(s.progress,0,.5);
      const strap=pod?0:.36;
      const rotation=actor?.rotation.y??0;
      f.hook={
        x:T.MathUtils.lerp(a.x,p.x+strap*Math.sin(rotation),t),
        y:T.MathUtils.lerp(a.y+1,p.y+(pod?3.76:1.59),t),
        z:T.MathUtils.lerp(a.z+SOCKET,p.z+strap*Math.cos(rotation),t),
      };
    }
    if(phase==='release'||isOutside(s)&&phase!=='foot') this.deploymentCamera(s,actor);
    else if(phase!=='foot'&&!mapped) this.fly(s,yaw);
    deployment.update(f);
    if(this.eva&&actor&&!s.cloak&&(phase==='foot'||transit||recall)) {
      // Separate light and mesh so the pilot still sees the beam in first person.
      this.lamp.visible=true;
      actor.children[0].localToWorld(this.lamp.position.set(0,1.197,-.32));
      const pitch=T.MathUtils.clamp(s.pitch-.23,-1.34,.9);
      this.lamp.target.position.set(Math.sin(s.yaw)*Math.cos(pitch),Math.sin(pitch),
        -Math.cos(s.yaw)*Math.cos(pitch)).add(this.lamp.position);
    }
    return {cruise:axial,power};
  }

  render(s:SpeeState,atlas:boolean,dt:number,moving:boolean,controls?:Stick,arms?:import('./exoArsenal').Loadout) {
    const info=this.renderer.info;
    info.autoReset=false;
    info.reset();
    try { this.draw(s,atlas,dt,moving,controls,arms); }
    finally { info.autoReset=true; }
  }

  fit(dt:number) {
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    if (!w||!h) return false;
    // Only the drawing buffer scales on slow devices. Picking, HUD, and
    // geodetic positions stay in CSS pixels and physical metres respectively.
    this.slowFrames=dt>.05?this.slowFrames+1:0;
    this.fastFrames=dt>0&&dt<.022?this.fastFrames+1:0;
    const ratio=this.renderer.getPixelRatio();
    if(this.mode==='auto'&&this.slowFrames>=9 && ratio>.6) {
      this.renderer.setPixelRatio(Math.max(.6,ratio*.8));
      this.slowFrames=0;
    }
    else if(this.mode==='auto'&&this.slowFrames>=9){this.strained=true;this.slowFrames=0;}
    if(this.mode==='auto'&&this.fastFrames>=180 && ratio<this.nativeRatio) {
      this.renderer.setPixelRatio(Math.min(this.nativeRatio,ratio*1.12));
      this.fastFrames=0;
    }
    const size=this.renderer.getSize(this.size);
    if (size.x!==w||size.y!==h) this.renderer.setSize(w,h,false);
    return true;
  }

  private draw(s:SpeeState,atlas:boolean,dt:number,moving:boolean,controls?:Stick,arms?:import('./exoArsenal').Loadout) {
    if(!this.fit(dt))return;
    const {bench}=this;
    if(this.benchView&&(this.benchView.work.piece.id!==bench?.piece.id||this.benchView.work.step!==bench.step)){this.benchView.dispose();this.benchView=undefined;}
    if(bench){const v=this.benchView??=new ExoBenchView(bench,this.hunterId);v.update(bench,Math.min(.05,dt),this.still.matches);v.render(this.renderer);return;}
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    const launching=s.phase==='launch';
    const docking=s.phase==='docking';
    const hangar=launching||['hangar','cockpit','docking'].includes(s.phase);
    const high=!localTerrain(s)&&(s.phase==='descent'||s.phase==='ascent');
    const jd=missionJD(s), site=siteFor(s), id=bodyId(site);
    const mapped=roaming(s);
    if(!mapped)this.relief?.hide();
    this.eva=!hangar&&id!=='earth';
    this.lamp.visible=false;
    this.firstPerson=false;
    if (atlas||(!hangar&&!high&&!localTerrain(s))) {
      this.deployment?.hide();
      const arc=trajectory(s);
      const height=s.ship.y+(this.ground?.elevation?.originMSL??0);
      const altitude=atlas||s.phase==='orbit'?undefined:height;
      if(id==='earth') this.orbit.render(dt,altitude,arc?.point??site,jd);
      else this.other.render(dt,altitude,arc?{...site,...arc.point}:site,jd);
      return;
    }
    const cam=this.camera;
    const height=isOutside(s)?s.player.y:s.ship.y;
    cam.aspect=w/h;
    // At altitude, keep sub-metre shorelines distinct in a 24-bit depth buffer.
    const cockpit=!s.third&&['flight','landing','landed','descent','ascent'].includes(s.phase);
    cam.near=hangar||height<50||s.phase==='fall'&&!s.third&&s.insertion==='pod'?.04:cockpit?.12:T.MathUtils.clamp(height/200,.12,2);
    if(docking)cam.near=T.MathUtils.clamp(-s.ship.z/100,.09,2);
    cam.far=docking||launching?2200:hangar||high?300:height>1000?120000:6000;
    cam.updateProjectionMatrix();
    this.plate.hide();
    if(this.hunter) this.hunter.visible=false;
    if(this.suited) this.suited.visible=false;
    const craft=this.craft;
    if(!craft.parent) this.scene.add(craft);
    const arrival=docking?dockingPose(s.progress,capture(s)):undefined;
    const lens=docking?dockingCamera(s.progress,cam.aspect,capture(s),this.spec):undefined;
    const bay=arrival??bayPose(launching?s.progress:0);
    const carrier=s.space?.free?s.space.carrier:undefined;
    if(hangar||high){
      this.surface?.dispose();this.surface=undefined;
      this.room??=new Hangar(this.scene,this.orbit.bayMaps,this.spec);
      this.room.departure(bay.z,bay.shadow,high,bay.clamps);
      this.room.update(s.time,jd,carrier??site,docking);
    }
    let engine;
    if (hangar) {
      this.deployment?.hide();
      craft.visible=true;
      craft.position.set(bay.x,bay.y,bay.z);
      craft.rotation.set(bay.pitch,arrival?.yaw??0,arrival?.roll??0,'YXZ');
      const cruise=arrival?signedDrive(arrival.cruise,arrival.brake):bay.velocity?bay.power*(s.abort?-.68:.68):0;
      const thrust=bay.power*.56;
      setShipFlying(craft,(launching||docking)&&bay.power>0,false,true,bay,this.rotor.sample(s.time,cruise,thrust));
      if(launching||docking) {
        if(lens){
          cam.position.set(lens.x,lens.y,lens.z);
          cam.lookAt(lens.lookX,lens.lookY,lens.lookZ);
        }else this.trail(s,0,bay.clear);
        this.deployment??=new Deployment(this.scene);
        const direction=s.abort?-1:1;
        const velocity=arrival?{x:direction*arrival.vx,y:direction*arrival.vy,z:direction*arrival.velocity}:
          {x:0,y:0,z:-direction*bay.velocity};
        this.deployment.update({time:s.time,ship:{model:craft,thrust,cruise,velocity},
          dust:bay.z>-12?{x:bay.x,y:0,z:bay.z}:undefined});
      }else if (s.phase==='cockpit') {
        this.firstPerson=true;
        // Cockpit.update interpole de l'allée à l'œil de cette coque.
      } else this.walk(s,moving,true);
      if(s.phase==='hangar')this.room!.enter(s.player,s.time,cam,h*this.renderer.getPixelRatio(),()=>new ClanRooms(),s.watch,s.shipLife,!!s.underway,arms,s.bay,this.orbit.bayMaps.noise);
      if(this.pieces.length||this.shelf){(this.shelf??=new PieceShelf(this.room!.root,wallBays)).update(this.pieces);}
      this.prizes.update(this.room!.root,s.provinces?.trails);
      if(this.takes.length||this.wall){
        this.wall??=new TrophyWall(this.room!.root);
        this.wall.update(this.takes,s.time,cam,s.phase==='hangar'&&atTrophyWall(s.player),this.still.matches,!!s.provinces?.motors?.ledger.trophyHallRefit);
      }
    } else {
      this.prepare(s);
      if(!high){
        this.prizes.dispose();this.wall?.dispose();this.wall=undefined;this.shelf?.dispose();this.shelf=undefined;this.room?.dispose();this.room=undefined;
        if(mapped){
          this.relief??=new RemoteTerrain();
          this.relief.foreground(this.scene,s,this.ground!,new T.Vector3().copy(surfaceSun(site,jd)));
        }else this.surface??=new Terrain(this.scene,site,this.ground!);
      }
      engine=this.local(s,moving,id,controls);
      this.surface?.update(s.time,cam,s.thermal,surfaceSun(site,jd),s.samples,jd,s);
    }
    const seated=s.phase==='cockpit'||cockpit;
    if(seated||hangar&&s.player.z<5) this.instruments??=new Cockpit(craft,this.spec);
    this.instruments?.update(s,cam.aspect,seated,hangar?undefined:this.ground,this.pose,cam,engine);
    // Inside the bay a longer boom would put the eye behind the aft wall.
    // Widen the lens for the wingtips until the camera itself clears the hatch.
    const width=this.spec.dimensions.beam/2+.5;
    const extra=launching?Math.max(0,2*Math.atan(width/(10.5*cam.aspect))*180/Math.PI-64):0;
    const widen=launching?Math.min(79,extra)*(1-bay.clear):0;
    if(mapped){
      if(!['flight','landing','landed'].includes(s.phase)){cam.fov=64;cam.updateProjectionMatrix();}
      const m=this.ground!,agl=Math.max(.08,cam.position.y-m.height(cam.position.x,cam.position.z));
      this.other.render(dt,agl,site,jd,cam,true);
      this.relief!.render(this.renderer,cam,site,jd,agl,s,m);
      const clear=this.renderer.autoClear,bg=this.scene.background;
      try{
        this.renderer.autoClear=false;
        // Preserve the relief depth in walking range so a ridge masks
        // samples and stones on its far side.
        if(agl<120){cam.near=.04;cam.far=2_000_000;cam.updateProjectionMatrix();}
        else this.renderer.clearDepth();
        this.scene.background=null;
        this.renderer.render(this.scene,cam);
      }finally{this.renderer.autoClear=clear;this.scene.background=bg;}
      return;
    }
    const fov=lens?.fov??64+widen+(s.phase==='flight'?(s.third?7:2)*this.pose.speed:0);
    if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
    // Behind the sealed bulkhead there is no portal to space. Avoid
    // drawing the entire planet, bay craft and sky just to cover them.
    if(s.phase==='hangar'&&s.player.z>clanDeck.gate.z&&(s.underway||!gateOpening(s.player))){
      craft.visible=false;
      this.renderer.render(this.scene,cam);
      return;
    }
    if(hangar||high){
      const target=sitePosition(site,{...s.ship,y:0});
      if(hangar&&this.kindled--<=0){this.kindled=40;kindle(this.scene);}
      const framed=hangar&&this.finish.begin(this.renderer,this.tier);
      if(hangar){
        // The bay faces along the actual insertion track. Convert the deck
        // camera's local bearing into the same east/up/south basis as flight.
        const pad=launching?s.zone:this.ground?.pad;
        const to=id==='earth'?sitePosition(site,{x:pad?.x??0,z:(pad?.z??0)-(s.insertion==='ship'?0:SOCKET),y:0}):{lat:0,lon:0};
        const berth=carrier??orbitArc(to,ORBIT_HEIGHT,1,s.visited).point;
        const heading=carrier?.heading??arcHeading(berth,to,s.visited);
        const sky=this.backgroundCamera;
        sky.fov=cam.fov;
        sky.quaternion.setFromAxisAngle(T.Object3D.DEFAULT_UP,-heading).multiply(cam.quaternion);
        const host=s.space?.free&&s.space.carrierBody;
        const remote=host&&worldSite(host,berth.lat,berth.lon);
        if(remote)this.other.render(dt,berth.altitude,{...remote,...berth},jd,sky);
        else this.orbit.render(dt,carrier?.altitude??ORBIT_HEIGHT,berth,jd,sky);
      }else{
        const arc=trajectory(s);
        const point=arc?.point??target;
        const level=arc?.height??height+(this.ground?.elevation?.originMSL??0);
        if(id==='earth')this.orbit.render(dt,level,point,jd,cam);
        else this.other.render(dt,level,{...site,...point},jd,cam);
      }
      const clear=this.renderer.autoClear,bg=this.scene.background;
      try{
        this.renderer.autoClear=false;
        this.renderer.clearDepth();this.scene.background=null;
        this.renderer.render(this.scene,cam);
        if(framed)this.finish.end(this.renderer,{camera:cam,tier:this.tier,time:s.time,lens:false});
      }finally{this.finish.drop(this.renderer);this.renderer.autoClear=clear;this.scene.background=bg;}
      return;
    }
    const transition=['descent','ascent','fall','release'].includes(s.phase);
    const boundary=approachHeight(id);
    if(!transition||height<=(this.eva?boundary*.48:4000)){
      this.renderer.render(this.scene,cam);
      return;
    }
    this.surface!.throughClouds(this.renderer,cam,()=>{
      if(this.eva) {
        const separation=Math.min(boundary*.92,s.zone.y+releaseHeight(id,s.insertion));
        const coverage=s.insertion==='ship'?1:T.MathUtils.smoothstep(height,separation,boundary*.99);
        this.other.renderTransition(height,site,jd,coverage,cam);
      }else{
        const coverage=s.insertion==='pod'?
          .05+.95*T.MathUtils.smoothstep(height-s.zone.y,vehicle.pod.release,19500):1;
        this.orbit.renderClouds(height,jd,site,coverage);
      }
    });
  }

  dispose() {
    this.plate.dispose();this.orbit.dispose();this.other.dispose();this.lamp.dispose();
    this.instruments?.dispose();
    this.benchView?.dispose();this.prizes.dispose();this.wall?.dispose();this.wall=undefined;this.room?.dispose();this.surface?.dispose();this.deployment?.dispose();this.relief?.dispose();
    this.scene.traverse(obj=>{
      if(obj instanceof T.Mesh) {
        obj.geometry.dispose();
        for(const m of [obj.material].flat()) m.dispose();
      }
    });
    this.scene.clear();
    releaseVerdant();
    this.finish.dispose();this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
