import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const bundle=await build({entryPoints:[fileURLToPath(new URL('../app/game/systems/huntCorpseSourceMasksV282.ts',import.meta.url))],
  bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
stop();
const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),URL});
const api=compiled.exports;
const input=(speciesId)=>({speciesId,imageSrc:api.huntCorpseSourceRegistrationV282(speciesId).imageSrc,
  imageWidth:1536,imageHeight:192,corpse:{x:1164,y:624},width:speciesId==='xeno-drone'?82:speciesId==='colonial-marine'?66:68,
  height:speciesId==='xeno-drone'?108:speciesId==='colonial-marine'?96:98});
const pointInside=(point,polygon)=>{
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [xi,yi]=polygon[i],[xj,yj]=polygon[j];
    if((yi>point[1])!==(yj>point[1])&&point[0]<(xj-xi)*(point[1]-yi)/(yj-yi)+xi)inside=!inside;
  }
  return inside;
};

test('exact source registrations match measured alpha bounds, death cell and bottom pivot',()=>{
  for(const species of ['colonial-marine','weyland-synth','xeno-drone']){
    const registration=api.huntCorpseSourceRegistrationV282(species);
    assert.equal(registration.imageWidth/6,registration.deathCell.width);
    assert.equal(registration.deathCell.index,5);assert.equal(registration.deathCell.height,192);
    assert.equal(registration.pivot.x,registration.alphaBounds.left+registration.alphaBounds.width/2);
    assert.equal(registration.pivot.y,registration.alphaBounds.top+registration.alphaBounds.height);
    assert.match(registration.sha256,/^[a-f0-9]{64}$/);
    const local=fileURLToPath(new URL('../public'+registration.imageSrc,import.meta.url));
    const source=existsSync(local)?readFileSync(local):execFileSync('git',['show','HEAD:public'+registration.imageSrc],
      {cwd:fileURLToPath(new URL('../',import.meta.url)),maxBuffer:1024*1024,timeout:10000});
    assert.equal(createHash('sha256').update(source).digest('hex'),registration.sha256,
      'A changed source requires an explicit new mask inspection');
    assert.equal(source.readUInt32BE(16),registration.imageWidth);assert.equal(source.readUInt32BE(20),registration.imageHeight);
  }
  assert.deepEqual(JSON.parse(JSON.stringify(api.huntCorpseSourceRegistrationV282('weyland-synth').alphaBounds)),{left:42,top:59,width:114,height:126});
  assert.deepEqual(JSON.parse(JSON.stringify(api.huntCorpseSourceRegistrationV282('xeno-drone').alphaBounds)),{left:16,top:121,width:199,height:65});
  assert.deepEqual(JSON.parse(JSON.stringify(api.huntCorpseSourceRegistrationV282('colonial-marine').alphaBounds)),{left:17,top:120,width:222,height:67});
});

test('world source transform agrees with native death-cell paint and shares its exact incision socket',()=>{
  for(const species of ['colonial-marine','weyland-synth','xeno-drone']){
    const placed=input(species),mask=api.resolveHuntCorpseSourceMaskV282(placed),r=mask.registration;
    assert.ok(mask);assert.equal(mask.scale,Math.min(placed.width/r.alphaBounds.width,placed.height/r.alphaBounds.height));
    assert.equal(mask.origin.x+r.pivot.x*mask.scale,placed.corpse.x);
    assert.equal(mask.origin.y+r.pivot.y*mask.scale,placed.corpse.y);
    assert.equal(mask.sourceRect.x,1280);assert.equal(mask.sourceRect.width,256);
    assert.deepEqual(api.huntCorpseSourceHeadSocketV282(placed),mask.cutPoint);
    assert.equal(mask.cutPoint.x,mask.origin.x+r.headCutPoint.x*mask.scale);
    assert.equal(mask.cutPoint.y,mask.origin.y+r.headCutPoint.y*mask.scale);
    const shifted=api.resolveHuntCorpseSourceMaskV282({...placed,corpse:{x:placed.corpse.x-35,y:placed.corpse.y+12}});
    assert.ok(Math.abs(shifted.cutPoint.x-(mask.cutPoint.x-35))<1e-10);
    assert.ok(Math.abs(shifted.cutPoint.y-(mask.cutPoint.y+12))<1e-10);
  }
});

test('head masks remove the inspected head region while retaining shoulders, foreground arms and tail',()=>{
  const human=api.huntCorpseSourceRegistrationV282('colonial-marine').headPolygon;
  assert.ok(pointInside([211,166],human));assert.ok(pointInside([190,170],human));
  for(const body of [[168,150],[182,181],[107,162],[28,174]])assert.equal(pointInside(body,human),false);
  const synth=api.huntCorpseSourceRegistrationV282('weyland-synth').headPolygon;
  assert.ok(pointInside([130,77],synth));
  for(const body of [[96,82],[93,127],[108,165],[145,173]])assert.equal(pointInside(body,synth),false);
  const xeno=api.huntCorpseSourceRegistrationV282('xeno-drone').headPolygon;
  assert.ok(pointInside([180,161],xeno));
  for(const body of [[162,136],[145,165],[169,178],[30,158],[110,142]])assert.equal(pointInside(body,xeno),false);
});

test('clip consumes the same world polygon; unknown identities, URLs and dimensions fail closed',()=>{
  const calls=[],context=Object.fromEntries(['beginPath','rect','moveTo','lineTo','closePath','clip']
    .map(name=>[name,(...args)=>calls.push([name,...args])]));
  const placed=input('xeno-drone'),mask=api.resolveHuntCorpseSourceMaskV282(placed);
  assert.equal(api.clipHuntCorpseSourceHeadV282(context,placed),true);
  assert.deepEqual(calls[1],['rect',mask.bounds.x,mask.bounds.y,mask.bounds.width,mask.bounds.height]);
  assert.deepEqual(calls[2],['moveTo',mask.headPolygon[0].x,mask.headPolygon[0].y]);
  assert.deepEqual(calls.at(-1),['clip','evenodd']);
  const count=calls.length;
  for(const wrong of [{speciesId:'xeno-warrior'},{speciesId:'common--weyland-security-synth'},{speciesId:'rifle-soldier'},
    {imageWidth:1535},{imageHeight:193},{imageSrc:'/game/another-sheet.png'},{width:0},{height:NaN},{corpse:{x:NaN,y:0}}]){
    assert.equal(api.resolveHuntCorpseSourceMaskV282({...placed,...wrong}),null);
    assert.equal(api.clipHuntCorpseSourceHeadV282(context,{...placed,...wrong}),false);
  }
  assert.equal(calls.length,count);assert.equal(api.huntCorpseSourceHeadSocketV282({...placed,speciesId:'unknown'}),null);
  assert.ok(api.resolveHuntCorpseSourceMaskV282({...placed,imageSrc:'https://game.example'+placed.imageSrc+'?v=1'}));
});
