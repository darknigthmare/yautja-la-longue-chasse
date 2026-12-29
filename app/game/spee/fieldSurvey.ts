import {planetaryJournalV4,buildPlanetaryExpeditionLevelV4,planetaryExpeditionIdentityV4,
  type PlanetaryExpeditionActiveV4,type PlanetaryDepartureCommandV4,type PlanetaryExpeditionsV4} from '../systems/planetaryJournalV4';
import {planetaryFaunaEncountersV4,type PlanetaryEncounterReportV4} from '../systems/planetaryFaunaV4';
import {planetaryDestinationV1} from '../systems/planetaryDestinationsV1';
import {starLanding,starSystem} from './starflight';
import {CAMP_OFFSET,FIELD_SCALE,fieldAtlas,fieldBand,fieldX,type FieldSite,type FieldXY} from './fieldAtlas';
import {contactPlan,newContact,observeContact,stepContacts,validContact,
  int,shape,xy,distance,type Contact,type FieldDamage,type FieldEye,type FieldInput} from './fieldActors';
import {wrap,rangeTo} from './bodyFrame';
import type {SpeeState} from './simulation';
import type {ExoSurface} from './exoSurface';

/** One journal per SPEE save, never the active campaign slot. The Canvas
 * checkpoint format is not accepted. V4 still validates the departure,
 * the order of the contacts, logistics, receipts and the previous visit. */
const owner='spee/v34/journal';
const host=planetaryJournalV4();
const HZ=60;
const limit=86400*HZ;
type Stamp=FieldXY&{tick:number};
type Walk={
  run:string;tick:number;stamps:Stamp[];held:number;
  contacts:Contact[];aboard:boolean;
};
export type SurveyBook={log:PlanetaryExpeditionsV4;walk:Walk|null};
type Goal=FieldXY&{
  id:string;role:string;title:string;radius:number;hold:number;
  action:'reach'|'hold'|'scan'|'interact';
};
export type SurveyOrder=PlanetaryDepartureCommandV4;
export type FieldReply={ok:boolean;message:string};
export type SurveyTick={message?:string;harm:FieldDamage[];save?:boolean;alert?:boolean};
const no=(message:string):FieldReply=>({ok:false,message});
function project(a:PlanetaryExpeditionActiveV4,site:FieldSite){
  const level=buildPlanetaryExpeditionLevelV4(a)!,scene=level.authoredScene!;
  const z=a.routeId==='high'?-fieldBand:fieldBand;
  const goals=scene.objectives.map((o):Goal=>{
    const v=o.sites[0],role=o.id.slice(o.id.lastIndexOf('-')+1);
    return {id:o.id,role,title:o.label,action:o.action as Goal['action'],radius:v.radius*FIELD_SCALE,
      hold:Math.round((v.holdSeconds??0)*HZ),x:fieldX(v.x),z:role==='evidence'?z:0};
  });
  const siteCount=goals.length;
  goals.push({id:scene.extractionObjectiveId,role:'extraction',action:'reach',
    title:'Rejoindre le point de retrait',x:fieldX(level.world.extraction.x),z:0,hold:0,radius:1.55});
  const list=planetaryFaunaEncountersV4(a.bodyId,a.regionId);
  const contacts=scene.actors.map((u,i)=>contactPlan(list[i],a.encountersAtDeparture[i],u.x,i,
    goals.findIndex(g=>g.id===u.enabledAfter)+1));
  return {a,site,siteCount,goals,contacts,trap:level.world.hazards[0],missionId:level.world.missionId,
    parking:site.parking(a.insertionSiteId==='camp')};
}
export type SurveyPlan=ReturnType<typeof project>;
const immutable=new WeakMap<PlanetaryExpeditionActiveV4,SurveyPlan>();
function chart(a:PlanetaryExpeditionActiveV4){
  const previous=immutable.get(a);
  if(previous)return previous;
  const d=planetaryDestinationV1(a.bodyId);
  const b=d&&starSystem(d.systemId)?.bodies.find(p=>p.id===a.bodyId);
  const site=b&&fieldAtlas(b)?.sites.find(g=>g.id===a.regionId);
  if(!site?.survey)return;
  const plate=project(a,site);
  immutable.set(a,plate);
  return plate;
}
export function activeSurvey(s:SpeeState){
  const b=s.surveys;
  const a=b?.log.active,w=b?.walk;
  if(!a||!w||a.runId!==w.run)return;
  const plan=chart(a);
  if(plan)return {plan,w,goal:plan.goals[w.stamps.length]};
}
const overSite=(s:SpeeState,id:string)=>{
  const log=s.phase==='space'&&s.space;
  return !!log&&!log.interior&&!log.boarding&&!log.exo&&!!log.interstellar&&
    log.interstellar.mode!=='boost'&&starLanding(log.interstellar)?.id===id;
};
export function openSurvey(s:SpeeState,order:SurveyOrder):FieldReply{
  if(!overSite(s,order.bodyId))return no('Rejoindre l’orbite de la planète.');
  if(s.provinces?.trails?.active||s.surveys?.walk)return no('Un départ est déjà inscrit au journal.');
  const result=host.beginPlanetaryExpeditionV4(s.surveys?.log,owner,order,
    {elapsedGameMsAtDeparture:Math.min(Math.floor(s.physical*1000),31_557_600_000_000)});
  if(!result.accepted)return no(result.message);
  const a=result.state.active!,plan=chart(a);
  if(!plan)return no('Carte indisponible.');
  s.surveys={log:result.state,walk:{run:a.runId,tick:0,stamps:[],held:0,
    contacts:plan.contacts.map(newContact),aboard:false}};
  return {ok:true,message:result.message};
}

function report(plan:SurveyPlan,w:Walk):PlanetaryEncounterReportV4{
  return {...planetaryExpeditionIdentityV4(plan.a),elapsedSeconds:w.tick/HZ,
    actors:w.contacts.map((actor,i)=>{
      const p=plan.contacts[i];
      return {actorId:p.id,rosterId:p.kind,health:actor.hp,maxHealth:p.max,
        active:w.stamps.length>=p.enabled,alive:actor.hp>0,scanned:p.observed||actor.scanned!==null,
        observedAtSeconds:actor.scanned===null?null:actor.scanned/HZ};
    })};
}
/** A camp is retained on retreat, a cache only after extraction. V4
 * receipts pay no money, honour, species bonus or hunting trophy. */
function close(s:SpeeState,outcome:'success'|'abandoned'|'failed'):FieldReply{
  const c=activeSurvey(s);
  if(!c)return no('Aucune sortie en cours.');
  const {w,plan}=c;
  const completed=plan.goals.slice(0,Math.min(w.stamps.length,plan.siteCount));
  if(outcome==='success'){
    if(!w.aboard||c.goal||!overSite(s,plan.a.bodyId))return no('Le rapport doit quitter le sol avec son porteur.');
    completed.push(plan.goals[plan.siteCount]);
  }
  const result=host.settlePlanetaryExpeditionV4(s.surveys!.log,owner,w.run,{missionId:plan.missionId,outcome,
    completedObjectiveIds:completed.map(g=>g.id),elapsedSeconds:w.tick/HZ,planetaryEncounterReportV4:report(plan,w)});
  if(!result.accepted)return no(result.message);
  s.surveys={log:result.state,walk:null};
  return {ok:true,message:outcome==='success'?'Relevé rapporté · '+plan.site.survey!.region.name:
    'Sortie close · observations conservées'};
}
export function leaveSurvey(s:SpeeState,run:string,lost=false){
  if(s.surveys?.walk?.run!==run)return no('La sortie a changé.');
  return close(s,lost?'failed':'abandoned');
}
export function surveyOrbit(s:SpeeState){
  const log=s.space;
  if(!log?.interstellar||log.exo||!s.surveys?.walk?.aboard)return;
  const done=close(s,'success');
  log.interstellar.warning=done.message.slice(0,98);
}
export function surveyBerth(s:SpeeState,wasWalking:boolean){
  const e=s.space?.exo,c=activeSurvey(s);
  if(!e||!c||e.body!==c.plan.a.bodyId)return;
  if(e.onFoot)c.w.aboard=false;
  else if(wasWalking&&!c.goal&&e.phase==='landed'&&
    rangeTo(e,c.plan.parking,c.plan.site.radius).distance<=9.001)c.w.aboard=true;
}
export function validSurveys(s:SpeeState,b:SurveyBook){
  if(!shape(b,'log walk')||!b.log)return false;
  const log=host.normalizePlanetaryExpeditionsV4(b.log,owner);
  if(!log)return false;
  const w=b.walk,a=log.active;
  // This host never imports a prior campaign or a checkpoint. Bound
  // the global sequence by the actual number of receipts and visits.
  const visits=Object.values(log.bodies).reduce((n,v)=>n+Object.values(v.regions).reduce((x,r)=>x+r.visits,0),0);
  if(log.nextSequence!==visits+1+Number(!!a)||log.settledRunIds.length!==Math.min(64,visits)||
    log.settledRunIds.some((id,i)=>Number(id.split('-')[2])!==visits-log.settledRunIds.length+i+1)||
    (log.lastReturn?.runId??null)!==(log.settledRunIds.at(-1)??null))return false;
  if(!a)return w===null;
  if(!w||!shape(w,'run tick stamps held contacts aboard')||w.run!==a.runId||!int(w.tick,0,limit)||
    !Array.isArray(w.stamps)||!Array.isArray(w.contacts)||typeof w.aboard!=='boolean')return false;
  const plan=chart(a);
  if(!plan||w.stamps.length>plan.goals.length||!int(w.held,0,Math.max(0,(plan.goals[w.stamps.length]?.hold??0)-1))||
     w.contacts.length!==plan.contacts.length)return false;
  const e=s.space?.exo;
  if(w.aboard&&(w.stamps.length!==plan.goals.length||!e||e.onFoot||e.body!==a.bodyId))return false;
  let time=0;
  for(const [i,p] of w.stamps.entries()){
    const g=plan.goals[i],previous=w.stamps[i-1];
    if(!shape(p,'tick x z')||!xy(p)||!int(p.tick,time+Math.max(1,g.hold),w.tick)||distance(g,p)>g.radius+1e-5||
      previous&&distance(previous,p)>(p.tick-time)*1.5+.01)return false;
    time=p.tick;
  }
  if(w.tick<time+w.held)return false;
  return w.contacts.every((actor,i)=>{
    const p=plan.contacts[i],since=w.stamps[p.enabled-1]?.tick;
    return validContact(actor,p,w.tick,since);
  });
}

export function fieldEye(site:FieldSite,e:ExoSurface,high=0):FieldEye{
  const {x,z}=site.local(e);
  return {x,z,face:wrap(e.heading-site.origin.heading),pitch:e.pitch,high,speed:e.motion};
}
function atRoute(s:SpeeState){
  const c=activeSurvey(s),e=s.space?.exo;
  if(!c||!e?.onFoot||!e.ship||e.underground||c.plan.a.bodyId!==e.body)return;
  const site=c.plan.site;
  if(rangeTo(e.ship,c.plan.parking,site.radius).distance>9.001||
    rangeTo(e,site.origin,site.radius).distance>176)return;
  return {...c,e,site};
}
function complete(w:Walk,eye:FieldEye){
  w.stamps.push({tick:w.tick,x:eye.x,z:eye.z});w.held=0;
}
const closeTo=(goal:Goal,eye:FieldEye)=>eye.high<.25&&distance(goal,eye)<=goal.radius;
function available(w:Walk,eye:FieldEye){
  const last=w.stamps.at(-1);
  return last?w.tick>last.tick&&(w.tick-last.tick)*1.5+.01>=distance(last,eye):w.tick>0;
}
export function recordSurveyAction(s:SpeeState,action:'scan'|'interact',input:FieldInput){
  const c=atRoute(s);
  if(!c)return;
  const {e,site,goal,w,plan}=c;
  const eye=fieldEye(site,e,input.high);
  const scanning=action==='scan';
  if(input.busy||input.health<=0||scanning&&!input.mask)return;
  if(goal&&goal.action===action&&closeTo(goal,eye)&&available(w,eye)){
    complete(w,eye);
    return goal.title;
  }
  if(!scanning)return;
  let seen=-1,near=Infinity;
  for(const [i,a] of w.contacts.entries()){
    const p=plan.contacts[i],d=distance(eye,a);
    if(w.stamps.length<p.enabled||p.observed||a.scanned!==null||d>=near||!observeContact(site,eye,input.health,a,p))continue;
    seen=i;near=d;
  }
  if(seen>=0){
    w.contacts[seen].scanned=w.tick;
    return 'Contact relevé · '+plan.contacts[seen].name;
  }
}

/** The V2 hazard lives on the low route. Its clock includes all earlier
 * visits. Its active interval, warning, severity and traction are native. */
function hazard(plan:SurveyPlan,tick:number,x:number,z:number){
  const h=plan.trap,cycle=h.cycle;
  const phase=cycle?(tick/HZ+cycle.phaseSeconds)%cycle.periodSeconds:0;
  const active=!cycle||phase<cycle.activeSeconds;
  const ahead=!!cycle&&!active&&cycle.periodSeconds-phase<=h.telegraphSeconds;
  const inside=x>=fieldX(h.x)&&x<=fieldX(h.x+h.width)&&Math.abs(z-fieldBand)<2.06;
  return {active,ahead,inside,exposed:inside&&active};
}
export function surveyPace(s:SpeeState){
  if(!s.surveys?.walk)return 1;
  const c=atRoute(s);
  if(!c)return 1;
  const {x,z}=c.site.local(c.e);
  return hazard(c.plan,c.w.tick,x,z).exposed?c.plan.trap.movementMultiplier:1;
}

export function tickSurvey(s:SpeeState,input:FieldInput):SurveyTick|undefined{
  const w=s.surveys?.walk;
  if(!w)return;
  const c=atRoute(s);
  if(!c){w.held=0;return;}
  if(input.health<=0||w.tick>=limit-1){
    const done=close(s,'failed');
    return {harm:[],message:done.message,save:done.ok};
  }
  w.tick++;
  const {site,goal,plan,e}=c,eye=fieldEye(site,e,input.high);
  const event:SurveyTick={harm:[]};
  const trap=hazard(plan,w.tick,eye.x,eye.z);
  if(trap.exposed&&eye.high<.52){
    if(w.tick%30===0&&plan.trap.damagePerSecond>0)
      event.harm.push({id:plan.trap.id,damage:plan.trap.damagePerSecond/2});
    if(plan.trap.revealsCloak)event.alert=true;
  }
  stepContacts(site,eye,event.alert?{...input,hidden:false}:input,w.contacts,plan.contacts,
    w.stamps.length,w.tick,event.harm);
  // Grounded contact is required at every waypoint. In particular a
  // scan from orbit cannot fill the journal, even over the correct site.
  if(goal&&closeTo(goal,eye)&&available(w,eye)){
    if(goal.action==='hold'&&eye.speed<.18&&!input.busy&&!event.harm.length)w.held++;
    else w.held=0;
    if(goal.action==='reach'||goal.action==='hold'&&w.held>=goal.hold){
      complete(w,eye);
      event.save=true;event.message=goal.title;
    }
  }else w.held=0;
  return event;
}

export function surveyStatus(s:SpeeState){
  const c=activeSurvey(s),e=s.space?.exo;
  if(!c||!e||e.body!==c.plan.a.bodyId)return;
  const {w,plan,goal}=c,site=plan.site,region=site.survey!,high=plan.a.routeId==='high';
  const lane=high?-fieldBand:fieldBand;
  const pilot=site.local(e),distanceToPad=rangeTo(e.ship??e,plan.parking,site.radius).distance;
  const walking=e.onFoot&&distanceToPad<=9.001;
  const next=goal&&walking?goal:undefined;
  const reached=!!next&&distance(pilot,next)<=next.radius;
  const journey=next&&next.x>region.fork&&pilot.x<region.fork-2.2;
  const crossing=next&&next.role==='landmark'&&pilot.x<region.bridge-.75&&Math.abs(pilot.z)>2;
  const back=next&&(next.role==='exit'||next.role==='return')&&pilot.x>region.fork+3.4;
  const campExit=walking&&!goal&&plan.a.insertionSiteId==='camp'&&pilot.x<CAMP_OFFSET.x-1.25&&pilot.z>-1.2;
  const point=campExit?{x:CAMP_OFFSET.x,z:0}:journey?{x:region.fork,z:0}:crossing?{x:region.bridge,z:lane}:
    back&&pilot.x>region.bridge+1.85?{x:region.bridge,z:lane}:
    back&&pilot.x>region.evidence+1.85?{x:region.evidence,z:lane}:
    back&&pilot.x>region.fork+1.24?{x:region.fork,z:0}:next;
  const target=point?site.point(point.x,point.z):e.ship??plan.parking;
  const way=rangeTo(e,target,site.radius);
  const trap=hazard(plan,w.tick,pilot.x,pilot.z);
  const threat=w.contacts.findIndex((a,i)=>w.stamps.length>=plan.contacts[i].enabled&&a.state==='warn');
  const aiming=walking&&!e.underground?w.contacts.findIndex((a,i)=>{
    const p=plan.contacts[i];
    return w.stamps.length>=p.enabled&&a.scanned===null&&!p.observed&&observeContact(site,fieldEye(site,e),1,a,p);
  }):-1;
  const line=!e.onFoot?(w.aboard?'Rapporter le relevé en orbite':distanceToPad>9?'Aire de pose':e.phase==='landed'?'Débarquer':'Se poser'):
    !walking?'Reprendre la navette · pose hors zone':!goal?'Rejoindre la navette':journey?'Rejoindre le seuil':
    point!==next?high?'Longer la corniche':'Suivre la voie basse':goal.title;
  return {site,plan,w,goal:next,target,way,line,turn:wrap(way.bearing-e.heading),reached,trap,pilot,high,
    threat,aiming,warning:walking&&trap.inside&&(trap.active||trap.ahead),route:high?region.region.highRoute:region.region.lowRoute};
}
