import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {triangle} from './spee-scan-fixture.mjs';

const executablePath=[process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(p=>p&&existsSync(p));

test('SPEE · OSM architecture, terrain cover and coloured PLY all contribute pixels to the same chart',
  {skip:!executablePath&&'Set SPEE_QA_CHROMIUM_PATH for Chromium WebGL.'},async t=>{
  const {outputFiles}=await build({bundle:true,format:'iife',write:false,stdin:{
    resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
      import * as T from 'three';
      import {PlanetCity} from './app/game/spee/PlanetCity.ts';
      import {footing} from './app/game/spee/planetWalk.ts';
      import {streamedRegions,flightRoof} from './app/game/spee/planetObstacles.ts';
      import {selectScans,SurveyMeshes} from './app/game/spee/planetScans.ts';
      import {tangent} from './app/game/spee/planetGrid.ts';
      import {Woodland} from './app/game/spee/planetWoodland.ts';
      window.draw=async bytes=>{
        const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true});
        document.body.appendChild(renderer.domElement);
        renderer.setSize(800,450);
        const camera=new T.PerspectiveCamera(51,800/450,.1,480);
        const scene=new T.Scene(),lat=24.3,lon=9.5,chart=tangent(lat,lon);
        const h=chart.project(0,0).height;
        const f={lat,lon,altitude:h+28,agl:28,speed:0,time:3,jd:2451545,thermal:false};
        const sun=new T.DirectionalLight(0xffefd9,2.1);
        sun.position.set(-19,45,33);
        scene.background=new T.Color(0xacc5cf);
        scene.fog=new T.Fog(0xacc5cf,72,206);
        scene.add(sun,new T.HemisphereLight(0xffffff,0xdfa98b,1.58));
        const ground=new T.PlaneGeometry(460,460,160,160).rotateX(-Math.PI*.5);
        const pos=ground.getAttribute('position');
        for(let i=0;i<pos.count;i++){
          const p=chart.project(pos.getX(i),pos.getZ(i));
          pos.setXYZ(i,p.x,p.y-.008,p.z);
        }
        ground.computeVertexNormals();
        const plane=new T.Mesh(ground,new T.MeshLambertMaterial({color:0xb4a881}));
        scene.add(plane);
        const point=(x,z)=>{const p=chart.foot(x,z);return [p.lon,p.lat];};
        const rect=(x,z,w,d)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]].map(([x,z])=>point(x,z));
        const id='mvt-test';
        const buildings=['gabled','hipped','pyramidal'].map((roofShape,i)=>({
          id:i,ring:rect(-22+22*i,-12,8,6),height:12,levels:3,roofShape,roofHeight:2.6,
          material:['brick','plaster','stone'][i],roofColor:['#a94e31','#41495b','#804534'][i]}));
        buildings.push({id:3,levels:3,height:9.6,material:'brick',publicDoor:1,
          ring:[[12,4],[20,4],[28,4],[28,14],[36,14],[36,25],[12,25]].map(([x,z])=>point(x,z))});
        streamedRegions.set(id,{id,name:id,buildings,bounds:[lon-.004,lat-.004,lon+.004,lat+.004],
          trees:[point(11,2),point(-11,2)],water:[],
          roads:[{id:'road',kind:'service',width:5,line:[point(-90,-2),point(0,-2),point(90,-2)],crossings:[[1,'lights']],speedKmh:18},
            {id:'bridge',kind:'footway',width:3.2,bridge:true,line:[point(-55,18),point(0,18),point(55,18)]}],
          parks:['forest','orchard','scrub'].map((cover,i)=>({
            id:i,cover,ring:[rect(0,-50,60,28),rect(-25,13,16,10),rect(22,12,16,9)][i]}))});
        selectScans([new File([Uint8Array.from(bytes)],lat+'_'+lon+'_'+h+'_2.ply')]);
        const city=new PlanetCity(),trees=new Woodland(),scans=new SurveyMeshes();
        scene.add(city.root,trees.root,scans.root);
        for(let i=0;i<320;i++){
          city.update(f);trees.update(f,chart);scans.update(f,chart);
          if(!city.stats.queued&&!trees.stats.prepared&&!scans.stats.loading)break;
          if(scans.stats.loading)await new Promise(r=>setTimeout(r,1));
        }
        camera.position.set(13,h+29,42);camera.lookAt(0,h+4,-8);
        const gl=renderer.getContext();
        const data=new Uint8Array(800*450*4);
        const read=()=>{
          renderer.render(scene,camera);
          gl.readPixels(0,0,800,450,gl.RGBA,gl.UNSIGNED_BYTE,data);
          return new Uint32Array(data.buffer);
        };
        const before=read().slice(),deltas=[];
        for(const layer of [city,trees,scans]){
          layer.root.visible=false;
          const after=read();
          let diff=0;
          for(let i=0;i<before.length;i++)if(before[i]!==after[i])diff++;
          deltas.push(diff);
          layer.root.visible=true;
        }
        const cars=city.root.getObjectByName('OSM · circulation simulée');
        const x=cars.instanceMatrix.array[12];
        city.update({...f,time:3.18});
        const movement=Math.abs(cars.instanceMatrix.array[12]-x);
        renderer.render(scene,camera);
        const p=chart.foot(0,18);
        const y=.5*(chart.project(-55,18).height+chart.project(55,18).height)+5.275;
        const deck=footing(p,y,.4,true);
        const marks=city.root.getObjectByName('OSM · traversées et feux');
        // The large diagnostic PLY triangle hides the crossing in the wide shot.
        // Check near street rendering independently during the pedestrian phase.
        scans.root.visible=false;
        camera.position.set(-4,h+4.4,7);camera.lookAt(0,h+1.4,-2);
        city.update({...f,time:32});
        marks.visible=false;
        const bare=read().slice();
        marks.visible=true;
        const marked=read();
        let crossingPixels=0;
        for(let i=0;i<bare.length;i++)if(bare[i]!==marked[i])crossingPixels++;
        const out={deltas,movement,crossingPixels,cars:cars.count,marks:marks?.count,pedestrians:city.stats.traffic.street.pedestrians,deck:deck?.deck,deckError:deck?Math.abs(y-deck.altitude):null,stems:trees.stats.drawn,buildings:city.stats.buildings,faces:scans.stats.collisionFaces,
          gl:gl.getError(),clearance:flightRoof(lat,lon,.5)-h};
        scans.dispose();city.dispose();trees.dispose();selectScans(null);streamedRegions.clear();
        plane.geometry.dispose();plane.material.dispose();renderer.dispose();
        out.released=flightRoof(lat,lon,.5)===null;
        return out;
      };
    `
  }});
  const browser=await chromium.launch({executablePath,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:816,height:466}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(/WebGLProgram|GL_INVALID|WebGL: INVALID|Shader Error/i.test(m.text()))errors.push(m.text());});
  await page.addScriptTag({content:outputFiles[0].text});
  const bytes=new Uint8Array(triangle()),data=new DataView(bytes.buffer);
  for(const [i,p] of [[-5,-10,.2],[5,-10,.2],[0,2,8]].entries())for(const [j,v] of p.entries())
    data.setFloat32(bytes.length-58+15*i+4*j,v,true);
  const out=await page.evaluate(bytes=>window.draw(bytes),[...bytes]);
  if(process.env.SPEE_QA_CAPTURE){
    console.log(JSON.stringify(out));
    await page.locator('canvas').screenshot({path:process.env.SPEE_QA_CAPTURE+'/earth-uhd.png'});
  }
  assert.deepEqual(errors,[]);
  assert.equal(out.gl,0);
  assert.equal(out.faces,1);
  assert.ok(out.cars>0&&out.movement>.1,JSON.stringify(out));
  assert.equal(out.deck,'bridge');
  assert.ok(out.deckError<.01);
  assert.equal(out.buildings,4);
  assert.ok(out.marks>10&&out.crossingPixels>500,JSON.stringify(out));
  assert.equal(out.pedestrians,1);
  assert.ok(out.stems>20&&out.released);
  assert.ok(out.clearance>6&&out.clearance<8);
  assert.ok(out.deltas.every(n=>n>300),JSON.stringify(out));
});
