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
  export * from './app/game/systems/huntCorpseSourceFragmentsV283.ts';`,resolveDir:root},
  bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
stop();
const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),URL});
const api=compiled.exports;
const species=['colonial-marine','weyland-synth','xeno-drone','bad-blood-duelist','hell-hound-stalker'];
const exact=(speciesId)=>{
  const r=api.huntCorpseSourceRegistrationV282(speciesId);
  return {speciesId,imageSrc:r.imageSrc,imageWidth:r.imageWidth,imageHeight:r.imageHeight,
    corpse:{...r.pivot},width:r.alphaBounds.width,height:r.alphaBounds.height};
};
function inside(x,y,polygon){
  let answer=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [xi,yi]=polygon[i],[xj,yj]=polygon[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)answer=!answer;
  }
  return answer;
}
function recorder(throws=false){
  const calls=[],context=Object.fromEntries(['save','restore','beginPath','rect','moveTo','lineTo',
    'closePath','clip','translate','rotate','scale','drawImage','fill'].map(name=>[name,(...args)=>{
    calls.push([name,...args]);if(name==='drawImage'&&throws)throw Error('interrupted canvas');
  }]));
  return {context,calls};
}
function sourceBytes(registration){
  const local=root+'public'+registration.imageSrc;
  return existsSync(local)?readFileSync(local):execFileSync('git',['show','HEAD:public'+registration.imageSrc],
    {cwd:root,maxBuffer:1024*1024,timeout:20000});
}

test('five exact source sheets, not aliases, match fingerprints and measured alpha bounds',async()=>{
  for(const id of species){
    const r=api.huntCorpseSourceRegistrationV282(id),bytes=sourceBytes(r);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),r.sha256);
    const {data,info}=await sharp(bytes).extract({left:1280,top:0,width:256,height:192}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let left=256,top=192,right=-1,bottom=-1;
    for(let y=0;y<192;y++)for(let x=0;x<256;x++)if(data[(y*info.width+x)*info.channels+3]>=24){
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(r.alphaBounds)),{left,top,width:right-left+1,height:bottom-top+1});
    assert.equal(r.pivot.x,left+(right-left+1)/2);assert.equal(r.pivot.y,bottom+1);
    for(const fragment of api.huntCorpseSourceFragmentsV283(id)){
      let opaquePixels=0;
      for(let y=0;y<192;y++)for(let x=0;x<256;x++)if(inside(x+.5,y+.5,fragment.polygon)&&data[(y*256+x)*4+3]>=24)opaquePixels++;
      assert.ok(opaquePixels>45,`${id}/${fragment.id} must contain actual source pixels, found ${opaquePixels}`);
      assert.ok(fragment.maxAngle>0&&fragment.maxAngle<=.2);
      for(const point of [fragment.joint,fragment.tip])assert.ok(point.x>=0&&point.x<=256&&point.y>=0&&point.y<=192);
    }
  }
  assert.equal(species.reduce((sum,id)=>sum+api.huntCorpseSourceFragmentsV283(id).length,0),7);
  for(const id of ['cinder-12--hell-hound-stalker','bad-blood-netmaster','common--weyland-security-synth','__proto__']){
    assert.equal(api.huntCorpseSourceRegistrationV282(id),null);
    assert.equal(api.huntCorpseSourceFragmentsV283(id).length,0);
  }
});

test('raw pieces share the exact corpse scale, source pixels and incision point before lifting',()=>{
  for(const [id,partId] of [['colonial-marine','head'],['colonial-marine','limb'],['weyland-synth','head'],
    ['weyland-synth','hand'],['xeno-drone','head'],['xeno-drone','bone'],['bad-blood-duelist','head'],['bad-blood-duelist','hand']]){
    const input={...exact(id),partId},part=api.resolveHuntCorpseSourcePartV283(input);
    assert.ok(part);assert.equal(part.mask.scale,1);
    assert.deepEqual(part.joint,api.huntCorpseSourcePartSocketV283(input));
    assert.equal(part.joint.x,part.registration.joint.x);assert.equal(part.joint.y,part.registration.joint.y);
    const vector={x:part.tip.x-part.joint.x,y:part.tip.y-part.joint.y};
    const angle=Math.atan2(vector.y,vector.x)+part.verticalRotation;
    assert.ok(Math.abs(Math.cos(angle))<1e-12);assert.ok(Math.sin(angle)>.99999);
    const {context,calls}=recorder(),image={identity:id};
    assert.equal(api.drawHuntCorpseSourcePartV283(context,image,{...input,anchor:part.joint,stage:'raw'}),true);
    assert.deepEqual(calls.slice(0,5),[['save'],['translate',part.joint.x,part.joint.y],['rotate',0],['scale',1,1],
      ['translate',-part.joint.x,-part.joint.y]]);
    assert.deepEqual(calls.at(-2),['drawImage',image,1280,0,256,192,0,0,256,192]);
    assert.deepEqual(calls.at(-1),['restore']);
    const moved=api.resolveHuntCorpseSourcePartV283({...input,corpse:{x:input.corpse.x+42,y:input.corpse.y-19},width:input.width/2,height:input.height/2});
    assert.equal(moved.mask.scale,.5);
    assert.equal(moved.joint.x,moved.mask.origin.x+part.registration.joint.x*.5);
    assert.equal(moved.joint.y,moved.mask.origin.y+part.registration.joint.y*.5);
  }
});

test('an articulation never invents a whole-part harvest or replaces a prepared or incomplete piece',()=>{
  for(const [id,partId] of [['weyland-synth','limb'],['xeno-drone','limb'],['hell-hound-stalker','head'],
    ['hell-hound-stalker','tail'],['hell-hound-stalker','paw'],['colonial-marine','skull'],['bad-blood-duelist','finger']]){
    assert.equal(api.huntCorpseSourcePartRegistrationV283(id,partId),null,`${id}/${partId}`);
  }
  const input={...exact('bad-blood-duelist'),partId:'hand',anchor:{x:500,y:300}},image={};
  const {context,calls}=recorder();
  for(const override of [{stage:'cleaned'},{excludedPartIds:['finger']},{reducedGore:true},{rotation:NaN},
    {anchor:{x:Infinity,y:0}},{facing:0},{imageWidth:1535},{imageSrc:'/another-sheet.png'},{speciesId:'bad-blood-netmaster'}]){
    assert.equal(api.drawHuntCorpseSourcePartV283(context,image,{...input,...override}),false);
    assert.equal(api.drawHuntCorpseSourceFallbackPartV283(context,{...input,...override}),false);
  }
  assert.equal(calls.length,0);
});

test('held silhouette fallback shares the real part transform and clip without an image or stale SHA',()=>{
  const source=exact('weyland-synth'),input={...source,width:source.width*.6,height:source.height*.6,
    partId:'hand',anchor:{x:327,y:214},rotation:.63,facing:-1,stage:'raw'};
  const real=recorder(),fallback=recorder();
  assert.equal(api.drawHuntCorpseSourcePartV283(real.context,{},input),true);
  assert.equal(api.drawHuntCorpseSourceFallbackPartV283(fallback.context,input),true);
  const realPaint=real.calls.findIndex(call=>call[0]==='drawImage');
  const fallbackPaint=fallback.calls.findIndex((call,index)=>index>0&&call[0]==='save');
  assert.deepEqual(fallback.calls.slice(0,fallbackPaint),real.calls.slice(0,realPaint),
    'same anchor, rotation, scale, source joint and part polygon before painting');
  assert.equal(fallback.calls.filter(call=>call[0]==='drawImage').length,0);
  assert.equal(fallback.calls.filter(call=>call[0]==='fill').length,1);
  assert.deepEqual(fallback.calls.at(-1),['restore']);
  const registration=api.huntCorpseSourceRegistrationV282(input.speciesId),sha=registration.sha256;
  fallback.calls.length=0;
  try{
    registration.sha256='0'.repeat(64);
    assert.equal(api.drawHuntCorpseSourceFallbackPartV283(fallback.context,input),false);
    assert.equal(fallback.calls.length,0,'a changed source cannot silently reuse the old silhouette');
  }finally{registration.sha256=sha;}
});

test('caudal bone removes only the terminal segment and preserves the remaining tail and forearm',()=>{
  const tail=api.huntCorpseSourceFragmentsV283('xeno-drone').find(f=>f.id==='tail');
  const bone=api.huntCorpseSourcePartRegistrationV283('xeno-drone','bone');
  assert.ok(inside(25,172,bone.polygon));assert.ok(inside(25,172,tail.polygon));
  assert.ok(inside(73,141,tail.polygon));assert.equal(inside(73,141,bone.polygon),false);
  assert.equal(inside(148,170,bone.polygon),false);
  const {context,calls}=recorder(),input=exact('xeno-drone');
  assert.equal(api.clipHuntCorpseSourcePartsV283(context,input,['bone','bone']),true);
  assert.equal(calls.filter(call=>call[0]==='clip').length,1);
  calls.length=0;
  assert.equal(api.drawHuntCorpseSourceFragmentV283(context,{}, {...input,fragmentId:'tail',rotation:.8,removedPartIds:['bone']}),true);
  assert.deepEqual(calls.find(call=>call[0]==='rotate'),['rotate',tail.maxAngle]);
  assert.deepEqual(calls.filter(call=>call[0]==='clip'),[['clip'],['clip','evenodd']]);
});

test('nested removals intersect safely and the anatomical hand excludes wrist blades and shoulder',()=>{
  const input=exact('bad-blood-duelist'),hand=api.huntCorpseSourcePartRegistrationV283(input.speciesId,'hand');
  assert.ok(inside(146,179,hand.polygon));
  for(const [x,y] of [[169,182],[202,176],[154,141],[128,171]])assert.equal(inside(x,y,hand.polygon),false);
  const {context,calls}=recorder();
  assert.equal(api.clipHuntCorpseSourcePartsV283(context,input,['head','skull','hand','hand']),true);
  assert.equal(calls.filter(call=>call[0]==='clip').length,2,'head alias and repeated parts are subtracted once');
  assert.ok(calls.filter(call=>call[0]==='clip').every(call=>call[1]==='evenodd'));
  calls.length=0;
  assert.equal(api.clipHuntCorpseSourceFragmentsV283(context,input,['near-hand','near-hand']),true);
  assert.equal(calls.filter(call=>call[0]==='clip').length,1);
  assert.equal(api.clipHuntCorpseSourcePartsV283(context,{...input,imageHeight:193},['hand']),false);
});

test('an interrupted draw restores the real canvas state and unknown fragments do not mutate it',()=>{
  const input=exact('colonial-marine'),{context,calls}=recorder(true);
  assert.throws(()=>api.drawHuntCorpseSourcePartV283(context,{}, {...input,partId:'limb',anchor:{x:0,y:0}}),/interrupted canvas/);
  assert.deepEqual(calls.at(-1),['restore']);
  calls.length=0;
  assert.throws(()=>api.drawHuntCorpseSourceFragmentV283(context,{}, {...input,fragmentId:'near-forearm',rotation:.2}),/interrupted canvas/);
  assert.deepEqual(calls.at(-1),['restore']);
  calls.length=0;
  for(const override of [{fragmentId:'unknown'},{imageWidth:100},{imageSrc:'/wrong.png'},{rotation:NaN},{speciesId:'unknown'}]){
    assert.equal(api.drawHuntCorpseSourceFragmentV283(context,{}, {...input,fragmentId:'near-forearm',...override}),false);
  }
  assert.equal(calls.length,0);
});
