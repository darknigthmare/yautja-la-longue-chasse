import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './hullWalk';
    export * from './hullDive';
    export {hullSurface} from './carrierContact';
    export {newLife} from './shipLife';
    export {pilotSpace,createSpeeState,step,neutral,leaveHelm} from './simulation';
    export {DeckGuide} from './clanRoute';
    export {migrateSpeeState,createSpeeStore} from './storage';
    export {StarDamageSession,CLAN_SHIP} from './starDamageSession';
    export {wholeShip} from './starDamage';
    export {HullWalkView} from './HullWalkView';
    export {Carrier} from './Carrier';
    export {Vector3,PerspectiveCamera,Quaternion} from 'three';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {hullAction,exitToHull,validHullWalk,speedOf,moveOnHull,
  lineUsed,panelPosition,diveBearing,nearPanel,panels,suitAttitude,diveReserve,soles,hullSurface,
  newLife,pilotSpace,createSpeeState,step,neutral,leaveHelm,DeckGuide,migrateSpeeState,Vector3,HullWalkView,
  StarDamageSession,CLAN_SHIP,createSpeeStore,wholeShip,Carrier,PerspectiveCamera,Quaternion}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

function aboard(){
  const s=createSpeeState();
  if(!pilotSpace(s,'carrier',{lat:32,lon:12}))throw Error("pilot");
  s.space.carrier.east=160;if(!leaveHelm(s))throw Error('helm');
  const walk=destination=>{
    const route=new DeckGuide();
    if(!route.start(s,destination))throw Error('unreachable');
    for(let i=0;i<6500&&route.goal;i++)step(s,route.drive(s,neutral()));
    if(route.goal)throw Error('stuck');
  };
  walk('lock');
  s.shipLife={...newLife(),seal:true,patches:2,pressure:0};
  walk('caisson');
  if(!exitToHull(s))throw Error("hatch");
  return migrateSpeeState(JSON.parse(JSON.stringify(s)));
}
function burst(s,x,y,z){
  const p=s.hullWalk,aim=new Vector3(x,y,z),delta=aim.clone().sub(p).normalize();
  s.pitch=s.yaw=0;
  let time=0;
  for(let i=0;i<87*60;i++){
    const at=new Vector3().copy(p),rest=aim.clone().sub(p);
    if(rest.dot(delta)<=0||rest.length()<.13||p.reel)break;
    const c={...neutral(),forward:-delta.z,lift:delta.y,right:delta.x};
    step(s,c);time++;
    if(time>60&&at.distanceTo(p)<.0001)break;
  }
  hullAction(s,'steady');
  return time;
}

const restore=s=>migrateSpeeState(JSON.parse(JSON.stringify(s)));
const tick=(s,n,c={})=>{for(let i=0;i<n;i++)step(s,{...neutral(),...c});};
function flight(index=0){
  const s=aboard();
  assert.ok(hullAction(s,'dive',panels[index].part));
  assert.equal(s.hullWalk.dive.target,index);
  return s;
}
function gotoPanel(s,i){
  const p=s.hullWalk;
  for(let turn=0;turn<8&&nearPanel(p)!==i;turn++){
    const goal=diveBearing(p,i);
    assert.ok(!goal.blocked,panels[i].name+' · voie masquée');
    assert.ok(burst(s,...goal.dest.toArray())>0);
    assert.ok(validHullWalk(s)&&!p.reel);
    assert.ok(restore(s).hullWalk.dive);
  }
  assert.equal(nearPanel(p),i);
  assert.ok(hullAction(s,'boots'));
  tick(s,60);
  assert.ok(p.boots&&speedOf(p)<.01&&validHullWalk(s));
}

test('sept prises joignables depuis le sas à la poussée, marche ventrale et retour par les mêmes coudes',t=>{
  const hull=hullSurface();
  assert.ok(hull.triangles>85000);
  for(const [i,panel] of panels.entries()){
    const skin=hull.closest(panelPosition(i),2);
    assert.ok(Math.abs(skin.distance-soles)<.002&&skin.normal.dot(new Vector3().fromArray(panel.axis))>.99);
    let s=flight(i);gotoPanel(s,i);
    const p=s.hullWalk,used=lineUsed(p);
    const up=new Vector3(0,1,0).applyQuaternion(suitAttitude(p));
    assert.ok(up.dot(skin.normal)>.96,[i,...up.toArray()].join());
    assert.ok(hullAction(s,'use'));tick(s,93);
    s=restore(s);tick(s,89);
    assert.equal(s.shipLife.panels,1<<i);
    assert.equal(s.hullWalk.check,null);
    let name;
    assert.ok(hullAction(s,'use',undefined,part=>{name=part;return 'Terminé';}));
    assert.equal(name,panel.part);
    assert.equal(s.shipLife.patches,1);
    if(i===0){
      assert.ok(s.hullWalk.y< -139);
      const forward=new Vector3(0,0,-1).applyQuaternion(suitAttitude(s.hullWalk));
      const from=new Vector3().copy(s.hullWalk);
      tick(s,60,{forward:1});
      const delta=new Vector3().copy(s.hullWalk).sub(from);
      assert.ok(delta.dot(forward)>2.6&&s.hullWalk.boots&&validHullWalk(s));
      assert.ok(!hull.clear(p,{x:0,y:1.31,z:0},.8));
    }
    s=restore(s);hullAction(s,'reel');
    let min=Infinity,air=0;
    for(let n=0;n<3500&&s.hullWalk;n++){
      const before=lineUsed(s.hullWalk);air=s.hullWalk.air;
      if(n%293===0)s=restore(s);
      if(n%3===0)min=Math.min(min,hull.closest(s.hullWalk)?.distance??2);
      step(s,{...neutral(),lift:-1,forward:1});
      if(s.hullWalk)assert.ok(lineUsed(s.hullWalk)<before);
    }
    assert.ok(min>.92&&air>8);
    assert.equal(s.hullWalk,undefined);
    assert.equal(restore(s).shipLife.pressure,0);
    t.diagnostic(panel.name+' · '+used.toFixed(2)+' m, air au retour '+air.toFixed(1)+' s');
  }
});
test('la réserve déclenche le rappel, même sur une prise et après intervention interrompue',()=>{
  let s=flight();gotoPanel(s,0);
  assert.ok(hullAction(s,'use'));tick(s,30);tick(s,5,{right:1});
  assert.equal(s.hullWalk.check,null);assert.equal(s.shipLife.panels,undefined);
  hullAction(s,'boots');hullAction(s,'steady');
  const p=s.hullWalk,air=diveReserve(p);
  assert.ok(air>30);
  p.air=air+.02;tick(s,3);
  assert.ok(p.reel&&!p.boots&&validHullWalk(s));
  s=restore(s);
  for(let n=0;n<3000&&s.hullWalk;n++){
    assert.ok(s.hullWalk.air>7.93);
    step(s,neutral());
  }
  assert.equal(s.hullWalk,undefined);
});
test('chocs rapides sur le rideau et le pont, refus de cordages falsifiés et de prises hors coque',()=>{
  const s=flight(),p=s.hullWalk;
  s.pitch=0;
  for(let i=0;i<60;i++)moveOnHull(s,{...neutral(),lift:-1},.05);
  assert.ok(p.y>1.23&&validHullWalk(s));
  assert.ok(hullSurface().closest({x:0,y:-75,z:-133}).distance<.7);
  for(const delta of [{target:7},{attitude:[0,0,0,0]},{attitude:[0,0,0,1,0]},{trail:[[0,-139,1]]},
    {trail:[[0,1.31,0]]},{trail:[[0,0,0],[1,1,1]]},{trail:Array(1158).fill([10,1,1])},{wrong:1}]){
    assert.throws(()=>restore({...s,hullWalk:{...p,dive:{...p.dive,...delta}}}));
  }
  assert.throws(()=>restore({...s,hullWalk:{...p,rail:{side:1,tow:false,medic:0}}}));
  assert.throws(()=>restore({...s,shipLife:{...s.shipLife,panels:128}}));
  assert.ok(hullAction(s,'use'));assert.equal(p.dive,undefined);
  assert.ok(p.boots&&validHullWalk(s));
});
test('caméra et corps sous le blindage en vol, dans les deux perspectives et dans le repère du vaisseau',()=>{
  const s=flight();gotoPanel(s,0);
  const carrier=new Carrier(),view=new HullWalkView(carrier.root.getObjectByName('carrier-hull')),c=new PerspectiveCamera();
  const turn=new Quaternion().setFromAxisAngle(new Vector3(1,-2,.7).normalize(),1.15);
  try{
    for(const third of [false,true]){
      s.third=third;s.pitch=-.2;
      view.update(s,c,turn);
      const actor=view.root.children.find(child=>child.name==='eva-scout');
      assert.equal(actor.visible,third);
      assert.ok(new Vector3(0,1,0).applyQuaternion(actor.quaternion).y<-.95);
      const eye=c.position.clone().applyQuaternion(turn.clone().invert()).sub(view.root.position);
      assert.ok(eye.y< -140&&hullSurface().clear(eye,s.hullWalk,.2));
      assert.ok(view.root.getObjectByName('Grande longe').count>2);
    }
  }finally{carrier.dispose();view.dispose();}
});

test('registre initial copié dans sa seule partie, coque, renfort et import portatif atomiques',async()=>{
  const s=flight(),other=aboard(),id=s.manifest.hull;
  const legacy={version:1,ships:{[id]:{...wholeShip(),port:23},[CLAN_SHIP]:{...wholeShip(),keel:12}}};
  const old=JSON.stringify(legacy),store={getItem:()=>old,setItem(){assert.fail('registre partagé réécrit');}};
  const session=new StarDamageSession(store),slots=createSpeeStore('avarie-21');
  session.bind(s,true);
  assert.deepEqual(s.shipDamage,legacy);
  assert.equal(session.home(),false);
  assert.equal(session.parts.keel,12);
  gotoPanel(s,0);
  assert.ok(hullAction(s,'use'));tick(s,182);
  const bytes=await slots.exportSave(s),copy=(await slots.previewImport(bytes)).state;
  assert.equal(copy.shipDamage.ships[CLAN_SHIP].keel,12);
  assert.equal(copy.shipLife.patches,2);
  assert.ok(hullAction(s,'use',session.clanPart,part=>session.reinforceClan(part,true)));
  assert.equal(session.parts.keel,100);assert.equal(session.home(),false);
  assert.deepEqual(s.shipDamage.ships,{[id]:legacy.ships[id]});
  assert.equal(s.shipLife.patches,1);
  assert.equal(s.shipLife.repairs,1);
  assert.ok(session.persist());
  const repaired=(await slots.previewImport(await slots.exportSave(s))).state;
  assert.deepEqual(repaired.shipDamage.ships,{[id]:legacy.ships[id]});
  assert.equal(repaired.shipLife.patches,1);
  session.bind(other);assert.deepEqual(other.shipDamage.ships,{});
  session.guard(3000,true);
  assert.ok(other.shipDamage.ships[CLAN_SHIP].eyes<100);
  session.bind(copy);assert.equal(session.parts.keel,12);
  session.ship=id;assert.equal(session.parts.port,23);
  assert.equal(session.home(),false);
  session.bind(s,true);assert.equal(session.parts.keel,100);
  assert.ok(session.persist());
  assert.deepEqual(JSON.parse(old),legacy);
  const bad={...s.shipDamage};
  for(const ships of [{[id]:wholeShip()},{zzz:legacy.ships[id]},{[id]:{...wholeShip(),keel:-1}},
    {[id]:{...wholeShip(),keel:1.9}},{[id]:{...wholeShip(),bad:0}},[]])
    assert.throws(()=>restore({...s,shipDamage:{...bad,ships}}));
  assert.throws(()=>restore({...s,shipDamage:{...bad,version:2}}));
});

test('la poussée du scaphandre éjecte dans le sens opposé, silence des jets en dérive',()=>{
  const s=flight(),p=s.hullWalk,view=new HullWalkView(),c=new PerspectiveCamera();
  s.third=true;s.pitch=0;
  try{
    tick(s,25,{lift:1});
    view.update(s,c,new Quaternion());
    const jets=view.root.getObjectByName('Jets de combinaison');
    assert.ok(jets.count>=2);
    function expectForce(direction){
      view.root.updateMatrixWorld(true);
      const exhaust=new Vector3();
      for(let i=0;i<jets.count;i++){
        const matrix=jets.matrixWorld.clone();
        jets.getMatrixAt(i,matrix);matrix.premultiply(jets.matrixWorld);
        const impulse=new Vector3().setFromMatrixColumn(matrix,1);
        assert.ok(impulse.dot(direction)<0,'une tuyère pousse à contresens');
        exhaust.add(impulse);
      }
      assert.ok(exhaust.normalize().dot(direction)<-.999,exhaust.toArray().join(','));
    }
    expectForce(new Vector3(0,1,0));
    tick(s,20);view.update(s,c,new Quaternion());
    assert.equal(jets.count,0);assert.ok(speedOf(p)>1);
    hullAction(s,'steady');s.yaw=Math.PI/2;
    tick(s,15,{forward:1});view.update(s,c,new Quaternion());
    assert.ok(jets.count>0);
    expectForce(new Vector3(1,0,0));
    hullAction(s,'steady');
    assert.equal(speedOf(p),0);
  }finally{view.dispose();}
});
