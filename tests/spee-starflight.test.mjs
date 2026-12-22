import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/starflight';
    export * from './app/game/spee/starCatalog';
    export {GALAXY_SYSTEM_REGISTRY} from './app/game/galaxyRegistry';
    export {newVoyage} from './app/game/spee/voyage';
    export {START_JD} from './app/game/spee/physics';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {STAR_SYSTEMS,starSystem,GALAXY_SYSTEM_REGISTRY,stellarPositions,START_JD,newVoyage,
  starInfo,starTarget,starCommand,starLook,newStarflight,stepStarflight,validStarFlight,
  V,norm,add,mul,sub}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:false};
const home=skiff=>newVoyage({lat:43.72,lon:7.42,heading:1.55,altitude:408000,east:28,north:0,up:0,pitch:.1},START_JD,skiff);
const clone=f=>JSON.parse(JSON.stringify(f));
const near=(x,y,tol=.005)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
function enter(id='system-nivalis',skiff=false){
  const f=newStarflight(home(skiff),id);
  stepStarflight(f,idle,8);
  assert.equal(f.mode,'coast');
  assert.match(f.warning,/^Arrivée/);
  assert.ok(validStarFlight(clone(f)));
  return f;
}
test('all local systems, sector memberships, catalogue names and satellite parents survive the projection',()=>{
  assert.equal(STAR_SYSTEMS.length,18);
  assert.equal(new Set(STAR_SYSTEMS.map(s=>s.sector)).size,7);
  const bodies=STAR_SYSTEMS.flatMap(s=>s.bodies);
  assert.equal(new Set(bodies.map(b=>b.id)).size,92);
  assert.equal(bodies.filter(b=>b.kind==='station').length,13);
  for(const s of STAR_SYSTEMS){
    const src=GALAXY_SYSTEM_REGISTRY.find(g=>g.id===s.id);
    assert.equal(s.starName,src.starName);
    assert.equal(s.starClass,src.starClass);
    assert.ok(Object.isFrozen(s)&&Object.isFrozen(s.bodies));
    for(const b of s.bodies){
      const entry=src.bodies.find(g=>g.id===b.id);
      assert.equal(b.name,entry.name);
      assert.equal(b.kind,entry.type);
      if(b.kind==='moon')assert.equal(b.parentId,entry.orbitalMotion.parentBodyId);
      assert.ok(b.axis>0&&b.mass>0&&b.radius>0&&b.eccentricity>=0&&b.eccentricity<1);
    }
  }
});

test('each ellipse closes relative to its parent, the Vardos binary has a common barycentre',()=>{
  for(const system of STAR_SYSTEMS){
    const local=(b,t)=>{
      const points=stellarPositions(system,t);
      return sub(points.get(b.id),b.parentId?points.get(b.parentId):V());
    };
    for(const b of system.bodies){
      const p=local(b,0);
      assert.ok(norm(p)<=b.axis*(1+b.eccentricity)+.01);
      assert.ok(norm(p)>=b.axis*(1-b.eccentricity)-.01);
      near(norm(sub(p,local(b,Math.abs(b.period)))),0);
    }
  }
  const s=starSystem('system-vardos'),[a,b]=s.suns,at=stellarPositions(s,2455);
  const centre=mul(add(mul(at.get(a.id),a.mass),at.get(b.id),b.mass),1/(a.mass+b.mass));
  near(norm(centre),0);
});

test('148 out-and-back paths for both hulls, with saved legs and station capture',()=>{
  let paths=0;
  for(const s of STAR_SYSTEMS)for(const skiff of [true,false]){
    const initial=enter(s.id,skiff);
    const port=starInfo(initial).station;
    if(port){
      assert.ok(starCommand(initial,'dock'),s.name);
      stepStarflight(initial,idle,5);
      assert.equal(initial.mode,'docked');
      assert.ok(validStarFlight(clone(initial)));
      assert.ok(starCommand(initial,'dock'));
      stepStarflight(initial,idle,.3);
    }
    for(const to of s.bodies){
      if(to.id===s.entry)continue;
      let f=clone(initial);
      for(const id of [to.id,s.entry]){
        assert.ok(starTarget(f,id));
        assert.ok(starCommand(f,'jump'),id+' '+f.warning);
        const t=f.leg.duration;
        stepStarflight(f,idle,t*.33);
        f=clone(f);
        assert.ok(validStarFlight(f),id+' en transit');
        stepStarflight(f,idle,Math.ceil(t)+.3-t*.33);
        assert.equal(f.mode,'coast');
        assert.match(f.warning,/^Arrivée/,id+' '+f.warning);
        assert.ok(validStarFlight(f),id);
        assert.equal(starInfo(f).target.id,id);
      }
      if(port)assert.ok(starInfo(f).canDock,to.id);
      paths++;
    }
  }
  assert.equal(paths,148);
});

test('transit supports steering, reversal and cancellation without moving the solar record',()=>{
  const solar=home(true),snapshot=clone(solar);
  assert.equal(newStarflight(solar,'not-a-system'),null);
  assert.equal(newStarflight({...solar,charge:18},'system-nivalis'),null);
  const f=newStarflight(solar,'system-nivalis',58213);
  assert.equal(f.charge,72);
  assert.equal(starInfo(f).target.id,'station-boreal-outpost');
  assert.equal(starTarget(f,'planet-nivalis-k'),false);
  const aim=f.forward;
  stepStarflight(f,{...idle,roll:1,right:1,pitch:-.5},3.5);
  assert.ok(norm(sub(aim,f.forward))>.5);
  near(starInfo(f).progress,.5);
  assert.ok(validStarFlight(clone(f)));
  assert.ok(starCommand(f,'return'));
  assert.ok(starInfo(f).returning);
  assert.equal(stepStarflight(f,idle,3.5),'solar');
  assert.deepEqual(solar,snapshot);
  const vessel=enter();
  const prior=vessel.charge;
  assert.ok(starCommand(vessel,'return'));
  assert.equal(vessel.charge,prior-14);
  assert.equal(stepStarflight(vessel,idle,6),'solar');
});

test('traffic yields to a close pilot and remains deterministic across JSON restoration',()=>{
  const f=enter();
  assert.equal(starInfo(f).traffic.length,4);
  f.position=add(f.contacts[0].position,V(1),92);
  const g=clone(f);
  for(const flight of [f,g]){
    stepStarflight(flight,idle,.05);
    assert.equal(flight.contacts[0].state,'yield');
    stepStarflight(flight,idle,8);
    assert.ok(validStarFlight(flight));
  }
  assert.deepEqual(g,f);
});

test('docking requires low relative speed and line of sight, recharges, and locks target changes',()=>{
  const f=enter();
  starLook(f,Math.PI,0);
  assert.equal(starCommand(f,'dock'),false);
  starLook(f,-Math.PI,0);
  f.velocity=V(40);
  assert.equal(starCommand(f,'dock'),false);
  starCommand(f,'brake');
  stepStarflight(f,idle,2);
  assert.ok(starCommand(f,'dock'));
  const r=starInfo(f).range;
  assert.equal(starTarget(f,'planet-nivalis-k'),false);
  assert.equal(starCommand(f,'return'),false);
  stepStarflight(f,idle,5);
  assert.equal(f.charge,100);
  assert.ok(starInfo(f).range<r);
  assert.equal(starCommand(f,'dock'),true);
  assert.equal(f.mode,'coast');
  assert.ok(norm(f.velocity)>0);
});

test('pilot correction has a physical offset, interruption and boost keep manual control',()=>{
  const f=enter();
  assert.ok(starTarget(f,'giant-boreal'));
  assert.ok(starCommand(f,'jump'));
  stepStarflight(f,idle,f.leg.duration*.5);
  const corrected=clone(f);
  stepStarflight(corrected,{...idle,yaw:1},f.leg.duration*.5);
  assert.match(corrected.warning,/hors trajectoire/);
  const here=f.position,charge=f.charge;
  assert.ok(starCommand(f,'jump'));
  assert.equal(f.mode,'coast');
  assert.deepEqual(f.position,here);
  assert.equal(f.charge,charge);
  assert.ok(starCommand(f,'boost'));
  stepStarflight(f,idle,.2);
  assert.ok(starInfo(f).speed>100);
  assert.ok(f.charge<charge);
});

test('swept safety envelope intercepts the station and rejects invalid snapshots',()=>{
  const f=enter();
  f.velocity=mul(f.forward,3e6);
  stepStarflight(f,idle,.05);
  assert.match(f.warning,/Garde/);
  assert.ok(norm(f.position)>570);
  assert.equal(norm(f.velocity),0);
  for(const edit of [{up:f.forward},{systemId:'missing'},{target:'constructor'},{position:V(Infinity)},
    {charge:101},{contacts:[]},{version:'other'},{mode:'jump'},{extra:true},{time:-1}]){
    assert.equal(validStarFlight({...f,...edit}),false);
  }
  const bad=clone(f);
  bad.contacts[0].id='changed';
  assert.equal(validStarFlight(bad),false);
  const flight=newStarflight(home(true),'system-nivalis');
  flight.leg.offset=V(1e12,0,0);
  assert.equal(validStarFlight(flight),false);
});

test('hand-flown capture switches the moving frame without requiring a second jump',()=>{
  const f=enter();
  starTarget(f,'planet-nivalis-k');
  starCommand(f,'jump');
  stepStarflight(f,idle,f.leg.duration);
  starTarget(f,'station-boreal-outpost');
  const at=t=>{
    const coordinates=stellarPositions(starSystem(f.systemId),t);
    return sub(coordinates.get(f.target),coordinates.get(f.anchor));
  };
  f.position=add(at(f.time),V(1100,0,0));
  f.velocity=sub(at(f.time+1),at(f.time));
  f.forward=V(-1,0,0);f.up=V(0,1,0);
  stepStarflight(f,idle,.02);
  assert.equal(f.anchor,f.target);
  assert.ok(starInfo(f).canDock);
  assert.ok(starCommand(f,'dock'));
  assert.ok(validStarFlight(clone(f)));
});
