import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78();
const legacy=qa.load('app/game/systems/historicalLegacyConnectionsV1.ts');
const chronology=qa.load('app/game/systems/galacticChronologyV1.ts');
const residence=qa.load('app/game/systems/companionResidence.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const saves=qa.load('app/game/save.ts');
const OWNER='2026-11-08T09:00:00.000Z';
const make=seq=>{
  const original=saves.defaultSave(OWNER),state=routes.createSpaceRoutesV159(OWNER);
  if(seq===null)return original;
  if(seq===0)return {...original,spaceRoutesV159:state};
  const link=routes.SPACE_ROUTES_V159[0];
  const next={...state,tripSequence:seq,currentSystemId:link.systems[1],
    location:{kind:'system',systemId:link.systems[1]},
    arrivals:[{tripId:'voyage-v159-'+seq,routeId:link.id,
      fromSystemId:link.systems[0],toSystemId:link.systems[1],legs:link.legs}]};
  assert.equal(routes.inspectSpaceRoutesV159(next,OWNER).status,'valid');
  return {...original,spaceRoutesV159:next};
};
const lineage=[
  ['pred-jungle-memory','pred-jungle-pre1987',3,4,1987],
  ['pred2-city-memory','pred2-city-pre1997',7,8,1997],
  ['avp-scar-memory','avp-scar-pre2004',19,20,2004],
  ['avp-celtic-memory','avp-celtic-pre2004',19,20,2004],
  ['avp-chopper-memory','avp-chopper-pre2004',19,20,2004],
];
const addArchive=(save,sourceId,year,steps=2)=>{
  const def=residence.companionRecruitmentDefinition(sourceId);
  const original=residence.createCompanionResidence(OWNER);
  const record={id:sourceId,yearAtFirstChoice:year,choiceIds:Array.from({length:steps},()=> 'respect')};
  const archive={...original,revision:3,
    contacts:[{id:sourceId,stage:'recruited',step:def.steps.length,
      baselineAttempts:0,baselineCompletions:0,encounterRun:null,
      proof:{missionId:def.missionId,encounterRun:1,score:95,scans:5,
        completedAt:'2026-11-08T10:00:00.000Z'}}],
    members:[{id:sourceId,assignment:null,installation:null,refit:null,relation:'suspended',
      legacyClanPost:false,deployment:null}],
    historicalFarewellsV1:[record]};
  assert.equal(residence.inspectCompanionResidence(archive,OWNER).status,'valid');
  return {...save,companionResidence:archive};
};

test('five heirs remain distinct from historical actors and unavailable before their film',()=>{
  const scripts=legacy.HISTORICAL_LEGACY_DIALOGUES_V1;
  assert.equal(scripts.length,12);
  assert.equal(new Set(scripts.map(item=>item.id)).size,12);
  for(const [heir,source,before,after,year] of lineage){
    assert.equal(chronology.galacticChronologyV1(make(after)).year,year);
    const early=legacy.historicalLegacyConnectionV1(make(before),heir);
    assert.ok(early);
    assert.equal(early.state,'not-yet');
    assert.equal(early.sourceId,source);
    assert.equal(early.historyKnownToPlayer,false);
    const later=legacy.historicalLegacyConnectionV1(make(after),heir);
    assert.ok(later);
    assert.equal(later.state,'unrecorded');
    assert.equal(later.sourceId,source);
    assert.equal(later.historyKnownToPlayer,true);
    assert.equal(later.playerMetSource,false);
    assert.equal(later.farewellChoicesRecorded,0);
    assert.equal(later.originalLoyaltyChapters,0);
    assert.equal(later.heirLoyaltyChapters,0);
    assert.equal(later.heirLoyaltyStatus,'not-started');
    assert.equal(later.inheritsItems,false);
    assert.equal(later.inheritsXp,false);
    assert.equal(later.autoRecruited,false);
    assert.ok(later.nextHeirHunt?.startsWith('LOYPLAY-'));
    assert.notEqual(heir,source);
  }
  assert.equal(legacy.historicalLegacyConnectionV1(make(20),'avp-dark-guest'),null,
    'Dark is alive in a guest story, not the deceased heir of himself');
  assert.equal(legacy.historicalLegacyConnectionV1(make(52),'phg-exalted-guest'),null);
  assert.equal(legacy.historicalLegacyConnectionV1(make(null),'pred-jungle-memory'),null);
});

test('recorded historical last words are contextual testimony, never duplicated player rewards',()=>{
  const base=make(4);
  const source='pred-jungle-pre1987',heir='pred-jungle-memory';
  const twice=addArchive(base,source,1986,2);
  const before=JSON.stringify(twice);
  const recorded=legacy.historicalLegacyConnectionV1(twice,heir);
  assert.equal(recorded.state,'farewell-partial');
  assert.equal(recorded.farewellChoicesRecorded,2);
  assert.equal(recorded.farewellChoicesTotal,3);
  assert.equal(recorded.originalLoyaltyChapters,0);
  assert.equal(recorded.heirLoyaltyChapters,0);
  assert.equal(recorded.heirLoyaltyStatus,'not-started');
  assert.equal(recorded.playerMetSource,true);
  assert.equal(recorded.autoRecruited,false);
  assert.match(recorded.intro,/incomplets/);
  assert.equal(JSON.stringify(twice),before,'legacy projection is strictly read-only');
  const entire=addArchive(base,source,1986,3);
  const complete=legacy.historicalLegacyConnectionV1(entire,heir);
  assert.equal(complete.state,'farewell-complete');
  assert.equal(complete.farewellChoicesRecorded,3);
  assert.notEqual(complete.intro,recorded.intro);
  assert.equal(complete.inheritsItems,false);
  assert.equal(complete.inheritsXp,false);
  assert.equal(complete.autoRecruited,false);
  assert.equal(entire.companionResidence.contacts.some(x=>x.id===heir),false,
    'a source farewell does not recruit the heir automatically');
  const forged={...entire,companionResidence:{...entire.companionResidence,
    historicalFarewellsV1:[{id:source,yearAtFirstChoice:1987,choiceIds:['respect']}]}};
  assert.equal(legacy.historicalLegacyConnectionV1(forged,heir),null,
    'invalid archives must never be treated as trustworthy testimony');
});

test('a contact once accepted then archived counts as a real past encounter, not a free new recruit',()=>{
  const base=make(4),src='pred-jungle-pre1987',heir='pred-jungle-memory';
  const residenceBase=residence.createCompanionResidence(OWNER);
  const oldContact={id:src,stage:'discovered',step:0,
    baselineAttempts:2,baselineCompletions:1,encounterRun:null,proof:null};
  const known={...base,companionResidence:{...residenceBase,revision:1,contacts:[oldContact]}};
  assert.equal(residence.inspectCompanionResidence(known.companionResidence,OWNER).status,'valid');
  const account=legacy.historicalLegacyConnectionV1(known,heir);
  assert.equal(account.state,'known-source');
  assert.equal(account.playerMetSource,true);
  assert.equal(account.farewellChoicesRecorded,0);
  assert.equal(account.autoRecruited,false);
  const onlyRumour={...known,companionResidence:{...known.companionResidence,contacts:[
    {...oldContact,baselineAttempts:0,baselineCompletions:0}]}};
  assert.equal(legacy.historicalLegacyConnectionV1(onlyRumour,heir).state,'unrecorded');
  assert.equal(legacy.historicalLegacyConnectionV1(onlyRumour,heir).playerMetSource,false);
});

test('pre-space and invalid saved residence never disclose fabricated memories',()=>{
  const base=make(null);
  assert.deepEqual(legacy.historicalLegacyConnectionsV1(base),[]);
  assert.equal(legacy.historicalLegacyConnectionV1({...make(20),
    companionResidence:{version:9000,ownerCreatedAt:OWNER,revision:0,contacts:[],members:[]}},
    'avp-scar-memory'),null);
  const observed=legacy.historicalLegacyConnectionsV1(make(20));
  assert.equal(observed.length,12);
  assert.equal(new Set(observed.map(x=>x.successorId)).size,12);
});

test('the real companion panel shows inherited testimony without inventing XP or 1:1 art',()=>{
  const text=readFileSync(new URL('../app/game/CompanionResidencePanel.tsx',import.meta.url),'utf8');
  assert.match(text,/data-historical-legacy=/);
  assert.match(text,/historicalLegacyConnectionV1/);
  assert.match(text,/legacy\.farewellChoicesRecorded/);
  assert.match(text,/Les armes, le biomask et l[’']expérience du chasseur historique ne sont pas hérités automatiquement/);
  assert.match(text,/nextHeirHunt/);
  assert.match(text,/data-heir-loyalty-progress/);
  const dev=readFileSync(new URL('../app/dev/lore-inventory.tsx',import.meta.url),'utf8');
  assert.match(dev,/data-dev-historical-legacy-v19/);
  assert.match(dev,/data-dev-heir-memory-blueprint/);
  assert.match(dev,/KNOWN_YOUNG_BLOOD_COMPANIONS_V1\.length\*6/);
});
