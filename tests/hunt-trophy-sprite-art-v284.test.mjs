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
async function load(registrations){
  const bundle=await build({entryPoints:[root+'app/game/systems/huntTrophySpriteArtV284.ts'],
    bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent',
    plugins:registrations===undefined?[]:[{name:'unit-metadata-only',setup(builder){
      builder.onLoad({filter:/\/huntTrophySpriteDataV284\.ts$/},()=>({loader:'ts',
        contents:`export const HUNT_TROPHY_SPRITE_DATA_V284 = ${JSON.stringify(registrations)};`}));
    }}]});
  const compiled={exports:{}};
  runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),URL});
  return compiled.exports;
}
// Numerical metadata and mocked image handles exercise the renderer only.
// They are never emitted as PNGs, production registrations or art evidence.
const fixture={id:'unit-optic',speciesId:'weyland-synth',partId:'eye',stages:['raw'],
  imageSrc:'/game/rituals/v284/unit-optic.png',sha256:'a'.repeat(64),imageWidth:256,imageHeight:256,
  alphaBounds:{left:50,top:32,width:140,height:160},pivot:{x:100,y:40},tip:{x:180,y:160},
  referenceHeightAtSize62:14,artStatus:'generated-review-draft'};
const prepared={...fixture,id:'unit-jaw',speciesId:'xeno-drone',partId:'jaw',
  stages:['cleaned','treated','dried','mounted'],imageSrc:'/game/rituals/v284/unit-jaw.png'};
const [api,unit,empty,ambiguous,malformed]=await Promise.all([
  load(),load([fixture,prepared,{...fixture,id:'unadmitted',speciesId:'hell-hound-stalker',partId:'head'}]),
  load([]),load([fixture,{...fixture,id:'duplicate'}]),load([{...fixture,sha256:'not-a-sha256'}]),
]);
stop();
const input={speciesId:'weyland-synth',partId:'eye',stage:'raw',anchor:{x:311,y:207},
  size:62,elapsed:1,progress:.4,facing:1,rotation:.37};
const image=(override={})=>({complete:true,naturalWidth:256,naturalHeight:256,
  currentSrc:'https://game.example/game/rituals/v284/unit-optic.png',src:fixture.imageSrc,...override});
function recorder(throws=false){
  const calls=[],context=Object.fromEntries(['save','restore','translate','rotate','scale','drawImage'].map(name=>[name,(...args)=>{
    calls.push([name,...args]);if(name==='drawImage'&&throws)throw Error('interrupted canvas');
  }]));
  return {context,calls};
}
function mapPoint(calls,point){
  let matrix=[1,0,0,1,0,0];
  const multiply=([a,b,c,d,e,f])=>{
    const [u,v,w,x,y,z]=matrix;
    matrix=[u*a+w*b,v*a+x*b,u*c+w*d,v*c+x*d,u*e+w*f+y,v*e+x*f+z];
  };
  for(const [name,x,y] of calls){
    if(name==='translate')multiply([1,0,0,1,x,y]);
    else if(name==='rotate')multiply([Math.cos(x),Math.sin(x),-Math.sin(x),Math.cos(x),0,0]);
    else if(name==='scale')multiply([x,0,0,y,0,0]);
    else if(name==='drawImage')break;
  }
  const [a,b,c,d,e,f]=matrix;
  return {x:a*point.x+c*point.y+e,y:b*point.x+d*point.y+f};
}
const approximately=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-10,message??`${a} != ${b}`);

test('unit: closed species, admitted part, exact stages and missing children keep existing fallbacks',()=>{
  assert.equal(unit.huntTrophySpriteArtV284('weyland-synth','eye',{stage:'raw'}).id,fixture.id);
  for(const stage of prepared.stages){
    assert.equal(unit.huntTrophySpriteArtV284('xeno-drone','jaw',{stage}).id,prepared.id);
  }
  for(const [speciesId,partId,options] of [
    ['weyland-synth','eye',{}],['weyland-synth','eye',{stage:'mounted'}],
    ['xeno-drone','jaw',{stage:'raw'}],['xeno-drone','jaw',{stage:'frozen'}],
    ['common--weyland-security-synth','eye',{stage:'raw'}],['weyland-synth','limb',{stage:'raw'}],
    ['hell-hound-stalker','head',{stage:'raw'}],['unknown','eye',{stage:'raw'}],
    ['weyland-synth','eye',{stage:'raw',excludedPartIds:['eye']}],
    ['xeno-drone','jaw',{stage:'cleaned',excludedPartIds:['tooth']}],
    ['weyland-synth','eye',{stage:'raw',excludedPartIds:['unknown-child']}],
    ['weyland-synth','eye',{stage:'raw',excludedPartIds:'eye'}],
    ['weyland-synth','eye',{stage:'raw',reducedGore:true}],
  ]){
    assert.equal(unit.huntTrophySpriteArtV284(speciesId,partId,options),null);
    assert.equal(unit.huntTrophySpritePreviewV284(speciesId,partId,options),null);
  }
  for(const registry of [empty,ambiguous,malformed]){
    const {context,calls}=recorder();
    assert.equal(registry.huntTrophySpriteArtV284(input.speciesId,input.partId,input),null);
    assert.equal(registry.drawHuntTrophySpriteArtV284(context,image(),input),false);
    assert.equal(calls.length,0);
  }
});

test('unit: preview uses the same registered alpha bounds and retains the draft art status',()=>{
  const preview=unit.huntTrophySpritePreviewV284(input.speciesId,input.partId,input);
  assert.deepEqual(JSON.parse(JSON.stringify(preview)),{href:fixture.imageSrc,viewBox:'50 32 140 160',
    width:256,height:256,artStatus:'generated-review-draft'});
});

test('unit: no painting starts for absent, unloaded, wrong-path or wrong-dimension PNGs',()=>{
  const {context,calls}=recorder();
  for(const candidate of [null,image({complete:false}),image({naturalWidth:255}),image({naturalHeight:255}),
    image({currentSrc:'https://game.example/game/rituals/v284/other.png'}),
    image({currentSrc:fixture.imageSrc+'?replacement=1'}),image({currentSrc:fixture.imageSrc+'#replacement'}),
    image({currentSrc:'data:image/png;base64,missing'}),image({currentSrc:'',src:''})]){
    assert.equal(unit.drawHuntTrophySpriteArtV284(context,candidate,input),false);
  }
  for(const override of [{anchor:{x:NaN,y:0}},{size:0},{size:Infinity},{elapsed:-1},{progress:NaN},
    {rotation:Infinity},{facing:0},{stage:'cleaned'},{reducedGore:true},{excludedPartIds:['finger']}]){
    assert.equal(unit.drawHuntTrophySpriteArtV284(context,image(),{...input,...override}),false);
  }
  assert.equal(calls.length,0,'fallback refusal leaves the canvas untouched');
  assert.equal(unit.drawHuntTrophySpriteArtV284(context,image({currentSrc:'',src:fixture.imageSrc}),input),true);
});

test('unit: the native queue loads only admitted raw bases and rejects invalid loaded images',()=>{
  const bank={},requests=[];
  const queue=(url,assign)=>requests.push({url,assign});
  unit.queueHuntTrophySpriteArtV284(bank,queue,true);
  assert.equal(requests.length,0);
  unit.queueHuntTrophySpriteArtV284(bank,queue,false);
  assert.deepEqual(requests.map(request=>request.url),[fixture.imageSrc],
    'prepared bases and a non-admitted species/part are never requested');
  const loaded=image();requests[0].assign(loaded);assert.equal(bank[fixture.id],loaded);
  requests[0].assign(image({naturalWidth:255}));assert.equal(bank[fixture.id],null);
  requests[0].assign(null);assert.equal(bank[fixture.id],null);
  assert.equal(Object.keys(bank).length,1);
});

test('unit: source pivot remains in the hand; authored axis, facing and world scale stay coherent',()=>{
  for(const facing of [-1,1])for(const size of [31,62,124]){
    const {context,calls}=recorder(),actual={...input,size,facing},loaded=image();
    assert.equal(unit.drawHuntTrophySpriteArtV284(context,loaded,actual),true);
    const pivot=mapPoint(calls,fixture.pivot),tip=mapPoint(calls,fixture.tip);
    approximately(pivot.x,input.anchor.x);approximately(pivot.y,input.anchor.y);
    const tipAngle=Math.atan2(tip.y-pivot.y,tip.x-pivot.x);
    approximately(tipAngle,Math.PI/2+input.rotation,'the held axis follows gesture rotation for either facing');
    const bounds=fixture.alphaBounds,corners=[{x:bounds.left,y:bounds.top},
      {x:bounds.left+bounds.width,y:bounds.top},{x:bounds.left,y:bounds.top+bounds.height},
      {x:bounds.left+bounds.width,y:bounds.top+bounds.height}];
    const upright=corners.map(point=>{
      const world=mapPoint(calls,point),dx=world.x-pivot.x,dy=world.y-pivot.y;
      return -Math.sin(input.rotation)*dx+Math.cos(input.rotation)*dy;
    });
    approximately(Math.max(...upright)-Math.min(...upright),fixture.referenceHeightAtSize62*Math.min(120,size)/62);
    assert.deepEqual(calls.at(-2),['drawImage',loaded,0,0,256,256],'full transparent source keeps translucent edge pixels');
    assert.deepEqual(calls.at(-1),['restore']);
  }
  const first=recorder(),second=recorder();
  unit.drawHuntTrophySpriteArtV284(first.context,image(),input);
  unit.drawHuntTrophySpriteArtV284(second.context,image(),{...input,elapsed:99,progress:1,reducedMotion:true});
  assert.deepEqual(first.calls,second.calls,'renderer owns no motion clock and cannot drift the pivot during pause');
});

test('unit: interrupted painting restores state for later game renderers',()=>{
  const {context,calls}=recorder(true);
  assert.throws(()=>unit.drawHuntTrophySpriteArtV284(context,image(),input),/interrupted canvas/);
  assert.deepEqual(calls.at(-1),['restore']);
});

test('eleven V284–V285 intact PNG bases match exact identities, SHA, dimensions and measured transparent bounds',async()=>{
  const registrations=api.HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>!entry.sourceClip&&/^\/game\/assets\/v28[45]\//.test(entry.imageSrc));
  assert.equal(registrations.length,11,'five raw bases and six cleaned bases; prepared stages do not multiply image count');
  const expected=new Map([
    ['bad-blood-duelist/mandible/raw','raw'],['xeno-drone/jaw/raw','raw'],
    ['weyland-synth/eye/raw','raw'],['weyland-synth/component/raw','raw'],
    ['weyland-synth/head/cleaned','prepared'],['bad-blood-duelist/mandible/cleaned','prepared'],
    ['xeno-drone/jaw/cleaned','prepared'],['hell-hound-stalker/jaw/cleaned','prepared'],
    ['hell-hound-stalker/jaw/raw','raw'],['weyland-synth/eye/cleaned','prepared'],
    ['weyland-synth/component/cleaned','prepared'],
  ]);
  assert.equal(new Set(registrations.map(entry=>entry.id)).size,11);
  assert.equal(new Set(registrations.map(entry=>entry.imageSrc)).size,11);
  for(const entry of registrations){
    const key=`${entry.speciesId}/${entry.partId}/${entry.stages[0]}`,kind=expected.get(key);
    assert.ok(kind,`unexpected generated identity ${key}`);expected.delete(key);
    assert.deepEqual(Array.from(entry.stages),kind==='raw'?['raw']:['cleaned','treated','dried','mounted']);
    for(const stage of entry.stages){
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,entry.partId,{stage})?.id,entry.id);
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,entry.partId,{stage,reducedGore:true}),null);
    }
    const bytes=readFileSync(root+'public'+entry.imageSrc);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.imageSrc);
    const metadata=await sharp(bytes).metadata();
    assert.equal(metadata.format,'png');assert.equal(metadata.width,entry.imageWidth);assert.equal(metadata.height,entry.imageHeight);
    assert.equal(metadata.hasAlpha,true);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let left=info.width,top=info.height,right=-1,bottom=-1,occupied=0,transparent=0,edgeOccupied=0;
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){
      const alpha=data[(y*info.width+x)*info.channels+3];
      if(alpha===0)transparent++;
      if(alpha>=24){
        occupied++;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
        if(x===0||y===0||x===info.width-1||y===info.height-1)edgeOccupied++;
      }
    }
    assert.ok(occupied>100,'a registered PNG has visible pixels');
    assert.ok(transparent>0,'an alpha channel alone is not transparent artwork');
    assert.equal(edgeOccupied,0,'no opaque part is cut by the PNG canvas boundary');
    assert.deepEqual(JSON.parse(JSON.stringify(entry.alphaBounds)),{left,top,width:right-left+1,height:bottom-top+1});
  }
  assert.equal(expected.size,0);
});
