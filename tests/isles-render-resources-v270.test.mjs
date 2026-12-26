import assert from "node:assert/strict";
import {test} from "node:test";
import {build} from "esbuild";
import * as THREE from "three";
import {clone as cloneSkinned} from "three/examples/jsm/utils/SkeletonUtils.js";
import {createIslesModelCacheV270, loadIslesModelV270, createIslesRenderResourcesV270, isIslesAbortErrorV270} from "../app/game/isles/islesRenderResourcesV270.ts";

const flush = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve; const promise = new Promise(done => { resolve = done; }); return {promise, resolve}; }
function disposals(resource) { let count = 0; resource.addEventListener("dispose", () => count++); return () => count; }
function skinnedAsset(name = "skin", texture = new THREE.Texture()) {
  const scene = new THREE.Group(), bone = new THREE.Bone(), geometry = new THREE.BoxGeometry(1, 2, 1);
  bone.name = "root-bone";
  const count = geometry.getAttribute("position").count, weights = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) weights[i * 4] = 1;
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(weights, 4));
  const material = new THREE.MeshStandardMaterial({map: texture}), mesh = new THREE.SkinnedMesh(geometry, material);
  mesh.name = name; mesh.add(bone); mesh.bind(new THREE.Skeleton([bone])); mesh.skeleton.computeBoneTexture(); scene.add(mesh); scene.updateMatrixWorld(true);
  return {scene, scenes: [scene], animations: [new THREE.AnimationClip("walk", 1, [new THREE.NumberKeyframeTrack(`${name}.position[x]`, [0, 1], [0, 0.1])])], mesh, geometry, material, texture};
}
function meshes(root) { const result = []; root.traverse(node => { if (node.isMesh) result.push(node); }); return result; }
function graphResources(root) {
  const objects = [], geometry = new Set(), materials = new Set();
  root.traverse(node => { objects.push(node); if (node.geometry) geometry.add(node.geometry); if (node.material) for (const material of Array.isArray(node.material) ? node.material : [node.material]) materials.add(material); });
  return [...objects, ...geometry, ...materials];
}

test("zone scopes release real instanced objects while all eight shared shapes survive until their final owner", () => {
  const resources = createIslesRenderResourcesV270(), shared = resources.scope(), material = shared.material(new THREE.MeshLambertMaterial());
  const shapes = [new THREE.CylinderGeometry(), new THREE.DodecahedronGeometry(), new THREE.DodecahedronGeometry(), new THREE.BoxGeometry(),
    new THREE.BoxGeometry(), new THREE.CylinderGeometry(), new THREE.ConeGeometry(), new THREE.DodecahedronGeometry()];
  shapes.forEach(shape => shared.own(shape, "geometry"));
  const shapeCounts = shapes.map(disposals), materialCount = disposals(material);
  const zones = [resources.scope(), resources.scope()], instances = zones.map(zone => shapes.map(shape => zone.tree(new THREE.InstancedMesh(shape, material, 3))));
  const counts = instances.map(zone => zone.map(disposals));
  zones[0].dispose(); zones[0].dispose();
  assert.deepEqual(counts[0].map(count => count()), Array(8).fill(1)); assert.deepEqual(counts[1].map(count => count()), Array(8).fill(0));
  assert.deepEqual(shapeCounts.map(count => count()), Array(8).fill(0)); assert.equal(materialCount(), 0);
  zones[1].dispose(); assert.deepEqual(shapeCounts.map(count => count()), Array(8).fill(0));
  resources.dispose(); resources.dispose();
  assert.deepEqual(shapeCounts.map(count => count()), Array(8).fill(1)); assert.equal(materialCount(), 1);
  assert.equal(resources.stats().resources, 0); assert.equal(resources.stats().scopes, 0);
});

test("skinned clones free private materials and bone textures without invalidating their sibling or cached template", async () => {
  const resources = createIslesRenderResourcesV270(), template = skinnedAsset(), cache = createIslesModelCacheV270(async () => template, resources);
  const geometryCount = disposals(template.geometry), textureCount = disposals(template.texture), templateMaterialCount = disposals(template.material), templateBoneCount = disposals(template.mesh.skeleton.boneTexture);
  await cache.load("body");
  const copies = [resources.scope(), resources.scope()].map(scope => {
    const root = scope.tree(cloneSkinned(template.scene)), mesh = meshes(root)[0];
    mesh.material = scope.material(mesh.material.clone()); mesh.skeleton.computeBoneTexture();
    return {scope, mesh, materialCount: disposals(mesh.material), boneCount: disposals(mesh.skeleton.boneTexture)};
  });
  copies[0].scope.dispose(); copies[0].scope.dispose();
  assert.equal(copies[0].materialCount(), 1); assert.equal(copies[0].boneCount(), 1); assert.equal(copies[0].mesh.skeleton.boneTexture, null);
  assert.equal(copies[1].materialCount(), 0); assert.ok(copies[1].mesh.skeleton.boneTexture); assert.equal(geometryCount(), 0); assert.equal(textureCount(), 0);
  cache.dispose(); assert.equal(templateBoneCount(), 1); assert.equal(templateMaterialCount(), 0, "remaining clone still retains its borrowed original material");
  assert.equal(geometryCount(), 0); assert.equal(textureCount(), 0);
  copies[1].scope.dispose(); resources.dispose();
  assert.equal(copies[1].boneCount(), 1); assert.equal(copies[1].materialCount(), 1);
  assert.equal(geometryCount(), 1); assert.equal(textureCount(), 1); assert.equal(templateMaterialCount(), 1); assert.equal(resources.stats().resources, 0);
});

test("texture maps and shader uniform arrays share one disposal despite repeated material references", () => {
  const resources = createIslesRenderResourcesV270(), a = resources.scope(), b = resources.scope(), texture = new THREE.Texture(), count = disposals(texture);
  const ordinary = a.material(new THREE.MeshStandardMaterial({map: texture, normalMap: texture}));
  const shader = b.material(new THREE.ShaderMaterial({uniforms: {single: {value: texture}, list: {value: [texture, texture]}}}));
  a.material(ordinary); b.material(shader); assert.equal(resources.stats().liveByKind.texture, 1);
  a.dispose(); assert.equal(count(), 0); b.dispose(); assert.equal(count(), 1); resources.dispose(); assert.equal(count(), 1);
});

test("shared ImageBitmap data closes once after its textures, while the global Three cache retains its own bitmap", () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "ImageBitmap"), cached = THREE.Cache.enabled;
  class Bitmap { closed = 0; close() { this.closed++; } }
  Object.defineProperty(globalThis, "ImageBitmap", {configurable: true, value: Bitmap});
  try {
    THREE.Cache.enabled = false;
    const resources = createIslesRenderResourcesV270(), a = resources.scope(), b = resources.scope(), bitmap = new Bitmap();
    const first = a.texture(new THREE.Texture(bitmap)), second = b.texture(new THREE.Texture(bitmap));
    const firstCount = disposals(first), secondCount = disposals(second);
    a.dispose(); assert.equal(firstCount(), 1); assert.equal(secondCount(), 0); assert.equal(bitmap.closed, 0);
    b.dispose(); resources.dispose(); a.texture(first); assert.equal(firstCount(), 1); assert.equal(secondCount(), 1); assert.equal(bitmap.closed, 1);
    THREE.Cache.enabled = true;
    const other = createIslesRenderResourcesV270(), cachedBitmap = new Bitmap(); other.scope().texture(new THREE.Texture(cachedBitmap)); other.dispose();
    assert.equal(cachedBitmap.closed, 0);
  } finally { THREE.Cache.enabled = cached; if (previous) Object.defineProperty(globalThis, "ImageBitmap", previous); else delete globalThis.ImageBitmap; }
});

test("a departed asynchronous model bind never clones, and the same pending asset remains usable by a live entity", async () => {
  const resources = createIslesRenderResourcesV270(), job = deferred(), asset = skinnedAsset(); let loads = 0, attached = 0;
  const cache = createIslesModelCacheV270(async () => { loads++; return job.promise; }, resources), old = resources.scope(), current = resources.scope();
  const removed = cache.bind("body", undefined, old, () => { attached++; }); old.dispose();
  const ready = cache.bind("body", undefined, current, model => { attached++; current.tree(cloneSkinned(model.scene)); });
  job.resolve(asset); assert.equal(await removed, false); assert.equal(await ready, true); assert.equal(attached, 1); assert.equal(loads, 1);
  resources.dispose(); cache.dispose(); assert.equal(resources.stats().resources, 0);
});

test("closing a model cache before its queued load starts launches no new loader", async () => {
  const resources = createIslesRenderResourcesV270(); let loads = 0;
  const cache = createIslesModelCacheV270(async () => { loads++; return skinnedAsset(); }, resources);
  const pending = cache.bind("body", "run", resources.scope(), () => assert.fail("closed cache attached")); cache.dispose(); resources.dispose();
  assert.equal(await pending, false); assert.equal(loads, 0);
});

test("late primary and run assets release every scene, texture and skeleton after scene closure", async () => {
  const resources = createIslesRenderResourcesV270(), primary = deferred(), run = deferred(), texture = new THREE.Texture();
  const bodyAsset = skinnedAsset("body", texture), runAsset = skinnedAsset("run", texture);
  const extra = new THREE.Group(), extraMesh = new THREE.Mesh(bodyAsset.geometry, bodyAsset.material); extra.add(extraMesh); bodyAsset.scenes.push(extra);
  const textureCount = disposals(texture), counts = [bodyAsset.geometry, bodyAsset.material, bodyAsset.mesh.skeleton.boneTexture, runAsset.geometry, runAsset.material, runAsset.mesh.skeleton.boneTexture, extraMesh].map(disposals);
  const cache = createIslesModelCacheV270(url => url === "body" ? primary.promise : run.promise, resources);
  const pending = cache.bind("body", "run", resources.scope(), () => assert.fail("closed scene attached")); await flush();
  cache.dispose(); resources.dispose(); primary.resolve(bodyAsset); run.resolve(runAsset);
  assert.equal(await pending, false); assert.equal(textureCount(), 1); assert.deepEqual(counts.map(count => count()), Array(counts.length).fill(1));
  assert.equal(resources.stats().resources, 0); assert.equal(resources.stats().scopes, 0);
});

test("a rejected model keeps its fallback and is not fetched repeatedly in the same scene", async () => {
  const resources = createIslesRenderResourcesV270(), entity = resources.scope(); let loads = 0;
  const cache = createIslesModelCacheV270(async () => { loads++; throw Error("unavailable asset"); }, resources);
  assert.equal(await cache.bind("missing", undefined, entity, () => assert.fail("failed asset attached")), false);
  assert.equal(await cache.load("missing"), null); assert.equal(loads, 1); cache.dispose(); resources.dispose();
});

const abortError = () => Object.assign(Error("The user aborted a request."), {name: "AbortError"});

test("a disposed model cache releases a late-resolving template and refuses later binds", async () => {
  const resources = createIslesRenderResourcesV270(), job = deferred(), asset = skinnedAsset("late"), entity = resources.scope();
  const counts = [asset.geometry, asset.material, asset.texture].map(disposals);
  const cache = createIslesModelCacheV270(() => job.promise, resources);
  const pending = cache.bind("late", undefined, entity, () => assert.fail("disposed cache attached")); await flush();
  cache.dispose(); job.resolve(asset);
  assert.equal(await pending, false); assert.deepEqual(counts.map(count => count()), [1, 1, 1]);
  assert.equal(resources.stats().resources, 0, "no live template entries remain");
  assert.equal(await cache.bind("late", undefined, entity, () => assert.fail("bind after dispose")), false);
  resources.dispose();
});

test("an aborted shared download is retried once for a live cache, then keeps the fallback", async () => {
  assert.equal(isIslesAbortErrorV270(abortError()), true); assert.equal(isIslesAbortErrorV270(Error("404")), false); assert.equal(isIslesAbortErrorV270(null), false);
  const resources = createIslesRenderResourcesV270(), entity = resources.scope(), asset = skinnedAsset("cerf"); let loads = 0, attached = 0;
  const cache = createIslesModelCacheV270(async () => { if (loads++ === 0) throw abortError(); return asset; }, resources);
  assert.equal(await cache.bind("cerf", undefined, entity, got => { assert.equal(got, asset); attached++; }), true);
  assert.equal(loads, 2); assert.equal(attached, 1);
  let stubborn = 0; const always = createIslesModelCacheV270(async () => { stubborn++; throw abortError(); }, resources);
  assert.equal(await always.bind("cerf", undefined, entity, () => assert.fail("aborted asset attached")), false); assert.equal(stubborn, 2);
  let missing = 0; const notFound = createIslesModelCacheV270(async () => { missing++; throw Error("404"); }, resources);
  assert.equal(await notFound.load("gone"), null); assert.equal(missing, 1, "ordinary failures are not retried");
  cache.dispose(); always.dispose(); notFound.dispose(); resources.dispose();
});

test("an abort observed after the cache closes does not relaunch the download", async () => {
  const resources = createIslesRenderResourcesV270(), job = deferred(); let loads = 0;
  const cache = createIslesModelCacheV270(() => { loads++; return job.promise.then(() => { throw abortError(); }); }, resources);
  const pending = cache.load("cerf"); await flush(); cache.dispose(); job.resolve();
  assert.equal(await pending, null); assert.equal(loads, 1); resources.dispose();
});

// Execute the production scene with real Three scene graphs, materials, geometry,
// skeletons and render targets. Only the GPU renderer and network loader are stubs;
// these Node checks do not claim a browser render, GPU memory reading or FPS result.
const harnessKey = "isles-render-resources-v270-test", harness = {renderers: [], managers: [], mixers: [], load: async () => { throw Error("no model fixture"); }};
class ObservedMixer extends THREE.AnimationMixer {
  constructor(root) { super(root); harness.mixers.push(this); }
}
class RendererStub {
  shadowMap = {}; info = {render: {calls: 0}}; width = 1; height = 1; ratio = 1; disposals = 0;
  constructor() { harness.renderers.push(this); }
  setClearColor() {}
  resetState() {}
  setPixelRatio(value) { this.ratio = value; }
  setSize(width, height) { this.width = width; this.height = height; }
  getDrawingBufferSize(value) { return value.set(this.width * this.ratio, this.height * this.ratio); }
  getContext() { return {isContextLost: () => false}; }
  initTexture(texture) { assert.equal(texture.isTexture, true); }
  setRenderTarget() {}
  // The scene skips native texture uploads on a lost context (V276); the stub's context is never lost.
  getContext() { return {isContextLost: () => false}; }
  initTexture() {}
  render(scene, camera) { this.scene = scene; this.camera = camera; this.info.render.calls++; }
  dispose() { this.disposals++; }
}
class LoaderStub {
  constructor(manager) { harness.managers.push(manager); this.load = harness.load; }
  loadAsync(url) { return this.load(url); }
  /** Bundled models are read whole: the fake file carries its own address after the header. */
  parseAsync(bytes) { return this.load(new TextDecoder().decode(new Uint8Array(bytes, 12))); }
}
const wholeGlb = url => {
  const name = new TextEncoder().encode(url), bytes = new Uint8Array(12 + name.length), header = new DataView(bytes.buffer);
  header.setUint32(0, 0x46546c67, true); header.setUint32(4, 2, true); header.setUint32(8, bytes.length, true); bytes.set(name, 12);
  return new Response(bytes);
};
globalThis[Symbol.for(harnessKey)] = {...THREE, AnimationMixer: ObservedMixer, WebGLRenderer: RendererStub, GLTFLoader: LoaderStub};
const bundle = await build({stdin: {contents: 'export {createIslesSceneV1} from "./app/game/isles/islesSceneV1";', resolveDir: process.cwd(), loader: "ts"},
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", plugins: [{name: "renderer-and-loader-only", setup(builder) {
    builder.onResolve({filter: /^three$/}, () => ({path: "three", namespace: "real-three"}));
    builder.onResolve({filter: /^three\/examples\/jsm\/loaders\/GLTFLoader\.js$/}, () => ({path: "GLTFLoader", namespace: "real-three"}));
    builder.onLoad({filter: /.*/, namespace: "real-three"}, ({path}) => ({contents: `const runtime=globalThis[Symbol.for(${JSON.stringify(harnessKey)})];` +
      (path === "GLTFLoader" ? "export const GLTFLoader=runtime.GLTFLoader;" : Object.keys(THREE).map(name => `export const ${name}=runtime.${name};`).join("\n")), loader: "js"}));
  }}]});
const {createIslesSceneV1} = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
delete globalThis[Symbol.for(harnessKey)];
const camera = {pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: 0.1};
const map = {id: "resources", name: "resources", width: 160, depth: 32, tileMeters: 1, kinds: [], heights: new Float32Array(), markers: {},
  sample(x) { const type = x % 8; return type === 0 ? {kind: "tree", height: 5} : type === 1 ? {kind: "bush", height: 1} : type === 2 ? {kind: "crate", height: 1} : {kind: "grass", height: 0.2, prop: ["car", "barrel", "tent", "rock-pile"][(type - 3) % 4]}; }};
const entity = (id, kind, extra = {}) => ({id, kind, x: 16, y: 0, z: 16, facing: 0, ...extra});
const state = (entities = [], x = 16) => ({target: {x, y: 0, z: 16}, feet: {x, y: 0, z: 16}, yaw: 0, zoomHalfHeight: 20, entities, thermal: false, seconds: 1});
function fixture(options = {}, load) {
  harness.load = load ?? (async () => { throw Error("no model fixture"); });
  const scene = createIslesSceneV1({}, map, camera, {streamRadius: 0, ...options}), renderer = harness.renderers.at(-1), manager = harness.managers.at(-1);
  scene.resize(320, 180, 1); scene.render(state()); return {scene, renderer, manager};
}

test("production zone streaming preserves the four unit prop buffers through repeated unload and reload", () => {
  const {scene, renderer} = fixture(), nature = node => node.name.startsWith("isles-fps-nature-"), volumes = () => renderer.scene.children.filter(node => node.isInstancedMesh && !nature(node)), first = volumes();
  // A prop is drawn as composed volumes: one instanced mesh per unit shape it uses (the tent is a cone and a box).
  assert.equal(first.length, 10, "trunks, crowns, second crowns of some broadleaf trees, bushes, crates and the volumes of the four props are represented");
  const shapeCounts = new Map(first.map(mesh => [mesh.geometry, disposals(mesh.geometry)])), instanceCounts = first.map(disposals);
  const terrain = renderer.scene.children.find(node => node.name.startsWith("zone-")), terrainCount = disposals(terrain.geometry);
  const leaves = renderer.scene.children.filter(nature), leafCounts = leaves.map(disposals); assert.ok(leaves.length, "the plants of the zone are dressed from above");
  const baseline = scene.stats().resources.resources;
  for (let i = 0; i < 12; i++) { scene.render(state([], i % 2 ? 16 : 144)); assert.equal(scene.stats().zones, 1); assert.equal(scene.stats().resources.resources, baseline); }
  assert.equal(terrainCount(), 1); assert.deepEqual(instanceCounts.map(count => count()), Array(10).fill(1)); assert.ok(leafCounts.every(count => count() === 1), "the leaves go with their zone");
  // The two crown meshes share one shape, and so do the boxes of the car and of the tent: eight distinct shapes for ten instanced meshes.
  assert.deepEqual([...shapeCounts.values()].map(count => count()), Array(8).fill(0));
  assert.ok(volumes().every(mesh => shapeCounts.has(mesh.geometry)));
  scene.dispose(); scene.dispose(); assert.deepEqual([...shapeCounts.values()].map(count => count()), Array(8).fill(1));
  assert.equal(scene.stats().resources.resources, 0); assert.equal(renderer.disposals, 1);
});

test("production removal releases every fallback kind and hidden originals only once", () => {
  const {scene, renderer} = fixture(), baseline = scene.stats().resources.resources, fixed = new Set(renderer.scene.children);
  const sharedLightCounts = new Map();
  const kinds = ["npc", "animal", "vehicle", "decor", "human", "prey", "plane", "yautja", "projectile", "marker", "piece", "beacon"];
  for (const kind of kinds) {
    const actor = entity("actor", kind); scene.render(state([actor]));
    const root = renderer.scene.children.find(node => !fixed.has(node)); assert.ok(root, kind);
    const lights = root.getObjectByName("lights");
    const lightMaterials = new Set(lights ? meshes(lights).flatMap(mesh => Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : []);
    for (const material of lightMaterials) if (!sharedLightCounts.has(material)) sharedLightCounts.set(material, disposals(material));
    const counts = graphResources(root).filter(resource => !lightMaterials.has(resource)).map(disposals);
    if (kind === "yautja") scene.render(state([{...actor, cloaked: true}]));
    scene.render(state()); scene.render(state());
    assert.ok(counts.every(count => count() === 1), `${kind}: object, geometry and original material disposal`);
    assert.ok([...sharedLightCounts.values()].every(count => count() === 0), "night-light materials remain owned by the scene");
    assert.equal(root.children.length, 0); assert.equal(scene.stats().resources.resources, baseline, kind);
  }
  scene.dispose(); scene.dispose(); assert.equal(scene.stats().resources.scopes, 0);
  assert.ok([...sharedLightCounts.values()].every(count => count() === 1), "shared light materials are released exactly once at scene closure");
});

test("merged LOD rebuilds retain night shapes and pool textures until scene closure", () => {
  const nightMap = {...map, width: 256, sample(x, z) {
    if (x % 32 === 8 && z === 8) return {kind: "grass", height: 0, prop: "lamp"};
    if (x % 32 === 16 && z === 16) return {kind: "pillar", height: 40};
    if (x % 32 >= 2 && x % 32 <= 4 && z >= 2 && z <= 4) return {kind: "building", height: 12};
    return map.sample(x, z);
  }};
  const scene = createIslesSceneV1({}, nightMap, camera, {streamRadius: 3}), renderer = harness.renderers.at(-1);
  const frame = night => ({...state([], 112), night, nightFactor: night ? 1 : 0});
  scene.resize(320, 180, 1); scene.render(frame(true));
  const initial = scene.stats();
  assert.ok(initial.lodZones > 0 && initial.nightLights > 0);
  const nightMeshes = renderer.scene.children.filter(node => node.isMesh && node.material?.isMeshBasicMaterial);
  assert.ok(nightMeshes.some(node => node.material.map?.isDataTexture), "the native pool texture is present");
  const shared = new Set(nightMeshes.flatMap(mesh => [mesh.geometry, mesh.material, ...(mesh.material.map ? [mesh.material.map] : [])]));
  const sharedCounts = [...shared].map(disposals);
  const farCrown = renderer.scene.children.find(node => node.isInstancedMesh && node.geometry.type === "OctahedronGeometry" && node.material.isMeshLambertMaterial);
  assert.ok(farCrown, "distant crowns use their retained low-detail geometry");
  const farCount = disposals(farCrown.geometry);
  const oldInstances = nightMeshes.filter(mesh => mesh.isInstancedMesh).map(disposals);
  scene.render(frame(false)); assert.ok(nightMeshes.every(mesh => !mesh.visible), "day switches off the native night meshes");
  scene.setLod(false); for (let i = 0; i < 3; i++) scene.render(frame(true));
  assert.equal(scene.stats().lodZones, 0); assert.ok(scene.stats().loadedTriangles > initial.loadedTriangles);
  assert.ok(oldInstances.some(count => count() === 1), "replaced zone instances are freed");
  assert.ok(sharedCounts.every(count => count() === 0)); assert.equal(farCount(), 0);
  scene.setLod(true); for (let i = 0; i < 3; i++) scene.render(frame(true));
  assert.ok(scene.stats().lodZones > 0); assert.ok(scene.stats().nightLights > 0);
  assert.ok(sharedCounts.every(count => count() === 0)); assert.equal(farCount(), 0);
  scene.dispose(); scene.dispose();
  assert.ok(sharedCounts.every(count => count() === 1)); assert.equal(farCount(), 1);
  assert.equal(scene.stats().resources.resources, 0); assert.equal(scene.stats().resources.scopes, 0);
});

test("merged helicopter tints, kits and headlights keep private and shared ownership distinct", async () => {
  const asset = skinnedAsset("helicopter"), sharedGeometryCount = disposals(asset.geometry), sharedTextureCount = disposals(asset.texture);
  let loads = 0;
  const {scene, renderer} = fixture({models: {
    "helicoptere-militaire": {url: "same-helicopter", length: 13, tint: "#4b5933", kit: "militaire"},
    "helicoptere-argos": {url: "same-helicopter", length: 13, tint: "#384656", kit: "argos"},
  }}, async () => { loads++; return asset; });
  const army = entity("army", "vehicle", {model: "helicoptere-militaire"}), argos = entity("argos", "vehicle", {model: "helicoptere-argos"});
  const frame = actors => ({...state(actors), night: true, nightFactor: 1});
  scene.render(frame([army, argos])); await flush(); scene.render(frame([army, argos]));
  assert.equal(loads, 1); assert.equal(scene.stats().modelsReady, 2);
  const first = renderer.scene.children.find(root => root.getObjectByName("kit-militaire"));
  const second = renderer.scene.children.find(root => root.getObjectByName("kit-argos"));
  assert.ok(first && second); assert.equal(meshes(first.getObjectByName("kit-militaire")).length, 6);
  const lightMaterials = new Set([first, second].flatMap(root => meshes(root.getObjectByName("lights")).flatMap(mesh => Array.isArray(mesh.material) ? mesh.material : [mesh.material])));
  const sharedLightCounts = [...lightMaterials].map(disposals);
  for (const [root, tint] of [[first, "#4b5933"], [second, "#384656"]]) {
    assert.equal(root.getObjectByName("lights").visible, true);
    const clone = meshes(root).find(mesh => mesh.isSkinnedMesh);
    assert.notEqual(clone.material, asset.material);
    const shader = {uniforms: {}, vertexShader: "#include <project_vertex>", fragmentShader: "void main() {\n#include <map_fragment>\n#include <tonemapping_fragment>\n}"};
    clone.material.onBeforeCompile(shader, renderer);
    assert.equal(shader.uniforms.uIslesTint.value.getHexString(), new THREE.Color(tint).getHexString());
    assert.ok(shader.uniforms.uIslesVisionPalette, "tint retains the shared spectral pipeline");
    assert.match(clone.material.customProgramCacheKey(), /-tint$/);
  }
  const privateCounts = graphResources(first).filter(resource => resource !== asset.geometry && !lightMaterials.has(resource)).map(disposals);
  const survivorCounts = graphResources(second).filter(resource => resource !== asset.geometry && !lightMaterials.has(resource)).map(disposals);
  scene.render(frame([argos]));
  assert.ok(privateCounts.every(count => count() === 1), "departed model, kit and lamp geometry are released exactly once");
  assert.ok(survivorCounts.every(count => count() === 0), "another active helicopter keeps its private resources");
  assert.ok(sharedLightCounts.every(count => count() === 0)); assert.equal(sharedGeometryCount(), 0); assert.equal(sharedTextureCount(), 0);
  scene.dispose(); scene.dispose();
  assert.ok(privateCounts.every(count => count() === 1)); assert.ok(survivorCounts.every(count => count() === 1));
  assert.ok(sharedLightCounts.every(count => count() === 1)); assert.equal(sharedGeometryCount(), 1); assert.equal(sharedTextureCount(), 1);
  assert.equal(scene.stats().resources.resources, 0); assert.equal(scene.stats().resources.scopes, 0);
});

test("decor sheets are read once, take the place of the simple volumes and leave nothing behind", async t => {
  t.mock.method(globalThis, "fetch", async url => wholeGlb(url));
  const sheets = new Map(), urls = [];
  const {scene, renderer} = fixture({decor: true}, async url => {
    urls.push(url);
    const root = new THREE.Group(), material = new THREE.MeshStandardMaterial();
    for (const prop of ["car", "barrel", "tent", "rock-pile"]) for (const level of ["", "_1", "_2"]) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material); mesh.name = prop + level; root.add(mesh);
    }
    sheets.set(url, {root, counts: graphResources(root).map(disposals)}); return {scene: root, scenes: [root], animations: []};
  });
  const volumes = renderer.scene.children.filter(node => node.isInstancedMesh).length;
  for (let i = 0; i < 5; i++) await flush();
  scene.render(state());
  const props = renderer.scene.children.filter(node => node.name.startsWith("decor-"));
  assert.deepEqual(props.map(node => node.name).sort(), ["decor-barrel", "decor-car", "decor-rock-pile", "decor-tent"]);
  assert.ok(renderer.scene.children.filter(node => node.isInstancedMesh).length < volumes, "the simple volumes are gone");
  assert.equal(new Set(urls).size, urls.length, "each sheet is asked for once");
  const kept = props.map(disposals);
  scene.render(state([], 144)); scene.render(state([], 144));
  assert.ok(kept.every(count => count() === 1), "the props leave with their zone");
  assert.ok([...sheets.values()].every(({counts}) => counts.every(count => count() === 0)), "the sheets stay for the next zone");
  assert.equal(new Set(urls).size, urls.length);
  scene.dispose(); scene.dispose();
  assert.ok([...sheets.values()].every(({counts}) => counts.every(count => count() === 1)), "the sheets are freed once");
  assert.equal(scene.stats().resources.resources, 0); assert.equal(scene.stats().resources.scopes, 0);
});

test("production async model replacement releases material arrays, skeletons and mixer bindings without a stale attachment", async () => {
  const body = deferred(), run = deferred(), asset = skinnedAsset("body"), running = skinnedAsset("body"); let calls = 0;
  asset.mesh.material = [asset.material, asset.material.clone()]; running.animations[0].name = "run";
  const {scene, renderer} = fixture({models: {actor: {url: "body", runUrl: "run"}}}, url => { calls++; return url === "body" ? body.promise : run.promise; });
  const fixed = new Set(renderer.scene.children), old = entity("old", "npc", {model: "actor"});
  scene.render(state([old])); const abandoned = renderer.scene.children.find(node => !fixed.has(node)); await flush();
  scene.render(state()); scene.render(state([entity("current", "npc", {model: "actor"})]));
  body.resolve(asset); await flush(); assert.equal(scene.stats().modelsReady, 0, "run decoder is still pending"); run.resolve(running); await flush();
  assert.equal(calls, 2); assert.equal(scene.stats().modelsReady, 1); assert.equal(abandoned.children.length, 0);
  const current = renderer.scene.children.find(node => !fixed.has(node)), clone = meshes(current).find(mesh => mesh.isSkinnedMesh);
  assert.ok(clone); assert.notEqual(clone.skeleton, asset.mesh.skeleton); assert.ok(Array.isArray(clone.material));
  assert.ok(clone.material.every((material, index) => material !== asset.mesh.material[index]));
  const mixer = harness.mixers.at(-1); assert.equal(mixer.stats.actions.inUse, 2); assert.ok(mixer.stats.bindings.inUse > 0);
  clone.skeleton.computeBoneTexture(); const boneCount = disposals(clone.skeleton.boneTexture), materialCounts = clone.material.map(disposals), sharedGeometryCount = disposals(asset.geometry), textureCount = disposals(asset.texture);
  scene.render(state()); assert.deepEqual(materialCounts.map(count => count()), [1, 1]); assert.equal(boneCount(), 1); assert.equal(sharedGeometryCount(), 0); assert.equal(textureCount(), 0);
  assert.equal(mixer.stats.actions.inUse, 0); assert.equal(mixer.stats.actions.total, 0); assert.equal(mixer.stats.bindings.inUse, 0); assert.equal(mixer.stats.bindings.total, 0);
  scene.dispose(); assert.equal(sharedGeometryCount(), 1); assert.equal(textureCount(), 1); assert.equal(scene.stats().resources.resources, 0);
});

test("production scene disposal closes shadow targets once, leaves shared downloads running, and rejects late decodes", async () => {
  const body = deferred(), run = deferred(), asset = skinnedAsset("body"), running = skinnedAsset("run");
  const {scene, renderer, manager} = fixture({models: {actor: {url: "body", runUrl: "run"}}}, url => url === "body" ? body.promise : run.promise);
  scene.render(state([entity("npc", "npc", {model: "actor"})])); await flush();
  const sun = renderer.scene.children.find(node => node.isDirectionalLight), shadowMap = new THREE.WebGLRenderTarget(4, 4), shadowPass = new THREE.WebGLRenderTarget(4, 4);
  sun.shadow.map = shadowMap; sun.shadow.mapPass = shadowPass;
  const shadowCount = disposals(shadowMap), passCount = disposals(shadowPass), geometryCount = disposals(asset.geometry), textureCount = disposals(asset.texture), boneCount = disposals(running.mesh.skeleton.boneTexture);
  const privateSignal = manager.abortController.signal, globalSignal = THREE.DefaultLoadingManager.abortController.signal, renderCalls = renderer.info.render.calls;
  scene.dispose(); scene.dispose(); assert.equal(privateSignal.aborted, false); assert.equal(globalSignal.aborted, false);
  assert.equal(shadowCount(), 1); assert.equal(passCount(), 1); assert.equal(renderer.disposals, 1); assert.equal(scene.stats().resources.closed, true); assert.equal(scene.stats().resources.resources, 0);
  body.resolve(asset); run.resolve(running); await flush();
  assert.equal(geometryCount(), 1); assert.equal(textureCount(), 1); assert.equal(boneCount(), 1); assert.equal(scene.stats().modelsReady, 0); assert.equal(scene.stats().resources.resources, 0);
  scene.render(state([entity("late", "human")])); scene.resize(500, 300, 2); scene.dispose();
  assert.equal(renderer.info.render.calls, renderCalls); assert.equal(renderer.width, 320); assert.equal(renderer.disposals, 1);
});

test("production native attachments release remote canvases while retaining the reusable local hunter texture", async () => {
  const painters = [], painter = () => { const p = {canvas: {width: 384, height: 512}, footAnchor: {x: 0.5, y: 0.94}, missingAssets: [], disposed: 0, render() {}, dispose() { this.disposed++; }}; painters.push(p); return p; };
  const {scene, renderer} = fixture({loadHunterRenderer: async () => painter()});
  const me = entity("me", "yautja"), peer = entity("remote:p1", "yautja", {hunterKit: {}, hunterKitKey: "one"});
  scene.render(state([me, peer])); await flush(); scene.render(state([me, peer]));
  const nativePlanes = []; renderer.scene.traverse(node => { if (node.name === "native-modular-hunter") nativePlanes.push(node); });
  assert.equal(nativePlanes.length, 2); const localTexture = nativePlanes[0].material.map, remoteTexture = nativePlanes[1].material.map;
  const localCount = disposals(localTexture), remoteCount = disposals(remoteTexture), planeCounts = nativePlanes.flatMap(plane => [disposals(plane.geometry), disposals(plane.material)]);
  scene.render(state()); assert.equal(localCount(), 0); assert.equal(remoteCount(), 1); assert.ok(planeCounts.every(count => count() === 1));
  assert.equal(painters[0].disposed, 0); assert.equal(painters[1].disposed, 1);
  scene.render(state([me])); const newPlane = renderer.scene.children.flatMap(root => meshes(root)).find(mesh => mesh.name === "native-modular-hunter");
  assert.equal(newPlane.material.map, localTexture); scene.dispose(); scene.dispose();
  assert.equal(localCount(), 1); assert.equal(remoteCount(), 1); assert.ok(painters.every(p => p.disposed === 1)); assert.equal(scene.stats().resources.resources, 0);
});

test("production native painter completing after scene closure is disposed without attaching", async () => {
  const late = deferred(); let releases = 0;
  const {scene} = fixture({loadHunterRenderer: () => late.promise}); scene.dispose();
  late.resolve({dispose() { releases++; }, canvas: {}, missingAssets: []}); await flush();
  assert.equal(releases, 1); assert.equal(scene.stats().hunterReady, false); assert.equal(scene.stats().resources.resources, 0);
});

test("native optical emission owns separate actor textures and releases them across detach, reattach and exit", async () => {
  const painters=[];
  const painter=()=>{const p={canvas:{width:384,height:512},maskOpticsCanvas:{width:384,height:512},maskOpticsIntensity:.4,
    footAnchor:{x:.5,y:.94},missingAssets:[],disposed:0,render(){},dispose(){this.disposed++;}};painters.push(p);return p;};
  const {scene,renderer}=fixture({loadHunterRenderer:async()=>painter()});
  const frame={seconds:1,pose:'idle'},me=entity('me','yautja',{hunterFrame:frame,cloaked:true}),peer=entity('remote:optical','yautja',{hunterKit:{},hunterKitKey:'one',hunterFrame:frame,cloaked:true});
  scene.render(state([me,peer]));await flush();scene.render(state([me,peer]));
  const planes=[];renderer.scene.traverse(node=>{if(node.name==='native-modular-hunter')planes.push(node);});assert.equal(planes.length,2);
  const shaders=planes.map(plane=>{const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'void main() {\n#include <tonemapping_fragment>\n}'};plane.material.onBeforeCompile(shader,renderer);return shader;});
  const local=shaders[0].uniforms.uIslesOptics.value,remote=shaders[1].uniforms.uIslesOptics.value;
  assert.ok(local.isTexture&&remote.isTexture);assert.notEqual(local,remote);assert.notEqual(local,planes[0].material.map);
  assert.equal(local.image,painters[0].maskOpticsCanvas);assert.equal(remote.image,painters[1].maskOpticsCanvas);
  assert.ok(shaders.every(shader=>shader.uniforms.uIslesOpticsEnabled.value===1));
  const localCount=disposals(local),remoteCount=disposals(remote);
  scene.render(state());assert.equal(localCount(),0);assert.equal(remoteCount(),1);
  scene.render(state([me]));const replacement=renderer.scene.children.flatMap(root=>meshes(root)).find(mesh=>mesh.name==='native-modular-hunter');
  const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <tonemapping_fragment>'};replacement.material.onBeforeCompile(shader,renderer);
  assert.equal(shader.uniforms.uIslesOptics.value,local);
  scene.dispose();scene.dispose();assert.equal(localCount(),1);assert.equal(remoteCount(),1);assert.equal(scene.stats().resources.resources,0);
  assert.ok(painters.every(p=>p.disposed===1));
});

test("native optics upload only when sampled and refresh on every return to refraction", async () => {
  const painters=[];
  const painter=()=>{const p={canvas:{width:384,height:512},maskOpticsCanvas:{width:384,height:512},maskOpticsIntensity:.4,
    footAnchor:{x:.5,y:.94},missingAssets:[],renders:0,render(){this.renders++;},dispose(){}};painters.push(p);return p;};
  const {scene,renderer}=fixture({loadHunterRenderer:async()=>painter()});
  const actors=(cloaked,seconds=1)=>[entity('me','yautja',{cloaked,hunterFrame:{seconds,pose:'idle'}}),
    entity('remote:optical','yautja',{cloaked,hunterKit:{},hunterKitKey:'one',hunterFrame:{seconds,pose:'idle'}})];
  scene.render(state(actors(true)));await flush();scene.render(state(actors(true)));
  const planes=[];renderer.scene.traverse(node=>{if(node.name==='native-modular-hunter')planes.push(node);});
  assert.equal(planes.length,2);
  const shaders=planes.map(plane=>{const shader={uniforms:{},vertexShader:'#include <project_vertex>',fragmentShader:'#include <tonemapping_fragment>'};plane.material.onBeforeCompile(shader,renderer);return shader;});
  const optical=shaders.map(shader=>shader.uniforms.uIslesOptics.value),bodies=planes.map(plane=>plane.material.map);
  const initialOptical=optical.map(texture=>texture.version),initialBodies=bodies.map(texture=>texture.version);
  for(const [seconds,vision,cloaked] of [[2,'normal',false],[3,'thermal',true],[4,'predtech',true],[5,'electro',true]]) {
    scene.render({...state(actors(cloaked,seconds)),seconds,vision});
    assert.ok(shaders.every(shader=>shader.uniforms.uIslesOptics.value===null&&shader.uniforms.uIslesOpticsEnabled.value===0));
    assert.deepEqual(optical.map(texture=>texture.version),initialOptical,'unread optical canvases are not dirtied');
  }
  assert.deepEqual(bodies.map(texture=>texture.version),initialBodies.map(value=>value+4),'body animation still uploads on every frame');
  scene.render({...state(actors(true,6)),seconds:6,vision:'normal'});
  assert.deepEqual(shaders.map(shader=>shader.uniforms.uIslesOptics.value),optical);
  assert.deepEqual(optical.map(texture=>texture.version),initialOptical.map(value=>value+1),'first sampled frame refreshes both actors');
  scene.render({...state(actors(true,7)),seconds:7,vision:'normal'});
  assert.deepEqual(optical.map(texture=>texture.version),initialOptical.map(value=>value+2),'moving lenses remain live every sampled frame');
  painters.forEach(p=>p.maskOpticsIntensity=0);
  scene.render({...state(actors(true,8)),seconds:8,vision:'normal'});
  assert.ok(shaders.every(shader=>shader.uniforms.uIslesOptics.value===null&&shader.uniforms.uIslesOpticsEnabled.value===0));
  assert.deepEqual(optical.map(texture=>texture.version),initialOptical.map(value=>value+2));
  painters.forEach(p=>p.maskOpticsIntensity=.7);
  scene.render({...state(actors(true,9)),seconds:9,vision:'normal'});
  assert.deepEqual(optical.map(texture=>texture.version),initialOptical.map(value=>value+3));
  scene.dispose();assert.equal(scene.stats().resources.resources,0);
});

test("Isles wildlife consumes the complete binary body and rejects broken local models before parsing", async () => {
  const path = "/game/isles/models/cerf.glb";
  const bytes = new Uint8Array([0x67,0x6c,0x54,0x46, 2,0,0,0, 24,0,0,0, 4,0,0,0, 0x4a,0x53,0x4f,0x4e, 123,125,32,32]);
  let parses = 0;
  const loader = {
    async parseAsync(buffer, directory) {
      parses++;
      assert.equal(directory, "/game/isles/models/");
      assert.deepEqual(new Uint8Array(buffer), bytes);
      return "parsed";
    },
    async loadAsync(url) { assert.equal(url,"alternate"); return "alternate"; },
  };
  assert.equal(await loadIslesModelV270("alternate",loader,assert.fail),"alternate");
  assert.equal(await loadIslesModelV270(path,loader,async url => {
    assert.equal(url,path);
    return new Response(bytes);
  }), "parsed");
  for (const data of [bytes.slice(0,8), bytes.slice(0,22), new Uint8Array(bytes.length)]) {
    await assert.rejects(loadIslesModelV270(path, loader, async () => new Response(data)), /Invalid GLB/);
  }
  await assert.rejects(loadIslesModelV270(path, loader, async () => new Response(null,{status:404})), /404/);
  assert.equal(parses,1);
  // Every bundled folder: a sheet read as a stream is cut by some browsers.
  for (const url of ["/game/models/decor/rue.glb", "/game/models/humains/homme-veste.glb"]) {
    assert.equal(await loadIslesModelV270(url, {parseAsync: async (_, directory) => directory, loadAsync: assert.fail}, async () => new Response(bytes)), url.slice(0, url.lastIndexOf("/") + 1));
  }
});
