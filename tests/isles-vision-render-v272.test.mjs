import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";
import * as THREE from "three";

// Production scene traversal, real Three materials/geometry/texture ownership.
// Only the GPU renderer and network loader are substituted. Browser pixels are
// covered separately by qa-isles-vision-render-v272.mjs.
const harnessKey = "isles-vision-render-v272", renderers = [];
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
  // Observe the native upload boundary; this fixture does not execute WebGL.
  initTexture(texture) { assert.equal(texture.isTexture, true); this.calls.push({kind: "upload", texture}); }
  setRenderTarget() {}
  render(scene, camera) { this.calls.push({kind: "render"}); this.scene = scene; this.camera = camera; this.info.render.calls++; }
  dispose() {}
}
class LoaderStub { async loadAsync() { throw Error("No network model belongs to this fixture"); } }
globalThis[Symbol.for(harnessKey)] = {...THREE, WebGLRenderer: RendererStub, GLTFLoader: LoaderStub};
const bundle = await build({stdin: {contents: 'export {createIslesSceneV1} from "./app/game/isles/islesSceneV1";', resolveDir: process.cwd(), loader: "ts"},
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", plugins: [{name: "observed-scene", setup(builder) {
    builder.onResolve({filter: /^three$/}, () => ({path: "three", namespace: "observed-three"}));
    builder.onResolve({filter: /^three\/examples\/jsm\/loaders\/GLTFLoader\.js$/}, () => ({path: "loader", namespace: "observed-three"}));
    builder.onLoad({filter: /.*/, namespace: "observed-three"}, ({path}) => ({contents:
      `const runtime=globalThis[Symbol.for(${JSON.stringify(harnessKey)})];` + (path === "loader"
        ? "export const GLTFLoader=runtime.GLTFLoader;"
        : Object.keys(THREE).map(name => `export const ${name}=runtime.${name};`).join("\n")), loader: "js"}));
  }}]});
const namedBundle = bundle.outputFiles[0].text + "\n//# sourceURL=yautja-test://isles-vision-render-v272.bundle.mjs\n";
const {createIslesSceneV1} = await import("data:text/javascript;base64," + Buffer.from(namedBundle).toString("base64"));
delete globalThis[Symbol.for(harnessKey)];

const camera = {pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1};
const map = {id: "vision-v272", name: "vision-v272", width: 16, depth: 16, tileMeters: 1, kinds: [], heights: new Float32Array(), markers: {},
  sample(x, z) { return x === 2 && z === 2 ? {kind: "tree", height: 5, base: 0, ground: "grass"} : {kind: "grass", height: 0}; }};
const entity = (id, kind, extra = {}) => ({id, kind, x: 8, y: 0, z: 8, facing: 0, ...extra});
const state = (entities, vision = "normal", seconds = 1) => ({target: {x: 8, y: 0, z: 8}, feet: {x: 8, y: 0, z: 8}, yaw: 0, zoomHalfHeight: 12, entities, vision, thermal: vision === "thermal", seconds});
function fixture(options = {}) {
  const scene = createIslesSceneV1({}, map, camera, {streamRadius: 0, ...options}), renderer = renderers.at(-1);
  scene.resize(320, 180, 1); scene.render(state([])); return {scene, renderer};
}
const meshes = object => { const result = []; object.traverse(node => { if (node.isMesh) result.push(node); }); return result; };
const actor = (renderer, at) => renderer.scene.children.find(node => node.isGroup && node.position.x === at.x && node.position.z === at.z);
const palette = material => material.userData.islesPalette.value.map(value => value.toArray());
const signature = material => JSON.parse(material.userData.islesSignatureKey);

test("production marker stays technological through repeated material traversal and returns its authored colour", () => {
  const {scene, renderer} = fixture(), marker = entity("aim", "marker", {color: "#d128bc"});
  try {
    scene.render(state([marker], "predtech")); const group = actor(renderer, marker), material = meshes(group)[0].material;
    assert.deepEqual(signature(material), {material: "technology", predtech: 1});
    assert.ok(palette(material)[4][1] > .3, "predtech marker is bright, not the mineral background");
    const first = palette(material), natural = material.color.getHexString();
    scene.render(state([marker], "thermal", 2)); scene.render(state([marker], "predtech", 3));
    assert.equal(actor(renderer, marker), group); assert.deepEqual(palette(material), first);
    scene.render(state([marker], "normal", 4)); assert.equal(material.color.getHexString(), natural); assert.equal(natural, "d128bc");
  } finally { scene.dispose(); }
});

test("production marker respects an explicit material override on its next frame", () => {
  const {scene, renderer} = fixture(), marker = entity("pin", "marker", {signature: {material: "terrain", heat: .07}});
  try {
    scene.render(state([marker], "thermal")); const material = meshes(actor(renderer, marker))[0].material;
    assert.deepEqual(signature(material), marker.signature);
    scene.render(state([{...marker, signature: {material: "technology", predtech: .8}}], "predtech", 2));
    assert.deepEqual(signature(material), {material: "technology", predtech: .8});
  } finally { scene.dispose(); }
});

test("production vehicle updates stopped to moving to stopped on the same materials without losing its custom paint", () => {
  const {scene, renderer} = fixture(), vehicle = entity("bus", "vehicle", {moving: false, size: [4, 2, 2], color: "#d128bc"});
  try {
    scene.render(state([vehicle], "thermal")); const group = actor(renderer, vehicle), material = meshes(group)[0].material;
    const stopped = palette(material), natural = material.color.getHexString();
    assert.equal(signature(material).heat, .2);
    scene.render(state([{...vehicle, moving: true}], "thermal", 2));
    assert.equal(actor(renderer, vehicle), group); assert.equal(meshes(group)[0].material, material); assert.equal(signature(material).heat, .65);
    assert.notDeepEqual(palette(material), stopped); assert.ok(palette(material)[0][0] > palette(material)[0][2]);
    scene.render(state([vehicle], "thermal", 3)); assert.deepEqual(palette(material), stopped);
    scene.render(state([vehicle], "normal", 4)); assert.equal(material.color.getHexString(), natural); assert.equal(natural, "d128bc");
  } finally { scene.dispose(); }
});

test("production scene leaves terrain and vegetation cold while updating nearby technological markers", () => {
  const {scene, renderer} = fixture();
  try {
    scene.render(state([entity("pin", "marker")], "thermal"));
    const tree = renderer.scene.children.find(node => node.isInstancedMesh && signature(node.material).material === "vegetation");
    assert.ok(tree); const cold = palette(tree.material); assert.ok(cold[0][2] > cold[0][0] * 2);
    const terrain = renderer.scene.children.find(node => node.name.startsWith("zone-"));
    const thermal = terrain.geometry.getAttribute("islesThermal"); assert.ok(thermal.count > 0);
    for (let i = 0; i < thermal.count; i++) assert.ok(thermal.getZ(i) > thermal.getX(i) * 2);
    scene.render(state([entity("pin", "marker", {signature: {material: "plasma"}})], "predtech", 2));
    assert.deepEqual(palette(tree.material), cold);
  } finally { scene.dispose(); }
});

test("production native attachment receives each observer vision and keeps the spectral canvas outside the second material conversion", async () => {
  const frames = [], painter = {canvas: {width: 384, height: 512}, footAnchor: {x: .5, y: .94}, missingAssets: [], render(frame) { frames.push(frame); }, dispose() {}};
  const {scene, renderer} = fixture({loadHunterRenderer: async () => painter});
  try {
    await new Promise(resolve => setImmediate(resolve));
    const me = entity("me", "yautja", {hunterFrame: {seconds: 1, pose: "idle"}});
    for (const vision of ["normal", "thermal", "electro", "predtech", "native-red", "normal"]) {
      const callStart = renderer.calls.length;
      scene.render(state([me], vision));
      const plane = meshes(actor(renderer, me)).find(mesh => mesh.name === "native-modular-hunter"); assert.ok(plane);
      assert.equal(plane.material.map.image, painter.canvas); assert.equal(frames.at(-1).visionMode, vision);
      const calls = renderer.calls.slice(callStart), firstRender = calls.findIndex(call => call.kind === "render");
      assert.ok(firstRender > 0, "visible native textures are uploaded before the first scene draw");
      assert.ok(calls.slice(0, firstRender).some(call => call.kind === "upload" && call.texture === plane.material.map),
        "the uploaded texture is the real native hunter CanvasTexture");
      assert.ok(calls.slice(firstRender).every(call => call.kind !== "upload"), "native uploads do not interleave scene draws");
      const shader = {uniforms: {}, vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader};
      plane.material.onBeforeCompile(shader, renderer);
      assert.equal(shader.uniforms.uIslesVision.value, ["normal", "thermal", "electro", "predtech", "native-red"].indexOf(vision));
      assert.equal(shader.fragmentShader.includes("gl_FragColor.rgb = mix(uIslesVisionPalette[band]"), false);
    }
  } finally { scene.dispose(); }
});

test("native red renders heat on real terrain and material palettes without recolouring authored paint", () => {
  const {scene,renderer}=fixture(), warm=entity("warm","human"), cold=entity("cold","marker",{x:10,signature:{material:"water",heat:.01}});
  try {
    scene.render(state([warm,cold],"native-red"));
    const warmMaterial=meshes(actor(renderer,warm))[0].material,coldMaterial=meshes(actor(renderer,cold))[0].material;
    assert.equal(palette(warmMaterial).length,8); assert.equal(palette(coldMaterial).length,8);
    assert.ok(palette(warmMaterial)[6][0]>palette(coldMaterial)[6][0]);
    const terrain=renderer.scene.children.find(node=>node.name.startsWith("zone-"));
    const native=terrain.geometry.getAttribute("islesNativeRed");
    assert.equal(native.count,terrain.geometry.getAttribute("position").count);
    for(let i=0;i<native.count;i++)assert.ok(native.getX(i)>native.getY(i)&&native.getY(i)>native.getZ(i));
    const paint=warmMaterial.color.getHexString();
    scene.render(state([warm,cold],"normal",2));assert.equal(warmMaterial.color.getHexString(),paint);
  }finally{scene.dispose();}
});

test("the grounded native biomask occupies its own fixed scene entity and disappears only on ownership transfer", async () => {
  const painters=[],copies=[],originalDocument=globalThis.document;
  // The actual scene owns a private mask canvas, copied from the owner's one
  // decoder. Observe that browser allocation without emulating the decoder.
  globalThis.document={createElement(tag){assert.equal(tag,"canvas");const copy={width:0,height:0};copies.push(copy);return copy;}};
  const makePainter=()=>{const painter={canvas:{width:384,height:512},footAnchor:{x:.5,y:436/512},missingAssets:[],frames:[],maskFrames:[],
    render(frame){this.frames.push(frame);},
    renderBiomaskObjectV3(frame,target){this.maskFrames.push({frame,target});return true;},
    dispose(){this.disposed=true;}};painters.push(painter);return painter;};
  const {scene,renderer}=fixture({loadHunterRenderer:async()=>makePainter()});
  try{
    await new Promise(resolve=>setImmediate(resolve));
    const mask={version:1,maskId:"jungle",condition:80,location:"ground",ground:{x:192,y:436},operation:null};
    const body=entity("me","yautja",{hunterFrame:{seconds:1,pose:"idle",biomaskV1:mask,drawGroundBiomaskV1:false}});
    const item=entity("local-biomask","biomask",{x:9,z:8.3,hunterKit:{appearance:{biomaskId:"jungle"},loadout:{}},
      signature:{material:"metal",heat:.08,electrical:0,predtech:0},hunterFrame:{seconds:1,pose:"idle",biomaskV1:mask,biomaskObjectOnlyV1:true}});
    scene.render(state([body,item],"native-red"));await new Promise(resolve=>setImmediate(resolve));
    scene.render(state([body,item],"native-red",2));
    const object=actor(renderer,item),ownerPainter=painters[0],copy=copies[0];
    assert.equal(painters.length,1,"a grounded object shares its owner's existing decoder");
    assert.equal(copies.length,1);assert.notEqual(copy,ownerPainter.canvas);
    assert.deepEqual([copy.width,copy.height],[384,512]);
    assert.equal(ownerPainter.frames.at(-1).drawGroundBiomaskV1,false);
    assert.equal(ownerPainter.maskFrames.length,1,"an unchanged object does not repaint on the second scene frame");
    assert.equal(ownerPainter.maskFrames[0].frame.biomaskObjectOnlyV1,true);
    assert.equal(ownerPainter.maskFrames[0].frame.visionMode,"native-red");
    assert.equal(ownerPainter.maskFrames[0].target,copy);
    const plane=meshes(object).find(mesh=>mesh.name==="native-modular-hunter");
    assert.equal(plane.material.map.image,copy);
    let disposedTexture=0;plane.material.map.addEventListener("dispose",()=>disposedTexture++);
    assert.deepEqual(object.position.toArray(),[9,0,8.3]);
    scene.render(state([{...body,x:11,facing:Math.PI},item],"normal",3));
    assert.equal(actor(renderer,item),object);assert.deepEqual(object.position.toArray(),[9,0,8.3]);
    assert.equal(ownerPainter.maskFrames.length,2,"observer palette change repaints only the object's private copy");
    assert.equal(ownerPainter.maskFrames.at(-1).frame.visionMode,"normal");
    scene.render(state([{...body,hunterFrame:{...body.hunterFrame,biomaskV1:{...mask,location:"stowed",ground:null}}}],"normal",4));
    assert.equal(renderer.scene.children.includes(object),false);assert.equal(disposedTexture,1);
    assert.deepEqual([copy.width,copy.height],[1,1],"ownership transfer releases the private backing canvas");
    assert.equal(ownerPainter.disposed,undefined,"removing the object must retain the living owner's decoder");
  }finally{scene.dispose();if(originalDocument===undefined)delete globalThis.document;else globalThis.document=originalDocument;}
  assert.equal(painters[0].disposed,true);
});
