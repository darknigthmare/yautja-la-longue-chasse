#!/usr/bin/env python3
"""Prepare an explicit final editorial overlay. Never renders the four reports."""
import argparse, copy, hashlib, json, pathlib, re, runpy
BASE_SHA="4517d8b2d7227c8ef11595aaff00da940b0ef0a1497290fd465bedfd08815a3a"
GENERATOR_SHA="18925301cce66bcc1993779857092e0b238614aa3e3b9569f7b377832a2f4a58"
TRANSITIONS={
1:("Dans le candidat de la PR #311,","Dans le lot fusionné de la PR #311,"),
2:("Le candidat comprend 32","Le lot fusionné comprend 32"),
6:("Le V3 candidat raccorde","Le V3 intégré raccorde"),
8:("Le candidat ajoute","Le lot fusionné ajoute"),
9:("Le candidat comprend quatre","Le lot fusionné comprend quatre"),
}
def sha(b):return hashlib.sha256(b).hexdigest()
def proof(p,qualified_head):
    assert p.get("status")=="SUCCESS"
    execution_head=p.get("qualifiedHead")
    assert re.fullmatch(r"[0-9a-f]{40}",execution_head or "")
    if execution_head!=qualified_head:
        relation=p.get("relationToFinalHead",{})
        assert p.get("newFinalSourceExecutionClaimed") is False
        assert relation.get("head")==qualified_head
        assert relation.get("mode") in ("NOT_QUALIFIED_HERE","INPUTS_IDENTICAL_NO_NEW_EXECUTION")
        if relation["mode"]=="INPUTS_IDENTICAL_NO_NEW_EXECUTION":assert relation.get("evidence")
    assert p.get("sourceBindingVerified") is True
    assert re.fullmatch(r"[0-9a-f]{40}",p.get("executedSourceCommit",""))
    if p["executedSourceCommit"]!=execution_head:
        assert p.get("completeTreeIdentityVerified") is True and p.get("treeIdentityEvidence")
    assert isinstance(p.get("runId"),int) and p["runId"]>0
    assert p.get("url")=="https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/"+str(p["runId"])
    assert re.fullmatch(r"[0-9a-f]{64}",p.get("receiptSha256",""))
    assert isinstance(p.get("receiptPath"),str) and p["receiptPath"]
    receipt_bytes=pathlib.Path(p["receiptPath"]).read_bytes()
    assert sha(receipt_bytes)==p["receiptSha256"]
    receipt=json.loads(receipt_bytes)
    assert receipt.get("runId")==p["runId"]
    receipt_head=receipt.get("sourceCommit",receipt.get("sourceHead",receipt.get("source")))
    assert receipt_head==execution_head
    actual=receipt.get("actualCheckedOutHead",receipt.get("actualCheckout"))
    if actual is not None:assert actual==p["executedSourceCommit"]
    return receipt
def main():
    ap=argparse.ArgumentParser()
    for name in ("base","facts","generator","proposal","receipt"):ap.add_argument("--"+name,required=True)
    a=ap.parse_args();base_bytes=pathlib.Path(a.base).read_bytes();gen_bytes=pathlib.Path(a.generator).read_bytes();facts_bytes=pathlib.Path(a.facts).read_bytes()
    assert sha(base_bytes)==BASE_SHA and sha(gen_bytes)==GENERATOR_SHA
    base=json.loads(base_bytes);facts=json.loads(facts_bytes)
    assert facts["finalMerge"]["status"]=="MERGED" and facts["finalQualification"]["status"]=="SUCCESS"
    native=runpy.run_path(a.generator,run_name="audit_recovery_generator")
    combined=native["merge"](base,facts)
    assert combined["qualification19c"]==base["qualification19c"],"Historical 19c qualification cannot be overwritten."
    for key in ("consolidation","latestCandidate","sourceHeadsProvenance"):combined[key]=copy.deepcopy(facts[key])
    combined["deployment"]=copy.deepcopy(facts["finalDeployment"])
    native["validate_final_info"](combined,facts)
    head=facts["finalQualification"]["sourceCommit"]
    priorities=copy.deepcopy(base["priorities"]);changes=[]
    for rank,(before,after) in TRANSITIONS.items():
        p=priorities[rank-1];assert p["rank"]==rank and p["observed"].count(before)==1
        old=p["observed"];p["observed"]=old.replace(before,after,1)
        changes.append({"rank":rank,"kind":"CONFIRMED_MERGE_WORDING_ONLY","before":old,"after":p["observed"],"mergeCommit":facts["finalMerge"]["mainCommit"]})
    for change in facts.pop("qualifiedPriorityObservations",[]):
        rank=change["rank"];assert 1<=rank<=10
        proof(change,head);assert isinstance(change.get("observed"),str) and change["observed"].strip()
        if change["qualifiedHead"]!=head:assert change["qualifiedHead"][:8] in change["observed"]
        p=priorities[rank-1];old=p["observed"];p["observed"]=change["observed"]
        p.setdefault("sourceReferences",[]).append({"url":change["url"],"qualifiedHead":change["qualifiedHead"],"finalHead":head,"executedSourceCommit":change["executedSourceCommit"],"receiptSha256":change["receiptSha256"],"scope":"Explicit new execution; old references are retained."})
        changes.append({"rank":rank,"kind":"EXPLICIT_NEW_SOURCE_BOUND_OBSERVATION","before":old,"after":p["observed"],"evidence":change})
    clinical=facts.pop("finalClinicalExecution",None)
    if clinical is not None:
        clinical_receipt=proof(clinical,head)
        count_paths={"nativeTestsPassed":("nodeTests","pass"),"shipAndClanChecksPassed":("stationJourney","passed"),"injuryReturnCareReloadChecksPassed":("nativeHuntReturnJourney","passed"),"verifiedSourceEntries":("sourceVerification","files"),"verifiedSourceBytes":("sourceVerification","bytes"),"verifiedCaptures":("sourceVerification","captureFiles"),"shipAndClanReloads":("stationJourney","documentReloads"),"injuryChainReloads":("nativeHuntReturnJourney","documentReloads")}
        for field,(section,key) in count_paths.items():
            assert clinical[field]==clinical_receipt[section][key],field
        assert clinical_receipt["nodeTests"]["fail"]==0 and clinical_receipt["nodeTests"]["skipped"]==0
        for section in ("stationJourney","nativeHuntReturnJourney"):
            assert clinical_receipt[section]["passed"]==clinical_receipt[section]["checks"]
            assert clinical_receipt[section]["errors"]==0 and clinical_receipt[section]["missingAssets"]==0
        for key in ("nativeTestsPassed","shipAndClanChecksPassed","injuryReturnCareReloadChecksPassed","verifiedSourceEntries","verifiedCaptures"):
            assert isinstance(clinical.get(key),int) and clinical[key]>0
        assert clinical.get("browserErrors")==0 and clinical.get("missingAssets")==0
        p=priorities[2];old=p["observed"];suffix=" Le raccord Bad Blood V3"
        assert suffix in old
        p["observed"]=("Sur "+clinical["qualifiedHead"][:8]+", "+str(clinical["nativeTestsPassed"])+" tests, "+str(clinical["shipAndClanChecksPassed"])+" interactions vaisseau/clan et "+str(clinical["injuryReturnCareReloadChecksPassed"])+" contrôles blessure–retour–soins–reload réussissent ; "+format(clinical["verifiedSourceEntries"],",").replace(","," ")+" entrées sources et "+str(clinical["verifiedCaptures"])+" captures sont vérifiées."+suffix+old.split(suffix,1)[1])
        p.setdefault("sourceReferences",[]).append({"url":clinical["url"],"qualifiedHead":clinical["qualifiedHead"],"finalHead":head,"executedSourceCommit":clinical["executedSourceCommit"],"receiptSha256":clinical["receiptSha256"],"scope":"New clinical execution; no transfer of the previous 19c result."})
        clinical["source"]=clinical["qualifiedHead"]
        facts.setdefault("clinical",{})["currentVerifiedExecution"]=copy.deepcopy(clinical)
        facts.setdefault("history",{})["previousClinicalExecutionBeforeFinal"]=copy.deepcopy(base["clinical"]["currentVerifiedExecution"])
        facts["summary"]["clinical"]=p["observed"]
        changes.append({"rank":3,"kind":"NEW_VERIFIED_CLINICAL_EXECUTION","before":old,"after":p["observed"],"evidence":clinical})
    else:
        assert "Sur 19c," in priorities[2]["observed"],"Do not relabel a historical clinical result without its new evidence."
    access=facts.pop("clinicalAccessBoundary",None)
    if access is not None:
        note_raw=pathlib.Path(access["reviewPath"]).read_bytes()
        assert sha(note_raw)==access["reviewSha256"]=="0e842cae274211ac94703c72f7eb3b42e786d6b244c9e7992511b84c4f13507a"
        assert len(note_raw)==access["reviewBytes"]==14207
        note=json.loads(note_raw)
        assert note["status"]=="EXACT_SOURCE_CODE_REVIEW_COMPLETE_NO_NEW_GAMEPLAY_EXECUTION"
        assert note["sourceCommit"]==head==access["qualifiedHead"]
        assert note["mainCommit"]==facts["finalMerge"]["mainCommit"]
        assert note["homeworld"]["youthRestriction"]["notUniversalEarlyCampaignAccess"] is True
        assert note["youthAnatomicalCrossCheck"]["noPostQualificationCodeChange"] is True
        p=priorities[2];before_observed=p["observed"];before_acceptance=p["acceptance"]
        p["observed"] += ' Deux accès sont distingués par le code : Maison des délégations → Maison des soins, et Plan du vaisseau → Baie médicale. La pose volontaire relève de l’atelier du clan. Le verrou jeunesse « Formation préalable requise » et deux gardes anatomiques de la chasse ordinaire sont constatés par lecture du code, sans nouveau parcours exécuté.'
        p["acceptance"] += ' Qualifier séparément une récupération accessible pour les incapacités non anatomiques précoces, les sauvegardes importées et les futurs soins ; ne pas déduire du double garde anatomique un accès médical universel avant Blooded.'
        p.setdefault("sourceReferences",[]).append({"url":access["plannedEvidenceUrl"],"sourceCommit":head,"receiptSha256":access["reviewSha256"],"scope":"Static review of access routes and youth boundaries; no new gameplay execution."})
        facts["summary"]["clinical"]=p["observed"]
        changes.append({"rank":3,"kind":"SOURCE_REVIEWED_ACCESS_AND_REMAINING_YOUTH_CARE_BOUNDARY","beforeObserved":before_observed,"afterObserved":p["observed"],"beforeAcceptance":before_acceptance,"afterAcceptance":p["acceptance"],"evidence":access})
    for old,new in zip(base["priorities"],priorities):
        for key in ("rank","title","next","lore"):assert old[key]==new[key]
        expected_acceptance=old["acceptance"]+(' Qualifier séparément une récupération accessible pour les incapacités non anatomiques précoces, les sauvegardes importées et les futurs soins ; ne pas déduire du double garde anatomique un accès médical universel avant Blooded.' if access is not None and old["rank"]==3 else "")
        assert new["acceptance"]==expected_acceptance
    facts["priorities"]=priorities
    assert native["merge"](base,facts)["qualification19c"]==base["qualification19c"]
    facts.setdefault("history",{})["editorialTransitionFromPrepared"]={"baseSha256":BASE_SHA,"changes":changes,"scope":"Only explicit merge verbs and separately supplied, verified execution observations. No global candidate-to-merged or source SHA replacement. Priority 3 may additionally receive only the pinned exact-source access/youth boundary."}
    facts.setdefault("finalization",{})["editorialOverlayPrepared"]=True
    targets=[pathlib.Path(a.proposal),pathlib.Path(a.receipt)]
    assert all(not x.exists() for x in targets)
    b=(json.dumps(facts,ensure_ascii=False,indent=2)+"\n").encode();targets[0].parent.mkdir(parents=True,exist_ok=True);targets[0].write_bytes(b)
    receipt={"status":"EDITORIAL_OVERLAY_PREPARED_NOT_EXPORTED","baseSha256":BASE_SHA,"generatorSha256":GENERATOR_SHA,"factsSha256":sha(facts_bytes),"helperSha256":sha(pathlib.Path(__file__).read_bytes()),"proposalSha256":sha(b),"proposalBytes":len(b),"changedPriorityRanks":sorted({c["rank"] for c in changes}),"historical19cQualificationUnchanged":True,"rankTitleNextLoreUnchanged":True,"acceptanceUnchangedExceptPinnedPriority3Boundary":True,"clinicalAccessCodeReviewIncluded":access is not None,"newGameExecutionPerformed":False,"fourFinalReportsRendered":False}
    targets[1].parent.mkdir(parents=True,exist_ok=True);targets[1].write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps(receipt))
if __name__=="__main__":main()
