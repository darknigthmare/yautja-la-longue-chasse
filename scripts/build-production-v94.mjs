/** One production pipeline for npm and Vercel; legacy vinext/desktop commands stay separate. */
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const require = createRequire(import.meta.url);
const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const heapFlagV94=/^--(?:max[-_]old[-_]space[-_]size(?:[-_]percentage)?|max[-_]heap[-_]size|max[-_]semi[-_]space[-_]size)(?:=|$)/;
const heapEnvFlagV94=/(?:^|\s|")--(?:max[-_]old[-_]space[-_]size(?:[-_]percentage)?|max[-_]heap[-_]size|max[-_]semi[-_]space[-_]size)(?==|\s|"|$)/;
const memoryProbeV94=`const v8=require('node:v8'),os=require('node:os');console.log('YAUTJA_BUILD_MEMORY_V94 '+JSON.stringify({nodeVersion:process.version,heapLimitMiB:v8.getHeapStatistics().heap_size_limit/1048576,totalMemoryMiB:os.totalmem()/1048576,constrainedMemoryMiB:(process.constrainedMemory?.()??0)/1048576,availableMemoryMiB:(process.availableMemory?.()??0)/1048576}));`;

/** A short Node process reports limits only; it allocates no test workload,
 * runs no compiler and enables neither GC tracing nor heap snapshots. */
export function probeProductionMemoryV94(env,execArgv=[],spawn=spawnSync) {
  const result=spawn(process.execPath,[...execArgv,'--eval',memoryProbeV94],{
    env,encoding:'utf8',stdio:['ignore','pipe','pipe'],shell:false,timeout:5000,maxBuffer:65536,
  });
  if(result.error||result.signal||result.status!==0)return null;
  try {
    const line=result.stdout?.split('\n').findLast(value=>value.startsWith('YAUTJA_BUILD_MEMORY_V94 '));
    const memory=JSON.parse(line?.slice('YAUTJA_BUILD_MEMORY_V94 '.length));
    return Number.isFinite(memory.heapLimitMiB)&&memory.heapLimitMiB>0?memory:null;
  } catch {return null;}
}

function nextMemoryV94(env,execArgv,probeMemory) {
  // Keep explicit CLI memory flags as well as NODE_OPTIONS. Other parent CLI
  // flags (for example the test runner's --test) must not enter the Next CLI.
  const memoryArgs=[];
  for(let index=0;index<execArgv.length;index++) {
    const arg=execArgv[index];
    if(!heapFlagV94.test(arg))continue;
    memoryArgs.push(arg);
    if(!arg.includes('=')&&execArgv[index+1]&&!execArgv[index+1].startsWith('-'))memoryArgs.push(execArgv[++index]);
  }
  const baseline=probeMemory(env,memoryArgs);
  const explicit=memoryArgs.length>0||heapEnvFlagV94.test(env.NODE_OPTIONS??'');
  const diagnostic={policy:explicit?'explicit-memory-options-preserved':'native-default-preserved',baseline,candidate:null};
  // 3 GiB old-space can INCREASE Node 24's native default on an 8 GiB host.
  // Apply it only when an actual second probe proves a lower total heap limit.
  // This bounds JS heap, not native/buffer RSS or all worker processes together.
  if(!explicit&&baseline?.heapLimitMiB>3072) {
    const candidateEnv={...env,NODE_OPTIONS:[env.NODE_OPTIONS,'--max-old-space-size=3072'].filter(Boolean).join(' ')};
    const candidate=probeMemory(candidateEnv,memoryArgs);
    diagnostic.candidate=candidate;
    if(candidate&&candidate.heapLimitMiB<baseline.heapLimitMiB) {
      diagnostic.policy='conditional-old-space-3072';
      return {env:candidateEnv,execArgv:memoryArgs,diagnostic};
    }
  }
  if(!baseline)diagnostic.policy=explicit?'explicit-memory-options-preserved-probe-unavailable':'native-default-preserved-probe-unavailable';
  return {env,execArgv:memoryArgs,diagnostic};
}
function nextExecutable(root) {
  const manifestPath = require.resolve('next/package.json', {paths:[root]});
  const manifest = JSON.parse(readFileSync(manifestPath,'utf8'));
  const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.next;
  if (typeof bin !== 'string' || !bin) throw new Error('Le binaire Next.js installé est introuvable. Exécute npm ci.');
  return resolve(dirname(manifestPath),bin);
}
export function productionBuildStepsV94(root, nextCli) {
  return [
    ['native-git', [resolve(root,'scripts/ensure-self-contained-git-v89.mjs')]],
    ['dlc', [resolve(root,'scripts/prepare-installed-dlc.mjs')]],
    ['audio', [resolve(root,'scripts/build-audio-manifest.mjs')]],
    ['pit-dlc', [resolve(root,'scripts/prepare-pit-dlc-web.mjs')]],
    ['next', [nextCli,'build','--webpack']],
    ['pit-css', [resolve(root,'scripts/verify-pit-built-css-v61.mjs')]],
    ['native-origin', [resolve(root,'scripts/vercel-native-origin-v89.mjs')]],
    ['static-output', [resolve(root,'scripts/compact-vercel-static-v87.mjs')]],
  ].map(([id,args]) => ({id,command:process.execPath,args}));
}
export function runProductionBuildV94({root=projectRoot,nextCli,spawn=spawnSync,log=console.log,env=process.env,
  execArgv=process.execArgv,probeMemory=probeProductionMemoryV94}={}) {
  for(const step of productionBuildStepsV94(root,nextCli ?? nextExecutable(root))) {
    log(`[production] ${step.id}`);
    // Next 16.3.5 reads this module-task limit without replacing its build
    // worker. Four tasks still OOMed remotely: serialize by default as another
    // hypothesis to qualify. Preserve explicit limits and all build checks.
    let stepEnv=env,stepArgs=step.args;
    if(step.id==='next') {
      const memory=nextMemoryV94({...env,NEXT_WEBPACK_PARALLELISM:env.NEXT_WEBPACK_PARALLELISM??'1'},execArgv,probeMemory);
      stepEnv=memory.env;stepArgs=[...memory.execArgv,...step.args];
      log(`[production] Parallélisme des modules Webpack : ${stepEnv.NEXT_WEBPACK_PARALLELISM}`);
      log(`[production] Configuration mémoire Next : ${JSON.stringify(memory.diagnostic)}`);
    }
    const result=spawn(step.command,stepArgs,{cwd:root,stdio:'inherit',shell:false,env:stepEnv});
    if(result.error || result.signal || result.status !== 0) {
      log(`[production] Échec de ${step.id}; les étapes suivantes ne seront pas exécutées.`);
      return {ok:false,step:step.id,exitCode:Number.isInteger(result.status)&&result.status>0?result.status:1};
    }
  }
  return {ok:true,step:null,exitCode:0};
}
if(process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { process.exitCode=runProductionBuildV94().exitCode; }
  catch(error) { console.error(error instanceof Error?error.message:'Build de production interrompu.');process.exitCode=1; }
}
