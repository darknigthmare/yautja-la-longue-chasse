import pathlib,json,hashlib,zipfile,subprocess,os,datetime,gzip
r=pathlib.Path('/workspace/scratch/4d274cd880e5/yautja-planets');p=pathlib.Path('/tmp/planetary-v4-admission-d1224cc4-20261211');env={**os.environ,'GIT_NO_LAZY_FETCH':'1'}
source='d1224cc4a2b20de44df9972c663fe23a199b0552';previous='359cec2608c572e363d158f4eb7e42177fb87166';admitted='2678629878aa8983c9c9f3e447a47a278a08c7bf'
def git(*args):return subprocess.run(['git',*args],cwd=r,env=env,capture_output=True,check=True,text=True).stdout.strip()
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
assert git('rev-parse','HEAD')==source
assert git('rev-parse',source+'^{tree}')=='b9052af701fee374930a1cb3e7beb37f3e7b178e'
assert git('rev-parse',source+':app')=='bd2af478e1c57338e061749391c6b8347c7eddf6'
zipbytes=(p/'official-artifact.zip').read_bytes();assert len(zipbytes)==1312444 and sha(zipbytes)=='c0fcabbb4dfcc68fdda5bfeb122051370c53d7d78d50b388924768c681e748ab'
cb=(p/'runtime-inputs.candidate.json').read_bytes();rb=(p/'runtime-generator-receipt.json').read_bytes();lb=(p/'runtime-generator.log').read_bytes()
with zipfile.ZipFile(p/'official-artifact.zip') as z:
 names=z.namelist();assert len(names)==len(set(names))==11 and z.testzip() is None
 for name in names:assert not pathlib.PurePosixPath(name).is_absolute() and '..' not in pathlib.PurePosixPath(name).parts
 assert cb==z.read('qa-asset-raccords-20261120/runtime-inputs.candidate.json')
 assert rb==z.read('qa-asset-raccords-20261120/runtime-generator-receipt.json')
 assert lb==z.read('qa-asset-raccords-20261120/runtime-generator.log')
 repro=z.read('qa-asset-raccords-20261120/runtime-reproduction.log').decode()
assert len(cb)==1302358 and sha(cb)=='f739700652af448b152dece71ab013bcd3fee52a65495f3e4c8e3c5d18563514' and blob(cb)=='3567c83a5d3f8b19b3d7a98255f8f387e4fb3a68'
c=json.loads(cb);receipt=json.loads(rb);oldbytes=(r/'docs/qa/current-integration-20261208/runtime-inputs.json').read_bytes();old=json.loads(oldbytes)
assert sha(oldbytes)=='779c42cba2c86d9c86953841108795ae075d47d725ede61b4ba756c879b4166c'
assert c['scope']==old['scope'] and c['baseline']==old['baseline']
paths=[x['path'] for x in c['entries']];assert paths==sorted(paths) and len(paths)==len(set(paths))==c['files']==6721
assert all(not pathlib.PurePosixPath(x).is_absolute() and '..' not in pathlib.PurePosixPath(x).parts for x in paths)
assert sum(x['bytes'] for x in c['entries'])==c['bytes']==2761388199
assert 'docs/qa/current-integration-20261208/runtime-inputs.json' not in paths
n={x['path']:x for x in c['entries']};o={x['path']:x for x in old['entries']};added=sorted(n.keys()-o.keys());removed=sorted(o.keys()-n.keys());modified=sorted(x for x in n.keys()&o.keys() if n[x]!=o[x]);same=sorted(x for x in n.keys()&o.keys() if n[x]==o[x])
assert len(added)==4 and len(modified)==11 and len(removed)==0 and len(same)==6706
changed=set(git('diff-tree','--no-commit-id','--name-only','--no-renames','-r',previous,source).splitlines());assert not set(same)&changed
changedBytes=[]
for path in added+modified:
 assert path.startswith('app/');b=(r/path).read_bytes();assert len(b)==n[path]['bytes'] and sha(b)==n[path]['sha256'];oid=git('rev-parse',source+':'+path);assert oid==blob(b)
 changedBytes.append({'path':path,'bytes':len(b),'sha256':sha(b),'gitBlob':oid})
app=set(git('ls-tree','-r','--name-only',source,'app/').splitlines());assert app=={x for x in n if x.startswith('app/')} and len(app)==2847
public=[x for x in n if x.startswith('public/')];assert len(public)==1796 and all(n[x]==o[x] for x in public)
guards=['scripts/snapshot-runtime-v113.mjs','scripts/snapshot-runtime-v112.mjs','scripts/runtime-v113-inputs.json','docs/v113-runtime-public-inputs.json','.github/workflows/assets-raccords-20261120.yml','scripts/materialize-asset-raccords-20261120.mjs','scripts/lib/runtime-candidate-receipt-20261208.mjs','.github/workflows/ship-interior-25d.yml','scripts/lib/exact-runtime-materialization-20261209.mjs','tests/runtime-candidate-receipt-20261208.test.mjs','tests/runtime-fingerprint-bounds-v113.test.mjs','tests/production-evidence-v112.test.mjs','tests/production-evidence-v113.test.mjs']
g=[]
for path in guards:
 oid=git('rev-parse',source+':'+path);assert oid==git('rev-parse',previous+':'+path);item={'path':path,'gitBlob':oid,'unchanged':True,'localBytesAvailable':(r/path).is_file()}
 if (r/path).is_file(): b=(r/path).read_bytes();assert blob(b)==oid;item.update(bytes=len(b),sha256=sha(b))
 g.append(item)
sprites=[]
for name in ['interplanetary-scavenger','spore-tick','colonial-patrol','weyland-security-synth','wandering-xeno-drone','bad-blood-scout']:
 path='public/game/sprites/v8/ecology/common/'+name+'-sheet.png';b=(r/path).read_bytes();oid=git('rev-parse',source+':'+path);assert blob(b)==oid==git('rev-parse',previous+':'+path);sprites.append({'path':path,'bytes':len(b),'sha256':sha(b),'gitBlob':oid,'inCanonicalInventory':path in n})
assert [x['inCanonicalInventory'] for x in sprites]==[True,False,False,False,True,False]
assert receipt['sourceCommit']==source and receipt['workflowRunId']=='48798757627' and receipt['workflowRunAttempt']=='1'
assert receipt['sha256']==sha(cb) and receipt['gitBlob']==blob(cb) and receipt['runtimeFiles']==len(n) and receipt['runtimeBytes']==c['bytes']
assert receipt['exitCode']==0 and receipt['status']=='CANDIDATE_GENERATED_NOT_ADMITTED' and receipt['committedInventoryUnchanged'] and receipt['admission']=='pending-independent-review'
assert receipt['officialGenerator']=='scripts/snapshot-runtime-v113.mjs' and receipt['command'][-3:]==['scripts/snapshot-runtime-v113.mjs','--write','outputs/qa-asset-raccords-20261120/runtime-inputs.candidate.json']
assert json.loads(repro)['status']=='PASS' and sha(cb) in repro
log=gzip.decompress((p/'official-job.log.gz').read_bytes()).decode();assert '[command]/usr/bin/git log -1 --format=%H' in log and 'd1224cc4a2b20de44df9972c663fe23a199b0552' in log and 'Runtime changed since V113 freeze' in log and sha(cb) in log
assert not git('status','--porcelain=v1')
review={'schemaVersion':1,'status':'PASS_ROOT_OFFICIAL_CANDIDATE_REVIEW','reviewedAtUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reviewer':'root','sourceCommit':source,'sourceTree':git('rev-parse',source+'^{tree}'),'sourceAppTree':git('rev-parse',source+':app'),'sourceDirectParent':git('rev-parse',source+'^'),'previousAdmissionCommit':admitted,'comparisonGenerationSource':previous,'officialRunId':48798757627,'officialRunAttempt':1,'officialJobId':150030798613,'officialArtifactId':16530656146,'apiMetadataAndJobStepsIndependentlyRead':True,'officialJobConclusion':'failure','archive':{'bytes':len(zipbytes),'sha256':sha(zipbytes),'gitBlob':blob(zipbytes)},'archiveCrcChecked':True,'archiveMembers':len(names),'candidate':{'bytes':len(cb),'sha256':sha(cb),'gitBlob':blob(cb)},'candidateIsExactZipMember':True,'candidateReserialized':False,'rawReceiptInArtifact':True,'runtimeFiles':len(n),'runtimeBytes':c['bytes'],'added':added,'modified':modified,'removed':removed,'unchangedInventoryRowsAndSourceGitObjects':len(same),'unchangedPublicEntries':len(public),'applicationFiles':len(app),'allApplicationFilesIncluded':True,'scopeAndBaselineIdentical':True,'changedSourceBytes':changedBytes,'protectedFiles':g,'separateCommonSpriteProof':sprites,'producerWritePassed':True,'candidateReproductionPassed':True,'followingCheckRejectedOnlyPreviousInventory':True,'runtimeGeneratorExecutedByReview':False,'runtimeGameplayExecutedByReview':False,'workingTreeClean':True,'decision':'Candidate bytes approved; source TypeScript/Next and planetary browser qualification, preservation of earlier proofs and final documentary review remain required before admission.'}
out=p/'root-candidate-review.json';out.write_text(json.dumps(review,indent=2,ensure_ascii=False)+'\n');print(json.dumps({'status':review['status'],'reviewPath':str(out),'sha256':sha(out.read_bytes()),'candidateSha256':sha(cb),'runtimeFiles':len(n),'runtimeBytes':c['bytes'],'added':len(added),'modified':len(modified),'removed':len(removed),'unchanged':len(same),'guards':len(g),'sprites':len(sprites)}))
