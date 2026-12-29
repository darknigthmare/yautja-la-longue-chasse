import * as T from 'three';
import {mobilityCourseLayout,type MobilityRoute} from '../systems/mobility/course';
import {towPoseV24} from '../systems/mobility/towRigV24';
import type {OwnedMobility} from '../systems/mobility/garageLedger';
import {BIKE,runOwner} from './motorLedger';
import {hitchPreview,thrustOf,watchingTow} from './convoy';
import {drawbar,trailer,trailerGuide,outerYard,yard,serviceVans,supply,yardAt} from './ConvoyYard';
import {figures} from './FigureStream';
import {convoyFrame} from './ConvoyFrames';
import {M,circuit,bearing,padAt,serviceTraffic,frames,type CoursePoint} from './convoyPad';
import {alignFrame,type ExoChart} from './ExoGround';
import type {HoverSeat} from './HunterSpeederModel';
import type {HomeScene} from './exoHomeSession';

const {sin,PI}=Math;
const projection=new T.Matrix4(),rotation=new T.Matrix4().makeRotationY(-circuit.angle);
const euler=new T.Euler(0,0,0,'YXZ');
function release(group:T.Group){
  const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();
  group.traverse(o=>{
    if(o instanceof T.Mesh){
      geos.add(o.geometry);
      for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);
    }
  });
  group.removeFromParent();
  for(const g of geos)g.dispose();
  for(const m of mats)m.dispose();
  group.clear();
}
const light=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,
  depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
function wash(frame:ReturnType<typeof convoyFrame>,id:string){
  const span=frames.get(id)!;
  const rear=light(frame.lamp),fore=light(0xff9b58),down=light(frame.lamp);
  const jets: {mesh:T.Mesh;direction:number}[]=[];
  for(const direction of [1,-1]){
    const radius=direction>0?Math.min(.124,.114*span.width):.049;
    const g=new T.ConeGeometry(radius,1,14,1,true).rotateX(direction*PI*.5).translate(0,0,direction*.5);
    for(const p of direction>0?frame.jets:frame.reverse){
      const mesh=new T.Mesh(g,direction>0?rear:fore);
      mesh.position.copy(p);frame.root.add(mesh);jets.push({mesh,direction});
    }
  }
  const pad=new T.ConeGeometry(span.width*.169,.45,10,1,true);
  for(const p of frame.shoes){
    const puff=new T.Mesh(pad,down);
    puff.position.copy(p);puff.position.y-=.131;frame.root.add(puff);
  }
  const floor=new T.Mesh(new T.PlaneGeometry(span.width*1.63,span.length*1.25).rotateX(-PI/2),
    new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{warm:{value:0},tint:{value:new T.Color(frame.lamp)}},
      vertexShader:`varying vec2 tile;
        void main(){tile=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 tile;
        uniform vec3 tint;uniform float warm;
        void main(){
          vec2 uv=2.*tile-1.;vec2 z=abs(uv)-vec2(.34,.411);
          float lamp=.38*warm*exp(-dot(z,z*vec2(17.,29.)));
          float shade=.591*(1.-smoothstep(.24,1.,length(uv)));
          gl_FragColor=vec4(lamp*tint,max(shade,lamp));
          #include <colorspace_fragment>
        }`}));
  function burn(force:number,active:number,time:number){
    for(const {mesh,direction} of jets){
      const power=direction*force;
      mesh.visible=power>.003;
      mesh.scale.z=.104+Math.max(0,power)*(1+.12*sin(time*48));
    }
    rear.opacity=fore.opacity=.29+Math.abs(force)*.421;
    down.opacity=.099*active;
    floor.material.uniforms.warm.value=active;
  }
  return {burn,floor};
}
function machine(model:string,id:number,owner?:OwnedMobility){
  const art=convoyFrame(model,owner);
  const fx=wash(art,model);
  const root=new T.Group();root.add(art.root,fx.floor);
  return {id,art,root,fx,turn:0,model,owner};
}
type Vehicle=ReturnType<typeof machine>;
function haul(signals:T.Vector4){
  const root=trailer(signals),wreck=convoyFrame(BIKE,undefined,true);
  wreck.root.position.set(.056,.764,.06);
  wreck.root.rotation.set(.071,-.22,.181);
  wreck.levels.set(0,0,0,0);root.add(wreck.root);
  return root;
}
/** A single tangent frame for the static court. The rider and camera use
 * the floating chart directly. Screen rotation cannot evict a parked
 * chassis, traffic or supplies. No permanent resident model outside 500 m. */
export class ConvoyView{
  readonly root=new T.Group();
  private shell?:ReturnType<typeof outerYard>;
  private field?:ReturnType<typeof yard>;
  private cart?:Vehicle;
  private fleet:ReturnType<typeof serviceVans>=[];
  private box?:T.Group;
  private barge?:T.Group;
  private readonly signals=new T.Vector4();
  private cradle?:ReturnType<typeof trailerGuide>;
  private away=0;
  private readonly ground=new T.Group();
  constructor(){this.root.add(this.ground);}
  private prepare(route:MobilityRoute|undefined,priority:number){
    const same=this.field&&this.field.route===route;
    if(same&&this.field!.detailed)return;
    const parts=figures.statue({cast:route??'practice',style:'depot'},priority);
    if(!same||parts){
      const previous=new T.Group();
      for(const unit of this.fleet)previous.add(unit.root);
      release(previous);
      this.fleet=serviceVans(parts??null);
      for(const unit of this.fleet)this.ground.add(unit.root);
    }
    if(same){
      if(parts)this.field!.install(parts);
      return;
    }
    if(this.field)release(this.field.root);
    if(this.box)release(this.box);
    if(this.barge)release(this.barge);
    this.barge=undefined;
    if(this.cradle)release(this.cradle.root);
    this.cradle=undefined;
    if(this.line)this.line.visible=false;
    this.field=yard(route,parts??null);this.ground.add(this.field.root);
    this.box=route==='derelict-haul'?undefined:supply(route);
    if(this.box)this.ground.add(this.box);
  }
  update(home:HomeScene|null|undefined,chart:ExoChart|undefined,player:T.Vector3,
    yaw:number,dt:number,still:boolean,height=0):(HoverSeat&{load?:T.Vector3})|undefined{
    this.root.visible=false;
    const k=home?.country;
    if(!chart||!k||!home||player.y>780||height>500){
      this.leave(dt);
      return;
    }
    const {up}=chart.axes,p=k.local(k.radius*up.x,k.radius*up.y,k.radius*up.z);
    const d=(p.x-circuit.x)**2+(p.z-circuit.z)**2+height*height;
    // The local plane also projects the opposite hemisphere of a sphere.
    if(d>500**2||p.far>1250){this.leave(dt);return;}
    this.away=0;this.root.visible=true;
    const pool=home.roads?.motors,a=pool?.ledger.active??undefined,route=a?.route;
    const rider=!!a&&!pool?.waiting,clock=still?0:home.time%600;
    const matrix=alignFrame(k.point(0,0),chart,projection);
    matrix.setPosition(chart.position(k.point(circuit.x,circuit.z))).multiply(rotation);
    matrix.decompose(this.ground.position,this.ground.quaternion,this.ground.scale);
    this.ground.position.y+=.041;
    const full=rider||d<(this.field&&this.ground.visible?267:231)**2;
    this.ground.visible=full;
    if(this.shell)this.shell.root.visible=!full;
    // Prepare buildings and service vehicles 143 m before revealing
    // them on approach. Never key the queue off the camera frustum.
    if(d<374**2||full)this.prepare(route,d);
    if(!full){
      if(!this.shell||this.shell.route!==route){
        if(this.shell)release(this.shell.root);
        this.shell=outerYard(route);this.root.add(this.shell.root);
      }
      const m=this.shell.root;
      m.quaternion.copy(this.ground.quaternion);
      m.position.copy(this.ground.position);m.scale.copy(this.ground.scale);
      return;
    }
    const layout=mobilityCourseLayout(route);
    this.field!.update(a,clock,-yaw+this.groundYaw());
    const npcs=serviceTraffic(a);
    for(const [i,unit] of this.fleet.entries()){
      const npc=npcs[i],running=rider&&npc.state==='moving';
      unit.root.position.copy(yardAt(npc,.22+.018*sin(clock*4+PI*i)));
      unit.root.rotation.y=-PI/2-npc.heading;
      unit.lamps.color.setHex(npc.state==='yielding'?0xffa457:running?0xffffff:0xb8c3c0);
    }
    if(this.box){
      // Carried cargo is displayed on the real rear rack. Return it to
      // the quay only while waiting for the driver to pick it up.
      this.box.visible=!a?.course.cargoDelivered;
      if(!a?.course.cargoKg){
        if(this.box.parent!==this.ground)this.ground.add(this.box);
        this.box.position.copy(yardAt(layout.cargo,.064));
      }
    }
    const owner=pool&&a?runOwner(pool.ledger,a)??undefined:undefined;
    if(this.cart&&(this.cart.id!==a?.id||this.cart.owner!==owner||this.cart.model!==a.modelId)){
      release(this.cart.root);this.cart=undefined;
    }
    if(!a)return;
    if(!this.cart){
      this.cart=machine(a.modelId,a.id,owner);
      this.root.add(this.cart.root);
    }
    const cart=this.cart,v=a.course,frame=cart.art,body=frame.root;
    const {force,turn,power,brake,hover}=thrustOf(a,rider);
    const warm=hover?1:0;
    const spot=padAt(v),at=k.point(spot.x,spot.z),heading=chart.yaw(at,bearing(v.heading));
    const base=chart.position(at);
    base.y+=.092;
    body.position.copy(base);body.position.y+=warm*(.245+.018*sin(clock*6));
    cart.turn+=(turn*power-cart.turn)*(still?1:1-Math.exp(-dt*12));
    body.quaternion.setFromEuler(euler.set(force*.049-(brake?.083:0),-heading,-cart.turn*.162));
    frame.deploy(rider?1:0);
    frame.levels.set(.183+.817*warm,Math.max(0,force),Math.max(0,-force),brake?1:0);
    cart.fx.burn(force,warm,clock);
    cart.fx.floor.position.copy(base);cart.fx.floor.rotation.y=-heading;
    if(this.box&&v.cargoKg){
      if(this.box.parent!==body)body.add(this.box);
      this.box.position.copy(frame.hold);
    }
    if(route==='derelict-haul'){
      const preview=hitchPreview(a);
      if(this.cradle)this.cradle.root.visible=!!preview;
      if(preview){
        if(!this.cradle){this.cradle=trailerGuide();this.ground.add(this.cradle.root);}
        const {center}=towPoseV24(v.x,v.y,v.heading,preview.heading);
        this.cradle.root.position.copy(yardAt(center,.103));
        this.cradle.root.rotation.y=-PI/2-preview.heading;
        this.cradle.mat.color.setHex(preview.blocked?0xff3932:0x83ffca);
      }
      if(v.towV24&&v.cargoKg){
        this.signals.x=brake?1:.1;
        this.signals.y=v.towV24.integrity<60?(still?1:.63+.37*sin(clock*7)):0;
        if(!this.barge){this.barge=haul(this.signals);this.ground.add(this.barge);}
        this.barge.visible=true;
        const {center,hitch}=towPoseV24(v.x,v.y,v.heading,v.towV24.heading);
        this.barge.position.copy(yardAt(center,.229));
        this.barge.rotation.y=-PI/2-v.towV24.heading;
        this.hitchLine(v,hitch);
      }else{
        if(this.barge)this.barge.visible=false;
        if(this.line)this.line.visible=false;
      }
    }else if(this.line)this.line.visible=false;
    const load=this.barge&&watchingTow(a)?this.barge.position.clone().applyQuaternion(
      this.ground.quaternion).add(this.ground.position):undefined;
    if(rider)return {body,power,turn:cart.turn,braking:brake,pose:frame.pose,load};
  }
  private groundYaw(){
    const m=projection.elements;
    return Math.atan2(-m[8],m[10]);
  }
  private line?:T.Group;
  private hitchLine(car:CoursePoint,rear:CoursePoint){
    if(!this.line){
      this.line=drawbar();
      this.ground.add(this.line);
    }
    const a=yardAt(car,.709),b=yardAt(rear,.932);
    this.line.visible=true;
    this.line.position.lerpVectors(a,b,.5);
    this.line.scale.y=a.distanceTo(b);
    this.line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
  }
  /** Shorten only the camera arm, never the wheelbase or the physical
   * path. A wall directly behind the vehicle cannot mask the rider. */
  clearCamera(at:T.Vector3,arm:T.Vector3){
    if(!this.root.visible||!this.ground.visible||!this.field)return;
    const origin=at.clone().add(new T.Vector3(0,1.37,0));
    const local=origin.clone().sub(this.ground.position),inv=this.ground.quaternion.clone().invert();
    local.applyQuaternion(inv);
    const delta=arm.clone();delta.y-=1.37;delta.applyQuaternion(inv);
    let allowed=1;
    for(const o of mobilityCourseLayout(this.field.route).obstacles){
      const center=yardAt({x:o.x+o.w/2,y:o.y+o.h/2});
      let lo=0,hi=1;
      for(const [x,u,h] of [[local.x-center.x,delta.x,o.w*M/2+.24],[local.z-center.z,delta.z,o.h*M/2+.24]]){
        if(Math.abs(u)<1e-8){if(Math.abs(x)>h){hi=-1;break;}continue;}
        const a=(-h-x)/u,b=(h-x)/u;
        lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
      }
      if(lo>0&&lo<hi)allowed=Math.min(allowed,lo);
    }
    if(allowed<1){arm.multiplyScalar(allowed);arm.y+=1.37*(1-allowed);}
  }
  private leave(dt:number){
    if((this.field||this.shell)&&(this.away+=dt)>5)this.dispose();
  }
  dispose(){
    if(this.shell){release(this.shell.root);this.shell=undefined;}
    if(this.cart){release(this.cart.root);this.cart=undefined;}
    release(this.ground);this.root.add(this.ground);
    this.field=undefined;this.fleet.length=0;this.cradle=undefined;this.line=this.box=this.barge=undefined;
    this.root.visible=false;this.away=0;
  }
}
