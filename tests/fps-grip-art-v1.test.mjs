import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`export {FPS_GRIP_HAND_ART_V1} from './app/game/fps/fpsGripHandArtRegistrationsV1';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const {FPS_GRIP_HAND_ART_V1:entries}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const sources=new Map();
for(const entry of entries)if(!sources.has(entry.src)){
  const bytes=await readFile('public'+entry.src),{data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let zero=0,opaque=0;for(let i=3;i<data.length;i+=4){if(data[i]===0)zero++;if(data[i]>=200)opaque++;}
  sources.set(entry.src,{bytes,data,info,zero,opaque,sha256:createHash('sha256').update(bytes).digest('hex')});
}
const point=(uv,crop)=>[Math.round(crop[0]+uv[0]*crop[2]),Math.round(crop[1]+uv[1]*crop[3])];
const alpha=(source,[x,y])=>source.data[(y*source.info.width+x)*4+3];
const cells=[...new Map(entries.map(e=>[e.sourceCellId,e])).values()];

test('every registered grip atlas is the inspected native file with real transparent background and visible anatomy',()=>{
  assert.ok(cells.length>0);
  for(const entry of entries){
    const source=sources.get(entry.src);
    assert.match(entry.src,/^\/game\/assets\/fps\/grips-v2\/(?:(?:classic|avp|feral)-[abcd]|classic-(?:emissary|broken-tusk)-support)\.png$/);
    assert.equal(source.sha256,entry.sourceSha256,entry.sourceCellId);
    assert.equal(source.info.width,entry.width);assert.equal(source.info.height,entry.height);
    assert.ok(source.zero>source.info.width*source.info.height*.2,'channel alpha is not an opaque or baked checkerboard background');
    assert.ok(source.opaque>10000,'the atlas contains actual visible skin/cuff pixels');
    assert.equal(entry.status,'generated-unvalidated');assert.equal(entry.depiction,'original-study-not-certified-1to1');
  }
});

test('compatible role aliases retain one untouched source cell instead of claiming extra sprites',()=>{
  const identities=new Map();
  for(const entry of entries){
    const shape=JSON.stringify([entry.family,entry.side,entry.src,entry.crop,entry.grip,entry.wrist,entry.exit,entry.cutCorners,entry.foregroundPolygons,entry.interactionTip,entry.gripChannel]);
    if(identities.has(entry.sourceCellId))assert.equal(shape,identities.get(entry.sourceCellId));else identities.set(entry.sourceCellId,shape);
  }
  assert.equal(identities.size,cells.length);
  assert.ok(cells.length<entries.length,'aliases are deliberately counted separately from native image cells');
});

test('palm, wrist and complete lower cuts are source-space contacts with safe crop boundaries',()=>{
  for(const entry of cells){
    const source=sources.get(entry.src),[x,y,w,h]=entry.crop;
    assert.ok(w>0&&h>0&&x>=0&&y>=0&&x+w<=entry.width&&y+h<=entry.height,entry.sourceCellId);
    for(const p of [entry.grip,entry.wrist,...entry.exit])assert.ok(p.every(Number.isFinite)&&p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1,entry.sourceCellId);
    assert.ok(alpha(source,point(entry.wrist,entry.crop))>=200,'wrist lies on real anatomy, not a pasted detached hand gap: '+entry.sourceCellId);
    const [left,right]=entry.exit.map(p=>point(p,entry.crop));
    assert.ok(Math.hypot(right[0]-left[0],right[1]-left[1])>50,'complete forearm section, not a tiny central witness');
    assert.ok(alpha(source,left)>0&&alpha(source,right)>0);
    for(const corner of entry.cutCorners??[]){
      assert.ok(corner.every(Number.isFinite)&&corner[0]>=0&&corner[0]<=1&&corner[1]>=0&&corner[1]<=1);
      assert.ok(alpha(source,point(corner,entry.crop))>=200,'a cut corner must be real visible anatomy');
    }
    if(left[1]===right[1]){
      for(let xx=x;xx<x+w;xx++)if(alpha(source,[xx,left[1]])>=16)assert.ok(xx>=left[0]-5&&xx<=right[0]+5,'exit endpoints include the full perceptible cut: '+entry.sourceCellId);
    }else if(left[0]===x){
      assert.equal(left[0],x,'adjacent-edge cut begins at the left crop edge');
      assert.equal(right[1],y+h-1,'adjacent-edge cut ends at the bottom crop edge');
      for(let yy=y;yy<y+h;yy++)if(alpha(source,[x,yy])>=16)assert.ok(yy>=left[1]-5,'all visible left-edge anatomy is included');
      for(let xx=x;xx<x+w;xx++)if(alpha(source,[xx,y+h-1])>=16)assert.ok(xx<=right[0]+5,'all visible bottom-edge anatomy is included');
    }else{
      assert.equal(left[1],y+h-1,'adjacent-edge cut begins at the bottom crop edge');
      assert.equal(right[0],x+w-1,'adjacent-edge cut ends at the right crop edge');
      assert.deepEqual(entry.cutCorners?.map(p=>point(p,entry.crop)),[[x+w-1,y+h-1]],'the visible connecting corner cannot be omitted from a two-edge cut');
      for(let yy=y;yy<y+h;yy++)if(alpha(source,[x+w-1,yy])>=16)assert.ok(yy>=right[1]-5,'all visible right-edge anatomy is included');
      for(let xx=x;xx<x+w;xx++)if(alpha(source,[xx,y+h-1])>=16)assert.ok(xx>=left[0]-5,'all visible bottom-edge anatomy is included');
    }
    for(const polygon of entry.foregroundPolygons??[]){assert.ok(polygon.length>=3);for(const p of polygon)assert.ok(p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1,entry.sourceCellId);}
  }
});

test('a control fingertip cannot replace the palm fit anchor and handle channels pass through their local contact',()=>{
  for(const entry of cells){
    if(entry.interactionTip){assert.notDeepEqual(entry.interactionTip,entry.grip);assert.ok(alpha(sources.get(entry.src),point(entry.interactionTip,entry.crop))>=200);}
    if(!entry.gripChannel)continue;
    const {axis,widthPx,uncertaintyPx}=entry.gripChannel;
    const [a,b]=axis.map(p=>point(p,entry.crop)),grip=point(entry.grip,entry.crop),dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    assert.ok(length>20&&widthPx>0&&widthPx<entry.crop[2]&&uncertaintyPx>=0);
    const distance=Math.abs(dx*(grip[1]-a[1])-dy*(grip[0]-a[0]))/length;
    assert.ok(distance<=uncertaintyPx+12,'a declared grip corridor must actually run through the measured palm contact: '+entry.sourceCellId);
  }
});
