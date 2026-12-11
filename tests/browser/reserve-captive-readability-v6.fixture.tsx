/** Prepared rendering comparison only: real art selection and DOM/Canvas
 * renderers, a fixed native vegetation backdrop, no campaign or capture edits. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ReserveHuntActorArtV5 from '../../app/game/ReserveHuntActorArtV5';
import { reserveCaptureDefinitionV2 } from '../../app/game/systems/reserveCaptureCatalogueV2';
import { drawReserveHuntArtV5 } from '../../app/game/systems/reserveHuntArtCanvasV5';
import { reserveHuntArtPresentationSourcesV5, type ReserveArtPoseV5 } from '../../app/game/systems/reserveHuntArtPresentationV5';

const BACKGROUND = '/game/backgrounds/jungle-depth-v4.webp';
const STAGE = { width: 280, height: 190, foot: 170, backgroundWidth: 836, backgroundHeight: 470 };
const body = { x: 56, y: 44, width: 168, height: 126 };
const amber = reserveCaptureDefinitionV2('hunt-ecology-v8', 'oseris-iv--amber-jaw-stalker')!;
const xeno = reserveCaptureDefinitionV2('hunt-legacy-v7', 'xeno-drone')!;
type Case = { id: string; label: string; profile: typeof amber; pose: ReserveArtPoseV5;
  visibility?: 'hidden' | 'outline'; clipped?: boolean; alpha?: number };
const cases: Case[] = [
  { id: 'amber-restrained', label: 'Traqueur immobilisé vivant', profile: amber, pose: 'restrained' },
  { id: 'amber-stasis', label: 'Traqueur sécurisé vivant', profile: amber, pose: 'stasis' },
  { id: 'xeno-stasis', label: 'Xeno en stase', profile: xeno, pose: 'stasis' },
  { id: 'amber-active', label: 'Actif : aucun liseré ajouté', profile: amber, pose: 'idle' },
  { id: 'amber-dead', label: 'Mort : aucun liseré ajouté', profile: amber, pose: 'dead' },
  { id: 'amber-outline', label: 'Contact capteur : indice de captivité refusé', profile: amber, pose: 'restrained', visibility: 'outline' },
  { id: 'amber-hidden', label: 'Contact non perçu : aucun corps dessiné', profile: amber, pose: 'restrained', visibility: 'hidden' },
  { id: 'amber-clipped', label: 'Clip du premier plan : partie droite masquée', profile: amber, pose: 'stasis', clipped: true },
  { id: 'amber-transparent', label: 'Alpha nul du parent : aucun indice visible', profile: amber, pose: 'stasis', alpha: 0 },
];
const sourceInput = (item: Case, tick = 0, reducedMotion = false) => ({ art: item.profile.art,
  definitionId: item.profile.reserveDefinitionId, profileSource: item.profile.source,
  sourceDefinitionId: item.profile.definitionId, pose: item.pose, facing: 1 as const, tick, reducedMotion });
type Draw = ReturnType<typeof drawReserveHuntArtV5>;
type Report = { id: string; tick: number; reducedMotion: boolean; cueEnabled: boolean; ready: boolean; before: Draw; after: Draw;
  beforeDigest: string; afterDigest: string; mask: string;
  pixels: { changed: number; opaquePixels: number; changedOpaque: number; edgeSamples: number;
    edgeChanged: number; meanEdgeLuminanceGain: number; outsideChanged: number; clippedChanged: number } };
type Observation = { tick: number; paused: boolean; reducedMotion: boolean; cueEnabled: boolean; reports: Record<string, Report>;
  loaded: string[]; errors: string[]; stage: typeof STAGE; background: string };
declare global { interface Window { __reserveCaptiveReadabilityV6(): Observation } }
const digest = (pixels: Uint8ClampedArray) => {
  let value = 2166136261;
  for (const byte of pixels) value = Math.imul(value ^ byte, 16777619) >>> 0;
  return value.toString(16).padStart(8, '0');
};
function measures(before: Uint8ClampedArray, after: Uint8ClampedArray, alpha: Uint8ClampedArray, clipped: boolean) {
  let changed = 0, opaquePixels = 0, changedOpaque = 0, edgeSamples = 0, edgeChanged = 0, edgeGain = 0;
  let outsideChanged = 0, clippedChanged = 0;
  const distances = new Uint8Array(STAGE.width * STAGE.height);
  for (let i = 0; i < distances.length; i++) distances[i] = alpha[i * 4 + 3] >= 128 ? 0 : 9;
  for (let y = 0; y < STAGE.height; y++) for (let x = 0; x < STAGE.width; x++) {
    const i = y * STAGE.width + x;
    distances[i] = Math.min(distances[i], x ? distances[i - 1] + 1 : 9,
      y ? distances[i - STAGE.width] + 1 : 9, y && x ? distances[i - STAGE.width - 1] + 1 : 9,
      y && x + 1 < STAGE.width ? distances[i - STAGE.width + 1] + 1 : 9);
  }
  for (let y = STAGE.height - 1; y >= 0; y--) for (let x = STAGE.width - 1; x >= 0; x--) {
    const i = y * STAGE.width + x;
    distances[i] = Math.min(distances[i], x + 1 < STAGE.width ? distances[i + 1] + 1 : 9,
      y + 1 < STAGE.height ? distances[i + STAGE.width] + 1 : 9,
      y + 1 < STAGE.height && x ? distances[i + STAGE.width - 1] + 1 : 9,
      y + 1 < STAGE.height && x + 1 < STAGE.width ? distances[i + STAGE.width + 1] + 1 : 9);
  }
  const luminance = (bytes: Uint8ClampedArray, index: number) => .2126 * bytes[index] + .7152 * bytes[index + 1] + .0722 * bytes[index + 2];
  for (let y = 0; y < STAGE.height; y++) for (let x = 0; x < STAGE.width; x++) {
    const index = (y * STAGE.width + x) * 4;
    const different = before[index] !== after[index] || before[index + 1] !== after[index + 1] || before[index + 2] !== after[index + 2];
    if (different) changed++;
    if (clipped && x >= STAGE.width / 2 && different) clippedChanged++;
    if (alpha[index + 3] === 255) { opaquePixels++; if (different) changedOpaque++; }
    if (alpha[index + 3] > 0) continue;
    const distance = distances[y * STAGE.width + x];
    // Contrast is measured only in the exposed part of the edge. The occluded
    // half is checked separately above and must remain pixel-identical.
    if (distance <= 3 && (!clipped || x < STAGE.width / 2)) {
      edgeSamples++; if (different) edgeChanged++; edgeGain += luminance(after, index) - luminance(before, index);
    }
    if (distance > 8 && different) outsideChanged++;
  }
  return { changed, opaquePixels, changedOpaque, edgeSamples, edgeChanged,
    meanEdgeLuminanceGain: edgeSamples ? edgeGain / edgeSamples : 0, outsideChanged, clippedChanged };
}
function Card({ item, bank, tick, reducedMotion, cueEnabled, onReport }: { item: Case; bank: Readonly<Record<string, HTMLImageElement>>;
  tick: number; reducedMotion: boolean; cueEnabled: boolean; onReport: (report: Report) => void }) {
  const before = useRef<HTMLCanvasElement>(null), after = useRef<HTMLCanvasElement>(null);
  const input = useMemo(() => sourceInput(item, tick, reducedMotion), [item, tick, reducedMotion]);
  useEffect(() => {
    const a = before.current?.getContext('2d', { willReadFrequently: true }), b = after.current?.getContext('2d', { willReadFrequently: true });
    if (!a || !b || !bank[BACKGROUND]) return;
    const mask = document.createElement('canvas'); mask.width = STAGE.width; mask.height = STAGE.height;
    const m = mask.getContext('2d', { willReadFrequently: true })!;
    const draw = (context: CanvasRenderingContext2D, enabled: boolean, background: boolean) => {
      context.clearRect(0, 0, STAGE.width, STAGE.height);
      if (background) context.drawImage(bank[BACKGROUND], STAGE.width - STAGE.backgroundWidth,
        STAGE.height - STAGE.backgroundHeight, STAGE.backgroundWidth, STAGE.backgroundHeight);
      context.save();
      if (item.clipped) { context.beginPath(); context.rect(0, 0, STAGE.width / 2, STAGE.height); context.clip(); }
      const result = item.visibility === 'hidden' ? null : drawReserveHuntArtV5(context,
        { ...input, captivityCue: enabled && item.visibility !== 'outline' }, bank, { ...body, alpha: item.alpha });
      context.restore(); return result;
    };
    const original = draw(a, false, true), enhanced = draw(b, cueEnabled, true); draw(m, false, false);
    const beforePixels = a.getImageData(0, 0, STAGE.width, STAGE.height).data;
    const afterPixels = b.getImageData(0, 0, STAGE.width, STAGE.height).data;
    onReport({ id: item.id, tick, reducedMotion, cueEnabled, ready: item.visibility === 'hidden' || !!original && !!enhanced,
      before: original, after: enhanced, beforeDigest: digest(beforePixels), afterDigest: digest(afterPixels), mask: mask.toDataURL(),
      pixels: measures(beforePixels, afterPixels, m.getImageData(0, 0, STAGE.width, STAGE.height).data, !!item.clipped) });
  }, [bank, cueEnabled, input, item, onReport, reducedMotion, tick]);
  const style = { backgroundImage: `url("${BACKGROUND}")`, backgroundSize: `${STAGE.backgroundWidth}px ${STAGE.backgroundHeight}px`,
    backgroundPosition: 'right bottom' };
  return <section data-readability-case={item.id} className="case">
    <h2>{item.label}</h2><div className="boards">
      {[false, true].map(enabled => <div key={String(enabled)} data-readability-variant={enabled ? 'after' : 'before'} className="variant">
        <h3>{enabled ? 'Avec indice de captivité' : 'Rendu antérieur, indice désactivé'}</h3>
        <p>DOM de production</p><div data-readability-dom className="stage" style={style}>
          <div className="body-layer" style={{ clipPath: item.clipped ? 'inset(0 50% 0 0)' : undefined, opacity: item.alpha }}>
            {item.visibility !== 'hidden' && <div className="anchor"><ReserveHuntActorArtV5 {...input}
              captivityCue={enabled && cueEnabled && item.visibility !== 'outline'} width={168} maxHeight={126} /></div>}
          </div>
        </div><p>Canvas de production</p><canvas data-readability-canvas={enabled ? 'after' : 'before'}
          ref={enabled ? after : before} width={STAGE.width} height={STAGE.height} />
      </div>)}
    </div>
  </section>;
}
function Fixture() {
  const [bank, setBank] = useState<Record<string, HTMLImageElement>>({});
  const [tick, setTick] = useState(0), [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [cueEnabled, setCueEnabled] = useState(true);
  const reports = useRef<Record<string, Report>>({}), errors = useRef<string[]>([]);
  const onReport = useCallback((report: Report) => { reports.current[report.id] = report; }, []);
  useEffect(() => {
    let active = true;
    const images = [...new Set([BACKGROUND, ...cases.flatMap(item => reserveHuntArtPresentationSourcesV5(sourceInput(item)))])].map(src => {
      const image = new Image();
      image.onload = () => { if (active) setBank(previous => ({ ...previous, [src]: image })); };
      image.onerror = () => { if (active) errors.current.push(src); };
      image.src = src; return image;
    });
    return () => { active = false; images.forEach(image => { image.onload = null; image.onerror = null; }); };
  }, []);
  useEffect(() => {
    const observe = (): Observation => structuredClone({ tick, paused, reducedMotion, cueEnabled, reports: reports.current,
      loaded: Object.keys(bank), errors: errors.current, stage: STAGE, background: BACKGROUND });
    Object.defineProperty(window, '__reserveCaptiveReadabilityV6', { configurable: true, value: observe });
    return () => { if (window.__reserveCaptiveReadabilityV6 === observe) Reflect.deleteProperty(window, '__reserveCaptiveReadabilityV6'); };
  }, [bank, tick, paused, reducedMotion, cueEnabled]);
  return <main><style>{`
    body{margin:0;background:#07110e;color:#e0e9dd;font:14px/20px system-ui,sans-serif}main{max-width:1240px;margin:auto;padding:16px}
    h1{font-size:23px;line-height:28px;margin:0}h2{font-size:18px;line-height:24px;margin:0 0 12px}h3{font-size:14px;line-height:20px;margin:0 0 8px}p{margin:8px 0;color:#aabdaf}
    nav{display:flex;flex-wrap:wrap;gap:12px;padding:12px 0}button{background:#183527;border:1px solid #6a9278;color:#e8f0df;padding:8px 12px;font:inherit}
    .case{margin-top:22px;border-top:1px solid #375543;padding-top:16px}.boards{display:flex;flex-wrap:wrap;gap:20px}.variant{width:${STAGE.width}px}
    .stage,canvas{display:block;width:${STAGE.width}px;height:${STAGE.height}px}.stage{position:relative;overflow:hidden}.body-layer{position:absolute;inset:0}
    .anchor{position:absolute;left:50%;bottom:${STAGE.height - STAGE.foot}px;transform:translateX(-50%)}
    @media(min-width:1240px){.boards{display:grid;grid-template-columns:repeat(2,1fr)}.variant{width:auto;display:grid;grid-template-columns:repeat(2,${STAGE.width}px);gap:0 10px}.variant h3{grid-column:1/-1}.variant p{grid-row:2}.variant .stage,.variant canvas{grid-row:3}}
    @media(max-width:600px){main{padding:10px}.boards{gap:16px}.variant{width:${STAGE.width}px}h1{font-size:20px}}
  `}</style>
    <h1>Réserve V6 · lisibilité des captures vivantes</h1>
    <p>Comparaison préparée des vrais rendus sur le même fond natif. Aucun déplacement, filet ou reçu de capture n’est créé ici.
      Le liseré est un indice fixe de présentation ; les pixels source, la pose, le cadrage et la profondeur restent identiques.</p>
    <nav><button data-qa-advance disabled={paused} onClick={() => setTick(value => value + 10)}>Avancer de 10 ticks</button>
      <label><input data-qa-pause type="checkbox" checked={paused} onChange={event => setPaused(event.target.checked)} />Pause de l’aperçu</label>
      <label><input data-qa-reduce type="checkbox" checked={reducedMotion} onChange={event => setReducedMotion(event.target.checked)} />Mouvement réduit</label>
      <label><input data-qa-cue type="checkbox" checked={cueEnabled} onChange={event => setCueEnabled(event.target.checked)} />Indice de captivité</label>
      <output>Tick {tick}</output></nav>
    {cases.map(item => <Card key={item.id} item={item} bank={bank} tick={tick} reducedMotion={reducedMotion} cueEnabled={cueEnabled} onReport={onReport} />)}
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture />);
