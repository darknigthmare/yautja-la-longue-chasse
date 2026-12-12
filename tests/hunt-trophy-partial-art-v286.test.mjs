import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const plain=value=>JSON.parse(JSON.stringify(value));
async function load(registrations){
  const contents=`export * from './app/game/systems/huntTrophySpriteArtV284.ts';`
    +(registrations===undefined?`export * from './tests/helpers/huntTrophyPartialV286.mjs';`:'');
  const bundled=await build({stdin:{contents,resolveDir:root},bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent',
    plugins:registrations===undefined?[]:[{name:'unit-art-metadata',setup(builder){
      builder.onLoad({filter:/\/huntTrophySpriteDataV284\.ts$/},()=>({loader:'ts',
        contents:`export const HUNT_TROPHY_SPRITE_DATA_V284=${JSON.stringify(registrations)};`}));
    }}]});
  const compiled={exports:{}};
  runInNewContext(bundled.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),URL,TextEncoder,TextDecoder});
  return compiled.exports;
}
// Numerical fixtures are never written as artwork or registered in the game.
const whole={id:'whole-jaw',speciesId:'xeno-drone',partId:'jaw',stages:['raw'],
  imageSrc:'/game/rituals/v286/whole-jaw.png',sha256:'a'.repeat(64),imageWidth:256,imageHeight:256,
  alphaBounds:{left:50,top:32,width:140,height:160},pivot:{x:100,y:40},tip:{x:100,y:200},
  referenceHeightAtSize62:16,artStatus:'generated-review-draft'};
const partial={...whole,id:'partial-jaw',imageSrc:'/game/rituals/v286/partial-jaw.png',excludedPartIds:['tooth'],
  intactReferenceId:whole.id,alphaBounds:{left:50,top:32,width:140,height:100},referenceHeightAtSize62:10};
const prepared={...partial,id:'prepared-jaw',stages:['cleaned','treated','dried','mounted'],imageSrc:'/game/rituals/v286/prepared-jaw.png'};
const closedHead={...prepared,id:'head-without-mandible-and-tooth',speciesId:'bad-blood-duelist',partId:'head',
  excludedPartIds:['mandible','tooth'],intactReferenceId:'whole-head',imageSrc:'/game/rituals/v286/partial-head.png'};
const wholeHead={...whole,id:'whole-head',speciesId:'bad-blood-duelist',partId:'head',stages:['cleaned'],imageSrc:'/game/rituals/v286/whole-head.png'};
const [api,unit,ambiguous]=await Promise.all([
  load(),load([whole,partial,prepared,closedHead,wholeHead,
    {...partial,id:'duplicate-child',excludedPartIds:['tooth','tooth']},
    {...partial,id:'foreign-child',excludedPartIds:['component']},
    {...partial,id:'self-exclusion',excludedPartIds:['jaw']},
    {...partial,id:'unadmitted',speciesId:'hell-hound-stalker',partId:'head'},
  ]),load([whole,partial,{...partial,id:'second-partial-jaw'}]),
]);
stop();

test('exact child absence chooses only the partial image and never aliases malformed footprints',()=>{
  assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',{stage:'raw'}).id,whole.id);
  assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',{stage:'raw',excludedPartIds:[]}).id,whole.id);
  assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',{stage:'raw',excludedPartIds:['tooth']}).id,partial.id);
  for(const stage of prepared.stages){
    assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',{stage,excludedPartIds:['tooth']}).id,prepared.id);
    assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',{stage}),null,'no prepared intact image is registered in this fixture');
  }
  for(const excludedPartIds of [null,'tooth',{},[null],[''],['Tooth'],['unknown'],['tooth','tooth'],
    ['jaw'],['component'],['eye'],['tooth','eye'],Array(33).fill('tooth')]){
    const options={stage:'raw',excludedPartIds};
    assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',options),null);
    assert.equal(unit.huntTrophySpritePreviewV284('xeno-drone','jaw',options),null);
  }
  for(const options of [{stage:'frozen',excludedPartIds:['tooth']},{stage:'raw',excludedPartIds:['tooth'],reducedGore:true}]){
    assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',options),null);
  }
  assert.equal(unit.huntTrophySpriteArtV284('common--xeno-drone','jaw',{stage:'raw',excludedPartIds:['tooth']}),null);
});

test('the catalogue closes nested descendants; ordering is immaterial but a missing nested child is invalid',()=>{
  const ids=['tooth','mandible'],before=JSON.stringify(ids);
  assert.equal(unit.huntTrophySpriteArtV284('bad-blood-duelist','head',{stage:'mounted',excludedPartIds:ids}).id,closedHead.id);
  assert.equal(JSON.stringify(ids),before,'lookup never sorts the caller ledger in place');
  assert.equal(unit.huntTrophySpriteArtV284('bad-blood-duelist','head',{stage:'mounted',excludedPartIds:['mandible']}),null);
  assert.equal(unit.huntTrophySpriteArtV284('weyland-synth','head',{stage:'mounted',excludedPartIds:['component']}),null,
    'a torso coupler is not an absent child of the synthetic head');
  assert.equal(ambiguous.huntTrophySpriteArtV284('xeno-drone','jaw',{stage:'raw',excludedPartIds:['tooth']}),null);
  assert.equal(ambiguous.huntTrophySpriteArtV284('xeno-drone','jaw',{stage:'raw'}).id,whole.id,
    'partial ambiguity cannot change the whole footprint');
});

test('the native queue loads admitted whole and partial raw bases only, with distinct validated handles',()=>{
  const bank={},requests=[];const queue=(url,assign)=>requests.push({url,assign});
  unit.queueHuntTrophySpriteArtV284(bank,queue,true);assert.equal(requests.length,0);
  unit.queueHuntTrophySpriteArtV284(bank,queue,false);
  assert.deepEqual(requests.map(entry=>entry.url),[whole.imageSrc,partial.imageSrc]);
  for(const [index,entry] of [whole,partial].entries()){
    const image={complete:true,naturalWidth:256,naturalHeight:256,src:entry.imageSrc};
    requests[index].assign(image);assert.equal(bank[entry.id],image);
  }
  requests[1].assign(bank[whole.id]);assert.equal(bank[partial.id],null,'an intact handle cannot occupy the partial bank slot');
  assert.ok(bank[whole.id]);
});

function paint(registration,options={}){
  const calls=[],context=Object.fromEntries(['save','restore','translate','rotate','scale','drawImage'].map(name=>[name,(...args)=>calls.push([name,...args])]));
  const image={complete:true,naturalWidth:256,naturalHeight:256,src:registration.imageSrc};
  const input={speciesId:'xeno-drone',partId:'jaw',stage:'raw',excludedPartIds:registration.excludedPartIds,
    anchor:{x:311,y:207},size:62,elapsed:1,progress:.9,facing:1,rotation:.2,...options};
  return {accepted:unit.drawHuntTrophySpriteArtV284(context,image,input),calls};
}

test('removing a child shrinks the visible bounds without enlarging the retained parent or moving its hand pivot',()=>{
  for(const facing of [-1,1])for(const size of [31,62,120]){
    const a=paint(whole,{facing,size}),b=paint(partial,{facing,size});
    assert.equal(a.accepted,true);assert.equal(b.accepted,true);
    assert.deepEqual(b.calls.filter(call=>call[0]!=='drawImage'),a.calls.filter(call=>call[0]!=='drawImage'),
      'same surviving source coordinates have the same world transformation');
    assert.deepEqual(b.calls.find(call=>call[0]==='scale'),['scale',facing*.1*size/62,.1*size/62]);
    assert.deepEqual(b.calls.filter(call=>call[0]==='translate'),[['translate',311,207],['translate',-100,-40]]);
  }
  const wrong=paint(whole,{excludedPartIds:['tooth']});assert.equal(wrong.accepted,false);assert.equal(wrong.calls.length,0);
  const reduced=paint(partial,{reducedGore:true});assert.equal(reduced.accepted,false);assert.equal(reduced.calls.length,0);
  const fullPreview=unit.huntTrophySpritePreviewV284('xeno-drone','jaw',{stage:'raw'});
  const partialPreview=unit.huntTrophySpritePreviewV284('xeno-drone','jaw',{stage:'raw',excludedPartIds:['tooth']});
  assert.equal(partialPreview.viewBox,fullPreview.viewBox,'SVG previews keep the former tooth space');
  assert.equal(partialPreview.preserveParentFrame,true);
});

const expectedPartial=new Map([
  ['raw-badblood-left-mandible-without-tooth','raw-badblood-left-mandible'],
  ['cleaned-badblood-left-mandible-without-tooth','cleaned-badblood-left-mandible'],
  ['raw-xeno-drone-inner-jaw-without-tooth','raw-xeno-drone-inner-jaw'],
  ['cleaned-xeno-drone-inner-jaw-without-tooth','cleaned-xeno-drone-inner-jaw'],
  ['raw-hell-hound-lower-jaw-without-tooth','raw-hell-hound-lower-jaw'],
  ['cleaned-hell-hound-lower-jaw-without-tooth','cleaned-hell-hound-lower-jaw'],
  ['cleaned-weyland-synth-head-without-eye','cleaned-weyland-synth-head'],
]);
function pixelsToWorld(entry){
  const angle=Math.PI/2-Math.atan2(entry.tip.y-entry.pivot.y,entry.tip.x-entry.pivot.x);
  return entry.referenceHeightAtSize62/(Math.abs(Math.sin(angle))*entry.alphaBounds.width+Math.abs(Math.cos(angle))*entry.alphaBounds.height);
}

test('seven partial PNGs retain their generated bytes, transparent bounds, exact identity and intact-parent scale',async()=>{
  const all=api.HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>!entry.sourceClip&&/^\/game\/assets\/v28[456]\//.test(entry.imageSrc));
  const partialEntries=all.filter(entry=>entry.excludedPartIds?.length);
  assert.equal(all.length,18);assert.equal(partialEntries.length,7);
  assert.equal(new Set(all.map(entry=>entry.id)).size,18);assert.equal(new Set(all.map(entry=>entry.imageSrc)).size,18);
  const seen=new Set();
  for(const entry of partialEntries){
    const parent=all.find(value=>value.id===expectedPartial.get(entry.id));assert.ok(parent,entry.id);seen.add(entry.id);
    assert.equal(entry.speciesId,parent.speciesId);assert.equal(entry.partId,parent.partId);
    assert.equal(entry.intactReferenceId,parent.id);
    assert.deepEqual(Array.from(entry.stages),Array.from(parent.stages));
    assert.deepEqual(Array.from(entry.excludedPartIds),[entry.partId==='head'?'eye':'tooth']);
    assert.equal(entry.imageWidth,parent.imageWidth);assert.equal(entry.imageHeight,parent.imageHeight);
    assert.deepEqual(plain(entry.pivot),plain(parent.pivot));assert.deepEqual(plain(entry.tip),plain(parent.tip));
    assert.ok(Math.abs(pixelsToWorld(entry)-pixelsToWorld(parent))<1e-10,'surviving pixels keep the parent physical size');
    for(const stage of entry.stages){
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,entry.partId,{stage,excludedPartIds:entry.excludedPartIds})?.id,entry.id);
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,entry.partId,{stage})?.id,parent.id);
      assert.equal(api.huntTrophySpritePreviewV284(entry.speciesId,entry.partId,{stage,excludedPartIds:entry.excludedPartIds}).viewBox,
        api.huntTrophySpritePreviewV284(entry.speciesId,entry.partId,{stage}).viewBox);
    }
    const bytes=readFileSync(root+'public'+entry.imageSrc),metadata=await sharp(bytes).metadata();
    assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
    assert.equal(metadata.format,'png');assert.equal(metadata.width,entry.imageWidth);assert.equal(metadata.height,entry.imageHeight);assert.equal(metadata.hasAlpha,true);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let left=info.width,top=info.height,right=-1,bottom=-1,occupied=0,transparent=0,edge=0;
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
      const alpha=data[(y*info.width+x)*info.channels+3];if(alpha===0)transparent++;
      if(alpha>=24){occupied++;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
        if(x===0||y===0||x===info.width-1||y===info.height-1)edge++;}
    }
    assert.ok(occupied>100&&transparent>0);assert.equal(edge,0);
    assert.deepEqual(plain(entry.alphaBounds),{left,top,width:right-left+1,height:bottom-top+1});
  }
  assert.equal(seen.size,expectedPartial.size);
});

test('real child-before-parent harvests keep the partial art through paid conservation, archive and campaign imports',()=>{
  const model=api.createPartialTrophyScenarioV286();model.harvest();const delivery=model.deliver();
  assert.equal(delivery.ok,true);assert.equal(delivery.returnedRiteHonor,15,'five prey count once each, including their separate children');
  let state=plain(model.snapshot());assert.equal(state.ledger.specimens.length,9);assert.equal(state.ledger.toolUseIds.length,9);
  assert.equal(state.ledger.toolCondition,55);
  const initial=new Map(state.ledger.specimens.map(item=>[item.id,item]));
  const children=state.ledger.specimens.filter(item=>!state.cases.some(entry=>entry.specimenId===item.id));
  assert.equal(children.length,4);
  for(const entry of state.cases){
    const original=initial.get(entry.specimenId);assert.deepEqual(original.anatomyV282.excludedPartIds,entry.child?[entry.child]:[]);
    if(entry.child){
      const child=children.find(item=>item.sourceId===original.sourceId);assert.ok(child);
      assert.ok(child.anatomyV282.resourceIds.every(id=>!original.anatomyV282.resourceIds.includes(id)),
        'the separately owned child cannot also be owned by its parent');
    }
    for(const step of model.steps){
      assert.equal(model.act('start',entry.specimenId).ok,true);
      for(let i=0;i<step.units;i++)assert.equal(model.act('work',entry.specimenId+':'+step.to).ok,true);
      model.roundtrip();state=plain(model.snapshot());
      const item=state.ledger.specimens.find(item=>item.id===entry.specimenId),{stage,...identity}=item;
      const originalIdentity=plain(original);delete originalIdentity.stage;
      assert.equal(stage,step.to);assert.deepEqual(identity,originalIdentity);
      const art=api.huntTrophySpriteArtV284(item.speciesId,item.partId,{stage,excludedPartIds:item.anatomyV282.excludedPartIds});
      assert.ok(art);assert.deepEqual(Array.from(art.excludedPartIds??[]),original.anatomyV282.excludedPartIds);
      if(entry.child)assert.ok(art.imageSrc.includes('/v286/'),'a complete PNG is never a partial fallback');
    }
    assert.equal(model.act('archive',entry.specimenId).ok,true);model.roundtrip();
  }
  state=plain(model.snapshot());assert.equal(state.ledger.archive.length,5);assert.equal(state.ledger.specimens.length,4);
  assert.deepEqual(state.ledger.specimens,children);assert.equal(state.marks,130);
  assert.equal(state.events.filter(event=>event.kind==='conservation'&&event.action==='start'&&event.ok).length,20);
  assert.equal(state.events.filter(event=>event.kind==='conservation'&&event.action==='work'&&event.ok).length,75);
  assert.equal(state.ledger.jobs.length,0,'archiving the five parents retires their completed jobs');
  for(const entry of state.ledger.archive){
    assert.equal(entry.count,1);
    const art=api.huntTrophySpriteArtV284(entry.speciesId,entry.partId,{stage:'mounted',excludedPartIds:entry.anatomyV282.excludedPartIds});
    assert.ok(art);assert.deepEqual(Array.from(art.excludedPartIds??[]),entry.anatomyV282.excludedPartIds);
  }
  const before=JSON.stringify(model.save);model.deliver();assert.equal(JSON.stringify(model.save),before);
});
