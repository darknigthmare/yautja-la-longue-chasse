import { HUNTER_HEAD_ART_V62 } from "../../app/game/hunterHeadArtV62";
import { composeYautjaFacialRasterV267 } from "../../app/game/facialCanvasV267";
import { sampleYautjaFaceV267, type YautjaFaceFamilyV267, type YautjaFaceSampleV267 } from "../../app/game/facialPerformanceV267";
import { attachHuntVocalReceipt, sampleHuntFace } from "../../app/game/huntFacePerformance";
import { YautjaVocalAudio, type YautjaVocalReceipt } from "../../app/game/systems/yautjaVocalAudio";

const families = ["classic", "elder", "super", "feral"] as const;
const images = new Map<YautjaFaceFamilyV267, HTMLImageElement>();
const root = document.getElementById("root")!;
root.innerHTML = `<h1>Clics reçus et mandibules</h1>
  <p>Surfaces natives V62 · synthèse originale du jeu · aucun nouveau repère ni sprite.</p>
  <button type="button" id="play-click">Émettre les quatre clics</button>
  <p id="status">Chargement des quatre têtes natives…</p>
  <canvas id="live" width="320" height="280" aria-label="Articulation sur le reçu audio réel"></canvas>
  <div id="comparison"></div>`;
const live = document.querySelector<HTMLCanvasElement>("#live")!;
const status = document.getElementById("status")!;
const compareCanvas = document.createElement("canvas");
compareCanvas.width = 1200; compareCanvas.height = 1110;
document.getElementById("comparison")!.appendChild(compareCanvas);

function crop(context: CanvasRenderingContext2D, family: YautjaFaceFamilyV267, face: YautjaFaceSampleV267,
  x: number, y: number, width: number, height: number) {
  const image = images.get(family)!, art = HUNTER_HEAD_ART_V62[family];
  const raster = composeYautjaFacialRasterV267(image, art.placement, face, false, 3);
  if (raster) {
    const scale = raster.width / 256, p = art.placement;
    context.drawImage(raster, p.x * scale, p.y * scale, p.width * scale, p.height * scale, x, y, width, height);
  } else context.drawImage(image, x, y, width, height);
}
function displayedFace(age: number, family: YautjaFaceFamilyV267) {
  const owner = {}, receipt: YautjaVocalReceipt = Object.freeze({ cue: "click", source: "synth",
    startedAt: 0, duration: 1.1, time: () => age });
  attachHuntVocalReceipt(owner, receipt);
  return sampleHuntFace(owner, { morph: family, now: 1 + age, reduceMotion: true });
}
function changeCount(a: Uint8ClampedArray, b: Uint8ClampedArray) {
  let count = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2] || a[i + 3] !== b[i + 3]) count++;
  }
  return count;
}
async function comparison() {
  for (const family of families) {
    const image = new Image(); image.src = HUNTER_HEAD_ART_V62[family].path;
    await image.decode(); images.set(family, image);
  }
  const context = compareCanvas.getContext("2d")!;
  context.fillStyle = "#0c1714"; context.fillRect(0, 0, 1200, 1110);
  context.fillStyle = "#eef3e4"; context.font = "bold 22px system-ui";
  context.fillText("QUATRE ACCENTS AUDIBLES · QUATRE ARTICULATIONS", 20, 32);
  context.fillStyle = "#aac2b4"; context.font = "14px system-ui";
  context.fillText("Comparaison contrôlée à l’âge du reçu · agrandissement du rendu natif · sans certification 1:1", 20, 58);
  const titles = ["AVANT · ACCENT À 0,018 s", "APRÈS · ACCENT À 0,018 s", "AVANT · SILENCE À 0,540 s", "APRÈS · SILENCE À 0,540 s"];
  const rows = [];
  for (let row = 0; row < families.length; row++) {
    const family = families[row], top = 88 + row * 250;
    const before = [sampleYautjaFaceV267({ morph: family, cue: "click", cueAt: 0, now: .018, reduceMotion: true }),
      sampleYautjaFaceV267({ morph: family, cue: "click", cueAt: 0, now: .54, reduceMotion: true })];
    const after = [displayedFace(.018, family), displayedFace(.54, family)];
    const frames = [before[0], after[0], before[1], after[1]], pixels = [];
    for (let col = 0; col < 4; col++) {
      const x = 10 + col * 298;
      context.fillStyle = col % 2 ? "#1c3025" : "#1a2420"; context.fillRect(x, top, 288, 240);
      context.fillStyle = "#d8e6d5"; context.font = "bold 12px system-ui"; context.fillText(titles[col], x + 8, top + 18);
      const tile = document.createElement("canvas"); tile.width = 250; tile.height = 190;
      const paint = tile.getContext("2d")!; crop(paint, family, frames[col], 15, 0, 215, 190);
      context.drawImage(tile, x + 19, top + 25); pixels.push(paint.getImageData(0, 0, 250, 190).data);
      context.fillStyle = "#b3d2bc"; context.font = "12px monospace";
      context.fillText(`${family} · ouverture ${frames[col].jawOpen.toFixed(3)}`, x + 8, top + 230);
    }
    rows.push({ family, source: HUNTER_HEAD_ART_V62[family].path,
      attack: { before: before[0].jawOpen, after: after[0].jawOpen, changedPixels: changeCount(pixels[0], pixels[1]) },
      silence: { before: before[1].jawOpen, after: after[1].jawOpen, changedPixels: changeCount(pixels[2], pixels[3]) } });
  }
  status.textContent = "Quatre têtes natives chargées. Le bouton utilise un vrai reçu Web Audio.";
  crop(live.getContext("2d")!, "classic", displayedFace(.54, "classic"), 40, 10, 240, 240);
  return { rows, png: compareCanvas.toDataURL("image/png"),
    clockKind: "Controlled immutable receipt; the audible Web Audio rendering is verified separately." };
}

function wav(samples: Float32Array, sampleRate: number) {
  const bytes = new ArrayBuffer(44 + samples.length * 2), view = new DataView(bytes);
  const label = (at: number, value: string) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)); };
  label(0, "RIFF"); view.setUint32(4, bytes.byteLength - 8, true); label(8, "WAVE"); label(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); label(36, "data"); view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  let binary = ""; const data = new Uint8Array(bytes);
  for (let i = 0; i < data.length; i += 32768) binary += String.fromCharCode(...data.subarray(i, i + 32768));
  return btoa(binary);
}
async function offline() {
  const sampleRate = 48000, context = new OfflineAudioContext(1, sampleRate * 1.2, sampleRate), effects = context.createGain();
  effects.gain.value = .6; effects.connect(context.destination);
  const voice = new YautjaVocalAudio({ graph: () => ({ context: context as unknown as AudioContext, effects }), unlock: async () => {} });
  const owner = {}, receipt = Object.freeze(voice.cue("click")!);
  sampleHuntFace(owner, { morph: "classic", now: 1, reduceMotion: true }); attachHuntVocalReceipt(owner, receipt);
  // Display the actual onset before advancing OfflineAudioContext. The entry
  // blend starts at this displayed pose, as it does on a live render frame.
  const onset = sampleHuntFace(owner, { morph: "classic", now: 1, reduceMotion: true });
  live.getContext("2d")!.clearRect(0, 0, 320, 280); crop(live.getContext("2d")!, "classic", onset, 40, 10, 240, 240);
  const marks = [.018, .13, .145, .178, .32, .388, .54, .688, .85];
  const frames = [...new Set([...marks, ...Array.from({ length: 68 }, (_n, i) => (i + 1) / 60)]
    .map(time => Math.floor(time * sampleRate / 128) * 128))].sort((a, b) => a - b);
  const trace: { actualTime: number; audioAge: number | null; jawOpen: number; throatCompression: number }[] = [
    { actualTime: context.currentTime, audioAge: receipt.time(), jawOpen: onset.jawOpen, throatCompression: onset.throatCompression },
  ];
  const suspended = frames.map(frame => context.suspend((frame + .1) / sampleRate).then(async () => {
    const audioAge = receipt.time(), face = sampleHuntFace(owner, { morph: "classic", now: 1 + context.currentTime, reduceMotion: true });
    trace.push({ actualTime: context.currentTime, audioAge, jawOpen: face.jawOpen, throatCompression: face.throatCompression });
    await context.resume();
  }));
  const buffer = await context.startRendering(); await Promise.all(suspended);
  const samples = buffer.getChannelData(0);
  const rms = (start: number, end: number) => {
    let sum = 0; const first = Math.floor(start * sampleRate), last = Math.floor(end * sampleRate);
    for (let i = first; i < last; i++) sum += samples[i] ** 2;
    return Math.sqrt(sum / (last - first));
  };
  const acousticWindows = [.018, .178, .388, .688, .13, .145, .32, .54].map(time => ({ time, rms: rms(time - .005, time + .005) }));
  const marked = marks.map(requestedTime => ({ requestedTime, ...trace.find(row => Math.abs(row.actualTime - Math.floor(requestedTime * sampleRate / 128) * 128 / sampleRate) < 1e-9)! }));
  voice.dispose();
  return { source: receipt.source, sampleRate, renderedSeconds: buffer.duration, trace, marked, acousticWindows,
    wavBase64: wav(samples, sampleRate), scope: "Actual production YautjaVocalAudio in OfflineAudioContext; face samples follow its immutable receipt at real suspended audio times." };
}

type LiveRow = { audioAge: number | null; sceneTime: number; jawOpen: number };
const liveResult: { status: "idle" | "playing" | "done" | "error"; source?: string; trace: LiveRow[]; error?: string } = { status: "idle", trace: [] };
async function play() {
  liveResult.status = "playing"; liveResult.trace = [];
  const context = new AudioContext(), effects = context.createGain(); effects.gain.value = .6; effects.connect(context.destination);
  await context.resume();
  const voice = new YautjaVocalAudio({ graph: () => ({ context, effects }), unlock: async () => {} });
  const owner = {}, start = performance.now();
  sampleHuntFace(owner, { morph: "classic", now: 1, reduceMotion: true });
  const receipt = Object.freeze(voice.cue("click")!); attachHuntVocalReceipt(owner, receipt); liveResult.source = receipt.source;
  status.textContent = "Les mandibules suivent le reçu du son effectivement émis.";
  await new Promise<void>(resolve => {
    function frame() {
      const sceneTime = 1 + (performance.now() - start) / 1000, audioAge = receipt.time();
      const face = sampleHuntFace(owner, { morph: "classic", now: sceneTime, reduceMotion: true });
      liveResult.trace.push({ audioAge, sceneTime, jawOpen: face.jawOpen });
      const paint = live.getContext("2d")!; paint.clearRect(0, 0, 320, 280); crop(paint, "classic", face, 40, 10, 240, 240);
      if (sceneTime < 2.2) requestAnimationFrame(frame); else resolve();
    }
    requestAnimationFrame(frame);
  });
  voice.dispose(); await context.close(); liveResult.status = "done";
  status.textContent = "Émission terminée. La face est revenue au repos.";
}
document.getElementById("play-click")!.addEventListener("click", () => { void play().catch(error => {
  liveResult.status = "error"; liveResult.error = String(error); status.textContent = String(error);
}); });
const ready = comparison();
const qa = { ready: false, comparison: undefined as Awaited<ReturnType<typeof comparison>> | undefined, offline, liveResult };
void ready.then(result => { qa.comparison = result; qa.ready = true; });
(window as unknown as { yautjaClickQA: typeof qa }).yautjaClickQA = qa;
