import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`export {FPS_REFERENCE_VIEWMODEL_ART_V1,layoutFpsReferenceViewmodelV1} from './app/game/fps/fpsReferenceViewmodelsV1';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const {FPS_REFERENCE_VIEWMODEL_ART_V1:entries,layoutFpsReferenceViewmodelV1:layout}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const first=JSON.parse(await readFile('production/fps-reference-20261212/generated-assets.json','utf8'));
const second=JSON.parse(await readFile('production/fps-materials-20261212/generated-assets.json','utf8'));
const third=JSON.parse(await readFile('production/fps-field-20261212/generated-assets.json','utf8'));
const activeSources=[...first.entries.filter(e=>!e.src.endsWith('-rifle.png')),...second.entries,...third.entries];
const sources=new Map();
for(const entry of entries){
  const bytes=await readFile('public'+entry.src),{data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  sources.set(entry.src,{bytes,data,info,sha256:createHash('sha256').update(bytes).digest('hex')});
}
const alpha=(source,[x,y])=>source.data[(y*source.info.width+x)*4+3];

test('the three families retain the nine original poses and distinct measured replacement and additional images',()=>{
  assert.equal(second.entries.length,30);
  assert.equal(third.entries.length,33);
  assert.equal(entries.length,72);
  assert.deepEqual(new Set(activeSources.map(e=>e.src)),new Set(sources.keys()));
  assert.equal(new Set([...sources.values()].map(s=>s.sha256)).size,entries.length);
  for(const family of ['classic','avp','feral'])assert.equal(entries.filter(e=>e.family===family).length,24);
  for(const entry of entries){
    const source=sources.get(entry.src),attestation=activeSources.find(e=>e.src===entry.src);
    assert.ok(attestation,entry.id);assert.equal(source.sha256,attestation.sha256);assert.equal(source.bytes.length,attestation.bytes);
    assert.equal(source.sha256,entry.sourceSha256);
    assert.equal(source.info.width,entry.width);assert.equal(source.info.height,entry.height);
    assert.equal(entry.status,'generated-unvalidated');assert.equal(entry.depiction,'original-viewmodel-study-not-certified-1to1');
    let transparent=0,visible=0;for(let i=3;i<source.data.length;i+=4){if(source.data[i]===0)transparent++;if(source.data[i]>=200)visible++;}
    assert.ok(transparent>entry.width*entry.height*.2,'background is actually transparent');assert.ok(visible>10000,'complete foreground is visible');
    for(const hand of Object.values(entry.hands)){
      assert.ok(alpha(source,hand.grip)>=200,'palm is real painted anatomy: '+entry.id);
      assert.ok(alpha(source,hand.wrist)>=200,'wrist lies on connected painted source: '+entry.id);
      for(const point of hand.cutBoundary)assert.ok(alpha(source,point)>=16,'measured cut point includes perceptible contour: '+entry.id);
    }
  }
});

test('complete source-edge cuts include every visible alpha16 boundary pixel, including opaque corners',()=>{
  for(const entry of entries){
    const source=sources.get(entry.src),segments=Object.values(entry.hands).flatMap(hand=>hand.cutBoundary.slice(1).map((b,i)=>[hand.cutBoundary[i],b]));
    const covers=([x,y])=>segments.some(([a,b])=>(a[0]===b[0]&&x===a[0]&&y>=Math.min(a[1],b[1])&&y<=Math.max(a[1],b[1]))||
      (a[1]===b[1]&&y===a[1]&&x>=Math.min(a[0],b[0])&&x<=Math.max(a[0],b[0])));
    const points=[];for(let x=0;x<entry.width;x++)points.push([x,0],[x,entry.height-1]);for(let y=1;y<entry.height-1;y++)points.push([0,y],[entry.width-1,y]);
    for(const point of points)if(alpha(source,point)>=16)assert.ok(covers(point),entry.id+' unrepresented edge '+point.join(','));
  }
});

test('measured whole foregrounds fit three actual viewport formats without breaking contacts or stretching art',()=>{
  for(const entry of entries)for(const [width,height]of [[640,480],[1280,720],[390,844]])for(const attack of [0,.5]){
    const camera={width,height,focal:Math.min(height,width*.75)/(2*Math.tan(55*Math.PI/360))};
    const medical=entry.mode==='medicomp';
    const selection={family:entry.family,activeItem:{kind:entry.mode==='netgun'?'gear':'weapon',id:entry.itemIds?.[0]??'wristblades'},
      visualIds:entry.visualIds??['legacy-caster'],mounts:[entry.mode==='wrist-computer'?'shoulder-cannon':['wristblades','wrist-rest'].includes(entry.mode)?'wrist-blades':entry.mode.startsWith('wrist-')?entry.mode:'hand-grip'],
      state:entry.states[0],held:true,...(medical?{medicalAction:{kind:'medicomp',phase:'apply',progress:.5}}:{})};
    const foreground=layout(entry,selection,camera,{x:.5,y:.44},{x:.5,y:.44},attack);
    assert.equal(foreground.framingStatus,'ready',`${entry.id} ${width}x${height} attack=${attack}`);
    if(entry.sourceBore){
      const {rear,muzzle}=entry.sourceBore,[ax,ay]=entry.sourceAim;
      assert.equal((muzzle[0]-rear[0])*(ay-muzzle[1])-(muzzle[1]-rear[1])*(ax-muzzle[0]),0,'authored aim is collinear');
      assert.ok((ax-muzzle[0])*(muzzle[0]-rear[0])+(ay-muzzle[1])*(muzzle[1]-rear[1])>0,'aim lies beyond the painted muzzle');
    }
  }
});
