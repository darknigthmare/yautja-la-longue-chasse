import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {
  buildClanWarIntegration20261202,clanWarCsvRows20261202,
  encodeClanWarCsv20261202,parseClanWarCsv20261202,
} from "../scripts/export-clan-war-integration-20261202.mjs";
const sourceCommit=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();
const sourceAppTree=execFileSync("git",["rev-parse","HEAD:app"],{encoding:"utf8"}).trim();
const plain=()=>buildClanWarIntegration20261202({sourceCommit});
function withEvidence(report,action){
  const base=path.join(process.cwd(),"work-local");
  fs.mkdirSync(base,{recursive:true});
  const directory=fs.mkdtempSync(path.join(base,"clan-export-fixture-"));
  const file=path.join(directory,"report.json");
  try{fs.writeFileSync(file,JSON.stringify(report));return action(file,directory);}
  finally{fs.rmSync(directory,{recursive:true,force:true});}
}
test("inventory counts entries, identities and physical source files separately",()=>{
  const report=plain(),byName=new Map(report.sheets.map(sheet=>[sheet.name,sheet]));
  assert.deepEqual(report.sheets.map(sheet=>sheet.name),["Résumé","Sprites","Mobilité","Gameplay","QA","Suivi bible","Réserve PIT"]);
  assert.equal(byName.get("Sprites").rows.length,90);
  assert.equal(report.counts.unitPoses,60);assert.equal(report.counts.unitIdentities,30);
  assert.equal(report.counts.unitSourceFiles,10);assert.equal(report.counts.fieldSourceFiles,15);
  assert.equal(report.counts.coreSourceFiles,25);
  assert.equal(byName.get("Mobilité").rows.length,40);
  assert.equal(report.counts.mobilityCopiedPreviews,28);
  assert.equal(report.counts.mobilityAlreadyPublic,10);assert.equal(report.counts.mobilityExcluded,2);
  assert.equal(report.counts.structureCards,18);assert.equal(report.counts.existingPlayableStructuresIllustrated,12);
  assert.equal(report.counts.newPlayableStructuresCreated,0);assert.equal(report.counts.pitCombatIntegrations,0);
  assert(report.sheets.find(sheet=>sheet.name==="Suivi bible").rows.every(row=>row.status==="PARTIEL"));
});
test("no evidence produces no technical PASS or human/canonical certification",()=>{
  const report=plain();
  assert.equal(report.evidence.reports.length,0);
  assert(report.sheets.find(sheet=>sheet.name==="Sprites").rows.every(row=>row.technicalStatus==="PENDING"));
  assert(report.sheets.find(sheet=>sheet.name==="Gameplay").rows.every(row=>row.technicalStatus==="PENDING"));
  assert.equal(report.counts.humanArtApprovals,0);assert.equal(report.counts.canonicalOneToOneCertifications,0);
  assert(Object.values(report.policy).every(value=>value===false));
  const mobility=report.sheets.find(sheet=>sheet.name==="Mobilité").rows;
  assert.deepEqual(mobility.filter(row=>row.status==="EXCLUDED_SOURCE_CORRECTION").map(row=>row.index),[1,6]);
});
test("the complete audited PIT reserve stays separate from integrated combat",()=>{
  const report=plain(),exists=fs.existsSync("production/CLAN_WAR_SPRITES_20261202.pit-audit.json");
  const reserve=report.sheets.find(sheet=>sheet.name==="Réserve PIT").rows;
  if(exists){
    assert.equal(report.counts.pitReservePoses,99);assert.equal(report.counts.pitReserveIdentities,16);
    assert.equal(reserve.length,99);assert.equal(new Set(reserve.map(row=>row.source)).size,99);
    assert(reserve.every(row=>row.status==="AUDITED_RESERVE_NOT_INTEGRATED"));
    assert(reserve.every(row=>row.technicalStatus==="PENDING"));
  }else{
    assert.equal(report.counts.pitReservePoses,null);assert.equal(reserve.length,1);
    assert.equal(reserve[0].status,"PENDING");
  }
});
test("JSON and CSV row order are deterministic and CSV reads back exactly",()=>{
  const one=plain(),two=plain();assert.deepEqual(one,two);
  const csv=encodeClanWarCsv20261202(one),parsed=parseClanWarCsv20261202(csv);
  assert.deepEqual(parsed.slice(1),clanWarCsvRows20261202(one));
  assert.equal(parsed[0].length,12);assert.equal(parsed.length-1,one.sheets.reduce((sum,sheet)=>sum+sheet.rows.length,0));
  const fixture={sourceCommit,sheets:[{name:"quoted",rows:[{id:"cell",label:'=bad;"quoted"\nline',
    notes:'Unicode é ; comma, and "double" quotes\nsecond line'}]}]};
  const roundtrip=parseClanWarCsv20261202(encodeClanWarCsv20261202(fixture));
  assert.deepEqual(roundtrip.slice(1),clanWarCsvRows20261202(fixture));
  assert(roundtrip[1][2].startsWith("'="),"CSV text cannot become an executable spreadsheet formula");
});
test("a successful CI receipt alone cannot qualify browser artwork or a native mission victory",()=>{
  const receipt={schema:"yautja.clan-war-integration-qualification.v1",sourceCommit,status:"PASS",
    checks:[{name:"node-regressions",status:"PASS",command:"node --test tests/clan-war-hero-action-v116.test.mjs"}],errors:[]};
  withEvidence(receipt,file=>{
    const report=buildClanWarIntegration20261202({sourceCommit,evidencePath:file});
    assert.equal(report.evidence.reports[0].qualified,true);
    assert(report.sheets.find(sheet=>sheet.name==="Sprites").rows.every(row=>row.technicalStatus==="PENDING"));
    const gameplay=report.sheets.find(sheet=>sheet.name==="Gameplay").rows;
    assert.equal(gameplay.find(row=>row.id==="CW-20261202-CLASSIC-REGLEMENT").technicalStatus,"QUALIFIED");
    assert.equal(gameplay.find(row=>row.id==="CW-20261202-CLASSIC-ENTREE").technicalStatus,"PENDING");
    assert.match(gameplay.find(row=>row.id==="CW-20261202-CLASSIC-REGLEMENT").scope,/synthétique/);
    assert(Object.values(report.policy).every(value=>value===false));
  });
});
test("passed individual checks in a failed browser report stay observed, not globally qualified",()=>{
  const receipt={schema:"yautja.clan-war-integration-browser.v1",sourceCommit,sourceAppTree,status:"FAIL",
    checks:[{name:"desktop: actual contact reduces formation HP",status:"PASS",detail:{}}],
    captures:[],errors:[],httpErrors:[],humanArtReview:"not-recorded",
    canonicalOneToOne:"not-certified",remoteMultiplayerTested:false};
  withEvidence(receipt,file=>{
    const report=buildClanWarIntegration20261202({sourceCommit,evidencePath:file});
    assert.equal(report.evidence.reports[0].qualified,false);
    const observed=report.sheets.find(sheet=>sheet.name==="QA").rows.find(row=>row.category==="DECLARED_CHECK");
    assert.equal(observed.status,"PASS");assert.equal(observed.technicalStatus,"PENDING");
    assert(report.sheets.find(sheet=>sheet.name==="Gameplay").rows.every(row=>row.technicalStatus==="PENDING"));
  });
});
test("stale commits, unsupported schemas and altered report bytes are rejected",()=>{
  const receipt={schema:"yautja.clan-war-integration-qualification.v1",sourceCommit,status:"PASS",
    checks:[{name:"command",status:"PASS"}],errors:[]};
  withEvidence({...receipt,sourceCommit:"0".repeat(40)},file=>{
    assert.throws(()=>buildClanWarIntegration20261202({sourceCommit,evidencePath:file}),/another application commit/);
  });
  withEvidence({...receipt,schema:"unrecognized"},file=>{
    assert.throws(()=>buildClanWarIntegration20261202({sourceCommit,evidencePath:file}),/Unsupported or mismatched/);
  });
  withEvidence(receipt,(file,directory)=>{
    const manifest=path.join(directory,"manifest.json");
    fs.writeFileSync(manifest,JSON.stringify({schema:"yautja.clan-war-integration-evidence.v1",sourceCommit,
      reports:[{id:"ci",kind:"qualification-v1",path:file,sha256:"0".repeat(64)}]}));
    assert.throws(()=>buildClanWarIntegration20261202({sourceCommit,evidencePath:manifest}),/Report bytes differ/);
  });
});
test("repeated real check labels remain distinct stable evidence rows",()=>{
  const receipt={schema:"yautja.clan-war-integration-qualification.v1",sourceCommit,status:"PASS",
    checks:[{name:"same name",status:"PASS"},{name:"same name",status:"PASS"}],errors:[]};
  withEvidence(receipt,file=>{
    const report=buildClanWarIntegration20261202({sourceCommit,evidencePath:file});
    const rows=report.sheets.find(sheet=>sheet.name==="QA").rows.filter(row=>row.category==="DECLARED_CHECK");
    assert.equal(rows.length,2);assert.notEqual(rows[0].id,rows[1].id);
  });
});
test("a native browser report cannot claim full completion through its entry/reload adapter",()=>{
  const receipt={schema:"yautja.clan-war-native-action-browser.v116",sourceCommit,sourceAppTree,status:"FAIL",
    checks:[],captures:[],errors:[],httpErrors:[],nativeCompletionQualified:true};
  withEvidence(receipt,file=>{
    assert.throws(()=>buildClanWarIntegration20261202({sourceCommit,evidencePath:file}),/cannot certify full native completion/);
  });
});

test("browser captures resolve relative to their report and must contain genuine PNG bytes",()=>{
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0uUAAAAASUVORK5CYII=","base64");
  const receipt={schema:"yautja.clan-war-integration-browser.v1",sourceCommit,sourceAppTree,status:"PASS",
    checks:[{name:"desktop: actual contact reduces formation HP",status:"PASS",detail:{}}],
    captures:[{path:"capture.png",sha256:createHash("sha256").update(png).digest("hex"),
      status:"CAPTURED_UNREVIEWED_ART",viewport:{width:1,height:1}}],
    errors:[],httpErrors:[],humanArtReview:"not-recorded",
    canonicalOneToOne:"not-certified",remoteMultiplayerTested:false};
  withEvidence(receipt,(file,directory)=>{
    fs.writeFileSync(path.join(directory,"capture.png"),png);
    const report=buildClanWarIntegration20261202({sourceCommit,evidencePath:file});
    assert.equal(report.evidence.captures.length,1);
    assert.equal(report.evidence.captures[0].path,path.relative(process.cwd(),path.join(directory,"capture.png")).split(path.sep).join("/"));
    assert(report.sheets.find(sheet=>sheet.name==="Gameplay").rows.every(row=>row.technicalStatus==="PENDING"),
      "One desktop capture cannot qualify all three devices");
    const wrong=Buffer.from("not a PNG"),fake={...receipt,captures:[{...receipt.captures[0],
      sha256:createHash("sha256").update(wrong).digest("hex")}]};
    fs.writeFileSync(path.join(directory,"capture.png"),wrong);
    fs.writeFileSync(file,JSON.stringify(fake));
    assert.throws(()=>buildClanWarIntegration20261202({sourceCommit,evidencePath:file}),/PNG capture bytes required/);
  });
});

test("staged, unstaged and untracked application changes cannot inherit a tested commit",()=>{
  withEvidence({},(_file,directory)=>{
    const app=path.join(directory,"app");fs.mkdirSync(app);
    const file=path.join(app,"proof.ts");fs.writeFileSync(file,"export const original = true;\n");
    const git=args=>execFileSync("git",args,{cwd:directory,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
    git(["init","-q"]);git(["config","user.name","Yautja exporter fixture"]);
    git(["config","user.email","fixture@localhost"]);git(["add","app"]);
    git(["-c","commit.gpgsign=false","commit","-qm","Immutable exporter fixture"]);
    const fixtureCommit=git(["rev-parse","HEAD"]);
    fs.writeFileSync(file,"export const original = false;\n");git(["add","app/proof.ts"]);
    assert.equal(git(["diff","--name-only","--","app"]),"","The staged regression must exercise the old blind spot");
    assert.throws(()=>buildClanWarIntegration20261202({root:directory,sourceCommit:fixtureCommit}),/Uncommitted application changes/);
    git(["restore","--staged","app/proof.ts"]);
    assert.throws(()=>buildClanWarIntegration20261202({root:directory,sourceCommit:fixtureCommit}),/Uncommitted application changes/);
    git(["restore","app/proof.ts"]);fs.writeFileSync(path.join(app,"untracked.ts"),"export const newRoute = true;\n");
    assert.throws(()=>buildClanWarIntegration20261202({root:directory,sourceCommit:fixtureCommit}),/Untracked application sources/);
  });
});
