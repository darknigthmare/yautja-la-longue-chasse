import assert from 'node:assert/strict';
import test from 'node:test';
import {build,stop} from 'esbuild';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const plain=value=>JSON.parse(JSON.stringify(value));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const proofPath='production/hunt-feedback-v288/art/';
const sourceClipBytes=readFileSync(root+proofPath+'hellhound-source-clips.json');
const clips=JSON.parse(sourceClipBytes);
const integration=JSON.parse(readFileSync(root+proofPath+'integration.json','utf8'));
const badBlood=JSON.parse(readFileSync(root+proofPath+'badblood-provenance.json','utf8'));
const bundle=await build({stdin:{contents:`
export * from './app/game/systems/huntTrophySpriteArtV284.ts';
export {HUNT_TROPHY_SPRITE_BASES_V284} from './app/game/systems/huntTrophySpriteDataV284.ts';
export * from './app/game/systems/huntTrophySpriteDataV285.ts';
export * from './app/game/systems/huntTrophySpriteDataV286.ts';
export * from './app/game/systems/huntTrophySpriteDataV287.ts';
export * from './app/game/systems/huntTrophySpriteDataV288.ts';`,resolveDir:root},
  bundle:true,write:false,format:'cjs',platform:'node',logLevel:'silent'});
stop();const compiled={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:compiled,exports:compiled.exports,require:createRequire(import.meta.url),URL});
const api=compiled.exports,all=api.HUNT_TROPHY_SPRITE_ART_V284,overrides=api.HUNT_TROPHY_SPRITE_OVERRIDES_V288;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pixelToWorld=entry=>{
  const angle=Math.PI/2-Math.atan2(entry.tip.y-entry.pivot.y,entry.tip.x-entry.pivot.x);
  return entry.referenceHeightAtSize62/(Math.abs(Math.sin(angle))*entry.alphaBounds.width+Math.abs(Math.cos(angle))*entry.alphaBounds.height);
};
const near=(actual,expected,message)=>assert.ok(Math.abs(actual-expected)<1e-10,message??`${actual} != ${expected}`);
const imageCache=new Map();
async function sourcePixels(entry){
  if(!imageCache.has(entry.imageSrc))imageCache.set(entry.imageSrc,(async()=>{
    const bytes=readFileSync(root+'public'+entry.imageSrc),metadata=await sharp(bytes).metadata();
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    return {bytes,metadata,data,info};
  })());
  const source=await imageCache.get(entry.imageSrc);
  assert.equal(hash(source.bytes),entry.sha256,entry.id+' source bytes');
  assert.equal(source.metadata.format,'png');assert.equal(source.metadata.hasAlpha,true);
  assert.equal(source.metadata.width,entry.imageWidth);assert.equal(source.metadata.height,entry.imageHeight);
  assert.equal(source.info.channels,4);
  return source;
}
function alphaBounds(data,width,height){
  let left=width,top=height,right=-1,bottom=-1,occupied=0,transparent=0,edge=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const alpha=data[(y*width+x)*4+3];if(alpha===0)transparent++;
    if(alpha>=24){occupied++;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
      if(x===0||y===0||x===width-1||y===height-1)edge++;}
  }
  return {bounds:{left,top,width:right-left+1,height:bottom-top+1},occupied,transparent,edge};
}
function inside(points,x,y){
  let result=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [xi,yi]=points[i],[xj,yj]=points[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)result=!result;
  }
  return result;
}
function edgeDistance(points,x,y){
  let nearest=Infinity;
  for(let i=0;i<points.length;i++){
    const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length],dx=bx-ax,dy=by-ay;
    const length=dx*dx+dy*dy,t=length?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)):0;
    nearest=Math.min(nearest,Math.hypot(x-ax-t*dx,y-ay-t*dy));
  }
  return nearest;
}
function crossingEdges(points){
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    if(j===i+1||i===0&&j===points.length-1)continue;
    const a=points[i],b=points[(i+1)%points.length],c=points[j],d=points[(j+1)%points.length];
    if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return true;
  }
  return false;
}

test('V288 changes three stable visual IDs while retaining twenty-four anatomical registrations and twenty-two PNG sources',()=>{
  const previous=[...api.HUNT_TROPHY_SPRITE_BASES_V284,...api.HUNT_TROPHY_SPRITE_DATA_V285,
    ...api.HUNT_TROPHY_SPRITE_DATA_V286,...api.HUNT_TROPHY_SPRITE_DATA_V287];
  assert.equal(all.length,24);assert.equal(new Set(all.map(entry=>entry.id)).size,24);
  assert.equal(new Set(all.map(entry=>entry.imageSrc)).size,22);
  assert.deepEqual(Array.from(all,entry=>entry.id).sort(),Array.from(previous,entry=>entry.id).sort());
  assert.equal(all.filter(entry=>entry.stages.includes('raw')).length,11);
  assert.equal(all.filter(entry=>entry.stages.includes('cleaned')).length,13);
  assert.equal(overrides.length,3);assert.equal(overrides.filter(entry=>entry.sourceClip).length,2);
  assert.deepEqual(Array.from(overrides,entry=>entry.id).sort(),[
    'cleaned-hell-hound-selected-tooth','raw-badblood-selected-tooth','raw-hell-hound-selected-tooth']);
  const newImages=all.filter(entry=>entry.imageSrc.startsWith('/game/assets/v288/'));
  assert.equal(newImages.length,1);assert.equal(newImages[0].id,'raw-badblood-selected-tooth');
  assert.deepEqual(readdirSync(root+'public/game/assets/v288/hunt-trophy-art').filter(name=>name.endsWith('.png')),
    ['raw-badblood-selected-tooth.png'],'source clips are not counted as new generated PNGs');
  for(const entry of all){
    const old=previous.find(value=>value.id===entry.id);assert.ok(old);
    for(const key of ['speciesId','partId','stages'])assert.deepEqual(plain(entry[key]),plain(old[key]));
    assert.deepEqual(plain(entry.excludedPartIds??[]),plain(old.excludedPartIds??[]));
    assert.equal(entry.intactReferenceId,old.intactReferenceId);
    if(!overrides.some(value=>value.id===entry.id))assert.deepEqual(plain(entry),plain(old));
  }
  assert.deepEqual(plain(overrides),integration.overrides);
  assert.equal(integration.publicNewPngCount,1);assert.equal(integration.publicNewPngBytes,709277);
  assert.equal(integration.logicalRegistrations,24);assert.equal(integration.activeUniquePngSources,22);
  assert.equal(integration.generatedPixelsModified,false);assert.equal(integration.parentPngPixelsModified,false);
  assert.equal(integration.sourceClipProvenanceSha256,hash(sourceClipBytes));
});

test('the improved Bad Blood crown is the retained generated PNG with measured transparent bounds and unchanged parent scale',async()=>{
  const entry=overrides.find(value=>value.id==='raw-badblood-selected-tooth');
  assert.equal(entry.sha256,'b8f394b8b95f8003bcce3761bc98718959fbb6cd1c3a65adbf0b6ba8536d325e');
  assert.equal(entry.sourceClip,undefined);assert.equal(entry.imageWidth,1024);assert.equal(entry.imageHeight,1536);
  const source=await sourcePixels(entry),measured=alphaBounds(source.data,source.info.width,source.info.height);
  assert.equal(source.bytes.length,709277);assert.equal(badBlood.output.sha256,entry.sha256);
  assert.deepEqual(plain(entry.alphaBounds),measured.bounds);assert.deepEqual(measured.bounds,badBlood.output.bounds24);
  assert.equal(measured.occupied,badBlood.output.visiblePixels24);assert.equal(measured.transparent,badBlood.output.fullyTransparentPixels);
  assert.ok(measured.occupied>100&&measured.transparent>0);assert.equal(measured.edge,0);
  assert.equal(badBlood.selectedAttempt,3);assert.equal(badBlood.generation.generatedPixelsModified,false);
  assert.equal(badBlood.generation.copiedByteForByte,true);
  assert.deepEqual(plain(entry.pivot),badBlood.physicalCalibration.sourcePivot);
  assert.deepEqual(plain(entry.tip),badBlood.physicalCalibration.sourceTip);
  assert.equal(entry.artStatus,'generated-review-draft');assert.equal(badBlood.review.humanArtApproval,false);
  const reference=api.HUNT_TROPHY_TOOTH_REFERENCES_V288.find(value=>value.spriteId===entry.id);
  const parent=all.find(value=>value.id===reference.parentSpriteId);
  near(pixelToWorld(entry),pixelToWorld(parent));
  near(distance(entry.pivot,entry.tip)*pixelToWorld(entry),distance(reference.sourcePivot,reference.sourceTip)*pixelToWorld(parent));
  near(distance(entry.pivot,entry.tip)*pixelToWorld(entry),3.514499811910691);
});

test('both Hell-Hound source clips match their audited sixty-four-point crowns and exclude the opaque surrounding jaw',async()=>{
  assert.equal(clips.entries.length,2);
  for(const entry of overrides.filter(value=>value.sourceClip)){
    const proof=clips.entries.find(value=>value.parentSpriteId===entry.sourceClip.referenceId);
    assert.ok(proof,entry.id);assert.equal(proof.speciesId,entry.speciesId);assert.equal(proof.partId,'tooth');
    const parent=all.find(value=>value.id===entry.sourceClip.referenceId);assert.ok(parent);
    assert.equal(parent.speciesId,entry.speciesId);assert.equal(parent.partId,'jaw');
    assert.equal(parent.sourceClip,undefined);assert.equal(parent.intactReferenceId,undefined);
    assert.deepEqual(Array.from(parent.excludedPartIds??[]),[]);
    assert.deepEqual(Array.from(entry.stages),Array.from(parent.stages));
    for(const key of ['imageSrc','sha256','imageWidth','imageHeight'])assert.equal(entry[key],parent[key]);
    assert.equal('public'+entry.imageSrc,proof.source.path);assert.equal(entry.sha256,proof.source.sha256);
    assert.equal(entry.imageWidth,proof.source.imageWidth);assert.equal(entry.imageHeight,proof.source.imageHeight);
    assert.equal(proof.source.sourceBytesModified,false);
    const source=await sourcePixels(parent);assert.equal(source.bytes.length,proof.source.bytes);
    const measuredParent=alphaBounds(source.data,source.info.width,source.info.height);
    assert.deepEqual(measuredParent.bounds,plain(parent.alphaBounds));
    const points=plain(entry.sourceClip.polygon);assert.equal(points.length,64);assert.deepEqual(points,proof.polygon.points);
    assert.equal(crossingEdges(points),false);
    assert.ok(points.every(point=>point.length===2&&point.every(Number.isFinite)
      &&point[0]>=0&&point[0]<=entry.imageWidth&&point[1]>=0&&point[1]<=entry.imageHeight));
    assert.deepEqual(plain(entry.alphaBounds),proof.polygon.nativeCanvasMeasurement.alphaBounds);
    assert.notDeepEqual(plain(entry.alphaBounds),plain(parent.alphaBounds),'child occupancy never inherits the entire jaw size');
    assert.deepEqual(plain(entry.pivot),proof.calibration.sourcePivot);assert.deepEqual(plain(entry.tip),proof.calibration.sourceTip);
    near(pixelToWorld(entry),pixelToWorld(parent));near(pixelToWorld(parent),proof.calibration.parentPixelWorldScaleAtSize62);
    near(entry.referenceHeightAtSize62,proof.calibration.referenceHeightAtSize62);
    near(distance(entry.pivot,entry.tip)*pixelToWorld(entry),proof.calibration.sourceVisibleAxisLengthWorldAtSize62);
    for(const [name,point] of Object.entries(proof.landmarks)){
      assert.equal(point.insideClip,true);assert.equal(inside(points,point.x,point.y),true,name+' is retained');
      const start=(point.y*source.info.width+point.x)*4;
      assert.deepEqual(Array.from(source.data.subarray(start,start+4)),point.rgba,name+' is still the exact source pixel');
      assert.ok(point.rgba[3]>=24);
    }
    assert.equal(proof.excludedProbePoints.length,6);
    for(const point of proof.excludedProbePoints){
      assert.equal(point.insideClip,false);assert.equal(inside(points,point.x,point.y),false);
      assert.ok(edgeDistance(points,point.x,point.y)>2,'excluded probes are outside the antialias boundary');
      assert.ok(source.data[(point.y*source.info.width+point.x)*4+3]>=24,'the probe excludes actual other tooth/gum pixels, not empty background');
    }
    // Recompute the source occupancy independently of Canvas. Rasterized clip
    // edge pixels may extend beyond pixel centres; the audited native bounds
    // must contain this occupancy tightly. Browser QA owns the painted output.
    const bounds=proof.polygon.bounds;let centres=0,interior=0,left=Infinity,top=Infinity,right=-1,bottom=-1;
    for(let y=bounds.top;y<bounds.top+bounds.height;y++)for(let x=bounds.left;x<bounds.left+bounds.width;x++){
      if(source.data[(y*source.info.width+x)*4+3]<24||!inside(points,x+.5,y+.5))continue;
      centres++;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
      if(edgeDistance(points,x+.5,y+.5)>2)interior++;
    }
    assert.equal(centres,proof.polygon.pixelCentresInsideAndAlphaAtLeast24);
    assert.equal(interior,proof.polygon.nativeCanvasMeasurement.interiorPixels);
    assert.ok(interior>11000,'the clip retains a substantial original enamel interior');
    const native=entry.alphaBounds;
    assert.ok(left>=native.left&&left-native.left<=1&&top>=native.top&&top-native.top<=1);
    assert.ok(right<native.left+native.width&&native.left+native.width-1-right<=1);
    assert.ok(bottom<native.top+native.height&&native.top+native.height-1-bottom<=1);
    assert.equal(proof.boundaryReview.hiddenRootIncluded,false);assert.equal(proof.boundaryReview.artisticHumanApproval,false);
  }
});

test('the three real overrides keep their measured crown lengths and preview contours through both facing directions',()=>{
  for(const entry of overrides){
    const reference=api.HUNT_TROPHY_TOOTH_REFERENCES_V288.find(value=>value.spriteId===entry.id);
    const parent=all.find(value=>value.id===reference.parentSpriteId);
    const previous=api.HUNT_TROPHY_SPRITE_DATA_V287.find(value=>value.id===entry.id);
    const expected=distance(reference.sourcePivot,reference.sourceTip)*pixelToWorld(parent);
    near(distance(previous.pivot,previous.tip)*pixelToWorld(previous),expected,'the visual replacement does not enlarge the old physical crown');
    for(const stage of entry.stages){
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,'tooth',{stage}).id,entry.id);
      const preview=api.huntTrophySpritePreviewV284(entry.speciesId,'tooth',{stage}),bounds=entry.alphaBounds;
      assert.equal(preview.href,entry.imageSrc);assert.equal(preview.viewBox,`${bounds.left} ${bounds.top} ${bounds.width} ${bounds.height}`);
      assert.deepEqual(plain(preview.clipPolygon??null),plain(entry.sourceClip?.polygon??null));
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,'tooth',{stage,reducedGore:true}),null);
      assert.equal(api.huntTrophySpriteArtV284(entry.speciesId,'tooth',{stage,excludedPartIds:['tooth']}),null);
      for(const facing of [-1,1])for(const size of [31,62,120]){
        const calls=[],context=Object.fromEntries(['save','restore','translate','rotate','scale','beginPath','moveTo','lineTo','closePath','clip','drawImage']
          .map(name=>[name,(...args)=>calls.push([name,...args])]));
        const image={complete:true,naturalWidth:entry.imageWidth,naturalHeight:entry.imageHeight,src:entry.imageSrc};
        assert.equal(api.drawHuntTrophySpriteArtV284(context,image,{speciesId:entry.speciesId,partId:'tooth',stage,
          anchor:{x:127,y:83},size,elapsed:2,progress:1,facing,rotation:.43}),true);
        const scale=calls.find(call=>call[0]==='scale');assert.equal(Math.sign(scale[1]),facing);
        near(distance(entry.pivot,entry.tip)*scale[2],expected*size/62);
        assert.deepEqual(calls.filter(call=>call[0]==='translate'),[['translate',127,83],['translate',-entry.pivot.x,-entry.pivot.y]]);
        assert.equal(calls.filter(call=>call[0]==='clip').length,entry.sourceClip?1:0);
        assert.deepEqual(calls.at(-2),['drawImage',image,0,0,entry.imageWidth,entry.imageHeight]);assert.deepEqual(calls.at(-1),['restore']);
      }
    }
  }
});
