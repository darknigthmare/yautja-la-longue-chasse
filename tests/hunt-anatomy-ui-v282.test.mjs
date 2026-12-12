import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build,stop} from 'esbuild';

const bundle=await build({stdin:{contents:`
export {ConservationSpecimenV271} from './ConservationSpecimenV271';
export {AnatomyTrophyGlyphV282} from './AnatomyTrophyGlyphV282';
export {default as HuntRitesMenuV77} from './HuntRitesMenuV77';
export {makeAnatomySpecimenV112} from './systems/anatomyHarvestV112';
export {solveTrophySpineV270} from './systems/huntRitualPresentationV270';
export {clipMissingHumanPartsV282,humanPartSocketV282} from './systems/huntHumanPartMasksV282';`,
  resolveDir:fileURLToPath(new URL('../app/game/',import.meta.url)),loader:'tsx'},
  bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',loader:{'.module.css':'empty'},
  external:['react','react/jsx-runtime'],logLevel:'silent'});
stop();const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url)});
const r=compiled.exports;
const markup=(component,props)=>renderToStaticMarkup(createElement(component,props));

test('workshop stages retain a different registered geometry for every admitted prey family',()=>{
  const choices=[['colonial-marine','eye','human'],['weyland-synth','head','synthetic'],['xeno-drone','head','xenomorph'],
    ['bad-blood-duelist','mandible','yautja'],['hell-hound-stalker','tooth','fauna']];
  for(const [speciesId,partId,family] of choices)for(const stage of ['raw','cleaned','treated','dried','mounted']){
    const html=markup(r.ConservationSpecimenV271,{item:{speciesId,partId,stage},reducedGore:false});
    assert.ok(html.includes(`data-anatomy-family-v282="${family}"`));
    assert.ok(html.includes(`data-anatomy-part-v282="${partId}"`));
    assert.doesNotMatch(html,/flayed-human\.png|human-skull\.png/);
    const rawMandible=speciesId==='bad-blood-duelist'&&stage==='raw';
    const cleanedMandible=speciesId==='bad-blood-duelist'&&stage!=='raw';
    const cleanedSynth=speciesId==='weyland-synth'&&stage!=='raw';
    const houndTooth=speciesId==='hell-hound-stalker'&&partId==='tooth';
    const expected=rawMandible?'raw-badblood-left-mandible.png'
      :cleanedMandible?'cleaned-badblood-left-mandible.png'
        :cleanedSynth?'cleaned-weyland-synth-head.png'
          :houndTooth?(stage==='raw'?'raw':'cleaned')+'-hell-hound-lower-jaw.png':null;
    assert.equal((html.match(/<image /g)??[]).length,expected?1:0,'only the exact registered slot receives its own raster');
    if(expected)assert.ok(html.includes('/game/assets/'+(houndTooth&&stage==='raw'?'v285':'v284')+'/hunt-trophy-art/'+expected));
    if(houndTooth)assert.ok(html.includes('<clipPath')&&html.includes('clipPathUnits="userSpaceOnUse"'),
      'The original parent image only supplies the measured tooth contour');
    assert.equal(html.includes('data-conservation-mounted'),stage==='mounted');
  }
});

test('workshop displays real absent components and never replaces a partial head with its intact image',()=>{
  const child=r.makeAnatomySpecimenV112('run','body','colonial-marine','harvest-eye',100,true,'careful');
  const head=r.makeAnatomySpecimenV112('run','body','colonial-marine','harvest-head',100,true,'careful',undefined,[child]);
  for(const stage of ['raw','mounted']){
    const html=markup(r.ConservationSpecimenV271,{item:{...head,stage},reducedGore:false});
    assert.match(html,/data-specimen-missing-v282/);assert.match(html,/œil ou capteur optique/);
    assert.doesNotMatch(html,/<image |flayed-human\.png|human-skull\.png/);
  }
});

test('unknown glyphs stay absent and optional descriptive SVGs expose an accessible label',()=>{
  assert.equal(markup(r.AnatomyTrophyGlyphV282,{speciesId:'unknown-synth',partId:'head'}),'');
  const html=markup(r.AnatomyTrophyGlyphV282,{speciesId:'weyland-synth',partId:'head',title:'Tête synthétique récupérée'});
  assert.match(html,/role="img"/);assert.match(html,/aria-label="Tête synthétique récupérée"/);
  assert.doesNotMatch(html,/aria-hidden="true"/);
});

test('registered source masks intersect for parent and child without toggling missing pixels back on',()=>{
  const calls=[];
  const context={beginPath:()=>calls.push(['begin']),rect:(...args)=>calls.push(['rect',...args]),clip:rule=>calls.push(['clip',rule])};
  r.clipMissingHumanPartsV282(context,70,['finger','hand','finger']);
  assert.equal(calls.filter(call=>call[0]==='clip').length,2,'each unique part owns an intersecting clip');
  assert.ok(calls.filter(call=>call[0]==='clip').every(call=>call[1]==='evenodd'));
  assert.equal(calls.filter(call=>call[0]==='rect').length,4);
  assert.equal(r.humanPartSocketV282('unknown',70),null);
  const socket=r.humanPartSocketV282('hand',70);assert.ok(Number.isFinite(socket.x)&&Number.isFinite(socket.y));
});


test('a lowered long trophy keeps every segment length and rests above the real floor in both directions',()=>{
  const base={anchor:{x:120,y:584},length:60,elapsed:3,progress:1,segments:8};
  assert.ok(r.solveTrophySpineV270(base).tip.y>621,'the fixture really reaches beneath the support');
  for(const facing of [-1,1])for(const reducedMotion of [false,true])for(let n=0;n<40;n++){
    const chain=r.solveTrophySpineV270({...base,facing,reducedMotion,elapsed:n/20,floorY:621});
    const points=[...chain.joints,chain.tip];
    for(let i=0;i<chain.joints.length;i++){
      assert.ok(Math.abs(Math.hypot(points[i+1].x-points[i].x,points[i+1].y-points[i].y)-7.5)<1e-8);
      assert.ok(points[i+1].y<=621+1e-8,'the chain never crosses the support');
    }
  }
});
