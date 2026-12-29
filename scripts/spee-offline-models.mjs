import {wildlifeModels, trafficSheets} from '../app/game/spee/earthModels.ts';
import humans from '../app/game/data/humanBodiesV1.json' with {type:'json'};
import decor from '../app/game/data/decorKitV1.json' with {type:'json'};
import arena from '../app/game/spee/data/exoArena.json' with {type:'json'};

export const models=[
  ...wildlifeModels,
  ...Object.values(trafficSheets).map(name=>decor.base+name+'.glb'),
  ...new Set([...humans.civil,humans.preysModel,...Object.values(humans.preys).map(p=>p.body),
    ...arena.hall.captives.map(p=>p.body).filter(Boolean)].map(name=>humans.base+name+'.glb')),
];

/** A local classic script can read its own element, including on file://.
 * No global variable retains the bytes after the consumer removes the tag. */
export async function writeMediaParts(file,data,type,sha256,put){
  const paths=[];
  for(let i=0;i<data.length;i+=1_800_000){
    const path='Medias/'+file.replace('/game/models/','').replaceAll('/','-')+'-'+sha256.slice(0,12)+'-'+paths.length+'.js';
    await put(path,'document.currentScript.speeImage="'+data.subarray(i,i+1_800_000).toString('base64')+'";\n');
    paths.push(path);
  }
  return {paths,type,size:data.length,sha256};
}
