import {crowdBody} from './arenaBodies';
import {lineageBody} from './exoBodies';
import {peopleHome} from './exoPeoples';
import {reserveBody, reserveTrunk} from './exoReserveBodies';
import type {MeshBuffers, MeshRequest} from './meshDraft';

function build({draft:d,detail}:MeshRequest){
  switch(d.kind){
    case 'life':return lineageBody(d.lineage,detail);
    case 'home':return peopleHome(d.people,detail);
    case 'crowd':return crowdBody(d.form,detail);
    case 'tree':return reserveTrunk(d.form,d.slim,d.hues,detail);
    case 'work':{
      const levels=d.levels&&new Map(d.levels.map(([x,z,y])=>[x+','+z,y]));
      return reserveBody(d.work,d.path??[],(x,z)=>levels?.get(x+','+z)??0,d.hues,detail,d.seed);
    }
  }
}

function sculpt(request:MeshRequest):MeshBuffers {
  const mesh=build(request);
  const attributes=Object.entries(mesh.attributes).map(([name,a])=>({name,data:a.array as Float32Array,stride:a.itemSize}));
  const index=mesh.index!.array as Uint16Array|Uint32Array;
  mesh.dispose();
  return {attributes,index};
}

globalThis.onmessage=({data}:MessageEvent<MeshRequest>)=>{
  try{
    const reply=sculpt(data);
    globalThis.postMessage(reply,{transfer:[reply.index.buffer,...reply.attributes.map(a=>a.data.buffer)]});
  }catch{
    // One bad or unsupported model must leave the synchronous path usable.
    globalThis.postMessage(null);
  }
};
