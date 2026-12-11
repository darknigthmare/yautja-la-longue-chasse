/** Production art and intake components, with a deterministic preview clock.
 * The clock and direction controls are fixture controls, not GameClient input.
 * The only campaign mutation is the real admission command and save writer. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ReserveHuntActorArtV5 from '../../app/game/ReserveHuntActorArtV5';
import ReserveHuntIntakePanelV1 from '../../app/game/ReserveHuntIntakePanelV1';
import EarthDuelSceneV208 from '../../app/game/EarthDuelSceneV208';
import { endgameCaptureArtV2 } from '../../app/game/systems/endgameCaptureArtV2';
import { loadSaveWithStatus, writeSaveWithStatus } from '../../app/game/save';
import type { SaveGame } from '../../app/game/types';
import { getReserveHuntView, runReserveHuntCommand, type ReserveHuntCommandV1 } from '../../app/game/systems/reserveHuntV1';
import { reserveCaptureDefinitionV2 } from '../../app/game/systems/reserveCaptureCatalogueV2';
import { drawReserveHuntArtV5, type ReserveCanvasBodyV5 } from '../../app/game/systems/reserveHuntArtCanvasV5';
import { reserveHuntArtGeometryV5, reserveHuntArtPresentationSourcesV5, resolveReserveHuntArtPresentationV5,
  type ReserveHuntArtPresentationInputV5 } from '../../app/game/systems/reserveHuntArtPresentationV5';
import manifest from '../../app/game/data/reserveLiveCapturePosesV5.json';

const KEY = 'reserve-art-qa-v5';
const STAGE = { width: 164, height: 210, foot: 184 };
const endgame = ['dune-burrower', 'canopy-prowler', 'ash-salamander', 'mire-hydra-young', 'spore-bearer', 'obsidian-sentry']
  .map(id => ({ id, art: endgameCaptureArtV2(id) }));
// This real legacy target keeps the nested SVG sheet path under review after
// the six original species move to their shared Field/Endgame renderer.
const legacyEndgame = { id: 'reef-stalker', art: endgameCaptureArtV2('reef-stalker') };
type Case = { id: string; family: string; title: string; input: ReserveHuntArtPresentationInputV5 };
type Pixels = { visible: number; faint: number; transparent: number; digest: string;
  bounds: [number, number, number, number] | null; borderMaxAlpha: number; corners: number[] };
type CanvasReport = { id: string; tick: number; reducedMotion: boolean; body: ReserveCanvasBodyV5;
  chosen: ReturnType<typeof resolveReserveHuntArtPresentationV5>; geometry: ReturnType<typeof reserveHuntArtGeometryV5>;
  draw: ReturnType<typeof drawReserveHuntArtV5>; pixels: Pixels };
type Trace = { command: ReserveHuntCommandV1; persisted: boolean; message: string };
type Snapshot = { tick: number; paused: boolean; reducedMotion: boolean; direction: string; mode: string;
  cases: Case[]; canvas: Record<string, CanvasReport>; loaded: Record<string, { width: number; height: number }>;
  imageErrors: string[]; save: SaveGame; view: ReturnType<typeof getReserveHuntView>; commands: Trace[];
  parser: { loaded: boolean; source: string | null }; manifest: typeof manifest; endgame: typeof endgame; legacyEndgame: typeof legacyEndgame };
declare global { interface Window { __reserveArtQaV5(): Snapshot } }

const directions = { e: { x: 1, y: 0 }, ne: { x: 1, y: -1 }, n: { x: 0, y: -1 }, nw: { x: -1, y: -1 },
  w: { x: -1, y: 0 }, sw: { x: -1, y: 1 }, s: { x: 0, y: 1 }, se: { x: 1, y: 1 } };
function nativeInput(source: string, definitionId: string, pose: ReserveHuntArtPresentationInputV5['pose'], facing: -1 | 1 = 1): ReserveHuntArtPresentationInputV5 {
  const profile = reserveCaptureDefinitionV2(source, definitionId);
  if (!profile) throw new Error('Missing native profile: ' + source + ':' + definitionId);
  return { art: profile.art, definitionId: profile.reserveDefinitionId, profileSource: profile.source,
    sourceDefinitionId: profile.definitionId, pose, facing, tick: 0 };
}
const cases: Case[] = [
  ...manifest.entries.flatMap(entry => (['idle', 'restrained', 'stasis'] as const).map(pose => ({
    id: `${entry.id}-${pose}`, family: entry.id,
    title: pose === 'idle' ? 'Source native · repos' : pose === 'restrained' ? 'Immobilisé vivant' : 'Stase vivante',
    input: nativeInput('hunt-legacy-v7', entry.id, pose),
  }))),
  ...([-1, 1] as const).map(facing => ({ id: 'rts-walk-' + (facing === -1 ? 'left' : 'right'), family: 'native-motion',
    title: 'RTS W3-U01 · marche ' + (facing === -1 ? 'gauche' : 'droite'), input: nativeInput('war-unit-v6', 'W3-U01', 'walk', facing) })),
  { id: 'youth-walk', family: 'native-motion', title: 'V74 · huit directions natives', input: nativeInput('homeworld-life-v229', 'ruines-badbloods', 'walk') },
  ...([-1, 1] as const).map(facing => ({ id: 'badlands-' + (facing === -1 ? 'left' : 'right'), family: 'native-motion',
    title: 'Badlands · orientation ' + (facing === -1 ? 'gauche' : 'droite'), input: nativeInput('hunt-ecology-v8', 'badlands--prime-scorpion', 'idle', facing) })),
];

function pixels(context: CanvasRenderingContext2D): Pixels {
  const { width, height } = context.canvas, bytes = context.getImageData(0, 0, width, height).data;
  let visible = 0, faint = 0, transparent = 0, digest = 2166136261, borderMaxAlpha = 0;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let i = 0; i < bytes.length; i += 4) {
    const alpha = bytes[i + 3], index = i / 4, x = index % width, y = Math.floor(index / width);
    for (let c = 0; c < 4; c++) digest = Math.imul(digest ^ bytes[i + c], 16777619) >>> 0;
    if (alpha >= 8) { visible++; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    else if (alpha) faint++; else transparent++;
    if (x === 0 || y === 0 || x === width - 1 || y === height - 1) borderMaxAlpha = Math.max(borderMaxAlpha, alpha);
  }
  return { visible, faint, transparent, digest: digest.toString(16).padStart(8, '0'),
    bounds: visible ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1] : null, borderMaxAlpha,
    corners: [3, (width - 1) * 4 + 3, (height - 1) * width * 4 + 3, bytes.length - 1].map(index => bytes[index]) };
}

function ArtCard({ item, bank, onReport }: { item: Case; bank: Readonly<Record<string, HTMLImageElement>>;
  onReport: (report: CanvasReport) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), input = item.input;
  useEffect(() => {
    const context = canvas.current?.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('A real 2D canvas is required for art QA.');
    context.clearRect(0, 0, STAGE.width, STAGE.height);
    const chosen = resolveReserveHuntArtPresentationV5(input), geometry = reserveHuntArtGeometryV5(chosen, 145, 160);
    const height = geometry?.height ?? 108.75, width = geometry?.width ?? 145;
    const body = { x: (STAGE.width - width) / 2, y: STAGE.foot - height, width, height };
    const draw = drawReserveHuntArtV5(context, input, bank, body);
    onReport({ id: item.id, tick: input.tick, reducedMotion: !!input.reducedMotion,
      body, chosen, geometry, draw, pixels: pixels(context) });
  }, [input, bank, item.id, onReport]);
  return <article className="qa-card" data-qa-case={item.id}>
    <h3>{item.title}</h3>
    <div className="qa-pair">
      <div><p className="qa-label">DOM de production</p><div className="qa-stage" data-qa-dom-stage>
        <div className="qa-anchor"><ReserveHuntActorArtV5 {...input} width={145} maxHeight={160} label={item.family + ' · ' + item.title} /></div>
      </div></div>
      <div><p className="qa-label">Canvas de production</p><div className="qa-stage">
        <canvas ref={canvas} width={STAGE.width} height={STAGE.height} data-qa-art-canvas={item.id} aria-label={'Canvas · ' + item.title} />
      </div></div>
    </div>
  </article>;
}

function initialSave() {
  const loaded = loadSaveWithStatus(localStorage, KEY);
  if (!loaded.loaded || loaded.source !== 'primary') throw new Error('A real persisted pending capture is required: ' + loaded.failure);
  return loaded.save;
}
function Fixture() {
  const [save, setSave] = useState(initialSave), latest = useRef(save), commands = useRef<Trace[]>([]);
  const [tick, setTick] = useState(0), [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(new URLSearchParams(location.search).has('reduce'));
  const [direction, setDirection] = useState<keyof typeof directions>('e'), [mode, setMode] = useState('gallery');
  const [status, setStatus] = useState(''), [imageBank, setImageBank] = useState<Record<string, HTMLImageElement>>({});
  const reports = useRef<Record<string, CanvasReport>>({}), imageErrors = useRef<string[]>([]);
  const inputs = useMemo(() => cases.map(item => ({ ...item, input: { ...item.input, tick, reducedMotion,
    ...(item.id === 'youth-walk' ? { direction: directions[direction] } : {}) } })), [tick, reducedMotion, direction]);
  const current = useRef({ tick, paused, reducedMotion, direction, mode, inputs });
  const recordCanvasReport = useCallback((report: CanvasReport) => { reports.current[report.id] = report; }, []);
  useEffect(() => { current.current = { tick, paused, reducedMotion, direction, mode, inputs }; },
    [tick, paused, reducedMotion, direction, mode, inputs]);
  useEffect(() => {
    let active = true;
    const images: HTMLImageElement[] = [];
    for (const src of new Set([...cases.flatMap(item => reserveHuntArtPresentationSourcesV5(item.input)), ...endgame.map(item => item.art.src), legacyEndgame.art.src])) {
      const image = new Image(); images.push(image);
      image.onload = () => { if (active) setImageBank(previous => ({ ...previous, [src]: image })); };
      image.onerror = () => { if (active) imageErrors.current.push(src); };
      image.src = src;
    }
    return () => { active = false; images.forEach(image => { image.onload = null; image.onerror = null; }); };
  }, []);
  useEffect(() => {
    const observe = (): Snapshot => {
      const state = current.current, parsed = loadSaveWithStatus(localStorage, KEY);
      return structuredClone({ tick: state.tick, paused: state.paused, reducedMotion: state.reducedMotion,
        direction: state.direction, mode: state.mode, cases: state.inputs, canvas: reports.current,
        loaded: Object.fromEntries(Object.entries(imageBank).filter(([, image]) => image.complete && image.naturalWidth > 0)
          .map(([src, image]) => [src, { width: image.naturalWidth, height: image.naturalHeight }])),
        imageErrors: imageErrors.current, save: latest.current, view: getReserveHuntView(latest.current), commands: commands.current,
        parser: { loaded: parsed.loaded, source: parsed.source }, manifest, endgame, legacyEndgame });
    };
    Object.defineProperty(window, '__reserveArtQaV5', { configurable: true, value: observe });
    return () => { if (window.__reserveArtQaV5 === observe) Reflect.deleteProperty(window, '__reserveArtQaV5'); };
  }, [imageBank]);
  function admit(captureId: string, expectedSourceRevision: number) {
    const view = getReserveHuntView(latest.current);
    const command: ReserveHuntCommandV1 = { type: 'admit-capture', captureId, expectedSourceRevision,
      ownerCreatedAt: latest.current.createdAt, expectedRevision: view.state.revision,
      commandId: `reserve-art-qa-v5-admit:${view.state.revision}:${commands.current.length + 1}` };
    const result = runReserveHuntCommand(latest.current, command);
    const trace = { command: structuredClone(command), persisted: false, message: result.message }; commands.current.push(trace);
    if (!result.ok) { setStatus(result.message); return; }
    const written = writeSaveWithStatus({ ...latest.current, ...result.update }, localStorage, KEY);
    if (!written.persisted) { trace.message = 'Écriture refusée : ' + written.failure; setStatus(trace.message); return; }
    latest.current = written.save; trace.persisted = true; setSave(written.save); setStatus(result.message);
  }
  const view = getReserveHuntView(save);
  return <main className="qa-main">
    <style>{`
      .qa-main{max-width:1240px;margin:auto;padding:16px;box-sizing:border-box;font:14px/1.45 system-ui,sans-serif;color:#e8efe7}
      .qa-main *{box-sizing:border-box}.qa-main h1{font-size:23px;margin:0 0 8px}.qa-main h2{font-size:18px;margin:0 0 12px}.qa-main h3{font-size:13px;margin:0 0 8px}
      .qa-intro{max-width:850px;color:#b1beb9}.qa-controls{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin:14px 0;padding:12px;background:#152621;border:1px solid #406454;border-radius:8px}
      .qa-controls label{display:flex;gap:6px;align-items:center}.qa-main button,.qa-main select{padding:7px 10px;border:1px solid #50725f;border-radius:4px;color:#f0f3ea;background:#1a3529}.qa-main button:disabled{opacity:.5}
      .qa-family{margin:22px 0 34px;border-top:1px solid #2e4a3e;padding-top:16px}.qa-family>p{color:#b4c3b9;font-size:12px}
      .qa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(342px,1fr));gap:16px}.qa-card{min-width:0;background:#102019;border:1px solid #32503e;border-radius:8px;padding:8px}
      .qa-pair{display:flex;gap:6px;justify-content:center}.qa-label{font-size:11px;text-align:center;margin:0 0 4px;color:#c7d1c9}.qa-stage{position:relative;width:${STAGE.width}px;height:${STAGE.height}px;overflow:hidden;background:repeating-conic-gradient(#17271f 0% 25%,#23372b 0% 50%) 0 0/18px 18px}
      .qa-stage:after{content:'';position:absolute;left:0;right:0;top:${STAGE.foot}px;border-top:1px dashed #68a47b;pointer-events:none}.qa-anchor{position:absolute;left:50%;bottom:${STAGE.height - STAGE.foot}px;transform:translateX(-50%)}
      .qa-stage canvas{display:block;width:${STAGE.width}px;height:${STAGE.height}px}.qa-intake{max-width:900px;margin:20px auto}.qa-status{border:1px solid #587b60;padding:12px;border-radius:6px;background:#14291c}
      .qa-endgame-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(342px,1fr));gap:16px}.qa-endgame-card{min-width:0;padding:10px;border:1px solid #32503e;border-radius:8px;background:#102019}
      @media(max-width:600px){.qa-main{padding:10px}.qa-grid,.qa-endgame-grid{grid-template-columns:minmax(0,1fr)}.qa-card{padding:7px}.qa-family{margin-bottom:20px}.qa-controls{gap:9px}.qa-main h1{font-size:20px}}
    `}</style>
    <h1>Réserve V5 · poses vivantes et admission</h1>
    <p className="qa-intro">Comparaison des images natives et des nouvelles poses à la même échelle, avec leurs deux rendus de production.
      Les poses sont adaptées aux références du jeu et restent en attente de revue artistique. La fidélité canonique 1:1 n’est pas certifiée ; la revue canon du River Ghost reste ouverte.</p>
    <nav className="qa-controls" aria-label="Recette des sprites">
      <button type="button" data-qa-gallery onClick={() => setMode('gallery')}>Galerie des poses</button>
      <button type="button" data-qa-intake onClick={() => setMode('intake')}>Admission réelle</button>
      <button type="button" data-qa-endgame onClick={() => setMode('endgame')}>Sprites Endgame</button>
      <button type="button" data-qa-advance disabled={paused} onClick={() => setTick(value => value + 10)}>Avancer de 10 ticks</button>
      <label><input type="checkbox" data-qa-pause checked={paused} onChange={event => setPaused(event.target.checked)} />Pause de l’aperçu</label>
      <label><input type="checkbox" data-qa-reduce checked={reducedMotion} onChange={event => setReducedMotion(event.target.checked)} />Mouvement réduit</label>
      <label>Direction V74<select data-qa-direction value={direction} onChange={event => setDirection(event.target.value as keyof typeof directions)}>
        {Object.keys(directions).map(key => <option value={key} key={key}>{key}</option>)}
      </select></label><output data-qa-tick>Tick {tick}</output>
    </nav>
    <div hidden={mode !== 'gallery'}>
      {[...manifest.entries.map(entry => entry.id), 'native-motion'].map(family => <section className="qa-family" data-qa-family={family} key={family}>
        <h2>{family === 'native-motion' ? 'Animations et directions natives' : family}</h2>
        {family !== 'native-motion' && <p>Source au repos, immobilisation vivante, stase vivante. Le trait indique le pivot au sol.</p>}
        <div className="qa-grid">{inputs.filter(item => item.family === family).map(item => <ArtCard key={item.id} item={item}
          bank={imageBank} onReport={recordCanvasReport} />)}</div>
      </section>)}
    </div>
    <section hidden={mode !== 'endgame'} data-qa-endgame-section>
      <h2>Six scènes Endgame préparées</h2>
      <p>Chaque carte monte le composant EarthDuelSceneV208 avec son art de production sur le fond du jeu. Ces scènes sont préparées pour la revue des images ; aucune capture, commande de combat ni récompense n’est jouée ici.</p>
      <div className="qa-endgame-grid">{endgame.map(item => <article className="qa-endgame-card" data-qa-endgame-case={item.id} key={item.id}>
        <h3>{item.id}</h3>
        <EarthDuelSceneV208 phase="duel" target={item.id} cue={null} opening={false} actions={[]} blocked onAction={() => {}}
          captureMethod="net" targetArt={{ ...item.art, width: 232, height: 128, groundY: 128 }} />
      </article>)}</div>
      <h2>Source historique sur planche</h2>
      <article className="qa-endgame-card" data-qa-endgame-legacy={legacyEndgame.id}>
        <h3>{legacyEndgame.id}</h3>
        <EarthDuelSceneV208 phase="duel" target={legacyEndgame.id} cue={null} opening={false} actions={[]} blocked onAction={() => {}}
          captureMethod="net" targetArt={{ ...legacyEndgame.art, width: 232, height: 128, groundY: 128 }} />
      </article>
    </section>
    <section className="qa-intake" hidden={mode !== 'intake'} data-qa-intake-section>
      <h2>Admission de la prise revenue à bord</h2>
      <p>Cette capture a été jouée par le moteur natif dans la préparation Node. Le bouton ci-dessous utilise la commande, l’écriture et le parseur de sauvegarde de production.</p>
      <ReserveHuntIntakePanelV1 intake={view.intake} onAdmit={admit} />
      <p role="status" className="qa-status" data-qa-intake-status>{status || (view.intake.pending ? 'Capture vivante en attente à bord.' : 'Aucune capture en attente.')} · {view.state.captives.length} occupant(s) au registre.</p>
    </section>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
