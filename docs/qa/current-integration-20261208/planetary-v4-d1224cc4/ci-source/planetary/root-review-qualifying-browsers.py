import pathlib,json,hashlib,zipfile,xml.etree.ElementTree as ET,subprocess,os
base=pathlib.Path('/tmp/planetary-v4-ci-d1224cc4-20261211')
out=pathlib.Path('/tmp/planetary-v4-admission-d1224cc4-20261211')
repo=pathlib.Path('/workspace/scratch/4d274cd880e5/yautja-planets')
source='d1224cc4a2b20de44df9972c663fe23a199b0552'
env={**os.environ,'GIT_NO_LAZY_FETCH':'1'}
def git(*args): return subprocess.check_output(['git',*args],cwd=repo,env=env)
def digest(b): return hashlib.sha256(b).hexdigest()
api=json.loads((out/'root-planetary-api-evidence.json').read_text())
assert all(s['conclusion']=='success' for s in api['steps'])
assert api['jobs'][0]['conclusion']=='success'
artifacts={a['id']:a for a in api['artifacts']}
expected=[('artifact-regressions.zip',16531821753,'37a22b5f15fe79acc42fbb465f86c77756a4d7d1c3061774a8d32bde8f41a7a5'),('artifact-reload.zip',16533890664,'363b423b606f3cfc11bc9004f834ebdac722168c787066cd1f3f539be6e56571'),('artifact-fauna-v4.zip',16532862004,'b28018f38e39246c90f069a447e85e7c96ed65d2532a9af8576698df8fab01a1')]
archives=[]
for name,aid,sha in expected:
    p=base/name; b=p.read_bytes(); a=artifacts[aid]
    assert digest(b)==sha and len(b)==a['size_in_bytes']
    assert a['workflow_run']['head_sha']==source
    with zipfile.ZipFile(p) as z:
        assert z.testzip() is None
        names=z.namelist(); assert len(names)==len(set(names)); members=len(names)
    archives.append({'name':name,'artifactId':aid,'bytes':len(b),'sha256':sha,'members':members,'crc':'PASS','apiHeadSha':source})
assert (base/'regressions/source-commit.txt').read_text().strip()==source
junit=[]
for p in sorted((base/'regressions').rglob('*.xml')):
    e=ET.fromstring(p.read_bytes()); cases=e.findall('.//testcase')
    counts={'tests':len(cases),'failures':sum(t.find('failure') is not None for t in cases),'errors':sum(t.find('error') is not None for t in cases),'skipped':sum(t.find('skipped') is not None for t in cases)}
    junit.append({'path':str(p.relative_to(base)),**counts,'sha256':digest(p.read_bytes())})
totals={k:sum(r[k] for r in junit) for k in ['tests','failures','errors','skipped']}
assert len(junit)==28 and totals=={'tests':513,'failures':0,'errors':0,'skipped':0},totals
report_paths={'faunaV3':base/'regressions/fauna-ui-v3/report.json','cargoV1':base/'regressions/camp-cargo-v1/report.json','reloadV1':base/'reload/browser/report.json','faunaV4':base/'fauna-v4/browser/summary.json'}
reports={k:json.loads(p.read_bytes()) for k,p in report_paths.items()}; refs={}
for name,d in reports.items():
    assert d['status']=='passed'
    refs[name]={'sha256':digest(report_paths[name].read_bytes()),'checks':len(d['checks']),'screenshots':len(d['screenshots']),'errors':d.get('errors'),'consoleErrors':d.get('consoleErrors'),'missingAssets':d.get('missingAssets'),'crashes':d.get('crashes'),'absentErrorFields':[k for k in ['errors','consoleErrors','missingAssets','crashes'] if k not in d]}
assert [refs[k]['checks'] for k in ['faunaV3','cargoV1','reloadV1','faunaV4']]==[56,106,111,110]
assert len(refs['cargoV1']['consoleErrors'])==1
v4=reports['faunaV4']
assert v4['sourceCommit']==source and v4['sourceSetsAgree'] is True and not v4['changedSourcesDuringRun']
for field in ['errors','consoleErrors','unattributedConsoleErrors','missingAssets','crashes']: assert v4[field]==[]
assert len(v4['sourceHashes'])==889 and len(v4['screenshots'])==19
cases=[]
for case,count,pngs in [('nivalis-patrol',29,6),('ferrum-synth',28,5),('acheron-scout',26,4),('ferrum-drone',26,4)]:
    p=base/'fauna-v4/browser'/case/'summary.json'; d=json.loads(p.read_bytes())
    assert d['status']=='passed' and d['sourceCommit']==source and len(d['checks'])==count and len(d['screenshots'])==pngs and d['sourceHashes']==v4['sourceHashes'] and d['changedSourcesDuringRun']==[]
    for field in ['errors','consoleErrors','unattributedConsoleErrors','missingAssets','crashes']: assert d[field]==[]
    cases.append({'case':case,'checks':count,'screenshots':pngs,'sha256':digest(p.read_bytes())})
assert git('rev-parse','HEAD').decode().strip()==source
records={}
for line in git('ls-tree','-rz','--full-tree',source).split(b'\0'):
    if not line: continue
    meta,path=line.split(b'\t',1); mode,kind,oid=meta.decode().split(); records[path.decode()]={'mode':mode,'type':kind,'blob':oid}
checked=[]
for path,sha in sorted(v4['sourceHashes'].items()):
    b=(repo/path).read_bytes(); assert digest(b)==sha,path
    blob=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest(); assert records[path]['blob']==blob,path
    checked.append({'path':path,'sha256':sha,'gitBlob':blob,'bytes':len(b)})
assert git('status','--porcelain=v1').strip()==b''
result={'status':'PASS_ROOT_QUALIFYING_PLANETARY_REVIEW','sourceCommit':source,'appTree':git('rev-parse',source+':app').decode().strip(),'runId':48798758118,'jobId':150030802477,'apiEvidenceSha256':digest((out/'root-planetary-api-evidence.json').read_bytes()),'archives':archives,'junit':{'suites':28,**totals,'files':junit},'reports':refs,'v4Cases':cases,'compiledSourceFilesComparedToSourceGit':checked,'sourceWorktreeClean':True,'visualChecksByRoot':{'nivalis-patrol-02-observation-1.png':'Player, original animal and observed colonial contact visible; observation recorded banner visible; no pause panel','ferrum-synth-03-blessure-0.png':'Pause panel covers the scene; this screenshot is not visual evidence of a hurt animation','nivalis-patrol-05-carnet-mobile.png':'Two distinct observed wounded patrol records and camp dossier visible at narrow width'},'limits':['V4 screenshots are still images, no animation-fluidity or 1:1 art certification','Dedicated native HuntCanvas fixture, not a complete live production campaign visit','V4 browser return is withdrawal; real extraction separately covered by native unit tests','240 route compositions validated in domain tests, not 240 V4 browser traversals','Historical cargo browser retains one unattributed console 404; V4 and reload have zero console errors','No merge or production deployment performed']}
p=out/'root-qualifying-planetary-review.json'; p.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':result['status'],'path':str(p),'bytes':p.stat().st_size,'sha256':digest(p.read_bytes()),'junit':totals,'cases':cases,'sourcesChecked':len(checked),'cargoConsole':refs['cargoV1']['consoleErrors']},ensure_ascii=False))
