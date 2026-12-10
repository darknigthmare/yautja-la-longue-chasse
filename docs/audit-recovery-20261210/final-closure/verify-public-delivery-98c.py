#!/usr/bin/env python3
"""Verify a reviewed new source-light delivery; no HTTP requests run during preparation."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.request import Request, urlopen
from urllib.parse import urljoin, urlsplit, quote
import argparse, datetime, hashlib, json, sys, re
FILES = [
("/game/assets/v3/actors/yautja/hunter/masks/city.webp",7558,"e0ea4eac05c424de857dcac3a03b2303b80cd3d8374e2a190f67bcc69de9f416","da938d56af79f911f827abb484d5c6ed560b783d"),
("/game/assets/badlands/recovery-20261204/references/njohrr-hot-toys-up2.jpg",279879,"9c07c3210d53ae582bf9555c8cb3b8f882cc6d9edb32fdfed6479f3b2d4658c8","e0371c019d778e76b352bc0e1042549b6e5bafb2"),
("/game/user-pack/v56/source/Amengi female.png",1763273,"2fc0d62cd4c21f2abf07b7a529942cfe7eb1dc0e41ff9e721e96c47b7f07473f","45b1aa20a924139b4a8d686bc7ce12698d2740f2"),
("/game/childhood/v3/clan-canopy-grounds.webp",529712,"2bbb5d40b5e337a2f9b593b522aa713134c8c3dc771ff2fcb268c40ef6595c0a","d62e05d6d4ce4fe44449e1d900a358fba6032384"),
("/game/childhood/v3/manifest.json",12441,"f4865cd3b2f728f8c0d257ffd4ac30a441963dc198f406135283c3d796dfee37","b40712995d063ee0885369175543af6639e81f67"),
("/game/dlc/the-pit/catalogue.json",694364,"b2d1c3b5b780168bdd2ef6f5d5408df422f41d61777b2b0f6ac675fe828f66cf","25daf7c7a60598814757f386308ae3eba71ba6a3"),
("/game/dlc/the-pit/status.json",16441,"c2c53f5f901113fa3c6a0da44d0752cd70a135ebb3c850bbf11ea2a53175265a","dc89973c050f0df07e008bad8f85e8f17b247136"),
]
class Links(HTMLParser):
    def __init__(self): super().__init__(); self.css=[]; self.language=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="html": self.language=a.get("lang")
        if tag=="link" and "stylesheet" in (a.get("rel") or "").split() and a.get("href"): self.css.append(a["href"])
def digest(b): return hashlib.sha256(b).hexdigest()
def git_blob(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--url",required=True);p.add_argument("--delivery-sha",required=True)
    p.add_argument("--native-origin",required=True);p.add_argument("--main-sha",required=True)
    p.add_argument("--deployment-id",required=True);p.add_argument("--output",required=True)
    p.add_argument("--delivery-attestation",required=True);p.add_argument("--attestation-sha256",required=True)
    a=p.parse_args()
    assert a.url=="https://yautja-la-longue-chasse.vercel.app"
    assert all(re.fullmatch(r"[a-f0-9]{40}",x) for x in (a.delivery_sha,a.native_origin,a.main_sha)),"Use complete Git identities."
    assert re.fullmatch(r"[a-f0-9]{64}",a.attestation_sha256),"Pin the reviewed attestation SHA256."
    attestation_path=Path(a.delivery_attestation)
    attestation_bytes=attestation_path.read_bytes()
    assert digest(attestation_bytes)==a.attestation_sha256,"Attestation differs from the reviewed input."
    attestation=json.loads(attestation_bytes)
    assert attestation.get("schema")=="yautja.qualified-source-light-http-inputs.v1"
    assert attestation["deliveryCommit"]==a.delivery_sha and attestation["nativeOriginCommit"]==a.native_origin
    assert attestation["mergedMainCommit"]==a.main_sha and attestation["deploymentId"]==a.deployment_id
    assert attestation["previewState"]=="READY" and attestation["newBuildExecuted"] is True
    proofs={}
    for label in ("sourceComposition","qualifiedPreviewVerification","providerObservation","mainObservation","sourceMainBuildIdentity"):
        entry=attestation[label]
        path=Path(entry["path"])
        if not path.is_absolute(): path=attestation_path.parent/path
        body=path.read_bytes()
        assert re.fullmatch(r"[a-f0-9]{64}",entry["sha256"]) and digest(body)==entry["sha256"],("Proof differs",label)
        proofs[label]={"path":str(path),"bytes":len(body),"sha256":digest(body)}
        if label=="sourceComposition": composition=json.loads(body)
    assert composition["status"]=="LOCAL_TREE_COMPOSED_NOT_PUBLISHED_NOT_BUILT"
    assert composition["sourceCommit"]==a.native_origin
    assert composition["entries"]["nativeDeltaFromHistoricalSource"]==0
    assert composition["historicalPreviewResultsTransferred"] is False
    assert composition["buildIdentityToHistoricalPreview"] is False
    assert any(x["path"]=="scripts/build-audio-manifest.mjs" and x["changed"] is True for x in composition["buildInputs"])
    assert attestation["sampleFiles"]==[{"path":p,"bytes":n,"sha256":h,"gitBlob":b} for p,n,h,b in FILES],"Sample identities must retain the reviewed seven files."
    out=Path(a.output);assert not out.exists(),"Do not overwrite an earlier receipt."
    result={"schemaVersion":1,"status":"RUNNING","startedAtUtc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
         "attestation":{"file":str(attestation_path),"sha256":digest(attestation_bytes),"proofFiles":proofs,
                       "providerAndGitMetadataRequireIndependentCoordinatorReview":True},
        "publicUrl":a.url,"deploymentIdProvidedByCoordinator":a.deployment_id,"deliveryCommit":a.delivery_sha,
        "nativeOriginCommit":a.native_origin,"mergedMainCommitProvidedByCoordinator":a.main_sha,"requests":[],
        "limits":["Nine HTTP GET requests; not a whole-game or performance test.",
                  "Image bytes match the immutable historical samples, whose native inventory equality is checked in the new composition; no fresh image decoder is run here.",
                  "Only one of the six childhood backgrounds is sampled.",
                  "Distinct delivery, native-origin and merged-main identities are retained.",
                  "Deployment and merged-main identifiers are supplied context; HTTP alone does not verify alias assignment or merge ancestry. Use the separate fresh Vercel and GitHub receipts."]}
    def get(path,kind):
        url=urljoin(a.url+"/",quote(path,safe="/:?=&%"))
        with urlopen(Request(url,headers={"User-Agent":"Yautja-delivery-verification/1.0","Accept-Encoding":"identity"}),timeout=30) as response:
            body=response.read(6*1024*1024+1)
            assert len(body)<=6*1024*1024,"Response exceeds the verification limit."
            row={"requestedUrl":url,"finalUrl":response.url,"status":response.status,"contentType":response.headers.get("Content-Type"),
                 "bytes":len(body),"sha256":digest(body),"kind":kind}
        result["requests"].append(row)
        assert row["status"]==200,row
        print(json.dumps({"GET":path,"status":row["status"],"bytes":len(body)}),flush=True)
        return body,row
    try:
        html,hrow=get("/","HTML")
        assert "text/html" in (hrow["contentType"] or "")
        text=html.decode("utf-8");links=Links();links.feed(text)
        assert links.language=="fr",("language",links.language)
        assert a.delivery_sha[:8] in text,"Expected delivered build badge is absent from HTML."
        assert "1.6.1" in text,"Expected version is absent from HTML."
        assert links.css,"No stylesheet found in the served HTML."
        css_url=urljoin(a.url+"/",links.css[0])
        assert urlsplit(css_url).netloc==urlsplit(a.url).netloc,"Unexpected external stylesheet host."
        css,crow=get(css_url,"CSS")
        assert "text/css" in (crow["contentType"] or "") and len(css)>100
        for path,size,sha256,blob in FILES:
            body,row=get(path,"JSON" if path.endswith(".json") else "IMAGE_BYTES")
            row.update({"expectedBytes":size,"expectedSha256":sha256,"expectedGitBlob":blob,"actualGitBlob":git_blob(body)})
            assert len(body)==size and digest(body)==sha256 and row["actualGitBlob"]==blob,("immutable file differs",path)
            if path.endswith(".json"): json.loads(body);row["jsonParsed"]=True
            row["matchesQualifiedNativeFile"]=True
        assert len(result["requests"])==9
        result.update({"status":"PASS_SERVED_PUBLIC_BUILD_AND_IMMUTABLE_FILES","http200Count":9,"matchedNativeFiles":7,
                       "parsedJsonFiles":3,"matchedImageFiles":4,"freshImageDecodes":0,"htmlLanguage":links.language,
                       "servedBadge":a.delivery_sha[:8],"version":"1.6.1"})
    except Exception as e:
        result.update({"status":"FAIL_SERVED_PUBLIC_VERIFICATION","error":type(e).__name__+": "+str(e)})
        raise
    finally:
        result["finishedAtUtc"]=datetime.datetime.now(datetime.timezone.utc).isoformat()
        out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
        print(json.dumps({"receipt":str(out),"status":result["status"],"bytes":out.stat().st_size,"sha256":digest(out.read_bytes())}),flush=True)
if __name__=="__main__": main()
