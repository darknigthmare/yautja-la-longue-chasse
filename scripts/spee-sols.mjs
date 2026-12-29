// Rebuild the metre-scale Earth materials. Cache files are optional and
// always verified. Only the derived plates and their catalogue ship.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
import sources from './spee-sols-sources.json' with {type:'json'};

const cache=process.argv[2];
if(!cache)throw Error('node scripts/spee-sols.mjs /tmp/sols');
await mkdir(cache,{recursive:true});
const width=640,edge=32,inner=width-edge*2;
const digest=b=>createHash('sha256').update(b).digest('hex');
const base='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/';
const files=[];
const suffixes=['Diffuse','nor_gl','arm'];
async function map(key,source,i){
  const path=join(cache,key+'_'+suffixes[i]+'.jpg');
  let bytes;
  try{bytes=await readFile(path);}catch(e){
    if(e.code!=='ENOENT')throw e;
    bytes=execFileSync('curl',['--max-time','60','-fsS','--retry','2','--max-filesize','3900000',
      '-A','SPEE-earth-textures/1.0',base+key+'/'+source.path],{maxBuffer:3900000});
    if(digest(bytes)===source.sha256)await writeFile(path,bytes);
  }
  if(digest(bytes)!==source.sha256)throw Error('Source invalide · '+path);
  const texture=sharp(bytes),shape=await texture.metadata();
  if(shape.width!==1024||shape.height!==1024||shape.channels!==3)throw Error('Format invalide · '+path);
  return texture.resize(inner,inner).raw().toBuffer();
}
for(const {id,name,millimetres,authors,sources:layers} of sources){
  if(id!==files.length+1||!Number.isInteger(millimetres)||millimetres<500||millimetres>5000)throw Error(name);
  const [rgb,normal,arm]=await Promise.all(layers.map((s,i)=>map(name,s,i)));
  // Matching wrap borders on both halves allow textureGrad to filter
  // across a seam, including on an oblique view of the ground.
  const half=width*width*3,raw=Buffer.alloc(half*2);
  let brightness=0,square=0;
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const src=3*((x-edge+inner)%inner+inner*((y-edge+inner)%inner)),o=(x+y*width)*3;
    const occlusion=.55+.45*arm[src]/255;
    for(let k=0;k<3;k++)raw[o+k]=Math.round(rgb[src+k]*occlusion);
    // Y increases south in our terrain UVs. OpenGL tangent +Y points north.
    raw[o+half]=normal[src];
    raw[o+half+1]=255-normal[src+1];
    raw[o+half+2]=arm[src+1];
    if(x>=edge&&x<width-edge&&y>=edge&&y<width-edge){
      const l=.299*raw[o]+.587*raw[o+1]+.114*raw[o+2];
      brightness+=l;square+=l*l;
    }
  }
  const mean=brightness/(inner*inner);
  const rms=Math.sqrt(Math.max(0,square/(inner*inner)-mean*mean));
  if(!(mean>15&&rms>2))throw Error('Carte vide · '+name);
  const packed=await sharp(raw,{raw:{width,height:width*2,channels:3}})
    .webp({quality:93,smartSubsample:true,effort:5}).toBuffer();
  const file='relief/sol-'+name+'.webp';
  const page={id,name,authors,millimetres,file,size:packed.length,sha256:digest(packed),
    mean:Math.round(mean),deviation:Math.round(rms)};
  await writeFile(join('public/game/spee',file),packed);
  files.push(page);
  console.log(id,name,packed.length,page.mean,page.deviation);
}
const catalogue={credit:'Poly Haven',license:'CC0 1.0',url:'https://polyhaven.com/license',
  width,edge,files};
await writeFile('app/game/spee/data/sols.json',JSON.stringify(catalogue,null,2)+'\n');
console.log(files.length,files.reduce((s,t)=>s+t.size,0));
