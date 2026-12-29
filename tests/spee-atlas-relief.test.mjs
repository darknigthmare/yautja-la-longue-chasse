import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasRelief,atlasWidth} from '../app/game/spee/atlasRelief.ts';
import {planetHeight} from '../app/game/spee/planetRelief.ts';
import {groundDetail} from '../app/game/spee/planetDEM.ts';

const centre=4*(atlasWidth**2-1)/2;
const height=(a,i=centre)=>a.pixels[i]*256+a.pixels[i+1]-12000;
const hill=(value,source='levé',resolutionM=30)=>({height:value,source,resolutionM,weight:1});
function suite(read){
  let time=0,revision=1;
  const report=atlasRelief(read,()=>revision,()=>time);
  const step=p=>{time+=20;return report.update(p);};
  function build(p){
    const from=report.status().completed;
    for(let i=0;i<48;i++){
      const patch=step(p);
      if(report.status().completed>from)return patch;
    }
    assert.fail('L’atlas ne publie aucune grille');
  }
  return {...report,step,build,revise:()=>revision++};
}

test('Globe · la maille locale porte une altitude signée et les deux gradients dans le bon sens',()=>{
  let reads=0;
  const chart=suite((lat,lon)=>{reads++;return hill(-390+lat*7000+lon*5000);});
  const p={lat:0,lon:0,span:1800},patch=chart.build(p);
  assert.equal(height(patch),-390);
  assert.ok(patch.pixels[centre+2]<128&&patch.pixels[centre+3]<128);
  assert.equal(patch.sample,30);
  assert.equal(reads-(atlasWidth+2)**2,17);
  const old=reads;
  for(let i=0;i<150;i++)assert.equal(chart.step({...p,span:1850,lat:.002}),patch);
  assert.equal(reads-old,150);
  assert.equal(chart.status().completed,1);
  assert.ok(chart.status().bytes<=800*1024);
});

test('Globe · un zoom rapide ne lance pas un chantier par image, seuls les résultats complets deviennent visibles',()=>{
  let level=628,reads=0;
  const chart=suite(()=>{reads++;return hill(level);});
  const p={lat:19,lon:-151,span:1250};
  for(let i=0;i<100;i++)assert.equal(chart.step({...p,lon:-151+i*.05}),undefined);
  assert.equal(reads,100);
  const a=chart.build(p);
  assert.equal(height(a),628);
  level=880;chart.revise();
  for(let i=0;i<11;i++)assert.equal(chart.step(p),a);
  assert.ok(chart.status().rows>0&&chart.status().rows<259);
  level=300;chart.revise();
  assert.equal(chart.step(p),a);assert.equal(chart.status().cancelled,1);
  const b=chart.build(p);
  assert.notEqual(a,b);assert.equal(height(b),300);
  assert.equal(height(a),628);
  assert.ok(chart.status().bytes<=800*1024);
  assert.equal(chart.step({...p,span:520000}),undefined);
  assert.equal(chart.status().bytes,0);
});

test('Globe · pas de coupure à 180° et tous les méridiens donnent un même sommet aux deux pôles',()=>{
  const read=(lat,lon)=>{
    assert.ok(lat>=-90&&lat<=90&&lon>=-180&&lon<180);
    return hill(500+lat+3400*Math.sin(lon*Math.PI/180));
  };
  const shader=suite(read),p={lat:0,lon:179.99999,span:2048};
  const a=shader.build(p);
  assert.equal(shader.step({...p,lon:-179.99999}),a);
  assert.equal(height(a),500);
  assert.ok(Math.abs(height(a,centre+4)-height(a,centre-4))<3);
  for(const lat of [-90,90]){
    const b=shader.build({...p,lat,lon:41});
    for(let i=-128;i<=128;i++)assert.equal(height(b,centre+4*i),500+lat);
    assert.ok(Number.isFinite(b.dx)&&b.dx<=360/256);
  }
});

test('Globe · le terrain résident reste en dessous des vides et sert sans chargement en vol lointain',()=>{
  let off=false;
  const p={lat:43.821,lon:7.354,span:16500};
  const chart=suite((lat,lon)=>off?null:groundDetail(lat,lon));
  const a=chart.build(p);
  assert.equal(a.source,'SRTM3');
  assert.equal(height(a),Math.round(groundDetail(p.lat,p.lon).height));
  const alpine={lat:47.141,lon:9.521,span:5100},b=chart.build(alpine);
  assert.equal(b.source,'Copernicus GLO-30');
  assert.equal(height(b),Math.round(groundDetail(alpine.lat,alpine.lon).height));
  off=true;
  assert.equal(chart.step(alpine),undefined);
  const mixed=suite(()=>({...hill(357),weight:.5})).build(p);
  assert.equal(height(mixed),Math.round((357+planetHeight(p.lat,p.lon))/2));
});

test('Globe · le budget limite une trame lente à une ligne et borne une horloge figée',()=>{
  let t=0;
  const globe=atlasRelief(()=>hill(100),()=>0,()=>t+=4);
  const p={lat:3,lon:18,span:300};
  globe.update(p);t=300;globe.update(p);
  assert.equal(globe.status().rows,1);
  globe.update(p,0);assert.equal(globe.status().rows,1);
  globe.update(p,10000);assert.equal(globe.status().rows,25);
  globe.close();assert.equal(globe.status().bytes,0);
});
