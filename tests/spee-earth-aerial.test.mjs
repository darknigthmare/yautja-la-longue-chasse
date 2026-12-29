import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import survey from '../app/game/spee/data/aerial.json' with {type:'json'};
import countries from '../app/game/spee/data/countries.json' with {type:'json'};
import {countryAt,geographicIndex,openPhotoAt,orthophotoServices,photoURL} from '../app/game/spee/earthAerial.ts';
import {createGlobeStream,globeWindow} from '../app/game/spee/globeDetail.ts';

function decode(meta){
  const packed=readFileSync(new URL('../public/game/spee/'+meta.file,import.meta.url));
  assert.equal(packed.length,meta.size);
  assert.equal(createHash('sha256').update(packed).digest('hex'),meta.sha256);
  const bytes=inflateSync(packed);
  assert.equal(bytes.length,meta.raw);
  return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
}
const atlas=decode(countries),cat=decode(survey);
const tick=()=>new Promise(q=>setImmediate(q));

test('geographic labels use complete ordered rows, wrapping at the antimeridian and ignoring offshore gaps',()=>{
  let begin=0;
  const start=(countries.height+1)*4;
  for(let i=0;i<countries.height;i++){
    const end=atlas.getUint32(4*i+4,true);assert.ok(end>begin);
    assert.equal(atlas.getUint16(start+4*begin,true),0);
    let last=-1;
    for(let k=begin;k<end;k++){
      const j=atlas.getUint16(start+4*k,true);
      assert.ok(j>last&&j<countries.width);
      assert.ok(atlas.getUint16(start+4*k+2,true)<countries.regions.length);last=j;
    }
    begin=end;
  }
  assert.equal(start+begin*4,atlas.byteLength);
  for(const [lat,lon,code] of [[48.85,2.29,'FRA'],[35,138,'JPN'],[49.1,-123,'CAN'],[-33.92,18.42,'ZAF'],
    [-12.02,-77.03,'PER'],[-89.99,130,'ATA'],[0,0,undefined],[NaN,7,undefined]])
    assert.equal(countryAt(atlas,lat,lon+360)?.code,code);
  assert.deepEqual(countryAt(atlas,45,180),countryAt(atlas,45,-180));
});

test('open image index stores only numeric footprints, dates, resolutions and OIN identifiers',()=>{
  assert.equal(survey.raw,survey.cells*8+survey.indices*2+survey.records*45);
  assert.ok(survey.inspected>=21000&&survey.records>=18000);
  let prev=-1,offset=0;
  const seen=new Set();
  for(let i=0;i<survey.cells;i++){
    const key=cat.getUint16(i*8,true);
    assert.ok(key>prev&&key<360*180);prev=key;
    assert.equal(cat.getUint32(i*8+4,true),offset);
    const count=cat.getUint16(i*8+2,true);assert.ok(count>0);
    for(let j=offset;j<offset+count;j++)seen.add(cat.getUint16(survey.cells*8+j*2,true));
    offset+=count;
  }
  assert.equal(offset,survey.indices);assert.equal(seen.size,survey.records);
  const lagos=openPhotoAt(cat,6.46405,3.3906,165);
  assert.equal(lagos.zoom,18);assert.match(lagos.name,/2019/);
  const url=photoURL(lagos,133540,126355,18);
  assert.match(url,/^https:\/\/titiler\.hotosm\.org\/cog\/tiles\/WebMercatorQuad\/18\/133540\/126355@1x\?url=https:\/\/oin-hotosm-temp\.s3\.us-east-1\.amazonaws\.com\/[a-f0-9]{24}\/\d+\/[a-f0-9]{24}\.tif$/);
  assert.ok(openPhotoAt(cat,-.978,-80.422,120));
  assert.equal(openPhotoAt(cat,0,0,120),undefined);
  assert.equal(openPhotoAt(cat,90,7,120),undefined);
});

test('country and OIN data are read in order, never needed in orbit and optional for the global satellite',async()=>{
  const files=[];
  const index=geographicIndex(async f=>{files.push(f.file);return f===survey?cat:atlas;});
  index.update(48,2,9000000,true);await tick();
  assert.equal(files.length,0);
  index.update(48,2,23000,false);await tick();
  const positions=[["AUT",48.205,16.381,18],["NLD",52.34,4.87,20],["CHE",46.948,7.447,18],["ESP",40.419,-3.69,18],["FRA",48.859,2.294,19],["USA",40.784,-73.956,16]];
  for(const [id,lat,lon,zoom] of positions){
    index.update(lat,lon,100,true);
    const service=index.best(lat,lon,100);
    assert.equal(service.id,id);
    const window=globeWindow(lat,lon,25,undefined,undefined,service);
    assert.equal(window.zoom,zoom);assert.equal(window.cells.length,16);
    assert.ok(window.cells.every(t=>!t.url.includes('$')&&t.url.startsWith('https://')));
  }
  index.update(6.46,3.39,115,false);await tick();assert.equal(files.length,1);
  index.update(6.46,3.39,115,true);await tick();assert.equal(files.length,2);
  assert.match(index.best(6.46,3.39,115).name,/OpenAerialMap/);
  assert.equal(index.best(52.543,13.392,90),undefined);
  index.release();assert.equal(index.best(48.85,2.29,30),undefined);
});

test('at street scale a Sentinel underlay is fetched first, no provider leaks into an adjacent view or a local folder',async t=>{
  const original=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>({clearRect(){},drawImage(){}})})};
  t.after(()=>{globalThis.document=original;});
  let now=0;
  const calls=[],released=[],tile=url=>({width:256,height:256,close:()=>released.push(url)});
  const stream=createGlobeStream(async url=>{
    calls.push(url);
    if(url.includes('swisstopo'))throw Error('offline');
    return tile(url);
  },()=>now,async()=>tile('local'));
  const load=async(source)=>{
    for(let i=0;i<35;i++){
      stream.update(48.859,2.294,95,4096,source);
      if(!stream.status().loading)break;
      now+=340;await tick();
    }
  };
  stream.toggle(true);
  await load(orthophotoServices.FRA);
  assert.match(calls[0],/maps.eox.at.*\/14\//);
  assert.equal(calls.filter(s=>s.includes('data.geopf.fr')).length,16);
  assert.equal(stream.status().loaded,16);assert.equal(stream.status().zoom,19);
  assert.ok(stream.status().metresPerPixel<.21);
  assert.match(stream.status().credit,/IGN/);
  await load(orthophotoServices.CHE);
  assert.ok(stream.status().errors>0);assert.equal(stream.status().loaded,0);
  assert.ok(stream.status().fallback>0);assert.equal(stream.status().aerial,undefined);
  assert.equal(stream.uniforms.satelliteFrame.value.w,1);
  const k=calls.length;
  const cell=globeWindow(48.859,2.294,95).cells[0];
  stream.local([new File(['test'],'14-'+cell.tx+'-'+cell.ty+'.png')]);
  await load(orthophotoServices.FRA);
  assert.equal(calls.length,k);assert.equal(stream.status().mode,'local');
  assert.equal(stream.status().loaded,1);
  stream.toggle(false);assert.equal(stream.status().cached,0);
  assert.ok(released.length>=17);
});
