import * as T from 'three';
import {SPEEDER_QUAYS as docks,SPEEDER_FORDS as fords,type HunterSpeeder} from '../systems/hunterSpeeder';
import {U} from './regionalLand';
import {centre,roadPoint,causeway,machine,speederHeading} from './marshPassage';
import {cargoCase,speederBody,sockets,type HoverSeat} from './HunterSpeederModel';
import {rangeTo} from './exoTerrain';
import type {HomeScene} from './exoHomeSession';
import type {ExoChart} from './ExoGround';
import {landing,rootSnag,fordWater} from './marshArt';

const {sin,cos}=Math;
const wakeMaterial=(color:number)=>new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,
  depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
function lights(body:T.Group){
  const {lift,thrust}=sockets;
  const jet=new T.Group(),pulse=wakeMaterial(0x9dfa6b),swirl=wakeMaterial(0x97e381);
  // One cone along +Z for each port. Pitch, yaw, roll and reversal all
  // belong to the same parent as the physical nozzle.
  const trail=new T.ConeGeometry(.108,1,16,1,true).rotateX(Math.PI/2).scale(1,.52,1).translate(0,0,.5);
  for(const s of [-1,1]){
    const col=new T.Mesh(trail,pulse);
    col.position.x=s*thrust.x;jet.add(col);
    for(const z of [lift.front,lift.back]){
      const glow=new T.Mesh(new T.ConeGeometry(.422,.345,16,1,true),swirl);
      glow.position.set(s*lift.x,-.063,z);body.add(glow);
    }
  }
  jet.position.set(0,thrust.y,thrust.z);body.add(jet);
  const plate=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{lift:{value:0}},
    vertexShader:`varying vec2 coord;
    void main(){coord=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;
    uniform float lift;
    void main(){
      vec2 p=coord*2.-1.;
      float shadow=1.-smoothstep(.38,1.,length(p));
      vec2 g=abs(p)-vec2(.29,.437);
      float halo=lift*exp(-dot(g,g*vec2(16.,62.)));
      gl_FragColor=vec4(.27*halo,.83*halo,.15*halo,max(.49*shadow,halo));
      #include <colorspace_fragment>
    }`});
  const disc=new T.Mesh(plate,mat);disc.scale.set(2.65,1,5.4);
  return {jet,pulse,swirl,disc};
}
function vehicle(){
  const {root,level,deploy}=speederBody(),sensor=cargoCase('sensor'),record=cargoCase('record');
  root.add(sensor,record);
  const fx=lights(root);
  return {root,level,deploy,sensor,record,...fx};
}
type Bike=ReturnType<typeof vehicle>;
type Mooring={root:T.Group;x:number};
type Ford={pool:T.Mesh;root:T.Group;mid:number;snag:number};
const wrap=(a:number)=>Math.atan2(sin(a),cos(a));
const angle=new T.Euler(0,0,0,'YXZ');
/** The V34 lamps are extinguished at rest. In a braking test only the
 * amber lenses burn, never the main exhaust. */
export function propulsion(s:HunterSpeeder){
  const warm=s.mounted?T.MathUtils.smoothstep(s.ignition,0,30):0;
  const power=Math.min(1,Math.abs(s.speed)/850);
  return {warm,power,thrust:s.braking?0:warm*power,brake:s.braking?1:0};
}
export class SpeederView{
  readonly root=new T.Group();
  private bike?:Bike;
  private docks?:Mooring[];
  private crossings?:Ford[];
  private time={value:0};
  private last?:{x:number;offset:number;speed:number;yaw:number;turn:number};
  private absence=0;
  update(home:HomeScene|null|undefined,chart:ExoChart|undefined,player:T.Vector3,
    dt:number,still:boolean):HoverSeat|undefined{
    this.root.visible=false;
    if(home&&chart){
      const k=home.country,{up}=chart.axes,p=k.local(k.radius*up.x,k.radius*up.y,k.radius*up.z);
      const u=causeway.axis(p.x,p.z),v=causeway.side(p.x,p.z);
      if(u> -330&&u<causeway.length+330&&Math.abs(v)<330&&player.y<600){
        this.absence=0;this.root.visible=true;
        this.time.value=still?0:home.time%600;
        const project=(x:number,y=0)=>{
          const a=roadPoint(x,y),q=k.point(a.x,a.z);
          return chart.position(q);
        };
        const place=(g:T.Object3D,x:number,radius:number)=>{
          const at=project(x);
          if(!(g.visible=at.distanceToSquared(player)<radius*radius))return;
          const a=roadPoint(x),q=k.point(a.x,a.z);
          const along=k.point(a.x+causeway.a,a.z+causeway.b);
          g.position.copy(at);
          g.rotation.y=-chart.yaw(q,rangeTo(q,along,k.radius).bearing);
        };
        if(!this.docks){
          this.docks=(['city','village'] as const).map(stage=>({root:landing(stage),x:docks[stage]}));
          for(const d of this.docks)this.root.add(d.root);
        }
        for(const d of this.docks)place(d.root,d.x,252);
        if(!this.crossings){
          this.crossings=fords.map(f=>({root:rootSnag(f.pass),pool:fordWater((f.end-f.start)*U/2,this.time),
            mid:(f.start+f.end)/2,snag:f.snag}));
          for(const f of this.crossings)this.root.add(f.root,f.pool);
        }
        for(const f of this.crossings){
          place(f.root,f.snag,219);place(f.pool,f.mid,312);
        }
        const s=machine(home.roads),a=causeway.along(s),q=k.point(a.x,a.z),pos=chart.position(q);
        pos.y+=chart.terrain.footing(q)-chart.terrain.sample(q);
        const d=pos.distanceToSquared(player);
        if(d>208**2&&!s.mounted){
          if(this.bike)this.bike.root.visible=this.bike.disc.visible=false;
          this.last=undefined;return;
        }
        if(!this.bike){
          this.bike=vehicle();
          this.root.add(this.bike.root,this.bike.disc);
        }
        const bike=this.bike,body=bike.root,offset=s.y-centre(s.x);
        const {warm,power,thrust,brake}=propulsion(s);
        const prev=this.last,yaw=chart.yaw(q,speederHeading(k,s));
        const cut=!prev||Math.abs(s.x-prev.x)>610||still||!s.mounted;
        const heading=cut?yaw:prev.yaw+wrap(yaw-prev.yaw)*(1-Math.exp(-dt*11));
        const target=cut?0:T.MathUtils.clamp((offset-prev.offset)*s.facing/(240*Math.max(dt,1/120)),-1,1);
        const turn=cut?0:prev.turn+(target-prev.turn)*(1-Math.exp(-dt*9));
        const rise=cut?0:T.MathUtils.clamp((Math.abs(s.speed)-Math.abs(prev.speed))/110,-1,1);
        this.last={x:s.x,offset,speed:s.speed,yaw:heading,turn};
        const water=fords.some(f=>s.x>=f.start&&s.x<=f.end);
        const travel=warm*(.26+(still?0:.024*sin(this.time.value*6.4)));
        const level=water?.161:.03;
        body.position.copy(pos);body.position.y+=level+travel;
        body.visible=true;
        angle.set(.041*power-.114*brake+.041*rise,-heading,-turn*.14);
        body.quaternion.setFromEuler(angle);
        bike.deploy(warm);
        bike.level.set(warm,Math.min(1,thrust*1.67),brake,0);
        bike.jet.visible=thrust>.015;
        bike.jet.scale.z=.167+.87*thrust*(still?1:1+.08*sin(this.time.value*56));
        bike.pulse.opacity=.27+.34*thrust;
        bike.swirl.opacity=warm*.118;
        bike.sensor.visible=s.cargo==='sensor';bike.record.visible=s.cargo==='record';
        bike.disc.visible=d<65**2;bike.disc.position.copy(pos);bike.disc.position.y+=level+.03;
        bike.disc.rotation.y=-heading;
        bike.disc.material.uniforms.lift.value=warm*.65;
        if(s.mounted)return {body,power,braking:s.braking,turn};
        return;
      }
    }
    this.last=undefined;
    this.absence+=dt;
    if(this.docks&&this.absence>5)this.dispose();
  }
  dispose(){
    const shapes=new Set<T.BufferGeometry>(),skins=new Set<T.Material>();
    this.root.traverse(n=>{
      if(n instanceof T.Mesh){
        shapes.add(n.geometry);
        for(const m of Array.isArray(n.material)?n.material:[n.material])skins.add(m);
      }
    });
    for(const g of shapes)g.dispose();
    for(const m of skins)m.dispose();
    this.root.clear();
    this.docks=this.crossings=this.bike=this.last=undefined;
  }
}
