import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { createRequire } from 'node:module';
import { normalizeArtManifest } from '../src/art-runtime.mjs';

const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url), sharp = require('sharp');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const ENTRY = 'JOUER_PREDATOR_1987.html';
const BUILD_MANIFEST = 'ASSET_BUILD.json';

/** Local images load through Image.src even when the folder is opened with file://. */
export async function buildPredatorDlc({ root = DEFAULT_ROOT } = {}) {
  root = resolve(root);
  const read = path => readFileSync(resolve(root, path), 'utf8');
  const safeJson = value => JSON.stringify(value).replace(/</g, '\\u003c');
  const data = JSON.parse(read('src/game-data.json'));
  const manifest = JSON.parse(read('src/art-manifest.json'));
  const assets = normalizeArtManifest(manifest);
  if (!assets.length || assets.length !== manifest.assets.length) throw new Error('The art manifest must contain unique local assets.');
  const sources = {}, fingerprints = [];
  let previousAssets = [];
  try { previousAssets = JSON.parse(read('ASSET_BUILD.json')).assets || []; } catch {}
  mkdirSync(resolve(root, 'runtime-assets'), { recursive: true });
  for (const asset of assets) {
    const path = resolve(root, asset.path);
    if (relative(root, path).startsWith('..')) throw new Error(`Asset escapes the DLC: ${asset.id}`);
    const bytes = readFileSync(path), hash = createHash('sha256').update(bytes).digest('hex');
    if (asset.sha256 && hash !== asset.sha256) throw new Error(`Changed image bytes: ${asset.id}`);
    // Lossless format conversion only: retain every source PNG and all visible pixels.
    const runtimePath = `runtime-assets/${asset.id}.webp`;
    const previous = previousAssets.find(item => item.id === asset.id && item.sha256 === hash);
    let runtime;
    if (previous?.runtimeSha256) {
      try {
        const existing = readFileSync(resolve(root, runtimePath));
        if (createHash('sha256').update(existing).digest('hex') === previous.runtimeSha256) runtime = existing;
      } catch {}
    }
    if (!runtime) runtime = await sharp(bytes).webp({ lossless: true, effort: 4, alphaQuality: 100 }).toBuffer();
    const originalPixels = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const runtimePixels = await sharp(runtime).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (originalPixels.info.width !== runtimePixels.info.width || originalPixels.info.height !== runtimePixels.info.height) throw new Error(`WebP dimensions changed: ${asset.id}`);
    for (let offset = 0; offset < originalPixels.data.length; offset += 4) {
      if (originalPixels.data[offset + 3] !== runtimePixels.data[offset + 3]) throw new Error(`WebP alpha changed: ${asset.id}`);
      if (originalPixels.data[offset + 3] && (originalPixels.data[offset] !== runtimePixels.data[offset] || originalPixels.data[offset + 1] !== runtimePixels.data[offset + 1] || originalPixels.data[offset + 2] !== runtimePixels.data[offset + 2])) throw new Error(`WebP visible pixels changed: ${asset.id}`);
    }
    writeFileSync(resolve(root, runtimePath), runtime);
    sources[asset.id] = runtimePath;
    fingerprints.push({ id: asset.id, path: asset.path, bytes: bytes.length, sha256: hash, runtimePath, runtimeBytes: runtime.length, runtimeSha256: createHash('sha256').update(runtime).digest('hex'), visiblePixelsPreserved: true });
  }
  function bundle(path, name, exports) {
    const body = read(path).replace(/^export /gm, '');
    const source = `window.${name}=(()=>{\n${body}\nreturn {${exports.join(',')}};})();`;
    new Script(source, { filename: path });
    return source;
  }
  const modules = bundle('src/art-runtime.mjs', '__PREDATOR_ART_API__', ['normalizeArtManifest', 'createSpriteBank', 'spriteRect', 'selectMotionFrame', 'selectActionFrame', 'insertionCabinShot', 'characterArtId', 'guerrillaArtId', 'sceneArtPlan', 'mayRenderSceneProp'])
    + '\n' + bundle('src/film-completion.mjs', '__PREDATOR_FILM_COMPLETION_API__', ['completeFilmArtPlan', 'advanceVultureFlight', 'MEDICAL_DETAILS', 'sceneMotionState', 'selectVultureFlightPose', 'VULTURE_FLIGHT_POSES'])
    + '\n' + bundle('src/progress.mjs', '__PREDATOR_PROGRESS_API__', ['freshProgress', 'migrateProgress', 'readProgress']);
  const engine = read('src/browser-engine.js');
  new Script(engine, { filename: 'browser-engine.js' });
  let html = read('src/template.html');
  const replacements = {
    '__TITLE__': data.title, '__VERSION__': data.version, '__CSS__': read('src/styles.css'),
    '__DATA__': safeJson(data), '__ART_MANIFEST__': safeJson(manifest), '__ART_SOURCES__': safeJson(sources),
    '__MODULES__': modules.replace(/<\//g, '<\\/'), '__ENGINE__': engine.replace(/<\//g, '<\\/'),
  };
  for (const [needle, replacement] of Object.entries(replacements)) html = html.replaceAll(needle, () => replacement);
  if (!/<head\b[^>]*>/i.test(html)) throw new Error('The player template must contain a head element.');
  html = html.replace(/<head\b[^>]*>/i, match => match + `<meta name="yautja-runtime-manifest" content="${BUILD_MANIFEST}">`);
  const htmlBytes = Buffer.byteLength(html);
  if (htmlBytes > 4 * 1024 * 1024) throw new Error('Player document exceeds 4 MiB; image bytes belong in runtime-assets.');
  const generatedAssetCount = assets.filter(asset => asset.status === 'generated-candidate').length;
  const isReused = asset => ['reused-existing-candidate', 'reused-candidate'].includes(asset.status);
  const isActive = asset => asset.enabled !== false && asset.runtimeUsage !== 'gallery-only';
  const reusedAssetCount = assets.filter(isReused).length;
  const activeAssetCount = assets.filter(isActive).length;
  const fallbackAssetCount = assets.filter(asset => isActive(asset) && asset.runtimeUsage === 'fallback-only').length;
  const normalSceneAssetCount = activeAssetCount - fallbackAssetCount;
  const archivedStudyCount = assets.length - activeAssetCount;
  const activeGeneratedAssetCount = assets.filter(asset => isActive(asset) && asset.status === 'generated-candidate').length;
  const activeReusedAssetCount = assets.filter(asset => isActive(asset) && isReused(asset)).length;
  const activeAssetIds = new Set(assets.filter(isActive).map(asset => asset.id));
  const articulatedSequences = (Array.isArray(manifest.sequences) ? manifest.sequences : [])
    .filter(sequence => sequence.enabled !== false && activeAssetIds.has(sequence.asset)
      && Array.isArray(sequence.frames) && sequence.frames.length >= 2)
    .map(sequence => ({id: sequence.id, asset: sequence.asset, motion: sequence.motion, frameCount: sequence.frames.length}));
  const articulatedSequenceCount = articulatedSequences.length;
  const articulatedFrameCount = articulatedSequences.reduce((total, sequence) => total + sequence.frameCount, 0);
  const runtimeAssetBytes = fingerprints.reduce((total, asset) => total + asset.runtimeBytes, 0);
  const build = {
    schema: 'yautja-local-image-runtime/1', version: data.version,
    delivery: 'relative-images', entry: ENTRY, htmlBytes, htmlSha256: sha256(html),
    runtimeAssetBytes, runtimeFileCount: fingerprints.length, totalRuntimeBytes: htmlBytes + runtimeAssetBytes,
    totalAssetCount: assets.length, generatedAssetCount, reusedAssetCount,
    activeAssetCount, fallbackAssetCount, normalSceneAssetCount, archivedStudyCount, activeGeneratedAssetCount, activeReusedAssetCount,
    articulatedSequenceCount, articulatedFrameCount, articulatedSequences,
    conversion: { format: 'lossless-webp', sharp: sharp.versions.sharp, sourcePngsPreserved: true, resized: false },
    files: [
      { path: ENTRY, bytes: htmlBytes, sha256: sha256(html) },
      ...fingerprints.map(asset => ({ path: asset.runtimePath, bytes: asset.runtimeBytes, sha256: asset.runtimeSha256 })),
    ],
    assets: fingerprints,
  };
  writeFileSync(resolve(root, ENTRY), html);
  writeFileSync(resolve(root, BUILD_MANIFEST), JSON.stringify(build, null, 2) + '\n');
  return build;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length > 2) throw new Error('This build produces the offline folder: keep JOUER_PREDATOR_1987.html and runtime-assets together.');
  const build = await buildPredatorDlc();
  console.log(`Built Predator 1987 ${build.version}: ${build.totalAssetCount} local lossless WebP images, ${build.htmlBytes} HTML bytes and ${build.runtimeAssetBytes} image bytes. Open ${build.entry} from its complete folder.`);
}
