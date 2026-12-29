import {type Resident,MATURITY,type Habitat} from './biosphere';
import {beastMetres} from './beastMetres';
import {exoHuntBody,exoNiche,exoProtection,exoSpecies,sameExoWorld,type ExoWorld,type Niche} from './exoBestiary';
import {ecologyOf,individual,type Beast} from './exoLineages';
import {type ExoPoint,spatialHash} from './exoTerrain';
import {regionKey,type RegionIndex} from './habitatCells';
import {expeditionHull} from './hull';
import {seedOf,clamp} from './starCatalog';
import {paddocks,inVivarium,vivarium} from './vivariumPlan';
import type {SpeeState} from './simulation';
import type {Trial} from './trialCircle';

export type Traits={colour:number;signs:number;pace:number;nerve:number};
export type HabitatMode='warm'|'mist'|'cool'|'dry';
export const climates:Record<HabitatMode,string>={warm:'Chaud',mist:'Brume',cool:'Frais',dry:'Sec'};
export const foods={fronds:'Frondes',meat:'Viande'};
export type Diet=keyof typeof foods;
export type Bed='pen'|'egg'|'cradle'|'transport'|'escort';
export type Birthplace=ExoWorld&{cell:RegionIndex;home:ExoPoint;site:ExoPoint};
export type Line={names:[string,string];parents:[string,string];elders:string[]};
export type Pet={
  id:string;name:string;from:Birthplace;niche:Niche;kind:string;seed:number;
  generation:number;line:Line|null;traits:Traits;since:number;
  bed:Bed;stall:number;age:number;incubation:number;mode:HabitatMode;quarantine:number;
  food:number;health:number;fatigue:number;bond:number;lessons:number;
  outings:number;healed:number;fed:number;rests:number;wins:number;losses:number;
  rest:number;cooldown:number;nestRest:number;
  strain:number;rescue:number;
};
export type Caravan={id:string;where:ExoWorld;at:ExoPoint;heading:number;wait:boolean;order:'follow'|'trail'|'stand'};
export type Remembrance={id:string;name:string;kind:string;generation:number;line:Line|null;end:'returned'|'lost'|'given';time:number};
export type Bay={
  version:1;clock:number;serial:number;residents:Pet[];caravan:Caravan|null;
  stock:{fronds:number;meat:number;care:number};garden:number;
  records:Remembrance[];returns:number;lost:number;adoptions:number;
  trial:Trial|null;score:number;best:number;wins:number;played:number;
};

export const adult=180;
export const floorCapacity=paddocks.length;
export const quarantine=36;
export const rescueWindow=90;
export const maxFood=24;
export const stockPeriod=120;
export const bayOf=():Bay=>({
  version:1,clock:0,serial:0,residents:[],caravan:null,stock:{fronds:12,meat:10,care:4},garden:stockPeriod,
  records:[],returns:0,lost:0,adoptions:0,trial:null,score:0,best:0,wins:0,played:0,
});
export const cardOfPet=(m:Pet)=>exoSpecies(m.from,m.niche)!;
export const foodFor=(m:Pick<Pet,'niche'>):Diet=>m.niche==='grazer'||m.niche==='runner'?'fronds':'meat';
export const supper=(m:Pet)=>sizeOf(m).length>4.5?2:1;
export const preferred=(biome:string):HabitatMode=>{
  if(['ice','cold','frost','snow'].includes(biome))return 'cool';
  if(['jungle','marsh','forest','ocean','swamp','fungal','lush'].includes(biome))return 'mist';
  return ['desert','rock','ruin','ash','barren'].includes(biome)?'dry':'warm';
};
export function kindAt(w:ExoWorld,n:Niche){
  const b=exoHuntBody(w);
  return b&&ecologyOf(w,b.biome).beasts[n];
}
export const bodyOf=(m:Pet):Beast=>kindAt(m.from,m.niche)!;
export const climateFor=(m:Pet)=>preferred(exoHuntBody(m.from)!.biome);
export const sizeOf=(m:Pet)=>beastMetres(bodyOf(m),m.niche,m.seed);
export const growth=(m:Pet)=>.48+.52*Math.min(1,m.age/adult);
export const penVacancy=(bay:Bay)=>paddocks.findIndex((_,i)=>!bay.residents.some(m=>m.stall===i));
export const manifest=(bay:Bay)=>bay.residents.filter(m=>['transport','escort','cradle'].includes(m.bed));
export const bayRecord=(s:SpeeState)=>s.bay??=bayOf();
export const petId=(p:Birthplace,seed:number)=>[p.system,p.body,regionKey(p.cell),seed].join('/');
export const backAtCarrier=(s:SpeeState)=>s.phase==='hangar'&&!s.hullWalk&&s.player.y<.15;
export const atVivarium=(s:SpeeState)=>backAtCarrier(s)&&s.player.x>=vivarium.left&&inVivarium(s.player.x,s.player.z);
export const origins=(h:Habitat,a:Resident):Birthplace=>({
  system:h.system,body:h.body,
  cell:a.origin?{...a.origin}:{x:h.x,y:h.y,z:h.z},
  home:{...a.home},site:{lat:a.lat,lon:a.lon},
});
export const transported=(m:Pet)=>m.bed==='transport'||m.bed==='escort';
export const oldEnough=(m:Pet)=>m.bed!=='egg'&&m.age>=adult;
const cap=(n:number)=>clamp(n,0,100);
const callNames=['Osse','Yéa','Mors','Tess','Nacre','Khô','Dune','Ocre','Sel','Kaï','Orne','Silex','Nuit','Srân','Vair','Étain','Voile','Ardoise'];
function nameFor(b:Bay,seed:number){
  const x=Math.floor(seed*63781);
  for(let i=0;i<callNames.length;i++){
    const name=callNames[(x+i)%callNames.length];
    if(!b.residents.some(n=>n.name===name))return name;
  }
  return 'Fauve '+(b.serial+1);
}
function bornTraits(seed:number):Traits{
  const coat=individual(seed);
  return {colour:clamp((coat.tint+1)/2,0,1),signs:clamp((coat.mark-.65)/.7,0,1),
    pace:clamp((coat.size-.86)/.28,0,1),nerve:spatialHash(Math.floor(seed*1e8),4,3,69)};
}
export function residentPet(b:Bay,h:Habitat,a:Resident,health=100):Pet|undefined{
  const stall=penVacancy(b);
  if(stall<0||a.age<MATURITY||['young','pregnant','nursing'].includes(exoProtection(h,a)))return;
  const from=origins(h,a),niche=exoNiche(h,a),l=kindAt(from,niche),id=petId(from,a.seed);
  if(!l||b.residents.some(m=>m.id===id))return;
  const mode=preferred(exoHuntBody(from)!.biome);
  const old=b.records.find(n=>n.id===id);
  if(old&&old.end!=='returned')return;
  const name=old&&!b.residents.some(m=>m.name===old.name)?old.name:nameFor(b,a.seed);
  return {id,name,from,niche,kind:l.id,seed:a.seed,generation:old?.generation??0,line:old?.line??null,strain:0,rescue:0,traits:bornTraits(a.seed),since:b.clock,
    bed:'cradle',stall,age:adult,incubation:0,mode,quarantine,
    food:Math.max(28,85*a.energy),health:clamp(health,1,100),fatigue:24,bond:a.hunter?6:14,lessons:0,
    outings:0,healed:0,fed:0,rests:0,wins:0,losses:0,rest:0,cooldown:0,nestRest:0};
}

/** The stasis box is rigid. No shrinking or trading a large animal for two
 * small ones. Slots are reserved by beam and transport uses the manifest
 * of the selected ship. The larger frame travels under sling clear of the keel. */
export function locker(s:SpeeState){
  const {dimensions:d,id,label}=expeditionHull(s);
  const animal=d.length>=12&&d.beam>=7;
  return {label,id,length:d.length*.62,height:animal?d.height*1.36:d.height*.83,
    beam:d.beam*(id==='feral-spaceship'?.47:.58),places:d.length>=12?2:1};
}
export function fitError(s:SpeeState,b:Bay,m:Pet){
  const room=locker(s),present=manifest(b).filter(n=>n.id!==m.id),size=sizeOf(m);
  if(size.length+.24>room.length||size.width+.26>room.beam||size.height+.18>room.height)return 'Gabarit incompatible avec '+room.label;
  if(present.length>=room.places)return 'Soute pleine';
  if(present.reduce((v,n)=>v+sizeOf(n).width+.26,0)+size.width+.26>room.beam)return 'Largeur de soute insuffisante';
  return '';
}
export function needRest(m:Pet){
  return !oldEnough(m)?'Croissance en cours':m.quarantine>0?'Quarantaine en cours':
    m.rest>0?'Repos en cours':m.strain>=60?'Mal de stase · soins nécessaires':m.health<70?'Soins nécessaires':m.food<25?'Repas nécessaire':
    m.fatigue>68?'Récupération nécessaire':'';
}
export const vulnerable=(m:Pet)=>m.food<=5||m.health<40;
export const activePet=(b:Bay)=>b.residents.find(m=>m.id===b.caravan?.id);
export function finishRecord(b:Bay,m:Pet,end:Remembrance['end']){
  const i=b.residents.indexOf(m);if(i<0)return;
  b.records.unshift({id:m.id,name:m.name,kind:m.kind,generation:m.generation,line:m.line,end,time:b.clock});
  if(end==='returned')b.returns++;else if(end==='lost')b.lost++;else b.adoptions++;
  b.residents.splice(i,1);
  if(b.caravan?.id===m.id)b.caravan=null;
  if(b.trial?.id===m.id)b.trial=null;
}

export type BayResult={ok:boolean;message:string};
export const noBay=(message:string):BayResult=>({ok:false,message});
export const yesBay=(message:string):BayResult=>({ok:true,message});

export type CareCommand='feed'|'fortify'|'tend'|'sleep'|'lesson'|'house'|'stow'|'give'|'rename'|'climate'|'clutch'|'quick'|'wait';
export const nurserySeconds=(m:Pet)=>Math.round(54+sizeOf(m).length*8);
export const cribCount=(b:Bay)=>b.residents.filter(m=>m.bed==='egg').length;
export function kinError(b:Bay,x:Pet,y?:Pet){
  if(!y||x===y)return 'Choisis deux adultes différents';
  if(x.kind!==y.kind||x.niche!==y.niche||!sameExoWorld(x.from,y.from))return 'Espèces ou habitats différents';
  if(bodyOf(x).kin)return 'Lignée de campagne · observation uniquement';
  if(penVacancy(b)<0||cribCount(b)>=3)return 'Aucun berceau et enclos de croissance libres';
  const family=(m:Pet)=>[m.id,...m.line?.parents??[],...m.line?.elders??[]];
  const a=new Set(family(x));
  if(family(y).some(id=>a.has(id)))return 'Ascendance commune dans le registre';
  for(const m of [x,y]){
    if(m.bed!=='pen')return 'Les deux parents doivent être au vivier';
    const reason=needRest(m);
    if(reason)return m.name+' · '+reason;
    if(m.bond<30)return m.name+' · Confiance requise 30';
    if(m.nestRest>0)return m.name+' · Repos parental en cours';
    if(m.mode!==climateFor(m))return m.name+' · Régler le climat de l’enclos';
    if(m.generation>=99)return 'Cette lignée rejoint désormais les archives';
  }
  return b.stock[foodFor(x)]<2?'Prévoir deux rations pour le berceau':'';
}
/** Original species only. Select an individual seed whose *existing* world
 * morph is close to the parents. The same seed then draws the same coat
 * anywhere, including in the wild after release. */
function nextSeed(b:Bay,x:Pet,y:Pet){
  const hunter=foodFor(x)==='meat',salt=seedOf(x.id+'|'+y.id);
  let seed:number|undefined,error=Infinity;
  for(let n=0;n<128;n++){
    const value=spatialHash(salt,n,b.serial,471);
    if(b.residents.some(m=>m.seed===value)||exoNiche(x.from,{seed:value,hunter})!==x.niche)continue;
    const candidate=bornTraits(value);
    const score=(Object.keys(candidate) as (keyof Traits)[]).reduce((sum,k)=>
      sum+Math.abs(candidate[k]-(x.traits[k]+y.traits[k])*.5),0);
    if(score<error){error=score;seed=value;}
  }
  return seed;
}
function clutch(b:Bay,x:Pet,y:Pet){
  const reason=kinError(b,x,y);if(reason)return noBay(reason);
  const seed=nextSeed(b,x,y);
  if(seed===undefined)return noBay('Pas de portée viable');
  const from=structuredClone(x.from);
  const generation=1+Math.max(x.generation,y.generation);
  const child:Pet={...x,id:petId(from,seed),from,seed,name:nameFor(b,seed),generation,
    traits:bornTraits(seed),line:{names:[x.name,y.name],parents:[x.id,y.id],
      elders:[...new Set([x,y].flatMap(p=>p.line?.parents??[]))]},
    since:b.clock,strain:0,rescue:0,stall:penVacancy(b),bed:'egg',age:0,quarantine:0,
    food:100,health:100,fatigue:0,bond:12,lessons:0,outings:0,healed:0,fed:0,rests:0,
    wins:0,losses:0,rest:0,cooldown:0,nestRest:0};
  child.incubation=nurserySeconds(child);
  b.stock[foodFor(x)]-=2;
  for(const p of [x,y]){p.nestRest=180;p.fatigue=cap(p.fatigue+18);p.bond=cap(p.bond+2);}
  b.serial++;b.residents.push(child);
  return yesBay(child.name+' · Berceau réservé, génération '+generation);
}
export function stow(b:Bay,m:Pet){
  m.rescue=0;m.bed='transport';
  if(b.caravan?.id===m.id)b.caravan=null;
  return yesBay(m.name+' · Stase verrouillée');
}
export const lessonPrice=(m:Pet)=>m.lessons<3?1:2;
export const lessonNames=['Signal de rappel','Tenue du poste','Lecture de piste','Virage court','Garde','Relais'];
export function tending(s:SpeeState,id:string,action:CareCommand,choice=''):BayResult{
  const b=s.bay,m=b?.residents.find(p=>p.id===id);
  if(!b||!m)return noBay('Registre introuvable');
  if(b.trial)return noBay('Termine ou quitte l’épreuve');
  const carrier=backAtCarrier(s);
  if(action==='rename'){
    const name=choice.trim().normalize('NFC');
    if(!properName(name))return noBay('Nom de 1 à 20 caractères');
    if(b.residents.some(n=>n!==m&&n.name===name))return noBay('Nom déjà attribué');
    m.name=name;return yesBay('Nom inscrit · '+name);
  }
  if(action==='wait'||action==='quick'){
    if(m.rescue)return noBay('Compagnon à secourir · approche à pied');
    if(!b.caravan||b.caravan.id!==id||m.bed!=='escort'||!s.space?.exo?.onFoot)return noBay('Aucun compagnon au sol');
    if(action==='wait'&&m.lessons<2)return noBay('Leçon de tenue requise');
    if(action==='quick'&&m.lessons<3)return noBay('Leçon de piste requise');
    const order=action==='wait'?'stand':'trail';
    b.caravan.order=b.caravan.order===order?'follow':order;
    b.caravan.wait=b.caravan.order==='stand';
    return yesBay(m.name+' · '+(b.caravan.wait?'Attend sur place':b.caravan.order==='trail'?'Cherche une piste':'Revient au pied'));
  }
  if(!carrier)return noBay('Accoste au vaisseau-mère pour les soins');
  if(action==='climate'){
    if(!['pen','egg'].includes(m.bed)||!Object.hasOwn(climates,choice))return noBay('Réglage réservé au vivier');
    m.mode=choice as HabitatMode;
    return yesBay(m.name+' · '+climates[m.mode]);
  }
  if(action==='house'&&transported(m)){
    m.bed='pen';if(b.caravan?.id===m.id)b.caravan=null;
    return yesBay(m.name+' · Enclos '+(m.stall+1));
  }
  if(m.bed!=='pen')return noBay(m.bed==='egg'?'Éclosion en attente':'Installe la bête dans son enclos');
  const food=foodFor(m);
  if(action==='stow'){
    if(m.quarantine>0||m.strain>=60)return noBay('Visite de quarantaine requise');
    if(m.rest||!oldEnough(m))return noBay('Attendre la fin du repos et de la croissance');
    const reason=fitError(s,b,m);
    if(reason)return noBay(reason);
    return stow(b,m);
  }
  if(action==='give'){
    if(m.quarantine>0||m.strain>=60||!oldEnough(m)||m.health<70)return noBay('Le refuge attend un adulte soigné');
    finishRecord(b,m,'given');
    return yesBay(m.name+' · Confié au refuge du clan');
  }
  if(action==='sleep'){
    if(m.rest)return noBay('Déjà au repos');
    if(m.quarantine>0)return noBay('Termine le contrôle sanitaire');
    m.rest=24;m.rests++;return yesBay(m.name+' · Au repos');
  }
  if(action==='tend'){
    if(m.health>=100&&m.quarantine===0&&m.strain<=0)return noBay('Aucun soin requis');
    if(!b.stock.care)return noBay('Trousse du vivier épuisée');
    b.stock.care--;m.healed++;m.health=cap(m.health+46);m.bond=cap(m.bond+5);
    m.quarantine=Math.max(0,m.quarantine-18);m.strain=0;
    return yesBay(m.name+' · Soins prodigués');
  }
  if(action==='fortify'){
    const n=supper(m)+1;
    if(m.quarantine||m.strain>=60)return noBay('Demande d’abord un contrôle sanitaire');
    if(m.food>82&&m.fatigue<24)return noBay('Ration fortifiée inutile');
    if(b.stock[food]<n||b.stock.care<1)return noBay('Réserves insuffisantes pour cette préparation');
    b.stock[food]-=n;b.stock.care--;m.fed++;m.bond=cap(m.bond+7);
    m.food=cap(m.food+56);m.fatigue=cap(m.fatigue-28);
    return yesBay(m.name+' · Ration fortifiée servie');
  }
  if(action==='feed'){
    const n=supper(m);
    if(m.food>92)return noBay('Repas déjà pris');
    if(b.stock[food]<n)return noBay('Réserve insuffisante · '+foods[food]);
    b.stock[food]-=n;m.fed++;m.food=cap(m.food+38);m.bond=cap(m.bond+6);
    return yesBay(m.name+' · Repas servi');
  }
  if(action==='clutch'){
    const y=b.residents.find(p=>p.id===choice);
    return y?clutch(b,m,y):noBay('Choisis le second parent');
  }
  if(action==='lesson'){
    const blocked=needRest(m);
    if(blocked)return noBay(blocked);
    if(m.cooldown>0)return noBay('Pause entre les leçons');
    if(m.mode!==climateFor(m))return noBay('Le climat de l’enclos ne convient pas');
    if(m.lessons>=lessonNames.length)return noBay('Toutes les leçons sont acquises');
    const price=lessonPrice(m);
    if(b.stock[food]<price)return noBay('Prévoir '+price+' ration(s)');
    b.stock[food]-=price;m.bond=cap(m.bond+10);m.fatigue=cap(m.fatigue+13);m.cooldown=12;
    return yesBay(m.name+' · '+lessonNames[m.lessons++]);
  }
  return noBay('Opération indisponible');
}
export function properName(name:unknown):name is string{
  return typeof name==='string'&&name.length>0&&name.length<=20&&name===name.trim()&&/^[\p{L}\p{M}0-9’' -]+$/u.test(name);
}

/** Time aboard is simulated only while playing. Stasis, pause and closing
 * the browser cannot starve the crew. During a lapse of care the ward puts
 * an animal in protected rest rather than silently deleting it. */
export function ageBay(b:Bay,dt:number){
  if(!(dt>0&&Number.isFinite(dt)))return;
  b.clock+=dt;b.garden-=dt;
  if(b.garden<=0){
    const harvest=1+Math.floor(-b.garden/stockPeriod);
    b.garden+=harvest*stockPeriod;
    b.stock.fronds=Math.min(maxFood,b.stock.fronds+3*harvest);
    b.stock.meat=Math.min(maxFood,b.stock.meat+2*harvest);
    b.stock.care=Math.min(8,b.stock.care+harvest);
  }
  for(const m of b.residents){
    if(m.bed==='transport'||m.bed==='cradle'||m.id===b.trial?.id)continue;
    const stable=m.bed==='escort'||m.mode===climateFor(m);
    let elapsed=dt;
    if(m.bed==='egg'){
      if(!stable)continue;
      elapsed=Math.max(0,dt-m.incubation);m.incubation=Math.max(0,m.incubation-dt);
      if(m.incubation>0)continue;
      m.bed='pen';m.quarantine=12;
    }
    const asleep=Math.min(elapsed,m.rest),awake=elapsed-asleep;
    m.rest-=asleep;m.nestRest=Math.max(0,m.nestRest-elapsed);m.cooldown=Math.max(0,m.cooldown-elapsed);
    const dock=m.bed==='pen';
    // The fictional stasis sickness is local to one sealed stall.
    // Once symptomatic it needs care, even after resetting the habitat.
    if(dock)m.strain=cap(m.strain+elapsed*(stable?m.strain>=60?0:-.4:1));
    if(stable&&m.strain<60){
      m.quarantine=Math.max(0,m.quarantine-elapsed);
      if(m.food>15&&m.health>=50)m.age=Math.min(adult,m.age+elapsed);
    }
    const active=dock?0:1;
    m.food=cap(m.food-(elapsed*.029+active*awake*.078+(!oldEnough(m)?.05:0)*elapsed));
    if(dock&&m.food<19){
      const ration=foodFor(m),n=supper(m);
      if(b.stock[ration]>=n){b.stock[ration]-=n;m.food=cap(m.food+38);m.fed++;}
    }
    m.fatigue=cap(m.fatigue+awake*(active?.23:dock&&stable?-.14:.18)-asleep*2.35);
    const risk=Number(m.strain>=60)+Number(!stable)+Number(m.food<=5)+Number(m.fatigue>95);
    if(risk){
      m.health=Math.min(m.health,Math.max(1,m.health-elapsed*.11*risk));
      m.bond=cap(m.bond-.028*elapsed);
    }else if(dock&&stable&&m.food>35){
      m.health=cap(m.health+asleep*.62);
    }
  }
}

export function boardingSummary(s:SpeeState){
  const b=s.bay;
  if(!b)return;
  const room=locker(s),live=manifest(b);
  return {room,occupied:live.length,reserved:b.residents.length};
}
export function admitWild(b:Bay,m:Pet){
  if(b.caravan||b.residents.length>=floorCapacity||b.residents.some(x=>x.id===m.id||x.stall===m.stall))return false;
  b.serial++;b.residents.push(m);
  b.caravan={id:m.id,where:{system:m.from.system,body:m.from.body},at:{...m.from.site},heading:0,wait:false,order:'follow'};
  return true;
}
export {bornTraits};
