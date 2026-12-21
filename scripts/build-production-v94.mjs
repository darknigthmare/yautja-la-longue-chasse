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

function nextNativePoolV94(configured) {
  // Next's SWC minifier queues all chunks independently of Webpack's module
  // parallelism. Keep native transform/minify tasks within the builder's RAM.
  const explicit=/^[12]$/.test(configured??'');
  return {value:explicit?configured:'1',policy:explicit?'explicit-bounded-native-tasks':configured===undefined?'default-one-native-task':'invalid-native-limit-replaced'};
}

function nextRayonPoolV94(configured) {
  // UV_THREADPOOL_SIZE bounds libuv jobs, not the Rust workers inside SWC and
  // Tailwind Oxide. Bound their independent Rayon pool before Next loads them.
  const explicit=/^[12]$/.test(configured??'');
  return {value:explicit?configured:'1',policy:explicit?'explicit-bounded-rayon-threads':configured===undefined?'default-one-rayon-thread':'invalid-rayon-limit-replaced'};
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

/** The old-space cap of the Next build, from the memory the probe measured.
 * Effective memory: `totalMemoryMiB`, or `constrainedMemoryMiB` when it is above 0 and smaller (a container limit).
 * 6144 MiB from 12288 MiB of effective memory (a 16 GiB GitHub runner: the type graph now exceeds 4 GiB),
 * otherwise 4096 MiB (the budget chosen for an 8 GiB container, which keeps room for the native compiler).
 * @param {{totalMemoryMiB?:number,constrainedMemoryMiB?:number}|null|undefined} memory a record of probeProductionMemoryV94
 * @returns {4096|6144} */
export function nextOldSpaceCapV94(memory) {
  const total=Number(memory?.totalMemoryMiB),constrained=Number(memory?.constrainedMemoryMiB);
  const totalMiB=Number.isFinite(total)&&total>0?total:0;
  const effective=Number.isFinite(constrained)&&constrained>0&&constrained<totalMiB?constrained:totalMiB;
  return effective>=12288?6144:4096;
}

/** The old-space cap of the stand-alone TypeScript check, which runs after `next build` has exited.
 * Next's own checker is a child of the Next process and inherits its NODE_OPTIONS cap (4096 MiB in an
 * 8 GiB container), which the type graph exceeds; alone in the container it can use 6144 MiB.
 * Effective memory as in nextOldSpaceCapV94. Below 7680 MiB the inherited environment is kept (null).
 * @param {{totalMemoryMiB?:number,constrainedMemoryMiB?:number}|null|undefined} memory a record of probeProductionMemoryV94
 * @returns {number|null} */
export function typecheckOldSpaceCapV94(memory) {
  const total=Number(memory?.totalMemoryMiB),constrained=Number(memory?.constrainedMemoryMiB);
  const totalMiB=Number.isFinite(total)&&total>0?total:0;
  const effective=Number.isFinite(constrained)&&constrained>0&&constrained<totalMiB?constrained:totalMiB;
  return effective>=7680?6144:null;
}

/** NODE_OPTIONS of the TypeScript step: the parent's options without memory flags, plus the cap.
 * The parent environment is returned unchanged when no cap applies or NODE_OPTIONS cannot be parsed. */
export function typecheckEnvV94(env,memory) {
  const cap=typecheckOldSpaceCapV94(memory),partition=partitionMemoryOptionsV94(env.NODE_OPTIONS);
  if(cap===null||partition===null)return {env,policy:cap===null?'inherited-environment':'node-options-unparsed'};
  return {env:{...env,NODE_OPTIONS:[partition.retainedOptions,`--max-old-space-size=${cap}`].filter(Boolean).join(' ')},policy:`typecheck-old-space-${cap}`};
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
  const diagnostic={policy:explicit?'explicit-memory-options-preserved':'native-default-preserved',baseline,candidate:null};
  const partition=partitionMemoryOptionsV94(env.NODE_OPTIONS);
  const cap=baseline?nextOldSpaceCapV94(baseline):4096;
  // The remote explicit heap was 8384 MiB in an 8192 MiB container. Replace
  // conflicting memory options only if a second probe proves a lower heap;
  // 4 GiB old-space leaves room for the native compiler and permits the real
  // TypeScript CLI graph, which exceeded the previous 3 GiB cap in four CI jobs.
  // Smaller native/local defaults and explicit lower budgets remain untouched.
  // This bounds JS heap, not native/buffer RSS or all workers combined.
  // The cap follows the measured machine (nextOldSpaceCapV94): 4096 MiB below 12 GiB, 6144 MiB above.
  if(baseline?.heapLimitMiB>cap) {
    if(partition!==null) {
      const candidateEnv={...env,NODE_OPTIONS:[partition.retainedOptions,`--max-old-space-size=${cap}`].filter(Boolean).join(' ')};
      const candidate=probeMemory(candidateEnv,[]);
      diagnostic.candidate=candidate;
      if(candidate&&candidate.heapLimitMiB<baseline.heapLimitMiB) {
        diagnostic.policy=explicit?`conditional-old-space-${cap}-replaced-explicit`:`conditional-old-space-${cap}`;
        return {env:candidateEnv,execArgv:[],diagnostic};
      }
    }
  }
  // On a machine of 12 GiB or more, a native heap under the cap (4144 MiB on a 16 GiB runner) no longer holds the
  // TypeScript graph of `next build`: raise it to the cap without an explicit memory option, and only when a second
  // probe proves the higher heap. Below 12 GiB the cap is 4096 MiB and the native heap stays as it is.
  if(!explicit&&baseline&&cap>4096&&baseline.heapLimitMiB<cap&&partition!==null) {
    const candidateEnv={...env,NODE_OPTIONS:[partition.retainedOptions,`--max-old-space-size=${cap}`].filter(Boolean).join(' ')};
    const candidate=probeMemory(candidateEnv,[]);
    diagnostic.candidate=candidate;
    if(candidate&&candidate.heapLimitMiB>baseline.heapLimitMiB) {
      diagnostic.policy=`conditional-old-space-${cap}-raised`;
      return {env:candidateEnv,execArgv:[],diagnostic};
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
function typescriptExecutable(root) {
  const manifestPath = require.resolve('typescript/package.json', {paths:[root]});
  const manifest = JSON.parse(readFileSync(manifestPath,'utf8'));
  const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.tsc;
  if (typeof bin !== 'string' || !bin) throw new Error('Le compilateur TypeScript installé est introuvable. Exécute npm ci.');
  return resolve(dirname(manifestPath),bin);
}
function nextExecutable(root) {
  const manifestPath = require.resolve('next/package.json', {paths:[root]});
  const manifest = JSON.parse(readFileSync(manifestPath,'utf8'));
  const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin?.next;
  if (typeof bin !== 'string' || !bin) throw new Error('Le binaire Next.js installé est introuvable. Exécute npm ci.');
  return resolve(dirname(manifestPath),bin);
}
/** Ordered production steps. `next build` skips its in-process type check only through
 * YAUTJA_TYPECHECK_V94 (next.config.ts); the same `tsc` check then runs as its own blocking step. */
export function productionBuildStepsV94(root, nextCli, tscCli=resolve(root,'node_modules/typescript/bin/tsc')) {
  return [
    ['native-git', [resolve(root,'scripts/ensure-self-contained-git-v89.mjs')]],
    ['dlc', [resolve(root,'scripts/prepare-installed-dlc.mjs')]],
    ['audio', [resolve(root,'scripts/build-audio-manifest.mjs')]],
    ['pit-dlc', [resolve(root,'scripts/prepare-pit-dlc-web.mjs')]],
    ['next', [nextCli,'build','--webpack']],
    ['typegen', [nextCli,'typegen']],
    // The arguments of Next 16.3.5's CLI checker (runTypeCheckCli), with the same tsconfig.
    ['typecheck', [tscCli,'--project','tsconfig.json','--noEmit','--declarationMap','false','--emitDeclarationOnly','false']],
    ['pit-css', [resolve(root,'scripts/verify-pit-built-css-v61.mjs')]],
    ['native-origin', [resolve(root,'scripts/vercel-native-origin-v89.mjs')]],
    ['static-output', [resolve(root,'scripts/compact-vercel-static-v87.mjs')]],
  ].map(([id,args]) => ({id,command:process.execPath,args}));
}
export function runProductionBuildV94({root=projectRoot,nextCli,tscCli,spawn=spawnSync,log=console.log,env=process.env,
  execArgv=process.execArgv,probeMemory=probeProductionMemoryV94}={}) {
  let measuredMemory=null;
  for(const step of productionBuildStepsV94(root,nextCli ?? nextExecutable(root),tscCli ?? (nextCli?undefined:typescriptExecutable(root)))) {
    log(`[production] ${step.id}`);
    // Next 16.3.5 reads this base module-task limit without replacing its build
    // worker. Base 1 timed out remotely; try two tasks on the two-core runner,
    // retaining explicit 1..4. This is a hypothesis, not a timing/RSS guarantee.
    let stepEnv=env,stepArgs=step.args;
    if(step.id==='next') {
      const parallelism=nextParallelismV94(env.NEXT_WEBPACK_PARALLELISM);
      const nativePool=nextNativePoolV94(env.UV_THREADPOOL_SIZE);
      const rayonPool=nextRayonPoolV94(env.RAYON_NUM_THREADS);
      const memory=nextMemoryV94({...env,NEXT_WEBPACK_PARALLELISM:parallelism.value,UV_THREADPOOL_SIZE:nativePool.value,RAYON_NUM_THREADS:rayonPool.value},execArgv,probeMemory);
      stepEnv={...memory.env,YAUTJA_TYPECHECK_V94:'separate-step'};stepArgs=[...memory.execArgv,...step.args];
      measuredMemory=memory.diagnostic.baseline;
      log(`[production] Parallélisme des modules Webpack : ${stepEnv.NEXT_WEBPACK_PARALLELISM} (${parallelism.policy})`);
      log(`[production] Pool natif Node/SWC : ${stepEnv.UV_THREADPOOL_SIZE} (${nativePool.policy})`);
      log(`[production] Threads Rayon SWC/Tailwind : ${stepEnv.RAYON_NUM_THREADS} (${rayonPool.policy})`);
      log(`[production] Configuration mémoire Next : ${JSON.stringify(memory.diagnostic)}`);
      if(memory.refused) {
        log('[production] Impossible de confirmer le budget mémoire transmis au Worker Next.');
        return {ok:false,step:step.id,exitCode:1};
      }
    }
    if(step.id==='typecheck') {
      const typecheck=typecheckEnvV94(env,measuredMemory);
      stepEnv=typecheck.env;
      log(`[production] Mémoire de la vérification TypeScript : ${typecheck.policy}`);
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
