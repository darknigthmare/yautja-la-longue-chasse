import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {basinBands,basinHeight,clearBasins} from '../app/game/spee/earthBasins.ts';
import {planetHeight,planetGrid,reliefSections} from '../app/game/spee/planetRelief.ts';
import {waterPolygons,waterStatus,createWaterIndex,inlandWater,clearLakes} from '../app/game/spee/planetWater.ts';
import {marineMargin,coastStatus,clearCoast} from '../app/game/spee/planetShore.ts';
import {riverBank,riverStatus,clearRivers} from '../app/game/spee/planetRivers.ts';
import lows from '../app/game/spee/data/etopoBasins.json' with {type:'json'};
import lakes from '../app/game/spee/data/planetLakes.json' with {type:'json'};
import directory from '../app/game/spee/data/basinDirectory.json' with {type:'json'};

test('Géographie · les points de reprise conservent les codes ETOPO5 de part et d’autre de chaque bande',()=>{
  const samples=[];
  for(let j=45;j>=0;j--){
    for(const dy of [-.3,.3]){
      const lat=Math.max(-90,Math.min(90,90-4*j+dy/12));
      const x=(j*1723)%4319,lon=x/12-180;
      samples.push([lat,x,planetHeight(lat,lon)]);
    }
  }
  const grid=planetGrid();
  const status=reliefSections();
  assert.equal(status.read,status.total);
  assert.equal(createHash('sha256').update(grid).digest('hex'),'fec13f72112c89694bce87d917a498bb1e074c0ea026c3e4b8de6acfab92132b');
  for(const [lat,x,z] of samples){
    const row=(90-lat)*12,y=Math.floor(row),t=row-y;
    assert.ok(Math.abs(z-grid[y*4320+x]*(1-t)-grid[Math.min(2160,y+1)*4320+x]*t)<1e-7);
  }
});

test('Géographie · même plan d’eau et même hauteur de référence que le calcul complet sur tous les bassins',()=>{
  clearLakes();
  const original=createWaterIndex(lakes.lakes);
  const local=waterPolygons();
  assert.equal(waterStatus().bytes,0);
  assert.deepEqual(local,original.polygons);
  for(const {bbox:[w,s,e,n]} of local){
    const x=(w+e)/2,y=(s+n)/2;
    assert.deepEqual(inlandWater(y,x),original.find(y,x));
    assert.deepEqual(inlandWater(y,w),original.find(y,w));
  }
  const {basins,bytes,limit}=waterStatus();
  assert.ok(basins>0&&basins<=160&&bytes>0&&bytes<=limit);
  clearLakes();assert.equal(waterStatus().bytes,0);
});

test('Géographie · toutes les dépressions et leurs voisins bilinéaires, six bandes maximum',()=>{
  clearBasins();
  assert.equal(directory.source,lows.sha256);
  const raw=Buffer.from(lows.data,'base64');
  let off=0,at=0;
  function read(){
    let n=0,s=0;
    for(;;){
      const b=raw[off++];n|=(b&127)<<s;
      if(!(b&128))return n;
      s+=7;
    }
  }
  // Digest of 911,196 independent samples from the original full lattice.
  const digest=createHash('sha256');
  for(let i=0;i<lows.posts;i++){
    at+=read();read();
    const x=at%21600,y=Math.floor(at/21600);
    for(const [a,b] of [[.5,.5],[-.25,.875],[1.125,.125],[0,1]]){
      const lon=(x+a)/60-180,lat=90-(y+b)/60;
      const n=basinHeight(lat,lon,8);
      digest.update(String(Math.round(n*1e4))+';');
    }
    assert.ok(basinBands()<=6);
  }
  assert.equal(digest.digest('hex'),'f2772f868c44a6bf7b7a0148eb100a84e9a3ac4f658d5b3a6ab39c59f41b9994');
  clearBasins();assert.equal(basinBands(),0);
});

test('Géographie · une arrivée ne décode qu’un degré, la rotation du cache garde les mêmes berges',()=>{
  clearCoast();clearRivers();
  const saved=[];
  for(let i=0;i<3800;i++){
    const lat=i*137%174-87+.375,lon=i*83%359-179.625;
    saved.push([lat,lon,marineMargin(lat,lon),riverBank(lat,lon)]);
    for(const a of [coastStatus(),riverStatus()]){
      if(!i)assert.equal(a.cells,1);
      assert.ok(a.cells<=a.maximum&&a.edges<=a.limit);
    }
  }
  for(const [lat,lon,s,r] of saved){
    assert.equal(marineMargin(lat,lon),s);
    assert.deepEqual(riverBank(lat,lon),r);
  }
  clearCoast();clearRivers();
  assert.equal(coastStatus().edges+riverStatus().edges,0);
});
