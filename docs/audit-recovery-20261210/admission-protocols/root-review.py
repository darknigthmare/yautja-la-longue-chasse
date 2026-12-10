import argparse, json, hashlib, subprocess, zipfile, re, os, stat
from pathlib import Path, PurePosixPath
p=argparse.ArgumentParser();p.add_argument('--source',required=True);p.add_argument('--zip',required=True);p.add_argument('--digest',required=True);p.add_argument('--run',required=True);p.add_argument('--out',required=True);p.add_argument('--previous-admission',required=True);p.add_argument('--updated-heads',required=True);p.add_argument('--repo',required=True);p.add_argument('--metadata',required=True);p.add_argument('--jobs',required=True);a=p.parse_args()
os.environ['GIT_NO_LAZY_FETCH']='1'
r=Path(a.repo).resolve(); out=Path(a.out);out.mkdir(parents=True,exist_ok=True)
old=a.previous_admission
old_admission=json.loads(subprocess.check_output(['git','show',old+':docs/qa/current-integration-20261208/admission.json'],cwd=r))
base=old_admission['sourceCommit']
assert subprocess.run(['git','merge-base','--is-ancestor',old,a.source],cwd=r).returncode==0
def g(*args):return subprocess.check_output(['git','--no-lazy-fetch',*args],cwd=r)
def sha(raw):return hashlib.sha256(raw).hexdigest()
def blob(raw):return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def tree(c):
 result={}
 for row in g('ls-tree','-r','-z',c).split(b'\0'):
  if not row:continue
  m,path=row.split(b'\t',1);mode,kind,id=m.decode().split();result[path.decode()]=(mode,kind,id)
 return result
zraw=Path(a.zip).read_bytes();assert sha(zraw)==a.digest
meta=json.loads(Path(a.metadata).read_text());artifact=meta['artifact'];run=meta['run']
assert run['id']==int(a.run) and run['head_sha']==a.source and run['status']=='completed' and run['conclusion']=='success'
assert artifact['workflow_run']['id']==run['id'] and artifact['workflow_run']['head_sha']==a.source and artifact['expired'] is False
assert artifact['name']=='asset-raccords-runtime-'+a.source and artifact['digest']=='sha256:'+a.digest and artifact['size_in_bytes']==len(zraw)
jobs=json.loads(Path(a.jobs).read_text());jobs=jobs['jobs'] if isinstance(jobs,dict) else jobs
selected=[j for j in jobs if j['name']=='Official current runtime candidate and required inventory check']
assert len(selected)==1 and selected[0]['status']=='completed' and selected[0]['conclusion']=='success' and selected[0]['run_id']==run['id']
with zipfile.ZipFile(a.zip) as z:
 assert z.testzip() is None
 assert len(z.namelist())==len(set(z.namelist()))
 assert all(not stat.S_ISLNK(x.external_attr >> 16) and not x.flag_bits & 1 for x in z.infolist())
 for n in z.namelist():
  q=PurePosixPath(n);assert not q.is_absolute() and '..' not in q.parts
 def one(suffix):
  matches=[n for n in z.namelist() if n.endswith('/'+suffix)];assert len(matches)==1;return z.read(matches[0])
 raw=one('runtime-inputs.candidate.json');receipt_raw=one('runtime-generator-receipt.json')
 rec=json.loads(receipt_raw);cand=json.loads(raw);source_log=one('current-source-check.log').decode();regressions=one('consolidation-regressions.log').decode()
assert rec['sourceCommit']==a.source and rec['workflowRunId']==a.run and rec['workflowRunAttempt']=='1'
assert rec['status']=='CANDIDATE_GENERATED_NOT_ADMITTED' and rec['admission']=='pending-independent-review'
assert rec['exitCode']==0 and rec['officialGenerator']=='scripts/snapshot-runtime-v113.mjs'
assert rec['committedInventoryUnchanged'] and not rec['admittedInventorySelfReference']
assert rec['bytes']==len(raw) and rec['sha256']==sha(raw) and rec['gitBlob']==blob(raw)
rows={e['path']:e for e in cand['entries']};assert len(rows)==len(cand['entries'])==cand['files']==rec['runtimeFiles']
assert sum(e['bytes'] for e in rows.values())==cand['bytes']==rec['runtimeBytes']
for path,e in rows.items():
 assert set(e)=={'path','bytes','sha256'} and type(e['bytes'])==int and e['bytes']>=0
 assert re.fullmatch('[a-f0-9]{64}',e['sha256']) and not PurePosixPath(path).is_absolute() and '..' not in PurePosixPath(path).parts
 assert not path.startswith('docs/qa/current-integration-20261208/')
current=tree(a.source);baseline=tree(base);oldtree=tree(old)
oldraw=g('show',old+':docs/qa/current-integration-20261208/runtime-inputs.json');oldrows={e['path']:e for e in json.loads(oldraw)['entries']}
assert rec['protectedInventories'][1]['sha256']==sha(oldraw)
assert not(set(oldrows)-set(rows))
assert cand['scope']==json.loads(oldraw)['scope'] and cand['baseline']==json.loads(oldraw)['baseline']
unchanged=[];delta=[]
for path,e in rows.items():
 assert path in current and current[path][0] in ('100644','100755') and current[path][1]=='blob',path
 if oldrows.get(path)==e:
  assert current[path]==baseline[path],path
  unchanged.append(path)
 else:delta.append(path)
process=subprocess.Popen(['git','cat-file','--batch'],cwd=r,stdin=subprocess.PIPE,stdout=subprocess.PIPE)
checks=[]
for path in sorted(delta):
 oid=current[path][2];process.stdin.write((oid+'\n').encode());process.stdin.flush();head=process.stdout.readline().decode().strip().split();assert head[0]==oid and head[1]=='blob'
 size=int(head[2]); data=process.stdout.read(size);assert process.stdout.read(1)==b'\n'
 assert len(data)==rows[path]['bytes'] and sha(data)==rows[path]['sha256'] and blob(data)==oid,path
 checks.append({'path':path,'bytes':size,'sha256':sha(data),'gitBlob':oid,'status':'MATCH'})
process.stdin.close();assert process.wait()==0
app={path for path in current if path.startswith('app/')};assert app<=set(rows)
declared=json.loads(g('show',a.source+':scripts/runtime-v113-inputs.json'))['sourceInputs'];assert set(declared)<=set(rows)
history=[path for path in oldtree if path.startswith('docs/qa/current-integration-20261103/') or path.startswith('docs/qa/current-integration-20261208/')]
assert all(current.get(path)==oldtree[path] for path in history)
sourceheads=old_admission['sourceHeads']
updates=json.loads(Path(a.updated_heads).read_text())
for e in sourceheads:
 if str(e['number']) in updates:e['head']=updates[str(e['number'])]
existing_numbers={str(e['number']) for e in sourceheads}
for number,head in updates.items():
 if number not in existing_numbers: sourceheads.append({'number':int(number),'head':head,'retainedInAncestry':True})
sourceheads.sort(key=lambda e:e['number'])
for e in sourceheads:
 q=subprocess.run(['git','merge-base','--is-ancestor',e['head'],a.source],cwd=r);assert q.returncode==0,e
 e['retainedInAncestry']=True;e.pop('generationSourceHead',None);e.pop('ancestryOnlyAdditionAfterGeneration',None)
nativechanged=[path for path in delta if path.startswith('public/') and path in oldrows];nativeadded=[path for path in delta if path.startswith('public/') and path not in oldrows]
report={'schemaVersion':1,'status':'ROOT_INDEPENDENT_BYTE_REVIEW_PASS','sourceCommit':a.source,'sourceTree':g('rev-parse',a.source+'^{tree}').decode().strip(),'workflowRunId':a.run,'zip':{'bytes':len(zraw),'sha256':sha(zraw),'crc':'PASS'},'candidate':{'bytes':len(raw),'sha256':sha(raw),'gitBlob':blob(raw),'files':cand['files'],'entryBytes':cand['bytes']},'baselineSourceCommit':base,'unchangedRowsAndGitObjects':len(unchanged),'added':len(set(rows)-set(oldrows)),'changed':len([p for p in delta if p in oldrows]),'removed':0,'directlyHashed':len(checks),'hashedBytes':sum(e['bytes'] for e in checks),'historicalFilesUnchanged':len(history),'nativeChanged':nativechanged,'nativeAdded':nativeadded,'allAppFilesCovered':len(app),'declaredInputsCovered':len(declared),'sourceHeads':sourceheads,'receiptPreservedRaw':True,'scope':'Official declared-input artifact and source ancestry only. Full application CI, native journeys, deployment and human art approval remain separate.','sourceCheckLog':source_log,'consolidationSummary':regressions[-1200:]}
(out/'root-review.json').write_text(json.dumps(report,indent=2)+'\n');(out/'root-delta-git-byte-checks.json').write_text(json.dumps(checks,indent=2)+'\n');(out/'runtime-inputs.candidate.json').write_bytes(raw);(out/'runtime-generator-receipt.json').write_bytes(receipt_raw)
print(json.dumps({k:v for k,v in report.items() if k not in ('sourceHeads','nativeAdded','sourceCheckLog','consolidationSummary')}))
