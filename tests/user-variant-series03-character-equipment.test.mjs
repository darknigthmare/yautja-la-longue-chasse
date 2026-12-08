import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const header = String.raw`
import copy, importlib.util, json, tempfile
from contextlib import contextmanager
from pathlib import Path
from PIL import Image, ImageDraw, PngImagePlugin
spec=importlib.util.spec_from_file_location('series03_character_equipment_test', 'scripts/build-user-variants-series03-accessories.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)

def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2)+'\n')

def snapshot():
    return {str(path.relative_to(m.ROOT)):(path.read_bytes(),path.stat().st_mtime_ns)
            for path in m.ROOT.rglob('*') if path.is_file()}

def rejects(action, expected):
    before=snapshot()
    try: action()
    except ValueError as error:
        assert expected in str(error),str(error)
    else: raise AssertionError('Expected rejection: '+expected)
    assert snapshot()==before, 'Rejected input changed repository files'

@contextmanager
def fixture():
    with tempfile.TemporaryDirectory() as directory:
        m.ROOT=Path(directory);m.PROD=m.ROOT/'production/user-variants-series03';m.PUBLIC=m.ROOT/'public/assets/user-variants'
        generated=m.PROD/'generated';generated.mkdir(parents=True)
        image=Image.new('RGBA',(96,96))
        draw=ImageDraw.Draw(image)
        draw.polygon([(5,8),(20,4),(30,14),(25,32),(9,35),(3,21)],fill=(100,160,50,255))
        draw.polygon([(39,8),(85,3),(93,17),(80,29),(43,25)],fill=(40,100,170,255))
        draw.polygon([(5,43),(30,39),(33,54),(11,67),(3,58)],fill=(190,70,30,255))
        draw.polygon([(47,41),(80,42),(89,92),(72,94),(44,56)],fill=(180,150,20,255))
        image.save(generated/'gear.png')
        alternate=image.copy();alternate.putpixel((15,50),(20,240,110,255));alternate.save(generated/'weapon-override.png')
        study=Image.new('RGBA',(65,117));ImageDraw.Draw(study).polygon([(32,2),(58,45),(44,113),(17,113),(5,45)],fill=(80,70,20,255))
        metadata=PngImagePlugin.PngInfo();metadata.add_text('source-proof','Native study metadata must survive byte-for-byte')
        study.save(generated/'study.png',pnginfo=metadata)
        inventory={'references':[]};layouts={}
        for index,(ident,subject) in enumerate(m.CHARACTER_COLLECTIONS.items()):
            reference=m.PROD/'source'/f'reference-{index}.webp';reference.parent.mkdir(exist_ok=True)
            Image.new('RGB',(11+index,13),(80+index,30,20)).save(reference,format='WEBP')
            refid=subject+'-ref';label='Sujet existant '+str(index)
            inventory['references'].append({'reference_id':refid,'filename':reference.name,'sha256':m.digest(reference),
                                           'subjects':[{'id':subject,'label':label}]})
            layout={'id':ident,'characterSubjectId':subject,'referenceId':refid,'sourceReference':'source/'+reference.name,
                    'sourceKit':'generated/gear.png','equippedStudyFile':'generated/study.png',
                    'registrationSpace':'historical-hunter-rig-256x384-bind',
                    'notes':['Équipements seuls, étude fixe conservée ; aucune anatomie créée.'],
                    'gear':[
                        {'slot':'mask','name':'Masque','crop':[0,0,34,38],
                         'registration':{'dimension':'height','size':43,'sourcePivot':[.5,.9],'targetPivot':[133,101]}},
                        {'slot':'backpack','name':'Canon porté','crop':[36,0,60,34],
                         'carriedWeaponEntryId':f'user-{ident}-weapon-1',
                         'registration':{'dimension':'width','size':62,'sourcePivot':[.8,.7],'targetPivot':[161,126]}},
                        {'slot':'foot-armor-front','name':'Armure de pied','crop':[40,38,56,58],
                         'registration':{'dimension':'height','size':27,'sourcePivot':[.5,.5],'targetPivot':[160,354]}},
                    ],
                    'weapons':[
                        {'type':'plasma-caster','name':'Canon plasma','crop':[36,0,60,34],
                         'pivot':[.8,.7],'rigPivot':{'x':161,'y':126},'longSideRigPx':62,'rotationDegrees':0,
                         'muzzle':[.03,.22],'flipX':True,'shoulderBone':'armBackUpper'},
                        {'type':'wristblades','name':'Lame de poignet','sourceFile':'generated/weapon-override.png','crop':[0,38,36,32],
                         'pivot':[.5,.85],'rigPivot':{'x':193,'y':185},'longSideRigPx':80,'rotationDegrees':35},
                        {'type':'sword','name':'Épée','crop':[40,38,56,58],
                         'pivot':[.5,.1],'rigPivot':{'x':218,'y':229},'longSideRigPx':155,'rotationDegrees':75},
                    ]}
            if index: layout['name']='Équipements chitine — étude indépendante'
            layouts[ident]=layout
            write_json(m.PROD/'layouts'/f'{ident}.json',layout)
        write_json(m.PROD/'reference-inventory.json',inventory)
        for filename in ('userHunterVariants.json','producedArsenal.json'):
            write_json(m.ROOT/'app/game/data'/filename,{'untouched':filename})
        yield layouts,inventory
`;

function python(source) {
  const output = execFileSync("python3", ["-c", header + source], { cwd: root, encoding: "utf8", timeout: 30000 });
  assert.equal(output.trim(), "");
}

test("character equipment keeps existing ownership, native studies and crop ratios without exporting anatomy", () => {
  python(String.raw`
with fixture() as (layouts,inventory):
    protected={str(path):path.read_bytes() for path in [m.PROD/'reference-inventory.json',*m.ROOT.glob('app/game/data/*.json')]}
    for ident,layout in layouts.items():
        summary=m.build(ident)
        path=m.PROD/'accessory-compiled'/f'{ident}.json';item=m.load(path)
        collection=item['collection'];proof=item['verification']
        assert summary['bodyPartCount']==proof['bodyPartCount']==0 and summary['weaponCount']==3
        assert 'variant' not in item and not any(k in collection for k in ('bindPoints','defaultPartIds','fullBodySrc'))
        assert collection['id']==ident and collection['referenceId']==layout['referenceId']
        assert proof['characterSubjectId']==layout['characterSubjectId']
        assert collection['name']==layout.get('name',next(s['label'] for r in inventory['references'] for s in r['subjects'] if s['id']==layout['characterSubjectId'])+' — équipements')
        assert collection['artStatus']=='generated-unvalidated' and proof['canonicalFidelity']=='not-certified-1-to-1'
        assert (m.ROOT/'public'/collection['referenceSrc'].lstrip('/')).read_bytes()==(m.PROD/layout['sourceReference']).read_bytes()
        study=m.ROOT/'public'/collection['equippedStudySrc'].lstrip('/')
        assert study.read_bytes()==(m.PROD/layout['equippedStudyFile']).read_bytes()
        assert proof['equipmentSources'][layout['equippedStudyFile']]==m.digest(study)
        assert proof['equipmentSources']['generated/weapon-override.png']==m.digest(m.PROD/'generated/weapon-override.png')
        assert Image.open(m.PROD/'previews'/f'{ident}-accessories.png').size==(1024,1536)
        for part in item['parts']:
            assert part['removable'] and part['variantId']==ident and part['slot'] not in m.legacy.BODY_SLOTS
            native=Image.open(m.ROOT/'public'/part['src'].lstrip('/')).convert('RGBA')
            registration=proof['registration'][part['slot']]
            assert list(native.size)==registration['sourceSizeBeforeRotation']==registration['sourceSizeAfterRotation']
            assert abs(part['placement']['width']/native.width-part['placement']['height']/native.height)<1e-6
        assert next(part for part in item['parts'] if part['slot']=='backpack')['carriedWeaponEntryId']==collection['weaponEntryIds'][0]
        assert [weapon['binding']['id'] for weapon in item['weapons']]==['plasma-caster','wristblades','sword']
        for index,(definition,asset) in enumerate(zip(layout['weapons'],item['weaponAssets']),1):
            original=m.legacy.clean(Image.open(m.PROD/definition.get('sourceFile',layout['sourceKit'])),16)
            expected,bounds=m.extract(original,definition)
            native=Image.open(m.ROOT/'public'/asset['src'].lstrip('/')).convert('RGBA')
            assert native.size==expected.size and native.tobytes()==expected.tobytes(), 'Weapon pixels were resized, rotated or reflected'
            assert asset['sha256']==m.digest(m.ROOT/'public'/asset['src'].lstrip('/'))
            assert asset['pivot']=={'x':definition['pivot'][0]*native.width,'y':definition['pivot'][1]*native.height}
            assert asset['registration']['rotationDegrees']==definition['rotationDegrees']
            assert proof['registration'][f'weapon-{index}']['uniformScale']==definition['longSideRigPx']/max(native.size)
            assert asset['referenceIds']==[layout['referenceId']]
        cannon=item['weaponAssets'][0]
        assert cannon['registration']['flipX'] is True and cannon['registration']['shoulderBone']=='armBackUpper'
        assert cannon['muzzle']=={'x':.03*cannon['width'],'y':.22*cannon['height']}
        m.validator.validate_accessory_compiled(item,path,m.ROOT)
    assert all(Path(path).read_bytes()==data for path,data in protected.items())
`);
});

test("unknown, duplicated and cross-reference subject associations fail before any outputs are written", () => {
  python(String.raw`
with fixture() as (layouts,inventory):
    ident=next(iter(layouts));original=layouts[ident];path=m.PROD/'layouts'/f'{ident}.json';inventory_path=m.PROD/'reference-inventory.json'
    def reject_layout(edit,message):
        layout=copy.deepcopy(original);edit(layout);write_json(path,layout)
        rejects(lambda:m.build(ident),message)
        write_json(path,original)
    reject_layout(lambda x:x.pop('characterSubjectId'),'Unknown character subject')
    reject_layout(lambda x:x.update(characterSubjectId='series03-unknown'),'Unknown character subject')
    reject_layout(lambda x:x.update(characterSubjectId=list(m.CHARACTER_COLLECTIONS.values())[1]),'does not own equipment collection')
    reject_layout(lambda x:x.update(referenceId=inventory['references'][1]['reference_id']),'mismatched collection reference')
    reject_layout(lambda x:x.update(sourceReference='source/'+inventory['references'][1]['filename']),'Reference identity or native reference bytes changed')
    reject_layout(lambda x:x.update(bodyFile='generated/study.png'),'Invalid accessory-only layout')
    reject_layout(lambda x:x.pop('weapons'),'Invalid accessory-only layout')
    reject_layout(lambda x:x.update(equippedStudyFile=x['sourceKit']),'Equipped study must be separate')
    duplicated=copy.deepcopy(inventory);duplicated['references'][1]['subjects'].append(copy.deepcopy(duplicated['references'][0]['subjects'][0]))
    write_json(inventory_path,duplicated);rejects(lambda:m.build(ident),'Ambiguous character subject')
    duplicated=copy.deepcopy(inventory);extra=copy.deepcopy(duplicated['references'][0]);extra['subjects']=[];duplicated['references'].append(extra)
    write_json(inventory_path,duplicated);rejects(lambda:m.build(ident),'Ambiguous or mismatched collection reference')
`);
});

test("uniform source rotation keeps the pre-rotation scale and places the expanded crop around its declared center", () => {
  python(String.raw`
with fixture() as (layouts,inventory):
    ident=next(iter(layouts));layout=layouts[ident]
    definition={'slot':'gauntlet-back','name':'Gantelet tourné','crop':[0,38,36,32],
                'registration':{'dimension':'height','size':69,'sourcePivot':[.5,.5],
                                'targetPivot':[90,177],'rotationDegrees':-7}}
    layout['gear'].append(definition);path=m.PROD/'layouts'/f'{ident}.json';write_json(path,layout)
    m.build(ident);item=m.load(m.PROD/'accessory-compiled'/f'{ident}.json')
    proof=item['verification']['registration']['gauntlet-back']
    part=next(part for part in item['parts'] if part['slot']=='gauntlet-back')
    original,bounds=m.extract(m.legacy.clean(Image.open(m.PROD/layout['sourceKit']),16),definition)
    expected=original.rotate(-7,Image.Resampling.BICUBIC,expand=True)
    native=Image.open(m.ROOT/'public'/part['src'].lstrip('/')).convert('RGBA')
    assert native.size==expected.size and native.tobytes()==expected.tobytes()
    assert proof['sourceSizeBeforeRotation']==list(original.size)
    assert proof['sourceSizeAfterRotation']==list(expected.size) and expected.size!=original.size
    assert proof['sourceRotationDegrees']==-7 and proof['uniformScale']==69/original.height
    assert proof['sourcePivotAfterRotation']==[native.width/2,native.height/2]
    placement=part['placement'];scale=69/original.height
    assert abs(placement['width']/native.width-scale)<1e-6 and abs(placement['height']/native.height-scale)<1e-6
    assert abs(placement['x']+placement['width']/2-90)<1e-5
    assert abs(placement['y']+placement['height']/2-177)<1e-5
    before=snapshot();m.build(ident,check=True);assert snapshot()==before
    rejects(lambda:m.placement(original,{**definition['registration'],'sourcePivot':[.4,.5]},'gauntlet-back'),'requires its source center')
    rejects(lambda:m.placement(original,{**definition['registration'],'rotationDegrees':float('nan')},'gauntlet-back'),'Invalid uniform accessory registration')
`);
});

test("explicit weapon registrations and carried links reject inferred families, missing muzzles and foreign owners", () => {
  python(String.raw`
with fixture() as (layouts,inventory):
    ident=next(iter(layouts));original=layouts[ident];path=m.PROD/'layouts'/f'{ident}.json'
    cases=[(lambda x:x['weapons'][0].update(type='unknown-cannon'),'Invalid explicit equipment weapon'),
           (lambda x:x['weapons'][0].pop('pivot'),'Invalid explicit equipment weapon'),
           (lambda x:x['weapons'][0].update(pivot=[-1,.5]),'Invalid explicit equipment weapon'),
           (lambda x:x['weapons'][0].pop('muzzle'),'explicit source muzzle'),
           (lambda x:x['weapons'][0].update(flipX=1),'Invalid explicit equipment weapon'),
           (lambda x:x['weapons'][2].update(shoulderBone='armBackUpper'),'Invalid explicit equipment weapon'),
           (lambda x:x['gear'][1].update(carriedWeaponEntryId='user-series03-green-chitin-warrior-equipment-weapon-1'),'must belong to this collection'),
           (lambda x:x['gear'][1].update(carriedWeaponEntryId=f'user-{ident}-weapon-4'),'must belong to this collection'),
           (lambda x:x['gear'][1].update(carriedWeaponEntryId=f'user-{ident}-weapon-2'),'be a carried plasma-caster'),
           (lambda x:x['gear'][0].update(carriedWeaponEntryId=f'user-{ident}-weapon-1'),'be a carried plasma-caster')]
    for edit,message in cases:
        layout=copy.deepcopy(original);edit(layout);write_json(path,layout)
        rejects(lambda:m.build(ident),message)
    layout=copy.deepcopy(original);layout['weapons']=[];layout['gear'][1].pop('carriedWeaponEntryId');write_json(path,layout)
    assert m.build(ident)['weaponCount']==0
    result=m.load(m.PROD/'accessory-compiled'/f'{ident}.json')
    assert result['weapons']==result['weaponAssets']==result['collection']['weaponEntryIds']==[]
`);
});

test("character equipment check is read-only and the shared validator pins every native study, override and reference", () => {
  python(String.raw`
with fixture() as (layouts,inventory):
    ident=next(iter(layouts));layout=layouts[ident];m.build(ident)
    before=snapshot();m.build(ident,check=True);assert snapshot()==before
    path=m.PROD/'accessory-compiled'/f'{ident}.json';item=m.load(path)
    targets=[(m.PROD/layout['sourceReference'],'sourceReference integrity mismatch'),
             (m.PROD/layout['sourceKit'],'sourceKit integrity mismatch'),
             (m.PROD/layout['equippedStudyFile'],'override integrity mismatch'),
             (m.PROD/'generated/weapon-override.png','override integrity mismatch'),
             (m.PUBLIC/ident/'equipped-study.png','native byte integrity mismatch'),
             (m.ROOT/'public/assets/produced-arsenal'/f'user-{ident}-weapon-1.png','native byte integrity mismatch')]
    for target,message in targets:
        original=target.read_bytes();target.write_bytes(original+b'changed-native-bytes')
        rejects(lambda:m.validator.validate_accessory_compiled(item,path,m.ROOT),message)
        rejects(lambda:m.build(ident,check=True),'Reference identity or native reference bytes changed' if target==m.PROD/layout['sourceReference'] else 'Stale series03 accessory output')
        target.write_bytes(original)
    before=snapshot();m.build(ident,check=True);assert snapshot()==before
`);
});
