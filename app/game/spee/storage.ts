import {archiveSize,SHELF_BYTES,type SystemPage} from './systemMemory';
import { resettleExo } from './exoSurface';
import { createHerd } from './wildlife';
import verdant from '../data/islesVerdantWorldV1.json' with {type:'json'};
import {isPlanetFlight} from './planetFlight';
import {withoutPlanetDEM} from './planetDEM';
import {beginDocking} from './docking';
import { expeditionHull, selectedHullId } from './hull';
import { SPEE_STATE_VERSION, destination, expeditionDefaults, trackingDefaults, explorationDefaults, createSpeeState, isSpeeState, missionDefaults, type SpeeState } from './simulation';

// No campaign, Isles, PIT or clan-war storage is opened by this module.
// Discarding an experimental profile never grants or removes native progress.
const DATABASE = 'yautja.spee';
const SCHEMA = 'spee/save-v1';
const WORLD = 'earth-wgs84/enu-metres-v1';
const TERRAIN = [verdant.id, 'generator-v1', verdant.version, verdant.seed, 'tile-2m'].join('/');
const CATALOG = 'spee/local-v6/' + TERRAIN;
const RIVIERA = 'spee/local-v5/' + TERRAIN;
const TRACKING = 'spee/local-v4/' + TERRAIN;
const EXPLORATION = 'spee/local-v3/' + TERRAIN;
const EARTH_ONLY = 'spee/local-v2/' + TERRAIN;
const PREVIOUS = [RIVIERA, TRACKING, EXPLORATION, EARTH_ONLY, 'spee/local-v1', 'spee/local-v1/' + TERRAIN];
export const MAX_SPEE_BYTES = 512 * 1024;
const encoder = new TextEncoder();
const invalid = () => new Error('Données SPEE invalides ou incomplètes. Le fichier est conservé.');
const conflict = () => new Error('Cet emplacement a changé. Exporte ta session ou recharge la version enregistrée.');
const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(id);

type Slot = { current: string; previous: string | null };
type Preview = { slotId: string; revision: number; state: SpeeState; migrated: boolean };

function checkSize(text:string,pages?:SystemPage[],beforeParse=false) {
  if(typeof text!=='string')throw invalid();
  // Only the archive earns extra space. Arbitrary data or an oversized
  // live scene must still fail the original 512 KiB contract.
  const limit=MAX_SPEE_BYTES+(beforeParse&&text.includes('"systemArchive"')?SHELF_BYTES:
    Array.isArray(pages)?Math.min(SHELF_BYTES,archiveSize(pages)):0);
  if(text.length>limit||encoder.encode(text).length>limit)
    throw new Error('Limite SPEE dépassée · mission 512 Kio et systèmes archivés 6 Mio.');
}

// Keep unknown fields out of portable files, including values inherited from
// a different game mode. The simulation owns the actual gameplay constraints.
const shape = {...createSpeeState(),space:undefined,sortie:undefined,solarCuts:undefined,watch:undefined,shipLife:undefined,hullWalk:undefined,underway:undefined};
function checkState(state: unknown, legacy=false): asserts state is SpeeState {
  const known = (obj: object, model: object) => Object.keys(obj).every(k => Object.hasOwn(model, k));
  if (!isSpeeState(state) || !known(state, shape) || !known(state.manifest, shape.manifest) ||
      !known(state.player, shape.player) || !known(state.ship, shape.ship) ||
      !known(state.zone, shape.zone) || !known(state.origin, shape.origin)) throw invalid();
  if (legacy && state.phase === 'hangar') {
    // La classique est plus étroite ; ne pas rendre valides des positions
    // qui traversaient l'ancien skiff lors de l'import d'un fichier v1.
    const { x, z } = state.player;
    if (z < 7 && z > -7.5 && Math.abs(x) < 5.2 && (z < .64 || Math.abs(x) > .83)) throw invalid();
  }
  if (state.sortie !== undefined && (state.space?.order !== 'surface' ||
      !withoutPlanetDEM(() => isPlanetFlight(state.sortie, legacy ? null : expeditionHull(state))))) throw invalid();
}

/** Après contrôle d'intégrité et mise à niveau du catalogue. Aucune écriture,
 * aucune sélection de campagne et aucune réparation d'un manifeste inconnu. */
export function migrateSpeeState(value: unknown): SpeeState {
  if (!value || typeof value !== 'object' || !('version' in value)) throw invalid();
  if (typeof value.version === 'number' && value.version > SPEE_STATE_VERSION)
    throw new Error('Version SPEE plus récente non prise en charge. Le fichier est conservé.');
  let state: unknown = value;
  if (value.version === 1) {
    const manifest = 'manifest' in value && value.manifest;
    if (!manifest || typeof manifest !== 'object' || !('hull' in manifest) || manifest.hull !== 'skiff-01') throw invalid();
    state = { ...value, version: SPEE_STATE_VERSION, manifest: { ...manifest, hull: selectedHullId() } };
  }
  // Never touch the caller's record: the slot keeps its bytes until the next save.
  const {space} = state as Partial<SpeeState>;
  if (space?.exo) { state = structuredClone(state); resettleExo((state as SpeeState).space!); }
  checkState(state,value.version === 1);
  return state;
}

// The v1 orbit camera used ship.y as a zoom distance. It cannot be reused
// as a physical altitude. Never change the bytes held by the slot or preview.
function migrateMission(value: unknown) {
  const defaults = missionDefaults();
  const previous = value as Omit<SpeeState, keyof typeof defaults>;
  if (!previous || typeof previous !== 'object' ||
      !['hangar','cockpit','orbit','descent','flight','landing','landed','foot','ascent','docking'].includes(previous.phase) ||
      Object.keys(defaults).some(key => Object.hasOwn(previous, key)) ||
      !Number.isFinite(previous.ship?.y)) throw invalid();
  const state = { ...previous, ...defaults, physical: previous.time };
  if (state.phase === 'orbit' || state.phase === 'docking') {
    state.ship = { ...state.ship, y: defaults.orbitHeight };
  }
  return state;
}

// Sort object keys, never arrays. The digest covers the metadata as well as
// the payload. This is corruption detection, not a signature or authorization.
function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v) => {
    if (typeof v === 'number' && !Number.isFinite(v)) throw invalid();
    if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
    return Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]]));
  });
}

async function digest(text: string) {
  if (!globalThis.crypto?.subtle) throw new Error('Utilise HTTPS ou localhost pour vérifier les sauvegardes SPEE.');
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
}

async function encode(profileId: string, slotId: string, revision: number, state: SpeeState) {
  checkState(state);
  if (!Number.isSafeInteger(revision) || revision < 1) throw invalid();
  const body = canonical({
    schema: SCHEMA, worldKey: WORLD, catalog: CATALOG, profileId, slotId,
    revision, activeGameSeconds: state.time, payload: state,
  });
  checkSize(body,state.space?.systemArchive);
  const text = JSON.stringify({ ...JSON.parse(body), sha256: await digest(body) });
  checkSize(text,state.space?.systemArchive);
  return text;
}

async function decode(text: string, profileId: string, expectedSlot?: string): Promise<Preview> {
  checkSize(text,undefined,true);
  let data;
  try { data = JSON.parse(text); } catch { throw invalid(); }
  if(text.length>MAX_SPEE_BYTES/3)checkSize(text,data?.payload?.space?.systemArchive);
  if (data?.schema !== SCHEMA) throw new Error('Format ou version SPEE non pris en charge.');
  if (data.profileId !== profileId) throw new Error('Ce fichier appartient à un autre profil SPEE.');
  const migrated = PREVIOUS.includes(data.catalog);
  if ((!migrated && data.catalog !== CATALOG) || data.worldKey !== WORLD) throw new Error('Catalogue ou repère de terrain incompatible.');
  const { sha256, ...body } = data;
  if (Object.keys(body).length !== 8 || !validId(body.slotId) || expectedSlot && body.slotId !== expectedSlot ||
      !Number.isSafeInteger(body.revision) || body.revision < 1 || typeof sha256 !== 'string') throw invalid();
  let serialized;
  try { serialized = canonical(body); } catch { throw invalid(); }
  if (await digest(serialized) !== sha256) throw new Error('Le contenu du fichier SPEE a été altéré.');
  let state = body.payload;
  if(migrated){
    if(!state||typeof state!=='object'||Object.hasOwn(state,'herd')||state.siteId==='viaduc'||
      !Array.isArray(state.reports)||state.reports.some((r:unknown)=>typeof r!=='string'||r.startsWith('viaduc/'))) throw invalid();
    state={...state,herd:null};
  }
  if(body.catalog===RIVIERA){
    // Preserve the two original individuals, their history and the route.
    // The other 18 start at their initial positions on first load only.
    if(state.wildlife!==null){
      if(!state.wildlife||typeof state.wildlife!=='object'||Object.hasOwn(state.wildlife,'herd')) throw invalid();
      state.wildlife={...state.wildlife,herd:createHerd()};
    }
  } else if (body.catalog === EARTH_ONLY || body.catalog === EXPLORATION || body.catalog === TRACKING) {
    const defaults = body.catalog === TRACKING ? expeditionDefaults() : body.catalog === EXPLORATION ? trackingDefaults() : explorationDefaults();
    if (!state || typeof state !== 'object' || Object.keys(defaults).some(k => Object.hasOwn(state, k))) throw invalid();
    state = { ...state, ...defaults };
  } else if (migrated) state = migrateMission(state);
  // Legacy saves held the skiff in orbit during the entire docking timer.
  if(state?.version===1&&state.phase==='docking'&&!state.space&&state.progress===0&&state.ship?.y===408000&&state.thrust===0&&!state.abort)
    beginDocking(state);
  const current = migrateSpeeState(state);
  if(body.activeGameSeconds !== current.time) throw invalid();
  if(migrated&&body.catalog!==RIVIERA){
    const preTracking=body.catalog!==TRACKING;
    if(current.siteId==='riviera'||preTracking&&body.catalog!==EXPLORATION&&destination(current)!=='earth'||
      current.reports.some(r=>r.startsWith('riviera/')||/\/(wild|sighting)/.test(r)||preTracking&&r.endsWith('/trail'))) throw invalid();
  }
  return { slotId: body.slotId, revision: body.revision, state: current, migrated: migrated || state.version === 1 };
}

function storageError(error: unknown) {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return new Error('Espace insuffisant. Exporte la session puis réessaie.');
  }
  return new Error('Stockage SPEE indisponible. Tu peux exporter la session.');
}

async function transaction<T>(
  mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('slots');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch(error => { throw storageError(error); });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('slots', mode);
      const request = run(tx.objectStore('slots'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(storageError(tx.error));
    });
  } finally {
    db.close();
  }
}

function read(profileId: string, slotId: string) {
  if (!validId(slotId)) throw invalid();
  return transaction<Slot | undefined>('readonly', store => store.get([profileId, slotId]));
}

// IndexedDB serializes overlapping write transactions across tabs. Compare
// the exact bytes previously validated, then atomically rotate the backup.
// Never await a hash inside this transaction: it would auto-commit on idle.
async function commit(profileId: string, slotId: string, expected: string | null, current: string) {
  let failure: Error | undefined;
  await transaction('readwrite', store => {
    const key = [profileId, slotId];
    const request = store.get(key);
    request.onsuccess = () => {
      const row = request.result;
      if (expected === null ? row !== undefined : row?.current !== expected) {
        failure = conflict();
        return;
      }
      try {
        if (expected !== current) store.put({ current, previous: expected } satisfies Slot, key);
      } catch (error) {
        failure = storageError(error);
        store.transaction.abort();
      }
    };
    return request;
  }).catch(error => { throw failure ?? error; });
  if (failure) throw failure;
}

export type SpeeStore = ReturnType<typeof createSpeeStore>;

export function createSpeeStore(profileId = 'local') {
  if (!validId(profileId)) throw invalid();
  let head = { slotId: 'main', revision: 0, text: null as string | null };
  let ready = true;
  let previewed: { text?: string } | null = null;
  let queue = Promise.resolve();
  function serial<T>(work: () => Promise<T>) {
    const job = queue.then(work);
    queue = job.then(() => undefined, () => undefined);
    return job;
  }

  return {
    get slotId() { return head.slotId; },
    get revision() { return head.revision; },

    listSlots() {
      return serial(async () => {
        const keys = await transaction('readonly', store =>
          store.getAllKeys(IDBKeyRange.bound([profileId], [profileId, []])));
        return keys.flatMap(k => Array.isArray(k) && validId(k[1]) ? [k[1]] : []);
      });
    },
    load(slotId = 'main') {
      return serial(async () => {
        ready = false;
        const row = await read(profileId, slotId);
        const snapshot = row === undefined ? null : await decode(row?.current, profileId, slotId);
        head = { slotId, revision: snapshot?.revision ?? 0, text: row?.current ?? null };
        ready = true;
        return snapshot?.state ?? null;
      });
    },
    async save(state: SpeeState) {
      // The physics loop can mutate state while another operation is pending.
      const copy = structuredClone(state), target = head;
      return serial(async () => {
        // A load, even of this same slot, invalidates queued autosaves.
        if (!ready || head !== target) throw conflict();
        if (head.text && canonical(copy) === canonical(JSON.parse(head.text).payload)) {
          await commit(profileId, head.slotId, head.text, head.text);
          return head.revision;
        }
        const revision = head.revision + 1;
        const text = await encode(profileId, head.slotId, revision, copy);
        await commit(profileId, head.slotId, head.text, text);
        head.revision = revision;
        head.text = text;
        return revision;
      });
    },
    exportSave(state: SpeeState) {
      return encode(profileId, head.slotId, head.revision || 1, state);
    },
    previousCopy(slotId = head.slotId) {
      return serial(async () => {
        const backup = (await read(profileId, slotId))?.previous;
        if (backup == null) return null;
        await decode(backup, profileId, slotId);
        return backup;
      });
    },
    previewImport(text: string) {
      const attempt: { text?: string } = {};
      previewed = attempt;
      return serial(async () => {
        const snapshot = await decode(text, profileId);
        if (previewed !== attempt) throw new Error('Prévisualisation SPEE annulée.');
        attempt.text = text;
        return snapshot;
      });
    },
    cancelImport() { previewed = null; },
    importCopy(source: string) {
      const approved = previewed?.text === source ? previewed : null;
      return serial(async () => {
        if (!approved || approved !== previewed) throw new Error('Prévisualise le fichier SPEE avant de confirmer la copie.');
        const { state } = await decode(source, profileId);
        const slotId = 'copy-' + crypto.randomUUID();
        const text = await encode(profileId, slotId, 1, state);
        if (approved !== previewed) throw new Error('Import SPEE annulé.');
        await commit(profileId, slotId, null, text);
        head = { slotId, revision: 1, text };
        ready = true;
        if (approved === previewed) previewed = null;
        return { state, slotId };
      });
    },
  };
}
