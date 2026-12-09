import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const publicDir = path.join(root, 'public/game/amengi-v1/production-v2');
const check = process.argv.includes('--check');
const calibration = JSON.parse(await fs.readFile(path.join(here, 'calibration.json'), 'utf8'));
let recordedManifest;
try { recordedManifest = JSON.parse(await fs.readFile(path.join(here, 'manifest.json'), 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
const hash = (data) => crypto.createHash('sha256').update(data).digest('hex');
const rel = (p) => path.relative(root, p).split(path.sep).join('/');
const url = (p) => '/' + rel(p).replace(/^public\//, '');
const exportOptions = { quality: 90, alphaQuality: 100, effort: 6 };
const families = { 'statue-derived': 'badlands-statues', 'boss-derived': 'boss-films-1987', 'alpha-remains-derived': 'alpha-neca-remains', 'amengi-original-project-design': 'original-project-design' };

async function facts(file, buffer) {
  const data = buffer ?? await fs.readFile(file);
  const { data: pixels, info } = await sharp(data).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [width, height] = [info.width, info.height];
  const hist = Array(256).fill(0), alpha = Buffer.alloc(width * height);
  let exact = [width, height, -1, -1], visible = [width, height, -1, -1];
  let borderMax = 0, borderVisiblePixels = 0;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const n = y * width + x, a = pixels[n * 4 + 3]; alpha[n] = a; hist[a]++;
    if (a > 0) exact = [Math.min(exact[0], x), Math.min(exact[1], y), Math.max(exact[2], x), Math.max(exact[3], y)];
    if (a >= 16) visible = [Math.min(visible[0], x), Math.min(visible[1], y), Math.max(visible[2], x), Math.max(visible[3], y)];
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) { borderMax = Math.max(borderMax, a); if (a >= 16) borderVisiblePixels++; }
  }
  const box = ([x, y, right, bottom]) => ({ x, y, width: right - x + 1, height: bottom - y + 1 });
  const bounds = box(visible);
  return { path: rel(file), src: url(file), width, height, channels: info.channels, bytes: data.length, sha256: hash(data), bounds,
    alpha: { thresholdForVisibleBounds: 16, exactBounds: box(exact), zeroPixels: hist[0], nearOpaquePixels240: hist.slice(240).reduce((a,b)=>a+b,0), fullyOpaquePixels255: hist[255], partialPixels: hist.slice(1,255).reduce((a,b)=>a+b,0), max: hist.findLastIndex(n=>n>0), borderMax, borderVisiblePixels16: borderVisiblePixels, sha256: hash(alpha) },
    minVisibleMargin: Math.min(bounds.x, bounds.y, width - bounds.x - bounds.width, height - bounds.y - bounds.height) };
}

const catalogue = JSON.parse(await fs.readFile(path.join(root, 'app/game/data/amengiSprites20261209.json'), 'utf8'));
const mastersAudit = [];
for (const a of catalogue.assets) {
  const file = path.join(root, a.sourcePath);
  const actual = hash(await fs.readFile(file));
  if (actual !== a.sha256) throw new Error('Existing master changed: ' + a.role);
  mastersAudit.push({ id: a.role, sha256: actual, unchanged: true });
}
if (mastersAudit.length !== 20) throw new Error('Expected exactly 20 original masters');

const masters = [];
for (const c of calibration.masters) {
  const png = await facts(path.join(root, 'public/game/amengi-v1', c.id + '.png'));
  const webp = await facts(path.join(root, 'public/game/amengi-v1/runtime', c.id + '.webp'));
  const sx = webp.width/png.width, sy = webp.height/png.height;
  if (sx !== sy) throw new Error('Non-uniform existing master export scale: ' + c.id);
  masters.push({ id: c.id, png, runtime: webp, calibration: c,
    sprite: { src: webp.src, width: webp.width, height: webp.height, bounds: webp.bounds, facing: 'right', pivot: {x:c.pivot.x*sx,y:c.pivot.y*sy}, referenceBodyHeight: c.referenceBodyHeight*sy },
    sourceSprite: { src: png.src, width: png.width, height: png.height, bounds: png.bounds, facing:'right', pivot:c.pivot, referenceBodyHeight:c.referenceBodyHeight } });
}

const assets = [];
for (const c of calibration.assets) {
  const receiptPath = path.join(here, 'receipts', c.id+'.json');
  const receipt = JSON.parse(await fs.readFile(receiptPath, 'utf8'));
  // Receipts retain the author's absolute paths; read repo files in this checkout.
  const authoredRoot = path.resolve(path.dirname(receipt.promptPath), '../../../../..');
  const localPath = (source) => {
    const relative = path.relative(authoredRoot, source);
    if (path.isAbsolute(relative) || relative === '..' || relative.startsWith('..'+path.sep)) throw new Error('Receipt path outside authoring repo: '+source);
    return path.join(root, relative);
  };
  const promptPath = localPath(receipt.promptPath);
  const pngPath = path.join(publicDir, c.id+'.png'), webpPath = path.join(publicDir,c.id+'.webp');
  const png = await facts(pngPath);
  if (png.alpha.zeroPixels === 0 || png.alpha.borderVisiblePixels16 > 0) throw new Error('Transparency/border defect: '+c.id);
  let generatedSha256;
  try { generatedSha256 = hash(await fs.readFile(receipt.generatedSource)); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const recorded = recordedManifest?.assets.find(a => a.id === c.id)?.generation;
    if (!recorded?.byteIdenticalSourceCopy || recorded.sourceFile !== receipt.generatedSource || !recorded.sourceSha256) throw new Error('Missing original generation output and audited hash: '+c.id);
    generatedSha256 = recorded.sourceSha256;
  }
  if (generatedSha256 !== png.sha256) throw new Error('PNG differs from exact imagegen output: '+c.id);
  const webpBuffer = await sharp(pngPath).webp(exportOptions).toBuffer();
  if (check) {
    if (hash(await fs.readFile(webpPath)) !== hash(webpBuffer)) throw new Error('Non-reproducible WebP: '+c.id);
  } else await fs.writeFile(webpPath, webpBuffer);
  const webp = await facts(webpPath, webpBuffer);
  if (webp.width !== png.width || webp.height !== png.height || webp.alpha.sha256 !== png.alpha.sha256) throw new Error('WebP changed dimensions or alpha: '+c.id);
  const promptBuffer = await fs.readFile(promptPath), promptText = promptBuffer.toString('utf8').trimEnd();
  const references = [];
  for (const p of receipt.referencePaths) {
    const file = localPath(p);
    references.push({ path: rel(file), sha256: hash(await fs.readFile(file)) });
  }
  const priorAttempts = receipt.attempt === 2 ? [{ prompt:rel(path.join(here,'attempts',c.id+'.attempt1.prompt.txt')), receipt:rel(path.join(here,'attempts',c.id+'.attempt1.receipt.json')), accepted:false, reason:receipt.correctionReason }] : [];
  assets.push({ id:c.id, kind:receipt.kind, sourceCharacterId:receipt.sourceCharacterId, phase:receipt.phase, interaction:receipt.interaction,
    family:families[receipt.family] ?? receipt.family, png, runtime:webp, sha256:png.sha256, bytes:png.bytes,
    sprite:{src:webp.src,width:webp.width,height:webp.height,bounds:webp.bounds,facing:'right',pivot:c.pivot,...(c.referenceBodyHeight?{referenceBodyHeight:c.referenceBodyHeight}:{})},
    calibration:c, recommendedSceneWidth:c.recommendedSceneWidth, prompt:rel(promptPath),promptFileSha256:hash(promptBuffer),submittedPromptSha256:hash(Buffer.from(promptText)),promptText,
    generation:{tool:receipt.tool,output:receipt.generationOutput,sourceFile:receipt.generatedSource,sourceSha256:generatedSha256,byteIdenticalSourceCopy:true,transparentBackgroundRequested:true},
    references,receipt:rel(receiptPath),priorAttempts,reviewNotes:c.reviewNotes,status:'generated-and-agent-inspected',humanArtValidated:false,canonicalFidelity:'original-project-adaptation-not-certified-1-to-1',animationStatus:receipt.kind==='character-pose'?'single-key-pose-not-animation-cycle':'single-static-prop',sourcePixelEditsPerformed:false });
}
if (assets.length !== 11 || assets.filter(a=>a.kind==='character-pose').length !== 8) throw new Error('Incorrect final asset count');

const manifest={schema:'yautja.amengi-production-v2.v1',date:'2026-12-09',status:'generated-and-agent-inspected-ready-for-runtime-review',
 summary:{finalAssets:11,combatKeyPoses:8,charactersWithTwoKeyPoses:4,props:3,fullAnimationCycles:0,humanArtValidated:false,pngBytes:assets.reduce((n,a)=>n+a.png.bytes,0),webpBytes:assets.reduce((n,a)=>n+a.runtime.bytes,0),originalMastersUnchanged:20},
 provenanceRoot:'art-source/amengi/20261209/production-v2',export:{script:rel(fileURLToPath(import.meta.url)),command:'node art-source/amengi/20261209/production-v2/export-runtime.mjs',verificationCommand:'node art-source/amengi/20261209/production-v2/export-runtime.mjs --check',sharpVersion:sharp.versions.sharp,webpVersion:sharp.versions.webp,options:exportOptions,resize:false,crop:false,sourcePngsUntouched:true,alphaLosslessVerified:true},
 calibration:{file:rel(path.join(here,'calibration.json')),sha256:hash(await fs.readFile(path.join(here,'calibration.json'))),method:calibration.method,formula:calibration.formula,precisionNote:calibration.precisionNote},
 limitations:['Eight independently generated combat key poses are not complete animation cycles or rigged motion.','Body-scale corrections and anchors were manually estimated; verify in-game placement at the final render size.','Props and living anatomies are original project designs, not certified 1:1 official replicas.','Very faint alpha=1 border pixels can remain; all visible alpha>=16 pixels stay inside the frame.'],mastersAudit,masters,assets};
const contents=JSON.stringify(manifest,null,2)+'\n';
for (const file of [path.join(here,'manifest.json'),path.join(publicDir,'manifest.json')]) {
 if(check){if(await fs.readFile(file,'utf8')!==contents)throw new Error('Manifest differs: '+file);}else await fs.writeFile(file,contents);
}
console.log(JSON.stringify({check,summary:manifest.summary,manifest:rel(path.join(here,'manifest.json'))},null,2));
