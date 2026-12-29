import {
  HOMEWORLD_REGION_HAZARD_V68 as danger,HOMEWORLD_REGION_TRACES_V68 as traces,
  REGION_WARD_IDS_V68 as wards,REGION_CHALLENGE_IDS_V68 as charges,
  REGION_FAUNA_ART_V68 as fauna,REGION_TRACK_IDS_V68 as tracks,REGION_WARD_POSTS_V68 as posts,
  regionResidentPositionV68 as actor,regionHazardPhaseV68 as phase,
  type HomeworldRegionStateV68 as Run,
} from '../systems/homeworldRegionsV68';
import {RESIDENCE_HOUSES_V149 as homes,houseForBuildingV149 as residence} from '../systems/residenceV149';
import {guideToPad} from './convoyPad';
import {MARSH,boardingPoint} from './marshPassage';
import {trouble} from './regionalRelief';
import {postAt} from './regionalSurvey';
import {byStation} from './regionalStations';
import {MILE_ZERO,U,towns,byRegion,onEstate,type XZ,type Town} from './regionalLand';
import {
  guided,allowedIn,contractLeg,approachOf,homeGround,guestList,type Travels,type Destination,
} from './regionalTravels';
import {byDoor} from './civicDoors';
import {facing} from './civicWalk';
import type {SpeeState} from './simulation';

type Target={at:XZ;name:string;hint?:string;critical?:boolean};
type Spot=NonNullable<ReturnType<typeof homeGround>>;
export function hostName(t:Town,id:string){
  return residence(t.id,id)?.title??t.r.buildings.find(d=>d.id===id)?.label??id;
}
function resident(t:Town,id:string,b?:Travels):Target|undefined{
  const npc=t.r.residents.find(n=>n.id===id);if(!npc)return;
  const r=b?.trips[t.id]?.run;
  const guest=r&&b&&guestList(b,r).find(g=>g.residentId===id);
  if(guest?.inside){
    const home=t.doorways.find(d=>residence(t.id,d.building.id)?.id===b?.house.activeResidenceId);
    if(home)return {at:home.at,name:npc.name+' · en visite'};
  }
  return {at:t.at(guest??actor(npc,r?.tick??0)),name:npc.name+' · '+npc.role};
}
export function risk(t:Town,r:Run){
  const cycle=danger.warningTicks+danger.activeTicks+danger.calmTicks;
  const tick=r.tick%cycle,part=phase(tick);
  const rest=part==='warning'?danger.warningTicks-tick:part==='active'?danger.warningTicks+danger.activeTicks-tick:cycle-tick;
  const range=Math.hypot(r.actor.x-danger.x,r.actor.y-danger.y);
  const inside=range<danger.radius;
  return {part,sec:Math.ceil(rest/6)/10,name:t.r.hazard,inside,range:range*U,
    label:part==='warning'?'Alerte':part==='active'?'Danger':'Accalmie'};
}
const coffret={x:7720,y:2220} as const;
function aimField(t:Town,r:Run,needsBox:boolean,objective?:Run['eventReceipts'][number]):Target|undefined{
  const at=t.at;
  const f=r.fauna,h=risk(t,r),n=t.id,tall=r.eventReceipts;
  const active=f.phase!=='retreated'&&f.phase!=='quiet';
  if(tracks.includes(n)&&!tall.includes('track')){
    const d=Math.hypot(r.actor.x-f.x,r.actor.y-f.y);
    return {at:at(f),name:fauna[n]?.name??'Faune',
      hint:r.observedTicks>=90?'Inscris l’observation à portée.':
      d<210?'Recule à plus de 4,83 m.':d>550?'Observe entre 4,83 et 12,65 m.':
      'À bonne distance · '+Math.floor(100*r.observedTicks/90)+' %'};
  }
  if(charges.includes(n)&&(active||!tall.includes('challenge')&&(!r.recovered||objective==='challenge'))){
    const total=f.phase==='warning'?70:f.phase==='charge'?85:160;
    const time=(Math.max(0,total-f.ticks)/60).toFixed(1).replace('.',',')+' s';
    return {at:at(f),name:f.phase==='quiet'?'Épreuve de maîtrise':
      Math.min(2,f.evaded)+'/2 esquives · '+Math.min(3,f.touches)+'/3 touches',critical:active,
      hint:f.phase==='warning'?'Quitte l’axe rouge · '+time:f.phase==='charge'?'Charge · Reste de côté':
      f.phase==='recovery'?f.touchedThisRecovery?'Touche inscrite · Écarte-toi':'Approche à 3,68 m · '+time:
      'Démarre la maîtrise ou rends ton rapport.'};
  }
  if(wards.includes(n)&&!tall.includes('ward')&&r.protectedPosts.length<2&&(!r.recovered||objective==='ward')){
    const post=posts.find(p=>!r.protectedPosts.includes(p.id))!;
    return {at:at(post),name:'Balise '+(r.protectedPosts.length+1)+' sur 2',
      hint:h.part==='warning'?'Fixe la balise avant la fin du signal.':'Attends le signal près de la balise.',critical:h.part==='warning'};
  }
  if(r.recovered&&objective!=='ward'||!needsBox&&(tall.includes('ward')||tall.includes('challenge')))return;
  if(!r.evaded){
    if(h.part==='warning'&&(r.hazardArmed||h.inside)){
      const west=r.actor.x<danger.x;
      // Use the nearest edge of the danger ring. The four cardinal
      // exits all lie on the walkable portion of the field.
      const along=Math.abs(r.actor.x-danger.x)>Math.abs(r.actor.y-danger.y);
      return {at:at({x:danger.x+(along?(west?-412:412):0),y:danger.y+(along?0:r.actor.y>danger.y?412:-412)}),
        name:h.inside?'Sors du cercle':'Reste à l’écart',critical:true,hint:'Franchis la limite avant le danger.'};
    }
    return {at:at(danger),name:'Zone du poste',hint:h.part==='warning'?'Entre dans le cercle, puis ressors.':
      h.part==='active'?'Reste hors du cercle.':'Attends près du bord. Entre et ressors au signal.'};
  }
  // Approach the marked front of the chest, not the centre of its mesh.
  return {at:at(coffret),name:'Coffret du poste',hint:h.part==='calm'?'Relève le coffret.':'Attends l’accalmie.'};
}
export function errand(t:Town,b?:Travels):Target{
  const r=b?.trips[t.id]?.run,guide=resident(t,'guide',b)!;
  if(!r||!guided(r))return {...guide,hint:'Écoute le pisteur sur la place.'};
  const trace=traces[r.traces.length];
  if(trace)return {at:t.at(trace),name:trace.label+' sur 3',hint:'Suis les bornes. Inspecte chaque trace.'};
  const leg=contractLeg(b);
  const pinned=leg?.target?.region===t.id?leg:undefined;
  const goal=pinned?.locked?undefined:pinned?.action;
  // No contract may bypass the first report unlocking the Reserve or
  // retroactively claim a patrol that was in progress when it was signed.
  if(pinned&&(r.fauna.phase==='quiet'||r.fauna.phase==='retreated')){
    if(pinned.locked&&r.eventReceipts.length)return {...guide,hint:'Remets ce rapport pour ouvrir la Réserve.'};
    if(!pinned.step?.runId&&r.eventReceipts.length)return {...guide,hint:r.reported?
      'Demande une nouvelle sortie au pisteur.':'Termine cette patrouille puis demande une nouvelle sortie.'};
    if(pinned.step?.proof)return {...guide,hint:'Fais confirmer le retour · '+pinned.definition.title};
  }
  const wantsBox=goal==='recover'||!!b&&homes.some(h=>h.regionId===t.id&&b.house.missions[h.id]?.status==='active');
  const field=aimField(t,r,wantsBox,goal);
  if(field)return field;
  return r.reported&&!wantsBox?{...guide,hint:'Rapport remis · Nouvelle sortie disponible.'}:{...guide,hint:'Rends compte au pisteur.'};
}
export function targetFor(mark:Destination,b?:Travels):Target{
  const t=byRegion.get(mark.region)!,id=mark.goal;
  const station=byStation.get(id);
  if(station)return {at:station.at,name:station.site.label,hint:'Rejoins le support à pied puis arrête-toi.'};
  if(id==='speeder'&&t.id===MARSH)return {at:boardingPoint(b),name:'Hunter Speeder',hint:'Rejoins la selle du véhicule de reconnaissance.'};
  if(id==='return')return {at:MILE_ZERO,name:'La première cité'};
  if(id==='gate'){
    const i=b?.routes[t.id]??0,post=t.route[i];
    return post?{at:post.at,name:post.name+' · '+(i+1)+'/'+t.route.length}:{at:t.hub,name:t.r.village};
  }
  if(id==='place')return {at:t.hub,name:t.r.village};
  if(id==='trail')return errand(t,b);
  if(id==='field')return {at:t.field,name:'Poste extérieur'};
  const d=t.doorways.find(k=>k.building.id===id);
  if(d)return {at:d.at,name:hostName(t,d.building.id)};
  return resident(t,id,b)!;
}
export function nearProvince(p:XZ){
  let best=towns[0],distance=Infinity;
  for(const t of towns){
    const u=t.axis(p.x,p.z),v=t.side(p.x,p.z);
    const d=Math.hypot(v,Math.max(0,-u,u-t.length));
    if(d<distance){distance=d;best=t;}
  }
  return best;
}
export function roadBrief(s:SpeeState,p:Spot,note?:string){
  const b=s.provinces,estate=onEstate(p.x,p.z),mark=b?.mark;
  const stop=postAt(p,s.space?.exo?.motion??0,b);
  if(stop){
    const t=byRegion.get(stop.site.region)!,d=byStation.get(stop.site.id)!;
    const locked=!allowedIn(b,t.id);
    return {heading:stop.site.label,subtitle:'Sites de terrain',name:t.r.name,region:t.id,
      key:!locked&&stop.ready?stop.action:undefined,kind:stop.site.kind,alert:undefined,
      target:{at:d.at,name:stop.site.kind==='camp'?'Foyer':'Support',...facing(d.at.x-p.x,d.at.z-p.z,p.heading),
        critical:false,hint:undefined},
      note:locked?'Remets le rapport du Désert de Verre.':stop.reason??'Consulte ton carnet avec le plan des territoires.',central:false};
  }
  const garage=b?.motors?.guide;
  if(garage&&!estate){
    const outbound=garage==='out',t=nearProvince(p);
    const {target,remaining,ford}=guideToPad(p,outbound);
    const d=Math.round(remaining);
    return {heading:outbound?'Dépôt des Forges':'Forges profondes',subtitle:d+' m par les lacets',
      name:'Aire des convois',region:t.id,key:undefined,kind:undefined,alert:undefined,
      target:{at:target,name:target.name,...facing(target.x-p.x,target.z-p.z,p.heading),critical:false,
        hint:ford?'Traverse le gué entre les deux berges.':d<5?outbound?'Approche de la selle.':'Entre et retrouve le mécanicien.':undefined},
      note:trouble(p.x,p.z)??note,central:p.far<642};
  }
  if(!estate&&!mark&&p.far<642)return;
  const t=estate??(mark?byRegion.get(mark.region)!:nearProvince(p));
  const r=estate&&b?.trips[t.id]?.run;
  const local=r&&t.village(p.x,p.z);
  const q=approachOf(s),a=q?.a;
  // Never label a movement, a held observation or a closed timing
  // window as an E command. The bearing and countdown remain visible.
  const key=!a||!r?undefined:
    a.kind==='fauna'&&(!r.eventReceipts.includes('track')?r.observedTicks<90:
      r.fauna.phase!=='quiet'&&(r.fauna.phase!=='recovery'||r.fauna.touchedThisRecovery))?undefined:
    a.kind==='cache'&&(r.recovered||r.traces.length<3||r.evaded<1||phase(r.tick)!=='calm')?undefined:
    a.kind==='ward'&&(r.protectedPosts.includes(a.id)||r.traces.length<3||phase(r.tick)!=='warning')?undefined:
    a.kind==='trace'&&!guided(r)?undefined:a;
  const locked=!allowedIn(b,t.id);
  const gate={region:t.id,goal:'gate'};
  const toward=locked?{region:'glass-desert' as const,goal:'trail'}:mark??(r?{region:t.id,goal:'trail'}:gate);
  const home=!locked&&!mark&&s.civic?.way&&byDoor.get(s.civic.way);
  const ideal:Target=home?{at:home,name:home.name,hint:'La première cité · '+home.district}:targetFor(toward,b);
  const ep=r&&local&&local.x>4060?errand(t,b):undefined;
  const hazard=trouble(p.x,p.z);
  const dst=ep?.critical?ep:ideal;
  const parts=facing(dst.at.x-p.x,dst.at.z-p.z,p.heading);
  const alert=r&&local&&local.x>6470?risk(t,r):undefined;
  return {heading:estate?t.r.village:'Corniche · '+t.r.name,subtitle:estate?t.r.clan:'Monde natal',
    name:t.r.name,region:t.id,key:key?.label.replace(' : ',' · '),kind:key?.kind,alert,
    target:{...dst,...parts},note:hazard??(locked?'Remets le rapport du Désert de Verre.':note),
    central:!estate&&p.far<642};
}
