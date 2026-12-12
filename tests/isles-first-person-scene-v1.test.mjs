import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
import * as THREE from "three";
import {islesFirstPersonAimV1} from "../app/game/isles/islesFirstPersonV1.ts";
const near = (a, b, message = "same coordinate") => assert.ok(Math.abs(a - b) < 1e-10, `${message}: ${a} / ${b}`);

// Production traversal and Three cameras/materials. Only GPU execution and model-network I/O are substituted.
const harnessKey = "isles-first-person-scene-v1", renderers = [];
class RendererStub {
  shadowMap = {}; info = {render: {calls: 0}}; width = 1; height = 1; ratio = 1;
  calls = []; context = {isContextLost: () => false};
  constructor() { renderers.push(this); }
  setClearColor() {}
  setPixelRatio(value) { this.ratio = value; }
  setSize(width, height) { this.width = width; this.height = height; }
  getDrawingBufferSize(value) { return value.set(this.width * this.ratio, this.height * this.ratio); }
  getContext() { return this.context; }
  initTexture(texture) { this.calls.push({kind: "upload", texture}); }
  setRenderTarget() {}
  render(scene, camera) {
    this.calls.push({kind: "render", camera, groups: scene.children.filter(n => n.isGroup).map(n => ({x: n.position.x, z: n.position.z, visible: n.visible}))});
    this.scene = scene; this.camera = camera; this.info.render.calls++;
  }
  dispose() {}
}
class LoaderStub { async loadAsync() { throw Error("No network model belongs to this fixture"); } }
globalThis[Symbol.for(harnessKey)] = {...THREE, WebGLRenderer: RendererStub, GLTFLoader: LoaderStub};
const bundled = await build({stdin: {contents: 'export {createIslesSceneV1} from "./app/game/isles/islesSceneV1";', resolveDir: process.cwd(), loader: "ts"},
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", plugins: [{name: "observed-fps-scene", setup(builder) {
    builder.onResolve({filter: /^three$/}, () => ({path: "three", namespace: "observed-three"}));
    builder.onResolve({filter: /^three\/examples\/jsm\/loaders\/GLTFLoader\.js$/}, () => ({path: "loader", namespace: "observed-three"}));
    builder.onLoad({filter: /.*/, namespace: "observed-three"}, ({path}) => ({contents:
      `const runtime=globalThis[Symbol.for(${JSON.stringify(harnessKey)})];` + (path === "loader" ? "export const GLTFLoader=runtime.GLTFLoader;"
        : Object.keys(THREE).map(name => `export const ${name}=runtime.${name};`).join("\n")), loader: "js"}));
  }}]});
const {createIslesSceneV1} = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
delete globalThis[Symbol.for(harnessKey)];
const tuning = {pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1};
const map = {id: "fps-camera-v1", name: "fps-camera-v1", width: 16, depth: 16, tileMeters: 1, kinds: [], heights: new Float32Array(), markers: {},
  sample() { return {kind: "grass", height: 0}; }};
const actor = (id, x, z, extra = {}) => ({id, kind: "yautja", x, y: 0, z, facing: 0, ...extra});
const state = (entities, extra = {}) => ({target: {x: 8, y: 0, z: 8}, feet: {x: 8, y: 0, z: 8}, yaw: .3, zoomHalfHeight: 12,
  entities, thermal: false, seconds: 1, ...extra});
const objectAt = (renderer, x, z) => renderer.scene.children.find(node => node.isGroup && node.position.x === x && node.position.z === z);
function fixture(options = {}) {
  const scene = createIslesSceneV1({}, map, tuning, {streamRadius: 0, ...options}), renderer = renderers.at(-1);
  scene.resize(960, 640, 1); return {scene, renderer};
}
function shaderFor(renderer) {
  const terrain = renderer.scene.children.find(node => node.name.startsWith("zone-")); assert.ok(terrain);
  const shader = {uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader};
  terrain.material.onBeforeCompile(shader, renderer); return shader;
}

test("production scene switches to eye-level perspective and back while hiding only the local avatar", () => {
  const {scene, renderer} = fixture(), me = actor("me", 8, 8), other = actor("other", 8, 12);
  try {
    scene.render(state([me, other])); assert.ok(renderer.camera.isOrthographicCamera);
    const originalCamera = renderer.camera, originalPosition = renderer.camera.position.clone(), originalProjection = renderer.camera.projectionMatrix.clone();
    scene.render(state([me, other], {firstPerson: {yaw: 0, pitch: .2, fovDegrees: 80}}));
    assert.ok(renderer.camera.isPerspectiveCamera); assert.equal(renderer.camera.near, .06); assert.equal(renderer.camera.fov, 80);
    near(renderer.camera.position.x, 8); near(renderer.camera.position.y, 1.9); near(renderer.camera.position.z, 8);
    assert.equal(objectAt(renderer, 8, 8).visible, false); assert.equal(objectAt(renderer, 8, 12).visible, true);
    const point = islesFirstPersonAimV1({x: 8, y: 0, z: 8}, {yaw: 0, pitch: .2, fovDegrees: 80}, 10), at = scene.project(point.x, point.y, point.z);
    near(at.x, 480); near(at.y, 320); assert.equal(at.visible, true); assert.equal(scene.project(8, 1.9, 7).visible, false);
    scene.render(state([me, other])); assert.equal(renderer.camera, originalCamera); assert.equal(objectAt(renderer, 8, 8).visible, true);
    assert.deepEqual(renderer.camera.position, originalPosition); assert.deepEqual(renderer.camera.projectionMatrix, originalProjection);
  } finally { scene.dispose(); }
});

test("FPS keeps native canopy and underground geometry uncut while preserving underground lighting and material effects", () => {
  const {scene, renderer} = fixture(), under = {kind: "cave", floor: -10};
  try {
    scene.render(state([], {underground: under})); let shader = shaderFor(renderer);
    assert.equal(shader.uniforms.uIslesCut.value[3], 1); assert.equal(shader.uniforms.uIslesUnderCut.value, 1);
    assert.equal(shader.uniforms.uIslesUnder.value[0], 1); const isoFogNear = renderer.scene.fog.near;
    scene.render(state([], {underground: under, firstPerson: {yaw: 0, pitch: 0, fovDegrees: 75}})); shader = shaderFor(renderer);
    assert.equal(shader.uniforms.uIslesCut.value[3], 0); assert.deepEqual(shader.uniforms.uIslesCanopy.value, [0, 0]);
    assert.equal(shader.uniforms.uIslesUnderCut.value, 0); assert.equal(shader.uniforms.uIslesUnder.value[0], 1, "underground lighting/material identity is retained");
    assert.ok(renderer.scene.fog.near < isoFogNear - 90, "the former camera distance cannot delay eye-level fog");
    assert.match(shader.vertexShader, /uIslesUnderCut > 0\.5 && vIslesWorld\.y/);
    assert.match(shader.fragmentShader, /uIslesUnderCut > 0\.5 && vIslesWorld\.z/);
    scene.render(state([], {underground: under})); shader = shaderFor(renderer); assert.equal(shader.uniforms.uIslesUnderCut.value, 1);
    assert.equal(shader.uniforms.uIslesCut.value[3], 1); near(renderer.scene.fog.near, isoFogNear);
  } finally { scene.dispose(); }
});

test("refraction and texture admission use the active FPS camera without restoring its hidden self avatar", async () => {
  const makePainter = () => ({canvas: {width: 384, height: 512}, footAnchor: {x: .5, y: .94}, missingAssets: [], render() {}, dispose() {}});
  const {scene, renderer} = fixture({loadHunterRenderer: async () => makePainter()});
  const me = actor("me", 8, 8, {cloaked: true, hunterFrame: {seconds: 1, pose: "idle"}});
  const partner = actor("support:test", 8, 12, {cloaked: true, hunterKit: {appearance: {}, loadout: {}}, hunterFrame: {seconds: 1, pose: "idle"}});
  const behind = actor("support:behind", 8, 4, {cloaked: true, hunterKit: {appearance: {}, loadout: {}}, hunterFrame: {seconds: 1, pose: "idle"}});
  try {
    scene.render(state([me, partner, behind])); await new Promise(resolve => setImmediate(resolve));
    scene.render(state([me, partner, behind])); await new Promise(resolve => setImmediate(resolve));
    renderer.calls.length = 0;
    scene.render(state([me, partner, behind], {firstPerson: {yaw: 0, pitch: 0, fovDegrees: 75}}));
    const local = objectAt(renderer, 8, 8), remote = objectAt(renderer, 8, 12), draws = renderer.calls.filter(c => c.kind === "render");
    assert.equal(draws.length, 2, "the real remote-cloak background and final passes are exercised");
    for (const draw of draws) {
      assert.ok(draw.camera.isPerspectiveCamera);
      assert.equal(draw.groups.find(g => g.x === 8 && g.z === 8).visible, false);
    }
    assert.equal(local.visible, false); assert.equal(remote.visible, true);
    const localPlane = local.getObjectByName("native-modular-hunter"), remotePlane = remote.getObjectByName("native-modular-hunter");
    const behindPlane = objectAt(renderer, 8, 4).getObjectByName("native-modular-hunter");
    assert.ok(localPlane && remotePlane && behindPlane);
    const uploaded = renderer.calls.filter(c => c.kind === "upload").map(c => c.texture);
    assert.ok(!uploaded.includes(localPlane.material.map), "hidden self body texture is not needlessly uploaded");
    assert.ok(uploaded.includes(remotePlane.material.map), "the visible forward remote is admitted by the actual FPS frustum");
    assert.ok(!uploaded.includes(behindPlane.material.map), "the remote behind the eye is not admitted by the old isometric frustum");
    near(remote.rotation.y, Math.PI, "native billboard faces the eye camera");
    renderer.calls.length = 0;
    scene.render(state([me, partner, behind], {firstPerson: {yaw: Math.PI, pitch: 0, fovDegrees: 75}}));
    const turnedUploads = renderer.calls.filter(c => c.kind === "upload").map(c => c.texture);
    assert.ok(turnedUploads.includes(behindPlane.material.map)); assert.ok(!turnedUploads.includes(remotePlane.material.map));
    assert.equal(local.visible, false);
  } finally { scene.dispose(); }
});

test("eye-level surfaces preserve colliders, shadows, thermal bands and the overhead/underground scene", () => {
  const tiles = {...map, tileMeters: 2, sample(x, z) {
    if (x === 3 && z === 4) return {kind: "wall", height: 5};
    if (x === 10 && z === 10) return {kind: "building", height: 40};
    if (x === 5 && z === 4) return {kind: "road", height: 0};
    if (x === 4 && z === 5) return {kind: "tree", height: 6, ground: "grass", base: 0};
    if (x === 4 && z === 6) return {kind: "crate", height: 1, ground: "grass", base: 0};
    if (x === 4 && z === 7) return {kind: "bush", height: .75, ground: "grass", base: 0};
    return {kind: "grass", height: 0, prop: x === 4 && z === 8 ? "barrel" : undefined};
  }};
  const scene = createIslesSceneV1({}, tiles, tuning, {streamRadius: 0}), renderer = renderers.at(-1);
  const firstPerson = {yaw: .1, pitch: 0, fovDegrees: 75};
  const dispose = [];
  try {
    scene.render(state([]));
    const {uniforms, fragmentShader} = shaderFor(renderer);
    const zone = renderer.scene.getObjectByName("zone-0-0");
    const sky = () => renderer.scene.getObjectByName("isles-fps-sky");
    assert.equal(sky(), undefined); assert.equal(uniforms.uIslesNoise.value, null);
    assert.equal(uniforms.uIslesSurface.value, 0);
    const faces = zone.geometry.getAttribute("position"), normals = zone.geometry.getAttribute("normal");
    const oldFaces = faces.array.slice(), tags = zone.geometry.getAttribute("islesFinish");
    assert.equal(tags.itemSize, 4); assert.equal(tags.count, faces.count);
    assert.ok(tags.array instanceof Uint8Array);
    const top = (x, z) => {
      for (let i = 0; i < tags.count; i += 6) {
        if (normals.getY(i) && faces.getX(i) === x * 2 && faces.getZ(i) === z * 2) {
          return [...tags.array.slice(4 * i, 4 * i + 4)];
        }
      }
      assert.fail("tile missing");
    };
    assert.deepEqual(top(4, 4), [1, 2 | 16, 0, 0], "wall to the west and grass verge to the east");
    assert.deepEqual(top(5, 4), [2, 240, 0, 0], "road with grass on all sides");
    assert.deepEqual(top(4, 5), [1, 0, 1, 0], "contact below the tree");
    assert.ok(tags.array.some((value, i) => i % 4 === 3 && value === 50), "five-metre wall");
    assert.ok(tags.array.some((value, i) => i % 4 === 3 && value === 200 && tags.array[i - 2] === 2), "forty-metre facade");
    assert.match(fragmentShader, /if \(uIslesSurface > 0.5\) diffuseColor.rgb = islesTerrainFinish/);
    const instances = renderer.scene.children.filter(node => node.isInstancedMesh);
    const cacheKeys = instances.map(node => node.material.customProgramCacheKey());
    for (const style of ["bark", "foliage", "crate", "metal"]) assert.ok(cacheKeys.some(key => key.endsWith("-surface-" + style)));
    const matrix = instances.map(node => node.instanceMatrix.array.slice());
    const initial = scene.stats();
    scene.render(state([], {firstPerson}));
    assert.equal(uniforms.uIslesSurface.value, 1); assert.ok(uniforms.uIslesNoise.value.isDataTexture);
    assert.ok(sky().visible); assert.equal(sky().material.depthWrite, false); assert.equal(sky().castShadow, false);
    assert.deepEqual(sky().material.uniforms.mist.value, renderer.scene.fog.color);
    for (const obj of [sky().geometry, sky().material, uniforms.uIslesNoise.value]) {
      obj.addEventListener("dispose", () => dispose.push(obj));
    }
    const originalSky = sky(), noon = renderer.scene.fog.color.clone();
    scene.render(state([], {firstPerson, nightFactor: 1}));
    assert.equal(sky(), originalSky); assert.notDeepEqual(renderer.scene.fog.color, noon);
    assert.equal(sky().material.uniforms.night.value, 1);
    for (const extra of [{firstPerson, vision: "thermal"}, {firstPerson, vision: "electro"}, {firstPerson, vision: "predtech"},
      {firstPerson, underground: {kind: "cave", floor: -10}}, {}]) {
      scene.render(state([], extra));
      assert.equal(uniforms.uIslesSurface.value, 0); assert.equal(sky().visible, false);
    }
    assert.equal(scene.stats().loadedTriangles, initial.loadedTriangles);
    assert.deepEqual(zone.geometry.getAttribute("position").array, oldFaces);
    assert.deepEqual(instances.map(node => node.instanceMatrix.array), matrix);
    assert.equal(zone.castShadow, true); assert.equal(zone.receiveShadow, true);
    assert.equal(dispose.length, 0);
  } finally { scene.dispose(); }
  assert.equal(new Set(dispose).size, 3); assert.equal(dispose.length, 3);
});
