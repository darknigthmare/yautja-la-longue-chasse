import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {homeworldSceneSsrV78} from '/workspace/scratch/9a95cd89e836/yautja-la-longue-chasse/tests/helpers/homeworld-scene-ssr-v78.mjs';
const qa=homeworldSceneSsrV78(), lead=qa.load('app/game/systems/warpPrototypeLeadV9.ts'), search=qa.load('app/game/systems/warpPrototypeSearchV10.ts');
const ownerCreatedAt='2026-12-10T15:00:00.000Z',hullInstanceId='hull:prototype-search-v10';
const leadContext={ownerCreatedAt,hullInstanceId,blooded:true,personalShip:true,adjutant:true};
let dossier=null;
function act(command){const result=lead.actWarpPrototypeLeadV9(dossier,leadContext,{...command,expectedRevision:dossier?.revision??0});if(!result.accepted)throw Error(result.message);dossier=result.state;}
act({type:'start'});
for(const post of lead.WARP_PROTOTYPE_LEAD_POSTS_V9){while(dossier.position<post.position)act({type:'walk',direction:1});act({type:'observe',postId:post.id});}
while(dossier.position>0)act({type:'walk',direction:-1});
act({type:'report',conclusion:'trace-prototype'});
const context={ownerCreatedAt,hullInstanceId,leadRecord:dossier,currentSystemId:'system-oseris',shipAvailable:true,councilAllowed:true};
const start=search.actWarpPrototypeSearchV10(null,context,{type:'start',intent:'council',expectedRevision:0}).state;
const a=search.actWarpPrototypeSearchV10(start,context,{type:'fly',x:1,y:0,ticks:1,expectedRevision:1}).state;
const b=search.actWarpPrototypeSearchV10(start,context,{type:'fly',x:-1,y:0,ticks:1,expectedRevision:1}).state;
const command={type:'fly',x:0,y:-1,ticks:1,expectedRevision:2};
const expected=search.actWarpPrototypeSearchV10(a,context,command), actual=search.actWarpPrototypeSearchV10(b,context,command);
const sha=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const report={executedAt:new Date().toISOString(),scope:'Native reducers plus the pre-fix numeric UI stale guard; not a browser execution.',
  sourceHashes:Object.fromEntries(['app/game/WarpPrototypeSearchSceneV10.tsx','app/game/systems/warpPrototypeSearchV10.ts','app/game/systems/warpPrototypeLeadV9.ts'].map(path=>[path,sha(path)])),
  aRevision:a.revision,bRevision:b.revision,aValid:search.inspectWarpPrototypeSearchV10(a,ownerCreatedAt).status,bValid:search.inspectWarpPrototypeSearchV10(b,ownerCreatedAt).status,
  aPosition:a.flight.position,bPosition:b.flight.position,pendingCommand:command,
  numericGuardMarksStale:b.revision!==command.expectedRevision&&!(b.revision===command.expectedRevision+1&&JSON.stringify(b.lastCommand)===JSON.stringify(command)),
  retryAccepted:actual.accepted,expectedPosition:expected.state.flight.position,actualPosition:actual.state.flight.position};
writeFileSync('/tmp/yautja-v10-same-revision-before.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
