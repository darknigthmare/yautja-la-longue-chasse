import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78();
const temporal=qa.load('app/game/systems/temporalDepartureWarningV1.ts');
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
