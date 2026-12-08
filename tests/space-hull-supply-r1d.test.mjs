import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { playShipAcquisitionV161 } from './helpers/ship-receipt-v161.mjs';

const qa=homeworldSceneSsrV78();
const saves=qa.load('app/game/save.ts');
const routes=qa.load('app/game/systems/spaceRoutesV159.ts');
const hull=qa.load('app/game/systems/spaceRouteHullR1C.ts');
const supplies=qa.load('app/game/systems/spaceHullSupplyR1D.ts');
const dock=qa.load('app/game/systems/spaceHullDockServiceR1D.ts');
const docking=qa.load('app/game/systems/clanShipDocking.ts');
const owner='2026-12-08T11:00:00.000Z';
const baseline=saves.defaultSave(owner); baseline.profile.rankId='blooded'; baseline.profile.honor=250;
const earned=playShipAcquisitionV161(qa,baseline);
const ship=qa.load('app/game/systems/shipReceiptV161.ts').shipReceiptV161(earned).receipt;
assert.ok(ship?.instanceId,'ship rights must be played through V89');
const identity={shipId:ship.shipId,instanceId:ship.instanceId};
function shipDamage(percent=45) {
  return hull.recordSpaceRouteBattleHullR1C(undefined,{
    ownerCreatedAt:owner,hullInstanceId:ship.instanceId,shipId:ship.shipId,
    tripId:'voyage-v159-1',incidentId:'SPACE-E05',hullLeft:percent,
  });
}
function fixture(percent=45,marks=600) {
  const local=docking.createClanShipDockingState(owner,ship.shipId);
  const routesState={...routes.createSpaceRoutesV159(owner),tripSequence:1,hullConditionsR1C:shipDamage(percent)};
  assert.equal(routes.inspectSpaceRoutesV159(routesState,owner).status,'valid');
  return {...earned,profile:{...earned.profile,clanMarks:marks},
    clanShipDocking:{...local,status:'aboard',roomId:'hangar'},spaceRoutesV159:routesState};
}
function command(save,action) {
  const result=dock.actSpaceHullDockServiceR1D(save,action);
  assert.equal(result.accepted,true,result.message);
  assert.equal(routes.inspectSpaceRoutesV159(result.state,owner).status,'valid');
  return {...save,spaceRoutesV159:result.state,profile:{...save.profile,clanMarks:result.clanMarks}};
}
const quote=n=>({kind:'buy-kit',expectedPurchaseSerial:n,expectedPriceMarks:supplies.SPACE_HULL_KIT_PRICE_R1D});
const kitCount=s=>supplies.hullKitStockR1D(s.spaceRoutesV159.shipHullSuppliesR1D);
const integrity=s=>routes.spaceHullForPersonalShipV159(s.spaceRoutesV159,
  {shipId:ship.shipId,instanceId:ship.instanceId})?.integrityPercent;
const stocks=s=>s.spaceRoutesV159.shipHullSuppliesR1D;

test('SYS-02 R1E — paid repairs after a distress signal preserve the SOS and its route on save/reload',()=>{
  let campaign=command(command(fixture(10),quote(0)),quote(1));
  campaign={...campaign,clanShipDocking:{...campaign.clanShipDocking,status:'free-flight',roomId:'hangar'}};
  const context={ownerCreatedAt:owner,ship:routes.spacePersonalShipV159(campaign)};
  const act=action=>{
    const result=routes.actSpaceRoutesV159(campaign.spaceRoutesV159,action,context);
    assert.equal(result.accepted,true,result.message);
    campaign={...campaign,spaceRoutesV159:result.state};
    const reloaded=saves.parseSaveImport(saves.exportSave(campaign));
    assert.equal(reloaded.failure,null);
    campaign=reloaded.save;
  };
  act({kind:'engage',routeId:'route-oseris-nivalis'});
  act({kind:'send-distress'});
  const beacon=structuredClone(campaign.spaceRoutesV159.trip.distressR1C);
  const signal=structuredClone(campaign.spaceRoutesV159.distressLogR1C);
  for(const expected of [35,60]) {
    act({kind:'hull-diagnose'});
    act({kind:'install-hull-kit'});
    assert.equal(integrity(campaign),expected);
    assert.deepEqual(campaign.spaceRoutesV159.trip.distressR1C,beacon);
    assert.deepEqual(campaign.spaceRoutesV159.distressLogR1C,signal);
  }
  assert.equal(kitCount(campaign),0);
  assert.equal(stocks(campaign).uses.length,2);
  const missingReceipt=structuredClone(campaign);
  delete missingReceipt.spaceRoutesV159.shipHullSuppliesR1D;
  assert.equal(saves.parseSaveImport(JSON.stringify(missingReceipt)).failure,'invalid-save',
    'a healthy hull without its historical critical repair evidence cannot attest this SOS');
  const foreignTrip=structuredClone(campaign);
  foreignTrip.spaceRoutesV159.shipHullSuppliesR1D.uses[0].tripId='voyage-v159-1';
  assert.equal(saves.parseSaveImport(JSON.stringify(foreignTrip)).failure,'invalid-save',
    'a repair from an earlier voyage cannot justify the active distress');
});

test('SYS-02 R1D — purchase at the actual Clan Ship hangar debits real marks once, no repair on purchase',()=>{
  let s=fixture();
  const first=dock.actSpaceHullDockServiceR1D(s,quote(0));
  assert.equal(first.accepted,true,first.message);
  assert.equal(first.clanMarks,600-supplies.SPACE_HULL_KIT_PRICE_R1D);
  assert.equal(first.state.hullConditionsR1C[0].integrityPercent,45);
  s=command(s,quote(0));
  assert.equal(kitCount(s),1);
  assert.equal(stocks(s).purchaseSerial,1);
  assert.equal(stocks(s).purchases[0].source,'clan-ship-hangar');
  const before=structuredClone(s);
  assert.equal(dock.actSpaceHullDockServiceR1D(s,quote(0)).accepted,false,'stale quote must not double debit');
  assert.deepEqual(s,before);
  assert.equal(s.profile.clanMarks,510);
});

test('SYS-02 R1D — installation is a separate diagnosed action and uses one unique purchased kit',()=>{
  let s=command(fixture(),quote(0));
  assert.equal(dock.actSpaceHullDockServiceR1D(s,{kind:'install-kit'}).accepted,false);
  s=command(s,{kind:'diagnose-hull'});
  assert.equal(integrity(s),45);
  s=command(s,{kind:'install-kit'});
  assert.equal(integrity(s),70);
  assert.equal(kitCount(s),0);
  assert.equal(stocks(s).uses.length,1);
  assert.equal(stocks(s).uses[0].before,45);
  assert.equal(stocks(s).uses[0].after,70);
  assert.equal(stocks(s).uses[0].tripId,null);
  assert.equal(s.profile.clanMarks,510,'installation does not debit marks a second time');
  assert.equal(dock.actSpaceHullDockServiceR1D(s,{kind:'install-kit'}).accepted,false);
});

test('SYS-02 R1D — two-slot locker, quote, currency, room, ownership and suspended dock are enforced',()=>{
  let s=command(fixture(),quote(0));
  s=command(s,quote(1));
  assert.equal(kitCount(s),2);
  assert.equal(dock.actSpaceHullDockServiceR1D(s,quote(2)).accepted,false);
  assert.equal(dock.actSpaceHullDockServiceR1D({...s,profile:{...s.profile,clanMarks:0}},quote(2)).accepted,false);
  assert.equal(dock.actSpaceHullDockServiceR1D(fixture(45,10),quote(0)).accepted,false);
  assert.equal(dock.actSpaceHullDockServiceR1D({...s,clanShipDocking:{...s.clanShipDocking,roomId:'conseil'}},quote(2)).accepted,false);
  assert.equal(dock.actSpaceHullDockServiceR1D({...s,clanShipDocking:{...s.clanShipDocking,status:'docked'}},quote(2)).accepted,false);
  assert.equal(dock.actSpaceHullDockServiceR1D({...s,shipAcquisitionV89:null},quote(2)).accepted,false);
  assert.equal(dock.actSpaceHullDockServiceR1D(s,{kind:'buy-kit',expectedPurchaseSerial:2,expectedPriceMarks:91}).accepted,false);
});

test('SYS-02 R1D — a purchased kit can be carried on the same V159 hull and installed once on a live route',()=>{
  let s=command(fixture(23),quote(0));
  let r=s.spaceRoutesV159;
  // Travel is engaged from the owner's actual V89 receipt after leaving dock.
  const context={ownerCreatedAt:owner,ship:{
    owned:true,shipId:ship.shipId,instanceId:ship.instanceId,
    source:'recu-chantier-v89',reason:null,docked:false,
  }};
  const launched=routes.actSpaceRoutesV159(r,{kind:'engage',routeId:'route-oseris-nivalis'},context);
  assert.equal(launched.accepted,true,launched.message);
  r=launched.state;
  const refused=routes.actSpaceRoutesV159(r,{kind:'install-hull-kit'},context);
  assert.equal(refused.accepted,false,'a kit may not be installed without inspection');
  r=routes.actSpaceRoutesV159(r,{kind:'hull-diagnose'},context).state;
  const installed=routes.actSpaceRoutesV159(r,{kind:'install-hull-kit'},context);
  assert.equal(installed.accepted,true,installed.message);
  r=installed.state;
  assert.equal(r.hullConditionsR1C[0].integrityPercent,48);
  assert.equal(r.shipHullSuppliesR1D.uses.length,1);
  assert.equal(r.shipHullSuppliesR1D.uses[0].tripId,'voyage-v159-2');
  assert.equal(routes.inspectSpaceRoutesV159(r,owner).status,'valid');
  assert.equal(routes.actSpaceRoutesV159(r,{kind:'install-hull-kit'},context).accepted,false);
  assert.equal(stocks({...s,spaceRoutesV159:r}).purchases[0].id,
    stocks(s).purchases[0].id,'the purchased item keeps its identity while travelling');
});

test('SYS-02 R1D — repairs near 100 are clamped, destroyed hull cannot consume a free resurrection',()=>{
  let s=command(fixture(94),quote(0));
  s=command(s,{kind:'diagnose-hull'});
  s=command(s,{kind:'install-kit'});
  assert.equal(integrity(s),100);
  assert.equal(kitCount(s),0);
  assert.equal(stocks(s).uses[0].after,100);
  let broken=command(fixture(0),quote(0));
  assert.equal(dock.actSpaceHullDockServiceR1D(broken,{kind:'diagnose-hull'}).accepted,false);
  assert.equal(dock.actSpaceHullDockServiceR1D(broken,{kind:'install-kit'}).accepted,false);
  assert.equal(kitCount(broken),1,'destroyed hull does not consume a kit for fictitious resurrection');
});

test('SYS-02 R1D — repairs after SOS preserve the beacon and the campaign through reload',()=>{
  let s=command(command(fixture(10),quote(0)),quote(1));
  const context={ownerCreatedAt:owner,ship:{owned:true,shipId:ship.shipId,instanceId:ship.instanceId,
    source:'recu-chantier-v89',reason:null,docked:false}};
  const act=action=>{
    const result=routes.actSpaceRoutesV159(s.spaceRoutesV159,action,context);
    assert.equal(result.accepted,true,result.message);
    s={...s,spaceRoutesV159:result.state};
    return result;
  };
  act({kind:'engage',routeId:'route-oseris-nivalis'});
  act({kind:'send-distress'});
  const signal=structuredClone(s.spaceRoutesV159.distressLogR1C);
  const beacon=structuredClone(s.spaceRoutesV159.trip.distressR1C);
  for(const expected of [35,60]){
    act({kind:'hull-diagnose'});
    act({kind:'install-hull-kit'});
    assert.equal(integrity(s),expected);
    assert.equal(routes.inspectSpaceRoutesV159(s.spaceRoutesV159,owner).status,'valid');
    const loaded=saves.parseSaveImport(saves.exportSave({...s,clanShipDocking:null}));
    assert.ok(loaded.save,loaded.failure);
    s=loaded.save;
    assert.deepEqual(s.spaceRoutesV159.distressLogR1C,signal);
    assert.deepEqual(s.spaceRoutesV159.trip.distressR1C,beacon);
    assert.equal(s.profile.clanMarks,420,'the two purchases were paid only once');
  }
  assert.equal(kitCount(s),0);
  assert.equal(routes.actSpaceRoutesV159(s.spaceRoutesV159,{kind:'send-distress'},context).accepted,false);
  assert.equal(routes.actSpaceRoutesV159(s.spaceRoutesV159,{kind:'install-hull-kit'},context).accepted,false);
  for(const mutate of [
    state=>{delete state.shipHullSuppliesR1D;},
    state=>{state.shipHullSuppliesR1D.uses[0].tripId='voyage-v159-1';},
    state=>{state.hullConditionsR1C[0].hullInstanceId='another-hull';},
    state=>{delete state.distressLogR1C;},
    state=>{state.distressLogR1C=[];},
  ]){
    const forged=structuredClone(s.spaceRoutesV159);mutate(forged);
    assert.equal(routes.inspectSpaceRoutesV159(forged,owner).status,'invalid-save');
  }
  act({kind:'cancel-before-movement'});
  assert.equal(s.spaceRoutesV159.trip,null);
  assert.equal(s.spaceRoutesV159.retreatLogV1.at(-1).outcome,'cancelled-before-movement');
  assert.equal(integrity(s),60);
});

test('SYS-02 R1D — damaged hull and purchased kits survive SaveGame export/import with unchanged marks',()=>{
  let s=command(fixture(38),quote(0));
  s=command(s,{kind:'diagnose-hull'});
  s=command(s,{kind:'install-kit'});
  const data=saves.exportSave(s);
  const result=saves.parseSaveImport(data);
  assert.ok(result.save,result.failure);
  assert.equal(integrity(result.save),63);
  assert.deepEqual(result.save.spaceRoutesV159.shipHullSuppliesR1D,stocks(s));
  assert.equal(result.save.profile.clanMarks,s.profile.clanMarks);
  const bought=stocks(s).purchases[0].id;
  assert.equal(result.save.spaceRoutesV159.shipHullSuppliesR1D.uses[0].purchaseId,bought);
});

test('SYS-02 R1D — malformed, foreign, future and duplicated supply records are refused',()=>{
  let s=command(fixture(),quote(0));
  s=command(s,{kind:'diagnose-hull'});
  s=command(s,{kind:'install-kit'});
  const bad=[
    x=>{x.version=2;},
    x=>{x.ownerCreatedAt='foreign';},
    x=>{x.hullInstanceId='alien-hull';},
    x=>{x.purchases[0].id='hull-kit-r1d:other:1';},
    x=>{x.purchases[0].costMarks=0;},
    x=>{x.uses[0].after=99;},
    x=>{x.uses.push({...x.uses[0]});},
    x=>{x.purchases.push({...x.purchases[0]});},
    x=>{x.uses[0].tripId='bad trip';},
  ];
  for(const mutate of bad){
    const changed=structuredClone(stocks(s));mutate(changed);
    assert.equal(supplies.inspectSpaceHullSupplyR1D(changed,owner),null);
    const forged={...s.spaceRoutesV159,shipHullSuppliesR1D:changed};
    assert.equal(routes.inspectSpaceRoutesV159(forged,owner).status,'invalid-save');
  }
});

test('SYS-02 R1D — UI exists only at the reached hangar and the GameClient commits currency + kit together',()=>{
  const s=fixture();
  const html=qa.render('app/game/ShipHullMaintenancePanelR1D.tsx',{
    save:s,onAction:()=>({accepted:false,message:'QA refusal'}),
  });
  assert.match(html,/data-space-hull-maintenance-r1d/);
  assert.match(html,/data-hull-service-eligible="true"/);
  assert.match(html,/Acquérir un kit/);
  assert.match(html,/90 marques/);
  const missing=qa.render('app/game/ShipHullMaintenancePanelR1D.tsx',{
    save:{...s,clanShipDocking:{...s.clanShipDocking,roomId:'soins'}},
    onAction:()=>({accepted:false,message:'QA refusal'}),
  });
  assert.match(missing,/data-hull-service-eligible="false"/);
  assert.doesNotMatch(missing,/data-hull-service-eligible="true"/);
  const client=readFileSync('app/game/GameClient.tsx','utf8');
  const renderHub = (save, temporarySession = false) => qa.render('app/game/ClanShipHub.tsx', {
    state:save.clanShipDocking, save, selectedShipId:ship.shipId, suspended:false, temporarySession,
    onAction:()=>true, onOperations:()=>true, onService:()=>{}, onExit:()=>{}, onOpenSettings:()=>{},
    onHullRepairR1D:()=>({accepted:false,message:'QA refusal'}),
  });
  assert.match(renderHub(s), /data-space-hull-maintenance-r1d/);
  assert.doesNotMatch(renderHub({...s,clanShipDocking:{...s.clanShipDocking,roomId:'soins'}}), /data-space-hull-maintenance-r1d/);
  assert.doesNotMatch(renderHub(s,true), /data-space-hull-maintenance-r1d/);
  assert.match(client,/actSpaceHullDockServiceR1D\(current,action\)/);
  assert.match(client,/spaceRoutesV159:result.state,\s*profile:\{\.\.\.current.profile,clanMarks:result.clanMarks\}/);
});

test('SYS-02 R1D — a long campaign can buy beyond 64 kits without recycling IDs or retaining an infinite archive',()=>{
  let supply;
  let marks=90*70;
  const seen=new Set();
  for(let n=1;n<=66;n++){
    const bought=supplies.purchaseSpaceHullKitR1D(supply,owner,identity,marks);
    assert.ok(bought, 'purchase '+n);
    assert.equal(bought.supply.purchaseSerial,n);
    assert.equal(seen.has(bought.purchaseId),false,'no recycled receipt ID');
    seen.add(bought.purchaseId);
    marks=bought.clanMarks;
    const damaged={...shipDamage(37)[0],diagnosed:true};
    const repaired=supplies.installSpaceHullKitR1D(bought.supply,owner,identity,damaged,null);
    assert.ok(repaired,'consumption '+n);
    assert.equal(repaired.hull.integrityPercent,62);
    supply=repaired.supply;
    assert.equal(supplies.hullKitStockR1D(supply),0);
    assert.ok(supply.purchases.length<=64);
    assert.ok(supply.uses.length<=64);
    assert.deepEqual(supplies.inspectSpaceHullSupplyR1D(supply,owner),supply);
  }
  assert.equal(supply.purchaseSerial,66);
  assert.equal(supply.purchases.length,64);
  assert.equal(supply.uses.length,64);
  assert.match(supply.purchases[0].id,/:3$/);
  assert.equal(marks,4*90);
});
