import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));

test("the rejected native kit and layout stay archived when a distinct reviewed source is admitted", () => {
  const rejected = "series03-white-mask-red-streaks";
  const production = resolve(root, "production/user-variants-series03");
  const archive = resolve(production, "review/pending", rejected, "layout-rejected.json");
  const hash = path => createHash("sha256").update(readFileSync(path)).digest("hex");
  const readJson = path => JSON.parse(readFileSync(path, "utf8"));
  const archivedLayout = readJson(archive);
  assert.equal(archivedLayout.id, rejected);
  const review = JSON.parse(readFileSync(resolve(production, "review", rejected + ".json"), "utf8"));
  assert.equal(review.admitted, false);
  assert.equal(resolve(root, review.rejectedLayout.path), archive);
  assert.equal(hash(archive), review.rejectedLayout.sha256, "Keep the rejected layout's original bytes");
  const archivedCompiled = readJson(resolve(production, "review/pending", rejected, "compiled-rejected.json"));
  const rejectedKit = resolve(production, "generated", rejected + "-kit-v2-rejected.png");
  assert.equal(hash(rejectedKit), archivedCompiled.verification.sourceKitSha256,
    "The rejected semi-opaque master remains the source of the historical rejected export");
  const activeLayoutPath = resolve(production, "layouts", rejected + ".json");
  const activeLayout = readJson(activeLayoutPath);
  const activeCompiled = readJson(resolve(production, "compiled", rejected + ".json"));
  const activeKit = resolve(production, "generated", rejected + "-kit.png");
  const versionedKit = resolve(production, "generated", rejected + "-kit-v3-background-extracted.png");
  assert.notEqual(activeLayoutPath, archive);
  assert.notDeepEqual(activeLayout, archivedLayout, "The rejected layout is not restored as the active layout");
  assert.equal(activeCompiled.verification.layoutSha256, hash(activeLayoutPath));
  assert.notEqual(activeCompiled.verification.layoutSha256, hash(archive));
  assert.equal(hash(activeKit), hash(versionedKit));
  assert.notEqual(hash(activeKit), hash(rejectedKit), "Admission requires the distinct source revision");
  assert.equal(activeCompiled.verification.sourceKitSha256, hash(versionedKit));
});

const setup = String.raw`
import copy, hashlib, importlib.util, json, pathlib, tempfile
from PIL import Image, ImageDraw
repo=pathlib.Path.cwd()
spec=importlib.util.spec_from_file_location('series03_pipeline',repo/'scripts/build-user-variants-series03.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
def put(path,value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value))
    return path
def rejects(action,fragment):
    try: action()
    except (ValueError,OSError) as error:
        assert fragment in str(error),str(error)
    else: raise AssertionError('Expected failure: '+fragment)
def fixtures(directory):
    m.ROOT=pathlib.Path(directory);m.PROD=m.ROOT/'production/user-variants-series03'
    m.PUBLIC=m.ROOT/'public/assets/user-variants'
    m.CATALOGUE=m.ROOT/'app/game/data/userHunterVariants.json'
    m.ARSENAL=m.ROOT/'app/game/data/producedArsenal.json'
    previous={'schemaVersion':1,'variants':[{'id':'series02-existing','name':'unchanged'}],
        'parts':[{'id':'series02-existing-head','variantId':'series02-existing','slot':'head'}],
        'accessoryCollections':[{'id':'series02-radiant-equipment','name':'unchanged equipment'}]}
    arsenal={'schemaVersion':1,'entries':[{'id':'existing-sword','binding':{'kind':'weapon','id':'sword'}}],
        'assets':[{'id':'existing-sword-art','src':'untouched'}]}
    put(m.CATALOGUE,previous);put(m.ARSENAL,arsenal)
    put(m.PROD/'baseline-retention.json',{'sections':{
        name:m.shared.signatures(rows) for name,rows in m.foreign_sections(previous,arsenal).items()}})
    references=[]
    for index in (1,2):
        ident='series03-fixture-'+str(index);ref_id=ident+'-ref'
        source=m.PROD/'source'/('reference-'+str(index)+'.webp');source.parent.mkdir(parents=True,exist_ok=True)
        Image.new('RGB',(16,16),(70+index,100,120)).save(source)
        subject={'id':ident,'label':'Synthetic character '+str(index),'visible_details':['test silhouette'],
            'hidden_or_cropped':['test back view']}
        reference={'reference_id':ref_id,'filename':source.name,'sha256':m.digest(source),
            'quality':'Synthetic pipeline fixture; no production artwork','subjects':[subject]}
        references.append(reference)
        kit=Image.new('RGBA',(400,280));draw=ImageDraw.Draw(kit)
        # Neutral fields exercise all fifteen segmentation regions, independently
        # from the gear and weapon; they are temporary test data, never game art.
        draw.rectangle((2,2,125,253),fill=(85,100,120,255))
        draw.rectangle((130,2,253,253),fill=(85,100,120,255))
        draw.rectangle((262,22,317,67),fill=(170,130,60,255))
        draw.rectangle((322,82,395,97),fill=(210,220,230,255))
        target=m.PROD/'generated'/(ident+'-kit.png');target.parent.mkdir(parents=True,exist_ok=True);kit.save(target)
        layout={'id':ident,'full':[0,0,128,256],'body':[128,0,128,256],
            'gear':[{'slot':'chest','name':'Removable chest','crop':[260,20,60,50]}],
            'weapons':[{'type':'sword','name':'Separate sword','crop':[320,80,78,20]}],
            'notes':['Synthetic fixture; hidden regions remain reconstructed.']}
        put(m.PROD/'layouts'/(ident+'.json'),layout)
    put(m.PROD/'reference-inventory.json',{'schema_version':1,'reference_count':2,'references':references})
    return previous,arsenal
def build(ident='series03-fixture-1'):
    _,subjects=m.inventory_subjects();subject,reference=subjects[ident]
    return m.build_one(subject,reference,m.load(m.PROD/'layouts'/(ident+'.json')))
def catalogue_bytes(): return m.CATALOGUE.read_bytes(),m.ARSENAL.read_bytes()
`;

function python(code) {
  const result = spawnSync(process.env.PYTHON || "python3", ["-c", setup + code], {
    cwd: root, encoding: "utf8", timeout: 60000, maxBuffer: 4 * 1024 * 1024,
  });
  assert.equal(result.status, 0, `${result.error ?? ""}\n${result.stdout}\n${result.stderr}`);
}

test("explicit CLI selection without a reviewed layout fails without writing any fixture file", () => {
  python(String.raw`
import sys
with tempfile.TemporaryDirectory() as directory:
    fixtures(directory)
    ident='series03-fixture-1'
    (m.PROD/'layouts'/(ident+'.json')).unlink()
    before={path.relative_to(m.ROOT).as_posix():path.read_bytes() for path in m.ROOT.rglob('*') if path.is_file()}
    argv=sys.argv
    try:
        sys.argv=['build-user-variants-series03.py','--only',ident,'--no-aggregate']
        rejects(m.main,'No reviewed layout for selected subject: '+ident)
    finally:
        sys.argv=argv
    after={path.relative_to(m.ROOT).as_posix():path.read_bytes() for path in m.ROOT.rglob('*') if path.is_file()}
    assert after==before
    assert not (m.PROD/'compiled').exists()
    assert not m.PUBLIC.exists()
`);
});

test("the new clothed source exports fifteen body segments and fourteen distinct native equipment pieces", () => {
  python(String.raw`
import numpy as np
ident='series03-white-mask-red-streaks'
production=repo/'production/user-variants-series03'
layout=m.load(production/'layouts'/(ident+'.json'))
compiled=m.load(production/'compiled'/(ident+'.json'))
native=Image.open(production/'generated'/(ident+'-kit-v3-background-extracted.png')).convert('RGBA')
previous=Image.open(production/'generated'/(ident+'-kit-v2-rejected.png')).convert('RGBA')
assert np.any(np.asarray(native)[:,:,3]==0), 'The native source has a real transparent background'
assert not np.any(np.asarray(previous)[:,:,3]==0), 'Keep the earlier semi-opaque source as historical evidence'
source=m.legacy.clean(native,layout.get('alphaCutoff',16))
expected,_=m.legacy.crop(source,layout['body'],polygon=layout.get('bodyPolygon'))
body=Image.open(repo/'public/assets/user-variants'/ident/'body-source.png').convert('RGBA')
assert np.array_equal(np.asarray(expected),np.asarray(body)), 'The body is extracted from the reviewed clothed source'
pixels=np.asarray(body)
assert np.any(pixels[:,:,3]==0) and np.any(pixels[:,:,3]==255)
assert not np.any(pixels[pixels[:,:,3]==0,:3]), 'Transparent output pixels retain no background RGB'
m.validate_character(compiled,ident)
anatomy=[part for part in compiled['parts'] if not part['removable']]
gear=[part for part in compiled['parts'] if part['removable']]
assert len(anatomy)==15 and len(gear)==14
assert len({part['id'] for part in compiled['parts']})==29
assert len({part['slot'] for part in compiled['parts']})==29
assert len(set(compiled['variant']['defaultPartIds']))==29
assert compiled['verification']['bodyReconstructionMaxRGBAError']==0
assert compiled['variant']['weaponEntryIds']==[] and compiled['weapons']==[] and compiled['weaponAssets']==[]
for slot in ('dreads','knee-back','knee-front'):
    definition=next(item for item in layout['gear'] if item['slot']==slot)
    assert definition.get('rotationDegrees',0)==0
    piece,bounds=m.legacy.crop(source,definition['crop'],primary=not definition.get('keepDisconnected',False),polygon=definition.get('polygon'))
    exported=Image.open(repo/'public/assets/user-variants'/ident/(slot+'.png')).convert('RGBA')
    assert np.array_equal(np.asarray(piece.crop(bounds)),np.asarray(exported)), slot+': exact native extraction'
    assert next(part for part in gear if part['slot']==slot)['bone']==('head' if slot=='dreads' else 'legBackLower' if slot=='knee-back' else 'legFrontLower')
`);
});

test("exporting a new complete body leaves catalogues untouched and preserves missing drawings as pending", () => {
  python(String.raw`
with tempfile.TemporaryDirectory() as directory:
    previous,arsenal=fixtures(directory);before=catalogue_bytes();item=build()
    assert catalogue_bytes()==before
    assert len([part for part in item['parts'] if not part['removable']])==15
    assert item['verification']['bodyReconstructionMaxRGBAError']==0
    assert item['variant']['artStatus']=='generated-unvalidated'
    assert item['weapons'][0]['binding']['id']=='sword'
    report=m.aggregate();current=m.load(m.CATALOGUE);weapons=m.load(m.ARSENAL)
    assert current['variants'][0]==previous['variants'][0]
    assert current['parts'][0]==previous['parts'][0]
    assert current['accessoryCollections']==previous['accessoryCollections']
    assert weapons['entries'][0]==arsenal['entries'][0] and weapons['assets'][0]==arsenal['assets'][0]
    assert report['installedCharacters']==1 and report['bodyParts']==15 and report['weaponModels']==1
    assert report['pendingCharacters']==['series03-fixture-2']
    assert 'series03-fixture-2' not in [variant['id'] for variant in current['variants']]
`);
});

test("sequential generation retains earlier series and new subjects in inventory order; checking writes nothing", () => {
  python(String.raw`
with tempfile.TemporaryDirectory() as directory:
    previous,arsenal=fixtures(directory)
    build('series03-fixture-2');build('series03-fixture-1');m.aggregate()
    ids=[variant['id'] for variant in m.load(m.CATALOGUE)['variants']]
    assert ids==['series02-existing','series03-fixture-1','series03-fixture-2']
    before={path.relative_to(m.ROOT).as_posix():path.read_bytes() for path in m.ROOT.rglob('*') if path.is_file()}
    report=m.aggregate(check=True)
    after={path.relative_to(m.ROOT).as_posix():path.read_bytes() for path in m.ROOT.rglob('*') if path.is_file()}
    assert before==after and report['pendingCharacters']==[]
    assert report['installedCharacters']==2 and report['bodyParts']==30
    assert all(row['status']=='PASS' for row in report['retention'].values())
`);
});

test("an incomplete anatomy or missing installed production source cannot mutate either catalogue", () => {
  python(String.raw`
with tempfile.TemporaryDirectory() as directory:
    fixtures(directory);item=build();m.aggregate();before=catalogue_bytes()
    path=m.PROD/'compiled/series03-fixture-1.json'
    incomplete=copy.deepcopy(item)
    removed=incomplete['parts'].pop(0);incomplete['variant']['defaultPartIds'].remove(removed['id'])
    put(path,incomplete);rejects(lambda:m.aggregate(),'fifteen anatomy segments')
    assert catalogue_bytes()==before
    put(path,item);path.unlink();rejects(lambda:m.aggregate(),'Missing compiled series03 sources')
    assert catalogue_bytes()==before
`);
});

test("stale reference, layout, public pixels and rig registrations fail before catalogue writes", () => {
  python(String.raw`
with tempfile.TemporaryDirectory() as directory:
    fixtures(directory);item=build();m.aggregate();before=catalogue_bytes()
    for relative,fragment in [('source/reference-1.webp','stale compiled sourceReferenceSha256'),
            ('layouts/series03-fixture-1.json','stale compiled layoutSha256')]:
        path=m.PROD/relative;original=path.read_bytes();path.write_bytes(original+b' ')
        rejects(lambda:m.aggregate(),fragment);assert catalogue_bytes()==before;path.write_bytes(original)
    image=m.ROOT/('public'+item['parts'][0]['src']);original=image.read_bytes();image.write_bytes(original+b'changed')
    rejects(lambda:m.aggregate(),'Exported series03 component changed');assert catalogue_bytes()==before;image.write_bytes(original)
    path=m.PROD/'compiled/series03-fixture-1.json';bad=copy.deepcopy(item)
    bad['parts'][0]['bone']='pelvis';put(path,bad)
    rejects(lambda:m.aggregate(),'Invalid or duplicate series03 part');assert catalogue_bytes()==before
`);
});

test("bind points match runtime admission before a compiled character can be installed", () => {
  python(String.raw`
import re
runtime=(repo/'app/game/hunterRig.ts').read_text()
block=re.search(r'export const HUNTER_RIG_BIND_POINTS = \{(.*?)\n\}',runtime,re.S).group(1)
assert m.RIG_BIND_BONES==set(re.findall(r'^\s{2}(\w+):',block,re.M))
with tempfile.TemporaryDirectory() as directory:
    fixtures(directory);item=build();before=catalogue_bytes()
    for points in [
        {'head':{'x':'invalid','y':0}}, {'head':{'x':True,'y':0}},
        {'head':{'x':float('nan'),'y':0}}, {'head':{'x':0,'y':float('inf')}},
        {'head':{'x':513,'y':0}}, {'head':{'x':0,'y':-385}},
        {'head':{'x':10**1000,'y':0}}, {'unknownBone':{'x':0,'y':0}},
        {'head':{'x':0}}, {'head':None}, [], None,
    ]:
        bad=copy.deepcopy(item);bad['variant']['bindPoints']=points
        rejects(lambda:m.validate_character(bad,item['variant']['id']),'Invalid series03 bind points')
    valid=copy.deepcopy(item)
    valid['variant']['bindPoints']={'head':{'x':-256,'y':768},'casterMuzzle':{'x':512,'y':-384}}
    m.validate_character(valid,item['variant']['id'])
    valid['variant']['bindPoints']={};m.validate_character(valid,item['variant']['id'])
    del valid['variant']['bindPoints'];m.validate_character(valid,item['variant']['id'])
    assert catalogue_bytes()==before
`);
});

test("a reviewed source revision removes only its stale equipment and weapons, never an earlier series", () => {
  python(String.raw`
with tempfile.TemporaryDirectory() as directory:
    previous,arsenal=fixtures(directory);build();m.aggregate()
    layout=m.PROD/'layouts/series03-fixture-1.json';data=m.load(layout);data['gear']=[];data['weapons']=[];put(layout,data)
    build();report=m.aggregate();current=m.load(m.CATALOGUE);weapons=m.load(m.ARSENAL)
    assert current['variants'][0]==previous['variants'][0] and current['accessoryCollections']==previous['accessoryCollections']
    assert weapons==arsenal
    assert len([part for part in current['parts'] if part['variantId']=='series03-fixture-1'])==15
    assert report['gearParts']==0 and report['weaponModels']==0
    m.aggregate(check=True)
`);
});

test("wrong namespaces, duplicate subjects and source traversal are rejected before exporting", () => {
  python(String.raw`
with tempfile.TemporaryDirectory() as directory:
    fixtures(directory);path=m.PROD/'reference-inventory.json';original=m.load(path)
    for mutation in ('namespace','duplicate','filename'):
        bad=copy.deepcopy(original)
        if mutation=='namespace': bad['references'][0]['subjects'][0]['id']='series02-existing'
        elif mutation=='duplicate': bad['references'][1]['subjects'][0]['id']='series03-fixture-1'
        else: bad['references'][0]['filename']='../elsewhere.webp'
        put(path,bad);rejects(lambda:m.inventory_subjects(),'Invalid')
    put(path,original);_,subjects=m.inventory_subjects();subject,reference=subjects['series03-fixture-1']
    layout=m.load(m.PROD/'layouts/series03-fixture-1.json');layout['bodyFile']='../series02/existing.png'
    before=catalogue_bytes();rejects(lambda:m.build_one(subject,reference,layout),'Invalid series03 source path')
    assert catalogue_bytes()==before and not (m.PROD/'compiled').exists()
`);
});

test("a crown, facial tendrils, organic tail, shield and held trophy export on their own bones without changing the base anatomy", () => {
  python(String.raw`
with tempfile.TemporaryDirectory() as directory:
    fixtures(directory);path=m.PROD/'layouts/series03-fixture-1.json';layout=m.load(path)
    layout['gear'].append({'slot':'head-crown','name':'Independent feather crown','crop':[260,20,60,50]})
    layout['gear'].append({'slot':'tail','name':'Independent organic tail','crop':[260,20,60,50]})
    layout['gear'].append({'slot':'shield','name':'Independent bone shield','crop':[260,20,60,50]})
    layout['gear'].append({'slot':'held-trophy','name':'Independent carried skull','crop':[260,20,60,50]})
    layout['gear'].append({'slot':'facial-tendrils','name':'Independent facial tendrils','crop':[260,20,60,50]})
    put(path,layout);item=build()
    crown=next(part for part in item['parts'] if part['slot']=='head-crown')
    assert crown['bone']=='head' and crown['removable'] is True and crown['z']==68
    assert len([part for part in item['parts'] if not part['removable']])==15
    assert crown['id'] in item['variant']['defaultPartIds']
    assert (m.ROOT/('public'+crown['src'])).is_file()
    tail=next(part for part in item['parts'] if part['slot']=='tail')
    assert tail['bone']=='pelvis' and tail['z']==5 and tail['removable'] is True
    assert tail['id'] in item['variant']['defaultPartIds']
    for slot,bone in [('shield','handBack'),('held-trophy','handFront')]:
        part=next(part for part in item['parts'] if part['slot']==slot)
        assert part['bone']==bone and part['z']==55 and part['removable'] is True
        assert part['id'] in item['variant']['defaultPartIds']
    tendrils=next(part for part in item['parts'] if part['slot']=='facial-tendrils')
    assert tendrils['bone']=='head' and tendrils['z']==65 and tendrils['removable'] is True
    assert tendrils['id'] in item['variant']['defaultPartIds']
    report=m.aggregate();assert report['gearParts']==6
    m.aggregate(check=True)
`);
});

test("tall natural horns keep the face on the head and move the arm and leg joints with the reviewed anatomy origin", () => {
  python(String.raw`
import numpy as np
from PIL import Image
source=Image.new('RGBA',(400,1000),(80,100,70,255))
historical=m.legacy.body_masks(source)
zero=m.legacy.body_masks(source,anatomy_top=0)
assert all(np.array_equal(a,b) for a,b in zip(historical,zero))
shifted=m.legacy.body_masks(source,.19,.10)
# A face at 25% is below the old head cut, but above the tall-crested neck.
assert not historical[0][250,200] and shifted[0][250,200]
assert np.logical_or.reduce(shifted).all()
old=m.legacy.bind_points(0,0,400,1000)
new=m.legacy.bind_points(0,0,400,1000,.10)
assert old['head']=={'x':200.0,'y':190.0}
assert new['head']=={'x':200.0,'y':271.0}
assert new['handBack']['y']==550.0 and new['legBackLower']['y']==730.0
outline=[[.28,0],[.72,0],[.72,.28],[.28,.28]]
contoured=m.legacy.body_masks(source,.19,.10,outline)
# The jaw stays on head, while a shoulder at the same height no longer rotates with it.
assert contoured[0][250,200] and not contoured[0][250,50]
assert contoured[m.legacy.BODY_SLOTS.index('upper-arm-back')][250,50]
assert np.logical_or.reduce(contoured).all()
rejects(lambda:m.legacy.body_masks(source,head_polygon=[[0,0],[1,0],[1,1.1]]),'Invalid normalized head polygon')
for bad in (-.01,.26,True,float('nan')):
    rejects(lambda:m.legacy.body_masks(source,anatomy_top=bad),'Invalid anatomy top offset')
with tempfile.TemporaryDirectory() as directory:
    fixtures(directory);path=m.PROD/'layouts/series03-fixture-1.json';layout=m.load(path)
    layout['bodyAnatomyTop']=.10;layout['bodyHeadPolygon']=outline;put(path,layout);item=build()
    assert item['verification']['bodyAnatomyTop']==.10
    assert item['verification']['bodyHeadPolygon']==outline
    assert item['verification']['bodyReconstructionMaxRGBAError']==0
    assert len([part for part in item['parts'] if not part['removable']])==15
    m.aggregate();m.aggregate(check=True)
`);
});
