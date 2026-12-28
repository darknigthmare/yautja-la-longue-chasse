/** Terrain work on the critical path of a low approach. No renderer or network. */
import * as T from 'three';
import assert from 'node:assert/strict';
import {Visibility} from '../app/game/spee/Visibility.ts';
import {PlanetGround} from '../app/game/spee/PlanetTerrain.ts';
import {advanceGeo} from '../app/game/spee/planetGeodesy.ts';
import {surfaceHeight} from '../app/game/spee/planetSurface.ts';

function traverse(mode){
  const view=new Visibility(),ground=new PlanetGround(),camera=new T.PerspectiveCamera(64,16/9,.075,1550000);
  const sun=new T.Vector3(0,1,0),site={lat:24.3,lon:9.5};
  const times=[];
  let sampled=0,reused=0,staged=0,landing=0,peakCPU=0,peakGPU=0;
  try{
    for(let i=0;i<60;i++)view.adapt(1/60,mode);
    for(let i=0;i<=540;i++){
      const time=i/60,speed=6,agl=180-time*20,course=Math.PI/2;
      const p=advanceGeo(site,course,speed*time);
      const altitude=surfaceHeight(p.lat,p.lon)+agl;
      const f={...p,course,speed,heading:course+Math.PI*time,pitch:-.2,agl,altitude,
        vertical:-20,time,jd:2451545,thermal:false,onFoot:false,dt:1/60};
      camera.position.y=altitude+2;
      camera.rotation.set(f.pitch,-f.heading,0,'YXZ');
      const start=performance.now();
      view.begin(camera);ground.update(f,sun,time,view);view.finish();
      const elapsed=performance.now()-start;
      const s=ground.stats;
      assert.ok(s.cpuBytes<=s.cpuLimit&&s.gpuBytes<=s.gpuLimit);
      assert.ok(s.prefetched<=s.budget&&s.resident<=s.active+2);
      peakCPU=Math.max(peakCPU,s.peakCPU);peakGPU=Math.max(peakGPU,s.peakGPU);
      staged+=s.prefetched;landing+=s.landing;
      if(!i)continue;
      sampled+=s.sampled;reused+=s.reused;
      times.push(elapsed);
    }
    assert.ok(landing>0&&reused>0&&reused<=staged);
    times.sort((a,b)=>a-b);
    const round=n=>+n.toFixed(3);
    return {mode,frames:times.length,sampled,reused,staged,landing,peakCPU,peakGPU,
      reusedPercent:round(100*reused/(reused+sampled)),medianMs:round(times[270]),p95Ms:round(times[513])};
  }finally{view.dispose();ground.dispose();}
}
console.log(JSON.stringify(['high','eco'].map(traverse),null,2));
