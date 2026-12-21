import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {BODY} from '../app/game/spee/solar.ts';
import {bodyCameraOffset,bodyFineRelief,bodyHeight,bodyPatch,bodyRaster,bodyRelief,bodyShade} from '../app/game/spee/bodyDEM.ts';
import {sitePosition,worldSite} from '../app/game/spee/worlds.ts';
import {createTerrain} from '../app/game/spee/terrainModel.ts';
import moon from '../app/game/spee/data/moonDEM.json' with {type:'json'};
import mars from '../app/game/spee/data/marsDEM.json' with {type:'json'};

function close(a,b,tolerance=1e-6){
  assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tolerance,`${a} vs ${b}`);
}

test('LOLA and MOLA preserve every PDS word, including its sign, scale, registration and byte order',()=>{
  for(const product of [moon,mars]){
    const {id,sha256,scale,width,height}=product;
    const source=Buffer.from(product.int16,'base64');
    assert.equal(createHash('sha256').update(source).digest('hex'),sha256);
    assert.equal(source.length,width*height*2);
    const gpu=bodyRaster(id);
    assert.equal(gpu.height,height+2);
    assert.equal(gpu.width,width);
    for(let i=0;i<width*height;i++){
      const expected=id==='moon'?source.readInt16LE(i*2):source.readInt16BE(i*2);
      const pixel=(i+width)*4;
      const decoded=gpu.data[pixel]*256+gpu.data[pixel+1]-32768;
      if(expected!==decoded)assert.fail('DEM texel '+id+' '+i);
      if(i%331===0){
        const lat=90-(Math.floor(i/width)+.5)/4,lon=(i%width+.5)/4;
        close(bodyHeight(id,lat,lon),expected*scale);
        close(bodyShade(id,lat,lon),.58+.72*gpu.data[pixel+2]/255);
      }
    }
  }
  assert.equal(bodyHeight('moon',5.375,201.375),10504);
  assert.equal(bodyHeight('moon',-70.375,-172.375),-8878.5);
  assert.equal(bodyHeight('mars',17.375,-133.125),21134);
  assert.equal(bodyHeight('mars',-32.875,62.125),-8068);
});

test('Named sites use bilinear metres on the appropriate datum, with continuous poles and prime meridian',()=>{
  close(bodyHeight('moon',.674,23.473),-1921.441872);
  close(bodyHeight('moon',-43.3,-11.4),-2400.83);
  close(bodyHeight('mars',18.65,-133.8),19779.29);
  close(bodyHeight('mars',18.44,77.45),-2463.522);
  for(const id of ['moon','mars','mercury','venus','ceres','enceladus']){
    for(const f of [bodyHeight,bodyShade]){
      for(const lat of [-90,-65,0,20,90]){
        close(f(id,lat,-180),f(id,lat,180));
        close(f(id,lat,-1e-10),f(id,lat,1e-10),1e-5);
        close(f(id,lat,754),f(id,lat,-326));
      }
      for(const lat of [-90,90]){
        close(f(id,lat,-133),f(id,lat,49));
        close(f(id,lat,0),f(id,lat*0.99999999999,20),1e-4);
      }
    }
    const value=bodyHeight(id,0,0);
    const corners=[-.125,.125].flatMap(lat=>[-.125,.125].map(lon=>bodyHeight(id,lat,lon)));
    close(value,corners.reduce((a,b)=>a+b)/4);
    assert.throws(()=>bodyHeight(id,NaN,0),RangeError);
    assert.throws(()=>bodyHeight(id,0,Infinity),RangeError);
  }
  assert.equal(bodyHeight('earth',0,0),0);
  assert.equal(bodyRelief('phobos',{lat:0,lon:0}),null);
  assert.equal(bodyRaster('titan'),null);
});

test('Spherical terrain, moving rings and collision share a datum without changing the saved landing site',()=>{
  for(const id of ['moon','mars','mercury','venus','ceres','enceladus']){
    for(const [lat,lon] of [[37.283,-179.998],[89.999,44],[-90,0],[-13.9,-59.2]]){
      const site=worldSite(id,lat,lon);
      const r=BODY[id].radius;
      const macro=bodyRelief(id,site),fine=bodyFineRelief(id,site),patch=bodyPatch(id,site);
      const model=createTerrain(site);
      const base=bodyHeight(id,site.lat,site.lon);
      assert.equal(site.altitude,0);
      assert.equal(model.height(0,0),0);
      assert.equal(model.landing(0,0),null);
      close(bodyCameraOffset(id,lat,lon,20000),base);
      close(bodyCameraOffset(id,lat,lon,67500),base/2);
      assert.equal(bodyCameraOffset(id,lat,lon,110000),0);
      for(const [x,z] of [[0,0],[280,280],[1234,-1700],[-74580,58123],[332010,9600]]){
        const geo=sitePosition(site,{x,y:0,z});
        const expected=(r+bodyHeight(id,geo.lat,geo.lon))*r/(r+geo.altitude)-r-base;
        const point=patch(x,z);
        close(point.height,expected);
        close(point.shade,bodyShade(id,geo.lat,geo.lon));
        close(macro(x,z),point.height);
        close(fine(x,z),bodyFineRelief(id,geo)(0,0));
        if(x)close(model.height(x,z),expected+fine(x,z),.0001);
      }
    }
  }
});

test('Flying over a new sector checks the same triangles and rocks before and after the ground mesh is requested',()=>{
  for(const id of ['moon','mars','mercury','venus','ceres','enceladus']){
    const site=worldSite(id,-21.38,88.246);
    const model=createTerrain(site);
    const probe=()=>{
      const observations=[];
      for(let x=-336;x<=336;x+=11.7)for(let z=-330;z<=330;z+=19.31){
        const y=model.height(x,z);
        observations.push([y,model.floor(x,z),model.blocked(x,z,y),model.landing(x,z)]);
      }
      return observations;
    };
    const streamed=probe();
    assert.ok(streamed.some(([,floor,blocked])=>blocked&&floor!==0));
    assert.ok(model.features.length>100);
    assert.equal(model.features,model.features);
    assert.deepEqual(probe(),streamed);
  }
});
