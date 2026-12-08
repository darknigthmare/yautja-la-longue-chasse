/** One production pipeline for npm and Vercel; legacy vinext/desktop commands stay separate. */
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const require = createRequire(import.meta.url);
const projectRoot = fileURLToPath(new URL('..', import.meta.url));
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
export function runProductionBuildV94({root=projectRoot,nextCli,spawn=spawnSync,log=console.log,env=process.env}={}) {
  for(const step of productionBuildStepsV94(root,nextCli ?? nextExecutable(root))) {
    log(`[production] ${step.id}`);
    // Next 16.3.5 reads this module-task limit without replacing its build
    // worker. Reduce the default 100 in-flight tasks on the observed 2-core,
    // 8 GB builder; remote qualification must still establish the memory gain.
    // Preserve an explicit caller limit and never mutate the parent environment.
    const stepEnv=step.id==='next'?{...env,NEXT_WEBPACK_PARALLELISM:env.NEXT_WEBPACK_PARALLELISM??'4'}:env;
    if(step.id==='next')log(`[production] Parallélisme des modules Webpack : ${stepEnv.NEXT_WEBPACK_PARALLELISM}`);
    const result=spawn(step.command,step.args,{cwd:root,stdio:'inherit',shell:false,env:stepEnv});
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
