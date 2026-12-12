import fs from 'node:fs';
import sharp from 'sharp';
const dir='production/fps-grips-20261210',records=[];
for(const family of ['classic','avp','feral']){
 const files=family==='classic'?['a','b','c','d'].map(l=>`${dir}/classic-${l}-hand-measurements.json`):[`${dir}/${family}-grip-measurements.json`];
 for(const file of files){if(!fs.existsSync(file))continue;const root=JSON.parse(fs.readFileSync(file));
  for(const source of root.sources??[{...root,src:root.source?.replace(/^public/,'')}]){
   const src=source.src??source.source?.replace(/^public/,''),letter=/-([abcd])\.png$/.exec(src)[1];
   const {data,info}=await sharp('public'+src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   for(const c of source.cells){const y=c.exit[0][1],xs=[];for(let x=c.crop[0];x<c.crop[0]+c.crop[2];x++)if(data[(y*info.width+x)*4+3]>=16)xs.push(x);
    if(xs.length<50)throw Error('No complete perceptible cut '+src+':'+c.row+':'+c.side);
    const exit=[[xs[0],y],[xs.at(-1),y]];
    records.push({sourceCellId:`${family}-${letter}-r${c.row}-${c.side}`,src,sourceSha256:source.sha256,rawExit:c.exit,exit,
     threshold:16,note:'Full perceptible source-alpha section on the independently selected cut row. Excludes isolated alpha1 background flecks and includes the visible feather beyond alpha200 core; source PNG/palm/wrist unchanged.'});
   }
  }
 }
}
fs.writeFileSync(`${dir}/hand-exit-refinement.json`,JSON.stringify({schema:1,scope:'Technical source geometry only, not new art or canonical approval',cells:records},null,2)+'\n');
console.log({refinedCells:records.length,changed:records.filter(r=>JSON.stringify(r.exit)!==JSON.stringify(r.rawExit)).length});
