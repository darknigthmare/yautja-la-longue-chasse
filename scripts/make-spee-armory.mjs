/** Offscreen photographs of the same meshes, lights and camera as the rack.
 * Run from the repository root with SPEE_QA_CHROMIUM_PATH set if needed. */
import {mkdir, writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import sharp from 'sharp';

const {outputFiles}=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import {studio} from './app/game/spee/ExoArsenalPortraits';
    import {mains,wrists} from './app/game/spee/exoArsenal';
    import {casters,rangeds} from './app/game/spee/exoLaunchers';
    const rig=studio(2), keys=(arr,slot)=>arr.map(({id})=>slot+'/'+id);
    window.rack={
      main:keys(mains,'main'),wrist:keys(wrists,'wrist'),
      caster:keys(casters,'shot'),ranged:keys(rangeds,'shot')
    };
    window.render=name=>rig.draw(name);
    window.release=()=>rig.close();
  `},bundle:true,format:'iife',write:false,platform:'browser',
});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const sheets=[], width=420, height=154, columns=4, occupied=new Set();
const root='public/game/spee/hunters', out=[];
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:outputFiles[0].text});
  const all=await page.evaluate(()=>window.rack);
  for(const [slot,keys] of Object.entries(all)){
    const file='arsenal-'+slot+'.webp', tiles=[];
    for(const [i,key] of keys.entries()){
      if(occupied.has(key))throw Error(key);
      occupied.add(key);
      const url=await page.evaluate(id=>window.render(id),key);
      const tile=sharp(Buffer.from(url.slice(url.indexOf(',')+1),'base64'));
      const {channels}=await tile.stats();
      if(channels.length!==4||channels[3].max===0)throw Error('Modèle absent '+key);
      tiles.push({input:await tile.resize(width,height).png().toBuffer(),left:i%columns*width,top:Math.floor(i/columns)*height});
    }
    const rows=Math.ceil(keys.length/columns);
    const data=await sharp({create:{width:width*columns,height:height*rows,channels:4,
      background:{r:0,g:0,b:0,alpha:0}}}).composite(tiles).webp({quality:93,alphaQuality:100,effort:5}).toBuffer();
    sheets.push({file,keys});
    out.push([file,data]);
    console.log(file,keys.length,data.length);
  }
  await page.evaluate(()=>window.release());
}finally{await browser.close();}
await mkdir(root,{recursive:true});
for(const [file,data] of out)await writeFile(root+'/'+file,data);
await writeFile('app/game/spee/data/armorySheets.json',JSON.stringify({columns,width,height,sheets},null,2)+'\n');
