import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";

const root=fileURLToPath(new URL("../",import.meta.url));
const read=path=>readFileSync(root+path,"utf8");
const bundle=await build({stdin:{
  contents:`export * from './app/game/systems/clanWarConquestV1';
export * from './app/game/systems/clanWarConquestTheatreV1';
export * from './app/game/systems/clanWarConquestStoreV1';
export {queuePreparedWarAssaultV106,prepareWarAssaultV106} from './app/game/systems/clanWarAssaultV106';
export {planWarConvoyV105,queueWarConvoyLegV105,warConvoyPathV105} from './app/game/systems/clanWarConvoyRouteV105';
export {startCanyonPatrolM037,archiveCanyonPatrolM037,walkCanyonM037,changeCanyonLevelM037,checkCanyonSignM037} from './app/game/systems/clanWarM037';
export {isPitVersusFighterId,canPitFighterEnterMode} from './app/game/systems/pitRosterExpansion';
export {PIT_ARENA_IDS} from './app/game/systems/pitCombat';
export {MISSIONS} from './app/game/data';`,
  resolveDir:root,
},bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent",loader:{".png":"empty",".webp":"empty"}});
const m=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].text).toString("base64"));

// Fixed entropies: deterministic tests (the UI injects crypto entropy).
const ENTROPY_A=0x1234abcd, ENTROPY_B=0x0badf00d, NOW=1_800_000_000_000;
const RIVAL="super-predators";
const memoryStorage=(initial={})=>{const map=new Map(Object.entries(initial));return {map,getItem:k=>map.has(k)?map.get(k):null,setItem:(k,v)=>{map.set(k,String(v));}};};
const winPoint=(c,pointId)=>{const u=m.applyConquestMissionResultV1(c,{pointId,outcome:"victory"},NOW);assert.ok(u.accepted,u.message);return u.campaign;};
const nonCapitalPoints=c=>c.regions.filter(r=>!r.capital).flatMap(r=>r.points);

test("clan roster follows the Bible ladder and marks project inventions",()=>{
  assert.equal(m.CONQUEST_CLANS_V1.length,11);
  const rival=m.conquestClanV1(RIVAL);
  assert.equal(rival.status,"bible");assert.equal(rival.chief.name,"Harek");assert.equal(rival.chief.status,"bible-proposed");
  const casting=JSON.parse(read("app/game/data/homeworldClanCastingV115.json"));
  for(const {clanId} of casting.clans){const clan=m.conquestClanV1(clanId);assert.ok(clan,clanId);assert.equal(clan.status,"project");assert.equal(clan.chief.status,"project");}
  for(const clan of m.CONQUEST_CLANS_V1){
    assert.equal(m.conquestRankLabelV1(clan.chief.rankId),"Clan Leader");
    assert.ok(m.isPitVersusFighterId(clan.chief.pitFighterId)&&m.canPitFighterEnterMode(clan.chief.pitFighterId,"cpu"),clan.chief.pitFighterId);
    assert.ok(clan.preferredBiomes.length>0);
  }
  assert.ok(m.PIT_ARENA_IDS.includes(m.CONQUEST_DATA_V1.duel.arenaId));
  assert.ok(m.isPitVersusFighterId(m.CONQUEST_DATA_V1.duel.playerFighterId));
});

test("world generation is RANDOM per entropy and deterministic per seed",()=>{
  const a1=m.createConquestCampaignV1(RIVAL,ENTROPY_A,NOW), a2=m.createConquestCampaignV1(RIVAL,ENTROPY_A,NOW);
  const b=m.createConquestCampaignV1(RIVAL,ENTROPY_B,NOW);
  assert.deepEqual(a1,a2);
  assert.notEqual(a1.planetId,b.planetId);
  assert.match(a1.planetId,/^proc-v115-/);
  const planet=m.conquestPlanetV1(a1.planetId);
  assert.ok(planet);assert.equal(planet.regions.length,a1.regions.length);
  assert.ok(m.CONQUEST_DATA_V1.tuning.regionCounts.includes(a1.regions.length));
  assert.ok(m.conquestClanV1(RIVAL).preferredBiomes.includes(planet.landBiome));
  assert.equal(a1.regions.filter(r=>r.capital).length,1);
  const tuning=m.CONQUEST_DATA_V1.tuning;
  for(const region of a1.regions){
    assert.equal(region.controlPercent,0);assert.equal(region.owner,"enemy");
    if(region.capital){assert.equal(region.points.length,1);assert.equal(region.points[0].modeId,"chief-duel");continue;}
    assert.ok(region.points.length>=tuning.pointsPerRegion.min&&region.points.length<=tuning.pointsPerRegion.max);
    for(const point of region.points){
      assert.ok(region.territoryIds.includes(point.territoryId));
      assert.notEqual(point.modeId,"chief-duel");
      assert.ok(m.conquestModeV1(point.modeId));
    }
  }
  // Many entropies reach several mission modes: draws are really random among the catalogue.
  const modes=new Set();
  for(let i=0;i<12;i++)for(const p of nonCapitalPoints(m.createConquestCampaignV1(RIVAL,(ENTROPY_A+i*7919)>>>0,NOW)))modes.add(p.modeId);
  assert.ok(modes.size>=8,[...modes].join(","));
});

test("controlPercent = round(100 × done / total); all points done → 100 % and region captured",()=>{
  let c=m.createConquestCampaignV1(RIVAL,ENTROPY_A,NOW);
  const region=c.regions.find(r=>!r.capital);
  const total=region.points.length;
  region.points.forEach((point,index)=>{
    c=winPoint(c,point.id);
    const live=c.regions.find(r=>r.id===region.id);
    assert.equal(live.controlPercent,Math.round(100*(index+1)/total));
    assert.equal(live.owner,index+1===total?"player":"enemy");
  });
  assert.equal(m.regionControlPercentV1({points:[{status:"done"},{status:"open"},{status:"open"}],owner:"enemy"}),33);
  // Result receipts: a point already done cannot be applied again.
  assert.equal(m.applyConquestMissionResultV1(c,{pointId:region.points[0].id,outcome:"victory"},NOW).accepted,false);
});

test("counter-pressure reopens a done point on defeat but never touches a captured region",()=>{
  let c=m.createConquestCampaignV1(RIVAL,ENTROPY_A,NOW);
  const region=c.regions.find(r=>!r.capital&&r.points.length>=2);
  c=winPoint(c,region.points[0].id);
  const before=c.regions.find(r=>r.id===region.id).controlPercent;
  const lost=m.applyConquestMissionResultV1(c,{pointId:region.points[1].id,outcome:"defeat"},NOW);
  assert.ok(lost.accepted);
  const after=lost.campaign.regions.find(r=>r.id===region.id);
  assert.ok(before>0);assert.equal(after.controlPercent,0);
  assert.equal(after.points[1].attempts,1);
  const retreat=m.applyConquestMissionResultV1(c,{pointId:region.points[1].id,outcome:"retreat"},NOW);
  assert.equal(retreat.campaign.regions.find(r=>r.id===region.id).controlPercent,before);
});

test("chief duel unlocks at the data share of held regions and its victory conquers the world (G-7)",()=>{
  let c=m.createConquestCampaignV1(RIVAL,ENTROPY_B,NOW);
  const duel=c.regions.find(r=>r.capital).points[0];
  assert.equal(m.chiefDuelUnlockedV1(c),false);
  assert.ok(m.conquestPointLaunchIssueV1(c,duel.id));
  assert.equal(m.applyConquestMissionResultV1(c,{pointId:duel.id,outcome:"victory"},NOW).accepted,false);
  const points=nonCapitalPoints(c);
  points.slice(0,-1).forEach(p=>{c=winPoint(c,p.id);});
  assert.equal(m.chiefDuelUnlockedV1(c),false,"unlockShare=1 requires every other region");
  c=winPoint(c,points.at(-1).id);
  assert.equal(m.conquestHeldShareV1(c),1);
  assert.equal(m.chiefDuelUnlockedV1(c),true);
  const lost=m.applyConquestMissionResultV1(c,{pointId:duel.id,outcome:"defeat"},NOW);
  assert.equal(lost.campaign.status,"active");
  c=winPoint(lost.campaign,duel.id);
  assert.equal(c.status,"victory");
  assert.ok(c.regions.every(r=>r.owner==="player"&&r.controlPercent===100));
  assert.ok(m.readConquestCampaignV1(JSON.parse(JSON.stringify(c)),RIVAL));
});

test("store validator rejects bad data; fenced slot is per clan and compare-and-swap",async()=>{
  const c=m.createConquestCampaignV1(RIVAL,ENTROPY_A,NOW);
  const clone=()=>JSON.parse(JSON.stringify(c));
  assert.ok(m.readConquestCampaignV1(clone(),RIVAL));
  assert.equal(m.readConquestCampaignV1(clone(),"maisons-du-givre"),null);
  const bad=[
    x=>{x.version=2;},x=>{x.context="free";},x=>{x.entropy=-1;},x=>{x.planetId="proc-v115-nope";},
    x=>{x.regions[0].controlPercent=55;},x=>{x.regions.find(r=>!r.capital).owner="player";},
    x=>{x.regions.forEach(r=>{r.capital=false;});},x=>{x.regions[0].points[0].modeId="unknown";},
    x=>{x.regions[0].points[0].difficulty=99;},x=>{x.status="victory";},x=>{x.receipts=[{}];},
  ];
  for(const mutate of bad){const x=clone();mutate(x);assert.equal(m.readConquestCampaignV1(x,RIVAL),null,mutate.toString());}
  assert.equal(m.conquestStorageKeyV1(RIVAL),"yautja.clan-war.conquest.v1.super-predators");
  assert.notEqual(m.conquestStorageKeyV1(RIVAL),m.conquestStorageKeyV1("maisons-du-givre"));

  const storage=memoryStorage();
  const store=m.createConquestStoreV1(RIVAL,()=>storage,null);
  assert.equal((await store.load()).status,"empty");
  assert.equal((await store.save(c)).ok,true);
  const again=m.createConquestStoreV1(RIVAL,()=>storage,null);
  const loaded=await again.load();
  assert.equal(loaded.status,"ready");assert.deepEqual(loaded.campaign,c);
  // Another tab writes: the stale store refuses to overwrite.
  storage.setItem(store.key,JSON.stringify({...c,revision:9}));
  const stale=await store.save({...c,revision:1});
  assert.equal(stale.ok,false);assert.equal(stale.reason,"conflict");
  // Corrupted slot is preserved, read-only until an explicit replacement.
  const broken=memoryStorage({[store.key]:"{not json"});
  const s2=m.createConquestStoreV1(RIVAL,()=>broken,null);
  assert.equal((await s2.load()).status,"incompatible");
  assert.equal((await s2.save(c)).ok,false);assert.equal(broken.getItem(store.key),"{not json");
  assert.equal((await s2.save(c,true)).ok,true);
  // Invalid campaigns are refused before any write.
  assert.equal((await again.save({...c,version:3})).reason,"invalid");
  // The IDB fence accepts the conquest key (same transactional protocol as the free fronts).
  assert.match(read("app/game/systems/clanWarFenceV94.ts"),/CONQUEST_FENCE_KEY_V1/);
});

test("every mission mode maps to a launcher and each launcher maps its callback shape",()=>{
  const launchers=new Set(["v114","dispatch","v115","theatre","hunt","siege","pit"]);
  for(const mode of m.CONQUEST_MODES_V1){
    const launcher=m.conquestLauncherForModeV1(mode.id);
    assert.ok(launchers.has(launcher),mode.id);
    if(launcher==="v114"||launcher==="dispatch")for(let d=1;d<=3;d++)assert.ok(m.conquestV114TemplateV1(mode.id,d),mode.id);
    if(launcher==="theatre")assert.ok(m.CONQUEST_THEATRE_KINDS_V1.includes(mode.engine));
  }
  for(const clan of m.CONQUEST_CLANS_V1)for(const id of Object.keys(clan.modeWeights))assert.ok(m.conquestModeV1(id),id);
  const ui=read("app/game/ClanWarConquestV1.tsx");
  for(const launcher of [...launchers,"command","field"])assert.match(ui,new RegExp(`launcher === "${launcher}"`),launcher);
  assert.match(ui,/import\("\.\/ClanWarSiegeV1"\)/);
  // Real-time command is a launch-time choice for RTS-type modes, never a stored mode: saves stay compatible.
  assert.match(ui,/import\("\.\/ClanWarCommandV1"\)/);
  assert.match(ui,/Commander en temps réel/);assert.match(ui,/Ordres par cycles/);
  assert.ok(m.CONQUEST_MODES_V1.every(mode=>mode.launcher!=="command"));
  // Leading the action in person is likewise a launch-time choice, never a stored mode.
  assert.ok(m.CONQUEST_MODES_V1.every(mode=>mode.launcher!=="field"));
  assert.deepEqual(m.CONQUEST_MODES_V1.filter(mode=>m.conquestOffersCommandV1(mode.id)).map(mode=>mode.id),["v114-rts","v115-rts"]);
  assert.equal(m.conquestOffersCommandV1("siege"),false);assert.equal(m.conquestOffersCommandV1("nope"),false);
  assert.equal(m.conquestOutcomeFromCommandV1({outcome:"victory",dishonour:0}),"victory");
  assert.equal(m.conquestOutcomeFromCommandV1({outcome:"retreat",dishonour:2}),"retreat");
  assert.match(ui,/narrativeEncounter=/);
  // Unified result mapping.
  assert.equal(m.conquestOutcomeFromHuntV1({outcome:"success"}),"victory");
  assert.equal(m.conquestOutcomeFromHuntV1({outcome:"failed"}),"defeat");
  assert.equal(m.conquestOutcomeFromHuntV1({outcome:"success"},true),"retreat");
  assert.equal(m.conquestOutcomeFromV115V1({outcome:"retreat"}),"retreat");
  assert.equal(m.conquestOutcomeFromV114V1("active"),"pending");
  const pit={mode:"cpu",leftId:"a",rightId:"b",arenaId:"the-pit",resultId:"r1"};
  assert.equal(m.conquestOutcomeFromPitV1({...pit,winnerId:"a"},"a","b"),"victory");
  assert.equal(m.conquestOutcomeFromPitV1({...pit,winnerId:"b"},"a","b"),"defeat");
  assert.equal(m.conquestOutcomeFromPitV1({...pit,winnerId:null},"a","b"),"retreat");
  assert.equal(m.conquestOutcomeFromPitV1(null,"a","b"),"retreat");
  assert.equal(m.conquestOutcomeFromSiegeV1({outcome:"victory"}),"victory");
  const missionIds=new Set(m.MISSIONS.map(x=>x.id));
  for(const id of Object.values(m.CONQUEST_DATA_V1.huntByBiome))assert.ok(missionIds.has(id),id);
});

test("theatre adapters resolve with the real strategic engines",()=>{
  const seed=m.conquestPointSeedV1(ENTROPY_A,{id:"CON-REG01-P01",attempts:0});
  assert.equal(seed,m.conquestPointSeedV1(ENTROPY_A,{id:"CON-REG01-P01",attempts:0}));
  assert.notEqual(seed,m.conquestPointSeedV1(ENTROPY_A,{id:"CON-REG01-P01",attempts:1}));
  // Evacuation V100: queue the order, resolve one cycle, patients arrive.
  let evac=m.createConquestTheatreV1("evacuation-v100",seed);
  assert.equal(evac.patientIds.length,1);
  const queued=m.queueConquestEvacuationV1(evac);assert.ok(queued.accepted,queued.message);
  evac=m.advanceConquestTheatreV1({...evac,simulation:queued.state}).theatre;
  assert.equal(m.conquestTheatreOutcomeV1(evac),"victory");
  // Convoy V105: a two-leg route delivered → victory.
  let convoy=m.createConquestTheatreV1("convoy-v105",seed);
  const path=m.warConvoyPathV105(convoy.simulation,"CON-T02","CON-T04");
  const carriers=convoy.simulation.combatants.filter(x=>x.territoryId==="CON-T02"&&x.status==="fit"&&!x.garrison).slice(0,3).map(x=>x.id);
  convoy={...convoy,simulation:m.planWarConvoyV105(convoy.simulation,{territoryIds:path,combatantIds:carriers,cargo:{s:0,m:1,i:0}}).state};
  for(let i=0;i<convoy.maxCycles&&m.conquestTheatreOutcomeV1(convoy)==="pending";i++){
    const route=convoy.simulation.convoyRouteV105;
    if(route&&!route.pendingOrderId)convoy={...convoy,simulation:m.queueWarConvoyLegV105(convoy.simulation).state};
    convoy=m.advanceConquestTheatreV1(convoy).theatre;
  }
  assert.equal(m.conquestTheatreOutcomeV1(convoy),"victory");
  // Canyon M037: the prepared passage accepts a delivered convoy, then the patrol can start.
  let canyon=m.createConquestTheatreV1("canyon-m037",seed);
  const canyonPath=m.warConvoyPathV105(canyon.simulation,"CON-T02","CON-T09");assert.ok(canyonPath);
  const porters=canyon.simulation.combatants.filter(x=>x.territoryId==="CON-T02"&&x.status==="fit"&&!x.garrison).slice(0,2).map(x=>x.id);
  canyon={...canyon,simulation:m.planWarConvoyV105(canyon.simulation,{territoryIds:canyonPath,combatantIds:porters,cargo:{s:0,m:1,i:0}}).state};
  canyon={...canyon,simulation:m.queueWarConvoyLegV105(canyon.simulation).state};
  canyon=m.advanceConquestTheatreV1(canyon).theatre;
  assert.ok(m.startCanyonPatrolM037(canyon.simulation));
  assert.equal(m.conquestTheatreOutcomeV1(canyon),"pending");
  // Assault V106: runs out of cycles without capture → defeat.
  let assault=m.createConquestTheatreV1("assault-v106",seed);
  const draft=m.conquestAssaultDraftV1(assault);
  assert.ok(m.queuePreparedWarAssaultV106(assault.simulation,draft,m.prepareWarAssaultV106(assault.simulation,draft)).accepted);
  for(let i=0;i<assault.maxCycles;i++)assault=m.advanceConquestTheatreV1(assault).theatre;
  assert.ok(["victory","defeat"].includes(m.conquestTheatreOutcomeV1(assault)));
  // V114 dispatch: deterministic per seed.
  assert.equal(m.resolveConquestDispatchV1("v114-dispatch",1,seed),m.resolveConquestDispatchV1("v114-dispatch",1,seed));
  assert.ok(m.conquestDispatchDurationV1("v114-dispatch",1)>0);
});

test("a raid led in person records on a dispatch point exactly like a received detachment report",()=>{
  // Arrange
  const campaign=m.createConquestCampaignV1(RIVAL,ENTROPY_A,NOW);
  const point=campaign.regions.flatMap(r=>r.points).find(p=>p.modeId!==m.CHIEF_DUEL_MODE_ID_V1);
  const asDispatch={...campaign,regions:campaign.regions.map(r=>({...r,points:r.points.map(p=>p.id===point.id?{...p,modeId:"v114-dispatch"}:p)}))};
  const pending=m.startConquestDispatchV1(asDispatch,point.id,NOW,60000);
  assert.ok(pending.accepted,pending.message);

  // Act
  const outcomes=["victory","defeat","retreat"].map(outcome=>m.conquestOutcomeFromRaidV1({outcome,dishonour:0}));
  const raided=m.applyConquestMissionResultV1(asDispatch,{pointId:point.id,outcome:m.conquestOutcomeFromRaidV1({outcome:"victory",dishonour:0})},NOW);
  const reported=m.applyConquestMissionResultV1(pending.campaign,{pointId:point.id,outcome:"victory"},NOW);
  const after=c=>c.regions.flatMap(r=>r.points).find(p=>p.id===point.id);

  // Assert
  assert.deepEqual(outcomes,["victory","defeat","retreat"]);
  assert.equal(m.conquestOutcomeFromRaidV1({outcome:"parade"}),"retreat");
  assert.equal(m.conquestOutcomeFromRaidV1(null),"retreat");
  assert.ok(raided.accepted,raided.message);
  assert.deepEqual({status:after(raided.campaign).status,dispatch:after(raided.campaign).dispatch,attempts:after(raided.campaign).attempts},
    {status:after(reported.campaign).status,dispatch:after(reported.campaign).dispatch,attempts:after(reported.campaign).attempts});
  assert.deepEqual([1,2,3].map(d=>m.conquestRaidThreatV1("v114-dispatch",d)),[1,2,3],"the raid threat is the dispatch template's");
  assert.equal(m.conquestRaidThreatV1("hunt",1),1);
});

// --- 2026-12-06: detachment commanded remotely, theatre missions in real time -----------------

/** Campaign whose first open non-capital point is turned into `modeId` (the stored mode is the catalogue's own id). */
const campaignWithMode=(modeId)=>{
  const campaign=m.createConquestCampaignV1(RIVAL,ENTROPY_A,NOW);
  const point=nonCapitalPoints(campaign).find(p=>m.conquestPointLaunchIssueV1(campaign,p.id)===null);
  return {point,campaign:{...campaign,regions:campaign.regions.map(r=>({...r,points:r.points.map(p=>p.id===point.id?{...p,modeId}:p)}))}};
};
/** Walks the M037 inspector over both beacons to the east exit with the real canyon path helpers. */
const walkCanyonToEastExit=(patrol)=>{
  let p=m.changeCanyonLevelM037(patrol);                 // west ramp: up to the high path
  while(p.x<34)p=m.walkCanyonM037(p,1);
  p=m.checkCanyonSignM037(p);                            // beacon 1 (high path)
  while(p.x>18)p=m.walkCanyonM037(p,-1);
  p=m.changeCanyonLevelM037(p);                          // back down
  while(p.x<70)p=m.walkCanyonM037(p,1);
  p=m.checkCanyonSignM037(p);                            // beacon 2 (canyon floor)
  while(p.x<96)p=m.walkCanyonM037(p,1);
  return p;
};
/** A theatre the cycle version itself reads as a victory, built with each mission's real engine. */
const victoriousTheatre=(kind,seed)=>{
  let t=m.createConquestTheatreV1(kind,seed);
  if(kind==="evacuation-v100"){
    const queued=m.queueConquestEvacuationV1(t);
    return m.advanceConquestTheatreV1({...t,simulation:queued.state}).theatre;
  }
  if(kind==="convoy-v105"||kind==="canyon-m037"){
    const destination=kind==="convoy-v105"?"CON-T04":"CON-T09";
    const path=m.warConvoyPathV105(t.simulation,"CON-T02",destination);
    const carriers=t.simulation.combatants.filter(x=>x.territoryId==="CON-T02"&&x.status==="fit"&&!x.garrison).slice(0,kind==="convoy-v105"?3:2).map(x=>x.id);
    t={...t,simulation:m.planWarConvoyV105(t.simulation,{territoryIds:path,combatantIds:carriers,cargo:{s:0,m:1,i:0}}).state};
    for(let i=0;i<t.maxCycles&&!(t.simulation.convoyRouteV105?.completedOrderIds.length===path.length-1);i++){
      const route=t.simulation.convoyRouteV105;
      if(route&&!route.pendingOrderId)t={...t,simulation:m.queueWarConvoyLegV105(t.simulation).state};
      t=m.advanceConquestTheatreV1(t).theatre;
    }
    if(kind==="canyon-m037"){
      const patrol=m.startCanyonPatrolM037(t.simulation);assert.ok(patrol,"the canyon patrol can start");
      const archived=m.archiveCanyonPatrolM037(t.simulation,walkCanyonToEastExit(patrol));assert.ok(archived.accepted,archived.message);
      t={...t,simulation:archived.state};
    }
    return t;
  }
  // Assault V106: the target's controller is set directly (the capture roll of the V106 cycle is not forced here).
  return {...t,simulation:{...t.simulation,territories:{...t.simulation.territories,[t.targetId]:{...t.simulation.territories[t.targetId],controller:"CON-F01"}}}};
};

test("a detachment commanded remotely records on the dispatch point exactly like a received report",()=>{
  // Arrange
  const {campaign,point}=campaignWithMode("v114-dispatch");
  const after=c=>c.regions.flatMap(r=>r.points).find(p=>p.id===point.id);
  const dispatchModes=m.CONQUEST_MODES_V1.filter(mode=>m.conquestDispatchOffersCommandV1(mode.id)).map(mode=>mode.id);
  // Act
  const outcomes=["victory","defeat","retreat"].map(outcome=>m.conquestOutcomeFromDispatchCommandV1({outcome,dishonour:2}));
  const commanded=outcomes.map(outcome=>m.applyConquestMissionResultV1(campaign,{pointId:point.id,outcome},NOW));
  const reported=["victory","defeat","retreat"].map(outcome=>m.applyConquestMissionResultV1(campaign,{pointId:point.id,outcome},NOW));
  // Assert
  assert.deepEqual(dispatchModes,["v114-dispatch"]);
  assert.equal(m.conquestDispatchOffersCommandV1("v114-rts"),false);assert.equal(m.conquestDispatchOffersCommandV1("nope"),false);
  assert.deepEqual(outcomes,["victory","defeat","retreat"],"squads left behind never change the outcome");
  assert.equal(m.conquestOutcomeFromDispatchCommandV1({outcome:"parade"}),"retreat");
  assert.equal(m.conquestOutcomeFromDispatchCommandV1(null),"retreat");
  commanded.forEach((update,index)=>{
    assert.deepEqual(update,reported[index]);
    assert.deepEqual(after(update.campaign).dispatch,after(reported[index].campaign).dispatch);
  });
  const ui=read("app/game/ClanWarConquestV1.tsx");
  assert.match(ui,/data-conquest-dispatch-command/);
  assert.match(ui,/Commander le détachement/);
});

test("each theatre mission played in real time updates point and region control exactly like its cycle version",()=>{
  for(const kind of m.CONQUEST_THEATRE_KINDS_V1){
    // Arrange
    const {campaign,point}=campaignWithMode(kind);
    const seed=m.conquestPointSeedV1(campaign.entropy,point);
    const won=victoriousTheatre(kind,seed);
    const lost={...m.createConquestTheatreV1(kind,seed),cycles:m.createConquestTheatreV1(kind,seed).maxCycles};
    const cycle={victory:m.conquestTheatreOutcomeV1(won),defeat:m.conquestTheatreOutcomeV1(lost),retreat:"retreat"};
    // Act / Assert
    assert.equal(cycle.victory,"victory",`${kind}: the cycle version reads a victory`);
    assert.equal(cycle.defeat,"defeat",`${kind}: an exhausted cycle version is a defeat`);
    for(const outcome of ["victory","defeat","retreat"]){
      const realtime=m.conquestOutcomeFromTheatreFieldV1({outcome,dishonour:outcome==="defeat"?1:0});
      const viaField=m.applyConquestMissionResultV1(campaign,{pointId:point.id,outcome:realtime},NOW);
      const viaCycles=m.applyConquestMissionResultV1(campaign,{pointId:point.id,outcome:cycle[outcome]},NOW);
      assert.equal(realtime,cycle[outcome],`${kind} ${outcome}`);
      assert.deepEqual(viaField,viaCycles,`${kind} ${outcome}: same campaign update`);
      const region=viaField.campaign.regions.find(r=>r.id===point.regionId);
      if(outcome==="victory")assert.ok(region.controlPercent>0,`${kind}: a won point raises region control`);
    }
  }
  assert.equal(m.conquestOutcomeFromTheatreFieldV1({outcome:"parade"}),"retreat");
  assert.equal(m.conquestOutcomeFromTheatreFieldV1(undefined),"retreat");
  const ui=read("app/game/ClanWarConquestV1.tsx");
  assert.match(ui,/clanWarFieldActionTheatreKindForModeV1/);
  assert.match(ui,/data-conquest-theatre-choice/);
});
