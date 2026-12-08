import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import {recordAssaultReplayV115,verifyAssaultReplayV115} from "../scripts/replay-clan-war-assault-v115.mjs";
const bundle=await build({stdin:{contents:["clanWarBibleV6","clanWarOperationsV115","clanWarAssaultMapsV238","clanWarAssaultNavigationV238","clanWarAssaultMissionsV238","clanWarAssaultCareV237","clanWarAssaultTerrainV236","clanWarParallelModesV137","clanWarParallelModesV138","clanWarParallelModesV139","clanWarFocusV142"].map(name=>`export * from './app/game/systems/${name}';`).join("\n"),resolveDir:process.cwd()},bundle:true,write:false,format:"esm",platform:"node",target:"node22"});
const api=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const rules=api.DEFAULT_WAR_RULES_V6;
const patch=(state,changes)=>({...state,active:{...state.active,assault:{...state.active.assault,...changes}}});
const save=state=>{assert(api.readWarOperationsV115(JSON.stringify(state),rules),"committed graph state must pass the real archive reader");return structuredClone(state);};
function begin(scenario="CW120-A-OR-004",units=["W3-U07"],selectedCount=units.length){
 let state=api.createWarOperationsV115(rules);state.teams=units.map((unit,i)=>api.createWarTeamV6(unit,`v238-team-${i}`,rules));
 const ids=state.teams.slice(0,selectedCount).map(team=>team.id),target=rules.territories.find(site=>site.id!==state.baseId&&!api.warMissionEligibleV115(state,rules,site.id,ids));
 const result=api.beginWarOperationV115(state,"assault",target.id,ids,rules,0,"recon",null,undefined,scenario);assert(result.accepted,result.message);
 return save(patch(result.state,{ap:100}));
}
function deployed(scenario="CW120-A-OR-004",units=["W3-U07"],selectedCount=units.length){
 let state=begin(scenario,units,selectedCount);
 for(const teamId of state.active.teamIds){if(state.active.assault.actors.length)state=api.stepAssaultV115(state,rules).state;
  const result=api.deployAssaultUnitV115(state,teamId,rules);assert(result.accepted,result.message);state=result.state;}
 return save(state);
}
const actor=(s,i=0)=>s.active.assault.actors.find(a=>a.teamId===s.active.teamIds[i]);
function place(s,teamId,edgeId,offset){const map=api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId),position={edgeId,offset},point=api.warAssaultPointV238(map,position);
 return patch(s,{actors:s.active.assault.actors.map(a=>a.teamId===teamId?{...a,x:point.x,assaultPositionV238:position}:a)});}
function atNode(s,teamId,nodeId){const pos=api.warAssaultNodePositionV238(api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId),nodeId);return place(s,teamId,pos.edgeId,pos.offset);}
function rivalAt(s,nodeId,id="v238-rival",unitId="W3-U08",hp=20){const map=api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId),position=api.warAssaultNodePositionV238(map,nodeId),p=api.warAssaultPointV238(map,position);return {id,teamId:null,side:"rival",unitId,hp,assaultSpawnHpV236:hp,x:p.x,assaultPositionV238:position};}
function command(s,run){const result=run(s);assert(result.accepted,result.message);return save(result.state);}
function close(s,outcome="defeat"){return save(api.recordWarOperationOutcomeV116(s,s.active.id,"assault",null,s.active.targetId,s.active.teamIds,outcome,s.active.assault.fallen,rules,"Fixture de fin forcée réelle."));}

test("three explicit V120 contracts preserve legacy sessions and do not claim the catalogue is implemented",()=>{
 const a=begin(),b=begin("CW120-A-OR-010"),old=begin(null);
 assert.equal(a.active.assault.mapV238.scenarioId,"CW120-A-OR-004");assert.equal(b.active.assault.mapV238.posts[1].hp,18);
 assert(!old.active.assault.mapV238);assert.equal(old.active.assault.tacticsV236.covers.length,3);
 assert.equal(api.warAssaultScenarioV238("CW120-A-OR-004").status,"design-only");
 const result=api.beginWarOperationV115({...a,active:null,assignments:{}},"assault",a.active.targetId,a.active.teamIds,rules,1,"recon",null,undefined,"CW120-A-OR-005");assert(!result.accepted);
});
test("a route really climbs the ramp, follows its speed and spends an order once",()=>{
 let s=deployed(),id=actor(s).teamId;s=atNode(s,id,"approach");const before=actor(s),ap=s.active.assault.ap;
 s=command(s,x=>api.commandWarAssaultNavigateV238(x,id,"lock-first",rules));assert.equal(s.active.assault.ap,ap-4);
 assert(!api.commandWarAssaultNavigateV238(s,id,"lock-first",rules).accepted);
 const next=api.stepAssaultV115(s,rules);s=save(next.state);const p=api.warAssaultActorPointV238(actor(s),s.active.assault.mapV238.layoutId);
 assert.equal(actor(s).assaultPositionV238.edgeId,"west-ramp");assert(p.height>0&&p.height<14);assert(p.x>before.x&&p.x<34);assert.equal(next.assaultStep.shots.filter(hit=>hit.attackerId===id).length,0);
 assert.equal(api.warAssaultRouteV238(s.active.assault.mapV238,actor(s),api.warAssaultNodePositionV238(api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId),"lock-first"),rules).legs[0].edgeId,"west-ramp");
});
test("locked bridges and PC capacity produce distinct real routes rather than x-only shortcuts",()=>{
 let s=deployed(),a=actor(s),map=api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId);s=atNode(s,a.teamId,"lock-first");a=actor(s);
 const destination=api.warAssaultNodePositionV238(map,"lock-second");
 const closed=api.warAssaultRouteV238(s.active.assault.mapV238,a,destination,rules);assert(closed);assert(!closed.legs.some(leg=>leg.edgeId==="upper-span"));
 const open={...s.active.assault.mapV238,posts:s.active.assault.mapV238.posts.map(p=>p.id==="first-lock"?{...p,progress:3,done:true}:p)};
 const direct=api.warAssaultRouteV238(open,a,destination,rules);assert.equal(direct.legs[0].edgeId,"upper-span");assert(direct.cost<closed.cost);
 const heavy=rules.units.find(unit=>unit.commandPoints>3&&unit.commandPoints<=6);assert(heavy);
 const heavyActor={...actor(s),unitId:heavy.id,assaultPositionV238:api.warAssaultNodePositionV238(map,"approach"),x:22};
 const route=api.warAssaultRouteV238(open,heavyActor,destination,rules);assert(route);assert(!route.legs.some(leg=>leg.edgeId==="west-ramp"));assert(route.legs.some(leg=>leg.edgeId==="lower-gallery"));
});
test("height, opaque relief and a real firing line govern ordinary and paid targeting",()=>{
 let s=deployed("CW120-A-OR-010",["W3-U14"]),id=actor(s).teamId;s=atNode(s,id,"lower");const target=rivalAt(s,"battery");s=patch(s,{actors:[actor(s),target]});
 assert(!api.warAssaultLineOfSightV238(s.active.assault,actor(s),target));assert(!api.issueWarAssaultFocusV142(s,id,target.id,rules).accepted);assert(!api.issueWarAssaultSpecialV117(s,id,rules).accepted);
 const out=api.stepAssaultV115(s,rules);assert(!out.assaultStep.shots.some(hit=>hit.attackerId===id&&hit.targetId===target.id));
 s=place(s,id,"east-ridge",6);assert(api.warAssaultLineOfSightV238(s.active.assault,actor(s),target));assert(api.issueWarAssaultFocusV142(s,id,target.id,rules).accepted);
});
test("two ordered posts require paid contact and unopposed work; cancellation never refunds or completes",()=>{
 let s=deployed(),id=actor(s).teamId;s=atNode(s,id,"lock-second");assert(!api.commandWarAssaultPostV238(s,id,"second-lock",rules).accepted);
 s=atNode(s,id,"lock-first");const ap=s.active.assault.ap;s=command(s,x=>api.commandWarAssaultPostV238(x,id,"first-lock",rules));assert.equal(s.active.assault.ap,ap-4);
 s=save(api.stepAssaultV115(s,rules).state);assert.equal(s.active.assault.mapV238.posts[0].progress,1);
 s=command(s,x=>api.cancelWarAssaultPostV238(x,id,rules));const cancelledAp=s.active.assault.ap;s=save(api.stepAssaultV115(s,rules).state);assert.equal(s.active.assault.mapV238.posts[0].progress,1);assert.equal(s.active.assault.ap,Math.min(100,cancelledAp+9));
 s=command(s,x=>api.commandWarAssaultPostV238(x,id,"first-lock",rules));s=save(api.stepAssaultV115(s,rules).state);s=save(api.stepAssaultV115(s,rules).state);assert(s.active.assault.mapV238.posts[0].done);
 s=atNode(s,id,"lock-second");s=command(s,x=>api.commandWarAssaultPostV238(x,id,"second-lock",rules));s=patch(s,{actors:[actor(s),rivalAt(s,"lock-second")]});
 s=save(api.stepAssaultV115(s,rules).state);assert(!s.active.assault.mapV238.work[id]);assert.equal(s.active.assault.mapV238.posts[1].progress,0);
});
test("the battery only takes real paid shots after ridge occupation and respects its cadence",()=>{
 let s=deployed("CW120-A-OR-010",["W3-U14"]),id=actor(s).teamId;s=atNode(s,id,"battery");assert(!api.commandWarAssaultPostV238(s,id,"high-battery",rules).accepted);
 s=atNode(s,id,"threshold");s=command(s,x=>api.commandWarAssaultPostV238(x,id,"occupy-ridge",rules));s=save(api.stepAssaultV115(s,rules).state);s=save(api.stepAssaultV115(s,rules).state);
 s=place(s,id,"east-ridge",6);const ap=s.active.assault.ap;s=command(s,x=>api.commandWarAssaultPostV238(x,id,"high-battery",rules));assert.equal(s.active.assault.ap,ap-12);assert(s.active.assault.mapV238.posts[1].hp<18);
 assert(!api.commandWarAssaultPostV238(s,id,"high-battery",rules).accepted);assert(!api.issueWarAssaultSpecialV117(s,id,rules).accepted);
});
test("map coordinates cannot be bypassed by legacy instantaneous strides and foreign geometry is rejected",()=>{
 const s=deployed(),id=actor(s).teamId;assert(!api.commandWarAssaultSurgeV138(s,id,rules).accepted);assert(!api.fallbackWarAssaultV139(s,id,rules).accepted);
 for(const bad of [x=>x.active.assault.actors[0].x++,x=>x.active.assault.actors[0].assaultPositionV238.edgeId="invented",x=>x.active.assault.mapV238.posts[1].done=true,x=>x.active.assault.mapV238.objectiveDone=true]){const value=structuredClone(s);bad(value);assert.equal(api.readWarOperationsV115(JSON.stringify(value),rules),null);}
});
test("forced closure retains exact remote readiness, HP, cloak and used gear and blocks redeployment",()=>{
 let s=deployed("CW120-A-OR-004",["W3-U07","W3-U01"],1),id=actor(s).teamId;s=atNode(s,id,"upper-east");
 const a={...actor(s),hp:actor(s).hp-2,assaultCloak:{active:false,energy:2}};s=patch(s,{actors:[a],usedSpecials:[id],supportV237:{...s.active.assault.supportV237,threatTeamIds:[id]}});save(s);
 const site=s.active.targetId,issued=structuredClone(a);s=close(s);assert.equal(s.assignments[id],s.strandedFormationsV238[0].id);assert.deepEqual(s.strandedFormationsV238[0].actor,issued);
 assert(api.warMissionEligibleV115(s,rules,site,[id]));const free=s.teams[1].id;
 const recovery=api.beginWarOperationV115(s,"assault",site,[free],rules,2,"recon",null,undefined,"CW120-A-OR-019");assert(recovery.accepted,recovery.message);s=save(recovery.state);
 const restored=s.active.assault.actors.find(a=>a.teamId===id);assert.deepEqual(restored,issued);assert(s.active.assault.mapV238.isolatedTeamIds.includes(id));assert(s.active.assault.usedSpecials.includes(id));
 assert(!api.commandWarAssaultNavigateV238(s,id,"entry",rules).accepted);assert(!api.withdrawWarAssaultSquadV137(s,id,rules).accepted);
 s=patch(s,{ap:100});s=command(s,x=>api.deployAssaultUnitV115(x,free,rules));assert(!api.commandWarAssaultRendezvousV238(s,free,id,rules).accepted);
 s=atNode(s,free,"upper-east");s=command(s,x=>api.commandWarAssaultRendezvousV238(x,free,id,rules));assert(!s.active.assault.mapV238.isolatedTeamIds.includes(id));assert.equal(s.active.assault.actors.find(a=>a.teamId===id).hp,issued.hp);
 s=atNode(s,id,"entry");s=command(s,x=>api.withdrawWarAssaultSquadV137(x,id,rules));s=atNode(s,free,"entry");s=command(s,x=>api.withdrawWarAssaultSquadV137(x,free,rules));assert(s.active.assault.mapV238.objectiveDone);
 const finish=api.stepAssaultV115(s,rules);s=save(finish.state);assert.equal(s.active,null);assert.equal(s.strandedFormationsV238.length,0);assert(!s.assignments[id]);assert.equal(s.reports.at(-1).outcome,"victory");
});
test("recovery is at the original territory and layout; historical careless returns grant no XP",()=>{
 let s=deployed("CW120-A-OR-010",["W3-U07","W3-U01"],1),id=actor(s).teamId;s=atNode(s,id,"threshold");const target=s.active.targetId;s=close(s);
 const free=s.teams[1].id;assert(api.warAssaultScenarioIssueV238(s,rules.territories.find(t=>t.id!==target&&t.id!==s.baseId).id,[free],"CW120-A-OR-019",rules));
 assert(api.warAssaultScenarioIssueV238(s,target,[free],"CW120-A-OR-010",rules));
 const r=api.beginWarOperationV115(s,"assault",target,[free],rules,3,"recon",null,undefined,"CW120-A-OR-019");assert(r.accepted);s=save(r.state);assert.equal(s.active.assault.mapV238.layoutId,"CW120-A-OR-010");
 const before=s.teams.map(t=>api.warTeamExperienceV6(t));s=command(s,x=>api.requestWarAssaultRetreatV237(x,rules));s=save(api.stepAssaultV115(s,rules).state);assert.deepEqual(s.teams.map(t=>api.warTeamExperienceV6(t)),before);assert.equal(s.strandedFormationsV238.length,1);
});
function carriedPatient(){
 let s=deployed("CW120-A-OR-004",["W3-U01","W3-U17","W3-U18"],2),victim=actor(s),carrier=actor(s,1);
 s=atNode(s,victim.teamId,"lower");s=place(s,carrier.teamId,"lower-west",20);
 const rival=rivalAt(s,"lower","v238-patient-rival","W3-U08",1),pos={edgeId:"lower-gallery",offset:1},map=api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId);
 s=patch(s,{actors:[{...actor(s),hp:1},actor(s,1),{...rival,x:api.warAssaultPointV238(map,pos).x,assaultPositionV238:pos}]});save(s);
 s=save(api.stepAssaultV115(s,rules).state);assert.equal(s.active.assault.supportV237.patients.length,1);
 const patient=s.active.assault.supportV237.patients[0];s=command(s,x=>api.commandWarAssaultRescueV237(x,carrier.teamId,patient.id,rules));
 s=save(api.stepAssaultV115(s,rules).state);assert.equal(s.active.assault.supportV237.patients[0].phase,"carried");return s;
}
test("forced closure and recovery preserve a named patient on the same living carrier, then drop once on its actual loss",()=>{
 let s=carriedPatient(),carrier=actor(s,1),patient=structuredClone(s.active.assault.supportV237.patients[0]),target=s.active.targetId,carrierId=carrier.teamId;
 const originalCarrier=structuredClone(carrier);s=close(s);assert.equal(s.strandedPatientsV237.length,1);assert.equal(s.strandedPatientsV237[0].strandedCarrierTeamIdV238,carrierId);
 assert.deepEqual(s.strandedPatientsV237[0].positionV238,originalCarrier.assaultPositionV238);assert.equal(s.strandedFormationsV238[0].carriedPatientId,patient.id);
 const medic=s.teams[2].id,r=api.beginWarOperationV115(s,"assault",target,[medic],rules,4,"recon",null,undefined,"CW120-A-OR-019");assert(r.accepted,r.message);s=save(patch(r.state,{ap:100}));
 assert.equal(s.active.assault.supportV237.patients[0].carrierTeamId,carrierId);assert(!api.cancelWarAssaultSupportV237(s,carrierId,rules).accepted);
 const loaded=s.active.assault.actors.find(a=>a.teamId===carrierId);assert.deepEqual(loaded,originalCarrier);
 s=command(s,x=>api.deployAssaultUnitV115(x,medic,rules));s=place(s,medic,loaded.assaultPositionV238.edgeId,loaded.assaultPositionV238.offset-1);
 s=command(s,x=>api.commandWarAssaultRendezvousV238(x,medic,carrierId,rules));
 const enemy=rivalAt(s,"lower","v238-carrier-loss","W3-U08",1);
 s=patch(s,{actors:s.active.assault.actors.map(a=>a.teamId===carrierId?{...a,hp:1}:a).concat(enemy)});
 const lost=api.stepAssaultV115(s,rules);s=save(lost.state);assert(lost.assaultStep.defeated.some(a=>a.teamId===carrierId));
 const dropped=s.active.assault.supportV237.patients.find(p=>p.id===patient.id),dead=lost.assaultStep.defeated.find(a=>a.teamId===carrierId);
 assert.equal(dropped.phase,"waiting");assert.equal(dropped.carrierTeamId,null);assert.deepEqual(dropped.positionV238,dead.assaultPositionV238);
 assert.equal(new Set(s.active.assault.supportV237.patients.map(p=>p.memberId)).size,2);
 s=close(s);assert(!s.strandedFormationsV238.some(record=>record.actor.teamId===carrierId));assert.equal(s.strandedPatientsV237.length,2);
});
test("height separates care and pickup; a vertical move interrupts already paid stabilization",()=>{
 let s=deployed("CW120-A-OR-010",["W3-U07","W3-U18"]),target=actor(s).teamId,medic=actor(s,1).teamId;
 s=atNode(s,target,"upper-east");s=atNode(s,medic,"rear");s=patch(s,{actors:s.active.assault.actors.map(a=>a.teamId===target?{...a,hp:a.hp-5}:a)});
 const rav=s.rav;assert(!api.commandWarAssaultStabilizeV237(s,medic,target,rules).accepted);assert.equal(s.rav,rav);
 s=place(s,medic,"east-ramp",1);s=command(s,x=>api.commandWarAssaultOrderV236(x,target,"hold",rules));s=command(s,x=>api.commandWarAssaultOrderV236(x,medic,"hold",rules));
 s=command(s,x=>api.commandWarAssaultStabilizeV237(x,medic,target,rules));const paid=s.rav,hp=s.active.assault.actors.find(a=>a.teamId===target).hp;
 s=place(s,medic,"east-ramp",2);s=save(api.stepAssaultV115(s,rules).state);assert(!s.active.assault.supportV237.medicalOrders[medic]);assert.equal(s.rav,paid);assert.equal(s.active.assault.actors.find(a=>a.teamId===target).hp,hp);
});
test("archive rejects substituted historical equipment, unpaired carrier and invented return credit",()=>{
 let s=carriedPatient();s=close(s);for(const mutate of [x=>x.strandedFormationsV238[0].actor.assaultReadinessV237.damage++,x=>x.strandedFormationsV238[0].actor.hp=99,x=>x.strandedPatientsV237[0].strandedCarrierTeamIdV238=x.teams[2].id,x=>x.assignments[x.strandedFormationsV238[0].actor.teamId]="invented-return"]){const bad=structuredClone(s);mutate(bad);assert.equal(api.readWarOperationsV115(JSON.stringify(bad),rules),null);}
});
test("an explicit recovery batch leaves every unselected formation and its carried patient unchanged",()=>{
 let s=carriedPatient(),carrier=actor(s,1),site=s.active.targetId,carrierId=carrier.teamId,medicId=s.teams[2].id;
 s=close(s);
 // A second source-funded mandate strands another group on the same saved
 // geometry; neither the prior carrier nor its patient belongs to that lot.
 let r=api.beginWarOperationV115(s,"assault",site,[medicId],rules,4,"recon",null,undefined,"CW120-A-OR-019",undefined,[carrierId]);assert(r.accepted);s=save(patch(r.state,{ap:100}));
 s=command(s,x=>api.deployAssaultUnitV115(x,medicId,rules));s=atNode(s,medicId,"upper-east");s=close(s);
 const records=structuredClone(s.strandedFormationsV238),patient=structuredClone(s.strandedPatientsV237[0]);assert.equal(records.length,2);
 const free=s.teams[0].id;r=api.beginWarOperationV115(s,"assault",site,[free],rules,6,"recon",null,undefined,"CW120-A-OR-019",undefined,[medicId]);assert(r.accepted,r.message);s=save(r.state);
 assert.deepEqual(s.active.assault.mapV238.origins.map(item=>item.actor.teamId),[medicId]);assert.equal(s.active.assault.supportV237.patients.length,0);
 assert.equal(s.assignments[carrierId],records.find(item=>item.actor.teamId===carrierId).id);
 s=close(s);assert.deepEqual(s.strandedFormationsV238.find(item=>item.actor.teamId===carrierId),records.find(item=>item.actor.teamId===carrierId));assert.deepEqual(s.strandedPatientsV237[0],patient);
 assert(s.strandedAssaultSitesV238.some(item=>item.territoryId===site));
});
test("four remote formations can be recovered in legal batches and impossible selections are rejected before payment",()=>{
 let s=deployed("CW120-A-OR-004",["W3-U01","W3-U02","W3-U03","W3-U04","W3-U07"],4),site=s.active.targetId;
 for(let i=0;i<4;i++)s=atNode(s,s.active.teamIds[i],["approach","lower","threshold","upper-east"][i]);
 s=close(s);assert.equal(s.strandedFormationsV238.length,4);const free=s.teams[4].id,ids=s.strandedFormationsV238.map(item=>item.actor.teamId),rav=s.rav;
 for(const lot of [ids, [ids[0],ids[0]], ["absent"], []]){const result=api.beginWarOperationV115(s,"assault",site,[free],rules,9,"recon",null,undefined,"CW120-A-OR-019",undefined,lot);assert(!result.accepted);assert.equal(result.state.rav,rav);assert.deepEqual(result.state.strandedFormationsV238,s.strandedFormationsV238);}
 const result=api.beginWarOperationV115(s,"assault",site,[free],rules,9,"recon",null,undefined,"CW120-A-OR-019",undefined,[ids[0]]);assert(result.accepted,result.message);s=save(result.state);assert.equal(s.active.teamIds.length,2);assert.equal(s.active.assault.mapV238.origins.length,1);
 const before=structuredClone(s.strandedFormationsV238.filter(item=>item.actor.teamId!==ids[0]));s=close(s);assert.deepEqual(s.strandedFormationsV238.filter(item=>item.actor.teamId!==ids[0]),before);
});
test("both authored maps can complete through native movement, paid work, combat and return, with deterministic replay",()=>{
 for(const scenario of ["CW120-A-OR-004","CW120-A-OR-010"]){
  let initial=api.createWarOperationsV115(rules);initial.teams=["W3-U07","W3-U14","W3-U01"].map((unit,i)=>api.createWarTeamV6(unit,`play-${i}`,rules));save(initial);
  const ids=initial.teams.map(t=>t.id),site=rules.territories.find(t=>t.id!==initial.baseId&&!api.warMissionEligibleV115(initial,rules,t.id,ids));
  let s=api.beginWarOperationV115(initial,"assault",site.id,ids,rules,0,"recon",null,undefined,scenario).state;
  const commands=[],map=api.warAssaultLayoutV238(scenario);let climbed=false,completedBeforeReturn=false;
  const apply=(command,update)=>{if(!update.accepted)return false;s=save(update.state);commands.push(command);return true;};
  for(let n=0;s.active&&n<map.limit;n++){
   for(const id of ids)if(!s.active.assault.launched.includes(id))apply(["deploy",id],api.deployAssaultUnitV115(s,id,rules));
   const arena=s.active.assault,next=map.posts.find(post=>!arena.mapV238.posts.find(item=>item.id===post.id).done);
   climbed ||= arena.actors.some(a=>a.side==="ally"&&api.warAssaultActorPointV238(a,map.id).height>10);
   if(next){for(const a of arena.actors.filter(a=>a.side==="ally")){
     if(a.teamId===ids[0]){
       if(!apply(["post",a.teamId,next.id],api.commandWarAssaultPostV238(s,a.teamId,next.id,rules))){
         if(arena.actors.some(other=>other.side==="rival"&&api.warAssaultDistanceV238(a,other,map.id)<7))apply(["hold-position",a.teamId],api.commandWarAssaultOrderV236(s,a.teamId,"hold",rules));
         else apply(["navigate",a.teamId,next.nodeId],api.commandWarAssaultNavigateV238(s,a.teamId,next.nodeId,rules));
       }
     }else if(a.teamId===ids[1]){
       apply(["special",a.teamId],api.issueWarAssaultSpecialV117(s,a.teamId,rules));
       if(s.active.assault.mapV238.posts[0].done)apply(["navigate",a.teamId,next.nodeId],api.commandWarAssaultNavigateV238(s,a.teamId,next.nodeId,rules));
     }
   }}else{completedBeforeReturn ||= arena.actors.some(a=>a.side==="ally");apply(["retreat"],api.requestWarAssaultRetreatV237(s,rules));}
   apply(["tick"],api.stepAssaultV115(s,rules));
  }
  assert.equal(s.active,null);assert.equal(s.reports.at(-1).outcome,"victory");assert(climbed&&completedBeforeReturn);
  assert(s.reports.at(-1).clock<map.limit);assert(s.rav<initial.rav);assert.equal(s.reports.length,1);
  if(scenario==="CW120-A-OR-004"){assert.equal(s.strandedPatientsV237.length,1);assert.equal(s.teams[2].members[0].status,"wounded");}
  const recipe={schema:"yautja-assault-recipe-v115",initial,startedAt:0,targetId:site.id,teamIds:ids,commands,finish:false,assaultScenarioId:scenario};
  const replay=recordAssaultReplayV115(api,recipe);assert.equal(replay.report.outcome,"victory");assert(replay.frames.some(frame=>frame.map?.posts.every(post=>post.done)&&frame.actors.some(a=>a.side==="ally")));
  assert(verifyAssaultReplayV115(api,replay));
 }
});
test("recovery archives cannot erase spent abilities or release an isolated identity without a physical status",()=>{
 let s=deployed("CW120-A-OR-004",["W3-U07","W3-U01"],1),id=actor(s).teamId,site=s.active.targetId;s=atNode(s,id,"threshold");
 s=command(s,x=>api.commandWarAssaultSkillV236(x,id,rules));s=patch(s,{usedSpecials:[id],actors:[{...actor(s),hp:actor(s).hp-1,assaultCloak:{active:false,energy:2}}]});s=close(s);
 const r=api.beginWarOperationV115(s,"assault",site,[s.teams[1].id],rules,2,"recon",null,undefined,"CW120-A-OR-019");assert(r.accepted);s=save(r.state);
 for(const mutate of [x=>x.active.assault.usedSpecials=[],x=>x.active.assault.tacticsV236.skillUses={},x=>x.active.assault.mapV238.isolatedTeamIds=[],
   x=>{x.active.assault.mapV238.isolatedTeamIds=[];x.active.assault.mapV238.recoveredTeamIds=[id];},
   x=>{x.active.assault.actors=[];x.active.assault.mapV238.isolatedTeamIds=[];},x=>x.active.assault.actors[0].hp++,x=>x.active.assault.actors[0].assaultCloak.energy++,
   x=>{x.active.tick=1;x.active.assault.tacticsV236.skillUses[id].issuedAtTick=1;x.active.assault.tacticsV236.lockedUntil[id]=4;}]){
   const bad=structuredClone(s);mutate(bad);assert.equal(api.readWarOperationsV115(JSON.stringify(bad),rules),null);
 }
});
test("an isolated carrier cannot silently drop its named patient in a restored archive",()=>{
 let s=carriedPatient(),site=s.active.targetId,carrierId=actor(s,1).teamId;s=close(s);s=api.beginWarOperationV115(s,"assault",site,[s.teams[2].id],rules,2,"recon",null,undefined,"CW120-A-OR-019").state;save(s);
 s.active.assault.supportV237.patients[0].phase="waiting";s.active.assault.supportV237.patients[0].carrierTeamId=null;delete s.active.assault.supportV237.rescueOrders[carrierId];
 assert.equal(api.readWarOperationsV115(JSON.stringify(s),rules),null);
});
test("the U07 passage lock still slows a real rival approach on a mapped route",()=>{
 let s=deployed(),id=actor(s).teamId;s=atNode(s,id,"threshold");s=command(s,x=>api.commandWarAssaultSkillV236(x,id,rules));
 const enemy=rivalAt(s,"threshold","v238-approach","W3-U08",20),position={edgeId:"lower-east",offset:8},map=api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId);enemy.assaultPositionV238=position;enemy.x=api.warAssaultPointV238(map,position).x;
 s=patch(s,{actors:[actor(s),enemy]});const free=patch(s,{tacticsV236:{...s.active.assault.tacticsV236,lockedUntil:{}}});
 const slowed=save(api.stepAssaultV115(s,rules).state),normal=save(api.stepAssaultV115(free,rules).state);
 const slowX=slowed.active.assault.actors.find(a=>a.id===enemy.id).x,normalX=normal.active.assault.actors.find(a=>a.id===enemy.id).x;
 assert(slowX<enemy.x&&slowX>normalX);
});
test("a lost bastion cannot become a map victory during the final extraction exchange",()=>{
 let s=deployed(),id=actor(s).teamId;
 s=patch(s,{ownBase:1,mapV238:{...s.active.assault.mapV238,posts:s.active.assault.mapV238.posts.map(post=>({...post,progress:3,done:true})),objectiveDone:true}});
 s=command(s,x=>api.withdrawWarAssaultSquadV137(x,id,rules));const enemy=rivalAt(s,"entry","v238-last-bastion","W3-U08",20);s=patch(s,{actors:[enemy]});save(s);
 const result=api.stepAssaultV115(s,rules);assert.equal(result.state.active,null);assert.equal(result.state.reports.at(-1).outcome,"defeat");assert.equal(result.assaultStep.field.assault.ownBase,0);save(result.state);
});
