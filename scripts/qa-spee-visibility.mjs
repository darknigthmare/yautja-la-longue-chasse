// Fixed 360° turn on both the Riviera and a rural patch. Measures CPU
// selection work and submitted primitives. No WebGL renderer is involved.
import assert from 'node:assert/strict';
import * as T from 'three';
import {Visibility} from '../app/game/spee/Visibility.ts';
import {PlanetCity} from '../app/game/spee/PlanetCity.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {MONACO} from '../app/game/spee/geo.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';

const frames=360;
function turn({lat,lon},agl){
  const view=new Visibility(),ground=new PlanetGround(),city=new PlanetCity();
  const camera=new T.PerspectiveCamera(64,16/9,.075,1550000),sun=new T.Vector3(0,1,0);
  const frame={lat,lon,agl,altitude:surfaceHeight(lat,lon)+agl,heading:0,thermal:false,time:0,speed:0,jd:2451545};
  camera.position.y=frame.altitude+1.86;
  const times=[];
  function render(i){
    const start=performance.now();
    camera.rotation.set(-.18,Math.PI*i/180,0,'YXZ');
    view.begin(camera);
    ground.update(frame,sun,frame.time,view);
    city.update(frame,view);
    view.finish();
    return performance.now()-start;
  }
  try{
    render(0);
    for(let i=0;i<800&&city.stats.queued;i++)render(0);
    assert.equal(city.stats.queued,0);
    for(let i=0;i<30;i++)render(i);
    const built=city.stats.built;
    let terrainResamples=0;
    const terrain={tested:0,visible:0},cover={tested:0,visible:0},districts={tested:0,visible:0};
    for(let i=0;i<frames;i++){
      times.push(render(i));
      terrain.tested+=ground.stats.triangles;
      terrain.visible+=ground.stats.submitted;
      const vegetation=ground.coverStats;
      cover.tested+=vegetation.resident;
      cover.visible+=vegetation.submitted;
      districts.tested+=city.stats.resident-city.stats.preloaded;
      districts.visible+=city.stats.drawn;
      terrainResamples+=ground.stats.sampled;
      assert.equal(ground.stats.sampled,0);
      assert.equal(city.stats.built,built);
      assert.ok(city.stats.bytes<=city.stats.budget);
    }
    times.sort((a,b)=>a-b);
    const summary=({tested,visible})=>tested?{all:tested,submitted:visible,
      reductionPercent:+(100*(1-visible/tested)).toFixed(2)}:null;
    return {lat,lon,agl,frames,cpuMs:{median:+times[180].toFixed(3),p95:+times[341].toFixed(3)},
      terrainTriangles:summary(terrain),coverInstances:summary(cover),cityGroups:summary(districts),
      cityBytes:city.stats.bytes,newCityBuilds:city.stats.built-built,terrainResamples};
  }finally{view.dispose();ground.dispose();city.dispose();}
}

console.log(JSON.stringify({runtime:process.version,riviera:turn(MONACO,80),
  rural:turn({lat:46.41039,lon:6.53217},0)},null,2));
