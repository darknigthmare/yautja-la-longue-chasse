import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const bundle=await build({stdin:{contents:`
export * from './anatomyTrophyGeometryV282.ts';
export * from './huntAnatomyTrophyV282.ts';
export {ANATOMY_PROFILES_V282,anatomyProfileForSpeciesV282} from './anatomyProfilesV282.ts';`,
  resolveDir:fileURLToPath(new URL('../app/game/systems/',import.meta.url)),loader:'ts'},
  bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
stop();
const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url)});
const r=compiled.exports;
const geometry=(species,part,options)=>r.anatomyTrophyGeometryV282(species,part,options);
const imageBank={human:{width:1024,height:1536},skull:{width:1254,height:1254},spine:{width:256,height:384}};
const blankBank={human:null,skull:null,spine:null};
const field={anchor:{x:120,y:80},size:62,elapsed:1.5,progress:.4,facing:1,rotation:.2};
const signature=g=>JSON.stringify(g?.primitives.map(p=>[p.kind,p.id,p.d??[p.cx,p.cy,p.rx,p.ry],p.fill]));

function recorder(failFill=false){
  const calls=[],images=[],stack=[];
  let state={filter:'brightness(.7)',globalAlpha:.37,lineWidth:3,lineCap:'butt',lineJoin:'bevel',fillStyle:'#012',strokeStyle:'#345'};
  const initial={...state};
  const context=new Proxy({canvas:{width:400,height:400},
    save(){stack.push({...state});},restore(){assert.ok(stack.length);state=stack.pop();},
    drawImage(...args){images.push(args);},
    fill(){if(failFill)throw new Error('test canvas interruption');calls.push(['fill']);},
    stroke(){calls.push(['stroke']);},
    ...Object.fromEntries(['translate','rotate','scale','beginPath','moveTo','lineTo','quadraticCurveTo','bezierCurveTo','ellipse','closePath','clip']
      .map(name=>[name,(...args)=>calls.push([name,...args])])),
  },{get:(target,key)=>key in target?target[key]:state[key],set:(_target,key,value)=>{state[key]=value;return true;}});
  return {context,calls,images,initial,state:()=>({...state}),depth:()=>stack.length};
}

test('all admitted species parts have bounded finite geometry; unknown identities never get a human fallback',()=>{
  let checked=0;
  for(const entry of r.ANATOMY_PROFILES_V282)for(const species of entry.speciesIds){
    const profile=r.anatomyProfileForSpeciesV282(species);
    for(const part of profile.parts){
      const g=geometry(species,part.partId);
      assert.ok(g,`${species}/${part.partId}`);
      assert.equal(g.family,profile.family);
      assert.equal(g.provenance,'original-procedural-v282');
      assert.equal(new Set(g.primitives.map(primitive=>primitive.id)).size,g.primitives.length,
        `${species}/${part.partId}: SVG keys must be unique`);
      const {x,y,width,height}=g.viewBox;
      assert.ok([x,y,width,height].every(Number.isFinite));assert.ok(width>0&&height>0);
      for(const primitive of g.primitives){
        if(primitive.kind==='path'){
          assert.equal(primitive.d,primitive.commands.map(command=>command.join(' ')).join(' '));
          for(const command of primitive.commands)assert.ok(command.slice(1).every(Number.isFinite));
        }else assert.ok([primitive.cx,primitive.cy,primitive.rx,primitive.ry].every(Number.isFinite));
      }
      checked++;
    }
  }
  assert.ok(checked>200);
  for(const species of ['unknown-human','friendly-yautja','foo-xeno-drone','__proto__'])assert.equal(geometry(species,'head'),null);
  assert.equal(geometry('xeno-drone','ear'),null);assert.equal(geometry('xeno-drone','eye'),null);
  assert.equal(geometry('weyland-synth','spine'),null);assert.equal(geometry('weyland-synth','skull'),null);
  assert.equal(geometry('oseris-iv--jungle-smuggler-drone','head'),null);
  assert.equal(geometry('rifle-soldier','head',{excludedPartIds:['head']}),null);
});

test('human, synthetic, xenomorph and Yautja heads have distinct structures, not palette-only variants',()=>{
  const human=geometry('rifle-soldier','head'),synthetic=geometry('weyland-synth','head'),xeno=geometry('xeno-drone','head'),yautja=geometry('bad-blood-duelist','head');
  assert.ok([human,synthetic,xeno,yautja].every(Boolean));
  assert.equal(new Set([human,synthetic,xeno,yautja].map(signature)).size,4);
  assert.ok(synthetic.primitives.some(p=>p.id.startsWith('neck-conduit')));
  assert.equal(synthetic.primitives.some(p=>/tooth|mandible|vertebra/.test(p.id)),false);
  assert.ok(xeno.primitives.some(p=>p.id==='elongated-dome'));
  assert.ok(xeno.primitives.some(p=>p.id==='inner-jaw'));
  assert.equal(xeno.primitives.some(p=>p.partId==='eye'||p.partId==='ear'),false);
  assert.equal(yautja.primitives.filter(p=>/^mandible-[0-3]$/.test(p.id)).length,4);
  assert.equal(synthetic.nativeHumanPart,undefined);assert.equal(xeno.nativeHumanPart,undefined);assert.equal(yautja.nativeHumanPart,undefined);
});

test('consumed index, hand, tooth, jaw and mandibule remain absent inside later parent pieces',()=>{
  const hand=geometry('rifle-soldier','hand',{excludedPartIds:['finger']});
  assert.equal(hand.primitives.some(p=>p.partId==='finger'),false);
  assert.ok(hand.primitives.some(p=>p.partId==='retained-finger'));
  const limb=geometry('rifle-soldier','limb',{excludedPartIds:['hand','finger']});
  assert.equal(limb.primitives.some(p=>['hand','finger','retained-finger'].includes(p.partId)),false);
  assert.ok(limb.primitives.some(p=>p.id==='forearm'));
  const human=geometry('rifle-soldier','head',{excludedPartIds:['jaw','tooth','eye','ear']});
  assert.equal(human.primitives.some(p=>['jaw','tooth','eye','ear'].includes(p.partId)),false);
  assert.equal(human.nativeHumanPart,undefined);
  const yautja=geometry('bad-blood-duelist','head',{excludedPartIds:['mandible','tooth']});
  assert.equal(yautja.primitives.filter(p=>/^mandible-[0-3]$/.test(p.id)).length,3);
  assert.equal(yautja.primitives.some(p=>p.partId==='mandible'||p.partId==='tooth'),false);
  const xeno=geometry('xeno-drone','head',{excludedPartIds:['jaw','tooth']});
  assert.ok(xeno.primitives.some(p=>p.id==='outer-jaw'),'outer jaw is not the selected inner jaw');
  assert.equal(xeno.primitives.some(p=>p.partId==='jaw'||p.partId==='tooth'),false);
  const synth=geometry('weyland-synth','head',{excludedPartIds:['eye']});
  assert.equal(synth.primitives.some(p=>p.partId==='eye'),false);
  assert.ok(synth.primitives.some(p=>p.partId==='retained-eye'));
});

test('small parts, synthetic optics, thoracic spur and caudal segment stay distinguishable',()=>{
  const parts=['finger','ear','eye','tooth','hand','jaw'];
  assert.equal(new Set(parts.map(part=>signature(geometry('rifle-soldier',part)))).size,parts.length);
  assert.notEqual(signature(geometry('rifle-soldier','eye')),signature(geometry('weyland-synth','eye')));
  assert.ok(geometry('weyland-synth','eye').primitives.some(p=>p.id==='optic-cable'));
  assert.equal(geometry('weyland-synth','eye').primitives.some(p=>p.id==='eye-globe'),false);
  assert.ok(geometry('xeno-praetorian','bone').primitives.some(p=>p.id==='thoracic-spur'));
  assert.equal(geometry('xeno-praetorian','bone').primitives.some(p=>p.id.startsWith('caudal')),false);
  assert.ok(geometry('xeno-drone','bone').primitives.some(p=>p.id==='caudal-spur'));
  assert.notEqual(signature(geometry('isles:python','bone')),signature(geometry('isles:sanglier','bone')));
});

test('field proportions keep small pieces smaller than a head without enlarging missing-child pieces',()=>{
  const height=(species,part,options)=>geometry(species,part,options).viewBox.height*.62;
  const finger=height('rifle-soldier','finger'),hand=height('rifle-soldier','hand');
  assert.ok(finger>=6&&finger<=8,`finger ${finger}`);
  assert.ok(hand>=10&&hand<=12,`hand ${hand}`);
  for(const part of ['ear','eye','tooth'])assert.ok(height('rifle-soldier',part)<8,part);
  assert.ok(height('weyland-synth','head')>=20&&height('weyland-synth','head')<=25);
  assert.ok(height('bad-blood-duelist','mandible')<11);
  const intact=geometry('rifle-soldier','hand'),missing=geometry('rifle-soldier','hand',{excludedPartIds:['finger']});
  assert.equal(signature({...intact,primitives:intact.primitives.filter(p=>p.partId!=='finger')}),signature(missing));
  const skull=geometry('xeno-drone','head'),withoutJaw=geometry('xeno-drone','head',{excludedPartIds:['jaw','tooth']});
  assert.equal(skull.primitives.find(p=>p.id==='elongated-dome').d,withoutJaw.primitives.find(p=>p.id==='elongated-dome').d);
});

test('Canvas consumes geometry commands and preserves state, mirrored attachment and reduced motion',()=>{
  for(const facing of [-1,1]){
    const record=recorder();
    const input={...field,speciesId:'xeno-drone',partId:'head',facing,reducedMotion:true};
    const g=geometry(input.speciesId,input.partId,input);
    assert.equal(r.drawAnatomyTrophyV282(record.context,blankBank,input),true);
    assert.deepEqual(record.calls[0],['translate',120,80]);
    assert.deepEqual(record.calls[1],['rotate',.2]);
    assert.deepEqual(record.calls[2],['scale',facing*.62,.62]);
    assert.equal(record.calls.filter(call=>call[0]==='beginPath').length,g.primitives.length);
    assert.equal(record.depth(),0);assert.deepEqual(record.state(),record.initial);assert.equal(record.images.length,0);
    const sourceCommands=g.primitives.filter(p=>p.kind==='path').flatMap(p=>p.commands);
    assert.equal(record.calls.filter(call=>call[0]==='bezierCurveTo').length,sourceCommands.filter(command=>command[0]==='C').length);
    assert.equal(record.calls.filter(call=>call[0]==='quadraticCurveTo').length,sourceCommands.filter(command=>command[0]==='Q').length);
  }
});

test('only intact raw human head/limb and human bone pieces may reuse legacy textures',()=>{
  for(const partId of ['head','limb','skull','spine']){
    const record=recorder();
    assert.equal(r.drawAnatomyTrophyV282(record.context,imageBank,{...field,speciesId:'rifle-soldier',partId}),true);
    assert.ok(record.images.length);assert.equal(record.depth(),0);assert.deepEqual(record.state(),record.initial);
  }
  for(const options of [{partId:'head',excludedPartIds:['eye']},{partId:'head',stage:'cleaned'},
    {partId:'limb',stage:'cleaned'},{partId:'head',reducedGore:true}]){
    const record=recorder();
    assert.equal(r.drawAnatomyTrophyV282(record.context,imageBank,{...field,speciesId:'rifle-soldier',...options}),true);
    assert.equal(record.images.length,0);assert.equal(record.depth(),0);assert.deepEqual(record.state(),record.initial);
  }
});

test('invalid draw inputs do not mutate context and interruptions restore existing vision state',()=>{
  const record=recorder();
  for(const bad of [{anchor:{x:NaN,y:0}},{size:0},{elapsed:-1},{progress:NaN},{facing:0},{speciesId:'unknown'}]){
    assert.equal(r.drawAnatomyTrophyV282(record.context,blankBank,{...field,speciesId:'rifle-soldier',partId:'head',...bad}),false);
  }
  assert.equal(record.calls.length,0);assert.equal(record.depth(),0);assert.deepEqual(record.state(),record.initial);
  const interrupted=recorder(true);
  assert.throws(()=>r.drawAnatomyTrophyV282(interrupted.context,blankBank,{...field,speciesId:'weyland-synth',partId:'component'}),/test canvas interruption/);
  assert.equal(interrupted.depth(),0);assert.deepEqual(interrupted.state(),interrupted.initial);
});
