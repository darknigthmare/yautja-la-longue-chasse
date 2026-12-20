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
  "earthDoc": "docs/campagne/TERRE_FICHES_MISSIONS_20261122.md",
  "memories": "app/game/data/lastLooks.json",
  "oldMemories": "app/game/data/lastLooksOriginal.json",
  "homeQA": "docs/qa/homeworld-v245/verification-summary.json",
  "worldV2": "docs/campagne/planetes-vivantes-20261210/native-scene-validation-v2.json",
  "worldV4": "docs/campagne/planetes-vivantes-20261210/v4/validation-20261211/native/report.json",
  "mandates": "app/game/clanWarBibleV6Source.json",
  "clanAudit": "docs/clan-war-rts-bible-audit-v243.md",
  "earthQA": "tests/earth-evidence-native-v1.test.mjs",
  "memoryQA": "scripts/qa-last-looks-archive-20261214.mjs",
  "worldQA": "tests/planetary-native-fauna-v4.test.mjs",
  "mandateQA": "tests/clan-war-rts-mandate-preview.test.mjs",
  "amengiQA": "scripts/qa-amengi-native-v1.mjs",
  "voyageQA": "tests/space-route-progress-sys02.test.mjs",
  "memoryPanel": "app/game/LastLooksPanel.tsx",
  "clanBrowser": "scripts/qa-clan-mandates-20261214.mjs",
  "planetBrowser": "tests/planetary-campaign-access-v1.test.mjs",
  "isleLiving": "app/game/data/islesLivingWorldV1.json",
  "islePlaces": "app/game/data/islesBuiltPlacesV1.json",
  "isleFurniture": "app/game/data/islesLieuxMobilierV1.json",
  "islePerches": "app/game/data/islesVerticaliteV1.json",
  "isleClimb": "production/qa/evidence/isles-verticalite-20261214/review.json",
  "atlasFrames": "production/qa/evidence/atlas-stellaire-aaa-20261215/report-etiquettes.json",
  "atlasTest": "scripts/qa-atlas-stellaire-aaa-20261215.mjs",
  "templeRoute": "app/game/systems/firstHuntSoloV70.ts",
  "templeActors": "tests/temple-actors-m017.test.mjs",
  "templeMobile": "scripts/qa-temple-mobile-m017.mjs",
  "amengiJournal": "tests/amengi-campaign-save-v1.test.mjs",
  "homeField": "tests/homeworld-quests-v245.test.mjs",
  "orbitField": "tests/orbital-signals-v175.test.mjs",
  "orbitBrowser": "scripts/qa-orbital-signals-v175-browser.mjs",
  "guided": "app/dev/guided-routes.tsx",
  "selector": "app/game/hunterAppearanceControlsV178.ts",
  "field": "app/game/systems/clanWarRtsFieldPlansV244.ts",
  "plates": "app/game/systems/lastLooksPlates.ts",
  "fieldQA": "tests/clan-war-rts-field-missions-v244.test.mjs",
  "guardQA": "tests/space-route-guards-sys02.test.mjs",
  "pitQA": "tests/pit-pack-sector-links.test.mjs",
  "audioQA": "scripts/qa-dev-audio-20261220.mjs",
  "platesQA": "scripts/qa-last-looks-plates.mjs",
  "artIndex": "app/dev/bible-art-candidates.json"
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
const src = key => link + "/blob/" + (meta.checks[key]?.source ?? meta.observed) + "/" + paths[key];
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
    proof:route?"Définition dans le code":evidence?"Trajet continu dans le moteur":"Fiche de la Bible",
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
requireThat(assigned.size === 29 && r7.filter(r=>assigned.has(r.task_id) && opened(r)).length === assigned.size, "Vérifier le relevé main");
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
requireThat(evidence.size===meta.newEvidence.length && space.filter(r=>!baseline(r) && evidence.has(r.id)).length===evidence.size, "Preuves SYS02 non uniques ou cas déjà comptés");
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
const priorRts = Number(sources.rts.match(/WAR_RTS_PHYSICAL_MISSION_IDS_V243\.length, (\d+)/)?.[1]);
requireThat(rtsTotal===24 && priorRts===16 && sources.verdant.includes("I-MP-01"),"Vérifier les contrats de modes");
const fieldIds = new Set([...sources.field.matchAll(/^  "(W3-RTS\d\d)": \{/gm)].map(m=>m[1]));
const rtsUnique = priorRts+fieldIds.size;
const looks = sources.looks.match(/Les deux dénouements des regards ([\d ,et]+) ont été/);
const readLooks = new Set(looks?.[1].match(/\d+/g)).size;
requireThat(readLooks === 11 && unique(lore.entries,"id",48).every(e=>e.production.runtimeStatus==="audit-only"), "Revoir les preuves");
const {homeQA,worldV2,worldV4,memories,oldMemories,mandates,clanAudit} = sources;
const proofLink = key => {
  const {run,job,source} = meta.checks[key];
  requireThat(Number.isSafeInteger(run) && Number.isSafeInteger(job) && /^[a-f0-9]{40}$/.test(source), "Journal absent pour "+key);
  return link+"/actions/runs/"+run+"/job/"+job;
};
const receiptLink = ({run,job,source}) => {
  requireThat(Number.isSafeInteger(run) && Number.isSafeInteger(job) && /^[a-f0-9]{40}$/.test(source), "Justificatif sans révision");
  return link+"/actions/runs/"+run+"/job/"+job;
};
const episodes = new Map(unique(meta.chapters,"targetKey",17).map(e => [e.targetKey,e]));
for (const [key,e] of episodes) {
  const chapter = am.find(m=>m.id===key);
  requireThat(chapter && !chapter.browserFullRouteQualified && key!=="AME-P-M02" && e.reload && e.elapsed>0 &&
    !e.prepared.includes(key) && JSON.stringify(e.objectives)===JSON.stringify(chapter.objectives.map(o=>o.id)), "Revoir le trajet "+key);
}
const episode = m => episodes.get(m.id);
const documented = m => m.browserFullRouteQualified || (m.id==="AME-P-M02" && !!meta.checks.amengiQA) || !!episode(m);
const objectiveCount = rows => rows.reduce((n,m)=>n+m.objectives.length,0);
const completedAm = am.filter(documented);
const chapterLink = m => episode(m) ? receiptLink(episode(m)) : m.browserFullRouteQualified || !documented(m) ? src("amengi") : proofLink("amengiQA");
const illustrated = sources.plates.match(/const recordings = new Set\(\[([^\]]+)\]/)?.[1].match(/regard-\d+/g) ?? [];
const plateDetails = [...sources.plates.matchAll(/^  "(regard-\d+)": \[/gm)].map(m=>m[1]);
requireThat(sources.memoryPanel.includes("lastLookPlate(quest, frame)") && plateDetails.length === 34 && memories.every(q=>illustrated.includes(q.id) || plateDetails.includes(q.id)), "Répartition des Regards");
requireThat(new Set(illustrated).size===6 && illustrated.length===6 && illustrated.every(id=>memories.some(q=>q.id===id)), "Revoir les images du lecteur");
const chronicle = {homeworld:"Monde natal",earth:"Terre",reserve:"Réserve",ship:"Vaisseau de clan",warp:"Warp",pit:"The PIT",clan:"Guerre des clans",temple:"Temple"};
const earlier = new Set(unique(oldMemories,"id",9).map(q=>q.id));
const recent = new Set(looks[1].match(/\d+/g).map(num=>"regard-"+num));
requireThat(unique(memories,"id",40).every(q=>q.steps.length===3&&q.memory.length===3&&q.endings.length===2&&chronicle[q.sector])
  && sources.looks.includes("Les 80 dénouements ont également été parcourus au clavier")
  && [...earlier,...recent].every(id=>memories.some(q=>q.id===id)), "Relire les versions des souvenirs");
const cycles = group(memories,q=>q.sector).map(([key,quests])=>({
  key:chronicle[key],count:quests.length,fragments:quests.reduce((n,q)=>n+q.memory.length,0),
  total:quests.reduce((n,q)=>n+q.endings.length,0),legacy:subset(quests,q=>earlier.has(q.id)),
  revised:subset(quests,q=>recent.has(q.id)),url:proofLink("memoryQA")
}));
const pilots = new Map(unique(meta.pilots,"id").map(p=>[p.id,p]));
const setbacks = new Map(unique(meta.unresolved,"id").map(p=>[p.id,p]));
const routesHome = home.map(q=>{
  const pilot = pilots.get(q.id), loss = setbacks.get(q.id);
  const historic = q.title===homeQA.nativeRoute.nativeQuest;
  if (pilot) requireThat(!loss && pilot.success && pilot.saved && pilot.duplicateRefused &&
    pilot.acts===pilot.expectedActs && pilot.region===q.regionId && pilot.profile===q.actionProfile &&
    pilot.health>0 && pilot.ticks>0 && pilot.distance>0, "Trajet incomplet ou double comptage "+q.id);
  return {
    key:q.id,region:q.regionId,title:q.title,arc:q.arc?.title||"Indépendante",stage:q.stages.length,
    type:q.actionProfile==="hunt"?"Chasse":"Respiration",route:!!pilot,
    state:pilot?"Documenté":loss?"À rejouer":"À vérifier",
    url:pilot||loss?receiptLink(pilot||loss):historic?src("homeQA"):src("home"),
    ticks:pilot?.ticks??"",note:loss?.note??(pilot?"Retour sauvegardé, second crédit refusé":"")
  };
});
const returnStats = regional.map(region=>{
  const played = meta.pilots.filter(q=>q.region===region.key);
  return {...region,returned:played.length,left:region.total-played.length,acts:played.reduce((n,q)=>n+q.acts,0),
    prepared:subset(played,q=>q.preparedPrerequisites.length>0),introductions:played.reduce((n,q)=>n+(q.introductions?.length??0),0),
    replayed:subset(played,q=>meta.regressions.some(row=>row.id===q.id))};
});
requireThat(returnStats.reduce((n,r)=>n+r.returned,0)===pilots.size&&returnStats.every(r=>r.left>=0),"Vérifier le total des retours par région");
requireThat(meta.attempts.every(t=>!t.success || (t.acts===t.expectedActs && t.saved && t.duplicateRefused)) &&
  new Set(meta.attempts.filter(t=>t.success).map(t=>t.id)).size===pilots.size &&
  meta.attempts.filter(t=>!t.success).length===meta.regressions.length,"Vérifier toutes les tentatives enregistrées");
const checkHome = homeQA.catalogue;
requireThat(homeQA.status==="passed-scoped"&&home.length===checkHome.quests && subset(routesHome,q=>q.route)===pilots.size && pilots.size+setbacks.size<=home.length &&
  regional.reduce((n,r)=>n+r.steps,0)===checkHome.stages && checkHome.decisions*2===checkHome.alternatives,"Recouper les quêtes V245");
const generic = new Map([...clanAudit.matchAll(/^\| (RTS\d\d),[^|]+\| MAP\d+ \| ([^|]+) \| Reste générique/gm)].map(m=>["W3-"+m[1],m[2].trim()]));
requireThat(generic.size===8 && [...generic.keys()].every(id=>fieldIds.has(id)), "Les contrats V244 remplacent les huit mandats historiques");
const contracts = unique(mandates.entries.filter(e=>/^W3-RTS\d\d$/.test(e.id)),"id",rtsTotal).map(e=>{
  const field = c => e.fields.find(f=>f.column===c)?.value;
  requireThat(field("C") && field("D") && field("E"), "Mandat incomplet "+e.id);
  return {key:e.id,map:field("C"),rank:field("D"),name:e.title,goal:field("E"),
    state:"Dédié",gate:fieldIds.has(e.id)?"V244 · Deux choix parcourus dans le moteur. Vérifier la lisibilité en situation.":"Rejouer les deux issues et la reprise aux commandes.",
    url:fieldIds.has(e.id)?src("field"):src("clanAudit")};
});
requireThat(rtsTotal===rtsUnique && rtsTotal-generic.size===priorRts && subset(contracts,c=>c.state==="Dédié")===rtsUnique,"Vérifier la liste de contrats");
const survey = orbits.rows.filter(o=>o.role==="survey-expedition");
const checksByWorld = unique(meta.survey,"bodyId",survey.length);
const expeditions = survey.map(body=>{
  const check=checksByWorld.find(r=>r.bodyId===body.bodyId);
  const known=regions.rows.filter(r=>r.bodyId===body.bodyId);
  requireThat(check && known.length===3 && body.routes.length===2,"Monde sans preuve "+body.bodyId);
  const attempts = known.flatMap(region=>body.routes.map(route=>{
    const code=region.index+"-"+route.id;
    const failure=check.failed.find(f=>f.regionId===region.id && f.routeId===route.id);
    const success=check.confirmed.includes(code), blocked=check.skipped.includes(code);
    requireThat(Number(success)+Number(!!failure)+Number(blocked)===1,"État manquant ou ambigu pour "+region.id+" "+route.id);
    return {key:region.id,body:body.name,system:body.systemName,place:region.name,path:route.id==="low"?region.lowRoute:region.highRoute,
      lane:route.id==="low"?"Basse":"Haute",state:success?"Extraction":blocked?"Prérequis bloqué":"Échec",
      gate:failure?.stage??(blocked?"Reprendre la région précédente":"Retour et écriture contrôlés"),url:proofLink("worldQA")};
  }));
  requireThat(check.confirmed.length+check.failed.length+check.skipped.length===attempts.length,"Doublon de voie "+body.name);
  return {key:body.name,system:body.systemName,sector:body.sectorName,terrain:body.terrain,total:attempts.length,
    value:check.confirmed.length,fail:check.failed.length,blocked:check.skipped.length,attempts,url:proofLink("worldQA")};
});
const journeys=expeditions.flatMap(e=>e.attempts);
const extracted=subset(journeys,j=>j.state==="Extraction");
const coveredWorlds=subset(expeditions,w=>w.value===w.total);
requireThat(journeys.length===worldV2.attemptedApproaches && worldV2.success && worldV4.success &&
  extracted===meta.worldTotals.completedApproaches && coveredWorlds===meta.worldTotals.worldsWithAllRequestedRoutes &&
  !meta.worldTotals.unaccountedApproaches, "Résultats V4 incohérents");

const metrics = [];
function metric(group,name,value,total,meaning,source) {
  requireThat(Number.isInteger(value)&&value>=0&&value<=total&&paths[source], "Mesure invalide "+name);
  metrics.push({group,name,value,total,rate:pct(value,total),delta:total-value,meaning,source:paths[source],url:meta.checks[source]?proofLink(source):src(source)});
}
metric("Inventaire","Lignes raccordées",n,register.length,"Chaque identifiant du 3 décembre compte une fois. Les lots varient en taille. Une ligne raccordée peut avoir des réserves.","inventory");
metric("Inventaire","Missions raccordées",subset(missions,joined),missions.length,"Seul le Temple des Trois Ombres reste partiel. Vérifier la chasse, les animations et le tactile physique.","inventory");
metric("Inventaire","Fiches transverses raccordées",subset(extras,joined),extras.length,"Ces fiches portent aussi sur les options, l’art, les modes et les suites de campagne.","inventory");
metric("R7","Travaux entamés sur main",totals.main,r7.length,"Base "+meta.main.slice(0,8)+". Un travail entamé reste à valider.","r7");
metric("R7","Travaux entamés au relevé",totals.partial,r7.length,"Le classement de chaque ligne vient du registre. Les essais sont présentés séparément.","r7");
metric("R7","Critères entièrement clos",totals.closed,r7.length,"Approfondissements R7 seulement. Le jeu antérieur à R7 est hors de cette mesure.","r7");
metric("Voyages","Scénarios avec preuve dans le registre",spaceBefore,space.length,"Matrice SYS02 R1, modèle et navigateur isolé. Les recettes partielles ne sont pas validées.","space");
if (evidence.size) metric("Voyages","Avec les nouveaux tests SYS02",spaceNow,space.length,"Contrôles du modèle, du stockage, du rendu serveur et de Chromium. Voir chaque preuve dans la feuille Voyages.","space");
metric("Amengi","Adaptations natives",subset(am,m=>m.implemented),am.length,"Les adaptations totalisent "+am.reduce((s,m)=>s+m.objectives.length,0)+" objectifs. Les versions intégrales de la Bible restent à produire.","amengi");
metric("Amengi","Parcours documentés jusqu’au retour",completedAm.length,am.length,"P01 et A01 sont déjà documentés."+(meta.checks.amengiQA?" P02 suit P01 dans Chromium. Les 17 autres trajets ont des prérequis préparés et une reprise vérifiée.":" Les autres chapitres restent à parcourir."),"amengi");
metric("Amengi","Objectifs des parcours documentés",objectiveCount(completedAm),objectiveCount(am),"Seuls les objectifs des chapitres parcourus en entier sont comptés, extraction comprise.","amengi");
const objectiveTypes = rows=>new Set(rows.flatMap(r=>r.objectives.map(o=>o.kind)));
metric("Amengi","Types d’objectifs des parcours documentés",objectiveTypes(completedAm).size,objectiveTypes(am).size,"Une famille est couverte si au moins une mission parcourue la contient. Les variantes d’un même objectif restent à vérifier séparément.","amengi");
metric("Monde natal","Quêtes documentées aux commandes",subset(routesHome,q=>q.route),home.length,"Une issue par quête traversée, avec retour au hall, sauvegarde et refus du doublon. Les prérequis sont préparés pour "+subset(meta.pilots,p=>p.preparedPrerequisites.length>0)+" départs. Le parcours historique reste exclu du calcul.","homeField");
metric("Monde natal","Branches de décision auditées",checkHome.auditedPaths,checkHome.alternatives,"Contrôle des "+checkHome.decisions+" décisions du catalogue. Ne garantit pas l’accès physique à tous les lieux.","homeQA");
metric("Quêtes","Dénouements du cycle historique au clavier",80,80,"Campagne antérieure à 390 et 1 250 px. La série plus récente porte sur "+readLooks+" quêtes, dont certaines ont été réécrites.","looks");
metric("Quêtes","Dénouements actuels relus au mémorial",cycles.reduce((n,r)=>n+r.total,0),80,"Chronique isolée dans Chromium, première issue à 390 px, seconde à 1 280 px. Registres préparés, sans rejouer les quêtes.","memoryQA");
metric("Quêtes","Anciens témoignages préservés en lecture",earlier.size,oldMemories.length,"Vérification du titre et de la première issue dans les sauvegardes antérieures aux neuf réécritures.","memoryQA");
metric("Quêtes","Souvenirs avec trois images originales",illustrated.length,memories.length,"Six triptyques. Les autres dossiers utilisent des repères contextuels et des détails du récit.","plates");
metric("Quêtes","Dossiers avec repères ou images",illustrated.length+plateDetails.length,memories.length,"Images pour les six récits illustrés. Les autres utilisent des repères de lieu et des passages du récit sans inventer la vue du porteur.","plates");
metric("Terre","Enquêtes à pied dans le moteur",2,2,"ARGOS et Mustang. Commandes simulées de l’insertion au retour, sans repositionner le chasseur. Les autres contrats terrestres sont hors de ce test.","earthQA");
metric("Exploration","Approches du relevé V2",worldV2.completedApproaches,worldV2.attemptedApproaches,"Essai historique de parcours et de reprise. Chaque voie est reprise séparément pour les contacts V4.","worldV2");
metric("Exploration","Extractions V4 avec retour enregistré",extracted,journeys.length,"Voies haute et basse sur trois régions par monde. Le premier relevé V4 testait "+worldV4.completedApproaches+" approches. Commandes du moteur, stockage en mémoire et départs reproductibles.","worldQA");
metric("Exploration","Mondes avec six retours V4",coveredWorlds,expeditions.length,"Un seul échec suffit à laisser le monde ouvert. Les menus orbitaux, le tactile et la fidélité visuelle demandent des essais distincts.","worldQA");
metric("Clan","Fiches de mandat consultables",contracts.length,rtsTotal,"Aperçu de la carte, du rang et de l’objectif. La préparation du mandat ne se déclenche pas à la sélection.","mandateQA");
for (const [rank,list] of group(contracts,c=>c.rank)) metric("Clan","Contrats dédiés · "+rank,subset(list,c=>c.state==="Dédié"),list.length,"Seuls les contrats en jeu sont comptés. Comparer les deux choix en situation.","field");
metric("Clan","Scénarios RTS avec contrat physique dédié",rtsUnique,rtsTotal,"Les contrats sont distincts des 108 dossiers narratifs, RTS et trimodes. V244 spécialise les huit derniers contrats. Il reste à comparer les deux choix de chacun à l’écran.","field");
metric("PIT","Combattants standards des packs",subset(packs.packs,p=>p.role==="fighter" && p.selectable),packs.packs.length,"Deux boss complètent le catalogue. En défi, il faut les affronter. Le versus libre les autorise comme combattants.","packs");
const bosses = packs.packs.filter(p=>p.role==="boss");
const sectors = packs.packs.flatMap(p=>p.stageIds);
requireThat(bosses.length===2 && bosses.every(p=>!p.selectable) && new Set(sectors).size===sectors.length,
  "Vérifier la répartition des boss et des secteurs");
metric("PIT","Packs avec secteur propre",subset(packs.packs,p=>p.stageIds.length>0),packs.packs.length,sectors.length+" secteurs et "+packs.packs.flatMap(p=>p.challenges).length+" défis inscrits au catalogue. Le test d’accès cible un combattant et les deux boss.","packs");
metric("PIT","Études graphiques validées",bodyApproved,pit.length,"Ce lot de deux combattants ne préjuge pas de la validation de chaque duel.","pit");
metric("Audio","Emplacements avec fichier",subset(sound,authored),sound.length,"Fichiers déclarés et décodés dans Chromium. Le mixage en jeu, la spatialisation et la fidélité artistique restent à écouter.","audio");
if(meta.checks.amengiQA) for(const row of metrics.filter(r=>r.group==="Amengi" && !r.name.startsWith("Adaptations"))) row.url=proofLink("amengiQA");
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
  ["PIT","Packs facultatifs",packs.packs.length,"Les boss à affronter en défi sont "+packs.packs.filter(p=>!p.selectable).map(p=>p.fighterId).join(" et ")+".","packs"],
  ["Art V85","PNG distincts",spritePaths.size,sprites.assets.length+" entrées de catalogue. Les poses statiques peuvent partager un même PNG. Leur présence ne prouve ni l’animation ni le placement.","sprites"],
  ["Montures","Clips référencés",clips.length,mounts.mounts.length+" montures, "+clips.reduce((s,c)=>s+c.frames.length,0)+" poses. Validation en mouvement encore ouverte.","mounts"],
  ["Langue et culture","Candidats à relire",lore.entries.length,"Séparer l’individu, le clan, l’édition et la morphologie. N’attribuer aucun mot ni glyphe à la langue attestée sans source.","lore"]
].map(([key,title,size,detail,source])=>({key,title,size,detail,source:paths[source],url:src(source)}));
const references = Object.entries(paths).map(([key,path])=>({key,path,url:src(key)}));
metrics.find(r=>r.name==="Travaux entamés sur main").url=link+"/blob/"+meta.main+"/"+paths.r7;
if(evidence.size) metrics.find(r=>r.name==="Avec les nouveaux tests SYS02").url=proofLink("guardQA");
const qaRows=space.map(r=>{
  const partial=meta.additionalTravel.find(t=>!t.credit&&t.id===r.id);
  const proof=evidence.get(r.id) || (partial && {...partial,kind:"Partiel",url:receiptLink(partial)});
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
const summaryColumns=[["key","Lot",15],["total","Total",11],["main","Partiel main",15],["partial","Au relevé",14],["delta","Évolution",13],["todo","À démarrer",16],["closed","Clos",12],["rate","Entamé",14]];
sheet("Priorités","04   /   Approfondissements R7 · aucune ligne P3 dans ce registre",summaryColumns,priorities.concat([{key:"Total",...totals}]));
sheet("Systèmes","05   /   19 systèmes et 3 intégrations · entamé sur total, puis premier critère à vérifier",[
  summaryColumns[0],["name","Système",33],...summaryColumns.slice(1),["p0","P0",11],["p1","P1",11],["p2","P2",11],["next","Identifiant",21],["work","Travail prioritaire",49],["gate","Critère de validation",75]
],services);
sheet("Exigences R7","06   /   Registre R7 · état des deux versions, dépendances et critères",[
  ["task_id","ID source",22],["area","Système",31],["priority","Priorité",11],["base","Main",16],["state","Au relevé",17],["work","Exigence",55],["dependencies","Dépendances",42],["acceptance","Preuve attendue",75],["source_document","Document",48]
],r7.map(t=>({...t,area:systems[t.system_id],base:assigned.has(t.task_id)?"Partiel":"À démarrer",state:opened(t)?"Partiel":"À démarrer",url:link+"/blob/"+meta.basis+"/"+paths.r7.slice(0,paths.r7.lastIndexOf("/")+1)+t.source_document})));
const columns=[["id","Identifiant",28],["name","Intitulé ou livraison",45],["state","État historique",20],["remaining","Réserve consignée ou note",68],["detail","Observation à la date du relevé",90]];
sheet("Missions","07   /   Missions · les fiches décimales conservent leur identité",[columns[0],["rank","Rang",21],...columns.slice(1)],allFiches.slice(0,missions.length));
sheet("Transverses","08   /   Fiches transverses · les identifiants regroupés comptent une fois",[columns[0],["family","Famille du bilan",36],...columns.slice(1)],allFiches.slice(missions.length));
sheet("Voyages","09   /   SYS02 R1 · le registre est conservé, les nouveaux tests figurent séparément",[
  ["id","Scénario",23],["domaine","Domaine",22],["phase","Phase",18],["statut","Matrice d’origine",30],["proof","Couverture",27],["scenario","Situation",48],["attendu","Critère",52],["note","Preuve ou reste à obtenir",69],["revision","Révision",45],["link","Journal ou source",45]
],qaRows);
sheet("Amengi","10   /   Adaptations natives · les chapitres intégraux restent distincts",[
  ["id","ID",17],["title","Mission",44],["levelId","Niveau",32],["num","Objectifs",14],["active","Adaptation",19],["state","Parcours navigateur",25],["resumeMode","Reprise",29],["admission","Conditions",45]
],am.map(m=>({...m,num:m.objectives.length,active:m.implemented?"Définie":"À produire",state:documented(m)?"Documenté":"À vérifier",url:chapterLink(m),admission:episode(m)?"Prérequis préparés, reprise après extraction":m.browserFullRouteQualified?"Fiche native":"Enchaînement P01 puis P02"})));
sheet("Monde natal","11   /   Quêtes V245 · dix régions",[
  ["key","Région",34],["total","Quêtes",14],["hunts","Chasses",15],["rests","Respirations",18],["steps","Étapes écrites",20],
  ["returned","Retours",14],["left","À jouer",14],["acts","Actes joués",17],["prepared","Départs préparés",22],["introductions","Dialogues annexes",22],["replayed","Après reprise",20]
],returnStats);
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
sheet("Branches","17   /   PR examinées jusqu’au 20 décembre · aucune somme des fichiers ni des fonctionnalités",[
  ["id","PR",12],["name","Objet",74],["base","Base",19],["branch","Branche",55],["sha","Tête GitHub",48],["state","État observé",20]
],meta.prs.map(p=>({...p,state:p.result??(p.draft?"Brouillon":"Ouverte"),url:link+"/pull/"+p.id})));
sheet("Sources","18   /   Documents et données · les liens sont figés sur les sources examinées",[
  ["key","Clé",24],["path","Chemin",95],["url","Lien GitHub",85]
],references);
sheet("Familles","19   /   Les fiches transverses regroupées pour ce bilan · chaque identifiant apparaît dans une seule famille",[
  ["key","Famille du bilan",44],["joined","Raccordées",18],["total","Total",14],["rate","Raccordement",20],["partial","Partielles",16],["notes","Avec note parmi les raccordées",30]
],families);
sheet("Terre","20   /   Registre terrestre · les définitions du code ne prouvent pas la victoire",[
  ["id","Contrat",19],["name","Intitulé",42],["state","Relevé du 3 décembre",22],["observed","Parcours concerné",33],["proof","Source du constat",30],["next","À jouer ou vérifier",64],["reference","Réserve historique",60]
],earthRows);
sheet("Regards","21   /   Mémorial · deux issues relues par dossier actuel, une par dossier ancien",[
  ["key","Secteur",27],["count","Quêtes",14],["fragments","Fragments",17],["total","Issues relues",18],["legacy","Dossiers anciens",23],["revised","Dernière série historique",34]
],cycles);
sheet("Mandats","22   /   RTS · mandat consultable et contrat physique sont deux contrôles distincts",[
  ["key","Mandat",18],["name","Intitulé",40],["map","Carte",19],["rank","Rang",17],["goal","Objectif du mandat",62],["state","Contrat",18],["gate","À construire ou à éprouver",67]
],contracts);
sheet("Mondes","23   /   Reconnaissance · trois régions, deux voies, une extraction enregistrée par approche",[
  ["key","Monde",26],["system","Système",30],["sector","Secteur",32],["terrain","Terrain",17],["value","Retours",15],["total","Voies",12],["fail","Échecs",13],["blocked","Bloquées",15]
],expeditions);
sheet("Trajets V4","24   /   Résultats du moteur · départs déterministes et stockage en mémoire",[
  ["key","Région",39],["body","Monde",27],["place","Lieu",47],["lane","Voie",13],["path","Approche",48],["state","Résultat",22],["gate","Étape vérifiée ou bloquée",40]
],journeys);
sheet("Quêtes V245","25   /   Parcours jusqu’au retour · preuve initiale et essais supplémentaires dans le moteur",[
  ["key","Quête",35],["region","Région",24],["title","Titre",48],["arc","Arc",42],["type","Profil",20],["stage","Étapes",14],["state","Aux commandes",23],["ticks","Pas moteur",16],["note","Contrôle",65]
],routesHome);
const evolution = [
  ["Voyages","Scénarios SYS02 documentés",119,spaceNow,space.length,"guardQA","Une preuve par cas couvert. Les essais partiels restent dans la liste des travaux ouverts."],
  ["Monde natal","Quêtes V245 avec retour",200,subset(routesHome,r=>r.route),home.length,"homeField","Tous les trajets retenus se terminent au hall avec sauvegarde et refus d’un second crédit."],
  ["Amengi","Missions documentées jusqu’au retour",20,completedAm.length,am.length,"amengiJournal","Dix-sept trajets sont isolés. Un parcours continu de toute la campagne reste à vérifier."],
  ["Exploration","Approches distinctes avec extraction V4",240,extracted,journeys.length,"worldQA","Trois régions et deux voies pour chacun des quarante mondes."],
  ["Terre","Enquêtes du lot avec trajet continu",2,2,2,"earthQA","Les essais au repère restent distincts du trajet."],
  ["Clan","Contrats physiques spécialisés",24,rtsUnique,rtsTotal,"fieldQA","Les deux branches de chacun des huit derniers mandats sont essayées séparément."],
  ["Audio","Emplacements avec fichiers",67,subset(sound,authored),sound.length,"audio","Cinq musiques, une ambiance, trois alertes et cinq prises de secours. Écoute artistique à prévoir."],
  ["Temple","Étapes avec reçu tactile",15,meta.temple.receipts.length,15,"templeMobile","Une fenêtre Chromium au format mobile. Un téléphone reste à éprouver."],
  ["R7","Exigences intégralement closes",0,totals.closed,r7.length,"r7","Les essais supplémentaires ne suffisent pas à satisfaire tous les critères R7."]
].map(([key,title,previous,current,total,source,detail])=>({
  key,title,previous,current,delta:current-previous,total,rate:pct(current,total),detail,
  url:meta.checks[source]?proofLink(source):src(source)
}));
sheet("Évolution","26   /   Écart depuis le bilan de la PR #416 · chaque comparaison conserve son périmètre",[
  ["key","Domaine",20],["title","Mesure",48],["previous","Avant",12],["current","Après",12],["delta","Gain",10],["total","Total",12],["rate","Taux",15],["detail","Périmètre",76]
],evolution);
// Reconstruct the active stamp lists only. A local pavement list replaces
// the shared one. Repeated entries weight the draw but count once per place.
const isleDetails = (() => {
  const {isleLiving, islePlaces, isleFurniture, islePerches, isleClimb, atlasFrames, atlasTest} = sources;
  const {stamps, walk} = isleLiving.props;
  const {ajouts, nouveaux} = isleFurniture;
  const kinds = ["zone","road","walk"];
  for (const [key, extra] of Object.entries(ajouts)) {
    requireThat(Object.keys(extra).every(k => kinds.includes(k) && Array.isArray(stamps[key]?.[k])),
      "Liste de mobilier absente pour "+key);
  }
  const furniture = Object.entries(stamps).map(([key, rules]) => {
    const place = islePlaces.places[key];
    const must = place.props.must;
    requireThat(must.length > 0 && new Set(must).size === must.length, "Exigences de mobilier ambiguës pour "+key);
    const base = new Set(["lamp","traffic-light",...(rules.zone ?? []),...(rules.road ?? []),...(rules.walk ?? walk.props)]);
    const additions = kinds.flatMap(k => ajouts[key]?.[k] ?? []);
    if (!rules.walk) additions.push(...nouveaux.walkCommon);
    const available = new Set([...base, ...additions]);
    const previous = subset(must, kind => base.has(kind));
    const value = subset(must, kind => available.has(kind));
    const gained = must.filter(kind => !base.has(kind) && available.has(kind));
    const names = gained.map(kind => kind === "manhole" ? "Plaque d’égout" : kind);
    return {key, name:place.label, previous, value, total:must.length, delta:value-previous,
      gain:names.join(", ") || "—", required:must.join(", "), rate:pct(value,must.length), url:src("islePlaces")};
  });
  const count = field => furniture.reduce((sum,row) => sum + row[field],0);
  const full = subset(furniture,row => row.value === row.total);
  const before = subset(furniture,row => row.previous === row.total);
  requireThat(furniture.length === 48 && count("total") === 237 && count("previous") === 234 &&
    count("value") === 237 && before === 45 && full === 48, "Périmètre du mobilier des Isles à revoir");
  metric("The Isles","Exigences de mobilier couvertes",count("value"),count("total"),
    "Les règles de base couvrent "+count("previous")+" exigences. Les ajouts fournissent les plaques d’égout du centre-ville, du bourg et de la banlieue. Le tirage sur chaque île reste variable.","isleFurniture");
  metric("The Isles","Types de lieux avec tout le mobilier requis",full,furniture.length,
    before+" types complets avant les ajouts. Le décompte porte sur les types générés parmi les "+Object.keys(islePlaces.places).length+" fiches de lieux.","isleLiving");
  sheet("Mobilier","27   /   The Isles · disponibilité des objets requis dans les règles de génération",[
    ["name","Type de lieu",32],["key","Identifiant",21],["previous","Avant",12],["value","Après",12],["total","Requis",12],
    ["delta","Gain",10],["rate","Couverture",16],["gain","Exigence comblée",24],["required","Identifiants requis par la fiche",74]
  ],furniture);

  const historical = unique(isleClimb.captures.map(c => c.perch),"id",4);
  const recent = unique(meta.climbs.captures.map(c=>c.perch),"id",3);
  requireThat(meta.climbs.sourceCommit===meta.checks.perchesQA.source && meta.climbs.ok && !meta.climbs.errors.length &&
    recent.every(c=>c.start.y===c.base && c.start.stance && c.ascent.climbing && c.ascent.y>c.base && c.ascent.y<c.top &&
      c.actor.grounded && c.actor.y===c.top && meta.climbs.checks[c.id]),"Départ, ascension ou réception incomplets");
  const captures = unique([...historical,...recent],"id",7);
  const perches = Object.entries(islePerches.structures).map(([key, rule]) => {
    const climb = captures.find(c => c.id === key);
    const places = rule.stamps.map(id => islePlaces.places[id].label).join(", ");
    requireThat(climb && Math.abs(climb.top-climb.base-rule.hauteur)<1e-6, "Hauteur de perchoir incohérente pour "+key);
    const passed = climb.climbed.key === "KeyS" && climb.climbed.y === climb.top &&
      climb.actor.grounded === true && climb.actor.y === climb.top && climb.hud.includes("perché") &&
      climb.hud.includes("hauteur "+climb.top.toFixed(1)+" m");
    return {key, name:rule.label, base:climb.base, top:climb.top, height:rule.hauteur, position:climb.tx+" × "+climb.tz,
      places, passed,
      result:passed ? "Sommet atteint, appui confirmé" : "À vérifier", url:recent.includes(climb)?proofLink("perchesQA"):src("isleClimb")};
  });
  requireThat(perches.length === 7 && captures.every(c=>islePerches.structures[c.id]) && isleClimb.errors.length === 0, "Relevé des perchoirs incomplet");
  metric("The Isles","Types de perchoirs gravis",subset(perches,row => row.passed),perches.length,
    "Quatre ascensions historiques et trois essais sur les structures du lot B. Le pilote commence au pied et vérifie l’appui, la montée et la hauteur lue dans le HUD.","isleClimb");
  sheet("Perchoirs","28   /   The Isles · ascensions au clavier et altitude du point d’appui",[
    ["name","Structure",36],["key","Identifiant",19],["position","Tuile X × Z",19],["base","Sol (m)",12],
    ["height","Hauteur (m)",16],["top","Sommet (m)",16],["result","Observation",34],["places","Lieux compatibles",58]
  ],perches);

  // The archived run measures framing. Its incomplete asset checkout is
  // retained in the record, separately from the later browser run.
  const runs = unique(atlasFrames.runs,"name",3);
  const formats = ["1280x720","1920x1080","mobile-paysage-844x390"];
  requireThat(atlasFrames.errors.length === 0 && atlasFrames.missingAssetCount === 1 &&
    atlasFrames.missingAssets[0] === "/game/planetary-v1/planetary-new-worlds-a-v1.png",
    "Revoir la réserve du relevé historique de l’atlas");
  const views = runs.flatMap(({name,viewport,checks}) => {
    const size = viewport.width+" × "+viewport.height;
    requireThat(formats.includes(name) && name.endsWith(viewport.width+"x"+viewport.height) && checks.nodeCount === 6,
      "Format ou système inattendu dans le relevé de l’atlas");
    return [["AtStart","Carte initiale"],["WithReleve","Relevé ouvert"],
      ["WithTwoDrawers",checks.compactSingleDrawer ? "Couloirs seul" : "Relevé et Couloirs"]].map(([suffix,state]) => {
      const frame = checks["framing"+suffix];
      const hidden = checks["hiddenNodes"+suffix].length;
      const overlaps = checks["overlaps"+suffix].length;
      const passed = frame.placements.trim().split(/\s+/).length === checks.nodeCount &&
        frame.fits === "true" && frame.hidden === "0" && frame.hiddenNodes === "0" &&
        frame.labelCollisions === "0" && hidden === 0 && overlaps === 0;
      return {size, state, count:checks.nodeCount, hidden, overlaps, passed, scale:frame.scale.replace(".",","),
        result:passed ? "Cadrage conforme" : "À vérifier", url:src("atlasFrames")};
    });
  });
  const tested = formats.filter(name => atlasTest.includes('await run("'+name+'"'));
  requireThat(tested.length === 3 && atlasTest.includes("if (report.errors.length || report.missingAssetCount) process.exitCode = 1;") &&
    meta.checks.atlasTest?.job === 152297408743, "Preuve de chargement des trois formats à actualiser");
  metric("Atlas","Vues sans masquage ni chevauchement",subset(views,row => row.passed),views.length,
    "Les six corps d’Oseris sont suivis dans trois états par format. À 844 × 390, Couloirs remplace Relevé. Le premier essai signalait une texture absente.","atlasFrames");
  metric("Atlas","Formats sans ressource manquante",tested.length,formats.length,
    "La nouvelle exécution Chromium sur trois formats ne signale aucune ressource absente ni erreur de page. La conformité artistique reste à apprécier.","atlasTest");
  sheet("Atlas","29   /   Atlas stellaire · cadrage historique d’Oseris et contrôle ultérieur du chargement",[
    ["size","Format (px)",20],["state","État de la carte",28],["count","Corps",10],["hidden","Masqués",12],
    ["overlaps","Recouvrements",20],["scale","Échelle",12],["result","Cadrage historique",24],["loading","Nouvel essai",42]
  ],views.map(row => ({...row,loading:"Aucune ressource absente sur les trois formats",url:proofLink("atlasTest")})));
  return [
    ...furniture.map(r => ["The Isles",r.name+" · "+r.key,r.value+" / "+r.total+" exigences de mobilier couvertes",
      r.delta ? r.gain+" ajoutée · "+r.previous+" exigences couvertes avant les ajouts" : "Toutes les exigences étaient déjà couvertes dans les règles de base."]),
    ...views.map(r => ["Atlas",r.size+" · "+r.state,r.count+" corps · échelle "+r.scale+" · "+r.result,
      r.hidden+" corps masqués · "+r.overlaps+" chevauchements · chargement des textures vérifié séparément"])
  ];
})();

const reached = rows => subset(rows,q=>q.route);
for (const [type,title] of [["Chasse","Chasses avec retour"],["Respiration","Respirations avec retour"]]) {
  const rows = routesHome.filter(q=>q.type===type);
  metric("Monde natal",title,reached(rows),rows.length,"Le crédit est limité à la quête traversée. Les choix alternatifs restent à vérifier.","homeField");
}
metric("Monde natal","Régions avec au moins un retour",subset(regional,r=>routesHome.some(q=>q.region===r.key&&q.route)),regional.length,
  "Une quête suffit pour représenter la région. La feuille Quêtes V245 détaille les autres pistes.","homeField");
for (const [era,title] of [["present","Présent"],["ancestral","Mémoire ancestrale"]]) {
  const rows = am.filter(m=>m.era===era);
  metric("Amengi",title+" · parcours avec retour",subset(rows,documented),rows.length,"Les deux époques gardent leurs objectifs et leurs sceaux propres. Voir les prérequis dans Essais.","amengiJournal");
}
const signals = unique(meta.orbitViews[0].systems,"id",18);
const contacts = signals.flatMap(row=>row.encounters);
requireThat(contacts.length===30 && new Set(contacts).size===contacts.length,"Rencontre répétée ou manquante");
const formats = unique(meta.orbitViews,"width",3);
for (const view of formats) {
  requireThat([320,390,1440].includes(view.width) && view.profilePreserved && view.gestures===contacts.length*3 &&
    view.refusals===view.gestures && view.reloads===4 && view.routes===24 && view.hits===17 &&
    JSON.stringify(view.systems)===JSON.stringify(signals), "Parcours orbital à requalifier en "+view.width+" px");
}
const sizes = formats.map(v=>v.width+" px").join(", ");
metric("Capteurs","Rencontres orbitales parcourues",contacts.length,30,"Chaque rencontre est comptée une fois sur les trois largeurs.","orbitBrowser");
metric("Capteurs","Interactions suivies dans le navigateur",formats[0].gestures,contacts.length*3,"Même parcours sur chaque format. Les refus à distance sont vérifiés séparément.","orbitBrowser");
metric("Capteurs","Largeurs avec reprise et profil préservé",formats.length,3,sizes+". Quatre reprises et 24 routes par format dans Chromium.","orbitBrowser");
const proofs = sources.templeRoute.match(/export const SOLO_V70_PROOFS = \[([^\]]+)\]/)?.[1].split(",").map(t=>t.trim().replaceAll("'",""));
const temple = meta.temple;
requireThat(proofs?.length===15 && new Set(proofs).size===15 && temple.passed && !temple.pageErrors.length &&
  temple.source===meta.checks.templeMobile.source && temple.receipts.length===15 && temple.checks.length===16 &&
  temple.checks.at(-1).phase==="complete" && temple.checks.at(-1).tick>temple.checks.at(-2).tick &&
  temple.returnPhase==="observe" && temple.viewport.width===393 && temple.viewport.height===852 &&
  temple.receipts.every((p,i)=>p===proofs[i] && temple.checks[i].tick>(temple.checks[i-1]?.tick??0)) &&
  [temple.proof.sealedEnergy,temple.proof.threshold].every(p=>p.positions.length===3 && p.positions.every(Number.isFinite)),
  "Séquence tactile ou positions de la triade à vérifier");
metric("Temple","Étapes attestées au tactile",temple.receipts.length,proofs.length,"Les quinze reçus, la fin du rite et le retour au poste d’observation sont vérifiés dans Chromium. Un essai sur téléphone reste nécessaire.","templeMobile");
const actorRooms = [7,8].filter(room => ["patrol", "alert", "stalk"].every(mode =>
  temple.actors.some(row => row.room === room && row.modes.includes(":"+mode+":"))));
requireThat(actorRooms.length===2, "Séquence de traque manquante");
metric("Temple","Salles avec traque observée",actorRooms.length,2,"Patrouille, alerte puis traque en jeu. La triade est préparée pour cet essai Chromium.","templeMobile");
const attempts = [
  ...meta.chapters.map(c=>({...c,id:c.targetKey,kind:"Amengi",note:c.objectives.length+" objectifs, extraction puis reprise. Prérequis préparés · "+c.prepared.join(", ")})),
  ...meta.pilots.map(p=>({...p,kind:"Monde natal",note:p.acts+" actes, "+p.quarry+" proies, "+Math.round(p.health)+" PV au retour, "+p.ticks+" pas. Retour au hall sauvegardé, second crédit refusé. Prérequis préparés · "+(p.preparedPrerequisites.join(", ")||"aucun")+(p.introductions?.length?" · Autres récits entendus sans crédit de quête · "+p.introductions.join(", "):"")})),
  ...meta.unresolved.map(p=>({...p,credit:false})),
  ...meta.additionalTravel,
  ...meta.newTrials,
  ...formats.map(v=>({...v,id:v.width+" px",kind:"Capteurs",note:v.gestures+" interactions, "+v.refusals+" refus à distance, "+v.routes+" routes, "+v.reloads+" reprises et "+v.hits+" couloirs sélectionnables. Profil conservé."}))
].map(r=>({...r,state:r.credit===false?"À revoir":"Documenté",url:receiptLink(r)}));
sheet("Essais","30   /   Essais complémentaires · ouvrir le journal depuis la première colonne",[
  ["id","Trajet",36],["kind","Périmètre",31],["state","Résultat",20],["note","Observation",86],["source","Révision",49],["job","Journal",19]
],attempts);
const sensorRows = signals.map(s=>{
  const body=orbits.rows.find(row=>row.systemId===s.id);
  requireThat(body,"Système inconnu "+s.id);
  return {key:s.id,title:body.systemName,sector:body.sectorName,count:s.encounters.length,names:s.encounters.join(", "),sizes,url:proofLink("orbitBrowser")};
});
sheet("Signaux","31   /   Rencontres par système · les trois formats vérifient les mêmes cibles",[
  ["key","Identifiant",35],["title","Système",29],["sector","Secteur",35],["count","Signaux",15],["names","Rencontres",75],["sizes","Largeurs vérifiées",37]
],sensorRows);
const stagesTemple = proofs.map((key,i)=>{
  const check=temple.checks[i];
  return {key,state:check?"Documenté":"À vérifier",phase:check?.phase??"",tick:check?.tick??"",room:check?.room??"",url:check?proofLink("templeMobile"):src("templeRoute")};
});
sheet("Temple","32   /   Les Trois Ombres · parcours tactile à 393 × 852, retour de la triade au poste d’observation",[
  ["key","Étape V70",43],["state","Tactile",27],["phase","Phase",30],["room","Salle",15],["tick","Pas moteur",17]
],stagesTemple);

// The new tabs join existing evidence by source ID. A successful visit to a
// scene does not change the R7 planning register or certify a reference image.
const taskLinks = r7.map(row=>({...row,system:systems[row.system_id],state:opened(row)?"Partiel":"À démarrer",
  url:link+"/blob/"+meta.observed+"/"+paths.r7.slice(0,paths.r7.lastIndexOf("/")+1)+row.source_document}));
const fields = [["task_id","Exigence",23],["system","Système",34],["priority","Priorité",13],["state","Registre R7",19],["work","Travail",54],["dependencies","Dépendances",49],["acceptance","Critère à vérifier",72]];
const selectTasks = (...keys)=>taskLinks.filter(t=>keys.includes(t.system_id));
sheet("Raccordements","33   /   Les trois parcours transversaux · liens vers la spécification de chaque exigence",fields,
  selectTasks("INT-01","INT-02","INT-03"));
const scenes = [...sources.guided.matchAll(/\["(dev-[\w-]+)", "([^"]+)"\]/g)].map(([,id,goal])=>{
  const label=sources.dev.split('id: "' + id + '"')[1]?.split('label: "')[1]?.split('"')[0];
  requireThat(label && !label.includes("\n"), "Exercice absent "+id);
  return {id,label,goal,path:"/dev?lieu="+id,url:src("guided")};
});
unique(scenes,"id",20);
sheet("Continuité","34   /   Parcours guidés · les exercices de /dev sont temporaires et isolés",[
  ["id","Scène",33],["label","Accès",48],["goal","À observer",80],["path","URL relative",43]
],scenes);
const anatomy=[...sources.selector.matchAll(/\{id:"([^"]+)",label:"([^"]+)",detail:"([^"]+)"/g)].map(([,id,label,detail])=>({
  id,label,detail,url:src("selector"),scene:"dev-hunter-appearance"
}));
unique(anatomy,"id",8);
sheet("Personnalisation","35   /   Morphologies et têtes · contrôler chaque sélection dans l’atelier puis en situation",[
  ["id","Option",27],["label","Apparence",42],["detail","Portée du sélecteur",70],["scene","Exercice",36]
],anatomy);
const pendingArt = sprites.assets.filter(a=>!a.preferredVersion).map(a=>({
  key:a.id,label:a.label,pack:a.packId,region:a.regionId||"",role:a.roleLabel||a.role||"",
  file:a.src,other:a.supersededByIdentityId||"",state:a.supersededByIdentityId?"Remplacement documenté":"Emploi à vérifier",
  url:link+"/blob/"+meta.observed+"/public"+a.src
}));
sheet("Sprites à vérifier","36   /   Entrées V85 non prioritaires · un doublon de catalogue peut encore être utilisé en jeu",[
  ["key","Entrée",44],["pack","Lot",26],["label","Nom",44],["region","Région",27],["role","Rôle",28],["state","Vérification",33],["other","Successeur déclaré",35],["file","Ressource",75]
],pendingArt);
const frames = mounts.mounts.flatMap(m=>m.clips.map(c=>({
  key:m.name,action:c.id,rateHz:c.fps,count:c.frames.length,duration:c.frames.reduce((t,f)=>t+f.durationMs,0),
  pose:subset(c.frames,f=>["saddle","ground","handBack","handFront","footBack","footFront"].every(k=>Number.isFinite(f.anchors?.[k]?.x)&&Number.isFinite(f.anchors?.[k]?.y))),
  direction:m.sourceFacing,scale:m.riderScale,loop:c.loop?"Boucle":"Unique",url:src("mounts")
})));
sheet("Animations","37   /   Montures · présence des six points de contact par pose, avant revue en mouvement",[
  ["key","Monture",35],["action","Mouvement",25],["count","Poses",13],["pose","Six points définis",22],["duration","Durée (ms)",16],["rateHz","Images/s",14],["loop","Lecture",16],["direction","Orientation",18],["scale","Échelle",14]
],frames);
sheet("Lore","38   /   Décisions culturelles · les règles du clan jouable dépendent de la scène et de ses témoins",[
  ["id","Audit",18],["domain","Domaine",42],["lore","Précaution culturelle",76],["action","Mise en situation",69]
],sources.audit.map(t=>({...t,url:src("audit")})));
sheet("Compagnons","39   /   Personnes et soins · attribution, présence et retour",fields,selectTasks("SYS-04","SYS-07"));
sheet("Mobilité","40   /   Montures, véhicules et voyages · droits et transfert",fields,selectTasks("SYS-10","SYS-02"));
sheet("Économie","41   /   Ateliers, acquisition et propriété",fields,selectTasks("SYS-08","SYS-09"));
sheet("Guerre","42   /   Occupation et abordage · les mandats jouables figurent dans Mandats",fields,selectTasks("SYS-05","SYS-19"));
const saves=qaRows.filter(r=>/sauvegarde|[ée]criture|recharg|reprise|fermeture|restaur|import|interruption|persistan/i.test([r.scenario,r.attendu,r.phase,r.domaine].join(" ")));
sheet("Sauvegardes","43   /   Voyages · refus, fermeture et reprise repérés dans le scénario ou le résultat attendu",[
  ["id","Cas",24],["scenario","Situation",53],["attendu","Résultat attendu",66],["proof","Preuve",28],["note","Observation",71]
],saves);
const regressions = meta.regressions.map(r=>({...r,url:receiptLink(r)}));
sheet("Régressions","44   /   Trajets interrompus et contre-essais · détail des réussites dans Essais",[
  ["id","Trajet",32],["index","Échec nº",12],["pilot","Parcours",15],["reason","Observation lors de l’échec",68],["result","Dernier contrôle",42],["source","Révision jouée",46],["job","Journal",21]
],regressions);
const decks = [a16,a17].flatMap(a=>a.assets.map(x=>({
  key:x.id,path:x.runtimeUrl,dimensions:x.width+" × "+x.height,box:x.alphaBounds.join(", "),pivot:x.pivot.join(", "),
  state:a.artisticApproval==="pending-human-review"?"À examiner en scène":a.artisticApproval,url:link+"/blob/"+meta.observed+"/public"+x.runtimeUrl
})));
sheet("Fidélité artistique","45   /   Abordage · bornes et pivots déclarés, validation humaine séparée",[
  ["key","Image",36],["dimensions","Dimensions",22],["box","Zone alpha",32],["pivot","Pivot",20],["state","Relecture",30],["path","Fichier",76]
],decks);
const devices = [...meta.fragments.map(v=>({scene:"Derniers Regards",width:v.width,scope:v.fragments+" fragments, "+v.details+" détails et "+v.decodedFiles+" fichiers décodés",url:proofLink("platesQA")})),...formats.map(v=>({scene:"Signaux orbitaux",width:v.width,scope:v.gestures+" gestes, "+v.reloads+" reprises",url:receiptLink(v)})),
  {scene:"Temple",width:temple.viewport.width,scope:temple.receipts.length+" étapes attestées",url:proofLink("templeMobile")}];
sheet("Tests matériels","46   /   Chromium · tailles de fenêtre testées et vérifications physiques encore ouvertes",[
  ["scene","Scène",35],["width","Largeur (px)",20],["scope","Contrôle navigateur",47],["physical","Appareil réel",36]
],devices.map(v=>({...v,physical:"À éprouver sur matériel"})));
sheet("Progression globale","47   /   Avancement par domaine · un même élément peut figurer dans plusieurs périmètres",[
  ["key","Domaine",28],["title","Mesure comparable",52],["previous","Précédent",16],["current","Relevé",13],["delta","Évolution",15],["total","Périmètre",17],["rate","Taux",14],["next","À vérifier",58]
],evolution.map(e=>({...e,next:meta.next[e.key]??e.detail})));
const proposals = sources.artIndex;
requireThat(proposals.length===281 && new Set(proposals.map(r=>r.id)).size===271 &&
  new Set(proposals.map(r=>r.hash)).size===281 && new Set(proposals.filter(r=>r.ref).map(r=>r.ref)).size===169 &&
  proposals.every(r=>r.file.startsWith("art-source/openai-bible-") && /^[0-9a-f]{64}$/.test(r.hash)),
  "Vérifier la correspondance des visuels et des lots");
metric("Atelier visuel","Propositions avec une contrepartie",subset(proposals,r=>r.ref),proposals.length,
  "Un chemin dans le jeu permet une comparaison. Une variante ou une correspondance ne vaut pas validation artistique.","artIndex");
sheet("Visuels","48   /   Versions et références graphiques · propositions à examiner",[
  ["id","Fiche",16],["pr","Lot",12],["title","Sujet",50],["state","Relecture",34],["ref","Contrepartie du jeu",65],
  ["file","Source proposée",75],["hash","SHA-256",70]
],proposals.map(r=>({...r,ref:r.ref||"Aucune",state:r.watch?"Point de vigilance":r.pr===394&&(r.id.startsWith("ILL-")||r.id==="HUD-06")?"Variante antérieure":"À examiner",
  url:link+"/blob/"+meta.observed+"/"+r.file})));
requireThat(sheets.length===48 && new Set(sheets.map(s=>s.name)).size===sheets.length && sheets.every(s=>s.rows.length),"Feuille manquante ou vide");

const breakdown = [
  ...isleDetails,
  ...packs.packs.map(p=>["PIT",p.title+" · "+p.fighterId,p.role==="boss"?"Affronter ce boss en défi":"Combattant standard",p.stages.map(stage=>stage.name).join(" · ")+" · "+p.challenges.length+(p.challenges.length===1?" défi":" défis")]),
  ...sensorRows.map(r=>["Capteurs",r.title,r.names,r.sizes]),
  ...stagesTemple.map(r=>["Temple",r.key,r.state,r.phase?r.phase+" · salle "+r.room+" · pas "+r.tick:"Étape à rejouer"]),
  ...cycles.map(r=>["Quêtes",r.key,r.count+" quêtes · "+r.fragments+" fragments",r.total+" issues relues · "+r.legacy+" derniers regards d’une édition antérieure"]),
  ...expeditions.map(r=>["Exploration",r.key,r.system+" · "+r.sector,r.value+" / "+r.total+" extractions · "+r.fail+" échecs · "+r.blocked+" voies bloquées"]),
  ...contracts.map(r=>["Clan",r.key+" · "+r.name,r.rank+" · "+r.map+" · contrat "+r.state.toLowerCase(),r.gate]),
  ...regional.map(r=>["Monde natal",r.key,r.hunts+" chasses · "+r.rests+" respirations · "+r.steps+" étapes",subset(routesHome,q=>q.region===r.key&&q.route)+" / "+r.total+" parcours documentés aux commandes"]),
  ...am.map(m=>["Amengi",m.id+" · "+m.title,m.objectives.length+" objectifs",documented(m)?"Retour documenté":"Parcours à vérifier"]),
  ...qaRows.filter(r=>!qualified(r)).map(r=>["Voyages",r.id,r.scenario,r.proof==="Partiel"?r.note:r.attendu]),
  ...earthRows.map(r=>["Terre",r.id+" · "+r.name,r.observed+" · "+r.proof,r.next])
];
const ui = {
  audio:sound.filter(authored).map(({folder,id,category,sources})=>({folder,id,category,source:sources[0]})),
  changes:evolution.map(({key,title,previous,current,total,delta})=>({key,title,previous,current,total,delta})),
  priorities:priorities.map(({key,total,todo,partial,closed})=>({key,total,todo,partial,closed})),
  breakdown, observed:meta.observed.slice(0,8),
  asOf:meta.asOf, main:meta.main.slice(0,8), basis:meta.basis.slice(0,8),
  indicators:metrics.map(({group,name,value,total,rate,meaning})=>({group,name,value,total,rate,meaning})),
  systems:services.map(({key,name})=>({key,name})),
  tasks:r7.map(r=>[r.task_id,r.system_id,r.priority,opened(r)?"Partiel":"À démarrer",r.work,r.acceptance])
};
const report = {title:"La Longue Chasse · Suivi de production",asOf:meta.asOf,scope:"Campagne, registres techniques et production visuelle",release:"20261220",sheets};
const excel = renderWorkbook(report,{
 applicationName:"Yautja · Suivi de production",
 subtitle:"20 décembre 2026   /   main "+ui.main+"   /   Référence "+ui.basis+"   /   essais "+ui.observed+"   /   Ne pas additionner les pourcentages.",
 displayRow:(_sheet,row)=>row,
 styleValue:(v,alternate,k)=>k==="rate"?8:["Raccordé","Documenté","Fichier"].includes(v)?5:v==="Partiel"?6:v==="À démarrer"||v==="À vérifier"?7:alternate?4:0,
 rowLinks:(row,sheet)=>row.url?[{key:sheet.columns[0].key,url:row.url,tooltip:"Ouvrir la source"}]:[],
 maxRowHeight:360,fitToPage:true,compactInlineText:true
});

const lines = [
  "# La Longue Chasse · progression au 20 décembre 2026","",
  "[Télécharger le classeur de "+sheets.length+" feuilles](./PROGRESSION.xlsx) · [Règles de lecture et vérifications](./README.md)","",
  "**"+n+" lignes raccordées sur "+register.length+" ("+pct(n,register.length)+")** dans l’inventaire du 3 décembre. Parmi elles, "+scope(register).notes+" portent encore une note de suivi. Les éléments ont des durées et des coûts différents. Il serait trompeur d’en déduire un pourcentage de finition du jeu.","",
  "Le relevé compare [main "+ui.main+"]("+link+"/tree/"+meta.main+") et les [essais "+ui.observed+"]("+link+"/tree/"+meta.observed+"). Le bilan de la [PR #416]("+link+"/pull/416) sert de point de départ. Le classeur contient les sources et les journaux.","",
  "## Changements depuis la PR #416","",
  "| Domaine | Référence | Relevé | Écart | À vérifier |",
  "|---|---:|---:|---:|---|",
  ...evolution.map(e=>"| ["+e.key+"]("+e.url+") | "+e.previous+" / "+e.total+" | "+e.current+" / "+e.total+" | "+(e.delta>0?"+":"")+e.delta+" | "+e.detail+" |"),"",
  "Les cinq nouveaux tests de campagne et les deux essais Chromium archivés apportent sept preuves de voyage. Les fichiers sonores sont disponibles à l’écoute. Les scènes en jeu restent à vérifier au casque et sur haut-parleurs.","",
  "## Le retour du chasseur","",
  "- **Monde natal** · "+pilots.size+" quêtes sur "+home.length+" ont un retour sauvegardé. Le lot comporte "+meta.pilots.reduce((a,p)=>a+p.acts,0)+" actes et "+meta.pilots.reduce((a,p)=>a+p.quarry,0)+" proies. Le pilote sélectionne le choix 2, avec "+subset(meta.pilots,p=>p.preparedPrerequisites.length>0)+" départs à prérequis préparés. Le bilan de la PR #416 documentait déjà ces retours.",
  "- **Temple** · [Le parcours tactile]("+proofLink("templeMobile")+") à 393 × 852 utilise une triade préparée et l’ordre de rite antérieur. Il vérifie la patrouille, l’alerte et la traque dans les salles 7 et 8. Il valide les quinze reçus, la fin du rite puis le retour au poste d’observation après le rapport du vétéran. [Le premier voyage]("+proofLink("firstTrip")+") fait l’objet d’un essai distinct.",
  "- **Îles** · [Les essais AP et AQ]("+proofLink("apQA")+") confirment l’ouverture et le cadrage du plan des îlots. Le tiroir d’état indique la frappe aux lames quand la lance est au sol. [Les trois ascensions]("+proofLink("perchesQA")+") complètent les quatre témoins historiques. Le pilote place le chasseur au pied de la structure. Il monte au clavier et contrôle la réception.",
  "- **Jeu en réseau** · [Réception]("+proofLink("networkReceive")+") 13/13 et [partie à plusieurs]("+proofLink("networkPlay")+") 21/21 dans Chromium. Un premier essai de la PR #412 avait dépassé le délai lors du rugissement. Le nouvel essai garde les mêmes critères.",
  "- **Atelier visuel** · [Les cinq lots]("+proofLink("visuelsQA")+") fournissent 281 propositions pour 271 identifiants. [Le comparateur]("+proofLink("artIndex")+") contrôle les fichiers et les références. Dans le menu de développement, choisir un WebP local pour comparer sa version avec celle du jeu. L’intégration artistique reste à décider.",
  "- **Clans** · "+rtsUnique+" contrats spécialisés sur "+rtsTotal+". [Les huit derniers]("+proofLink("fieldQA")+") ont chacun deux choix joués dans le moteur. Les 44 tests sont réussis. Sur une révision ultérieure, [la compilation de production et le parcours de guerre de clan]("+proofLink("buildQA")+") réussissent également.",
  "- **Derniers Regards** · Les "+illustrated.length+" triptyques sont conservés. Les "+plateDetails.length+" autres dossiers ont des repères de lieu et 102 détails contextuels. [Le contrôle Chromium]("+proofLink("platesQA")+") valide la lecture des 120 fragments à 390 et 1 280 pixels.",
  "- **Chenil** · [159 tests réussis]("+proofLink("kennelQA")+") après la correction des points d’approche des deux comptoirs.",
  "- **Sons** · [Décodage des pistes et contrôle du lecteur de la page de développement]("+proofLink("audioQA")+"). "+subset(sound,authored)+" emplacements alimentés sur "+sound.length+". Pour écouter les 14 créations de cette passe, ouvrir Audio dans le relevé de /dev et repérer le losange. Le rendu en situation reste à écouter.",
  "- **Fosse** · [Duel contre le jeu]("+proofLink("pitQA")+"). Le choix de l’arène propose désormais les secteurs de défi des packs installés. Le dossier du combattant conserve séparément son lieu de référence. Les duels de Dek et Kwei rejoignent la caverne ambrée décrite par [The Yard](https://theyard-vfx.com/2026/04/15/designing-environments-predator-badlands/). Le tracé jouable est une adaptation latérale. Deux boss sont disponibles en versus et à affronter pour les récompenses.",
  "- **Voyages** · "+spaceNow+" cas avec preuve sur "+space.length+". Les "+(space.length-spaceNow)+" autres restent ouverts. Le détail de chaque essai figure dans le classeur.",
  "- **Exploration** · "+extracted+" extractions sur "+journeys.length+" approches. Les campagnes Amengi ont "+completedAm.length+" retours documentés sur "+am.length+" missions. [43 contrôles du moteur Amengi]("+proofLink("amengiGuard")+") passent, y compris les limites des scènes. Les départs préparés laissent la campagne continue à vérifier.",
  "- **Personnalisation** · [153 tests de la reprise de la proposition 331]("+proofLink("appearanceQA")+") passent sur une révision distincte. Cette reprise reste à intégrer.",
  "- **Page de développement** · Six séries et vingt scènes dans les parcours guidés. F8 revient au catalogue. Les remarques sont oubliées au rechargement. [21 vérifications dans Chromium]("+proofLink("devQA")+") sur la compilation de production, sans ressource manquante.","",
  "Les pourcentages concernent des ensembles différents. Les preuves de trajet, les ressources et les validations visuelles ne s’additionnent pas. Les épreuves sur appareil physique et les décisions artistiques restent séparées.","",
  "## Monde natal par région","",
  "| Région | Retours | Restent à jouer | Actes joués | Départs préparés | Dialogues annexes | Réussis après reprise |",
  "|---|---:|---:|---:|---:|---:|---:|",
  ...returnStats.map(r=>"| ["+r.key+"]("+link+"/blob/"+meta.observed+"/app/game/data/quests-v245/"+r.key+".json) | "+r.returned+" / "+r.total+" | "+r.left+" | "+r.acts+" | "+r.prepared+" | "+r.introductions+" | "+r.replayed+" |"),"",
  "Les "+meta.attempts.length+" essais comprennent "+meta.regressions.length+" interruptions. Une quête compte une fois, même après plusieurs tentatives. Une introduction entendue chez le même témoin libère le dialogue suivant sans crédit de quête. Le classeur indique les prérequis, les échecs et les reprises. Les essais utilisent les commandes du moteur. Une campagne continue avec les autres choix reste à jouer.","",
  "### Retours avec moins de dix points de vie","",
  "Ces trajets méritent une reprise manuelle pour apprécier la difficulté et la lisibilité des alertes avant tout ajustement.","",
  ...meta.pilots.filter(p=>p.health<10).sort((a,b)=>a.health-b.health).map(p=>"- ["+routesHome.find(q=>q.key===p.id).title+"]("+receiptLink(p)+") · "+p.id+" · "+p.health.toFixed(2).replace(".",",")+" PV au retour"),"",
  ...meta.unresolved.map(p=>"- ["+p.id+"]("+receiptLink(p)+") · "+p.note),"",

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
  "### Contrats terrestres au 15 décembre","",
  "**"+fieldProfile.length+" sur "+earth.length+"** ont une définition de chasse ou de duel dédiée sur la branche examinée. On trouve "+subset(fieldProfile,r=>r.source==="earthV208")+" entrées dans les [fiches V208]("+src("earthV208")+") et "+subset(fieldProfile,r=>r.source==="earthOther")+" autres [identifiants de chasse]("+src("earthOther")+"). Une définition ne prouve ni le dénouement ni l’écriture du retour.","",
  "Dans les [deux enquêtes en temps réel]("+earthTest+"), la mine ARGOS (09C) et les gravures du Mustang (15B), la preuve doit être récupérée au bon moment avant le départ de la navette. La paroi et Hanne Lund restent intactes. Deux [trajets continus dans le moteur]("+proofLink("earthQA")+") complètent les essais aux repères. La lisibilité sur appareil et le retour dans une campagne navigateur restent à vérifier.","",
  "Les [quatre variantes de Patagonie]("+src("earthDoc")+") 20A, 20B, 20C et 20E exigent une vérification distincte des conditions de partie, du duel ou de la chasse libre. La variante 20D figure déjà dans les 54 définitions.","",
  "## Approfondissements par priorité","","| Niveau | Exigences | Partielles sur main | Au relevé | À démarrer | Closes |","|---|---:|---:|---:|---:|---:|",
  ...priorities.map(r=>"| "+r.key+" | "+r.total+" | "+r.main+" | "+r.partial+" | "+r.todo+" | "+r.closed+" |"),"",
  "Le registre R7 ne prévoit aucune ligne P3. Un zéro ici indique l’absence de preuve pour cette extension. Un système de base peut déjà être jouable.","",
  "## Les 19 systèmes et les trois opérations transversales","","| Lot | Entamé au relevé | P0 | P1 | P2 | Premier travail à vérifier |","|---|---:|---:|---:|---:|---|",
  ...services.map(s=>"| "+s.key+" · "+s.name+" | "+s.partial+" / "+s.total+" | "+s.p0+" | "+s.p1+" | "+s.p2+" | "+s.next+" · "+s.work.replaceAll("|","/")+" |"),"",
  "## Nouveaux contrôles de voyage","",
  "Sur les "+space.length+" scénarios, "+spaceBefore+" disposaient déjà d’une preuve dans le registre. Les "+evidence.size+" nouveaux cas portent le cumul à "+spaceNow+". Les essais partiels sans preuve complémentaire restent ouverts. Le journal d’origine reste inchangé.","",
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
