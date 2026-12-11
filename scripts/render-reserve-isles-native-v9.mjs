#!/usr/bin/env node
/** Two static, orthographic views of the exact native Isles animals. Geometry,
 * materials and textures are loaded by the locked GLTFLoader, not redrawn.
 * This exports no animation and makes no canonical-film fidelity claim.
 * Run from anywhere: node scripts/render-reserve-isles-native-v9.mjs [--check]
 * RESERVE_ART_CHROMIUM may select a local Chromium executable. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../', import.meta.url));
const ids = ['ours-brun', 'loup', 'cerf', 'sanglier', 'jaguar', 'crocodile', 'lion', 'buffle'];
const labels = ['Ours brun', 'Loup', 'Cerf', 'Sanglier', 'Jaguar', 'Crocodile', 'Lion', 'Buffle'];
const assetDirectory = 'public/game/assets/reserve-isles-v9';
const proofDirectory = 'production/reserve-isles-v9-20261211';
const manifestPath = 'app/game/data/reserveIslesNativeArtV9.json';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const round = value => Math.round(value * 1e6) / 1e6;
const modelDefinitions = JSON.parse(await readFile(path.join(root, 'app/game/data/islesModelsV1.json'), 'utf8')).models;
const inspectGlb = bytes => {
  assert.equal(bytes.readUInt32LE(0), 0x46546c67);
  assert.equal(bytes.readUInt32LE(4), 2);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  return { meshes: json.meshes?.length ?? 0, skins: json.skins?.length ?? 0,
    animations: json.animations?.length ?? 0, textures: json.textures?.length ?? 0,
    asset: json.asset };
};
async function pixelBounds(bytes) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let minX = info.width, minY = info.height, maxX = -1, maxY = -1, visible = 0, opaque = 0, transparent = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    const alpha = data[(y * info.width + x) * 4 + 3];
    if (!alpha) transparent++;
    else { visible++; minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
    if (alpha === 255) opaque++;
  }
  assert(visible > 1000 && transparent > 1000 && opaque > 1000, 'Actual body pixels and transparent space are required');
  return { width: info.width, height: info.height, minX, minY, maxX, maxY, visible, opaque, transparent };
}

if (process.argv.includes('--check')) {
  const manifest = JSON.parse(await readFile(path.join(root, manifestPath), 'utf8'));
  assert.deepEqual(manifest.models.map(model => model.id), ids);
  let views = 0;
  for (const model of manifest.models) {
    const spec = modelDefinitions[model.id];
    assert.equal(model.modelUrl, spec.url); assert.equal(model.nativeLength, spec.length);
    assert.equal(sha(await readFile(path.join(root, 'public' + model.modelUrl))), model.sha256);
    assert.equal(model.inspection.skins, 0); assert.equal(model.inspection.animations, 0);
    assert.equal(model.artisticStatus, 'human-review-pending');
    for (const [viewName, view] of Object.entries(model.views)) {
      assert(['side', 'quarter'].includes(viewName));
      const bytes = await readFile(path.join(root, 'public' + view.src));
      assert.equal(sha(bytes), view.sha256);
      const bounds = await pixelBounds(bytes);
      assert.equal(bounds.width, view.sourceWidth); assert.equal(bounds.height, view.sourceHeight);
      assert(bounds.minX >= 12 && bounds.minY >= 12 && bounds.maxX < bounds.width - 12 && bounds.maxY < bounds.height - 12);
      assert(view.pivot.every(Number.isFinite) && view.pivot[0] > 0 && view.pivot[0] < bounds.width);
      assert(view.referenceBodyWidth > 0 && view.referenceBodyHeight > 0);
      assert.equal(view.nativeFacing, 1);
      views++;
    }
    assert.notEqual(model.views.side.sha256, model.views.quarter.sha256, 'The views are distinct real camera orientations');
  }
  console.log(JSON.stringify({ result: 'PASS', models: manifest.models.length, views, checks: 'source identity, dimensions, hashes, actual alpha, unclipped margins, pivot, held poses' }));
  process.exit(0);
}

await mkdir(path.join(root, assetDirectory), { recursive: true });
await mkdir(path.join(root, proofDirectory), { recursive: true });
const errors = [], missing = [];
const html = `<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/deps/three/build/three.module.js","three/addons/":"/deps/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.setSize(768,768); renderer.setPixelRatio(1); renderer.setClearColor(0,0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight('#dfeee6','#3b4a32',1.1));
const sun = new THREE.DirectionalLight('#fff1d6',1.8); sun.position.set(-30,60,20);
scene.add(sun, sun.target, new THREE.AmbientLight('#ffffff',.15));
const loader = new GLTFLoader();
window.renderNative = async function(spec) {
  const gltf = await loader.loadAsync(spec.url);
  const model = gltf.scene;
  // Match islesSceneV1.withModel exactly: maximum horizontal extent becomes
  // spec.length, the original centre becomes X/Z=0 and the bottom is Y=0.
  const before = new THREE.Box3().setFromObject(model);
  const height = Math.max(.01, before.max.y-before.min.y);
  const length = Math.max(.01, before.max.x-before.min.x, before.max.z-before.min.z);
  const k = spec.length ? spec.length/length : (spec.height??1.8)/height;
  model.scale.setScalar(k);
  model.position.set(-(before.min.x+before.max.x)/2*k,-before.min.y*k,-(before.min.z+before.max.z)/2*k);
  scene.add(model); model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  // A common camera scale keeps the model's actual metres/pixel unchanged
  // between the two views. Bounding sphere framing cannot clip a corner.
  const frustum = size.length()*1.14, distance = frustum*3;
  const views = {};
  for (const [name, vector] of Object.entries({side:[-1,0,0],quarter:[-1,.60,1]})) {
    const direction = new THREE.Vector3(...vector).normalize();
    const camera = new THREE.OrthographicCamera(-frustum/2,frustum/2,frustum/2,-frustum/2,.01,distance*3);
    camera.position.copy(centre).addScaledVector(direction,distance); camera.lookAt(centre); camera.updateMatrixWorld(true);
    renderer.render(scene,camera);
    const ground = new THREE.Vector3(0,0,0).project(camera);
    views[name] = {data:renderer.domElement.toDataURL('image/png'),
      pivot:[(ground.x+1)*384,(1-ground.y)*384],camera:{direction:direction.toArray(),target:centre.toArray(),frustum},pixelsPerMetre:768/frustum};
  }
  scene.remove(model);
  const geometries = new Set(), materials = new Set(), textures = new Set();
  model.traverse(object=>{if(object.geometry)geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material])if(material){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);}});
  for(const geometry of geometries)geometry.dispose(); for(const material of materials)material.dispose(); for(const texture of textures)texture.dispose();
  renderer.renderLists.dispose();
  return {views,geometry:{originalBounds:{min:before.min.toArray(),max:before.max.toArray()},scale:k,width:size.x,height:size.y,length:size.z},animations:gltf.animations.length};
};
window.ready = true;
</script>`;
const server = createServer(async (req, res) => {
  const resource = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  if (resource === '/') { res.writeHead(200, { 'content-type': 'text/html;charset=utf-8' }); res.end(html); return; }
  let file;
  if (resource.startsWith('/deps/three/') && !resource.includes('..')) file = path.join(root, 'node_modules/three', resource.slice('/deps/three/'.length));
  else if (ids.some(id => resource === `/game/isles/models/${id}.glb`)) file = path.join(root, 'public' + resource);
  if (file) {
    try { const bytes = await readFile(file); res.writeHead(200, { 'content-type': file.endsWith('.js') ? 'application/javascript' : 'model/gltf-binary', 'cache-control': 'no-store' }); res.end(bytes); return; }
    catch (error) { missing.push({ resource, message: error.message }); }
  }
  res.writeHead(404); res.end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
const models = [];
try {
  browser = await chromium.launch({ executablePath: process.env.RESERVE_ART_CHROMIUM || (existsSync('/tmp/chromium') ? '/tmp/chromium' : undefined), headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 768, height: 768 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.ready === true);
  for (const id of ids) {
    const spec = modelDefinitions[id];
    assert(spec.length && !spec.height && !spec.yaw && !spec.tint && !spec.kit && !spec.runUrl);
    const bytes = await readFile(path.join(root, 'public' + spec.url)), inspection = inspectGlb(bytes);
    assert.equal(inspection.skins, 0); assert.equal(inspection.animations, 0);
    const result = await page.evaluate(spec => window.renderNative(spec), spec);
    assert.equal(result.animations, 0);
    const model = { id, modelUrl: spec.url, nativeLength: spec.length, sha256: sha(bytes), bytes: bytes.length,
      artisticStatus: 'human-review-pending', geometry: result.geometry, inspection, clips: [], views: {} };
    const prepared = [];
    for (const [viewName, view] of Object.entries(result.views)) {
      const bytes = Buffer.from(view.data.split(',')[1], 'base64'), bounds = await pixelBounds(bytes);
      const padding = 12;
      assert(bounds.minX > padding && bounds.minY > padding && bounds.maxX < bounds.width-padding-1 && bounds.maxY < bounds.height-padding-1, 'The source render has an unclipped margin');
      const crop = { left: bounds.minX-padding, top: bounds.minY-padding,
        width: bounds.maxX-bounds.minX+1+2*padding, height: bounds.maxY-bounds.minY+1+2*padding };
      const png = await sharp(bytes).extract(crop).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
      const src = `/game/assets/reserve-isles-v9/${id}-${viewName}.png`;
      await writeFile(path.join(root, 'public'+src), png);
      const croppedBounds = await pixelBounds(png);
      const frame = { src, sourceWidth: crop.width, sourceHeight: crop.height, rect: [0,0,crop.width,crop.height],
        pivot: [round(view.pivot[0]-crop.left), round(view.pivot[1]-crop.top)],
        referenceBodyWidth: round(spec.length*view.pixelsPerMetre), referenceBodyHeight: 0,
        nativeFacing: 1, sha256: sha(png), bytes: png.length, alpha: croppedBounds,
        camera: view.camera, pixelsPerMetre: round(view.pixelsPerMetre) };
      model.views[viewName] = frame; prepared.push(frame);
    }
    // The projected foot envelope of the quarter view is taller than a strict
    // side height. Use one conservative frame height for both camera views.
    const referenceHeight = Math.max(...prepared.map(view => view.sourceHeight));
    for (const view of prepared) view.referenceBodyHeight = referenceHeight;
    models.push(model);
    console.log(JSON.stringify({ id, views: prepared.map(view => ({ src: view.src, width: view.sourceWidth, height: view.sourceHeight, pivot: view.pivot })) }));
  }
  assert.deepEqual(errors, []); assert.deepEqual(missing, []);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}

const manifest = { schemaVersion: 1, artisticStatus: 'human-review-pending',
  provenance: 'Orthographic renders of the existing native project GLBs. Meshy source assets already in this repository; no new generation, texture edit or anatomical change.',
  nativeNormalization: 'app/game/isles/islesSceneV1.ts:withModel', sourceDefinitions: 'app/game/data/islesModelsV1.json',
  renderer: 'Three GLTFLoader, original materials, default sRGB output; source daylight hemi/sun/ambient without vision filters, ground plane or baked shadow.',
  sourceForwardAxis: '+Z', viewConvention: 'Native front points right in side and quarter views. A runtime horizontal mirror changes facing without claiming another camera angle.',
  animationStatus: 'OPEN: source GLBs have no skin or animation; all views are held poses. Locomotion, attacks, impacts, fall/death and dedicated living restraint/stasis poses remain open.',
  canonicalFranchiseOneToOneCertified: false, models };
await writeFile(path.join(root, manifestPath), JSON.stringify(manifest,null,2)+'\n');
const proof = { schemaVersion: 1, kind: 'native-art-export', generator: 'scripts/render-reserve-isles-native-v9.mjs',
  command: 'node scripts/render-reserve-isles-native-v9.mjs', generatedAt: new Date().toISOString(),
  sourceHashes: Object.fromEntries(await Promise.all(['scripts/render-reserve-isles-native-v9.mjs','app/game/data/islesModelsV1.json','app/game/isles/islesSceneV1.ts'].map(async name => [name,sha(await readFile(path.join(root,name)))]))),
  manifestSha256: sha(Buffer.from(JSON.stringify(manifest,null,2)+'\n')), errors, missing,
  models: models.map(model => ({ id: model.id, sourceSha256: model.sha256, views: Object.fromEntries(Object.entries(model.views).map(([name,view]) => [name,{sha256:view.sha256,alpha:view.alpha,pivot:view.pivot}])) })),
  review: { technical: 'PASS', humanArtValidation: false, canonicalFranchiseOneToOneCertified: false } };
await writeFile(path.join(root,proofDirectory,'export-receipt.json'),JSON.stringify(proof,null,2)+'\n');

// Review board is separate from sprites: only its background, text and pivot
// marks are added here. Runtime images remain original model pixels + alpha.
const boardWidth = 1280, cellWidth = 320, cellHeight = 245, boardHeight = 80 + cellHeight*4;
const layers = [];
const svg = text => Buffer.from(text);
layers.push({ input: svg(`<svg width="${boardWidth}" height="${boardHeight}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#16201f"/><text x="24" y="34" fill="#e9eddf" font-family="sans-serif" font-size="24">Réserve V9 · huit modèles natifs · deux vues fixes</text><text x="24" y="61" fill="#a8b9b1" font-family="sans-serif" font-size="15">Profil / trois-quarts · textures d'origine · sol en pointillé · revue artistique humaine ouverte</text></svg>`), left:0,top:0 });
for (let index=0; index<models.length; index++) {
  const model=models[index];
  for (const [viewIndex,viewName] of ['side','quarter'].entries()) {
    const view=model.views[viewName], column=(index%2)*2+viewIndex, row=Math.floor(index/2);
    const x=column*cellWidth,y=80+row*cellHeight, scale=Math.min(275/view.referenceBodyWidth,165/view.referenceBodyHeight);
    const width=Math.round(view.sourceWidth*scale),height=Math.round(view.sourceHeight*scale);
    const baseline=y+202,left=Math.round(x+cellWidth/2-view.pivot[0]*scale),top=Math.round(baseline-view.pivot[1]*scale);
    layers.push({ input:svg(`<svg width="${cellWidth}" height="${cellHeight}" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="310" height="235" rx="8" fill="${row%2?'#25312e':'#202c29'}"/><path d="M16 202 H304" stroke="#638776" stroke-width="1" stroke-dasharray="5 5"/><text x="16" y="30" fill="#e9eddf" font-family="sans-serif" font-size="17">${labels[index]} · ${viewName==='side'?'profil':'trois-quarts'}</text><text x="16" y="224" fill="#91a79b" font-family="sans-serif" font-size="12">${view.sourceWidth} × ${view.sourceHeight} · pose fixe</text></svg>`),left:x,top:y });
    layers.push({input:await sharp(path.join(root,'public'+view.src)).resize(width,height).toBuffer(),left,top});
  }
}
await sharp({create:{width:boardWidth,height:boardHeight,channels:4,background:'#16201f'}}).composite(layers).png().toFile(path.join(root,proofDirectory,'contact-sheet.png'));
console.log(JSON.stringify({result:'PASS',models:models.length,views:models.length*2,manifest:manifestPath,contactSheet:path.join(proofDirectory,'contact-sheet.png')}));
