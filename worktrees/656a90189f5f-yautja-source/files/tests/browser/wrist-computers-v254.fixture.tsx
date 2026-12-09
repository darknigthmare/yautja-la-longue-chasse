import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import WristComputerLayer from "../../app/game/WristComputerLayerV254";
import { WRIST_COMPUTER_PROFILES_V254, drawWristComputerAssemblyV254, selectWristComputerV254,
  wristComputerV254, type WristComputerLayerV254 } from "../../app/game/hunterWristComputerV254";
import { solveHunterRig, multiplyAffine, transformPoint } from "../../app/game/hunterRig";
import { defaultSave } from "../../app/game/save";

const original = defaultSave("2026-12-09T00:00:00.000Z");
const images = new Map<string, Promise<HTMLImageElement>>();
function imageFor(src: string): Promise<HTMLImageElement> {
  let pending = images.get(src);
  if (!pending) {
    pending = new Promise((resolve, reject) => {
      const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src;
    }); images.set(src, pending);
  }
  return pending;
}

function Fixture() {
  const [id, setId] = useState("jungle-hunter"), [progress, setProgress] = useState(0);
  const [facing, setFacing] = useState<1 | -1>(1), [gripping, setGripping] = useState(false), [cloak, setCloak] = useState(false);
  const [readyKey, setReadyKey] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const profile = WRIST_COMPUTER_PROFILES_V254.find(p => p.id === id)!;
  const appearance = useMemo(() => selectWristComputerV254(original.appearance, profile.referenceId), [profile]);
  const frame = useMemo(() => solveHunterRig({ pose: "idle", facing }), [facing]);
  const assembly = useMemo(() => wristComputerV254(appearance, frame, { openProgress: progress, handsOccupied: gripping })!,
    [appearance, frame, progress, gripping]);
  const camera = useMemo(() => {
    const samples = [0, .35, .7, 1].flatMap(openProgress => wristComputerV254(appearance, frame, { openProgress })!.layers)
      .flatMap(layer => layer.clip.map(point => transformPoint(layer.matrix, point)));
    const minX = Math.min(...samples.map(p => p.x)), maxX = Math.max(...samples.map(p => p.x));
    const minY = Math.min(...samples.map(p => p.y)), maxY = Math.max(...samples.map(p => p.y));
    const scale = Math.min(232 / (maxX - minX), 356 / (maxY - minY));
    return { a: scale, b: 0, c: 0, d: scale, e: 128 - (minX + maxX) / 2 * scale, f: 192 - (minY + maxY) / 2 * scale };
  }, [appearance, frame]);
  const layers: readonly WristComputerLayerV254[] = useMemo(() => assembly.layers.map(layer => ({ ...layer,
    matrix: multiplyAffine(camera, layer.matrix) })), [assembly, camera]);
  const key = `${id}/${progress}/${facing}/${gripping}/${cloak}`;
  useEffect(() => {
    let active = true;
    void imageFor(profile.asset.src).then(image => {
      const ctx = canvas.current?.getContext("2d"); if (!active || !ctx) return;
      ctx.clearRect(0, 0, 256, 384); ctx.globalAlpha = cloak ? .3 : 1;
      drawWristComputerAssemblyV254(ctx, { ...assembly, layers }, image);
      setReadyKey(key);
    });
    return () => { active = false; };
  }, [assembly, layers, key, profile, cloak]);
  return <>
    <h1>Ordinateurs de poignet V254</h1>
    <p>Source générée non validée 1:1 · inspection des pièces et des deux points de charnière.</p>
    <label>Modèle <select data-model value={id} onChange={event => setId(event.target.value)}>
      {WRIST_COMPUTER_PROFILES_V254.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
    </select></label>
    <label>Ouverture <input data-progress type="range" min="0" max="1" step="0.01" value={progress}
      onChange={event => setProgress(Number(event.target.value))} /></label>
    <label>Direction <select data-facing value={facing} onChange={event => setFacing(Number(event.target.value) as 1 | -1)}>
      <option value="1">Droite</option><option value="-1">Gauche</option></select></label>
    <label><input data-grip type="checkbox" checked={gripping} onChange={event => setGripping(event.target.checked)} />Prise des commandes</label>
    <label><input data-cloak type="checkbox" checked={cloak} onChange={event => setCloak(event.target.checked)} />Camouflage du propriétaire</label>
    <main data-proof>
      <figure><figcaption>DOM/SVG</figcaption><div data-dom style={{ width: 256, height: 384, position: "relative", opacity: cloak ? .3 : 1 }}>
        {layers.map(layer => <WristComputerLayer key={layer.id} layer={layer} />)}
      </div></figure>
      <figure><figcaption>Canvas</figcaption><canvas data-canvas ref={canvas} width={256} height={384} /></figure>
      <section><h2>{profile.id}</h2><p data-effective>Ouverture effective : {assembly.openProgress.toFixed(2)}</p>
        <p>Propriétaire : {assembly.ownerBone}</p><p>Couvercle : {assembly.layers[1]?.part ?? "arête"}</p>
        <p>Une coque fixe, deux faces enregistrées, une même charnière.</p>
      </section>
    </main>
    <output hidden data-state>{JSON.stringify({ ready: readyKey === key, id, progress, effective: assembly.openProgress,
      facing, gripping, cloak, parts: layers.map(layer => layer.part), src: profile.asset.src })}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
