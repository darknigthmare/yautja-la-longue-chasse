import {decodeSurvey} from './copernicus.ts';
import {surfaceGrid} from './copernicusMosaic.ts';
import type {SurveyTask} from './surveyProcessor.ts';

globalThis.onmessage=({data:{id,task}}:MessageEvent<{id:number;task:SurveyTask}>)=>{
  try{
    if('part' in task){
      const result=decodeSurvey(task.part,task.bytes);
      globalThis.postMessage({id,result},{transfer:[result.buffer]});
    }else{
      const result=surfaceGrid(task.cell,task.tiles)!;
      globalThis.postMessage({id,result},{transfer:[result.data.buffer,result.distances.buffer]});
    }
  }catch{globalThis.postMessage({id});}
};
