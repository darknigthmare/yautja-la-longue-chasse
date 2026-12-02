import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
const qa=homeworldSceneSsrV78(),world=qa.load('app/game/systems/homeworldWorldV77.ts');
const identity=qa.load('app/game/systems/homeworldIdentityV72.ts');
const motion=qa.load('app/game/systems/homeworldCivilianMotionV74.ts');
const urban=qa.load('app/game/systems/homeworldUrbanPopulationV78.ts');
const cases=[{"id":"resident-port-2","old":"courier","role":"dock-officer"},{"id":"resident-market-1","old":"courier","role":"artisan"},{"id":"resident-forges-2","old":"archivist","role":"artisan"},{"id":"resident-forges-4","old":"artisan","role":"forge-master"},{"id":"resident-undercity-2","old":"courier","role":"guard"},{"id":"resident-undercity-3","old":"witness","role":"herald"},{"id":"resident-esplanade-2","old":"archivist","role":"guard"},{"id":"resident-esplanade-4","old":"archivist","role":"apprentice"},{"id":"resident-terraces-3","old":"archivist","role":"herald"},{"id":"resident-clans-3","old":"healer","role":"apprentice"},{"id":"resident-clans-4","old":"courier","role":"archivist"},{"id":"resident-enforcers-2","old":"dock-officer","role":"guard"},{"id":"resident-enforcers-3","old":"guard","role":"herald"},{"id":"resident-memory-2","old":"herald","role":"archivist"},{"id":"resident-memory-4","old":"archivist","role":"courier"},{"id":"resident-arenas-3","old":"archivist","role":"herald"},{"id":"resident-arenas-4","old":"arena-steward","role":"apprentice"},{"id":"resident-temple-2","old":"rite-keeper","role":"guard"},{"id":"resident-temple-3","old":"rite-keeper","role":"herald"},{"id":"resident-temple-4","old":"herald","role":"apprentice"},{"id":"resident-convoy-works-2","old":"courier","role":"guard"},{"id":"resident-convoy-works-4","old":"archivist","role":"apprentice"},{"id":"resident-rampart-walk-3","old":"archivist","role":"herald"},{"id":"resident-rampart-walk-4","old":"courier","role":"apprentice"},{"id":"resident-v69-market-1","old":"courier","role":"artisan"},{"id":"resident-v69-market-3","old":"archivist","role":"courier"},{"id":"resident-v69-forges-2","old":"archivist","role":"artisan"},{"id":"resident-v69-forges-3","old":"forge-master","role":"apprentice"},{"id":"resident-v69-undercity-1","old":"archivist","role":"artisan"},{"id":"resident-v69-undercity-2","old":"courier","role":"witness"},{"id":"resident-v69-esplanade-2","old":"archivist","role":"apprentice"},{"id":"resident-v69-terraces-3","old":"archivist","role":"instructor"},{"id":"resident-v69-clans-2","old":"archivist","role":"apprentice"},{"id":"resident-v69-enforcers-2","old":"dock-officer","role":"guard"},{"id":"resident-v69-enforcers-3","old":"guard","role":"courier"},{"id":"resident-v69-memory-2","old":"herald","role":"archivist"},{"id":"resident-v69-arenas-1","old":"instructor","role":"arena-steward"},{"id":"resident-v69-arenas-3","old":"archivist","role":"apprentice"},{"id":"resident-v69-citadel-1","old":"archivist","role":"herald"},{"id":"resident-v69-citadel-3","old":"herald","role":"witness"},{"id":"resident-v69-convoy-works-1","old":"forge-master","role":"dock-officer"},{"id":"resident-v69-rampart-walk-3","old":"archivist","role":"courier"}];

test('authored adult occupations choose the existing native motion family rather than district or elder morphology',()=>{
 const before=JSON.stringify(world.HOMEWORLD_RESIDENTS_V77);
 for(const expected of cases){
  const resident=world.HOMEWORLD_RESIDENTS_V77.find(r=>r.id===expected.id);assert(resident);
  assert.notEqual(resident.morphId,'young');
  assert.equal(identity.homeworldResidentLegacyRoleV72(resident),expected.old);
  assert.equal(identity.homeworldResidentRoleV72(resident),expected.role,resident.id);
  for(const facing of [-1,1]){
   const frame=motion.homeworldCivilianMotionFrameV74(expected.role,.4,facing,100,resident.speed);
   assert(frame.actor.clips[frame.clip].length>1,'use real native key drawings');
   const html=qa.render('app/game/HomeworldCivilianV72.tsx',{npcId:resident.id,role:expected.role,facing,height:100,moving:true,seconds:.4,speed:resident.speed});
   assert(html.includes('data-homeworld-civilian-v72="'+expected.role+'"'));
   assert(html.includes(frame.source.src));
   assert(!html.includes('data-homeworld-npc-variant-v84'),'a single pose must not replace the walking actor');
  }
 }
 assert.equal(cases.length,42);
 assert.equal(JSON.stringify(world.HOMEWORLD_RESIDENTS_V77),before,'occupation selection never rewrites identity, gender/morph, route or clock');
});

test('young inhabitants retain their original apprentice proportions and genuine native cycle',()=>{
 const young=world.HOMEWORLD_RESIDENTS_V77.filter(r=>r.morphId==='young');assert(young.length>0);
 for(const resident of young){
  assert.equal(identity.homeworldResidentRoleV72(resident),'apprentice');
  const native=motion.homeworldCivilianMotionFrameV74('apprentice',1,1,82,resident.speed);
  assert.equal(native.scale,82/native.actor.nativeHeight);
 }
 const conflict=young.find(r=>r.id==='resident-v69-esplanade-3');assert(conflict);
 assert.equal(conflict.role,'Ancien des récits','the historical source contradiction is recorded, not silently rewritten');
});

test('specialist roles without a native walking family and unregistered jobs keep their historical motion fallback',()=>{
 for(const id of ['resident-port-1','resident-undercity-1','resident-esplanade-1']){
  const resident=world.HOMEWORLD_RESIDENTS_V77.find(r=>r.id===id);assert(resident);
  assert.equal(identity.homeworldResidentRoleV72(resident),identity.homeworldResidentLegacyRoleV72(resident));
 }
 const unknown={id:'future-unregistered-worker',role:'Métier à documenter',districtId:'market',morphId:'classic'};
 assert.equal(identity.homeworldResidentRoleV72(unknown),identity.homeworldResidentLegacyRoleV72(unknown));
 assert.equal(urban.HOMEWORLD_URBAN_EXTRA_CANDIDATES_V78.find(r=>r.id==='urban-v78:extra:quay-0').sourceResidentId,'resident-port-1','the old courtyard persona must not change when visual occupations are corrected');
});

test('a stationary specialist can select its actual static family without claiming native locomotion',()=>{
 const html=qa.render('app/game/HomeworldCivilianV72.tsx',{npcId:'capital-v115:slums-mechanic',role:'artisan',variantRole:'tribe-slums-mechanic',height:100,moving:false,speed:0});
 assert(html.includes('data-homeworld-npc-role-v84="tribe-slums-mechanic"'));
 assert(html.includes('data-native-animation-status="single-pose-static"'));
 assert(html.includes('data-actor-moving="false"'));
});
