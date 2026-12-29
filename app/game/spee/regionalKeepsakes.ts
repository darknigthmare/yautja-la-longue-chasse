import * as T from 'three';
import {
  CM07_LAMP_ID_V149 as ferryLight,scenesForHouseV149,
  type ResidenceSlotIdV149 as Slot,
} from '../systems/residenceV149';
import type {Travels} from './regionalTravels';
import {Panels,block} from './Panels';
import {METRE as U} from './civicDoors';

const bronze=0x9a6c45,brass=0xc2905a,soot=0x251e1a,stone=0x55514b,velvet=0x6a2c2d,linen=0xd4b68f;
const embers=0xffad48,heart=0xffe6a3;
const sides=[-1,1];
type Peg={x:number;z:number;y:number;side?:boolean};
const supports:Record<Slot,Peg>={
  arrival:{x:265*U,z:674*U,y:.67},
  'memory-1':{x:507*U,z:31*U,y:1.28},
  'memory-2':{x:649*U,z:31*U,y:1.28},
  chest:{x:734*U,z:213*U,y:.61,side:true},
  bench:{x:145*U,z:370*U,y:.726},
  display:{x:26*U,z:214*U,y:1.14,side:true},
};
/** The visitor seats remain vacant. The shelves sit outside the limits
 * of the V68 floor, the work surface on the original solid bench. */
export function visibleOriginals(b:Travels,id:string){
  const placed=[];
  let index=0;
  for(const item of b.house.objects){
    const l=item.location;
    if(l.kind!=='room'||l.houseId!==id)continue;
    const peg=supports[l.slotId];
    const dz=l.slotId==='chest'?(index++-.5)*.81:0;
    placed.push({id:item.id,slot:l.slotId,...peg,z:peg.z+dz});
  }
  return placed;
}

function pedestal(m:Panels,slot:Slot,accent:number){
  const {x,y,z,side}=supports[slot],chest=slot==='chest',low=chest||slot==='arrival';
  const w=chest?1.83:1.13,d=.58;
  const plank=(color:number,height:number,width:number,thick:number,depth:number,shift=0,glow=false)=>
    m.box(color,x+(side?0:shift),height,z+(side?shift:0),side?depth:width,thick,side?width:depth,glow);
  if(low){
    plank(stone,y*.5,w-.1,y-.06,d-.073);
    plank(bronze,.072,w-.044,.132,d);
    for(const s of sides)plank(soot,y*.46,.088,y*.82,d-.018,w*.32*s);
  }
  if(slot!=='bench'){
    plank(soot,y-.093,w,.14,d-.005);plank(brass,y-.03,w,.06,d);
    for(const s of sides){
      plank(bronze,y+.034,.075,.069,d,s*(w*.5-.051));
      if(!low)plank(bronze,y-.22,.083,.32,d-.096,s*w*.31);
    }
    plank(accent,y-.084,w*.27,.018,d+.003,0,true);
  }else{
    // An inset tray. The edge of the bench remains the collision edge.
    plank(brass,y-.013,w*.87,.026,d);
    plank(soot,y-.003,w*.79,.01,d-.044);
    for(let i=0;i<4;i++){
      const u=x-.79-.14*i;
      m.add(new T.CylinderGeometry(.032,.026,.41-.03*i,7).rotateX(1.34),bronze,u,y+.063,z+.07);
      m.box(i===2?accent:linen,u,y+.056,z-.11,.061,.071,.165);
    }
  }
}

function lamp(m:Panels,x:number,y:number,z:number){
  const disk=(tone:number,at:number,bottom:number,top:number,len:number)=>
    m.add(new T.CylinderGeometry(top,bottom,len,12),tone,x,y+at,z);
  disk(soot,.044,.197,.16,.088);disk(brass,.11,.185,.19,.058);
  disk(bronze,.17,.126,.112,.12);
  m.add(new T.SphereGeometry(.129,16,10).scale(.92,1.42,.92),heart,x,y+.349,z,true);
  disk(brass,.52,.157,.129,.048);disk(soot,.565,.13,.063,.07);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,u=Math.cos(a),v=Math.sin(a);
    m.beam(brass,[x+.139*u,y+.134,z+.139*v],[x+.154*u,y+.338,z+.154*v],.021);
    m.beam(bronze,[x+.154*u,y+.338,z+.154*v],[x+.134*u,y+.538,z+.134*v],.019);
  }
  m.add(new T.TorusGeometry(.098,.018,5,16),brass,x,y+.623,z);
  m.add(new T.TorusGeometry(.19,.012,4,16).rotateX(Math.PI*.5),embers,x,y+.1,z,true);
}

function caseOf(m:Panels,peg:Peg,accent:number){
  const {x,y,z,side}=peg;
  const panel=(tone:number,v:number,w:number,h:number,d:number,u=0,lit=false)=>
    m.add(block(w,h,d).rotateY(side?Math.PI*.5:0),tone,x+(side?0:u),v+y,z+(side?u:0),lit);
  panel(soot,.19,.665,.38,.43);panel(velvet,.192,.653,.274,.456);
  panel(bronze,.35,.686,.054,.478);
  panel(soot,.408,.649,.093,.422);
  for(const s of sides){
    panel(brass,.222,.072,.46,.468,.235*s);
    panel(soot,.488,.052,.086,.07,.095*s);
  }
  panel(brass,.536,.242,.051,.073);panel(brass,.258,.14,.173,.489);
  panel(accent,.256,.052,.101,.493,0,true);
}

function family(m:Panels,b:Travels,id:string,accent:number){
  const facing=b.house.bed[id]?1:-1;
  const x=630*U,z=355*U;
  // Turn the bolster and its wrapped end together. The V68 cot itself
  // is fixed so changing the bedding never seals an aisle.
  m.add(block(.64,.16,1.31,.064),linen,x+1.372*facing,.986,z);
  for(const s of sides)m.box(velvet,x+1.372*facing,.986,z+.515*s,.649,.178,.044);
  const weave=accent;
  for(let i=0;i<13;i++){
    const u=x+(i*.163-1.42)*-facing,h=.946+.009*Math.sin(i*1.78);
    m.box(i===2||i===10?bronze:velvet,u,h,z,.168,.069,1.53);
    for(const s of sides){
      m.box(i%4===0?weave:linen,u,h+.034,z+.622*s,.149,.01,.054);
      if(i%3===0)m.box(brass,u,h+.035,z,.024,.012,.69);
    }
  }
  // Recording a story adds its mark at one of two heights. Its two
  // possible endings are distinguishable without repeating the dialogue.
  const tales=scenesForHouseV149(id);
  for(const [i,tale] of tales.entries()){
    const q=b.scenes.scenes[tale.id],at=(520+36*i)*U;
    m.box(soot,at,2.01,15.79,.527,1.33,.142);
    for(const sign of sides)m.box(bronze,at+sign*.243,2,15.712,.038,1.46,.06);
    m.box(brass,at,1.63,15.701,.455,.02,.031);
    if(q?.choice==null)continue;
    const h=q.choice?1.79:2.2;
    m.add(new T.TorusGeometry(.164,.02,6,16),brass,at,h,15.67);
    for(const sign of sides)m.beam(q.choice?embers:accent,[at,h+.141,15.669],[at+sign*.122,h-.087,15.669],.026,true);
  }
  const dirty=b.life.rooms[id]?.threshold;
  if(dirty&&dirty!=='ordered'){
    // A witness leaves a crossed line where the hunter can examine it.
    for(const sign of sides)m.beam(linen,[U*331,.018,14.23+.16*sign],[U*350,.018,14.23-.16*sign],.046);
    for(let i=0;i<44;i++)m.box(stone,U*344+.71*Math.sin(13*i),.006,14.735+.58*Math.cos(23*i),.086,.008,.062);
  }
}

/** Only the two original possessions of the V149 register can be
 * rendered. A packed, carried or unmounted original has no local copy. */
export function keepsakes(b:Travels,id:string,accent:number){
  const m=new Panels(),here=visibleOriginals(b,id);
  const pegs=Object.keys(supports) as Slot[];
  for(const slot of pegs)pedestal(m,slot,accent);
  family(m,b,id,accent);
  let flame:T.PointLight|undefined;
  for(const p of here){
    if(p.id===ferryLight){
      lamp(m,p.x,p.y,p.z);
      flame=new T.PointLight(embers,3.8,3.92);
      flame.position.set(p.x,p.y+.347,p.z);
    }else caseOf(m,p,accent);
  }
  const board=m.build('Objets du foyer',{roughness:.65,metalness:.27});
  if(flame)board.add(flame);
  return {board,flame,book:b.house,scenes:b.scenes,condition:b.life.rooms[id]?.threshold,id};
}
export function disposeBoard(group:T.Group){
  for(const mesh of group.children)if(mesh instanceof T.Mesh){
    mesh.geometry.dispose();mesh.material.dispose();
  }
  group.removeFromParent();
}
