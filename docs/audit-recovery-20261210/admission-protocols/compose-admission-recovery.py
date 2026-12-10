"""Explicit recovery composer: admission metadata only, no checkout/index/ref mutation."""
import argparse,hashlib,json,os,subprocess
from pathlib import Path,PurePosixPath
p=argparse.ArgumentParser();p.add_argument('--repo',required=True);p.add_argument('--file-map',required=True);p.add_argument('--out',required=True);a=p.parse_args()
repo=Path(a.repo).resolve();env=dict(os.environ,GIT_NO_LAZY_FETCH='1')
m=json.loads(Path(a.file_map).read_text());source=m['sourceCommit'];prefix='docs/qa/current-integration-20261208/';dest=Path(m['outputDirectory']).resolve()
assert m['prefix']==prefix and len(source)==40
def g(*args,data=None):return subprocess.check_output(['git','--no-lazy-fetch',*args],cwd=repo,env=env,input=data)
def sha(b):return hashlib.sha256(b).hexdigest()
def full(ref):
 out={}
 for row in g('ls-tree','-r','-z',ref).split(b'\0'):
  if row:
   meta,path=row.split(b'\t',1);out[path.decode()]=tuple(meta.decode().split())
 return out
def direct(ref):
 out={}
 if ref:
  for row in g('ls-tree','-z',ref).split(b'\0'):
   if row:
    meta,path=row.split(b'\t',1);out[path.decode()]=tuple(meta.decode().split())
 return out
before=full(source);old=json.loads(g('show',source+':'+prefix+'admission.json'));archive=prefix+'history/'+old['sourceCommit'][:8]+'/'
assert not any(path.startswith(archive) for path in before),'Would overwrite existing historical archive'
files=sorted(prefix+str(q.relative_to(dest)) for q in dest.rglob('*') if q.is_file())
assert files==sorted(m['paths']) and len(files)==len(set(files))
assert all(path.startswith(prefix) and '..' not in PurePosixPath(path).parts for path in files)
ad=json.loads((dest/'admission.json').read_text())
assert ad['sourceCommit']==source and ad['sourceTree']==g('rev-parse',source+'^{tree}').decode().strip()==m['sourceTree']
assert ad['status']=='ADMITTED_FOR_CURRENT_INTEGRATION' and ad['fullPrQualification']=='PENDING_ON_ADMISSION_COMMIT'
assert ad['humanArtReview']=='NOT_GRANTED_BY_THIS_ADMISSION' and ad['runtimeGameplayExecutedByThisAdmission'] is False
assert ad['retainedSourcePrHeads']==len(ad['sourceHeads'])==37
for e in ad['sourceHeads']:
 assert subprocess.run(['git','--no-lazy-fetch','merge-base','--is-ancestor',e['head'],source],cwd=repo,env=env).returncode==0,e
for e in ad['evidenceFiles']:
 b=(dest/e['path']).read_bytes();assert len(b)==e['bytes'] and sha(b)==e['sha256'],e['path']
raw_receipt=json.loads((dest/'runtime-generator-receipt.json').read_text())
assert raw_receipt['status']=='CANDIDATE_GENERATED_NOT_ADMITTED' and raw_receipt['admission']=='pending-independent-review' and raw_receipt['sourceCommit']==source
current_top={prefix+name:value for name,value in direct(source+':'+prefix.rstrip('/')).items() if value[1]=='blob'}
records=m['historicalArchiveRecords'];assert len(records)==len(current_top)
assert {e['path'] for e in records}==set(current_top)
archive_modes={}
for e in records:
 target=prefix+e['archive'];assert target==archive+PurePosixPath(e['path']).name and target in files
 mode,kind,oid=before[e['path']];assert kind=='blob' and oid==e['gitBlob']
 raw=g('cat-file','blob',oid);assert len(raw)==e['bytes'] and sha(raw)==e['sha256'] and (dest/e['archive']).read_bytes()==raw
 archive_modes[target]=mode
updates={};entries=[];known={v[2] for v in before.values()}
for path in files:
 local=dest/str(PurePosixPath(path).relative_to(PurePosixPath(prefix)));assert local.is_file() and not local.is_symlink() and local.resolve().is_relative_to(dest)
 data=local.read_bytes();oid=g('hash-object','-w','--stdin',data=data).decode().strip()
 assert oid==hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
 mode=archive_modes.get(path,before.get(path,('100644',))[0]);assert mode in ('100644','100755')
 node=updates
 for component in PurePosixPath(path).parts[:-1]:node=node.setdefault(component,{})
 node[PurePosixPath(path).name]=(mode,'blob',oid)
 entries.append({'path':path,'mode':mode,'type':'blob','sha':oid,'alreadyRemote':oid in known,'local':str(local),'bytes':len(data),'sha256':sha(data)})
trees=[]
def overlay(base,patch,path=''):
 before_direct=direct(base);cur=dict(before_direct)
 for name,value in patch.items():
  if isinstance(value,dict):
   if name in cur:assert cur[name][:2]==('040000','tree')
   cur[name]=('040000','tree',overlay(cur.get(name,(None,None,None))[2],value,path+name+'/'))
  else:
   assert name not in cur or cur[name][1]=='blob';cur[name]=value
 data=b''.join((' '.join(v)+'\t'+k).encode()+b'\0' for k,v in cur.items())
 oid=g('mktree','--missing','-z',data=data).decode().strip()
 changes=[{'path':name,'mode':value[0],'type':value[1],'sha':value[2]} for name,value in cur.items() if before_direct.get(name)!=value]
 trees.append({'path':path.rstrip('/') or '<root>','expected':oid,'base':base,'entries':changes})
 return oid
tree=overlay(m['sourceTree'],updates);after=full(tree)
changed=[s.decode() for s in g('diff-tree','--no-commit-id','--name-only','-r','-z',source,tree).split(b'\0') if s]
assert sorted(changed)==files
outside={path:v for path,v in before.items() if not path.startswith(prefix)}
assert outside=={path:v for path,v in after.items() if not path.startswith(prefix)}
historical={path:v for path,v in before.items() if path.startswith(prefix+'history/') or path.startswith(prefix+'post-admission-v274/') or path.startswith('docs/qa/current-integration-20261103/')}
assert all(after.get(path)==v for path,v in historical.items())
for e in records:assert after[prefix+e['archive']]==before[e['path']]
out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
plan={'source':source,'parent':source,'baseTree':m['sourceTree'],'tree':tree,'entries':entries,'uploads':[e for e in entries if not e['alreadyRemote']]}
(out/'publication-plan.json').write_text(json.dumps(plan,indent=2)+'\n')
(out/'direct-trees.json').write_text(json.dumps(trees,indent=2)+'\n')
receipt={'status':'ADMISSION_TREE_COMPOSED_PENDING_INDEPENDENT_REVIEW_AND_PUBLICATION','parent':source,'sourceTree':m['sourceTree'],'tree':tree,'changedPaths':files,'archivedTopFiles':len(records),'historicalFilesPreserved':len(historical),'outsideFilesPreserved':len(outside),'sourceHeads':len(ad['sourceHeads']),'uploadedBlobCount':len(plan['uploads']),'uploadedBytes':sum(e['bytes'] for e in plan['uploads']),'indexUsed':False,'checkoutUsed':False,'refChanged':False,'recoveryImplementation':'Explicitly reconstructed metadata-only composer, not labelled as the unavailable earlier script.'}
(out/'composed.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps({k:v for k,v in receipt.items() if k!='changedPaths'}))
