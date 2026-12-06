#!/usr/bin/env node
/** Deterministic production inventory. Source bindings, technical evidence and
 * human/canonical approval stay separate. This does not mutate game state. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";

const REPO="darknigthmare/yautja-la-longue-chasse";
const DEFAULT_OUTPUT="production/CLAN_WAR_SPRITES_20261202.json";
const INPUTS={
  units:"app/game/data/clanWarUnitSprites.json",
  field:"app/game/data/clanWarFieldArt.json",
  mobility:"app/game/systems/mobility/source-art-20261202.json",
  pit:"production/CLAN_WAR_SPRITES_20261202.pit-audit.json",
};
const SHA=/^[a-f0-9]{40}$/,HASH=/^[a-f0-9]{64}$/;
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
const gitBlob=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
const text=value=>value===undefined||value===null?"":typeof value==="string"?value:JSON.stringify(value);
const ordered=list=>[...list].sort((a,b)=>a.id.localeCompare(b.id,"en"));
const unique=list=>[...new Set(list)];
function literal(root,file){
  assert.equal(typeof file,"string");assert(file.length>0&&!file.includes("\0"));
  const full=path.resolve(root,file),relative=path.relative(root,full);
  assert(relative!==""&&!relative.startsWith(".."+path.sep)&&relative!==".."&&!path.isAbsolute(relative),"Input outside repository: "+file);
  let current=root;
  for(const part of relative.split(path.sep)){current=path.join(current,part);assert(!fs.lstatSync(current).isSymbolicLink(),"Linked input refused: "+file);}
  assert(fs.statSync(full).isFile(),"Regular input required: "+file);
  return full;
}
function read(root,file){const full=literal(root,file),bytes=fs.readFileSync(full);assert(bytes.length<=12*1024*1024,"Bounded JSON input required");return {path:path.relative(root,full).split(path.sep).join("/"),bytes,data:JSON.parse(bytes.toString("utf8")),sha256:digest(bytes),gitBlob:gitBlob(bytes)};}
function array(value,label){assert(Array.isArray(value),label+" must be an array");return value;}
function sourceState(root,file,expected,requireMounted){
  const full=path.resolve(root,file);
  if(!fs.existsSync(full)){assert(!requireMounted,"Required native source missing: "+file);return {mounted:false,verified:false};}
  const bytes=fs.readFileSync(literal(root,file));assert.equal(digest(bytes),expected,"Native source bytes differ: "+file);
  return {mounted:true,verified:true,bytes:bytes.length,gitBlob:gitBlob(bytes)};
}
function captureProof(root,reportFile,capture,relativeToReport=false){
  assert(capture&&capture.status==="CAPTURED_UNREVIEWED_ART","Unreviewed technical capture required");
  assert(HASH.test(capture.sha256??""),"Capture fingerprint required");
  const file=path.isAbsolute(capture.path)?capture.path:
    relativeToReport?path.join(path.dirname(reportFile),capture.path):capture.path;
  const full=literal(root,file);assert(fs.statSync(full).size<=20*1024*1024,"Bounded PNG capture required");
  const bytes=fs.readFileSync(full);
  assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),"PNG capture bytes required");
  assert.equal(digest(bytes),capture.sha256,"Capture fingerprint differs: "+file);
  return {path:path.relative(root,path.resolve(root,file)).split(path.sep).join("/"),sha256:capture.sha256,status:capture.status};
}
function loadEvidence(root,file,sourceCommit,sourceAppTree){
  if(!file)return {reports:[],checks:[],captures:[],links:[]};
  const supplied=read(root,file),raw=supplied.data;
  const known={"yautja.clan-war-integration-browser.v1":"combined-browser-v1",
    "yautja.mobility-source-browser.20261202":"mobility-browser-20261202",
    "yautja.clan-war-native-action-browser.v116":"hero-browser-v116",
    "yautja.clan-war-integration-qualification.v1":"qualification-v1"};
  const manifest=raw.schema==="yautja.clan-war-integration-evidence.v1"?raw:
    {schema:"yautja.clan-war-integration-evidence.v1",sourceCommit:raw.sourceCommit,
      reports:[{id:"direct",kind:known[raw.schema],path:supplied.path,sha256:supplied.sha256}],links:[]};
  assert.equal(manifest.sourceCommit,sourceCommit,"Evidence belongs to another application commit");
  const records=[],checks=[],captures=[];
  for(const entry of array(manifest.reports,"Evidence reports")){
    assert(/^[A-Za-z0-9._-]+$/.test(entry.id??""),"Stable report id required");
    assert(HASH.test(entry.sha256??""),"Report SHA256 required");
    const input=read(root,entry.path),report=input.data;
    assert.equal(input.sha256,entry.sha256,"Report bytes differ: "+entry.id);
    assert.equal(report.sourceCommit,sourceCommit,"Report source differs: "+entry.id);
    assert(known[report.schema]&&known[report.schema]===entry.kind,"Unsupported or mismatched report adapter: "+entry.id);
    const errors=array(report.errors??[],"Report errors");
    let passed=false,checkSerial=0;
    const localCaptures=[];
    if(entry.kind==="combined-browser-v1"||entry.kind==="hero-browser-v116"){
      assert(["PASS","FAIL","RUNNING"].includes(report.status),"Explicit combined report status required");
      assert.equal(report.sourceAppTree,sourceAppTree,"Browser application tree differs from the tested code");
      assert(Array.isArray(report.httpErrors),"Combined HTTP error evidence required");
      passed=report.status==="PASS"&&errors.length===0&&report.httpErrors.length===0;
      for(const check of array(report.checks,"Combined checks")){
        assert.equal(typeof check.name,"string");assert(["PASS","FAIL","PENDING"].includes(check.status));
        checks.push({id:entry.id+":"+String(++checkSerial).padStart(4,"0")+":"+check.name,label:check.name,status:check.status,reportId:entry.id,
          qualified:passed&&check.status==="PASS",sourceCommit,report:input.path,detail:text(check.detail)});
      }
      for(const capture of array(report.captures,"Combined captures"))localCaptures.push(captureProof(root,input.path,capture,true));
      if(passed){assert(report.checks.length>0&&localCaptures.length>0,"A successful browser report needs checks and captures");}
      if(entry.kind==="combined-browser-v1"){
        assert.equal(report.humanArtReview,"not-recorded");assert.equal(report.canonicalOneToOne,"not-certified");
        assert.equal(report.remoteMultiplayerTested,false);
      }else assert.equal(report.nativeCompletionQualified,false,"Entry/reload proof cannot certify full native completion");
    }else if(entry.kind==="mobility-browser-20261202"){
      assert.equal(typeof report.passed,"boolean");passed=report.passed&&errors.length===0;
      for(const check of array(report.checks,"Mobility checks")){
        assert.equal(typeof check.name,"string");assert.equal(typeof check.passed,"boolean");
        checks.push({id:entry.id+":"+String(++checkSerial).padStart(4,"0")+":"+check.name,label:check.name,status:check.passed?"PASS":"FAIL",
          qualified:passed&&check.passed,reportId:entry.id,sourceCommit,report:input.path,detail:"Native garage component"});
      }
      for(const scenario of array(report.scenarios,"Mobility scenarios")){
        assert.equal(typeof scenario.passed,"boolean");
        if(scenario.capture)localCaptures.push(captureProof(root,input.path,scenario.capture,true));
      }
      assert.equal(report.artValidated,false);assert.equal(report.canonValidated,false);
      if(passed)assert(localCaptures.length>0&&report.scenarios.length>0,"A successful garage report needs scenarios and captures");
    }else if(entry.kind==="qualification-v1"){
      assert(["PASS","FAIL"].includes(report.status));passed=report.status==="PASS"&&errors.length===0;
      for(const check of array(report.checks,"Qualification checks")){
        assert.equal(typeof check.name,"string");assert(["PASS","FAIL","PENDING"].includes(check.status));
        checks.push({id:entry.id+":"+String(++checkSerial).padStart(4,"0")+":"+check.name,label:check.name,status:check.status,
          qualified:passed&&check.status==="PASS",reportId:entry.id,sourceCommit,report:input.path,detail:text(check.command??check.detail)});
      }
      if(passed)assert(report.checks.length>0&&report.checks.every(check=>check.status==="PASS"),"CI success requires every declared command to pass");
    }else throw new Error("No evidence adapter: "+entry.kind);
    captures.push(...localCaptures);
    records.push({id:entry.id,kind:entry.kind,path:input.path,sha256:input.sha256,sourceCommit,
      status:passed?"PASS":report.status??"FAIL",qualified:passed,scope:report.scope??"Declared CI commands",
      checkCount:report.checks.length,captureCount:localCaptures.length,raw:report});
  }
  assert.equal(new Set(records.map(record=>record.id)).size,records.length,"Duplicate report id");
  const links=array(manifest.links??[],"Evidence links").map(link=>{assert.equal(typeof link.label,"string");assert(/^https:\/\//.test(link.url??""));return {label:link.label,url:link.url};});
  return {reports:records,checks,captures,links};
}
function reportCoverage(evidence,patterns,kind,viewports){

  const matched=evidence.checks.filter(check=>check.qualified&&
    evidence.reports.some(report=>report.id===check.reportId&&report.kind===kind)&&
    patterns.some(pattern=>pattern.test(check.label)));
  return {qualified:patterns.every(pattern=>viewports.every(viewport=>matched.some(check=>
    check.label.startsWith(viewport+":")&&pattern.test(check.label)))),ids:matched.map(check=>check.id)};
}
const coreCoverage=(evidence,patterns)=>reportCoverage(evidence,patterns,"combined-browser-v1",["desktop","touch-390","touch-320"]);
const heroCoverage=evidence=>reportCoverage(evidence,[
  /real command UI reserves one identified participant for the native forge raid/i,
  /actual HuntCanvas moves and accepts a held jump on its own frame loop/i,
  /host report modal checkpoints and freezes the real frame, then restores explicit native pause/i,
  /native blade and scan controls are exercised.*real cloak state and equipment are persisted/i,
  /actual suspension, page reload and resume preserve position, HP, run, equipment and single RAV debit/i,
],"hero-browser-v116",["desktop","touch-390"]);
const cols=(...values)=>values.map(([key,label,width=24])=>({key,label,width}));
const QA_MANUAL=[
 ["human-art","Revue artistique humaine","Les captures restent CAPTURED_UNREVIEWED_ART."],
 ["canon","Certification canonique 1:1","Aucune homologation canonique par ce lot."],
 ["remote-multiplayer","Multijoueur distant autoritaire","Deux onglets Chromium ne prouvent pas deux appareils ni un serveur."],
 ["physical-controller","Manette physique","Aucune mesure matérielle DualSense ou autre fournie."],
 ["full-game-client","Parcours GameClient complet","Les hôtes de composants ont une portée déclarée."],
 ["production-deployment","Publication vérifiée","Un build local ou CI ne prouve pas une publication Vercel."],
];
export function buildClanWarIntegration20261202({root=process.cwd(),sourceCommit,evidencePath=null,
  pitAuditPath=INPUTS.pit,requireMounted=false}={}){
  root=path.resolve(root);assert.equal(fs.realpathSync(root),root);
  sourceCommit??=execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
  assert(SHA.test(sourceCommit),"Full source commit required");
  const git=args=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
  const sourceAppTree=git(["rev-parse",sourceCommit+":app"]);
  assert(SHA.test(sourceAppTree),"Tested application tree required");
  assert.equal(git(["rev-parse","HEAD:app"]),sourceAppTree,"Export checkout application differs from the tested source");
  assert.equal(git(["diff","HEAD","--name-only","--","app"]),"","Uncommitted application changes cannot inherit prior evidence");
  assert.equal(git(["ls-files","--others","--exclude-standard","--","app"]),"","Untracked application sources cannot inherit prior evidence");
  const inputs=[read(root,INPUTS.units),read(root,INPUTS.field),read(root,INPUTS.mobility)];
  const [unitInput,fieldInput,mobilityInput]=inputs;
  const units=unitInput.data,field=fieldInput.data,mobility=mobilityInput.data;
  assert.equal(units.schema,"yautja.clan-war-unit-sprites.v1");
  assert.equal(field.schema,"yautja.clan-war-native-field-art.v1");
  assert.equal(mobility.schema,"yautja.mobility-source-art.20261202");
  assert.equal(units.entries.length,60);assert.equal(new Set(units.entries.map(row=>row.unitId)).size,30);
  assert.equal(field.entries.length,30);assert.equal(field.entries.filter(row=>row.kind==="props").length,12);
  assert.equal(field.entries.filter(row=>row.kind==="structures").length,18);
  assert.equal(mobility.entries.length,40);assert.equal(new Set(mobility.entries.map(row=>row.id)).size,40);
  assert.equal(mobility.entries.filter(row=>row.eligible).length,38);
  assert.equal(mobility.entries.filter(row=>row.eligible&&!row.alreadyPublic).length,28);
  assert.equal(mobility.entries.filter(row=>row.eligible&&row.alreadyPublic).length,10);
  assert.equal(units.humanArtValidated,false);assert.equal(units.canonCertified,false);
  assert.equal(field.humanArtValidated,false);assert.equal(field.canonCertified,false);
  assert.deepEqual(mobility.entries.filter(row=>!row.eligible).map(row=>row.index).sort((a,b)=>a-b),[1,6]);
  for(const input of inputs)
    assert.equal(git(["rev-parse",sourceCommit+":"+input.path]),input.gitBlob,"Registry differs from tested source: "+input.path);
  const evidence=loadEvidence(root,evidencePath,sourceCommit,sourceAppTree);
  const gallery=coreCoverage(evidence,[/production components decode 12 props, 18 structure cells and 60 authored unit views/i]);
  const native=new Map();
  for(const item of [...units.entries,...field.entries,...mobility.entries.filter(row=>row.eligible)]){
    assert(item.src?.startsWith("/game/")&&!item.src.includes(".."),"Literal public game source required");
    assert(HASH.test(item.sha256),"Native SHA256 required");
    if(native.has(item.src)){assert.equal(native.get(item.src).sha256,item.sha256);continue;}
    native.set(item.src,{src:item.src,sha256:item.sha256,...sourceState(root,"public"+item.src,item.sha256,requireMounted)});
  }
  const nativeStatus=entry=>native.get(entry.src)?.verified?"VERIFIED_BYTES":"NOT_MOUNTED";
  const coreSources=unique([...units.entries,...field.entries].map(row=>row.src));
  const spriteRows=[
    ...ordered(units.entries).map(item=>({
      id:item.id,label:item.label,category:"UNIT_POSE",identity:item.unitId,facing:item.facing,
      source:item.src,sourceSha256:item.sha256,originalSourceCommit:units.sourceCommit,
      sourceRect:item.sourceRect.join(","),pivot:item.groundPivot.join(","),
      consumer:"ClanWarUnitSprite · Ops V115 / RTS W133",
      implementationStatus:"INTEGRATED_STATIC_POSE",technicalStatus:gallery.qualified?"QUALIFIED":"PENDING",
      sourceByteStatus:nativeStatus(item),proofIds:gallery.ids.join(" | "),
      notes:"Une pose native "+item.facing+" ; pas une animation. Pivot au sol. Aucune validation humaine ou canonique.",
    })),
    ...ordered(field.entries).map(item=>({
      id:item.id,label:item.label,category:item.kind==="props"?"FIELD_PROP":"STRUCTURE_CARD",
      identity:item.sourceDesignId,facing:"authored",source:item.src,sourceSha256:item.sha256,
      originalSourceCommit:field.sourceCommit,sourceRect:item.sourceRect.join(","),pivot:item.pivot.join(","),
      consumer:item.kind==="props"?"ClanWarFieldSprite · rôle/état réel":"ClanWarStructureSprite · Conseil / contrats existants",
      implementationStatus:item.kind==="props"?"INTEGRATED_PROP":"INTEGRATED_REFERENCE_CARD",
      technicalStatus:gallery.qualified?"QUALIFIED":"PENDING",sourceByteStatus:nativeStatus(item),
      proofIds:gallery.ids.join(" | "),notes:item.kind==="props"?
        "Objet ou état original du projet ; aucun obstacle supplémentaire créé.":
        "18 fiches de Conseil ; 12 structures jouables préexistantes illustrées au total. Ce lot ne crée pas 18 constructions.",
    })),
  ];
  assert.equal(spriteRows.length,90);assert.equal(new Set(spriteRows.map(row=>row.id)).size,90);
  const mobilityReports=evidence.reports.filter(report=>report.qualified&&report.kind==="mobility-browser-20261202");
  const mobilityRows=[...mobility.entries].sort((a,b)=>a.index-b.index).map(item=>{
    const report=mobilityReports.find(entry=>["desktop","touch-390"].every(device=>
      entry.raw.scenarios.some(scenario=>scenario.id===device+":"+item.id&&scenario.passed===true&&
        scenario.modelId===item.id&&scenario.source===item.src&&scenario.sha256===item.sha256&&
        scenario.sourceBlob===item.sourceBlob)));
    return {id:item.id,index:item.index,label:item.name,category:"MOBILITY_PREVIEW",
      source:item.src??item.sourcePath,originalPath:item.sourcePath,sourceSha256:item.sha256,sourceBlob:item.sourceBlob,
      originalSourceCommit:mobility.sourceCommit,
      status:!item.eligible?"EXCLUDED_SOURCE_CORRECTION":item.alreadyPublic?"EXISTING_PUBLIC_PREVIEW":"COPIED_PREVIEW",
      technicalStatus:!item.eligible?"SOURCE_CORRECTION_REQUIRED":report?"QUALIFIED":"PENDING",
      sourceByteStatus:item.eligible?nativeStatus(item):"EXCLUDED_NOT_REQUIRED",
      consumer:"Garage / catalogue de forge existant",proofIds:report?report.id:"",
      notes:(item.excludedReason??item.sourceNotes??"")+" Aperçu statique uniquement : aucun achat, pilotage, recrutement ou mouvement ajouté.",
    };
  });
  const definitions=[
    ["ASSAUT-ARRIVEES","Assaut · arrivées physiques",[/occupied arrival postpones its authored wave/i]],
    ["ASSAUT-CONTACT","Assaut · contact des formations",[/actual contact reduces formation HP/i]],
    ["RTS-GROUPE","RTS · ordres de groupe durables",[/RTS formations receive distinct orders in one durable commit/i]],
    ["RTS-VERROU","RTS · concurrence réelle entre deux onglets",[/another real tab blocks the native tick/i]],
    ["RTS-TENUE","RTS · défense groupée et reprise",[/committed group defence survives an actual page reload/i]],
    ["OUTER-BRIEFING","Outer Ops · préparation des trois mandats",[/three Outer Ops preflight focuses are read-only/i]],
    ["OUTER-CAUSALITE","Outer Ops · deux ordres causaux et rapport unique",[/Outer Ops halt and second order survive reload/i,/Outer Ops detour and second order survive reload/i]],
  ];
  const gameplayRows=definitions.map(([id,label,patterns])=>{
    const proof=coreCoverage(evidence,patterns);
    return {id:"CW-20261202-"+id,label,category:id.split("-")[0],status:proof.qualified?"TECHNICAL_SLICE_QUALIFIED":"INTEGRATED_PENDING_QA",
      technicalStatus:proof.qualified?"QUALIFIED":"PENDING",proofIds:proof.ids.join(" | "),
      scope:"Composants de production et réducteurs réels, hôte de recette déclaré.",
      notes:"La qualification de cette tranche ne ferme pas la guerre de clans complète, le multijoueur distant ou la revue artistique."};
  });
  const hero=heroCoverage(evidence);
  const settlement=evidence.checks.filter(check=>check.qualified&&
    evidence.reports.some(report=>report.id===check.reportId&&report.kind==="qualification-v1")&&
    check.detail.includes("tests/clan-war-hero-action-v116.test.mjs"));
  gameplayRows.push(
    {id:"CW-20261202-CLASSIC-ENTREE",label:"Mission classique · entrée native et reprise",category:"CLASSIC",
      status:hero.qualified?"TECHNICAL_SLICE_QUALIFIED":"INTEGRATED_PENDING_QA",
      technicalStatus:hero.qualified?"QUALIFIED":"PENDING",proofIds:hero.ids.join(" | "),scope:"Entrée et reprise de HuntCanvas natif dans la session dédiée.",
      notes:"Preuve native dédiée d'entrée/reprise seulement. Fin complète de mission, victoire, récompenses et extraction restent distinctes ; nativeCompletionQualified:false."},
    {id:"CW-20261202-CLASSIC-REGLEMENT",label:"Mission classique · adaptateur de règlement",category:"CLASSIC",
      status:settlement.length?"TECHNICAL_SLICE_QUALIFIED":"INTEGRATED_PENDING_QA",
      technicalStatus:settlement.length?"QUALIFIED":"PENDING",proofIds:settlement.map(check=>check.id).join(" | "),
      scope:"Réducteur de règlement et MissionResult synthétique en test Node ; pas une fin de mission native jouée.",
      notes:"Un test de règlement synthétique ne constitue pas une victoire jouée dans HuntCanvas."},
    {id:"CW-20261202-MOBILITY",label:"Mobilité · aperçu des sources au garage",category:"MOBILITY",
      status:mobilityRows.filter(row=>row.technicalStatus==="QUALIFIED").length===38?"TECHNICAL_SLICE_QUALIFIED":"INTEGRATED_PENDING_QA",
      technicalStatus:mobilityRows.filter(row=>row.technicalStatus==="QUALIFIED").length===38?"QUALIFIED":"PENDING",
      proofIds:mobilityReports.map(report=>report.id).join(" | "),scope:"38 aperçus, 2 exclusions, desktop et tactile Chromium.",
      notes:"Aucun nouveau véhicule pilotable, achat ou compagnon n'est déduit d'un aperçu."});
  let pit=null;
  if(fs.existsSync(path.resolve(root,pitAuditPath))){const input=read(root,pitAuditPath);inputs.push(input);pit=input.data;}
  if(pit){
    assert.equal(pit.runtimeIntegrated,false);assert.equal(pit.copiedSprites,false);
    assert.equal(pit.images.length,99);assert.equal(pit.identities.length,16);
    assert.equal(new Set(pit.images.map(image=>image.path)).size,99);
  }
  const pitRows=pit?ordered(pit.images).map(image=>{
    const identity=pit.identities.find(item=>item.id===image.subjectId);assert(identity);
    return {id:image.id,identity:image.subjectId,label:identity.name,action:image.actionId,frame:image.frameIndex,
      status:"AUDITED_RESERVE_NOT_INTEGRATED",technicalStatus:"PENDING",source:image.path,
      sourceBlob:image.gitBlobSha,sourceCommit:pit.sourceSha,
      consumer:"Aucun combat intégré par ce lot",proofIds:"",
      notes:"Identité originale réservée ; pivots/orientations/états natifs et admission runtime à compléter. Aucune greffe sur un combattant existant.",
    };
  }):[{id:"PIT-AUDIT-PENDING",identity:"",label:"Audit source absent",action:"",frame:"",
    status:"PENDING",technicalStatus:"PENDING",source:pitAuditPath,sourceBlob:"",sourceCommit:"",
    consumer:"Aucune intégration affirmée",proofIds:"",notes:"Les 99 poses prévues ne sont pas inventoriées tant que leur audit réel n'est pas fourni."}];
  const bibleRows=[
    ["CW130-SYS-024","Chantier historique CW130-SYS-024","docs/clan-war-v130/README.md"],
    ["CW144-RTS-012","Chantier RTS historique CW144-RTS-012","docs/clan-war-v144/README.md"],
    ["BACK152-023","Backlog historique BACK152-023","docs/clan-war-v152/README.md"],
    ["V151-026","V115 ne conquiert pas de territoire et ne modifie pas l'XP V85","docs/clan-war-v151/QA_V151_Production_Sources.csv"],
    ["V151-027","Synchronisation serveur autoritaire des résultats et troupes","docs/clan-war-v151/QA_V151_Production_Sources.csv"],
    ["V151-028","Manette physique pour les quatre modes","docs/clan-war-v151/QA_V151_Production_Sources.csv"],
    ["V151-029","Lisibilité mobile combat, gauntlet et atlas","docs/clan-war-v151/QA_V151_Production_Sources.csv"],
  ].map(([id,label,source])=>({id,label,status:"PARTIEL",source,sourceCommit,
    proofIds:gameplayRows.filter(row=>row.technicalStatus==="QUALIFIED").map(row=>row.id).join(" | "),
    notes:"Avenant technique, sans écrasement du suivi historique. Serveur distant, manette physique, parcours complet et revue artistique non clos."}));
  const qaRows=evidence.checks.map(check=>({id:check.id,label:check.label,category:"DECLARED_CHECK",
    status:check.status,technicalStatus:check.qualified?"QUALIFIED":"PENDING",source:check.report,sourceCommit:check.sourceCommit,
    proofIds:check.reportId,notes:check.detail}));
  if(!qaRows.length)qaRows.push({id:"EVIDENCE-PENDING",label:"Preuves techniques non fournies",category:"TECHNICAL",
    status:"PENDING",technicalStatus:"PENDING",source:"",sourceCommit,proofIds:"",notes:"Aucun PASS déduit de la présence du code ou des sprites."});
  qaRows.push(...QA_MANUAL.map(([id,label,notes])=>({id,label,category:"MANUAL_OR_EXTERNAL",
    status:"PENDING",technicalStatus:"PENDING",source:"",sourceCommit,proofIds:"",notes})));
  const summaryCounts={unitIdentities:30,unitPoses:60,unitSourceFiles:unique(units.entries.map(row=>row.src)).length,
    props:12,structureCards:18,fieldSourceFiles:unique(field.entries.map(row=>row.src)).length,
    existingPlayableStructuresIllustrated:12,newPlayableStructuresCreated:0,spriteEntries:90,coreSourceFiles:coreSources.length,
    mobilityModels:40,mobilityEligiblePreviews:38,mobilityCopiedPreviews:28,mobilityAlreadyPublic:10,mobilityExcluded:2,
    pitReservePoses:pit?pit.images.length:null,pitReserveIdentities:pit?pit.identities.length:null,pitCombatIntegrations:0,
    technicalReports:evidence.reports.length,qualifiedReports:evidence.reports.filter(report=>report.qualified).length,
    sourceFilesMounted:[...native.values()].filter(item=>item.mounted).length,sourceFilesDeclared:native.size,
    humanArtApprovals:0,canonicalOneToOneCertifications:0};
  const summaryRows=Object.entries(summaryCounts).map(([id,value])=>({id,label:id,value:value??"PENDING",
    scope:"Comptage exact de cette livraison ; fiches, sources et gameplay sont distincts.",source:DEFAULT_OUTPUT}));
  for(const [index,link]of evidence.links.entries())summaryRows.push({id:"evidence-link-"+(index+1),label:link.label,
    value:link.url,scope:"Lien de preuve fourni par le manifeste, sans inférence de réussite.",source:""});
  summaryRows.push(
    {id:"spriteQualified",label:"Fiches sprites qualifiées techniquement",value:'=COUNTIF(\'Sprites\'!K2:K91,"QUALIFIED")',formula:true,
      scope:"Formule sur les 90 lignes, pas acceptation artistique.",source:"Sprites"},
    {id:"mobilityQualified",label:"Aperçus mobilité qualifiés techniquement",value:'=COUNTIF(\'Mobilité\'!I2:I41,"QUALIFIED")',formula:true,
      scope:"Deux exclusions restent des corrections de source.",source:"Mobilité"},
    {id:"biblePartial",label:"Exigences historiques maintenues partielles",value:'=COUNTIF(\'Suivi bible\'!C2:C8,"PARTIEL")',formula:true,
      scope:"Aucune clôture globale induite par cet avenant.",source:"Suivi bible"});
  const sheets=[
    {name:"Résumé",columns:cols(["id","Mesure",34],["label","Libellé",44],["value","Valeur",24],["scope","Portée",75],["source","Source",70]),rows:summaryRows},
    {name:"Sprites",columns:cols(["id","ID",24],["label","Libellé",38],["category","Catégorie",23],["identity","Identité",24],
      ["facing","Orientation",18],["source","Ressource source",70],["sourceSha256","SHA256",68],["sourceRect","Rectangle natif",24],
      ["pivot","Pivot natif",22],["implementationStatus","Intégration",30],["technicalStatus","QA technique",18],
      ["sourceByteStatus","Octets contrôlés",22],["consumer","Consommateur",56],["proofIds","Preuves",70],["notes","Limites",90]),rows:spriteRows},
    {name:"Mobilité",columns:cols(["id","ID",32],["index","Numéro",10],["label","Modèle",38],["source","Ressource",70],
      ["sourceSha256","SHA256",68],["sourceBlob","Blob source",44],["originalSourceCommit","Commit d'origine",44],["status","Intégration",32],
      ["technicalStatus","QA technique",23],["sourceByteStatus","Octets contrôlés",22],["consumer","Contexte",40],["proofIds","Preuves",50],["notes","Notes / limites",100],["originalPath","Archive source conservée",100]),rows:mobilityRows},
    {name:"Gameplay",columns:cols(["id","Tranche",34],["label","Changement",55],["category","Mode",18],["status","État de la tranche",34],
      ["technicalStatus","QA technique",18],["scope","Portée",80],["proofIds","Preuves",85],["notes","Reste ouvert",100]),rows:gameplayRows},
    {name:"QA",columns:cols(["id","ID",68],["label","Contrôle",90],["category","Type",26],["status","Résultat observé",22],
      ["technicalStatus","Qualification",20],["source","Rapport",75],["sourceCommit","Commit testé",44],["proofIds","Référence",38],["notes","Détail / limite",100]),rows:qaRows},
    {name:"Suivi bible",columns:cols(["id","Exigence",28],["label","Libellé",90],["status","Statut historique",22],["source","Suivi d'origine",85],
      ["sourceCommit","Commit de l'avenant",44],["proofIds","Tranches reliées",90],["notes","Limites conservées",100]),rows:bibleRows},
    {name:"Réserve PIT",columns:cols(["id","Pose source",45],["identity","Identité réservée",28],["label","Nom",38],["action","Action",24],
      ["frame","Image",12],["status","État",34],["technicalStatus","Admission combat",20],["source","Chemin sur la branche source",110],
      ["sourceBlob","Blob Git",44],["sourceCommit","Commit source distinct",44],["consumer","Runtime",42],["notes","Blocages",100]),rows:pitRows},
  ];
  return {schema:"yautja.clan-war-integration.export.20261202",date:"2026-12-02",repository:REPO,sourceCommit,sourceAppTree,
    scope:"Avenant sprites et quatre gameplays de la session de guerre dédiée ; aucun effet de campagne implicite.",
    policy:{humanArtValidated:false,canonCertified:false,remoteMultiplayerValidated:false,physicalControllerValidated:false,
      productionPublished:false,campaignEffectsGranted:false,staticPosesAreAnimations:false,pitReserveIntegrated:false},
    counts:summaryCounts,inputs:inputs.map(({path,sha256,gitBlob,bytes})=>({path,sha256,gitBlob,bytes:bytes.length})),
    evidence:{reports:evidence.reports.map(report=>{const record={...report};delete record.raw;return record;}),captures:evidence.captures,links:evidence.links},
    nativeSources:[...native.values()].sort((a,b)=>a.src.localeCompare(b.src,"en")),sheets};
}
const CSV_COLUMNS=["section","id","label","category","status","technicalStatus","sourceCommit","sourcePath","sourceSha256","consumer","proofIds","notes"];
const safeCell=value=>{const s=text(value);return /^[=+@-]/.test(s)?"'"+s:s;};
export function clanWarCsvRows20261202(report){
  return report.sheets.flatMap(sheet=>sheet.rows.map(row=>[
    sheet.name,row.id,row.label??row.id,row.category??"",row.status??row.implementationStatus??"",
    row.technicalStatus??"",row.sourceCommit??row.originalSourceCommit??report.sourceCommit,row.source??"",
    row.sourceSha256??row.sourceBlob??"",row.consumer??row.scope??"",row.proofIds??"",
    row.notes??(row.value!==undefined?text(row.value)+" · "+(row.scope??""):""),
  ].map(safeCell)));
}
export function encodeClanWarCsv20261202(report){
  const lines=[CSV_COLUMNS,...clanWarCsvRows20261202(report)].map(row=>row.map(cell=>'"'+text(cell).replaceAll('"','""')+'"').join(";"));
  return "\ufeff"+lines.join("\r\n")+"\r\n";
}
export function parseClanWarCsv20261202(raw){
  const s=raw.replace(/^\ufeff/,""),rows=[];let row=[],cell="",quoted=false;
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(quoted){if(c==='"'&&s[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}
    else if(c==='"'){assert.equal(cell,"","Quote in unquoted CSV field");quoted=true;}
    else if(c===";"){row.push(cell);cell="";}
    else if(c==="\r"&&s[i+1]==="\n"){row.push(cell);rows.push(row);row=[];cell="";i++;}
    else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell="";}
    else cell+=c;
  }
  assert(!quoted,"Unclosed CSV quote");if(cell||row.length){row.push(cell);rows.push(row);}
  return rows;
}
function main(){
  const args=process.argv.slice(2),options={};let check=false;
  for(let i=0;i<args.length;i++){
    if(args[i]==="--check"){check=true;continue;}
    if(args[i]==="--require-mounted"){options.requireMounted=true;continue;}
    const names={"--output":"output","--evidence":"evidencePath","--source-commit":"sourceCommit","--pit-audit":"pitAuditPath"};
    const key=names[args[i]];assert(key&&args[i+1]&&!args[i+1].startsWith("--"),"Unknown or incomplete option: "+args[i]);options[key]=args[++i];
  }
  const output=path.resolve(options.output??DEFAULT_OUTPUT),csv=output.replace(/\.json$/i,".csv");
  assert(output!==csv,"JSON output suffix required");
  const report=buildClanWarIntegration20261202(options),json=JSON.stringify(report,null,2)+"\n",encoded=encodeClanWarCsv20261202(report);
  assert.deepEqual(parseClanWarCsv20261202(encoded),[CSV_COLUMNS,...clanWarCsvRows20261202(report)],"CSV readback differs");
  if(check){assert.equal(fs.readFileSync(output,"utf8"),json,"JSON inventory changed");assert.equal(fs.readFileSync(csv,"utf8"),encoded,"CSV inventory changed");}
  else {fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,json);fs.writeFileSync(csv,encoded);}
  console.log(JSON.stringify({status:check?"CHECKED":"EXPORTED",sourceCommit:report.sourceCommit,counts:report.counts,
    sheets:report.sheets.map(sheet=>({name:sheet.name,rows:sheet.rows.length})),json:output,csv}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
