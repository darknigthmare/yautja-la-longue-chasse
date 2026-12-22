import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {runInThisContext} from 'node:vm';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game',import.meta.url)),contents:`
    export {flagshipHulls,FLAGSHIP_HULL_IDS} from './systems/flagshipHulls';
    export {act,step,neutral,createSpeeState,isSpeeState,prepareHangarHull} from './spee/simulation';
    export {createSpeeStore,migrateSpeeState} from './spee/storage';
    export {expeditionHull} from './spee/hull';
    export {createShip,setShipFlying} from './spee/models';
    export {Deployment} from './spee/Deployment';
    export {TransitView} from './spee/TransitView';
    export {PilotSeat,mounting} from './spee/PilotSeat';
    export {PlanetActors} from './spee/PlanetRig';
    export {supportPlane,landingPad} from './spee/planetFlight';
    export {advanceGeo} from './spee/planetGeodesy';
    export {surfaceHeight} from './spee/planetSurface';
    export {tangent} from './spee/planetGrid';
    export {Hangar,hangarBlocked} from './spee/Hangar';
    export {bayPose,BAY_CLEARANCE,SILL_Z,crossing} from './spee/launch';
    export {bayLimits} from './spee/bayPilot';
    export {dockingPose,dockingCamera} from './spee/docking';
    export {Matrix4,PerspectiveCamera,Vector3,Scene} from 'three';
  `},bundle:true,format:'iife',globalName:'selection',platform:'node',write:false,
});
const {flagshipHulls,FLAGSHIP_HULL_IDS,expeditionHull,createSpeeState,isSpeeState,prepareHangarHull,act,step,neutral,
  createSpeeStore,migrateSpeeState,createShip,setShipFlying,Deployment,TransitView,PilotSeat,mounting,
  PlanetActors,supportPlane,landingPad,advanceGeo,surfaceHeight,tangent,Hangar,hangarBlocked,
  bayPose,BAY_CLEARANCE,SILL_Z,crossing,bayLimits,dockingPose,dockingCamera,Matrix4,PerspectiveCamera,Vector3,Scene}=
  runInThisContext(outputFiles[0].text+'\nselection',{filename:'spee-hull-selection.js'});
const [classic,wolf,feral,kwei]=FLAGSHIP_HULL_IDS;
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`);
const local=(spec,p)=>new Vector3(p.x,p.y+spec.dimensions.height/2,p.z);

function legacy(){
  const s=createSpeeState();
  s.time=137;s.physical=231;s.phase='orbit';s.ship.y=s.orbitHeight;
  s.reports=['monaco/survey'];s.version=1;s.manifest.hull='skiff-01';
  return s;
}

test('v1 : migration pure et idempotente, seules la version et la coque changent',()=>{
  const old=legacy(),original=structuredClone(old);
  Object.freeze(old.manifest);Object.freeze(old);
  assert.equal(isSpeeState(old),false);
  const current=migrateSpeeState(old);
  assert.deepEqual(old,original);
  assert.deepEqual(current,{...original,version:2,manifest:{...original.manifest,hull:classic}});
  assert.equal(migrateSpeeState(current),current);
  assert.ok(isSpeeState(current));
  for(const state of [null,{}, {...old,time:-1},{...old,manifest:null},
    {...old,manifest:{...old.manifest,hull:classic}}, {...old,manifest:{...old.manifest,extra:1}},
    {...old,version:2},{...current,manifest:{...current.manifest,hull:'absent'}},
    {...current,manifest:{...current.manifest,cargo:'absent'}}]){
    assert.throws(()=>migrateSpeeState(state),/invalides/);
  }
});

// Rebuild an authentic portable envelope for each version (no test-only
// decoder or bypass of the real digest, shape, size and owner checks).
async function archive(payload){
  const body=JSON.parse(await createSpeeStore().exportSave(createSpeeState()));
  delete body.sha256;
  body.payload=payload;body.activeGameSeconds=payload.time;
  const text=JSON.stringify(body,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v);
  return JSON.stringify({...body,sha256:createHash('sha256').update(text).digest('hex')});
}

test('emplacement : lecture v1 sans écriture, rotation normale, version future protégée même après échec du chargement',async t=>{
  const old=await archive(legacy());
  const future=await archive({...createSpeeState(kwei),version:3});
  let row={current:old,previous:null},writes=0;
  // Minimal asynchronous IDB request surface; the actual CAS and backup
  // rotation are the ones in storage.ts. Missing delete/clear must fail.
  const previous=Object.getOwnPropertyDescriptor(globalThis,'indexedDB');
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'indexedDB',previous);else delete globalThis.indexedDB;});
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,value:{open(name){
    assert.equal(name,'yautja.spee');
    const req={result:{close(){},transaction(){
      const tx={objectStore(){return {
        get(){const read={result:structuredClone(row)};queueMicrotask(()=>{read.onsuccess?.();tx.oncomplete();});return read;},
        put(next){row=next;writes++;},
      };}};
      return tx;
    }}};
    queueMicrotask(()=>req.onsuccess());return req;
  }}});
  const store=createSpeeStore(),state=await store.load();
  assert.equal(state.manifest.hull,classic);
  assert.equal((await store.previewImport(old)).migrated,true);
  assert.equal(writes,0);assert.equal(row.current,old);
  await store.save(state);
  assert.equal(writes,1);assert.equal(row.previous,old);
  assert.equal(JSON.parse(row.current).payload.version,2);
  row={current:future,previous:old};
  await assert.rejects(store.save(state),/changé/);
  await assert.rejects(store.load(),/ersion/);
  await assert.rejects(store.previewImport(future),/ersion/);
  await assert.rejects(store.save(createSpeeState()),/changé/);
  assert.equal(writes,1);assert.deepEqual(row,{current:future,previous:old});
});

test('lecture du seul fichier de chasseur actif, sans adoption ni écriture',async()=>{
  const bundle=await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game',import.meta.url)),contents:`
    export {defaultSave} from './save';
    export {SHIP_PROGRESSION_VERSION,SHIP_PROGRESSION_STORAGE_KEY} from './systems/progression';
    export {islesSelectedShipV268} from './isles/islesHunterLoadoutV268';
  `},bundle:true,format:'iife',platform:'node',globalName:'fleetReader',write:false});
  const {defaultSave,SHIP_PROGRESSION_VERSION,SHIP_PROGRESSION_STORAGE_KEY,islesSelectedShipV268}=
    runInThisContext(bundle.outputFiles[0].text+'\nfleetReader',{filename:'spee-fleet.js'});
  const save=defaultSave(),before=structuredClone(save);
  const sidecar={version:SHIP_PROGRESSION_VERSION,ownerSaveCreatedAt:save.createdAt,selectedShipId:feral,
    unlockedShipIds:[classic,feral],updatedAt:save.updatedAt};
  const writes=[];
  for(const [data,expected] of [[sidecar,feral],[null,classic],[{...sidecar,ownerSaveCreatedAt:'autre'},classic],
    [{...sidecar,version:SHIP_PROGRESSION_VERSION+1},classic],[{...sidecar,unlockedShipIds:[classic]},classic]]){
    const reads=[];
    const selected=islesSelectedShipV268(save,{getItem:key=>{reads.push(key);return data&&JSON.stringify(data);},
      setItem:key=>writes.push(key),removeItem:key=>writes.push(key)});
    assert.equal(createSpeeState(selected).manifest.hull,expected);
    assert.deepEqual(reads,[SHIP_PROGRESSION_STORAGE_KEY]);
  }
  assert.deepEqual(writes,[]);assert.deepEqual(save,before);
});

test('sélection fermée, indépendante du catalogue élargi et limitée au prochain départ du hangar',async()=>{
  for(const model of [undefined,{}, {manifest:{}},{manifest:{hull:'absent'}}])
    assert.equal(expeditionHull(model).id,classic);
  assert.equal(isSpeeState({...createSpeeState(),manifest:undefined}),false);
  for(const other of [null,undefined,'','skiff-01','prototype','avp-predator-mothership',{},123])
    assert.equal(createSpeeState(other).manifest.hull,classic);
  const store=createSpeeStore();
  for(const id of FLAGSHIP_HULL_IDS){
    const state=createSpeeState(id);
    assert.equal(state.manifest.hull,id);
    assert.deepEqual((await store.previewImport(await store.exportSave(state))).state,state);
  }
  for(const phase of ['cockpit','launch','docking','space','flight','orbit','landed','foot']){
    const inProgress={...createSpeeState(wolf),phase};
    prepareHangarHull(inProgress,kwei);
    assert.equal(inProgress.manifest.hull,wolf,phase);
  }
  const s=createSpeeState(wolf);
  for(let i=0;i<240;i++)step(s,{...neutral(),forward:1});
  act(s,'interact');assert.equal(s.phase,'cockpit');
  prepareHangarHull(s,kwei);assert.equal(s.manifest.hull,wolf);
  act(s,'interact');step(s,neutral());assert.equal(s.phase,'launch');
  const resumed=(await store.previewImport(await store.exportSave(s))).state;
  prepareHangarHull(resumed,feral);assert.deepEqual(resumed,s);
  const back=createSpeeState(wolf);back.visited=true;
  prepareHangarHull(back,feral);assert.equal(back.manifest.hull,wolf);
  act(back,'interact');assert.equal(back.visited,false);
  prepareHangarHull(back,feral);assert.equal(back.manifest.hull,feral);
  assert.ok(back.reports.length&&isSpeeState(back));
  back.player={x:6,y:0,z:1};prepareHangarHull(back,kwei);
  assert.ok(isSpeeState(back));
});

for(const spec of flagshipHulls()){
  const {id,anchors}=spec;
  test(`${id} : les panaches, lampes, impacts et cônes de transit viennent des lèvres`,t=>{
    const model=createShip(false,spec),scene=new Scene(),drive=new Deployment(scene);
    const transit=new TransitView({},spec);
    t.after(()=>{drive.dispose();transit.dispose();});
    model.position.set(4,1.4,-7);model.rotation.y=.92;
    const jets=scene.getObjectByName('exhaust'),matrix=new Matrix4(),v=new Vector3();
    assert.equal(transit.jets.length,anchors.thrusters.length);
    for(const gear of [0,.5,1]){
      setShipFlying(model,true,false,true,{gear,door:0,ramp:0},.87);
      const dust=gear===1?{x:4,y:0,z:-7}:undefined;
      drive.update({time:1,ship:{model,thrust:1,cruise:1},dust});
      const sources=anchors.thrusters.map(p=>model.localToWorld(local(spec,p)));
      const hits=new Set();
      for(let i=0;i<jets.count;i++){
        jets.getMatrixAt(i,matrix);v.setFromMatrixPosition(matrix);
        const index=sources.findIndex(a=>a.distanceTo(v)<1e-5);
        assert.notEqual(index,-1,'pas de jet fantôme');hits.add(index);
        if(id===feral||id===kwei&&index>=2){
          const tilt=id===feral?gear*Math.PI/2:Math.PI/2;
          near(v.setFromMatrixColumn(matrix,1).normalize().y,-Math.sin(tilt));
        }
      }
      assert.equal(hits.size,sources.length);
      for(const [i,p] of sources.entries()){
        const light=scene.getObjectByName('engine-light-'+i);
        assert.ok(light.intensity>0);near(light.position.distanceTo(p),0);
        const cone=transit.jets[i];
        near(cone.getWorldPosition(v).distanceTo(local(spec,anchors.thrusters[i])),0);
      }
      if(dust){
        assert.ok(scene.getObjectByName('surface-dust').visible);
        assert.equal(drive.impactCount,id===kwei?2:sources.length);
        for(let i=0;i<drive.impactCount;i++){
          const hit=drive.impacts[i].clone().add(dust);
          near(hit.y,0);
          assert.ok(sources.some(p=>Math.hypot(hit.x-p.x,hit.z-p.z)<1.4));
        }
      }
    }
  });

  test(`${id} : siège, œil dans la section locale et sortie de cabine réversible`,()=>{
    const model=createShip(false,spec),seat=new PilotSeat(model,spec);
    const eye=local(spec,anchors.pilotEye),base=local(spec,anchors.pilotSeat);
    const sections=spec.silhouette.sections,i=sections.findIndex(s=>s.z>=eye.z);
    const a=sections[i-1],b=sections[i],f=(eye.z-a.z)/(b.z-a.z);
    const at=k=>a[k]+(b[k]-a[k])*f;
    for(const aspect of [.46,16/9]){
      seat.update(true,true,aspect,.5,.13,0);
      const m=mounting(1,.35,1,seat.eye);
      near(new Vector3(m.x,m.eye,m.z+.145*m.sit).distanceTo(eye),0);
      const y=m.eye-spec.dimensions.height/2;
      assert.ok(y<at('top')&&y>at('bottom')&&Math.abs(m.x)<at('halfWidth'));
      const pad=model.getObjectByName('pilot-cushion');
      near(pad.localToWorld(new Vector3(0,1,0)).distanceTo(base),0);
      assert.ok(model.getObjectByName('pilot-canopy').visible);
      seat.update(false,false,aspect,0,0,0);
      assert.ok(model.getObjectByName('cockpit-viewport').visible);
    }
  });

  test(`${id} : ${anchors.landingPads.length} appuis, plan exact et semelles sur le relief`,t=>{
    const pads=anchors.landingPads,probes=[];
    const plane=supportPlane(pads,(x,z)=>{probes.push([x,z]);return 104+.03*x-.1*z;});
    assert.deepEqual(probes,pads.map(p=>[p.x,p.z]));
    near(plane.height,104);near(plane.dx,.03);near(plane.dz,-.1);near(plane.residual,0);
    const ship={lat:48.608,lon:2.331,heading:.41};
    assert.equal(landingPad(ship,false,spec).block,null);
    const foot=advanceGeo(ship,ship.heading+Math.PI,9),rig=new PlanetActors(spec);
    t.after(()=>rig.dispose());
    const camera=new PerspectiveCamera(64,1,.04,3000);
    const altitude=surfaceHeight(foot.lat,foot.lon);
    rig.update({...foot,ship,time:1,dt:.016,speed:0,altitude,agl:0,onFoot:true,third:true,
      mask:true,cloak:false,thermal:false,jd:2451545,pitch:0},new Vector3(0,1,0),camera);
    const project=tangent(foot.lat,foot.lon).project;
    const gear=rig.ship.getObjectByName('landing-gear'),vertices=gear.children[0].geometry.attributes.position;
    for(const {x,z} of pads){
      let y=Infinity;
      for(let i=0;i<vertices.count;i++)if(Math.abs(x-vertices.getX(i))<.31&&Math.abs(z-vertices.getZ(i))<.46)y=Math.min(y,vertices.getY(i));
      assert.ok(Math.abs(y)<=.2);
      const p=gear.localToWorld(new Vector3(x,y,z));
      near(p.y,project(p.x,p.z).y,.001);
    }
  });

  test(`${id} : passage du seuil, demi-tour, prise des patins et départ sans toucher les montants`,t=>{
    const model=createShip(false,spec),hangar=new Hangar(new Scene(),{},spec);
    const {sections}=spec.silhouette;
    assert.equal(crossing(-sections[0].z+.01,spec),'before');
    assert.equal(crossing(-sections[0].z-.01,spec),'inside');
    assert.equal(crossing(-sections.at(-1).z+.01,spec),'inside');
    assert.equal(crossing(-sections.at(-1).z-.01,spec),'clear');
    t.after(()=>hangar.dispose());
    const v=new Vector3(),matrix=new Matrix4(),view=new Matrix4(),c=new PerspectiveCamera(64,.46,.04,2200);
    let lower=Infinity,span=0,diagonal=0,sweep=0,ndc=0;
    function measure(p,lens){
      model.position.set(p.x,p.y,p.z);model.rotation.set(p.pitch,p.yaw??0,p.roll??0,'YXZ');
      setShipFlying(model,p.power>0,false,true,p,3);
      model.updateMatrixWorld(true);
      if(lens){
        c.position.set(lens.x,lens.y,lens.z);c.lookAt(lens.lookX,lens.lookY,lens.lookZ);
        c.fov=lens.fov;c.updateProjectionMatrix();c.updateMatrixWorld(true);
        view.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
      }
      model.traverseVisible(o=>{
        if(!o.isMesh)return;
        const attr=o.geometry.attributes.position;
        matrix.copy(o.matrixWorld);
        for(let i=0;i<attr.count;i++){
          v.fromBufferAttribute(attr,i).applyMatrix4(matrix);
          if(v.z>SILL_Z-1&&v.z<SILL_Z+1.8){
            lower=Math.min(lower,v.y);span=Math.max(span,Math.abs(v.x));
            diagonal=Math.max(diagonal,v.y+Math.abs(v.x)*.821);
          }
          if(v.z>SILL_Z)sweep=Math.max(sweep,Math.abs(v.x));
          if(lens){v.applyMatrix4(view);ndc=Math.max(ndc,Math.abs(v.x),Math.abs(v.y));}
        }
      });
    }
    for(let i=0;i<=240;i++){
      const u=i/240,p=dockingPose(u),q=bayPose(u);
      if(p.z>-28)measure(p,dockingCamera(u,c.aspect,undefined,spec));
      if(q.z>-28)measure(q);
    }
    for(let z=-22;z<-3.25;z+=.65){
      const l=bayLimits(z);
      for(const sign of [-1,1])measure({x:l.x,y:BAY_CLEARANCE+sign*l.y,z,yaw:Math.PI-l.yaw,
        pitch:sign*l.pitch,roll:sign*l.roll,gear:0,ramp:0,door:0,power:1});
    }
    t.diagnostic(`seuil min y=${lower.toFixed(3)} |x|=${span.toFixed(3)} diagonale=${diagonal.toFixed(3)} rayon balayé=${sweep.toFixed(3)} NDC=${ndc.toFixed(3)}`);
    // Hangar.berth : seuil à .92, chant à 7.74, poutres inclinées de
    // (7.62,7.70) à (4,10.67), premier rail latéral à |x|=9.34.
    assert.ok(lower>.92&&span<7.74&&diagonal<12.9&&sweep<9.34&&ndc<1);
    for(let z=.64;z<17;z+=.11)assert.ok(!hangarBlocked(0,z,spec));
    assert.ok(hangarBlocked(spec.dimensions.beam/2,0,spec));
    hangar.departure(0,1,false,1);
    for(const {x,z} of anchors.landingPads){
      const side=Math.sign(x)||1;
      const points=hangar.root.getObjectByName('skid-chocks-'+side).children[0].geometry.attributes.position;
      let lip=false;
      for(let i=0;i<points.count;i++)if(Math.abs(points.getX(i)-x)<.29&&Math.abs(points.getZ(i)-z)<.4){
        assert.ok(points.getY(i)>.174);lip=true;
      }
      assert.ok(lip,'mâchoire au-dessus de chaque patin');
    }
  });
}
