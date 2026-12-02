/** Source-played fixtures for component QA, never a claim of browser-played missions. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

export async function npcMedicalFixturesV115(root) {
 const file=path.join(root,'tests/companion-residence.test.mjs'),text=await fs.readFile(file,'utf8');
 const end=text.indexOf('\ntest(');assert(end>0,'Known reusable residence fixture preamble');
 let prefix=text.slice(0,end);
 const specifier="'./helpers/homeworld-scene-ssr-v78.mjs'";
 assert(prefix.includes(specifier));prefix=prefix.replace(specifier,JSON.stringify(pathToFileURL(path.join(root,'tests/helpers/homeworld-scene-ssr-v78.mjs')).href));
 const code=prefix+String.raw`
export function makeMedicalFixture() {
 const geometry=qa.load('app/game/systems/clanShipInterior.ts');
 const hunt=qa.load('app/game/systems/huntInsertion.ts'),world=qa.load('app/game/systems/worldBlueprints.ts').worldBlueprintFor('jungle-vey');
 const plan={version:1,method:'ship',team:'triad',memberIds:['karhek','saketh']},runId='npc-medical-qa-v115-real-extraction';
 let save=refit(refit(recruitTriad(mandate()),'karhek'),'saketh');
 const insertion=hunt.createHuntInsertion(plan,runId,world);
 for(const [index,ally]of insertion.companions.entries()){
  assert(hunt.hurtHuntCompanion(ally,14));ally.x=world.extraction.x-ally.width/2+(index?45:-45);
 }
 assert(hunt.beginHuntCompanionBoarding(insertion,world));hunt.completeHuntCompanionBoarding(insertion);
 const receipt=hunt.huntInsertionOutcome(insertion);assert.deepEqual([...receipt.injured].sort(),['karhek','saketh']);
 const roster=triad.settleExpeditionOutcome(save.expeditionRoster,OWNER,runId,plan,SHIP,receipt);assert(roster);
 save={...save,expeditionRoster:roster};const personal=save;
 const clan=atDock(refit(refit(save,'karhek',CLAN,'clan'),'saketh',CLAN,'clan'),'aboard','soins');
 const officers=atDock(mandate(),'aboard','hangar');
 for(const [name,state,target]of [['personal',personal,PERSONAL],['clan',clan,CLAN]]){
  assert.ok(saves.parseSaveImport(JSON.stringify(state)).save,name+' imports as an actual valid campaign');
  const present=residence.companionResidencePresence(state,target);
  assert.deepEqual(present.filter(entry=>entry.avatarVisible&&entry.location==='medical').map(entry=>entry.id).sort(),['karhek','saketh']);
  assert(present.every(entry=>!entry.serviceAvailable));
 }
 assert.ok(saves.parseSaveImport(JSON.stringify(officers)).save);
 return{personal,clan,officers,shipId:SHIP,receipt,runId,plan,
  crew:ops.CLAN_SHIP_RECRUITS.map(npc=>({id:npc.id,roomId:npc.roomId,name:npc.name})),
  personalRoute:qa.load('app/game/systems/shipInterior25d.ts').shipInterior25dRoomRoute('galaxy-map','medical-bay'),
  clanRoutes:Object.fromEntries(geometry.CLAN_SHIP_INTERIOR_ROOM_ORDER.map(from=>[from,Object.fromEntries(geometry.CLAN_SHIP_INTERIOR_ROOM_ORDER.map(to=>[to,geometry.clanShipInteriorRoomRoute(from,to)]))])),
  scope:'Recruitment, paid refits, real huntInsertion damage/boarding/extraction and expedition outcome reducers executed in Node; declared component fixtures, not a browser-played campaign mission'};
}
`;
 const fixtureModule=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 return fixtureModule.makeMedicalFixture();
}
