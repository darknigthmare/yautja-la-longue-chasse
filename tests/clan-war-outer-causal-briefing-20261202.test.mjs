import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
import {readFileSync} from "node:fs";
const names=["clanWarBibleV6","clanWarOperationsV115","clanWarOuterTimelineV115",
  "clanWarOuterBriefingV115","clanWarOuterRouteProgressV140","clanWarOuterWeightedProgressV141",
  "clanWarOuterIncidentV143","clanWarParallelModesV137","clanWarParallelModesV138",
  "clanWarOuterRerouteV144","clanWarOuterPaceV144","clanWarOuterChoicesV142","clanWarTravelLedgerV145"];
const packed=await build({stdin:{contents:names.map(name=>"export * from './app/game/systems/"+name+"';").join("\n"),
  resolveDir:process.cwd()},bundle:true,write:false,platform:"node",format:"esm",target:"es2022",logLevel:"silent"});
const api=await import("data:text/javascript;base64,"+Buffer.from(packed.outputFiles[0].text).toString("base64"));
const rules=api.DEFAULT_WAR_RULES_V6;
function launch(){
  const initial=api.createWarOperationsV115(rules),team=initial.teams[0];
  const target=rules.territories.find(site=>site.id!==initial.baseId&&
    !api.warMissionEligibleV115(initial,rules,site.id,[team.id])&&
    api.warOuterRouteChoicesV142(initial.baseId,site.id,
      rules.units.find(unit=>unit.id===team.unitId).commandPoints,rules)
      .some(route=>route.isPrimary&&route.passageIds.some(id=>{
        const passage=rules.passages.find(item=>item.id===id);
        return (passage.incident?.trim()||passage.condition?.trim()||"").length>0;
      })));
  assert.ok(target,"A real route with a public passage condition is required");
  const started=api.beginWarOperationV115(initial,"outer",target.id,[team.id],rules,1000);
  assert.equal(started.accepted,true,started.message);
  return {initial,target,team,state:started.state,order:started.state.outer[0]};
}
const assertRoundtrip=state=>assert.deepEqual(api.readWarOperationsV115(JSON.stringify(state),rules),state);
const progress=(order,now)=>api.warOuterWeightedProgressV141(order,now,rules);
function assertMonotonic(order){
  let previous=0;
  for(let now=order.startedAt;now<order.dueAt;now+=137){
    const value=progress(order,now).legProgress;
    assert.ok(value+1e-12>=previous,"Outward progress must never run backward");
    assert.ok(value<1);previous=value;
  }
  assert.equal(progress(order,order.dueAt).phase,"arrived");
}
test("a halt followed by a real passage detour keeps a continuous, readable journey",()=>{
  const {state,order}=launch(),at=order.startedAt+100;
  const halt=api.orderWarOuterReconHaltV137(state,order.id,at,rules);
  assert.equal(halt.accepted,true,halt.message);
  assert.equal(api.warOuterIncidentV143(halt.state.outer[0],at+1,rules),null);
  const stopped=api.commandWarOuterIncidentV143(halt.state,order.id,"detour",at+1,rules);
  assert.equal(stopped.accepted,false);assert.equal(stopped.state,halt.state);
  const resumed=api.commandWarOuterIncidentV143(halt.state,order.id,"detour",at+15000,rules);
  assert.equal(resumed.accepted,true,resumed.message);
  const changed=resumed.state.outer[0];
  assert.equal(changed.dueAt,order.dueAt+25000);
  assert.equal(api.warOuterOriginalDeadlineV115(changed),order.dueAt);
  assertRoundtrip(resumed.state);assertMonotonic(changed);
  assert.equal(progress(changed,at+15000).legProgress,progress(halt.state.outer[0],at+15000).legProgress);
  assert.deepEqual(changed.teamIds,order.teamIds);
});
test("a completed detour can precede a scouting halt without losing the archive",()=>{
  const {state,order}=launch(),at=order.startedAt+100;
  const detour=api.commandWarOuterIncidentV143(state,order.id,"detour",at,rules);
  assert.equal(detour.accepted,true,detour.message);
  const stopped=api.orderWarOuterReconHaltV137(detour.state,order.id,at+1,rules);
  assert.equal(stopped.accepted,false);assert.equal(stopped.state,detour.state);
  const halted=api.orderWarOuterReconHaltV137(detour.state,order.id,at+10000,rules);
  assert.equal(halted.accepted,true,halted.message);
  const changed=halted.state.outer[0];
  assert.equal(changed.dueAt,order.dueAt+25000);
  assert.equal(api.warOuterOriginalDeadlineV115(changed),order.dueAt);
  assert.equal(progress(changed,at+10000).legProgress,progress(detour.state.outer[0],at+10000).legProgress);
  assertRoundtrip(halted.state);assertMonotonic(changed);
});
test("old overlapping pause orders remain readable and execute their paid durations in order",()=>{
  const {state,order}=launch(),at=order.startedAt+100;
  const halted=api.orderWarOuterReconHaltV137(state,order.id,at,rules);
  assert.equal(halted.accepted,true,halted.message);
  const current=halted.state.outer[0],passage=rules.passages.find(p=>p.id===progress(current,at).currentPassageId);
  assert.ok(passage);
  const overlap={...halted.state,outer:[{...current,dueAt:current.dueAt+10000,
    routeIncident:{passageId:passage.id,sourceIncident:(passage.incident?.trim()||passage.condition?.trim()||"").slice(0,240),
      kind:"detour",orderedAt:at+1,originalDueAt:current.dueAt,paidRav:0}}]};
  assertRoundtrip(overlap);
  const pauses=api.warOuterPausesV115(overlap.outer[0]);
  assert.equal(pauses.length,2);assert.equal(pauses[1].startsAt,pauses[0].endsAt);
  assert.equal(pauses[1].endsAt,at+25000);
  assertMonotonic(overlap.outer[0]);
  assert.equal(api.warOuterTravelLedgerV145(overlap.outer[0],at+20000,rules).workable,false);
  assert.deepEqual(overlap.outer[0].routeIncident.orderedAt,at+1,"No saved timestamp is rewritten");
});
test("a maneuver cannot be added during a genuine route recalculation",()=>{
  const {initial,team}=launch(),pc=rules.units.find(unit=>unit.id===team.unitId).commandPoints;
  const candidate=rules.territories.map(target=>({target,choices:api.warOuterRouteChoicesV142(initial.baseId,target.id,pc,rules)}))
    .find(row=>row.target.id!==initial.baseId&&row.choices.length>1&&
      !api.warMissionEligibleV115(initial,rules,row.target.id,[team.id]));
  assert.ok(candidate);
  const opened=api.beginWarOperationV115(initial,"outer",candidate.target.id,[team.id],rules,1000);
  const original=opened.state.outer[0],other=candidate.choices.find(route=>route.passageIds.join("|")!==original.routeIds.join("|"));
  const diverted=api.commandWarOuterRerouteV144(opened.state,original.id,other.passageIds,1000,rules);
  assert.equal(diverted.accepted,true,diverted.message);
  assert.equal(api.orderWarOuterReconHaltV137(diverted.state,original.id,1001,rules).accepted,false);
  assert.equal(api.warOuterIncidentV143(diverted.state.outer[0],1001,rules),null);
  const halted=api.orderWarOuterReconHaltV137(diverted.state,original.id,6000,rules);
  assert.equal(halted.accepted,true,halted.message);assertRoundtrip(halted.state);
});
test("the field bulletin waits for actual halfway distance after a halt",()=>{
  const {state,order}=launch(),at=order.startedAt+100;
  const halted=api.orderWarOuterReconHaltV137(state,order.id,at,rules);
  const nominal=order.startedAt+Math.ceil((order.dueAt-order.startedAt)/2);
  assert.ok(progress(halted.state.outer[0],nominal).legProgress<.5);
  assert.equal(api.requestWarOuterSignalV138(halted.state,order.id,nominal,rules).accepted,false);
  const actual=nominal+15000;
  assert.ok(progress(halted.state.outer[0],actual).legProgress>=.5);
  const received=api.requestWarOuterSignalV138(halted.state,order.id,actual,rules);
  assert.equal(received.accepted,true,received.message);assertRoundtrip(received.state);
});
test("a recall cancels pending maneuver display and settles the same detachment only once",()=>{
  const {state,order}=launch(),at=order.startedAt+100;
  const halted=api.orderWarOuterReconHaltV137(state,order.id,at,rules);
  const recalled=api.recallWarOuterMissionV116(halted.state,order.id,at+1,rules);
  assert.equal(recalled.accepted,true,recalled.message);assertRoundtrip(recalled.state);
  const back=recalled.state.outer[0],ledger=api.warOuterTravelLedgerV145(back,at+2,rules);
  assert.equal(ledger.phase,"returning");assert.deepEqual(ledger.pauseReasons,[]);
  assert.equal(api.settleWarOuterOpsV115(recalled.state,back.dueAt-1,rules).accepted,false);
  const returned=api.settleWarOuterOpsV115(recalled.state,back.dueAt,rules);
  assert.equal(returned.accepted,true,returned.message);
  assert.equal(returned.state.reports.length,state.reports.length+1);
  assert.deepEqual(returned.state.teams,state.teams);
  assert.equal(returned.state.rav,state.rav);
  assert.equal(api.settleWarOuterOpsV115(returned.state,back.dueAt,rules).accepted,false);
});
test("causally forged maneuver deadlines cannot become a resumable save",()=>{
  const {state,order}=launch(),at=order.startedAt+100;
  const detour=api.commandWarOuterIncidentV143(state,order.id,"detour",at,rules);
  const halted=api.orderWarOuterReconHaltV137(detour.state,order.id,at+10000,rules);
  assert.equal(halted.accepted,true,halted.message);
  for(const patch of [{originalDueAt:order.dueAt},{orderedAt:at-1}]){
    const fake={...halted.state,outer:[{...halted.state.outer[0],
      reconHalt:{...halted.state.outer[0].reconHalt,...patch}}]};
    assert.equal(api.readWarOperationsV115(JSON.stringify(fake),rules),null);
  }
  assert.equal(api.beginWarOperationV115(api.createWarOperationsV115(rules),"outer",
    order.targetId,order.teamIds,rules,Number.MAX_SAFE_INTEGER-1).accepted,false);
});
test("historical PR55 and PR57 archives retain their exact state and one-time returns",()=>{
  for(const file of ["outer-inspection-pr55/outer-pr55-inspected.json",
    "outer-inspection-pr55/outer-pr55-inspected-recall.json",
    "outer-inspection-pr55/outer-pr55-inspected-during-halt.json",
    "outer-pace-pr57/outer-pr57-paced.json","outer-pace-pr57/outer-pr57-paced-recall.json"]){
    const raw=readFileSync(new URL("./fixtures/"+file,import.meta.url),"utf8"),original=JSON.parse(raw);
    const loaded=api.readWarOperationsV115(raw,rules);assert.deepEqual(loaded,original,file);
    const outcome=api.settleWarOuterOpsV115(loaded,loaded.outer[0].dueAt,rules);
    assert.equal(outcome.accepted,true,outcome.message);
    assert.equal(api.settleWarOuterOpsV115(outcome.state,loaded.outer[0].dueAt,rules).accepted,false);
  }
});
test("public preparation matches the actual dispatch cost and deadline without changing state",()=>{
  const {initial,target,team}=launch(),before=JSON.stringify(initial);
  const brief=api.buildWarOuterBriefingV115(initial,rules,target.id,[team.id]);
  assert.ok(brief);assert.equal(brief.focuses.length,3);
  assert.equal(new Set(brief.focuses.map(focus=>focus.focus)).size,3);
  assert.equal(JSON.stringify(initial),before);
  for(const focus of ["recon","escort","intercept"]){
    const dispatch=api.beginWarOperationV115(initial,"outer",target.id,[team.id],rules,1000,focus);
    assert.equal(dispatch.accepted,true,dispatch.message);
    assert.equal(dispatch.state.outer[0].dueAt-1000,brief.durationMs);
    assert.equal(initial.rav-dispatch.state.rav,brief.upkeepRav);
  }
  for(const key of ["outcome","winner","winningChance","threat","hiddenEnemies"])
    assert.equal(Object.hasOwn(brief,key),false,"No battle result leaks into preparation");
});
test("alternative route durations and current roster fitness remain honest preparation inputs",()=>{
  const {initial,target,team}=launch(),base=api.buildWarOuterBriefingV115(initial,rules,target.id,[team.id]);
  const tired={...initial,teams:initial.teams.map(item=>item.id===team.id?
    {...item,fatigue:80,members:item.members.map((member,index)=>index===0?
      {...member,status:"wounded"}:member)}:item)};
  const changed=api.buildWarOuterBriefingV115(tired,rules,target.id,[team.id]);
  assert.ok(changed.readinessPercent<base.readinessPercent);
  assert.equal(changed.fitMembers,base.fitMembers-1);
  assert.deepEqual(changed.teamRows[0].fatigue,80);
  const pc=rules.units.find(unit=>unit.id===team.unitId).commandPoints;
  const choice=rules.territories.map(site=>({site,routes:api.warOuterRouteChoicesV142(initial.baseId,site.id,pc,rules)}))
    .find(item=>item.site.id!==initial.baseId&&item.routes.length>1&&
      !api.warMissionEligibleV115(initial,rules,item.site.id,[team.id]));
  assert.ok(choice);
  for(const route of choice.routes){
    const preview=api.buildWarOuterBriefingV115(initial,rules,choice.site.id,[team.id],route.passageIds);
    const started=api.beginWarOperationV115(initial,"outer",choice.site.id,[team.id],rules,1000,"escort",null,route.passageIds);
    assert.equal(started.accepted,true,started.message);
    assert.equal(preview.durationMs,started.state.outer[0].dueAt-1000);
    assert.equal(preview.selectedRouteId,route.id);
  }
});
test("invalid or duplicate formations and invented itineraries are never advertised as dispatchable",()=>{
  const {initial,target,team}=launch();
  assert.equal(api.buildWarOuterBriefingV115(initial,rules,target.id,[]),null);
  assert.equal(api.buildWarOuterBriefingV115(initial,rules,target.id,[team.id,team.id]),null);
  assert.equal(api.buildWarOuterBriefingV115(initial,rules,target.id,["invented"]),null);
  const invented=api.buildWarOuterBriefingV115(initial,rules,target.id,[team.id],["invented"]);
  assert.equal(invented.durationMs,null);assert.equal(invented.selectedRouteId,null);
});

test("pace is exclusive with duration changes in both directions, including identical timestamps",()=>{
  const {initial,team}=launch(),pc=rules.units.find(unit=>unit.id===team.unitId).commandPoints;
  const candidate=rules.territories.map(target=>({target,choices:api.warOuterRouteChoicesV142(initial.baseId,target.id,pc,rules)}))
    .find(row=>row.target.id!==initial.baseId&&row.choices.length>1&&
      !api.warMissionEligibleV115(initial,rules,row.target.id,[team.id])&&
      row.choices.some(route=>route.isPrimary&&
        (()=>{const p=rules.passages.find(passage=>passage.id===route.passageIds[0]);
          return (p?.incident?.trim()||p?.condition?.trim()||"").length>0;})()));
  assert.ok(candidate);
  const started=api.beginWarOperationV115(initial,"outer",candidate.target.id,[team.id],rules,1000);
  assert.equal(started.accepted,true,started.message);
  const original=started.state.outer[0],at=original.startedAt+100;
  const alternative=candidate.choices.find(route=>route.passageIds.join("|")!==original.routeIds.join("|"));
  const paced=api.commandWarOuterPaceV144(started.state,original.id,at,rules);
  assert.equal(paced.accepted,true,paced.message);
  for(const stamp of [at,at+1]){
    for(const result of [
      api.orderWarOuterReconHaltV137(paced.state,original.id,stamp,rules),
      api.commandWarOuterIncidentV143(paced.state,original.id,"detour",stamp,rules),
      api.commandWarOuterIncidentV143(paced.state,original.id,"secure",stamp,rules),
      api.commandWarOuterRerouteV144(paced.state,original.id,alternative.passageIds,stamp,rules),
    ]){assert.equal(result.accepted,false);assert.equal(result.state,paced.state);}
  }
  const halted=api.orderWarOuterReconHaltV137(started.state,original.id,at,rules);
  const detoured=api.commandWarOuterIncidentV143(started.state,original.id,"detour",at,rules);
  const secured=api.commandWarOuterIncidentV143(started.state,original.id,"secure",at,rules);
  const rerouted=api.commandWarOuterRerouteV144(started.state,original.id,
    alternative.passageIds,original.startedAt,rules);
  for(const result of [halted,detoured,secured,rerouted]){
    assert.equal(result.accepted,true,result.message);
    for(const stamp of [at,at+1])
      assert.equal(api.commandWarOuterPaceV144(result.state,original.id,stamp,rules).accepted,false);
  }
  const fast=paced.state.outer[0],passage=rules.passages.find(p=>p.id===fast.routeIds[0]);
  const forged=[
    {...fast,dueAt:fast.dueAt+15000,
      reconHalt:{orderedAt:at,originalDueAt:fast.dueAt,extraMs:15000}},
    {...fast,dueAt:fast.dueAt+10000,routeIncident:{kind:"detour",orderedAt:at,
      originalDueAt:fast.dueAt,paidRav:0,passageId:passage.id,
      sourceIncident:(passage.incident?.trim()||passage.condition?.trim()||"").slice(0,240)}},
  ];
  for(const order of forged){
    assert.equal(api.warOuterTimelineIsCoherentV115(order),false);
    assert.equal(api.readWarOperationsV115(JSON.stringify({...paced.state,outer:[order]}),rules),null);
  }
  const recalled=api.recallWarOuterMissionV116(paced.state,original.id,at+1,rules);
  assert.equal(recalled.accepted,true,recalled.message);assertRoundtrip(recalled.state);
  assert.equal(api.warOuterOriginalDeadlineV115(recalled.state.outer[0]),original.dueAt);
  assert.equal(api.warOuterTimelineIsCoherentV115(recalled.state.outer[0]),true);
});
test("same-time positive maneuvers follow their causal source clocks in old archives",()=>{
  const {order}=launch(),at=order.startedAt+100;
  const bothOrders=[
    {...order,dueAt:order.dueAt+25000,
      reconHalt:{orderedAt:at,originalDueAt:order.dueAt,extraMs:15000},
      routeIncident:{kind:"detour",orderedAt:at,originalDueAt:order.dueAt+15000}},
    {...order,dueAt:order.dueAt+25000,
      routeIncident:{kind:"detour",orderedAt:at,originalDueAt:order.dueAt},
      reconHalt:{orderedAt:at,originalDueAt:order.dueAt+10000,extraMs:15000}},
  ];
  for(const existing of bothOrders){
    assert.equal(api.warOuterTimelineIsCoherentV115(existing),true);
    assert.equal(api.warOuterOriginalDeadlineV115(existing),order.dueAt);
    const pauses=api.warOuterPausesV115(existing);
    assert.equal(pauses[1].startsAt,pauses[0].endsAt);
    assert.equal(pauses[1].endsAt,at+25000);
    assertMonotonic(existing);
  }
});
