import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import { build, stop } from "esbuild";
import * as THREE from "three";

/** Execute the actual Isles scene and Three geometry. The GPU and network are
 * absent here; the separate native browser recipe checks the retained pixels. */
const key = "crossbolt-projector-native-v280";
const renderers = [];
class Renderer {
  shadowMap = {}; info = { render: { calls: 0 } }; width = 320; height = 180; ratio = 1;
  constructor() { renderers.push(this); }
  setClearColor() {}
  resetState() {}
  setPixelRatio(value) { this.ratio = value; }
  setSize(width, height) { this.width = width; this.height = height; }
  getDrawingBufferSize(value) { return value.set(this.width * this.ratio, this.height * this.ratio); }
  getContext() { return { isContextLost: () => false }; }
  initTexture(texture) { assert.equal(texture.isTexture, true); }
  setRenderTarget() {}
  render(scene, camera) { this.scene = scene; this.camera = camera; this.info.render.calls++; }
  dispose() {}
}
class Loader { async loadAsync() { throw new Error("This native geometry fixture uses no external model"); } }
globalThis[Symbol.for(key)] = { ...THREE, WebGLRenderer: Renderer, GLTFLoader: Loader };
const bundle = await build({ stdin: { contents: "export {createIslesSceneV1} from './app/game/isles/islesSceneV1';",
  resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
  plugins: [{ name: "real-three-without-gpu-or-loader", setup(builder) {
    if (process.env.PHG_V280_SCENE_SOURCE) builder.onLoad({ filter: /\/islesSceneV1\.ts$/ }, async ({ path }) => ({
      contents: await readFile(process.env.PHG_V280_SCENE_SOURCE, "utf8"), loader: "ts", resolveDir: dirname(path),
    }));
    builder.onResolve({ filter: /^three$/ }, () => ({ path: "three", namespace: "native-three-v280" }));
    builder.onResolve({ filter: /^three\/examples\/jsm\/loaders\/GLTFLoader\.js$/ }, () => ({ path: "loader", namespace: "native-three-v280" }));
    builder.onLoad({ filter: /.*/, namespace: "native-three-v280" }, ({ path }) => ({
      contents: `const runtime=globalThis[Symbol.for(${JSON.stringify(key)})];` + (path === "loader"
        ? "export const GLTFLoader=runtime.GLTFLoader;" : Object.keys(THREE).map(name => `export const ${name}=runtime.${name};`).join("\n")), loader: "js",
    }));
  } }],
});
stop();
const { createIslesSceneV1 } = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text +
  "\n//# sourceURL=phg-crossbolt-projector-native-v280.bundle.mjs").toString("base64"));
delete globalThis[Symbol.for(key)];
const flush = () => new Promise(resolve => setImmediate(resolve));
const map = { id: "crossbolt-projection", name: "native projection", width: 32, depth: 32, tileMeters: 1,
  kinds: [], heights: new Float32Array(), markers: {}, sample: () => ({ kind: "grass", height: 0 }) };
const camera = { pitchDegrees: 35, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1 };
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-6, `${message}: ${actual} != ${expected}`);

for (const width of [384, 512]) test(`native ${width}×512 hunter projection preserves body scale, foot contact and the optical UV plane`, async () => {
  const painters = [];
  const scene = createIslesSceneV1({}, map, camera, { streamRadius: 0, loadHunterRenderer: async () => {
    const painter = { canvas: { width, height: 512 }, maskOpticsCanvas: { width, height: 512 },
      maskOpticsIntensity: .4, footAnchor: { x: .5, y: 436 / 512 }, missingAssets: [], render() {}, dispose() {} };
    painters.push(painter); return painter;
  } });
  const renderer = renderers.at(-1);
  const entities = [{ id: "me", kind: "yautja", x: 16, y: 0, z: 16, facing: 0, cloaked: true,
    hunterFrame: { seconds: 1, pose: "idle" } },
    { id: "remote:crossbolt", kind: "yautja", x: 18, y: 0, z: 16, facing: 0, cloaked: true,
      hunterKit: {}, hunterKitKey: `crossbolt-${width}`, hunterFrame: { seconds: 1, pose: "idle" } }];
  const view = { target: { x: 16, y: 0, z: 16 }, feet: { x: 16, y: 0, z: 16 }, yaw: 0,
    zoomHalfHeight: 20, entities, thermal: false, vision: "normal", seconds: 1 };
  try {
    scene.resize(320, 180, 1); scene.render(view); await flush(); scene.render(view);
    const planes = []; renderer.scene.traverse(node => { if (node.name === "native-modular-hunter") planes.push(node); });
    assert.equal(planes.length, 2, "both local and remote actors use the native projector");
    for (const plane of planes) {
      const painter = painters.find(item => item.canvas === plane.material.map.image); assert.ok(painter);
      const size = plane.geometry.parameters;
      close(size.width, 3.2 * width / 512, "canvas aspect defines the true geometry width");
      close(size.height, 3.2, "the hunter world height remains unchanged");
      close(size.width / width, size.height / 512, "horizontal and vertical texels keep the same world size");
      close(size.width * 256 / width, 1.6, "the original 256 px rig never shrinks with extra margin");
      const foot = new THREE.Vector3((painter.footAnchor.x - .5) * size.width,
        (.5 - painter.footAnchor.y) * size.height, 0).multiply(plane.scale).add(plane.position);
      close(foot.x, 0, "horizontal source padding keeps the world foot centred");
      close(foot.y, 0, "the unchanged authored vertical foot anchor stays on the actor ground");
      const shader = { uniforms: {}, vertexShader: "#include <project_vertex>", fragmentShader: "#include <tonemapping_fragment>" };
      plane.material.onBeforeCompile(shader, renderer);
      assert.equal(shader.uniforms.uIslesOptics.value.image, painter.maskOpticsCanvas,
        "the separate optical emission uses the same sized source and the same UV geometry");
      close(plane.geometry.getAttribute("uv").getX(0), 0, "all extra source pixels remain in the native UV domain");
      close(plane.geometry.getAttribute("uv").getX(1), 1, "the far source edge is not cropped by the mesh");
    }
  } finally { scene.dispose(); }
  assert.equal(scene.stats().resources.resources, 0);
});
