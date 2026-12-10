#!/usr/bin/env python3
"""Compare actual Git metadata for origin98c, admitted113 and the delivered tree.
No fetch, checkout, index mutation, HTTP request or deployment is performed.
The optional merged main must reproduce the exact admitted tree.
"""
import argparse,datetime,hashlib,json,os,pathlib,re,subprocess
ORIGIN="98c71781c27bed31c3e8173d0b4a30a98a91471d"
CANDIDATE="daca980d071ca43e1b1a2656bd7d34f39136dc9c"
HEAD="113fd49ef7154a796a44e48d518799c0e2e1127f"
HEAD_TREE="1c8af6f0dd23d99e4f868a30f59582c4b3cfc118"
DELIVERY="b1d5d76626326cf749312f274d951b87055be869"
DELIVERY_TREE="d9a0053b34b926e1fe9b3c8848b0216aaa3029a2"
MANIFEST="dabc43f6de0865496e484a8fcb3b75daf6f14777"
IGNORE="1fc49715f1997dc370555f0c8cf550c5175f923a"
CONFIGS=["package.json","package-lock.json","next.config.ts","vercel.json","tsconfig.json","postcss.config.mjs","next-env.d.ts"]
EXCLUDED=("art-source/","docs/","outputs/")
ADMISSION="docs/qa/current-integration-20261208/"
def sha(b): return hashlib.sha256(b).hexdigest()
def blob(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def ref(p):
 b=p.read_bytes();return {"path":str(p),"bytes":len(b),"sha256":sha(b)}
def main():
 p=argparse.ArgumentParser()
 p.add_argument("--repo",required=True);p.add_argument("--proof-root",required=True)
 p.add_argument("--delivery-commit-metadata",required=True);p.add_argument("--output",required=True)
 p.add_argument("--main-sha")
 a=p.parse_args();out=pathlib.Path(a.output);assert not out.exists(),"Preserve previous receipts"
 base=pathlib.Path(a.proof_root)
 env=dict(os.environ,GIT_NO_LAZY_FETCH="1")
 def git(*args):
  r=subprocess.run(["git","--no-lazy-fetch","-c","protocol.allow=never",*args],cwd=a.repo,env=env,capture_output=True,timeout=30)
  assert r.returncode==0,"Required local Git metadata unavailable: "+" ".join(args)
  return r.stdout
 def tree(commit): return git("rev-parse",commit+"^{tree}").decode().strip()
 def entries(oid):
  result={}
  for line in git("ls-tree","-r","-z",oid).split(b"\0"):
   if not line:continue
   meta,name=line.split(b"\t",1);mode,typ,git_oid=meta.decode().split()
   path=name.decode();assert path not in result;result[path]=(mode,typ,git_oid)
  return result
 def delta(before,after):
  return [{"path":p,"before":before.get(p),"after":after.get(p)} for p in sorted(before.keys()|after.keys()) if before.get(p)!=after.get(p)]
 def subset(m,prefix):return {p:v for p,v in m.items() if p.startswith(prefix)}
 def exact_map(m):return [{"path":p,"mode":v[0],"type":v[1],"blob":v[2]} for p,v in sorted(m.items())]
 def mapping_digest(m):return sha((json.dumps(exact_map(m),separators=(",",":"),ensure_ascii=False)+"\n").encode())
 dpath=pathlib.Path(a.delivery_commit_metadata);remote=json.loads(dpath.read_text())
 assert remote["sha"]==DELIVERY and remote["tree"]["sha"]==DELIVERY_TREE
 assert [x["sha"] for x in remote["parents"]]==[ORIGIN]
 composition_path=base/"delivery-98c71781/LOCAL_COMPOSITION_RECEIPT.json"
 composition=json.loads(composition_path.read_text())
 assert composition["sourceCommit"]==ORIGIN and composition["deliveryTree"]==DELIVERY_TREE
 assert composition["status"]=="LOCAL_TREE_COMPOSED_NOT_PUBLISHED_NOT_BUILT"
 fmap_path=base/"audio-producer-transition-98c71781/FILE_MAP.json"
 fmap=json.loads(fmap_path.read_text())
 original_tree=tree(ORIGIN);candidate_tree=tree(CANDIDATE);head_tree=tree(HEAD)
 assert original_tree==composition["sourceTree"] and head_tree==HEAD_TREE
 assert git("rev-parse",HEAD+"^").decode().strip()==CANDIDATE
 origin=entries(original_tree);candidate=entries(candidate_tree);head=entries(head_tree);delivered=entries(DELIVERY_TREE)
 qa_delta=delta(origin,candidate)
 expected={x["path"]:x for x in fmap["paths"]}
 assert len(qa_delta)==4 and {x["path"] for x in qa_delta}==set(expected)
 for row in qa_delta:
  x=expected[row["path"]]
  assert row["before"]==("100644","blob",x["sourceBlob"])
  assert row["after"]==("100644","blob",x["blob"])
 admission_delta=delta(candidate,head)
 assert len(admission_delta)==53 and all(x["path"].startswith(ADMISSION) for x in admission_delta)
 assert subset(origin,"app/")==subset(candidate,"app/")==subset(head,"app/")==subset(delivered,"app/")
 assert subset(origin,"public/")==subset(candidate,"public/")==subset(head,"public/")
 assert all(origin.get(p)==head.get(p)==delivered.get(p) for p in CONFIGS)
 build_inputs=composition["buildInputs"];assert len(build_inputs)==11
 for x in build_inputs:
  assert origin[x["path"]]==head[x["path"]]==delivered[x["path"]]==(x["mode"],"blob",x["sourceBlob"])
 manifest_path=base/"delivery-98c71781/native-asset-origin-v1.json"
 mb=manifest_path.read_bytes();assert blob(mb)==MANIFEST
 manifest=json.loads(mb)
 assert manifest["sourceCommit"]==ORIGIN and manifest["sourceTree"]==original_tree
 native=subset(origin,"public/game/");assert len(native)==16512
 by_manifest={"public/game/"+x["path"]:(x["mode"],"blob",x["blob"]) for x in manifest["entries"]}
 assert by_manifest==native
 bitmaps={p:v for p,v in native.items() if pathlib.PurePosixPath(p).suffix.lower() in (".png",".webp",".jpg")}
 retained={p:v for p,v in native.items() if p not in bitmaps}
 assert len(bitmaps)==15403 and len(retained)==1109 and subset(delivered,"public/game/")==retained
 wanted={p:v for p,v in origin.items() if not p.startswith(EXCLUDED) and p not in bitmaps}
 wanted[".vercelignore"]=("100644","blob",IGNORE)
 wanted["scripts/native-asset-origin-v1.json"]=("100644","blob",MANIFEST)
 assert wanted==delivered,"Delivery differs outside the reviewed source-light projection"
 main_data={"requested":False,"verified":False,"commit":None,"tree":None}
 if a.main_sha:
  assert re.fullmatch("[0-9a-f]{40}",a.main_sha)
  mt=tree(a.main_sha);assert mt==head_tree,"Merged main does not reproduce the exact admitted tree"
  git("merge-base","--is-ancestor",HEAD,a.main_sha)
  main_data={"requested":True,"verified":True,"commit":a.main_sha,"tree":mt,"admittedHeadAncestor":True,"entireTreeIdenticalToAdmittedHead":True}
 app=subset(origin,"app/");pub=subset(origin,"public/")
 result={
  "schema":"yautja.source-delivery-identity.98c-113.v1",
  "status":"PASS_METADATA_IDENTITY_WITH_MERGED_MAIN" if main_data["verified"] else "PASS_METADATA_IDENTITY_ADMISSION_ONLY_MAIN_PENDING",
  "observedAtUtc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
  "sourceCommit":ORIGIN,"sourceTree":original_tree,"candidateCommit":CANDIDATE,"candidateTree":candidate_tree,
  "admittedHead":HEAD,"admittedTree":head_tree,"deliveryCommit":DELIVERY,"deliveryTree":DELIVERY_TREE,
  "main":main_data,
  "identity":{"application":{"files":len(app),"sha256OfModeBlobMap":mapping_digest(app),"identicalInOriginAdmissionDelivery":True},
   "publicCanonical":{"files":len(pub),"sha256OfModeBlobMap":mapping_digest(pub),"identicalInOriginCandidateAdmission":True},
   "dependenciesAndConfigs":{"paths":CONFIGS,"identical":True},
   "buildInputs":{"files":11,"paths":[x["path"] for x in build_inputs],"identicalInOriginAdmissionDelivery":True},
   "native":{"files":16512,"externalBitmaps":15403,"retained":1109,"manifestGitBlob":MANIFEST,"allManifestModesAndBlobsMatchOriginAndAdmission":True,"retainedModesAndBlobsMatchDelivery":True},
   "allRetainedOriginFilesMatchDelivery":True,"expectedProjectionReproduced":True,
   "sourceEntries":len(origin),"admissionEntries":len(head),"deliveryEntries":len(delivered)},
  "qaDelta":qa_delta,"admissionDelta":admission_delta,
  "proofInputs":[ref(composition_path),ref(fmap_path),ref(manifest_path),ref(dpath)],
  "operations":{"networkFetch":False,"checkout":False,"indexMutation":False,"refMutation":False,"build":False,"http":False,"imageBlobRead":False},
  "limits":["Git object identities and modes are compared; no original image payload is read here.",
   "Delivery intentionally externalizes immutable native bitmaps and excludes the three reviewed source prefixes.",
   "This is source/build-input identity, not a new CI, build, gameplay or artistic qualification.",
   "No main merge is claimed unless the optional actual main commit was explicitly supplied and checked.",
   "The delivery commit metadata came from the exact GitHub API response; its referenced tree was checked using local Git objects."]
 }
 out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
 print(json.dumps({"receipt":ref(out),"status":result["status"],"identity":result["identity"],"main":main_data}))
if __name__=="__main__":main()
