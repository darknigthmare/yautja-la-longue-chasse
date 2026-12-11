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
const bundled=await build({stdin:{contents:`export * from './app/game/systems/huntTrophySpriteArtV284.ts';
  export * from './app/game/systems/huntTrophySpriteDataV287.ts';
  export * from './tests/helpers/huntTrophyTeethV287.mjs';`,resolveDir:root},
  bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
const compiled={exports:{}};
runInNewContext(bundled.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),URL,TextEncoder,TextDecoder});
stop();const api=compiled.exports;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pixelToWorld=entry=>{
  const angle=Math.PI/2-Math.atan2(entry.tip.y-entry.pivot.y,entry.tip.x-entry.pivot.x);
  return entry.referenceHeightAtSize62/(Math.abs(Math.sin(angle))*entry.alphaBounds.width+Math.abs(Math.cos(angle))*entry.alphaBounds.height);
};

test('the six original V287 tooth PNGs retain their bytes and logical IDs through later visual replacements',async()=>{
  const all=api.HUNT_TROPHY_SPRITE_ART_V284,teeth=api.HUNT_TROPHY_SPRITE_DATA_V287;
  assert.equal(all.length,24);assert.equal(new Set(all.map(entry=>entry.id)).size,24);
  assert.equal(teeth.length,6);
  assert.equal(all.filter(entry=>entry.stages.includes('raw')).length,11);
  assert.equal(all.filter(entry=>entry.stages.includes('cleaned')).length,13);
  const expected=new Set(['bad-blood-duelist','xeno-drone','hell-hound-stalker'].flatMap(id=>[id+'/raw',id+'/cleaned']));
  for(const entry of teeth){
    assert.equal(entry.partId,'tooth');assert.equal(entry.intactReferenceId,undefined);
    assert.deepEqual(Array.from(entry.excludedPartIds??[]),[]);
    assert.ok(expected.delete(entry.speciesId+'/'+entry.stages[0]));
    assert.deepEqual(Array.from(entry.stages),entry.stages[0]==='raw'?['raw']:['cleaned','treated','dried','mounted']);
    for(const stage of entry.stages){
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,'tooth',{stage})?.id,entry.id);
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,'tooth',{stage,excludedPartIds:[]})?.id,entry.id);
      for(const options of [{stage,reducedGore:true},{stage,excludedPartIds:['tooth']},{stage,excludedPartIds:['jaw']}]){
        assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,'tooth',options),null);
      }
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
  assert.equal(expected.size,0);
  assert.equal(api.huntTrophySpriteArtV284('common--xeno-drone','tooth',{stage:'raw'}),null);
  assert.equal(api.huntTrophySpriteArtV284('weyland-synth','tooth',{stage:'raw'}),null);
});

test('the actual canvas transform preserves the measured crown size of each exact parent reference',()=>{
  const references=api.HUNT_TROPHY_TOOTH_REFERENCES_V287;
  assert.equal(references.length,6);assert.equal(new Set(references.map(entry=>entry.spriteId)).size,6);
  for(const source of references){
    const entry=api.HUNT_TROPHY_SPRITE_ART_V284.find(value=>value.id===source.spriteId);
    const parent=api.HUNT_TROPHY_SPRITE_ART_V284.find(value=>value.id===source.parentSpriteId);
    assert.ok(entry&&parent);assert.equal(entry.speciesId,parent.speciesId);
    assert.equal(parent.partId,entry.speciesId==='bad-blood-duelist'?'mandible':'jaw');
    assert.equal(parent.stages[0],entry.stages[0]);
    for(const point of [source.sourcePivot,source.sourceTip]){
      assert.ok(point.x>=0&&point.x<parent.imageWidth&&point.y>=0&&point.y<parent.imageHeight);
    }
    const expected=distance(source.sourcePivot,source.sourceTip)*pixelToWorld(parent);
    assert.ok(expected>0&&expected<parent.referenceHeightAtSize62);
    if(entry.speciesId==='xeno-drone')assert.ok(expected<.5,'the tiny source tooth must not acquire a generic large-fang size');
    for(const facing of [-1,1])for(const size of [31,62,120]){
      const calls=[],context=Object.fromEntries(['save','restore','translate','rotate','scale','beginPath','moveTo','lineTo','closePath','clip','drawImage'].map(name=>[name,(...args)=>calls.push([name,...args])]));
      const image={complete:true,naturalWidth:entry.imageWidth,naturalHeight:entry.imageHeight,src:entry.imageSrc};
      assert.equal(api.drawHuntTrophySpriteArtV284(context,image,{speciesId:entry.speciesId,partId:'tooth',stage:entry.stages[0],
        anchor:{x:127,y:83},size,elapsed:2,progress:1,facing,rotation:.43}),true);
      const scale=calls.find(call=>call[0]==='scale');assert.equal(Math.sign(scale[1]),facing);
      assert.ok(Math.abs(distance(entry.pivot,entry.tip)*scale[2]-expected*size/62)<1e-10);
      assert.deepEqual(calls.filter(call=>call[0]==='translate'),[['translate',127,83],['translate',-entry.pivot.x,-entry.pivot.y]]);
      assert.equal(calls.filter(call=>call[0]==='drawImage').length,1);
    }
  }
});

test('the field queues three distinct raw tooth IDs and never prepared art; bad handles retain the existing fallback',()=>{
  const bank={},requests=[];const queue=(url,assign)=>requests.push({url,assign});
  api.queueHuntTrophySpriteArtV284(bank,queue,true);assert.equal(requests.length,0);
  api.queueHuntTrophySpriteArtV284(bank,queue,false);assert.equal(requests.length,11);
  const rawTeeth=api.HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>entry.partId==='tooth'&&entry.stages.includes('raw'));assert.equal(rawTeeth.length,3);
  assert.ok(requests.every(entry=>!entry.url.includes('/cleaned-')));
  for(const entry of rawTeeth){
    const ownRequests=requests.filter(request=>request.url===entry.imageSrc);assert.ok(ownRequests.length>=1);
    const own={complete:true,naturalWidth:entry.imageWidth,naturalHeight:entry.imageHeight,src:entry.imageSrc};
    ownRequests.forEach(request=>request.assign(own));assert.equal(bank[entry.id],own);
    const calls=[],context=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args])});
    const input={speciesId:entry.speciesId,partId:'tooth',stage:'raw',anchor:{x:0,y:0},size:62,elapsed:1,progress:1,facing:1};
    const other=rawTeeth.find(value=>value.speciesId!==entry.speciesId);
    for(const candidate of [null,{...own,complete:false},{...own,naturalWidth:0},{...own,src:other.imageSrc},
      {...own,src:own.src+'?stale=1'}]){
      assert.equal(api.drawHuntTrophySpriteArtV284(context,candidate,input),false);assert.equal(calls.length,0);
    }
    ownRequests.forEach(request=>request.assign({...own,src:other.imageSrc}));assert.equal(bank[entry.id],null);
  }
});

test('three real teeth and their remaining jaws survive paid conservation, save imports and distinct permanent archives',()=>{
  const model=api.createToothTrophyScenarioV287();model.harvest();const payload=model.deliveryPayload(),delivered=model.deliver(payload);
  assert.equal(delivered.ok,true);assert.equal(delivered.returnedRiteHonor,9);
  let state=plain(model.snapshot());assert.equal(state.ledger.specimens.length,6);assert.equal(state.ledger.toolCondition,70);
  assert.equal(state.ledger.toolUseIds.length,6);const originals=state.ledger.specimens;
  for(const item of originals.filter(value=>value.partId==='tooth')){
    assert.equal(item.massKg,.02);assert.equal(item.volumeUnits,.025);
    assert.deepEqual(item.anatomyV282.resourceIds,['selected-tooth']);
    const parent=originals.find(value=>value.sourceId===item.sourceId&&value.partId!=='tooth');
    assert.deepEqual(parent.anatomyV282.excludedPartIds,['tooth']);assert.ok(!parent.anatomyV282.resourceIds.includes('selected-tooth'));
  }
  for(const step of model.steps){
    for(const item of originals){
      assert.equal(model.act('start',item.id).ok,true);
      for(let i=0;i<step.units;i++)assert.equal(model.act('work',item.id+':'+step.to).ok,true);
    }
    model.roundtrip();state=plain(model.snapshot());
    for(const original of originals){
      const item=state.ledger.specimens.find(value=>value.id===original.id),{stage,...identity}=item;
      const {stage:oldStage,...before}=original;assert.equal(oldStage,'raw');assert.equal(stage,step.to);assert.deepEqual(identity,before);
      const art=api.huntTrophySpriteArtV284(item.speciesId,item.partId,{stage,excludedPartIds:item.anatomyV282.excludedPartIds});
      if(item.partId==='tooth'){
        const logical=api.HUNT_TROPHY_SPRITE_DATA_V287.find(entry=>entry.speciesId===item.speciesId&&entry.stages.includes(stage));
        assert.equal(art.id,logical.id,'Later reference revisions keep the same physical tooth and stage');
      }else assert.ok(art.imageSrc.includes('/v286/'));
    }
  }
  assert.equal(state.marks,116);assert.equal(state.ledger.jobs.length,24);
  assert.equal(state.events.filter(event=>event.kind==='conservation'&&event.action==='work'&&event.ok).length,90);
  for(const original of originals)assert.equal(model.act('archive',original.id).ok,true);
  model.roundtrip();state=plain(model.snapshot());assert.equal(state.ledger.archive.length,6);
  assert.equal(state.ledger.specimens.length,0);assert.equal(state.ledger.jobs.length,0);
  for(const original of originals){
    const archive=state.ledger.archive.find(value=>value.speciesId===original.speciesId&&value.partId===original.partId);
    assert.equal(archive.count,1);assert.deepEqual(archive.anatomyV282,original.anatomyV282);
    assert.equal(archive.qualityTotal,original.quality,'archiving the exact physical item retains its recorded quality');
    assert.ok(api.huntTrophySpriteArtV284(archive.speciesId,archive.partId,{stage:'mounted',excludedPartIds:archive.anatomyV282.excludedPartIds}));
  }
  const before=JSON.stringify(model.save),replayed=model.deliver(payload);
  assert.equal(replayed.ok,true);assert.equal(replayed.returnedRiteHonor??0,0,'an already settled return grants no new honor quote');
  for(const item of originals)assert.equal(model.act('archive',item.id).ok,false);
  assert.equal(JSON.stringify(model.save),before);
});
