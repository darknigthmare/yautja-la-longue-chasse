/** Build the optional SPEE demo from the same React mode.
 * Pass --stream for a folder with on-demand local images and GLBs, including on file://.
 * Standalone saves belong to the browser's local file origin.
 */
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import aerial from '../app/game/spee/data/aerial.json' with {type:'json'};
import countries from '../app/game/spee/data/countries.json' with {type:'json'};
import names from '../app/game/spee/data/gazetteer.json' with {type:'json'};
import water from '../app/game/spee/data/surfaceWater.json' with {type:'json'};
import fabric from '../app/game/spee/data/fabric.json' with {type:'json'};
import population from '../app/game/spee/data/settlement.json' with {type:'json'};
import polar from '../app/game/spee/data/antarctica.json' with {type:'json'};
import colours from '../app/game/spee/data/couleurs.json' with {type:'json'};
import massifs from '../app/game/spee/data/massifs.json' with {type:'json'};
import natural from '../app/game/spee/data/naturalNames.json' with {type:'json'};
import geoid from '../app/game/spee/data/geoid.json' with {type:'json'};
import habitats from '../app/game/spee/data/ecoregions.json' with {type:'json'};
import atlas2022 from '../app/game/spee/data/etopo2022.json' with {type:'json'};
import arena from '../app/game/spee/data/exoArena.json' with {type:'json'};
import {models} from './spee-offline-models.mjs';

const folder='public/game/spee/earth';
const args=process.argv.slice(2);
const stream=args.includes('--stream');
const target=args.find(arg=>arg!=='--stream')||'out/spee';
if(stream)await mkdir(join(target,'Medias'),{recursive:true});
const manifest=JSON.parse(await readFile(join(folder,'manifest.json'),'utf8'));
const marble=JSON.parse(await readFile(join(folder,'may/index.json'),'utf8'));
const solar=JSON.parse(await readFile('public/game/spee/solar/manifest.json','utf8'));
const media={jpg:'image/jpeg',png:'image/png',json:'application/json',pdf:'application/pdf'};
const files={},segments={};
for(const source of [...marble.files,...manifest.sources,{file:manifest.licenseFile,sha256:manifest.licenseSha256},...solar.sources,...names.lex,...Object.values(names.geo),...(stream?[...natural.lex,...Object.values(natural.geo),...massifs.files,...colours.files,...Object.values(polar.fine.pages),countries,aerial,...atlas2022.files,...Object.values(habitats.files),...geoid.files,...population.files.filter(Boolean),...Object.values(fabric.files),...Object.values(water.files)]:[]),...models.map(file=>({file}))]) {
  const {file}=source,model=models.includes(file);
  const data=await readFile(model?'public'+file:file.startsWith('relief/')?'public/game/spee/'+file:join(solar.sources.includes(source)?'public/game/spee/solar':folder,file));
  const sha256=createHash('sha256').update(data).digest('hex');
  if(!model&&sha256!==source.sha256)throw Error('Empreinte invalide · '+file);
  if(model&&(data.toString('ascii',0,4)!=='glTF'||data.readUInt32LE(4)!==2||data.readUInt32LE(8)!==data.length))throw Error('GLB invalide · '+file);
  const type=model?'model/gltf-binary':file.endsWith('.webp')?'image/webp':file.startsWith('relief/')?'application/octet-stream':media[file.split('.').pop()];
  if(stream&&(model||file.startsWith('relief/')||type.startsWith('image/')&&file!=='blue-marble-200405.jpg')){
    // A classic script can read its own element in a file:// folder. Only the
    // requested fragment is exposed, and it has no global variable to retain it.
    const paths=[];
    for(let i=0;i<data.length;i+=1_800_000){
      const path='Medias/'+file.replace('/game/models/','').replaceAll('/','-')+'-'+sha256.slice(0,12)+'-'+paths.length+'.js';
      await writeFile(join(target,path),'document.currentScript.speeImage="'+data.subarray(i,i+1_800_000).toString('base64')+'";\n');
      paths.push(path);
    }
    segments[file]={paths,type,size:data.length,sha256};
    if(file==='moon.jpg'){
      // In the terrestrial sky the Moon spans a few pixels. Resolve its
      // full surface only when visiting the Moon in the solar system.
      const {default:sharp}=await import('sharp');
      const disk=await sharp(data).resize({width:256}).jpeg({quality:86}).toBuffer();
      files['lunar-disc.jpg']='data:image/jpeg;base64,'+disk.toString('base64');
    }
  }else files[file]='data:'+type+';base64,'+data.toString('base64');
}
const armory=JSON.parse(await readFile('app/game/spee/data/armorySheets.json','utf8'));
for(const file of ['roster.webp',...armory.sheets.map(s=>s.file)]){
  files[file]='data:image/webp;base64,'+(await readFile('public/game/spee/hunters/'+file)).toString('base64');
}
// The thirty small portrait plates are shared by the council and the 3D cube.
for(const {id} of arena.rivals){
  const file='/game/the-pit/campaign-rivals/'+id+'/portrait.webp';
  files[file]='data:image/webp;base64,'+(await readFile('public'+file)).toString('base64');
}
// The original plates are large. Verify their identity before encoding
// one small independent gallery fragment per eligible vehicle or mount.
const plates=JSON.parse(await readFile('app/game/systems/mobility/source-art-20261202.json','utf8'));
const {default:gallery}=await import('sharp');
for(const art of plates.entries){
  if(!art.eligible||!art.src)continue;
  const png=await readFile('public'+art.src);
  if(png.length!==art.bytes||createHash('sha256').update(png).digest('hex')!==art.sha256)
    throw Error('Empreinte invalide · '+art.src);
  const data=await gallery(png).resize({width:768,withoutEnlargement:true}).webp({quality:86}).toBuffer();
  const sha256=createHash('sha256').update(data).digest('hex'),type='image/webp';
  if(stream){
    const path='Medias/forges-'+art.index+'-'+sha256.slice(0,12)+'.js';
    await writeFile(join(target,path),'document.currentScript.speeImage="'+data.toString('base64')+'";\n');
    segments[art.src]={paths:[path],type,size:data.length,sha256};
  }else files[art.src]='data:'+type+';base64,'+data.toString('base64');
}
const licence=files[manifest.licenseFile];
delete files[manifest.licenseFile];
const notices=await Promise.all(['react','react-dom','scheduler','three'].map(
  async pkg=>pkg+'\n'+await readFile(join('node_modules',pkg,'LICENSE'),'utf8')));
const relief=(await readFile('docs/spee-livraison/elevation.md','utf8')).split('## Provenance et droits')[1];
const planet=JSON.parse(await readFile('app/game/spee/data/planetRelief.json','utf8'));
const lakes=JSON.parse(await readFile('app/game/spee/data/planetLakes.json','utf8'));
const dem=JSON.parse(await readFile('app/game/spee/data/planetDEM.json','utf8'));
const altimetry=await Promise.all(['moon','mars','mercury','venus','ceres','enceladus'].map(async name=>
  JSON.parse(await readFile('app/game/spee/data/'+name+'DEM.json','utf8')).credit));
const credits=[...notices,polar.credit,'Gerrish, Ireland, Fretwell, Cooper, Skachkova · SCAR · 2026 · tracé adapté et reprojeté',polar.license,
  'https://doi.org/'+polar.coarse.doi,'https://doi.org/'+polar.fine.doi,geoid.credit,geoid.url,geoid.license,habitats.credit,habitats.reference,habitats.source,habitats.license,marble.credit,marble.reference,...altimetry,relief,names.credit,...names.sources.map(s=>s.url),...(stream?[natural.credit,...natural.sources.map(s=>s.url),massifs.credit,massifs.notice,massifs.credit90,massifs.notice90,massifs.terms,massifs.license,massifs.sourceUrl,massifs.secondaryUrl,colours.credit,colours.license,colours.reference,colours.url,colours.scenes,colours.conditions,...colours.files.filter(f=>f.observation).map(f=>f.observation.href),countries.credit,countries.url,aerial.credit,aerial.source,atlas2022.credit,atlas2022.url,population.credit,population.populationURL,population.settlementURL,fabric.credit,fabric.reference,...fabric.sources.map(s=>s.url),water.credit,water.reference,'https://global-surface-water.appspot.com/download']:[]),lakes.credit,dem.credit,planet.credit,planet.licenseText,'Blue Marble · classes de couleurs de surface dérivées pour SPEE','© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright · Extraits disponibles dans la pause.','Natural Earth · terres, lacs et cours d’eau au 1:10 M, 1:50 M et 1:110 M · NACIS · Domaine public',manifest.copyright,
  ...manifest.sources.map(source=>source.attribution),manifest.repository,solar.copyright,solar.terms,solar.repository,...solar.sources.map(source=>source.attribution)].join('\n\n');
const code=`
import {createRoot} from 'react-dom/client';
import SpeeMode from './app/game/spee/SpeeMode';
const root=createRoot(document.getElementById('game'));
const menu=document.getElementById('launch');
const replay=document.getElementById('replay');
function exit(){
  root.render(null);
  menu.hidden=false;
  replay.focus();
}
function launch(){
  menu.hidden=true;
  root.render(<SpeeMode onExit={exit}/>);
}
replay.addEventListener('click',launch);
launch();
`;
// Embedded so the same background geometry stream runs with no network.
const figures=await build({entryPoints:['app/game/spee/shapeWorker.ts'],bundle:true,write:false,minify:true,target:'es2022'});
const polarWorker=await build({entryPoints:['app/game/spee/antarcticWorker.ts'],bundle:true,write:false,minify:true,target:'es2022'});
const survey=await build({entryPoints:['app/game/spee/surveyWorker.ts'],bundle:true,write:false,minify:true,target:'es2022'});
const mesh=await build({entryPoints:['app/game/spee/meshWorker.ts'],bundle:true,write:false,minify:true,target:'es2022'});
const {outputFiles}=await build({
  stdin:{contents:code,loader:'tsx',resolveDir:process.cwd()},
  bundle:true,write:false,jsx:'automatic',outfile:'spee.js',minify:true,target:'es2022',
  define:{'process.env.NODE_ENV':'"production"',SPEE_FIGURE_WORKER:JSON.stringify(figures.outputFiles[0].text),SPEE_MESH_WORKER:JSON.stringify(mesh.outputFiles[0].text),SPEE_POLAR_WORKER:JSON.stringify(polarWorker.outputFiles[0].text),SPEE_SURVEY_WORKER:JSON.stringify(survey.outputFiles[0].text),SPEE_EMBEDDED:JSON.stringify(files),SPEE_SEGMENTS:stream?JSON.stringify(segments):'undefined'},
});
const css=outputFiles.find(f=>f.path.endsWith('.css')).text;
const js=outputFiles.find(f=>f.path.endsWith('.js')).text;
const html=`<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SPEE · Terre et système solaire</title>
<style>body{margin:0;color:#e5fff9;background:#020911;font:16px/1.5 system-ui}
#launch{margin:10vh auto;max-width:640px;padding:24px}
#launch a,#launch summary{color:#8ce9d9;cursor:pointer}
#launch button{background:#89efdc;padding:12px 20px;font:inherit;cursor:pointer;border:none}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}
${css}</style></head>
<body><div id="game"></div><main id="launch" hidden>
<h1>SPEE · Terre et système solaire</h1>
<p>Version autonome. La partie principale et ses copies restent dans ce navigateur. Utilise la pause pour exporter ton expédition vers le jeu.</p>
<button id="replay">Retour à la carte</button>
<details><summary>Crédits et licences</summary>
<a download="Apache-2.0.pdf" href="${licence}">Licence Apache 2.0</a>
<pre>${credits.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre></details>
</main><script>${js.replace(/<\/script/gi,'<\\/script')}</script></body></html>`;
await mkdir(target,{recursive:true});
await writeFile(join(target,'SPEE.html'),html);
