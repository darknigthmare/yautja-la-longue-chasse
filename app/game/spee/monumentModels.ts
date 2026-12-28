import {Mason} from './monumentMason.ts';
import {bigBen,eiffel,obelisk,pisa,tokyo} from './monumentTowers.ts';
import {arch,brandenburg,colosseum,eye,eyeCapsule,eyeWheel,liberty,louvre,pyramid,redeemer,sphinx,taj} from './monumentStones.ts';
import places from './data/earthMonuments.json' with {type:'json'};

type Ring=readonly (readonly [number,number])[];
const fort=places.fort as unknown as Ring,small=places.louvre as unknown as Ring;
const kheops={base:[230.33,230.33],whole:146.6,now:138.5,course:.68} as const,queen={base:[46,46],whole:29.5,now:24,course:.9,hex:0xb79b6b} as const;
const makers:Record<string,(m:Mason)=>void>={
  eiffel,obelisk,arch,bigBen,tokyo,pisa,colosseum,sphinx,redeemer,taj,brandenburg,eye,eyeWheel,eyeCapsule,louvre:m=>louvre(m,small),liberty:m=>liberty(m,fort),
  kheops:m=>pyramid(m,kheops),khafre:m=>pyramid(m,{base:[215.25,215.25],whole:143.5,now:136.4,course:.9,casing:97}),
  menkaure:m=>pyramid(m,{base:[102.2,104.6],whole:65.5,now:61,course:.85,granite:11}),
  queenA:m=>pyramid(m,queen),queenB:m=>pyramid(m,{base:[31.5,31.5],whole:28,now:22,course:.9,hex:0xb79b6b}),queenC:m=>pyramid(m,{base:[35.5,35.5],whole:28.4,now:22,course:.9,hex:0xb79b6b}),
};
/** The model, near or far; several places may share one. */
export function monumentModel(id:string,fine=true){const m=new Mason(fine);makers[id.split('/')[0]](m);return m.done();}

