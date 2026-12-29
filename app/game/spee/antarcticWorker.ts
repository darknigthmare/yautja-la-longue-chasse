import {polarRaster,type PolarRequest} from './antarcticRaster.ts';

globalThis.onmessage=({data:{id,frame,data}}:MessageEvent<PolarRequest>)=>{
  try{
    const job=polarRaster(frame,data);
    if(job&&job.draw(Infinity)){
      const image=job.image;
      globalThis.postMessage({id,image},{transfer:[image.buffer.buffer]});
      return;
    }
  }catch{ /* The owner can retry in small slices on its next frame. */ }
  globalThis.postMessage({id});
};
