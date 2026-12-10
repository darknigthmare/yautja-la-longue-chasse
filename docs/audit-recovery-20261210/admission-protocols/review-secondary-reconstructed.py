#!/usr/bin/env python3
"""Reconstructed secondary review, 2026-12-10. Not the unavailable d964b4... script.
No generator, build or browser is executed. All Git reads forbid lazy/network fetch."""
import argparse,datetime,gzip,hashlib,json,os,pathlib,re,stat,subprocess,zipfile
p=argparse.ArgumentParser()
for k in ["repo","source","zip","metadata","run","jobs","output","source-heads"]: p.add_argument("--"+k,required=True)
a=p.parse_args(); out=pathlib.Path(a.output); out.mkdir(parents=True,exist_ok=True)
BASE_ADMISSION="19c9127b7605ca4ecb853d49be5691644b03191e"
BASE_SOURCE="5397f06e086169b02e9b349dd8a7f0ddd514940f"
BASE_SHA="ac62ccf8d7788443cd7a7153361ea5d53af66b971bc831478bd72efa40ca323f"
BASE_PATH="docs/qa/current-integration-20261208/runtime-inputs.json"
SOURCE_SCOPE="Tracked application, runtime/build configuration, scripts, tests and their fixtures, and the two affected CI workflows. This source fingerprint does not execute archived browser journeys, certify all artwork, qualify physical hardware or replace the separate workbook checks. Historical Homeworld publications keep their own documents and identities."
env={**os.environ,"GIT_NO_LAZY_FETCH":"1","GIT_TERMINAL_PROMPT":"0"}
gitcmd=["git","--no-lazy-fetch","-c","remote.origin.promisor=false","-c","protocol.allow=never","-c","protocol.file.allow=never","-c","protocol.https.allow=never","-c","protocol.http.allow=never","-c","protocol.ssh.allow=never","-c","protocol.git.allow=never","-c","protocol.ext.allow=never"]
def git(*args): return subprocess.check_output(gitcmd+list(args),cwd=a.repo,env=env,timeout=120)
def sha(b): return hashlib.sha256(b).hexdigest()
def oid(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def raw(ref,path): return git("show",ref+":"+path)
def js(b): return json.loads(b)
def dump(path,value): pathlib.Path(path).write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n")
def tree(ref):
 d={}
 for row in git("ls-tree","-r","-z","--full-tree",ref).split(b"\0"):
  if not row: continue
  h,n=row.split(b"\t",1); mode,kind,obj=h.decode().split(); name=n.decode()
  assert name not in d; d[name]={"mode":mode,"kind":kind,"gitBlob":obj}
 return d
def source_path(n):
 return bool(re.match(r"^(app|scripts|tests|build|worker)/",n) or re.fullmatch(r"(package(?:-lock)?\.json|(?:next|vite|eslint|postcss)\.config\.[a-z]+|tsconfig\.json|\.openai/hosting\.json|\.github/workflows/(?:audit-v94|hunt-closure-v112)\.yml)",n))
def ancestor(older):
 subprocess.run(gitcmd+["merge-base","--is-ancestor",older,a.source],cwd=a.repo,env=env,timeout=60,check=True)
 return {"ancestor":older,"descendant":a.source,"pass":True}
def hash_paths(paths,t):
 rows=[]
 proc=subprocess.Popen(gitcmd+["cat-file","--batch"],cwd=a.repo,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 try:
  for n in sorted(paths):
   x=t[n]; assert x["kind"]=="blob" and x["mode"] in ("100644","100755"),n
   proc.stdin.write((x["gitBlob"]+"\n").encode()); proc.stdin.flush()
   fields=proc.stdout.readline().decode().strip().split()
   assert len(fields)==3 and fields[0]==x["gitBlob"] and fields[1]=="blob", (n,fields)
   size=int(fields[2]); payload=proc.stdout.read(size)
   assert len(payload)==size and proc.stdout.read(1)==b"\n",(n,"truncated blob")
   assert oid(payload)==x["gitBlob"],(n,"Git blob mismatch")
   rows.append({"path":n,"bytes":size,"sha256":sha(payload)})
  proc.stdin.close(); assert proc.wait(timeout=30)==0
 finally:
  if proc.poll() is None: proc.kill(); proc.wait()
 return rows
def log_json(payload):
 lines=[]
 for line in payload.decode().splitlines():
  s=re.sub(r"^\d{4}-\d\d-\d\dT\S+\s+","",line).strip()
  if s.startswith("{") and s.endswith("}"):
   try: lines.append(json.loads(s))
   except json.JSONDecodeError: pass
 assert len(lines)==1,("expected one structured log record",len(lines))
 return lines[0]
def validate_rows(inv):
 rows=inv["entries"]; names=[r["path"] for r in rows]
 assert names==sorted(set(names)),"inventory must be canonical sorted and unique"
 for r in rows:
  n=r["path"]
  assert isinstance(n,str) and n and not n.startswith("/") and "\\" not in n and all(s not in ("","..",".") for s in n.split("/"))
  assert type(r["bytes"]) is int and r["bytes"]>=0 and re.fullmatch("[0-9a-f]{64}",r["sha256"])
 assert inv["files"]==len(rows) and inv["bytes"]==sum(r["bytes"] for r in rows)
 return {r["path"]:r for r in rows}
meta=js(pathlib.Path(a.metadata).read_bytes()); run=js(pathlib.Path(a.run).read_bytes()); jobs=js(pathlib.Path(a.jobs).read_bytes())["jobs"]
assert run["head_sha"]==a.source and run["status"]=="completed" and run["conclusion"]=="success" and run["event"]=="push"
assert meta["expired"] is False and meta["workflow_run"]["id"]==run["id"] and meta["workflow_run"]["head_sha"]==a.source
assert meta["name"]=="asset-raccords-runtime-"+a.source
gj=[j for j in jobs if j["name"]=="Official current runtime candidate and required inventory check"]
assert len(gj)==1; job=gj[0]
assert job["status"]=="completed" and job["conclusion"]=="success" and job["run_id"]==run["id"]
if "head_sha" in job: assert job["head_sha"]==a.source
assert all(j["conclusion"] in ("success","skipped") for j in jobs)
zbytes=pathlib.Path(a.zip).read_bytes(); zsha=sha(zbytes)
assert len(zbytes)==meta["size_in_bytes"] and meta["digest"]=="sha256:"+zsha
with zipfile.ZipFile(a.zip) as z:
 infos=z.infolist(); names=[i.filename for i in infos]
 assert len(names)==len(set(names)); assert z.testzip() is None
 for i in infos:
  n=pathlib.PurePosixPath(i.filename)
  assert not n.is_absolute() and ".." not in n.parts and "\\" not in i.filename and "\0" not in i.filename
  assert not stat.S_ISLNK(i.external_attr>>16)
 def member(suffix):
  h=[n for n in names if n.endswith(suffix)]; assert len(h)==1,(suffix,h); return z.read(h[0])
 candidate_raw=member("runtime-inputs.candidate.json"); candidate=js(candidate_raw)
 receipt_raw=member("runtime-generator-receipt.json"); receipt=js(receipt_raw)
 material_raw=member("qa-bible-final-20261203/runtime-materialization.json"); material=js(material_raw)
 official_fp=log_json(member("current-source-check.log")); reproduction=log_json(member("runtime-reproduction.log"))
assert receipt["schemaVersion"]==1 and receipt["sourceCommit"]==a.source and int(receipt["workflowRunId"])==run["id"]
assert receipt["exitCode"]==0 and receipt["status"]=="CANDIDATE_GENERATED_NOT_ADMITTED" and receipt["admission"]=="pending-independent-review"
assert receipt["officialGenerator"]=="scripts/snapshot-runtime-v113.mjs"
assert receipt["path"]=="outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json"
assert receipt["command"][1:]==["scripts/snapshot-runtime-v113.mjs","--write",receipt["path"]]
assert receipt["committedInventoryUnchanged"] is True and receipt["completeInventoryInArtifact"] is True and receipt["admittedInventorySelfReference"] is False
assert (receipt["bytes"],receipt["sha256"],receipt["gitBlob"])==(len(candidate_raw),sha(candidate_raw),oid(candidate_raw))
new=validate_rows(candidate); assert receipt["runtimeFiles"]==candidate["files"] and receipt["runtimeBytes"]==candidate["bytes"]
assert material["status"]=="PASS" and material["sourceCommit"]==a.source
assert material["unchangedPublicPinsVerified"]==832 and material["historicalReplacementPinsVerified"]==4 and material["supplementalCurrentAudioFiles"]==15
assert material["currentAudioPinsVerified"]==1 and len(material["currentAudioReceipts"])==1
audio=material["currentAudioReceipts"][0]
assert audio["generation"]["slots"]==81 and audio["generation"]["recordings"]==41 and audio["generation"]["reproducedExactBytes"] is True
assert audio["previousGeneration"]["generation"]["slots"]==78
assert material["substituteAssets"] is False and material["humanArtReview"] is False and material["canonCertified"] is False
base_raw=raw(BASE_ADMISSION,BASE_PATH); assert sha(base_raw)==BASE_SHA
base=js(base_raw); old=validate_rows(base); assert candidate["baseline"]==base["baseline"]
assert BASE_PATH not in new
source_tree=tree(a.source); previous_source_tree=tree(BASE_SOURCE); admission_tree=tree(BASE_ADMISSION)
assert all(n in source_tree and source_tree[n]["kind"]=="blob" and source_tree[n]["mode"] in ("100644","100755") for n in new)
added=sorted(set(new)-set(old)); removed=sorted(set(old)-set(new)); changed=sorted(n for n in set(old)&set(new) if new[n]!=old[n]); unchanged=sorted(n for n in set(old)&set(new) if new[n]==old[n])
assert not removed,removed
assert all(previous_source_tree.get(n)==source_tree.get(n) for n in unchanged),"unchanged inventory rows must retain exact Git object and mode"
delta_rows=hash_paths(added+changed,source_tree)
assert all(new[r["path"]]==r for r in delta_rows),"delta bytes must match generator"
decl_raw=raw(a.source,"scripts/runtime-v113-inputs.json"); decl=js(decl_raw)
assert set(decl["sourceInputs"])<=set(new)
assert {n for n in source_tree if n.startswith("app/")}<=set(new)
protected_receipts=[]
for record in receipt["protectedInventories"]:
 b=raw(a.source,record["path"]); assert len(b)==record["bytes"] and sha(b)==record["sha256"]
 protected_receipts.append(record)
assert {r["path"] for r in protected_receipts}=={"docs/qa/current-integration-20261103/runtime-inputs.json",BASE_PATH}
prefixes=("docs/qa/current-integration-20261103/","docs/qa/current-integration-20261208/","docs/qa/v112-hunt-integration/")
named={"docs/v111-runtime-freeze.json","docs/v112-runtime-freeze.json","docs/v113-runtime-public-inputs.json","production/RUNTIME_REPLACEMENTS_20261203.json","production/CUSTOMISATION_INTEGRATION_20261203.inputs.json","scripts/lib/runtime-audio-admission-20261208.mjs","scripts/lib/runtime-audio-generation-20261208.mjs"}
protected=sorted(n for n in admission_tree if n.startswith(prefixes) or n in named)
assert all(source_tree.get(n)==admission_tree[n] for n in protected),"historical/admitted bytes changed"
heads=js(pathlib.Path(a.source_heads).read_bytes())
assert heads["baselineAdmission"]==BASE_ADMISSION and heads["baselineSource"]==BASE_SOURCE and heads["preparedAgainst"]==a.source
assert len(heads["currentHeads"])==37 and len({h["number"] for h in heads["currentHeads"]})==37
assert len(heads["previousHeads"])==37 and len({h["number"] for h in heads["previousHeads"]})==37
admitted_heads=js(raw(BASE_ADMISSION,"docs/qa/current-integration-20261208/admission.json"))["sourceHeads"]
assert len(admitted_heads)==37
head_pairs=lambda hs: sorted((h["number"],h["head"]) for h in hs)
assert head_pairs(admitted_heads)==head_pairs(heads["previousHeads"])==head_pairs(heads["currentHeads"]),"frozen heads must equal the previous admission"
ancestry=[ancestor(BASE_SOURCE),ancestor(BASE_ADMISSION)]
for group in ["previousHeads","currentHeads"]:
 for h in heads[group]:
  assert re.fullmatch("[0-9a-f]{40}",h["head"]); record=ancestor(h["head"]); record.update({"pr":h["number"],"group":group}); ancestry.append(record)
source_rows=hash_paths([n for n in source_tree if source_path(n)],source_tree)
fp={"schemaVersion":1,"sourceRef":a.source,"scope":SOURCE_SCOPE,"files":len(source_rows),"bytes":sum(r["bytes"] for r in source_rows),"entries":source_rows}
fpraw=(json.dumps(fp,ensure_ascii=False,indent=2)+"\n").encode()
assert official_fp["result"]=="PASS_CURRENT_SOURCE_INPUTS" and official_fp["sourceRef"]==a.source
assert official_fp["files"]==fp["files"] and official_fp["bytes"]==fp["bytes"] and official_fp["inventorySha256"]==sha(fpraw)
assert official_fp["currentSourceCovered"] is True and official_fp["runtimeExecuted"] is False and official_fp["historicalInventoryRewritten"] is False
assert reproduction=={"status":"PASS","path":receipt["path"],"bytes":len(candidate_raw),"sha256":sha(candidate_raw)}
(out/"independent-source-inventory.json.gz").write_bytes(gzip.compress(fpraw,mtime=0))
dump(out/"delta-git-byte-checks.json",delta_rows)
report={"status":"INDEPENDENT_V113_BYTE_REVIEW_PASS","reviewImplementation":{"kind":"RECONSTRUCTED_AFTER_LOCAL_ENVIRONMENT_OFFLINE","scriptSha256":sha(pathlib.Path(__file__).read_bytes()),"priorUnavailableScriptSha256":"d964b4e70dadc8869bbf685e061c07d049f1abe664f74c5106ec24c5f499052a","sameImplementationClaimed":False},"sourceCommit":a.source,"sourceTree":git("rev-parse",a.source+"^{tree}").decode().strip(),"workflowRunId":run["id"],"jobId":job["id"],"artifactId":meta["id"],"archive":{"bytes":len(zbytes),"sha256":zsha,"crcPass":True,"safePaths":True},"candidate":{"bytes":len(candidate_raw),"sha256":sha(candidate_raw),"gitBlob":oid(candidate_raw),"files":candidate["files"],"entryBytes":candidate["bytes"]},"baseline":{"admission":BASE_ADMISSION,"source":BASE_SOURCE,"path":BASE_PATH,"sha256":BASE_SHA},"comparison":{"added":added,"changed":changed,"removed":removed,"unchangedRowsAndGitObjects":len(unchanged),"deltaBytesHashed":sum(r["bytes"] for r in delta_rows)},"declaration":{"sourceInputs":len(decl["sourceInputs"]),"bytes":len(decl_raw),"sha256":sha(decl_raw),"allIncluded":True,"allAppIncluded":True},"protectedHistoricalObjects":len(protected),"protectedInventories":protected_receipts,"ancestry":ancestry,"sourceHeadsMatchPreviousAdmission":True,"fullSourceFingerprint":{"files":fp["files"],"bytes":fp["bytes"],"sha256":sha(fpraw),"matchesOfficialLog":True},"audio":{"currentSlots":81,"currentRecordings":41,"previousSlots":78,"unchangedPublicPins":832,"replacementPins":4,"supplementalFiles":15},"rawGeneratorReceipt":{"sha256":sha(receipt_raw),"statusPreserved":receipt["status"],"admissionPreserved":receipt["admission"]},"limitations":{"runtimeExecuted":False,"fullPRQualified":False,"humanArtReview":False,"canonicalCertification":False,"admitted":False},"gitReadPolicy":{"lazyFetch":False,"networkProtocols":"forbidden"},"reviewedAt":datetime.datetime.now(datetime.timezone.utc).isoformat()}
# Preserve the established admission-helper output contract without changing the guards.
fp_gzip=gzip.compress(fpraw,mtime=0)
(out/"independent-source-inputs.json.gz").write_bytes(fp_gzip)
native=lambda n: n.startswith(("public/","art-source/"))
report.update({
 "schemaVersion":1,"reviewedAtUtc":report["reviewedAt"],
 "runId":run["id"],"generatorJobId":job["id"],
 "zipBytes":len(zbytes),"zipSha256":zsha,"zipDigestMatchesApi":True,"zipCRC":"PASS",
 "comparisonToPreviousAdmission":{
  "sourceCommit":BASE_SOURCE,"admissionSourceCommit":BASE_ADMISSION,"candidateSha256":BASE_SHA,
  "unchangedRowsAndExactGitObjects":len(unchanged),"added":added,"removed":removed,"changed":changed,
  "deltaGitBlobsHashed":len(delta_rows),"deltaBytesHashed":sum(r["bytes"] for r in delta_rows),
  "nativeUnchanged":sum(native(n) for n in unchanged),"nativeAdded":[n for n in added if native(n)],"nativeChanged":[n for n in changed if native(n)]},
 "sourceFingerprint":{**report["fullSourceFingerprint"],"independentInventoryFile":"independent-source-inputs.json.gz","independentInventoryGzipSha256":sha(fp_gzip)},
 "sourceDeclaration":{"declaredFiles":len(decl["sourceInputs"]),"allCovered":True,"allCurrentAppFilesCovered":True},
 "runtimeExecutedByThisReview":False,"artworkCertified":False,"historicalNativeRematerialized":False
})
dump(out/"independent-byte-review.json",report)
print(json.dumps({k:report[k] for k in ["status","sourceCommit","sourceTree","candidate","comparison","fullSourceFingerprint","reviewImplementation"]}))
