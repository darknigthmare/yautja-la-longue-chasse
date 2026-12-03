/** Rebuild the registered apprentice motion sheets from project art. Node 20+. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync,inflateSync} from 'node:zlib';
import {encodeRgba,decodePng} from './png.mjs';
import {registeredAtlas,registeredHandAnchors,headFromSource,TRAINING_BUILDS} from './registered-motion.mjs';
import {FACE_REGISTRATION} from './head-registration.mjs';

const root=fileURLToPath(new URL('../../../../',import.meta.url));
const art=join(root,'public/game/training/v214');
const read=path=>decodePng(readFileSync(path),inflateSync);
const gripsOnly=process.argv.includes('--grips-only');
const filters=process.argv.slice(2).filter(arg=>arg!=='--grips-only');
const grips={};
for(const family of filters)if(!TRAINING_BUILDS[family])throw Error('Unknown family '+family);
function register(stage){
  const text=readFileSync(join(root,'app/game/'+stage+'ArtManifest.ts'),'utf8');
  const start=text.indexOf('{',text.indexOf('"player":',text.indexOf('"actors":')));
  let end=start+1, depth=1;
  while(end<text.length&&depth){
    if(text[end]==='{')depth++;
    if(text[end]==='}')depth--;
    end++;
  }
  return JSON.parse(text.slice(start,end));
}
for(const stage of ['nursery','youth']){
  const actor=register(stage);
  for(const facing of ['left','right']){
    const native=read(join(root,'public',actor[facing].src));
    for(const family of Object.keys(TRAINING_BUILDS)){
      const draw=!gripsOnly&&(!filters.length||filters.includes(family));
      const nativeHead=['classic','elder','super','feral'].includes(family);
      const head=draw&&nativeHead&&headFromSource(read(join(root,'public/game/sprites/v62/heads',family+'-head.png')),facing,'v62');
      for(const build of TRAINING_BUILDS[family]){
        const key=family+'-'+build, folder=join(art,key);
        const stages=grips[key]??={};
        const angles=stages[stage]??={};
        angles[facing]=registeredHandAnchors(native,actor[facing],family,build);
        if(!draw)continue;
        const source=head||headFromSource(read(join(folder,'portrait-'+facing+'.png')),facing,'portrait');
        const assembled=registeredAtlas(native,actor[facing],source,FACE_REGISTRATION[stage][facing],family,build,stage);
        const bytes=encodeRgba(assembled,b=>deflateSync(b,{level:7}));
        const output=join(folder,stage+'-'+facing+'.png');
        mkdirSync(dirname(output),{recursive:true});writeFileSync(output,bytes);
        console.log(output);
      }
    }
  }
}
// Keep one generated row per outfit so individual recalibrations stay reviewable.
const rows=Object.entries(grips).map(([key,data])=>'  '+JSON.stringify(key)+': '+JSON.stringify(data));
writeFileSync(join(root,'app/game/data/trainingHandAnchorsV214.json'),'{\n'+rows.join(',\n')+'\n}\n');
