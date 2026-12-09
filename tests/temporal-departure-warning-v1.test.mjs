import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78();
const temporal=qa.load('app/game/systems/temporalDepartureWarningV1.ts');
const farewells=qa.load('app/game/systems/historicalFarewellsV1.ts');
const deadlines=qa.load('app/game/systems/historicalCompanionDeadlinesV13.ts');
// All interfaces read the same V13 owner ledger; no second timeline projection.
const countdown={
  temporalCompanionCountdownV1:save=>deadlines.historicalCompanionDeadlinesV13(save).entries
    .filter(item=>item.state!=='archived'&&item.state!=='suspended'),
  urgentTemporalCompanionsV1:save=>deadlines.historicalCompanionDeadlinesV13(save).entries
    .filter(item=>item.priority!=='later'&&item.state!=='archived'&&item.state!=='suspended'),
};
const filmFates=qa.load('app/game/systems/historicalDepartureV1.ts');
const loyalty=qa.load('app/game/systems/companionLoyaltyContractsV1.ts');
const chrono=qa.load('app/game/systems/galacticChronologyV1.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const residence=qa.load('app/game/systems/companionResidence.ts');
const triad=qa.load('app/game/systems/planetInsertion.ts');
const saves=qa.load('app/game/save.ts');
const OWNER='2026-11-08T09:00:00.000Z',SHIP='classic-predator-spaceship';
const clone=x=>JSON.parse(JSON.stringify(x));
const state=seq=>{
  const blank=routes.createSpaceRoutesV159(OWNER),r=routes.SPACE_ROUTES_V159[0];
  if(seq===0)return blank;
  const next={...blank,tripSequence:seq,currentSystemId:r.systems[1],
    location:{kind:'system',systemId:r.systems[1]},
    arrivals:[{tripId:'voyage-v159-'+seq,routeId:r.id,fromSystemId:r.systems[0],
      toSystemId:r.systems[1],legs:r.legs}]};
  assert.equal(routes.inspectSpaceRoutesV159(next,OWNER).status,'valid');
  return next;
};
const campaign=seq=>({...saves.defaultSave(OWNER),spaceRoutesV159:state(seq)});
function withHistoricalCompanion(save,id,mode='installed'){
 const rec=residence.createCompanionResidence(OWNER);
 const d=residence.companionRecruitmentDefinition(id);
 const contact={id,stage:mode==='accepted'?'accepted':'recruited',
   step:mode==='accepted'?0:d.steps.length,baselineAttempts:0,baselineCompletions:0,
   encounterRun:null,proof:mode==='accepted'?null:{
     missionId:d.missionId,encounterRun:1,completedAt:OWNER,
     score:Math.max(80,d.minimumScore),scans:Math.max(4,d.minimumScans)}};
 let members=[];
 if(mode!=='accepted'){
   const installed=mode==='installed'||mode==='deployed';
   members=[{id,assignment:installed?{kind:'personal',shipId:SHIP}:null,
     installation:installed?{host:{kind:'personal',shipId:SHIP},module:'hunterAlcove',
       berth:0,completedRevision:1}:null,
     refit:mode==='funded'?{host:{kind:'personal',shipId:SHIP},stage:'funded',
       reservedMarks:25,berth:0}:null,
     relation:'active',legacyClanPost:false,
     deployment:mode==='deployed'?{missionId:d.missionId,encounterRun:2,shipId:SHIP}:null}];
 }
 const c={...rec,revision:3,contacts:[contact],members};
 assert.equal(residence.inspectCompanionResidence(c,OWNER).status,'valid','real structural resident');
 const roster=mode==='installed'||mode==='deployed'
  ?{version:triad.EXPEDITION_ROSTER_VERSION,ownerCreatedAt:OWNER,settledRunIds:[],
      members:[{id,assignedShipId:SHIP,availability:'ready'}]}:undefined;
 if(roster) assert.equal(triad.inspectExpeditionRoster(roster,OWNER).status,'valid');
 return {...save,companionResidence:c,...(roster?{expeditionRoster:roster}:{})};
}

test('one final 1987, 1997 or 2004 route threatens only historical companions who really joined',()=>{
 for(const [seq,target,id,hero] of [
  [3,1987,'pred-jungle-pre1987','Jungle Hunter'],
  [7,1997,'pred2-city-pre1997','City Hunter'],
  [19,2004,'avp-scar-pre2004','Scar']
 ]){
   const empty=campaign(seq);
   assert.equal(temporal.temporalDepartureWarningV1(empty,target),null,
     'a historical stranger in the codex is not already a lost ally');
   const saved=withHistoricalCompanion(empty,id);
   const report=temporal.temporalDepartureWarningV1(saved,target);
   assert.ok(report);
   assert.deepEqual(report.companions.map(person=>person.name),[hero]);
   assert.equal(report.afterYear,target);
   assert.equal(report.contacts.length,0);
   assert.equal(report.companions[0].expeditionLost,true);
   assert.equal(report.companions[0].cabinLost,true);
   assert.equal(report.companions[0].loyaltyArchived,false);
   assert.equal(temporal.galacticYearAfterArrivalsV1(seq+1),target);
 }
});

test('uncompleted historical recruitment gets its own warning; other contacts remain safe',()=>{
 const saved=withHistoricalCompanion(campaign(7),'pred2-city-pre1997','accepted');
 const warning=temporal.temporalDepartureWarningV1(saved,1997);
 assert.ok(warning);
 assert.equal(warning.companions.length,0);
 assert.deepEqual(warning.contacts.map(c=>c.id),['pred2-city-pre1997']);
 assert.equal(warning.contacts[0].stage,'accepted-contact');
});

test('a confirmed route consent is only reusable for the same owner, voyage, era and people',()=>{
 const before=withHistoricalCompanion(campaign(19),'avp-celtic-pre2004');
 const warn=temporal.temporalDepartureWarningV1(before,2004);
 assert.ok(warn);
 const authorized=temporal.temporalConsentForTripV1(warn,'voyage-v159-20');
 assert.equal(temporal.temporalConsentMatchesV1(authorized,warn,'voyage-v159-20'),true);
 assert.equal(temporal.temporalConsentMatchesV1(authorized,warn,'voyage-v159-21'),false);
 assert.equal(temporal.temporalConsentMatchesV1({...authorized,ownerCreatedAt:'another'},warn,'voyage-v159-20'),false);
 assert.equal(temporal.temporalConsentMatchesV1({...authorized,afterYear:1997},warn,'voyage-v159-20'),false);
 assert.equal(temporal.temporalConsentMatchesV1({...authorized,affectedIds:['avp-scar-pre2004']},warn,'voyage-v159-20'),false);
 assert.equal(temporal.temporalConsentMatchesV1(undefined,warn,'voyage-v159-20'),false);
});

test('real route stores an inspectable consent in its manifest, old trip without it stays compatible',()=>{
 const save=withHistoricalCompanion(campaign(3),'pred-jungle-pre1987');
 const route=routes.spaceRoutesFromV159(save.spaceRoutesV159.currentSystemId)[0];
 const ship={owned:true,shipId:SHIP,source:'recu-chantier-v89',reason:null,docked:false};
 const start=routes.actSpaceRoutesV159(save.spaceRoutesV159,
   {kind:'engage',routeId:route.id},{ownerCreatedAt:OWNER,ship});
 assert.equal(start.accepted,true,start.message);
 assert.equal(start.state.tripSequence,4);
 assert.equal(routes.inspectSpaceRoutesV159(start.state,OWNER).status,'valid');
 const warning=temporal.temporalDepartureWarningV1(save,
   temporal.galacticYearAfterArrivalsV1(start.state.tripSequence));
 assert.ok(warning);
 const saved=clone(start.state),trip=saved.trip;
 const token=temporal.temporalConsentForTripV1(warning,trip.tripId);
 trip.manifest.temporalConsentV1=token;
 assert.equal(routes.inspectSpaceRoutesV159(saved,OWNER).status,'valid',
   'the same trip can carry a durable warning acknowledged at departure');
 const normalized=routes.inspectSpaceRoutesV159(saved,OWNER).state;
 assert.deepEqual(normalized.trip.manifest.temporalConsentV1,token);
 assert.equal(temporal.temporalConsentMatchesV1(normalized.trip.manifest.temporalConsentV1,
   warning,trip.tripId),true);
 const forged=clone(saved);
 forged.trip.manifest.temporalConsentV1.ownerCreatedAt='other save';
 assert.equal(routes.inspectSpaceRoutesV159(forged,OWNER).status,'invalid-save');
 const future=clone(saved);
 future.trip.manifest.temporalConsentV1.afterYear=3000;
 assert.equal(routes.inspectSpaceRoutesV159(future,OWNER).status,'invalid-save');
});

test('mission in the same era and reading the warning do not cause a time jump',()=>{
 const save=withHistoricalCompanion(campaign(3),'pred-jungle-pre1987');
 const sameEra=chrono.galacticChronologyV1(save).year;
 assert.equal(temporal.temporalDepartureWarningV1(save,sameEra),null,
   'a normal rank or mission does not retire anyone simply because its label says Elite');
 const clock=temporal.temporalWarningFingerprintV1(save);
 const playtime={...save,profile:{...save.profile,playTimeSeconds:(save.profile.playTimeSeconds??0)+52}};
 assert.equal(temporal.temporalWarningFingerprintV1(playtime),clock,
   'the confirmation does not go stale while the player reads it');
 const changedRank={...save,profile:{...save.profile,rankId:'elder',honor:12000}};
 assert.notEqual(temporal.temporalWarningFingerprintV1(changedRank),clock,
   'a changed rank or mission requires a fresh confirmation');
 const due=withHistoricalCompanion(campaign(4),'pred-jungle-pre1987');
 assert.ok(temporal.temporalDepartureWarningV1(due,1987),
   'an old save with an overdue crew needs warning before a later arrival');
});

test('paid quarters and companions deployed on a mission block the time jump before travel',()=>{
 const funded=withHistoricalCompanion(campaign(7),'pred2-city-pre1997','funded');
 const offer=temporal.temporalDepartureWarningV1(funded,1997);
 assert.ok(offer);
 assert.match(temporal.temporalDeparturePreflightBlockV1(funded,offer),/payé|travaux/);
 const deployed=withHistoricalCompanion(campaign(19),'avp-scar-pre2004','deployed');
 const second=temporal.temporalDepartureWarningV1(deployed,2004);
 assert.ok(second);
 assert.match(temporal.temporalDeparturePreflightBlockV1(deployed,second),/engagé|mission/);
 const ready=withHistoricalCompanion(campaign(3),'pred-jungle-pre1987');
 assert.equal(temporal.temporalDeparturePreflightBlockV1(
   ready,temporal.temporalDepartureWarningV1(ready,1987)),null);
});

test('departure alert names unfinished farewell interviews, but preserves completed memories',()=>{
  const base=withHistoricalCompanion(campaign(19),'avp-celtic-pre2004');
  const first=temporal.temporalDepartureWarningV1(base,2004);
  assert.ok(first);
  assert.equal(first.companions[0].farewellTotal,3);
  assert.equal(first.companions[0].farewellCompleted,0);
  const withRecord={...base,companionResidence:{...base.companionResidence,
    historicalFarewellsV1:[{id:'avp-celtic-pre2004',yearAtFirstChoice:2003,
      choiceIds:['respect','respect']}]}};
  assert.equal(residence.inspectCompanionResidence(withRecord.companionResidence,OWNER).status,'valid');
  const second=temporal.temporalDepartureWarningV1(withRecord,2004);
  assert.equal(second.companions[0].farewellCompleted,2);
  assert.equal(second.companions[0].farewellTotal,3);
  assert.equal(second.companions[0].id,first.companions[0].id);
  const tripId='voyage-v159-20';
  assert.deepEqual(temporal.temporalConsentForTripV1(second,tripId),
    temporal.temporalConsentForTripV1(first,tripId),
    'memoir dialogue progress changes no film actor identity or film permission');
  const gameDialog=readFileSync(new URL('../app/game/TemporalDepartureDialogV1.tsx',import.meta.url),'utf8');
  assert.match(gameDialog,/data-temporal-farewell-progress/);
  const chronoPanel=readFileSync(new URL('../app/game/GalacticChronologyPanelV1.tsx',import.meta.url),'utf8');
  assert.match(chronoPanel,/farewellCompleted/);
  const residentPanel=readFileSync(new URL('../app/game/CompanionResidencePanel.tsx',import.meta.url),'utf8');
  assert.match(residentPanel,/data-historical-farewell-choice/);
  assert.match(residentPanel,/historicalFarewellWindowV1/);
});

test('visible game dialog provides reversible confirmation and names affected companions',()=>{
 const code=readFileSync(new URL('../app/game/TemporalDepartureDialogV1.tsx',import.meta.url),'utf8');
 const game=readFileSync(new URL('../app/game/GameClient.tsx',import.meta.url),'utf8');
 assert.match(code,/role="alertdialog"/);
 assert.match(code,/data-temporal-lost-id/);
 assert.match(code,/data-temporal-expiring-id/);
 assert.match(code,/Annuler · garder mes compagnons/);
 assert.match(code,/Confirmer le départ du vaisseau/);
 assert.match(game,/temporalWarningFingerprintV1\(saveRef\.current\)/);
 assert.match(game,/const nextTime=confirmedMainlineYearV1\(next\),previousTime=confirmedMainlineYearV1\(current\)/);
 assert.match(game,/newTrip\.manifest\.temporalConsentV1=/);
 assert.match(game,/pendingTemporalRouteRefV1\.current/);
});


test('the clan dashboard counts only real historic allies and shows how many safe routes remain',()=>{
  assert.deepEqual(countdown.temporalCompanionCountdownV1(campaign(3)),[]);
  assert.deepEqual(countdown.temporalCompanionCountdownV1(saves.defaultSave(OWNER)),[]);
  const future=withHistoricalCompanion(campaign(2),'pred-jungle-pre1987');
  const two=countdown.temporalCompanionCountdownV1(future);
  assert.equal(two.length,1);
  assert.equal(two[0].arrivalsRemaining,2);
  assert.equal(two[0].priority,'nearby');
  assert.equal(two[0].state,'active');
  assert.equal(two[0].paidBerth,true);
  assert.equal(two[0].fateYear,1987);
  assert.equal(two[0].loyaltyCompleted,0);
  assert.equal(two[0].loyaltyTotal,6);
  assert.match(two[0].nextAction,/Chasse personnelle suivante/);
  assert.equal(two[0].successorId,'pred-jungle-memory');
  const last=withHistoricalCompanion(campaign(3),'pred-jungle-pre1987');
  assert.equal(countdown.urgentTemporalCompanionsV1(last)[0].arrivalsRemaining,1);
  assert.equal(countdown.urgentTemporalCompanionsV1(last)[0].priority,'imminent');
  const beyond=withHistoricalCompanion(campaign(4),'pred-jungle-pre1987');
  assert.equal(countdown.urgentTemporalCompanionsV1(beyond)[0].priority,'past-due',
    'older imports keep a visible reconciliation notice rather than a silent loss');
});

test('a started contact and a completed field receipt produce different pre-departure advice',()=>{
  const contact=withHistoricalCompanion(campaign(19),'avp-celtic-pre2004','accepted');
  const list=countdown.temporalCompanionCountdownV1(contact);
  assert.equal(list.length,1);
  assert.equal(list[0].state,'contact');
  assert.match(list[0].nextAction,/reconnaissance/);
  const save=withHistoricalCompanion(campaign(19),'avp-celtic-pre2004');
  const arc=loyalty.companionLoyaltyContractV1('avp-celtic-pre2004');
  assert.equal(arc.chapters.length,6);
  const first=arc.chapters[0];
  const draft={id:'avp-celtic-pre2004',chapterIndex:0,status:'awaiting-debrief',
    receipts:[{questId:first.questId,missionId:first.missionId,encounterRun:1,
      score:first.requiredScore,scans:first.requiredScans,completedAt:OWNER}],
    lastChoiceId:null};
  const withProof={...save,companionResidence:{...save.companionResidence,loyalty:[draft]}};
  assert.equal(residence.inspectCompanionResidence(withProof.companionResidence,OWNER).status,'valid');
  const read=countdown.temporalCompanionCountdownV1(withProof);
  assert.equal(read[0].loyaltyPendingDebrief,true);
  assert.equal(read[0].loyaltyCompleted,0);
  assert.match(read[0].nextAction,/Revenir aux archives/);
  const next=clone(withProof);
  next.companionResidence.loyalty=[{...draft,status:'active',chapterIndex:1,lastChoiceId:'respect'}];
  const progressed=countdown.temporalCompanionCountdownV1(next);
  assert.equal(progressed[0].loyaltyCompleted,1);
  assert.match(progressed[0].nextAction,/Chasse personnelle suivante/);
});

test('dashboard previews are read-only and the timeline panel renders real loyalty deadlines',()=>{
  const save=withHistoricalCompanion(campaign(7),'pred2-city-pre1997');
  const before=JSON.stringify(save);
  const entries=countdown.temporalCompanionCountdownV1(save);
  assert.equal(JSON.stringify(save),before);
  assert.equal(entries[0].id,'pred2-city-pre1997');
  assert.equal(entries[0].arrivalRemaining,undefined);
  const panel=readFileSync(new URL('../app/game/GalacticChronologyPanelV1.tsx',import.meta.url),'utf8');
  assert.match(panel,/data-personal-quest-deadlines-v1/);
  assert.match(panel,/data-personal-quest-deadline/);
  assert.match(panel,/loyaltyCompleted/);
  assert.match(panel,/arrivalsRemaining/);
  assert.match(panel,/nextAction/);
});


test('historical recruits missing in battle or recovering from injuries are protected at both ends',()=>{
  for(const availability of ['missing','recovering']){
    const start=withHistoricalCompanion(campaign(3),'pred-jungle-pre1987');
    const save=clone(start);
    save.expeditionRoster.members[0].availability=availability;
    assert.equal(triad.inspectExpeditionRoster(save.expeditionRoster,OWNER).status,'valid');
    const warning=temporal.temporalDepartureWarningV1(save,1987);
    assert.ok(warning);
    const blocked=temporal.temporalDeparturePreflightBlockV1(save,warning);
    assert.ok(blocked,'do not remove a person mid-rescue or during treatment');
    assert.match(blocked,availability==='missing'?/disparu/:/récupération/);
    const departure=filmFates.historicalDepartureOnArrivalV1(save,state(4));
    assert.equal(departure.accepted,false);
    assert.deepEqual(departure.patch,{});
    assert.equal(save.expeditionRoster.members.length,1,'no historical companion lost on a rejected arrival');
  }
});

test('controller and keyboard isolate the irreversible warning from background buttons',()=>{
  const dialog=readFileSync(new URL('../app/game/TemporalDepartureDialogV1.tsx',import.meta.url),'utf8');
  const controller=readFileSync(new URL('../app/game/useMenuGamepad.ts',import.meta.url),'utf8');
  const game=readFileSync(new URL('../app/game/GameClient.tsx',import.meta.url),'utf8');
  assert.match(dialog,/event\.key==="Tab"/,'keyboard focus cannot escape the confirmation');
  assert.match(dialog,/const confirm=useRef/,'confirmation is a separate focusable action');
  assert.match(dialog,/previous\.focus/,'focus is restored when leaving the warning');
  assert.match(controller,/\[role="alertdialog"\]\[aria-modal="true"\]/,
    'gamepad A and B must be restricted to the alertdialog scope');
  assert.match(game,/const temporalDecisionOpen = Boolean\(/);
  assert.match(game,/suspended=\{settingsOpen \|\| temporalDecisionOpen \|\| trophyWorkshop/);
  assert.match(game,/inert=\{settingsOpen \|\| temporalDecisionOpen\}/);
  assert.match(game,/cancelTemporalDepartureV1\(\)/);
  assert.match(game,/data-rank-temporal-preview-v1/,
    'rank ceremonies display their personal quest countdown even when current promotions do not jump time');
});


test('future-version and unreadable companion registers block a film threshold before route engagement',()=>{
  const early=campaign(3);
  const future={...early,companionResidence:{version:999,ownerCreatedAt:OWNER}};
  assert.match(temporal.temporalHistoricalSaveIntegrityV1(future,1987),/version plus récente/);
  assert.equal(temporal.temporalHistoricalSaveIntegrityV1(future,1986),null,
    'an unrelated non-film journey can still be inspected without rewriting newer data');
  const malformed={...early,companionResidence:{version:1,wrong:'unreadable'}};
  assert.match(temporal.temporalHistoricalSaveIntegrityV1(malformed,1987),/pas lisibles/);
  const badRoster={...early,expeditionRoster:{version:2,ownerCreatedAt:OWNER,members:[{id:'invalid-id'}]}};
  assert.match(temporal.temporalHistoricalSaveIntegrityV1(badRoster,1987),/pas lisibles/);
  const current=withHistoricalCompanion(early,'pred-jungle-pre1987');
  assert.equal(temporal.temporalHistoricalSaveIntegrityV1(current,1987),null);
  const game=readFileSync(new URL('../app/game/GameClient.tsx',import.meta.url),'utf8');
  assert.match(game,/temporalHistoricalSaveIntegrityV1\(current,futureYear\)/,
    'a corrupt save cannot be sent on a voyage ending in film death');
  assert.match(game,/temporalHistoricalSaveIntegrityV1\(stagedBefore,nextTime\)/,
    'a rank-related year jump cannot bypass a corrupt register either');
});


test('all five historical film characters have three farewell choices and zero implied ownership',()=>{
 const scripts=farewells.HISTORICAL_FAREWELL_SCRIPTS_V1;
 assert.equal(scripts.length,12);
 assert.equal(new Set(scripts.map(item=>item.id)).size,12);
 const added=qa.load('app/game/systems/additionalCanonicalHeroesV20.ts');
 const dates={ 'pred-jungle-pre1987':1987,'pred2-city-pre1997':1997,
   'avp-scar-pre2004':2004,'avp-celtic-pre2004':2004,'avp-chopper-pre2004':2004,
   ...Object.fromEntries(added.ADDITIONAL_HISTORICAL_FILM_FATES_V20.map(x=>[x.id,x.fateYear])) };
 for(const script of scripts) {
   assert.equal(script.fateYear,dates[script.id]);
   assert.equal(script.steps.length,3);
   assert.equal(script.noPhysicalReward,true);
   assert.equal(script.status,'dialogue-in-existing-archives-not-new-cinematic');
   assert.ok(script.steps.every(step=>step.choices.length===2));
   assert.ok(script.steps.every(step=>step.choices.filter(c=>c.accepted).length===1));
   assert.equal(new Set(script.steps.map(step=>step.id)).size,3);
   assert.equal(farewells.isHistoricalFarewellIdV1(script.id),true);
   assert.equal(farewells.historicalFarewellInspectionV1({
     id:script.id,yearAtFirstChoice:script.fateYear-1,choiceIds:['respect']}),true);
   assert.equal(farewells.historicalFarewellInspectionV1({
     id:script.id,yearAtFirstChoice:script.fateYear,choiceIds:['respect']}),false);
   assert.equal(farewells.historicalFarewellInspectionV1({
     id:script.id,yearAtFirstChoice:script.fateYear-1,choiceIds:['force']}),false);
   assert.equal(farewells.historicalFarewellInspectionV1({
     id:script.id,yearAtFirstChoice:script.fateYear-1,choiceIds:['respect','respect','respect','respect']}),false);
 }
});
