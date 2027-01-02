import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
import * as THREE from "three";
import pivots from "../app/game/data/fpsEnemyPivotsV1.json" with {type: "json"};
import bosses from "../app/game/data/islesBossesV1.json" with {type: "json"};
import {islesFirstPersonAimV1} from "../app/game/isles/islesFirstPersonV1.ts";
const near = (a, b, message = "same coordinate") => assert.ok(Math.abs(a - b) < 1e-10, `${message}: ${a} / ${b}`);

// Production traversal and Three cameras/materials. Only GPU execution and model-network I/O are substituted.
const harnessKey = "isles-first-person-scene-v1", renderers = [];
class RendererStub {
  shadowMap = {}; info = {render: {calls: 0}}; width = 1; height = 1; ratio = 1;
  calls = []; context = {isContextLost: () => false};
  constructor() { renderers.push(this); }
  setClearColor() {}
  resetState() {}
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
const bundled = await build({stdin: {contents: 'export {createIslesSceneV1} from "./app/game/isles/islesSceneV1"; export {fpsEnemySheetV1, fpsEnemyCellV1} from "./app/game/fps/fpsEnemyFacingV1"; export {createIslesBossV1} from "./app/game/isles/islesBossV1"; export {createIslesBossObserverV1} from "./app/game/isles/islesBossAppearanceV1"; export {islesBossFightPoseV1} from "./app/game/isles/islesBossTacticsV1";', resolveDir: process.cwd(), loader: "ts"},
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", plugins: [{name: "observed-fps-scene", setup(builder) {
    builder.onResolve({filter: /^three$/}, () => ({path: "three", namespace: "observed-three"}));
    builder.onResolve({filter: /^three\/examples\/jsm\/loaders\/GLTFLoader\.js$/}, () => ({path: "loader", namespace: "observed-three"}));
    builder.onLoad({filter: /.*/, namespace: "observed-three"}, ({path}) => ({contents:
      `const runtime=globalThis[Symbol.for(${JSON.stringify(harnessKey)})];` + (path === "loader" ? "export const GLTFLoader=runtime.GLTFLoader;"
        : Object.keys(THREE).map(name => `export const ${name}=runtime.${name};`).join("\n")), loader: "js"}));
  }}]});
const {createIslesSceneV1, fpsEnemySheetV1, fpsEnemyCellV1, createIslesBossV1, createIslesBossObserverV1, islesBossFightPoseV1} = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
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
    // The terrain pass now adjusts repeated textures after applying the local finish.
    assert.ok(fragmentShader.includes("islesATPrepare(vIslesSurfaceUV);"));
    assert.ok(fragmentShader.includes(
      "if (uIslesSurface > 0.5) diffuseColor.rgb = islesAntiTiling(islesTerrainFinish(diffuseColor.rgb, vIslesSurfaceUV), " +
      "vIslesSurfaceUV, floor(vIslesFinish.x + 0.5), vIslesUpright);"
    ));
    assert.ok(fragmentShader.includes(
      "else if (uIslesOverview > 0.5) { if (uIslesOverview > 1.5 || floor(vIslesFinish.x + 0.5) == 4. && (vIslesUpright < 0.5 || vIslesFabric < 0.5)) diffuseColor.rgb = islesTerrainOverview(diffuseColor.rgb, vIslesSurfaceUV)"
    ), "from above, roofs keep their own drawing and the rest wears the eye-level materials");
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
    // Story ISLES-RENDU-A: the hour turns the sun, the weather closes the air, and a biomask vision keeps its own light.
    const sunLight = renderer.scene.children.find(node => node.isDirectionalLight), air = sky().material.uniforms;
    const usualFar = renderer.scene.fog.far, daylight = (hour, weather, flash = 0) => ({hour, weather, flash});
    scene.render(state([], {firstPerson, seconds: 2, daylight: daylight(8, "clair")})); const east = sunLight.position.x, bright = sunLight.intensity;
    assert.ok(east > 8); assert.equal(renderer.scene.fog.far, usualFar); assert.equal(uniforms.uIslesWet.value, 0);
    scene.render(state([], {firstPerson, seconds: 60, daylight: daylight(17, "orage", 1)}));
    assert.ok(sunLight.position.x < 8); assert.ok(sunLight.intensity < bright * .6); assert.ok(renderer.scene.fog.far < usualFar);
    assert.equal(uniforms.uIslesWet.value, 1); assert.equal(air.uIslesFlash.value, 1); assert.deepEqual(air.mist.value, renderer.scene.fog.color);
    scene.render(state([], {firstPerson, seconds: 61, daylight: daylight(17, "clair")}));
    assert.ok(air.uIslesCover.value > .3 && air.uIslesCover.value < .95, "the weather turns, it does not jump");
    assert.ok(air.uIslesDrift.value.x > 0);
    scene.render(state([], {firstPerson, seconds: 62, vision: "thermal", daylight: daylight(17, "orage")}));
    assert.equal(sunLight.position.x, 8 - 30); assert.equal(uniforms.uIslesWet.value, 0);
    // Story ISLES-RENDU-B: at eye level the plants near the hunter take leaves; from above the whole screen is dressed; below ground the simple volumes come back untouched.
    const dressed = () => renderer.scene.children.filter(node => node.name.startsWith("isles-fps-nature-")), plain = instances.filter(node => node.userData.islesNature);
    scene.render(state([], {firstPerson, seconds: 63, quality: "high"}));
    assert.ok(plain.length && plain.every(node => !node.visible)); assert.ok(dressed().some(node => node.name.endsWith("-tree") && node.visible));
    const count = dressed().length; scene.render(state([], {firstPerson, seconds: 64, quality: "high"})); assert.equal(dressed().length, count, "built once");
    scene.render(state([], {firstPerson, seconds: 65, quality: "low"})); assert.ok(dressed().every(node => !node.name.endsWith("-blades") || !node.visible));
    scene.render(state([], {seconds: 66})); assert.ok(plain.every(node => !node.visible)); assert.ok(dressed().some(node => node.name.endsWith("-tree") && node.visible));
    scene.render(state([], {seconds: 66, quality: "low"})); assert.ok(dressed().every(node => !node.name.endsWith("-blades") || !node.visible), "no grass on a low setting");
    scene.render(state([], {seconds: 67, underground: {kind: "cave", floor: -10}})); assert.ok(plain.every(node => node.visible)); assert.ok(dressed().every(node => !node.visible));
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

// Replace image I/O only. The real sheet metadata, angle selection, material,
// actor pool, UVs and ownership use the same path as the two FPS cameras.
function observePatrolSheet(run) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "document"), load = THREE.TextureLoader.prototype.load;
  const requests = [], sheet = fpsEnemySheetV1("common--colonial-patrol");
  assert.ok(sheet); assert.equal(sheet.frames.length, 9);
  Object.defineProperty(globalThis, "document", {value: {}, configurable: true});
  THREE.TextureLoader.prototype.load = function(url, ready, _, fail) {
    const map = new THREE.Texture({width: sheet.width, height: sheet.height});
    requests.push({url, map, ready: () => ready(map), fail});
    return map;
  };
  try { run(sheet, requests); } finally {
    THREE.TextureLoader.prototype.load = load;
    if (original) Object.defineProperty(globalThis, "document", original); else delete globalThis.document;
  }
}
const guard = (id, x, model, extra = {}) => ({id, x, y: 0, z: 12, kind: model ? "npc" : "human", model,
  facing: Math.PI, color: "#a8742f", surrendered: false, ...extra});
const patrolView = {firstPerson: {yaw: 0, pitch: 0, fovDegrees: 75}};
const patrolAt = (renderer, x) => objectAt(renderer, x, 12)?.getObjectByName("isles-fps-patrol");

test("Isles FPS turns each patrol toward the eye using its actual facing, with one shared atlas and independent cutouts", () => {
  observePatrolSheet((sheet, requests) => {
    const {scene, renderer} = fixture(), human = guard("h0", 8), npc = guard("city:14", 11, "militaire");
    const actors = [human, npc];
    let releases = 0, retired = 0;
    try {
      scene.render(state(actors)); assert.equal(requests.length, 0);
      scene.render(state(actors, patrolView)); assert.equal(requests.length, 1);
      const request = requests[0];
      assert.equal(request.url, sheet.src); assert.equal(request.map.colorSpace, THREE.SRGBColorSpace);
      request.map.addEventListener("dispose", () => releases++);
      assert.equal(patrolAt(renderer, 8), undefined, "native body remains until the image is ready");
      request.ready();
      scene.render(state(actors, patrolView));
      const root = objectAt(renderer, 8, 12), sprite = patrolAt(renderer, 8), soldier = patrolAt(renderer, 11);
      assert.ok(sprite.visible && soldier.visible);
      const body = root.children.find(child => child !== sprite);
      assert.equal(body.visible, false); assert.equal(root.rotation.y, human.facing);
      near(sprite.position.y - sprite.scale.y / 2, 0); near(sprite.scale.y, 1.71);
      assert.equal(sprite.material.map, request.map); assert.equal(soldier.material.map, request.map);
      assert.notEqual(sprite.geometry, soldier.geometry); assert.notEqual(sprite.material, soldier.material);
      assert.ok(sprite.material.depthTest && sprite.material.depthWrite && sprite.material.alphaTest > 0);
      assert.ok(sprite.castShadow && sprite.receiveShadow); assert.ok(sprite.material.vertexColors);
      for (const owner of [sprite.geometry, sprite.material]) owner.addEventListener("dispose", () => retired++);
      const normal = soldier.getWorldDirection(new THREE.Vector3());
      near(normal.x, 0); near(normal.z, -1);
      const oblique = fpsEnemyCellV1(4 / 5, 0, true);
      assert.equal(soldier.userData.frame, oblique.index); assert.equal(soldier.userData.mirror, oblique.mirror);
      const verify = (toward, step, left) => {
        const {index, mirror} = fpsEnemyCellV1(toward, step, left);
        assert.equal(sprite.userData.frame, index); assert.equal(sprite.userData.mirror, mirror);
        const box = sheet.frames[index], uv = sprite.geometry.getAttribute("uv");
        assert.ok(Math.abs(uv.getY(0) - (1 - (box.y + 0.5) / sheet.height)) < 1e-6);
        assert.equal(uv.getX(0) > uv.getX(1), mirror);
        near(sprite.scale.x / sprite.scale.y, box.width / box.height);
        const [chest,ground] = pivots["common--colonial-patrol"][index];
        assert.ok(Math.abs(uv.getY(uv.count - 1) - (1 - (box.y + ground - .5) / sheet.height)) < 1e-6);
        const offset = (chest / box.width - .5) * sprite.scale.x * (mirror ? -1 : 1);
        near(sprite.position.x + offset * Math.cos(sprite.rotation.y), 0);
        near(sprite.position.z - offset * Math.sin(sprite.rotation.y), 0);
      };
      verify(1, 0, false);
      const stable = sprite.geometry.getAttribute("uv").version;
      scene.render(state(actors, {firstPerson: {...patrolView.firstPerson, yaw: .65}, vision: "thermal"}));
      assert.equal(sprite.geometry.getAttribute("uv").version, stable, "turning the camera in place does not turn the enemy");
      const rotated = soldier.getWorldDirection(new THREE.Vector3());
      near(rotated.x, -Math.sin(.65)); near(rotated.z, -Math.cos(.65));
      const shader = {uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader};
      sprite.material.onBeforeCompile(shader, renderer);
      assert.equal(shader.uniforms.uIslesVision.value, 1); assert.equal(JSON.parse(sprite.material.userData.islesSignatureKey).material, "human");
      human.facing = Math.PI / 2; scene.render(state(actors, patrolView)); verify(0, 0, true);
      human.facing = -Math.PI / 2; scene.render(state(actors, patrolView)); verify(0, 0, false);
      human.facing = 0; scene.render(state(actors, patrolView)); verify(-1, 0, false);
      human.facing = Math.PI; human.z += .2; scene.render(state(actors, {...patrolView, seconds: 1.1})); verify(1, 1, false);
      human.z += .6; scene.render(state(actors, {...patrolView, seconds: 1.4})); verify(1, 2, false);
      scene.render(state(actors, {...patrolView, seconds: 1.4})); verify(1, 2, false);
      scene.render(state(actors, {...patrolView, seconds: 1.5})); verify(1, 0, false);
      for (const status of [{downed: true}, {alive: false}, {surrendered: true}]) {
        scene.render(state([{...human, ...status}], patrolView));
        assert.equal(sprite.visible, false); assert.ok(body.visible);
        assert.equal(root.getObjectByName("gun").visible, !status.surrendered);
      }
      scene.render(state([human])); assert.equal(sprite.visible, false); assert.ok(body.visible);
      scene.render(state([human], patrolView)); assert.equal(sprite.visible, true); assert.equal(requests.length, 1);
      scene.render(state([], patrolView)); assert.equal(retired, 2); assert.equal(releases, 0);
    } finally { scene.dispose(); }
    assert.equal(releases, 1);
  });
});

test("Isles FPS respects authored models, special identities, civilians and failed/late image loading", () => {
  observePatrolSheet((_, requests) => {
    const {scene, renderer} = fixture({models: {"garde-prive": {url: "/guard.glb"}}});
    const excluded = [guard("boss:hale", 1), guard("boss:kost", 2), guard("p", 3, "garde-prive"),
      guard("h1", 4, undefined, {surrendered: true}), guard("f", 5, "fermier"), guard("b", 6, "braconnier"),
      guard("u", 7, "unite-tactique"), guard("dog", 8, "chien", {kind: "animal"}), guard("c", 9, "cartel")];
    try {
      scene.render(state(excluded, patrolView));
      assert.equal(requests.length, 0);
      const guardOnDuty = guard("live:7", 11, "vigile");
      scene.render(state([guardOnDuty], patrolView)); assert.equal(requests.length, 1);
      requests[0].fail();
      scene.render(state([guardOnDuty], patrolView)); assert.equal(requests.length, 1);
      assert.equal(patrolAt(renderer, 11), undefined);
      assert.ok(objectAt(renderer, 11, 12).children[0].visible);
    } finally { scene.dispose(); }
    requests[0].ready(); assert.equal(scene.stats().resources.resources, 0);
  });
});

for (const id of ["kost", "hale"]) test(`${id} wears the costume of each phase at eye level only; its poses, ring and plain volume stay above`, () => {
  const {scene, renderer} = fixture(), view = {firstPerson: {yaw: 0, pitch: 0, fovDegrees: 75}};
  const observer = createIslesBossObserverV1(), fight = createIslesBossV1(bosses, id, {x: 8, y: 0, z: 12}, 5);
  const crouched = {...islesBossFightPoseV1(fight), crouch: 1, torso: .6};
  const boss = (changes = {}) => { const b = {...fight, ...changes};
    return {id: "boss:" + id, kind: "human", x: b.x, y: b.y, z: b.z, facing: .4, color: "#7a2630", moving: true, bossAppearance: observer.frame(bosses, b), pose: crouched, telegraph: .5}; };
  const at = () => objectAt(renderer, 8, 12), costume = () => at().getObjectByName("isles-fps-" + id);
  const shape = node => { node.updateMatrixWorld(true); const list = []; node.traverse(n => list.push(...n.matrix.elements)); return list; };
  const ring = () => renderer.scene.children.filter(n => n.isMesh && n.geometry.type === "RingGeometry" && n.visible).length;
  try {
    scene.render(state([boss()])); scene.render(state([boss()], {seconds: 3}));
    const body = at().children[0], above = shape(at()), rings = ring();
    assert.equal(costume(), undefined, "nothing is built for the view from above"); assert.ok(body.visible); assert.ok(rings > 0);
    let last, retired = 0;
    for (let phase = 0; phase < bosses.bosses[id].phases.length; phase++) {
      const entity = boss({phase, status: id === "hale" && phase === 2 ? "awaitingChoice" : "fighting"}), kept = structuredClone(entity);
      scene.render(state([entity], {...view, seconds: 3}));
      const rig = costume(); assert.ok(rig.visible); assert.equal(body.visible, false); assert.notEqual(rig, last);
      assert.equal(rig.userData.phase, entity.bossAppearance.phase); assert.equal(at().children.length, 2, "the former costume is taken off");
      assert.equal(retired, phase, "its geometry is released with it");
      let mesh; rig.traverse(n => { mesh ??= n.isMesh ? n : undefined; }); mesh.geometry.addEventListener("dispose", () => retired++);
      // The pose of the plain volume would lean, crouch and squash the costume a second time.
      assert.deepEqual([at().rotation.x, at().rotation.y, at().rotation.z], [0, .4, 0]); assert.equal(at().scale.x, at().scale.y);
      assert.equal(ring(), rings, "the warning of an attack is still on the ground"); assert.deepEqual(entity, kept);
      scene.render(state([entity], {...view, seconds: 3})); assert.equal(costume(), rig, "one costume per phase"); last = rig;
    }
    scene.render(state([boss()], {seconds: 3}));
    assert.ok(body.visible); assert.equal(costume().visible, false);
    scene.render(state([], view)); assert.equal(retired, bosses.bosses[id].phases.length);
    scene.render(state([boss()], {seconds: 4})); scene.render(state([boss()], {seconds: 6}));
    assert.equal(costume(), undefined); assert.deepEqual(shape(at()), above, "the view from above is the same as before");
  } finally { scene.dispose(); }
  assert.equal(scene.stats().resources.resources, 0);
});

test("a ceiling belongs to the plain subjective view of a place below, by its kind and above the eye", () => {
  const {scene, renderer} = fixture(), firstPerson = {yaw: 0, pitch: 0, fovDegrees: 75}, vault = () => renderer.scene.getObjectByName("isles-fps-vault");
  try {
    scene.render(state([], {underground: {kind: "cave", floor: 0}})); scene.render(state([], {firstPerson}));
    assert.equal(vault(), undefined, "neither the view from above nor the open air builds one");
    const {uniforms, fragmentShader} = shaderFor(renderer);
    for (const [index, kind] of ["cave", "lava", "metro", "interior"].entries()) {
      scene.render(state([], {firstPerson, underground: {kind, floor: 0}}));
      assert.equal(uniforms.uIslesRoom.value, index + 1); assert.ok(vault().visible); assert.equal(uniforms.uIslesSurface.value, 0);
      assert.ok(uniforms.uIslesCeiling.value >= renderer.camera.position.y + .7);
      assert.deepEqual(uniforms.uIslesRoomMist.value, renderer.scene.fog.color);
    }
    for (const extra of [{}, {firstPerson, vision: "thermal"}, {firstPerson, vision: "electro"}, {firstPerson, vision: "predtech"}]) {
      scene.render(state([], {...extra, underground: {kind: "metro", floor: 0}}));
      assert.equal(uniforms.uIslesRoom.value, 0); assert.equal(vault().visible, false);
    }
    // The repetition finish of the open ground and the finish seen from above keep the first two branches.
    assert.ok(fragmentShader.indexOf("uIslesOverview > 0.5) diffuseColor") < fragmentShader.indexOf("else if (uIslesRoom > 0.5) diffuseColor"));
  } finally { scene.dispose(); }
});
