import type {SpaceLog} from './space';
import {BUNDLE_LIMIT,openExpedition,packExpedition,type Bundle} from './expeditionArchive';
import type {Register} from './earthRegister';
import {damaged,fingerprint as digest,volumeInfo,type Volume,type SystemVolume} from './systemVolume';
import {cleanStages,commit,conflict,discardStage,disk,listSlots,readSlot,seal,stage,unseal} from './volumeStore';
import {isWorldFile,isWorldText,readWorldFile,worldFile} from './systemFile';
import {archiveSize,SHELF_BYTES,SHELF_COUNT,systems,systemReport,validPage,type SystemPage} from './systemMemory';
import { resettleExo,validWorks } from './exoSurface';
import { createHerd } from './wildlife';
import verdant from '../data/islesVerdantWorldV1.json' with {type:'json'};
import {convertSurveyFlight,isPlanetFlight} from './planetFlight';
import {withoutPlanetDEM} from './planetDEM';
import {beginDocking} from './docking';
import { expeditionHull, selectedHullId } from './hull';
import { SPEE_STATE_VERSION, destination, expeditionDefaults, trackingDefaults, explorationDefaults, createSpeeState, isSpeeState, missionDefaults, type SpeeState } from './simulation';

// No campaign, Isles, PIT or clan-war storage is opened by this module.
// Discarding an experimental profile never grants or removes native progress.
const SCHEMA = 'spee/save-v1';
const WORLD = 'earth-wgs84/enu-metres-v1';
const TERRAIN = [verdant.id, 'generator-v1', verdant.version, verdant.seed, 'tile-2m'].join('/');
const CATALOG = 'spee/local-v6/' + TERRAIN;
const RIVIERA = 'spee/local-v5/' + TERRAIN;
const TRACKING = 'spee/local-v4/' + TERRAIN;
const EXPLORATION = 'spee/local-v3/' + TERRAIN;
const EARTH_ONLY = 'spee/local-v2/' + TERRAIN;
const PREVIOUS = [RIVIERA, TRACKING, EXPLORATION, EARTH_ONLY, 'spee/local-v1', 'spee/local-v1/' + TERRAIN];
import {RECORD_BYTES,recordSize,type PersonalRecords} from './personalRecords';
export const MAX_SPEE_BYTES = 512 * 1024;
const encoder = new TextEncoder();
const invalid = () => new Error('Données SPEE invalides ou incomplètes. Le fichier est conservé.');
const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(id);

type Preview = { slotId: string; revision: number; state: SpeeState; migrated: boolean };

function checkSize(text:string,pages?:SystemPage[],records?:PersonalRecords,beforeParse=false) {
  if(typeof text!=='string')throw invalid();
  // Only bytes actually present in the two validated sections earn space.
  // Overlong scenes must still fail the original 512 KiB contract.
  const extra=beforeParse&&text.includes('"records"')?RECORD_BYTES:
    records?Math.min(RECORD_BYTES,recordSize(records)):0;
  const limit=MAX_SPEE_BYTES+extra+(beforeParse&&text.includes('"systemArchive"')?SHELF_BYTES:
    Array.isArray(pages)?Math.min(SHELF_BYTES,archiveSize(pages)):0);
  if(text.length>limit||encoder.encode(text).length>limit)
    throw new Error('Limite SPEE dépassée · mission 512 Kio, registres 4 Mio et systèmes archivés 6 Mio.');
}

// Keep unknown fields out of portable files, including values inherited from
// a different game mode. The simulation owns the actual gameplay constraints.
const shape = {...createSpeeState(),space:undefined,sortie:undefined,solarCuts:undefined,watch:undefined,guests:undefined,bay:undefined,stable:undefined,racing:undefined,civic:undefined,provinces:undefined,surveys:undefined,earthDuty:undefined,survivor:undefined,records:undefined,kennel:undefined,pursuit:undefined,shipDamage:undefined,shipLife:undefined,hullWalk:undefined,underway:undefined};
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
  if(space?.order==='surface'&&isSpeeState(state)&&state.sortie!==undefined){
    const flight=state.sortie,hull=expeditionHull(state);
    const converted=withoutPlanetDEM(()=>isPlanetFlight(flight,hull)?undefined:convertSurveyFlight(flight,hull));
    if(converted)state={...state,sortie:converted};
  }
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

async function encode(profileId: string, slotId: string, revision: number, state: SpeeState) {
  checkState(state);
  if (!Number.isSafeInteger(revision) || revision < 1) throw invalid();
  const body = canonical({
    schema: SCHEMA, worldKey: WORLD, catalog: CATALOG, profileId, slotId,
    revision, activeGameSeconds: state.time, payload: state,
  });
  checkSize(body,state.space?.systemArchive,state.records);
  const text = JSON.stringify({ ...JSON.parse(body), sha256: await digest(body) });
  checkSize(text,state.space?.systemArchive,state.records);
  return text;
}

async function decode(text: string, profileId: string, expectedSlot?: string): Promise<Preview> {
  checkSize(text,undefined,undefined,true);
  let data;
  try { data = JSON.parse(text); } catch { throw invalid(); }
  if(text.length>MAX_SPEE_BYTES/3)checkSize(text,data?.payload?.space?.systemArchive,data?.payload?.records);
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

type Source=string|Blob;
type Details=Preview&{bundle?:Bundle;worldCount?:number;worldSample?:ReturnType<typeof systemReport>};
type Head={slotId:string;revision:number;text:string|null;mission:string|null;root:Volume|null;retire:string[];tree:SystemVolume};
type Ticket={source?:Source;digest?:string};
type Reading={head:Head;index?:string;id:string;result?:SystemPage|null;job:Promise<SystemPage|null>};
const keyOf=(profileId:string,slotId:string):[string,string]=>[profileId,slotId];
const json=(text:string)=>new Blob([text],{type:'application/json'});

function residents(s:SpeeState){
  const log=s.space,ids=systems(log??{});
  if(log?.exo&&log.interstellar)ids.add(log.interstellar.systemId);
  return ids;
}
function verifyPage(state:SpeeState,page:SystemPage){
  if(!state.space||!validPage(page,state.space.biosphere?.clock??0,validWorks))throw damaged();
}
// Overlay unsaved changes as well. If a quota error interrupts a save the
// pilot still has an export path, including the last world they just left.
async function *merged(state:SpeeState,tree:SystemVolume,root:Volume|null){
  const skip=residents(state);
  const local=(state.space?.systemArchive??[]).slice().sort((a,b)=>a.system<b.system?-1:1);
  let i=0;
  for await(const p of tree.pages(root)){
    while(i<local.length&&local[i].system<=p.system){
      const entry=local[i++];skip.add(entry.system);yield entry;
    }
    if(!skip.has(p.system)){verifyPage(state,p);yield p;}
  }
  while(i<local.length)yield local[i++];
}
function withoutArchive(s:SpeeState){
  if(!s.space?.systemArchive)return s;
  const space={...s.space};
  delete space.systemArchive;
  return {...s,space};
}

export type SpeeStore=ReturnType<typeof createSpeeStore>;

export function createSpeeStore(profileId='local'){
  if(!validId(profileId))throw invalid();
  function fresh(slotId:string):Head{
    if(!validId(slotId))throw invalid();
    return {slotId,revision:0,text:null,mission:null,root:null,retire:[],tree:disk(keyOf(profileId,slotId))};
  }
  let head=fresh('main');
  let ready=true;
  let reading:Reading|undefined;
  let previewed:Ticket|null=null;
  let queue=Promise.resolve();
  function serial<T>(work:()=>Promise<T>){
    const job=queue.then(work);
    queue=job.then(()=>undefined,()=>undefined);
    return job;
  }
  async function saveSnapshot(s:SpeeState,target:Head,staged=false){
    if(s.space?.systemArchive)checkState(s);
    const {root,delta}=await target.tree.edit(target.root,s.space?.systemArchive??[],systems(s.space??{}));
    if(root&&!s.space)throw damaged();
    const state=withoutArchive(s),key=keyOf(profileId,target.slotId);
    if(!staged&&!delta.put.size&&!delta.retire.size&&target.mission&&canonical(state)===canonical(JSON.parse(target.mission).payload)){
      await commit(key,target.text,target.text!);
      return state;
    }
    const revision=target.revision+1;
    const mission=await encode(profileId,target.slotId,revision,state);
    const text=await seal(mission,root,delta);
    await commit(key,target.text,text,delta,target.retire,staged);
    Object.assign(target,{revision,mission,text,root,retire:[...delta.retire]});
    return state;
  }
  async function portable(s:SpeeState,h:Head,register?:Register,original?:string):Promise<Blob>{
    checkState(s);
    const pack=async(snapshot:SpeeState)=>{
      const text=original??await encode(profileId,h.slotId,h.revision||1,snapshot);
      return register?packExpedition(text,register):text;
    };
    if(!h.root)return json(await pack(s));
    // Keep old small JSON files readable by older versions of the game.
    const extra=s.space?.systemArchive??[];
    if(h.root.index[2]+extra.length<=SHELF_COUNT&&h.root.index[3]+archiveSize(extra)+h.root.index[2]<=SHELF_BYTES){
      const pending:SystemPage[]=[];
      for await(const page of merged(s,h.tree,h.root))pending.push(page);
      const state=withoutArchive(s);
      if(pending.length&&state.space)state.space.systemArchive=pending;
      return json(await pack(state));
    }
    const header=await pack(withoutArchive(s));
    return worldFile(header,merged(s,h.tree,h.root));
  }
  function exportFile(state:SpeeState,register?:Register){
    const copy=structuredClone(state),snapshot={...head},box=register&&structuredClone(register);
    return serial(()=>portable(copy,snapshot,box));
  }
  function previousFile(slotId=head.slotId){
    return serial(async()=>{
      const past=fresh(slotId);
      const backup=(await readSlot(keyOf(profileId,slotId)))?.previous;
      if(backup==null)return null;
      const directory=await unseal(backup);
      const snapshot=await decode(directory.mission,profileId,slotId);
      Object.assign(past,directory,{revision:snapshot.revision});
      return portable(snapshot.state,past,undefined,past.root?undefined:backup);
    });
  }
  async function inspect(source:Source,ticket:Ticket,target?:Head):Promise<Details>{
    const confirm=()=>{if(previewed!==ticket)throw new Error('Prévisualisation SPEE annulée.');};
    const parse=async(header:string)=>{
      confirm();
      const bundle=header.includes('spee/expedition-v1')?await openExpedition(header):undefined;
      const snapshot=await decode(bundle?.mission??header,profileId);
      return bundle?{...snapshot,bundle}:snapshot;
    };
    const streamed=typeof source==='string'?isWorldText(source):await isWorldFile(source);
    if(!streamed){
      if(typeof source!=='string'&&source.size>BUNDLE_LIMIT)throw invalid();
      const text=typeof source==='string'?source:await source.text();
      const plain=await parse(text);
      const signature=await digest(text);
      confirm();
      if(target&&ticket.digest!==signature)throw invalid();
      ticket.digest=signature;
      return plain;
    }
    const file=typeof source==='string'?new Blob([source]):source;
    let snapshot:Details|undefined;
    const sample:ReturnType<typeof systemReport>=[];
    const batch:SystemPage[]=[];
    let bytes=0;
    async function flush(){
      if(!target||!batch.length)return;
      const {root,delta}=await target.tree.edit(target.root,batch,new Set());
      confirm();
      await stage(keyOf(profileId,target.slotId),delta);
      target.root=root;batch.length=0;bytes=0;
    }
    const result=await readWorldFile(file,async header=>{
      snapshot=await parse(header);
      const {state}=snapshot,live=residents(state);
      if(!state.space||state.space.systemArchive)throw damaged();
      const log=state.space;
      return async page=>{
        confirm();
        if(live.has(page.system))throw damaged();
        verifyPage(state,page);
        if(sample.length<12)sample.push(...systemReport({cityMemory:undefined,exoDigs:undefined,exoGalleries:undefined,
          biosphere:log.biosphere&&{regions:[],fraction:0,clock:log.biosphere.clock},systemArchive:[page]} as SpaceLog));
        if(target){
          batch.push(page);bytes+=page.data.length;
          if(batch.length>=32||bytes>1048576)await flush();
        }
      };
    });
    if(!snapshot||target&&ticket.digest!==result.digest)throw damaged();
    await flush();confirm();
    ticket.digest=result.digest;
    return {...snapshot,worldCount:result.count,worldSample:sample};
  }
  function readWorld(id:string):SystemPage|null|Promise<SystemPage|null>{
    if(!head.root)return null;
    const index=head.root.index[1];
    if(reading&&reading.head===head&&reading.id===id&&reading.index===index)
      return reading.result===undefined?reading.job:reading.result;
    const pending:Reading={head,index,id,job:head.tree.get(head.root,id).then(page=>{
      if(head!==pending.head)throw conflict();
      if(index!==head.root?.index[1])return readWorld(id);
      return pending.result=page??null;
    })};
    reading=pending;
    pending.job.catch(()=>{if(reading===pending)reading=undefined;});
    return pending.job;
  }
  return {
    get slotId(){return head.slotId;},
    get revision(){return head.revision;},
    get volume(){return volumeInfo(head.root);},
    listWorlds(start=0,limit=24){return head.tree.list(head.root,start,limit);},
    async worldReport(state:SpeeState,id:string){
      const page=await head.tree.get(head.root,id);
      if(!page)return;
      verifyPage(state,page);
      const life=state.space!.biosphere;
      return systemReport({biosphere:life&&{clock:life.clock,regions:[],fraction:0},systemArchive:[page]} as SpaceLog)[0];
    },
    readWorld,
    listSlots(){
      return serial(async()=>{
        const keys=await listSlots(profileId);
        void cleanStages(profileId).catch(()=>{});
        return keys.flatMap(k=>Array.isArray(k)&&validId(k[1])?[k[1]]:[]);
      });
    },
    load(slotId='main'){
      return serial(async()=>{
        ready=false;
        const next=fresh(slotId);
        const row=await readSlot(keyOf(profileId,slotId));
        let state:SpeeState|null=null;
        if(row!==undefined){
          const directory=await unseal(row.current);
          const snapshot=await decode(directory.mission,profileId,slotId);
          if(directory.root&&!snapshot.state.space)throw damaged();
          Object.assign(next,directory,{revision:snapshot.revision,text:row.current});
          state=snapshot.state;
        }
        head=next;ready=true;reading=undefined;
        return state;
      });
    },
    async save(state:SpeeState){
      const copy=structuredClone(state),target=head;
      const flushed=new Set(state.space?.systemArchive);
      return serial(async()=>{
        if(!ready||head!==target)throw conflict();
        try{await saveSnapshot(copy,target);}catch(error){
          // A second tab may already have retired our index before we
          // reach the compare-and-swap. Distinguish that from a broken disk.
          if(target.root&&target.text!==(await readSlot(keyOf(profileId,target.slotId)))?.current)throw conflict();
          throw error;
        }
        // Keep anything the live simulation appended during the async save.
        // On refusal, every unsaved record remains available for export.
        const log=state.space;
        if(flushed.size&&log?.systemArchive){
          const keep=log.systemArchive.filter(p=>!flushed.has(p));
          if(keep.length)log.systemArchive=keep;else delete log.systemArchive;
        }
        return target.revision;
      });
    },
    exportFile,previousFile,
    exportSave(state:SpeeState){
      if(!head.root)return encode(profileId,head.slotId,head.revision||1,state);
      return exportFile(state).then(file=>file.text());
    },
    async previousCopy(slotId=head.slotId){
      const file=await previousFile(slotId);
      return file?await file.text():null;
    },
    previewImport(source:Source){
      const ticket:Ticket={};
      previewed=ticket;
      return serial(async()=>{
        const snapshot=await inspect(source,ticket);
        if(previewed!==ticket)throw new Error('Prévisualisation SPEE annulée.');
        ticket.source=source;
        return snapshot;
      });
    },
    cancelImport(){previewed=null;},
    importCopy(source:Source){
      const approved=previewed?.source===source?previewed:null;
      return serial(async()=>{
        if(!approved||approved!==previewed)throw new Error('Prévisualise le fichier SPEE avant de confirmer la copie.');
        const next=fresh('copy-'+crypto.randomUUID());
        try{
          const snapshot=await inspect(source,approved,next);
          if(approved!==previewed)throw new Error('Import SPEE annulé.');
          const state=await saveSnapshot(snapshot.state,next,!!next.root);
          head=next;ready=true;reading=undefined;
          if(approved===previewed)previewed=null;
          return {state,slotId:next.slotId};
        }catch(error){
          if(next.root)await discardStage(keyOf(profileId,next.slotId)).catch(()=>{});
          throw error;
        }
      });
    },
  };
}
