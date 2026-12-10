#!/usr/bin/env python3
"""Read-only qualification of the exact protected b1d5 preview. No access setting changes."""
import argparse,datetime,hashlib,http.cookiejar,json,os,pathlib,sys
from html.parser import HTMLParser
from urllib.parse import urlsplit,urljoin,quote,parse_qs
from urllib.request import Request,build_opener,HTTPCookieProcessor,HTTPRedirectHandler
from urllib.error import HTTPError
SOURCE="98c71781c27bed31c3e8173d0b4a30a98a91471d"
DELIVERY="b1d5d76626326cf749312f274d951b87055be869"
DEPLOYMENT="dpl_H77EnoDoniHpNxNJPfPawq1nwSxb"
ORIGIN="https://yautja-la-longue-chasse-6y5oariul-darknigthmares-projects.vercel.app"
EXPECTATIONS_SHA256="d0218f7d337acb5ff18649f1c822df1e77cafaae4933d556b7e1954ff6be5b0d"
def need(ok,message):
    if not ok:raise ValueError(message)
def digest(b):return hashlib.sha256(b).hexdigest()
def git_blob(b):return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def public_url(u):
    p=urlsplit(u);return p.scheme+"://"+p.netloc+p.path
class Links(HTMLParser):
    def __init__(self):super().__init__();self.css=[];self.language=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="html":self.language=a.get("lang")
        if tag=="link" and a.get("rel")=="stylesheet" and a.get("href"):self.css.append(a["href"])
class SameOriginRedirect(HTTPRedirectHandler):
    def __init__(self):super().__init__();self.count=0
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        target=urljoin(req.full_url,newurl)
        need(urlsplit(target).scheme=="https" and urlsplit(target).netloc==urlsplit(ORIGIN).netloc,
             "Authentication or resource redirected to another origin; stop without forwarding credentials.")
        self.count+=1
        return super().redirect_request(req,fp,code,msg,headers,target)
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--expectations",required=True)
    p.add_argument("--ready-receipt",required=True)
    p.add_argument("--ready-receipt-sha256",required=True)
    p.add_argument("--output-dir",required=True)
    a=p.parse_args()
    expectations_bytes=pathlib.Path(a.expectations).read_bytes()
    need(digest(expectations_bytes)==EXPECTATIONS_SHA256,"Expectations changed.")
    expected=json.loads(expectations_bytes)
    need(expected["sourceCommit"]==SOURCE and expected["deliveryCommit"]==DELIVERY,"Wrong source/delivery.")
    need(len(expected["samples"])==7 and all(x["canonicalBlobMatchesExpected"] for x in expected["samples"]),
         "All seven pins must bind directly to the new canonical manifest.")
    ready_bytes=pathlib.Path(a.ready_receipt).read_bytes()
    need(digest(ready_bytes)==a.ready_receipt_sha256,"READY receipt changed.")
    provider=json.loads(ready_bytes);deployment=provider["deployment"]
    need(deployment["id"]==DEPLOYMENT and deployment["commit"]==DELIVERY,"Provider identity differs.")
    need(deployment["state"]=="READY" and deployment["readyState"]=="READY","Do not request preview before READY.")
    need(deployment["target"] is None and "https://"+deployment["url"]==ORIGIN,"Wrong preview target.")
    out=pathlib.Path(a.output_dir)
    need(not out.exists(),"Use a new output directory; preserve old attempts.")
    # The connector supplies this temporary share URL in memory; never save it or its cookies.
    share=os.environ.pop("YAUTJA_98C_PREVIEW_SHARE_URL","")
    parts=urlsplit(share)
    need(parts.scheme=="https" and parts.netloc==urlsplit(ORIGIN).netloc
         and parts.username is None and parts.password is None
         and parts.path in ("","/") and bool(parse_qs(parts.query).get("_vercel_share")),
         "Missing origin-scoped protected-preview access URL.")
    redirects=SameOriginRedirect()
    opener=build_opener(redirects,HTTPCookieProcessor(http.cookiejar.CookieJar()))
    result={"schema":"yautja.protected-preview-http.v1","status":"RUNNING",
      "startedAtUtc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
      "sourceCommit":SOURCE,"deliveryCommit":DELIVERY,"deploymentId":DEPLOYMENT,"previewUrl":ORIGIN,
      "readyReceipt":{"file":pathlib.Path(a.ready_receipt).name,"sha256":digest(ready_bytes)},
      "expectations":{"file":pathlib.Path(a.expectations).name,"sha256":digest(expectations_bytes)},
      "requests":[],"authentication":{"method":"Connector-authorized temporary share URL and origin-scoped in-memory cookie",
         "shareUrlRecorded":False,"cookiesRecorded":False,"protectionChanged":False},
      "limits":["Nine logical resource GETs; authentication redirects may add transport requests.",
        "No browser gameplay, frame rate or artistic 1:1 qualification.",
        "Four image byte identities are checked; no fresh image decoder runs here.",
        "No final admission, main merge or production promotion is inferred from this preview.",
        "No earlier preview result is relabelled with these identities."]}
    def get(path,kind,auth=False):
        url=share if auth else urljoin(ORIGIN+"/",quote(path,safe="/:?=&%"))
        with opener.open(Request(url,headers={"User-Agent":"Yautja-preview-verification/1.0",
            "Accept-Encoding":"identity"}),timeout=30) as response:
            body=response.read(6*1024*1024+1)
            need(len(body)<=6*1024*1024,"Response exceeds the bounded verification size.")
            row={"requestedPath":urlsplit(path).path,"finalUrl":public_url(response.url),"status":response.status,
              "contentType":response.headers.get("Content-Type"),"contentEncoding":response.headers.get("Content-Encoding"),
              "bytes":len(body),"sha256":digest(body),"kind":kind}
        result["requests"].append(row)
        need(row["status"]==200,"Resource returned a non-200 response.")
        return body,row
    exit_code=0
    try:
        html,hrow=get("/","HTML",True)
        need("text/html" in (hrow["contentType"] or ""),"Expected HTML.")
        text=html.decode("utf-8");links=Links();links.feed(text)
        need(links.language=="fr","Expected French document.")
        need(DELIVERY[:8] in text,"Exact delivered build badge missing.")
        need("1.6.1" in text,"Expected version absent.")
        need(bool(links.css),"No stylesheet in the served HTML.")
        css_url=urljoin(ORIGIN+"/",links.css[0])
        need(urlsplit(css_url).scheme=="https" and urlsplit(css_url).netloc==urlsplit(ORIGIN).netloc,
             "Stylesheet is outside the exact preview origin.")
        css,crow=get(css_url,"CSS")
        need("text/css" in (crow["contentType"] or "") and len(css)>100,"Expected nonempty CSS.")
        parsed=[]
        for sample in expected["samples"]:
            path=sample["path"];body,row=get(path,"JSON" if path.endswith(".json") else "IMAGE_BYTES")
            row.update({"expectedBytes":sample["bytes"],"expectedSha256":sample["sha256"],
                        "expectedGitBlob":sample["gitBlob"],"actualGitBlob":git_blob(body)})
            need(len(body)==sample["bytes"] and digest(body)==sample["sha256"]
                 and git_blob(body)==sample["gitBlob"],"Canonical native bytes differ: "+path)
            if path.endswith(".json"):
                value=json.loads(body);row["jsonParsed"]=True
                parsed.append({"path":path,"rootType":type(value).__name__,
                    "rootKeys":list(value.keys()) if isinstance(value,dict) else None})
            row["matchesCanonicalNativeFile"]=True
        need(len(result["requests"])==9,"All nine logical requests are required.")
        result.update({"status":"PASS_EXACT_PROTECTED_PREVIEW_HTTP_AND_NATIVE_BYTES","logicalGetCount":9,
          "http200Count":9,"matchedNativeFiles":7,"parsedJsonFiles":3,"matchedImageFiles":4,
          "freshImageDecodes":0,"htmlLanguage":links.language,"servedBadge":DELIVERY[:8],
          "version":"1.6.1","jsonStructures":parsed})
    except Exception as e:
        # Do not serialize exception URLs, response headers, share values or cookies.
        result.update({"status":"FAIL_PROTECTED_PREVIEW_HTTP","errorType":type(e).__name__})
        if isinstance(e,HTTPError):result["httpErrorStatus"]=e.code
        elif isinstance(e,ValueError):result["errorReason"]=str(e)
        exit_code=1
    finally:
        result["finishedAtUtc"]=datetime.datetime.now(datetime.timezone.utc).isoformat()
        result["authentication"]["sameOriginRedirects"]=redirects.count
        out.mkdir(parents=True)
        f=out/"PREVIEW_HTTP_RECEIPT.json";f.write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
        print(json.dumps({"receipt":str(f),"status":result["status"],"bytes":f.stat().st_size,
           "sha256":digest(f.read_bytes()),"logicalRequests":len(result["requests"])}),flush=True)
    return exit_code
if __name__=="__main__":sys.exit(main())
