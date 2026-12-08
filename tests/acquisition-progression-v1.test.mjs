import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const bundled = await build({ stdin: {
  contents: [
    'export * as catalogue from "./app/game/systems/acquisitionProgressionV1.ts";',
    'export * as saves from "./app/game/save.ts";',
    'export * as hounds from "./app/game/systems/huntingHoundsV147.ts";',
    'export * as ships from "./app/game/shipCatalogue.ts";',
    'export * as mobility from "./app/game/systems/mobility/catalogue.ts";',
    'export * as residence from "./app/game/systems/residenceV149.ts";',
    'export * as clan from "./app/game/systems/clanShipOperations.ts";',
    'export * as companions from "./app/game/systems/companionResidence.ts";',
    'export * as young from "./app/game/systems/knownYoungBloodCompanionsV1.ts";',
    'export * as blueprints from "./app/game/systems/acquisitionStatBlueprintsV1.ts";',
  ].join('\n'),
  resolveDir: fileURLToPath(new URL('../', import.meta.url)), loader: 'ts',
}, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const OWNER = '2026-12-07T08:00:00.000Z';
const fresh = () => api.saves.defaultSave(OWNER);
const profiles = save => api.catalogue.acquisitionProgressionCatalogueV1(save);
const entry = (rows, kind, id) => {
  const found = rows.find(row=>row.kind===kind && row.id===id);
  assert.ok(found, kind + ':' + id);
  return found;
};

test('all seven acquisition domains are indexed without an imagined owned asset', () => {
  const save = fresh(), original = JSON.stringify(save);
  const rows = profiles(save);
  const kinds = new Set(rows.map(row=>row.kind));
  assert.deepEqual(kinds, new Set(['acolyte','companion','hound','mount','vehicle','personal-ship','clan-ship','house']));
  assert.ok(rows.length >= 100, 'actual catalogue entries, not only a few example cards');
  assert.equal(rows.filter(row=>row.owned).length, 0);
  assert.equal(api.catalogue.acquisitionProgressionSummaryV1(rows).alreadyOwned, 0);
  assert.equal(JSON.stringify(save), original, 'read-only summary never alters progression');
  assert.equal(new Set(rows.map(row=>row.kind+':'+row.id)).size, rows.length);
  for (const row of rows) {
    assert.ok(row.recommendedLevel >= 1 && row.recommendedLevel <= row.targetCap, row.id);
    assert.ok(row.tier >= 1 && row.tier <= 5, row.id);
    assert.ok(row.acquisition.some(route=>route.status==='design-only'||route.status==='runtime'), row.id);
    assert.ok(row.stats.length >= 8, row.id);
    assert.ok(row.stats.every(stat=>['runtime','source-catalogue','design-only','missing'].includes(stat.evidence)));
    assert.ok(row.acquisition.every(route=>!Object.hasOwn(route,'fixedMarks') || Number.isFinite(route.fixedMarks)));
  }
});

test('one model at the forge is actually purchasable; other methods are not fake shops', () => {
  const rows = profiles(fresh());
  const bike = entry(rows, 'vehicle', 'clan_hoverbike');
  const shop = bike.acquisition.find(route=>route.way==='shop');
  assert.equal(shop.status, 'runtime');
  assert.equal(shop.fixedMarks, 420);
  const otherVehicles = rows.filter(row=>row.kind==='vehicle'&&row.id!=='clan_hoverbike');
  assert.equal(otherVehicles.some(row=>row.acquisition.some(route=>route.way==='shop'&&route.status==='runtime')),false);
  assert.equal(api.mobility.MOBILITY_CATALOGUE.length,50);
  assert.ok(bike.stats.some(stat=>stat.id==='speed'&&stat.evidence==='runtime'));
  assert.ok(bike.stats.some(stat=>stat.id==='base-stealth'&&stat.evidence==='source-catalogue'));
  for (const row of otherVehicles) {
    assert.ok(row.acquisition.some(route=>route.way==='discovery'&&route.status==='design-only'));
    assert.ok(row.acquisition.some(route=>route.way==='event'&&route.status==='design-only'));
  }
});

test('a mount has biological acquisition and real bond/fatigue/injury; wild capture is not a free grant', () => {
  const rows = profiles(fresh());
  const kha = entry(rows,'mount','kha_rha');
  assert.equal(kha.owned,false);
  assert.equal(kha.currentStage,null);
  assert.ok(kha.acquisition.find(route=>route.way==='capture'&&route.status==='design-only'));
  assert.ok(kha.acquisition.find(route=>route.way==='agreement'&&route.status==='runtime'),
    'earned trust exercises are implemented, unlike wild capture');
  for (const id of ['bond','fatigue','injury','base-speed','base-traversal','base-stealth']) {
    assert.ok(kha.stats.some(stat=>stat.id===id),'missing stat '+id);
  }
  assert.ok(kha.acquisition.some(route=>route.way==='event'&&route.status==='design-only'));
});

test('hound types expose native role stats and actual paid adoption; no free resurrection',()=>{
  let save = fresh();
  const before = entry(profiles(save),'hound','original-companion-01');
  assert.equal(before.owned,false);
  assert.equal(before.acquisition.find(route=>route.way==='shop').fixedMarks,12);
  assert.equal(before.stats.find(stat=>stat.id==='health').value,78);
  const recruited = api.hounds.recruitHoundV147(api.hounds.emptyHuntingHoundsV147(),
    {id:'hound-first',name:'Veille-Aube',catalogueId:'original-companion-01'});
  assert.equal(recruited.ok,true);
  save = {...save,houndsV147:recruited.state};
  const breed = entry(profiles(save),'hound','original-companion-01');
  assert.equal(breed.owned,false,'breed card is not a physical individual');
  const owned = entry(profiles(save),'hound','hound-instance:hound-first');
  assert.equal(owned.owned,true);
  assert.equal(owned.sourceId,'original-companion-01');
  assert.equal(owned.currentStage,1);
  assert.equal(owned.stats.find(s=>s.id==='bond').value,0);
  const dead = api.hounds.recruitHoundV147(recruited.state,
    {id:'hound-first',name:'Fausse résurrection',catalogueId:'original-companion-01'});
  assert.equal(dead.ok,false);
});

test('acolyte recruit profile has genuine field stats but cannot be purchased as a person',()=>{
  const rows = profiles(fresh());
  for (const id of ['cadet-sable','cadet-cendre']) {
    const cadet = entry(rows,'acolyte',id);
    assert.equal(cadet.owned,false);
    assert.equal(cadet.currentStage,null);
    assert.equal(cadet.levelSource,'proposal');
    assert.equal(cadet.acquisition.find(route=>route.way==='shop').status,'non-ownership');
    assert.equal(cadet.acquisition.find(route=>route.way==='agreement').status,'runtime');
    assert.ok(cadet.stats.find(stat=>stat.id==='health').value < 100);
    assert.equal(cadet.stats.find(stat=>stat.id==='loyalty').value,null);
    assert.equal(cadet.stats.find(stat=>stat.id==='experience').evidence,'design-only');
  }
  const ash = entry(rows,'companion','ash-scar');
  assert.equal(ash.acquisition.find(route=>route.way==='clan-contract').status,'runtime');
  assert.equal(api.clan.CLAN_SHIP_RECRUITS.length,6);
});

test('catalogue unlock is never ship ownership or an active shop purchase',()=>{
  const rows = profiles(fresh());
  const allShips = rows.filter(row=>row.kind==='personal-ship');
  assert.ok(allShips.length > 30);
  assert.equal(allShips.filter(row=>row.owned).length,0);
  assert.equal(allShips.some(row=>row.acquisition.some(route=>route.way==='shop'&&route.status==='runtime')),false);
  assert.ok(allShips.some(row=>row.acquisition.some(route=>route.way==='agreement'&&route.status==='runtime')),
    'real physical V89 rights issuer has one authoritative candidate');
  assert.ok(allShips.some(row=>row.acquisition.some(route=>route.way==='agreement'&&route.status==='design-only')),
    'the other catalogue identities are not already acquirable');
  for(const s of allShips){
    assert.ok(s.stats.some(stat=>stat.id==='hull'&&stat.evidence==='design-only'));
    assert.ok(s.stats.some(stat=>stat.id==='shipModules'&&stat.value===null));
  }
});

test('Clan Ship is collective, while houses require local rights and physical proof',()=>{
  const rows=profiles(fresh());
  const collective=entry(rows,'clan-ship','avp-clan-mothership');
  assert.equal(collective.owned,false);
  assert.equal(collective.acquisition.find(route=>route.way==='clan-commission').status,'runtime');
  assert.equal(collective.acquisition.find(route=>route.way==='shop').status,'design-only');
  assert.ok(collective.stats.find(stat=>stat.id==='crewCapacity'));
  const houses=rows.filter(row=>row.kind==='house');
  assert.equal(houses.length, api.residence.RESIDENCE_HOUSES_V149.length);
  assert.ok(houses.length>0);
  for(const house of houses){
    assert.equal(house.owned,false);
    assert.equal(house.acquisition.find(route=>route.way==='quest').status,'runtime');
    assert.equal(house.acquisition.find(route=>route.way==='shop').status,'design-only');
    assert.ok(house.stats.some(stat=>stat.id==='rooms'));
    assert.ok(house.stats.some(stat=>stat.id==='respect'));
    assert.ok(house.stats.some(stat=>stat.id==='occupied'&&stat.value===0));
  }
});


// Comprehensive target fields are design-only, never implicit combat bonuses.
test('all eight families have complete stat blueprints without overwriting runtime values', () => {
  const snapshot = fresh();
  const before = JSON.stringify(snapshot);
  const rows = profiles(snapshot);
  const kinds = Object.keys(api.blueprints.ADDITIONAL_STAT_BLUEPRINTS_V1);
  assert.equal(kinds.length, 8);
  assert.equal(api.catalogue.acquisitionProgressionCatalogueV1(snapshot).length, rows.length);
  for (const kind of kinds) {
    const targets = api.blueprints.ADDITIONAL_STAT_BLUEPRINTS_V1[kind];
    const unique = new Set(targets.map(item=>item.id));
    assert.equal(unique.size, targets.length, kind);
    assert.ok(targets.length >= 20, kind + ' has a comprehensive field checklist');
    for (const row of rows.filter(item=>item.kind===kind)) {
      const design = api.catalogue.CLAN_SHIP_CLASS_DESIGNS_V1.find(item=>item.id===row.id);
      const proposedRole = kind==='personal-ship' ? api.ships.shipForId(row.sourceId).role
        : kind==='clan-ship' ? design?.role ?? 'mothership' : null;
      const balanceIds = ['hull','shield','weapons','speed','maneuver','cargo','sensors','range'];
      const explicitTargets = design ? {crewCapacity:design.crewTarget,hangarBerths:design.hangarTarget,rooms:design.roomsTarget} : {};
      for (const field of targets) {
        const value = row.stats.find(s=>s.id===field.id);
        assert.ok(value, kind + ':' + row.id + ':' + field.id);
        if (value.evidence==='design-only') {
          const index = balanceIds.indexOf(field.id);
          const expected = proposedRole && index>=0 ? api.catalogue.SHIP_ROLE_BALANCE_V1[proposedRole][index]
            : explicitTargets[field.id] ?? null;
          assert.equal(value.value, expected, 'only authored design targets may be populated: '+row.id+':'+field.id);
          if (expected!==null) {
            assert.equal(row.owned,false,'a proposed stat never grants its hull');
            assert.match(value.unit,/proposition|proposée|cible/,'a populated target is labelled as a proposal');
          }
        }
      }
      assert.equal(new Set(row.stats.map(s=>s.id)).size,row.stats.length,'duplicate stat id '+row.id);
    }
  }
  const hound=rows.find(x=>x.kind==='hound'&&x.id==='original-companion-01');
  assert.equal(hound.stats.find(s=>s.id==='health')?.value,78,'native values take priority over unimplemented placeholders');
  assert.equal(hound.stats.find(s=>s.id==='biteDamage')?.value,null);
  assert.equal(hound.stats.find(s=>s.id==='biteDamage')?.evidence,'design-only');
  assert.equal(JSON.stringify(snapshot),before,'index generation is read-only');
});

test('runtime prerequisites show existing owner data without inventing level or rights',()=>{
  const save = fresh(), rows=profiles(save);
  const hoverbike=entry(rows,'vehicle','clan_hoverbike');
  const rank=hoverbike.stats.find(s=>s.id==='minimumRank');
  assert.ok(rank?.value,'vehicle retains minimum rank');
  assert.equal(hoverbike.stats.find(s=>s.id==='shopEnabled')?.value,'oui');
  assert.equal(hoverbike.stats.find(s=>s.id==='permits')?.evidence,'missing');
  const mount=entry(rows,'mount','kha_rha');
  assert.equal(mount.acquisition.find(s=>s.way==='capture').status,'design-only','wild capture not installed');
  assert.equal(mount.acquisition.find(s=>s.way==='agreement').status,'runtime','trust exercises exist');
  assert.ok(mount.stats.find(s=>s.id==='minimumRank')?.value);
  const acolyte=entry(rows,'acolyte','cadet-sable');
  assert.equal(acolyte.stats.find(s=>s.id==='preparations')?.value,null,'not recruited');
  assert.equal(acolyte.stats.find(s=>s.id==='contactStage')?.value,null,'no fabricated contact');
  const house=rows.find(s=>s.kind==='house');
  assert.equal(house.stats.find(s=>s.id==='rights')?.value,'non');
  assert.equal(house.stats.find(s=>s.id==='activeHome')?.value,'non');
  assert.ok(house.stats.find(s=>s.id==='requiredRank')?.value);
  const clan=entry(rows,'clan-ship','avp-clan-mothership');
  assert.equal(clan.stats.find(s=>s.id==='access')?.value,'non');
  assert.equal(clan.owned,false,'collective hull never personal property');
});

test('acquisition exposes all fifteen methods for read-only filtering',()=>{
  assert.equal(Object.keys(api.catalogue.ACQUISITION_WAYS_V1).length,15);
  const entries = profiles(fresh());
  for(const kind of new Set(entries.map(row=>row.kind))){
    assert.ok(entries.some(row=>row.kind===kind && row.acquisition.length>=3));
  }
});


// A kennel may contain multiple distinct members of the same visual breed.
// Their individual bond, condition and active selection must never collapse.
test('two hounds of the same breed keep separate identities, BOND and stage',()=>{
  const roster0=api.hounds.emptyHuntingHoundsV147();
  const first=api.hounds.recruitHoundV147(roster0,{id:'hunt-alpha',name:'Alpha',catalogueId:'original-companion-01'});
  assert.equal(first.ok,true);
  const second=api.hounds.recruitHoundV147(first.state,{id:'hunt-beta',name:'Beta',catalogueId:'original-companion-01'});
  assert.equal(second.ok,true);
  const enrolled={...second.state,activeHoundId:'hunt-beta',
    hounds:second.state.hounds.map(h=>({...h,bond:h.id==='hunt-alpha'?75:25}))};
  const save={...fresh(),houndsV147:enrolled};
  const rows=profiles(save);
  const breed=entry(rows,'hound','original-companion-01');
  const alpha=entry(rows,'hound','hound-instance:hunt-alpha');
  const beta=entry(rows,'hound','hound-instance:hunt-beta');
  assert.equal(breed.owned,false);
  assert.equal(alpha.owned,true);
  assert.equal(beta.owned,true);
  assert.equal(alpha.sourceId,beta.sourceId);
  assert.equal(alpha.stats.find(s=>s.id==='bond').value,75);
  assert.equal(beta.stats.find(s=>s.id==='bond').value,25);
  assert.equal(alpha.currentStage,4);
  assert.equal(beta.currentStage,2);
  assert.equal(beta.stats.find(s=>s.id==='activeHound').value,'oui');
  assert.equal(alpha.stats.find(s=>s.id==='activeHound').value,'non');
  assert.equal(rows.filter(row=>row.kind==='hound'&&row.owned).length,2);
});


// Original clan hull classes exist only as design fiches, never purchasable.
test('six planned clan ship classes have unique prototypes, full target stats and no fake acquisition',()=>{
  const models=api.catalogue.CLAN_SHIP_CLASS_DESIGNS_V1;
  assert.equal(models.length,6);
  assert.equal(new Set(models.map(s=>s.id)).size,6);
  const rows=profiles(fresh());
  for(const model of models){
    const row=entry(rows,'clan-ship',model.id);
    assert.equal(row.owned,false);
    assert.equal(row.levelSource,'proposal');
    assert.equal(row.tier,model.tier);
    assert.equal(row.recommendedLevel,(model.tier-1)*10+1);
    assert.ok(row.acquisition.every(route=>route.status==='design-only'));
    assert.equal(row.stats.find(stat=>stat.id==='crewCapacity').value,model.crewTarget);
    assert.equal(row.stats.find(stat=>stat.id==='hangarBerths').value,model.hangarTarget);
    assert.equal(row.stats.find(stat=>stat.id==='rooms').value,model.roomsTarget);
    assert.equal(row.stats.find(stat=>stat.id==='sourceCanonical').value,'création originale du jeu');
    assert.equal(row.stats.find(stat=>stat.id==='liveHull').value,null);
    assert.ok(row.stats.length>=30);
  }
  assert.equal(entry(rows,'clan-ship','avp-clan-mothership').owned,false,
    'existing collective Clan Ship retains distinct identity and rights');
});


test('known Young Bloods are distinct individuals or alternate guest allies, never purchasable people',()=>{
  const entries=profiles(fresh());
  assert.equal(api.young.KNOWN_YOUNG_BLOOD_COMPANIONS_V1.length,14);
  assert.equal(api.young.KNOWN_YOUNG_BLOOD_DEFERRED_V1.some(x=>x.sourceId==='dek'),true);
  for(const p of api.young.KNOWN_YOUNG_BLOOD_COMPANIONS_V1){
    const entryRow=entries.find(x=>x.id===p.id);
    assert.ok(entryRow,p.id);
    assert.equal(entryRow.kind,'companion');
    assert.equal(entryRow.owned,false);
    assert.equal(entryRow.stats.find(x=>x.id==='historicalReference')?.value,p.sourceCharacter);
    assert.equal(entryRow.stats.find(x=>x.id==='knownYoungBloodEra')?.value,p.sourceContinuity);
    assert.equal(entryRow.stats.find(x=>x.id==='knownYoungBloodStatus')?.value,p.sourceStatus);
    assert.ok(entryRow.acquisition.some(x=>x.way==='agreement'&&x.status==='runtime'));
    assert.equal(entryRow.acquisition.find(x=>x.way==='shop')?.status,'non-ownership');
    assert.equal(entryRow.levelSource,'proposal');
    assert.equal(entryRow.recommendedLevel, (entryRow.tier-1)*10+1);
    assert.ok(entryRow.stats.some(x=>x.id==='health'&&x.evidence==='runtime'));
    assert.ok(entryRow.stats.some(x=>x.id==='loyaltyChapter'&&x.value===null));
    assert.ok(!entryRow.acquisition.some(x=>x.way==='shop'&&x.fixedMarks!==undefined),
      'no known person has a shop price');
  }
});


test('V21 companion wardrobe is read-only provenance-aware metadata, not a new person or combat stat',()=>{
  const save=fresh(), original=JSON.stringify(save);
  const rows=profiles(save);
  const cadet=entry(rows,'acolyte','cadet-sable');
  const scope=cadet.stats.find(stat=>stat.id==='wardrobeV21Eligibility');
  assert.match(scope.value,/Original.*accord de recrutement requis/);
  assert.equal(scope.evidence,'runtime');
  for(const key of ['wardrobeV21Dreads','wardrobeV21DreadTint','wardrobeV21ArmorTint','wardrobeV21LaserTint']){
    const field=cadet.stats.find(s=>s.id===key);
    assert.ok(field,key);
    assert.equal(field.value,null,'no wardrobe is created by catalogue discovery');
    assert.equal(field.evidence,'missing');
  }
  assert.equal(cadet.acquisition.find(route=>route.way==='shop').status,'non-ownership');
  for(const id of ['phg-exalted-guest','avp-dark-guest']){
    const guest=entry(rows,'companion',id);
    assert.equal(guest.stats.find(s=>s.id==='wardrobeV21Eligibility')?.value,
      'Tenue de continuité historique verrouillée');
    assert.equal(guest.stats.find(s=>s.id==='wardrobeV21Dreads')?.value,null);
    assert.equal(guest.owned,false);
  }
  assert.equal(JSON.stringify(save),original,'a readonly inspection cannot create a save sidecar');
  assert.equal(new Set(rows.map(s=>s.kind+':'+s.id)).size,rows.length);
});
