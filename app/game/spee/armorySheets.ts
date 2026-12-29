import type {CSSProperties} from 'react';
import {portraits} from './ExoArsenalPortraits';
import manifest from './data/armorySheets.json';

declare const SPEE_EMBEDDED:Record<string,string>|undefined;
const {columns,width,height,sheets}=manifest;
const source=(file:string)=>typeof SPEE_EMBEDDED==='undefined'
  ? '/game/spee/hunters/'+file : SPEE_EMBEDDED[file];
const variable=(page:number)=>'--arsenal-'+page;

/** One URL per sheet even in the standalone file, where it may be a large
 * data URI. The CSS variables are attached only while the rack is open. */
export const rackStyle=Object.fromEntries(sheets.map(({file},i)=>
  [variable(i),'url("'+(source(file)??'')+'")'])) as CSSProperties;
export type Rack=ReadonlyMap<string,CSSProperties>;
const position=(i:number,n:number)=>(n===1?0:100*i/(n-1))+'%';
export function rackTile(page:number,i:number):CSSProperties {
  const rows=Math.ceil(sheets[page].keys.length/columns);
  return {
    backgroundImage:'var('+variable(page)+'), var(--rack)',
    backgroundSize:columns*100+'% '+rows*100+'%, 100% 100%',
    backgroundPosition:position(i%columns,columns)+' '+position(Math.floor(i/columns),rows)+', center',
  };
}

/** Decode the four small plates on demand. Place by key, never by list
 * position. Only missed keys need a live WebGL drawing surface. */
export function openRack(keys:readonly string[],show:(rack:Rack)=>void) {
  let stopped=false, cancel:(()=>void)|undefined;
  const cards=new Map<string,CSSProperties>(), wanted=new Set(keys);
  const load=async({file,keys:labels}:typeof sheets[number],page:number)=>{
    const url=source(file);
    if(!url||!labels.some(k=>wanted.has(k)))return;
    try{
      const image=new Image();
      image.src=url;
      await image.decode();
      if(stopped||image.naturalWidth!==columns*width||image.naturalHeight!==height*Math.ceil(labels.length/columns))return;
      labels.forEach((key,i)=>{if(wanted.has(key))cards.set(key,rackTile(page,i));});
      show(new Map(cards));
    }catch{ /* The original studio handles a missing or damaged file. */ }
  };
  void Promise.all(sheets.map(load)).then(()=>{
    const missing=keys.filter(k=>!cards.has(k));
    if(stopped||!missing.length)return;
    cancel=portraits(missing,rendered=>{
      if(stopped)return;
      for(const key of missing){
        const src=rendered.get(key);
        if(src)cards.set(key,{backgroundImage:'url('+src+'), var(--rack)'});
      }
      show(new Map(cards));
    });
  });
  return ()=>{stopped=true;cancel?.();};
}
