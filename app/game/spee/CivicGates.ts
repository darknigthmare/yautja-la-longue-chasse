import * as T from 'three';
import {Panels} from './Panels';
import {cityDoors,byDoor,type CityDoor} from './civicDoors';
import {HOMEWORLD_GEOMETRY_V64 as plan} from '../systems/homeworldGeometryV64';

const gold=0xb48752,metal=0x5c493a,coal=0x161b1f;
const metre=plan.adultMetres/plan.adultHeight;
export const gateWidth=plan.minimumDoorWidth*metre;
export const gateHeight=Math.max(3.38,plan.minimumDoorHeight*metre);

/** Local negative Z faces the street. The seal is repeated on the inside. */
export function portal(){
  const m=new Panels(),a=gateWidth*.5,h=gateHeight;
  for(const s of [-1,1]){
    m.box(coal,s*(a*.5+.011),h*.5-.07,.095,a-.022,h+.14,.29);
    m.box(metal,s*(a+.115),h*.5-.05,.06,.23,h+.25,.38);
    m.box(gold,s*(a+.03),h*.51,-.14,.043,h*.97,.054);
    m.box(0xff9f49,s*(a-.04),h*.58,-.067,.023,h*.62,.018,true);
    for(let i=0;i<5;i++){
      const y=.32+i*.62;
      m.box(i%2?metal:0x433830,s*(a+.12),y,-.14,.25,.16,.18);
      m.beam(0x5f4e3b,[s*.035,y+.27,-.066],[s*(a-.10),y-.04,-.066],.062);
    }
    for(let i=0;i<3;i++)m.beam(0xffb965,[s*.044,h*.56-i*.14,-.12],[s*(.22-.044*i),h*.56-i*.14-.123,-.12],.035,true);
  }
  m.box(metal,0,h+.062,0,gateWidth+.59,.19,.53);
  m.box(gold,0,h-.052,-.141,gateWidth,.065,.146);
  m.box(0x99fbdf,0,h+.04,-.274,gateWidth*.65,.044,.036,true);
  for(const e of [-1,0,1])m.box(0xffc97a,e*.13,h-.082,-.24,.045,.099,.032,true);
  return m.build('Sceau des clans');
}
type Ground=(x:number,z:number)=>number;
function mount(q:CityDoor,ground:Ground,out:T.Object3D){
  const k=(q.hall?.46:.31)-q.face,x=q.front.x+Math.sin(q.angle)*k,z=q.front.z-Math.cos(q.angle)*k;
  out.rotation.y=-q.angle;
  out.position.set(x,ground(q.x,q.z),z);
  out.updateMatrix();
}
/** The city holds one frame and one light batch for all 43 thresholds. */
export class CitySeals{
  private readonly sign:T.Group;
  private active?:string;
  constructor(street:T.Group,ground:Ground){
    const base=portal(),t=new T.Object3D(),v=new T.Matrix4(),parts=base.children as T.Mesh[];
    for(const part of parts){
      const g=new T.InstancedMesh(part.geometry,part.material,cityDoors.length);
      cityDoors.forEach((q,i)=>{mount(q,ground,t);g.setMatrixAt(i,v.copy(t.matrix));});
      g.computeBoundingSphere();g.name='Seuils de la cité';street.add(g);
    }
    const b=new Panels();
    for(const s of [-1,1]){
      b.box(0x69f3ce,s*1.24,1.81,-.19,.042,3.54,.043,true);
      for(let j=0;j<3;j++)b.beam(0x83ffdc,[s*.37,4.4+j*.27,-.38],[0,4.11+j*.27,-.38],.068,true);
    }
    this.sign=b.build('Repère');this.sign.visible=false;street.add(this.sign);
  }
  update(way:string|undefined,ground:Ground){
    if(way===this.active)return;
    const q=way&&byDoor.get(way);
    this.active=way;this.sign.visible=!!q;
    if(q)mount(q,ground,this.sign);
  }
}
