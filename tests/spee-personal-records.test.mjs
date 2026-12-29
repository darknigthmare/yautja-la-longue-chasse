import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
  import {EXO_HUNT_KEY,newExoHuntState} from './exoHuntState';
  import {OUTING_KEY,newOuting} from './exoFirstOuting';
  import {ARSENAL_KEY,newLoadout} from './exoArsenal';
  import {BANNED_KEY,readBanned} from './exoBanned';
  import {CALLS_KEY,readCallRegister} from './exoCalls';
  import {CAMP_KEY,readCampRegister} from './exoCamp';
  import {CITY_KEY,readCities} from './exoCityRules';
  import {CLIMATE_KEY,readGuard} from './exoClimate';
  import {EVENT_KEY,readEventRegister} from './exoEvents';
  import {HEARING_KEY,readHearings} from './exoHonor';
  import {MANDATE_KEY,readMandates} from './exoMandates';
  import {MISSION_KEY,readMissionRegister} from './exoMissions';
  import {PARTY_KEY,readParty} from './exoParty';
  import {RITES_KEY,readRites} from './exoRites';
  import {RIVAL_KEY,readRivals} from './exoRivals';
  import {RUIN_KEY,readRuinRegister} from './exoRuins';
  import {TITAN_KEY,readTitans} from './exoTitanRules';
  import {CONQUEST_KEY,readConquest} from './exoWar';
  import {NATURALIST_KEY,readNaturalist} from './exoNaturalist';
  import {WRATH_KEY,readWrathRegister} from './exoWrath';
  import {FINDS_KEY,readFindRegister} from './spaceFinds';
  import {DUEL_KEY,readDuelRegister} from './starDuel';
  import {WAR_KEY,readWarRegister} from './warSiege';
  import {ARENA_KEY,readArena} from './exoArena';
  export * from './personalRecords';
  export {createSpeeStore} from './storage';
  export {createSpeeState,isSpeeState} from './simulation';
  export {ExoHuntSession} from './exoHuntSession';
  export {ExoClimateSession} from './exoClimateSession';
  export {ArsenalSession} from './exoArsenal';
  export {EXO_HUNT_KEY,OUTING_KEY,ARSENAL_KEY,CLIMATE_KEY};
  export const book = {
    [EXO_HUNT_KEY]:newExoHuntState(),
    [OUTING_KEY]:newOuting(),
    [ARSENAL_KEY]:newLoadout(),
    [BANNED_KEY]:readBanned(null),
    [CALLS_KEY]:readCallRegister(null),
    [CAMP_KEY]:readCampRegister(null),
    [CITY_KEY]:readCities(null),
    [CLIMATE_KEY]:{version:1,guard:0},
    [EVENT_KEY]:readEventRegister(null),
    [HEARING_KEY]:readHearings(null),
    [MANDATE_KEY]:readMandates(null),
    [MISSION_KEY]:readMissionRegister(null),
    [PARTY_KEY]:readParty(null),
    [RITES_KEY]:readRites(null),
    [RIVAL_KEY]:readRivals(null),
    [RUIN_KEY]:readRuinRegister(null),
    [TITAN_KEY]:readTitans(null),
    [CONQUEST_KEY]:readConquest(null),
    [NATURALIST_KEY]:readNaturalist(null),
    [WRATH_KEY]:readWrathRegister(null),
    [FINDS_KEY]:readFindRegister(null),
    [DUEL_KEY]:readDuelRegister(null),
    [WAR_KEY]:readWarRegister(null),
    [ARENA_KEY]:readArena(null),
  };
`},bundle:true,write:false,platform:'node',format:'esm'});
const api = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const {personalKeys, PersonalShelf, personalSummary, validPersonalRecords, book, createSpeeStore, createSpeeState, isSpeeState,
  EXO_HUNT_KEY, OUTING_KEY, CLIMATE_KEY, ARSENAL_KEY, ExoHuntSession, ExoClimateSession, ArsenalSession} = api;
const legacy = {
  getItem(key){return Object.hasOwn(book,key)?JSON.stringify(book[key]):null;},
  setItem(){assert.fail('modification du profil historique');},
};

test('les 24 anciens registres ont un lecteur et passent ensemble dans la sauvegarde portable',async()=>{
  const state=createSpeeState(), shelf=new PersonalShelf(state,legacy);
  assert.equal(personalKeys.length,24);
  for(const key of personalKeys) assert.equal(shelf.getItem(key),legacy.getItem(key),key);
  assert.equal(shelf.warning,'');
  assert.ok(isSpeeState(state));
  assert.equal(new ExoClimateSession(shelf).guard,0);
  assert.deepEqual(personalSummary(state.records),{count:24,honor:0,trophies:0,worlds:0});
  const store=createSpeeStore('registre'), text=await store.exportSave(state);
  const preview=await store.previewImport(text);
  assert.deepEqual(preview.state.records,state.records);
  const again=new PersonalShelf(preview.state,{getItem(){assert.fail('seconde migration');}});
  assert.equal(again.warning,'');
  assert.equal(personalSummary(preview.state.records).count,24);
});

test('blessures, charges, première sortie et équipement restent propres à chaque chasseur',async()=>{
  const a=createSpeeState(), b=createSpeeState(), shelf=new PersonalShelf(a,legacy), other=new PersonalShelf(b);
  const one=new ExoHuntSession(shelf), two=new ExoHuntSession(other);
  const save={...one.hunt.save, tick:513,health:68,charge:50,kits:0};
  one.hunt={...one.hunt,save};
  one.outing.skip();
  one.gain({kits:2,charge:6});
  assert.equal(one.persist(),true);
  assert.equal(two.hunt.save.health,100);
  assert.equal(two.outing.state.phase,'tool');
  assert.equal(other.getItem(EXO_HUNT_KEY),null);
  const outfit=new ArsenalSession(shelf);
  assert.deepEqual(outfit.loadout,book[ARSENAL_KEY]);
  const slot=createSpeeStore('deux'),raw=await slot.exportSave(a);
  const resumed=(await slot.previewImport(raw)).state;
  const copy=new ExoHuntSession(new PersonalShelf(resumed));
  assert.equal(copy.outing.state.phase,'done');
  assert.deepEqual(copy.hunt.save,{...save,kits:2,charge:56});
  assert.ok(!other.getItem(OUTING_KEY));
  assert.equal(legacy.getItem(OUTING_KEY),JSON.stringify(book[OUTING_KEY]));
  copy.gain({kits:0,charge:10});copy.persist();
  assert.equal(a.records.entries[EXO_HUNT_KEY].charge,56);
  assert.equal(resumed.records.entries[EXO_HUNT_KEY].charge,66);
  assert.equal(new PersonalShelf(b,legacy).getItem(CLIMATE_KEY),null);
});

test('la copie ne charge ni clé étrangère, ni version future, ni faux honneur',async()=>{
  const state=createSpeeState();
  new PersonalShelf(state,legacy);
  for(const change of [
    r=>r.version++,
    r=>r.extension=true,
    r=>r.entries.CAMP_KEY={},
    r=>r.entries[OUTING_KEY].phase='god',
    r=>r.entries[CLIMATE_KEY].guard=-1,
    r=>r.entries[EXO_HUNT_KEY].honor=1000,
    r=>r.entries[EXO_HUNT_KEY].version=4,
    r=>r.entries[ARSENAL_KEY].main='future',
    r=>r.entries=JSON.parse('{"__proto__":{}}'),
    r=>r.entries=[],
  ]){
    const copy=structuredClone(state);
    change(copy.records);
    assert.ok(!isSpeeState(copy),String(change));
    await assert.rejects(createSpeeStore('essai').exportSave(copy));
  }
  for(const key of personalKeys){
    assert.equal(validPersonalRecords({version:1,entries:{[key]:{version:999}}}),false,key);
  }
});

test('migration locale partielle, relecture et reprise après échec d’un seul registre',()=>{
  const s=createSpeeState();
  const shelf=new PersonalShelf(s,{getItem(key){
    if(key===EXO_HUNT_KEY)return '{"version":99}';
    if(key===CLIMATE_KEY)throw Error('lecture refusée');
    return legacy.getItem(key);
  }});
  assert.match(shelf.warning,/illisibles/);
  assert.equal(shelf.getItem(EXO_HUNT_KEY),null);
  assert.equal(shelf.getItem(CLIMATE_KEY),null);
  assert.equal(shelf.getItem(OUTING_KEY),legacy.getItem(OUTING_KEY));
  assert.throws(()=>shelf.setItem(OUTING_KEY,'{"phase":"back"}'));
  assert.throws(()=>shelf.check());
  assert.equal(shelf.getItem(OUTING_KEY),legacy.getItem(OUTING_KEY));
  shelf.setItem(OUTING_KEY,legacy.getItem(OUTING_KEY));
  shelf.check();
  assert.ok(isSpeeState(s));
});

test('un soin au hangar peut précéder la première marche sur une autre planète',()=>{
  const shelf=new PersonalShelf(createSpeeState()), hunter=new ExoHuntSession(shelf);
  assert.ok(hunter.persist());
  assert.equal(shelf.getItem(EXO_HUNT_KEY),null);
  const old=hunter.hunt.save;
  hunter.hunt={...hunter.hunt,save:{...old,kits:0,health:43}};
  assert.ok(hunter.persist());
  const back=new ExoHuntSession(shelf);
  assert.deepEqual(back.hunt.save,{...old,kits:0,health:43});
});
