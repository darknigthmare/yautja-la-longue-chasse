import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {BODY} from '../app/game/spee/solar.ts';
import {bodyDemCacheStats,bodyHeight,bodyRaster,hasBodyDEM} from '../app/game/spee/bodyDEM.ts';
import mercury from '../app/game/spee/data/mercuryDEM.json' with {type:'json'};
import venus from '../app/game/spee/data/venusDEM.json' with {type:'json'};
import ceres from '../app/game/spee/data/ceresDEM.json' with {type:'json'};
import enceladus from '../app/game/spee/data/enceladusDEM.json' with {type:'json'};

const missions=[
  [mercury,[27.625,237.125,-5339.5],[-8.875,241.375,4124.5],[30.5,-170.2,-220.975]],
  [venus,[-76.875,17.125,-2958.5],[64.875,3.125,10156.5],[65.2,3.3,9643.295]],
  [ceres,[-78.875,225.625,-27277],[4.625,213.875,17240],[19.8,-120.7,6953.43]],
  [enceladus,[-34.625,97.375,-5301],[5.375,3.875,5713],[-87,0,-4273.875]],
];

for(const [source,...checkpoints] of missions){
  const {id,width,height,scale}=source;
  test(id+' · signed mission elevations, geographic registration and rendered texels agree',()=>{
    assert.ok(hasBodyDEM(id));
    assert.deepEqual([width,height],[1440,720]);
    if(source.radius)assert.equal(source.radius,BODY[id].radius);
    const raw=Buffer.from(source.int16,'base64');
    assert.equal(createHash('sha256').update(raw).digest('hex'),source.gridHash);
    assert.equal(raw.length,width*height*2);
    const gpu=bodyRaster(id);
    assert.deepEqual([gpu.width,gpu.height,gpu.scale],[width,height+2,scale]);
    for(let i=0;i<width*height;i++){
      const expected=raw.readInt16LE(2*i);
      const offset=4*(width+i);
      const word=gpu.data[offset]*256+gpu.data[offset+1]-32768;
      if(expected!==word)assert.fail('DEM texel '+id+' '+i);
      if(i%293===0){
        const lat=90-(Math.floor(i/width)+.5)/4,lon=(i%width+.5)/4;
        assert.equal(bodyHeight(id,lat,lon),expected*scale);
      }
    }
    for(const [lat,lon,height] of checkpoints)assert.ok(Math.abs(bodyHeight(id,lat,lon)-height)<1e-6);
  });
}

test('LRU keeps only three decoded grids and a revisit reconstructs identical metres',()=>{
  const read=id=>bodyHeight(id,58.4,170.2);
  const old=read('moon');
  read('mars');read('venus');read('moon');read('ceres');
  const bytes=3*1440*722*3;
  assert.deepEqual(bodyDemCacheStats(),{ids:['venus','moon','ceres'],bytes});
  read('mercury');read('enceladus');
  assert.deepEqual(bodyDemCacheStats(),{ids:['ceres','mercury','enceladus'],bytes});
  assert.equal(read('moon'),old);
  assert.equal(hasBodyDEM('constructor'),false);
  assert.equal(hasBodyDEM('__proto__'),false);
});
