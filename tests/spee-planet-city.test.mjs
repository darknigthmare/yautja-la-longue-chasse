import test from 'node:test';
import assert from 'node:assert/strict';
import {OSM_SITES,geoToENU,MONACO} from '../app/game/spee/geo.ts';
import {cityIndexes,citySurveys,cityDistrict,cityRoof,cityPaving,streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {localRegions,osmRegion} from '../app/game/spee/osm.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
import {GroundCover} from '../app/game/spee/planetCover.ts';
import {tangent} from '../app/game/spee/planetGrid.ts';
import {districtFacade,facadeSteps} from '../app/game/spee/cityArchitecture.ts';
import {START_JD} from '../app/game/spee/physics.ts';

function settle(city,frame) {
  const {stats}=city;
  for(let i=0;i<800;i++){
    const count=stats.built;
    city.update(frame);
    assert.ok(stats.steps<=stats.maxSteps&&stats.built-count<=3);
    assert.ok(stats.resident<=stats.maximum&&stats.bytes<=stats.budget);
    if(!stats.queued)return;
  }
  assert.fail('city work did not settle');
}

const sample={lon:9.5,lat:24.3,agl:80,jd:START_JD,thermal:false};
const shell=[[9.4996,24.2996],[9.5004,24.2996],[9.5004,24.3004],[9.4996,24.3004]];
const court=[[9.4999,24.2999],[9.4999,24.3001],[9.5001,24.3001],[9.5001,24.2999]];
function sector(id,height=15){
  return {id,name:'Quartier '+id,bounds:[9.499,24.299,9.501,24.301],origin:[9.5,24.3],
    buildings:[{id:'house',height,ring:shell,holes:[court]}],parks:[],water:[],trees:[],
    roads:[{id:'street',kind:'primary',line:[[9.4992,24.2994],[9.5,24.2994],[9.5006,24.2992]],width:9}]};
}

test('All seven official charts share flight coordinates and the connected Riviera never duplicates clipped districts',()=>{
  const surveys=new Set();
  for(const p of OSM_SITES){
    assert.equal(cityDistrict(p.lat,p.lon),p.name);
    const nearby=citySurveys(p.lat,p.lon,1);
    assert.equal(nearby.length,1);
    const [data]=nearby;
    surveys.add(data);
    const {x,z}=data.locate(p.lat,p.lon);
    const {east,north}=geoToENU(p,{lat:data.lat,lon:data.lon,altitude:0});
    assert.ok(Math.hypot(x-east,z+north)<1e-5);
    assert.equal(cityRoof(p.lat,p.lon,9),null,p.name);
    const source=osmRegion({...p,id:data.id});
    const cells=[...data.cells.values()];
    assert.equal(cells.reduce((n,c)=>n+c.buildings.length,0),source.buildings.length);
    assert.ok(cells.some(c=>c.roads.length));
    const b=cells.find(c=>c.buildings.length).buildings[0];
    const [lon,lat]=b.record.ring[0];
    assert.ok(cityRoof(lat,lon,.02)>=b.record.height);
  }
  assert.equal(surveys.size,5);
  assert.equal(cityDistrict(0,0),null);
  assert.equal(cityRoof(0,0,9),null);
});

test('Local imports preserve holes and terrain-relative roofs. Disks and road joins are measured in metres',t=>{
  const data=sector('map-test');
  localRegions.set(data.id,data);
  t.after(()=>localRegions.delete(data.id));
  const top=Math.max(...shell.map(([lon,lat])=>surfaceHeight(lat,lon)))+15;
  assert.equal(cityDistrict(sample.lat,sample.lon),data.name);
  assert.equal(cityRoof(sample.lat,sample.lon,8),null,'courtyard');
  assert.equal(cityRoof(sample.lat,sample.lon,11),top,'gear touches the courtyard wall');
  assert.equal(cityRoof(sample.lat,9.50025),top);
  assert.equal(cityRoof(sample.lat,9.50045),null);
  assert.equal(cityRoof(sample.lat,9.50045,6),top,'wing reaches the outer wall');
  assert.ok(cityPaving(24.2994,9.5));
  assert.ok(cityPaving(sample.lat,9.50025));
  assert.ok(!cityPaving(sample.lat,sample.lon));
  const roads=[...citySurveys(sample.lat,sample.lon,0)[0].cells.values()].flatMap(c=>c.roads);
  assert.equal(roads.length,2);
  assert.deepEqual(roads[0].right,roads[1].left);
});

test('Tile replacement updates both the rendered cells and collisions, with permanent surveys taking precedence',t=>{
  const city=new PlanetCity();
  t.after(()=>{city.dispose();streamedRegions.delete('tile');localRegions.delete('map-test');});
  streamedRegions.set('tile',sector('tile'));
  settle(city,sample);
  const old=cityRoof(sample.lat,9.50025);
  assert.ok(old>0);
  assert.equal(city.stats.buildings,1);
  const mesh=city.root.getObjectByName('OSM · bâti');
  assert.ok(mesh);
  let disposed=0;
  mesh.geometry.addEventListener('dispose',()=>disposed++);
  streamedRegions.set('tile',sector('tile',25));
  settle(city,sample);
  assert.equal(disposed,1);
  assert.equal(cityRoof(sample.lat,9.50025),old+10);
  localRegions.set('map-test',sector('map-test'));
  settle(city,sample);
  assert.equal(city.stats.buildings,1);
  assert.equal(cityDistrict(sample.lat,sample.lon),'Quartier map-test');
  assert.equal(cityRoof(sample.lat,9.50025),old);
  localRegions.delete('map-test');
  streamedRegions.delete('tile');
  settle(city,sample);
  assert.equal(city.stats.bytes,0);
  assert.equal(city.root.children.length,0);
  assert.equal(cityRoof(sample.lat,9.50025),null);
});

test('Flight streams bounded mesh batches and retires geometry in orbit without disabling collision queries',()=>{
  const city=new PlanetCity();
  const here={...sample,lat:MONACO.lat,lon:MONACO.lon};
  const stats=city.stats;
  city.update(here);
  assert.ok(stats.queued>0&&stats.steps>0&&stats.steps<=stats.maxSteps&&stats.built<=3);
  settle(city,here);
  assert.ok(!stats.queued&&stats.buildings>1000&&stats.pieces>1000);
  const facade=city.root.getObjectByName('OSM · bâti');
  const roads=city.root.getObjectByName('OSM · voirie');
  assert.ok(roads.geometry.getAttribute('span').count>0);
  const count=stats.built;
  city.update({...here,thermal:true});
  assert.equal(stats.built,count);
  assert.equal(roads.material.emissive.getHex(),0x0b3247);
  assert.ok(facade.material.map&&facade.material.emissiveMap);
  const objects=[facade.geometry,roads.geometry,roads.material,facade.material.map,facade.material.emissiveMap];
  const disposed=[];
  for(const o of objects)o.addEventListener('dispose',()=>disposed.push(o));
  city.update({...here,agl:110000});
  assert.equal(stats.bytes,0);assert.equal(stats.resident,0);
  assert.equal(city.root.children.length,0);
  assert.equal(disposed.length,2);
  const [lon,lat]=osmRegion({...MONACO,id:'riviera'}).buildings[0].ring[0];
  assert.ok(cityRoof(lat,lon,.42)>0);
  city.dispose();
  assert.equal(disposed.length,objects.length);
});

test('A cold survey can be interrupted before its first draw without delaying collisions or reviving stale work',t=>{
  const city=new PlanetCity();
  t.after(()=>{city.dispose();streamedRegions.delete('cold');});
  const tile=sector('delayed');
  const source=tile.buildings[0];
  tile.buildings=Array.from({length:1600},(_,i)=>({...source,id:'b'+i,height:i===1599?84:15}));
  streamedRegions.set('cold',tile);

  const clock=t.mock.method(performance,'now',()=>50);
  city.update(sample);
  assert.equal(city.stats.steps,city.stats.maxSteps);
  assert.equal(city.stats.buildings,0);
  assert.ok(city.stats.queued>0);
  const roof=cityRoof(sample.lat,9.50025);
  assert.equal(roof,Math.max(...shell.map(([lon,lat])=>surfaceHeight(lat,lon)))+84);
  // Finish the texture, then interrupt an in-progress dense mesh.
  for(let i=0;i<5;i++)city.update(sample);
  assert.ok(city.stats.queued>0);
  assert.equal(city.stats.buildings,0);
  streamedRegions.set('cold',sector('new-site',9));
  clock.mock.restore();

  settle(city,sample);
  assert.equal(city.stats.buildings,1);
  assert.equal(cityRoof(sample.lat,9.50025),roof-75);
  assert.equal(city.root.children.length,1);
  assert.equal(city.root.children[0].name,'new-site');
  city.update({...sample,agl:8500});
  assert.equal(city.stats.bytes,0);
  assert.equal(city.stats.queued,0);
  assert.equal(city.stats.indexing,0);
  assert.equal(city.stats.painting,false);
});

test('Time-sliced facade maps preserve each illuminated pixel from the original mission renderer',()=>{
  const reference=districtFacade();
  const task=facadeSteps();
  let step=task.next(),count=0;
  while(!step.done){step=task.next();count++;}
  assert.ok(count>=64);
  const result=step.value;
  for(const key of ['map','emissiveMap']){
    assert.deepEqual(result[key].image.data,reference[key].image.data);
    reference[key].dispose();result[key].dispose();
  }
  reference.dispose();result.dispose();
});

test('The flight approach shows coarse shells, retains them during refinement and cancels in orbit',()=>{
  const city=new PlanetCity(),frame={...sample,lat:MONACO.lat,lon:MONACO.lon};
  settle(city,{...frame,agl:2400});
  const coarse=city.root.getObjectByName('OSM · bâti');
  assert.ok(coarse&&!coarse.material.map&&city.stats.pieces===0);
  const far=city.stats.built;
  city.update(frame);
  assert.ok(city.stats.queued>0&&city.stats.resident>0);
  city.update({...frame,agl:12000});
  assert.equal(city.root.children.length,0);
  assert.equal(city.stats.resident+city.stats.bytes+city.stats.queued,0);
  assert.ok(city.stats.built<=far+3);
  settle(city,frame);
  assert.ok(city.stats.pieces>0&&city.root.getObjectByName('OSM · bâti').material.map);
  city.dispose();
});

test('Cover reuses its buffers, shares wind material and respects newly installed roads without entering water',t=>{
  const cover=new GroundCover();
  const chart=tangent(sample.lat,sample.lon);
  const fixed=chart.foot;
  chart.project=(x,z)=>({...fixed(x,z),x,z,y:0,shore:5,biome:'forest',wet:z<0});
  const data=sector('green');
  data.buildings=[];
  data.roads=[{line:[[9.499,24.3],[9.501,24.3]],kind:'residential',width:10}];
  t.after(()=>localRegions.delete('green'));
  const leaves=cover.root.getObjectByName('Feuilles en rosette');
  const lawn=cover.root.getObjectByName('Graminées');
  assert.equal(lawn.material,leaves.material);
  cover.update(chart,0,0,2,1,false);
  const original=leaves.count;
  assert.ok(original>30);
  const version=leaves.instanceMatrix.version;
  cover.update(chart,0,0,2,3,true);
  assert.equal(leaves.instanceMatrix.version,version);
  assert.ok(leaves.material.emissive.getHex()>0);
  localRegions.set(data.id,data);
  cover.update({...chart},0,0,2,4,false);
  assert.ok(leaves.count>0&&leaves.count<original);
  for(const mesh of cover.root.children)for(let i=0;i<mesh.count;i++) {
    assert.ok(mesh.instanceMatrix.array[i*16+14]>6.5);
  }
  assert.ok(cover.contacts.image.data.some(x=>x>0));
  let freed=0;
  leaves.material.addEventListener('dispose',()=>freed++);
  cover.dispose();
  assert.equal(freed,1);
});


test('The arrival probe agrees with the full map on distant blocks, courtyards and a long road',t=>{
  const data=sector('long');
  data.bounds=[9.48,24.28,9.52,24.32];
  const base=data.buildings[0];
  const samples=[];
  data.buildings=Array.from({length:11},(_,i)=>{
    const dx=(i-5)*.003;
    const move=([x,z])=>[x+dx,z];
    samples.push([9.5+dx,0],[9.5+dx,11],[9.50025+dx,.42],[9.50045+dx,9]);
    return {...base,id:'row-'+i,height:i+4,ring:shell.map(move),holes:[court.map(move)]};
  });
  data.roads[0].line=Array.from({length:900},(_,i)=>[9.49+i*.00001,24.2994]);
  localRegions.set(data.id,data);
  t.after(()=>localRegions.delete(data.id));
  const check=()=>samples.map(([lon,r])=>cityRoof(sample.lat,lon,r));
  const result=check();
  const [survey]=cityIndexes(sample.lat,sample.lon,1);
  assert.equal(survey.ready,false);
  survey.advance();
  assert.equal(survey.ready,false,'a long road must yield mid-line');
  assert.deepEqual(check(),result);
  citySurveys(sample.lat,sample.lon,1);
  assert.equal(survey.ready,true);
  assert.deepEqual(check(),result);
  assert.equal(result.filter(v=>v===null).length,11);
});

test('pitched roofs keep their ridge and suspended underside through all LODs, courtyards stay open',async()=>{
  const {districtGeometry}=await import('../app/game/spee/cityArchitecture.ts');
  const ring=[{x:-8,z:-4},{x:8,z:-4},{x:8,z:4},{x:-8,z:4}];
  const base={id:'gabled',height:12,base:34,roof:46,ring,holes:[],roofHeight:2,minHeight:4,material:'brick',levels:2};
  for(const mode of ['coarse','shell','all'])for(const [roofShape,ridge] of [['gabled',8],['hipped',4],['pyramidal',0]]){
    const g=districtGeometry({id:'mvt-fixture'},[{...base,roofShape}],mode);
    const pos=g.attributes.position;
    assert.ok(Object.values(g.attributes).every(a=>a.array.every(Number.isFinite)));
    const ys=Array.from({length:pos.count},(_,i)=>pos.getY(i));
    assert.equal(Math.max(...ys),46);assert.equal(Math.min(...ys),38);
    assert.ok(ys.includes(44));
    for(const [i,y] of ys.entries())if(y===46){
      assert.equal(Math.abs(pos.getX(i)),ridge);
      assert.equal(Math.abs(pos.getZ(i)),0);
    }
    g.dispose();
  }
  const holes=[ring.map(p=>({x:p.x*.5,z:p.z*.5}))];
  const g=districtGeometry({id:'mvt-fixture'},[{...base,roofShape:'hipped',holes}],'shell');
  const pos=g.attributes.position;
  let plan=0;
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>g.index.getX(i+j));
    if([a,b,c].every(j=>pos.getY(j)===46))plan+=Math.abs(
      (pos.getX(b)-pos.getX(a))*(pos.getZ(c)-pos.getZ(a))-(pos.getZ(b)-pos.getZ(a))*(pos.getX(c)-pos.getX(a)))/2;
  }
  assert.equal(plan,96);
  g.dispose();
});
