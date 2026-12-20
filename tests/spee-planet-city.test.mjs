import test from 'node:test';
import assert from 'node:assert/strict';
import {OSM_SITES,geoToENU,MONACO} from '../app/game/spee/geo.ts';
import {citySurveys,cityDistrict,cityRoof,cityPaving,streamedRegions} from '../app/game/spee/planetObstacles.ts';
import {localRegions,osmRegion} from '../app/game/spee/osm.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
import {START_JD} from '../app/game/spee/physics.ts';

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
  city.update(sample);
  const old=cityRoof(sample.lat,9.50025);
  assert.ok(old>0);
  assert.equal(city.stats.buildings,1);
  const mesh=city.root.getObjectByName('OSM · bâti');
  assert.ok(mesh);
  let disposed=0;
  mesh.geometry.addEventListener('dispose',()=>disposed++);
  streamedRegions.set('tile',sector('tile',25));
  city.update(sample);
  assert.equal(disposed,1);
  assert.equal(cityRoof(sample.lat,9.50025),old+10);
  localRegions.set('map-test',sector('map-test'));
  city.update(sample);
  assert.equal(city.stats.buildings,1);
  assert.equal(cityDistrict(sample.lat,sample.lon),'Quartier map-test');
  assert.equal(cityRoof(sample.lat,9.50025),old);
  localRegions.delete('map-test');
  streamedRegions.delete('tile');
  city.update(sample);
  assert.equal(city.stats.bytes,0);
  assert.equal(city.root.children.length,0);
  assert.equal(cityRoof(sample.lat,9.50025),null);
});

test('Flight streams bounded mesh batches and retires geometry in orbit without disabling collision queries',()=>{
  const city=new PlanetCity();
  const here={...sample,lat:MONACO.lat,lon:MONACO.lon};
  const stats=city.stats;
  city.update(here);
  assert.ok(stats.queued>0&&stats.built>=1&&stats.built<=3);
  for(let i=0;i<100&&stats.queued;i++){
    const count=stats.built;
    city.update(here);
    assert.ok(stats.built-count<=3);
    assert.ok(stats.resident<=stats.maximum&&stats.bytes<=stats.budget);
  }
  assert.ok(!stats.queued&&stats.buildings>1000&&stats.pieces>1000);
  const facade=city.root.getObjectByName('OSM · bâti');
  const roads=city.root.getObjectByName('OSM · voirie');
  assert.ok(roads.geometry.getAttribute('span').count>0);
  const count=stats.built;
  city.update({...here,thermal:true});
  assert.equal(stats.built,count);
  assert.equal(roads.material.emissive.getHex(),0x0b3247);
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
