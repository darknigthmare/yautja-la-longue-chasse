"""Summarize retained source reports and official metadata; execute no tests."""
from pathlib import Path
import datetime,hashlib,json
HERE=Path(__file__).resolve().parent
CI=Path('/tmp/planetary-v4-ci-d1224cc4-20261211')
MONITOR=Path('/workspace/scratch/4d274cd880e5/planetary-v4-ci-monitor-d1224cc4-20261211')
SOURCE='d1224cc4a2b20de44df9972c663fe23a199b0552'
def read(p):return json.loads(Path(p).read_bytes())
def facts(p):
 b=Path(p).read_bytes();return {'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
api=read(MONITOR/'final-api-evidence.json');review=read(MONITOR/'review-d122.json')
assert review['sourceCommit']==api['run']['head_sha']==SOURCE
assert api['run']['id']==48798758118 and api['run']['run_attempt']==1 and api['run']['conclusion']=='success'
job,=[j for j in api['jobs']['jobs'] if j['id']==150030802477];assert job['conclusion']=='success'
raw_reports={'fauna':read(CI/'regressions/fauna-ui-v3/report.json'),'cargo':read(CI/'regressions/camp-cargo-v1/report.json'),'reload':read(CI/'reload/browser/report.json'),'regionalV4':read(CI/'fauna-v4/browser/summary.json')}
binding=read(HERE/'ci-source/planetary-source-fingerprint-review.json')
assert binding['totals']=={'suites':28,'tests':513,'failures':0,'errors':0,'skipped':0}
assert binding['allReportedHashesMatchExactSourceGitBlobs'] and binding['distinctSourceFiles']==895
summaries={}
error_keys=['errors','consoleErrors','missingAssets','requestFailures','crashes','unattributedConsoleErrors']
for name,r in raw_reports.items():
 assert r['status']=='passed'
 summaries[name]={'status':r['status'],'checks':len(r['checks']),'screenshots':len(r['screenshots']),'sourceFiles':len(r['sourceHashes']),**{k:r.get(k) for k in error_keys},'absentErrorFields':[k for k in error_keys if k not in r]}
assert [summaries[k]['checks'] for k in ['fauna','cargo','reload','regionalV4']]==[56,106,111,110]
assert summaries['fauna']['consoleErrors'] is None
assert len(summaries['cargo']['consoleErrors'])==1
assert summaries['reload']['consoleErrors']==summaries['regionalV4']['consoleErrors']==[]
v4=raw_reports['regionalV4'];assert v4['sourceCommit']==SOURCE and v4['sourceSetsAgree'] and not v4['changedSourcesDuringRun']
case_review=read(MONITOR/'fauna-v4-artifact-review.json');assert len(case_review['cases'])==4 and all(c['status']=='passed' for c in case_review['cases'])
summaries['regionalV4'].update(scenariosPassed=4,scenarios=[{'name':c['scenario'],'checks':c['checks'],'status':c['status'],'screenshots':len(c['screenshots'])} for c in case_review['cases']],sourceSetsAgree=True,sourceFilesMatchedToSourceGit=889,recipeSha256=case_review['recipeSha256'],preparation=v4['preparation'],limits=review['limits'],staticImageReview={k:v for k,v in review['staticImageReview'].items() if k!='files'},rawSummary='ci-source/planetary/fauna-v4/summary.json',individualCasesRetained=True)
assert case_review['recipeSha256']=='e2bef8d1b46de2e32182cc3fa9be4bcff813dc088804468a1b5030ffdef892b3'
artifacts=[]
for stem,aid in [('regressions',16531821753),('reload',16533890664),('fauna-v4',16532862004)]:
 a,=[a for a in api['artifacts']['artifacts'] if a['id']==aid]
 f=facts(CI/('artifact-'+stem+'.zip'));assert f['bytes']==a['size_in_bytes'] and 'sha256:'+f['sha256']==a['digest']
 assert a['workflow_run']['head_sha']==SOURCE
 artifacts.append({'id':aid,'name':a['name'],**f,'retainedPath':'ci-source/planetary/official-'+stem+'-'+str(aid)+'.zip','metadataDigestMatched':True})
next_proof=read(HERE/'ci-source/direct-next-final-evidence.json')
assert next_proof['sourceCommit']==next_proof['actualCheckout']==SOURCE and next_proof['overallJobConclusion']=='success'
assert next_proof['typecheck']==next_proof['nextBuild']=='success'
root_bytes=(HERE/'root-qualifying-planetary-review.json').read_bytes();assert hashlib.sha256(root_bytes).hexdigest()=='70f182e1b1ea48c53d80d2d648af778ef6e46829b26cbaf29e6612a8cb43c3ee'
result={'schemaVersion':1,'status':'PASS_SOURCE_QUALIFICATION','reviewedAtUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceCommit':SOURCE,'sourceTree':'b9052af701fee374930a1cb3e7beb37f3e7b178e','sourceAppTree':'bd2af478e1c57338e061749391c6b8347c7eddf6','planetary':{'runId':48798758118,'runAttempt':1,'jobId':150030802477,'conclusion':'success','actualCheckout':SOURCE,'technicalMergeNotUsed':review['sourceVersusTechnicalMerge']['technicalMergeObservedAtReview'],'evidence':'ci-source/planetary/final-api-evidence.json','review':'ci-source/planetary/review-d122.json','rootReview':'ci-source/planetary/root-qualifying-planetary-review.json'},'tests':{'total':513,'suites':28,'passed':513,'failed':0,'errors':0,'skipped':0,'rawJunitInArchive':True,'rawResults':'ci-source/planetary/regressions/results.tsv','independentByteBinding':'ci-source/planetary-source-fingerprint-review.json'},**summaries,'allFourReportSourceBindings':{'files':895,'actualSourceGitBlobsMatched':True,'sourceFilesByReport':binding['sourceFilesByReport'],'evidence':'ci-source/planetary-source-fingerprint-review.json'},'officialPlanetaryArchives':artifacts,'directSourceProductionQualification':{'runId':48798757627,'jobId':150030799432,'actualCheckout':SOURCE,'conclusion':'success','typecheck':'success','nextBuild':'success','nextVersion':'16.3.5 (webpack)','nextHttpSmoke':'success','nativeProductionAssetDelivery':'success','existingGameClientEquipmentJourneys':'success','finalTrackedSourceUnchanged':'success','overallWorkflowConclusion':'failure','workflowFailureScope':'Separate candidate job rejected the old inventory; the production qualification job passed.','evidence':'ci-source/direct-next-final-evidence.json','fullJobLog':'ci-source/direct-next-job.log.gz','nativeArchiveDownloaded':False},'officialInventory':{'sourceCommit':SOURCE,'firstRetainedRunId':48798757627,'firstRetainedJobId':150030798613,'firstRetainedArtifactId':16530656146,'candidateSha256':'f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514','candidateGitBlob':'3567c83a5d3f8b19b3d7a98255f8f387e4fb3a68','candidateBytes':1302358,'runtimeFiles':6721,'runtimeBytes':2761388199,'producerOverallConclusion':'failure','followingCheckScope':'Previous committed inventory rejected, no build/browser qualification attributed to candidate job.','rawReceiptStatusPreserved':'CANDIDATE_GENERATED_NOT_ADMITTED','secondProducer':'ci-source/second-producer-corroboration.json','postAdmissionCurrentInventoryCheck':'PENDING_ON_FINAL_DOCUMENTARY_HEAD'},'globalZeroConsoleClaimed':False,'humanArtReview':'NOT_GRANTED','oneToOneVisualFidelity':'NOT_CLAIMED','gameplayReplayPerformedByThisSummary':False,'sourceMutated':False,'inventoryRegeneratedLocally':False}
(HERE/'source-ci-summary.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':result['status'],'sourceCommit':SOURCE,'unitTests':513,'unitSuites':28,'browserChecks':{k:v['checks'] for k,v in summaries.items()},'summary':str(HERE/'source-ci-summary.json'),'sha256':facts(HERE/'source-ci-summary.json')['sha256']}))
