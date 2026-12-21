import test from 'node:test';
import assert from 'node:assert/strict';
import land from '../app/game/spee/data/land50m.json' with {type:'json'};
import { OSM_SITES } from '../app/game/spee/geo.ts';
import { osmRegion } from '../app/game/spee/osm.ts';
import { planetHeight } from '../app/game/spee/planetRelief.ts';
import { coastOverride } from '../app/game/spee/planetBanks.ts';
import { shoreDistanceV7 as shoreDistance, surfaceBiome, surfaceHeightV7 as surfaceHeight } from '../app/game/spee/planetSurface.ts';

function close(value,expected,tolerance) {
  assert.ok(Math.abs(value-expected)<=tolerance,value+' vs '+expected+' (±'+tolerance+')');
}

// Independent oracle: cast a ray due north on the original integer rings.
// No latitude buckets, coast raster, nearest-edge index or relief samples.
function crossesNorth(x,y,a,b,c,d) {
  return (a>x)!==(c>x) && b+(x-a)*(d-b)/(c-a)>y;
}
function decodedRing(ring,x,y) {
  let a=ring[0],b=ring[1],inside=false;
  for(let i=2;i<ring.length;i+=2) {
    const c=a+ring[i],d=b+ring[i+1];
    if(crossesNorth(x,y,a,b,c,d)) inside=!inside;
    a=c;b=d;
  }
  return inside;
}
function natural(lat,lon) {
  const x=lon*1e6,y=lat*1e6;
  return land.land.some(({bbox:[w,s,e,n],rings})=>x>=w&&x<=e&&y>=s&&y<=n&&
    decodedRing(rings[0],x,y)&&!rings.slice(1).some(ring=>decodedRing(ring,x,y)));
}
function waterAt(water,lat,lon) {
  function contains(ring) {
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [a,b]=ring[j],[c,d]=ring[i];
      if(crossesNorth(lon,lat,a,b,c,d)) inside=!inside;
    }
    return inside;
  }
  return water.some(p=>contains(p.ring)&&!(p.holes??[]).some(contains));
}
function check(lat,lon,dry) {
  const y=surfaceHeight(lat,lon),d=shoreDistance(lat,lon);
  const position=lat+'°, '+lon+'°';
  assert.ok(Number.isFinite(y)&&y>=0&&Math.abs(d)<=6000,position);
  assert.equal(y>0,dry,position);
  assert.equal(Math.sign(d),dry?1:-1,position);
  return d;
}

test('Natural Earth polygons and holes agree with the accelerated land mask on both sides of coastal segments',t=>{
  assert.match(land.source,/ne_50m_land\.geojson$/);
  let inland=0,offshore=0;
  function compare(lat,lon,coastal) {
    // Artificial clipping at ±180 and at the Antarctic cap has a separate
    // test, as do the local water overrides inside OSM harbour extracts.
    if(Math.abs(lon)>179.98||lat< -89.9||osmRegion({lat,lon})) return;
    const dry=natural(lat,lon),d=check(lat,lon,dry);
    if(coastal) {
      assert.ok(Math.abs(d)<40,'Probe within 0.00031° of a coastal segment');
      if(dry) inland++;else offshore++;
    }
  }
  for(let i=0;i<land.land.length;i+=7) {
    const [x,y,dx,dy]=land.land[i].rings[0];
    const u=(x+dx/2)/1e6,v=(y+dy/2)/1e6;
    // Fiji's clipped endpoint is snapped to the date line in the game.
    // Neither endpoint may be a seam vertex for this raw-distance check.
    if((!dx&&!dy)||Math.max(Math.abs(x),Math.abs(x+dx))>=179999000) continue;
    const k=.00031/Math.hypot(dx,dy);
    for(const sign of [-1,1]) compare(v+sign*dx*k,u-sign*dy*k,true);
  }
  assert.ok(inland>=190&&offshore>=190);
  for(let i=0;i<280;i++) compare(-89.5+(i*.61803398875%1)*179,-179+(i*.31945%1)*358,false);
  // Inland water bounded by a hole in the Eurasian polygon.
  assert.equal(natural(42,51),false);
  check(42,51,false);
  t.diagnostic('Near-edge probes · '+inland+' land · '+offshore+' water');
});

test('All six OSM shore maps agree with independent water polygons and keep dry piers above sea level',t=>{
  let probes=0,correctedToSea=0,correctedToLand=0;
  for(const site of OSM_SITES) {
    const {water,bounds:[w,s,e,n]}=osmRegion(site);
    if(site.id==='vaduz') {
      // The inland Rhine survey is outside the harbour correction layer.
      for(const value of [0,.45,1]) assert.equal(coastOverride(site.lat,site.lon,value),value);
      continue;
    }
    check(site.lat,site.lon,true);
    let wet=0,dry=0;
    for(let i=0;i<17;i++)for(let j=0;j<13;j++) {
      // Keep the grid inside the fully blended area. The non-central
      // offsets avoid hitting polygon vertices or exact bucket boundaries.
      const lon=w+.00045+(i+.433)*(e-w-.0009)/17;
      const lat=s+.00045+(j+.217)*(n-s-.0009)/13;
      const waterHere=waterAt(water,lat,lon);
      check(lat,lon,!waterHere);
      if(waterHere) {
        wet++;
        assert.equal(coastOverride(lat,lon,.8),0);
        if(natural(lat,lon)) correctedToSea++;
      } else {
        dry++;
        assert.ok(coastOverride(lat,lon,0)>0);
        assert.equal(coastOverride(lat,lon,.8),.8);
        if(!natural(lat,lon)) correctedToLand++;
      }
      probes++;
    }
    assert.ok(wet>0&&dry>0,site.id);
  }
  assert.ok(correctedToSea>0&&correctedToLand>0);
  t.diagnostic(probes+' OSM probes · '+correctedToSea+' water corrections · '+correctedToLand+' land corrections');
});

test('Baltimore water hole and Monaco edge blend preserve small structures and the outer boundary',()=>{
  const inner=[39.28824969,-76.58079263],outer=[39.28824969,-76.5805];
  const {water}=osmRegion(OSM_SITES.find(s=>s.id==='baltimore'));
  assert.ok(water.some(p=>p.holes?.length&&waterAt([{ring:p.ring}],...inner)));
  assert.equal(waterAt(water,...inner),false);
  assert.equal(waterAt(water,...outer),true);
  check(...inner,true);
  check(...outer,false);
  const {bounds:[,,east]}=osmRegion(OSM_SITES.find(s=>s.id==='monaco'));
  const weight=x=>coastOverride(43.73,x,.8);
  assert.equal(weight(east+.00001),.8);
  assert.equal(weight(east),.8);
  close(weight(east-.0002),.4,1e-8);
  assert.equal(weight(east-.0005),0);
});

test('The antimeridian is continuous through ocean, Fiji, Chukotka and Wrangel Island',()=>{
  for(const [lat,dry] of [[0,false],[-16.84,true],[-16.49,true],[68.8,true],[70,false],[71.2,true],[-88,true]]) {
    const d=check(lat,-180,dry),h=surfaceHeight(lat,-180);
    if(lat===68.8||lat===71.2) assert.equal(d,6000,'Source clipping is not a coastline');
    if(lat===-16.84) assert.ok(d>1000);
    for(const lon of [-540,180,540,180-1e-9,-180+1e-9,180-Number.EPSILON*128]) {
      close(check(lat,lon,dry),d,.001);
      close(surfaceHeight(lat,lon),h,.001);
    }
  }
});

test('The poles have one height for every meridian and no artificial southern shoreline',()=>{
  for(const pole of [-90,90]) {
    const y=surfaceHeight(pole,0),d=pole===90?-6000:6000;
    for(let lon=-180;lon<=180;lon+=15) {
      close(surfaceHeight(pole,lon),y,1e-7);
      close(surfaceHeight(pole-Math.sign(pole)*1e-8,lon),y,.001);
      assert.equal(shoreDistance(pole,lon),d);
      assert.equal(shoreDistance(pole-Math.sign(pole)*2e-14,lon),d);
      assert.equal(shoreDistance(pole-Math.sign(pole)*.002,lon),d);
    }
  }
});

test('Biome samples cover all seven classes and keep deep water separate from low islands',()=>{
  for(const [lat,lon,biome] of [
    [0,-160,'ocean'],[24.3,9.5,'desert'],[-3.4,-61.7,'forest'],
    [45.83,6.865,'mountain'],[-79.7,85.6,'ice'],[27.988,86.925,'ice'],
    [-.5,-50.6,'wetland'],[15,-90,'grass'],
  ]) {
    const y=surfaceHeight(lat,lon);
    assert.equal(surfaceBiome(lat,lon,y),biome);
    assert.equal(surfaceBiome(lat,lon+360,y),biome);
    close(surfaceHeight(lat,lon-360),y,1e-5);
  }
  assert.ok(planetHeight(0,-160)<-1000);
  assert.equal(surfaceHeight(0,-160),0);
  // Tahiti is smaller than the coarse bathymetric footprint at this point.
  assert.ok(planetHeight(-17.65,-149.425)<0);
  assert.ok(natural(-17.65,-149.425));
  check(-17.65,-149.425,true);
});

test('Invalid positions do not index an unrelated surface cell',()=>{
  for(const fn of [surfaceHeight,shoreDistance]) for(const [lat,lon] of [[NaN,0],[90.01,0],[-91,4],[32,Infinity],[0,NaN]])
    assert.throws(()=>fn(lat,lon),RangeError);
});
