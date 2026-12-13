from pathlib import Path
import hashlib,json,os,subprocess,xml.etree.ElementTree as ET
here=Path('/tmp/planetary-v4-admission-d1224cc4-20261211');ci=Path('/tmp/planetary-v4-ci-d1224cc4-20261211');repo=Path('/workspace/scratch/4d274cd880e5/yautja-planets');src='d1224cc4a2b20de44df9972c663fe23a199b0552';env={**os.environ,'GIT_NO_LAZY_FETCH':'1','GIT_OPTIONAL_LOCKS':'0'}
assert (ci/'regressions/source-commit.txt').read_text().strip()==src
files=sorted((ci/'regressions').glob('*.junit.xml'));assert len(files)==28
suite_rows=[]
for f in files:
 root=ET.fromstring(f.read_bytes());cases=list(root.iter('testcase'));row={'file':f.name,'tests':len(cases),'failures':len(list(root.iter('failure'))),'errors':len(list(root.iter('error'))),'skipped':len(list(root.iter('skipped'))),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()};assert not any(row[k] for k in ['failures','errors','skipped']);suite_rows.append(row)
assert sum(r['tests'] for r in suite_rows)==513
reports={'fauna':json.loads((ci/'regressions/fauna-ui-v3/report.json').read_bytes()),'cargo':json.loads((ci/'regressions/camp-cargo-v1/report.json').read_bytes()),'reload':json.loads((ci/'reload/browser/report.json').read_bytes()),'regionalV4':json.loads((ci/'fauna-v4/browser/summary.json').read_bytes())}
merged={};occurrences={};counts={}
for label,report in reports.items():
 assert report['status']=='passed';counts[label]=len(report['sourceHashes'])
 for path,h in report['sourceHashes'].items():
  assert not path.startswith('/') and '..' not in path.split('/')
  assert isinstance(h,str) and len(h)==64
  if path in merged:assert merged[path]==h,(label,path)
  merged[path]=h;occurrences.setdefault(path,[]).append(label)
flat={}
for raw in subprocess.check_output(['git','ls-tree','-r','-z',src],cwd=repo,env=env).split(b'\0'):
 if raw:
  m,p=raw.split(b'\t',1);mode,kind,oid=m.decode().split();flat[p.decode()]={'mode':mode,'type':kind,'sha':oid}
checked=[]
for p,h in sorted(merged.items()):
 f=repo/p;raw=f.read_bytes();assert hashlib.sha256(raw).hexdigest()==h,p;oid=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest();assert flat[p]['type']=='blob' and flat[p]['sha']==oid,p
 checked.append({'path':p,'bytes':len(raw),'sha256':h,'gitBlob':oid,'reports':occurrences[p]})
result={'status':'PASS_SOURCE_CI_BYTE_BINDING','sourceCommit':src,'junitSuites':suite_rows,'totals':{'suites':28,'tests':513,'failures':0,'errors':0,'skipped':0},'sourceFilesByReport':counts,'distinctSourceFiles':len(merged),'bytes':sum(r['bytes'] for r in checked),'allReportedHashesMatchExactSourceGitBlobs':True,'files':checked,'runtimeGeneratorExecuted':False,'gitObjectsWritten':False,'localTestsExecuted':False}
file=here/'ci-source/planetary-source-fingerprint-review.json';file.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({'report':str(file),'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'files':len(merged),'reportCounts':counts,'unitTests':513,'suites':28}))
