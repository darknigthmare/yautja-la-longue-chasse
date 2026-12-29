import {Texture,RepeatWrapping} from 'three';

type Sheet={paths:string[];size:number;type:string;sha256:string};
declare const SPEE_EMBEDDED:Record<string,string>|undefined;
declare const SPEE_SEGMENTS:Record<string,Sheet>|undefined;
export const earthAsset=(name:string)=>typeof SPEE_EMBEDDED==='undefined'
  ? name.startsWith('/game/mobility/')||name.startsWith('/game/models/')||name.startsWith('/game/spee/terre/')||name.startsWith('/game/the-pit/campaign-rivals/')?name:name.startsWith('relief/')?'/game/spee/'+name:'/game/spee/'+(name.startsWith('may/')||['blue-marble-200405.jpg','night-2012.png','stars.json'].includes(name)?'earth/':'solar/')+name
  : SPEE_EMBEDDED[name];
export const pitPortrait=(id:string)=>earthAsset('/game/the-pit/campaign-rivals/'+id+'/portrait.webp');
export const lunarDisc=typeof SPEE_SEGMENTS==='undefined'?'moon.jpg':'lunar-disc.jpg';

// Classic scripts also work in local folders where fetch(file://…) fails.
// Never use a shared callback: a cancelled fragment may still arrive late.
function fragment(path:string,signal:AbortSignal){
  return new Promise<Uint8Array<ArrayBuffer>>((resolve,reject)=>{
    signal.throwIfAborted();
    const tag:HTMLScriptElement & {speeImage?:string}=document.createElement('script');
    const clear=()=>{
      signal.removeEventListener('abort',cancel);
      tag.onload=tag.onerror=null;
      delete tag.speeImage;
      tag.remove();
    };
    const cancel=()=>{clear();reject(signal.reason);};
    tag.onload=()=>{
      const encoded=tag.speeImage;
      clear();
      try{
        if(!encoded||encoded.length>2_400_000)throw Error('Fragment de texture invalide');
        const binary=atob(encoded);
        const bytes=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
        resolve(bytes);
      }catch(error){reject(error);}
    };
    tag.onerror=()=>{clear();reject(Error('Fragment de texture absent'))};
    signal.addEventListener('abort',cancel,{once:true});
    tag.src=path;
    document.head.appendChild(tag);
  });
}

async function source(name:string,signal:AbortSignal){
  signal.throwIfAborted();
  const sheet=typeof SPEE_SEGMENTS==='undefined'?undefined:SPEE_SEGMENTS[name];
  if(!sheet){
    const url=earthAsset(name);
    if(!url)throw Error('Média non livré');
    const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('Texture indisponible');
    return res.blob();
  }
  if(!Number.isSafeInteger(sheet.size)||sheet.size<1||sheet.size>128*1024*1024||!/^([a-f0-9]{64})$/.test(sheet.sha256))throw Error('Index de média invalide');
  const bytes=new Uint8Array(sheet.size);
  let offset=0;
  for(const path of sheet.paths){
    const piece=await fragment(path,signal);
    bytes.set(piece,offset);
    offset+=piece.length;
  }
  signal.throwIfAborted();
  if(offset!==sheet.size)throw Error('Média incomplet');
  if(globalThis.crypto?.subtle){
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    if(digest.some((n,i)=>n!==parseInt(sheet.sha256.slice(2*i,2*i+2),16)))
      throw Error('Média endommagé');
  }
  return new Blob([bytes],{type:sheet.type});
}

/** The small single-document build still carries ETOPO5. Both the web game
 * and the streamed folder carry the full 60 arc-second atlas. */
export const hasReliefFiles=()=>typeof document!=='undefined'&&typeof DecompressionStream!=='undefined'&&
  (typeof SPEE_EMBEDDED==='undefined'||typeof SPEE_SEGMENTS!=='undefined');

export const hasNameFiles=()=>typeof document!=='undefined'&&typeof DecompressionStream!=='undefined'&&
  (typeof SPEE_EMBEDDED==='undefined'||typeof SPEE_SEGMENTS!=='undefined'||!!SPEE_EMBEDDED['relief/recherche-000.bin']);

export async function reliefBytes(file:{file:string;size:number;sha256:string},signal:AbortSignal){
  const media=await source(file.file,signal);
  signal.throwIfAborted();
  if(media.size!==file.size)throw Error('Secteur de relief incomplet');
  if(typeof SPEE_SEGMENTS==='undefined'&&globalThis.crypto?.subtle){
    const sum=new Uint8Array(await crypto.subtle.digest('SHA-256',await media.arrayBuffer()));
    if(sum.some((v,i)=>v!==parseInt(file.sha256.slice(2*i,2*i+2),16)))throw Error('Secteur de relief endommagé');
  }
  signal.throwIfAborted();
  return media;
}

/** GLB models take the same checked route as imagery, on web, file: and in a single HTML. */
/** Load one authorised catalogue plate, cancellable on tab or model change. */
export function vehicleImage(file:string,signal:AbortSignal){
  if(!file.startsWith('/game/mobility/')||file.includes('..'))throw Error('Planche inconnue');
  return source(file,signal);
}
export async function modelBytes(url:string,signal:AbortSignal){
  const media=await source(url,signal);
  signal.throwIfAborted();
  const bytes=await media.arrayBuffer();
  signal.throwIfAborted();
  const header=new DataView(bytes);
  if(bytes.byteLength<20||header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||
    header.getUint32(8,true)!==bytes.byteLength)throw Error('Modèle GLB invalide');
  return bytes;
}

// Only one full-resolution local image is ever being read and decoded.
// A scene change cancels pending requests before they reach the loader.
let queue=Promise.resolve();
export function readOrbitImage(name:string,signal:AbortSignal,flip=false){
  const request=queue.then(async()=>{
    signal.throwIfAborted();
    await new Promise<void>(ready=>{
      if(typeof requestIdleCallback==='function')requestIdleCallback(()=>ready(),{timeout:100});
      else setTimeout(ready,0);
    });
    signal.throwIfAborted();
    const lifetime=new AbortController();
    const cancel=()=>lifetime.abort();
    signal.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(cancel,12000);
    try{
      const data=await source(name,lifetime.signal);
      lifetime.signal.throwIfAborted();
      const bitmap=await createImageBitmap(data,{colorSpaceConversion:'none',imageOrientation:flip?'flipY':'from-image'});
      if(lifetime.signal.aborted){bitmap.close();lifetime.signal.throwIfAborted();}
      return bitmap;
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
    }
  });
  queue=request.then(()=>{},()=>{});
  return request;
}

// A bitmap has a separate lifetime from the renderer's GPU allocation.
// Release both and prevent late decodes from repopulating a disposed map.
export function orbitTexture(name:string,ready?:(map:Texture)=>void,failed?:()=>void){
  const texture=new Texture();
  texture.wrapS=RepeatWrapping;
  const controller=new AbortController();
  const dispose=()=>{
    texture.removeEventListener('dispose',dispose);
    controller.abort();
    (texture.image as ImageBitmap|null)?.close();
    texture.image=null;
  };
  texture.addEventListener('dispose',dispose);
  void readOrbitImage(name,controller.signal,true).then(image=>{
    if(controller.signal.aborted){image.close();return;}
    texture.image=image;
    texture.needsUpdate=true;
    ready?.(texture);
  },()=>{if(!controller.signal.aborted)failed?.();});
  return texture;
}

// Three.js requires a new GPU allocation when the image size changes.
// Keep the texture object shared by the cockpit, the globe and ground.
export function refineTexture(texture:Texture,name:string,signal:AbortSignal){
  return readOrbitImage(name,signal,true).then(image=>{
    if(signal.aborted){image.close();return;}
    const close=()=>{
      texture.removeEventListener('dispose',close);
      image.close();
      texture.image=null;
    };
    texture.dispose();
    texture.addEventListener('dispose',close);
    texture.image=image;
    texture.needsUpdate=true;
  });
}
