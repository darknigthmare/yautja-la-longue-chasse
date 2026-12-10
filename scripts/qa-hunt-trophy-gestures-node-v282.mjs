/**
 * Reproducible, browser-free evidence of the actual V282 hunt renderer.
 * Uses an already installed skia-canvas; never installs dependencies.
 * Run: node scripts/qa-hunt-trophy-gestures-node-v282.mjs
 * Optional: HUNT_NODE_VISUAL_VIDEO=0 to omit the short ffmpeg demonstration.
 * The small DOM adapter handles canvases and image IO only. Production state,
 * admission, clocks, rig solving, image registration and painting stay intact.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { once } from 'node:events';
import { build, stop } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(process.env.HUNT_NODE_VISUAL_OUTPUT ?? resolve(root, 'production/hunt-feedback-v282/native-node-visual'));
const require = createRequire(import.meta.url);
const canvasModule = process.env.HUNT_NODE_CANVAS_MODULE ? require.resolve(process.env.HUNT_NODE_CANVAS_MODULE)
  : (() => { try { return require.resolve('skia-canvas'); }
    catch { return createRequire(require.resolve('@oai/artifact-tool')).resolve('skia-canvas'); } })();
let createCanvas;
const hash = data => createHash('sha256').update(data).digest('hex');
const plain = value => JSON.parse(JSON.stringify(value));
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const origin = matrix => ({ x: matrix.e, y: matrix.f });
const sources = {}, assets = {}, imageErrors = [], runtimeWarnings = [];
const headAssetCache = new Map();
function preloadHeadAssets(paths) {
  const selected = [...new Set(paths.filter(path => typeof path === 'string' && /^\/(?:game|assets)\//.test(path)))];
  const bytes = execFileSync('git', ['cat-file', '--batch'], { cwd: root,
    input: selected.map(path => 'HEAD:public' + path).join('\n') + '\n',
    maxBuffer: 32 * 1024 * 1024, timeout: 30000 });
  let offset = 0;
  for (const path of selected) {
    const end = bytes.indexOf(10, offset); assert.ok(end >= offset, 'Git batch header is present');
    const [blob, type, rawSize] = bytes.subarray(offset, end).toString().split(' '), size = Number(rawSize);
    assert.equal(type, 'blob', `The required native asset exists at HEAD: ${path}`);
    assert.ok(Number.isInteger(size) && size > 0);
    const data = bytes.subarray(end + 1, end + 1 + size);
    assert.equal(data.length, size); assert.equal(bytes[end + 1 + size], 10);
    assert.equal(createHash('sha1').update(`blob ${size}\0`).update(data).digest('hex'), blob);
    headAssetCache.set(path, { bytes: data, blob }); offset = end + 2 + size;
  }
  assert.equal(offset, bytes.length);
  console.log('PRELOADED', selected.length, 'verified HEAD assets', bytes.length, 'bytes');
}
let engineRoot = dirname(canvasModule);
while (!existsSync(resolve(engineRoot, 'package.json'))) engineRoot = dirname(engineRoot);
const enginePackage = JSON.parse(readFileSync(resolve(engineRoot, 'package.json'), 'utf8'));
const previous = existsSync(resolve(output, 'report.json')) ? JSON.parse(readFileSync(resolve(output, 'report.json'), 'utf8')) : null;
const report = {
  schemaVersion: 1, createdAt: new Date().toISOString(), status: 'building',
  commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(),
  engine: { name: enginePackage.name, version: enginePackage.version, module: canvasModule, node: process.version,
    platform: process.platform, arch: process.arch, browser: false, gpu: false },
  scope: 'Five admitted prey families and new human small parts: actual field-work cut, held specimen, then receipt-bound victory on the native hunter rig. A 24 fps timed quick/careful demonstration includes the same production clocks.',
  instrumentation: 'QA-only exports of unchanged HuntCanvas functions and exposure of its renderer bank. The VM document/Image adapter supplies native Canvas 2D and verified repository image bytes. No production function, choreography, actor dimension or texture is replaced.',
  limits: ['Controlled scenes with a classic native hunter and five authored prey families; not a complete played hunt.',
    'Node/Skia rasterization, filters and fonts may differ from Chromium. This is not a browser/UI acceptance result.',
    'Video has no audio track: production roar and noise events are recorded, but Node does not run the browser Web Audio bus.',
    'Non-human new specimens are the production original procedural geometry, not new film-faithful textures.',
    'Poses and measurements support inspection; they do not establish human artistic approval of every anatomy or variant.'],
  driverSha256: hash(readFileSync(fileURLToPath(import.meta.url))),
  referenceFixture: { path: 'tests/browser/hunt-trophy-gestures-v281.fixture.jsx',
    sha256: hash(readFileSync(resolve(root, 'tests/browser/hunt-trophy-gestures-v281.fixture.jsx'))) },
  sources, assets, imageErrors, runtimeWarnings, sheets: [], video: { status: 'not-attempted' },
  previousVisualDiagnostics: ['diagnostics-before-proportions/report.json','diagnostics-before-counter/report.json']
    .filter(path=>existsSync(resolve(output,path))),
  previousFailedAttempts: [...previous?.previousFailedAttempts ?? [], ...previous?.failure
    ? [{ createdAt: previous.createdAt, status: previous.status, message: previous.failure.message, bundleProduced: !!previous.bundle }]
    : []],
};
await mkdir(output, { recursive: true });
const saveReport = () => writeFile(resolve(output, 'report.json'), JSON.stringify(report, null, 2));
await saveReport();

// Keep the public URL observable: native accessory registration and colour
// caches inspect image.src, while the decoder receives the exact asset bytes.
function nativeCanvasEnvironment() {
const canvasEngine = require(canvasModule);
const { Image: NativeImage, Path2D, ImageData, DOMMatrix } = canvasEngine;
createCanvas = (width, height) => { const canvas = new canvasEngine.Canvas(width, height); canvas.gpu = false; return canvas; };
const nativeSrc = Object.getOwnPropertyDescriptor(NativeImage.prototype, 'src');
const sourceNames = new WeakMap();
class RepositoryImage extends NativeImage {
  get naturalWidth() { return this.width; }
  get naturalHeight() { return this.height; }
  get src() { return sourceNames.get(this) ?? ''; }
  set src(value) {
    sourceNames.set(this, value);
    try {
      let bytes;
      if (typeof value !== 'string') bytes = value;
      else if (value.startsWith('data:')) {
        const [header, data] = value.split(',', 2);
        bytes = header.endsWith(';base64') ? Buffer.from(data, 'base64') : Buffer.from(decodeURIComponent(data));
        const key = 'data:' + hash(bytes);
        assets[key] = { bytes: bytes.length, sha256: hash(bytes), source: 'production-generated-data-url' };
      } else {
        assert.match(value, /^\/(?:game|assets)\//, 'Only repository asset URLs are allowed');
        assert.ok(!value.includes('..') && !value.includes('\\'));
        console.log('ASSET', Object.keys(assets).length + 1, value);
        const local = resolve(root, 'public', '.' + value), gitName = 'HEAD:public' + value;
        const cached = headAssetCache.get(value);
        bytes = existsSync(local) ? readFileSync(local) : cached?.bytes ?? execFileSync('git', ['show', gitName],
          { cwd: root, maxBuffer: 16 * 1024 * 1024, timeout: 12000, stdio: ['ignore', 'pipe', 'ignore'] });
        const blob = cached?.blob ?? execFileSync('git', ['rev-parse', gitName], { cwd: root, encoding: 'utf8', timeout: 12000 }).trim();
        assert.equal(createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex'), blob);
        assets[value] = { bytes: bytes.length, sha256: hash(bytes), gitBlob: blob,
          source: existsSync(local) ? 'workspace-verified-against-HEAD' : cached ? 'HEAD-batch-memory' : 'HEAD-blob-memory' };
      }
      nativeSrc.set.call(this, bytes);
    } catch (error) {
      imageErrors.push({ source: String(value), error: String(error) });
      queueMicrotask(() => this.onerror?.(error));
    }
  }
}
const document = {
  hidden: false, hasFocus: () => true,
  createElement(name) {
    assert.equal(name, 'canvas', 'The native visual path may create only canvases');
    const canvas = createCanvas(1, 1); canvas.style = {}; return canvas;
  },
};
const sandbox = { module: { exports: {} }, require, document, Image: RepositoryImage, HTMLImageElement: RepositoryImage,
  HTMLCanvasElement: canvasEngine.Canvas, Path2D, ImageData, DOMMatrix,
  navigator: { getGamepads: () => [] }, structuredClone, setTimeout, clearTimeout, queueMicrotask,
  performance, TextEncoder, TextDecoder, URL, console, Uint8ClampedArray };
sandbox.exports = sandbox.module.exports; sandbox.window = sandbox;
return { sandbox, RepositoryImage };
}
let native, renderer, bank, failure;

const entry = `
export { qaHuntGesturesV282 } from './app/game/HuntCanvas';
export { defaultSave } from './app/game/save';
export { MISSION_BY_ID } from './app/game/data';
export { startHuntRiteV77, riteOperationSecondsV77 } from './app/game/systems/ritesOfHuntV77';
export { transformPoint } from './app/game/hunterRig';
export { CANOPY_BACK_HAND_GRIP_V112 } from './app/game/systems/canopyGripPresentationV112';
export { enemyV7ForId } from './app/game/enemyRosterV7';
export { selectHuntTrophyVictoryV282, sampleHuntTrophyRotationV282 } from './app/game/systems/huntTrophyVictoryV282';
export { resolveHuntFieldWorkPoseV282 } from './app/game/systems/huntFieldworkPresentationV282';
export { anatomyPartDescriptorV282 } from './app/game/systems/anatomyProfilesV282';
export { huntCorpseSourceHeadSocketV282 } from './app/game/systems/huntCorpseSourceMasksV282';
`;
try {
  // A single parser worker and earlier Go collection keep construction separate
  // from native image/Skia memory. These are QA process limits, not game changes.
  process.env.GOMAXPROCS ??= '1'; process.env.GOGC ??= '30'; process.env.GOMEMLIMIT ??= '192MiB';
  report.buildEnvironment = { GOMAXPROCS: process.env.GOMAXPROCS, GOGC: process.env.GOGC, GOMEMLIMIT: process.env.GOMEMLIMIT };
  let built = await build({ absWorkingDir: root, stdin: { contents: entry, resolveDir: root, sourcefile: 'qa-native-node-v282.ts', loader: 'ts' },
    bundle: true, write: false, format: 'cjs', platform: 'node', target: 'es2022', jsx: 'automatic', minify: true,
    external: ['react', 'react/jsx-runtime', 'react-dom'], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    plugins: [{ name: 'exact-native-exports-and-source-fingerprints', setup(builder) {
      builder.onLoad({ filter: /\.(tsx?|jsx?|json|css)$/ }, args => {
        if (!args.path.startsWith(root + sep) || args.path.includes('/node_modules/')) return;
        const bytes = readFileSync(args.path); sources[relative(root, args.path)] = hash(bytes);
        const extension = extname(args.path).slice(1); let contents = bytes.toString();
        if (args.path === resolve(root, 'app/game/HuntCanvas.tsx')) {
          const anchor = '    canvas,\n    maskOpticsCanvas,';
          assert.equal(contents.split(anchor).length, 2, 'The exact native renderer return must be unique');
          contents = contents.replace(anchor, '    qaBank: bank,\n' + anchor);
          contents += '\nexport const qaHuntGesturesV282 = { makeGameState, makeEnemy, damageEnemy, updateHuntRitesV77, riteContextV77, riteRuntimeOptionsV112, syncCarcassTransportV112, createModularHunterCanvasRenderer, currentHuntFieldWorkV112, currentHuntSuspensionV271, solvePlayerRigFrame, drawHunterLayered, drawHuntRiteCorpsesV77, currentFieldTrophyVictoryV282, updateFieldTrophyVictoryV282, drawFieldVictoryTrophyV282, fieldVictoryRigInputV282 };\n';
        }
        return { contents, loader: extension === 'css' ? 'empty' : extension };
      });
    } }, { name: 'case-sensitive-biomask-import', setup(builder) {
      builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({ path: resolve(args.resolveDir,
        args.path + (args.path.endsWith('/BiomaskEditions') ? '.tsx' : '.ts')) }));
    } }] });
  stop();
  console.log('BUILD_COMPLETE',Object.keys(sources).length,'production inputs');
  const compiled = built.outputFiles[0].text;
  report.bundle = { bytes: Buffer.byteLength(compiled), sha256: hash(compiled), entrySha256: hash(entry) };
  const { sandbox, RepositoryImage } = nativeCanvasEnvironment();
  runInNewContext(compiled, sandbox, { filename: 'qa-native-node-v282.cjs' });
  built = null;
  const api = sandbox.module.exports; native = api.qaHuntGesturesV282;
  const save = api.defaultSave('2026-12-10T12:00:00.000Z'); save.inventory.fieldToolIds = ['flaying-tool'];
  const appearance = { ...save.appearance, bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null };
  const mission = api.MISSION_BY_ID['jungle-vey'];
  const loadout = { ...save.loadout, weaponIds: ['wristblades', 'plasma-caster'], gearIds: [] };
  report.appearance = plain(appearance); report.loadout = plain(loadout);
  report.status = 'loading-native-bank'; await saveReport();
  // The earlier proof lists the same authored classic body bank. This is only
  // an IO cache: every requested asset is still decoded by the real renderer,
  // while all bytes and blob IDs are freshly read and checked at current HEAD.
  const priorBank = JSON.parse(readFileSync(resolve(root, 'production/hunt-feedback-v281/native-node-visual/report.json'), 'utf8'));
  preloadHeadAssets([...Object.keys(priorBank.assets), ...['colonial-marine','weyland-synth','xeno-drone','bad-blood-duelist','hell-hound-stalker']
    .map(species => api.enemyV7ForId(species).sheetPath)]);
  let loadingTimeout;
  try {
    renderer = await Promise.race([native.createModularHunterCanvasRenderer({ appearance, loadout }),
      new Promise((_, reject) => { loadingTimeout = setTimeout(() => reject(new Error('Native bank loading exceeded 45 seconds; inspect requested assets and image errors.')), 45000); })]);
  } finally { clearTimeout(loadingTimeout); }
  bank = renderer.qaBank;
  for (const [name, path] of [
    ['flayedHumanV270', '/game/rituals/v270/flayed-human.png'],
    ['humanSkullV270', '/game/rituals/v270/human-skull.png'],
    ['spine', '/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp'],
  ]) {
    const image = new RepositoryImage(); image.src = path; await image.decode();
    if (name === 'spine') bank.hunterTrophies['trophy-spine'] = image;
    else bank[name] = image;
  }
  for (const species of ['colonial-marine','weyland-synth','xeno-drone','bad-blood-duelist','hell-hound-stalker']) {
    const definition = api.enemyV7ForId(species); assert.ok(definition);
    const image = new RepositoryImage(); image.src = definition.sheetPath; await image.decode();
    bank.enemyV7[species] = image;
  }
  report.nativeBank = { missing: plain(renderer.missingAssets), bodyParts: Object.values(bank.hunterBodyParts).filter(Boolean).length };
  assert.deepEqual(report.nativeBank.missing, []); assert.equal(report.nativeBank.bodyParts, 15);
  assert.deepEqual(imageErrors, []);
  const dt = 1 / 60;
  const scenarios = [
    {id:'human-hand-partial',species:'colonial-marine',action:'harvest-hand',method:'careful',before:['harvest-finger'],victory:'present',title:'HUMAIN · MAIN SANS INDEX'},
    {id:'synthetic-head',species:'weyland-synth',action:'harvest-head',method:'careful',victory:'raise',title:'SYNTHÉTIQUE · TÊTE'},
    {id:'xenomorph-head',species:'xeno-drone',action:'harvest-head',method:'quick',victory:'present',title:'XÉNOMORPHE · TÊTE'},
    {id:'yautja-mandible',species:'bad-blood-duelist',action:'harvest-mandible',method:'careful',victory:'raise',title:'YAUTJA · MANDIBULE'},
    {id:'fauna-tooth',species:'hell-hound-stalker',action:'harvest-tooth',method:'quick',victory:'inspect',title:'FAUNE · CROC'},
    {id:'human-ear',species:'colonial-marine',action:'harvest-ear',method:'careful',victory:'inspect',title:'HUMAIN · OREILLE'},
  ];
  function prepare(scenario) {
    const bodyId='qa-v282-'+scenario.id,partId=scenario.action.slice('harvest-'.length);
    let game,seed;
    // Choose a deterministic encounter that actually admits the requested
    // occasional variant. Never assign a victory, progress or inventory item.
    for(seed=0;seed<160;seed++) {
      game=native.makeGameState(mission,loadout,save.inventory,'hunter',appearance,false,false,seed,save.exploration);
      if(!scenario.victory||api.selectHuntTrophyVictoryV282(`${game.huntRites.runId}:${bodyId}:${partId}`)===scenario.victory)break;
    }
    assert.ok(seed<160,'The production receipt selector exposes the requested variant');
    const player=game.player;
    game.world={...game.world,floorY:624,platforms:[],covers:[],hazards:[],climbables:[]};
    Object.assign(player,{x:1100,y:624-player.height,previousY:624-player.height,grounded:true,climbing:false,
      velocityX:0,velocityY:0,facing:scenario.facing??1,health:player.maxHealth,maskOn:false});
    const enemy=native.makeEnemy(bodyId,scenario.species,mission.id,1120,game.world.width,80,10,0,1,1);
    Object.assign(enemy,{x:player.x+player.width/2+player.facing*30-enemy.width/2,
      y:624-enemy.height,health:80,maxHealth:80,scanned:true});
    game.enemies=[enemy];game.elapsed=1;game.phase='tracking';
    game.insertion.patrolIds=[];game.insertion.alertedIds=[];game.insertion.companions=[];
    native.damageEnemy(game,mission,enemy,80,'melee');
    const history=[],events=[];
    function tick(delta=dt) {
      const beforeSounds=game.soundEvents.length,beforeNoise=game.noiseEvents.length;
      game.elapsed+=delta;native.updateHuntRitesV77(game,delta);
      for(const sound of game.soundEvents.slice(beforeSounds))if(sound==='yautja-roar')events.push({kind:'roar',at:game.elapsed});
      for(const event of game.noiseEvents.slice(beforeNoise))if(event.kind==='vocalization')events.push({kind:'vocalization',at:game.elapsed});
    }
    function start(action,method='careful') {
      const result=api.startHuntRiteV77(game.huntRites,enemy.id,action,native.riteContextV77(game),{methodV281:method});
      history.push({action,method,accepted:result.accepted,message:result.message,at:game.elapsed});
      assert.equal(result.accepted,true,`${scenario.id}: ${action}: ${result.message}`);
      game.huntRites=result.state;game.riteOperationDamageStart=game.damageTaken;native.syncCarcassTransportV112(game);
    }
    for(const action of scenario.before??[]) {
      start(action,'quick');for(let i=0;i<1200&&(game.huntRites.operation||game.fieldTrophyVictoryV282);i++)tick();
      assert.equal(game.huntRites.operation,null);assert.equal(game.fieldTrophyVictoryV282,null);
    }
    const standing=native.solvePlayerRigFrame({...game,elapsed:0},player,undefined,undefined,appearance);
    start(scenario.action,scenario.method);
    const startedAt=game.elapsed,initialEventCount=events.length,initialSpecimenCount=game.huntRites.specimensV112.length;
    const work=native.currentHuntFieldWorkV112(game);assert.ok(work);
    game.goreParticles=[];game.particles=[];
    return {scenario,game,player,enemy,standing,history,events,tick,startedAt,initialEventCount,initialSpecimenCount,
      seed,duration:work.duration,method:work.methodV281,technique:work.techniqueV281,partId};
  }
  function advanceWork(f,progress) {
    for(let i=0;i<1600&&f.game.huntRites.operation;i++){
      if(native.currentHuntFieldWorkV112(f.game).progress>=progress-1e-8)return;
      f.tick();
    }
    assert.fail(`${f.scenario.id}: work finished before progress ${progress}`);
  }
  function advanceVictory(f,seconds=.95) {
    for(let i=0;i<1600&&f.game.huntRites.operation;i++)f.tick();
    assert.equal(f.game.huntRites.operation,null);
    assert.equal(f.game.fieldTrophyVictoryV282?.variant,f.scenario.victory);
    for(let i=0;i<600&&f.game.fieldTrophyVictoryV282?.elapsed<seconds-1e-8;i++)f.tick();
    assert.ok(native.currentFieldTrophyVictoryV282(f.game));
  }
  function observedContext(context,draws) {
    return new Proxy(context,{get(target,key){const value=Reflect.get(target,key,target);
      if(key==='drawImage')return(...args)=>{draws.push(args[0]);return Reflect.apply(value,target,args);};
      return typeof value==='function'?value.bind(target):value;},set:(target,key,value)=>Reflect.set(target,key,value,target)});
  }
  function drawScene(context,f,box) {
    const {game,player}=f,before=JSON.stringify(game.huntRites),draws=[],observed=observedContext(context,draws);
    const frame=native.solvePlayerRigFrame(game,player,undefined,undefined,appearance,false,true);
    const originalWork=native.currentHuntFieldWorkV112(game);
    const work=originalWork?api.resolveHuntFieldWorkPoseV282(native.fieldVictoryRigInputV282(game,originalWork.facing),originalWork).work:null;
    const victory=native.currentFieldTrophyVictoryV282(game);
    context.save();context.beginPath();context.rect(box.x,box.y,box.width,box.height);context.clip();
    const zoom=1.48;
    context.translate(box.x+box.width*.42,box.y+box.height-6);context.scale(zoom,zoom);
    context.translate(-player.x-player.width/2,-player.y-player.height);
    context.strokeStyle='#4d6651';context.lineWidth=.55;context.beginPath();
    context.moveTo(player.x-55,624);context.lineTo(player.x+player.width+75,624);context.stroke();
    native.drawHuntRiteCorpsesV77(observed,game,bank,'rear');
    native.drawHunterLayered(observed,game,loadout,appearance,bank,1,false);
    native.drawHuntRiteCorpsesV77(observed,game,bank,'front');context.restore();
    assert.equal(JSON.stringify(game.huntRites),before,'Painting must not change the receipt ledger');
    return {frame,work,victory,draws,rearPalm:api.transformPoint(frame.bones.handBack,api.CANOPY_BACK_HAND_GRIP_V112)};
  }
  function evidence(f,painted,pixels,label) {
    const {game,player,enemy,standing}=f,{frame,work,victory,draws,rearPalm}=painted;
    const item=game.huntRites.specimensV112.find(entry=>entry.sourceId===`${game.huntRites.runId}:${enemy.id}`&&entry.partId===f.partId);
    const body=game.huntRites.corpses.find(entry=>entry.id===enemy.id);
    const sourceCutPoint=f.partId==='head'?api.huntCorpseSourceHeadSocketV282({speciesId:f.scenario.species,
      corpse:body,width:enemy.width,height:enemy.height}):null;
    const result={id:f.scenario.id,label,species:f.scenario.species,action:f.scenario.action,method:f.method,seed:f.seed,
      phase:work?.phaseV281??victory?.variant??'completed',workProgress:work?.progress??null,workDuration:f.duration,
      time:game.elapsed-f.startedAt,technique:f.technique,hand:plain(frame.anchors.handGrip),rearPalm,
      sourceTarget:work?.incisionPoint,gripError:work?gap(frame.anchors.handGrip,work.frontGripTargetV281):null,
      sourceCutPoint,sourceTargetError:work&&sourceCutPoint?gap(work.incisionPoint,sourceCutPoint):null,
      footDrift:Math.max(...['footFront','footBack'].map(foot=>gap(origin(frame.bones[foot]),origin(standing.bones[foot])))),
      playerSize:{width:player.width,height:player.height},enemySize:{width:enemy.width,height:enemy.height},
      bodyPose:work?.bodyPoseV281,heldRotation:work?.heldRotationV281??(victory?api.sampleHuntTrophyRotationV282(victory):null),
      victory:plain(victory),specimen:item?plain(item):null,allSpecimens:plain(game.huntRites.specimensV112),
      events:plain(f.events.slice(f.initialEventCount)),history:plain(f.history),
      nativeBodyPaints:draws.filter(image=>Object.values(bank.hunterBodyParts).includes(image)).length,
      nativePreyPaints:draws.filter(image=>image===bank.enemyV7[f.scenario.species]).length,
      bodyCount:game.huntRites.corpses.length,pixelSha256:hash(pixels)};
    assert.equal(result.bodyCount,1);assert.ok(result.nativeBodyPaints>=15);assert.ok(result.footDrift<1e-5,'Soles remain planted');
    assert.ok(result.nativePreyPaints>=1,'The actual source corpse remains visible after a head is removed');
    if(result.sourceTargetError!==null)assert.ok(result.sourceTargetError<1e-5,'Blade and source-head mask share their inspected socket');
    if(result.gripError>1e-4)runtimeWarnings.push({scene:result.id,label,kind:'grip-target-distance',units:result.gripError});
    if(victory){
      assert.equal(victory.specimenId,item?.id);assert.equal(game.huntRites.specimensV112.filter(entry=>entry.id===item.id).length,1);
      if(f.scenario.before?.includes('harvest-finger'))assert.ok(item.anatomyV282.excludedPartIds.includes('finger'));
    }
    return result;
  }
  report.status='rendering-native-sheets';await saveReport();
  for(let page=0;page<2;page++){
    const file=`0${page+1}-anatomy-and-victory-native.png`,canvas=createCanvas(960,840),context=canvas.getContext('2d');
    context.fillStyle='#09110f';context.fillRect(0,0,960,840);
    context.fillStyle='#efe7d4';context.font='bold 18px sans-serif';context.fillText(`V282 · PRÉLÈVEMENT ET VICTOIRE · ${page+1}/2`,14,27);
    context.fillStyle='#b7c1af';context.font='11px sans-serif';context.fillText('Vrai rig + vrais rites · Node/Skia · textures HEAD et pièces procédurales · trois instants successifs',14,46);
    const samples=[];
    for(let row=0;row<3;row++){
      const f=prepare(scenarios[page*3+row]);
      for(let col=0;col<3;col++){
        const label=['COUPE','PRISE EN MAIN','VICTOIRE'][col];
        if(col===0)advanceWork(f,.23);else if(col===1)advanceWork(f,.91);else advanceVictory(f,.95);
        const x=10+col*318,y=60+row*257,w=308,h=247;
        context.fillStyle='#15231d';context.fillRect(x,y,w,h);
        context.fillStyle='#eee3c5';context.font='bold 11px sans-serif';context.fillText(f.scenario.title,x+9,y+17);
        context.fillStyle='#b7c1af';context.font='10px sans-serif';context.fillText(`${label} · ${f.method==='quick'?'rapide':'soigné'}`,x+9,y+32);
        const box={x:x+2,y:y+36,width:w-4,height:184},painted=drawScene(context,f,box);
        const phase=painted.work?.phaseV281??painted.victory?.variant??'completed';
        context.fillStyle='#c7d1bc';context.font='10px sans-serif';
        context.fillText(`${(f.game.elapsed-f.startedAt).toFixed(2)} s · ${phase} · source ${f.enemy.width} × ${f.enemy.height}`,x+9,y+h-10);
        samples.push(evidence(f,painted,context.getImageData(box.x,box.y,box.width,box.height).data,label));
      }
    }
    const png=await canvas.toBuffer('png');await writeFile(resolve(output,file),png);
    report.sheets.push({file,width:960,height:840,bytes:png.length,sha256:hash(png),samples});
    await saveReport();console.log('SHEET',file,samples.length,'native samples',png.length,'bytes');
  }
  report.memoryAfterSheets=process.memoryUsage();
  if(process.env.HUNT_NODE_VISUAL_VIDEO==='0')report.video={status:'omitted-by-option'};
  else{
    let encoders='';try{encoders=execFileSync('ffmpeg',['-hide_banner','-encoders'],{encoding:'utf8',stdio:['ignore','pipe','ignore']});}
    catch{report.video={status:'skipped-no-existing-ffmpeg'};}
    if(encoders.includes('libx264')){
      report.status='rendering-timed-demonstration';await saveReport();
      const fps=24,width=752,height=400,seconds=10,file='03-head-methods-victory-native.mp4';
      const args=['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${width}x${height}`,
        '-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','1','-preset','fast','-crf','22','-pix_fmt','yuv420p',
        '-movflags','+faststart',resolve(output,file)];
      const encoder=spawn('ffmpeg',args,{stdio:['pipe','ignore','pipe']});let stderr='';encoder.stderr.on('data',chunk=>{stderr+=chunk.toString();});
      const canvas=createCanvas(width,height),context=canvas.getContext('2d');
      const pair=['quick','careful'].map(method=>prepare({id:'video-head-'+method,species:'colonial-marine',action:'harvest-head',method,victory:method==='quick'?'raise':'present',title:method}));
      const frames=[],completions=[];
      for(let frameIndex=0;frameIndex<seconds*fps;frameIndex++){
        const elapsed=frameIndex/fps;
        for(const f of pair){
          while(f.game.elapsed-f.startedAt<elapsed-1e-8)f.tick(Math.min(dt,elapsed-(f.game.elapsed-f.startedAt)));
          if(!f.game.huntRites.operation&&!completions.some(entry=>entry.method===f.method))completions.push({method:f.method,elapsed,
            victory:plain(f.game.fieldTrophyVictoryV282),specimens:plain(f.game.huntRites.specimensV112)});
        }
        context.fillStyle='#09110f';context.fillRect(0,0,width,height);
        context.fillStyle='#efe7d4';context.font='bold 17px sans-serif';context.fillText('V282 · TÊTE · PRÉLÈVEMENT PUIS VICTOIRE',13,26);
        context.fillStyle='#b7c1af';context.font='11px sans-serif';context.fillText(`Horloge ${elapsed.toFixed(2)} s · 24 images/s · rendu Node sans piste audio`,13,46);
        const states=[];
        for(const [index,f]of pair.entries()){
          const x=8+index*376;context.fillStyle='#15231d';context.fillRect(x,58,360,333);
          context.fillStyle='#eee3c5';context.font='bold 14px sans-serif';context.fillText(f.method==='quick'?'RAPIDE':'SOIGNÉ',x+11,80);
          const painted=drawScene(context,f,{x:x+3,y:87,width:354,height:267}),work=painted.work,victory=painted.victory;
          const nativePreyPaints=painted.draws.filter(image=>image===bank.enemyV7[f.scenario.species]).length;
          assert.ok(nativePreyPaints>=1,'Timed head extraction retains the inspected native corpse');
          const phase=work?.phaseV281??victory?.variant??'rangé';
          context.fillStyle='#c7d1bc';context.font='11px sans-serif';context.fillText(work?`${Math.round(work.progress*100)} % · ${phase} · ${f.duration.toFixed(2)} s`
            :victory?`Victoire ${phase} · ${victory.elapsed.toFixed(2)} / ${victory.duration.toFixed(2)} s`:'Terminé · pièce brute unique enregistrée',x+11,373);
          states.push({method:f.method,phase,progress:work?.progress??1,victoryElapsed:victory?.elapsed??null,
            hand:plain(painted.frame.anchors.handGrip),rotation:work?.heldRotationV281??(victory?api.sampleHuntTrophyRotationV282(victory):null),
            nativePreyPaints,specimenCount:f.game.huntRites.specimensV112.length,roarCount:f.events.slice(f.initialEventCount).filter(event=>event.kind==='roar').length});
        }
        frames.push({elapsed,states});
        if(!encoder.stdin.write(Buffer.from(context.getImageData(0,0,width,height).data)))await once(encoder.stdin,'drain');
      }
      encoder.stdin.end();const[code]=await once(encoder,'close');assert.equal(code,0,stderr);
      const bytes=readFileSync(resolve(output,file));assert.equal(completions.length,2);
      for(const f of pair){assert.equal(f.game.huntRites.specimensV112.length,1);
        assert.equal(f.events.slice(f.initialEventCount).filter(event=>event.kind==='roar').length,1);
        assert.equal(f.events.slice(f.initialEventCount).filter(event=>event.kind==='vocalization').length,1);}
      const motion=pair.map(f=>{
        const trace=frames.map(frame=>({elapsed:frame.elapsed,...frame.states.find(state=>state.method===f.method)}));
        const steps=trace.slice(1).map((current,index)=>({at:current.elapsed,
          handTravel:gap(trace[index].hand,current.hand),from:trace[index].phase,to:current.phase,
          receipt:trace[index].victoryElapsed===null&&current.victoryElapsed!==null,
          exit:trace[index].victoryElapsed!==null&&current.victoryElapsed===null}));
        return {method:f.method,maxHandTravelPerFrame:Math.max(...steps.map(step=>step.handTravel)),
          atReceipt:steps.find(step=>step.receipt),atVictoryExit:steps.find(step=>step.exit)};
      });
      report.video={status:'pass',file,width,height,fps,seconds,bytes:bytes.length,sha256:hash(bytes),audio:'none; native queued roar/noise events recorded',
        encoder:'existing ffmpeg/libx264, one thread',clock:'Actual updateHuntRitesV77 including updateFieldTrophyVictoryV282, steps <= 1/60 s; no assigned progress.',
        durations:pair.map(f=>({method:f.method,seconds:f.duration,seed:f.seed,technique:f.technique,events:f.events.slice(f.initialEventCount)})),motion,completions,frames};
      console.log('VIDEO',file,bytes.length,'bytes');
    }else if(encoders)report.video={status:'skipped-no-existing-libx264'};
  }
  assert.deepEqual(imageErrors,[]);report.memoryAtCompletion=process.memoryUsage();report.status='pass';
  report.observation='Production native rendering and measurements completed; saved images still require inspection. No browser or human artistic validation is claimed.';
}catch(error){failure=error;report.status=report.sheets.length?'partial':'fail';report.failure={message:String(error),stack:error?.stack};}
finally{stop();renderer?.dispose?.();await saveReport();console.log('REPORT',resolve(output,'report.json'));}
if(failure)throw failure;
