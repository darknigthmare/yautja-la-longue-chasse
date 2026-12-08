import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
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

test("the repository sources regenerate the exact runtime catalogue and verify every native PNG", () => {
  const result = spawnSync("python3", ["scripts/build-produced-arsenal-manifest.py", "--check"], {
    // This decodes and checks every native alpha plane; 243 images can take
    // over a minute on a shared runner even though the check remains read-only.
    cwd: root, encoding: "utf8", timeout: 120000,
  });
  assert.equal(result.status, 0, `${result.error ?? ""}\n${result.stdout}\n${result.stderr}`);
  const report = JSON.parse(result.stdout);
  assert.equal(report.entries, 222, "rebuilding must retain every installed identity, including the three support additions");
  assert.equal(report.assets, 243, "all installed native images must remain registered");
  assert.equal(report.assets, report.verifiedPngFiles);
  assert.equal(report.assets, report.boundVisuals + report.auxiliaryAssets);
  assert.equal(report.checked, true);
});

test("a standard rebuild preserves compiled variant weapons and every historical entry exactly", () => {
  python(`
baseline = m.build(inventory, assets)
result = m.include_hunt_support_arsenal(m.include_modular_weapon_arsenal(m.include_user_variant_arsenal(baseline)))
installed = json.loads((root / 'app/game/data/producedArsenal.json').read_text())
assert result == installed
for field in ('entries', 'assets'):
    rebuilt = {row['id']:row for row in result[field]}
    assert all(rebuilt[row['id']] == row for row in baseline[field])
    assert [row['id'] for row in result[field]] == [row['id'] for row in installed[field]]
assert len(result['entries']) == 222 and len(result['assets']) == 243
assert result == m.include_hunt_support_arsenal(m.include_modular_weapon_arsenal(m.include_user_variant_arsenal(m.build(inventory, assets))))
assert all(not entry['id'].startswith('user-ref') for entry in baseline['entries'])
source_paths = sorted((root / 'production').glob('user-variants-*/compiled/*.json')) + sorted((root / 'production').glob('user-variants-*/accessory-compiled/*.json'))
compiled = [json.loads(path.read_text()) for path in source_paths]
assert compiled
assert {entry['id']:entry for entry in result['entries'] if entry['id'].startswith('user-')} == {entry['id']:entry for item in compiled for entry in item['weapons']}
assert {asset['id']:asset for asset in result['assets'] if asset['id'].startswith('user-')} == {asset['id']:asset for item in compiled for asset in item['weaponAssets']}
`);
});

test("support rebuilds read the retained production source and preserve only installed ordering, never stale values", () => {
  python(`
baseline = m.build(inventory, assets)
source = json.loads((root / 'production/hunt-support-v1/compiled-arsenal.json').read_text())
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary)
    assert m.include_hunt_support_arsenal(baseline, fixture) is baseline
    compiled = fixture / 'production/hunt-support-v1/compiled-arsenal.json'
    compiled.parent.mkdir(parents=True); compiled.write_text(json.dumps(source))
    rebuilt = m.include_hunt_support_arsenal(baseline, fixture)
    for field in ('entries', 'assets'):
        assert rebuilt[field][-3:] == source[field]
        assert rebuilt[field][:-3] == baseline[field]
    stale = copy.deepcopy(rebuilt)
    stale['entries'].reverse(); stale['assets'].reverse()
    for entry in stale['entries']:
        if entry['id'] == 'wolf-cleaner': entry['label'] = 'stale installed label'
    for asset in stale['assets']:
        if asset['id'] == 'clan-wing-scout-original': asset['sha256'] = '0' * 64
    installed = fixture / 'app/game/data/producedArsenal.json'
    installed.parent.mkdir(parents=True); installed.write_text(json.dumps(stale))
    restored = m.include_hunt_support_arsenal(baseline, fixture)
    assert restored != stale
    for field in ('entries', 'assets'):
        assert [row['id'] for row in restored[field]] == [row['id'] for row in stale[field]]
        assert {row['id']: row for row in restored[field]} == {row['id']: row for row in rebuilt[field]}
    assert installed.read_text() == json.dumps(stale), 'composition must not rewrite installed data'
    compiled.unlink()
    rejects(lambda: m.include_hunt_support_arsenal(baseline, fixture), 'Missing hunt-support production source')
    for field in ('entries', 'assets'):
        installed.write_text(json.dumps({field: [source[field][0]]}))
        rejects(lambda: m.include_hunt_support_arsenal(baseline, fixture), 'refusing to discard installed identities')
`);
});

test("incomplete support sources, conflicting identities and unsupported fidelity claims stop composition", () => {
  python(`
baseline = m.build(inventory, assets)
source = json.loads((root / 'production/hunt-support-v1/compiled-arsenal.json').read_text())
with tempfile.TemporaryDirectory() as temporary:
    fixture = pathlib.Path(temporary)
    compiled = fixture / 'production/hunt-support-v1/compiled-arsenal.json'
    compiled.parent.mkdir(parents=True)
    def rejected_source(payload, message):
        compiled.write_text(json.dumps(payload))
        rejects(lambda: m.include_hunt_support_arsenal(baseline, fixture), message)
    for field in ('entries', 'assets'):
        bad = copy.deepcopy(source); bad[field].pop()
        rejected_source(bad, 'all three declared identities')
        bad = copy.deepcopy(source); bad[field].append(copy.deepcopy(bad[field][0]))
        rejected_source(bad, 'Duplicate hunt-support')
        for key, value in [('artStatus', 'validated'), ('canonicalFidelity', 'certified-1-to-1')]:
            bad = copy.deepcopy(source); bad[field][0][key] = value
            rejected_source(bad, 'Unsubstantiated hunt-support fidelity')
    bad = copy.deepcopy(source); bad['entries'][1]['binding']['id'] = 'recon-drone'
    rejected_source(bad, 'Invalid hunt-support binding')
    bad = copy.deepcopy(source); bad['entries'][0]['defaultAssetId'] = 'wolf-cleaner'
    rejected_source(bad, 'Invalid hunt-support binding')
    bad = copy.deepcopy(source); bad['entries'][2]['visuals'][0]['role'] = 'component'
    rejected_source(bad, 'Invalid hunt-support binding')
    bad = copy.deepcopy(source); bad['assets'][2]['src'] = '../../outside.png'
    rejected_source(bad, 'Invalid hunt-support binding')
    bad = copy.deepcopy(source); bad['entries'][0]['balanceSource'] = 'official-canon'
    rejected_source(bad, 'Invalid hunt-support balance source')
    bad = copy.deepcopy(source); bad['lot'] = 'unexpected-lot'
    rejected_source(bad, 'Invalid hunt-support production source')
    compiled.write_text(json.dumps(source))
    for field, fragment in [('entries', 'combined support entry'), ('assets', 'combined support image')]:
        collision = copy.deepcopy(baseline); collision[field].append(copy.deepcopy(source[field][0]))
        rejects(lambda: m.include_hunt_support_arsenal(collision, fixture), 'Duplicate ' + fragment)
`);
});

test("the actual check command rejects a stale support catalogue without overwriting it", () => {
  python(`
import subprocess, sys
with tempfile.TemporaryDirectory() as temporary:
    output = pathlib.Path(temporary) / 'producedArsenal.json'
    installed = (root / 'app/game/data/producedArsenal.json').read_text()
    stale = json.loads(installed)
    next(entry for entry in stale['entries'] if entry['id'] == 'wolf-cleaner')['label'] = 'outdated handoff'
    output.write_text(json.dumps(stale, ensure_ascii=False, indent=2) + '\\n')
    before = output.read_bytes()
    check = subprocess.run([sys.executable, 'scripts/build-produced-arsenal-manifest.py', '--check', '--out', str(output)],
        cwd=root, capture_output=True, text=True, timeout=60)
    assert check.returncode == 1, check.stdout + check.stderr
    assert 'Runtime catalogue is stale' in check.stderr, check.stderr
    assert output.read_bytes() == before
    assert (root / 'app/game/data/producedArsenal.json').read_text() == installed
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
