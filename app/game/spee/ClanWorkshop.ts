import * as T from 'three';
import {deliveryWay} from './Vivarium';
import {vivarium} from './vivariumPlan';
import {ClanPlant} from './ClanPlant';
import {jobDuration,deliverySeconds,type ShipLife} from './shipLife';
import {Panels} from './Panels';
import {benches,clanDeck} from './clanDeck';
import {readyPatient,wardSeconds} from './shipService';
import {animateHunter,createHunter} from './models';
import {hold,yautja} from './yautjaHunter';
import {riteTime,type Watch} from './clanWatch';

const steel=0x45535b,iron=0x242932,coal=0x11151c,brass=0xb57a42,amber=0xffac55,mint=0x86efce;
const {service:d}=clanDeck;
const {sin,cos,PI}=Math;

// Two service wings, sharing the existing deck lights. The four physical
// counters and the door opening widths come from the collision layout.
function workshop(){
  const b=new Panels(),box=b.box.bind(b),beam=b.beam.bind(b);
  const mid=(d.front+d.back)/2,depth=d.back-d.front;
  box(iron,0,d.high, d.z,d.end*2,.24,2*d.half);
  for(const s of [-1,1]){
    const x=(n:number)=>s*n,hue=s<0?mint:amber;
    const length=d.end-d.entrance,cx=x(d.entrance+length/2);
    box(iron,cx,-.10,mid,length,.2,depth);
    box(iron,cx,d.high+.1,mid,length,.2,depth);
    for(const z of [d.front,d.back]){
      const arch=s>0&&z===d.back;
      if(arch){
        for(const [a,b] of [[d.entrance,vivarium.mouth-vivarium.half],[vivarium.mouth+vivarium.half,d.end]])
          box(coal,(a+b)*.5,d.high/2,z,b-a,d.high,.18);
      }else box(coal,cx,d.high/2,z,length,d.high,.18);
      for(let i=0;i<16;i++){
        const sx=x(d.entrance+.4+i*.82),q=z===d.front?1:-1;
        if(arch&&Math.abs(sx-vivarium.mouth)<vivarium.half+.39)continue;
        box(i%2?steel:iron,sx,1.93,z+q*.11,.75,3.8,.18);
        for(let j=0;j<5;j++)box(coal,sx,2.52+j*.17,z+q*.21,.65,.065,.09);
        box(hue,sx,3.61,z+q*.23,.64,.035,.04,true);
      }
    }
    for(const n of [d.entrance,d.partition]){
      for(const end of [d.front,d.back]){
        const left=end<mid,z=d.z+(left?-1:1)*d.half;
        box(iron,x(n),d.high/2,(z+end)/2,.2,d.high,Math.abs(z-end));
        box(steel,x(n),1.72,z,.46,3.44,.2);
        box(hue,x(n),1.52,z+(left?.1:-.1),.18,2.65,.045,true);
        beam(steel,[x(n),3.1,z],[x(n),3.67,z+(left?.6:-.6)],.24);
      }
      box(steel,x(n),3.84,d.z,.45,.52,d.half*2);
    }
    const l=d.entrance-1.6;
    box(iron,x(1.6+l/2),-.09,d.z,l,.18,2*d.half);
    for(const a of [-1,1]){
      const z=d.z+a*d.half;
      box(iron,x(1.6+l/2),d.high/2,z,l,d.high,.2);
      for(let i=0;i<6;i++)box(steel,x(1.85+i*.91),2,z,.2,4,.34);
      box(hue,x(1.6+l/2),.38,z-a*.18,l,.06,.04,true);
      for(let i=0;i<20;i++)box(hue,x(.65+i*.94),.012,z-a*.47,.53,.018,.045,true);
    }
    for(let i=0;i<10;i++){
      const side=x(7.5+i*1.3);
      box(steel,side,3.98,mid,.18,.28,depth);
      box(hue,side,3.8,mid,.08,.05,2.4,true);
      for(let k=0;k<8;k++)box(coal,side,.007,d.back-.38-k,.05,.009,.87);
    }
  }
  for(const {room,x,z,w,d:deep} of benches){
    const glow=x>0?amber:mint;
    box(coal,x,.41,z,w,.82,deep);
    box(steel,x,.8,z,w+.04,.13,deep);
    for(let i=-1;i<=1;i++){
      box(iron,x+i*w*.32,.4,z+deep/2,w*.29,.54,.05);
      box(glow,x+i*w*.32,.55,z+deep/2+.03,.29,.035,.02,true);
    }
    if(room==='medical'||room==='quarters'){
      const beds=room==='medical'?1:2;
      for(let k=0;k<beds;k++){
        const y=.96+k*1.28;
        box(iron,x,y,z,w,.18,1.35);
        for(let j=0;j<10;j++)box(room==='medical'?0x567775:0x604633,x+(j-4.5)*.303,y+.14,z,.27,.15,1.12);
        box(steel,x-1.25,y+.24,z,.48,.18,1.05);
        for(const side of [-1,1])box(steel,x+side*(w/2-.14),1.9,z-.6,.2,2.4,.23);
      }
      if(room==='medical'){
        for(let j=0;j<3;j++)b.add(new T.TorusGeometry(.79,.064,6,24,PI).rotateY(PI/2),steel,x+j*.22,1,z);
        b.add(new T.TorusGeometry(.79,.023,6,24,PI).rotateY(PI/2),glow,x-.05,1,z,true);
      }
    }else if(room==='forge'){
      for(const [r,y,col] of [[.85,1,iron],[.77,1.18,brass],[.52,1.31,amber],[.39,1.39,coal]])
        b.add(new T.CylinderGeometry(r,r*.95,.18,12),col,x,y,z,col===amber);
      for(let n=0;n<3;n++){
        const a=n*PI*2/3;
        beam(steel,[x+1.16*sin(a),.83,z+.71*cos(a)],[x+.61*sin(a),1.95,z+.52*cos(a)],.16);
      }
      b.add(new T.CylinderGeometry(.49,.72,1.48,10),steel,x,3.19,z);
      b.add(new T.CylinderGeometry(.62,.67,.085,10),amber,x,2.42,z,true);
    }else{
      for(let n=0;n<3;n++)for(let row=0;row<(n===1?1:2);row++){
        const cx=x+(n-1)*1.3,y=1.37+row*1.05;
        box(brass,cx,y,z,1.17,.92,1.38);
        for(const dx of [-.38,.38])box(iron,cx+dx,y,z,.105,1.01,1.44);
        box(coal,cx,y,z+.7,.49,.43,.09);box(glow,cx,y,z+.76,.26,.055,.024,true);
      }
    }
  }
  return b.build('clan-service');
}

// Motion follows simulation time, including on reload. Both caretakers move
// through the centre of their bulkhead opening, away from the work benches.
export function duty(i:number,time:number,w?:Watch,life?:ShipLife){
  if(i===0&&life?.ward?.patient){
    const t=life.ward.patient.elapsed,u=Math.min(1,t/5,(wardSeconds-t)/5);
    // Come from the same lane that the medic was walking at admission.
    const start=(time+(t<5?-t:wardSeconds-t))%30;
    const k=Math.min(1,(start%15)/5.5);
    const from=-9.15-8.8*(start>=15?1-k:k);
    const x=from+(-8.04-from)*Math.min(1,u*1.6);
    return {x,z:62.68-3.52*Math.max(0,(u-.625)/.375),yaw:u<.625?(t>wardSeconds/2?PI/2:-PI/2):u<.98?0:1.36,
      moving:u<1,hand:u===1};
  }
  if(i===3&&life?.yard?.job){
    const t=life.yard.job.elapsed;
    // The carrying lane is inside all three open bulkheads. The stores
    // keeper uses the opposite side of the same gangway.
    const home=25.26+.92*cos(time*PI/6);
    const path=[[0,home,61.16],[1,24.5,61.37],[5,18.55,61.37],[6,18.55,60.38],[8,18.55,60.38],
      [8.6,18.55,61.37],[11,12.64,61.37],[12,12.64,59.22],[17,12.64,59.22],[18.4,12.64,61.37],
      [26,25.39,61.37],[27,25.39,60.97],[31,25.39,60.97],[32,home,61.16]];
    let i=1;
    while(i<path.length-1&&path[i][0]<=t)i++;
    const [a,x,z]=path[i-1],[b,v,w]=path[i],u=(t-a)/(b-a),moving=x!==v||z!==w;
    const paused=life.job!==null||!life.patches;
    return {x:x+(v-x)*u,z:z+(w-z)*u,yaw:moving?Math.atan2(x-v,z-w):t<=8?.74:t<=17?1.31:.56,moving:moving&&!paused,hand:!moving&&!paused};
  }
  if(i===3){
    const age=life?.job!=null?time-life.job:Infinity;
    // Keep a free lane between the panel and the outgoing gangway. The
    // mechanic rejoins the same patrol at the end of the work order.
    const u=Math.max(0,Math.min(1,age/2,((life?jobDuration(life):0)-age)/2));
    const x=25.26+(1-u)*.92*cos(time*PI/6);
    return {x,z:61.16,yaw:u===1?0:sin(time*PI/6)<0?-PI/2:PI/2,
      moving:u<1,hand:u===1};
  }
  if(i===1&&life?.crew?.enabled){
    const c=life.crew;
    const phase=c.started===null?0:Math.min(1,(time-c.started)/deliverySeconds);
    const u=Math.sin(phase*PI);
    return {x:17.2+5.25*u,z:62.6,yaw:phase===0?0:phase<.5?-PI/2:PI/2,
      moving:u>.01,hand:phase===0&&c.fatigue===0};
  }
  if(i===2){
    const since=w?.pending?time-w.pending.start:Infinity,after=time-(w?.last??-100);
    const k=Number.isFinite(since)?Math.min(1,since/riteTime):Math.max(0,Math.min(1,1-(after-2)/riteTime));
    return {x:4.2*(1-k),z:90.8-2.95*k,yaw:k===1?0:Math.atan2(after<7&&!w?.pending?-4.2:4.2,after<7&&!w?.pending?-2.95:2.95),
      moving:k>0&&k<1,hand:k===1};
  }
  const t=(time+8*i)%30,back=t>=15;
  const u=Math.min(1,(t%15)/5.5),s=i?1:-1;
  return {x:s*(9.15+8.8*(back?1-u:u)),z:62.68,yaw:u===1?0:s*(back?PI/2:-PI/2),
    moving:u<1,hand:u===1&&t%15<10};
}

export class ClanWorkshop{
  readonly root=new T.Group();
  private service=workshop();
  private plant=new ClanPlant();
  readonly actors=new T.Group();
  private crew:T.Group[]=[];
  private patient?:T.Group;
  private dressing?:T.Mesh<T.TorusGeometry,T.MeshBasicMaterial>;
  private parcel?:T.Group;
  private ring=new T.Mesh(new T.RingGeometry(1.72,1.8,64).rotateX(-PI/2),new T.MeshBasicMaterial({color:amber,toneMapped:false}));
  private marks: T.Mesh[]=[];
  private lock=new T.Mesh(new T.TorusGeometry(.23,.044,8,24),
    new T.MeshStandardMaterial({color:brass,metalness:.65,roughness:.36,emissive:0x532500}));
  constructor(){
    const b=new Panels();
    for(let k=0;k<36;k++){
      const a=k*PI/18;
      b.add(new T.BoxGeometry(.32,.048,.73).rotateY(a),k%3?steel:brass,2.28*sin(a),.025,85.5+2.28*cos(a));
    }
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      const mark=new T.Mesh(new T.BoxGeometry(.09,.022,.49).rotateY(a),new T.MeshBasicMaterial({color:mint}));
      mark.position.set(1.35*sin(a),.034,85.5+1.35*cos(a));
      this.marks.push(mark);this.root.add(mark);
    }
    this.ring.position.set(0,.035,85.5);
    this.lock.position.set(16.9,1.37,59.49);
    this.service.add(this.lock,this.plant.root,deliveryWay());
    this.root.add(this.actors,this.service,b.build('return-circle'),this.ring);
  }
  update(p:{x:number;z:number},time:number,w?:Watch,life?:ShipLife,arms?:import('./exoArsenal').Loadout){
    if(p.z>36&&p.z<84)this.plant.update(p.x,time,life,arms);
    this.lock.visible=w?.shift==='fitted';
    this.service.visible=p.z>36&&p.z<84;
    const ceremony=!!w?.pending,last=w?.last;
    this.ring.material.color.setHex(ceremony?amber:last!=null?mint:0x718992);
    this.ring.scale.setScalar(ceremony?1+.03*Math.sin(time*4):1);
    const count=Math.min(12,w?.marks.length??0);
    for(let i=0;i<12;i++)this.marks[i].visible=i<count;
    const side=life?.ward?.patient?.side??(life&&readyPatient(life));
    if(this.patient)this.patient.visible=false;
    if(this.dressing)this.dressing.visible=false;
    if(side&&Math.hypot(p.x+10.3,p.z-58.65)<19){
      if(!this.patient){
        const casualty=this.patient=createHunter(true);
        casualty.name='Infirmerie · rapatriement';
        casualty.position.set(-9.19,1.51,58.65);
        casualty.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(
          new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)));
        this.dressing=new T.Mesh(new T.TorusGeometry(.773,.018,6,36,PI).rotateY(PI/2),new T.MeshBasicMaterial({color:mint}));
        this.service.add(casualty,this.dressing);
      }
      this.patient.visible=true;
      animateHunter(this.patient,time,false,false);
      const a=life?.ward?.patient?.elapsed??0;
      this.dressing!.visible=true;
      this.dressing!.position.set(-10.3+.68*sin(a*1.44),1.042,58.65);
      this.dressing!.material.color.setHex(life?.ward?.patient?mint:amber);
    }
    let made=false;
    for(let i=0;i<4;i++){
      const pose=duty(i,time,w,life),dist=Math.hypot(pose.x-p.x,pose.z-p.z);
      let actor=this.crew[i];
      if(!actor&&dist<24&&!made){
        actor=this.crew[i]=yautja(['north','plains','ancient','city'][i]);
        made=true;this.actors.add(actor);
      }
      if(!actor)continue;
      actor.visible=dist<23&&dist>.66;
      if(!actor.visible)continue;
      actor.position.set(pose.x,0,pose.z);
      actor.rotation.y=pose.yaw;
      animateHunter(actor,time+i,pose.moving,false,pose.moving?1.6:0);
      hold(actor,1,!pose.hand);
      if(i===3){
        if(!this.parcel){
          const kit=new Panels();
          kit.box(steel,0,0,0,.54,.38,.25);
          for(const j of [-1,1])kit.box(brass,j*.18,0,0,.045,.408,.27);
          kit.box(mint,0,.03,.13,.21,.06,.015,true);
          this.parcel=kit.build('Cassette de réparation');
          this.parcel.position.set(0,.32,.28);
          actor.children[0].add(this.parcel);
        }
        const t=life?.yard?.job?.elapsed??0;
        this.parcel.visible=t>7&&t<29;
      }
      if(pose.hand){
        const body=actor.children[0];
        body.getObjectByName('shoulder1')!.rotation.x=1.05;
        body.getObjectByName('elbow1')!.rotation.x=.65;
        body.rotation.x=-.14;
      }
    }
  }
}
