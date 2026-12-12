import fs from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const src='/game/assets/fps/grips-v2/classic-emissary-support.png';
const bytes=fs.readFileSync('public'+src);
const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const alpha=([x,y])=>data[(y*info.width+x)*4+3];
const visible=(axis,fixed)=>{
 const values=[];const n=axis==='x'?info.width:info.height;
 for(let p=0;p<n;p++)if(alpha(axis==='x'?[p,fixed]:[fixed,p])>=16)values.push(p);
 return values.length?[values[0],values.at(-1)]:null;
};
const cell={
 sourceCellId:'classic-emissary-support-left',family:'classic',side:'left',
 profileIds:['weapon:rifle:emissary-neca-rifle:pistol-rear-and-vertical-forward-grip'],
 roles:['vertical-foregrip'],pose:'grip',crop:[0,0,1024,1536],
 grip:[340,287],wrist:[220,482],
 // This original arm exits through two adjacent source edges. These are the
 // actual extremes; their connecting chord is not claimed to be painted skin.
 exit:[[773,1535],[1023,1458]],
 cutCorners:[[1023,1535]],
 gripChannel:{axis:[[290,277],[390,297]],widthPx:90,uncertaintyPx:12},
 foreground:[
  [[186,135],[218,100],[257,104],[292,114],[326,115],[376,132],[424,156],[473,190],[502,236],[506,275],[502,297],[489,308],[481,290],[470,268],[453,251],[432,264],[429,284],[416,292],[407,271],[392,248],[365,235],[356,250],[344,260],[332,247],[321,222],[301,212],[279,212],[259,209],[236,198],[211,193],[192,181]],
  [[230,333],[276,343],[305,353],[330,342],[357,336],[385,340],[414,342],[428,331],[427,356],[410,380],[379,404],[345,424],[298,438],[257,436],[226,416],[203,389],[200,363]],
 ],
 note:'Replacement original generated left dorsal C-wrap study, independently viewed and measured after the previous bottom-left arm failed composed cut review. The extended forearm runs toward bottom-right at about 60 degrees; the actual open finger corridor is much closer to horizontal (about 11 degrees), and these two axes must not be confused. Only the inspected Emissary1 profile requests this source. The gap is transparent, not painted equipment. Channel width is an image-plane working estimate, not a certified anatomical or franchise dimension. Foreground redraw uses the same curled fingers/thumb pixels. Source-edge cut includes both bottom and right edges. Previous rejected source and measurements remain archived unchanged.',
};
if(info.width!==1024||info.height!==1536)throw Error('Unexpected native support dimensions');
if(alpha(cell.wrist)<200)throw Error('Detached wrist measurement');
if(cell.cutCorners.some(p=>alpha(p)<200))throw Error('The cut corner must be real visible anatomy');
if(visible('x',1535)?.[0]!==cell.exit[0][0]||visible('y',1023)?.[0]!==cell.exit[1][1])throw Error('Source-edge cut changed');
let transparent=0,opaque=0;for(let i=3;i<data.length;i+=4){if(data[i]===0)transparent++;if(data[i]>=200)opaque++;}
const proof={schema:1,status:'generated-unvalidated; source-pixels-measured; not-certified-1to1',
 sources:[{src,width:info.width,height:info.height,sha256:createHash('sha256').update(bytes).digest('hex'),
  alphaAudit:{transparent,opaque,threshold:16,wristAlpha:alpha(cell.wrist),gripAlpha:alpha(cell.grip),cutCornerAlpha:cell.cutCorners.map(alpha),rightEdge:visible('y',1023),bottomEdge:visible('x',1535),
   openColumnWitnesses:[300,325,350,375].map(x=>{const runs=[];let start=null;for(let y=220;y<360;y++){if(alpha([x,y])<16&&start===null)start=y;if((alpha([x,y])>=16||y===359)&&start!==null){runs.push([start,y-1]);start=null;}}return{x,transparentRuns:runs};})},cells:[cell]}]};
fs.writeFileSync('production/fps-grips-20261210/classic-emissary-support-measurements.json',JSON.stringify(proof,null,2)+'\n');
console.log({src,sourceCellId:cell.sourceCellId,sha256:proof.sources[0].sha256,wristAlpha:alpha(cell.wrist),rightEdge:visible('y',1023),bottomEdge:visible('x',1535)});
