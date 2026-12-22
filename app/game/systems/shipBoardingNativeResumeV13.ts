import { isBoundedJsonValue, type JsonObject } from "./activeHuntSave";
import { isBiomaskRuntimeConsistentV1 } from "./biomaskLifecycleV1";
import type { ShipBoardingResultV1 } from "./shipBoardingV1";
import { boardingCargoLogAdvancesV19, prepareBoardingCargoLogV19 } from "./shipBoardingCargoLogV19";
import { createIntegratedShipBoardingV14 } from "./shipBoardingLayoutV14";
import { huntCustomLevelResumeIssueV1 } from "./huntCustomLevelV1";
import { restoreHuntInsertion } from "./huntInsertion";
import { validBoardingCaptivesV10, type BoardingCaptiveActorV10 } from "./shipBoardingCaptivesV10";
import { sameBoardingWorldV7, type BoardingReturnBodyV7 } from "./shipBoardingReturnPhysicsV7";
import { BOARDING_REACTOR_DISARM_SECONDS_V5, prepareBoardingEscapeV2, prepareBoardingReturnV2,
  type BoardingApproachV2, type BoardingSabotageV2 } from "./shipBoardingResolutionV2";
import { approaches, boundedId, decisions, exact, finite, include, int, isObj, validBase, validEscape } from "./shipBoardingResumeShapeV13";
import type { BoardingNativeSessionV13 } from "./shipBoardingNativeSessionV13";
import type { ShipBoardingResumeContactV4 } from "./shipBoardingResumeV4";

export type { ShipBoardingSavedResumeV13 } from "./shipBoardingResumeV4";

/** Native data shares the campaign transaction with the route and its receipt.
 * It never occupies the separate active-hunt slot or records a paid reward. */
export interface ShipBoardingNativeResumeV13 extends ShipBoardingResumeContactV4 {
  version: 2;
  ownerCreatedAt: string;
  approach: BoardingApproachV2;
  baseResult: ShipBoardingResultV1;
  nativeV13: {
    phase: "decision" | "return";
    decision: BoardingNativeSessionV13["decision"];
    elapsed: number;
    snapshot: JsonObject;
  };
}

export interface BoardingNativePersistenceV13 {
  snapshot: JsonObject;
  retryCheckpoint?: JsonObject | null;
  elapsed: number;
}

export const BOARDING_NATIVE_MAX_SERIALIZED_BYTES_V13 = 512 * 1024;
const TRIP = /^voyage-v159-[1-9][0-9]*$/;
const close = (a: unknown,b: unknown) => typeof a === "number" && typeof b === "number" &&
  Number.isFinite(a) && Number.isFinite(b) && Math.abs(a-b)<=.01;
const equal = (a: unknown,b: unknown) => JSON.stringify(a)===JSON.stringify(b);

/** The native decoder uses this same discriminator. Transport metadata is
 * never accepted as a terminal or already-paid mission. */
export function validBoardingNativeSessionV13(raw: unknown): raw is BoardingNativeSessionV13 {
  if (!isObj(raw) || !exact(raw,["version","phase","outcome","decision","escape"]) ||
      raw.version!==1 || !include(["decision","return"],raw.phase) ||
      !include(["success","abandoned"],raw.outcome)) return false;
  if (raw.phase==="decision") return raw.decision===null && raw.escape===null;
  return include(decisions,raw.decision) &&
    (raw.outcome==="abandoned")===(raw.decision==="withdraw") &&
    isObj(raw.escape) && include(approaches,raw.escape.approach) &&
    validEscape(raw.escape,raw.decision,raw.escape.approach,false,true);
}

function checksum(text: string): string {
  let hash=2_166_136_261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16_777_619);
  return (hash>>>0).toString(36);
}

function validActor(raw: unknown,width: number,floorY: number,minY: number,nativePhysics=true): raw is Record<string,unknown> {
  return isObj(raw) && finite(raw.width,1,2048) && finite(raw.height,1,2048) &&
    finite(raw.x,0,width-raw.width) && finite(raw.y,minY-500,floorY-raw.height+.01) &&
    finite(raw.maxHealth,1,1_000_000_000) && finite(raw.health,0,raw.maxHealth) &&
    finite(raw.velocityX,-2000,2000) && (!nativePhysics || finite(raw.velocityY,-1500,1500) &&
    typeof raw.grounded==="boolean" && (raw.climbing===undefined || typeof raw.climbing==="boolean"));
}

function projectedBodyMatches(body: BoardingReturnBodyV7 | undefined,source: Record<string,unknown>,width: number): boolean {
  return !!body && close(body.x,width-(source.x as number)-(source.width as number)) &&
    close(body.y,source.y) && body.width===source.width && body.height===source.height &&
    close(body.velocityX,-(source.velocityX as number)) && close(body.velocityY,source.velocityY) &&
    body.grounded===source.grounded && body.climbing===(source.climbing===true);
}

function carriedBodyMatches(source: Record<string,unknown>,player: Record<string,unknown>,world: {width:number;floorY:number;minY?:number}): boolean {
  const x=Math.max(0,Math.min(world.width-(source.width as number),
    (player.x as number)+(player.width as number)/2-(source.width as number)/2));
  const y=Math.max((world.minY??0)-500,Math.min(world.floorY-(source.height as number),
    (player.y as number)+(player.height as number)-(source.height as number)));
  return close(source.x,x) && close(source.y,y) && close(source.velocityX,player.velocityX) &&
    close(source.velocityY,player.velocityY) && source.grounded===player.grounded &&
    (source.climbing===undefined || source.climbing===player.climbing);
}

/** Checks the binding and native bodies before either campaign import or mount.
 * Canvas still performs its complete gameplay decoder before applying data. */
export function inspectShipBoardingNativeResumeV13(raw: unknown,ownerCreatedAt: string): {
  status:"absent"|"valid"|"invalid-save"|"future-version";state:ShipBoardingNativeResumeV13|null;
} {
  const invalid={status:"invalid-save" as const,state:null};
  if(raw===null || raw===undefined)return {status:"absent",state:null};
  if(isObj(raw) && typeof raw.version==="number" && raw.version>2)return {status:"future-version",state:null};
  if(!isObj(raw) || !exact(raw,["version","ownerCreatedAt","tripId","contactId","routeId","atLeg","shipClassId","seed","approach","baseResult","nativeV13"]) ||
      raw.version!==2 || !ownerCreatedAt || raw.ownerCreatedAt!==ownerCreatedAt ||
      typeof raw.tripId!=="string" || !TRIP.test(raw.tripId) || !boundedId(raw.contactId,100) ||
      !boundedId(raw.routeId,120) || !boundedId(raw.shipClassId,100) || !int(raw.atLeg,1,100) ||
      !int(raw.seed,0,4_294_967_295) || !include(approaches,raw.approach) || !isBoundedJsonValue(raw) ||
      !isObj(raw.nativeV13) || !exact(raw.nativeV13,["phase","decision","elapsed","snapshot"]))return invalid;
  const native=raw.nativeV13,snapshot=native.snapshot;
  if(isObj(snapshot) && typeof snapshot.version==="number" && snapshot.version>1)
    return {status:"future-version",state:null};
  if(!isObj(snapshot) || !exact(snapshot,["version","nextCheckpointIndex","checksum","checkpoint"]) ||
      snapshot.version!==1 || !int(snapshot.nextCheckpointIndex,0,1000) ||
      typeof snapshot.checksum!=="string" || !isObj(snapshot.checkpoint) ||
      checksum(JSON.stringify(snapshot.checkpoint))!==snapshot.checksum)return invalid;
  const cp=snapshot.checkpoint,session=cp.boardingReturnV13;
  if(isObj(session) && typeof session.version==="number" && session.version>1)
    return {status:"future-version",state:null};
  if(!validBoardingNativeSessionV13(session) || native.phase!==session.phase || native.decision!==session.decision ||
      cp.phase!=="extraction" || !finite(native.elapsed,0,100_000) || native.elapsed!==cp.elapsed ||
      !validBase(raw.baseResult,session.outcome==="abandoned"?"withdraw":"leave"))return invalid;
  const base=raw.baseResult;
  const authored=createIntegratedShipBoardingV14({direction:"attack",shipClassId:raw.shipClassId,seed:raw.seed,approach:raw.approach},cp);
  const world=authored.level.world;
  if(authored.errors.length || authored.briefing.classFallback ||
      huntCustomLevelResumeIssueV1(cp.customLevelV1,authored.level) ||
      !validActor(cp.player,world.width,world.floorY,world.minY??0) || cp.player.health===0 ||
      !isBiomaskRuntimeConsistentV1(cp.player.biomaskV1,cp.player.maskOn) ||
      !finite(cp.player.maxEnergy,1,1_000_000) || !finite(cp.player.energy,0,cp.player.maxEnergy) ||
      !int(cp.player.medicomps,0,100) ||
      !base.exitVitalsV2 || base.exitVitalsV2.maxHealth!==cp.player.maxHealth ||
      base.exitVitalsV2.maxEnergy!==cp.player.maxEnergy ||
      !isObj(cp.huntRites) || cp.huntRites.missionId!==authored.mission.id ||
      typeof cp.huntRites.runId!=="string" || cp.huntRites.runId!==authored.mission.id+":"+authored.encounterRun || !isObj(cp.insertion))return invalid;
  const player=cp.player;
  const insertion=restoreHuntInsertion(cp.insertion,cp.huntRites.runId,world);
  if(!insertion || !Array.isArray(cp.enemies) || !Array.isArray(cp.projectiles) || !isObj(cp.aiBrains) ||
      !Array.isArray(cp.completedObjectives) || !Array.isArray(cp.honorEvents) ||
      !Array.isArray(cp.spawnedWaves) || !isObj(cp.boss) || !int(cp.nextProjectileId,0,1_000_000_000))return invalid;
  if(session.outcome==="success" && (cp.boss.alive!==false || cp.boss.health!==0 ||
      cp.trophyCarried!==true || !isObj(cp.trophyClaim)))return invalid;
  const ids=new Set<string>();
  const alertableIds=new Set<string>();
  for(const enemy of cp.enemies){
    if(!isObj(enemy) || typeof enemy.id!=="string" || ids.has(enemy.id) ||
        !validActor(enemy,world.width,world.floorY,world.minY??0,false) ||
        typeof enemy.alive!=="boolean" || typeof enemy.active!=="boolean" ||
        (enemy.alive && enemy.health===0))return invalid;
    ids.add(enemy.id);
    if(!enemy.boss)alertableIds.add(enemy.id);
  }
  const raisedAlerts=cp.boardingRaisedAlertIdsV13??[];
  if(!Array.isArray(raisedAlerts) || raisedAlerts.length>cp.enemies.length ||
      new Set(raisedAlerts).size!==raisedAlerts.length || raisedAlerts.some(id=>
        typeof id!=="string" || !alertableIds.has(id)) ||
      (session.phase==="decision" ? raisedAlerts.length!==(base.hostileAlertsV2??0) :
        raisedAlerts.length<(base.hostileAlertsV2??0) || session.escape!.hostileAlerts!==raisedAlerts.length))return invalid;
  const projectileIds=new Set<number>();
  for(const projectile of cp.projectiles){
    if(!isObj(projectile) || !int(projectile.id,0,(cp.nextProjectileId as number)-1) ||
        projectileIds.has(projectile.id) || !finite(projectile.x,-1_000_000,1_000_000) ||
        !finite(projectile.y,-1_000_000,1_000_000) || !finite(projectile.velocityX,-100_000,100_000) ||
        !finite(projectile.velocityY,-100_000,100_000) || !finite(projectile.radius,.001,512) ||
        !finite(projectile.damage,0,1_000_000) || !finite(projectile.life,0,100_000) ||
        typeof projectile.hostile!=="boolean")return invalid;
    projectileIds.add(projectile.id);
  }
  const captiveSource=authored.captivesV10;
  const rawCaptives=cp.boardingCaptivesV10??[];
  if(!validBoardingCaptivesV10(rawCaptives,captiveSource,world.width,world.floorY))return invalid;
  const captives:readonly BoardingCaptiveActorV10[]=rawCaptives;
  const witnessedCaptives=base.boardingCaptivesWitnessV10?.actors??[];
  if(base.boardingCaptivesWitnessV10 && base.boardingCaptivesWitnessV10.shipClassId!==raw.shipClassId ||
      witnessedCaptives.length!==captives.length || captives.some((actor,index)=>{
    const before=witnessedCaptives[index];
    return !before || before.id!==actor.id || actor.health>before.health+.01 ||
      (before.status!=="restrained" && actor.status==="restrained") ||
      (actor.status==="dead")!==(before.status==="dead");
  }))return invalid;
  const witnessedCrew=base.boardingCrewWitnessV6;
  if((witnessedCrew?.members.length??0)!==insertion.companions.length || witnessedCrew &&
      (witnessedCrew.runId!=="boarding-v6:"+raw.tripId+":"+raw.contactId ||
       witnessedCrew.members.some((member,index)=>member.id!==insertion.companions[index]?.id ||
         (session.phase==="decision" && insertion.companions[index].health>member.health+.01))))return invalid;
  if(session.phase==="decision"){
    // This report was observed in the paused frame, before any return action.
    if(!base.exitVitalsV2 || !close(base.exitVitalsV2.health,player.health) ||
       base.exitVitalsV2.maxHealth!==player.maxHealth || !close(base.exitVitalsV2.energy,player.energy) ||
       !base.exitPositionV3 || base.exitPositionV3.worldWidth!==world.width ||
       !close(base.exitPositionV3.x,(player.x as number)+(player.width as number)/2) ||
       !equal(witnessedCaptives,captives) || witnessedCrew?.members.some((member,index)=>{
         const actual=insertion.companions[index];
         return member.health!==actual.health || member.status!==actual.status || member.order!==actual.order ||
           !close(member.x,actual.x+actual.width/2) || !close(member.y,actual.y+actual.height/2);
       }))return invalid;
  } else {
    const escape=session.escape!;
    if (escape.cargoLogV19 && escape.cargoLogV19.at !== prepareBoardingCargoLogV19(authored)?.at) return invalid;
    if(escape.approach!==raw.approach || escape.distance!==world.width ||
        !close(escape.hatchAtV13,world.width-insertion.origin.x) ||
        !escape.returnWorldV7 || !sameBoardingWorldV7(escape.returnWorldV7,world) ||
        !projectedBodyMatches(escape.returnBodyV7,player,world.width) ||
        !close(escape.progress,world.width-(player.x as number)-(player.width as number)/2) ||
        !close(escape.integrity,100*(player.health as number)/(player.maxHealth as number)) ||
        !close(escape.energyPercent,100*(player.energy as number)/(player.maxEnergy as number)) ||
        escape.cloaked!==player.cloaked || !close(escape.nativeElapsedV5,cp.elapsed) ||
        (escape.crewV6?.length??0)!==insertion.companions.length ||
        (escape.captivesV10?.length??0)!==captives.length)return invalid;
    const liveEnemies=(cp.enemies as Record<string,unknown>[]).filter(enemy=>enemy.active && enemy.alive && !enemy.boss && (enemy.health as number)>0).slice(0,30);
    if(liveEnemies.length!==escape.contacts.length || liveEnemies.some((enemy,index)=>{
      const observed=escape.contacts[index];
      return observed.id!==enemy.id || observed.kind!==enemy.kind || observed.archetype!==enemy.archetype ||
        observed.status!=="active" || observed.damage!==enemy.damage ||
        !close(observed.at,world.width-(enemy.x as number)-(enemy.width as number)/2) ||
        !close(observed.yV9,(enemy.y as number)+(enemy.height as number)/2) || observed.heightV9!==enemy.height ||
        !close(observed.healthRatio,(enemy.health as number)/(enemy.maxHealth as number));
    }))return invalid;
    let cursor=0;
    if(escape.route.length!==authored.briefing.decks.length)return invalid;
    for(const [index,deck] of [...authored.briefing.decks].reverse().entries()){
      const saved=escape.route[index];
      if(saved.kind!==deck.kind || saved.label!==deck.label || saved.from!==cursor || saved.to!==cursor+deck.width)return invalid;
      cursor+=deck.width;
    }
    // Rebuild only immutable authored settings, never the resumed actors.
    // Modified timers, valve rates or a shortened launch distance cannot be
    // authorized by an otherwise correctly mirrored player body.
    const source={...world,minY:world.minY??0,player:{x:player.x as number,y:player.y as number,
      width:player.width as number,height:player.height as number,velocityY:player.velocityY as number,
      grounded:player.grounded as boolean}};
    const settings=[raw.approach,base.hostileAlertsV2??0,base.exitVitalsV2,base.survivingHostilesV3??[],
      base.exitPositionV3,escape.playerHullPercent,world.hazards,native.elapsed,witnessedCrew,source,
      base.boardingCaptivesWitnessV10] as const;
    const priorMethod=escape.reactorDisarmedV5 ? escape.breaches[0]?.id.replace("reactor-","") : escape.method;
    if(escape.reactorDisarmedV5 && !include(["overload","charges","delayed"],priorMethod))return invalid;
    const template=escape.mission==="sabotage" || escape.reactorDisarmedV5
      ? prepareBoardingEscapeV2(authored.briefing.decks,raw.seed,priorMethod as BoardingSabotageV2,...settings)
      : prepareBoardingReturnV2(authored.briefing.decks,raw.seed,...settings);
    if(escape.requiredSeparation!==template.requiredSeparation || escape.hatchRequiredSeconds!==template.hatchRequiredSeconds ||
        !equal(escape.nativeHazardsV5,template.nativeHazardsV5) || !equal(escape.breaches,template.breaches) ||
        (escape.mission==="sabotage" && (escape.armingAt!==template.armingAt ||
          escape.armingRequiredSeconds!==template.armingRequiredSeconds || escape.secondsTotal!==template.secondsTotal)))return invalid;
    for(const [index,actor] of insertion.companions.entries()){
      const projected=escape.crewV6![index],source=actor as unknown as Record<string,unknown>;
      if(projected.id!==actor.id || projected.health!==actor.health || projected.maxHealth!==actor.maxHealth ||
          projected.order!==actor.order || !projectedBodyMatches(projected.physicalBodyV8,source,world.width) ||
          (projected.status==="active" && actor.status!=="active") ||
          (["downed","carried"].includes(projected.status) && actor.status!=="downed") ||
          (projected.status==="carried" && !carriedBodyMatches(source,player,world)) ||
          (projected.status==="embarked" && (!actor.grounded || actor.climbing ||
            Math.abs(actor.x+actor.width/2-insertion.origin.x)>145 ||
            Math.abs(actor.y+actor.height-world.floorY)>3)) ||
          (actor.status==="left-behind" && projected.status!=="left-behind"))return invalid;
    }
    for(const [index,actor] of captives.entries()){
      const projected=escape.captivesV10![index],source=actor as unknown as Record<string,unknown>;
      if(projected.id!==actor.id || projected.health!==actor.health || projected.maxHealth!==actor.maxHealth ||
          !projectedBodyMatches(projected.body,source,world.width) ||
          (["restrained","freed","downed","dead"].includes(projected.status) && projected.status!==actor.status) ||
          (projected.status==="carried" && (actor.status!=="downed" || !carriedBodyMatches(source,player,world))) ||
          (projected.status==="embarked" && (actor.status==="restrained" || !actor.grounded ||
            Math.abs(actor.x+actor.width/2-insertion.origin.x)>145 ||
            Math.abs(actor.y+actor.height-world.floorY)>3)))return invalid;
    }
  }
  try{
    const serialized=JSON.stringify(raw);
    if(new TextEncoder().encode(serialized).byteLength>BOARDING_NATIVE_MAX_SERIALIZED_BYTES_V13)return invalid;
    return {status:"valid",state:JSON.parse(serialized) as ShipBoardingNativeResumeV13};
  }catch{return invalid;}
}

export function captureShipBoardingNativeResumeV13(ownerCreatedAt:string,contact:ShipBoardingResumeContactV4,
  approach:BoardingApproachV2,baseResult:ShipBoardingResultV1,persistence:BoardingNativePersistenceV13):ShipBoardingNativeResumeV13|null {
  const cp=persistence.snapshot.checkpoint;
  const session=isObj(cp)?cp.boardingReturnV13:null;
  if(!validBoardingNativeSessionV13(session))return null;
  const {tripId,contactId,routeId,atLeg,shipClassId,seed}=contact;
  return inspectShipBoardingNativeResumeV13({version:2,ownerCreatedAt,tripId,contactId,routeId,atLeg,shipClassId,seed,
    approach,baseResult,nativeV13:{phase:session.phase,decision:session.decision,elapsed:persistence.elapsed,snapshot:persistence.snapshot}},ownerCreatedAt).state;
}

/** Both inputs have passed inspection. This guards irreversible history, not
 * native health: the real player can use a medicomp during the return. */
export function boardingNativeResumeCanAdvanceV13(previous:ShipBoardingNativeResumeV13,next:ShipBoardingNativeResumeV13):boolean {
  if(previous.ownerCreatedAt!==next.ownerCreatedAt || previous.tripId!==next.tripId ||
      previous.contactId!==next.contactId || previous.routeId!==next.routeId || previous.atLeg!==next.atLeg ||
      previous.shipClassId!==next.shipClassId || previous.seed!==next.seed || previous.approach!==next.approach ||
      !equal(previous.baseResult,next.baseResult) || next.nativeV13.elapsed<previous.nativeV13.elapsed ||
      (previous.nativeV13.phase==="return" && next.nativeV13.phase!=="return"))return false;
  const before=previous.nativeV13.snapshot.checkpoint as JsonObject;
  const after=next.nativeV13.snapshot.checkpoint as JsonObject;
  const oldSession=before.boardingReturnV13 as unknown as BoardingNativeSessionV13;
  const newSession=after.boardingReturnV13 as unknown as BoardingNativeSessionV13;
  if(oldSession.outcome!==newSession.outcome || (after.nextProjectileId as number)<(before.nextProjectileId as number))return false;
  const elapsed=next.nativeV13.elapsed-previous.nativeV13.elapsed;
  const oldPlayer=before.player as JsonObject,newPlayer=after.player as JsonObject;
  if((newPlayer.medicomps as number)>(oldPlayer.medicomps as number))return false;
  const oldCompanions=(before.insertion as JsonObject).companions as JsonObject[];
  const newCompanions=(after.insertion as JsonObject).companions as JsonObject[];
  if(oldCompanions.length!==newCompanions.length)return false;
  const doses=(gain:number,maximum:number,fraction:number)=>Math.max(0,Math.ceil((gain-.01)/(maximum*fraction)));
  const playerDoses=doses((newPlayer.health as number)-(oldPlayer.health as number),oldPlayer.maxHealth as number,.46);
  let companionDoses=0;
  for(const oldActor of oldCompanions){
    const newActor=newCompanions.find(actor=>actor.id===oldActor.id);
    if(!newActor || oldActor.maxHealth!==newActor.maxHealth ||
        (oldActor.status==="left-behind" && newActor.status!=="left-behind"))return false;
    companionDoses+=doses((newActor.health as number)-(oldActor.health as number),oldActor.maxHealth as number,.55);
  }
  // The player's application stage was already debited in the preceding save.
  const alreadyPaid=isObj(oldPlayer.medicompTreatment) && oldPlayer.medicompTreatment.phase==="application" ? 1 : 0;
  if(companionDoses+Math.max(0,playerDoses-alreadyPaid)>
      (oldPlayer.medicomps as number)-(newPlayer.medicomps as number))return false;
  // This is a conservative envelope of the accepted native velocities, with
  // one body-width margin for grip alignment; it is not an autosave count.
  if(Math.abs((newPlayer.x as number)-(oldPlayer.x as number))>2000*elapsed+144 ||
      Math.abs((newPlayer.y as number)-(oldPlayer.y as number))>1500*elapsed+232)return false;
  // Completed objectives, deaths and collected claims cannot be restored by a
  // later autosave, even when the actor's current health legitimately increases.
  if((before.completedObjectives as string[]).some(id=>!(after.completedObjectives as string[]).includes(id)))return false;
  if(((before.boardingRaisedAlertIdsV13??[]) as string[]).some(id=>
      !((after.boardingRaisedAlertIdsV13??[]) as string[]).includes(id)))return false;
  const newEnemies=after.enemies as JsonObject[];
  if((before.enemies as JsonObject[]).some(enemy=>{
    const current=newEnemies.find(actor=>actor.id===enemy.id);
    return !current || current.maxHealth!==enemy.maxHealth || (!enemy.alive && current.alive===true);
  }))return false;
  const left=oldSession.escape,right=newSession.escape;
  if (!boardingCargoLogAdvancesV19(left, right, elapsed)) return false;
  if(!left)return true;
  if(!right)return false;
  const disarmed=left.sabotageArmed && newSession.decision==="leave" && right.reactorDisarmedV5===true &&
    right.disarmHoldSecondsV5===BOARDING_REACTOR_DISARM_SECONDS_V5 && right.mission==="return";
  if((oldSession.decision!==newSession.decision && !(oldSession.decision==="sabotage" && newSession.decision==="leave" && (!left.sabotageArmed || disarmed))) ||
      (left.sabotageArmed && !right.sabotageArmed && !disarmed) ||
      (left.reactorDisarmedV5 && !right.reactorDisarmedV5) || (left.hatchSealed && !right.hatchSealed) ||
      left.shipSeparation>right.shipSeparation || left.playerHullPercent!==right.playerHullPercent ||
      left.hatchAtV13!==right.hatchAtV13 || !equal(left.route,right.route) ||
      !equal(left.returnWorldV7,right.returnWorldV7) ||
      (left.sabotageArmed && right.sabotageArmed && right.secondsLeft>left.secondsLeft+.001) ||
      left.sealedBreaches.some(id=>!right.sealedBreaches.includes(id)) ||
      left.cleared.some(id=>!right.cleared.includes(id)))return false;
  for(const field of ["crewV6","captivesV10"] as const){
    const oldActors=left[field]??[],newActors=right[field]??[];
    if(oldActors.length!==newActors.length || oldActors.some(actor=>{
      const current=newActors.find(item=>item.id===actor.id);
      if(!current || current.maxHealth!==actor.maxHealth || (field==="captivesV10" &&
          (current.health>actor.health+.01 || actor.status!=="restrained" && current.status==="restrained")) ||
        (["embarked","left-behind","dead"].includes(actor.status) && current.status!==actor.status))return true;
      // Any new embarkation/abandon command required visiting the original
      // hatch during this interval, even if the hunter has since walked away.
      if(["embarked","left-behind"].includes(current.status) && current.status!==actor.status){
        const tripToHatch=Math.max(0,Math.abs(left.progress-left.hatchAtV13!)-95)+
          Math.max(0,Math.abs(right.progress-right.hatchAtV13!)-95);
        if(tripToHatch>2000*elapsed+288)return true;
      }
      const oldBody="body" in actor?actor.body:actor.physicalBodyV8;
      const newBody="body" in current?current.body:current.physicalBodyV8;
      return !oldBody || !newBody || Math.abs(newBody.x-oldBody.x)>2000*elapsed+144 ||
        Math.abs(newBody.y-oldBody.y)>1500*elapsed+232;
    }))return false;
  }
  return true;
}
