import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
test("five carried cannon proofs preserve their anatomy and validate exact links, native ratios and declared directional reflections", () => {
  const result = execFileSync("python3", ["-c", String.raw`
import copy, importlib.util, json
from pathlib import Path
from PIL import Image, ImageChops
spec=importlib.util.spec_from_file_location('carried_pipeline','scripts/build-user-variants-series03.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
ids=['series03-cyber-jawmask','series03-grey-red-chain','series03-dark-plated-red-eyes','series03-narin-twin-cannon']
count=0
for ident in ids:
    layout=m.load(m.PROD/'layouts'/f'{ident}.json');item=m.load(m.PROD/'compiled'/f'{ident}.json')
    m.validate_character(item,ident)
    assert item['verification']['bodyPartCount']==15 and item['verification']['bodyReconstructionMaxRGBAError']==0
    kit=m.legacy.clean(Image.open(m.PROD/'generated'/f'{ident}-kit.png'),layout.get('alphaCutoff',16))
    for gear in layout['gear']:
        if 'carriedWeaponEntryId' not in gear: continue
        count+=1
        part=next(p for p in item['parts'] if p['slot']==gear['slot'])
        assert part['carriedWeaponEntryId']==gear['carriedWeaponEntryId']
        weapon=next(w for w in item['weapons'] if w['id']==part['carriedWeaponEntryId'])
        assert weapon['binding']=={'kind':'weapon','id':'plasma-caster'}
        source,bounds=m.legacy.crop(kit,gear['crop'],primary=not gear.get('keepDisconnected',False),polygon=gear.get('polygon'))
        expected=source.crop(bounds)
        if gear.get('flipX'): expected=expected.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        actual=Image.open(m.ROOT/('public'+part['src'])).convert('RGBA')
        assert actual.size==expected.size and actual.tobytes()==expected.tobytes(),ident
        p=part['placement'];assert abs(p['width']/actual.width-p['height']/actual.height)<1e-7
        broken=copy.deepcopy(item)
        next(p for p in broken['parts'] if p['id']==part['id'])['carriedWeaponEntryId']='user-series03-not-this-owner-weapon-1'
        try: m.validate_character(broken,ident)
        except ValueError as error: assert 'Invalid explicit carried cannon link' in str(error)
        else: raise AssertionError('A foreign undeclared link must fail')
assert count==5
narin=m.load(m.PROD/'compiled/series03-narin-twin-cannon.json')
assert narin['weaponAssets'][0]['registration']['shoulderBone']=='armBackUpper'
assert 'shoulderBone' not in narin['weaponAssets'][1]['registration']
bad=copy.deepcopy(narin);bad['weaponAssets'][0]['registration']['shoulderBone']='handBack'
try: m.arsenal_sources.validate_compiled_weapon_records(bad['variant'],bad)
except ValueError as error: assert 'Invalid user-variant cannon shoulder' in str(error)
else: raise AssertionError('Invalid cannon bones must fail')
`], { cwd: root, encoding: "utf8", timeout: 30000 });
  assert.equal(result.trim(), "");
});
