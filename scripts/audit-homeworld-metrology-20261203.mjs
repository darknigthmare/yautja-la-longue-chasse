import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

// Read-only model comparison. Historical individual source modules are explicit
// unit fixtures; this does not certify an old application or alter live files.
const root=process.cwd(),require=createRequire(path.join(root,'package.json')),ts=require('typescript');
const {homeworldSceneSsrV78}=await import(pathToFileURL(path.join(root,'tests/helpers/homeworld-scene-ssr-v78.mjs')).href);
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const blob=source=>{const bytes=Buffer.from(source);return createHash('sha1').update(Buffer.from('blob '+bytes.length+'\0')).update(bytes).digest('hex');};
const auditCommit=git('rev-parse','HEAD'),applicationBaseline='ab8843a277942df7fcc34bc1365ce30d2b8a0f23';
const sourceAppTree=git('rev-parse','HEAD:app');
assert.equal(sourceAppTree,'391b6ca1c9ae403c25624805e3bdcfba53b44427','application must remain the exact C3c app');
const pins={
 'tests/helpers/cargo-v108-route.mjs':'b90aa8dabd472139acedd4d8e3b5788047d59cac',
 'tests/helpers/homeworld-scene-ssr-v78.mjs':'feac4420a7a8e83ceb9c8abf53644b0203f600de',
 'app/game/systems/homeworldWorldV77.ts':'fef22f0ceeb4e88d5aab1576556bb6ba2da8c589',
 'app/game/systems/homeworldBackdropV81.ts':'bef37ba65b99435bdd67c1b8b3c0bdcd9b83ecc4',
 'app/game/systems/homeworldLegacyPlacementsV81.ts':'f6b89c6eed9b8112146f00a6685489bd6962f555',
 'app/game/systems/homeworldNavigationV109.ts':'7aef510e4b4723d9e99d4c333604517d27e4c9dd',
 'app/game/systems/homeworldGroundJointsV112.ts':'75f13d87a8d2255624540d87fe8e9a0e58f4724e',
 'app/game/systems/homeworldMarshGroundJointsV113.ts':'b65d429460b4a9f3dcda28d2ef5f09ecbede5b8d'
};
for(const [file,sha]of Object.entries(pins)){
 assert.equal(git('rev-parse','HEAD:'+file),sha,file+' Git source changed');
 assert.equal(blob(fs.readFileSync(path.join(root,file),'utf8')),sha,file+' worktree source changed');
}
const beforePlacementSource="/** Absolute per-floor world anchors. Preserved sources keep their IDs,\n * dimensions, colliders and native facing; translated port coordinates must\n * not be translated a second time after an authored world placement. */\nexport const HOMEWORLD_LEGACY_PROP_PLACEMENTS_V81:Readonly<Record<string,{x:number;y:number;reason:string}>>={\n 'connection-furniture-v72:storm-chain:3':{x:4100,y:960,reason:'Caisses préservées sur la poche pavée orientale du Conseil, hors de sa fondation native et des parcours corporels ; source V72, ID, orientation, échelle et collision inchangés.'},\n 'life-v69-brazier-citadel':{x:4110,y:1100,reason:'V89 : brasier préservé sur la terrasse réelle de l’acropole,56u après la fondation avant du palais et hors de son axe d’entrée ; la pose source reste archivée, aucun pixel ni volume n’est réduit.'},\n 'life-v68-28-1':{x:1400,y:1915,reason:'Halte occidentale de la promenade ; le seuil de la nouvelle maison du clan reste traversable.'},\n 'beacon-v64-dock-control':{x:7215,y:3395,reason:'V82 : balise de la traverse des équipages, après la face de chargement du stock scellé.'},\n 'beacon-v64-market-armory':{x:1980,y:2895,reason:'V82 : repère à l’angle oriental de la halte, hors du coffre et de la présentation d’équipement. V113 : déplacé de 70u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'beacon-v64-market-canopy':{x:2505,y:2685,reason:'V82 : lumière à la sortie de la ruelle marchande, hors de la face clients et du banc voisin. V113 : déplacé de 143u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'beacon-v64-training-hall':{x:2600,y:1960,reason:'V82 : repère de la voie latérale d’entraînement, pas devant le rack utilisé par le maître. V113 : descendue de 20u, son socle chevauchait le banc de la halle.'},\n 'beacon-v64-enforcer-bastion':{x:5030,y:2105,reason:'V82 : lumière du bord oriental de la galerie, loin du fret et de la patrouille du bastion.'},\n 'beacon-v64-memory-vault':{x:1515,y:1015,reason:'V82 : lumière latérale du registre ; la poche frontale du banc reste libre.'},\n 'beacon-v64-pit-gate':{x:1990,y:1180,reason:'V82 : balise dans le raccord occidental du cercle, hors des deux approches des assises.'},\n 'beacon-v64-rampart-north-lodge':{x:6105,y:2070,reason:'V82 : balise du retour vers la chaussée du rempart ; vue et approche de l’assise libérées.'},\n 'beacon-v64-rampart-watch':{x:6120,y:2930,reason:'V82 : balise au bord droit du parvis natif de la vigie, hors de son dégagement de porte.'},\n 'bench-v64-market-armory':{x:1300,y:3085,reason:'V82 : assise de repos dans la halte sud-ouest ; elle ne bloque plus le présentoir d’équipement.'},\n 'bench-v64-trophy-mausoleum':{x:530,y:2260,reason:'V82 : halte tournée vers la promenade côtière, après le parvis cérémoniel et son seuil.'},\n 'garden-v64-clan-lodge':{x:3770,y:2050,reason:'V82 : bac rocheux au revers oriental du quartier, pas devant le banc de délégation.'},\n 'life-v68-26-0':{x:3590,y:3500,reason:'V82 : végétation minérale à la rive occidentale des galeries, hors de la nouvelle maison artisan.'},\n 'life-v68-33-1':{x:1220,y:1575,reason:'V82 : petite halte du scribe entre les deux îlots, hors de la manutention du coffre domestique. V113 : déplacé de 351u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'garden-v64-rite-sanctum':{x:4065,y:834,reason:'V113 : bac sorti de la fondation du sanctuaire des rites (2 848u² encastrés), 57u devant le parvis ; le tour des caisses de la Chaîne des orages reste praticable.'},\n 'life-v68-42-0':{x:1825,y:1505,reason:'V113 : déplacé de 308u ; à son ancre il était peint derrière un bâtiment qui masquait 83% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'life-v68-3-0':{x:2865,y:3008.5,reason:'V113 : déplacé de 282u ; à son ancre il était peint derrière un bâtiment qui masquait 81% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'connection-furniture-v72:luminous-marshes:1':{x:6080,y:2430,reason:'V113 : déplacé de 32u ; à son ancre il était peint derrière un bâtiment qui masquait 64% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n};\n\nexport const HOMEWORLD_LEGACY_EXTERIOR_PLACEMENTS_V82:Readonly<Record<string,{x:number;y:number;reason:string}>>={\n 'exterior-v76-009':{x:3845,y:2565,reason:'Rack des matières sur la poche pavée orientale des artisans, hors du socle de la maison du clan et des jarres ; fixture native entière, ID, échelle et volume conservés.'},\n 'exterior-v76-010':{x:3840,y:2860,reason:'Jarres de refroidissement à l’écart de la face du banc artisan.'},\n 'exterior-v76-011':{x:3750,y:3120,reason:'Fret des ateliers dans une travée séparée du rack de finition.'},\n 'exterior-v76-020':{x:1915,y:2295,reason:'Gong dans la halte pavée au nord de la ruelle marchande, hors du couvert et de l’armurerie ; orientation, échelle et contact natifs conservés.'},\n 'exterior-v76-021':{x:2010,y:1410,reason:'Jarres dans l’alcôve inter-îlots occidentale, séparées de l’assise du cercle et des seuils de l’esplanade ; fixture native entière conservée. V113 : déplacé de 423u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n 'exterior-v76-023':{x:3640,y:2586,reason:'Jarres des délégations dans la poche pavée au sud de leur maison, hors de sa fondation et du rack des artisans ; ID, source, échelle et volume inchangés.'},\n 'exterior-v76-029':{x:1520,y:1290,reason:'Bac minéral revenu dans la poche du jardin des marques près de son ancrage source, hors de la maison des terrasses et de son mobilier frontal ; orientation gauche et volume natifs conservés.'},\n 'exterior-v76-034':{x:2035,y:1109,reason:'Assise du cercle reculée de vingt unités sur son pavement, pour conserver le passage entre sa base native et la maison voisine ; aucune réduction de son volume. V113 : déplacé de 136u ; à son ancre il était peint derrière un bâtiment qui masquait 61% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n 'exterior-v76-040':{x:2990,y:519,reason:'Jarres rituelles dans la poche nord-ouest du sanctuaire sur son vrai étage, hors de la fondation oblique et des patrouilles ; source et collision natives inchangées.'},\n 'exterior-v76-042':{x:5120,y:518,reason:'Première lanterne de l’audience sur la rive orientale pavée de l’acropole, après la fondation du palais et hors de la patrouille ; fixture entière conservée.'},\n 'exterior-v76-044':{x:2970,y:4485,reason:'Caisses dans la travée orientale du stockage industriel, hors de la face de chargement du rack.'},\n 'exterior-v76-058':{x:4805,y:2339,reason:'Lanterne du bastion décalée de trente unités vers le bord oriental de sa desserte, avec le dégagement complet de la maison ; art, échelle et collision conservés.'},\n 'exterior-v76-062':{x:5120,y:448,reason:'Seconde lanterne de l’audience sur le même pavement oriental de l’acropole, distincte de la première et hors de la fondation royale ; fixture native entière conservée.'},\n 'exterior-v76-067':{x:2690,y:2815,reason:'Jarres à l’angle du foyer, après l’aire frontale d’usage du banc marchand.'},\n 'exterior-v76-069':{x:1895,y:1406,reason:'Jarres des terrasses dans la poche méridionale entre les îlots, avec cinq unités supplémentaires vers l’est pour dégager tout le corps sur la diagonale du guidage vers l’esplanade ; ID, art, échelle et volume inchangés. V113 : déplacé de 424u ; à son ancre il était peint derrière un bâtiment qui masquait 70% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n 'exterior-v76-070':{x:4660,y:2600,reason:'Jarres sur le revers de la terrasse haute, après le seuil de la relève et avant le palier monumental.'},\n 'exterior-v76-059':{x:925,y:496,reason:'V113 : lanterne écartée de 40u, elle bouchait l’unique entrée du Jardin des marques (2u de passage, 34u désormais).'},\n 'exterior-v76-002':{x:7470,y:2625,reason:'V113 : déplacé de 407u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'exterior-v76-035':{x:1937,y:786,reason:'V113 : déplacé de 40u ; à son ancre il était peint derrière un bâtiment qui masquait 72% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'exterior-v76-019':{x:2895,y:1846,reason:'V113 : déplacé de 216u ; à son ancre il était peint derrière un bâtiment qui masquait 88% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n 'exterior-v76-033':{x:1570,y:1181,reason:'V113 : déplacé de 280u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n};\nexport const HOMEWORLD_LEGACY_FRONTAGE_PLACEMENTS_V82:Readonly<Record<string,{x:number;y:number;reason:string}>>={\n 'v75-frontage:pit-gate:1':{x:2585,y:1045,reason:'Le gong devient le repère de l’aile orientale du cercle ; il ne partage plus la face de l’assise oblique occidentale. V113 : déplacé de 95u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n 'v75-frontage:market-armory:2':{x:1675.2,y:2880.8,reason:'V113 : déplacé de 150u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'v75-frontage:rampart-north-lodge:2':{x:5995.2,y:1827.5,reason:'V113 : déplacé de 140u ; à son ancre il était peint derrière un bâtiment qui masquait 97% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'v75-frontage:residence-esplanade-2:1':{x:1878.9,y:1749.4,reason:'V113 : déplacé de 30u ; à son ancre il était peint derrière un bâtiment qui masquait 70% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, visible depuis la rue.'},\n 'v75-frontage:residence-terraces-1:1':{x:1976.5,y:2224.7,reason:'V113 : déplacé de 262u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n 'v75-frontage:residence-rampart-walk-1:1':{x:6014.6,y:2335.5,reason:'V113 : déplacé de 144u ; à son ancre il était peint derrière un bâtiment qui masquait 100% de son sprite. Position la plus proche sur sol public, hors des solides, trajets et seuils, conforme aux écarts V76, visible depuis la rue, sans couper d’accès aux portes ni aux régions.'},\n};\n";
const beforeBackdropSource="import {HOMEWORLD_GROUND_V77,HOMEWORLD_CONNECTOR_PADS_V82,homeworldLevelV77,type HomeworldLevelV77} from './homeworldWorldV77';\nimport {HOMEWORLD_URBAN_GROUND_V78} from './homeworldUrbanLayoutV78';\nimport {pointInHomeworldPolygon} from './homeworldCity';\nimport {HOMEWORLD_GEOMETRY_V64} from './homeworldGeometryV64';\n\ntype Point={x:number;y:number};\ntype Edge={id:string;levelId:HomeworldLevelV77;a:Point;b:Point};\nconst grounds=[...HOMEWORLD_GROUND_V77,...HOMEWORLD_CONNECTOR_PADS_V82,...HOMEWORLD_URBAN_GROUND_V78];\nconst cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x;\nconst minus=(a:Point,b:Point)=>({x:a.x-b.x,y:a.y-b.y});\nfunction cuts(a:Point,b:Point,c:Point,d:Point):number[]{\n  const r=minus(b,a),s=minus(d,c),den=cross(r,s),ca=minus(c,a);\n  if(Math.abs(den)>1e-8){const t=cross(ca,s)/den,u=cross(ca,r)/den;return t>0&&t<1&&u>=0&&u<=1?[t]:[];}\n  if(Math.abs(cross(ca,r))>1e-7)return[];\n  const l=r.x*r.x+r.y*r.y;\n  return[c,d].map(p=>((p.x-a.x)*r.x+(p.y-a.y)*r.y)/l).filter(t=>t>0&&t<1);\n}\n/** Extract the REAL exposed front faces of the union, not a border around each\n * overlapping old rectangle. Ground remains unchanged. The ledges descend\n * beneath the exact projected floor edge and cannot become invisible solids. */\nexport function homeworldExposedEdgesV81(level:HomeworldLevelV77):readonly Edge[]{\n  const polygons=grounds.filter(g=>g.levelId===level),all=polygons.flatMap(g=>g.polygon.map((a,i)=>({id:g.id+':'+i,a,b:g.polygon[(i+1)%g.polygon.length]})));\n  const result:Edge[]=[];\n  for(const edge of all){\n    const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,len=Math.hypot(dx,dy);if(len<1)continue;\n    const ts=[0,1,...all.flatMap(other=>cuts(edge.a,edge.b,other.a,other.b))].sort((a,b)=>a-b).filter((t,i,a)=>!i||t-a[i-1]>1e-6);\n    for(let i=1;i<ts.length;i++){\n      const at=(t:number)=>({x:edge.a.x+dx*t,y:edge.a.y+dy*t}),a=at(ts[i-1]),b=at(ts[i]);if(Math.hypot(b.x-a.x,b.y-a.y)<2)continue;\n      const m=at((ts[i-1]+ts[i])/2),normal={x:-dy/len,y:dx/len};\n      const covered=(sign:number)=>polygons.some(p=>pointInHomeworldPolygon({x:m.x+normal.x*sign*.6,y:m.y+normal.y*sign*.6},p.polygon));\n      const plus=covered(1),negative=covered(-1);if(plus===negative)continue;\n      const out=plus?{x:-normal.x,y:-normal.y}:normal;\n      if(out.y<.1)continue; // Rear faces cannot be seen from this camera.\n      result.push({id:edge.id+':'+i,levelId:level,a,b});\n    }\n  }\n  return result;\n}\nexport const HOMEWORLD_EXPOSED_EDGES_V81=Object.fromEntries(['0','+1','+2','-1A','-1B','-1C'].map(level=>[level,homeworldExposedEdgesV81(level as HomeworldLevelV77)])) as Record<HomeworldLevelV77,readonly Edge[]>;\nexport const HOMEWORLD_DEPTH_LAYERS_V81=[\n  {id:0,role:'foreground-edges',parallax:1},\n  {id:1,role:'physical-floor-actors',parallax:1},\n  {id:2,role:'immediate-native-architecture',parallax:1},\n  {id:3,role:'secondary-district',parallax:.7},\n  {id:4,role:'distant-city',parallax:.35},\n  {id:5,role:'distant-cliffs',parallax:.2},\n  {id:6,role:'mountain-silhouettes',parallax:.12},\n  {id:7,role:'sky-and-far-traffic',parallax:.04},\n] as const;\n/** Authored, unequal skyline rhythms. Instances of a single distant module\n * are explicitly scenery, not twenty-four newly visitable houses per image. */\nexport const HOMEWORLD_DISTANT_BLOCKS_V81=[\n  {id:'west-coastal-old-city',x:-420,y:110,width:1170,layer:4},\n  {id:'west-ceremonial-ridge',x:1160,y:80,width:1410,layer:4},\n  {id:'royal-foundation-city',x:3050,y:-30,width:1810,layer:4},\n  {id:'east-clan-ridge',x:5480,y:150,width:1350,layer:4},\n  {id:'far-port-city',x:7140,y:100,width:1530,layer:4},\n  {id:'outer-marches-city',x:9330,y:190,width:1200,layer:4},\n  {id:'secondary-west-habitat',x:110,y:510,width:1530,layer:3},\n  {id:'secondary-central-quarter',x:2790,y:560,width:1830,layer:3},\n  {id:'secondary-east-logistics',x:6450,y:600,width:1950,layer:3},\n  {id:'outer-east-complex',x:10010,y:430,width:1470,layer:3},\n] as const;\nexport function homeworldBackdropPositionV81(item:{x:number;y:number;layer:3|4},camera:{x:number;y:number;viewHeight:number},level:HomeworldLevelV77){\n  const ratio=HOMEWORLD_DEPTH_LAYERS_V81[item.layer].parallax;\n  // Elevation shifts the distant horizon gradually during physical transit.\n  const lift=homeworldLevelV77(level).elevation*.09;\n  return{left:item.x+camera.x*(1-ratio),top:item.y+camera.y*(1-ratio)-lift};\n}\nexport const homeworldFoundationDepthV81=(level:HomeworldLevelV77)=>Math.max(220,Math.abs(homeworldLevelV77(level).elevation)/2+300);\nexport const homeworldProjectEdgeV81=(edge:Edge)=>[edge.a,edge.b].map(p=>({x:p.x,y:p.y*HOMEWORLD_GEOMETRY_V64.depthScale-homeworldLevelV77(edge.levelId).elevation}));\n";
assert.equal(blob(beforePlacementSource),'df67f71e75a566b9dcb4d0a1eaa4f08fa1aac2ca');
assert.equal(blob(beforeBackdropSource),'2aa1ded2cece4858b39c96b16ea938586d4a33b0');
function unitModule(source,file,qa){
 const module={exports:{}},code=ts.transpileModule(source,{fileName:file,compilerOptions:{
  target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true,
 }}).outputText;
 const localRequire=specifier=>{
  assert.match(specifier,/^\.\/[A-Za-z0-9]+$/,'only pinned relative model modules');
  return qa.load('app/game/systems/'+specifier.slice(2)+'.ts');
 };
 new Function('require','module','exports',code)(localRequire,module,module.exports);
 return module.exports;
}
const beforePlacement=unitModule(beforePlacementSource,'homeworldLegacyPlacementsV81.ts');
function edgeAudit(removeJoints){
 const qa=homeworldSceneSsrV78(),load=id=>qa.load('app/game/systems/'+id+'.ts');
 if(removeJoints)load('homeworldGroundJointsV112').HOMEWORLD_GROUND_JOINTS_V112.splice(0);
 const current=load('homeworldBackdropV81');
 const prior=unitModule(beforeBackdropSource,'homeworldBackdropV81.ts',qa);
 const signature=edge=>[edge.a,edge.b].map(p=>p.x.toFixed(8)+','+p.y.toFixed(8)).sort().join('|');
 const result={};
 for(const level of ['0','+1','+2','-1A','-1B','-1C']){
  const now=current.HOMEWORLD_EXPOSED_EDGES_V81[level],old=prior.HOMEWORLD_EXPOSED_EDGES_V81[level];
  const oldKeys=new Set(old.map(signature)),nowKeys=new Set(now.map(signature));
  const detail=edge=>({...edge,length:Math.hypot(edge.b.x-edge.a.x,edge.b.y-edge.a.y)});
  result[level]={beforeCount:old.length,currentCount:now.length,
   added:now.filter(edge=>!oldKeys.has(signature(edge))).map(detail),
   removed:old.filter(edge=>!nowKeys.has(signature(edge))).map(detail)};
 }
 return result;
}
const fixtureFile=fs.readFileSync(path.join(root,'tests/helpers/cargo-v108-route.mjs'),'utf8');
const fixtureSource=fixtureFile
 .replace("import assert from 'node:assert/strict';",'')
 .replace("import {homeworldSceneSsrV78} from './homeworld-scene-ssr-v78.mjs';",'')
 .replace('export function cargoRouteV108','function cargoRouteV108');
assert.equal(fixtureSource.includes('import '),false,'fixture bootstrap must contain no unhandled import');
const factory=new Function('assert','homeworldSceneSsrV78',fixtureSource+';return cargoRouteV108;');
const registryNames=['HOMEWORLD_LEGACY_PROP_PLACEMENTS_V81','HOMEWORLD_LEGACY_EXTERIOR_PLACEMENTS_V82','HOMEWORLD_LEGACY_FRONTAGE_PLACEMENTS_V82'];
const currentPlacement=homeworldSceneSsrV78().load('app/game/systems/homeworldLegacyPlacementsV81.ts');
const changes=registryNames.flatMap(registry=>[...new Set([...Object.keys(beforePlacement[registry]),...Object.keys(currentPlacement[registry])])]
 .filter(id=>JSON.stringify([beforePlacement[registry][id]?.x,beforePlacement[registry][id]?.y])!==
  JSON.stringify([currentPlacement[registry][id]?.x,currentPlacement[registry][id]?.y]))
 .map(id=>({registry,id,before:beforePlacement[registry][id]??null,current:currentPlacement[registry][id]??null})));
const inputTo=(actor,point)=>{const span=Math.max(Math.abs(point.x-actor.x)/330,Math.abs(point.y-actor.y)/260,1/60);
 return{moveX:(point.x-actor.x)/(330*span),climb:(point.y-actor.y)/(260*span),jumpPressed:false};};
function carryTrace(label,reversions=[]){
 const qa=homeworldSceneSsrV78();
 const placement=qa.load('app/game/systems/homeworldLegacyPlacementsV81.ts');
 for(const change of reversions){
  if(change.before)placement[change.registry][change.id]=structuredClone(change.before);
  else delete placement[change.registry][change.id];
 }
 const createFixture=factory(assert,()=>qa),f=createFixture('2026-10-29T12:00:00.000Z');
 const nav=qa.load('app/game/systems/homeworldNavigationV109.ts');
 const transit=qa.load('app/game/systems/homeworldTransitionsV110.ts');
 const council=f.world.HOMEWORLD_CONNECTORS_V77.find(row=>row.id==='council-stair');
 f.start();f.walkTo(f.b.lots[0].stand);f.action('take-wide');
 let {actor,ledger}=structuredClone(f.state());
 const start={x:actor.x,y:actor.y},target={x:council.from.point.x,y:council.from.point.y+60};
 const route=nav.homeworldWalkRouteV109('0',actor,target,ledger);
 assert.equal(route.status,'reachable',label);
 let ticks=0,walked=0;
 const segments=[];
 for(const waypoint of route.points.slice(1)){
  const from={x:actor.x,y:actor.y},startTicks=ticks,startWalked=walked;
  while(Math.hypot(waypoint.x-actor.x,waypoint.y-actor.y)>1&&ticks++<12000){
   const before=actor;
   actor=f.api.stepHomeworldCargoActorV108(actor,inputTo(actor,waypoint),1/60,'0',ledger);
   const sampled=f.api.sampleCargoWalkV108(ledger,before,actor,1/60,f.context(actor));
   assert(!sampled.invalid,label+': native movement must be durably accepted');ledger=sampled.ledger;
   const distance=Math.hypot(actor.x-before.x,actor.y-before.y);
   assert(distance>.000001,label+': unchanged motor must reach each safe point');
   assert.equal(f.api.cargoCaseCollisionV108(ledger,actor),null);
   walked+=distance;
  }
  assert(ticks<12000);
  segments.push({from,waypoint,to:{x:actor.x,y:actor.y},ticks:ticks-startTicks,walked:walked-startWalked});
 }
 f.restore({actor,ledger});f.action('interrupt');f.action('park');
 assert(f.schema.normalizeHomeworldCargoV108(f.state().ledger));
 assert.equal(f.api.cargoCaseCollisionV108(f.state().ledger,council.from.point),'cargo-lot-wide-v108');
 assert.equal(transit.homeworldExteriorArrivalAllowedV110('0',council.from.point,f.state().ledger,f.owner),false);
 return{label,revertedIds:reversions.map(row=>row.id),start,target,points:route.points,
  routeDistance:route.distance,ticks,walked,segments,parked:{actor:f.state().actor,receipt:f.state().ledger.receipt}};
}
const observeTrace=(label,reversions=[])=>{
 try{return carryTrace(label,reversions);}
 catch(error){return{label,revertedIds:reversions.map(row=>row.id),failed:true,message:error.message,stack:error.stack};}
};
const result={
 schema:1,applicationBaseline,auditCommit,sourceAppTree,scope:'Current actual model; previous two modules are explicit PR238 comparison fixtures, not a historical app or pixel qualification.',
 baselineModuleCommit:'a33d891e63d66c5b61fa9f9d85beb7fd7d695235',sourcePins:pins,
 faces:{withMausoleumJoints:edgeAudit(false),withoutMausoleumJoints:edgeAudit(true)},
 placementChanges:changes,current:observeTrace('current'),
 beforePr238Placements:observeTrace('current model with only pre-PR238 placements',changes),
 perPlacement:changes.map(change=>observeTrace('single placement reversion '+change.id,[change])),
};
result.auditStatus=[result.current,result.beforePr238Placements,...result.perPlacement].some(row=>row.failed)?'FAILED':'OBSERVED';
const output=JSON.stringify(result,null,2)+'\n';
assert(Buffer.byteLength(output)<=512*1024,'metrology report must remain bounded');
if(process.argv[2]){fs.mkdirSync(path.dirname(process.argv[2]),{recursive:true});fs.writeFileSync(process.argv[2],output);}
else console.log('HOMEWORLD_GEOMETRY_DIAGNOSTIC '+JSON.stringify(result));
execFileSync('git',['diff','--exit-code','HEAD','--','app','tests/helpers'],{cwd:root,stdio:'inherit'});
if(result.auditStatus==='FAILED')process.exitCode=1;
