import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';

const repo='darknigthmare/yautja-la-longue-chasse';
const root='https://github.com/'+repo;
const base='4aa6ef902bc4b2755771333141c5fdde04a871ed';
const doc='6c463e92e71d702d5d2095d0b6a878d86fc24cf4';
const biblePath='docs/campagne/BIBLE_DE_CAMPAGNE.md';
const actual=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
if(actual!==doc)throw Error('Révision source inattendue '+actual);
const blob=execFileSync('git',['rev-parse','HEAD:'+biblePath],{encoding:'utf8'}).trim();
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const write=(path,data)=>writeFileSync(path,JSON.stringify(data,null,2)+'\n');
const lines=readFileSync(biblePath,'utf8').split('\n');
const descriptors=[
 ['LANGUE-YAUTJA-ATTESTEE','LANGUE_YAUTJA_ATTESTEE_20261128','Langue yautja dans les dialogues et le codex','VÉRIFIÉ','Séparer les formes attestées, les romanisations et les noms d’auteur dans les surfaces raccordées.','La couverture dépend des sources publiées. Le texte français reste lisible quand l’équivalent manque.',[46157575966]],
 ['SKIMMER-PORTEUR-CONVOIS','MOBILITE_SKIMMER_PORTEUR_20261128','Skimmer des dunes et Porteur de trophées','VÉRIFIÉ','Gagner la remise du Skimmer, accéder au prêt du Porteur et retrouver leurs trajets sauvegardés.','Les autres modèles gardent leurs prérequis. Le skiff de campagne relève de W3‑S09.',[46159090445]],
 ['MONTURES-QUATRE-FORGES','MOBILITE_QUATRE_MONTURES_20261128','Montures supplémentaires aux Forges','VÉRIFIÉ','Obtenir puis piloter les quatre montures depuis les Forges. Vérifier les gardes de rang, le lien et la reprise.','Les autres espèces, la monte hors de l’aire, le tournoi du Kha’Rha de guerre et le déploiement militaire restent ouverts.',[46157600360]],
 ['CHENIL-APTITUDES-BRECHE','CHENIL_APTITUDES_BRECHE_20261128','Spécialités du chenil et Brèche','VÉRIFIÉ','Vérifier le registre des aptitudes, l’admission de Brèche et la durée de son repère après reprise.','Les parcours de Silex et de Rhazor et la validation des nouvelles poses restent ouverts.',[46158698309]],
 ['TRIADE-RECRUES-YAUTJA','EQUIPIERS_TRIADE_YAUTJA_20261128','Recrues yautja du vaisseau en chasse','VÉRIFIÉ','Sélectionner les deux recrues au briefing et retrouver les acteurs et leurs ordres dans HuntCanvas.','Les autres membres d’équipage et leurs affectations de chasse gardent leurs parcours propres.',[46158946970,46159367310]],
 ['TEMPLE-M017-RAPPORT','TEMPLE_RAPPORT_M017_20261128','M017 · Rapport du Temple et commandes tactiles','PARTIEL','Parcourir les secteurs et reprendre le seuil et le compte rendu avec les preuves acquises.','Le téléphone physique et les chasses qualifiantes du rite restent à valider.',[46156742464]],
 ['ISLES-VERDANT-ARCHIPEL','ISLES_VERDANT_ARCHIPEL_20261128','The Isles · Verdant et archipel','PARTIEL','Vérifier la chasse libre de Verdant, l’exploration et les trois îles détaillées de la PR #215.','Le peuplement, les transports et les mesures de performance sur matériel réel restent ouverts.',[46155519488,46155519410]],
 ['O6-ELITE-TERRASSE-M29','O6_ELITE_ATELIER_M29_20261128','Voie O6 · Reconnaissance, terrasse et atelier','PARTIEL','Rejouer la reconnaissance Elite, les préparatifs M28 et l’ouverture de M29 en Chromium.','La preuve citée porte sur la recette Chromium réussie. Les autres jalons de milieu de voie gardent leur suivi.',[46165576457]],
];
const section=lines.findIndex(l=>l.startsWith('## Reprise du 28 novembre · Langue attestée'));
if(section<0)throw Error('Section du lot XI introuvable');
const ed=descriptors.map(([id,tid,label,status,criterion,remain,runs])=>{
 const start='- **'+label+'** · ';
 const index=lines.findIndex((l,i)=>i>section&&l.startsWith(start));
 if(index<0)throw Error('Réalisation absente '+label);
 return {id,tid,label,status,criterion,remain,runs,line:index+1,result:lines[index].slice(start.length).split(' [Recette')[0]};
});
const ip='production/INVENTAIRE_BIBLE_20261127.json';
const lp='production/YAUTJA_LOTS_P0_P3_LOT10_20261121.json';
const inv=read(ip),lot=read(lp),original=read(lp),bible=root+'/blob/'+doc+'/'+biblePath;
const template=ed.find(e=>e.id==='TEMPLE-M017-RAPPORT');
const relative=n=>'actions/runs/'+n;
const proof=n=>root+'/'+relative(n);
const unique=entries=>[...new Set(entries)];
const templeResult='Le rapport du vétéran restitue les secteurs joués, la loge isolée, le portage de Saar au refuge, la purge et le seuil. La triade a franchi le seuil sur Chromium tactile émulé. Le téléphone physique et les chasses qualifiantes du rite restent ouverts.';
const changes=new Map([
 ['R2-M017',[templeResult,[46156742464,46140777745]]],
 ['W3-S10',['Le scénario V107 réutilise une monture réellement recrutée. Position, longe et passage large sont conservés. Quatre parcours civils aux Forges vérifient l’obtention, la monte et la reprise de Forest Stalker, Sand Mauler, Ice Fang et Stoneback. Le déploiement militaire et la gestion de ses gardiens restent ouverts.',[46157600360]]],
]);
lot.baseCommit=base;lot.date='2026-11-28';
for(const group of lot.lots)for(const row of group.entries){
 const change=changes.get(row.id);
 if(change){row.result=change[0];row.evidence=unique([...change[1].map(proof),...(row.evidence??[])]);}
}
lot.deliveries=ed.map(e=>({id:e.id,source:bible+'#L'+e.line,sourceDetail:e.label,criterion:e.criterion,status:e.status,result:e.result,evidence:e.runs.map(proof)}));
if(lot.lots.flatMap(group=>group.entries).length!==26||lot.deliveries.length!==8)throw Error('Compteurs du lot modifiés');
const identity=d=>JSON.stringify(d.lots.map(group=>group.entries.map(r=>[r.id,r.criterion,r.status])));
if(identity(lot)!==identity(original))throw Error('Critères historiques modifiés');
const mission=inv.missions.find(m=>m.id==='R2-M017');
Object.assign(mission,{observation:templeResult,reste:template.remain,etatDeLivraison:'Rapport du Temple et parcours tactile émulé vérifiés',preuvesLivraison:unique([...mission.preuvesLivraison,relative(46156742464),'pull/216'])});
inv.actualiseLe='2026-11-28';inv.refMain=doc;inv.source=bible;inv.sourceDocument={path:biblePath,commit:doc,blob};
inv.methode='Comparaison de main 4aa6ef9 avec le lot XI. Les états suivent les recettes et conservent le périmètre des critères encore ouverts.';
for(const m of inv.missions){
 const i=lines.findIndex(l=>l.startsWith('| '+m.ordre+' | '+m.id+' | '));
 const j=lines.findIndex(l=>l.startsWith(m.id==='R2-M024'?'## Acte V — La Longue Chasse':'### '+m.id+' — '));
 if(i<0||j<0)throw Error('Lignes introuvables pour '+m.id);
 m.table.ligne=i+1;m.fiche=j+1;
}
const tr=lines.indexOf('## Besoins transverses');
if(tr<0)throw Error('Ancre transverse absente');
inv.lignesSource={table:inv.missions[0].table.ligne,transverses:tr+1};
for(const e of ed){
 if(inv.transverses.some(v=>v.id===e.tid))throw Error('Chantier déjà répertorié '+e.tid);
 const confirmed=e.status==='VÉRIFIÉ';
 inv.transverses.push({id:e.tid,etat:confirmed?'RACCORDE':'PARTIEL_MISSION',
 observation:e.result,etatDeLivraison:confirmed?'Sous-parcours vérifié dans le lot XI':e.id.startsWith('O6-')?'Recette Chromium réussie':'Sous-parcours vérifié · qualification partielle',reste:e.remain,preuvesLivraison:[...e.runs.map(relative),'pull/216',bible+'#L'+e.line]});
}
const former=inv.aventants.find(a=>a.pr===213);
if(former){former.etat='closed';former.fusionnee=true;former.observation='Fusionnée dans main au commit 0044c46. '+former.observation;}
const checks=(name,run,conclusion='réussite')=>({nom:name,lien:relative(run),conclusion});
const addenda=[
 [214,'Recettes historiques du banc développeur et des noms d’équipage','49d2b16d27f8275f4b43aade35a20421bfd2b786',true,'Contrôles historiques du banc temporaire et des identités d’équipage. Le redéploiement Vercel associé était limité par le quota journalier.',[checks('Recette intégrée, build et onze séquences Chromium',46144116312)]],
 [215,"feat(isles): Verdant en chasse libre, archipel entier à taille réelle et trois îles d'après les plans",base,true,'Chasse libre sur Verdant et archipel exploratoire de 48 × 49 km. Calder, Eastbank et Steelwater disposent de lieux et de parcours détaillés.',[checks('Build et contrôles officiels de l’archipel',46155519488)]],
 [216,'Langue yautja attestée, mobilité et compagnons de chasse',doc,false,'Huit réalisations du lot XI. Les états reflètent le périmètre exercé par chaque recette.',ed.flatMap(e=>e.runs.map(n=>checks(e.label,n,e.id.startsWith('O6-')?'Chromium réussi':e.status==='PARTIEL'?'sous-parcours qualifié':'périmètre annoncé vérifié')))],
];
for(const [pr,titre,commit,fusionnee,observation,controles] of addenda){
 if(inv.aventants.some(a=>a.pr===pr))throw Error('Avenant déjà inventorié '+pr);
 inv.aventants.push({pr,titre,url:root+'/pull/'+pr,commit,etat:fusionnee?'closed':'open',fusionnee,fusionGitPossible:true,observation,controles});
}
const stats=Object.fromEntries(Object.keys(inv.statuts).map(id=>[id,0]));
for(const m of inv.missions)stats[m.etatSurMain]++;
if(inv.missions.length!==68||inv.transverses.length!==36||stats.RACCORDE!==67||stats.PARTIEL_MISSION!==1)throw Error('Compteurs de campagne modifiés');
inv.stats=stats;
inv.limitesActuelles={raccordees:stats.RACCORDE,partielles:stats.PARTIEL_MISSION,voisins:stats.VOISIN,sansRaccordObserve:stats.NON_COMMENCE_OBSERVE};
inv.bilanComposition={...inv.bilanComposition,chantiersVérifiés:[mission.id],transversesVerifies:ed.map(e=>e.tid),projectionDuCandidat:stats,statutsSurBase:{...stats},refComposition:doc,prComposition:root+'/pull/216',controlesGroupes:{ref:doc,recettes:unique(ed.flatMap(e=>e.runs.map(relative)))}};
write(ip,inv);write(lp.replace('LOT10','LOT11'),lot);
console.log(JSON.stringify({missions:inv.missions.length,transverses:inv.transverses.length,criteres:lot.lots.flatMap(g=>g.entries).length,livraisons:lot.deliveries.length,source:inv.sourceDocument}));
