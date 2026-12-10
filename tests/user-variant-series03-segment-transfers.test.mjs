import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const program = String.raw`
import copy, hashlib, importlib.util, io, json, pathlib, shutil, tempfile
from PIL import Image, ImageDraw
spec=importlib.util.spec_from_file_location('segment_transfer_fixture','scripts/build-user-variants-series03.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
original=m.ROOT;ident='series03-bronze-engraved'
inventory=m.load(original/'production/user-variants-series03/reference-inventory.json')
inventory['references']=[ref for ref in inventory['references'] if any(s['id']==ident for s in ref['subjects'])]
def put(path,value):
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(value))
def snapshot():
    return {str(p):hashlib.sha256(p.read_bytes()).hexdigest() for p in m.ROOT.rglob('*') if p.is_file()}
def rejects(action,fragment):
    before=snapshot()
    try:action()
    except ValueError as error:assert fragment in str(error),str(error)
    else:raise AssertionError('Expected rejection: '+fragment)
    assert snapshot()==before, 'Rejected transfers must not change any export or compiled record'
def pixels(item,body):
    scale=342/body.height;ox=128-body.width*scale/2;oy=24
    planes={}
    for part in item['parts']:
        native=Image.open(m.ROOT/('public'+part['src'])).convert('RGBA')
        target=Image.new('RGBA',body.size)
        target.paste(native,(round((part['placement']['x']-ox)/scale),round((part['placement']['y']-oy)/scale)))
        planes[part['slot']]=m.legacy.np.array(target)
    return planes
with tempfile.TemporaryDirectory() as directory:
    m.ROOT=pathlib.Path(directory);m.PROD=m.ROOT/'production/user-variants-series03';m.PUBLIC=m.ROOT/'public/assets/user-variants'
    m.CATALOGUE=m.ROOT/'app/game/data/userHunterVariants.json';m.ARSENAL=m.ROOT/'app/game/data/producedArsenal.json'
    put(m.CATALOGUE,{'schemaVersion':1,'variants':[],'parts':[],'accessoryCollections':[]})
    put(m.ARSENAL,{'schemaVersion':1,'entries':[],'assets':[]})
    put(m.PROD/'reference-inventory.json',inventory)
    _,subjects=m.inventory_subjects();subject,reference=subjects[ident]
    (m.PROD/'source').mkdir();shutil.copyfile(original/'production/user-variants-series03/source'/reference['filename'],m.PROD/'source'/reference['filename'])
    (m.PROD/'generated').mkdir();(m.PROD/'layouts').mkdir();(m.PROD/'compiled').mkdir()
    # A temporary source has a margin inside the body rectangle. The transparent
    # notch gives its left inner-arm edge an actual alpha-128 fringe sample.
    kit=Image.new('RGBA',(600,400));draw=ImageDraw.Draw(kit)
    draw.rectangle((5,5,170,380),fill=(150,90,70,255))
    draw.rectangle((260,40,399,359),fill=(70,140,110,255))
    draw.rectangle((317,115,320,145),fill=(0,0,0,0))
    kit.putpixel((316,130),(70,140,110,128))
    kit.save(m.PROD/'generated'/f'{ident}-kit.png')
    kit.crop((240,20,420,380)).save(m.PROD/'generated'/'fixture-body.png')
    transfers=[
        {'from':'torso','to':'upper-arm-back','polygon':[[.30,.20],[.43,.20],[.43,.34],[.30,.34]]},
        {'from':'torso','to':'upper-arm-front','polygon':[[.60,.20],[.73,.20],[.73,.34],[.60,.34]]},
    ]
    original_bind,original_masks=m.legacy.bind_points,m.legacy.body_masks
    cases=[]
    for separate in [False,True]:
        plain={'id':ident,'full':[0,0,180,390],'body':[240,20,180,360],'gear':[],'weapons':[],
               'notes':['Temporary segmentation fixture; no production artwork is changed.']}
        if separate:plain['bodyFile']='generated/fixture-body.png'
        put(m.PROD/'layouts'/f'{ident}.json',plain);m.configure_exporter()
        m.legacy.build_one(subject,reference,plain)
        legacy_pngs={p.name:p.read_bytes() for p in (m.PUBLIC/ident).glob('*.png')}
        m.build_one(subject,reference,plain)
        assert all((m.PUBLIC/ident/name).read_bytes()==raw for name,raw in legacy_pngs.items())
        options=copy.deepcopy(plain)
        if separate:
            options.update(sourceBindPoints={'head':{'x':.5,'y':.19}},sourceJointCapRadii={'head':.025})
        put(m.PROD/'layouts'/f'{ident}.json',options)
        before=m.build_one(subject,reference,options)
        body=Image.open(m.PUBLIC/ident/'body-source.png').convert('RGBA');source=m.legacy.np.array(body)
        old_planes=pixels(before,body)
        old_pngs={p.name:p.read_bytes() for p in (m.PUBLIC/ident).glob('*.png')}
        layout={**options,'bodySegmentTransfers':copy.deepcopy(transfers)}
        put(m.PROD/'layouts'/f'{ident}.json',layout)
        after=m.build_one(subject,reference,layout);new_planes=pixels(after,body)
        proof=after['verification']['bodySegmentTransfers']
        assert after['verification']['bodyReconstructionMaxRGBAError']==0
        assert before['variant']['bindPoints']==after['variant']['bindPoints']
        assert len(after['parts'])==15 and all(not p['removable'] for p in after['parts'])
        assert proof['appliedAfterJointCaps'] and proof['visibleCoverageUnchanged'] and proof['nonSelectedPixelsUnchanged']
        assert proof['selectionAlpha']=='>0-after-source-cleanup'
        assert proof['alphaBoundsWithinBody']==([0,0,140,320] if separate else [20,20,160,340])
        # The fixture rectangles are measured independently in source pixels;
        # do not use the generated proof polygons as the expected selection.
        origin=0 if separate else 20
        expected_planes={slot:plane.copy() for slot,plane in old_planes.items()}
        all_selected=m.legacy.np.zeros(source.shape[:2],dtype=bool)
        for index,(left,right) in enumerate([(42,60),(84,102)]):
            region=m.legacy.np.zeros(source.shape[:2],dtype=bool)
            region[origin+64:origin+110,origin+left:origin+right+1]=True
            selected=region & (old_planes['torso'][:,:,3]>0)
            assert selected.any()
            target=transfers[index]['to']
            expected_planes['torso'][selected]=0;expected_planes[target][selected]=source[selected]
            assert proof['transfers'][index]['transferredVisiblePixels']==int(selected.sum())
            assert proof['transfers'][index]['sourcePixelsRemainingInRegion']==0
            assert not new_planes['torso'][:,:,3][region].any()
            all_selected|=selected
        for slot in m.legacy.BODY_SLOTS:
            assert m.legacy.np.array_equal(new_planes[slot],expected_planes[slot]),slot
            if slot not in ['torso','upper-arm-back','upper-arm-front']:
                assert (m.PUBLIC/ident/f'{slot}.png').read_bytes()==old_pngs[f'{slot}.png'],slot
        assert (m.PUBLIC/ident/'body-source.png').read_bytes()==old_pngs['body-source.png']
        assert (m.PUBLIC/ident/'equipped-source.png').read_bytes()==old_pngs['equipped-source.png']
        fringe=(56,90) if separate else (76,110);x,y=fringe
        assert tuple(source[y,x])==(70,140,110,128)
        assert tuple(new_planes['upper-arm-back'][y,x])==(70,140,110,128)
        assert tuple(new_planes['torso'][y,x])==(0,0,0,0)
        assert proof['transfers'][0]['transferredPartialAlphaPixels']==1
        reconstructed=Image.new('RGBA',body.size)
        for slot in m.legacy.BODY_SLOTS:reconstructed.alpha_composite(Image.fromarray(new_planes[slot]))
        assert m.legacy.np.array_equal(m.legacy.np.asarray(reconstructed),source)
        assert m.legacy.bind_points is original_bind and m.legacy.body_masks is original_masks
        assert len(list(m.compiled_characters(subjects)))==1
        compiled_path=m.PROD/'compiled'/f'{ident}.json';saved=compiled_path.read_bytes()
        tampered=copy.deepcopy(after);tampered['verification']['bodySegmentTransfers']['transfers'][0]['transferredVisiblePixels']+=1
        put(compiled_path,tampered)
        rejects(lambda:list(m.compiled_characters(subjects)),'source segmentation evidence changed')
        compiled_path.write_bytes(saved)
        cases.append({'source':'bodyFile' if separate else 'body-in-kit','bodyBounds':proof['alphaBoundsWithinBody'],
                      'transferredVisiblePixels':[t['transferredVisiblePixels'] for t in proof['transfers']],
                      'partialAlphaPixels':proof['transfers'][0]['transferredPartialAlphaPixels'],'reconstructionRGBAError':0,
                      'unaffectedPartPngsIdentical':12,'nativeSourcePngsIdentical':True})
    bad_cases=[
        (None,'invalid normalized body segment transfers'),
        ([{'from':'head','to':'upper-arm-back','polygon':transfers[0]['polygon']}],'invalid normalized body segment transfers'),
        ([{'from':'torso','to':'head','polygon':transfers[0]['polygon']}],'invalid normalized body segment transfers'),
        ([{'from':'torso','to':'upper-arm-back','polygon':[[True,0],[.5,.1],[.5,.2]]}],'invalid normalized body segment transfers'),
        ([{'from':'torso','to':'upper-arm-back','polygon':[[0,0],[1.1,.1],[.5,.2]]}],'invalid normalized body segment transfers'),
        ([{'from':'torso','to':'upper-arm-back','polygon':[[0,0],[.1,.1],[.2,.2]]}],'polygon has no area'),
        ([transfers[0],transfers[0]],'duplicate body segment transfer destination'),
        ([transfers[0],{**transfers[0],'to':'upper-arm-front'}],'overlap on visible source pixels'),
        ([{'from':'torso','to':'upper-arm-back','polygon':[[0,0],[.01,0],[.01,.01],[0,.01]]}],'selects no visible source pixels'),
    ]
    for value,fragment in bad_cases:
        invalid={**options,'bodySegmentTransfers':value}
        rejects(lambda:m.build_one(subject,reference,invalid),fragment)
        assert m.legacy.bind_points is original_bind and m.legacy.body_masks is original_masks
    print(json.dumps({'cases':cases,'preWriteRejections':len(bad_cases),'tamperedProofRejections':2}))
`;

let result;
function prepare() {
  return result ??= JSON.parse(execFileSync("python3", ["-c", program], {
    cwd: root, encoding: "utf8", timeout: 60000, maxBuffer: 1024 * 1024,
  }));
}

test("reviewed torso transfers move native pixels and their alpha fringe to the arm without changing other segments", () => {
  const { cases } = prepare();
  assert.deepEqual(cases.map(value => value.source), ["body-in-kit", "bodyFile"]);
  for (const value of cases) {
    assert.equal(value.partialAlphaPixels, 1);
    assert.equal(value.reconstructionRGBAError, 0);
    assert.equal(value.unaffectedPartPngsIdentical, 12);
    assert.equal(value.nativeSourcePngsIdentical, true);
    assert.ok(value.transferredVisiblePixels.every(count => count > 0));
  }
});

test("invalid transfers fail before writing and compiled transfer evidence is remeasured rather than trusted", () => {
  const data = prepare();
  assert.equal(data.preWriteRejections, 9);
  assert.equal(data.tamperedProofRejections, 2);
});
