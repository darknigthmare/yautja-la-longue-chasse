import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78(),OWNER='2026-11-08T09:00:00.000Z';
const chrono=qa.load('app/game/systems/galacticChronologyV1.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const historic=qa.load('app/game/systems/historicalYoungBloodsV1.ts');
const heirs=qa.load('app/game/systems/knownYoungBloodCompanionsV1.ts');
const fate=qa.load('app/game/systems/historicalDepartureV1.ts');
const residence=qa.load('app/game/systems/companionResidence.ts');
const triad=qa.load('app/game/systems/planetInsertion.ts');
const saves=qa.load('app/game/save.ts');
const SHIP='classic-predator-spaceship';
const snapshot=seq=>{
  const base=routes.createSpaceRoutesV159(OWNER);
  if(seq===0)return base;
  const route=routes.SPACE_ROUTES_V159[0];
  const next={...base,tripSequence:seq,
    location:{kind:'system',systemId:route.systems[1]},currentSystemId:route.systems[1],
    arrivals:[{tripId:'voyage-v159-'+seq,routeId:route.id,fromSystemId:route.systems[0],
      toSystemId:route.systems[1],legs:route.legs}]};
  assert.equal(routes.inspectSpaceRoutesV159(next,OWNER).status,'valid');
  return next;
};
const campaign=(seq=0)=>({...saves.defaultSave(OWNER),spaceRoutesV159:snapshot(seq)});
const names=['avp-scar-pre2004','avp-celtic-pre2004','avp-chopper-pre2004'];

test('mainline chronology starts before film deaths and moves only on completed space receipts',()=>{
  assert.equal(chrono.galacticChronologyV1(saves.defaultSave(OWNER)).year,null);
  assert.equal(chrono.galacticChronologyV1(campaign(0)).year,1986);
  assert.equal(chrono.galacticChronologyV1(campaign(4)).year,1987);
  assert.equal(chrono.galacticChronologyV1(campaign(8)).year,1997);
  assert.equal(chrono.galacticChronologyV1(campaign(16)).year,2003);
  assert.equal(chrono.galacticChronologyV1(campaign(19)).year,2003);
  assert.equal(chrono.galacticChronologyV1(campaign(20)).year,2004);
  assert.equal(chrono.galacticChronologyV1(campaign(220)).year,2400);
  const pending={...snapshot(19),tripSequence:20,trip:{
    tripId:'voyage-v159-20',routeId:routes.SPACE_ROUTES_V159[0].id,
    fromSystemId:routes.SPACE_ROUTES_V159[0].systems[1],
    toSystemId:routes.SPACE_ROUTES_V159[0].systems[0],
    manifest:{shipId:SHIP},legsTotal:2,legsDone:0,incident:null},
    location:{kind:'route',routeId:routes.SPACE_ROUTES_V159[0].id,
      fromSystemId:routes.SPACE_ROUTES_V159[0].systems[1],
      toSystemId:routes.SPACE_ROUTES_V159[0].systems[0]}};
  // Merely initiating the twentieth voyage must not advance the year.
  assert.equal(chrono.galacticChronologyFromRoutesV1(pending,OWNER).year,2003);
  assert.equal(chrono.galacticChronologyV1(campaign(20)).completedVoyageSequence,20);
  assert.equal(chrono.historicalAvpPhaseV1(campaign(19)),'before-ritual');
  assert.equal(chrono.historicalAvpPhaseV1(campaign(20)),'canon-event-passed');
});

test('historical Scar, Celtic and Chopper can exist early but original memory successors require the canon event',()=>{
  for(let i=0;i<names.length;i++){
    const profile=historic.historicalYoungBloodV1(names[i]);
    assert.ok(profile);
    assert.equal(profile.fateYear,2004);
    assert.equal(profile.sourcePresetId,['scar','celtic','chopper'][i]);
    assert.equal(historic.historicalYoungBloodAppearanceV1(names[i]).presetId,profile.sourcePresetId);
    assert.equal(historic.historicalYoungBloodLoadoutV1(names[i]).weaponIds.length,2);
    assert.ok(!/2004/.test(historic.historicalYoungBloodGateV1(campaign(19),names[i])||''));
    assert.match(historic.historicalYoungBloodGateV1(campaign(20),names[i]),/Bouvetöya|Bouvetøya|2004/);
    const counterpart=heirs.KNOWN_YOUNG_BLOOD_COMPANIONS_V1.find(x=>x.sourceCharacter===profile.sourceCharacter&&
      x.sourceStatus.startsWith('original-memorial'));
    assert.ok(counterpart);
    assert.match(heirs.knownYoungBloodGateV1(campaign(19),counterpart.id),/encore vivant/);
    assert.doesNotMatch(heirs.knownYoungBloodGateV1(campaign(20),counterpart.id)||'',/encore vivant/);
    assert.notEqual(names[i],counterpart.id);
  }
});

test('the 2004 arrival removes historical hunters from active roster and frees the berth without deleting memories',()=>{
  const save=campaign(19);
  const profile=historic.historicalYoungBloodV1(names[0]);
  const state=residence.createCompanionResidence(OWNER);
  const recruit=residence.companionRecruitmentDefinition(names[0]);
  assert.equal(recruit.steps.length,3);
  const installed={version:state.version,ownerCreatedAt:OWNER,revision:2,clanCapacity:7,
    contacts:[{id:names[0],stage:'recruited',step:3,baselineAttempts:0,baselineCompletions:0,
      encounterRun:null,proof:{missionId:recruit.missionId,encounterRun:1,
        score:Math.max(recruit.minimumScore,80),scans:Math.max(recruit.minimumScans,3),
        completedAt:'2026-11-08T11:00:00.000Z'}}],
    members:[{id:names[0],assignment:{kind:'personal',shipId:SHIP},
      installation:{host:{kind:'personal',shipId:SHIP},module:'hunterAlcove',
        berth:0,completedRevision:1},refit:null,relation:'active',legacyClanPost:false,deployment:null}]};
  assert.equal(residence.inspectCompanionResidence(installed,OWNER).status,'valid');
  const roster={version:triad.EXPEDITION_ROSTER_VERSION,ownerCreatedAt:OWNER,settledRunIds:[],
    members:[{id:names[0],assignedShipId:SHIP,availability:'ready'},
      {id:'karhek',assignedShipId:SHIP,availability:'ready'}]};
  assert.equal(triad.inspectExpeditionRoster(roster,OWNER).status,'valid');
  const owned={...save,companionResidence:installed,expeditionRoster:roster};
  const untouched=JSON.stringify(owned);
  const early=fate.historicalDepartureOnArrivalV1(owned,snapshot(19));
  assert.equal(early.departedIds.length,0);
  const departure=fate.historicalDepartureOnArrivalV1(owned,snapshot(20));
  assert.equal(departure.accepted,true,departure.reason);
  assert.deepEqual(departure.departedIds,[names[0]]);
  assert.equal(JSON.stringify(owned),untouched,'the transition does not mutate old campaign bytes');
  const next={...owned,...departure.patch,spaceRoutesV159:snapshot(20)};
  assert.equal(residence.inspectCompanionResidence(next.companionResidence,OWNER).status,'valid');
  assert.equal(triad.inspectExpeditionRoster(next.expeditionRoster,OWNER).status,'valid');
  assert.equal(next.companionResidence.members[0].relation,'suspended');
  assert.equal(next.companionResidence.members[0].installation,null);
  assert.equal(next.companionResidence.contacts[0].stage,'recruited','film memory retained');
  assert.equal(next.expeditionRoster.members.some(x=>x.id===names[0]),false);
  assert.equal(next.expeditionRoster.members.some(x=>x.id==='karhek'),true);
  assert.equal(fate.historicalDepartureOnArrivalV1(next,snapshot(20)).departedIds.length,0,
    'a repeated route receipt cannot duplicate the transition');
  assert.equal(fate.historicalDeparturePendingV1(next),false);
  assert.equal(fate.historicalDeparturePendingV1({...owned,spaceRoutesV159:snapshot(20)}),true);
});

test('film departure refuses to erase a fighter mid-mission or consume paid refit resources',()=>{
  const state=residence.createCompanionResidence(OWNER);
  const recruit=residence.companionRecruitmentDefinition(names[0]);
  const contact={id:names[0],stage:'recruited',step:3,baselineAttempts:0,baselineCompletions:0,
    encounterRun:null,proof:{missionId:recruit.missionId,encounterRun:1,
      score:80,scans:3,completedAt:'2026-11-08T11:00:00.000Z'}};
  const pre=campaign(19);
  const active={...state,revision:3,contacts:[contact],members:[
    {id:names[0],assignment:{kind:'personal',shipId:SHIP},
      installation:{host:{kind:'personal',shipId:SHIP},module:'hunterAlcove',berth:0,completedRevision:2},
      relation:'active',refit:null,legacyClanPost:false,
      deployment:{missionId:'jungle-vey',encounterRun:1,shipId:SHIP}}]};
  assert.equal(residence.inspectCompanionResidence(active,OWNER).status,'valid');
  const blocked=fate.historicalDepartureOnArrivalV1({...pre,companionResidence:active},snapshot(20));
  assert.equal(blocked.accepted,false);
  const funded={...state,revision:3,contacts:[contact],members:[
    {id:names[0],assignment:null,installation:null,relation:'active',
      refit:{host:{kind:'personal',shipId:SHIP},stage:'funded',reservedMarks:25,berth:0},
      legacyClanPost:false,deployment:null}]};
  assert.equal(residence.inspectCompanionResidence(funded,OWNER).status,'valid');
  const pending=fate.historicalDepartureOnArrivalV1({...pre,companionResidence:funded},snapshot(20));
  assert.equal(pending.accepted,false,'prepaid housing cannot be silently erased');
});


test('an unfinished pre-2004 recruitment call is cancelled at the film departure, without blocking later calls',()=>{
  const early=campaign(19);
  const def=residence.companionRecruitmentDefinition(names[1]);
  const record=residence.createCompanionResidence(OWNER);
  const contact={id:names[1],stage:'accepted',step:0,baselineAttempts:1,baselineCompletions:1,
    encounterRun:1,proof:null};
  const state={...record,revision:1,contacts:[contact]};
  assert.equal(residence.inspectCompanionResidence(state,OWNER).status,'valid');
  const departure=fate.historicalDepartureOnArrivalV1({...early,companionResidence:state},snapshot(20));
  assert.equal(departure.accepted,true,departure.reason);
  const passed={...early,spaceRoutesV159:snapshot(20),...departure.patch};
  assert.equal(passed.companionResidence.contacts[0].stage,'discovered');
  assert.equal(passed.companionResidence.contacts[0].encounterRun,null);
  assert.equal(passed.companionResidence.contacts[0].step,0);
  assert.equal(passed.companionResidence.contacts.filter(c=>c.stage==='accepted').length,0,
    'a departed actor cannot freeze the entire recruitment network');
  assert.equal(residence.inspectCompanionResidence(passed.companionResidence,OWNER).status,'valid');
  assert.equal(fate.historicalDepartureOnArrivalV1(passed,snapshot(20)).departedIds.length,0);
});


test('film epochs 1987 and 1997 retire Jungle and City hunters while opening different memorial Yautja',()=>{
  assert.equal(chrono.HISTORICAL_FILM_FATES_V1.length,12);
  for(const [id,preset,year,before,after,successor] of [
    ['pred-jungle-pre1987','jungle-hunter',1987,3,4,'pred-jungle-memory'],
    ['pred2-city-pre1997','city-hunter',1997,7,8,'pred2-city-memory']
  ]){
    const historical=historic.historicalYoungBloodV1(id);
    assert.ok(historical);
    assert.equal(historical.fateYear,year);
    assert.equal(historical.sourcePresetId,preset);
    assert.equal(historic.historicalYoungBloodAppearanceV1(id).presetId,preset);
    assert.equal(chrono.galacticChronologyV1(campaign(after)).year,year);
    assert.ok(!/est parti/.test(historic.historicalYoungBloodGateV1(campaign(before),id)||''));
    assert.match(historic.historicalYoungBloodGateV1(campaign(after),id),/est parti/);
    const memorial=heirs.knownYoungBloodProfileV1(successor);
    assert.ok(memorial);
    assert.equal(memorial.sourceCharacter,historical.sourceCharacter);
    assert.equal(memorial.sourceStatus.startsWith('original-memorial'),true);
    assert.match(heirs.knownYoungBloodGateV1(campaign(before),successor),/encore vivant/);
    assert.doesNotMatch(heirs.knownYoungBloodGateV1(campaign(after),successor)||'',/encore vivant/);
    assert.notEqual(historical.id,memorial.id);
    assert.equal(chrono.historicalFilmFateV1(id).successorId,successor);
  }
});
