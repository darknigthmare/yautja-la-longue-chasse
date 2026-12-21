import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import catalogue from '../app/game/spee/data/planetRivers.json' with {type:'json'};
import { OSM_SITES } from '../app/game/spee/geo.ts';
import { surveyedPort } from '../app/game/spee/planetBanks.ts';
import { advanceGeo } from '../app/game/spee/planetGeodesy.ts';
import { riverBank } from '../app/game/spee/planetRivers.ts';
import { surfacePoint, shoreDistanceV7 } from '../app/game/spee/planetSurface.ts';
import { inlandWater } from '../app/game/spee/planetWater.ts';

const widths=[600,600,390,250,150,108,76,54,38,28,20];
function near(value,expected,tolerance) {
  if(!(Math.abs(value-expected)<=tolerance)) assert.fail(value+' vs '+expected+' ± '+tolerance);
}

test('All 244,454 segment midpoints lie in channels of the expected rank or wider overlaps',()=>{
  // The reference digest was computed from the pinned GeoJSON, independent
  // of the varint encoder. Hash names, ranks, path lengths and absolute XY.
  const hash=createHash('sha256');
  const bytes=Buffer.from(catalogue.data,'base64');
  let offset=0,paths=0,segments=0,aligned=0;
  function read() {
    let n=0,factor=1,byte;
    do {
      byte=bytes[offset++];
      n+=factor*(byte%128);
      factor*=128;
    } while(byte>=128);
    return n;
  }
  function delta() {
    const n=read();
    return n%2?-(n+1)/2:n/2;
  }
  const distribution=Array(widths.length).fill(0);
  assert.equal(catalogue.sha256,'bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a');
  assert.equal(catalogue.features.length,1201);
  for(const [name,rank,count] of catalogue.features) {
    const header=Buffer.alloc(12);
    header.writeUInt32LE(Buffer.byteLength(name));
    header.writeUInt32LE(rank,4);
    header.writeUInt32LE(count,8);
    hash.update(header).update(name);
    assert.ok(widths[rank]&&count>0);
    for(let i=0;i<count;i++) {
      const n=read();
      assert.ok(n>=2&&n<=catalogue.segments+1);
      const points=Buffer.alloc(4+n*8);
      points.writeUInt32LE(n);
      let x=0,y=0;
      for(let j=0;j<n;j++) {
        const a=x,b=y;
        x+=delta();y+=delta();
        points.writeInt32LE(x,4+8*j);
        points.writeInt32LE(y,8+8*j);
        assert.ok(Math.abs(y)<=90e5&&Math.abs(x)<=180e5);
        if(!j)continue;
        assert.ok(x!==a||y!==b);
        segments++;
        distribution[rank]++;
        const lat=(b+y)/2e5,lon=(a+x)/2e5;
        const river=riverBank(lat,lon);
        assert.ok(river&&river.distance<=-widths[rank]/2+1e-5);
        if(river.width===widths[rank]) {
          near(river.axisLat,lat,1e-8);
          near(river.axisLon,lon,1e-8);
          near(river.lateral,0,1e-5);
          // The ratio of east to north scale follows from WGS84 flattening.
          const f=1/298.257223563,c=Math.cos(lat*Math.PI/180);
          const ratio=c*(1+f*(2-f)*c*c/(1-f)**2);
          const bearing=Math.atan2((x-a)*ratio,y-b);
          near(Math.cos(bearing-river.flow),1,1e-10);
          aligned++;
        }
      }
      hash.update(points);
      paths++;
    }
  }
  assert.equal(hash.digest('hex'),'15ce45d03ebc90e743886322ccc273d90a0f8ba14d10926f9202d5a2df58dc75');
  assert.equal(offset,bytes.length);
  assert.equal(paths,1992);
  assert.equal(segments,catalogue.segments);
  assert.equal(segments,244454);
  assert.deepEqual(distribution,[11,8944,10302,18336,19964,15209,42430,54681,49044,24840,693]);
  assert.equal(aligned,244438);
});

const axes=[
  ['Nil',18.144135,33.95102,600],['Amazone',-1.87619,-53.57415,600],
  ['Mississippi',39.621895,-91.229805,108],['Murray',-34.063085,141.08957,250],
  ['Yangtsé',30.65139,111.32724,600],['Danube',43.785955,23.979175,390],
  ['Yukon',61.92902,-160.2848,250],['Lena',60.583665,123.12196,600],
  ['Gange',24.350775,88.598765,250],['Rhin',51.83741,6.180635,150],
  ['Tibre',43.25332,12.385995,54],['Tamise',51.67406,-1.8931,76],
];

test('WGS84 transects on both banks cross the wet boundary and the 350 m influence limit',()=>{
  for(const [name,lat,lon,width] of axes) {
    const channel=riverBank(lat,lon),water=surfacePoint(lat,lon);
    assert.equal(channel.name,name);
    assert.equal(channel.width,width);
    near(channel.distance,-width/2,1e-5);
    assert.equal(water.inland,'river');
    assert.equal(water.name,name);
    assert.equal(water.width,width);
    assert.equal(water.flow,channel.flow);
    assert.ok(water.estimated&&water.wet&&water.height>0);
    for(const side of [-1,1]) {
      const heading=channel.flow+side*Math.PI/2;
      for(const gap of [-2,2,348,352]) {
        const radius=width/2+gap;
        const p=advanceGeo({lat,lon},heading,radius);
        const bank=riverBank(p.lat,p.lon),ground=surfacePoint(p.lat,p.lon);
        if(gap>350) {
          assert.equal(bank,null);
          assert.equal(ground.inland,undefined);
          continue;
        }
        assert.equal(bank.name,name);
        near(bank.distance,gap,.05);
        near(bank.lateral,side*radius,.05);
        assert.equal(ground.wet,gap<0);
        near(ground.shore,gap,.05);
        if(gap===-2)near(ground.height,water.height,.05);
        if(gap===2)assert.ok(ground.height>water.height);
      }
    }
  }
});

test('Periodic longitudes, empty ocean, poles and invalid probes',()=>{
  for(const [name,lat,lon,width] of axes)for(const wrap of [-720,-360,360,720]) {
    const channel=riverBank(lat,lon+wrap);
    assert.equal(channel.name,name);
    near(channel.distance,-width/2,1e-5);
    near(channel.axisLon,lon,1e-8);
  }
  for(const p of [[0,0],[90,30],[-90,-155],[45,180],[45,-180]])assert.equal(riverBank(...p),null);
  for(const p of [[NaN,0],[91,0],[-91,0],[0,Infinity],[0,NaN]])assert.throws(()=>riverBank(...p),RangeError);
});

test('A wider confluence wins and separate Mississippi paths do not bridge Winnibigoshish',()=>{
  // At this Aldan midpoint the 150 m channel lies inside the Lena corridor.
  const junction=riverBank(63.484645,129.383715);
  assert.equal(junction.name,'Lena');
  near(junction.distance,-124.02,.01);
  assert.ok(junction.distance< -150/2);
  const west=[47.40563,-94.32649],east=[47.43281,-94.09411];
  assert.equal(riverBank(...west).name,'Mississippi');
  assert.equal(riverBank(...east).name,'Mississippi');
  assert.equal(riverBank(47.41922,-94.2103),null);
  assert.equal(surfacePoint(...west).inland,'river');
  for(const p of [east,[47.41922,-94.2103]]) {
    const s=surfacePoint(...p);
    assert.ok(s.wet&&s.inland==='lake');
    assert.equal(s.name,'Winnibigoshish');
    assert.equal(s.height,inlandWater(...p).level);
  }
});

test('Ticino and Lake Maggiore switch labels continuously on the shared dry bank',()=>{
  const lon=8.848;
  let south=46.170285,north=46.17029;
  for(let i=0;i<20;i++) {
    const lat=(north+south)/2;
    if(riverBank(lat,lon).distance<inlandWater(lat,lon).distance)north=lat;
    else south=lat;
  }
  const a=surfacePoint(south,lon),b=surfacePoint(north,lon);
  assert.equal(a.name,'lac Majeur');
  assert.equal(b.name,'Ticino');
  assert.ok(!a.wet&&!b.wet&&a.shore>199&&a.shore<201);
  near(a.shore,b.shore,.001);
  near(a.height,b.height,.001);

  // The source ends before the polygon. Do not silently fill this gap.
  const end={lat:46.17170,lon:8.84319};
  const river=riverBank(end.lat,end.lon),lake=inlandWater(end.lat,end.lon);
  near(river.distance,-19,1e-5);
  near(lake.distance,113.77,.05);
  for(const [metres,kind,wet] of [[18,'river',true],[45,'river',false],[95,'lake',false],[200,'lake',true]]) {
    const p=advanceGeo(end,river.flow,metres),s=surfacePoint(p.lat,p.lon);
    assert.equal(s.inland,kind);
    assert.equal(s.wet,wet);
    if(wet&&kind==='lake')assert.equal(s.height,lake.level);
  }
});

test('Local harbour waters and quays stay authoritative, Vaduz retains the Rhine bank',()=>{
  const ports={
    monaco:[43.7352572,7.4251594],'cap-d-ail':[43.7165,7.3945],
    roquebrune:[43.7566,7.463],'new-york':[40.73345,-74.0125],
    singapore:[1.2835,103.8575],baltimore:[39.2741,-76.5993],
  };
  for(const [id,water] of Object.entries(ports)) {
    const site=OSM_SITES.find(s=>s.id===id);
    for(const [lat,lon,wet] of [[...water,true],[site.lat,site.lon,false]]) {
      assert.ok(surveyedPort(lat,lon));
      const s=surfacePoint(lat,lon);
      assert.equal(s.wet,wet);
      assert.equal(s.height===0,wet);
      assert.equal(s.inland,undefined);
      assert.equal(s.shore,shoreDistanceV7(lat,lon));
    }
  }
  const p=[47.13044,9.5126];
  assert.equal(surveyedPort(...p),false);
  const reach=surfacePoint(...p);
  assert.equal(reach.inland,'river');
  assert.equal(reach.name,'Rhein');
  assert.equal(reach.wet,false);
  near(reach.shore,51.25,.1);
});
