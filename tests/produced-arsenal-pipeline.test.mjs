import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const setup = `
import copy, hashlib, importlib.util, json, pathlib, struct, tempfile, zlib
root = pathlib.Path.cwd()
spec = importlib.util.spec_from_file_location('builder', root / 'scripts/build-produced-arsenal-manifest.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
inventory = json.loads((root / 'production/arsenal-lot07/inventory.json').read_text())
assets = json.loads((root / 'production/arsenal-lot07/native-assets.json').read_text())
def rejects(action, fragment):
    try: action()
    except ValueError as error:
        assert fragment in str(error), str(error)
    else: raise AssertionError('Expected validation failure: ' + fragment)
`;
function python(script) {
  const result = spawnSync("python3", ["-c", setup + script], { cwd: root, encoding: "utf8", timeout: 60000 });
  assert.equal(result.status, 0, `${result.error ?? ""}\n${result.stdout}\n${result.stderr}`);
}

test("the repository sources regenerate the exact runtime catalogue and verify every native PNG", (t) => {
  const result = spawnSync("python3", ["scripts/build-produced-arsenal-manifest.py", "--check"], {
    // The complete catalogue now verifies 244 native PNGs with the stdlib decoder.
    cwd: root, encoding: "utf8", timeout: 180000,
  });
  assert.equal(result.status, 0, `${result.error ?? ""}\n${result.stdout}\n${result.stderr}`);
  const report = JSON.parse(result.stdout);
  const installed = JSON.parse(readFileSync(new URL("../app/game/data/producedArsenal.json", import.meta.url), "utf8"));
  assert.equal(report.entries, installed.entries.length, "every installed identity survives reconstruction");
  assert.equal(report.assets, installed.assets.length, "every installed native image remains registered");
  assert.equal(report.verifiedHuntSupportRecords, 3);
  assert.equal(report.assets, report.verifiedPngFiles);
  assert.equal(report.assets, report.boundVisuals + report.auxiliaryAssets);
  assert.equal(report.checked, true);
  t.diagnostic(JSON.stringify(report));
});

test("a standard rebuild composes variants, modular weapons and hunt support without losing any historical entry", () => {
  python(`
baseline = m.build(inventory, assets)
result = m.build_runtime_catalogue(inventory, assets)
installed = json.loads((root / 'app/game/data/producedArsenal.json').read_text())
assert result == installed
for field in ('entries', 'assets'):
    rebuilt = {row['id']:row for row in result[field]}
    for row in baseline[field]:
        calibrated = {'emissary2-rifle-packout-view-neca':{'x':548,'y':32}, 'jungle-plasmacaster-barrel':{'x':170,'y':505}, 'boar-removable-shoulder-cannon-neca':{'x':128,'y':313}}
        expected = {**row, 'muzzle':calibrated[row['id']]} if field == 'assets' and row['id'] in calibrated else row
        assert rebuilt[row['id']] == expected
    assert [row['id'] for row in result[field]] == [row['id'] for row in installed[field]]
assert result == m.build_runtime_catalogue(inventory, assets)
assert all(not entry['id'].startswith('user-ref') for entry in baseline['entries'])
source_paths = sorted((root / 'production').glob('user-variants-*/compiled/*.json')) + sorted((root / 'production').glob('user-variants-*/accessory-compiled/*.json')) + sorted((root / 'production').glob('user-body-observations-*/*/compiled/*.json'))
compiled = [json.loads(path.read_text()) for path in source_paths]
assert compiled
assert {entry['id']:entry for entry in result['entries'] if entry['id'].startswith('user-')} == {entry['id']:entry for item in compiled for entry in item['weapons']}
assert {asset['id']:asset for asset in result['assets'] if asset['id'].startswith('user-')} == {asset['id']:asset for item in compiled for asset in item['weaponAssets']}
`);
});

test("support source receipts rebuild exactly three identities without trusting installed runtime values", () => {
  python(`
bindings = json.loads((root / 'production/hunt-support-v1/arsenal-bindings.json').read_text())
source = json.loads((root / 'app/game/data/huntSupportArtV1.json').read_text())
ids = {'clan-wing-scout-original', 'wolf-trace-syringe', 'wolf-cleaner'}
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary)
    receipt = fixture / 'app/game/data/huntSupportArtV1.json'; receipt.parent.mkdir(parents=True)
    metadata = fixture / 'production/hunt-support-v1/arsenal-bindings.json'; metadata.parent.mkdir(parents=True)
    metadata.write_text(json.dumps(bindings)); receipt.write_text(json.dumps(source))
    for spec in bindings['entries']:
        image = next(row for row in source['assets'] if row['id'] == spec['sourceAssetId'])
        native = fixture / 'public' / image['src'].lstrip('/'); native.parent.mkdir(parents=True, exist_ok=True)
        native.write_bytes((root / 'public' / image['src'].lstrip('/')).read_bytes())
    empty = {'assets':[], 'entries':[]}
    rebuilt = m.include_hunt_support_arsenal(empty, fixture)
    assert {row['id'] for row in rebuilt['entries']} == ids
    assert {row['id'] for row in rebuilt['assets']} == ids
    assert all(row['boundsAlphaMinimum'] == 9 for row in rebuilt['assets'])
    assert m.include_hunt_support_arsenal(empty, fixture) == rebuilt
    installed = fixture / 'app/game/data/producedArsenal.json'
    corrupt = copy.deepcopy(rebuilt)
    corrupt['entries'][0]['label'] = 'corrupt runtime label'
    corrupt['assets'][0]['pivot'] = {'x':0, 'y':0}
    corrupt['entries'].reverse(); corrupt['assets'].reverse()
    installed.write_text(json.dumps(corrupt))
    restored = m.include_hunt_support_arsenal(empty, fixture)
    for field in ('entries', 'assets'):
        assert [row['id'] for row in restored[field]] == [row['id'] for row in corrupt[field]]
        assert {row['id']:row for row in restored[field]} == {row['id']:row for row in rebuilt[field]}
    assert installed.read_text() == json.dumps(corrupt), 'composition must not rewrite installed data'
    baseline = m.build(inventory, assets)
    combined = m.include_hunt_support_arsenal(baseline, fixture)
    for field in ('assets', 'entries'):
        assert all(row in combined[field] for row in baseline[field]), 'historical source records stay identical'
    assert empty == {'assets':[], 'entries':[]}
    rejects(lambda: m.include_hunt_support_arsenal(rebuilt, fixture), 'Duplicate hunt-support')
    receipt.unlink()
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'Missing hunt-support production source')
    bad = copy.deepcopy(source); bad['schemaVersion'] = 99; receipt.write_text(json.dumps(bad))
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'Invalid hunt-support production source')
    bad = copy.deepcopy(source); bad['assets'].append(copy.deepcopy(bad['assets'][0])); receipt.write_text(json.dumps(bad))
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'Duplicate hunt-support source image')
    bad = copy.deepcopy(source)
    next(row for row in bad['assets'] if row['id'] == 'wolf-cleaner')['boundsAlphaThreshold'] = True
    receipt.write_text(json.dumps(bad))
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'source image or bounds contract')
    receipt.write_text(json.dumps(source))
    bad = copy.deepcopy(bindings); bad['entries'][0]['binding']['id'] = 'plasma-caster'; metadata.write_text(json.dumps(bad))
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'identity or binding')
    bad = copy.deepcopy(bindings); bad['entries'][0]['registration']['rotationDegrees'] = False; metadata.write_text(json.dumps(bad))
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'identity or binding')
    bad = copy.deepcopy(bindings); bad['entries'].pop(); metadata.write_text(json.dumps(bad))
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'identity set')
    bad = copy.deepcopy(bindings); bad['entries'].append(copy.deepcopy(bad['entries'][0])); metadata.write_text(json.dumps(bad))
    rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'Duplicate hunt-support binding')
    metadata.write_text(json.dumps(bindings))
    for key, value in [('artStatus', 'validated'), ('canonicalFidelity', 'certified-1-to-1')]:
        bad = copy.deepcopy(source)
        next(row for row in bad['assets'] if row['id'] == 'wolf-cleaner')[key] = value
        receipt.write_text(json.dumps(bad))
        rejects(lambda: m.include_hunt_support_arsenal(empty, fixture), 'source image or bounds contract')
`);
});

test("caster mouth calibration is additive, reproducible and bound to the exact native image", () => {
  python(`
baseline = m.build(inventory, assets)
before = copy.deepcopy(baseline)
source = json.loads((root / 'production/plasmacaster-v2/muzzle-registration.json').read_text())
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary)
    target = fixture / 'production/plasmacaster-v2/muzzle-registration.json'
    target.parent.mkdir(parents=True)
    target.write_text(json.dumps(source))
    result = m.include_caster_muzzle_registration_v2(baseline, fixture)
    assert baseline == before
    assert result['entries'] == baseline['entries']
    calibrated = {row['assetId']:row['muzzle'] for row in source['muzzles']}
    # Jungle keeps the mouth measured by V258 on main; this source owns only Boar.
    assert calibrated == {'boar-removable-shoulder-cannon-neca':{'x':128,'y':313}}
    for old, new in zip(baseline['assets'], result['assets']):
        assert new == ({**old,'muzzle':calibrated[old['id']]} if old['id'] in calibrated else old)
    assert m.include_caster_muzzle_registration_v2(result, fixture) == result
    for key, value in [('sourceSha256','0'*64), ('sourceDimensions',[1,1]), ('assetId','unknown-caster')]:
        bad = copy.deepcopy(source); bad['muzzles'][0][key] = value; target.write_text(json.dumps(bad))
        rejects(lambda: m.include_caster_muzzle_registration_v2(baseline, fixture), 'source identity differs')
    for point in [{'x':True,'y':512}, {'x':-1,'y':512}, {'x':source['muzzles'][0]['sourceDimensions'][0],'y':313}, {'x':128,'y':float('nan')}]:
        bad = copy.deepcopy(source); bad['muzzles'][0]['muzzle'] = point; target.write_text(json.dumps(bad))
        rejects(lambda: m.include_caster_muzzle_registration_v2(baseline, fixture), 'Invalid or conflicting caster muzzle')
    target.write_text(json.dumps(source))
    conflict = copy.deepcopy(result)
    next(row for row in conflict['assets'] if row['id'] == 'boar-removable-shoulder-cannon-neca')['muzzle'] = {'x':0,'y':0}
    rejects(lambda: m.include_caster_muzzle_registration_v2(conflict, fixture), 'Invalid or conflicting caster muzzle')
    # The superseded #330 Jungle value cannot silently replace the V258 measurement.
    jungle = next(row for row in baseline['assets'] if row['id'] == 'jungle-plasmacaster-barrel')
    superseded = copy.deepcopy(source)
    superseded['muzzles'].append({'assetId':jungle['id'], 'sourceSha256':jungle['sha256'], 'sourceDimensions':[jungle['width'], jungle['height']], 'muzzle':{'x':171,'y':512}})
    target.write_text(json.dumps(superseded))
    measured = m.include_muzzle_calibration_v258(baseline)
    rejects(lambda: m.include_caster_muzzle_registration_v2(measured, fixture), 'Invalid or conflicting caster muzzle')
`);
});

test("support bounds use alpha greater than eight without changing historical alpha128 or positive-pixel counts", () => {
  python(`
def chunk(kind, payload):
    return struct.pack('>I', len(payload)) + kind + payload + struct.pack('>I', zlib.crc32(kind + payload) & 0xffffffff)
row = bytes([0]) + b''.join(bytes([20, 40, 60, alpha]) for alpha in [0, 8, 9, 127, 128, 255])
png = bytes([137,80,78,71,13,10,26,10]) + chunk(b'IHDR', struct.pack('>IIBBBBB', 6, 1, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(row)) + chunk(b'IEND', b'')
historical = m.png_alpha_summary(png, include_legacy_stats=True)
support = m.png_alpha_summary(png, include_legacy_stats=True, bounds_alpha_min=9)
assert historical['bounds'] == {'x':4, 'y':0, 'width':2, 'height':1}
assert support['bounds'] == {'x':2, 'y':0, 'width':4, 'height':1}
assert historical['alpha128Pixels'] == support['alpha128Pixels'] == 2
assert historical['visiblePixels'] == support['visiblePixels'] == 5
assert historical['transparentPixels'] == support['transparentPixels'] == 1
assert historical['alphaPositiveBounds'] == support['alphaPositiveBounds'] == [1,0,6,1]
for invalid in [True, 0, 256, 9.0]:
    rejects(lambda: m.png_alpha_summary(png, bounds_alpha_min=invalid), 'Invalid native bounds alpha minimum')
`);
});

test("the retained support handoff is a generated receipt and rejects divergent bounds, bindings or fidelity", () => {
  python(`
rebuilt = m.include_hunt_support_arsenal({'assets':[], 'entries':[]})
expected = m.hunt_support_receipt(rebuilt)
retained = json.loads((root / 'production/hunt-support-v1/compiled-arsenal.json').read_text())
assert retained == expected
assert all(row['boundsAlphaMinimum'] == 9 for row in retained['assets'])
with tempfile.TemporaryDirectory() as temporary:
    receipt = pathlib.Path(temporary) / 'compiled-arsenal.json'
    rejects(lambda: m.verify_hunt_support_receipt(rebuilt, receipt), 'Hunt-support receipt is stale')
    receipt.write_text(json.dumps(expected, ensure_ascii=False, indent=2) + '\\n')
    assert m.verify_hunt_support_receipt(rebuilt, receipt) == {'verifiedHuntSupportRecords':3}
    for field, key, value in [('assets', 'boundsAlphaMinimum', 128), ('assets', 'canonicalFidelity', 'certified-1-to-1'),
                              ('entries', 'binding', {'kind':'weapon', 'id':'plasma-caster'}),
                              ('entries', 'balanceSource', 'official-canon')]:
        bad = copy.deepcopy(expected); bad[field][0][key] = value
        receipt.write_text(json.dumps(bad, ensure_ascii=False, indent=2) + '\\n')
        before = receipt.read_bytes()
        rejects(lambda: m.verify_hunt_support_receipt(rebuilt, receipt), 'Hunt-support receipt is stale')
        assert receipt.read_bytes() == before
    for field in ('assets', 'entries'):
        bad = copy.deepcopy(expected); bad[field].pop()
        receipt.write_text(json.dumps(bad, ensure_ascii=False, indent=2) + '\\n')
        rejects(lambda: m.verify_hunt_support_receipt(rebuilt, receipt), 'Hunt-support receipt is stale')
`);
});

test("the actual check command rejects a stale support catalogue or receipt without overwriting either", () => {
  python(`
import subprocess, sys
with tempfile.TemporaryDirectory() as temporary:
    output = pathlib.Path(temporary) / 'producedArsenal.json'
    receipt = pathlib.Path(temporary) / 'compiled-arsenal.json'
    installed = (root / 'app/game/data/producedArsenal.json').read_text()
    retained = (root / 'production/hunt-support-v1/compiled-arsenal.json').read_text()
    stale = json.loads(installed)
    next(entry for entry in stale['entries'] if entry['id'] == 'wolf-cleaner')['label'] = 'outdated handoff'
    output.write_text(json.dumps(stale, ensure_ascii=False, indent=2) + '\\n')
    receipt.write_text(retained)
    for target, expected_error in [('catalogue', 'Runtime catalogue is stale'), ('receipt', 'Hunt-support receipt is stale')]:
        if target == 'receipt':
            output.write_text(installed)
            stale_receipt = json.loads(retained); stale_receipt['assets'][0]['boundsAlphaMinimum'] = 128
            receipt.write_text(json.dumps(stale_receipt, ensure_ascii=False, indent=2) + '\\n')
        before = (output.read_bytes(), receipt.read_bytes())
        check = subprocess.run([sys.executable, 'scripts/build-produced-arsenal-manifest.py', '--check', '--out', str(output),
                                '--support-receipt', str(receipt)], cwd=root, capture_output=True, text=True, timeout=60)
        assert check.returncode == 1, check.stdout + check.stderr
        assert expected_error in check.stderr, check.stderr
        assert (output.read_bytes(), receipt.read_bytes()) == before
        assert (root / 'app/game/data/producedArsenal.json').read_text() == installed
        assert (root / 'production/hunt-support-v1/compiled-arsenal.json').read_text() == retained
`);
});

test("an explicit alternate appearance preserves every old model and rejects a wrong source, component or firing axis", () => {
  python(`
baseline = m.build(inventory, assets)
result = m.include_explicit_view_models_v251(baseline)
old_models = {row['id']:row for row in baseline['entries']}
new_models = {row['id']:row for row in result['entries']}
assert all(new_models[ident] == row for ident,row in old_models.items())
assert set(new_models) - set(old_models) == {'emissary2-neca-rifle-view'}
assert new_models['emissary2-neca-rifle-view']['binding'] == {'kind':'weapon','id':'rifle'}
assert new_models['emissary-neca-rifle']['defaultAssetId'] == 'emissary1-rifle-packout-view-neca'
sources = json.loads((root / 'production/arsenal-v251/explicit-view-models.json').read_text())
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary); path = fixture / 'production/arsenal-v251/explicit-view-models.json'
    path.parent.mkdir(parents=True)
    def write(value): path.write_text(json.dumps(value))
    for key,value,fragment in [
        ('sourceAssetSha256','0'*64,'source identity'),
        ('sourceReferenceId','unrelated-reference','source identity'),
        ('sourcePivot',{'x':0,'y':0},'historical grip'),
        ('sourceMuzzle',None,'source muzzle'),
        ('sourceMuzzle',{'x':548,'y':2000},'source muzzle'),
        ('sourceForwardAxis',{'x':0,'y':1},'firing axis'),
        ('id','emissary-neca-rifle','colliding'),
    ]:
        bad = copy.deepcopy(sources); bad['models'][0][key] = value; write(bad)
        rejects(lambda: m.include_explicit_view_models_v251(baseline,fixture),fragment)
    write(sources)
    for role in ['sheath','effect','support','component']:
        bad = copy.deepcopy(baseline)
        model = next(row for row in bad['entries'] if row['id'] == 'emissary-neca-rifle')
        model['visuals'][1]['role'] = role
        rejects(lambda: m.include_explicit_view_models_v251(bad,fixture),'not a component')
assert baseline == m.build(inventory, assets), 'Supplement does not mutate historical inputs'
`);
});

test("observation bodies can reuse an existing exact weapon without duplicate records or an unknown reference", () => {
  python(`
baseline = m.build(inventory,assets)
source = json.loads((root / 'production/user-body-observations-20261208/hornhead/compiled/observations-hornhead.json').read_text())
assert source['variant']['weaponEntryIds'] == ['hornhead-champion-sword-neca']
assert source['weapons'] == []
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary)
    runtime = fixture / 'app/game/data/userHunterVariants.json'; runtime.parent.mkdir(parents=True)
    runtime.write_text(json.dumps({'schemaVersion':1,'variants':[source['variant']]}))
    compiled = fixture / 'production/user-body-observations-test/hornhead/compiled/observations-hornhead.json'
    compiled.parent.mkdir(parents=True); compiled.write_text(json.dumps(source))
    rebuilt = m.include_user_variant_arsenal(baseline,fixture)
    assert rebuilt['entries'] == baseline['entries']
    assert rebuilt['assets'] == baseline['assets']
    missing = copy.deepcopy(baseline)
    missing['entries'] = [row for row in missing['entries'] if row['id'] != 'hornhead-champion-sword-neca']
    rejects(lambda: m.include_user_variant_arsenal(missing,fixture),'weapon links differ')
`);
});

test("independent variant series require all compiled sources and preserve only installed ordering, never stale values", () => {
  python(`
baseline = m.build(inventory, assets)
old = json.loads((root / 'production/user-variants-20261205/compiled/ref06-polearm-partner.json').read_text())
new = json.loads((root / 'production/user-variants-series02/compiled/series02-bronze-archer.json').read_text())
third = json.loads((root / 'production/user-variants-series03/compiled/series03-black-panther-horned-leader.json').read_text())
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary)
    runtime = fixture / 'app/game/data/userHunterVariants.json'
    runtime.parent.mkdir(parents=True)
    runtime.write_text(json.dumps({'schemaVersion':1,'variants':[old['variant'],new['variant'],third['variant']]}))
    sources = []
    for directory, source in [('user-variants-20261205',old),('user-variants-series02',new),('user-variants-series03',third)]:
        path = fixture / 'production' / directory / 'compiled' / (source['variant']['id']+'.json')
        path.parent.mkdir(parents=True); path.write_text(json.dumps(source)); sources.append(path)
    rebuilt = m.include_user_variant_arsenal(baseline, fixture)
    assert all(entry in rebuilt['entries'] for entry in old['weapons']+new['weapons']+third['weapons'])
    assert all(image in rebuilt['assets'] for image in old['weaponAssets']+new['weaponAssets']+third['weaponAssets'])
    sources[2].unlink()
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'Missing compiled user variants')
    sources[2].write_text(json.dumps(third))
    sources[1].unlink()
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'Missing compiled user variants')
    sources[1].write_text(json.dumps(new))
    duplicate = sources[1].with_name(sources[0].name); duplicate.write_text(json.dumps(old))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'Invalid compiled user-variant identity')
    duplicate.unlink()
    installed = fixture / 'app/game/data/producedArsenal.json'
    stale = copy.deepcopy(rebuilt)
    stale['entries'].reverse(); stale['assets'].reverse()
    stale['entries'][0]['label'] = 'corrupted installed value'
    installed.write_text(json.dumps(stale))
    restored = m.include_user_variant_arsenal(baseline, fixture)
    for field in ('entries','assets'):
        assert [row['id'] for row in restored[field]] == [row['id'] for row in stale[field]]
        assert {row['id']:row for row in restored[field]} == {row['id']:row for row in rebuilt[field]}
    assert restored != stale, 'Exact freshness comparison must reject the corrupted installed value'
    runtime.unlink()
    for path in sources: path.unlink()
    installed.write_text(json.dumps({'entries':new['weapons'],'assets':new['weaponAssets']}))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'refusing to discard existing weapons')
`);
});

test("missing variant sources, orphan weapons and conflicting identities fail before a rebuild can erase them", () => {
  python(`
baseline = m.build(inventory, assets)
source = json.loads((root / 'production/user-variants-20261205/compiled/ref06-polearm-partner.json').read_text())
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary)
    assert m.include_user_variant_arsenal(baseline, fixture) is baseline
    target = fixture / 'app/game/data/userHunterVariants.json'
    target.parent.mkdir(parents=True)
    target.write_text(json.dumps({'schemaVersion':1,'variants':[source['variant']]}))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'Missing installed user-variant')
    compiled = fixture / 'production/user-variants-20261205/compiled/ref06-polearm-partner.json'
    compiled.parent.mkdir(parents=True)
    compiled.write_text(json.dumps(source))
    result = m.include_user_variant_arsenal(baseline, fixture)
    assert result['entries'][-len(source['weapons']):] == source['weapons']
    assert result['assets'][-len(source['weaponAssets']):] == source['weaponAssets']
    bad = copy.deepcopy(source); bad['weapons'][0]['binding']['id'] = 'unimplemented-family'
    compiled.write_text(json.dumps(bad))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'Invalid user-variant weapon binding')
    bad = copy.deepcopy(source); bad['weaponAssets'][-1].pop('muzzle')
    compiled.write_text(json.dumps(bad))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'source muzzle')
    bad = copy.deepcopy(source); bad['weapons'].pop()
    compiled.write_text(json.dumps(bad))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'weapon links differ')
    bad = copy.deepcopy(source); bad['weaponAssets'][0]['registration']['anchor'] = 'shoulder-cannon'
    compiled.write_text(json.dumps(bad))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'weapon anchor')
    compiled.write_text(json.dumps(source))
    collision = copy.deepcopy(baseline); collision['entries'].append(copy.deepcopy(source['weapons'][0]))
    rejects(lambda: m.include_user_variant_arsenal(collision, fixture), 'Duplicate arsenal entry')
    target.write_text(json.dumps({'schemaVersion':1,'variants':[source['variant'],{'id':'ref-missing'}]}))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'Missing compiled user variants')
    target.unlink(); compiled.unlink()
    (fixture / 'app/game/data/producedArsenal.json').write_text(json.dumps(result))
    rejects(lambda: m.include_user_variant_arsenal(baseline, fixture), 'refusing to discard existing weapons')
`);
});

test("missing, duplicate and unassigned produced images stop the build instead of silently vanishing", () => {
  python(`
bad = copy.deepcopy(assets); bad['assets'].append(copy.deepcopy(bad['assets'][0]))
rejects(lambda: m.build(inventory, bad), 'Duplicate asset id')
bad = copy.deepcopy(inventory); bad['catalogue_groups'][0]['preferred_asset_ids'].append('missing-native-image')
rejects(lambda: m.build(bad, assets), 'Missing preferred asset')
bad = copy.deepcopy(inventory); bad['catalogue_groups'].append(copy.deepcopy(bad['catalogue_groups'][0]))
rejects(lambda: m.build(bad, assets), 'Duplicate catalogue group')
bad = copy.deepcopy(inventory)
group = next(group for group in bad['catalogue_groups'] if group['id'] == 'warrior-flail-neca')
bad['catalogue_groups'].remove(group)
rejects(lambda: m.build(bad, assets), 'exactly one production group')
`);
});

test("an unmapped gameplay family or an image relabelled as an auxiliary cannot hide a weapon", () => {
  python(`
bad = copy.deepcopy(assets)
weapon = next(asset for asset in bad['assets'] if asset['assetId'] == 'warrior-flail-neca-r2')
weapon['functional_family'] = 'unimplemented-family'
rejects(lambda: m.build(inventory, bad), 'No gameplay family')
bad = copy.deepcopy(inventory)
group = next(group for group in bad['catalogue_groups'] if group['id'] == 'warrior-flail-neca')
group['classification'] = 'reference-only'
rejects(lambda: m.build(bad, assets), 'cannot be hidden')
bad = copy.deepcopy(assets)
weapon = next(asset for asset in bad['assets'] if asset['assetId'] == 'warrior-flail-neca-r2')
weapon['src'] = '../../outside.png'
rejects(lambda: m.build(inventory, bad), 'Invalid asset path')
`);
});

test("all rendered firearm models require a finite native launch point inside their source image", () => {
  python(`
result = m.build(inventory, assets)
ids = [entry['defaultAssetId'] for entry in result['entries'] if entry['binding']['id'] in ('rifle','energy-rifle','spear-gun','wrist-cannon')]
assert len(ids) == 8
for asset_id in ids:
    for value in [None, {'x':-1,'y':20}, {'x':248,'y':float('nan')}, {'x':248,'y':99999}]:
        bad = copy.deepcopy(assets)
        asset = next(asset for asset in bad['assets'] if asset['assetId'] == asset_id)
        asset['sourceMuzzle'] = value
        rejects(lambda: m.build(inventory, bad), 'source muzzle')
cannon = next(asset for asset in result['assets'] if asset['id'] == 'assassin-wrist-cannon-neca')
assert cannon['registration']['anchor'] == 'wrist-cannon'
assert cannon['muzzle'] == {'x':248,'y':272}
`);
});

test("PNG alpha is decoded for all five scanline filters and opaque or empty cutouts are rejected", () => {
  python(`
def chunk(kind, payload):
    return struct.pack('>I', len(payload)) + kind + payload + struct.pack('>I', zlib.crc32(kind + payload) & 0xFFFFFFFF)
def make_png(rows, filter_kind):
    width = len(rows[0]) // 4; previous = bytes(width * 4); compressed = bytearray()
    for row in rows:
        encoded = bytearray(); compressed.append(filter_kind)
        for x, value in enumerate(row):
            a, b, c = (row[x - 4] if x >= 4 else 0), previous[x], (previous[x - 4] if x >= 4 else 0)
            if filter_kind == 0: predictor = 0
            elif filter_kind == 1: predictor = a
            elif filter_kind == 2: predictor = b
            elif filter_kind == 3: predictor = (a + b) // 2
            else:
                p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                predictor = a if pa <= pb and pa <= pc else b if pb <= pc else c
            encoded.append((value - predictor) & 255)
        compressed.extend(encoded); previous = row
    return b'\\x89PNG\\r\\n\\x1a\\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, len(rows), 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(compressed)) + chunk(b'IEND', b'')
rows = [bytes([4,8,12,0, 15,21,30,128, 99,23,41,255, 54,40,67,0]), bytes([43,22,32,0, 98,75,43,64, 87,92,12,255, 3,42,10,0])]
for filter_kind in range(5):
    summary = m.png_alpha_summary(make_png(rows, filter_kind))
    assert summary == {'width':4,'height':2,'alpha128Pixels':3,'bounds':{'x':1,'y':0,'width':2,'height':2}}, summary
rejects(lambda: m.png_alpha_summary(make_png([bytes([0,0,0,255]*2)], 0)), 'transparent background')
rejects(lambda: m.png_alpha_summary(make_png([bytes([0,0,0,0]*2)], 0)), 'visible pixels')
`);
});

test("an extra PNG, altered bytes or a symlink is rejected before publication", () => {
  python(`
result = m.build(inventory, assets); asset = copy.deepcopy(result['assets'][0])
native = (root / 'public' / asset['src'].lstrip('/')).read_bytes()
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary); directory = fixture / 'public/assets/produced-arsenal'; directory.mkdir(parents=True)
    filename = directory / (asset['id'] + '.png'); filename.write_bytes(native)
    single = {'assets':[asset]}
    unexpected = directory / 'forgotten-produced-model.png'; unexpected.write_bytes(native)
    rejects(lambda: m.verify_native_files(single, fixture), 'unregistered=')
    unexpected.unlink(); filename.write_bytes(native + b'changed')
    rejects(lambda: m.verify_native_files(single, fixture), 'byte integrity')
    filename.unlink(); filename.symlink_to(root / 'public' / asset['src'].lstrip('/'))
    rejects(lambda: m.verify_native_files(single, fixture), 'not a symlink')
`);
});

test("retained generation handoffs cannot omit an equipment binding or promote an incomplete component", () => {
  python(`
result = m.build(inventory, assets)
asset = next(asset for asset in result['assets'] if asset['id'] == 'warrior-flail-neca-r2')
handoff = {'id':asset['id'], 'targetEntryId':'warrior-flail-neca',
    'assetPath':'public' + asset['src'], 'sha256':asset['sha256'], 'bytes':asset['bytes'],
    'dimensions':[asset['width'],asset['height']]}
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary); directory = fixture / 'production/produced-arsenal'; directory.mkdir(parents=True)
    rejects(lambda: m.verify_generation_handoffs(result, fixture), 'Missing retained generation handoffs')
    path = directory / 'lot-test-generated-review.json'
    def write(image): path.write_text(json.dumps({'schemaVersion':1,'images':[image]}))
    write(handoff)
    assert m.verify_generation_handoffs(result, fixture) == {'generationReviewFiles':1,'retainedGenerationImagesVerified':1}
    bad = copy.deepcopy(handoff); bad['targetEntryId'] = 'unregistered-weapon'; write(bad)
    rejects(lambda: m.verify_generation_handoffs(result, fixture), 'absent from arsenal')
    bad = copy.deepcopy(handoff); bad['sha256'] = '0' * 64; write(bad)
    rejects(lambda: m.verify_generation_handoffs(result, fixture), 'metadata differs')
    bad = copy.deepcopy(handoff); bad['targetEntryId'] = 'feral-combistick'; write(bad)
    rejects(lambda: m.verify_generation_handoffs(result, fixture), 'not linked to its equipment')
    bad = copy.deepcopy(handoff); bad['runtimeRecommendation'] = {'useAsDefaultCompleteWeapon':False}; write(bad)
    rejects(lambda: m.verify_generation_handoffs(result, fixture), 'Incomplete component')
    bad = copy.deepcopy(handoff); bad['runtimeRecommendation'] = None; write(bad)
    rejects(lambda: m.verify_generation_handoffs(result, fixture), 'Invalid runtime recommendation')
`);
});
