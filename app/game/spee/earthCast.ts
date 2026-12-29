import type {EarthDutySession} from './earthDutySession';
import type {DutyRecord} from './earthLedger';
import type {LatLon} from './planetGeodesy';
import {duelContact} from './earthContact';
import {dutyPoint} from './earthTraverse';
import {facility} from './earthPath';
import {quarry,packQuarry,type PreyFile} from './earthModels';

export type FieldScene=NonNullable<ReturnType<EarthDutySession['ground']>>;
export type FieldMember={
  id:string;name:string;at:LatLon;
  role:'quarry'|'person'|'guest'|'rival'|'companion';
  skin?:PreyFile;look?:string;
  clash?:ReturnType<typeof duelContact>;
  face?:number;hurt?:boolean;unarmed?:boolean;low?:boolean;bringing?:boolean;
  /** A contact point denotes the head. Other actors stand on the supplied point. */
  head?:boolean;size?:number;
};
const humanHeights:Record<string,number>={
  'T-CT-04A':1.79,'T-CT-16A':1.69,'T-CT-17A':1.88,'T-CT-19A':1.73,
};
const machine=['T-CT-14C','T-CT-16C'];
export function fieldWardrobe(m:FieldMember){
  const mira=m.id==='T-CT-19A',woman=mira||m.id==='T-CT-16A'||m.name==='Hanne Lund';
  const guest=m.role==='guest';
  const hand=mira||m.id==='T-CT-16A'||m.id==='T-CT-17A';
  const special=machine.includes(m.id)||m.id==='argos';
  return {
    height:m.size??humanHeights[m.id]??(m.role==='companion'?2.04:m.role==='rival'?2.28:woman?1.67:1.81),
    attire:m.look?{look:m.look}:{
      who:{body:woman?mira?'proie-tireuse':'proie-eclaireuse':special?'proie-milicien':'proie-mercenaire',
        weapon:hand?'precision':special?'lourd':'court',skin:special?'#c3ba9a':woman?'#be8655':'#b98256',
        coat:special?'#424f5a':mira?'#9ca8ac':guest?'#d7c5a0':m.id==='T-CT-04A'?'#926038':'#576449',
        legs:special||mira?'#293542':guest?'#735c48':'#464730',hair:mira?'#30221d':'#563d2b'}
    }
  };
}
export function castAt({c,v,g,op,seconds}:FieldScene,r:DutyRecord){
  const actors:FieldMember[]=[];
  if(op){
    const left=op.kind==='escape'?op.captives:r.field.argos.report?.captives??[];
    actors.push({id:'argos',name:'Sentinelle ARGOS',role:'person',at:facility(g,r,'passage',1.68,-1.7),face:g.heading+.8});
    if(!left.includes('hunter'))actors.push({id:'inmate',name:'Captif',role:'rival',at:facility(g,r,'lab',1.38,1.52),look:'war-unarmed',low:true});
    if(!left.includes('fauna'))actors.push({id:'trapped',name:'Captif',role:'quarry',at:facility(g,r,'lab',1.38,-1.52),skin:'loup'});
    return actors;
  }
  if(!v)return actors;
  const on=(i:number,along=0,right=0)=>dutyPoint(g,c.goals.at(i)!.at,along,right);
  const a=c.hunt,clash=duelContact(g,c,v,seconds),h=clash?.h;
  if(a){
    const id=a.sourceId,skin=quarry[id];
    const rival=id==='T-CT-20D'||id==='T-NY-SKINNER';
    const at=clash?.at??on(-1,1.48);
    const down=h&&['down','identified','secured'].includes(h.phase);
    const yielding=h?.phase==='decision'||h?.phase==='honored';
    const unarmed=yielding;
    actors.push({id,name:a.target,at,clash,role:skin?'quarry':rival?'rival':'person',skin,
      look:id==='T-NY-SKINNER'?'exile':rival?'war-rival':undefined,unarmed,hurt:!!down,low:yielding,head:!!skin});
  }
  const source=a?.sourceId??c.id;
  const bystander=(skin:PreyFile,i:number,along:number,right:number,face:number,size=1,down=false)=>{
    actors.push({id:skin+actors.length,role:'quarry',name:skin,skin,at:on(i,along,right),face:g.heading+face,size,hurt:down});
  };
  if(source==='T-CT-01B'){
    if(!a)bystander('criniere-noire',-1,2.1,1.12,-2.36);
    const away=a&&v.completed.length>0;
    for(const sign of [-1,1])bystander('lionne',0,away?4:.76,(away?10:2.86)*sign,sign*1.35);
  }
  if(source==='T-CT-03B')bystander('caiman',0,-.08,-1.92,-.88);
  if(source==='T-CT-06A'&&!a)for(let i=0;i<3;i++)
    bystander('loup',i,.53,v.completed.includes(c.goals[i].id)?-7:-1.58,-.74);
  if(source==='T-CT-10A'&&!a)bystander('grand-dos',-2,.94,-2.7,.32);
  if(source==='T-CT-01A')bystander('elephant',0,-.77,9.3,.81);
  if(source==='T-CT-20C')bystander('ombre-du-salar',-1,1.33,-.77,2.67);
  if(!a&&quarry[source]&&source!=='T-CT-01B')
    bystander(quarry[source],-1,2.72,-1.53,2.55);
  const pack=v.pack;
  if(pack&&c.pack){
    if(!pack.safePassage)actors.push({id:'watch',role:'person',name:c.pack.danger,at:on(0,.51,1.55)});
    const skins=packQuarry[c.id];
    const n=c.id==='T-CT-P4'?1:Math.ceil(pack.members.length/2);
    for(let i=0;i<n;i++)bystander(skins[i%skins.length],1,2.8+1.23*i,(i-(n-1)/2)*3.76,
      Math.PI-.63*(i-1),c.id==='T-CT-P2'?.63:1,!!pack.members[i].trophy);
    pack.members.forEach((member,i)=>{
      const s=i%2?-1:1,tier=Math.floor(i/2);
      const cover=pack.order==='cacher',close=pack.order==='encercler',lost=pack.disobedient===i;
      const at=dutyPoint(g,{x:member.station,lane:1},close?.86*tier-1:-.37-tier*1.46,
        s*(close?2+tier*.28:cover?3.2:1.59)+(lost?-s*.7:0));
      actors.push({id:'apprenti-'+i,role:'companion',look:'war-youth',name:'Unblooded '+(i+1),
        at,low:cover&&!lost,bringing:member.trophy,size:1.94+(i%3)*.06,
        face:g.heading+(close?-.45*s:member.trophy?Math.PI:0)});
    });
  }
  for(const [i,goal] of c.goals.entries()){
    if(!goal.contact||v.completed.includes(goal.id))continue;
    const {name,mark,at}=goal.contact;
    if(mark==='apex')continue;
    if(mark==='protected'){bystander('grand-dos',i,.19,3.8,-1.05,.82);continue;}
    const unarmed=mark==='civilian';
    const carver=c.id==='T-CT-04A';
    if(carver&&unarmed&&!v.completed.includes('seaplane'))continue;
    actors.push({id:carver?'T-CT-04A':mark==='specialist'?'argos':goal.id,
      at:dutyPoint(g,at??goal.at,.48,carver?-1.57:1.48),role:unarmed?'guest':'person',
      name,unarmed,low:unarmed&&carver});
  }
  return actors;
}
