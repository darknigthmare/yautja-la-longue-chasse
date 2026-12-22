/** Build a geographic index and JPEG strips from NASA Earth Observatory.
 * Both input products use geographic pixel centres and north-to-south rows.
 * Usage: node scripts/prepare-spee-blue-marble.mjs [local-source-directory]
 */
import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

const base='https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/may/world.topo.bathy.200405.3x';
const credit='NASA Earth Observatory · Blue Marble Next Generation · MODIS · mai 2004 · Reto Stöckli, NASA GSFC';
const reference='https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const folder='public/game/spee/earth/may';
await mkdir(folder,{recursive:true});
const files=[];
const products=[
  {width:5400,height:2700,sha256:'04310dba908ab5e24bf73fbd3ef0be01bb1b820c76ae05ad7489b81a714c69a1'},
  {width:21600,height:10800,sha256:'7ea43b196400df9fd4b222dac6e144670a8329b865a3ddcec79987cb013cb353'}
];
for(const product of products){
  const {width,height,sha256}=product,dimensions=width+'x'+height;
  const url=base+dimensions+'.jpg';
  const input=process.argv[2]?await readFile(join(process.argv[2],'bm-'+dimensions+'.jpg')):
    Buffer.from(await (await fetch(url)).arrayBuffer());
  if(digest(input)!==sha256)throw Error('Empreinte NASA inattendue · '+dimensions);
  const meta=await sharp(input).metadata();
  if(meta.width!==width||meta.height!==height||meta.format!=='jpeg')throw Error('Dimensions NASA inattendues');
  const save=async(name,data,bbox)=>{
    await writeFile(join(folder,name),data);
    files.push({file:'may/'+name,sha256:digest(data),bbox});
  };
  if(width===5400){await save('earth.jpg',input,[-180,-90,180,90]);continue;}
  // The full global image exceeds the maximum WebGL texture size. Decode it
  // once at build time. Each strip contains 4 × 2 adjacent 900-pixel crops.
  const source=await sharp(input).removeAlpha().raw().toBuffer();
  const row=width*3,buffer=Buffer.alloc(3600*1800*3);
  for(let y=0;y<6;y++)for(let x=0;x<6;x++){
    for(let i=0;i<1800;i++){
      const n=(1800*y+i)*row+x*3600*3;
      source.copy(buffer,i*10800,n,n+10800);
    }
    const jpeg=await sharp(buffer,{raw:{width:3600,height:1800,channels:3}})
      .jpeg({quality:81,optimiseCoding:true}).toBuffer();
    await save(x+'-'+y+'.jpg',jpeg,[60*x-180,60-30*y,60*x-120,90-30*y]);
  }
}
await writeFile(join(folder,'index.json'),JSON.stringify({
  credit,reference,crs:'OGC:CRS84',products:products.map(p=>({...p,url:base+p.width+'x'+p.height+'.jpg'})),files
},null,2)+'\n');
console.log(files.length+' JPEG · NASA BMNG');
