/** Seed the portable save datum with measured dry depressions before a sector is opened.
 * Run after spee-etopo-2022.py with Node 24. A coarse ocean depth near a bank
 * must never be treated as a terrestrial altitude just because it is negative.
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {decodeSector} from '../app/game/spee/earthRelief2022.ts';
import {marineMargin} from '../app/game/spee/planetShore.ts';
import atlas from '../app/game/spee/data/etopo2022.json' with {type:'json'};

const {width:w,height:h,columns,cellsPerDegree:scale,files}=atlas;
const posts=[],signal=new AbortController().signal;
for(const [id,file] of files.entries()){
  const source=await readFile('public/game/spee/'+file.file);
  if(createHash('sha256').update(source).digest('hex')!==file.sha256)throw Error(file.file);
  const raw=await decodeSector(new Blob([source]),signal),top=Math.floor(id/columns)*h,left=id%columns*w;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const height=raw[(j+1)*(w+2)+i+1];
    if(height>=0||height< -480)continue;
    const x=left+i,y=top+j;
    // Keep an inland buffer and reject posts straddling a continental shelf.
    if(marineMargin(90-(y+.5)/scale,(x+.5)/scale-180)<.2)continue;
    posts.push((y*w*columns+x)*512-height);
  }
  if(id%columns===columns-1)console.log(id+1,posts.length);
}
posts.sort((a,b)=>a-b);
const data=[];
function emit(n){while(n>=128){data.push(128+(n&127));n>>>=7;}data.push(n);}
let last=0;
for(const p of posts){
  const at=Math.floor(p/512);
  emit(at-last);emit(p%512);last=at;
}
await writeFile('app/game/spee/data/etopoBasins.json',JSON.stringify({
  source:atlas.source,posts:posts.length,sha256:atlas.sourceSha256,data:Buffer.from(data).toString('base64'),
})+'\n');
