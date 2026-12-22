import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import { planetGrid, planetHeight, RELIEF_CREDIT, RELIEF_SOURCE, RELIEF_STEP_DEG } from '../app/game/spee/planetRelief.ts';
import metadata from '../app/game/spee/data/planetRelief.json' with { type: 'json' };

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' ≠ '+expected);
const width=4320,height=2161;

test('NOAA ETOPO5 · source, licence and offline size',()=>{
  assert.equal(RELIEF_SOURCE,'NOAA ETOPO5');
  assert.equal(RELIEF_STEP_DEG,1/12);
  assert.deepEqual([metadata.width,metadata.height,metadata.west,metadata.north],[width,height,-180,90]);
  assert.equal(metadata.sourceSha256,'471d3dd534144aa9a6551fe3e76320a06a45dade6fd8d45f7d6ad981d59f93c3');
  assert.equal(createHash('sha256').update(metadata.licenseText).digest('hex'),
    '0dc7f2d972bfa83425ccfa6ecbaf59c93d11424cc629c59477d3ee86c5827d46');
  assert.ok(RELIEF_CREDIT.includes(metadata.licenseText));
  assert.match(RELIEF_CREDIT,/Adaptation SPEE/);
  assert.ok(statSync(new URL('../app/game/spee/data/planetRelief.json',import.meta.url)).size<7_000_000);
});

test('All 9,335,520 nodes reproduce the independently rounded NOAA raster',()=>{
  const data=planetGrid();
  assert.ok(data instanceof Int16Array);
  assert.strictEqual(planetGrid(),data);
  assert.equal(data.length,width*height);
  const digest=createHash('sha256'),row=Buffer.alloc(width*2);
  let min=0,max=0,wet=0,zero=0;
  for(let y=0;y<height;y++) {
    for(let x=0;x<width;x++) {
      const h=data[y*width+x];
      min=Math.min(min,h);max=Math.max(max,h);
      if(h<0)wet++;
      if(h===0)zero++;
      row.writeInt16BE(h,2*x);
    }
    digest.update(row);
  }
  assert.deepEqual([min,max,wet,zero],[-10380,7830,6213771,79645]);
  // Computed directly on the original raw file, rotated 180° and rounded, without gamma coding.
  assert.equal(digest.digest('hex'),'36392e99e5e12c7d0f30c35bb6c8664ec539a195be436adec2c49185d7edc592');
});

test('ETOPO5 locations on every hemisphere preserve terrain and ocean depths',()=>{
  for(const [lat,lon,h] of [
    [0,0,-4880],[40,-105,1550],[32,80,5330],[31.5,35.5,41],[-15,-60,260],
    [-70,-45,-3770],[69,-42,2730],[-27.5,135.5,170],[10.25,-120.75,-4410],
    [11+4/12,142+4/12,-10380],[36+4/12,75+1/12,7830],
  ]) {
    close(planetHeight(lat,lon),h);
    close(planetHeight(lat,lon+720),h);
    close(planetHeight(lat,lon-1080),h);
  }
  assert.throws(()=>planetHeight(NaN,2),RangeError);
  assert.throws(()=>planetHeight(0,Infinity),RangeError);
});

test('Constant polar rows and bilinear interpolation across all 2,160 antimeridian cells',()=>{
  const grid=planetGrid();
  for(let i=0;i<width;i++) {
    assert.equal(planetHeight(90,i/12-180),-4290);
    assert.equal(planetHeight(-90,i/12-180),2810);
  }
  for(let j=0;j<height-1;j++) {
    const lat=90-(j+.75)/12,a=j*width,b=a+width;
    const west=grid[b-1]*.75+grid[a]*.25;
    const east=grid[b+width-1]*.75+grid[b]*.25;
    close(planetHeight(lat,180-.75/12),west*.25+east*.75);
    close(planetHeight(lat,-180-.75/12),west*.25+east*.75);
    close(planetHeight(lat,-180),planetHeight(lat,180));
    close(planetHeight(lat,180),grid[a]*.25+grid[b]*.75);
  }
});
