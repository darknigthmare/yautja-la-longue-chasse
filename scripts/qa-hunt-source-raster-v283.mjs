/** Optional native raster proof; not a new game or CI dependency.
 * YAUTJA_CANVAS_MODULE_PATH may identify an existing @napi-rs/canvas module.
 * Usage: node scripts/qa-hunt-source-raster-v283.mjs [report.json] */
import assert from 'node:assert/strict';
import {build,stop} from 'esbuild';
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const root=fileURLToPath(new URL('../',import.meta.url)),require=createRequire(import.meta.url);
const {createCanvas,loadImage}=require(process.env.YAUTJA_CANVAS_MODULE_PATH??'@napi-rs/canvas');
const sourcePath=root+'app/game/systems/huntCorpseSourceFragmentsV283.ts';
const bundle=await build({entryPoints:[sourcePath],bundle:true,format:'cjs',platform:'node',write:false,metafile:true,logLevel:'silent'});
stop();const mod={exports:{}};
runInNewContext(bundle.outputFiles[0].text,{module:mod,exports:mod.exports,require,URL});const api=mod.exports;
const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const cases=[];
function inside(x,y,polygon){
  let answer=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [xi,yi]=polygon[i],[xj,yj]=polygon[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)answer=!answer;
  }
  return answer;
}
const sourceDefinitions=[
  ['colonial-marine','humanoid-badblood/colonial-marine',128,187,222,67,['head','limb']],
  ['weyland-synth','flora-other/weyland-synth',99,185,114,126,['head','hand']],
  ['xeno-drone','flora-other/xeno-drone',115.5,186,199,65,['head','bone']],
  ['bad-blood-duelist','humanoid-badblood/bad-blood-duelist',127.5,187,209,72,['head','hand']],
];
for(const [speciesId,sheet,x,y,width,height,partIds] of sourceDefinitions){
  const imageSrc=`/game/sprites/v7/enemies/${sheet}-sheet.png`,relative='public'+imageSrc;
  const bytes=existsSync(root+relative)?readFileSync(root+relative):execFileSync('git',['show','HEAD:'+relative],{cwd:root,maxBuffer:1024*1024});
  const image=await loadImage(bytes),input={speciesId,imageSrc,imageWidth:1536,imageHeight:192,corpse:{x,y},width,height};
  for(const partId of partIds){
    const part=api.resolveHuntCorpseSourcePartV283({...input,partId});assert.ok(part);assert.equal(part.mask.scale,1);
    assert.equal(sha256(bytes),part.mask.registration.sha256);
    const original=createCanvas(256,192),held=createCanvas(256,192),corpse=createCanvas(256,192);
    original.getContext('2d').drawImage(image,1280,0,256,192,0,0,256,192);
    assert.equal(api.drawHuntCorpseSourcePartV283(held.getContext('2d'),image,{...input,partId,anchor:part.joint}),true);
    const bodyContext=corpse.getContext('2d');bodyContext.save();
    assert.equal(api.clipHuntCorpseSourcePartsV283(bodyContext,input,[partId]),true);
    bodyContext.drawImage(image,1280,0,256,192,0,0,256,192);bodyContext.restore();
    const source=original.getContext('2d').getImageData(0,0,256,192).data;
    const grip=held.getContext('2d').getImageData(0,0,256,192).data;
    const remaining=bodyContext.getImageData(0,0,256,192).data;
    let checked=0;
    for(let py=2;py<190;py++)for(let px=2;px<254;px++){
      const offset=(py*256+px)*4;
      if(source[offset+3]<250||![-1,0,1].every(dy=>[-1,0,1].every(dx=>inside(px+.5+dx,py+.5+dy,part.registration.polygon))))continue;
      assert.deepEqual([...grip.subarray(offset,offset+4)],[...source.subarray(offset,offset+4)],`${speciesId}/${partId} source pixel ${px},${py}`);
      assert.equal(remaining[offset+3],0,`${speciesId}/${partId} remains visible in two places`);checked++;
    }
    assert.ok(checked>20);cases.push({speciesId,partId,exactInteriorPixels:checked,sourceSha256:sha256(bytes)});
  }
}
const result={schema:1,scope:'native source-piece raster, exact separation pose only',
  sourceSha256:sha256(readFileSync(sourcePath)),
  sourceHashes:Object.fromEntries(Object.keys(bundle.metafile.inputs).map(path=>[path,sha256(readFileSync(path))])),
  cases,passed:cases.length,
  limits:['Not a mounted browser hunt or full animation review.','Does not reconstruct source pixels hidden by other body parts.']};
if(process.argv[2]){mkdirSync(dirname(process.argv[2]),{recursive:true});writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');}
console.log(JSON.stringify(result,null,2));
