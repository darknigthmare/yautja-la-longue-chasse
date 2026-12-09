import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const bundle = await build({
  stdin: { contents: `
    export { producedArsenalRigPlacement, producedArsenalCasterRegistration,
      producedArsenalCasterShoulderBone } from "./app/game/producedArsenal.ts";
    export { transformPoint, multiplyAffine, HUNTER_RIG_BIND_POINTS } from "./app/game/hunterRig.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const header = String.raw`
import copy, importlib.util, json, shutil, tempfile
from contextlib import contextmanager
from pathlib import Path
from PIL import Image
spec=importlib.util.spec_from_file_location('series03_cannon_reflection', 'scripts/build-user-variants-series03-accessories.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
original_prod=m.PROD
ident='series03-bronze-engraved-equipment'

@contextmanager
def fixture():
    with tempfile.TemporaryDirectory() as directory:
        m.ROOT=Path(directory);m.PROD=m.ROOT/'production/user-variants-series03';m.PUBLIC=m.ROOT/'public/assets/user-variants'
        layout=m.load(original_prod/'layouts'/f'{ident}.json')
        for relative in ['reference-inventory.json',f'layouts/{ident}.json',layout['sourceKit'],layout['sourceReference'],layout['equippedStudyFile']]:
            target=m.PROD/relative;target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(original_prod/relative,target)
        yield layout
`;
function python(source) {
  return execFileSync("python3", ["-c", header + source], { cwd: root, encoding: "utf8", timeout: 30000 }).trim();
}
const identity = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

test("Exiled cannon reflection preserves every native RGBA pixel and the carried/active rest transform", () => {
  const { part, asset, proof, weaponProof } = JSON.parse(python(String.raw`
with fixture() as layout:
    source_files=[path for path in m.PROD.rglob('*') if path.is_file()]
    before={str(path):path.read_bytes() for path in source_files}
    m.build(ident)
    item=m.load(m.PROD/'accessory-compiled'/f'{ident}.json')
    gear=next(row for row in layout['gear'] if row['slot']=='backpack')
    definition=layout['weapons'][2]
    assert gear['crop']==definition['crop'] and gear.get('sourceFile',layout['sourceKit'])==definition.get('sourceFile',layout['sourceKit'])
    source=m.legacy.clean(Image.open(m.PROD/layout['sourceKit']),layout['alphaCutoff'])
    native,_=m.extract(source,definition)
    carried=Image.open(m.PUBLIC/ident/'backpack.png').convert('RGBA')
    active=Image.open(m.ROOT/'public/assets/produced-arsenal'/f'user-{ident}-weapon-3.png').convert('RGBA')
    assert carried.size==active.size==native.size
    assert active.tobytes()==native.tobytes(), 'The active source or its alpha was altered'
    # Check every pixel independently of PIL's transpose implementation.
    for y in range(native.height):
        for x in range(native.width):
            pixel=carried.getpixel((native.width-1-x,y))
            assert pixel==native.getpixel((x,y)), (x,y)
            if pixel[3]==0: assert pixel[:3]==(0,0,0)
    assert carried.getchannel('A').histogram()==native.getchannel('A').histogram()
    assert carried.getchannel('A').getextrema()==(0,255)
    part=next(row for row in item['parts'] if row['slot']=='backpack')
    asset=item['weaponAssets'][2];proof=item['verification']['registration']['backpack']
    assert part['carriedWeaponEntryId']==asset['id']==f'user-{ident}-weapon-3'
    assert proof['sourcePivotAfterReflection']==[gear['registration']['sourcePivot'][0]*native.width,gear['registration']['sourcePivot'][1]*native.height]
    assert proof['sourcePivotAfterRotation']==proof['sourcePivotAfterReflection']
    assert proof['sourceReflection']=={'flipX':True,'resampled':False,
        'pixelIndexAffine':{'a':-1,'b':0,'c':0,'d':1,'e':native.width-1,'f':0},
        'pivotCoordinateSpace':'continuous-image-edges'}
    assert abs(proof['uniformScale']-asset['registration']['longSideRigPx']/max(asset['bounds']['width'],asset['bounds']['height']))<1e-12
    assert all(Path(path).read_bytes()==data for path,data in before.items()), 'Native source or historical reference changed'
    print(json.dumps({'part':part,'asset':asset,'proof':proof,
        'weaponProof':item['verification']['registration']['weapon-3']}))
`));
  assert.equal(m.producedArsenalCasterShoulderBone(asset), "armFrontUpper");
  assert.equal(asset.registration.flipX, true);
  assert.deepEqual(proof.targetPivotRig, [161, 126]);
  const fit = m.producedArsenalRigPlacement(asset);
  assert.equal(weaponProof.uniformScale, 66 / 275);
  assert.equal(weaponProof.runtimeUniformScale, fit.scale);
  assert.equal(weaponProof.runtimeUniformScale, proof.uniformScale);
  assert.equal(weaponProof.uniformScaleConvention, "longSideRigPx / max(native canvas width, native canvas height)");
  assert.equal(weaponProof.runtimeUniformScaleConvention,
    "longSideRigPx / max(asset.bounds.width, asset.bounds.height); bounds use alpha >= 128");
  const attachment = m.producedArsenalCasterRegistration(asset, identity, identity);
  const activeTransform = m.multiplyAffine(attachment, fit.sourceToRig);
  const p = part.placement;
  for (const point of [asset.pivot, asset.muzzle, { x: 0.5, y: 0.5 },
    { x: asset.width - 0.5, y: asset.height - 0.5 }, { x: asset.width / 2, y: asset.height / 2 }]) {
    const active = m.transformPoint(activeTransform, point);
    const carried = { x: p.x + (asset.width - point.x) * p.width / asset.width,
      y: p.y + point.y * p.height / asset.height };
    assert.ok(Math.abs(carried.x - active.x) < 1e-5, `Cannon X jumps at ${JSON.stringify(point)}`);
    assert.ok(Math.abs(carried.y - active.y) < 1e-5, `Cannon Y jumps at ${JSON.stringify(point)}`);
  }
  assert.deepEqual(m.transformPoint(activeTransform, asset.pivot), m.HUNTER_RIG_BIND_POINTS.armFrontUpper);
});

test("accessory reflection accepts only a boolean before any export can change", () => {
  assert.equal(python(String.raw`
with fixture() as original:
    layout_path=m.PROD/'layouts'/f'{ident}.json'
    for invalid in [0,1,'true',None,[],{}]:
        layout=copy.deepcopy(original)
        next(gear for gear in layout['gear'] if gear['slot']=='backpack')['flipX']=invalid
        layout_path.write_text(json.dumps(layout))
        before={str(path):path.read_bytes() for path in m.ROOT.rglob('*') if path.is_file()}
        try: m.build(ident)
        except ValueError as error: assert 'Invalid native accessory reflection' in str(error),str(error)
        else: raise AssertionError('Invalid reflection was admitted: '+repr(invalid))
        assert {str(path):path.read_bytes() for path in m.ROOT.rglob('*') if path.is_file()}==before
`), "");
});
