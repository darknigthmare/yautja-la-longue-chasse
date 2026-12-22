import assert from 'node:assert/strict';
import test from 'node:test';
import {api} from './spee-exo-fixture.mjs';

const {sky:tuning,exoWeather,daylight,duskExtinction,exoAir,skyFill,skyRadiance,sunTransmit}=api;
const biomes=Object.keys(tuning.turf);
const spots=[];
for(let lat=-80;lat<=80;lat+=20)for(let lon=-180;lon<180;lon+=30)spots.push({lat,lon});
const world=biome=>({id:'temoin-'+biome,biome});

test('la météo est la même pour tous au même lieu et au même instant, et reste bornée',()=>{
  for(const biome of biomes)for(const p of spots)for(const time of [0,5e6,9.1e7]){
    const w=exoWeather(world(biome),p,time);
    assert.deepEqual(w,exoWeather(world(biome),p,time));
    for(const k of ['cover','fall','wet','fog','grit','flash'])assert.ok(w[k]>=0&&w[k]<=1,`${biome} ${k} ${w[k]}`);
    assert.ok(w.wind>=0&&w.wind<60&&w.depth>0&&w.base>0&&w.name.length>2);
  }
});

test('le temps change sans saut, dans l’espace comme dans la durée',()=>{
  for(const biome of biomes)for(const p of spots){
    const a=exoWeather(world(biome),p,5e6),near=exoWeather(world(biome),{lat:p.lat+.0001,lon:p.lon},5e6),later=exoWeather(world(biome),p,5e6+1);
    for(const b of [near,later])for(const k of ['cover','fall','fog','grit'])assert.ok(Math.abs(a[k]-b[k])<.03,`${biome} ${k}`);
  }
});

test('chaque monde connaît du beau temps et des précipitations qui lui sont propres',()=>{
  for(const biome of biomes){
    const all=[0,1e6,2e6,3e6].flatMap(t=>spots.map(p=>exoWeather(world(biome),p,t)));
    assert.ok(all.some(w=>w.fall===0),biome+' sans accalmie');
    assert.ok(all.some(w=>w.fall>.3),biome+' toujours sec');
    assert.equal(new Set(all.map(w=>w.falling)).size,1);
  }
});

test('l’air ne crée ni valeur négative ni infinie, et la nuit s’éteint',()=>{
  for(const tint of [0x83cbd3,0xeb8358,0xc680c8,0])for(const sun of [-1,-.1,0,.05,.5,1])for(const up of [-1,0,.5,1]){
    const air=exoAir(tint,1,.6);
    for(const mu of [-1,0,1])for(const v of skyRadiance(air,up,mu,sun))assert.ok(Number.isFinite(v)&&v>=0);
    for(const v of Object.values(skyFill(air,sun,.7)).flat())assert.ok(Number.isFinite(v)&&v>=0);
  }
  assert.equal(daylight(-.3),0);assert.equal(daylight(.3),1);
});

test('le couchant est plus chaud que midi sous tous les ciels, même orangés',()=>{
  for(const tint of [0x83cbd3,0xeb8358,0xeeb26e,0xc680c8,0xafdcbd]){
    const air=exoAir(tint,.2,0),warmth=y=>{const [r,,b]=sunTransmit(air,y);return r/b;};
    assert.ok(warmth(.05)>warmth(.9),tint.toString(16));
    const [r,,b]=duskExtinction(air);assert.ok(b>r,tint.toString(16));
  }
});
