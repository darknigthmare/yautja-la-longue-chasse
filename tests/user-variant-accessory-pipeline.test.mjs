import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const setup = `
import copy, hashlib, importlib.util, json, pathlib, struct, tempfile, zlib
repo = pathlib.Path.cwd()
spec = importlib.util.spec_from_file_location('accessory_arsenal', repo / 'scripts/build-produced-arsenal-manifest.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
ident = 'series02-fixture-equipment'
reference_id = 'series02-fixture-ref'
sha = lambda data: hashlib.sha256(data).hexdigest()
def rejects(action, fragment):
    try: action()
    except (ValueError, OSError) as error:
        assert fragment in str(error), str(error)
    else: raise AssertionError('Expected validation failure: ' + fragment)
def chunk(kind, payload):
    return struct.pack('>I',len(payload))+kind+payload+struct.pack('>I',zlib.crc32(kind+payload)&0xffffffff)
def png(opaque=False):
    # A tiny deterministic fixture, never a game asset: four opaque interior pixels.
    rows=[]
    for y in range(4):
        rows.append(bytes([0])+b''.join(bytes([80,100,120,255 if opaque or (x in (1,2) and y in (1,2)) else 0]) for x in range(4)))
    return b'\\x89PNG\\r\\n\\x1a\\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',4,4,8,6,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(rows)))+chunk(b'IEND',b'')
native = png()
def put(root, path, value):
    target=root/path; target.parent.mkdir(parents=True,exist_ok=True)
    if isinstance(value,bytes): target.write_bytes(value)
    else: target.write_text(json.dumps(value))
    return target
def asset_record(path):
    return {'path':path,'width':4,'height':4,'bytes':len(native),'sha256':sha(native),
            'visiblePixels':4,'transparentPixels':12,'bounds':[1,1,3,3]}
def fixture(root):
    prod='production/user-variants-series02'
    kit=prod+'/generated/'+ident+'-kit.png'
    layout=prod+'/layouts/'+ident+'.json'
    reference=prod+'/source/reference.webp'
    # Source-reference bytes are opaque to this checksum fixture; the native PNG
    # decoder is exercised separately on the kit, exported pieces and weapons.
    ref=b'reference-source-checksum-fixture'
    put(root,kit,native); lp=put(root,layout,{'id':ident}); put(root,reference,ref)
    put(root,'public/assets/user-variants/'+reference_id+'.webp',ref)
    put(root,prod+'/reference-inventory.json',{'reference_count':1,'references':[
        {'reference_id':reference_id,'filename':'reference.webp','sha256':sha(ref),'subjects':[]}]})
    parts=[]; records=[]
    for slot,bone in [('mask','head'),('chest','torso')]:
        src='/assets/user-variants/'+ident+'/'+slot+'.png'; put(root,'public'+src,native)
        parts.append({'id':ident+'-'+slot,'variantId':ident,'slot':slot,'name':slot,'src':src,
            'bone':bone,'z':44,'placement':{'x':60,'y':60,'width':30,'height':30},'removable':True})
        records.append(asset_record('public'+src))
    weapons=[]; images=[]
    for n,family in [(1,'sword'),(2,'polearm')]:
        wid='user-'+ident+'-weapon-'+str(n); src='/assets/produced-arsenal/'+wid+'.png'
        put(root,'public'+src,native); records.append(asset_record('public'+src))
        weapons.append({'id':wid,'label':'Fixture '+str(n),'family':family,'character':'Fixture',
            'binding':{'kind':'weapon','id':family},'referenceIds':[reference_id],'sourceUrls':[],
            'defaultAssetId':wid,'visuals':[{'assetId':wid,'role':'main','state':'default'}],
            'grouping':'single-component','note':'Fixture','artStatus':'generated-unvalidated',
            'canonicalFidelity':'not-certified-1-to-1','balanceSource':'la-longue-chasse-game-design'})
        images.append({'id':wid,'src':src,'width':4,'height':4,'bounds':{'x':1,'y':1,'width':2,'height':2},
            'pivot':{'x':2,'y':2},'pivotStatus':'source-kit-grip-working-registration',
            'registration':{'anchor':'hand-grip','rigPivot':{'x':218,'y':229},'longSideRigPx':80,
                            'rotationDegrees':0,'status':'working-placement'},
            'sha256':sha(native),'bytes':len(native),'referenceIds':[reference_id],'sourceUrls':[],
            'revisionOf':None,'artStatus':'generated-unvalidated','canonicalFidelity':'not-certified-1-to-1'})
    study='/assets/user-variants/'+ident+'/equipped-study.png'; put(root,'public'+study,native)
    records.append(asset_record('public'+study))
    result={'collection':{'id':ident,'name':'Fixture equipment','referenceId':reference_id,
            'referenceSrc':'/assets/user-variants/'+reference_id+'.webp','equippedStudySrc':study,
            'artStatus':'generated-unvalidated','fidelityNote':'Fixed equipped study, no playable anatomy.',
            'weaponEntryIds':[w['id'] for w in weapons]},
        'parts':parts,'weapons':weapons,'weaponAssets':images,
        'verification':{'id':ident,'sourceKitPath':kit,'sourceKitSha256':sha(native),
            'layoutPath':layout,'layoutSha256':sha(lp.read_bytes()),'sourceReferencePath':reference,
            'sourceReferenceSha256':sha(ref),'assets':records}}
    path=put(root,prod+'/accessory-compiled/'+ident+'.json',result)
    put(root,'app/game/data/userHunterVariants.json',{'schemaVersion':1,'variants':[],
        'parts':parts,'accessoryCollections':[result['collection']]})
    return result,path
`;

function python(script) {
  const result = spawnSync("python3", ["-c", setup + script], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(result.status, 0, `${result.error ?? ""}\n${result.stdout}\n${result.stderr}`);
}

test("equipment collections rebuild their weapons deterministically without any playable body", () => {
  python(`
with tempfile.TemporaryDirectory() as temporary:
    root=pathlib.Path(temporary); source,path=fixture(root)
    assert m.validate_accessory_compiled(source,path,root)==source
    baseline={'assets':[],'entries':[]}
    rebuilt=m.include_user_variant_arsenal(baseline,root)
    assert rebuilt=={'assets':source['weaponAssets'],'entries':source['weapons']}
    assert rebuilt==m.include_user_variant_arsenal(baseline,root)
    stale=copy.deepcopy(rebuilt)
    for field in ('assets','entries'): stale[field].reverse()
    stale['entries'][0]['label']='corrupted installed value'
    put(root,'app/game/data/producedArsenal.json',stale)
    restored=m.include_user_variant_arsenal(baseline,root)
    assert restored['entries'][0]['label']!='corrupted installed value'
    assert [row['id'] for row in restored['entries']]==[row['id'] for row in stale['entries']]
    assert json.loads((root/'app/game/data/userHunterVariants.json').read_text())['variants']==[]
`);
});

test("missing compiled collections and altered runtime parts stop reconstruction", () => {
  python(`
with tempfile.TemporaryDirectory() as temporary:
    root=pathlib.Path(temporary); source,path=fixture(root); baseline={'assets':[],'entries':[]}
    runtime=root/'app/game/data/userHunterVariants.json'; installed=json.loads(runtime.read_text())
    bad=copy.deepcopy(installed); bad['parts'][0]['placement']['x']+=1; runtime.write_text(json.dumps(bad))
    rejects(lambda:m.include_user_variant_arsenal(baseline,root),'accessory parts differ')
    bad=copy.deepcopy(installed); bad['accessoryCollections'][0]['name']='changed'; runtime.write_text(json.dumps(bad))
    rejects(lambda:m.include_user_variant_arsenal(baseline,root),'accessory collection differs')
    runtime.write_text(json.dumps(installed)); path.unlink()
    rejects(lambda:m.include_user_variant_arsenal(baseline,root),'compiled arsenal sources')
`);
});

test("equipment source hashes, public references and optional overrides remain authoritative", () => {
  python(`
with tempfile.TemporaryDirectory() as temporary:
    root=pathlib.Path(temporary); source,path=fixture(root)
    for key in ('sourceKitPath','layoutPath','sourceReferencePath'):
        file=root/source['verification'][key]; original=file.read_bytes(); file.write_bytes(original+b'changed')
        rejects(lambda:m.validate_accessory_compiled(source,path,root),'integrity mismatch')
        file.write_bytes(original)
    ref=root/('public'+source['collection']['referenceSrc']); original=ref.read_bytes(); ref.write_bytes(b'wrong reference')
    rejects(lambda:m.validate_accessory_compiled(source,path,root),'public reference bytes differ'); ref.write_bytes(original)
    override='generated/separate-chest.png'; native_path=put(root,'production/user-variants-series02/'+override,native)
    source['verification']['equipmentSources']={override:sha(native)}
    assert m.validate_accessory_compiled(source,path,root)==source
    native_path.write_bytes(native+b'changed')
    rejects(lambda:m.validate_accessory_compiled(source,path,root),'override integrity mismatch')
`);
});

test("an accessory cannot smuggle anatomy, another owner, an incorrect bone or invalid placement", () => {
  python(`
with tempfile.TemporaryDirectory() as temporary:
    root=pathlib.Path(temporary); source,path=fixture(root)
    for mutation in ('anatomy','bone','owner','namespace','body-fields','variant','geometry'):
        bad=copy.deepcopy(source)
        if mutation=='anatomy': bad['parts'][0]['slot']='head'
        elif mutation=='bone': bad['parts'][0]['bone']='pelvis'
        elif mutation=='owner': bad['parts'][0]['variantId']='series02-other'
        elif mutation=='namespace': bad['parts'][0]['id']='foreign-mask'
        elif mutation=='body-fields': bad['collection']['bindPoints']={}
        elif mutation=='variant': bad['variant']={'id':ident}
        else: bad['parts'][0]['placement']['width']=float('nan')
        rejects(lambda:m.validate_accessory_compiled(bad,path,root),'standalone equipment')
    bad=copy.deepcopy(source); bad['parts'][0]['src']='/assets/user-variants/foreign/mask.png'
    rejects(lambda:m.validate_accessory_compiled(bad,path,root),'image path')
    bad=copy.deepcopy(source); bad['verification']['sourceKitPath']='production/user-variants-series02/generated/../source/reference.webp'
    rejects(lambda:m.validate_accessory_compiled(bad,path,root),'sourceKit path')
`);
});

test("native byte corruption, opaque cutouts, wrong statistics and missing evidence are rejected", () => {
  python(`
with tempfile.TemporaryDirectory() as temporary:
    root=pathlib.Path(temporary); source,path=fixture(root)
    relative='public'+source['parts'][0]['src']; image=root/relative
    image.write_bytes(native+b'changed')
    rejects(lambda:m.validate_accessory_compiled(source,path,root),'native byte integrity mismatch')
    image.write_bytes(native)
    bad=copy.deepcopy(source); bad['verification']['assets'][0]['bounds']=[0,0,4,4]
    rejects(lambda:m.validate_accessory_compiled(bad,path,root),'native bounds mismatch')
    bad=copy.deepcopy(source); bad['verification']['assets'][0]['visiblePixels']+=1
    rejects(lambda:m.validate_accessory_compiled(bad,path,root),'native visiblePixels mismatch')
    bad=copy.deepcopy(source); bad['verification']['assets'].pop()
    rejects(lambda:m.validate_accessory_compiled(bad,path,root),'evidence coverage')
    bad=copy.deepcopy(source); data=png(True); image.write_bytes(data)
    bad['verification']['assets'][0].update(sha256=sha(data),bytes=len(data))
    rejects(lambda:m.validate_accessory_compiled(bad,path,root),'transparent background')
`);
});

test("equipment weapons retain the same namespace, family, source and visual-link rules as variants", () => {
  python(`
with tempfile.TemporaryDirectory() as temporary:
    root=pathlib.Path(temporary); source,path=fixture(root)
    for mutation,fragment in [('links','weapon links differ'),('family','weapon binding'),('provenance','weapon provenance'),
            ('anchor','weapon anchor'),('reference','weapon reference mismatch'),('pivot','weapon geometry'),('rig-pivot','weapon geometry')]:
        bad=copy.deepcopy(source)
        if mutation=='links': bad['collection']['weaponEntryIds'].pop()
        elif mutation=='family': bad['weapons'][0]['binding']['id']='not-implemented'
        elif mutation=='provenance': bad['weapons'][0]['artStatus']='validated'
        elif mutation=='anchor': bad['weaponAssets'][0]['registration']['anchor']='shoulder-cannon'
        elif mutation=='reference': bad['weapons'][0]['referenceIds']=['foreign-ref']
        elif mutation=='pivot': bad['weaponAssets'][0]['pivot']['x']=999
        else: bad['weaponAssets'][0]['registration']['rigPivot']['x']=float('nan')
        rejects(lambda:m.validate_accessory_compiled(bad,path,root),fragment)
`);
});

test("series aggregation removes stale owned pieces and weapons while preserving an equipment-only collection", () => {
  python(`
spec=importlib.util.spec_from_file_location('series02_accessory_aggregate',repo/'scripts/build-user-variants-series02.py')
series=importlib.util.module_from_spec(spec); spec.loader.exec_module(series)
with tempfile.TemporaryDirectory() as temporary:
    root=pathlib.Path(temporary); source,path=fixture(root)
    series.ROOT=root; series.PROD=root/'production/user-variants-series02'; series.PUBLIC=root/'public/assets/user-variants'
    series.CATALOGUE=root/'app/game/data/userHunterVariants.json'; series.ARSENAL=root/'app/game/data/producedArsenal.json'
    empty={'schemaVersion':1,'variants':[],'parts':[],'accessoryCollections':[]}
    put(root,'app/game/data/userHunterVariants.json',empty)
    put(root,'app/game/data/producedArsenal.json',{'assets':[],'entries':[]})
    put(root,'production/user-variants-series02/baseline-retention.json',{'sections':{
        'variants':[],'parts':[],'accessoryCollections':[],'arsenalAssets':[],'arsenalEntries':[]}})
    report=series.aggregate()
    assert report['installedCharacters']==0 and report['standaloneEquipment']['partCount']==2
    assert report['standaloneEquipment']['weaponModels']==2 and report['weaponModels']==2
    assert series.aggregate(check=True)['standaloneEquipment']==report['standaloneEquipment']
    removed_part=source['parts'].pop(); removed_weapon=source['weapons'].pop(); removed_image=source['weaponAssets'].pop()
    source['collection']['weaponEntryIds'].pop()
    removed_paths={'public'+removed_part['src'],'public'+removed_image['src']}
    source['verification']['assets']=[row for row in source['verification']['assets'] if row['path'] not in removed_paths]
    path.write_text(json.dumps(source))
    report=series.aggregate(); catalogue=json.loads(series.CATALOGUE.read_text()); arsenal=json.loads(series.ARSENAL.read_text())
    assert catalogue['variants']==[] and catalogue['parts']==source['parts']
    assert catalogue['accessoryCollections']==[source['collection']]
    assert arsenal['entries']==source['weapons'] and arsenal['assets']==source['weaponAssets']
    assert report['standaloneEquipment']['partCount']==1 and report['weaponModels']==1
    before=[series.CATALOGUE.read_bytes(),series.ARSENAL.read_bytes()]
    path.unlink()
    rejects(lambda:series.aggregate(),'Missing compiled standalone equipment sources')
    assert before==[series.CATALOGUE.read_bytes(),series.ARSENAL.read_bytes()]
`);
});
