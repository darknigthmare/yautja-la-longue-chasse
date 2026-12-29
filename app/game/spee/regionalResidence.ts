import {
  applyResidenceActionV149 as change,houseForBuildingV149 as houseAt,houseV149 as houseFor,
  residenceAccessV149 as accessFor,RESIDENCE_SLOT_IDS_V149 as slots,RESIDENCE_SLOTS_V149 as storage,
  roomsForHouseV149 as roomsAt,scenesForHouseV149 as scenesAt,houseMissionActionsV149 as sequence,
  type ResidenceActionV149 as ResidenceAction,
} from '../systems/residenceV149';
import {
  inviteGuestV150,visitViewV150,GUEST_IDS_V150 as neighbours,guestResidentV150 as resident,
  inspectThresholdMarkV150,remindersV150,readReminderV150,guestRouteV150,routeLengthV150,GUEST_SPEED_V150,
} from '../systems/residenceLifeV150';
import {
  guestsAtHouseV154,sceneCompanyV154,sceneGesturesV154,sceneOptionsV154,sceneTriggerV154,sceneConsequenceV154,
  type SceneContextV154,type SceneActionV154,
} from '../systems/residenceScenesV154';
import {
  materialsSoldAtV158,buyMaterialV158,applySceneActionWithStockV158,emptyPathObjectsV158,
  MATERIAL_PRICE_V158,sceneMaterialNeedsV158,MATERIAL_SOURCES_V158,
} from '../systems/pathObjectsV158';
import type {SpeeState} from './simulation';
import type {ProofContext} from './civicInquiry';
import {byRegion,towns,type RegionId} from './regionalLand';
import {allowedIn,clanMarks,localJourney,settle} from './regionalTravels';
import {canSend,sendVisitor,approachVisit} from './regionalVisitors';

export type HouseRequest=
  |ResidenceAction
  |SceneActionV154
  |{kind:'inspect'}
  |{kind:'buy';item:string}
  |{kind:'read';id:string}
  |{kind:'invite';id:string}
  |{kind:'receive';from:RegionId};

export type HouseMessage={ok:boolean;message:string};
export type HouseDialog=NonNullable<ReturnType<typeof household>>;

/** The three V149 rooms occupy parts of the existing V68 envelope.
 * The threshold, cot and workbench are actual, disjoint locations.
 * The open centre remains navigable with every layout. */
export function roomAt(p:{x:number;y:number}):keyof typeof floorNames{
  if(p.y>=446)return 'P1';
  return p.x>441?'P2':p.x<319?'P3':'hall';
}
export const floorNames={P1:'Accueil',P2:'Repos et mémoire',P3:'Atelier',hall:'Registre'};
export function houseNow(s:SpeeState){
  const b=s.provinces,q=b?.inside;
  if(!q||!b)return;
  const r=b.trips[q.id]!.run;
  if(r.zone!=='interior')return;
  const house=houseAt(q.id,r.buildingId);if(!house)return;
  const position=roomAt(r.actor);
  const atThreshold=Math.hypot(r.actor.x-380,r.actor.y-620)<=80;
  return {id:q.id,b,r,house,position,atThreshold};
}

function here(s:SpeeState,rank:ProofContext){
  const a=houseNow(s);
  if(!a||localJourney(s)?.t.id!==a.id)return;
  const {b,house,r}=a;
  const guests=guestsAtHouseV154(b.life,house.id,r),envoy=approachVisit(b,r);
  const context:SceneContextV154={rankId:rank.rankId,atHouseId:house.id,atThreshold:a.atThreshold,
    regionAllowed:id=>byRegion.has(id as RegionId)&&allowedIn(b,id as RegionId),
    runId:r.runId,guestsPresent:guests.present,invitationPending:guests.pending||!!envoy,
    visitorRegionId:envoy?.stage==='present'?envoy.from:undefined};
  const book=b.house;
  const access=accessFor(book,house.id,context);
  return {...a,book,context,access,envoy:access.active?envoy:undefined};
}
export function household(s:SpeeState,rank:ProofContext,revision:number,answer?:HouseMessage){
  const a=here(s,rank);if(!a)return;
  const {context,book,b,r,house,access,id,position,atThreshold,envoy}=a;
  const mission=book.missions[house.id];
  const proof=sequence(house).map(action=>({action,ok:!!mission?.done.includes(action)}));
  const others=book.rights.filter(q=>q!==house.id).map(id=>{
    const goal=houseFor(id)!;
    return {goal,access:accessFor(book,id,context)};
  });
  const displays=book.objects.filter(o=>o.location.kind==='room'?o.location.houseId===house.id:
    o.location.kind==='carried'||book.transfer?.fromHouseId===house.id||book.transfer?.toHouseId===house.id);
  const goods=materialsSoldAtV158(house.id).map(item=>({item,price:MATERIAL_PRICE_V158,left:b.stock?.materials[item]??0}));
  const marks=clanMarks(b);
  const people=access.active?neighbours.map(k=>{
    const npc=resident(id,k)!,visit=b.life.visits.find(v=>v.houseId===house.id&&v.guestId===k);
    const plan=guestRouteV150(house.id,k);
    return {id:k,name:npc.name,role:npc.role,when:visit?visitViewV150(visit,r.tick):undefined,
      walk:plan?Math.ceil(routeLengthV150(plan)/GUEST_SPEED_V150):undefined};
  }):[];
  const guests=(access.active?b.life.visits.length:0)+Number(!!envoy),capacity=access.receive?2:1;
  const embassy=access.active?towns.filter(t=>canSend(b,t.id)).map(t=>({
    origin:t.id,name:resident(t.id,'keeper')!.name,place:t.r.name,
  })):[];
  const history=access.active?b.life.history.filter(o=>o.houseId===house.id).slice(-3).reverse()
    .map(g=>resident(id,g.guestId)?.name):[];
  const scenes=access.active?scenesAt(house.id).map(scene=>{
    const state=b.scenes.scenes[scene.id],done=state?.choice!=null;
    const trigger=sceneTriggerV154(scene,book,context),company=sceneCompanyV154(scene,book,context);
    const steps=sceneGesturesV154(scene),count=state?.gestures??0;
    const missing=done?[]:!count&&!trigger.reached?trigger.missing:company.missing;
    const options=sceneOptionsV154(scene).map((text,index)=>({
      text,index:index as 0|1,cost:sceneMaterialNeedsV158(scene.id,index as 0|1).map(need=>({...need,
        origin:houseFor(MATERIAL_SOURCES_V158[need.item].houseId)!.title,have:b.stock?.materials[need.item]??0})),
    }));
    return {id:scene.id,name:scene.title,done,trigger:scene.trigger,missing,steps,count,options,
      choice:state?.choice,after:done?sceneConsequenceV154(scene,state.choice):undefined};
  }):[];
  return {id,house,position,atThreshold,access,proof,mission,answer,revision,others,goods,marks,displays,
    rooms:roomsAt(house.id),arrangement:book.bed[house.id]??0,active:houseFor(book.activeResidenceId),
    transfer:book.transfer,condition:b.life.rooms[house.id],reminders:remindersV150(b.life,book,context),
    people,guests,capacity,embassy,envoy,history,scenes,serial:b.trips[id]!.serial};
}

/** All requests, including those from an old UI event, are checked
 * against the live doorstep and inventory before changing anything. */
export function handleHouse(s:SpeeState,rank:ProofContext,home:string,request:HouseRequest):HouseMessage{
  const fail=(message:string)=>({ok:false,message});
  const a=here(s,rank);
  if(!a||a.house.id!==home)return fail('Reviens à cette adresse.');
  const {b,book,r,position,context,access,house}=a;
  const ok=(message:string)=>{
    settle(b,r);
    return {ok:true,message};
  };
  switch(request.kind){
    case 'inspect':{
      if(!context.atThreshold)return fail('Approche du seuil pour voir la marque.');
      const v=inspectThresholdMarkV150(b.life,book,context);
      if(!v.ok)return fail(v.reason);
      b.life=v.state;return ok(v.message);
    }
    case 'read':{
      const k=remindersV150(b.life,book,context).find(o=>o.id===request.id);
      if(!k)return fail('Aucun rappel à cette adresse.');
      b.life=readReminderV150(b.life,k.id);return ok(k.text);
    }
    case 'receive':
    case 'invite':{
      if(!access.active||!access.inhabit)return fail('Il faut habiter ici pour y inviter quelqu’un.');
      if(b.life.visits.length+Number(!!b.envoy)>=(access.receive?2:1))return fail('Toutes les places disponibles sont déjà prises.');
      if(request.kind==='receive'){
        if(!sendVisitor(b,r,request.from))return fail('Aucune visite possible depuis cette région.');
        return ok('La gardienne des récits rejoint ta maison depuis la corniche.');
      }
      const result=inviteGuestV150(b.life,book,request.id,context);
      if(!result.ok)return fail(result.reason);
      b.life=result.state;
      return ok(result.message);
    }
    case 'buy':{
      if(position!=='P3')return fail('Avance jusqu’à l’atelier, à gauche en entrant.');
      if(!materialsSoldAtV158(home).includes(request.item))return fail('Cet atelier ne fournit pas cet objet.');
      const v=buyMaterialV158(b.stock??emptyPathObjectsV158(),clanMarks(b),request.item,book,context);
      if(!v.ok)return fail(v.reason);
      b.stock=v.state;return ok(v.message);
    }
    case 'gesture':
    case 'choose':{
      if(!scenesAt(home).some(a=>a.id===request.sceneId))return fail('Cette histoire appartient à une autre maison.');
      const v=applySceneActionWithStockV158(b.scenes,b.stock??emptyPathObjectsV158(),book,request,context);
      if(!v.ok)return fail(v.reason);
      b.scenes=v.scenes;b.stock=v.objects;
      return ok(v.message);
    }
    case 'place':
      if(!slots.includes(request.slotId))return fail('Support inconnu.');
      if(storage[request.slotId].room!==position)return fail('Rejoins la pièce du support.');
      break;
    case 'bed':
      if(position!=='P2')return fail('Approche du couchage dans la pièce de repos.');
      break;
    case 'unmount':
      if(position!=='P3')return fail('L’objet exposé se décroche sur place à l’atelier.');
      break;
    case 'accept':case 'route':case 'activate':case 'depart':case 'arrive':case 'stay':
      if(!context.atThreshold)return fail('Rejoins le seuil et rouvre le registre.');
      break;
    case 'pack':case 'unpack':case 'start-transfer':case 'cancel-transfer':break;
    default:return fail('Geste inconnu.');
  }
  const v=change(book,house.id,request,context);
  if(!v.ok)return fail(v.reason);
  b.house=v.state;
  if(request.kind==='accept'){
    delete b.contractPin;
    if(b.motors)delete b.motors.guide;
    b.mark={region:r.regionId,goal:'trail'};
    if(s.civic)delete s.civic.way;
    return ok('Mission acceptée. Retrouve le pisteur, puis les repères de la corniche.');
  }
  if(request.kind==='depart'){
    const dst=houseFor(b.house.transfer!.toHouseId)!;
    const id=dst.regionId as RegionId;
    delete b.contractPin;
    if(s.civic)delete s.civic.way;
    if(b.motors)delete b.motors.guide;
    b.mark={region:id,goal:byRegion.get(id)!.r.buildings.find(o=>houseAt(id,o.id)?.id===dst.id)!.id};
  }
  return ok(v.message);
}
