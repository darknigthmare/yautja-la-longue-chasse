import {bake,type SculptOrder} from './shapeLibrary';
self.onmessage=({data}:MessageEvent<SculptOrder>)=>{
  try{
    const reply=bake(data);
    self.postMessage({data:reply.data,bytes:reply.bytes},{transfer:reply.transfers});
  }catch{self.postMessage(null);}
};
