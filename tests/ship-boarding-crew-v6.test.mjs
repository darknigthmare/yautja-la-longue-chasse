import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{
  contents:`export * from './app/game/systems/shipBoardingCrewV6';
export * from './app/game/systems/shipBoardingResolutionV2';
export { settleExpeditionOutcome } from './app/game/systems/planetInsertion';`,
  resolveDir:root,
},bundle:true,format:"esm",platform:"node",write:false,logLevel:"silent",
  loader:{".png":"empty",".webp":"empty"}});
const m=await import("data:text/javascript;base64,"+Buffer.from(built.outputFiles[0].text).toString("base64"));
const DECKS=[
  {kind:"airlock",label:"Sas",startX:0,width:700},
  {kind:"corridor",label:"Pont 1",startX:700,width:900},
  {kind:"engine-room",label:"Machines",startX:1600,width:800},
  {kind:"exit-airlock",label:"Sas cible",startX:2400,width:700},
];
const witness=()=>({runId:"boarding-v6:voyage-v159-4:epine-ronce-grise",
  plan:{version:1,method:"ship",team:"triad",memberIds:["karhek","saketh"]},
  members:[
    {id:"karhek",x:2400,y:560,health:100,maxHealth:100,status:"active",order:"follow"},
    {id:"saketh",x:2340,y:560,health:120,maxHealth:120,status:"active",order:"follow"},
  ],
});
const base={outcome:"captured",dishonour:0,boardingCrewWitnessV6:witness()};
const start=(members=witness())=>m.prepareBoardingReturnV2(DECKS,27,"stealth",0,undefined,[],
  {x:2400,worldWidth:3100},100,[],0,members);
const step=(s,input={},dt=.1)=>m.stepBoardingEscapeV2(s,input,dt);
test("V6 only the observed HuntCanvas squad may enter the reverse hull",()=>{
  const roster=witness();
  assert.equal(m.validBoardingCrewWitnessV6(roster),true);
  const started=start(roster);
  assert.deepEqual(started.crewV6.map(x=>x.id),["karhek","saketh"]);
  assert.deepEqual(started.crewV6.map(x=>x.at),[700,760]);
  assert.equal(started.crewV6[0].health,100);
  assert.equal(started.nativeHazardsV5.length,0);
  assert.deepEqual(started.hazards,[],"no fake blast door added with source-world metadata");
  assert.equal(m.prepareBoardingReturnV2(DECKS,27,"stealth").crewV6,undefined);
  assert.equal(m.boardingCrewOutcomeV6(undefined,undefined,true),undefined);
  assert.equal(m.validBoardingCrewWitnessV6({...roster,runId:"foreign"}),false);
  assert.equal(m.validBoardingCrewWitnessV6({...roster,
    members:roster.members.map(x=>({...x,id:"invented"}))}),false);
  assert.equal(m.validBoardingCrewWitnessV6({...roster,
    members:[{...roster.members[0],health:140},roster.members[1]]}),false);
});
test("V6 triad walks physically; player waiting at hatch does not automatically receive crew",()=>{
  let state=start();
  for(let n=0;n<1500&&state.progress<state.distance;n++)
    state=step(state,{forward:true,sprint:true,recallCrew:true},.1);
  assert.equal(state.progress,state.distance);
  assert.equal(state.status,"running");
  assert.equal(state.hatchSealed,false);
  assert.equal(m.boardingEscapeDockedV2(state),false);
  assert.ok(state.crewV6.some(x=>x.status==="active"));
  for(let i=0;i<200&&state.crewV6.some(x=>x.status==="active");i++)
    state=step(state,{interact:true},.1);
  assert.deepEqual(state.crewV6.map(x=>x.status),["embarked","embarked"]);
  for(let i=0;i<80&&state.status==="running";i++)
    state=step(state,{forward:true,sprint:true,interact:true},.1);
  assert.equal(state.status,"docked");
  const report=m.resolveBoardingDepartureV2(base,"leave","stealth",state);
  assert.deepEqual(report.boardingCrewOutcomeV6.extracted,["karhek","saketh"]);
  assert.deepEqual(report.boardingCrewOutcomeV6.leftBehind,[]);
  assert.equal(m.validBoardingCrewOutcomeV6(witness(),report.boardingCrewOutcomeV6,true),true);
});
test("V6 downed ally cannot auto-board: player must carry or explicitly leave them",()=>{
  const downed=witness();
  downed.members[0]={...downed.members[0],health:0,status:"downed"};
  let state=start(downed);
  assert.equal(state.crewV6[0].status,"downed");
  state=step(state,{carryCrew:true},.1);
  assert.equal(state.crewV6[0].status,"carried");
  assert.equal(state.crewV6[0].health,0);
  for(let i=0;i<1200&&state.progress<state.distance;i++)
    state=step(state,{forward:true,sprint:true,recallCrew:true},.1);
  for(let i=0;i<350&&state.status==="running"&&!state.crewV6.every(x=>x.status==="embarked");i++)
    state=step(state,{interact:true},.1);
  assert.deepEqual(state.crewV6.map(x=>x.status),["embarked","embarked"]);
  // A downed ally rescued while unconscious is a medical case (zero health);
  // the roster settlement will be conservative and must not mint a healed ally.
  const medical=m.boardingCrewOutcomeV6(downed,state.crewV6,true);
  assert.equal(medical.members[0].health,0);
  assert.equal(m.validBoardingCrewOutcomeV6(downed,medical,true),true,
    "a physically carried unconscious hunter remains a medical evacuation, not a fictional recovery");
});
test("V6 abandonment is explicit and marks only real unembarked members missing",()=>{
  let state=start();
  state={...state,progress:state.distance};
  for(let i=0;i<25;i++)state=step(state,{interact:true},.1);
  assert.equal(state.hatchSealed,false,"seal must wait for actual companions");
  state=step(state,{leaveCrew:true},.1);
  assert.deepEqual(state.crewV6.map(x=>x.status),["left-behind","left-behind"]);
  for(let i=0;i<100&&state.status==="running";i++)
    state=step(state,{interact:true,forward:true,sprint:true},.1);
  assert.equal(state.status,"docked");
  const outcome=m.resolveBoardingDepartureV2(base,"leave","stealth",state).boardingCrewOutcomeV6;
  assert.deepEqual(outcome.extracted,[]);
  assert.deepEqual(outcome.leftBehind,["karhek","saketh"]);
  assert.equal(m.validBoardingCrewOutcomeV6(witness(),outcome,true),true);
  const lie={...outcome,extracted:["karhek"],leftBehind:["saketh"]};
  assert.equal(m.validBoardingCrewOutcomeV6(witness(),lie,true),false);
});
test("V6 loss cannot save a teammate who was only near a sealed hatch",()=>{
  let state=start();
  state={...state,progress:state.distance,crewV6:state.crewV6.map(x=>({...x,status:"embarked"})),
    hatchSealed:true,hatchSeconds:1.65,status:"lost"};
  const report=m.resolveBoardingLostV6(base,"stealth",state);
  assert.equal(report.outcome,"lost");
  assert.deepEqual(report.boardingCrewOutcomeV6.extracted,[]);
  assert.deepEqual(report.boardingCrewOutcomeV6.leftBehind,["karhek","saketh"]);
  assert.equal(m.validBoardingCrewOutcomeV6(witness(),report.boardingCrewOutcomeV6,false),true);
});

test("V6 physically carried unconscious hunter becomes recovering in the real campaign roster transaction",()=>{
  const owner="2026-12-08T00:00:00.000Z";
  const shipId="classic-predator-spaceship";
  const source=witness();
  const nativeRoster={version:2,ownerCreatedAt:owner,
    settledRunIds:[],members:[
      {id:"karhek",assignedShipId:shipId,availability:"ready"},
      {id:"saketh",assignedShipId:shipId,availability:"ready"},
    ]};
  const outcome={version:1,runId:source.runId,plan:source.plan,
    members:[
      {id:"karhek",status:"extracted",health:0,maxHealth:100},
      {id:"saketh",status:"extracted",health:120,maxHealth:120},
    ],
    extracted:["karhek","saketh"],leftBehind:[],injured:["karhek"]};
  assert.equal(m.validBoardingCrewOutcomeV6({...source,members:[
    {...source.members[0],health:0,status:"downed"},source.members[1],
  ]},outcome,true),true);
  const updated=m.settleExpeditionOutcome(nativeRoster,owner,source.runId,source.plan,shipId,outcome);
  assert.ok(updated);
  assert.equal(updated.members[0].availability,"recovering");
  assert.equal(updated.members[1].availability,"ready");
  assert.deepEqual(updated.settledRunIds,[source.runId]);
  assert.equal(m.settleExpeditionOutcome(updated,owner,source.runId,source.plan,shipId,outcome),null,
    "no double-credit or double loss for a repeat completion");
  assert.equal(m.settleExpeditionOutcome(nativeRoster,owner,"planet-legacy-v1",source.plan,shipId,
    {...outcome,runId:"planet-legacy-v1"}),null,
    "only a specifically sourced ship boarding may evacuate a carried unconscious teammate at 0 HP");
});

test("V6 unchanged normal boardings never mint an expedition roster or invented companions",()=>{
  const state=m.prepareBoardingReturnV2(DECKS,19,"stealth");
  assert.equal(state.crewV6,undefined);
  assert.equal(m.boardingCrewOutcomeV6(undefined,undefined,true),undefined);
  assert.equal(m.validBoardingCrewOutcomeV6(undefined,undefined,true),true);
  assert.equal(m.validBoardingCrewOutcomeV6(undefined,{
    version:1,runId:"fabricated",plan:witness().plan,members:[],
    extracted:[],leftBehind:[],injured:[],
  },true),false);
});
