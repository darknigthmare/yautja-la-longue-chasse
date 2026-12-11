import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const bundle=await build({stdin:{contents:`export * from './app/game/systems/huntCorpseSourceMasksV282.ts';
  export * from './app/game/systems/huntCorpseSourceFallbackV283.ts';`,resolveDir:root},
  bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
stop();const mod={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:mod,exports:mod.exports,require:createRequire(import.meta.url),URL});
const api=mod.exports,species=['colonial-marine','weyland-synth','xeno-drone','bad-blood-duelist','hell-hound-stalker'];
function recorder(throws=false){
  const calls=[],stack=[];
  const context={fillStyle:'#abc',save(){calls.push(['save']);stack.push(this.fillStyle);},
    restore(){calls.push(['restore']);this.fillStyle=stack.pop();},beginPath(){calls.push(['beginPath']);},
    rect(...values){calls.push(['rect',...values]);},fill(){calls.push(['fill']);if(throws)throw Error('interrupted fill');}};
  return {calls,context};
}

test('all five fallback silhouettes cover exactly their SHA-pinned alpha pixels, without overlap',async()=>{
  for(const id of species){
    const source=api.huntCorpseSourceRegistrationV282(id),mask=api.huntCorpseSourceFallbackV283(id);
    assert.ok(mask);assert.equal(mask.speciesId,id);assert.equal(mask.sourceSha256,source.sha256);
    const path=root+'public'+source.imageSrc;
    const bytes=existsSync(path)?readFileSync(path):execFileSync('git',['show','HEAD:public'+source.imageSrc],{cwd:root,maxBuffer:1024*1024,timeout:20000});
    assert.equal(createHash('sha256').update(bytes).digest('hex'),mask.sourceSha256);
    const {data,info}=await sharp(bytes).extract({left:1280,top:0,width:256,height:192}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    assert.equal(info.channels,4);
    const coverage=new Uint8Array(256*192);
    for(const [x,y,width,height] of mask.rectangles){
      assert.ok([x,y,width,height].every(Number.isInteger));
      assert.ok(x>=0&&y>=0&&width>0&&height>0&&x+width<=256&&y+height<=192);
      for(let py=y;py<y+height;py++)for(let px=x;px<x+width;px++)coverage[py*256+px]++;
    }
    let pixels=0;
    for(let i=0;i<coverage.length;i++){
      const expected=data[i*4+3]>=24?1:0;
      assert.equal(coverage[i],expected,`${id}, pixel ${i%256},${Math.floor(i/256)}`);pixels+=coverage[i];
    }
    assert.ok(pixels>6000);assert.ok(mask.rectangles.length<200,'equal adjacent row spans remain compact');
  }
});

test('fallback paints one opaque neutral path in source coordinates and preserves canvas state',()=>{
  for(const id of species){
    const {context,calls}=recorder(),registration=api.huntCorpseSourceFallbackV283(id);
    let paintedColor;
    context.fill=function(){paintedColor=this.fillStyle;calls.push(['fill']);};
    assert.equal(api.drawHuntCorpseSourceFallbackV283(context,id),true);
    assert.deepEqual(calls.slice(0,2),[['save'],['beginPath']]);
    assert.equal(calls.filter(call=>call[0]==='fill').length,1);
    assert.equal(calls.filter(call=>call[0]==='rect').length,registration.rectangles.length);
    assert.deepEqual(calls.filter(call=>call[0]==='rect').map(call=>call.slice(1)),JSON.parse(JSON.stringify(registration.rectangles)));
    assert.equal(paintedColor,'#66736b');assert.equal(context.fillStyle,'#abc');assert.deepEqual(calls.at(-1),['restore']);
    assert.ok(calls.every(call=>['save','restore','beginPath','rect','fill'].includes(call[0])),'no placement or image IO is hidden in the painter');
  }
});

test('unknown sources and aliases do not borrow a silhouette or change the context',()=>{
  const {context,calls}=recorder();
  for(const id of ['unknown','__proto__','bad-blood-netmaster','common--weyland-security-synth','cinder-12--hell-hound-stalker']){
    assert.equal(api.huntCorpseSourceFallbackV283(id),null);
    assert.equal(api.drawHuntCorpseSourceFallbackV283(context,id),false);
  }
  assert.equal(calls.length,0);assert.equal(context.fillStyle,'#abc');
});

test('interrupted fallback fills restore the caller colour and transform stack',()=>{
  const {context,calls}=recorder(true);
  assert.throws(()=>api.drawHuntCorpseSourceFallbackV283(context,'colonial-marine'),/interrupted fill/);
  assert.equal(context.fillStyle,'#abc');assert.deepEqual(calls.at(-1),['restore']);
  assert.equal(calls.filter(call=>call[0]==='save').length,1);assert.equal(calls.filter(call=>call[0]==='restore').length,1);
});
