#!/usr/bin/env node
/** Portable native asset pack. Only the overview thumbnails are resized. */
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import sharp from 'sharp';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const destination=process.argv[2];
if(!destination||!path.isAbsolute(destination))throw Error('Provide an absolute destination for a new export');
const out=path.resolve(destination),production=path.join(root,'production/modular-weapons-20261207');
const readJson=async p=>JSON.parse(await readFile(p,'utf8'));
const spec=await readJson(path.join(production,'spec.json'));
const catalog=await readJson(path.join(production,'compiled-arsenal.json'));
const kits=await readJson(path.join(root,'app/game/data/modularWeaponKits.json'));
const gameplay=await readJson(path.join(production,'gameplay/profiles.json'));
const ids=new Set(spec.weapons.map(w=>w.id));
if(kits.kits.length!==ids.size||gameplay.models.filter(w=>ids.has(w.id)).length!==ids.size)throw Error('Export source is stale');
await mkdir(out,{recursive:true});
await mkdir(path.join(out,'masters'),{recursive:true});
for(const a of catalog.assets)await copyFile(path.join(root,'public'+a.src),path.join(out,'masters',a.id+'.png'));
for(const kit of kits.kits){
  await mkdir(path.join(out,'parts',kit.id),{recursive:true});
  for(const p of kit.parts)await copyFile(path.join(root,'public'+p.src),path.join(out,'parts',kit.id,p.id+'.png'));
}
await writeFile(path.join(out,'native-geometry.json'),JSON.stringify({
  ...kits,description:'SourceRect and pivot are in the same native master pixel coordinates; no part has an independent scale.',
  kits:kits.kits.map(kit=>({...kit,projectMasterSrc:kit.masterSrc,masterSrc:'masters/'+path.basename(kit.masterSrc),
    parts:kit.parts.map(part=>({...part,projectSrc:part.src,src:'parts/'+kit.id+'/'+part.id+'.png'}))})),
  nativeAssetDirectory:'masters',nativePartDirectory:'parts',
  masters:catalog.assets.map(asset=>({...asset,projectSrc:asset.src,src:'masters/'+asset.id+'.png'})),
},null,2)+'\n');
await writeFile(path.join(out,'gameplay.json'),JSON.stringify({...gameplay,models:gameplay.models.filter(m=>ids.has(m.id))},null,2)+'\n');
await copyFile(path.join(production,'verification.json'),path.join(out,'pixel-verification.json'));
await copyFile(path.join(production,'gameplay/model-register.md'),path.join(out,'GAMEPLAY.md'));
await copyFile(path.join(production,'gameplay/README.md'),path.join(out,'GAMEPLAY-MECANIQUES.md'));
const reportFiles=[
  ['continuation.md','REPRISE.md'],
  ['next-wave.md','NOUVELLE_VAGUE.md'],
  ['next-wave-gameplay.md','GAMEPLAY-NOUVELLE-VAGUE.md'],
  ['animation-audit-20261207.md','ANIMATIONS.md'],
  ['qa/animation-20261207/capabilities.json','animation-capabilities.json'],
  ['qa/continuation/art-review.md','REVUE_VISUELLE_PRECEDENTE.md'],
  ['qa/continuation/verification.json','VERIFICATION_PRECEDENTE.json'],
  ['qa/next-wave/art-review.md','REVUE_VISUELLE.md'],
  ['qa/next-wave/verification.json','VERIFICATION.json'],
  ['qa/next-wave/retention.json','RETENTION.json'],
  ['qa/next-wave/renderer-memory-review.md','MEMOIRE.md'],
  ['research/continuation-coverage.md','COUVERTURE.md'],
  ['research/continuation-coverage.json','coverage.json'],
  ['continuation-generated.json','generation-provenance.json'],
  ['continuation-generated-shuriken-v2.json','shuriken-revision.json'],
  ['next-wave-generations.json','generation-provenance-next-wave.json'],
  ['research/next-wave-reference-manifest.json','references-next-wave.json'],
  ['research/remaining-model-readiness-20261207.md','REFERENCES-A-POURSUIVRE.md'],
  ['research/remaining-model-readiness-20261207.json','references-readiness.json'],
];
const localReportLinks=new Map([...reportFiles,
  ['gameplay/model-register.md','GAMEPLAY.md'],['gameplay/README.md','GAMEPLAY-MECANIQUES.md']]
  .map(([source,target])=>['production/modular-weapons-20261207/'+source,target]));
const reportText=async source=>(await readFile(path.join(production,source),'utf8')).replace(/\]\(([^)]+)\)/g,(whole,href)=>{
  if(/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(href))return whole;
  const [file,fragment]=href.split('#');
  const resolved=path.posix.normalize(path.posix.join('production/modular-weapons-20261207',path.posix.dirname(source),file));
  const local=localReportLinks.get(resolved);
  if(local)return ']('+local+(fragment?'#'+fragment:'')+')';
  if(!existsSync(path.join(root,resolved)))throw Error('Missing report link: '+source+' -> '+href);
  return '](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feat/yautja-arsenal-continuation-20261207/'+resolved+(fragment?'#'+fragment:'')+')';
});
for(const [source,target] of reportFiles){
  if(source.endsWith('.md'))await writeFile(path.join(out,target),await reportText(source));
  else await copyFile(path.join(production,source),path.join(out,target));
}
await writeFile(path.join(out,'GAMEPLAY-MECANIQUES.md'),await reportText('gameplay/README.md'));
const references=catalog.entries.map(w=>`## ${w.label}\n\n${w.note}\n\n${w.sourceUrls.map(u=>'- '+u).join('\n')}`).join('\n\n');
await writeFile(path.join(out,'REFERENCES.md'),'# Références et limites artistiques\n\nAucun de ces maîtres générés ne porte une certification canonique 1:1.\n\n'+references+'\n');
await writeFile(path.join(out,'LIRE_MOI.md'),`# Yautja — arsenal modulaire\n\n${kits.kits.length} modèles, ${catalog.assets.length} vues complètes et ${kits.kits.reduce((n,k)=>n+k.parts.length,0)} pièces PNG séparées.\n\nOuvrir **index.html** pour examiner les assemblages, écarter les pièces, afficher les pivots et tester le déploiement. Ce fichier fonctionne avec les dossiers voisins ; conserver leur organisation.\n\n## Importer dans un logiciel d’animation\n\n- Chaque PNG de pièce conserve les pixels de son maître : une unité source = un pixel, sans redimensionnement individuel.\n- Le rectangle source donne la position du coin supérieur gauche de chaque découpe dans le maître.\n- Le pivot est exprimé dans les coordonnées du maître ; le pivot local d’une découpe vaut pivot − sourceRect.xy.\n- Les relations parentId et joint définissent les mouvements proposés. L’assemblage au déploiement 1 reconstitue exactement l’image source.\n- Appliquer le même facteur de taille à toutes les pièces d’un modèle.\n\nLes valeurs du jeu, les amplitudes d’animation et les placements sur le personnage sont des choix de La Longue Chasse. Les faces cachées absentes des références restent absentes. Le contrôle pixel par pixel ne certifie pas la fidélité aux œuvres.\n\n**planche-apercu.png** est une planche de vignettes réduites, chacune ajustée à sa case. Pour l’échelle de travail, utiliser exclusivement les PNG natifs et les coordonnées JSON.\n\nLes références et les réserves sont dans REFERENCES.md ; les actions et valeurs réellement implémentées sont dans GAMEPLAY.md et gameplay.json.\n`);
const titles=Object.fromEntries(catalog.entries.map(e=>[e.id,e.label]));
const source=`import React,{useState} from 'react';import{createRoot}from'react-dom/client';
import Inspector from './app/game/ModularWeaponInspector';import{MODULAR_WEAPON_KITS}from'./app/game/modularWeapons';
const titles=${JSON.stringify(titles)};function Pack(){const[id,setId]=useState(MODULAR_WEAPON_KITS[0].id);return <main>
<header><p>YAUTJA · LA LONGUE CHASSE</p><h1>Arsenal modulaire</h1><p>${kits.kits.length} modèles · ${kits.kits.reduce((n,k)=>n+k.parts.length,0)} pièces natives</p></header>
<label>Équipement <select value={id} onChange={e=>setId(e.target.value)}>{MODULAR_WEAPON_KITS.map(k=><option key={k.id} value={k.id}>{titles[k.id]}</option>)}</select></label>
<Inspector key={id} visualId={id}/><footer>Coordonnées communes aux pièces ; fidélité aux œuvres à valider avec les références. <a href="LIRE_MOI.md">Guide d’importation</a> · <a href="GAMEPLAY.md">Gameplay</a> · <a href="REFERENCES.md">Références</a></footer></main>}createRoot(document.getElementById('root')).render(<Pack/>);`;
const bundle=await build({stdin:{contents:source,loader:'tsx',resolveDir:root},bundle:true,write:false,platform:'browser',format:'iife',jsx:'automatic',target:'es2022',minify:true,outfile:'pack.js',logLevel:'silent'});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text.replaceAll('/assets/produced-arsenal/','masters/').replaceAll('/assets/modular-weapons/','parts/').replaceAll('</script','<\\/script');
const css=bundle.outputFiles.find(f=>f.path.endsWith('.css'))?.text??'';
await writeFile(path.join(out,'index.html'),`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yautja — arsenal modulaire</title><style>${css}body{margin:0;background:#0d1712;color:#edf1e9;font:16px system-ui,sans-serif}main{max-width:980px;margin:auto;padding:28px}header{border-bottom:1px solid #536447;padding-bottom:15px;margin-bottom:20px}header>p:first-child{color:#d8bf7b;letter-spacing:.18em;font-size:12px}h1{font-size:36px}label,select{font:inherit}select,button{padding:9px;border:1px solid #708467;background:#213528;color:#edf1e9;border-radius:4px;max-width:100%}a{color:#d8df9b}footer{margin-top:24px;color:#b9c9b2;font-size:14px}svg{max-height:640px}</style><div id="root"></div><script>${js}</script></html>`);
const cols=4,cw=480,ch=330,header=150,rows=Math.ceil(kits.kits.length/cols),width=cols*cw,height=header+rows*ch+70;
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let labels=`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><style>text{font-family:DejaVu Sans,sans-serif;fill:#edf3e6}.muted{fill:#b8c5b0}.gold{fill:#d7bc70}</style><text x="38" y="42" class="gold" font-size="18" letter-spacing="3">YAUTJA · LA LONGUE CHASSE</text><text x="38" y="92" font-size="38" font-weight="bold">Arsenal modulaire — ${kits.kits.length} modèles</text><text x="38" y="124" class="muted" font-size="17">Vues d’ensemble réduites · PNG et pièces natifs dans le paquet · fidélité aux références à valider</text>`;
const overlays=[];
for(let i=0;i<kits.kits.length;i++){
  const kit=kits.kits[i],asset=catalog.assets.find(a=>a.id===kit.visualId),x=(i%cols)*cw,y=header+Math.floor(i/cols)*ch;
  const name=titles[kit.id],a=name.length>46?name.slice(0,43)+'…':name;
  labels+=`<rect x="${x+16}" y="${y+8}" width="448" height="306" rx="12" fill="#17261c" stroke="#344b36"/><text x="${x+32}" y="${y+278}" font-size="16" font-weight="bold">${escape(a)}</text><text x="${x+32}" y="${y+301}" class="muted" font-size="14">${kit.parts.length} pièces · ${kit.width} × ${kit.height} px natifs</text>`;
  const thumb=await sharp(path.join(out,'masters',kit.id+'.png')).extract({left:asset.bounds.x,top:asset.bounds.y,width:asset.bounds.width,height:asset.bounds.height}).resize({width:410,height:225,fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true});
  overlays.push({input:thumb.data,left:x+Math.round((cw-thumb.info.width)/2),top:y+28+Math.round((225-thumb.info.height)/2)});
}
labels+=`<text x="38" y="${height-28}" class="muted" font-size="16">Chaque découpe conserve l’échelle de son maître. Les tailles des vignettes ne sont pas comparables entre armes.</text></svg>`;
await sharp({create:{width,height,channels:4,background:'#0c1510'}}).composite([{input:Buffer.from(labels)},...overlays]).png().toFile(path.join(out,'planche-apercu.png'));
console.log(JSON.stringify({directory:out,models:kits.kits.length,views:catalog.assets.length,parts:kits.kits.reduce((n,k)=>n+k.parts.length,0)}));
