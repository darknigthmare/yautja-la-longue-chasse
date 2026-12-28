import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { OSM_MAX_BYTES, readOSM } from '../app/game/spee/osmImport.ts';

const directory = new URL('../app/game/spee/data/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('osm-sources.json', directory)));
const square = [[5.371,43.291],[5.372,43.291],[5.372,43.292],[5.371,43.292],[5.371,43.291]];
const base = {
  ...manifest[0], id:'essai',name:'Essai',bounds:[5.37,43.29,5.38,43.30],origin:[5.375,43.295],
  roads:[],trees:[],water:[],parks:[],coast:[],
  buildings:[{id:'w42.0.0',ring:square,height:8,heightSource:'height'}],
};
const parse = data => readOSM(JSON.stringify(data),'test.json');

test('All Python exports preserve their land, paths, holes, licensing and local round trip', () => {
  for (const info of manifest) {
    const raw = readFileSync(new URL(info.file,directory),'utf8');
    const data = readOSM(raw,info.file);
    const input = JSON.parse(raw);
    assert.equal(JSON.stringify(input) + '\n', raw, info.id);
    for(const layer of Object.keys(info.counts)) assert.deepEqual(data[layer],input[layer]);
    assert.deepEqual(parse(data),data);
    assert.equal(data.attribution,info.attribution);
    assert.equal(data.licence,'ODbL-1.0');
    assert.equal(data.date,info.date);
    assert.equal(data.sourceSha256,info.sourceSha256);
  }
});

test('Local JSON strips personal fields and refuses unsupported input, oversize or inconsistent geometry', () => {
  const clean=parse({...base,user:'PRIVATE',buildings:[{...base.buildings[0],address:'PRIVATE'}]});
  assert.equal(JSON.stringify(clean).includes('PRIVATE'),false);
  assert.throws(()=>readOSM('é'.repeat(OSM_MAX_BYTES/2+1),'data.json'),/8 Mio/);
  assert.throws(()=>readOSM('binary','data.pbf'),/JSON SPEE/);
  assert.throws(()=>readOSM('bad','zone.json'),/illisible/);
  assert.throws(()=>parse({type:'FeatureCollection',features:[]}),/ODbL/);
  for(const variation of [
    {buildings:[]},{id:'../test'},{date:'2016-02-31'},{licence:'CC-BY'},{url:'http://example.test'},
    {origin:[5.39,43.2901]},{bounds:[-180,-90,180,90]},{bounds:[5.38,43.29,5.37,43.30]},
    {trees:Array(2001).fill(base.origin)}, {trees:[[5.371,'43.2']]},
    {buildings:[...base.buildings,...base.buildings]}, {coast:[{id:'w1',line:square.slice(0,2)}]},
  ]) assert.throws(()=>parse({...base,...variation}),/Import OSM/);
  for(const variation of [
    {height:0},{height:1e6},{ring:square.slice(0,4)}, {ring:[square[0],square[2],square[1],square[3],square[0]]},
    {ring:[square[0],square[1],square[1],square[2],square[0]]},
    {holes:[square.map(([x,y])=>[x+.002,y])]}, {holes:[square.map(([x,y])=>[x+.0001,y])]},
  ]) assert.throws(()=>parse({...base,buildings:[{...base.buildings[0],...variation}]}),/Import OSM/);
});

const executablePath = [process.env.SPEE_QA_CHROMIUM_PATH,chromium.executablePath()].find(f=>f&&existsSync(f));
test('XML stays local, removes identities and clips ways without drawing across gaps', {
  skip:!executablePath && 'Set SPEE_QA_CHROMIUM_PATH for the DOMParser proof.',
}, async t=>{
  const xml=`<?xml version="1.0" encoding="UTF-8"?>
  <osm version="0.6"><bounds minlat="43.29" minlon="5.37" maxlat="43.30" maxlon="5.38"/>
  <meta osm_base="2016-03-05T00:26:02Z"/>
  <node id="1" lat="43.291" lon="5.371" user="PRIVATE"/>
  <node id="2" lat="43.291" lon="5.372"/><node id="3" lat="43.292" lon="5.372"/>
  <node id="4" lat="43.292" lon="5.371"/>
  <node id="5" lat="43.294" lon="5.371"/><node id="6" lat="43.294" lon="5.385"/>
  <node id="7" lat="43.296" lon="5.385"/><node id="8" lat="43.296" lon="5.371"/>
  <node id="9" lat="43.295" lon="5.374"><tag k="natural" v="tree"/></node>
  <way id="10"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>
  <tag k="building" v="yes"/><tag k="building:levels" v="3"/><tag k="addr:street" v="PRIVATE"/>
  <tag k="roof:shape" v="hipped"/><tag k="roof:height" v="1.8 m"/>
  <tag k="roof:colour" v="#bc3321"/><tag k="building:material" v="brick"/></way>
  <way id="11"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/>
  <tag k="landuse" v="orchard"/></way>
  <way id="20"><nd ref="5"/><nd ref="6"/><nd ref="7"/><nd ref="8"/>
  <tag k="highway" v="residential"/><tag k="width" v="4.25 m"/></way></osm>`;
  const src=await build({entryPoints:['app/game/spee/osmImport.ts'],bundle:true,format:'iife',globalName:'parser',write:false});
  const browser=await chromium.launch({executablePath,headless:true,args:['--disable-dev-shm-usage']});
  t.after(()=>browser.close());
  const page=await browser.newPage();
  const requests=[];
  await page.route('**/*',route=>{requests.push(route.request().url());return route.abort();});
  await page.addScriptTag({content:src.outputFiles[0].text});
  const imported=await page.evaluate(text=>window.parser.readOSM(text,'exercice.osm'),xml);
  assert.deepEqual(await page.evaluate(text=>window.parser.readOSM(text,'exercice.xml'),xml),imported);
  // Only an explicit public entrance sharing a vertex can open a facade.
  const entrance=xml.replace('<node id="4"','<node id="15" lat="43.291" lon="5.3715"><tag k="entrance" v="main"/><tag k="access" v="yes"/></node><node id="4"')
    .replace('<nd ref="2"/>','<nd ref="15"/><nd ref="2"/>')
    .replace('lon="5.371"/><node id="6"', 'lon="5.371"><tag k="highway" v="crossing"/><tag k="crossing" v="zebra"/></node><node id="6"')
    .replace('k="width" v="4.25 m"/>','k="width" v="4.25 m"/><tag k="maxspeed" v="20 mph"/>');
  const custom=text=>page.evaluate(text=>window.parser.readOSM(text,'exercice.xml'),text);
  const mapped=await custom(entrance);
  assert.equal(mapped.buildings[0].publicDoor,1);
  assert.deepEqual(mapped.roads[0].crossings,[[0,'marked']]);
  assert.equal(mapped.roads[0].speedKmh,32);
  assert.equal(mapped.roads[1].crossings,undefined,'the other clipped piece has no shared crossing vertex');
  assert.deepEqual(parse(mapped),mapped);
  for(const sample of [entrance.replace('access" v="yes','access" v="private'),entrance.replace('building" v="yes','building" v="house')]){
    const b=(await custom(sample)).buildings[0];
    assert.equal(b.closed,true);assert.equal(b.publicDoor,undefined);
  }
  assert.equal(imported.name,'exercice');
  assert.equal(imported.date,'2016-03-05T00:26:02Z');
  assert.equal(imported.buildings[0].height,9);
  assert.equal(imported.buildings[0].heightSource,'levels');
  assert.equal(imported.buildings[0].levels,3);
  assert.equal(imported.buildings[0].roofShape,'hipped');
  assert.equal(imported.buildings[0].roofHeight,1.8);
  assert.equal(imported.buildings[0].roofColor,'#bc3321');
  assert.equal(imported.buildings[0].material,'brick');
  assert.equal(imported.parks[0].cover,'orchard');
  assert.deepEqual(imported.roads.map(r=>r.id),['w20.0','w20.1']);
  assert.deepEqual(imported.roads[1].line,[[5.38,43.296],[5.371,43.296]]);
  assert.equal(imported.roads[0].width,4.25);
  assert.deepEqual(imported.trees,[[5.374,43.295]]);
  assert.deepEqual(parse(imported),imported);
  assert.equal(JSON.stringify(imported).includes('PRIVATE'),false);
  for (const bad of [
    xml.replace('<osm ', '<!DOCTYPE osm SYSTEM "https://example.test/osm.dtd"><osm '),
    xml.replace('<osm ', '<?xml-stylesheet href="https://example.test/style"?><osm '),
    xml.replace('ref="5"','ref="333"'), xml.replace(/<bounds.*?\/>/,''),
    xml.replace('id="3"','id="2"'),xml.replace('k="highway" v="residential"','k="natural" v="coastline"'),
    xml.replace('</osm>','<relation id="1"><tag k="type" v="multipolygon"/><tag k="natural" v="water"/></relation></osm>'),
  ]) await assert.rejects(page.evaluate(text=>window.parser.readOSM(text,'test.osm'),bad),/Import OSM/);
  assert.deepEqual(requests,[]);
});
