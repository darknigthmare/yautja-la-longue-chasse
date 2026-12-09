import assert from "node:assert/strict";
import test from "node:test";
import {inspectCommandConsoleEvidence20261202} from "../scripts/export-clan-war-command-20261202.mjs";

const context={sourceCommit:"a".repeat(40),sourceAppTree:"b".repeat(40)};
const fixture=()=>({
  schema:"yautja.clan-war.command-console-browser.20261202",...context,status:"PASS",passed:true,
  checks:[{name:"desktop: observed production action",passed:true,detail:{actionsCommitted:0}}],
  captures:[],errors:[],httpErrors:[],requestFailures:[],servedNativeArt:[],servedScripts:[],mobileContexts:[],
  humanArtValidated:false,canonCertified:false,physicalGamepad:false,physicalTouchDevice:false,
});

test("a declared browser PASS without observations is rejected",()=>{
  const report=fixture();report.checks=[];
  assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/real checks/);
});
test("a PASS with a failed observation is rejected",()=>{
  const report=fixture();report.checks[0].passed=false;
  assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/real checks/);
});
test("the boolean result cannot contradict the global status",()=>{
  const report=fixture();report.passed=false;
  assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/flags disagree/);
});
test("a browser report from another source commit cannot be reused",()=>{
  const report=fixture();report.sourceCommit="c".repeat(40);
  assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/another commit/);
});
test("a browser report from another application tree cannot be reused",()=>{
  const report=fixture();report.sourceAppTree="c".repeat(40);
  assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/another app tree/);
});
test("page, HTTP and failed-request observations each prevent a global PASS",()=>{
  for(const key of ["errors","httpErrors","requestFailures"]){
    const report=fixture();report[key].push({detail:"actual failure"});
    assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/no page, HTTP or request errors/,key);
  }
});
test("duplicate successful labels cannot inflate UI coverage",()=>{
  const report=fixture();report.checks.push({...report.checks[0]});
  assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/Duplicate command observations/);
});
test("technical observations cannot grant artistic, canon or physical device approval",()=>{
  for(const key of ["humanArtValidated","canonCertified","physicalGamepad","physicalTouchDevice"]){
    const report=fixture();report[key]=true;
    assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),{name:"AssertionError"},key);
  }
});
test("a failed run retains completed observations without becoming qualified",()=>{
  const report=fixture();report.status="FAIL";report.passed=false;report.httpErrors.push({status:404});
  assert.deepEqual(inspectCommandConsoleEvidence20261202(report,context),{status:"FAIL",observedPassed:false});
  assert.equal(report.checks[0].passed,true);
});
test("a structurally valid observation is only observed, never a filesystem qualification",()=>{
  assert.deepEqual(inspectCommandConsoleEvidence20261202(fixture(),context),{status:"PASS",observedPassed:true});
  assert.equal(Object.hasOwn(inspectCommandConsoleEvidence20261202(fixture(),context),"qualified"),false);
});
test("missing raw observation arrays cannot silently become empty successes",()=>{
  const report=fixture();delete report.servedScripts;
  assert.throws(()=>inspectCommandConsoleEvidence20261202(report,context),/Missing command evidence array/);
});
