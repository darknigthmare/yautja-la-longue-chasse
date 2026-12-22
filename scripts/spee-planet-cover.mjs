/** Classify coarse surface colours for visual variation only. This is not a
 * measured biome or vegetation dataset. The source remains in the game. */
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import sharp from 'sharp';
import manifest from '../public/game/spee/earth/manifest.json' with {type:'json'};

const source=manifest.sources.find(s=>s.id==='blue-marble-200405');
const input=await readFile('public/game/spee/earth/'+source.file);
assert.equal(createHash('sha256').update(input).digest('hex'),source.sha256);
const width=1440,height=720;
const data=await sharp(input).resize(width,height,{kernel:'linear'}).removeAlpha().raw().toBuffer();
assert.equal(data.length,width*height*3);
const code=Buffer.alloc(width*height/4);
for(let i=0;i<width*height;i++) {
  const r=data[3*i],g=data[3*i+1],b=data[3*i+2];
  // Two bits per cell: neutral, darker vegetation, ochre, white.
  const category=r>160&&g>160&&b>165&&r-b<32?3:
    r>92&&r>g*1.14&&r>b*1.32?2:g>b*1.26&&g>r*.98&&r<60?1:0;
  code[i>>2]|=category<<((i&3)*2);
}
const result={source:source.id,sha256:source.sha256,revision:source.revision,attribution:source.attribution,
  license:source.license,description:'Derived visual colour classes, 0.25 degrees, NW origin',width,height,data:code.toString('base64')};
const dest='app/game/spee/data/planetCover.json';
const json=JSON.stringify(result)+'\n';
if(process.argv.includes('--check'))assert.equal(await readFile(dest,'utf8'),json);
else await writeFile(dest,json);
console.log(source.attribution,width,height,code.length);
