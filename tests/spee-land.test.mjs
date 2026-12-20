import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const root=new URL('../',import.meta.url);
const bundle=await build({
  stdin:{resolveDir:fileURLToPath(root),contents:`
    export * from './app/game/spee/land';
    export {resolveSite,surfaceSite,validReport} from './app/game/spee/places';
    export {createSpeeState,isSpeeState,siteFor} from './app/game/spee/simulation';
  `},
  bundle:true,platform:'node',format:'esm',write:false,
});
const {landContains,legacyLandContains,resolveSite,surfaceSite,validReport,createSpeeState,isSpeeState,siteFor}=
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));

test('SPEE · Natural Earth 50 M keeps all closed rings, bounds and holes within budget',()=>{
  const data=readFileSync(new URL('app/game/spee/data/land50m.json',root));
  assert.ok(gzipSync(data).length<1_000_000);
  const {land}=JSON.parse(data);
  assert.equal(land.length,1421);
  let vertices=0;
  for (const {bbox,rings} of land) for(const ring of rings){
    let x=0,y=0;
    for(let i=0;i<ring.length;i+=2){
      x+=ring[i];y+=ring[i+1];vertices++;
      assert.ok(x>=bbox[0]&&x<=bbox[2]&&y>=bbox[1]&&y<=bbox[3]);
    }
    assert.equal(x,ring[0]);assert.equal(y,ring[1]);
  }
  assert.equal(vertices,60669);
  assert.equal(landContains(51,42),false); // Caspian Sea, interior hole
  assert.equal(landContains(0,-90),true);
  assert.equal(landContains(0,90),false);
  assert.equal(landContains(0,91),false);
  assert.equal(landContains(-179.95,-16.82),true);
  assert.equal(landContains(180.05,-16.82),true);
});

test('SPEE · new islands are selectable and OSM harbour basins retain priority',()=>{
  for(const [lon,lat] of [[55.53,-21.12],[-61.68,16.09],[14.42,35.9],[1.42,38.94],
    [-64.75,32.31],[57.55,-20.3],[-149.45,-17.69],[45.13,-12.78]]){
    assert.equal(legacyLandContains(lon,lat),false);
    const site=surfaceSite({lat,lon,altitude:0});
    assert.equal(site.id,'wgs84@'+lat+','+lon);
    assert.deepEqual(resolveSite(site.id),site);
  }
  assert.equal(surfaceSite({lat:43.7317,lon:7.43,altitude:0}),undefined);
  assert.equal(resolveSite('wgs84@43.7317,7.43'),undefined);
  assert.equal(resolveSite('wgs84@0,-35'),undefined);
});

test('SPEE · a legacy coastline save reloads without making an old water point selectable',()=>{
  const point={lat:43.32,lon:5.17,altitude:0};
  const id='wgs84@43.32,5.17';
  assert.equal(legacyLandContains(point.lon,point.lat),true);
  assert.equal(landContains(point.lon,point.lat),false);
  assert.equal(surfaceSite(point),undefined);
  const state={...createSpeeState(),siteId:id};
  assert.ok(isSpeeState(JSON.parse(JSON.stringify(state))));
  assert.equal(siteFor(state).id,id);
  assert.ok(validReport(id+'/survey'));
  assert.equal(surfaceSite(point),undefined);
  assert.equal(resolveSite('wgs84@43.320,5.17'),undefined);
});
