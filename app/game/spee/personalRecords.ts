import {ARENA_KEY,readArena} from './exoArena';
import {exoTrophies} from './exoTrophies';
import {EXO_HUNT_KEY,readExoHuntState} from './exoHuntState';
import {OUTING_KEY,readOuting} from './exoFirstOuting';
import {ARSENAL_KEY,readLoadout} from './exoArsenal';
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

/** The local records that used to belong to the browser. The key on the
 * left is stable, the actual reader is also used by the game. A slot never
 * gets a reference to Storage, even when it contains an imported key. */
const readers: Record<string,(raw:string)=>unknown> = {
  [EXO_HUNT_KEY]: raw => readExoHuntState(raw).status === 'ok' ? true : null,
  [OUTING_KEY]: readOuting,
  [ARENA_KEY]: readArena,
  [ARSENAL_KEY]: raw => readLoadout(JSON.parse(raw)),
  [BANNED_KEY]: readBanned,
  [CALLS_KEY]: readCallRegister,
  [CAMP_KEY]: readCampRegister,
  [CITY_KEY]: readCities,
  [CLIMATE_KEY]: readGuard,
  [EVENT_KEY]: readEventRegister,
  [HEARING_KEY]: readHearings,
  [MANDATE_KEY]: readMandates,
  [MISSION_KEY]: readMissionRegister,
  [PARTY_KEY]: readParty,
  [RITES_KEY]: readRites,
  [RIVAL_KEY]: readRivals,
  [RUIN_KEY]: readRuinRegister,
  [TITAN_KEY]: readTitans,
  [CONQUEST_KEY]: readConquest,
  [NATURALIST_KEY]: readNaturalist,
  [WRATH_KEY]: readWrathRegister,
  [FINDS_KEY]: readFindRegister,
  [DUEL_KEY]: readDuelRegister,
  [WAR_KEY]: readWarRegister,
};

export const personalKeys = Object.freeze(Object.keys(readers));
export type PersonalRecords = {version:1; entries:Record<string,unknown>};
export const RECORD_BYTES = 4 * 1024 * 1024;
const encoder = new TextEncoder();
const known = (key:string)=>Object.hasOwn(readers,key);
const object = (o:unknown)=>o !== null && typeof o === 'object' && !Array.isArray(o) &&
  (Object.getPrototypeOf(o) === Object.prototype || Object.getPrototypeOf(o) === null);
const invalid = ()=>new Error('Registre du chasseur illisible. La sauvegarde précédente est conservée.');
const limit = ()=>new Error('Les registres du chasseur dépassent 4 Mio. La sauvegarde précédente est conservée.');
export function recordSize(v:PersonalRecords) { return encoder.encode(JSON.stringify(v)).length; }

function accepted(key:string,raw:string){
  if (!known(key) || !raw || raw.length > RECORD_BYTES) return false;
  try { return readers[key](raw) != null; } catch { return false; }
}

export function validPersonalRecords(value:unknown):value is PersonalRecords {
  const v=value as PersonalRecords;
  if (!object(v) || v.version !== 1 || Object.keys(v).length !== 2 || !object(v.entries)) return false;
  try {
    if (recordSize(v) > RECORD_BYTES) return false;
    return Object.entries(v.entries).every(([key,data])=>accepted(key,JSON.stringify(data)));
  } catch { return false; }
}

export function oldRecords() {
  try { return typeof window === 'undefined' ? null : window.localStorage; } catch { return null; }
}

/** A read-only migration of independent records when resuming an old local
 * expedition. A fresh game, a copy and a slot already sealed by this version
 * never import anything from the last player. Each save owns plain JSON. */
export class PersonalShelf {
  private readonly data: PersonalRecords;
  private readonly failed = new Set<string>();
  readonly warning:string;
  constructor(host:{records?:PersonalRecords},legacy:Pick<Storage,'getItem'>|null=null) {
    if (host.records && !validPersonalRecords(host.records)) throw invalid();
    const fresh=!host.records;
    this.data = host.records ??= {version:1,entries:{}};
    let refused = 0;
    if (fresh && legacy) {
      for (const key of personalKeys) {
        try {
          const raw=legacy.getItem(key);
          if (raw===null) continue;
          if (!accepted(key,raw)) { refused++; continue; }
          this.data.entries[key]=JSON.parse(raw);
        } catch { refused++; }
      }
      if (recordSize(this.data)>RECORD_BYTES) {
        delete host.records;
        throw limit();
      }
    }
    this.warning = refused ? 'Certains anciens registres sont illisibles. Ils restent intacts dans ce navigateur.' : '';
  }
  getItem(key:string) {
    return known(key) && Object.hasOwn(this.data.entries,key) ? JSON.stringify(this.data.entries[key]) : null;
  }
  setItem(key:string,raw:string) {
    if (!accepted(key,raw)) {
      this.failed.add(key);
      throw invalid();
    }
    this.data.entries[key]=JSON.parse(raw);
    this.failed.delete(key);
  }
  /** Most original sessions catch storage exceptions to allow a retry. The
   * parent snapshot may not claim success if an individual write failed. */
  check() {
    if (this.failed.size) throw invalid();
    if (recordSize(this.data)>RECORD_BYTES) throw limit();
  }
}

export function personalSummary(records?:PersonalRecords) {
  if (!records) return null;
  const hunter=records.entries[EXO_HUNT_KEY],raw=hunter?JSON.stringify(hunter):null;
  const result=readExoHuntState(raw);
  if (!('state' in result)) return null;
  return {count:Object.keys(records.entries).length, honor:result.state.honor,
    trophies:exoTrophies(result.state).length,
    worlds:result.state.catalogue.length};
}
