/** Bake rest-pose dimensions of actual morphs, without generating 234 meshes
 * during gameplay. Rerun after changing beasts or their equipment. */
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const game=new URL('../app/game/spee/',import.meta.url),file=new URL('data/beastDimensions.json',game);
const {outputFiles}=await build({stdin:{resolveDir:fileURLToPath(game),contents:`
  export {lineages,campaignBeasts} from './exoLineages';
  export {lineageBody} from './exoBodies';
`},write:false,bundle:true,platform:'node',format:'esm'});
const {lineages,campaignBeasts,lineageBody}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const dimensions={};
for(const beast of [...lineages().beast,...campaignBeasts]){
  const mesh=lineageBody(beast,1);
  mesh.computeBoundingBox();
  const {min,max}=mesh.boundingBox;
  // Rounding away from zero keeps each vertex inside its millimetre envelope.
  dimensions[beast.id]=[...min.toArray().map(n=>Math.floor(n*1000)),...max.toArray().map(n=>Math.ceil(n*1000))];
  assert.ok(dimensions[beast.id].every(Number.isFinite),beast.id);
  mesh.dispose();
}
const json='{\n'+Object.entries(dimensions).map(([id,size])=>'  '+JSON.stringify(id)+': '+JSON.stringify(size)).join(',\n')+'\n}\n';
if(process.argv.includes('--check'))assert.equal(await readFile(file,'utf8'),json);
else await writeFile(file,json);
console.log('Dimensions métriques',Object.keys(dimensions).length);
