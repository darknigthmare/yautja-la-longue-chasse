#!/usr/bin/env node
/** A separate command-console addendum; historical exports and sheets stay intact. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {buildClanWarIntegration20261202,encodeClanWarCsv20261202,parseClanWarCsv20261202,clanWarCsvRows20261202} from "./export-clan-war-integration-20261202.mjs";

const OUTPUT="production/CLAN_WAR_COMMAND_20261202.json";
const REGISTRY="app/game/data/clanWarConsoleArt.json";
const HASH=/^[a-f0-9]{64}$/,SHA=/^[a-f0-9]{40}$/;
const IDS=["council-room","council-table","archive-terminal","berth-console","armory-rack","medical-bed"];
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const blob=bytes=>createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
const asText=value=>value===undefined?"":typeof value==="string"?value:JSON.stringify(value);
function regular(root,file){
  assert.equal(typeof file,"string");assert(file&&!file.includes("\0"));
  const full=path.resolve(root,file),relative=path.relative(root,full);
  assert(relative&&relative!==".."&&!relative.startsWith(".."+path.sep)&&!path.isAbsolute(relative),"Evidence outside checkout");
  let cursor=root;
  for(const part of relative.split(path.sep)){cursor=path.join(cursor,part);assert(!fs.lstatSync(cursor).isSymbolicLink(),"Linked evidence refused");}
  assert(fs.statSync(full).isFile(),"Regular evidence required");
  return full;
}
function read(root,file){
  const full=regular(root,file);assert(fs.statSync(full).size<=20*1024*1024,"Bounded JSON evidence required");
  const bytes=fs.readFileSync(full);
  return {path:path.relative(root,full).split(path.sep).join("/"),data:JSON.parse(bytes.toString("utf8")),sha256:sha(bytes),gitBlob:blob(bytes),bytes:bytes.length};
}
function optional(root,file){return file&&fs.existsSync(path.resolve(root,file))?read(root,file):null;}
function png(root,reportFile,capture){
  assert.equal(capture.status,"CAPTURED_UNREVIEWED_ART");assert(HASH.test(capture.sha256??""));
  const target=path.isAbsolute(capture.path)?capture.path:path.join(path.dirname(reportFile),capture.path);
  const full=regular(root,target);assert(fs.statSync(full).size<=20*1024*1024);
  const bytes=fs.readFileSync(full);
  assert(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),"Real PNG capture required");
  assert.equal(sha(bytes),capture.sha256,"Capture bytes differ");
  return {path:path.relative(root,full).split(path.sep).join("/"),sha256:capture.sha256,status:capture.status,viewport:capture.viewport??null};
}
/** Structural checks are independent of filesystem proof and never imply UI coverage. */
export function inspectCommandConsoleEvidence20261202(raw,{sourceCommit,sourceAppTree}){
  assert.equal(raw.schema,"yautja.clan-war.command-console-browser.20261202");
  assert.equal(raw.sourceCommit,sourceCommit,"Command evidence belongs to another commit");
  assert.equal(raw.sourceAppTree,sourceAppTree,"Command evidence belongs to another app tree");
  assert(["PASS","FAIL","RUNNING"].includes(raw.status));assert.equal(typeof raw.passed,"boolean");
  assert.equal(raw.status==="PASS",raw.passed,"Command status flags disagree");
  for(const key of ["checks","captures","errors","httpErrors","requestFailures","servedNativeArt","servedScripts","mobileContexts"])
    assert(Array.isArray(raw[key]),"Missing command evidence array: "+key);
  assert.equal(raw.humanArtValidated,false);assert.equal(raw.canonCertified,false);
  assert.equal(raw.physicalGamepad,false);assert.equal(raw.physicalTouchDevice,false);
  for(const item of raw.checks){assert.equal(typeof item.name,"string");assert(item.name.length>0);assert.equal(typeof item.passed,"boolean");}
  assert.equal(new Set(raw.checks.map(item=>item.name)).size,raw.checks.length,"Duplicate command observations");
  const passed=raw.status==="PASS"&&raw.passed&&raw.errors.length===0&&raw.httpErrors.length===0&&
    raw.requestFailures.length===0&&raw.checks.length>0&&raw.checks.every(item=>item.passed);
  if(raw.status==="PASS")assert(passed,"A command PASS needs real checks and no page, HTTP or request errors");
  return {status:raw.status,observedPassed:passed};
}
function proofRows(input,passed){
  return (input?.data.checks??[]).map((check,index)=>({id:"COMMAND-CHECK-"+String(index+1).padStart(3,"0"),label:check.name,
    category:"COMMAND_BROWSER",status:check.passed?"PASS":"FAIL",technicalStatus:passed&&check.passed?"QUALIFIED":"PENDING",
    source:input.path,sourceCommit:input.data.sourceCommit,proofIds:"command-console",notes:asText(check.detail)}));
}
export function buildClanWarCommand20261202(options={}){
  const root=path.resolve(options.root??process.cwd());
  const report=buildClanWarIntegration20261202({...options,root});
  const git=args=>execFileSync("git",args,{cwd:root,encoding:"utf8",stdio:["ignore","pipe","pipe"],maxBuffer:20*1024*1024}).trim();
  const registry=read(root,REGISTRY),art=registry.data;
  assert.equal(art.schema,"yautja.clan-war-console-art.v1");assert(SHA.test(art.baseCommit));
  assert.deepEqual(art.entries.map(item=>item.id),IDS);assert.equal(art.policy.newBinaryFiles,0);
  assert.equal(git(["rev-parse",report.sourceCommit+":"+REGISTRY]),registry.gitBlob,"Console registry differs from tested source");
  const assets=art.entries.map(item=>{
    assert.equal(item.path,"public"+item.src);assert(/^public\/game\/clan-ship\/(?:props|interiors)\/[a-z-]+-v1\.webp$/.test(item.path));
    assert(HASH.test(item.sha256)&&SHA.test(item.gitBlob));assert.equal(item.humanArtValidation,false);
    assert.equal(git(["rev-parse",report.sourceCommit+":"+item.path]),item.gitBlob,"Console Git identity differs: "+item.id);
    let mounted=false;
    if(fs.existsSync(path.resolve(root,item.path))){
      const bytes=fs.readFileSync(regular(root,item.path));mounted=true;
      assert.equal(bytes.length,item.bytes);assert.equal(sha(bytes),item.sha256);assert.equal(blob(bytes),item.gitBlob);
      assert.equal(bytes.subarray(0,4).toString(),"RIFF");assert.equal(bytes.subarray(8,12).toString(),"WEBP");
    }else assert(!options.requireMounted,"Required console source missing: "+item.path);
    return {...item,mounted,bytesVerified:mounted,served:false,auditVerified:false};
  });
  const command=optional(root,options.commandReportPath),artReport=optional(root,options.artReportPath);
  const qa=report.sheets.find(sheet=>sheet.name==="QA").rows;
  const gameplay=report.sheets.find(sheet=>sheet.name==="Gameplay").rows;
  const summary=report.sheets.find(sheet=>sheet.name==="Résumé").rows;
  const receiptRecords=report.evidence.reports.filter(item=>item.kind==="qualification-v1"&&item.qualified);
  const receiptChecks=receiptRecords.flatMap(item=>read(root,item.path).data.checks.map(check=>({...check,reportId:item.id,report:item.path})));
  const commandGate=file=>receiptChecks.some(check=>check.status==="PASS"&&asText(check.command).includes(file));
  const buildGate=commandGate("scripts/build-production-v94.mjs");
  let commandObserved=false,commandQualified=false,artQualified=false;
  let captures=[],commandChecks=[],sourceSnapshotVerified=false,buildSnapshotVerified=false;
  if(command){
    const raw=command.data,state=inspectCommandConsoleEvidence20261202(raw,report);
    commandObserved=state.observedPassed;commandChecks=raw.checks;
    captures=raw.captures.map(capture=>png(root,command.path,capture));
    for(const served of raw.servedNativeArt){
      const asset=assets.find(item=>item.id===served.id);assert(asset,"Unknown served console identity");
      assert.equal(served.path,asset.src);assert.equal(served.sha256,asset.sha256);
      assert.equal(served.sourceSha256,asset.sha256);assert.equal(served.builtSha256,asset.sha256);
      assert.equal(served.bytes,asset.bytes);assert.equal(served.matches,true);
      asset.served=true;
    }
    for(const served of raw.servedScripts){
      assert(served.path.startsWith("/_next/static/")&&!served.path.split("/").includes(".."),"Nonliteral built script");
      assert(HASH.test(served.sha256??""));assert.equal(served.sha256,served.builtSha256);assert.equal(served.matches,true);
      const bytes=fs.readFileSync(regular(root,".next/"+served.path.slice("/_next/".length)));
      assert.equal(sha(bytes),served.sha256,"Served script differs from the current Next build");
    }
    if(commandObserved){
      assert(captures.length>0&&raw.servedScripts.length>0,"Real command captures and served scripts required");
      assert(assets.every(asset=>asset.mounted&&asset.served),"All six exact native console sources must be mounted and served");
      assert(raw.sourceBefore&&raw.sourceAfter);assert.deepEqual(raw.sourceBefore,raw.sourceAfter);
      const required=["app/game/GameClient.tsx","app/game/ClanWarPanelV85.tsx","app/game/ClanWarOperationsV115.tsx",
        "app/game/ClanWarHeroActionV116.tsx","app/game/HuntCanvas.tsx",REGISTRY];
      assert(required.every(file=>Object.hasOwn(raw.sourceBefore,file)),"Command source snapshot is incomplete");
      for(const [file,hash]of Object.entries(raw.sourceBefore)){
        assert(file.startsWith("app/")&&!file.split("/").includes("..")&&HASH.test(hash),"Invalid application fingerprint");
        const committed=execFileSync("git",["show",report.sourceCommit+":"+file],{cwd:root,maxBuffer:20*1024*1024});
        assert.equal(sha(committed),hash,"Played source fingerprint differs from the tested commit: "+file);
        assert.equal(sha(fs.readFileSync(regular(root,file))),hash);
      }
      sourceSnapshotVerified=true;
      assert.equal(typeof raw.buildIdBefore,"string");assert(raw.buildIdBefore.length>0);
      assert.equal(raw.buildIdBefore,raw.buildIdAfter);assert.equal(fs.readFileSync(regular(root,".next/BUILD_ID"),"utf8").trim(),raw.buildIdBefore);
      buildSnapshotVerified=true;
    }
    commandQualified=commandObserved&&buildGate&&commandGate("scripts/qa-clan-war-command-20261202.mjs")&&
      sourceSnapshotVerified&&buildSnapshotVerified;
    qa.push(...proofRows(command,commandQualified));
  }
  if(artReport){
    const raw=artReport.data;assert.equal(raw.schema,"yautja.clan-war-console-art-check.v1");
    assert(["PASS","FAIL","PENDING"].includes(raw.status));assert.equal(raw.sourceBaseCommit,art.baseCommit);
    assert.equal(raw.humanArtApprovalRecorded,false);assert.equal(raw.canonicalOneToOneCertified,false);
    assert(Array.isArray(raw.entries));assert.equal(new Set(raw.entries.map(item=>item.id)).size,raw.entries.length);
    for(const measured of raw.entries){
      const asset=assets.find(item=>item.id===measured.id);assert(asset,"Unknown console audit identity");
      for(const key of ["path","bytes","gitBlob","sha256","width","height"])assert.equal(measured[key],asset[key],"Audit/registry mismatch: "+asset.id+"/"+key);
      if(asset.alpha){
        assert(measured.alpha);assert.equal(measured.alpha.threshold,asset.alphaThreshold);
        assert.deepEqual(measured.alpha.bounds,asset.visibleBounds);assert(measured.alpha.visiblePixels>0&&measured.alpha.transparentPixels>0);
        assert.equal(measured.alpha.edgeVisiblePixels,0);
      }else assert.equal(measured.alpha,null);
      asset.auditVerified=asset.bytesVerified;
    }
    if(raw.status==="PASS"){
      assert.equal(raw.assetCount,6);assert.equal(raw.newBinaryFiles,0);assert.equal(raw.nativeBytesUnchanged,true);
      assert.equal(raw.entries.length,6);assert(assets.every(asset=>asset.auditVerified),"Audit needs six actual mounted native files");
      artQualified=commandGate("scripts/audit-clan-war-console-art-20261202.mjs");
    }
  }
  for(const asset of assets)qa.push({id:"COMMAND-ART-"+asset.id,label:asset.label,category:"COMMAND_NATIVE_WEBP",
    status:asset.bytesVerified?"PASS":"PENDING",technicalStatus:asset.auditVerified&&artQualified?"QUALIFIED":"PENDING",
    source:asset.path,sourceCommit:report.sourceCommit,proofIds:artReport?"command-art":"",
    notes:"Existing static illustration only; "+asset.contexts.join(", ")+". Git blob "+asset.gitBlob+
      "; mounted="+asset.mounted+"; served="+asset.served+"; alpha audit="+asset.auditVerified+". No new sprite or combat actor."});
  if(!command)qa.push({id:"COMMAND-REPORT-PENDING",label:"Command console browser evidence absent",category:"COMMAND_BROWSER",
    status:"PENDING",technicalStatus:"PENDING",source:options.commandReportPath??"",sourceCommit:report.sourceCommit,
    proofIds:"",notes:"No UI qualification inferred from source code or artwork."});
  if(!artReport)qa.push({id:"COMMAND-ART-REPORT-PENDING",label:"Console art audit absent",category:"COMMAND_NATIVE_WEBP",
    status:"PENDING",technicalStatus:"PENDING",source:options.artReportPath??"",sourceCommit:report.sourceCommit,
    proofIds:"",notes:"Six declared source bindings are not a completed alpha/source-manifest audit."});
  const named=patterns=>({qualified:commandQualified&&patterns.every(pattern=>commandChecks.some(check=>check.passed&&pattern.test(check.name))),
    ids:commandChecks.flatMap((check,index)=>patterns.some(pattern=>pattern.test(check.name))?
      ["COMMAND-CHECK-"+String(index+1).padStart(3,"0")]:[])});
  const hqPatterns=["desktop","touch-390","touch-320"].flatMap(label=>[
    new RegExp("^"+label+": real command stations, native art and modal keyboard confinement$"),
    new RegExp("^"+label+": Escape closes only the command modal and restores focus$"),
    new RegExp("^"+label+": front order reaches the actual strategic theater$"),
    new RegExp("^"+label+": permanent deployment shortcut opens actual forces and garrisons$"),
    new RegExp("^"+label+": records shortcut, independent archives and campaign preservation$"),
  ]);
  const hq=named(hqPatterns);
  if(hq.qualified){
    assert([1440,390,320].every(width=>captures.some(capture=>capture.viewport?.width===width)),"Three actual viewport captures required");
    for(const width of [390,320])assert(command.data.mobileContexts.some(context=>context.width===width&&context.isMobile===true&&
      context.hasTouch===true&&context.input?.maxTouchPoints>0&&context.input?.coarsePointer===true),"Actual touch context missing");
    for(const label of ["desktop","touch-390","touch-320"]){
      const check=commandChecks.find(item=>item.name===label+": real command stations, native art and modal keyboard confinement");
      assert.deepEqual(check.detail.stations.map(station=>station.station),["conduct","deployment","records"]);
    }
  }
  const outer=named([/^Read-only real operations service: outer$/]);
  outer.qualified=outer.qualified&&gameplay.some(row=>row.id==="CW-20261202-OUTER-CAUSALITE"&&row.technicalStatus==="QUALIFIED");
  const mandate=named([/^Native mandate tabs freeze the same run and canvas without changing equipment, upkeep or outcome$/,
    /^Returning from the mandate requires the real native Reprendre action$/,
    /^Escape leaves the mandate only, retains clan war and resumes the same canvas explicitly$/]);
  const combined=report.evidence.reports.find(item=>item.kind==="combined-browser-v1"&&item.qualified);
  const modal={qualified:false,ids:[]};
  if(combined){
    const raw=read(root,combined.path).data;
    const matches=raw.checks.filter(check=>check.status==="PASS"&&/^(rts|assault): a real management modal freezes the same field/.test(check.name));
    modal.qualified=["rts","assault"].every(mode=>matches.filter(check=>check.name.startsWith(mode+":")).length>=3);
    modal.ids=matches.map(check=>combined.id+":"+check.name);
  }
  const nodeProof=(file,marker)=>{
    const candidates=receiptChecks.filter(check=>check.status==="PASS"&&asText(check.command).includes(file));
    if(!candidates.length)return {qualified:false,ids:[]};
    const current=fs.readFileSync(regular(root,file));
    assert.equal(blob(current),git(["rev-parse",report.sourceCommit+":"+file]),"Node recipe differs from tested source");
    return {qualified:current.toString("utf8").includes(marker),ids:candidates.map(check=>check.reportId+":"+check.name)};
  };
  const cover=nodeProof("tests/clan-war-rts-group-orders.test.mjs","cover doctrine maximizes reachable covered destinations");
  const simultaneous=nodeProof("tests/clan-war-assault-arrivals-and-contact.test.mjs","real short-range formations meet on the line");
  const slices=[
    ["HQ","Poste de commandement · trois stations et focus",hq,"Production Next, 1440/390/320 ; navigation et dialogues réels."],
    ["OUTER","Cockpit et dossiers des détachements",outer,"Service vide en lecture seule sur desktop ; ordres et reprise du convoi dans la recette combinée."],
    ["MODAL-PAUSE","Pause de gestion sans tick ou rattrapage de combat",modal,"Recette combinée réelle RTS/Assaut ; trois observations par mode."],
    ["RTS-COVER","Doctrine RTS · destinations couvertes accessibles",cover,"Tests Node de production ; aucune certification d'un parcours cover joué ou de protection inventée."],
    ["ASSAUT-SIMULTANE","Assaut · résolution des rencontres simultanées",simultaneous,"Tests Node du réducteur de production ; pas une nouvelle animation ou victoire jouée."],
    ["MANDAT","Mandat du raid · objectifs, équipement et commandes",mandate,"Même raid/canvas, gel et reprise explicite sur desktop ; pas une mission native terminée."],
  ];
  for(const [id,label,proof,scope]of slices)gameplay.push({id:"CW-COMMAND-20261202-"+id,label,category:"COMMAND",
    status:proof.qualified?"TECHNICAL_SLICE_QUALIFIED":"INTEGRATED_PENDING_QA",technicalStatus:proof.qualified?"QUALIFIED":"PENDING",
    scope,proofIds:proof.ids.join(" | "),notes:"Session dédiée ; sept exigences historiques PARTIEL. Aucun effet campagne, résultat natif complet, serveur distant ou accord artistique ajouté."});
  const appendedReports=[
    ...(command?[{id:"command-console",kind:"command-console-browser-20261202",path:command.path,sha256:command.sha256,
      sourceCommit:report.sourceCommit,status:command.data.status,qualified:commandQualified,checkCount:commandChecks.length,captureCount:captures.length,
      scope:command.data.scope}]:[]),
    ...(artReport?[{id:"command-art",kind:"console-art-audit-v1",path:artReport.path,sha256:artReport.sha256,
      sourceBaseCommit:artReport.data.sourceBaseCommit,status:artReport.data.status,qualified:artQualified,checkCount:artReport.data.entries.length,
      captureCount:0,scope:artReport.data.scope}]:[]),
  ];
  report.inputs.push({path:registry.path,sha256:registry.sha256,gitBlob:registry.gitBlob,bytes:registry.bytes});
  report.evidence.reports.push(...appendedReports);report.evidence.captures.push(...captures);
  report.counts.technicalReports=report.evidence.reports.length;
  report.counts.qualifiedReports=report.evidence.reports.filter(item=>item.qualified).length;
  const addedCounts={commandConsoleDeclaredSources:6,commandConsoleMountedSources:assets.filter(asset=>asset.mounted).length,
    commandConsoleServedSources:assets.filter(asset=>asset.served).length,commandConsoleQualifiedSources:artQualified?6:0,
    commandConsoleNewBinaryFiles:0,commandConsoleNewCombatSprites:0};
  Object.assign(report.counts,addedCounts);
  for(const row of summary){
    if(Object.hasOwn(report.counts,row.id))row.value=report.counts[row.id];
    if(row.source==="production/CLAN_WAR_SPRITES_20261202.json")row.source=OUTPUT;
  }
  for(const [id,value]of Object.entries(addedCounts))summary.push({id,label:id,value,scope:"Six WebP déjà présents, illustration statique de console uniquement.",source:OUTPUT});
  report.addendumSchema="yautja.clan-war-command.export.20261202";
  report.scope="Avenant distinct de commandement, sources existantes et tranches techniques de la session de guerre dédiée.";
  report.commandAddendum={sourceCommit:report.sourceCommit,sourceAppTree:report.sourceAppTree,sourceBaseCommit:art.baseCommit,
    registry:{path:registry.path,sha256:registry.sha256,gitBlob:registry.gitBlob},assets,
    commandEvidence:command?{path:command.path,sha256:command.sha256,status:command.data.status,observedPassed:commandObserved,
      qualified:commandQualified,sourceSnapshotVerified,buildSnapshotVerified}:null,
    artEvidence:artReport?{path:artReport.path,sha256:artReport.sha256,status:artReport.data.status,sourceBaseCommit:artReport.data.sourceBaseCommit,
      qualified:artQualified,executionCommitNotDeclaredByAudit:true}:null,
    limits:["No new combat sprites or binary files.","Art audit base commit describes resource provenance, not its execution commit.",
      "Served scripts match the local stable Next build; its build command is linked only through the qualification receipt.",
      "Touch browser emulation is not a physical device test.","No native full-mission victory, remote multiplayer or human/canonical approval."]};
  assert.equal(report.sheets.find(sheet=>sheet.name==="Sprites").rows.length,90);
  assert.equal(report.sheets.find(sheet=>sheet.name==="Mobilité").rows.length,40);
  assert(report.sheets.find(sheet=>sheet.name==="Suivi bible").rows.every(row=>row.status==="PARTIEL"));
  assert(Object.values(report.policy).every(value=>value===false));
  for(const sheet of report.sheets)assert.equal(new Set(sheet.rows.map(row=>row.id)).size,sheet.rows.length,"Duplicate addendum row id: "+sheet.name);
  return report;
}
function main(){
  const options={};let check=false;
  const args=process.argv.slice(2),names={"--source-commit":"sourceCommit","--evidence":"evidencePath",
    "--command-report":"commandReportPath","--art-report":"artReportPath","--output":"output","--pit-audit":"pitAuditPath"};
  for(let index=0;index<args.length;index++){
    if(args[index]==="--check"){check=true;continue;}
    if(args[index]==="--require-mounted"){options.requireMounted=true;continue;}
    const key=names[args[index]];assert(key&&args[index+1]&&!args[index+1].startsWith("--"),"Unknown or incomplete option: "+args[index]);
    options[key]=args[++index];
  }
  const output=path.resolve(options.output??OUTPUT),csv=output.replace(/\.json$/i,".csv");
  assert(output!==csv&&path.basename(output)!=="CLAN_WAR_SPRITES_20261202.json","A distinct command addendum JSON path is required");
  const report=buildClanWarCommand20261202(options),json=JSON.stringify(report,null,2)+"\n",encoded=encodeClanWarCsv20261202(report);
  const rows=parseClanWarCsv20261202(encoded);assert.deepEqual(rows.slice(1),clanWarCsvRows20261202(report));
  if(check){assert.equal(fs.readFileSync(output,"utf8"),json);assert.equal(fs.readFileSync(csv,"utf8"),encoded);}
  else{fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,json);fs.writeFileSync(csv,encoded);}
  console.log(JSON.stringify({status:check?"CHECKED":"EXPORTED",sourceCommit:report.sourceCommit,counts:report.counts,
    sheets:report.sheets.map(sheet=>({name:sheet.name,rows:sheet.rows.length})),json:output,csv}));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main();
