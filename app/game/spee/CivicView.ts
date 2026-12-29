import * as T from 'three';
import {METRE as U,byDoor} from './civicDoors';
import {roomLayout} from './civicFixtures';
import {chamberCamera} from './civicCamera';
import {chamberArt,chamberHeight,roomMetal} from './civicStone';
import {tableFor,warmth,type TableTalk} from './civicHospitality';
import {setting,raiseCup} from './civicCup';
import {turn,type Chamber} from './civicWalk';
import {lodgePose,guestList} from './regionalTravels';
import {localHall,provinceOf} from './regionalHouse';
import {keepsakes,disposeBoard} from './regionalKeepsakes';
import {figures} from './FigureStream';
import {humanFromFar} from './VillageView';
import {consul} from './civicInquiry';
import {HOMEWORLD_NPC_ROLES_V72,type HomeworldCivilianRoleV72 as Role} from '../systems/homeworldIdentityV72';
import {civilHeight,residentBody,setAttributePose,villageRole} from './civicCostumes';
import {animateHunter} from './models';
import {become,unmask,yautja} from './yautjaHunter';
import {dressView} from './yautjaFittings';
import {hunterLook} from './yautjaRoster';
import type {SpeeState} from './simulation';
import type {ExoTake} from './exoTrophies';
import type {HomeworldInteriorV64 as Room} from '../systems/homeworldInteriorsV64';

function roleOf(id:string,role?:Role):Role{
  const actor=consul(id);
  return actor?HOMEWORLD_NPC_ROLES_V72[actor.id]:role??'guard';
}
type Actor={x:number;z:number;id:string;role:ReturnType<typeof roleOf>;pose:number;turn:number;facing:number;body?:T.Group;standIn?:T.Group};
function inhabitants(r:Room):Actor[]{
  return roomLayout(r).people.map((p,i)=>{
    const facing=p.facing?-p.facing*Math.PI*.51:Math.atan2((p.x-r.width/2)*.28,p.y-r.depth);
    return {x:p.x*U,z:p.y*U,id:p.id,role:roleOf(p.id,p.role),
      pose:1.425*i,turn:facing,facing};
  });
}
function key(color:number,level:number,x:number,y:number,z:number){
  const light=new T.DirectionalLight(color,level);light.position.set(x,y,z);return light;
}

function castShadow(){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.023,.018,.012,.82*pow(max(0.,1.-dot(v,v)),2.));}',
  });
  return new T.Mesh(new T.PlaneGeometry(1.81,1.13).rotateX(-Math.PI/2),m);
}

/** One room at a time, with its own short-range depth precision. The
 * exterior stays resident. A single rig may join the scene each frame. */
export class CivicView{
  private readonly camera=new T.PerspectiveCamera(64,1,.047,66);
  private readonly scene=new T.Scene();
  private room?:Room;
  private residents:Actor[]=[];
  private readonly warm=new T.PointLight(0xffa151,10,9);
  private readonly personal=new T.PointLight(0xe4f7ff,1.4,4);
  private readonly feet=castShadow();
  private hero?:T.Group;
  private stride=0;
  conversation?:string;
  private gesture=0;
  table?:TableTalk;
  private serving?:ReturnType<typeof raiseCup>;
  private toCup=0;
  private still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined;
  private idle=0;
  private build(room:Room,takes:readonly ExoTake[]){
    this.room=room;
    const w=room.width*U,d=room.depth*U,h=chamberHeight(room);
    this.scene.background=new T.Color(0x181114);
    this.scene.fog=new T.FogExp2(0x493633,.028);
    this.scene.add(chamberArt(room,takes),this.feet,
      new T.HemisphereLight(0xffe6ca,0x897262,1.46),
      key(0xffd69a,2.1,2.9,6.1,3.8),key(0x90d6f1,1.09,-2.8,1.3,-4.2),
      this.personal,this.warm);
    const overhead=new T.PointLight(roomMetal(room),h*h*.95,Math.min(w,d)*1.23);
    overhead.position.set(w*.5,h*.78,d*.38);this.scene.add(overhead);
    const lamp=roomLayout(room).objects.find(a=>a.kind==='resin-lantern');
    this.warm.position.set(lamp?(lamp.left+lamp.right)*U*.5:w*.24,1.74,lamp?(lamp.top+lamp.bottom)*U*.5:d*.71);
    this.residents=inhabitants(room);this.feet.visible=false;
  }
  private lodgers=new Map<string,Actor>();
  private display?:ReturnType<typeof keepsakes>;
  private host(s:SpeeState,room:Room){
    const b=s.provinces!,r=b.trips[b.inside!.id]!.run;
    const d=this.display,id=provinceOf(room)?.home;
    if(id&&(!d||d.book!==b.house||d.scenes!==b.scenes||d.condition!==b.life.rooms[id]?.threshold)){
      if(d)disposeBoard(d.board);
      this.display=keepsakes(b,id,roomMetal(room));
      this.scene.add(this.display.board);
    }
    const flame=this.display?.flame;
    if(flame)flame.intensity=this.still?.matches?3.8:3.85+.22*Math.sin(5.3*s.time)+.17*Math.sin(7*s.time);
    const people=roomLayout(room).people;
    for(const n of this.residents)if(n.body)n.body.visible=false;
    people.length=this.residents.length=0;
    for(const v of guestList(b,r)){
      if(!v.inside)continue;
      const id=v.residentId,x=v.x*U,z=v.y*U;
      const role=villageRole(id);
      const n=this.lodgers.get(id)??{x,z,id,role,pose:1,turn:Math.PI,facing:Math.PI};
      n.x=x;n.z=z;
      if(n.body){n.body.position.set(x,0,z);n.body.visible=true;}
      this.lodgers.set(id,n);
      people.push({id,x:v.x,y:v.y,facing:0,label:v.label,role});
      this.residents.push(n);
    }
  }
  private wear(s:SpeeState,p:Chamber,moving:boolean,dt:number){
    const q=s.survivor,look=q?.hunter,outfit=q&&dressView(q);
    if(this.hero)become(this.hero,look,outfit);
    const g=this.hero??=yautja(look,outfit);
    if(!g.parent)this.scene.add(g);
    this.stride+=dt*(moving?1.09:.93);
    this.feet.position.set(p.x,.012,p.z);this.feet.rotation.y=-p.yaw;
    g.visible=this.feet.visible=true;
    g.position.set(p.x,0,p.z);g.rotation.y=-p.yaw;
    animateHunter(g,this.stride,moving,false,moving?2.55:0);
    const unit=q?.mask.unit,plate=g.userData.faceplate as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined;
    unmask(g,unit?.location==='worn'?0:1);
    if(plate){plate.visible=!!unit&&unit.location!=='ground';plate.material.userData.shellWear.value=1-(unit?.condition??100)/100;}
    g.getObjectByName('planet-neck')!.rotation.x=p.pitch*.47;
  }
  private live(time:number,dt:number,x:number,z:number){
    let built=false;
    const range=(q:Actor)=>Math.hypot(x-q.x,z-q.z);
    const people=this.residents.sort((a,b)=>range(a)-range(b));
    for(let i=0;i<people.length;i++){
      const n=people[i];
      if(!n.body){
        const ready=figures.request({role:n.role},this.conversation===n.id?0:range(n));
        if(built||!ready){
          if(!n.standIn){
            const proxy=n.standIn=humanFromFar(),h=civilHeight(n.role);
            proxy.position.set(n.x,0,n.z);proxy.rotation.y=n.facing;
            proxy.scale.set(.93*h,h,.93*h);this.scene.add(proxy);
          }
          continue;
        }
        if(n.standIn){
          n.standIn.removeFromParent();disposeBoard(n.standIn);n.standIn=undefined;
        }
        n.body=residentBody(n.role);
        this.scene.add(n.body);n.body.position.set(n.x,0,n.z);
        built=true;
      }
      const g=n.body,v=range(n),target=v<4.2?Math.atan2(n.x-x,n.z-z):n.facing;
      const speaking=this.conversation===n.id||!!this.table&&this.room&&tableFor(this.room)?.host.id===n.id;
      n.turn+=turn(target-n.turn)*(1-Math.exp(-dt*(speaking?9:5.7)));
      g.rotation.y=n.turn;
      // Preserve the nearest speaker in full. Other faces retain their
      // gestures, with at most two at the intermediate geometry level.
      const locks=g.userData.live.head.locks;
      if(locks)locks.far=i===0&&v<5.4?v:i<3&&v<10.5?13:33;
      animateHunter(g,time+n.pose,false,false);setAttributePose(g,n.role);
      g.getObjectByName('planet-neck')!.rotation.x=speaking?.025+.08*Math.sin(time*2.7):v<3?.05:.07*Math.sin(time*.6+n.pose);
      if(speaking){
        const beat=Math.pow(.5+.5*Math.sin(time*2.11),2)*.49;
        g.getObjectByName('elbow1')!.rotation.x=.12+beat;
        g.getObjectByName('shoulder1')!.rotation.z=.22+beat*.31;
      }
    }
  }
  render(renderer:T.WebGLRenderer,s:SpeeState,takes:readonly ExoTake[],third:boolean,moving:boolean,dt:number){
    const p=s.civic?.inside??lodgePose(s)!;
    const room=this.room??(s.provinces?.inside?localHall(s):byDoor.get(p.room)!.room);
    if(!this.room)this.build(room,takes);
    if(s.provinces?.inside)this.host(s,room);
    const c=this.camera,w=renderer.domElement.width,h=renderer.domElement.height;
    const q=this.conversation&&room.points.find(v=>v.pointId===this.conversation);
    const meal=this.table,seat=meal&&tableFor(room),height=hunterLook(s.survivor?.hunter).height;
    const reduced=!!this.still?.matches;
    const glow=warmth(s,reduced);
    this.gesture=q||seat?reduced?1:Math.min(1,this.gesture+dt*4.4):0;
    if(q||seat)this.idle+=dt;
    const bob=reduced?0:moving?.021*Math.sin(s.time*12):.004*Math.sin((s.time+this.idle)*2.1)*(glow?.breathGain??1);
    const eye=chamberCamera(p,room,!q&&!seat&&third,height,w/Math.max(1,h),bob);
    if(this.serving)this.serving.cup.visible=false;
    const target=meal?.elapsed===undefined?0:1;
    this.toCup=reduced?target:this.toCup+(target-this.toCup)*(1-Math.exp(-dt*5.4));
    c.aspect=w/Math.max(1,h);c.fov=c.aspect<.82?72:64;c.updateProjectionMatrix();
    if(seat){
      const place=setting(room,p,seat);
      if(!this.serving){
        if(!this.hero){
          this.hero=yautja(s.survivor?.hunter,s.survivor&&dressView(s.survivor));
          this.scene.add(this.hero);
        }
        this.serving=raiseCup(this.hero);this.scene.add(this.serving.cup);
      }
      const rise=Math.max(1.48,height*.712),ease=this.gesture**2*(3-2*this.gesture);
      this.serving.cup.visible=meal.safe;
      this.serving.pose(place,p,rise,meal.elapsed);
      eye.y+=(rise-eye.y)*ease;
      const dx=seat.host.x*U-p.x,dz=seat.host.y*U-p.z;
      const who=this.residents.find(n=>n.id===seat.host.id);
      const chin=who?civilHeight(who.role)*.83:1.75;
      const bearing=Math.atan2(dx,-dz),incline=Math.atan2(chin-eye.y,Math.hypot(dx,dz))-(c.aspect<.95?.27:.12);
      const toward=bearing+turn(place.angle-bearing)*this.toCup;
      const offset=c.aspect>1.3?.30:c.aspect>.95?.40:0;
      eye.yaw+=turn(toward+offset-eye.yaw)*ease;
      const down=Math.atan2(place.height+.14-eye.y,place.range);
      eye.pitch+=(incline+(down-incline)*this.toCup-eye.pitch)*ease;
    }else if(q){
      // A dialogue frames its speaker without changing the saved look.
      const who=this.residents.find(n=>n.id===q.pointId);
      const rise=who?civilHeight(who.role)*.854:q.pointId==='suspect-trophy-point'?1.43:1.28;
      const dx=q.x*U-p.x,dz=q.y*U-p.z;
      const ease=this.gesture**2*(3-2*this.gesture);
      const offset=c.aspect>1.3?.185:c.aspect>.95?.29:0;
      const bearing=Math.atan2(dx,-dz)+offset;
      eye.yaw+=turn(bearing-eye.yaw)*ease;
      eye.pitch+=(Math.atan2(rise-eye.y,Math.hypot(dx,dz))-(c.aspect<.95?.25:.05)-eye.pitch)*ease;
    }
    c.rotation.set(eye.pitch,-eye.yaw,0,'YXZ');c.position.set(eye.x,eye.y,eye.z);
    if(eye.body)this.wear(s,p,moving,dt);
    else if(this.hero)this.feet.visible=this.hero.visible=false;
    this.personal.position.copy(c.position);this.personal.position.y+=.38;
    this.warm.intensity=10+12*(glow?.peripheralOpacity??0)+.43*Math.sin(5.3*s.time)+.34*Math.sin(7*s.time);
    this.live(s.time+this.idle,dt,p.x,p.z);
    renderer.render(this.scene,c);
  }
  dispose(){
    const assets=new Set<T.Material|T.BufferGeometry|T.Skeleton>();
    this.scene.traverse(n=>{
      if(n instanceof T.Mesh||n instanceof T.Points){
        assets.add(n.geometry);
        for(const m of Array.isArray(n.material)?n.material:[n.material])assets.add(m);
      }
      if(n instanceof T.SkinnedMesh)assets.add(n.skeleton);
    });
    assets.forEach(a=>a.dispose());
    this.display=undefined;
    this.lodgers.clear();this.scene.clear();this.hero=undefined;this.room=undefined;this.residents=[];this.serving=undefined;
  }
}
