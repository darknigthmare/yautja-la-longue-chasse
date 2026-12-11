/** Actual controller samples from six prepared encounters. The gallery holds
 * witnessed states for inspection; it does not write campaign inventory. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ReserveHuntActorArtV5 from '../../app/game/ReserveHuntActorArtV5';
import { endgameCaptureArtV2 } from '../../app/game/systems/endgameCaptureArtV2';
import { drawReserveHuntArtV5, preloadReserveHuntArtV5, type ReserveCanvasBodyV5 } from '../../app/game/systems/reserveHuntArtCanvasV5';
import { reserveHuntArtGeometryV5, resolveReserveHuntArtPresentationV5,
  type ReserveArtPoseV5, type ReserveHuntArtPresentationInputV5 } from '../../app/game/systems/reserveHuntArtPresentationV5';
import originals from '../../app/game/data/reserveEndgameArtV5.json';
import actions from '../../app/game/data/reserveOriginalFaunaActionsV7.json';
import legacyMotion from '../../app/game/data/reserveOriginalFaunaMotionV6.json';
import type { FaunaEngineRecipeV7 } from './reserve-original-fauna-v7.scenarios';

const STAGE = { width: 260, height: 242, foot: 216, artWidth: 180, maxHeight: 160 };
const NATIVE_STAGE = { width: 512, height: 384, foot: 350, artWidth: 180, maxHeight: 350 };
const baseCases = originals.entries.map(entry => ({ id: entry.id, definitionId: entry.reserveDefinitionId,
  art: endgameCaptureArtV2(entry.id) }));
const motion = { entries: actions.entries.map(entry => ({ ...(entry.motion ?? legacyMotion.entries.find(row => row.id === entry.id)!), id: entry.id })) };
const engineResponse = await fetch('/engine-samples.json');
if (!engineResponse.ok) throw Error('Missing observed engine traces');
const engineRecipes: Record<string, FaunaEngineRecipeV7> = await engineResponse.json();
const sampleKeys = [...Array.from({ length: 12 }, (_, index) => 'frame-' + index), 'restrained', 'stasis', 'loaded-dead', 'walk', 'idle'];
const sampleLabel = (sample: string) => sample.startsWith('frame-') ? ['Anticipation', 'Tension', 'Frappe', 'Récupération',
  'Impact', 'Reprise après impact', 'Début de chute', 'Chute', 'Affaissement', 'Contact au sol', 'Mort', 'Corps stabilisé'][Number(sample.slice(6))]
  : sample === 'restrained' ? 'Immobilisation vivante' : sample === 'stasis' ? 'Stase vivante' : sample === 'loaded-dead' ? 'Cadavre chargé' : sample === 'walk' ? 'Marche' : 'Repos';
const labels: Record<ReserveArtPoseV5, string> = { idle: 'Source V5 au repos', walk: 'Marche originale sélectionnée',
  restrained: 'Immobilisation vivante', stasis: 'Stase vivante', attack: 'Attaque observée', hurt: 'Impact observé', dead: 'Mort observée' };
type Case = { id: string; input: ReserveHuntArtPresentationInputV5 };
type PixelReadout = { visible: number; faint: number; transparent: number; digest: string;
  bounds: [number, number, number, number] | null; solidBounds: [number, number, number, number] | null;
  borderMaxAlpha: number; corners: number[] };
type CanvasReadout = { nativeScale: boolean; id: string; tick: number; pose: ReserveArtPoseV5; facing: -1 | 1; reducedMotion: boolean;
  body: ReserveCanvasBodyV5; chosen: ReturnType<typeof resolveReserveHuntArtPresentationV5>;
  originalGeometry: ReturnType<typeof reserveHuntArtGeometryV5>; geometry: ReturnType<typeof reserveHuntArtGeometryV5>;
  draw: ReturnType<typeof drawReserveHuntArtV5>; inputUnchanged: boolean; pixels: PixelReadout };
type Snapshot = { nativeScale: boolean; sample: string; tick: number; pose: ReserveArtPoseV5; facing: -1 | 1; paused: boolean; reducedMotion: boolean;
  mediaReducedMotion: boolean; cases: Case[]; canvas: Record<string, CanvasReadout>;
  loaded: Record<string, { width: number; height: number }>; sourcePreloadSettled: Record<string, boolean>;
  imageErrors: string[]; stage: typeof STAGE; originals: typeof originals; actions: typeof actions; motion: typeof motion; engineRecipes: typeof engineRecipes };
declare global { interface Window { __reserveOriginalFaunaQaV7(): Snapshot } }

function pixelReadout(context: CanvasRenderingContext2D): PixelReadout {
  const { width, height } = context.canvas, bytes = context.getImageData(0, 0, width, height).data;
  let visible = 0, faint = 0, transparent = 0, digest = 2166136261, borderMaxAlpha = 0;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  let sx0 = width, sy0 = height, sx1 = -1, sy1 = -1;
  for (let i = 0; i < bytes.length; i += 4) {
    const alpha = bytes[i + 3], index = i / 4, x = index % width, y = Math.floor(index / width);
    for (let c = 0; c < 4; c++) digest = Math.imul(digest ^ bytes[i + c], 16777619) >>> 0;
    if (alpha >= 8) { visible++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    else if (alpha) faint++; else transparent++;
    if (alpha >= 32) { sx0 = Math.min(sx0, x); sy0 = Math.min(sy0, y); sx1 = Math.max(sx1, x); sy1 = Math.max(sy1, y); }
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, alpha);
  }
  return { visible, faint, transparent, digest: digest.toString(16).padStart(8, '0'),
    bounds: visible ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : null, borderMaxAlpha,
    solidBounds: sx1 >= sx0 ? [sx0, sy0, sx1 - sx0 + 1, sy1 - sy0 + 1] : null,
    corners: [3, (width - 1) * 4 + 3, (height - 1) * width * 4 + 3, bytes.length - 1].map(index => bytes[index]) };
}

function ArtCard({ item, bank, report, nativeScale }: { item: Case; nativeScale: boolean; bank: Readonly<Record<string, HTMLImageElement | null>>;
  report: (readout: CanvasReadout) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), input = item.input;
  const stage = nativeScale ? NATIVE_STAGE : STAGE;
  const artWidth = nativeScale ? resolveReserveHuntArtPresentationV5(input).referenceWidth ?? STAGE.artWidth : STAGE.artWidth;
  useEffect(() => {
    const context = canvas.current?.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('A real 2D canvas is required for original fauna QA.');
    const before = JSON.stringify(input);
    context.clearRect(0, 0, stage.width, stage.height);
    const original = resolveReserveHuntArtPresentationV5({ ...input, pose: 'idle', tick: 0 });
    const originalGeometry = reserveHuntArtGeometryV5(original, artWidth, stage.maxHeight);
    if (!originalGeometry) throw new Error('Missing registered original body: ' + item.id);
    const body = { x: (stage.width - originalGeometry.width) / 2, y: stage.foot - originalGeometry.height,
      width: originalGeometry.width, height: originalGeometry.height };
    const chosen = resolveReserveHuntArtPresentationV5(input), geometry = reserveHuntArtGeometryV5(chosen, artWidth, stage.maxHeight);
    // The local edge cue has its own V6 recipe. Disable it in both renderers
    // here so source alpha, uniform crops and per-frame registration are measured.
    const draw = drawReserveHuntArtV5(context, { ...input, captivityCue: false }, bank, body);
    report({ nativeScale, id: item.id, tick: input.tick, pose: input.pose, facing: input.facing, reducedMotion: !!input.reducedMotion,
      body, originalGeometry, chosen, geometry, draw, inputUnchanged: JSON.stringify(input) === before,
      pixels: pixelReadout(context) });
  }, [input, bank, item.id, report, stage, artWidth, nativeScale]);
  return <article className="original-card" data-original-case={item.id}>
    <h2>{item.id}</h2><p className="original-pose">{labels[input.pose]}</p>
    <div className="original-pair">
      <div><p className="original-label">DOM de production</p><div className="original-stage" data-original-dom style={{ width: stage.width, height: stage.height }}>
        <div className="original-anchor" style={{ bottom: stage.height - stage.foot }}><ReserveHuntActorArtV5 {...input} width={artWidth} maxHeight={stage.maxHeight}
          captivityCue={false} label={item.id + ' · ' + labels[input.pose]} /></div>
      </div></div>
      <div><p className="original-label">Canvas de production</p><div className="original-stage" data-original-canvas-stage style={{ width: stage.width, height: stage.height }}>
        <canvas ref={canvas} width={stage.width} height={stage.height} data-original-canvas={item.id} style={{ width: stage.width, height: stage.height }}
          aria-label={'Canvas · ' + item.id + ' · ' + labels[input.pose]} />
      </div></div>
    </div>
  </article>;
}

function Fixture() {
  const [tick, setTick] = useState(0), [sample, setSample] = useState('frame-0');
  const [nativeScale, setNativeScale] = useState(false);
  const pose: ReserveArtPoseV5 = sample.startsWith('frame-') ? Number(sample.slice(6)) < 4 ? 'attack' : Number(sample.slice(6)) < 6 ? 'hurt' : 'dead'
    : sample === 'loaded-dead' ? 'dead' : sample as ReserveArtPoseV5;
  const [facing, setFacing] = useState<-1 | 1>(1), [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [bank, setBank] = useState<Record<string, HTMLImageElement | null>>({});
  const [sourcePreloadSettled, setSourcePreloadSettled] = useState<Record<string, boolean>>({});
  const imageErrors = useRef<string[]>([]), reports = useRef<Record<string, CanvasReadout>>({});
  const cases = useMemo(() => baseCases.map(item => {
    const observed = engineRecipes[item.id].samples[sample];
    const input: ReserveHuntArtPresentationInputV5 = observed ? { ...observed.input, facing, reducedMotion }
      : { art: item.art, definitionId: item.definitionId, pose, facing, tick, reducedMotion };
    return { id: item.id, input: Object.freeze(input) };
  }), [sample, pose, facing, tick, reducedMotion]);
  const current = useRef({ nativeScale, sample, tick, pose, facing, paused, reducedMotion, cases });
  const report = useCallback((readout: CanvasReadout) => { reports.current[readout.id] = readout; }, []);
  useEffect(() => { current.current = { nativeScale, sample, tick, pose, facing, paused, reducedMotion, cases }; },
    [nativeScale, sample, tick, pose, facing, paused, reducedMotion, cases]);
  useEffect(() => {
    let active = true;
    const images: HTMLImageElement[] = [];
    const load = (src: string) => new Promise<HTMLImageElement | null>(resolve => {
      const image = new Image(); images.push(image);
      image.onload = () => resolve(image);
      image.onerror = () => { if (active && !imageErrors.current.includes(src)) imageErrors.current.push(src); resolve(null); };
      image.src = src;
    });
    for (const item of baseCases) {
      void preloadReserveHuntArtV5(item, load, (src, image) => {
        if (active) setBank(previous => ({ ...previous, [src]: image }));
      }).then(() => { if (active) setSourcePreloadSettled(previous => ({ ...previous, [item.id]: true })); });
    }
    return () => { active = false; images.forEach(image => { image.onload = null; image.onerror = null; }); };
  }, []);
  useEffect(() => {
    const observe = (): Snapshot => structuredClone({ ...current.current, canvas: reports.current, sourcePreloadSettled,
      loaded: Object.fromEntries(Object.entries(bank).flatMap(([src, image]) => image?.complete && image.naturalWidth > 0
        ? [[src, { width: image.naturalWidth, height: image.naturalHeight }]] : [])),
      imageErrors: imageErrors.current, mediaReducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      stage: current.current.nativeScale ? NATIVE_STAGE : STAGE, originals, actions, motion, engineRecipes });
    Object.defineProperty(window, '__reserveOriginalFaunaQaV7', { configurable: true, value: observe });
    return () => { if (window.__reserveOriginalFaunaQaV7 === observe) Reflect.deleteProperty(window, '__reserveOriginalFaunaQaV7'); };
  }, [bank, sourcePreloadSettled]);
  return <main className="original-main">
    <style>{`
      /* Integral line boxes keep the two screenshot origins on the same pixel
         grid, including when their stages are stacked on mobile. */
      .original-main{max-width:1140px;margin:auto;padding:16px;box-sizing:border-box;font:14px/20px system-ui,sans-serif;color:#e5eee4}
      .original-main *{box-sizing:border-box}.original-main h1{font-size:23px;margin:0 0 8px}.original-main h2{font-size:15px;margin:0 0 4px}
      .original-intro{max-width:970px;color:#b9c9bd}.original-controls{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:14px 0;padding:12px;background:#15261e;border:1px solid #41604d;border-radius:8px}
      .original-controls label{display:flex;gap:6px;align-items:center}.original-main button,.original-main select{padding:7px 10px;border:1px solid #567760;border-radius:4px;color:#edf4e9;background:#1a3527}.original-main button:disabled,.original-main select:disabled{opacity:.5}
      .original-native-grid.original-grid{grid-template-columns:minmax(0,1fr)}.original-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.original-card{min-width:0;background:#101b15;border:1px solid #36503d;border-radius:8px;padding:8px}.original-pose{margin:0 0 7px;color:#b8d3ba;font-size:12px}
      .original-pair{display:flex;gap:6px;justify-content:center}.original-label{font-size:11px;text-align:center;margin:0 0 4px;color:#c7d1c9}.original-stage{position:relative;width:${STAGE.width}px;height:${STAGE.height}px;overflow:hidden;background:#101b15}
      .original-anchor{position:absolute;left:50%;bottom:${STAGE.height - STAGE.foot}px;transform:translateX(-50%)}.original-stage canvas{display:block;width:${STAGE.width}px;height:${STAGE.height}px}
      .original-note{font-size:12px;color:#a8bcae;margin:12px 0 0}
      @media(max-width:900px){.original-grid{grid-template-columns:minmax(0,1fr)}}
      @media(max-width:590px){.original-main{padding:10px}.original-pair{flex-direction:column;align-items:center}.original-card{padding:9px}.original-controls{gap:9px}.original-main h1{font-size:20px}}
    `}</style>
    <h1>Réserve V7 · Actions des faunes originales</h1>
    <p className="original-intro">Ces douze poses proviennent de vraies transitions du moteur : attaque hostile, impacts du filet,
      dégâts létaux et chute. Deux branches séparées vérifient la capture vivante et le chargement d’un cadavre. Les rencontres sont préparées
      avant leur simulation ; aucune partie de campagne ni validation artistique humaine n’est revendiquée.</p>
    <nav className="original-controls" aria-label="Recette des poses originales">
      <label>État observé<select data-qa-sample value={sample} disabled={paused} onChange={event => setSample(event.target.value)}>
        {sampleKeys.map(value => <option value={value} key={value}>{sampleLabel(value)}</option>)}
      </select></label>
      <label>Tick<select data-qa-tick value={tick} disabled={paused} onChange={event => setTick(Number(event.target.value))}>
        {[...new Set([0, 4, 5, 9, 10, 14, 15, 19, 20, 35, tick])].sort((a, b) => a - b).map(value => <option value={value} key={value}>{value}</option>)}
      </select></label>
      <button type="button" data-qa-step disabled={paused} onClick={() => setTick(value => value + 5)}>Avancer de 5 ticks</button>
      <label>Direction<select data-qa-facing value={facing} onChange={event => setFacing(Number(event.target.value) as -1 | 1)}>
        <option value={1}>Droite</option><option value={-1}>Gauche</option>
      </select></label>
      <label><input type="checkbox" data-qa-pause checked={paused} onChange={event => setPaused(event.target.checked)} />Pause</label>
      <label><input type="checkbox" data-qa-reduce checked={reducedMotion} onChange={event => setReducedMotion(event.target.checked)} />Mouvement réduit</label>
      <label><input type="checkbox" data-qa-native checked={nativeScale} onChange={event => setNativeScale(event.target.checked)} />Calibration native 1:1</label>
    </nav>
    <section className={nativeScale ? 'original-grid original-native-grid' : 'original-grid'} data-original-gallery aria-label="Comparaison des six identités">
      {cases.map(item => <ArtCard key={item.id} item={item} bank={bank} report={report} nativeScale={nativeScale} />)}
    </section>
    <p className="original-note">Le halo de captivité est désactivé dans les deux colonnes pour mesurer les pixels et les pivots de l’art.
      Les états d’action sont figés au tick de leur observation réelle. Le contrôle Tick échantillonne seulement la marche.
      Les commandes de simulation et les traces du moteur sont accessibles au rapport de recette ; aucune sauvegarde n’est écrite.</p>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
