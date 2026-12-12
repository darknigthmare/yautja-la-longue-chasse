import {Raycaster, Vector2, Vector3, type Camera, type Mesh, type Material, type Scene, type WebGLRenderer} from "three";
import {createIslesSceneV1, type IslesViewEntityV1, type IslesViewStateV1} from "../../app/game/isles/islesSceneV1";
import type {IslesMapV1} from "../../app/game/isles/islesMapV1";
import type {ModularHunterCanvasFrame} from "../../app/game/HuntCanvas";
import type {VisionMode} from "../../app/game/visionMaterials";

type Check = {name: string; status: "PASS" | "FAIL"; details?: unknown; error?: string};
const result: {ready: boolean; checks: Check[]; error?: string; scope: string; resourcesAfterDispose?: unknown} = {
  ready: false, checks: [], scope: "Production Isles scene, material traversal and actual WebGL pixels. Native attachment uses a deterministic already-coloured canvas through the production loader contract; this does not certify character artwork or the full gameplay scene.",
};
(window as unknown as {islesVisionRenderV272: typeof result}).islesVisionRenderV272 = result;
const observed = () => (globalThis as unknown as Record<symbol, {scene: Scene; camera: Camera; renderer: WebGLRenderer}>)[Symbol.for("isles-vision-webgl-v272")];
function expect(condition: unknown, message: string): asserts condition { if (!condition) throw Error(message); }
const check = async (name: string, run: () => Promise<unknown>) => {
  try { result.checks.push({name, status: "PASS", details: await run()}); }
  catch (error) { result.checks.push({name, status: "FAIL", error: String(error instanceof Error ? error.stack : error)}); }
};
const meshes = (root: {traverse: Scene["traverse"]}) => {
  const found: Mesh[] = []; root.traverse(node => { if ((node as Mesh).isMesh) found.push(node as Mesh); }); return found;
};
const material = (mesh: Mesh) => Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
const signature = (value: Material) => JSON.parse(value.userData.islesSignatureKey) as Record<string, unknown>;
const equalRgb = (a: readonly number[], b: readonly number[], tolerance = 4) => a.slice(0, 3).every((channel, i) => Math.abs(channel - b[i]) <= tolerance);
const rgb = (hex: string) => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));

const source = document.createElement("canvas"), optics = document.createElement("canvas");
source.width = optics.width = 384; source.height = optics.height = 512;
const sourceContext = source.getContext("2d")!;
const nativeColours: Record<VisionMode, [string, string]> = {
  normal: ["#cc2355", "#20bdda"], thermal: ["#f2a418", "#165bd1"],
  electro: ["#e9f4f9", "#380818"], predtech: ["#bee8a6", "#08331b"],
};
const painter = {canvas: source, maskOpticsCanvas: optics, maskOpticsIntensity: 0,
  footAnchor: {x: .5, y: 436 / 512}, missingAssets: [] as string[],
  render(frame: ModularHunterCanvasFrame) {
    // The fixture paints the four selectable visions; the native red view reuses the normal colours.
    const requested = frame.visionMode ?? "normal", colours = nativeColours[requested === "native-red" ? "normal" : requested];
    sourceContext.clearRect(0, 0, 384, 512);
    sourceContext.fillStyle = colours[0]; sourceContext.fillRect(16, 32, 176, 448);
    sourceContext.fillStyle = colours[1]; sourceContext.fillRect(192, 32, 176, 448);
  },
  // The fixture never detaches a biomask: nothing is painted into the separate object texture.
  renderBiomaskObjectV3() { return false; },
  dispose() {},
};
const map: IslesMapV1 = {id: "vision-v272", name: "Material fixture", width: 24, depth: 24, tileMeters: 1,
  kinds: [], heights: new Float32Array(), markers: {},
  sample(x, z) { return x === 4 && z === 5 ? {kind: "tree", height: 3, base: 0, ground: "grass"} : {kind: "grass", height: 0}; },
};
const canvas = document.querySelector<HTMLCanvasElement>("#live")!;
const scene = createIslesSceneV1(canvas, map, {pitchDegrees: 35, baseYawDegrees: 0, zoomHalfHeights: [8], zoomNames: ["fixture"], defaultZoom: 0,
  leadSeconds: 0, leadMax: 0, leadSmoothing: 1, distance: 100, cutawayRadius: 2, cutawayMinDepth: 1, cutawayFeetMargin: .1},
  {streamRadius: 0, loadHunterRenderer: async () => painter});
scene.resize(960, 640, 1);
const marker: IslesViewEntityV1 = {id: "aim", kind: "marker", x: 4, y: 0, z: 10, facing: 0, color: "#d128bc"};
const vehicle: IslesViewEntityV1 = {id: "bus", kind: "vehicle", x: 10, y: 0, z: 10, facing: 0, color: "#d128bc", size: [3, 2, 2]};
const hunter: IslesViewEntityV1 = {id: "me", kind: "yautja", x: 17, y: 0, z: 10, facing: 0, hunterFrame: {seconds: 1, pose: "idle"}};
let seconds = 0;
function render(vision: VisionMode, moving = false) {
  const view: IslesViewStateV1 = {target: {x: 12, y: 0, z: 10}, feet: {x: 12, y: 0, z: 10}, yaw: 0, zoomHalfHeight: 8,
    entities: [marker, {...vehicle, moving}, hunter], vision, thermal: vision === "thermal", seconds: ++seconds};
  scene.render(view);
}
function actor(at: IslesViewEntityV1) {
  const root = observed().scene.children.find(node => node.type === "Group" && node.position.x === at.x && node.position.z === at.z);
  expect(root, `Actor ${at.id} missing after render`); return root;
}
async function sample(point: Vector3) {
  const at = scene.project(point.x, point.y, point.z), gl = observed().renderer.getContext();
  expect(gl instanceof WebGL2RenderingContext, "This readback fixture requires the production WebGL2 context");
  expect(at.visible, "Sample outside camera");
  const x = Math.max(1, Math.min(canvas.width - 2, Math.round(at.x))), y = Math.max(1, Math.min(canvas.height - 2, canvas.height - 1 - Math.round(at.y)));
  const bytes = new Uint8Array(3 * 3 * 4), previous = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING) as WebGLBuffer | null;
  const buffer = gl.createBuffer(); expect(buffer, "Pixel pack buffer allocation failed");
  let sync: WebGLSync | null = null;
  try {
    // Read the same final framebuffer, but let the GPU complete asynchronously.
    // As in the installed Three renderer's async readback, no CPU readPixels
    // destination is supplied, and the fence is polled without a blocking wait.
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes.byteLength, gl.STREAM_READ);
    gl.readPixels(x - 1, y - 1, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); expect(sync, "Pixel readback fence allocation failed");
    gl.flush(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, previous);
    const deadline = performance.now() + 2000;
    for (;;) {
      const state = gl.clientWaitSync(sync, 0, 0);
      expect(state !== gl.WAIT_FAILED, "GPU pixel readback fence failed");
      if (state === gl.ALREADY_SIGNALED || state === gl.CONDITION_SATISFIED) break;
      expect(performance.now() < deadline, "GPU pixel readback fence timed out");
      await new Promise(resolve => setTimeout(resolve, 4));
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buffer); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, bytes);
  } finally {
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, previous); if (sync) gl.deleteSync(sync); gl.deleteBuffer(buffer);
  }
  return [0, 1, 2, 3].map(channel => Math.round(Array.from({length: 9}, (_, i) => bytes[i * 4 + channel]).reduce((a, b) => a + b) / 9));
}
function treeSampleHits(point: Vector3) {
  const world = observed(), trees = meshes(world.scene).filter(mesh =>
    typeof material(mesh).userData.islesSignatureKey === "string" && signature(material(mesh)).material === "vegetation");
  expect(trees.length > 0, "No vegetation mesh was actually streamed");
  const at = scene.project(point.x, point.y, point.z), ray = new Raycaster(), geometries: string[] = [];
  // Match every pixel in sample()'s 3x3 footprint, so blue ground behind a
  // missed tree cannot establish this check. Use the actual rendered camera.
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    ray.setFromCamera(new Vector2((Math.round(at.x) + dx + .5) / canvas.width * 2 - 1,
      1 - (Math.round(at.y) + dy + .5) / canvas.height * 2), world.camera);
    const hit = ray.intersectObjects(world.scene.children, true).find(candidate => {
      let node: typeof candidate.object | null = candidate.object;
      while (node) { if (!node.visible) return false; node = node.parent; }
      return (candidate.object as Mesh).isMesh;
    });
    expect(hit && trees.includes(hit.object as Mesh), `Tree pixel ${dx},${dy} hit a different surface`);
    geometries.push((hit.object as Mesh).geometry.type);
  }
  return {pixels: geometries.length, geometryTypes: [...new Set(geometries)]};
}
const markerPixel = () => sample(new Vector3(marker.x, 1.4, marker.z));
const vehiclePixel = () => sample(new Vector3(vehicle.x, .75, vehicle.z + 1.5));
function capture(title: string) {
  const figure = document.createElement("figure"), image = document.createElement("img"), label = document.createElement("figcaption");
  image.src = canvas.toDataURL("image/png"); image.alt = title; label.textContent = title;
  figure.append(image, label); document.querySelector("#captures")!.append(figure);
}

async function run() {
  // The actual scene installs the asynchronous native attachment on a later frame.
  await Promise.resolve(); render("normal");
  const normalMarker = await markerPixel(), normalVehicle = await vehiclePixel();
  capture("Vision naturelle — couleurs personnalisées et texture native témoin");
  await check("marker remains technological after repeated production renderer traversal", async () => {
    render("predtech"); const first = actor(marker), value = material(meshes(first)[0]), pixel = await markerPixel();
    expect(signature(value).material === "technology" && signature(value).predtech === 1, "Marker lost technological signature");
    expect(pixel[1] > 120 && pixel[1] > pixel[0], `Predtech marker unexpectedly dark: ${pixel}`);
    render("thermal"); render("predtech"); expect(actor(marker) === first, "Marker was replaced instead of updated");
    expect(equalRgb(await markerPixel(), pixel), "Repeated traversal changed the marker palette");
    capture("Technologie Yautja — marqueur maintenu après plusieurs mises à jour"); return {signature: signature(value), pixel};
  });
  await check("same vehicle changes stopped to moving to stopped in actual thermal pixels", async () => {
    render("thermal", false); const group = actor(vehicle), value = material(meshes(group)[0]), stopped = await vehiclePixel();
    expect(signature(value).heat === .2 && stopped[2] > stopped[0] * 2, `Stopped vehicle not cold: ${stopped}`);
    capture("Thermique — véhicule arrêté");
    render("thermal", true); const moving = await vehiclePixel();
    expect(actor(vehicle) === group && material(meshes(group)[0]) === value, "Vehicle replaced during heat update");
    expect(signature(value).heat === .65 && moving[0] > moving[2] * 2, `Moving vehicle not warm: ${moving}`);
    capture("Thermique — même véhicule roulant");
    render("thermal", false); const returned = await vehiclePixel();
    expect(equalRgb(returned, stopped), `Vehicle did not return to stopped response: ${returned}`);
    capture("Thermique — retour à l’arrêt"); return {stopped, moving, returned};
  });
  await check("custom natural colours survive spectral transitions", async () => {
    render("normal"); const returnedMarker = await markerPixel(), returnedVehicle = await vehiclePixel();
    expect(equalRgb(returnedMarker, normalMarker) && equalRgb(returnedVehicle, normalVehicle), "Natural pixels changed after vision switching");
    expect(returnedMarker[0] > returnedMarker[1] * 1.5, "Authored marker colour was not displayed");
    return {normalMarker, returnedMarker, normalVehicle, returnedVehicle};
  });
  await check("already coloured native canvas crosses the actual attachment shader exactly once", async () => {
    const samples = [];
    for (const vision of ["normal", "thermal", "electro", "predtech"] as const) {
      render(vision);
      const plane = meshes(actor(hunter)).find(mesh => mesh.name === "native-modular-hunter"); expect(plane, "Native attachment missing");
      const width = 3.2 * 384 / 512;
      const actual = await Promise.all([-.25, .25].map(x => sample(plane.localToWorld(new Vector3(x * width, 0, 0)))));
      const expected = nativeColours[vision].map(rgb);
      expect(actual.every((value, i) => equalRgb(value, expected[i])), `${vision}: native palette converted again (${JSON.stringify({actual, expected})})`);
      samples.push({vision, actual, expected}); capture(`${vision} — texture native témoin, deux couleurs conservées`);
    }
    return samples;
  });
  await check("real terrain and vegetation stay cold beside warm equipment", async () => {
    render("thermal", true);
    const treePoint = new Vector3(4.5, 1.3, 5.5), hits = treeSampleHits(treePoint);
    const floor = await sample(new Vector3(12, 0, 5)), tree = await sample(treePoint);
    expect(floor[2] > floor[0] * 2 && tree[2] > tree[0] * 2, `Cold decor response lost: ${JSON.stringify({floor, tree})}`);
    return {floor, tree, hits};
  });
  await Promise.all([...document.images].map(image => image.decode()));
}
void run().catch(error => { result.error = String(error instanceof Error ? error.stack : error); }).finally(() => {
  scene.dispose(); result.resourcesAfterDispose = scene.stats().resources; result.ready = true;
});
