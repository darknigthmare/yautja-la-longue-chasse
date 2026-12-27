import {EARTH_REGISTER,isRegister,type Register} from './earthRegister';
import {fieldKit,readArchive,type FieldKit} from './fieldKit';

/** The flight keeps its own version and validation inside the portable envelope.
 * Existing save-v1 files and single-slot backups still use the original reader. */
export const BUNDLE_LIMIT=14*1024*1024;
const schema='spee/expedition-v1';
const invalid=()=>new Error('Archive d’expédition endommagée ou incompatible.');
const encoder=new TextEncoder();
async function signature(mission:string,field:string,register:Register){
  const payload=encoder.encode(JSON.stringify([schema,mission,field,register]));
  const hash=await crypto.subtle.digest('SHA-256',payload);
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
export async function packExpedition(mission:string,register:Register,kit=fieldKit()){
  const field=kit.exportArchive();
  if(!isRegister(register)||!readArchive(field))throw invalid();
  const copy=structuredClone(register);
  const digest=await signature(mission,field,copy);
  const text=JSON.stringify({schema,mission,field,register:copy,digest});
  if(encoder.encode(text).length>BUNDLE_LIMIT)throw invalid();
  return text;
}
export async function openExpedition(text:string,kit=fieldKit()){
  if(text.length>BUNDLE_LIMIT||encoder.encode(text).length>BUNDLE_LIMIT)throw invalid();
  let raw;
  try{raw=JSON.parse(text);}catch{throw invalid();}
  if(raw?.schema!==schema)return;
  const {mission,field,register,digest}=raw;
  const record=readArchive(field);
  if(!record||Object.keys(raw).length!==5||typeof mission!=='string'||!isRegister(register)||
     digest!==await signature(mission,field,register))throw invalid();
  return {mission,field,register,revision:kit.snapshot().revision,sites:record.sites.length,cells:record.cells};
}
export type Bundle=NonNullable<Awaited<ReturnType<typeof openExpedition>>>;

/** Only called after the user approves the preview and IndexedDB creates a
 * separate mission copy. FieldKit checks its own revision and external writers.
 * A storage refusal must leave the local register and equipment paired. */
export function restoreExpedition(box:Bundle,current:Register,kit:FieldKit=fieldKit(),storage:Storage=localStorage){
  const previous=storage.getItem(EARTH_REGISTER);
  const conflict=new Error('Le registre ou le paquetage a changé. Recharge le jeu avant de réessayer.');
  if(kit.snapshot().revision!==box.revision||previous!==null&&previous!==JSON.stringify(current))throw conflict;
  if(!isRegister(box.register)||!readArchive(box.field))throw invalid();
  if(previous!==null)storage.setItem(EARTH_REGISTER+'.previous',previous);
  storage.setItem(EARTH_REGISTER,JSON.stringify(box.register));
  try{
    const receipt=kit.importArchive(box.field,box.revision);
    if(!receipt.ok)throw conflict;
  }catch(error){
    if(previous===null)storage.removeItem(EARTH_REGISTER);
    else storage.setItem(EARTH_REGISTER,previous);
    throw error;
  }
  return structuredClone(box.register);
}
