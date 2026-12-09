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

/** NODE_OPTIONS uses double quotes and escapes within them, not shell parsing.
 * Retain each untouched token's raw spelling so preload paths and other values
 * keep their spaces, quotes and backslashes. Invalid input is never rewritten. */
function partitionMemoryOptionsV94(input='') {
  const tokens=[];let start=-1,value='',quoted=false;
  for(let index=0;index<input.length;index++) {
    const char=input[index];
    if(char===' '&&!quoted) {
      if(start!==-1)tokens.push({value,raw:input.slice(start,index)});
      start=-1;value='';continue;
    }
    if(start===-1)start=index;
    if(char==='\\'&&quoted) {
      if(index+1===input.length)return null;
      value+=input[++index];
    } else if(char==='"')quoted=!quoted;
    else value+=char;
  }
  if(quoted)return null;
  if(start!==-1)tokens.push({value,raw:input.slice(start)});
  const kept=[],memoryArgs=[];
  for(let index=0;index<tokens.length;index++) {
    const token=tokens[index];
    if(heapFlagV94.test(token.value)) {
      memoryArgs.push(token.value);
      if(!token.value.includes('=')&&tokens[index+1]&&!tokens[index+1].value.startsWith('-'))memoryArgs.push(tokens[++index].value);
      continue;
    }
    kept.push(token.raw);
  }
  return {retainedOptions:kept.join(' '),memoryArgs};
}

function canonicalMemoryOptionsV94(args) {
  const options=new Map();
  for(let index=0;index<args.length;index++) {
    const arg=args[index],equals=arg.indexOf('=');
    const flag=(equals<0?arg:arg.slice(0,equals)).replaceAll('_','-');
    const value=equals<0?args[++index]:arg.slice(equals+1);
    options.set(flag,value);
  }
  return [...options].map(([flag,value])=>`${flag}=${value}`).join(' ');
}

function nextParallelismV94(configured) {
  const value=Number(configured);
  const explicit=typeof configured==='string'&&configured.trim()!==''&&Number.isInteger(value)&&value>=1&&value<=4;
  return {value:explicit?String(value):'2',policy:explicit?'explicit-bounded-tasks':configured===undefined?'default-two-tasks':'invalid-module-limit-replaced'};
}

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
  // Probe explicit CLI memory flags as well as NODE_OPTIONS. Other parent CLI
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
  const limits=[baseline?.totalMemoryMiB,baseline?.constrainedMemoryMiB]
    .filter(value=>Number.isFinite(value)&&value>0);
  const memoryBudgetMiB=limits.length?Math.min(...limits):null;
  const diagnostic={policy:explicit?'explicit-memory-options-preserved':'native-default-preserved',baseline,memoryBudgetMiB,candidate:null};
  const partition=partitionMemoryOptionsV94(env.NODE_OPTIONS);
  // b0c64bb reduced a 15.7 GiB CI runner's 4144 MiB native heap to 3120 MiB,
  // then the real TypeScript checker exhausted that artificial limit. Apply
  // the constrained-builder policy only when the probe establishes <=8 GiB.
  // The same env reaches the compiler and TypeScript worker: 4 GiB leaves
  // headroom beyond the observed 3 GiB type-check failure. A reducing probe
  // still prevents raising a smaller native or explicit limit.
  // Unknown capacity and larger hosts retain their native or explicit limits.
  // This bounds JS heap, not native/buffer RSS or all workers combined.
  if(memoryBudgetMiB!==null&&memoryBudgetMiB<=8192&&baseline?.heapLimitMiB>4096) {
    if(partition!==null) {
      const candidateEnv={...env,NODE_OPTIONS:[partition.retainedOptions,'--max-old-space-size=4096'].filter(Boolean).join(' ')};
      const candidate=probeMemory(candidateEnv,[]);
      diagnostic.candidate=candidate;
      if(candidate&&candidate.heapLimitMiB<baseline.heapLimitMiB) {
        diagnostic.policy=explicit?'conditional-old-space-4096-replaced-explicit':'conditional-old-space-4096';
        return {env:candidateEnv,execArgv:[],diagnostic};
      }
    }
  }
  // Node gives CLI flags priority over NODE_OPTIONS. Next 16.3.5's Worker
  // parses these in the opposite order, so a low CLI limit could become high
  // again. Canonicalize memory aliases with CLI priority in one environment,
  // and verify the same effective heap before letting that Worker inherit it.
  if(partition&&(memoryArgs.length||partition.memoryArgs.length)) {
    const nodeOptions=[partition.retainedOptions,canonicalMemoryOptionsV94([...partition.memoryArgs,...memoryArgs])].filter(Boolean).join(' ');
    if(memoryArgs.length||nodeOptions!==env.NODE_OPTIONS) {
      const normalizedEnv={...env,NODE_OPTIONS:nodeOptions};
      const normalized=baseline?probeMemory(normalizedEnv,[]):null;
      diagnostic.normalized=normalized;
      if(baseline&&normalized?.heapLimitMiB===baseline.heapLimitMiB) {
        diagnostic.policy='explicit-memory-options-harmonized';
        return {env:normalizedEnv,execArgv:[],diagnostic};
      }
      diagnostic.policy='worker-memory-policy-unverified';
      return {env,execArgv:memoryArgs,diagnostic,refused:true};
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
    // Next 16.3.5 reads this base module-task limit without replacing its build
    // worker. Base 1 timed out remotely; try two tasks on the two-core runner,
    // retaining explicit 1..4. This is a hypothesis, not a timing/RSS guarantee.
    let stepEnv=env,stepArgs=step.args;
    if(step.id==='next') {
      const parallelism=nextParallelismV94(env.NEXT_WEBPACK_PARALLELISM);
      const memory=nextMemoryV94({...env,NEXT_WEBPACK_PARALLELISM:parallelism.value},execArgv,probeMemory);
      stepEnv=memory.env;stepArgs=[...memory.execArgv,...step.args];
      // NEXT_WEBPACK_PARALLELISM limits module loading, not Next 16.3.5's
      // MinifyPlugin, which schedules SWC's native async minify jobs together.
      // Bound the native work pool before starting Node on a proven <=8 GiB
      // builder. Preserve an explicit override and every non-Next stage.
      // A lower peak RSS is a hypothesis until the actual build is measured.
      const boundedNativePool=memory.diagnostic.memoryBudgetMiB!==null&&memory.diagnostic.memoryBudgetMiB<=8192;
      const nativePoolPolicy=stepEnv.UV_THREADPOOL_SIZE!==undefined?'explicit-native-pool-preserved':
        boundedNativePool?'bounded-native-pool-one-thread':'native-threadpool-default-preserved';
      if(nativePoolPolicy==='bounded-native-pool-one-thread')stepEnv={...stepEnv,UV_THREADPOOL_SIZE:'1'};
      log(`[production] Parallélisme des modules Webpack : ${stepEnv.NEXT_WEBPACK_PARALLELISM} (${parallelism.policy})`);
      log(`[production] Concurrence native Next : ${nativePoolPolicy}`);
      log(`[production] Configuration mémoire Next : ${JSON.stringify(memory.diagnostic)}`);
      if(memory.refused) {
        log('[production] Impossible de confirmer le budget mémoire transmis au Worker Next.');
        return {ok:false,step:step.id,exitCode:1};
      }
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
