#!/usr/bin/env python3
"""Recovery generator V2: atomic clinical executions and verified source binding.
Does not claim byte identity with the lost generator.
Only Python standard library; project workbook is immutable input, not the user original.
--check-only validates an in-memory reconstruction and writes only a check receipt.
Actual four-file export requires finalization.allowExport=true and --export.
"""
import argparse, copy, datetime, hashlib, io, json, math, pathlib, posixpath, re, sys, zipfile
import xml.etree.ElementTree as E
from zoneinfo import ZoneInfo

NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG="http://schemas.openxmlformats.org/package/2006/relationships"
CT="http://schemas.openxmlformats.org/package/2006/content-types"
XML="http://www.w3.org/XML/1998/namespace"
E.register_namespace("",NS)
E.register_namespace("r",REL)
BASE_SHA="2d6181d9a28c80040068dc357b0bb79b2ee7eec317fdde29bc03ab493b5241ae"
BASE_BLOB="3b4f4c1891de9ea174b667e2406530208bc78092"
REPORT_BLOB="887888d7c1835b8169e839f5d375278dd6d2cc50"
NAMES=("AUDIT_PRIORITES_YAUTJA_RESULTAT_20261209.xlsx","AUDIT_RESULTAT_REPRISE_20261209.md","AUDIT_RESULTAT_REPRISE_20261209.json","VERIFICATION_AUDIT_RESULTAT_20261209.json")
SHEET="xl/worksheets/sheet-audit-result-20261209.xml"
SHEET_RELS="xl/worksheets/_rels/sheet-audit-result-20261209.xml.rels"
TITLE="Résultat 09-12"
ROOT="https://github.com/darknigthmare/yautja-la-longue-chasse"
LABELS={
"consolidation":"Consolidation et fusion","latestCandidate":"Dernier candidat officiel",
"qualification19c":"Qualification historique exacte de 19c","clinical":"Blessures, lieux de soins et prothèses",
"deployment":"Aperçu servi et production publique","lore":"Sources primaires et règles propres au jeu",
"franchiseCrosscheck":"Rapprochement avec l’audit franchise","factualLimits":"Limites vérifiées",
"sourceHeadsProvenance":"Provenance des contributions","finalization":"Conditions de livraison",
"completedLots":"Lots déjà fusionnés","finalQualification":"Qualification finale",
"finalMerge":"Fusion finale","finalDeployment":"État final du déploiement",
"clinicalProvenanceErratum":"Rectificatif de provenance clinique du 10 décembre 2026"
}
def sha(b): return hashlib.sha256(b).hexdigest()
def blob(b): return hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
def jb(x): return (json.dumps(x,ensure_ascii=False,indent=2)+"\n").encode()
def q(t): return "{"+NS+"}"+t
def el(parent,tag,attrs=None,text=None):
    n=E.SubElement(parent,q(tag),attrs or {})
    if text is not None:n.text=str(text)
    return n
def xmlbytes(n): return E.tostring(n,encoding="utf-8",xml_declaration=True)
def merge(a,b,_path=()):
    """A verified execution is one observation, never a partial dictionary patch."""
    z=copy.deepcopy(a)
    for k,v in b.items():
        here=_path+(k,)
        if here==("clinical","currentVerifiedExecution"):
            z[k]=copy.deepcopy(v)
        else:
            z[k]=merge(z[k],v,here) if isinstance(v,dict) and isinstance(z.get(k),dict) else copy.deepcopy(v)
    return z

def verified_evidence(reference,evidence_root):
    """Resolve immutable historical receipts by digest, without relabelling paths."""
    assert isinstance(reference,dict) and isinstance(reference.get("path"),str)
    expected=reference.get("sha256","")
    assert re.fullmatch(r"[0-9a-f]{64}",expected),"Receipt SHA-256 required."
    root=pathlib.Path(evidence_root).resolve()
    assert root.is_dir(),"Existing archived evidence root required."
    matches=[]
    for candidate in sorted(root.rglob("*.json")):
        if candidate.is_symlink() or not candidate.is_file():continue
        real=candidate.resolve()
        assert real.is_relative_to(root),"Evidence cannot escape its archive."
        size=candidate.stat().st_size
        if size>16*1024*1024 or ("bytes" in reference and size!=reference["bytes"]):continue
        raw=candidate.read_bytes()
        if sha(raw)==expected:matches.append((candidate,raw))
    assert matches,"No archived receipt matches "+expected
    candidate,raw=matches[0]
    assert all(item[1]==raw for item in matches),"Digest collision in evidence archive."
    return json.loads(raw),{"historicalPath":reference["path"],"archivePath":str(candidate.relative_to(root)),"bytes":len(raw),"sha256":expected}

def clinical_record(proposal,mapping,original,original_reference,mapping_reference):
    """Construct the complete current record only from its bound 113 receipt."""
    head=original.get("sourceCommit")
    assert isinstance(head,str) and re.fullmatch(r"[0-9a-f]{40}",head)
    assert original.get("status")=="CLINICAL_113_OFFICIAL_EXECUTION_AND_SOURCE_VERIFIED_PASS"
    assert original.get("actualCheckedOutHead")==head
    assert proposal.get("status")=="SUCCESS" and proposal.get("sourceBindingVerified") is True
    assert proposal.get("qualifiedHead")==proposal.get("executedSourceCommit")==head
    assert mapping.get("sourceCommit")==mapping.get("actualCheckedOutHead")==head
    for field in ("runId","jobId","artifactId"):
        assert type(original.get(field)) is int and original[field]>0,field
        assert mapping.get(field)==original[field],field
        if field in proposal:assert proposal[field]==original[field],field
    run_url=ROOT+"/actions/runs/"+str(original["runId"])
    job_url=run_url+"/job/"+str(original["jobId"])
    assert original.get("workflowUrl")==run_url and original.get("jobUrl")==job_url
    assert proposal.get("runId")==original["runId"] and proposal.get("url")==run_url
    assert mapping.get("schemaMapping",{}).get("originalReceipt")==original_reference
    for section in ("nodeTests","stationJourney","nativeHuntReturnJourney","observedClinicalResult","limits"):
        assert mapping[section]==original[section],"Mapped receipt changed "+section
    verification=original["sourceVerification"]
    assert mapping["sourceVerification"]["files"]==verification["verifiedFiles"]
    assert mapping["sourceVerification"]["bytes"]==verification["verifiedBytes"]
    assert mapping["sourceVerification"]["captureFiles"]==len(verification["captures"])
    assert len({c["path"] for c in verification["captures"]})==len(verification["captures"])
    metrics={
        "nativeTestsPassed":original["nodeTests"]["pass"],
        "shipAndClanChecksPassed":original["stationJourney"]["passed"],
        "injuryReturnCareReloadChecksPassed":original["nativeHuntReturnJourney"]["passed"],
        "verifiedSourceEntries":verification["verifiedFiles"],
        "verifiedSourceBytes":verification["verifiedBytes"],
        "verifiedCaptures":len(verification["captures"]),
        "shipAndClanReloads":original["stationJourney"]["documentReloads"],
        "injuryChainReloads":original["nativeHuntReturnJourney"]["documentReloads"],
        "browserErrors":original["stationJourney"]["errors"]+original["nativeHuntReturnJourney"]["errors"],
        "missingAssets":original["stationJourney"]["missingAssets"]+original["nativeHuntReturnJourney"]["missingAssets"],
    }
    for field,value in metrics.items():
        assert proposal.get(field)==value,"Clinical count differs from original receipt: "+field
    assert original["nodeTests"]["fail"]==original["nodeTests"]["skipped"]==0
    assert original["nodeTests"]["pass"]==original["nodeTests"]["tests"]
    for section in ("stationJourney","nativeHuntReturnJourney"):
        assert original[section]["passed"]==original[section]["checks"]
        assert original[section]["errors"]==original[section]["missingAssets"]==0
    assert proposal.get("evidenceScope")==original["limits"],"Clinical limits must remain exact."
    return {
        "status":"SUCCESS",
        "label":"Exécution médicale vérifiée sur "+head[:8]+" ("+original["reviewedAtUtc"][:10]+")",
        "source":head,"qualifiedHead":head,"executedSourceCommit":head,"actualCheckoutCommit":head,
        "sourceTree":original["sourceTree"],"sourceBindingVerified":True,
        "observedAtUtc":original["reviewedAtUtc"],
        "runId":original["runId"],"jobId":original["jobId"],"artifactId":original["artifactId"],
        "url":run_url,"jobUrl":job_url,
        "receipt":copy.deepcopy(original_reference),
        "receiptPath":original_reference["path"],"receiptSha256":original_reference["sha256"],
        "originalClinicalReceipt":copy.deepcopy(original_reference),
        "auditSchemaMappingReceipt":copy.deepcopy(mapping_reference),
        **metrics,
        "observedClinicalResult":copy.deepcopy(original["observedClinicalResult"]),
        "evidenceScope":copy.deepcopy(original["limits"]),
        "newGameExecutionPerformedByThisCorrection":False,
    }

def validate_clinical_provenance(data,evidence_root):
    current=data["clinical"]["currentVerifiedExecution"]
    original_ref=current["originalClinicalReceipt"]
    mapping_ref=current["auditSchemaMappingReceipt"]
    original,original_resolution=verified_evidence(original_ref,evidence_root)
    mapping,mapping_resolution=verified_evidence(mapping_ref,evidence_root)
    expected=clinical_record(current,mapping,original,original_ref,mapping_ref)
    assert current==expected,"Current clinical execution has stale, missing or inconsistent fields."
    latest=data["latestMedicalObservation"]
    for key,current_key in (("sourceCommit","source"),("actualCheckout","actualCheckoutCommit"),
                            ("runId","runId"),("jobId","jobId"),("nodeTests","nativeTestsPassed"),
                            ("stationChecks","shipAndClanChecksPassed"),("injuryReturnChecks","injuryReturnCareReloadChecksPassed"),
                            ("sourceEntriesIndependentlyRehashed","verifiedSourceEntries"),("capturesIndependentlyRehashed","verifiedCaptures")):
        assert latest[key]==current[current_key],"Latest medical observation disagrees: "+key
    assert latest["evidence"]==original_ref
    assert data["finalQualification"]["sourceCommit"]==current["qualifiedHead"]
    return {"status":"PASS_CLINICAL_RECEIPT_IDENTITY_AND_COUNTS",
            "sourceCommit":current["source"],"actualCheckoutCommit":current["actualCheckoutCommit"],
            "runId":current["runId"],"jobId":current["jobId"],
            "resolvedReceipts":[original_resolution,mapping_resolution],
            "newGameExecutionPerformed":False}

def verified_generator_review(path,generator_bytes,final_info):
    raw=pathlib.Path(path).read_bytes();review=json.loads(raw)
    assert review.get("status")=="PASS_GENERATOR_OVERLAY_PROVENANCE_REVIEW"
    assert review.get("reviewedBy") and review["reviewedBy"]!="resume_integration"
    assert review.get("generatorSha256")==sha(generator_bytes)
    assert review.get("overlayHelperSha256")==final_info["finalization"]["editorialHelperSha256"]
    assert review.get("newGameExecutionClaimed") is False
    return {"path":str(path),"sha256":sha(raw),"review":review}

def xmlcanon(n): return E.tostring(n,encoding="utf-8")
def old_sheets(parts):
    wb=E.fromstring(parts["xl/workbook.xml"])
    rel=E.fromstring(parts["xl/_rels/workbook.xml.rels"])
    targets={x.attrib["Id"]:x.attrib["Target"] for x in rel}
    out=[]
    for s in wb.find(q("sheets")):
        t=targets[s.attrib["{"+REL+"}id"]]
        path=t.lstrip("/") if t.startswith("/") else posixpath.normpath("xl/"+t)
        out.append((s.attrib["name"],path,dict(s.attrib)))
    return out
def historical_facts(parts):
    fs=[];links=0
    for name,path,_ in old_sheets(parts)[:5]:
        s=E.fromstring(parts[path])
        links+=len(s.findall(".//"+q("hyperlink")))
        for c in s.iter(q("c")):
            f=c.find(q("f"))
            if f is not None:
                v=c.find(q("v"))
                fs.append({"sheet":name,"cell":c.attrib["r"],"formula":f.text,"formulaAttributes":dict(f.attrib),"cachedValue":None if v is None else v.text})
    return fs,links
def append_styles(parts):
    s=E.fromstring(parts["xl/styles.xml"])
    fonts=s.find(q("fonts"));fills=s.find(q("fills"));xfs=s.find(q("cellXfs"))
    def font(color,bold=False,size=11):
        i=len(fonts);f=el(fonts,"font");el(f,"sz",{"val":str(size)});el(f,"name",{"val":"Aptos"});el(f,"color",{"rgb":color})
        if bold:el(f,"b")
        fonts.set("count",str(len(fonts)));return i
    def fill(color):
        i=len(fills);f=el(fills,"fill");p=el(f,"patternFill",{"patternType":"solid"});el(p,"fgColor",{"rgb":color});el(p,"bgColor",{"indexed":"64"})
        fills.set("count",str(len(fills)));return i
    normal=font("FF172D37");bold=font("FFFFFFFF",True);link=font("FF096B9B");big=font("FFFFFFFF",True,14)
    dark=fill("FF163D47");teal=fill("FF24616B");pale=fill("FFF0F5F4")
    def xf(font_id,fill_id=0,center=False):
        i=len(xfs);x=el(xfs,"xf",{"numFmtId":"0","fontId":str(font_id),"fillId":str(fill_id),"borderId":"0","xfId":"0","applyFont":"1","applyFill":"1","applyAlignment":"1"})
        el(x,"alignment",{"vertical":"top","wrapText":"1","horizontal":"center" if center else "left"})
        xfs.set("count",str(len(xfs)));return i
    styles={"body":xf(normal),"rank":xf(normal,pale,True),"link":xf(link),"header":xf(bold,teal),"section":xf(bold,dark),"title":xf(big,dark)}
    parts["xl/styles.xml"]=xmlbytes(s)
    return styles
def text_value(x):
    if x is None:return "Non établi"
    if x is True:return "Oui"
    if x is False:return "Non"
    return str(x)
def flatten(x,prefix=""):
    if isinstance(x,dict):
        for k,v in x.items():
            yield from flatten(v, (prefix+" / " if prefix else "")+k)
    elif isinstance(x,list):
        if not x:yield prefix,"Aucune entrée"
        for i,v in enumerate(x):yield from flatten(v, (prefix+" / " if prefix else "")+str(i+1))
    else:yield prefix,text_value(x)
def find_urls(x,source):
    found=[]
    def walk(v):
        if isinstance(v,dict):
            for a,b in v.items():walk(b)
        elif isinstance(v,list):
            for b in v:walk(b)
        elif isinstance(v,str):
            for u in re.findall(r'https?://[^\s<>"\]\)]+',v):found.append(u.rstrip(".,;"))
            if "\n" not in v and re.match(r"^(app|docs|scripts|tests|bible|production|public)/",v):
                found.append(ROOT+"/blob/"+source+"/"+v)
    walk(x)
    return list(dict.fromkeys(found))
def sheet_bytes(data,styles):
    s=E.Element(q("worksheet"))
    view=el(el(s,"sheetViews"),"sheetView",{"workbookViewId":"0","tabSelected":"1"})
    el(view,"pane",{"xSplit":"2","ySplit":"2","topLeftCell":"C3","activePane":"bottomRight","state":"frozen"})
    el(view,"selection",{"pane":"bottomRight","activeCell":"C3","sqref":"C3"})
    el(s,"sheetFormatPr",{"defaultRowHeight":"17"})
    widths=[6,30,54,52,52,42,58]
    cols=el(s,"cols")
    for i,w in enumerate(widths,1):el(cols,"col",{"min":str(i),"max":str(i),"width":str(w),"customWidth":"1"})
    sd=el(s,"sheetData");rels=E.Element("{"+PKG+"}Relationships")
    linkitems=[];merges=[];row_index=0
    def add(values,style="body",height=None,merge_range=None,urls=None):
        nonlocal row_index
        row_index+=1;values=list(values);urls=urls or {}
        if height is None:
            lengths=[]
            for i,v in enumerate(values):
                if v is None:continue
                lines=sum(max(1,math.ceil(len(a)/max(4,widths[i]*.90))) for a in str(v).split("\n"))
                lengths.append(lines)
            height=max(20,14*max(lengths or [1])+7)
        assert height<=409,("Row too high; split it instead of clipping",row_index,height)
        row=el(sd,"row",{"r":str(row_index),"ht":str(height),"customHeight":"1"})
        for i,v in enumerate(values):
            if v is None:continue
            coord=chr(65+i)+str(row_index);st=styles["link"] if i in urls else styles[style]
            if isinstance(v,int) and not isinstance(v,bool):
                c=el(row,"c",{"r":coord,"s":str(styles["rank"] if i==0 else st),"t":"n"});el(c,"v",text=v)
            else:
                v=str(v);assert len(v)<=32767,("Cell too long",coord)
                c=el(row,"c",{"r":coord,"s":str(st),"t":"inlineStr"});t=el(el(c,"is"),"t",text=v);t.set("{"+XML+"}space","preserve")
            if i in urls:
                u=urls[i];assert re.match(r"^https?://",u),u
                rid="auditLink"+str(len(linkitems)+1);linkitems.append((coord,rid))
                E.SubElement(rels,"{"+PKG+"}Relationship",{"Id":rid,"Type":REL+"/hyperlink","Target":u,"TargetMode":"External"})
        if merge_range:merges.append(merge_range.format(r=row_index))
    add([data["title"]+" — "+data["generatedAtParis"]+" — "+data["status"]],style="title",height=48,merge_range="A{r}:G{r}")
    add(["Rang","Chantier","Avancée observée","Prochaine tranche","Condition de sortie","Cohérence et lore","Preuves"],style="header",height=32)
    src=data["consolidation"].get("currentAdmittedHead","19c9127b7605ca4ecb853d49be5691644b03191e")
    allrefs=[]
    for p in data["priorities"]:
        urls=find_urls([p.get("evidence"),p.get("sourceReferences"),p.get("bibleReferences")],src)
        vals=[p["rank"],p["title"],p["observed"],p["next"],p["acceptance"],p["lore"],"Ouvrir la preuve principale ; références détaillées ci-dessous." if urls else str(p.get("evidence","Preuve non liée"))]
        add(vals,urls={6:urls[0]} if urls else {})
        for u in urls:allrefs.append((p["rank"],p["title"],u))
    filter_ref="A2:G12"
    def section(title):
        add([],height=12);add([title],style="section",height=24,merge_range="A{r}:G{r}")
    def detail(k,v):
        if len(v)>2500:
            chunks=[v[i:i+2500] for i in range(0,len(v),2500)]
            for i,c in enumerate(chunks):detail(k+" ["+str(i+1)+"/"+str(len(chunks))+"]",c)
            return
        h=max(30,14*max(math.ceil(len(k)/26),sum(max(1,math.ceil(len(t)/210)) for t in v.split("\n")))+8)
        u=find_urls(v,src);add([None,k,v],height=h,merge_range="C{r}:G{r}",urls={2:u[0]} if len(u)==1 and v==u[0] else {})
    section("État actuel — lecture immédiate")
    for k,v in data.get("summary",{}).items():detail(k,text_value(v))
    for name in ("clinicalProvenanceErratum","completedLots","consolidation","latestCandidate","finalQualification","finalMerge","finalDeployment","qualification19c","clinical","deployment","lore","franchiseCrosscheck","factualLimits","sourceHeadsProvenance"):
        if name not in data:continue
        section(LABELS.get(name,name))
        for k,v in flatten(data[name]):detail(k,v)
    section("Références des dix chantiers")
    for rank,title,url in allrefs:detail(str(rank)+" — "+title,url)
    section("Historique préservé et limites de l’export")
    detail("Cinq onglets historiques","Les cinq onglets d’origine, leurs cinq formules et valeurs mémorisées, leurs 90 liens natifs et leurs relations sont conservés. Leur date et leur statut sont historiques.")
    detail("Portée du contrôle","Vérification structurelle ZIP/XML ; aucune ouverture dans Excel natif, aucun recalcul de formule, aucun nouveau parcours du jeu ni certification artistique.")
    detail("Reconstruction","Nouveau générateur identifié après perte du poste. Les anciennes versions déjà sauvegardées ne sont pas remplacées par cet export.")
    el(s,"autoFilter",{"ref":filter_ref})
    mc=el(s,"mergeCells",{"count":str(len(merges))})
    for m in merges:el(mc,"mergeCell",{"ref":m})
    if linkitems:
        hs=el(s,"hyperlinks")
        for coord,rid in linkitems:el(hs,"hyperlink",{"ref":coord,"{"+REL+"}id":rid})
    el(s,"pageMargins",{"left":"0.25","right":"0.25","top":"0.5","bottom":"0.5","header":"0.25","footer":"0.25"})
    el(s,"pageSetup",{"orientation":"landscape","paperSize":"9","fitToWidth":"1","fitToHeight":"0"})
    dim=E.Element(q("dimension"),{"ref":"A1:G"+str(row_index)});s.insert(0,dim)
    return xmlbytes(s),xmlbytes(rels),len(linkitems),row_index
def workbook(base,data):
    with zipfile.ZipFile(io.BytesIO(base)) as z:
        assert z.testzip() is None
        infos=z.infolist();assert len(infos)==len({i.filename for i in infos})
        old={i.filename:z.read(i.filename) for i in infos}
    sheets=old_sheets(old);assert len(sheets)==5
    formulas,links=historical_facts(old);assert len(formulas)==5 and links==90
    parts=dict(old);styles=append_styles(parts)
    sb,sr,linkcount,rows=sheet_bytes(data,styles);parts[SHEET]=sb;parts[SHEET_RELS]=sr
    wb=E.fromstring(parts["xl/workbook.xml"]);ss=wb.find(q("sheets"))
    assert TITLE not in [x.attrib["name"] for x in ss]
    rels=E.fromstring(parts["xl/_rels/workbook.xml.rels"])
    rid="reconstructedAuditResult";assert rid not in [x.attrib["Id"] for x in rels]
    E.SubElement(rels,"{"+PKG+"}Relationship",{"Id":rid,"Type":REL+"/worksheet","Target":"worksheets/"+SHEET.split("/")[-1]})
    parts["xl/_rels/workbook.xml.rels"]=xmlbytes(rels)
    el(ss,"sheet",{"name":TITLE,"sheetId":str(max(int(x.attrib["sheetId"]) for x in ss)+1),"{"+REL+"}id":rid})
    views=wb.find(q("bookViews"))
    if views is None:
        views=E.Element(q("bookViews"));wb.insert(list(wb).index(ss),views)
    v=views.find(q("workbookView"))
    if v is None:v=el(views,"workbookView")
    v.set("activeTab","5")
    parts["xl/workbook.xml"]=xmlbytes(wb)
    ct=E.fromstring(parts["[Content_Types].xml"])
    E.SubElement(ct,"{"+CT+"}Override",{"PartName":"/"+SHEET,"ContentType":"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"})
    # System.IO.Packaging rejects a prefixed content-types root. Preserve every
    # type declaration, and serialize this package part in its default namespace.
    E.register_namespace("",CT)
    try:parts["[Content_Types].xml"]=xmlbytes(ct)
    finally:E.register_namespace("",NS)
    altered={"xl/workbook.xml","xl/styles.xml","xl/_rels/workbook.xml.rels","[Content_Types].xml"}
    preserved=[]
    for name,b in old.items():
        if name not in altered:
            assert parts[name]==b
            preserved.append({"path":name,"bytes":len(b),"sha256":sha(b)})
    assert old_sheets(parts)[:5]==sheets
    fs2,links2=historical_facts(parts);assert fs2==formulas and links2==links
    oldstyle=E.fromstring(old["xl/styles.xml"]);newstyle=E.fromstring(parts["xl/styles.xml"])
    for group in oldstyle:
        after=newstyle.find(group.tag);assert after is not None
        assert [xmlcanon(x) for x in after[:len(group)]]==[xmlcanon(x) for x in group]
        assert {k:v for k,v in after.attrib.items() if k!="count"}=={k:v for k,v in group.attrib.items() if k!="count"}
    sw=E.fromstring(sb);pane=sw.find(".//"+q("pane"))
    assert pane.attrib=={"xSplit":"2","ySplit":"2","topLeftCell":"C3","activePane":"bottomRight","state":"frozen"}
    assert sw.find(q("autoFilter")).attrib["ref"]=="A2:G12"
    for i in range(10):
        c=sw.find(".//"+q("c")+"[@r='A"+str(i+3)+"']")
        assert c.attrib["t"]=="n" and c.find(q("v")).text==str(i+1)
    out=io.BytesIO()
    with zipfile.ZipFile(out,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for info in infos:z.writestr(info,parts[info.filename])
        for n in (SHEET,SHEET_RELS):
            info=zipfile.ZipInfo(n,(2026,12,10,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,parts[n])
    wbbytes=out.getvalue()
    with zipfile.ZipFile(io.BytesIO(wbbytes)) as z:
        assert z.testzip() is None
        assert all(z.read(n)==parts[n] for n in parts)
        for n in z.namelist():
            if n.endswith((".xml",".rels")):E.fromstring(z.read(n))
    return wbbytes,{"historicalSheetsPreservedByteExact":5,"historicalFormulasPreserved":5,"historicalFormulaExpressionsAndCachedValues":formulas,"historicalNativeHyperlinksPreserved":90,"historicalStyleIndicesAndDefinitionsPreserved":True,"newSheet":TITLE,"newSheetActive":True,"freezePane":"C3","priorityRanksNumeric":list(range(1,11)),"autoFilter":"A2:G12","worksheetRows":rows,"addedNativeHyperlinks":linkcount,"unchangedOriginalZipParts":preserved,"worksheetPayloadBytesPreserved":True,"compressedZipArchiveBytesNotClaimedIdentical":True,"nativeExcelApplicationExecuted":False,"formulaRecalculationPerformed":False}
def md(v,depth=0):
    lines=[]
    if isinstance(v,dict):
        for k,x in v.items():
            if isinstance(x,(dict,list)):
                lines+=["",("###" if depth==0 else "####") +" "+str(k),""]+md(x,depth+1)
            else:lines.append("- **"+str(k)+"** : "+text_value(x))
    elif isinstance(v,list):
        for i,x in enumerate(v):
            if isinstance(x,(dict,list)):lines+=["","#### Élément "+str(i+1),""]+md(x,depth+1)
            else:lines.append("- "+text_value(x))
    else:lines.append(text_value(v))
    return lines
def markdown(data,original):
    lines=["# "+data["title"],"","Actualisé le "+data["generatedAtParis"]+" (Europe/Paris).","",
           "**Statut : "+data["status"]+".**",""]
    for k,v in data.get("summary",{}).items():lines+=["**"+str(k)+"** — "+str(v),""]
    if "clinicalProvenanceErratum" in data:
        lines+=["## "+LABELS["clinicalProvenanceErratum"],""]+md(data["clinicalProvenanceErratum"])+[""]
    lines+=["## Dix chantiers à avancer",""]
    src=data["consolidation"].get("currentAdmittedHead","19c9127b7605ca4ecb853d49be5691644b03191e")
    for p in data["priorities"]:
        lines+=["### "+str(p["rank"])+". "+p["title"],"",
                "**Observé.** "+p["observed"],"","**Prochain jalon.** "+p["next"],"",
                "**Acceptation.** "+p["acceptance"],"","**Lore et limites.** "+p["lore"],""]
        for u in find_urls([p.get("evidence"),p.get("sourceReferences"),p.get("bibleReferences")],src):lines.append("- [Source et preuve]("+u+")")
        lines.append("")
    for key in ("completedLots","consolidation","latestCandidate","finalQualification","finalMerge","finalDeployment","clinical","deployment","lore","franchiseCrosscheck","factualLimits","sourceHeadsProvenance","qualification19c"):
        if key in data:lines+=["","## "+LABELS.get(key,key),""]+md(data[key])
    lines+=["","## Provenance de la reconstruction et périmètre de vérification","",
        "Ce document provient d’un nouveau générateur identifié après l’indisponibilité du poste. Il ne prétend pas être le fichier de 160 Ko ni le générateur de 36 Ko perdus. Les quatre anciennes versions sauvegardées restent distinctes. Le JSON compagnon conserve le modèle préparatoire du 9 décembre à 20:58 UTC comme historique, sans lui attribuer les résultats récents.",
        "","Les contrôles structurels préservent les cinq feuilles du classeur Git de référence, leurs cinq formules et valeurs mémorisées, leurs 90 liens et relations. Il n’y a ni recalcul Excel, ni ouverture dans Excel natif, ni nouveau test du jeu par le programme d’export.",
        "","## Annexe — audit initial, baseline 421688b0, conservé intégralement","",
        "Le texte ci-dessous est historique. Ses statuts ne remplacent pas l’état actualisé en tête de ce rapport.","","---",""]
    return ("\n".join(lines)+"\n").encode()+original

def validate_final_info(data, final_info):
    """Final facts must be explicitly supplied, never inherited from a draft."""
    assert isinstance(final_info,dict) and final_info,"--export requires a final --merge-info object."
    final_gate=final_info.get("finalization",{})
    assert final_gate.get("allowExport") is True
    assert final_gate.get("independentGeneratorReviewPassed") is True
    status=final_info.get("status")
    assert isinstance(status,str) and status.strip()
    assert not any(x in status.upper() for x in ("PREPARATOIRE","PREPARATORY","EN_COURS","IN_PROGRESS","PENDING"))
    summary=final_info.get("summary",{})
    for key in ("consolidation","qualification","deployment"):
        assert isinstance(summary.get(key),str) and summary[key].strip(),"Explicit final summary required: "+key
    def dated_proof(obj,label):
        assert isinstance(obj,dict) and obj,label+" must be a non-empty object."
        assert isinstance(obj.get("status"),str) and obj["status"],label+" status missing."
        observed=obj.get("observedAtUtc")
        assert isinstance(observed,str),label+" observation time missing."
        assert datetime.datetime.fromisoformat(observed.replace("Z","+00:00")).tzinfo is not None
        assert obj.get("evidence"),label+" evidence missing."
    def oid(value):return isinstance(value,str) and re.fullmatch(r"[0-9a-f]{40}",value) is not None
    fq=final_info.get("finalQualification");fm=final_info.get("finalMerge");fd=final_info.get("finalDeployment")
    for key,obj in (("finalQualification",fq),("finalMerge",fm),("finalDeployment",fd)):dated_proof(obj,key)
    assert oid(fq.get("sourceCommit")),"Qualification must identify the exact source."
    assert fq["status"] not in ("PENDING","IN_PROGRESS","QUEUED"),"Final CI verdict still unresolved."
    if fq["status"]=="SUCCESS":
        counts=fq.get("workflows",{})
        assert isinstance(counts.get("total"),int) and counts["total"]>0
        assert counts.get("success")==counts["total"] and counts.get("failure")==0 and counts.get("pending")==0
    assert "consolidation" in final_info,"Final consolidation counts must be explicit."
    for key in ("latestCandidate","sourceHeadsProvenance"):
        assert isinstance(final_info.get(key),dict) and final_info[key],"Explicit current field required: "+key
    assert oid(final_info["latestCandidate"].get("sourceCommit"))
    c=data["consolidation"]
    assert c["mergedSourceCount"]+c["pendingSourceCount"]==c["retainedSourceCount"]
    assert c.get("currentAdmittedHead")==fq["sourceCommit"]
    assert c.get("globalSuccessClaimed") is (fq["status"]=="SUCCESS")
    assert c.get("finalMergeClaimed") is (fm["status"]=="MERGED")
    heads=data["sourceHeadsProvenance"]
    assert heads.get("count")==c["retainedSourceCount"] and heads.get("merged")==c["mergedSourceCount"] and heads.get("pending")==c["pendingSourceCount"]
    assert isinstance(heads.get("admission"),str) and heads["admission"].startswith(ROOT+"/blob/"+fq["sourceCommit"]+"/")
    if fm["status"]=="MERGED":
        assert oid(fm.get("mainCommit")) and oid(fm.get("qualifiedHead"))
        assert fm["qualifiedHead"]==fq["sourceCommit"],"Merge must link the qualified head."
        assert c["currentMain"]==fm["mainCommit"]
        assert c["pendingSourceCount"]==0 and c["mergedSourceCount"]==c["retainedSourceCount"]
    production=fd.get("publicProduction")
    assert isinstance(production,dict) and production,"Observed public production must remain distinct from the preview."
    assert oid(production.get("sourceCommit")) and production.get("deploymentId") and production.get("status")
    assert isinstance(production.get("url"),str) and production["url"].startswith("https://")
    if fd.get("newProductionPromoted") is True:
        assert production["status"]=="READY"
        if production["sourceCommit"]!=fm.get("mainCommit"):
            preview=fd.get("qualifiedPreview",{})
            identity=fd.get("productionSourceIdentity",{})
            assert preview.get("status")=="READY" and preview.get("evidence")
            assert preview.get("sourceCommit")==production["sourceCommit"] and preview.get("deploymentId")
            assert oid(preview.get("canonicalSourceCommit"))
            assert identity.get("deliveryCommit")==production["sourceCommit"]
            assert identity.get("nativeOriginCommit")==preview["canonicalSourceCommit"]
            assert identity.get("mainCommit")==fm.get("mainCommit")
            assert identity.get("qualifiedPreviewDeploymentId")==preview["deploymentId"]
            assert identity.get("appInputsIdentical") is True and identity.get("buildInputsIdentical") is True
            assert identity.get("evidence"),"Distinct delivery/origin/main identities require an explicit equivalence receipt."
    if any(t in status.upper() for t in ("TERMINE","TERMINÉ","COMPLETE","FINAL")):
        assert data.get("finalization",{}).get("pendingFacts")==[],"Unresolved facts cannot remain in an announced completed result."

def main():
    a=argparse.ArgumentParser();a.add_argument("--base-workbook",required=True);a.add_argument("--base-report",required=True);a.add_argument("--data",required=True);a.add_argument("--merge-info");a.add_argument("--output-dir");a.add_argument("--receipt",required=True);a.add_argument("--evidence-root",required=True);a.add_argument("--review-receipt");g=a.add_mutually_exclusive_group(required=True);g.add_argument("--check-only",action="store_true");g.add_argument("--export",action="store_true");args=a.parse_args()
    base=pathlib.Path(args.base_workbook).read_bytes();original=pathlib.Path(args.base_report).read_bytes()
    assert sha(base)==BASE_SHA and blob(base)==BASE_BLOB
    assert blob(original)==REPORT_BLOB
    raw=pathlib.Path(args.data).read_bytes();data=json.loads(raw)
    extra=pathlib.Path(args.merge_info).read_bytes() if args.merge_info else None
    final_info=json.loads(extra) if extra else None
    if extra:
        before_merge=copy.deepcopy(data)
        data=merge(data,final_info)
        if args.export:
            data.setdefault("history",{})["preFinalCurrentState"]={k:before_merge.get(k) for k in ("summary","consolidation","latestCandidate","deployment","sourceHeadsProvenance")}
            for key in ("consolidation","latestCandidate","sourceHeadsProvenance"):
                if key in final_info:data[key]=copy.deepcopy(final_info[key])
            if "finalDeployment" in final_info:data["deployment"]=copy.deepcopy(final_info["finalDeployment"])
    assert [p["rank"] for p in data["priorities"]]==list(range(1,11))
    clinical_check=validate_clinical_provenance(data,args.evidence_root) if extra else None
    review=None
    if args.export:
        assert args.review_receipt,"The revised generator requires its own independent review."
        review=verified_generator_review(args.review_receipt,pathlib.Path(__file__).read_bytes(),final_info)
        for record in (data,final_info):
            record.setdefault("finalization",{})["independentGeneratorReviewPassed"]=True
            record["finalization"]["independentProvenanceCorrectionReview"]=copy.deepcopy(review)
    if args.export:
        validate_final_info(data,final_info)
        assert data.get("finalization",{}).get("allowExport") is True,"Final export is not authorized by final facts."
        assert data.get("finalization",{}).get("independentGeneratorReviewPassed") is True,"Independent reconstruction review required."
        assert args.output_dir
    now=datetime.datetime.now(datetime.timezone.utc);data["generatedAtUtc"]=now.isoformat();data["generatedAtParis"]=now.astimezone(ZoneInfo("Europe/Paris")).isoformat();data["reportDate"]=now.astimezone(ZoneInfo("Europe/Paris")).date().isoformat()
    generator=pathlib.Path(__file__).read_bytes()
    data["exportContext"]={"generatorKind":"NEW_RELAY_STDLIB_RECONSTRUCTION_V2_CLINICAL_ATOMIC","generatorSha256":sha(generator),"generatorGitBlob":blob(generator),"inputDataSha256":sha(raw),"mergeInfoSha256":sha(extra) if extra else None,"method":"ZIP/XML append of one worksheet; five historical worksheet payloads and relationships unchanged.","baselineWorkbookSha256":BASE_SHA,"baselineWorkbookGitBlob":BASE_BLOB,"baselineReportGitBlob":REPORT_BLOB,"newGameExecutionPerformed":False,"newArtisticCertification":False,"nativeExcelApplicationExecuted":False,"formulaRecalculationPerformed":False,"librarySavePerformedByThisProgram":False,"finalFilesRendered":bool(args.export)}
    xlsx,checks=workbook(base,data);report=markdown(data,original);assert report.endswith(original)
    artifacts={NAMES[0]:xlsx,NAMES[1]:report,NAMES[2]:jb(data)}
    receipt={**checks,"schemaVersion":2,"status":"PASS_STRUCTURAL_EXPORT" if args.export else "PASS_STRUCTURAL_RECONSTRUCTION_CHECK_ONLY","generatedAtUtc":data["generatedAtUtc"],"scopeStatus":data["status"],"baselineWorkbookSha256":BASE_SHA,"baselineWorkbookGitBlob":BASE_BLOB,"baselineReportGitBlob":REPORT_BLOB,"baselineReportPreservedVerbatim":True,"generatorSha256":sha(generator),"generatorGitBlob":blob(generator),"inputDataSha256":sha(raw),"mergeInfoSha256":sha(extra) if extra else None,"artifactsWritten":bool(args.export),"finalExport":bool(args.export),"newGameExecutionPerformed":False,"newArtisticCertification":False,"newDeploymentPerformed":False,"librarySavePerformed":False,"artifacts":[{"name":n,"bytes":len(b),"sha256":sha(b)} for n,b in artifacts.items()],"clinicalProvenanceVerification":clinical_check,"clinicalProvenanceErratum":data.get("clinicalProvenanceErratum"),"independentProvenanceCorrectionReview":review,"claim":"Structure, preservation and explicit clinical receipt identity only. In check-only mode the three prospective documents exist in memory only; no final deliverable is written."}
    if args.export:
        out=pathlib.Path(args.output_dir);out.mkdir(parents=True,exist_ok=True)
        for n in NAMES:assert not (out/n).exists(),"Refusing overwrite: "+str(out/n)
        for n,b in artifacts.items():(out/n).write_bytes(b)
        (out/NAMES[3]).write_bytes(jb(receipt))
    target=pathlib.Path(args.receipt);target.parent.mkdir(parents=True,exist_ok=True);assert not target.exists(),"Receipt already exists; use a fresh path.";target.write_bytes(jb(receipt))
    print(json.dumps({"status":receipt["status"],"receipt":str(target),"receiptBytes":target.stat().st_size,"receiptSha256":sha(target.read_bytes()),"generatorSha256":sha(generator),"historicalSheets":5,"formulas":5,"links":90,"prospectiveArtifactBytes":sum(len(b) for b in artifacts.values()),"finalFilesWritten":bool(args.export)}))
if __name__=="__main__":main()

