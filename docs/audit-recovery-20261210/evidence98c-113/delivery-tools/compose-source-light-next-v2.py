#!/usr/bin/env python3
"""Compose a source-light tree locally. No checkout, ref, fetch, build or publication."""
import argparse, base64, datetime, hashlib, json, os, pathlib, re, subprocess, sys

BASELINE = "5ad1aa6bbfe389fdac1cfac634b539079493d74b"
PRODUCER = "scripts/native-asset-origin-v1.mjs"
PRODUCER_BLOB = "8f4f54f56c06dd953966800c696905e8f2761d4f"
SOURCE_IGNORE = "503e6b9c384d2d4ba1e668eb836b2419eb7dc8b2"
DELIVERY_IGNORE = "1fc49715f1997dc370555f0c8cf550c5175f923a"
IGNORE_SHA256 = "de43fbe890aef2cfca1ddc0db8f3269d535e36adfe923504e88678051809d8cc"
MANIFEST = "scripts/native-asset-origin-v1.json"
AUDIO = "scripts/build-audio-manifest.mjs"
# Exact reviewed application delta; every other app entry remains identical.
APPROVED_APP_DELTA_V2 = {
    "app/game/IslesModeV1.tsx": {
        "before": ("100644", "blob", "482ad6f2000b3de463a73bc9385968e23b849010"),
        "after": ("100644", "blob", "a5cdac26aec1a3b62141924e7b00035c6180585e")},
    "app/game/isles/islesFrameSchedulerV277.ts": {
        "before": ("100644", "blob", "2bdce35efe6ba910539b9bbd4e14ef1b6c1d6471"),
        "after": ("100644", "blob", "8c6ff3f331e712d74dce0a0519fe6313071bec56")},
}
APPROVED_AUDIO_BEFORE_V2 = ("100644", "blob", "269f6db700c79f5a5bb7fa90fd9c7f4b8ea933a2")
APPROVED_AUDIO_AFTER_V2 = ("100644", "blob", "ba0725f9cb3e93fa6a8893c756202f7ba5f87fbe")
BUILD_INPUTS = [
"scripts/build-production-v94.mjs", "scripts/ensure-self-contained-git-v89.mjs",
"scripts/prepare-installed-dlc.mjs", "scripts/prepare-archive-dlc-runtime.mjs",
AUDIO, "scripts/prepare-pit-dlc-web.mjs", "scripts/verify-pit-built-css-v61.mjs",
"scripts/vercel-native-origin-v89.mjs", "scripts/compact-vercel-static-v87.mjs",
"scripts/game-build-identity.ts", PRODUCER]
ROOT_CONFIGS = ["package.json", "package-lock.json", "next.config.ts", "vercel.json",
"tsconfig.json", "postcss.config.mjs", "next-env.d.ts"]
EXCLUDED = ("art-source/", "docs/", "outputs/")
SHA = re.compile(r"^[a-f0-9]{40}$")

def need(ok, message):
    if not ok: raise RuntimeError(message)
def digest(b): return hashlib.sha256(b).hexdigest()
def oid(kind, b): return hashlib.sha1(kind.encode()+b" "+str(len(b)).encode()+b"\0"+b).hexdigest()
def json_bytes(v): return (json.dumps(v, ensure_ascii=False, indent=2)+"\n").encode()
def record(path):
    b=path.read_bytes()
    return {"file":path.name, "bytes":len(b), "sha256":digest(b)}
def native(path): return path.startswith("public/game/")
def bitmap(path): return native(path) and re.search(r"\.(png|webp|jpg)$",path,re.I) is not None

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo",required=True)
    p.add_argument("--source",required=True)
    p.add_argument("--delivery-parent",required=True)
    p.add_argument("--delivery-ignore",required=True)
    p.add_argument("--output-dir",required=True)
    p.add_argument("--node",default="node")
    a=p.parse_args()
    need(SHA.fullmatch(a.source) and SHA.fullmatch(a.delivery_parent),"Full source and delivery-parent SHAs required.")
    repo=pathlib.Path(a.repo).resolve(); out=pathlib.Path(a.output_dir).resolve()
    need(not out.exists(),"Use a new output directory; no historical overwrite.")
    env=dict(os.environ,GIT_NO_LAZY_FETCH="1",GIT_TERMINAL_PROMPT="0",
             GIT_CONFIG_COUNT="1",GIT_CONFIG_KEY_0="protocol.allow",GIT_CONFIG_VALUE_0="never")
    def git(*args, data=None):
        return subprocess.check_output(["git","--no-lazy-fetch","-c","protocol.allow=never",
            "-c","core.hooksPath=/dev/null","-C",str(repo),*args],input=data,env=env,timeout=120)
    def obj(kind, sha):
        b=git("cat-file",kind,sha);need(oid(kind,b)==sha,"Git object hash differs: "+sha);return b
    def rev(spec): return git("rev-parse","--verify",spec).decode().strip()
    def entries(commit):
        result={}
        for row in git("ls-tree","-r","-z",commit).split(b"\0"):
            if not row: continue
            head,path=row.split(b"\t",1); mode,kind,sha=head.decode().split()
            name=path.decode("utf-8")
            need(name not in result and not name.startswith("/") and ".." not in name.split("/"),"Invalid path")
            need(kind in ("blob","commit"),"Unexpected leaf type")
            result[name]=(mode,kind,sha)
        return result
    source_commit=obj("commit",a.source)
    parent_commit=obj("commit",a.delivery_parent)
    baseline_commit=obj("commit",BASELINE)
    source_tree=rev(a.source+"^{tree}");obj("tree",source_tree)
    source=entries(a.source);baseline=entries(BASELINE)
    need(source.get(".vercelignore",())[2:]==(SOURCE_IGNORE,),"Canonical ignore changed; obtain a new review.")
    need(source.get(PRODUCER,())[2:]==(PRODUCER_BLOB,),"Native producer changed; obtain a new review.")
    need(MANIFEST not in source,"Canonical source already carries a delivery manifest; explicit review required.")
    native_source={k:v for k,v in source.items() if native(k)}
    native_baseline={k:v for k,v in baseline.items() if native(k)}
    need(native_source==native_baseline,"Native delta is not empty; reviewed allowance required before using this tool.")
    baseline_app={k:v for k,v in baseline.items() if k.startswith("app/")}
    source_app={k:v for k,v in source.items() if k.startswith("app/")}
    observed_app_delta={k:{"before":baseline_app.get(k),"after":source_app.get(k)}
                        for k in baseline_app.keys()|source_app.keys()
                        if baseline_app.get(k)!=source_app.get(k)}
    need(observed_app_delta==APPROVED_APP_DELTA_V2,
         "App delta differs from the two reviewed exact before/after blobs; obtain a new bounded review.")
    invariant_prefixes=("public/","desktop/","build/")
    for prefix in invariant_prefixes:
        need({k:v for k,v in source.items() if k.startswith(prefix)}
             =={k:v for k,v in baseline.items() if k.startswith(prefix)},prefix+" changed; current delivery policy needs review.")
    for name in ROOT_CONFIGS:
        need(source.get(name)==baseline.get(name),"Configuration changed: "+name)
    build_rows=[]
    for name in BUILD_INPUTS:
        need(name in source and name in baseline,"Missing build input "+name)
        current=source[name];old=baseline[name]
        b=obj("blob",current[2])
        if name!=AUDIO: need(current==old,"Unexpected build input change: "+name)
        build_rows.append({"path":name,"mode":current[0],"sourceBlob":current[2],"historicalBlob":old[2],
                           "bytes":len(b),"sha256":digest(b),"changed":current!=old})
    need(baseline[AUDIO]==APPROVED_AUDIO_BEFORE_V2 and source[AUDIO]==APPROVED_AUDIO_AFTER_V2,
         "Audio producer differs from the exact reviewed atomic publication fix.")
    ignore=pathlib.Path(a.delivery_ignore).read_bytes()
    need(oid("blob",ignore)==DELIVERY_IGNORE and digest(ignore)==IGNORE_SHA256,"Delivery ignore bytes differ")
    need(b"!/scripts/native-asset-origin-v1.json\n" in ignore,"Manifest exception absent")
    producer=obj("blob",PRODUCER_BLOB)
    out.mkdir(parents=True)
    producer_file=out/"native-asset-origin-v1.mjs";producer_file.write_bytes(producer)
    manifest_file=out/"native-asset-origin-v1.json"
    # Exact native producer; Git network is explicitly denied in its inherited environment.
    subprocess.run([a.node,str(producer_file),"--source",a.source,"--output",str(manifest_file)],
        cwd=repo,env=env,check=True,timeout=120,capture_output=True)
    mb=manifest_file.read_bytes();m=json.loads(mb)
    need(m["sourceCommit"]==a.source and m["sourceTree"]==source_tree,"Manifest source mismatch")
    observed={"public/game/"+v["path"]:(v["mode"],"blob",v["blob"]) for v in m["entries"]}
    need(observed==native_source and len(observed)==len(m["entries"]),"Manifest coverage is not exact")
    # Re-run the unchanged validator independently of the creation command.
    subprocess.run([a.node,"--input-type=module","-e",
        "import fs from 'node:fs'; import {validateNativeAssetManifestV1} from "+
        json.dumps(producer_file.as_uri())+"; validateNativeAssetManifestV1(JSON.parse(fs.readFileSync(process.argv[1],'utf8')));",
        str(manifest_file)],cwd=repo,env=env,check=True,timeout=120,capture_output=True)
    manifest_blob=oid("blob",mb)
    delivery={k:v for k,v in source.items() if not k.startswith(EXCLUDED) and not bitmap(k)}
    removed={k:source[k] for k in source.keys()-delivery.keys()}
    delivery[MANIFEST]=("100644","blob",manifest_blob)
    delivery[".vercelignore"]=("100644","blob",DELIVERY_IGNORE)
    need(all(v==source[k] for k,v in delivery.items() if k not in (MANIFEST,".vercelignore")),
         "An unapproved retained file changed")
    need(all(k.startswith(EXCLUDED) or bitmap(k) for k in removed),"Unapproved deletion")
    need({k:v for k,v in delivery.items() if native(k)}
         =={k:v for k,v in native_source.items() if not bitmap(k)},"Retained native entries differ")
    # Build tree bytes without checking out files or reading image blobs.
    def compose(flat):
        root={}
        for name,value in flat.items():
            bits=name.split("/");node=root
            for piece in bits[:-1]:
                node=node.setdefault(piece,{})
                need(isinstance(node,dict),"Path collision")
            need(bits[-1] not in node,"Path collision")
            node[bits[-1]]=value
        trees=[]
        def walk(node,prefix=""):
            rows=[]
            for name,value in node.items():
                if isinstance(value,dict): entry=("040000","tree",walk(value,prefix+name+"/"))
                else: entry=value
                rows.append((name,*entry))
            rows.sort(key=lambda x:x[0].encode()+ (b"/" if x[2]=="tree" else b""))
            raw=b"".join((mode.lstrip("0") or "0").encode()+b" "+name.encode()+b"\0"+bytes.fromhex(sha)
                         for name,mode,kind,sha in rows)
            sha=oid("tree",raw)
            trees.append({"path":prefix.rstrip("/"),"sha":sha,"raw":raw,
                          "entries":[{"path":n,"mode":mode,"type":kind,"sha":s} for n,mode,kind,s in rows]})
            return sha
        return walk(root),trees
    reconstructed,old_trees=compose(source)
    need(reconstructed==source_tree,"Tree serializer differs from Git; no objects will be written")
    delivery_tree,new_trees=compose(delivery)
    original_tree_oids={v["sha"] for v in old_trees}
    changed_trees=[v for v in new_trees if v["sha"] not in original_tree_oids]
    # Local immutable Git objects only. No index, commit, ref, checkout or network mutation.
    for name,b,expected in [(MANIFEST,mb,manifest_blob),(".vercelignore",ignore,DELIVERY_IGNORE)]:
        got=git("hash-object","-w","--stdin",data=b).decode().strip()
        need(got==expected,"Written blob mismatch "+name)
    for tree in changed_trees:
        got=git("hash-object","-w","-t","tree","--stdin",data=tree["raw"]).decode().strip()
        need(got==tree["sha"],"Written tree mismatch")
    need(rev(delivery_tree+"^{tree}")==delivery_tree,"Final local tree missing")
    # API body files are plans, never sent by this program.
    (out/"manifest-blob-api.json").write_bytes(json_bytes({"content":base64.b64encode(mb).decode(),"encoding":"base64"}))
    (out/"ignore-blob-api.json").write_bytes(json_bytes({"content":ignore.decode(),"encoding":"utf-8"}))
    (out/"tree-api-plan.json").write_bytes(json_bytes({"orderedChildrenFirst":True,"trees":[
        {"path":v["path"],"expectedSha":v["sha"],"requestBody":{"tree":v["entries"]}} for v in changed_trees]}))
    (out/"commit-api-plan.json").write_bytes(json_bytes({"tree":delivery_tree,"parents":[a.delivery_parent],
        "message":"Prepare immutable source-light delivery from "+a.source+
                  "\n\nOriginal assets remain in the canonical source. No production or project settings are changed."}))
    (out/"delivery.vercelignore").write_bytes(ignore)
    diff={"sourceCommit":a.source,"sourceTree":source_tree,"deliveryTree":delivery_tree,
          "added":[{"path":MANIFEST,"blob":manifest_blob}],
          "changed":[{"path":".vercelignore","from":SOURCE_IGNORE,"to":DELIVERY_IGNORE}],
          "removed":[{"path":k,"mode":v[0],"type":v[1],"blob":v[2]} for k,v in sorted(removed.items())]}
    (out/"delivery-diff.json").write_bytes(json_bytes(diff))
    receipt={"schema":"yautja.source-light-local-composition.v2","status":"LOCAL_TREE_COMPOSED_NOT_PUBLISHED_NOT_BUILT",
      "recordedAtUtc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
      "sourceCommit":a.source,"sourceTree":source_tree,"deliveryTree":delivery_tree,"deliveryParent":a.delivery_parent,
      "historicalComparisonSource":BASELINE,"historicalPreviewResultsTransferred":False,
      "sourceCommitObjectSha256":digest(source_commit),"deliveryParentObjectSha256":digest(parent_commit),
      "producer":{"path":PRODUCER,"gitBlob":PRODUCER_BLOB,"sha256":digest(producer),"unchangedNativeCreationAndValidationExecuted":True},
      "manifest":{"gitBlob":manifest_blob,**record(manifest_file)},
      "ignore":{"gitBlob":DELIVERY_IGNORE,"sha256":digest(ignore),"bytes":len(ignore)},
      "entries":{"source":len(source),"delivery":len(delivery),"removed":len(removed),
                 "native":len(native_source),"externalBitmaps":sum(map(bitmap,native_source)),
                 "retainedNative":sum(not bitmap(k) for k in native_source),"nativeDeltaFromHistoricalSource":0},
      "buildInputs":build_rows,"buildIdentityToHistoricalPreview":False,
      "reviewedApplicationDelta":[{"path":k,**v} for k,v in sorted(observed_app_delta.items())],
      "allOtherAppEntriesIdenticalToHistoricalSource":True,"appIdentityToHistoricalPreview":False,
      "approvedAudioDelta":{"before":APPROVED_AUDIO_BEFORE_V2,"after":APPROVED_AUDIO_AFTER_V2},
      "unchangedFromCurrentCanonical":{"app":True,"dependenciesAndConfigs":True,"allRetainedFiles":True,"allElevenBuildInputs":True},
      "localTreeSerializationReproducedSource":True,"changedLocalTreeObjects":len(changed_trees),
      "operations":{"fetch":False,"checkout":False,"indexMutation":False,"refMutation":False,"commitCreated":False,
                    "remotePublication":False,"build":False,"httpSmoke":False,"imageBlobRead":False},
      "limits":["Native identities are compared as Git paths/modes/object IDs; image bytes are not read.",
        "Existing build and HTTP receipts remain historical; this is not a READY or new-build receipt.",
        "No new PIT preflight was run. Any reuse requires a separate identity check of all 482 inputs.",
        "Project/provider settings and final main ancestry are outside this local composition."],
      "files":[record(f) for f in sorted(out.iterdir()) if f.is_file()]}
    final=out/"LOCAL_COMPOSITION_RECEIPT.json";final.write_bytes(json_bytes(receipt))
    print(json.dumps({"receipt":str(final),**record(final),"source":a.source,"tree":delivery_tree}))
if __name__=="__main__": main()
