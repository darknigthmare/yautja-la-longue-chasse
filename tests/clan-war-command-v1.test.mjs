import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const read=path=>readFileSync(root+path,"utf8");
const bundle=await build({stdin:{
  contents:"export * from './app/game/systems/clanWarCommandV1';export {WAR_UNITS_V6} from './app/game/systems/clanWarBibleV6';",
  resolveDir:root,
},bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent"});
const M=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const {COMMAND_CONFIG_V1:C,createCommandStateV1,stepCommandV1,applyCommandV1,validateCommandConfigV1,commandMapV1,commandFindPathV1,
  commandVisibleCellsV1,commandSquadsInBoxV1,commandSquadAtV1,commandResultV1,commandTerrainAtV1,commandLineClearV1,createCommandRngV1,
  commandMembersV1,commandTimeLeftV1,COMMAND_TERRAINS_V1,WAR_UNITS_V6}=M;
const rawData=JSON.parse(read("app/game/data/clanWarCommandV1.json"));
const SEEDS=[1,7,42,1337,90210];
const MAX_TICKS=Math.ceil(C.timeLimitSeconds/C.tickSeconds)+10;
const ALLY_IDS=C.allies.map(a=>a.id);
const FIELD_IDS=C.objectives.filter(o=>o.role==="field").map(o=>o.id);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const allies=s=>s.squads.filter(q=>q.side==="ally");
const activeIds=s=>allies(s).filter(q=>q.status==="active").map(q=>q.id);
const squad=(s,id)=>s.squads.find(q=>q.id===id);
const objective=(s,id)=>s.objectives.find(o=>o.id===id);
const strip=s=>JSON.stringify(s);

/** Runs a policy (state, issue, tick) each tick until the battle resolves. */
function play(seed,policy,config=C,maxTicks=MAX_TICKS){
  let s=createCommandStateV1(seed,config);
  const issue=command=>{const r=applyCommandV1(s,command,config);s=r.state;return r;};
  for(let i=0;i<maxTicks&&!s.outcome;i++){policy(s,issue,i);s=stepCommandV1(s,config);}
  return s;
}
const run=(s,ticks,config=C)=>{for(let i=0;i<ticks&&!s.outcome;i++)s=stepCommandV1(s,config);return s;};
/** A deliberate plan: the whole war party advances in contact, objective after objective, nearest first. */
const deliberate=(s,issue,i)=>{
  if(i%20!==0)return;
  const camp=s.objectives.find(o=>o.role==="allyCamp");
  const next=s.objectives.filter(o=>o.role==="field"&&o.owner!=="ally").sort((a,b)=>dist(a,camp)-dist(b,camp))[0];
  if(!next)return;
  const ids=allies(s).filter(q=>q.status==="active"&&(q.order.type==="idle"||dist(q.order,next)>3)).map(q=>q.id);
  if(ids.length)issue({type:"attackMove",squadIds:ids,x:next.x,y:next.y});
};
const idle=()=>{};
/** A copy of the shipped data with rivals and timers out of the way, for isolated rule tests. */
const quiet=(patch=()=>{})=>{const c=structuredClone(rawData);c.ai.probeAtSeconds=9000;c.ai.flankAtSeconds=9000;c.ai.counterAttackAtSeconds=9000;patch(c);
  assert.deepEqual(validateCommandConfigV1(c),[]);return c;};

test("command data validates, is the shipped config, and reuses the Bible V6 war units",()=>{
  assert.deepEqual(validateCommandConfigV1(rawData),[]);
  assert.equal(C.schema,"yautja.clan-war-command.v1");
  assert.ok(FIELD_IDS.length>=3&&C.allies.length>=5&&C.rivals.length>=5);
  const sprites=JSON.parse(read("app/game/data/clanWarUnitSprites.json")).entries;
  for(const [id,k] of Object.entries(C.kinds)){
    const unit=WAR_UNITS_V6.find(u=>u.id===k.unitId);
    assert.ok(unit,id);
    assert.equal(k.label,unit.name,id);
    assert.deepEqual([k.members,k.attack,k.defense,k.range,k.mobility],[unit.fullMembers,unit.attack,unit.defense,unit.range,unit.mobility],id);
    assert.ok(sprites.some(e=>e.unitId===k.unitId&&e.label===k.label),id+" sprite");
  }
  for(const q of [...C.allies,...C.rivals,...C.reinforcements])assert.ok(C.kinds[q.kind],q.id);
  const broken=structuredClone(rawData);
  broken.map.width=3;broken.kinds.lanciers.unitId="X";broken.ai.flankAtSeconds=1;broken.rivals[0].post="nulle-part";broken.terrain.cover.moveMul=0;
  const problems=validateCommandConfigV1(broken);
  assert.ok(problems.length>=5,problems.join(" | "));
  assert.ok(validateCommandConfigV1(null).length>0);
});

test("same seed and same orders give the same battle; seeds change the field",()=>{
  for(const seed of SEEDS.slice(0,3)){
    const a=play(seed,deliberate,C,900),b=play(seed,deliberate,C,900);
    assert.equal(strip(a),strip(b),`seed ${seed}`);
  }
  const maps=SEEDS.map(seed=>commandMapV1(seed).cells.join(""));
  assert.equal(new Set(maps).size,SEEDS.length);
  assert.equal(commandMapV1(7),commandMapV1(7));
  const r1=createCommandRngV1(5),r2=createCommandRngV1(5);
  for(let i=0;i<20;i++)assert.equal(r1(),r2());
});

test("an injected generator drives the rolls without touching rngState",()=>{
  let s=createCommandStateV1(3);
  s=applyCommandV1(s,{type:"attackMove",squadIds:ALLY_IDS,x:objective(s,"guet").x,y:objective(s,"guet").y}).state;
  const rand=createCommandRngV1(99);
  let t=s;for(let i=0;i<400;i++)t=stepCommandV1(t,C,rand);
  assert.equal(t.rngState,s.rngState);
  assert.ok(t.time>s.time);
});

test("every generated field has all terrain kinds, chokepoints and a walkable route to each objective",()=>{
  for(const seed of [...SEEDS,2,3,4,5,6,8,9,10,11,12]){
    const map=commandMapV1(seed);
    assert.equal(map.cells.length,C.map.width*C.map.height);
    for(const code of [0,1,2,3,4])assert.ok(map.cells.includes(code),`seed ${seed} terrain ${COMMAND_TERRAINS_V1[code]}`);
    assert.equal(map.gaps.length,C.map.ridgeFractions.length*C.map.gapsPerRidge);
    for(const gap of map.gaps)assert.equal(commandTerrainAtV1(map,gap.x,gap.y),"choke",`seed ${seed}`);
    const camp=map.objectives.camp;
    for(const o of C.objectives){
      const at=map.objectives[o.id];
      assert.notEqual(commandTerrainAtV1(map,at.x,at.y),"rock");
      if(o.id==="camp")continue;
      const path=commandFindPathV1(map,C,camp.x,camp.y,at.x,at.y);
      assert.ok(path.length>0,`seed ${seed} → ${o.id}`);
      assert.ok(dist(path[path.length-1],at)<0.01);
      let from=camp;for(const p of path){assert.ok(commandLineClearV1(map,from.x,from.y,p.x,p.y,true),`seed ${seed} segment`);from=p;}
    }
  }
});

test("orders: move, hold, retreat, cloak, groups, selection and refusals",()=>{
  const cfg=quiet();
  let s=createCommandStateV1(42,cfg);
  const map=commandMapV1(42,cfg);
  const start=squad(s,"lanciers");
  const destination={x:start.x+5,y:start.y+3};
  let r=applyCommandV1(s,{type:"move",squadIds:["lanciers"],x:destination.x,y:destination.y},cfg);
  assert.ok(r.accepted,r.message);
  r=applyCommandV1(r.state,{type:"hold",squadIds:["boucliers"]},cfg);
  assert.ok(r.accepted);
  const held={x:squad(r.state,"boucliers").x,y:squad(r.state,"boucliers").y};
  s=run(r.state,150,cfg);
  assert.ok(dist(squad(s,"lanciers"),destination)<1.3,"move reaches its destination");
  assert.equal(squad(s,"lanciers").order.type,"idle");
  assert.deepEqual({x:squad(s,"boucliers").x,y:squad(s,"boucliers").y},held,"a holding squad does not move");
  // Movement never enters rock.
  for(const q of allies(s))assert.notEqual(commandTerrainAtV1(map,q.x,q.y),"rock");
  // Group orders spread their destinations.
  r=applyCommandV1(s,{type:"move",squadIds:ALLY_IDS,x:10,y:14},cfg);
  assert.ok(r.accepted);
  assert.equal(new Set(allies(r.state).map(q=>q.order.x+","+q.order.y)).size,ALLY_IDS.length);
  // Cloak only for kinds that carry it.
  assert.equal(applyCommandV1(s,{type:"cloak",squadIds:["lanciers"],on:true},cfg).accepted,false);
  r=applyCommandV1(s,{type:"cloak",squadIds:["eclaireur","lanciers"],on:true},cfg);
  assert.ok(r.accepted);
  assert.equal(squad(r.state,"eclaireur").cloaked,true);
  assert.equal(squad(r.state,"lanciers").cloaked,false);
  const drained=run(r.state,Math.ceil(cfg.cloak.energyMax/cfg.cloak.drainPerSecond/cfg.tickSeconds)+5,cfg);
  assert.equal(squad(drained,"eclaireur").cloaked,false,"cloak ends when the energy is spent");
  // Control groups and selection helpers.
  r=applyCommandV1(s,{type:"group",slot:2,squadIds:["speargun","plasma","r-lanciers"]},cfg);
  assert.deepEqual(r.state.groups["2"],["speargun","plasma"]);
  assert.equal(applyCommandV1(s,{type:"group",slot:99,squadIds:["plasma"]},cfg).accepted,false);
  assert.deepEqual(commandSquadsInBoxV1(s,0,0,cfg.map.width,cfg.map.height).sort(),[...ALLY_IDS].sort());
  assert.deepEqual(commandSquadsInBoxV1(s,30,0,31,1),[]);
  const one=squad(s,"plasma");
  assert.equal(commandSquadAtV1(s,one.x+0.1,one.y,0.4),"plasma");
  assert.equal(commandSquadAtV1(s,one.x,one.y,0.4,"rival"),null);
  // Refusals leave the state untouched.
  for(const bad of [{type:"move",squadIds:["lanciers"],x:-4,y:2},{type:"move",squadIds:["r-lanciers"],x:5,y:5},{type:"move",squadIds:[],x:5,y:5},
    {type:"attack",squadIds:["lanciers"],targetId:"r-lanciers"},{type:"attack",squadIds:["lanciers"],targetId:"nobody"},{type:"move",squadIds:["lanciers"],x:NaN,y:2}]){
    const refused=applyCommandV1(s,bad,cfg);
    assert.equal(refused.accepted,false,JSON.stringify(bad));
    assert.equal(refused.state,s);
    assert.ok(refused.message.length>0);
  }
  // A single squad sent back to camp leaves the field without ending the battle.
  r=applyCommandV1(s,{type:"retreat",squadIds:["lanciers"]},cfg);
  s=run(r.state,300,cfg);
  assert.equal(squad(s,"lanciers").status,"withdrawn");
  assert.equal(s.outcome,null);
});

test("fog of war: sight radius, rock and cover hide; cloaks hide from the rival",()=>{
  const cfg=quiet();
  let s=createCommandStateV1(7,cfg);
  const map=commandMapV1(7,cfg);
  const W=cfg.map.width;
  const cell=p=>Math.floor(p.y)*W+Math.floor(p.x);
  const visible=commandVisibleCellsV1(s,cfg);
  assert.equal(visible[cell(objective(s,"camp"))],1);
  assert.equal(s.explored[cell(objective(s,"camp"))],1);
  for(const id of ["bivouac","balise","fosse"]){assert.equal(visible[cell(objective(s,id))],0,id);assert.equal(s.explored[cell(objective(s,id))],0,id);}
  assert.ok(s.squads.filter(q=>q.side==="rival").every(q=>!q.seen&&q.lastSeen===null),"no rival is known at the start");
  assert.equal(commandSquadAtV1(s,squad(s,"r-lanciers").x,squad(s,"r-lanciers").y,1,"rival"),null);
  // Rock blocks the line of sight across a ridge.
  const ridgeRow=[...Array(cfg.map.height).keys()].find(y=>map.cells[y*W+map.ridgeX[0]]===4&&map.cells[y*W+map.ridgeX[0]+1]===4);
  assert.equal(commandLineClearV1(map,map.ridgeX[0]-3.5,ridgeRow+0.5,map.ridgeX[0]+5.5,ridgeRow+0.5),false);
  // Scouting reveals the ground and the rivals standing on it.
  const before=s.explored.reduce((a,b)=>a+b,0);
  s=applyCommandV1(s,{type:"move",squadIds:["eclaireur"],x:objective(s,"guet").x-3,y:objective(s,"guet").y},cfg).state;
  s=run(s,400,cfg);
  assert.ok(s.explored.reduce((a,b)=>a+b,0)>before*1.5,"exploration grows");
  assert.equal(s.explored[cell(objective(s,"guet"))],1);
  const picket=squad(s,"r-pisteurs");
  assert.ok(picket.lastSeen,"the picket of the watch stone was spotted");
  // Explored ground stays remembered but leaves sight when the scout walks away.
  const camp=objective(s,"camp");
  s=run(applyCommandV1(s,{type:"move",squadIds:activeIds(s),x:camp.x+2,y:camp.y},cfg).state,500,cfg);
  if(squad(s,"eclaireur").status==="active"){
    assert.equal(commandVisibleCellsV1(s,cfg)[cell(objective(s,"guet"))],0);
    assert.equal(s.explored[cell(objective(s,"guet"))],1);
    assert.equal(squad(s,"r-pisteurs").seen,false);
  }
  // A cloaked squad is invisible to the rival beyond the detection range; uncloaked it is seen.
  let t=createCommandStateV1(7,cfg);
  const rival=squad(t,"r-pisteurs");
  const scout=squad(t,"eclaireur");
  scout.x=rival.x-4;scout.y=rival.y;scout.cloaked=true;
  t=stepCommandV1(t,cfg);
  assert.equal(squad(t,"eclaireur").seen,false);
  assert.equal(squad(t,"r-pisteurs").seen,true);
  squad(t,"eclaireur").cloaked=false;
  t=stepCommandV1(t,cfg);
  assert.equal(squad(t,"eclaireur").seen,true);
});

test("objectives are captured by presence, contested by the rival, and bring reinforcements",()=>{
  const cfg=quiet(c=>{c.rivals=c.rivals.filter(r=>r.post!=="guet");});
  let s=createCommandStateV1(42,cfg);
  const guet=objective(s,"guet");
  assert.equal(guet.owner,"none");
  s=applyCommandV1(s,{type:"move",squadIds:["lanciers","boucliers"],x:guet.x,y:guet.y},cfg).state;
  // A cloaked squad standing on the stone does not capture.
  let c=createCommandStateV1(42,cfg);
  Object.assign(squad(c,"eclaireur"),{x:guet.x,y:guet.y,cloaked:true});
  c=run(c,60,cfg);
  assert.equal(objective(c,"guet").progress,0);
  s=run(s,700,cfg);
  assert.equal(objective(s,"guet").owner,"ally");
  assert.ok(s.squads.some(q=>q.id==="renfort-reserve"&&q.side==="ally"),"first objective brings the reserve");
  assert.ok(!s.pending.includes("renfort-reserve")&&s.pending.includes("renfort-grimpeurs"));
  assert.equal(s.outcome,null);
  // A rival alone on the stone takes it back; both sides present freeze the capture.
  const intruder=squad(s,"r-combistick");
  Object.assign(intruder,{x:guet.x+0.5,y:guet.y,role:"garrison",post:"guet"});
  for(const q of allies(s))if(q.status==="active"&&dist(q,guet)<6){q.x=objective(s,"camp").x+2;q.y=objective(s,"camp").y;q.order={type:"hold",x:q.x,y:q.y,targetId:null};q.path=[];}
  const taken=run(s,Math.ceil(cfg.capture.seconds/cfg.tickSeconds)+20,cfg);
  assert.equal(objective(taken,"guet").owner,"rival");
});

test("morale breaks squads; routed squads flee, are never struck, rally or leave spared",()=>{
  const cfg=quiet();
  let s=createCommandStateV1(1337,cfg);
  // A rival squad about to break next to our line.
  const foe=squad(s,"r-pisteurs");
  const line=squad(s,"lanciers"),shots=squad(s,"speargun");
  Object.assign(line,{x:foe.x-1,y:foe.y});Object.assign(shots,{x:foe.x-4,y:foe.y});
  foe.morale=0.5;
  for(let i=0;i<40&&squad(s,"r-pisteurs").status==="active";i++)s=stepCommandV1(s,cfg);
  assert.equal(squad(s,"r-pisteurs").status,"routed");
  const hpAtRout=squad(s,"r-pisteurs").hp;
  assert.ok(hpAtRout>0);
  // An explicit attack order on a routed squad is refused and counted.
  const refused=applyCommandV1(s,{type:"attack",squadIds:["lanciers","speargun"],targetId:"r-pisteurs"},cfg);
  assert.equal(refused.accepted,false);
  assert.equal(refused.state.honour.refusedOrders,1);
  assert.match(refused.message,/déroute/);
  s=refused.state;
  // It flees to its bivouac untouched and leaves the field spared.
  for(let i=0;i<900&&squad(s,"r-pisteurs").status==="routed";i++){
    s=stepCommandV1(s,cfg);
    assert.equal(squad(s,"r-pisteurs").hp,hpAtRout,"a routed squad is never struck");
    assert.ok(allies(s).every(q=>q.targetId!=="r-pisteurs"));
  }
  assert.equal(squad(s,"r-pisteurs").status,"yielded");
  assert.equal(s.honour.spared,1);
  assert.equal(s.honour.routedStruck,0);
  // One of ours breaks: no orders until it rallies at camp.
  let t=createCommandStateV1(1337,cfg);
  const ours=squad(t,"combistick");
  Object.assign(ours,{x:objective(t,"camp").x+9,y:objective(t,"camp").y,morale:-1});
  t=stepCommandV1(t,cfg);
  assert.equal(squad(t,"combistick").status,"routed");
  const deaf=applyCommandV1(t,{type:"move",squadIds:["combistick"],x:20,y:10},cfg);
  assert.equal(deaf.accepted,false);
  assert.match(deaf.message,/déroute/);
  t=run(t,Math.ceil((30+cfg.morale.rallySeconds)/cfg.tickSeconds),cfg);
  assert.equal(squad(t,"combistick").status,"active");
  assert.equal(squad(t,"combistick").morale>=cfg.morale.rallyMorale,true);
  assert.ok(applyCommandV1(t,{type:"move",squadIds:["combistick"],x:10,y:14},cfg).accepted);
});

test("honour: no shot near the unarmed, cloaks drop on contact, nobody unarmed is ever harmed",()=>{
  const cfg=quiet(c=>{c.unarmed.min=2;c.unarmed.max=2;c.unarmed.evacuationIntervalSeconds=9000;});
  let s=createCommandStateV1(42,cfg);
  const people=s.unarmed.find(u=>u.post==="balise");
  assert.equal(people.count,2);
  const foe=squad(s,"r-lanciers");
  Object.assign(foe,{x:people.x+0.6,y:people.y});
  const others=state=>state.squads.filter(q=>q.side==="rival"&&q.post==="balise"&&q.id!=="r-lanciers");
  for(const q of others(s))q.status="yielded";
  const shooter=squad(s,"speargun");
  Object.assign(shooter,{x:foe.x-3,y:foe.y});
  const hp=foe.hp;
  s=run(s,5,cfg);
  assert.equal(squad(s,"speargun").heldFire,true);
  assert.equal(s.honour.refusedShots,1,"counted once per engagement, not per tick");
  assert.equal(squad(s,"r-lanciers").hp,hp,"no volley was fired");
  assert.equal(s.unarmed.find(u=>u.post==="balise").count,2);
  assert.equal(s.honour.unarmedHarmed,0);
  // Without unarmed people nearby the same volley is fired.
  let open=createCommandStateV1(42,cfg);
  open.unarmed.forEach(u=>{u.count=0;});
  Object.assign(squad(open,"r-lanciers"),{x:foe.x,y:foe.y});
  for(const q of others(open))q.status="yielded";
  Object.assign(squad(open,"speargun"),{x:foe.x-3,y:foe.y});
  open=run(open,5,cfg);
  assert.ok(squad(open,"r-lanciers").hp<hp);
  // Cloak drops on melee contact.
  let m=createCommandStateV1(42,cfg);
  const prey=squad(m,"r-pisteurs");
  Object.assign(squad(m,"combistick"),{x:prey.x-1,y:prey.y,cloaked:true});
  m=run(m,3,cfg);
  assert.equal(squad(m,"combistick").cloaked,false);
  assert.equal(m.honour.cloakDrops,1);
  // The unarmed leave when the fight comes near (default interval).
  const leaving=quiet(c=>{c.unarmed.min=1;c.unarmed.max=1;});
  let e=createCommandStateV1(42,leaving);
  const group=e.unarmed[0];
  Object.assign(squad(e,"boucliers"),{x:group.x-leaving.unarmed.evacuationTriggerRange+1,y:group.y,cloaked:false});
  squad(e,"boucliers").order={type:"hold",x:0,y:0,targetId:null};
  e=run(e,Math.ceil(leaving.unarmed.evacuationIntervalSeconds/leaving.tickSeconds)+3,leaving);
  assert.equal(e.unarmed[0].count,0);
});

test("the rival commander escalates by phase and its counter-attack can take the camp",()=>{
  let s=createCommandStateV1(42);
  assert.equal(s.ai.phase,"tenir");
  const seen=new Set();
  for(let i=0;i<MAX_TICKS&&!s.outcome;i++){s=stepCommandV1(s);seen.add(s.ai.phase);}
  assert.deepEqual([...seen],["tenir","sonde","flanc","contre-attaque"]);
  assert.equal(s.outcome,"defeat");
  // Losing objectives escalates before the clock does.
  const early=play(42,deliberate,C,1600);
  assert.ok(early.outcome||early.ai.phase!=="tenir");
});

test("outcomes: a deliberate plan wins on every tested seed, idling loses, a general retreat ends in retreat",()=>{
  for(const seed of SEEDS){
    const won=play(seed,deliberate);
    assert.equal(won.outcome,"victory",`seed ${seed}: ${won.outcomeReason} at ${won.time}s`);
    assert.deepEqual(commandResultV1(won),{outcome:"victory",dishonour:0});
    assert.ok(FIELD_IDS.every(id=>objective(won,id).owner==="ally")||!won.squads.some(q=>q.side==="rival"&&q.status==="active"));
    assert.equal(won.honour.unarmedHarmed+won.honour.routedStruck,0);
    const lost=play(seed,idle);
    assert.equal(lost.outcome,"defeat",`seed ${seed}`);
    assert.equal(commandResultV1(lost).dishonour,0);
    assert.equal(stepCommandV1(lost),lost,"a resolved battle no longer advances");
    assert.equal(applyCommandV1(lost,{type:"hold",squadIds:ALLY_IDS}).accepted,false);
  }
  assert.equal(commandResultV1(createCommandStateV1(1)),null);
  assert.equal(commandTimeLeftV1(createCommandStateV1(1)),C.timeLimitSeconds);
  assert.equal(commandMembersV1({hp:61,memberHp:30}),3);
  // Retreat sounded next to the camp: everyone gets home, no dishonour.
  let s=createCommandStateV1(7);
  let r=applyCommandV1(s,{type:"retreatAll"});
  assert.ok(r.accepted);
  assert.equal(applyCommandV1(r.state,{type:"move",squadIds:ALLY_IDS,x:10,y:10}).accepted,false,"no other order once the retreat is sounded");
  assert.equal(applyCommandV1(r.state,{type:"retreatAll"}).accepted,false);
  s=run(r.state,MAX_TICKS);
  assert.deepEqual(commandResultV1(s),{outcome:"retreat",dishonour:0});
  assert.ok(allies(s).every(q=>q.status==="withdrawn"));
});

test("dishonour counts the squads left behind when a general retreat resolves",()=>{
  const cfg=quiet();
  let s=createCommandStateV1(7,cfg);
  // Two squads deep in rival ground, too far to be home within the grace delay.
  const far=objective(s,"bivouac");
  Object.assign(squad(s,"lanciers"),{x:far.x-3,y:far.y+6});
  Object.assign(squad(s,"boucliers"),{x:far.x-3,y:far.y-6});
  for(const q of s.squads)if(q.side==="rival")q.status="yielded";
  s.pending=[];
  s.objectives.forEach(o=>{if(o.role==="field")o.owner="rival";});
  // Keep one rival alive but far, so the battle is not already won.
  Object.assign(squad(s,"r-guetteur"),{status:"active",x:1.5,y:1.5,order:{type:"hold",x:1.5,y:1.5,targetId:null},role:"garrison",post:"bivouac"});
  s=applyCommandV1(s,{type:"retreatAll"},cfg).state;
  s=run(s,Math.ceil(cfg.retreat.graceSeconds/cfg.tickSeconds)+5,cfg);
  assert.equal(s.outcome,"retreat");
  assert.equal(s.honour.leftBehind,2);
  assert.deepEqual(commandResultV1(s),{outcome:"retreat",dishonour:2});
  assert.match(s.outcomeReason,/abandonnées/);
});
