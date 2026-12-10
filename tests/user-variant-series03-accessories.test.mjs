import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const header = String.raw`
import importlib.util, json, tempfile, shutil
from pathlib import Path
spec=importlib.util.spec_from_file_location('series03_accessory_test', 'scripts/build-user-variants-series03-accessories.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
original_root=m.ROOT
def rejects(action, expected):
    try: action()
    except ValueError as error:
        assert expected in str(error), str(error)
    else: raise AssertionError('Expected rejection: '+expected)
`;
function python(source) {
  const output = execFileSync("python3", ["-c", header + source], { cwd: root, encoding: "utf8", timeout: 30000 });
  assert.equal(output.trim(), "");
}

test("the three portrait collections export exactly six detachable native-ratio parts and no invented bodies or weapons", () => {
  python(String.raw`
expected=[['mask'],['mask','dreads','chest-accent'],['mask','dreads']]
for ident, slots in zip(m.IDS,expected):
    path=m.PROD/'accessory-compiled'/f'{ident}.json';item=m.load(path)
    assert 'variant' not in item
    assert item['collection']['artStatus']=='generated-unvalidated'
    assert not any(key in item['collection'] for key in ['bindPoints','defaultPartIds','fullBodySrc','equippedStudySrc'])
    assert item['weapons']==item['weaponAssets']==item['collection']['weaponEntryIds']==[]
    assert [part['slot'] for part in item['parts']]==slots
    assert item['verification']['bodyPartCount']==0
    assert all(part['removable'] and part['variantId']==ident for part in item['parts'])
    m.validator.validate_accessory_compiled(item,path,m.ROOT)
    for part in item['parts']:
        proof=item['verification']['registration'][part['slot']]
        width,height=proof['sourceSizeBeforeRotation'];p=part['placement']
        assert abs(p['width']/width-p['height']/height)<1e-7
        assert part['bone']==('torso' if part['slot']=='chest-accent' else 'head')
    mask=next(part for part in item['parts'] if part['slot']=='mask')['placement']
    assert abs(mask['x']+mask['width']/2-133)<1e-4
    assert mask['height']==84 and abs(mask['y']+mask['height']-101)<1e-4
ivory=m.load(m.PROD/'accessory-compiled/series03-ivory-gold-engraved-mask.json')
assert ivory['verification']['registration']['mask']['technicalSegmentationPolygon']
assert 'pointes' in ivory['collection']['fidelityNote']
`);
});

test("accessory --check leaves every output unchanged and rejects damaged art without repairing it or touching catalogues", () => {
  python(String.raw`
ident=m.IDS[0]
with tempfile.TemporaryDirectory() as directory:
    m.ROOT=Path(directory);m.PROD=m.ROOT/'production/user-variants-series03';m.PUBLIC=m.ROOT/'public/assets/user-variants'
    source=original_root/'production/user-variants-series03';layout=m.load(source/'layouts'/f'{ident}.json')
    for relative in ['reference-inventory.json','layouts/'+ident+'.json',layout['sourceKit'],layout['sourceReference']]:
        target=m.PROD/relative;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(source/relative,target)
    sentinel=m.ROOT/'app/game/data/userHunterVariants.json';sentinel.parent.mkdir(parents=True);sentinel.write_text('{"retained":"historical catalogue"}')
    m.build(ident)
    def snapshot():
        return {str(path.relative_to(m.ROOT)):(path.read_bytes(),path.stat().st_mtime_ns) for path in m.ROOT.rglob('*') if path.is_file()}
    before=snapshot();m.build(ident,check=True);assert snapshot()==before
    png=m.PUBLIC/ident/'mask.png';png.write_bytes(png.read_bytes()+b'damaged-proof')
    before=snapshot();rejects(lambda:m.build(ident,check=True),'Stale series03 accessory output');assert snapshot()==before
    assert sentinel.read_text()=='{"retained":"historical catalogue"}'
    reference=m.PROD/layout['sourceReference'];reference.write_bytes(reference.read_bytes()+b'damaged-reference')
    before=snapshot();rejects(lambda:m.build(ident,check=True),'Reference identity or native reference bytes changed');assert snapshot()==before
`);
});
