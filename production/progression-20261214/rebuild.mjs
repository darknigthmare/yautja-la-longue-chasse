// Snapshot from the repository's registers. Do not infer gameplay from filenames or issue counts.
import { readFileSync, writeFileSync } from "node:fs";
import { renderWorkbook } from "../../scripts/lib/workbook-ooxml.mjs";

const paths = {
  "inventory": "production/INVENTAIRE_BIBLE_20261203.json",
  "prior": "production/INVENTAIRE_BIBLE_20261122.json",
  "inter": "production/INVENTAIRE_BIBLE_20261127.json",
  "r7": "docs/campagne/approfondissement-systemique-20261207/SUIVI-PRODUCTION-PARALLELE-CUMUL-R7-20261208.csv",
  "cov": "docs/campagne/approfondissement-systemique-20261207/COUVERTURE-INTEGRATION-19-SYSTEMES-R7-20261208.csv",
  "space": "docs/campagne/approfondissement-systemique-20261207/SYS02-MATRICE-QA-R1-20261208.csv",
  "amengi": "docs/campagne/amengi/campaigns.json",
  "orbits": "docs/campagne/planetes-vivantes-20261210/catalogue-planetaire-v1.json",
  "regions": "docs/campagne/planetes-vivantes-20261210/catalogue-regions-v2.json",
  "audio": "public/audio/manifest.json",
  "sprites": "app/game/data/recentSpriteLibraryV85.json",
  "lore": "app/game/data/loreCoverageCandidatesV5.json",
  "a16": "app/game/data/shipBoardingArtV16.json",
  "a17": "app/game/data/shipBoardingArtV17.json",
  "rts": "tests/clan-war-rts-ice-missions-v243.test.mjs",
  "home": "app/game/systems/homeworldQuestCatalogueV245.ts",
  "audit": "docs/audit-global-20261209/PRIORITES_YAUTJA_20261209.csv",
  "isles": "app/game/data/islesMissionsV1.json",
  "gray": "app/game/data/islesGrayhavenCampaignV1.json",
  "annex": "app/game/data/islesStoryAnnexesV2.json",
  "reserve": "app/game/data/reserveIslesNativeArtV9.json",
  "looks": "docs/campagne/derniers-regards/README.md",
  "pit": "app/game/data/pitWorkbookAnimationsV100.json",
  "mounts": "app/game/data/userHunterMountAnimations.json",
  "packs": "app/game/systems/pitDlcCatalogue.generated.json",
  "war": "tests/clan-war-source-dossiers-v117.test.mjs",
  "verdant": "docs/campagne/ISLES_FICHES_MISSIONS_20261122.md",
  "zones": "tests/reserve-hunt-habitat-all-sectors-v3.test.mjs",
  "dev": "app/dev/updates.ts",
  "earthV208": "app/game/systems/earthFieldHuntsFichesV208.ts",
  "earthOther": "app/game/systems/earthFieldHunts.ts",
  "earthDoc": "docs/campagne/TERRE_FICHES_MISSIONS_20261122.md"
};
const root = new URL("../../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const meta = JSON.parse(read("production/progression-20261214/references.json"));
function requireThat(ok, message) { if (!ok) throw Error(message); }
function unique(rows, key, n) {
  const ids = rows.map(row => row[key]);
  requireThat(ids.every(Boolean) && new Set(ids).size === rows.length && (n == null || n === rows.length), "Identifiants ou périmètre à revoir pour " + key);
  return rows;
}
function csv(value) {
  const rows = [];
  let row = [], field = "", quoted = false;
  const text = value.replace(/^\uFEFF/, "") + "\n";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i+1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n" || c === "\r")) {
      row.push(field);
      field = "";
      if (c !== ",") { if (row.some(Boolean)) rows.push(row); row = []; }
    } else field += c;
  }
  const names = rows.shift();
  requireThat(!quoted && names && new Set(names).size === names.length, "CSV incomplet");
  return rows.map(values => {
    requireThat(values.length === names.length, "Largeur CSV incorrecte");
    return Object.fromEntries(names.map((key,i) => [key,values[i]]));
  });
}
const sources = Object.fromEntries(Object.entries(paths).map(([key,path]) => {
  const s = read(path);
  return [key, path.endsWith(".json") ? JSON.parse(s) : path.endsWith(".csv") ? csv(s) : s];
}));
const link = "https://github.com/darknigthmare/yautja-la-longue-chasse";
const src = key => link + "/blob/" + meta.basis + "/" + paths[key];
const pct = (value,total) => total ? (value * 100 / total).toFixed(1).replace(".",",") + " %" : "—";
const subset = (rows, test) => rows.filter(test).length;
const group = (rows,key) => [...new Set(rows.map(key))].map(k => [k,rows.filter(r => key(r) === k)]);
const {inventory, prior, inter, r7, cov, space, orbits, regions, amengi, audio, sprites, lore, a16, a17, mounts, packs, pit, isles, gray, annex, reserve} = sources;
const missions = unique(inventory.missions, "id", 68);
const extras = unique(inventory.transverses, "id", 145);
const register = unique([...missions, ...extras], "id");
const status = row => row.etatSurMain ?? row.etat;
const joined = row => status(row) === "RACCORDE";
requireThat(register.every(r => joined(r) || status(r) === "PARTIEL_MISSION"), "Statut historique à examiner");
const n = subset(register,joined);
const label = s => s === "RACCORDE" ? "Raccordé" : "Partiel";
const scope = rows => ({ total: rows.length, joined: subset(rows,joined), partial: subset(rows,r => !joined(r)),
  notes: subset(rows,r => joined(r) && !!r.reste), rate: pct(subset(rows,joined),rows.length) });
const origins = [...[prior,inter,inventory].map(x => ({
  key: x.date, size: x.missions.length, yes: subset(x.missions,joined), some: subset(x.missions,r=>status(r)==="PARTIEL_MISSION"),
  adjacent: subset(x.missions,r=>status(r)==="VOISIN"), none: subset(x.missions,r=>status(r)==="NON_COMMENCE_OBSERVE"),
  rate: pct(subset(x.missions,joined),x.missions.length), cross: subset(x.transverses,joined) + " / " + x.transverses.length, sha: x.refMain
}))];
// Editorial categories for this report only. Membership is pinned to an exact
// ID, never to an array offset, a word in the translated title or an asset.
const areaById = new Map();
const families = Object.entries(meta.families).map(([key,ids])=>{
  const rows = ids.map(id=>{
    const row=extras.find(e=>e.id===id);
    requireThat(row && !areaById.has(id), "Fiche absente ou répétée "+id);
    areaById.set(id,key);
    return row;
  });
  return {key,...scope(rows),url:src("inventory")};
});
requireThat(areaById.size===extras.length, "Fiche transverse sans famille");
const earth=extras.filter(e=>e.id.startsWith("T-CT-"));
const fieldProfile = [
  ...Array.from(sources.earthV208.matchAll(/^  "(T-CT-[0-9]{2}[A-Z])": \{/gm), match=>({id:match[1],source:"earthV208"})),
  ...Array.from(sources.earthOther.matchAll(/sourceId: "(T-CT-[0-9]{2}[A-Z])"/g), match=>({id:match[1],source:"earthOther"}))
];
unique(fieldProfile,"id",54);
const patagonia = new Set(["T-CT-20A","T-CT-20B","T-CT-20C","T-CT-20E"]);
const earthNotes = {
  "T-CT-09C":"Copier le feuillet du Patient au terminal ARGOS et l’extraire.",
  "T-CT-15B":"Préserver Hanne Lund et la paroi. Seules les copies des pilleurs sont à effacer.",
  "T-CT-20A":"La disciple de Varga attend un duel loyal sur le glacier.",
  "T-CT-20B":"Le survivant ou son héritier dépend du sort de Strand.",
  "T-CT-20C":"Le Puma du Glacier exige un parcours solitaire sans technologie et un indice resté sous 40.",
  "T-CT-20E":"Chasse libre à l’échelle du site. Aucune proie unique imposée.",
};
const earthTest=link+"/blob/"+meta.earthCommit+"/tests/earth-evidence-native-v1.test.mjs";
const earthRows=earth.map(e=>{
  const route=fieldProfile.find(x=>x.id===e.id);
  const evidence=e.id==="T-CT-09C"||e.id==="T-CT-15B";
  requireThat(route || evidence || patagonia.has(e.id),"Contrat terrestre non classé");
  return {
    id:e.id,name:e.titre||e.etatDeLivraison,state:label(status(e)),
    observed:route?(route.source==="earthV208"?"Chasse V208":"Chasse ou duel dédié"):evidence?"Enquête en temps réel":"Variante de la chasse ultime",
    proof:route?"Définition dans le code":evidence?"Test de simulation dédié":"Fiche de la Bible",
    next:earthNotes[e.id]??"Vérifier l’entrée, les acteurs, le dénouement, le retour et le registre de la même campagne.",
    reference:e.reste, url:route?src(route.source):evidence?earthTest:src("earthDoc")
  };
});
requireThat(earth.length===60 && fieldProfile.every(h=>earth.some(e=>e.id===h.id)) && sources.earthDoc.includes("T-CT-20A"),"Revoir les familles terrestres");
const earthHunts=subset(earth,e=>e.reste?.includes("Chasse, combat et récompenses"));
const ranks = group(missions,m=>m.rang).map(([key,rows])=>({key,...scope(rows)}));
const assigned = new Set(meta.mainPartial);
const opened = row => row.implementation_status === "partially-implemented";
unique(r7,"task_id",246);
unique(cov,"system_id",19);
requireThat(assigned.size === 22 && r7.filter(r=>assigned.has(r.task_id) && opened(r)).length === assigned.size, "Vérifier le relevé main");
requireThat(r7.every(r=>["P0","P1","P2"].includes(r.priority) && (opened(r) || r.implementation_status==="not-implemented")), "Nouveau statut R7 à prendre en compte");
const integration = {"INT-01":"Expédition, piste et secours","INT-02":"Convoi, abordage et poste","INT-03":"Rivalité du PIT et responsabilité"};
const systems = Object.fromEntries(cov.map(c=>[c.system_id,c.title]));
Object.assign(systems,integration);
const details = rows => {
  const total=rows.length, main=subset(rows,r=>assigned.has(r.task_id)), partial=subset(rows,opened);
  return {total,main,partial,delta:partial-main,todo:total-partial,closed:0,rate:pct(partial,total)};
};
const services = Object.entries(systems).map(([key,name])=>{
  const tasks=r7.filter(r=>r.system_id===key);
  requireThat(tasks.length === (key.startsWith("INT")?6:12), "Lot R7 incomplet "+key);
  const levels=["P0","P1","P2"].map(p=>details(tasks.filter(t=>t.priority===p)));
  const pick = [...tasks].sort((a,b)=>a.priority.localeCompare(b.priority) || Number(opened(b))-Number(opened(a)))[0];
  return {key,name,...details(tasks),...Object.fromEntries(levels.map((l,i)=>["p"+i,l.partial+" / "+l.total])),
    next:pick.task_id, work:pick.work, gate:pick.acceptance, levels, url:src("r7")};
});
const priorities=["P0","P1","P2"].map(key=>({key,...details(r7.filter(t=>t.priority===key))}));
const totals = details(r7);
unique(space,"id",146);
const baseline = r=>["TESTE_AUTOMATIQUE","TESTE_NAVIGATEUR_HARNESS"].includes(r.statut);
const evidence = new Map(meta.newEvidence.map(e=>[e.id,e]));
requireThat(evidence.size===meta.newEvidence.length && space.filter(r=>r.statut==="A_FAIRE" && evidence.has(r.id)).length===evidence.size, "Preuves SYS02 non uniques ou cas déjà comptés");
for (const item of evidence.values()) {
  requireThat(/^[0-9a-f]{40}$/.test(item.source) && item.url.startsWith(link+"/actions/runs/") &&
    item.kind && item.note, "Révision ou preuve manquante pour "+item.id);
}
const qualified = r=>baseline(r)||evidence.has(r.id);
const spaceBefore = subset(space,baseline), spaceNow = subset(space,qualified);
const am = unique(amengi.campaigns.flatMap(c=>c.missions.map(m=>m.nativeRuntimeV1)),"id",20);
const homeFiles = [...sources.home.matchAll(/from '\.\.\/data\/quests-v245\/([\w-]+\.json)'/g)].map(m=>m[1]);
const home = unique(homeFiles.flatMap(name=>JSON.parse(read("app/game/data/quests-v245/"+name))),"id",200);
const regional = group(home,q=>q.regionId).map(([key,quests])=>({key,total:quests.length,hunts:subset(quests,q=>q.actionProfile==="hunt"),rests:subset(quests,q=>q.actionProfile==="respite"),steps:quests.reduce((s,q)=>s+q.stages.length,0)}));
const orbitsBySystem = group(unique(orbits.rows,"bodyId",92),o=>o.systemName).map(([key,rows])=>({
  key,sector:rows[0].sectorName,total:rows.length,hunts:subset(rows,r=>r.role==="campaign-hunt"),survey:subset(rows,r=>r.role==="survey-expedition"),orbit:subset(rows,r=>r.role==="orbital-only"),regions:subset(regions.rows,r=>rows.some(b=>b.bodyId===r.bodyId))
}));
requireThat(unique(regions.rows,"id",120).every(r=>orbits.rows.some(b=>b.bodyId===r.bodyId && b.role==="survey-expedition")), "Région hors relevé");
const spritePaths = new Set(sprites.assets.map(a=>a.src));
const clips = mounts.mounts.flatMap(m=>m.clips);
const bodyApproved = subset(pit,p=>p.review?.status==="validated");
const authored = row=>row.sources.length>0;
const sound = audio.entries;
const rtsTotal = Number(sources.war.match(/kind==="rts"\)\.length,(\d+)\)/)?.[1]);
const rtsUnique = Number(sources.rts.match(/WAR_RTS_PHYSICAL_MISSION_IDS_V243\.length, (\d+)/)?.[1]);
requireThat(rtsTotal===24 && rtsUnique===16 && sources.verdant.includes("I-MP-01"),"Vérifier les contrats de modes");
const looks = sources.looks.match(/Les deux dénouements des regards ([\d ,et]+) ont été/);
const readLooks = new Set(looks?.[1].match(/\d+/g)).size;
requireThat(readLooks === 11 && unique(lore.entries,"id",48).every(e=>e.production.runtimeStatus==="audit-only"), "Revoir les preuves");
const metrics = [];
function metric(group,name,value,total,meaning,source) {
  requireThat(Number.isInteger(value)&&value>=0&&value<=total&&paths[source], "Mesure invalide "+name);
  metrics.push({group,name,value,total,rate:pct(value,total),delta:total-value,meaning,source:paths[source],url:src(source)});
}
metric("Inventaire","Lignes raccordées",n,register.length,"Chaque identifiant du 3 décembre compte une fois. Les lots varient en taille. Une ligne raccordée peut avoir des réserves.","inventory");
metric("Inventaire","Missions raccordées",subset(missions,joined),missions.length,"Seul le Temple des Trois Ombres reste partiel. Vérifier la chasse, les animations et le tactile physique.","inventory");
metric("Inventaire","Fiches transverses raccordées",subset(extras,joined),extras.length,"Ces fiches portent aussi sur les options, l’art, les modes et les suites de campagne.","inventory");
metric("R7","Travaux entamés sur main",totals.main,r7.length,"Base "+meta.main.slice(0,8)+". Un travail entamé reste à valider.","r7");
metric("R7","Travaux entamés avec #341",totals.partial,r7.length,"Sept lignes d’abordage avancées, sans changement des critères de clôture.","r7");
metric("R7","Critères entièrement clos",totals.closed,r7.length,"Approfondissements R7 seulement. Le jeu antérieur à R7 est hors de cette mesure.","r7");
metric("Voyages","Scénarios avec preuve dans le registre",spaceBefore,space.length,"Matrice SYS02 R1, modèle et navigateur isolé. Les recettes partielles ne sont pas validées.","space");
if (evidence.size) metric("Voyages","Avec les nouveaux tests SYS02",spaceNow,space.length,"Nouveaux contrôles du modèle, du rendu serveur ou du stockage. Voir chaque preuve dans la feuille Voyages.","space");
metric("Amengi","Adaptations natives",subset(am,m=>m.implemented),am.length,"Les adaptations totalisent "+am.reduce((s,m)=>s+m.objectives.length,0)+" objectifs. Les versions intégrales de la Bible restent à produire.","amengi");
metric("Amengi","Parcours navigateur documentés",subset(am,m=>m.browserFullRouteQualified),am.length,"Les preuves portent sur P01 et A01. Les autres parcours attendent une qualification complète.","amengi");
metric("Quêtes","Derniers Regards relus en navigateur",readLooks,40,"Deux dénouements par enquête relue. Les essais répétés comptent une seule fois.","looks");
metric("Clan","Scénarios RTS avec contrat physique dédié",rtsUnique,rtsTotal,"Les contrats sont distincts des 108 dossiers narratifs, RTS et trimodes. Huit scénarios restent à spécialiser.","rts");
metric("PIT","Packs optionnels sélectionnables",subset(packs.packs,p=>p.selectable),packs.packs.length,"Le catalogue marque le choix possible. Vérifier les licences du joueur et le chargement des packs séparément.","packs");
metric("PIT","Études graphiques validées",bodyApproved,pit.length,"Ce lot de deux combattants ne préjuge pas de la validation de chaque duel.","pit");
metric("Audio","Emplacements avec fichier",subset(sound,authored),sound.length,"Les autres emplacements utilisent "+subset(sound,e=>!authored(e)&&e.fallback==="procedural")+" replis procéduraux et "+subset(sound,e=>!authored(e)&&e.fallback==="silence")+" silences. Un repli peut être volontaire.","audio");
for(const [key,rows] of group(sound,r=>r.category)) metric("Audio",({sfx:"Effets",music:"Musiques",ambience:"Ambiances"})[key],subset(rows,authored),rows.length,"Composante du total audio. Compter les emplacements et conserver les éventuelles prises multiples.","audio");
metric("Direction artistique","Images V16 et V17 approuvées",0,a16.assets.length+a17.assets.length,"Les deux atlas d’abordage attendent une comparaison en mouvement. Une image chargée ne suffit pas.","a16");
metric("Direction artistique","Candidats V5 approuvés à 1:1",subset(lore.entries,e=>!e.production.artReviewRequired),lore.entries.length,"Registre de recherche. Certaines entrées ne sont pas des individus yautja. Aucun déblocage fondé sur une référence seule.","lore");
requireThat([a16,a17].every(m=>m.artisticApproval==="pending-human-review"),"Nouvelle décision artistique à examiner");

const items = [
  ["Monde natal","Quêtes V245",home.length,regional.length+" régions, "+subset(home,q=>q.actionProfile==="hunt")+" chasses et "+subset(home,q=>q.actionProfile==="respite")+" respirations. Les versions V244 ont les mêmes identifiants.","home"],
  ["Carte stellaire","Astres",orbits.rows.length,orbitsBySystem.length+" systèmes et "+orbits.counts.sectors+" secteurs. "+orbits.counts.historicHunts+" chasses historiques, "+orbits.counts.reconnaissanceDestinations+" reconnaissances et "+orbits.counts.orbitalOnly+" astres orbitaux. Une station ou une géante gazeuse n’exige pas un terrain de chasse.","orbits"],
  ["Exploration","Régions",regions.rows.length,regions.counts.worlds+" mondes, "+regions.counts.surfaces+" surfaces, "+regions.counts.interiors+" intérieurs et "+regions.counts.routes+" routes.","regions"],
  ["The Isles","Principales",1+isles.list.length+gray.missions.list.length,"Verdant ouvre la campagne. Les sept autres missions de l’arc et les huit de Grayhaven complètent cette liste.","gray"],
  ["The Isles","Annexes",annex.annexes.length,annex.repeatables.length+" familles répétables suivies à part. Le volume ne mesure pas le multijoueur.","annex"],
  ["Réserve","Secteurs définis",28,"Quatre mondes, huit secteurs antérieurs et vingt ajouts V3. Le test parcourt cinq ajouts par monde.","zones"],
  ["Réserve","Modèles V9",reserve.models.length,"Revue visuelle en attente. Les modèles ne fournissent aucune animation native.","reserve"],
  ["Guerre de clans","Dossiers",108,"Douze campagnes et 48 dossiers narratifs, 24 RTS et 36 trimodes. Un dossier ne valide pas chaque mode.","war"],
  ["PIT","Packs facultatifs",packs.packs.length,"Les deux exceptions au choix dans ce catalogue sont "+packs.packs.filter(p=>!p.selectable).map(p=>p.fighterId).join(" et ")+".","packs"],
  ["Art V85","PNG distincts",spritePaths.size,sprites.assets.length+" entrées de catalogue. Les poses statiques peuvent partager un même PNG. Leur présence ne prouve ni l’animation ni le placement.","sprites"],
  ["Montures","Clips référencés",clips.length,mounts.mounts.length+" montures, "+clips.reduce((s,c)=>s+c.frames.length,0)+" poses. Validation en mouvement encore ouverte.","mounts"],
  ["Langue et culture","Candidats à relire",lore.entries.length,"Séparer l’individu, le clan, l’édition et la morphologie. N’attribuer aucun mot ni glyphe à la langue attestée sans source.","lore"]
].map(([key,title,size,detail,source])=>({key,title,size,detail,source:paths[source],url:src(source)}));
const references = Object.entries(paths).map(([key,path])=>({key,path,url:src(key)}));
metrics.find(r=>r.name==="Travaux entamés sur main").url=link+"/blob/"+meta.main+"/"+paths.r7;
if(evidence.size) metrics.find(r=>r.name==="Avec les nouveaux tests SYS02").url=meta.newEvidence[0].url;
const qaRows=space.map(r=>{
  const proof=evidence.get(r.id);
  return {...r,proof:proof?.kind || (baseline(r)?"Déjà couvert":"Ouvert"),note:proof?.note ?? r.preuve_a_produire,revision:proof?.source??meta.basis,link:proof?.url||src("space"),url:proof?.url||src("space")};
});
const allFiches = register.map(row=>({
  id:row.id,family:areaById.get(row.id),name:row.titre||row.etatDeLivraison||row.id,rank:row.rang??"",state:label(status(row)),
  detail:row.observation??"",remaining:row.reste||"Aucune réserve inscrite dans ce champ. Clôture à vérifier.",url:src("inventory")
}));
const sheets = [];
function sheet(name,title,columns,rows) {
  sheets.push({name,title,columns:columns.map(([key,label,width])=>({key,label,width})),rows});
}
sheet("Bilan","01   /   Indicateurs du jeu · chaque ligne a son propre périmètre",[
  ["group","Domaine",22],["name","Indicateur",40],["value","Constaté",13],["total","Total",12],["rate","Couverture",16],["delta","Écart",10],["meaning","Portée et limite",78],["source","Source",50]
],metrics);
sheet("Contenu","02   /   Contenu répertorié · volumes sans pourcentage d’achèvement",[
  ["key","Mode",25],["title","Unité",28],["size","Nombre",13],["detail","Ce que décrit le catalogue",82],["source","Fichier source",52]
],items);
sheet("Rangs","03   /   Campagne · inventaire du 3 décembre",[
  ["key","Rang",30],["total","Missions",14],["joined","Raccordées",17],["partial","Partielles",16],["rate","Raccordement",20],["notes","Raccordées avec note",28]
],ranks.concat([{key:"Ensemble",...scope(missions)}]));
const summaryColumns=[["key","Lot",15],["total","Total",11],["main","Partiel main",15],["partial","Avec #341",14],["delta","Évolution",13],["todo","À démarrer",16],["closed","Clos",12],["rate","Entamé",14]];
sheet("Priorités","04   /   Approfondissements R7 · aucune ligne P3 dans ce registre",summaryColumns,priorities.concat([{key:"Total",...totals}]));
sheet("Systèmes","05   /   19 systèmes et 3 intégrations · entamé sur total, puis premier critère à vérifier",[
  summaryColumns[0],["name","Système",33],...summaryColumns.slice(1),["p0","P0",11],["p1","P1",11],["p2","P2",11],["next","Identifiant",21],["work","Travail prioritaire",49],["gate","Critère de validation",75]
],services);
sheet("Exigences R7","06   /   Registre R7 · état des deux versions, dépendances et critères",[
  ["task_id","ID source",22],["area","Système",31],["priority","Priorité",11],["base","Main",16],["state","Avec #341",17],["work","Exigence",55],["dependencies","Dépendances",42],["acceptance","Preuve attendue",75],["source_document","Document",48]
],r7.map(t=>({...t,area:systems[t.system_id],base:assigned.has(t.task_id)?"Partiel":"À démarrer",state:opened(t)?"Partiel":"À démarrer",url:link+"/blob/"+meta.basis+"/"+paths.r7.slice(0,paths.r7.lastIndexOf("/")+1)+t.source_document})));
const columns=[["id","Identifiant",28],["name","Intitulé ou livraison",45],["state","État historique",20],["remaining","Réserve consignée ou note",68],["detail","Observation à la date du relevé",90]];
sheet("Missions","07   /   Missions · les fiches décimales conservent leur identité",[columns[0],["rank","Rang",21],...columns.slice(1)],allFiches.slice(0,missions.length));
sheet("Transverses","08   /   Fiches transverses · les identifiants regroupés comptent une fois",[columns[0],["family","Famille du bilan",36],...columns.slice(1)],allFiches.slice(missions.length));
sheet("Voyages","09   /   SYS02 R1 · le registre est conservé, les nouveaux tests figurent séparément",[
  ["id","Scénario",23],["domaine","Domaine",22],["phase","Phase",18],["statut","Matrice d’origine",30],["proof","Couverture",27],["scenario","Situation",48],["attendu","Critère",52],["note","Preuve ou reste à obtenir",69],["revision","Révision",45],["link","Journal ou source",45]
],qaRows);
sheet("Amengi","10   /   Adaptations natives · les chapitres intégraux restent distincts",[
  ["id","ID",17],["title","Mission",44],["levelId","Niveau",32],["num","Objectifs",14],["active","Adaptation",19],["state","Parcours navigateur",25],["resumeMode","Reprise",29]
],am.map(m=>({...m,num:m.objectives.length,active:m.implemented?"Définie":"À produire",state:m.browserFullRouteQualified?"Documenté":"À vérifier",url:src("amengi")})));
sheet("Monde natal","11   /   Quêtes V245 · dix régions",[
  ["key","Région",34],["total","Quêtes",14],["hunts","Chasses",15],["rests","Respirations",18],["steps","Étapes écrites",20]
],regional);
sheet("Systèmes stellaires","12   /   Carte et accès au terrain · les régions sont un niveau de détail des reconnaissances",[
  ["key","Système",32],["sector","Secteur",35],["total","Astres",13],["hunts","Chasses",14],["survey","Reconnaissances",22],["orbit","Orbite seule",18],["regions","Régions",13]
],orbitsBySystem);
sheet("Audio","13   /   Emplacements audio · replis et sources",[
  ["id","Identifiant",40],["category","Catégorie",19],["state","Mode",24],["files","Fichiers",14],["folder","Répertoire",67]
],sound.map(a=>({...a,files:a.sources.length,state:authored(a)?"Fichier":a.fallback==="silence"?"Silence":"Procédural",url:src("audio")})));
sheet("Relecture","14   /   Références V5 · candidats à examiner, sans ajout au canon",[
  ["id","Candidat",24],["name","Nom du dossier",33],["category","Type",26],["priority","Priorité",13],["source","Référence",50],["assetGap","Reste à comparer",70],["state","Vérification",26]
],lore.entries.map(e=>({...e,state:e.production.artReviewRequired?"À relire":"Décision disponible",url:src("lore")})));
sheet("Audit","15   /   Priorités historiques du 9 décembre · vérifier les évolutions ultérieures",[
  ["id","ID",14],["domain","Domaine",37],["status","État du 9 décembre",45],["action","Prochaine étape de l’audit",57],["acceptance","Critère",52],["remaining","Reste consigné",54],["lore","Cohérence culturelle",50]
],sources.audit);
sheet("Historique","16   /   Évolution des 68 missions · les fiches transverses varient en nombre",[
  ["key","Inventaire",19],["size","Fiches",13],["yes","Raccordées",16],["some","Partielles",16],["adjacent","Voisines",14],["none","Sans raccord",17],["rate","Raccordement",18],["cross","Transverses",19],["sha","Révision citée",48]
],origins);
sheet("Branches","17   /   PR ouvertes au relevé · aucune somme des fichiers ni des fonctionnalités",[
  ["id","PR",12],["name","Objet",74],["base","Base",19],["branch","Branche",55],["sha","Tête GitHub",48],["state","État observé",20]
],meta.prs.map(p=>({...p,state:p.draft?"Brouillon":"Ouverte",url:link+"/pull/"+p.id})));
sheet("Sources","18   /   Documents et données · les liens sont figés sur les sources examinées",[
  ["key","Clé",24],["path","Chemin",95],["url","Lien GitHub",85]
],references);
sheet("Familles","19   /   Les fiches transverses regroupées pour ce bilan · chaque identifiant apparaît dans une seule famille",[
  ["key","Famille du bilan",44],["joined","Raccordées",18],["total","Total",14],["rate","Raccordement",20],["partial","Partielles",16],["notes","Avec note parmi les raccordées",30]
],families);
sheet("Terre","20   /   Registre terrestre · les définitions du code ne prouvent pas la victoire",[
  ["id","Contrat",19],["name","Intitulé",42],["state","Relevé du 3 décembre",22],["observed","Parcours concerné",33],["proof","Source du constat",30],["next","À jouer ou vérifier",64],["reference","Réserve historique",60]
],earthRows);
const ui = {
  asOf:meta.asOf, main:meta.main.slice(0,8), basis:meta.basis.slice(0,8),
  indicators:metrics.map(({group,name,value,total,rate,meaning})=>({group,name,value,total,rate,meaning})),
  systems:services.map(({key,name})=>({key,name})),
  tasks:r7.map(r=>[r.task_id,r.system_id,r.priority,opened(r)?"Partiel":"À démarrer",r.work,r.acceptance])
};
const report = {title:"La Longue Chasse · Suivi de production",asOf:meta.asOf,scope:"Campagne, registres techniques et production visuelle",release:"20261214",sheets};
const excel = renderWorkbook(report,{
 applicationName:"Yautja · Suivi de production",
 subtitle:"14 décembre 2026   /   main "+ui.main+"   /   base de travail "+ui.basis+"   /   Ne pas additionner les pourcentages.",
 displayRow:(_sheet,row)=>row,
 styleValue:(v,alternate,k)=>k==="rate"?8:["Raccordé","Documenté","Fichier"].includes(v)?5:v==="Partiel"?6:v==="À démarrer"||v==="À vérifier"?7:alternate?4:0,
 rowLinks:(row,sheet)=>row.url?[{key:sheet.columns[0].key,url:row.url,tooltip:"Ouvrir la source"}]:[],
 maxRowHeight:360,fitToPage:true,compactInlineText:true
});

const lines = [
  "# La Longue Chasse · progression au 14 décembre 2026","",
  "[Télécharger le classeur de "+sheets.length+" feuilles](./PROGRESSION.xlsx) · [Règles de lecture et vérifications](./README.md)","",
  "**"+n+" lignes raccordées sur "+register.length+" ("+pct(n,register.length)+")** dans l’inventaire du 3 décembre. Parmi elles, "+scope(register).notes+" portent encore une note de suivi. Les éléments ont des durées et des coûts différents. Il serait trompeur d’en déduire un pourcentage de finition du jeu.","",
  "Base observée [main "+ui.main+"]("+link+"/tree/"+meta.main+") · [#341 "+ui.basis+"]("+link+"/tree/"+meta.basis+") examinée séparément. Les preuves supplémentaires sont attribuées à leurs révisions. Les lignes de différentes tables peuvent concerner les mêmes éléments.","",
  "## Ce qui progresse dans cette version","",
  "- **Temple des Trois Ombres** · les trois affrontements de la triade avancent en temps réel. L’avertissement est suspendu si le jeu perd le focus. Les acteurs dans la scène de chasse et le téléphone physique restent à qualifier.",
  "- **Abordage** · le chasseur peut déposer un blessé sur un appui stable et revenir le chercher. Seul le retour au sas compte pour l’évacuation.",
  "- **Vaisseau du clan** · les postes de la volière et de la baie de reconnaissance partagent un budget temporaire dans `/dev`. On peut tester les deux ateliers sans engager la campagne.",
  "- **Voyages** · "+spaceNow+" scénarios disposent maintenant d’une preuve sur "+space.length+". Les "+(space.length-spaceNow)+" autres se répartissent entre "+subset(space,r=>r.statut.startsWith("PARTIEL_"))+" cas partiels et "+subset(space,r=>r.statut==="A_FAIRE"&&!evidence.has(r.id))+" cas sans preuve retenue.","",
  "## Évolution de la campagne","",
  "| Relevé | Missions raccordées | Taux | Partielles | Voisines | Sans raccord | Transverses raccordées |",
  "|---|---:|---:|---:|---:|---:|---:|",
  ...origins.map((r,i)=>"| ["+r.key+"]("+src(["prior","inter","inventory"][i])+") | "+r.yes+" / "+r.size+" | "+r.rate+" | "+r.some+" | "+r.adjacent+" | "+r.none+" | "+r.cross+" |"),"",
  "Les trois inventaires suivent 68 missions. Le périmètre des fiches transverses a grandi entre les relevés. Le dernier relevé de campagne précède les changements décrits ici.","",
  "## Mesures par périmètre","",
  "| Mesure | Constat | Taux | Écart au total | Lecture |","|---|---:|---:|---:|---|",
  ...metrics.map(r=>"| ["+r.name+"]("+r.url+") | "+r.value+" / "+r.total+" | "+r.rate+" | "+r.delta+" | "+r.meaning+" |"),"",
  "## Campagne par rang","","| Rang | Raccordées | Partiel | Taux | Avec note parmi les raccordées |","|---|---:|---:|---:|---:|",
  ...ranks.map(r=>"| "+r.key+" | "+r.joined+" / "+r.total+" | "+r.partial+" | "+r.rate+" | "+r.notes+" |"),"",
  "## Fiches transverses par famille","",
  "Les "+families.length+" familles ci-dessous servent à lire le relevé du 3 décembre. Elles ne modifient pas les statuts de la Bible. Chaque identifiant compte une seule fois. Le rattachement complet d’une famille peut encore laisser des réserves.","",
  "| Famille | Raccordées | Partielles | Taux | Avec note parmi les raccordées |","|---|---:|---:|---:|---:|",
  ...families.map(r=>"| "+r.key+" | "+r.joined+" / "+r.total+" | "+r.partial+" | "+r.rate+" | "+r.notes+" |"),"",
  "À la date du relevé, les contrats terrestres T-CT représentaient **"+subset(earth,e=>!joined(e))+" des "+scope(extras).partial+" fiches transverses partielles**. Parmi eux, "+earthHunts+" demandaient encore le raccord de la chasse, de l’affrontement et des récompenses. Le terrain pouvait déjà être accessible. Il faut rejouer le trajet et le retour avant toute clôture.","",
  "### Contrats terrestres au 14 décembre","",
  "**"+fieldProfile.length+" sur "+earth.length+"** ont une définition de chasse ou de duel dédiée sur la branche examinée. On trouve "+subset(fieldProfile,r=>r.source==="earthV208")+" entrées dans les [fiches V208]("+src("earthV208")+") et "+subset(fieldProfile,r=>r.source==="earthOther")+" autres [identifiants de chasse]("+src("earthOther")+"). Une définition ne prouve ni le dénouement ni l’écriture du retour.","",
  "Dans les [deux enquêtes en temps réel]("+earthTest+"), la mine ARGOS (09C) et les gravures du Mustang (15B), la preuve doit être récupérée au bon moment avant le départ de la navette. La paroi et Hanne Lund restent intactes. Les tests placent le chasseur aux repères, sans certifier le trajet à pied.","",
  "Les [quatre variantes de Patagonie]("+src("earthDoc")+") 20A, 20B, 20C et 20E exigent une vérification distincte des conditions de partie, du duel ou de la chasse libre. La variante 20D figure déjà dans les 54 définitions.","",
  "## Approfondissements par priorité","","| Niveau | Exigences | Partielles sur main | Avec #341 | À démarrer | Closes |","|---|---:|---:|---:|---:|---:|",
  ...priorities.map(r=>"| "+r.key+" | "+r.total+" | "+r.main+" | "+r.partial+" | "+r.todo+" | "+r.closed+" |"),"",
  "Le registre R7 ne prévoit aucune ligne P3. Un zéro ici indique l’absence de preuve pour cette extension. Un système de base peut déjà être jouable.","",
  "## Les 19 systèmes et les trois opérations transversales","","| Lot | Entamé avec #341 | P0 | P1 | P2 | Premier travail à vérifier |","|---|---:|---:|---:|---:|---|",
  ...services.map(s=>"| "+s.key+" · "+s.name+" | "+s.partial+" / "+s.total+" | "+s.p0+" | "+s.p1+" | "+s.p2+" | "+s.next+" · "+s.work.replaceAll("|","/")+" |"),"",
  "## Nouveaux contrôles de voyage","",
  "Sur les "+space.length+" scénarios, "+spaceBefore+" disposaient déjà d’une preuve dans le registre. Les "+evidence.size+" nouveaux cas portent le cumul à "+spaceNow+". Les sept recettes partielles restent à part. Le journal d’origine reste inchangé.","",
  ...meta.newEvidence.map(e=>"- ["+e.id+"]("+e.url+") · "+e.note+" ("+e.kind+")"),"",
  "## Volumes complémentaires","","| Périmètre | Nombre | Portée |","|---|---:|---|",
  ...items.map(r=>"| ["+r.key+" · "+r.title+"]("+r.url+") | "+r.size+" | "+r.detail+" |"),""
];
const generated = {
  "app/dev/progress-20261214.json":JSON.stringify(ui)+"\n",
  "production/progression-20261214/BILAN.md":lines.join("\n"),
  "production/progression-20261214/PROGRESSION.xlsx":excel
};
const args = process.argv.slice(2);
requireThat(args.length===1 && ["--write","--check"].includes(args[0]), "Utiliser --check ou --write");
for(const [path,result] of Object.entries(generated)) {
  const file=new URL(path,root);
  if (args[0]==="--write") writeFileSync(file,result);
  else requireThat(readFileSync(file).equals(Buffer.from(result)), "Régénérer "+path);
}
console.log(JSON.stringify({sheets:sheets.length,scenarios:spaceNow,inputs:register.length,systems:services.length,bytes:excel.length}));
