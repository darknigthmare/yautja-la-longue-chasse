#!/usr/bin/env python3
"""Prepare exactly three equivalent GitHub tree requests; no requests or Git writes."""
import argparse, ast, datetime, hashlib, json, os, pathlib, re, subprocess

COMPOSER_SHA256 = "b0256304782112d75423ecd825c639526e27ca986ce9dee73bbe8515e73bd9d1"
MANIFEST = "scripts/native-asset-origin-v1.json"
IGNORE_BLOB = "1fc49715f1997dc370555f0c8cf550c5175f923a"
REMOVED_PREFIXES = ("art-source", "docs", "outputs")
FULL_SHA = re.compile(r"^[a-f0-9]{40}$")
def need(ok,message):
    if not ok: raise RuntimeError(message)
def digest(b): return hashlib.sha256(b).hexdigest()
def oid(kind,b): return hashlib.sha1(kind.encode()+b" "+str(len(b)).encode()+b"\0"+b).hexdigest()
def as_json(v): return (json.dumps(v,ensure_ascii=False,indent=2)+"\n").encode()
def bitmap(path): return bool(re.search(r"\.(png|webp|jpg)$",path,re.I))
def exact_composer(path):
    body=path.read_bytes()
    need(digest(body)==COMPOSER_SHA256,"Reviewed composer changed; review this optimizer against its new version.")
    program=ast.parse(body.decode())
    main=next(n for n in program.body if isinstance(n,ast.FunctionDef) and n.name=="main")
    selected=[n for n in main.body if isinstance(n,ast.FunctionDef) and n.name=="compose"]
    need(len(selected)==1,"Unique reviewed pure serializer is required.")
    namespace={"need":need,"oid":oid}
    # Only the reviewed pure serializer is compiled. Its main and Git commands never run.
    exec(compile(ast.Module(body=selected,type_ignores=[]),str(path),"exec"),namespace)
    return namespace["compose"]

def make_plan(source, source_tree, source_public_tree, retained_expected, target_tree,
              manifest_blob, source_ignore_blob, compose):
    need(all(FULL_SHA.fullmatch(x) for x in
        (source_tree,source_public_tree,retained_expected,target_tree,manifest_blob,source_ignore_blob)),
        "Full object IDs required.")
    rebuilt,_=compose(source)
    need(rebuilt==source_tree,"Original tree serializer does not reproduce canonical source.")
    native={k[len("public/game/"):]:v for k,v in source.items() if k.startswith("public/game/")}
    retained={k:v for k,v in native.items() if not bitmap(k)}
    need(retained and len(retained)<len(native),"Both retained files and external bitmaps required.")
    need(all(v[1]=="blob" and v[0] in ("100644","100755") for v in retained.values()),
        "Native retained entries must remain regular files.")
    game_tree,_=compose(retained)
    need(game_tree==retained_expected,"First request must reproduce retainedGameTree.")
    public={k[len("public/"):]:v for k,v in source.items() if k.startswith("public/")}
    rebuilt_public,_=compose(public)
    need(rebuilt_public==source_public_tree,"Canonical public tree differs.")
    new_public={k:v for k,v in public.items() if not k.startswith("game/")}
    new_public.update({"game/"+k:v for k,v in retained.items()})
    public_tree,_=compose(new_public)
    for prefix in REMOVED_PREFIXES:
        need(prefix not in source and any(k.startswith(prefix+"/") for k in source),
             "Expected existing source directory missing or replaced by a file: "+prefix)
    target={k:v for k,v in source.items()
            if not any(k.startswith(p+"/") for p in REMOVED_PREFIXES)
            and not (k.startswith("public/game/") and bitmap(k))}
    need(MANIFEST not in source,"Source must not already contain the delivery-only manifest.")
    need(source.get(".vercelignore",())[2:]==(source_ignore_blob,),"Source ignore differs.")
    target[MANIFEST]=("100644","blob",manifest_blob)
    target[".vercelignore"]=("100644","blob",IGNORE_BLOB)
    rebuilt_target,_=compose(target)
    need(rebuilt_target==target_tree,"Three-request result would differ from the reviewed local delivery.")
    # These requests use only existing source objects and the two reviewed delivery blobs.
    # Each response SHA is a mandatory gate before submitting the next request.
    requests=[
      {"order":1,"name":"retained-game","expectedSha":game_tree,
       "requestBody":{"tree":[{"path":k,"mode":v[0],"type":v[1],"sha":v[2]}
                            for k,v in sorted(retained.items(),key=lambda x:x[0].encode())]}},
      {"order":2,"name":"public","expectedSha":public_tree,
       "dependsOn":[{"order":1,"responseShaMustEqual":game_tree}],
       "requestBody":{"base_tree":source_public_tree,"tree":[
           {"path":"game","mode":"040000","type":"tree","sha":game_tree}]}},
      {"order":3,"name":"root","expectedSha":target_tree,
       "dependsOn":[{"order":2,"responseShaMustEqual":public_tree}],
       "requestBody":{"base_tree":source_tree,"tree":[
           {"path":"public","mode":"040000","type":"tree","sha":public_tree},
           *[{"path":k,"mode":"040000","type":"tree","sha":None} for k in REMOVED_PREFIXES],
           {"path":".vercelignore","mode":"100644","type":"blob","sha":IGNORE_BLOB},
           {"path":MANIFEST,"mode":"100644","type":"blob","sha":manifest_blob}]}}
    ]
    return {"schema":"yautja.source-light-three-tree-api-plan.v1",
      "status":"PREPARED_EQUIVALENT_LOCAL_METADATA_ONLY","treeRequestCount":3,
      "sourceTree":source_tree,"expectedDeliveryTree":target_tree,
      "canonicalNativeFiles":len(native),"retainedGameFiles":len(retained),
      "externalBitmaps":len(native)-len(retained),
      "separateBlobRequests":{"manifestBlob":manifest_blob,"ignoreBlob":IGNORE_BLOB,
         "mustExistRemotelyBeforeTreeRequests":True},
      "requests":requests,
      "executionPolicy":"After every API call require the exact expectedSha; stop immediately on mismatch. Do not create a commit or ref before all three checks and coordinator review.",
      "proofLimits":["Equivalent trees are computed locally with the exact reviewed serializer.",
        "GitHub has not executed these new requests. Server response hashes are still required.",
        "No old build, HTTP, PIT or browser result is promoted by this API optimization."]},target

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",required=True)
    parser.add_argument("--composition-receipt",required=True)
    parser.add_argument("--composition-receipt-sha256",required=True)
    parser.add_argument("--composer",required=True)
    parser.add_argument("--output-dir",required=True)
    a=parser.parse_args()
    receipt_path=pathlib.Path(a.composition_receipt).resolve()
    raw=receipt_path.read_bytes()
    need(digest(raw)==a.composition_receipt_sha256,"Unreviewed composition receipt bytes.")
    receipt=json.loads(raw)
    need(receipt["status"]=="LOCAL_TREE_COMPOSED_NOT_PUBLISHED_NOT_BUILT","A successful local composition is required.")
    need(receipt["historicalPreviewResultsTransferred"] is False,"Historical proof must remain historical.")
    need(receipt["ignore"]["gitBlob"]==IGNORE_BLOB,"Ignore identity differs.")
    out=pathlib.Path(a.output_dir).resolve()
    need(not out.exists(),"Do not overwrite an old plan.")
    env=dict(os.environ,GIT_NO_LAZY_FETCH="1",GIT_TERMINAL_PROMPT="0",
      GIT_CONFIG_COUNT="1",GIT_CONFIG_KEY_0="protocol.allow",GIT_CONFIG_VALUE_0="never")
    def git(*args):
        return subprocess.check_output(["git","--no-lazy-fetch","-c","protocol.allow=never",
          "-C",str(pathlib.Path(a.repo).resolve()),*args],env=env,timeout=120)
    def read_entries(ref):
        result={}
        for row in git("ls-tree","-r","-z",ref).split(b"\0"):
            if row:
                head,name=row.split(b"\t",1);mode,kind,sha=head.decode().split()
                result[name.decode("utf-8")]=(mode,kind,sha)
        return result
    source_sha=receipt["sourceCommit"];target_sha=receipt["deliveryTree"]
    need(FULL_SHA.fullmatch(source_sha) and FULL_SHA.fullmatch(target_sha),"Invalid Git identities.")
    commit=git("cat-file","commit",source_sha)
    need(oid("commit",commit)==source_sha,"Canonical commit object differs.")
    source_tree=git("rev-parse",source_sha+"^{tree}").decode().strip()
    need(source_tree==receipt["sourceTree"],"Composition source tree differs.")
    manifest_file=receipt_path.parent/receipt["manifest"]["file"]
    manifest_bytes=manifest_file.read_bytes();manifest=json.loads(manifest_bytes)
    need(len(manifest_bytes)==receipt["manifest"]["bytes"]
         and digest(manifest_bytes)==receipt["manifest"]["sha256"]
         and oid("blob",manifest_bytes)==receipt["manifest"]["gitBlob"],"Manifest bytes differ.")
    need(manifest["sourceCommit"]==source_sha and manifest["sourceTree"]==source_tree,"Manifest is from another source.")
    need(git("rev-parse",source_sha+":public").decode().strip()==manifest["sourcePublicTree"],"Source public pin differs.")
    source=read_entries(source_sha);actual_target=read_entries(target_sha)
    expected_native={"public/game/"+x["path"]:(x["mode"],"blob",x["blob"]) for x in manifest["entries"]}
    need(len(expected_native)==len(manifest["entries"])
         and expected_native=={k:v for k,v in source.items() if k.startswith("public/game/")},
         "Native source coverage differs.")
    compose=exact_composer(pathlib.Path(a.composer))
    plan,projected=make_plan(source,source_tree,manifest["sourcePublicTree"],manifest["retainedGameTree"],
        target_sha,receipt["manifest"]["gitBlob"],source[".vercelignore"][2],compose)
    need(projected==actual_target,"Projected rows differ from the reviewed composed tree.")
    plan.update({"sourceCommit":source_sha,"compositionReceipt":{"path":str(receipt_path),"sha256":digest(raw)},
                 "composerSha256":COMPOSER_SHA256})
    out.mkdir(parents=True)
    plan_file=out/"API_THREE_TREES.json";plan_file.write_bytes(as_json(plan))
    result={"schema":"yautja.source-light-three-tree-equivalence-receipt.v1",
        "status":"PASS_LOCAL_TREE_EQUIVALENCE_API_NOT_EXECUTED",
        "recordedAtUtc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "sourceCommit":source_sha,"sourceTree":source_tree,"deliveryTree":target_sha,
        "expectedTreeResponseShas":[x["expectedSha"] for x in plan["requests"]],
        "treeRequests":3,"retainedEntries":len(expected_native)-plan["externalBitmaps"],
        "allProjectedPathsModesObjectsMatchReviewedTree":True,
        "plan":{"file":plan_file.name,"bytes":plan_file.stat().st_size,"sha256":digest(plan_file.read_bytes())},
        "composerSha256":COMPOSER_SHA256,
        "operations":{"gitWrites":False,"fetch":False,"apiRequests":False,"build":False,"httpSmoke":False}}
    r=out/"THREE_TREE_EQUIVALENCE_RECEIPT.json";r.write_bytes(as_json(result))
    print(json.dumps({"receipt":str(r),"bytes":r.stat().st_size,"sha256":digest(r.read_bytes())}))
if __name__=="__main__": main()
