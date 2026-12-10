import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {playShipAcquisitionV161} from './helpers/ship-receipt-v161.mjs';
import {createLegacySupplyDriverV109} from './helpers/clan-supply-route-v109-fixture.mjs';

const qa=homeworldSceneSsrV78();
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const saves=qa.load('app/game/save.ts');
const catalogue=qa.load('app/game/shipCatalogue.ts');
const owner='2026-11-20T10:00:00.000Z', key=saves.SAVE_STORAGE_KEY;
// V161 : le vaisseau personnel est celui du reçu R2-M021 (coque du chantier V89).
const SHIP=catalogue.DEFAULT_SHIP_ID;

function store(){
 const data=new Map();
 return {data,get length(){return data.size;},key(i){return [...data.keys()][i]??null;},
  getItem(n){return data.get(n)??null;},setItem(n,v){data.set(n,v);},removeItem(n){data.delete(n);}};
}
function rankBlooded(){const s=saves.defaultSave(owner);s.profile.honor=250;s.profile.rankId='blooded';return s;}
const OWNED=playShipAcquisitionV161(qa,rankBlooded());
// V161 : « blooded » = Blooded ET reçu de vaisseau réellement obtenu.
function blooded(){return structuredClone(OWNED);}
const ctx=save=>({ownerCreatedAt:owner,ship:routes.spacePersonalShipV159(save)});
function act(state,action,save=blooded()){
 const r=routes.actSpaceRoutesV159(state,action,ctx(save));assert(r.accepted,r.message);return r;
}

test('source : 36 incidents V6, 10 bases, STATE5-17 à 20, empreinte du classeur',()=>{
 assert.equal(routes.SPACE_ROUTES_SOURCE_V159.source.sha256,'87ad5d1a6eaf49f2908a4457ef3f97b8f34db481a24bbc121d2e924559b19183');
 assert.equal(routes.SPACE_INCIDENTS_V159.length,36);
 assert.deepEqual(routes.SPACE_INCIDENTS_V159.map(i=>i.id),Array.from({length:36},(_,i)=>`SPACE-E${String(i+1).padStart(2,'0')}`));
 const e01=routes.spaceIncidentV159('SPACE-E01');
 assert.equal(e01.title,'Trois balises, deux routes');assert.equal(e01.baseId,'SPACE-BASE-01');
 assert.deepEqual([...e01.choices],['route courte coûteuse','escale réparatrice']);
 assert.equal(e01.address,'Incidents des routes!A6:L6');
 for(const i of routes.SPACE_INCIDENTS_V159){assert(routes.spaceBaseV159(i.baseId),i.id);assert(i.choices.every(Boolean),i.id);}
 assert.equal(routes.SPACE_BASES_V159.length,10);
 assert.deepEqual(routes.SPACE_STATE_RULES_V159.map(r=>r.key),['personalShipOwned','personalShipLocation','currentWorldId','travelManifest']);
 assert.match(routes.SPACE_WORLD_ACCESS_V159.text,/vaisseau réellement acquis/);
});

test('routes typées : chaque incident dans un seul type, réseau sur les systèmes existants',()=>{
 const pools=Object.values(routes.SPACE_INCIDENT_POOLS_V159).flat();
 assert.equal(pools.length,36);assert.equal(new Set(pools).size,36);
 const reg=qa.load('app/game/galaxyRegistry.ts').GALAXY_SYSTEM_REGISTRY.map(s=>s.id);
 for(const r of routes.SPACE_ROUTES_V159){
  assert(r.systems.every(id=>reg.includes(id)),r.id);
  assert.equal(r.legs,routes.PROPOSED_ROUTE_LEGS_V159[r.type]);
  assert(routes.SPACE_INCIDENT_POOLS_V159[r.type].length>0);
 }
 assert.deepEqual(new Set(routes.SPACE_ROUTES_V159.map(r=>r.type)),new Set(['clan','humaine','sauvage','interdite']));
 assert.equal(routes.SPACE_ROUTE_TYPES_V159.clan.incidentEvery,2);
 assert.equal(routes.SPACE_ROUTE_TYPES_V159.sauvage.incidentEvery,1);
 assert.equal(routes.SPACE_ROUTE_TYPES_V159.interdite.incidentEvery,1);
});

test('refus sans vaisseau possédé (STATE5-17) et vaisseau amarré',()=>{
 const young=saves.defaultSave(owner);
 const r1=routes.actSpaceRoutesV159(null,{kind:'engage',routeId:'route-oseris-nivalis'},ctx(young));
 assert.equal(r1.accepted,false);assert.equal(r1.state,null);assert.match(r1.message,/Blooded/);
 // V161 : Blooded avec coque débloquée mais sans reçu R2-M021 → refusé.
 const r2=routes.actSpaceRoutesV159(null,{kind:'engage',routeId:'route-oseris-nivalis'},ctx(rankBlooded()));
 assert.equal(r2.accepted,false);assert.match(r2.message,/Une coque vraiment acquise/);
 const docked={...blooded(),clanShipDocking:{status:'aboard'}};
 const r3=routes.actSpaceRoutesV159(null,{kind:'engage',routeId:'route-oseris-nivalis'},ctx(docked));
 assert.equal(r3.accepted,false);assert.match(r3.message,/amarré/);
 // advancing a trip while the ship is docked is refused too
 // (V161 : le reçu ne peut plus être perdu ; seul l’amarrage retire le vaisseau d’une route)
 const started=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
 const r4=routes.actSpaceRoutesV159(started,{kind:'advance'},ctx({...blooded(),clanShipDocking:{status:'aboard'}}));
 assert.equal(r4.accepted,false);assert.deepEqual(r4.state,started);
 // a route that does not leave the current system is refused
 assert.equal(routes.actSpaceRoutesV159(null,{kind:'engage',routeId:'route-umbra-tempest'},ctx(blooded())).accepted,false);
});

test('incident déterministe par identifiant de voyage, sans hasard caché',()=>{
 const a=routes.drawSpaceIncidentV159('voyage-v159-1','route-oseris-nivalis');
 assert.deepEqual(a,routes.drawSpaceIncidentV159('voyage-v159-1','route-oseris-nivalis'));
 assert.deepEqual(a,{incidentId:'SPACE-E33',atLeg:2});
 assert(routes.SPACE_INCIDENT_POOLS_V159.clan.includes(a.incidentId));
 const s1=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
 const s2=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
 assert.deepEqual(s1,s2);assert.deepEqual(s1.trip.incident,{...a,option:null});
 for(const r of routes.SPACE_ROUTES_V159.filter(r=>r.type==='sauvage'||r.type==='interdite'))
  for(let i=1;i<=8;i++){const d=routes.drawSpaceIncidentV159(routes.spaceTripIdV159(i),r.id);
   assert(d,`${r.id} ${i}`);assert(routes.SPACE_INCIDENT_POOLS_V159[r.type].includes(d.incidentId));assert(d.atLeg>=1&&d.atLeg<=r.legs);}
 const src=fs.readFileSync('app/game/systems/spaceRoutesV159.ts','utf8');
 assert.doesNotMatch(src,/Math\.random|Date\.now/);
});

test('boucle complète : incident bloquant, conséquence appliquée une seule fois, arrivée (STATE5-18/19)',()=>{
 let s=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
 assert.deepEqual(s.location,{kind:'route',routeId:'route-oseris-nivalis',fromSystemId:'system-oseris',toSystemId:'system-nivalis'});
 assert.equal(s.currentSystemId,'system-oseris');assert.equal(s.trip.manifest.shipId,SHIP);
 assert.equal(routes.actSpaceRoutesV159(s,{kind:'choose',option:0},ctx(blooded())).accepted,false);
 s=act(s,{kind:'advance'}).state;assert.equal(routes.pendingSpaceIncidentV159(s),null);
 const hit=act(s,{kind:'advance'});s=hit.state;assert.equal(hit.incidentTriggered,'SPACE-E33');
 assert.equal(routes.pendingSpaceIncidentV159(s).id,'SPACE-E33');
 assert.equal(routes.actSpaceRoutesV159(s,{kind:'advance'},ctx(blooded())).accepted,false);
 const chosen=act(s,{kind:'choose',option:1});s=chosen.state;
 assert.equal(s.trip.legsTotal,3);assert.equal(s.incidentLog.length,1);
 assert.deepEqual(s.incidentLog[0],{tripId:'voyage-v159-1',incidentId:'SPACE-E33',option:1,delayLegs:1});
 const again=routes.actSpaceRoutesV159(s,{kind:'choose',option:0},ctx(blooded()));
 assert.equal(again.accepted,false);assert.equal(again.state.trip.legsTotal,3);assert.equal(again.state.incidentLog.length,1);
 const arrived=act(s,{kind:'advance'});s=arrived.state;
 assert.equal(arrived.arrivedAt,'system-nivalis');
 assert.equal(s.currentSystemId,'system-nivalis');assert.deepEqual(s.location,{kind:'system',systemId:'system-nivalis'});
 assert.equal(s.trip,null);assert.equal(s.arrivals.length,1);assert.equal(s.incidentLog.length,1);
 // a forged duplicate of the consequence is refused on read
 const forged=structuredClone(s);forged.incidentLog.push({...forged.incidentLog[0]});
 assert.equal(routes.inspectSpaceRoutesV159(forged,owner).status,'invalid-save');
 // a forged incident (not the deterministic draw) is refused
 const started=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;started.trip.incident.incidentId='SPACE-E01';
 assert.equal(routes.inspectSpaceRoutesV159(started,owner).status,'invalid-save');
});

test('reprise de sauvegarde en plein voyage, incident en attente',()=>{
 let s=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
 s=act(s,{kind:'advance'}).state;s=act(s,{kind:'advance'}).state;
 const save={...blooded(),spaceRoutesV159:s},storage=store();
 assert(saves.writeSaveWithStatus(save,storage,key).persisted);
 const loaded=saves.loadSaveWithStatus(storage,key);assert(loaded.loaded,loaded.failure);
 assert.deepEqual(loaded.save.spaceRoutesV159,s);
 const imported=saves.parseSaveImport(saves.exportSave(loaded.save));assert(imported.save,imported.failure);
 assert.deepEqual(imported.save.spaceRoutesV159,s);
 assert.equal(routes.pendingSpaceIncidentV159(imported.save.spaceRoutesV159).id,'SPACE-E33');
 let resumed=act(imported.save.spaceRoutesV159,{kind:'choose',option:0},imported.save).state;
 assert.equal(resumed.trip.legsTotal,2);
 const done=act(resumed,{kind:'advance'},imported.save);
 assert.equal(done.arrivedAt,'system-nivalis');
});

test('ancienne sauvegarde intacte, version future et propriétaire étranger refusés',()=>{
 const old=saves.defaultSave(owner);
 assert.equal(Object.hasOwn(old,'spaceRoutesV159'),false);
 for(const raw of [JSON.stringify(old),saves.exportSave(old)]){
  const r=saves.parseSaveImport(raw);assert(r.save,r.failure);assert.equal(Object.hasOwn(r.save,'spaceRoutesV159'),false);
 }
 assert.equal(saves.parseSaveImport(JSON.stringify({...old,spaceRoutesV159:null})).save.spaceRoutesV159,null);
 const s=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;
 const storage=store();assert(saves.writeSaveWithStatus({...blooded(),spaceRoutesV159:s},storage,key).persisted);
 const bytes=[...storage.data];
 for(const [change,failure] of [
  [x=>{x.spaceRoutesV159.version=2;},'future-version'],
  [x=>{x.spaceRoutesV159.ownerCreatedAt='2026-01-01T00:00:00.000Z';},'invalid-save'],
  [x=>{x.spaceRoutesV159.currentSystemId='system-umbra';},'invalid-save'],
  [x=>{x.spaceRoutesV159.trip.legsTotal=1;},'invalid-save'],
 ]){
  const bad={...blooded(),spaceRoutesV159:structuredClone(s)};change(bad);
  assert.equal(saves.parseSaveImport(JSON.stringify(bad)).failure,failure);
  assert.equal(saves.writeSaveWithStatus(bad,storage,key).persisted,false);
  assert.deepEqual([...storage.data],bytes);
 }
 const future=routes.actSpaceRoutesV159({...s,version:2},{kind:'advance'},ctx(blooded()));
 assert.equal(future.accepted,false);assert.match(future.message,/version future/);
});

test('itinéraire multi-système minimal sur le réseau V159, hors incidents',()=>{
 const {planSpaceRouteV159,SPACE_ROUTE_DESTINATIONS_V159}=routes;
 const itinerary=planSpaceRouteV159('system-oseris','system-tempest');
 assert.equal(itinerary.legs,10);
 assert.deepEqual(itinerary.segments.map(({route,fromSystemId,toSystemId})=>[route.id,route.type,fromSystemId,toSystemId]),[
  ['route-oseris-cinder','humaine','system-oseris','system-cinder'],
  ['route-cinder-pelagos','sauvage','system-cinder','system-pelagos'],
  ['route-pelagos-tempest','interdite','system-pelagos','system-tempest'],
 ]);
 assert.deepEqual(planSpaceRouteV159('system-tempest','system-oseris').segments.map(({route})=>route.id),
  itinerary.segments.map(({route})=>route.id).reverse());
 assert.deepEqual(planSpaceRouteV159('system-oseris','system-oseris'),{legs:0,segments:[]});
 assert.equal(planSpaceRouteV159('system-inconnu','system-oseris'),null);
 assert.equal(planSpaceRouteV159('system-oseris','system-inconnu'),null);
 assert.deepEqual(new Set(SPACE_ROUTE_DESTINATIONS_V159),new Set(routes.SPACE_ROUTES_V159.flatMap(({systems})=>systems)));
});

test('accord W3-S18 : poste confirmé, décision explicite, passage borné et arrivée durable',async()=>{
 const logistics=qa.load('app/game/systems/clanLogisticsV108.ts');
 const {CLAN_SUPPLY_KEY_V109}=qa.load('app/game/systems/clanSupplyRouteV109.ts');
 const {createSupplySessionV109}=qa.load('app/game/systems/clanSupplySessionV109.ts');
 const fixture=createLegacySupplyDriverV109(logistics);
 fixture.send({kind:'hire',actor:'carrier'});
 fixture.send({kind:'hire',actor:'operator:W3-S18'});
 fixture.wait(3);
 for(const [actor,amount] of [['carrier',20],['operator:W3-S18',6]]){
  fixture.home(actor);
  fixture.send({kind:'rav-load',actor,location:'depot',amount});
 }
 fixture.build('W3-S18');
 const storage=store();
 storage.setItem(CLAN_SUPPLY_KEY_V109,logistics.exportLogisticsV108(fixture.state));
 const session=createSupplySessionV109(storage,async operation=>operation());
 session.hydrate();
 await session.whenSettled();
 const routeId='route-oseris-nivalis';
 await assert.rejects(session.withConfirmedW3S18Post(()=>assert.fail('poste non reconnu')),/Reconnaissez/);
 await session.act({kind:'recon'});
 const exercise=storage.getItem(CLAN_SUPPLY_KEY_V109);
 assert.equal(session.getSnapshot().state.convoy.shuttle.authorized,false);

 const issue=(state,save=blooded())=>session.withConfirmedW3S18Post(post=>
  routes.actSpaceRoutesV159(state,{kind:'w3-authorize',routeId,post},ctx(save)));
 const attempt=(state,route=routeId)=>session.withConfirmedW3S18Post(post=>
  routes.actSpaceRoutesV159(state,{kind:'w3-engage',routeId:route,post},ctx(blooded())));
 assert.equal((await issue(null,rankBlooded())).accepted,false);
 assert.equal((await attempt(null)).accepted,false);
 const permission=await issue(null);
 assert.equal(permission.accepted,true,permission.message);
 const agreed=permission.state;
 assert.equal(agreed.trip,null);
 assert.equal(agreed.tripSequence,0);
 assert.equal(agreed.w3S18Passage.shipId,SHIP);
 assert.equal((await issue(agreed)).accepted,false);
 assert.equal((await attempt(agreed,'route-oseris-cinder')).accepted,false);
 const fakePost={sourceSha256:agreed.w3S18Passage.sourceSha256,supplyRevision:agreed.w3S18Passage.supplyRevision};
 assert.equal(routes.actSpaceRoutesV159(agreed,{kind:'w3-engage',routeId,post:fakePost},ctx(blooded())).accepted,false);

 const campaign=store();
 assert.equal(saves.writeSaveWithStatus({...blooded(),spaceRoutesV159:agreed},campaign,key).persisted,true);
 const reloaded=saves.loadSaveWithStatus(campaign,key).save.spaceRoutesV159;
 assert.deepEqual(reloaded,agreed);
 const differentSource=structuredClone(agreed);
 differentSource.w3S18Passage.sourceSha256='0'.repeat(64);
 assert.equal((await attempt(differentSource)).accepted,false);
 const changed=structuredClone(agreed);
 changed.w3S18Passage.tripId='voyage-v159-2';
 assert.equal(saves.parseSaveImport(JSON.stringify({...blooded(),spaceRoutesV159:changed})).failure,'invalid-save');

 const next=await attempt(reloaded);
 assert.equal(next.accepted,true,next.message);
 let travelling=next.state;
 assert.equal(travelling.w3S18Passage,undefined);
 assert.deepEqual(travelling.trip.manifest.w3S18Passage,agreed.w3S18Passage);
 assert.equal((await attempt(travelling)).accepted,false);
 // The real campaign callback commits each accepted route action. Its V8
 // clock guard must see the engaged trip before its eventual arrival.
 assert.equal(saves.writeSaveWithStatus({...blooded(),spaceRoutesV159:travelling},campaign,key).persisted,true);
 for(let step=0;step<7&&travelling.trip;step++){
  const action=routes.pendingSpaceIncidentV159(travelling)?{kind:'choose',option:0}:{kind:'advance'};
  travelling=act(travelling,action).state;
  assert.equal(saves.writeSaveWithStatus({...blooded(),spaceRoutesV159:travelling},campaign,key).persisted,true,
   `étape ${step+1} durable avant la commande suivante`);
 }
 assert.equal(travelling.trip,null);
 assert.deepEqual(travelling.arrivals[0].w3S18Passage,agreed.w3S18Passage);
 assert.equal(saves.writeSaveWithStatus({...blooded(),spaceRoutesV159:travelling},campaign,key).persisted,true);
 assert.deepEqual(saves.loadSaveWithStatus(campaign,key).save.spaceRoutesV159,travelling);
 assert.equal(storage.getItem(CLAN_SUPPLY_KEY_V109),exercise);
 storage.setItem(CLAN_SUPPLY_KEY_V109,exercise+' ');
 await assert.rejects(issue(null),/autre session/);
});

test('rendu SSR du poste de route et intégration à la carte',()=>{
 const props=(state,save=blooded())=>({ownerCreatedAt:owner,state,ship:routes.spacePersonalShipV159(save),onAction:()=>({accepted:false,changed:false,state,message:''})});
 const idle=qa.render('app/game/SpaceRoutesPanelV159.tsx',props(null));
 assert.match(idle,/Vaisseau à Système Oseris/);
 assert.match(idle,/data-route-id="route-oseris-nivalis"/);assert.match(idle,/data-route-type="clan"/);
 assert.match(idle,/Route humaine/);assert.doesNotMatch(idle,/disabled=""/);
 const refused=qa.render('app/game/SpaceRoutesPanelV159.tsx',props(null,saves.defaultSave(owner)));
 assert.match(refused,/data-ship-owned="false"/);assert.match(refused,/Blooded/);assert.match(refused,/disabled=""/);
 let s=act(null,{kind:'engage',routeId:'route-oseris-nivalis'}).state;s=act(s,{kind:'advance'}).state;s=act(s,{kind:'advance'}).state;
 const incident=qa.render('app/game/SpaceRoutesPanelV159.tsx',props(s));
 assert.match(incident,new RegExp(`data-trip-ship-id="${SHIP}"`));
 assert.match(incident,/data-incident-id="SPACE-E33"/);assert.match(incident,/La relève volontaire/);
 assert.match(incident,/transfert maintenant/);assert.match(incident,/apprentissage prolongé/);
 assert.match(incident,/SPACE-BASE-03/);assert.doesNotMatch(incident,/Parcourir l’étape suivante/);
 const map=fs.readFileSync('app/game/GalaxyMapPanel.tsx','utf8'),client=fs.readFileSync('app/game/GameClient.tsx','utf8');
 assert.match(map,/\{routesPanel\}/);
 assert.match(client,/routesPanel=\{\s*<SpaceRoutesPanelV159/);
 assert.match(client,/persistSocialProgress\(\{ spaceRoutesV159: result\.state \}\)/);
});
