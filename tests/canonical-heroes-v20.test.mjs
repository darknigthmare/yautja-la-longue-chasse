import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { PRE_V3_COMPANION_PILOT_IDS, EXPECTED_NATIVE_APPRENTICE_IDS_V3 } from './fixtures/apprentice-native-v3/identities.mjs';

const qa=homeworldSceneSsrV78(),OWNER='2026-11-08T09:00:00.000Z';
const catalogue=qa.load('app/game/systems/additionalCanonicalHeroesV20.ts');
const historical=qa.load('app/game/systems/historicalYoungBloodsV1.ts');
const heirs=qa.load('app/game/systems/knownYoungBloodCompanionsV1.ts');
const fate=qa.load('app/game/systems/galacticChronologyV1.ts');
const residences=qa.load('app/game/systems/companionResidence.ts');
const triad=qa.load('app/game/systems/planetInsertion.ts');
const loyalties=qa.load('app/game/systems/companionLoyaltyContractsV1.ts');
const farewells=qa.load('app/game/systems/historicalFarewellsV1.ts');
const legacy=qa.load('app/game/systems/historicalLegacyConnectionsV1.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const saves=qa.load('app/game/save.ts');

const linked=[
 ['avpr-wolf-pre2004','avpr-wolf-memory','wolf','Wolf',2004],
 ['pred-crucified-pre2010','pred-crucified-memory','classic-captive','Crucified Predator',2010],
 ['pred-berserker-pre2010','pred-berserker-memory','berserker','Berserker',2010],
 ['pred-falconer-pre2010','pred-falconer-memory','falconer','Falconer',2010],
 ['pred-tracker-pre2010','pred-tracker-memory','tracker','Tracker',2010],
 ['pred-fugitive-pre2018','pred-fugitive-memory','fugitive','Fugitive Predator',2018],
 ['pred-upgrade-pre2018','pred-upgrade-memory','assassin','Upgrade Predator',2018],
];
function scenario(sequence){
 const base=saves.defaultSave(OWNER),route=routes.createSpaceRoutesV159(OWNER);
 if(sequence===0)return {...base,spaceRoutesV159:route};
 const edge=routes.SPACE_ROUTES_V159[0];
 const next={...route,tripSequence:sequence,currentSystemId:edge.systems[1],
   location:{kind:'system',systemId:edge.systems[1]},
   arrivals:[{tripId:'voyage-v159-'+sequence,routeId:edge.id,fromSystemId:edge.systems[0],
     toSystemId:edge.systems[1],legs:edge.legs}]};
 assert.equal(routes.inspectSpaceRoutesV159(next,OWNER).status,'valid');
 return {...base,spaceRoutesV159:next,profile:{...base.profile,
   rankId:'elite',acquiredRankIdV166:'elite',honor:8000}};
}
const sequenceFor=year=>year===2004?20:year===2010?36:year===2018?44:0;
const dangerous=new Set(['pred-berserker-pre2010','pred-falconer-pre2010',
 'pred-tracker-pre2010','pred-upgrade-pre2018']);

test('seven missing screen hunters and seven original unrelated memorial Yautja have distinct IDs and source presets',()=>{
 assert.equal(catalogue.ADDITIONAL_HISTORICAL_HEROES_V20.length,7);
 assert.equal(catalogue.ADDITIONAL_MEMORIAL_HEIRS_V20.length,7);
 assert.equal(historical.HISTORICAL_YOUNG_BLOODS_V1.length,12);
 assert.equal(heirs.KNOWN_YOUNG_BLOOD_COMPANIONS_V1.length,14);
 assert.equal(fate.HISTORICAL_FILM_FATES_V1.length,12);
 const expectedPilotIds=[...PRE_V3_COMPANION_PILOT_IDS,...EXPECTED_NATIVE_APPRENTICE_IDS_V3];
 assert.deepEqual([...residences.COMPANION_PILOT_IDS].sort(),expectedPilotIds.sort(),
   'native apprentices extend the exact existing pilot catalogue without replacing a source hero or memorial heir');
 const originalLoyalties=loyalties.COMPANION_LOYALTY_CONTRACTS_V1.filter(arc=>!EXPECTED_NATIVE_APPRENTICE_IDS_V3.includes(arc.id));
 assert.equal(originalLoyalties.length,33,'all thirty-three original stories remain');
 assert.equal(farewells.HISTORICAL_FAREWELL_SCRIPTS_V1.length,12);
 assert.equal(legacy.HISTORICAL_LEGACY_DIALOGUES_V1.length,12);
 assert.equal(new Set(residences.COMPANION_PILOT_IDS).size,expectedPilotIds.length);
 assert.equal(new Set(fate.HISTORICAL_FILM_FATES_V1.map(x=>x.id)).size,12);
 assert.equal(new Set(loyalties.COMPANION_LOYALTY_CONTRACTS_V1.map(x=>x.id)).size,33+EXPECTED_NATIVE_APPRENTICE_IDS_V3.length);
 assert.equal(originalLoyalties.reduce((n,x)=>n+x.chapters.length,0),198);
 for(const [actor,successor,preset,name,year] of linked){
   const person=historical.historicalYoungBloodV1(actor);
   const heir=heirs.knownYoungBloodProfileV1(successor);
   assert.ok(person,actor);assert.ok(heir,successor);
   assert.equal(person.sourcePresetId,preset);
   assert.equal(person.sourceCharacter,name);
   assert.equal(person.fateYear,year);
   assert.equal(heir.sourceCharacter,name);
   assert.equal(heir.sourceStatus.startsWith('original-memorial'),true);
   assert.equal(fate.historicalFilmFateV1(actor).successorId,successor);
   assert.notEqual(actor,successor);
   assert.equal(historical.historicalYoungBloodAppearanceV1(actor).presetId,preset);
   assert.equal(historical.historicalYoungBloodLoadoutV1(actor).weaponIds.length,2);
   assert.equal(residences.companionRecruitmentDefinition(actor).steps.length,3);
   assert.equal(residences.companionRecruitmentDefinition(successor).steps.length,3);
   assert.ok(triad.EXPEDITION_MEMBERS.some(x=>x.id===actor));
   assert.ok(triad.EXPEDITION_MEMBERS.some(x=>x.id===successor));
   assert.equal(triad.EXPEDITION_MEMBER_HEALTH[actor],person.health);
   assert.equal(triad.EXPEDITION_MEMBER_HEALTH[successor],heir.health);
   assert.deepEqual(triad.EXPEDITION_MEMBER_ATTACK[actor],person.attack);
   assert.deepEqual(triad.EXPEDITION_MEMBER_ATTACK[successor],heir.attack);
   const arc=loyalties.companionLoyaltyContractV1(successor);
   assert.equal(arc.chapters.length,6);
   assert.equal(arc.chapters.at(-1).choiceOptions[0].ending,'pledged');
   assert.equal(arc.chapters.at(-1).choiceOptions[1].ending,'independent');
   assert.equal(farewells.historicalFarewellScriptV1(actor).steps.length,3);
   assert.ok(legacy.historicalLegacyScriptV1(successor));
 }
});

test('2010 super-predator and 2018 Upgrade heroes require Bad Blood; honest and accused paths stay distinct',()=>{
 for(const id of dangerous){
   const hero=historical.historicalYoungBloodV1(id);
   const before=scenario(hero.fateYear===2018?43:35);
   assert.match(historical.historicalYoungBloodGateV1(before,id),/Bad Blood/);
   const alternative={...before,justice:{...before.justice,declaration:'bad-blood'}};
   const issue=historical.historicalYoungBloodGateV1(alternative,id);
   assert.ok(issue===null||!/Bad Blood.*qu/.test(issue),id);
   const successor=heirs.KNOWN_YOUNG_BLOOD_COMPANIONS_V1.find(x=>x.sourceCharacter===hero.sourceCharacter
     && x.sourceStatus.startsWith('original-memorial'));
   assert.ok(successor);
   const after=scenario(sequenceFor(hero.fateYear));
   assert.match(heirs.knownYoungBloodGateV1(after,successor.id),/Bad Blood/);
   const bad={...after,justice:{...after.justice,declaration:'bad-blood'}};
   assert.doesNotMatch(heirs.knownYoungBloodGateV1(bad,successor.id)??'',/Bad Blood/);
 }
 assert.equal(historical.historicalYoungBloodV1('pred-fugitive-pre2018').factionGate,'non-bad-blood');
 const fugitive=scenario(43);
 assert.doesNotMatch(historical.historicalYoungBloodGateV1({
   ...fugitive,justice:{...fugitive.justice,declaration:'accused'}},
   'pred-fugitive-pre2018')??'',/Bad Blood/);
 assert.match(historical.historicalYoungBloodGateV1({
   ...fugitive,justice:{...fugitive.justice,declaration:'bad-blood'}},
   'pred-fugitive-pre2018'),/Bad Blood/);
});

test('all seven new departures occur at the STORY year and their own heirs become eligible only later',()=>{
 for(const [actor,successor,,,year]of linked){
   const before=scenario(year===2004?19:year===2010?35:43);
   const after=scenario(sequenceFor(year));
   assert.doesNotMatch(historical.historicalYoungBloodGateV1(before,actor)??'',/est parti/);
   assert.match(historical.historicalYoungBloodGateV1(after,actor),/est parti/);
   assert.match(heirs.knownYoungBloodGateV1(before,successor),/encore vivant/);
   assert.doesNotMatch(heirs.knownYoungBloodGateV1(after,successor)??'',/encore vivant/);
 }
 assert.equal(historical.historicalYoungBloodV1('avpr-wolf-pre2004').fateYear,2004,
   'AVPR was released in 2007 but happens in 2004');
 assert.equal(historical.historicalYoungBloodV1('pred-crucified-pre2010').sourcePresetId,
   'classic-captive','the captive is NOT the original 1987 Jungle Hunter');
 assert.equal(historical.historicalYoungBloodV1('pred-upgrade-pre2018').sourcePresetId,
   'assassin','Assassin and Upgrade are aliases, not two characters');
});

test('source coverage tracks old-world Warp, survivors, ambiguous comics and future Badlands without fake heirs',()=>{
 const coverage=catalogue.ALL_HEROES_SOURCE_COVERAGE_V20;
 assert.equal(coverage.length,catalogue.HERO_COVERAGE_SUMMARY_V20.sourceCharacters);
 assert.equal(coverage.length,37);
 assert.equal(new Set(coverage.map(x=>x.presetId)).size,37);
 for(const id of ['feral-hunter','kok-jotun','kok-oni','kok-pilot'])
   assert.equal(coverage.find(x=>x.presetId===id).plan,'warp-only-historical',id);
 assert.equal(coverage.find(x=>x.presetId==='feral-hunter').storyYear,1719);
 assert.equal(coverage.find(x=>x.presetId==='kok-jotun').storyYear,841);
 assert.equal(coverage.find(x=>x.presetId==='kok-oni').storyYear,1609);
 assert.equal(coverage.find(x=>x.presetId==='kok-pilot').storyYear,1942);
 for(const id of ['greyback','avp-elder','dek']){
   const item=coverage.find(x=>x.presetId===id);assert.equal(item.fate,'alive');
   assert.equal(item.successorId,null,'do not declare a living Elder dead to sell an heir');
 }
 for(const id of ['kwei','dek-father']){
   const item=coverage.find(x=>x.presetId===id);
   assert.equal(item.fate,'dead');
   assert.match(item.plan,/future-/);
   assert.ok(item.successorId?.endsWith('design-only'));
 }
 for(const id of ['scarface','broken-tusk','ahab','big-mama','alpha'])
   assert.equal(coverage.find(x=>x.presetId===id).fate,'unconfirmed',
     'source ambiguity requires review before permanent retirement');
 assert.ok(coverage.every(x=>typeof x.source==='string'&&x.source.length));
 assert.equal(catalogue.HERO_COVERAGE_SUMMARY_V20.artGenerated,0);
 assert.equal(catalogue.HERO_COVERAGE_SUMMARY_V20.art1to1Verified,0);
});

test('Dev inventory and companion panel use 37 grounded source rows and honest successor limitations',()=>{
 const dev=readFileSync(new URL('../app/dev/lore-inventory.tsx',import.meta.url),'utf8');
 const companion=readFileSync(new URL('../app/game/CompanionResidencePanel.tsx',import.meta.url),'utf8');
 assert.match(dev,/data-dev-all-hero-coverage-v20/);
 assert.match(dev,/ALL_HEROES_SOURCE_COVERAGE_V20/);
 assert.match(dev,/HERO_COVERAGE_SUMMARY_V20\.sourceCharacters/);
 assert.match(companion,/factionGate/);
 assert.match(companion,/Bad Blood/);
 assert.match(companion,/KNOWN_YOUNG_BLOOD_COMPANIONS_V1\.length/);
});
