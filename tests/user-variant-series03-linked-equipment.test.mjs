import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const program = String.raw`
import copy, importlib.util, json, pathlib, shutil, tempfile
from PIL import Image, ImageDraw
spec=importlib.util.spec_from_file_location('linked_equipment_fixture','scripts/build-user-variants-series03.py')
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
original=m.ROOT
ids=['series03-bronze-engraved','series03-green-chitin-warrior']
def put(path,value):
    path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(value))
def rejects(action,fragment):
    try: action()
    except ValueError as error: assert fragment in str(error),str(error)
    else: raise AssertionError('Expected rejection: '+fragment)
with tempfile.TemporaryDirectory() as directory:
    m.ROOT=pathlib.Path(directory);m.PROD=m.ROOT/'production/user-variants-series03';m.PUBLIC=m.ROOT/'public/assets/user-variants'
    m.CATALOGUE=m.ROOT/'app/game/data/userHunterVariants.json';m.ARSENAL=m.ROOT/'app/game/data/producedArsenal.json'
    original_catalogue=m.load(original/'app/game/data/userHunterVariants.json')
    old_variant=next(v for v in original_catalogue['variants'] if not v['id'].startswith('series03-'))
    old_parts=[p for p in original_catalogue['parts'] if p['variantId']==old_variant['id']]
    collections=[];protected={}
    for ident in ids:
        relative=f'production/user-variants-series03/accessory-compiled/{ident}-equipment.json'
        item=m.load(original/relative);collections.append(item);proof=item['verification']
        paths={relative,*[proof[key] for key in ['sourceKitPath','layoutPath','sourceReferencePath']],
               *[row['path'] for row in proof['assets']],
               *['production/user-variants-series03/'+source for source in proof.get('equipmentSources',{})]}
        for path in paths:
            target=m.ROOT/path;target.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(original/path,target)
            protected[path]=target.read_bytes()
    catalogue={'schemaVersion':1,'variants':[old_variant],'parts':old_parts+[p for c in collections for p in c['parts']],
               'accessoryCollections':[c['collection'] for c in collections]}
    arsenal={'schemaVersion':1,'entries':[w for c in collections for w in c['weapons']],
             'assets':[a for c in collections for a in c['weaponAssets']]}
    put(m.CATALOGUE,catalogue);put(m.ARSENAL,arsenal)
    put(m.PROD/'baseline-retention.json',{'sections':{key:m.shared.signatures(rows) for key,rows in m.foreign_sections(catalogue,arsenal).items()}})
    inventory=m.load(original/'production/user-variants-series03/reference-inventory.json')
    inventory['references']=[r for r in inventory['references'] if any(s['id'] in ids for s in r['subjects'])]
    put(m.PROD/'reference-inventory.json',inventory)
    _,subjects=m.inventory_subjects();layouts={}
    for index,ident in enumerate(ids):
        # Two distinct silhouettes and a margin inside the body's own rectangle.
        # These temporary rectangles are test data, never production artwork.
        image=Image.new('RGBA',(600,400));draw=ImageDraw.Draw(image)
        draw.rectangle((5,5,170,380),fill=(150,90,70,255))
        draw.rectangle((260,40,399,359),fill=(70,140,110,255))
        image.save(m.PROD/'generated'/f'{ident}-kit.png')
        layout={'id':ident,'full':[0,0,180,390],'body':[240,20,180,360],'gear':[],'weapons':[],
            'equipmentCollectionId':ident+'-equipment','defaultEquipmentExcludedSlots':['head-crown'] if index else [],
            'sourceBindPoints':{'head':{'x':.5,'y':.19 if index else .15125},'armBackUpper':{'x':.30,'y':.23},
                                'armFrontUpper':{'x':.70,'y':.23},'handBack':{'x':.12,'y':.50}},
            'sourceJointCapRadii':{'head':.025},'notes':['Synthetic source; existing collection identities remain unchanged.']}
        if index:
            body=Image.new('RGBA',(220,400));ImageDraw.Draw(body).rectangle((20,20,199,379),fill=(80,110,150,255))
            body.save(m.PROD/'generated'/f'{ident}-fixture-body.png')
            layout['bodyFile']=f'generated/{ident}-fixture-body.png'
        else:
            layout['linkedEquipmentAnchors']={ident+'-equipment-backpack':'armFrontUpper'}
        layouts[ident]=layout;put(m.PROD/'layouts'/f'{ident}.json',layout)

    # Omitting all new options produces exactly the old native files.
    ident=ids[0];plain=copy.deepcopy(layouts[ident])
    for key in ['equipmentCollectionId','defaultEquipmentExcludedSlots','sourceBindPoints','sourceJointCapRadii','linkedEquipmentAnchors']:plain.pop(key)
    subject,reference=subjects[ident];m.configure_exporter()
    previous_bind,previous_masks=m.legacy.bind_points,m.legacy.body_masks
    m.legacy.build_one(subject,reference,plain)
    before={str(p.relative_to(m.ROOT)):p.read_bytes() for p in (m.PUBLIC/ident).glob('*.png')}
    m.build_one(subject,reference,plain)
    assert all((m.ROOT/path).read_bytes()==data for path,data in before.items())
    assert m.legacy.bind_points is previous_bind and m.legacy.body_masks is previous_masks

    # Rejections happen before an export can write even a partial character.
    for edit,fragment in [
        (lambda x:x.update(equipmentCollectionId=ids[1]+'-equipment'),'same subject and reference'),
        (lambda x:x.update(defaultEquipmentExcludedSlots=['head']),'invalid default equipment exclusions'),
        (lambda x:x.update(defaultEquipmentExcludedSlots=['head-crown']),'exclusion does not exist'),
        (lambda x:x.update(gear=[{'slot':'chest'}]),'duplicates an owned default slot'),
        (lambda x:x.update(sourceBindPoints={'head':{'x':True,'y':.2}}),'invalid normalized source bind points'),
        (lambda x:x.update(sourceJointCapRadii={'head':-.01}),'invalid source joint cap radii'),
        (lambda x:x.update(linkedEquipmentAnchors={ident+'-equipment-backpack':'armBackUpper'}),'must match its carried cannon shoulder'),
        (lambda x:x.update(linkedEquipmentAnchors={ident+'-equipment-chest':'armFrontUpper'}),'must match its carried cannon shoulder')]:
        layout=copy.deepcopy(layouts[ident]);edit(layout)
        snapshot={str(p):p.read_bytes() for p in m.ROOT.rglob('*') if p.is_file()}
        rejects(lambda:m.build_one(subject,reference,layout),fragment)
        assert {str(p):p.read_bytes() for p in m.ROOT.rglob('*') if p.is_file()}==snapshot
    missing=copy.deepcopy(catalogue);missing['accessoryCollections']=missing['accessoryCollections'][1:];put(m.CATALOGUE,missing)
    rejects(lambda:m.build_one(subject,reference,layouts[ident]),'not already admitted unchanged')
    put(m.CATALOGUE,catalogue)

    results=[]
    for ident in ids:
        item=m.build_one(*subjects[ident],layouts[ident]);results.append(item)
        assert len(item['parts'])==15 and all(p['variantId']==ident and not p['removable'] for p in item['parts'])
        assert item['weapons']==item['weaponAssets']==item['variant']['weaponEntryIds']==[]
        assert item['verification']['gearCount']==0 and item['verification']['bodyReconstructionMaxRGBAError']==0
        assert len(item['verification']['assets'])==16
        assert m.legacy.bind_points is previous_bind and m.legacy.body_masks is previous_masks
        geometry=item['verification']['sourceBindPoints'];base=Image.open(m.PUBLIC/ident/'body-source.png').convert('RGBA')
        assert list(base.getchannel('A').getbbox())==geometry['alphaBoundsWithinBody']
        p=geometry['sourcePixelPoints']['head'];bounds=geometry['alphaBoundsWithinBody']
        normalized=layouts[ident]['sourceBindPoints']['head']
        assert p=={'x':bounds[0]+normalized['x']*(bounds[2]-bounds[0]),'y':bounds[1]+normalized['y']*(bounds[3]-bounds[1])}
        # Recover each native crop's integer source origin, then check every
        # shared head/torso pixel lies within the explicitly reduced head cap.
        height=342;scale=height/base.height;ox=128-base.width*scale/2;oy=366-height
        planes={}
        for slot in ['head','torso']:
            part=next(part for part in item['parts'] if part['slot']==slot)
            art=Image.open(m.ROOT/'public'/part['src'].lstrip('/')).convert('RGBA')
            plane=Image.new('RGBA',base.size);plane.paste(art,(round((part['placement']['x']-ox)/scale),round((part['placement']['y']-oy)/scale)))
            planes[slot]=m.legacy.np.asarray(plane)[:,:,3]>0
        yy,xx=m.legacy.np.where(planes['head']&planes['torso'])
        assert len(xx)>0, 'The fixture must exercise an actual opaque joint overlap'
        assert all((x-round(p['x'],5))**2+(y-round(p['y'],5))**2<=(.025*base.width)**2+1e-8 for x,y in zip(xx,yy))
    assert results[0]['verification']['sourceBindPoints']['alphaBoundsWithinBody']==[20,20,160,340]
    assert results[1]['verification']['sourceBindPoints']['alphaBoundsWithinBody']==[0,0,180,360]
    assert len(results[0]['variant']['defaultPartIds'])==29 and len(results[1]['variant']['defaultPartIds'])==27
    assert ids[1]+'-equipment-head-crown' not in results[1]['variant']['defaultPartIds']

    # A metadata change in the dependency also invalidates its pinned receipt.
    dependency=m.PROD/'accessory-compiled'/f'{ids[0]}-equipment.json';old=dependency.read_bytes()
    changed=m.load(dependency);changed['verification']['reviewMarker']='changed';put(dependency,changed)
    rejects(lambda:m.validate_character(results[0],ids[0]),'stale or incomplete linked equipment dependency')
    dependency.write_bytes(old)
    report=m.aggregate();m.aggregate(check=True)
    installed=m.load(m.CATALOGUE)
    assert installed['variants'][0]==old_variant
    assert installed['parts'][:len(old_parts)]==old_parts
    assert installed['accessoryCollections']==catalogue['accessoryCollections']
    assert m.load(m.ARSENAL)==arsenal
    assert all((m.ROOT/path).read_bytes()==data for path,data in protected.items())
    assert report['bodyParts']==30 and report['gearParts']==0 and report['weaponModels']==6
    print(json.dumps({'catalogue':installed,'compiled':results,'report':report,'oldVariantId':old_variant['id'],
                      'equipmentBindPoints':m.EQUIPMENT_BIND_POINTS,'netEquipment':m.NET_EQUIPMENT,
                      'linkedCannon':collections[0]['weaponAssets'][2]}))
`;

let preparation;
function prepare() {
  return preparation ??= (async () => {
    const data = JSON.parse(execFileSync("python3", ["-c", program], { cwd: root, encoding: "utf8", timeout: 60000, maxBuffer: 8 * 1024 * 1024 }));
    const bundle = await build({
      stdin: { contents: `
        export * from "./app/game/userHunterVariants.ts";
        export * from "./app/game/hunterRig.ts";
        export { producedArsenalRigPlacement, producedArsenalCasterRegistration } from "./app/game/producedArsenal.ts";
        export { defaultSave, normalizeSave, writeSaveWithStatus, loadSave } from "./app/game/save.ts";
      `, resolveDir: root, loader: "ts" },
      bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022", write: false, logLevel: "silent",
      plugins: [{ name: "temporary-linked-catalogue", setup(builder) {
        builder.onLoad({ filter: /app\/game\/data\/userHunterVariants\.json$/ }, () => ({ contents: JSON.stringify(data.catalogue), loader: "json" }));
      } }],
    });
    const loaded = { exports: {} };
    new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
    return { data, m: loaded.exports };
  })();
}

test("linked body exports preserve collection identities, dependencies, original pixels and body-local source geometry", async () => {
  const { data, m } = await prepare();
  assert.equal(data.report.installedCharacters, 2);
  assert.equal(data.report.standaloneEquipment.partCount, 27);
  assert.equal(data.report.standaloneEquipment.weaponModels, 6);
  assert.deepEqual(m.USER_HUNTER_VARIANTS.map(v => v.id), data.catalogue.variants.map(v => v.id));
  for (const [bone, point] of Object.entries(data.equipmentBindPoints)) {
    assert.deepEqual(m.HUNTER_RIG_BIND_POINTS[bone], { x: point[0], y: point[1] });
  }
});

test("only the explicitly linked admitted collection can supply removable defaults", async () => {
  const { data, m } = await prepare();
  const id = data.compiled[0].variant.id;
  for (const change of [
    raw => { delete raw.variants.find(v => v.id === id).equipmentCollectionId; },
    raw => { raw.variants.find(v => v.id === id).equipmentCollectionId = "missing-owner"; },
    raw => { raw.accessoryCollections[0].referenceId = "foreign-reference"; },
    raw => { raw.variants.find(v => v.id === id).defaultEquipmentExcludedSlots = ["head"]; },
    raw => { raw.variants.find(v => v.id === id).defaultEquipmentExcludedSlots = ["mask"]; },
    raw => { raw.variants.find(v => v.id === id).defaultPartIds.pop(); },
    raw => { raw.variants.find(v => v.id === id).linkedEquipmentAnchors = { [id + "-equipment-chest"]: "armFrontUpper" }; },
    raw => { raw.variants.find(v => v.id === id).linkedEquipmentAnchors = { [id + "-equipment-backpack"]: "head" }; },
    raw => {
      const owner = raw.variants.find(v => v.id === id), head = raw.parts.find(p => p.id === id + "-head");
      raw.parts.push({ ...head, id: "borrowed-head", variantId: owner.equipmentCollectionId });
      owner.defaultPartIds = owner.defaultPartIds.map(part => part === head.id ? "borrowed-head" : part);
    },
  ]) {
    const raw = structuredClone(data.catalogue); change(raw);
    assert.ok(!m.compileUserHunterVariants(raw).variants.some(v => v.id === id));
  }
});

test("linked default parts retarget on the measured body, detach, restore and survive campaign saves", async () => {
  const { data, m } = await prepare();
  const bind = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
  for (const compiled of data.compiled) {
    const variant = compiled.variant;
    const original = m.defaultSave("2026-12-07T00:00:00.000Z");
    const appearance = m.selectUserHunterVariant(original.appearance, variant.id);
    const layers = m.userHunterVariantLayers(appearance, bind);
    assert.equal(layers.length, variant.defaultPartIds.length);
    for (const proof of compiled.verification.linkedEquipment.previewPlacements) {
      const layer = layers.find(layer => layer.part.id === proof.partId);
      const point = m.transformPoint(layer.matrix, { x: layer.part.placement.x, y: layer.part.placement.y });
      assert.ok(Math.abs(point.x - proof.placement.x) < 1e-8, proof.partId);
      assert.ok(Math.abs(point.y - proof.placement.y) < 1e-8, proof.partId);
      assert.equal(layer.part.variantId, variant.equipmentCollectionId);
    }
    const chest = m.userHunterVariantParts(appearance).find(p => p.slot === "chest");
    const removed = m.selectUserHunterPart(appearance, "chest", null);
    assert.ok(!m.userHunterVariantParts(removed).some(p => p.id === chest.id));
    const store = new Map(), storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: key => store.delete(key) };
    const save = { ...original, appearance: removed };
    assert.equal(m.writeSaveWithStatus(save, storage, "linked-body").persisted, true);
    const restored = m.loadSave(storage, "linked-body");
    assert.deepEqual(restored.appearance.userVariant, removed.userVariant);
    assert.deepEqual(m.selectUserHunterVariant(restored.appearance, variant.id).userVariant.partOverrides, {});
    for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
      const animated = m.userHunterVariantLayers(appearance, m.solveHunterRig({ pose, facing, phase: .37, aimAngle: .24 }));
      assert.equal(animated.filter(layer => !layer.part.removable).length, 15);
      assert.ok(animated.every(layer => Object.values(layer.matrix).every(Number.isFinite)));
    }
  }
  const chitin = data.compiled[1].variant;
  const chosen = m.selectUserHunterVariant(m.defaultSave().appearance, chitin.id);
  assert.ok(!m.userHunterVariantParts(chosen).some(p => p.slot === "head-crown"));
  const added = m.selectUserHunterPart(chosen, "head-crown", chitin.equipmentCollectionId + "-head-crown");
  assert.equal(m.userHunterVariantParts(added).filter(p => p.slot === "head-crown").length, 1);
  assert.equal(m.userHunterVariantParts(added).filter(p => !p.removable).length, 15);
});

test("the linked carried cannon shares its active shoulder across poses and facings without rotating with the arm", async () => {
  const { data, m } = await prepare();
  const variant = data.compiled[0].variant, asset = data.linkedCannon;
  const appearance = m.selectUserHunterVariant(m.defaultSave().appearance, variant.id);
  const removed = m.selectUserHunterPart(appearance, "backpack", null);
  const restored = m.selectUserHunterPart(removed, "backpack", undefined);
  const bind = m.solveHunterRig({ pose: "idle", phase: 0, facing: 1, aimAngle: 0 });
  const fit = m.producedArsenalRigPlacement(asset);
  for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [-1, 1]) {
    const frame = m.solveHunterRig({ pose, facing, phase: .37, aimAngle: .24 });
    const target = m.retargetUserHunterRigFrame(appearance, frame);
    const cannon = m.relativeBoneMatrix(target, bind, "casterCannon");
    const shoulder = m.relativeBoneMatrix(target, bind, "armFrontUpper");
    const active = m.transformPoint(m.multiplyAffine(m.multiplyAffine(cannon,
      m.producedArsenalCasterRegistration(asset, cannon, shoulder)), fit.sourceToRig), asset.pivot);
    const layer = m.userHunterVariantLayers(appearance, frame).find(layer => layer.part.slot === "backpack");
    const p = layer.part.placement;
    const carried = m.transformPoint(layer.matrix, { x: p.x + (1 - asset.pivot.x / asset.width) * p.width,
      y: p.y + asset.pivot.y / asset.height * p.height });
    assert.ok(Math.abs(carried.x - active.x) < 1e-5, `${pose}/${facing}: carried X`);
    assert.ok(Math.abs(carried.y - active.y) < 1e-5, `${pose}/${facing}: carried Y`);
    const torso = m.relativeBoneMatrix(target, bind, "torso");
    for (const key of ["a", "b", "c", "d"]) assert.equal(layer.matrix[key], torso[key]);
    assert.ok(!m.userHunterVariantLayers(removed, frame).some(layer => layer.part.slot === "backpack"));
    assert.deepEqual(m.userHunterVariantLayers(restored, frame).find(layer => layer.part.slot === "backpack"), layer);
    assert.ok(!m.userHunterVariantLayers(appearance, frame, true, [asset.id]).some(layer => layer.part.slot === "backpack"));
  }
});

test("the five net garment slots remain removable and attach below their existing armour layers", async () => {
  const { data, m } = await prepare();
  const raw = structuredClone(data.catalogue), owner = raw.variants[0];
  for (const [slot, [bone, z]] of Object.entries(data.netEquipment)) {
    assert.ok(m.USER_HUNTER_EQUIPMENT_SLOTS.includes(slot));
    const part = { id: owner.id + "-" + slot, variantId: owner.id, slot, name: "Temporary net fixture", bone, z,
      src: "/assets/user-variants/temporary/net.png", removable: true, placement: { x: 100, y: 120, width: 20, height: 30 } };
    raw.parts.push(part); owner.defaultPartIds.push(part.id);
  }
  const catalogue = m.compileUserHunterVariants(raw);
  assert.equal(catalogue.variants.length, data.catalogue.variants.length);
  const selected = { userVariant: { variantId: owner.id, partOverrides: {} } };
  const parts = m.userHunterVariantParts(selected, true, catalogue);
  for (const slot of Object.keys(data.netEquipment)) {
    assert.equal(parts.find(p => p.slot === slot).removable, true);
    const removed = m.userHunterVariantParts({ userVariant: { variantId: owner.id, partOverrides: { [slot]: null } } }, true, catalogue);
    assert.ok(!removed.some(p => p.slot === slot));
    assert.equal(removed.filter(p => !p.removable).length, 15);
  }
});
