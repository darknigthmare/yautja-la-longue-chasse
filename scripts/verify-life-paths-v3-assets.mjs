import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
const root=process.cwd(), manifest=JSON.parse(await readFile(path.join(root,'public/game/childhood/v3/manifest.json'),'utf8'));
assert.equal(manifest.version,3); assert.equal(manifest.assets.length,6);
const expected=['canopy','arid','basalt','crags','cavern','marsh'];
assert.deepEqual(manifest.assets.map(a=>a.id),expected);
const seen=new Set(), files=[];
for(const a of manifest.assets){
 assert.equal(a.path,`public/game/childhood/v3/clan-${a.id}-grounds.webp`);
 const bytes=await readFile(path.join(root,a.path)), hash=createHash('sha256').update(bytes).digest('hex');
 const metadata=await sharp(bytes).metadata();
 assert.equal(hash,a.sha256);assert.equal(seen.has(hash),false,'each clan has distinct art');seen.add(hash);
 assert.equal(metadata.width,a.width);assert.equal(metadata.height,a.height);
 assert.ok(metadata.width>=1280 && Math.abs(metadata.width/metadata.height-16/9)<.01);
 assert.equal(metadata.format,'webp');assert.equal(bytes.length,a.bytes);
 await sharp(bytes).raw().toBuffer(); // Decode the entire asset, not just its header.
 files.push({path:a.path,sha256:hash,width:metadata.width,height:metadata.height,bytes:bytes.length});
}
const report={status:'passed',decoded:files.length,files,scope:'Runtime data/decoding only. Visual and canonical fidelity require separate review.'};
if(process.env.LIFE_PATHS_V3_ASSET_REPORT){await mkdir(path.dirname(process.env.LIFE_PATHS_V3_ASSET_REPORT),{recursive:true});await writeFile(process.env.LIFE_PATHS_V3_ASSET_REPORT,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report,null,2));
