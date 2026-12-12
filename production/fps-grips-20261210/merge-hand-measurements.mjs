import fs from 'node:fs';
const mappings={
 a:[['cylinder-cradle','launcher-grip','curved-wrap','organic-wrap'],['pistol-trigger','rifle-trigger'],['rifle-support'],['shaft-forward','wrist-braced-fist','transverse-bar']],
 b:[['shaft-rear','axial-stock'],['blade-hilt','vertical-foregrip'],['disc-rim','shuriken-hub'],['bow-grip']],
 c:[['bow-string'],['whip-handle'],['hook-handle'],['palm-device']],
 d:[['syringe-pinch'],['canister-grip'],['wrist-control'],['mounted-relaxed','free-open']],
};
const poses={a:['grip','grip','open','fist'],b:['grip','grip','pinch','grip'],c:['pinch','grip','grip','open'],d:['pinch','grip','open','open']};
const proof='production/fps-grips-20261210';
const cells=[];
const refinedFile=`${proof}/hand-exit-refinement.json`;
const refined=fs.existsSync(refinedFile)?new Map(JSON.parse(fs.readFileSync(refinedFile)).cells.map(c=>[c.sourceCellId,c.exit])):new Map();
for(const family of ['classic','avp','feral']){
 const files=family==='classic'?['a','b','c','d'].map(letter=>`${proof}/classic-${letter}-hand-measurements.json`):[`${proof}/${family}-grip-measurements.json`];
 for(const file of files){
  if(!fs.existsSync(file))continue;
  const root=JSON.parse(fs.readFileSync(file,'utf8'));
  const sources=root.sources??[{...root,src:root.source?.replace(/^public/,'')}];
  for(const source of sources){
   const src=source.src??source.source?.replace(/^public/,''),match=new RegExp(`/${family}-([abcd])\\.png$`).exec(src??'');
   if(!match)throw Error('Unknown closed atlas source '+src);
   const letter=match[1];
   for(const c of source.cells){
    if(c.rejected===true)continue;
    cells.push({sourceCellId:`${family}-${letter}-r${c.row}-${c.side}`,family,side:c.side,src,sourceSha256:source.sha256,
     width:source.width,height:source.height,roles:mappings[letter][c.row],
     pose:letter==='d'&&c.row===2&&c.side==='right'?'pinch':poses[letter][c.row],
     crop:c.crop,grip:c.grip,wrist:c.wrist,exit:refined.get(`${family}-${letter}-r${c.row}-${c.side}`)??c.exit,foreground:c.foreground??[],
     ...(c.interactionTip?{interactionTip:c.interactionTip}:{}),...(c.gripChannel?{gripChannel:c.gripChannel}:{}),note:c.note??'',measurementFile:file});
   }
  }
 }
}
// Isolated long support arms are deliberately restricted to exact inspected
// profiles; they add source cells and never replace the 96 atlas cells.
for(const name of ['emissary','broken-tusk']){
 const file=`${proof}/classic-${name}-support-measurements.json`;
 if(!fs.existsSync(file))continue;
 const root=JSON.parse(fs.readFileSync(file,'utf8'));
 for(const source of root.sources){
  const expected=`/game/assets/fps/grips-v2/classic-${name}-support.png`;
  if(source.src!==expected)throw Error('Unknown isolated hand source '+source.src);
  for(const c of source.cells){
   if(c.rejected===true)continue;
   if(c.family!=='classic'||c.side!=='left'||c.roles?.join()!=='vertical-foregrip'||!c.profileIds?.length)throw Error('Unbound isolated support hand '+c.sourceCellId);
   cells.push({...c,src:source.src,sourceSha256:source.sha256,width:source.width,height:source.height,measurementFile:file});
  }
 }
}
const ids=new Set();for(const cell of cells){if(ids.has(cell.sourceCellId))throw Error('Duplicated source cell '+cell.sourceCellId);ids.add(cell.sourceCellId);}
fs.writeFileSync('app/game/data/fpsGripHandArtV1.json',JSON.stringify({schema:1,status:'generated-unvalidated; source-pixels-measured; not-certified-1to1',
 roleAliases:'Compatible roles deliberately share one sourceCellId. Count cells once, not once per alias. Precision C-wrap is not relabelled as an index-on-trigger pose.',cells},null,2)+'\n');
console.log({sourceCells:cells.length,roleEntries:cells.reduce((n,c)=>n+c.roles.length,0),families:[...new Set(cells.map(c=>c.family))]});
