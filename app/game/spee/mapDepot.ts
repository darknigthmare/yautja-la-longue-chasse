import { localMaps, localRegions } from './osm';
import { readOSM, OSM_MAX_BYTES, type OSMExtract } from './osmImport';
import { attachElevation, detachElevation } from './elevation';
import { readHGT } from './hgt';
import { createTerrain } from './terrainModel';
import type { Site } from './geo';

type ElevationFile={name:string;data:ArrayBuffer};
type Package={id:string;geometry:string;hgt?:ElevationFile};
const MAX_MAPS=6;
const store='sectors';
const encoder=new TextEncoder();
const digest=async (bytes:ArrayBuffer|Uint8Array<ArrayBuffer>)=>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');

async function identity(geometry:string,hgt?:ElevationFile) {
  const grid=hgt?hgt.name.toUpperCase()+await digest(hgt.data):'';
  return 'map-'+(await digest(encoder.encode(geometry+'\n'+grid))).slice(0,40);
}

function database(write?:Package) {
  return new Promise<Package[]>((resolve,reject)=>{
    const open=indexedDB.open('yautja.spee.maps',1);
    open.onerror=()=>reject(open.error);
    open.onupgradeneeded=()=>open.result.createObjectStore(store,{keyPath:'id'});
    open.onsuccess=()=>{
      const db=open.result,transaction=db.transaction(store,write?'readwrite':'readonly');
      const table=transaction.objectStore(store);
      let result:Package[]=[];
      transaction.oncomplete=()=>{db.close();resolve(result);};
      transaction.onabort=()=>{db.close();reject(transaction.error??new Error('Stockage de secteurs plein.'));};
      if(write) {
        const count=table.count();
        count.onsuccess=()=>{
          if(count.result>=MAX_MAPS) transaction.abort();
          else table.put(write);
        };
      } else {
        const read=table.getAll();
        read.onsuccess=()=>{result=read.result;};
      }
    };
  });
}
function prepare(id:string,data:OSMExtract,hgt?:ElevationFile) {
  const [lon,lat]=data.origin;
  const site:Site={id,name:data.name,lat,lon,altitude:0,fictional:false,biome:'grass'};
  if(hgt) {
    const grid=readHGT(hgt.data,hgt.name);
    const [west,south,east,north]=data.bounds;
    const origin=grid.sample(lat,lon);
    if(origin===null||origin< -500||origin>9000||
      [west,east].some(x=>[south,north].some(y=>grid.sample(y,x)===null))) {
      throw new Error('Choisis une tuile HGT couvrant le centre et les quatre coins du quartier.');
    }
    attachElevation(id,grid);
  }
  localRegions.set(id,data);
  return site;
}

/** Never store the raw XML, only the filtered geometry, attribution and optional grid. */
export async function installMap(file:File,hgt?:File):Promise<Site> {
  if(file.size>OSM_MAX_BYTES) throw new Error('Extrait OSM trop grand. Limite de 8 Mio.');
  if(hgt&&hgt.size>3601*3601*2) throw new Error('Fichier HGT trop grand.');
  const data=readOSM(await file.text(),file.name);
  const geometry=JSON.stringify(data);
  if(encoder.encode(geometry).length>OSM_MAX_BYTES) throw new Error('Réduis l’emprise du quartier.');
  const grid=hgt?{name:hgt.name,data:await hgt.arrayBuffer()}:undefined;
  const id=await identity(geometry,grid);
  const known=localMaps.get(id);
  if(known) return known;
  if(localMaps.size>=MAX_MAPS) throw new Error('Six secteurs locaux déjà installés.');
  const site=prepare(id,data,grid);
  try {
    const m=createTerrain(site);
    if(!m.pad||m.landing(m.pad.x,m.pad.z)||m.blocked(m.pad.x,m.pad.z+8,m.height(m.pad.x,m.pad.z+8))) {
      throw new Error('Aucune aire de pose sûre dans ce secteur. Choisis une autre emprise.');
    }
    await database({id,geometry,hgt:grid});
    localMaps.set(id,site);
    return site;
  } catch(error) {
    localRegions.delete(id);detachElevation(id);
    throw error;
  }
}
let loading:Promise<void>|undefined;
export function loadMaps():Promise<void> {
  return loading??=database().then(async rows=>{
    let warning:unknown;
    for(const {id,geometry,hgt} of rows) {
      try {
      if(localMaps.has(id)) continue;
      if(id!==await identity(geometry,hgt)) throw new Error('L’empreinte d’un quartier local ne correspond plus.');
      const data=readOSM(geometry,'secteur.json');
      localMaps.set(id,prepare(id,data,hgt));
      } catch(error) {warning=error;}
    }
    if(warning) throw warning;
  }).catch(error=>{loading=undefined;throw error;});
}
