import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {createElement,Fragment} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const root=fileURLToPath(new URL('../',import.meta.url));
const plain=value=>JSON.parse(JSON.stringify(value));

// Numerical metadata and mocked handles only. These fixtures are never written
// as PNGs, shipped registrations or evidence about actual anatomical pixels.
const parent={id:'unit-reference-jaw-v288',speciesId:'hell-hound-stalker',partId:'jaw',stages:['raw'],
  imageSrc:'/game/rituals/v288/unit-reference-jaw.png',sha256:'a'.repeat(64),imageWidth:256,imageHeight:256,
  alphaBounds:{left:40,top:20,width:180,height:200},pivot:{x:100,y:30},tip:{x:100,y:230},
  referenceHeightAtSize62:20,artStatus:'generated-review-draft'};
const polygon=[[90,42],[108,45],[112,61],[105,93],[84,128],[93,83],[86,60]];
const childAngle=Math.PI/2-Math.atan2(72,18);
const child={...parent,id:'unit-reference-tooth-v288',partId:'tooth',
  sourceClip:{referenceId:parent.id,polygon},alphaBounds:{left:84,top:42,width:28,height:86},
  pivot:{x:90,y:48},tip:{x:108,y:120},
  referenceHeightAtSize62:(Math.abs(Math.sin(childAngle))*28+Math.abs(Math.cos(childAngle))*86)*.1};
const initialRegistry=[parent,child];
const bundle=await build({stdin:{contents:`
export * from './app/game/systems/huntTrophySpriteArtV284.ts';
export {AnatomyTrophyGlyphV282} from './app/game/AnatomyTrophyGlyphV282.tsx';`,resolveDir:root,loader:'tsx'},
  bundle:true,write:false,format:'cjs',platform:'node',jsx:'automatic',logLevel:'silent',
  external:['react','react/jsx-runtime'],plugins:[{name:'numerical-reference-clip-metadata',setup(builder){
    builder.onLoad({filter:/\/huntTrophySpriteDataV284\.ts$/},()=>({loader:'ts',
      contents:`export const HUNT_TROPHY_SPRITE_DATA_V284=${JSON.stringify(initialRegistry)};`}));
  }}]});
stop();
const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),URL});
const api=compiled.exports;

function withRegistry(entries,callback){
  const registry=api.HUNT_TROPHY_SPRITE_ART_V284,previous=Array.from(registry);
  registry.splice(0,registry.length,...entries);
  try{return callback();}finally{registry.splice(0,registry.length,...previous);}
}
const input={speciesId:child.speciesId,partId:child.partId,stage:'raw',anchor:{x:311,y:207},
  size:62,elapsed:1,progress:.9,facing:1,rotation:.37};
const loadedImage=(overrides={})=>({complete:true,naturalWidth:256,naturalHeight:256,
  currentSrc:'https://game.example'+parent.imageSrc,src:parent.imageSrc,...overrides});
function recorder(throwAt){
  const calls=[],context=Object.fromEntries(['save','restore','translate','rotate','scale',
    'beginPath','moveTo','lineTo','closePath','clip','drawImage'].map(name=>[name,(...args)=>{
    calls.push([name,...args]);if(name===throwAt)throw Error('interrupted '+name);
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
const close=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-10,message??`${actual} != ${expected}`);
function assertRefused(entries,options={},label='invalid registration'){
  withRegistry(entries,()=>{
    const request={...input,...options},{context,calls}=recorder();
    assert.equal(api.huntTrophySpriteArtV284(request.speciesId,request.partId,request),null,label);
    assert.equal(api.huntTrophySpritePreviewV284(request.speciesId,request.partId,request),null,label);
    assert.equal(api.drawHuntTrophySpriteArtV284(context,loadedImage(),request),false,label);
    assert.equal(calls.length,0,label+' must refuse before changing the canvas');
  });
}

test('a source child uses its exact parent PNG but keeps its own hand pivot and measured world scale',()=>{
  assert.equal(api.huntTrophySpriteArtV284(child.speciesId,'tooth',{stage:'raw'}).id,child.id);
  assert.equal(api.huntTrophySpriteArtV284(parent.speciesId,'jaw',{stage:'raw'}).id,parent.id);
  const before=JSON.stringify(api.HUNT_TROPHY_SPRITE_ART_V284);
  for(const facing of [-1,1])for(const size of [6,31,62,240]){
    const {context,calls}=recorder(),image=loadedImage();
    assert.equal(api.drawHuntTrophySpriteArtV284(context,image,{...input,facing,size}),true);
    const pivot=mapPoint(calls,child.pivot),tip=mapPoint(calls,child.tip);
    close(pivot.x,input.anchor.x);close(pivot.y,input.anchor.y);
    const expectedPixelScale=.1*Math.min(120,Math.max(12,size))/62;
    close(Math.hypot(tip.x-pivot.x,tip.y-pivot.y),Math.hypot(18,72)*expectedPixelScale);
    close(Math.atan2(tip.y-pivot.y,tip.x-pivot.x),Math.PI/2+input.rotation);
    const start=calls.findIndex(call=>call[0]==='beginPath');
    assert.ok(start>0,'the source-space contour is applied inside the held transform');
    assert.deepEqual(calls.slice(start,start+polygon.length+3),[
      ['beginPath'],...polygon.map(([x,y],i)=>[i===0?'moveTo':'lineTo',x,y]),['closePath'],['clip'],
    ]);
    assert.deepEqual(calls.at(-2),['drawImage',image,0,0,parent.imageWidth,parent.imageHeight]);
    assert.deepEqual(calls.at(-1),['restore']);
    assert.equal(calls.filter(call=>call[0]==='drawImage').length,1,'the original PNG is painted once through the contour');
  }
  assert.equal(JSON.stringify(api.HUNT_TROPHY_SPRITE_ART_V284),before,'drawing never edits the registered parent or child');
  const stages=['cleaned','treated','dried','mounted'];
  withRegistry([{...parent,stages},{...child,stages}],()=>{
    for(const stage of stages)assert.equal(api.huntTrophySpriteArtV284(child.speciesId,'tooth',{stage}).id,child.id);
  });
});

test('reference clipping restores the later renderer state when clipping or painting throws',()=>{
  for(const name of ['clip','drawImage']){
    const {context,calls}=recorder(name);
    assert.throws(()=>api.drawHuntTrophySpriteArtV284(context,loadedImage(),input),new RegExp('interrupted '+name));
    assert.deepEqual(calls[0],['save']);assert.deepEqual(calls.at(-1),['restore']);
    assert.equal(calls.filter(call=>call[0]==='restore').length,1);
    if(name==='clip')assert.equal(calls.some(call=>call[0]==='drawImage'),false,'a failed contour cannot reveal the entire parent');
  }
});

test('wrong references, source identities and noncontaining anatomy fail closed before any canvas work',()=>{
  const cases=[
    ['missing parent',[child]],
    ['unknown reference',[parent,{...child,sourceClip:{...child.sourceClip,referenceId:'missing'}}]],
    ['self reference',[parent,{...child,sourceClip:{...child.sourceClip,referenceId:child.id}}]],
    ['duplicate reference id',[parent,{...parent},child]],
    ['ambiguous child slot',[parent,child,{...child,id:'duplicate-child'}]],
    ['different species',[{...parent,speciesId:'xeno-drone'},child]],
    ['independent resource',[{...parent,partId:'claw'},child]],
    ['unknown parent anatomy',[{...parent,partId:'head'},child]],
    ['different PNG path',[parent,{...child,imageSrc:'/game/rituals/v288/another-jaw.png'}]],
    ['different PNG hash',[parent,{...child,sha256:'b'.repeat(64)}]],
    ['different PNG width',[parent,{...child,imageWidth:255}]],
    ['different PNG height',[parent,{...child,imageHeight:255}]],
    ['malformed parent hash',[{...parent,sha256:'unverified'},child]],
    ['malformed child path',[parent,{...child,imageSrc:'https://foreign.example/tooth.png'}]],
    ['unsupported parent stage',[{...parent,stages:['cleaned']},child]],
    ['child declares extra stage',[parent,{...child,stages:['raw','cleaned']}]],
    ['parent itself is a clip',[{...parent,sourceClip:{referenceId:'upstream',polygon}},child]],
    ['parent is a partial reference',[{...parent,intactReferenceId:'upstream'},child]],
    ['parent lacks the selected tooth',[{...parent,excludedPartIds:['tooth']},child]],
    ['child declares partial reference',[parent,{...child,intactReferenceId:parent.id}]],
    ['child excludes itself',[parent,{...child,excludedPartIds:['tooth']}]],
    ['child has foreign footprint',[parent,{...child,excludedPartIds:['claw']}]],
    ['child has malformed footprint',[parent,{...child,excludedPartIds:'tooth'}]],
  ];
  for(const [label,entries] of cases)assertRefused(entries,{},label);
  for(const excludedPartIds of [['tooth'],['jaw'],['claw'],['unknown'],['tooth','tooth'],null,{}]){
    assertRefused(initialRegistry,{excludedPartIds},'invalid requested footprint');
  }
  for(const options of [{speciesId:'cinder-12--hell-hound-stalker'},{stage:'cleaned'},{stage:'frozen'},{reducedGore:true}]){
    assertRefused(initialRegistry,options,'unregistered or reduced-gore request');
  }
});

test('empty, degenerate, malformed and off-image contours cannot paint a parent by accident',()=>{
  const badPolygons=[undefined,null,{},[],[[1,1]],[[1,1],[2,2]],Array(65).fill([10,10]),
    [[5,5],[5,5],[5,5]],[[1,1],[2,2],[3,3]],[[10,10],[20,20],[10,20],[20,10]],
    [[-1,10],[12,10],[12,20]],[[10,-1],[12,10],[12,20]],
    [[10,10],[257,10],[12,20]],[[10,10],[12,257],[12,20]],
    [[10,10],[12,NaN],[12,20]],[[10,10],[12,Infinity],[12,20]],
    [[10,10],null,[12,20]],[[10,10],[12],[12,20]],[[10,10],[12,15,20],[12,20]],
    [[10,10],['12',15],[12,20]],[[10,10],[12,null],[12,20]]];
  for(const bad of badPolygons){
    assertRefused([parent,{...child,sourceClip:{referenceId:parent.id,polygon:bad}}],{},'invalid contour '+JSON.stringify(bad));
  }
  for(const sourceClip of [null,{},'clip',{referenceId:9,polygon}]){
    assertRefused([parent,{...child,sourceClip}],{},'invalid clip descriptor');
  }
});

test('unavailable image handles and reduced gore retain the fallback without creating a clipping state',()=>{
  for(const image of [null,loadedImage({complete:false}),loadedImage({naturalWidth:255}),loadedImage({naturalHeight:255}),
    loadedImage({currentSrc:'https://game.example/game/rituals/v288/another-jaw.png'}),
    loadedImage({currentSrc:parent.imageSrc+'?replacement=1'}),loadedImage({currentSrc:parent.imageSrc+'#other'}),
    loadedImage({currentSrc:'data:image/png;base64,missing'}),loadedImage({currentSrc:'',src:''})]){
    const {context,calls}=recorder();
    assert.equal(api.drawHuntTrophySpriteArtV284(context,image,input),false);assert.equal(calls.length,0);
  }
  const {context,calls}=recorder();
  assert.equal(api.drawHuntTrophySpriteArtV284(context,loadedImage(),{...input,reducedGore:true}),false);
  assert.equal(calls.length,0);
  const bank={},requests=[];api.queueHuntTrophySpriteArtV284(bank,(url,assign)=>requests.push({url,assign}),true);
  assert.equal(requests.length,0,'reduced gore also prevents this parent image request');
  api.queueHuntTrophySpriteArtV284(bank,(url,assign)=>requests.push({url,assign}),false);
  assert.equal(requests.length,2,'parent and child retain their independent bank slots');
  for(const request of requests){assert.equal(request.url,parent.imageSrc);request.assign(loadedImage());}
  assert.ok(bank[parent.id]&&bank[child.id]);
  const originalParent=bank[parent.id];requests[1].assign(loadedImage({naturalHeight:255}));
  assert.equal(bank[child.id],null);assert.equal(bank[parent.id],originalParent,'invalid child handle does not invalidate the other slot');
});

test('preview forwards the same source contour with the child bounds and the parent original dimensions',()=>{
  const preview=api.huntTrophySpritePreviewV284(child.speciesId,'tooth',{stage:'raw'});
  assert.deepEqual(plain(preview),{href:parent.imageSrc,viewBox:'84 42 28 86',width:256,height:256,
    artStatus:'generated-review-draft',clipPolygon:polygon});
  assert.equal(api.huntTrophySpritePreviewV284(parent.speciesId,'jaw',{stage:'raw'}).viewBox,'40 20 180 200');
  assert.equal(Object.hasOwn(preview,'preserveParentFrame'),false,'a selected child is not an edited partial parent');
  preview.clipPolygon[0][0]=200;
  assert.deepEqual(plain(api.huntTrophySpritePreviewV284(child.speciesId,'tooth',{stage:'raw'}).clipPolygon),polygon,
    'a caller changing preview points cannot change a later glyph or the field clipping metadata');
});

test('two actual SSR glyphs use separate clip IDs and keep the fallback until their images load',()=>{
  const props={speciesId:child.speciesId,partId:'tooth',options:{stage:'raw'},title:'Croc de référence'};
  const html=renderToStaticMarkup(createElement(Fragment,null,
    createElement(api.AnatomyTrophyGlyphV282,{...props,key:'first'}),
    createElement(api.AnatomyTrophyGlyphV282,{...props,key:'second'})));
  const ids=Array.from(html.matchAll(/<clipPath\b[^>]*\bid="([^"]+)"[^>]*>/g),match=>match[1]);
  assert.equal(ids.length,2);assert.equal(new Set(ids).size,2,'one glyph must not borrow the other glyph clip definition');
  const images=html.match(/<image\b[^>]*>/g)??[];assert.equal(images.length,2);
  for(const [index,tag] of images.entries()){
    assert.ok(tag.includes(`href="${parent.imageSrc}"`));assert.ok(tag.includes(`clip-path="url(#${ids[index]})"`));
    assert.match(tag,/width="256"/);assert.match(tag,/height="256"/);assert.match(tag,/opacity="0"/);
  }
  assert.equal((html.match(/viewBox="84 42 28 86"/g)??[]).length,2);
  const contours=Array.from(html.matchAll(/<polygon\b[^>]*\bpoints="([^"]+)"/g),match=>match[1]);
  assert.deepEqual(contours,[polygon.map(p=>p.join(',')).join(' '),polygon.map(p=>p.join(',')).join(' ')]);
  const fallbacks=html.match(/<g\b[^>]*data-anatomy-fallback-v284[^>]*>[\s\S]*?<\/g>/g)??[];
  assert.equal(fallbacks.length,2);for(const fallback of fallbacks){assert.match(fallback,/<(?:path|ellipse)\b/);assert.doesNotMatch(fallback,/display:none/);}
  const reduced=renderToStaticMarkup(createElement(api.AnatomyTrophyGlyphV282,{...props,options:{stage:'raw',reducedGore:true}}));
  assert.doesNotMatch(reduced,/<image\b|<clipPath\b/);assert.match(reduced,/data-anatomy-fallback-v284/);
  const invalid=withRegistry([{...parent,sha256:'b'.repeat(64)},child],()=>
    renderToStaticMarkup(createElement(api.AnatomyTrophyGlyphV282,props)));
  assert.doesNotMatch(invalid,/<image\b|<clipPath\b/);assert.match(invalid,/data-anatomy-fallback-v284/);
});
