'use client';

import { useEffect, useRef, useState } from 'react';
import { mobilityDefinition, type MobilityLevels } from './systems/mobility/catalogue';
import { MobilityHeldControls } from './systems/mobility/controls';
import {
  CAPITAL_PLACES_V225, FRONTIER_TRAILS_V225, OPEN_CONVOYS_V225, OPEN_HERDS_V225, OPEN_REGIONS_V225, OPEN_WORLD_V225,
  createOpenWorldV225, hazardActiveV225, herdPositionV225, obstaclesInCellV225, openRoadsV225, openTrailV225, orderHoundV225,
  regionAtV225, stepOpenWorldV225, type OpenCompanionV225, type OpenConvoyIdV225, type OpenEventV225, type OpenWorldStateV225,
} from './systems/homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import type { HoundOrderIdV147 } from './systems/huntingHoundsV147';

const KEYMAP: Record<string, ('forward' | 'reverse' | 'left' | 'right' | 'brake' | 'boost' | 'interact')[]> = {
  ArrowUp: ['forward'], KeyW: ['forward'], KeyZ: ['forward'], ArrowDown: ['reverse'], KeyS: ['reverse'],
  ArrowLeft: ['left'], KeyA: ['left'], KeyQ: ['left'], ArrowRight: ['right'], KeyD: ['right'],
  Space: ['brake'], ShiftLeft: ['boost'], ShiftRight: ['boost'], KeyE: ['interact'], Enter: ['interact'],
};
const HOUND_KEYS: Record<string, HoundOrderIdV147> = { Digit1: 'recall', Digit2: 'track', Digit3: 'drive', Digit4: 'attack' };

export interface OpenWorldExitV225 { visited: HomeworldRegionIdV68[]; delivered: OpenConvoyIdV225 | null; condition: number; energy: number; distance: number; houndKills: number }

/**
 * V225 · Traversée du monde natal : conduite ou monte libre de la capitale aux dix régions, sentiers de
 * frontière, convois réels, chien et recrues qui suivent. Les portes ouvrent la région par onEnterRegion.
 */
export default function HomeworldOpenWorldV225({ modelId, isMount = false, levels, energy, condition, companions, convoy, expeditions, suspended = false, onEnterRegion, onExit, initialState }: {
  modelId: string; isMount?: boolean; levels?: MobilityLevels; energy?: number; condition?: number; companions: OpenCompanionV225[];
  convoy?: OpenConvoyIdV225; expeditions: Readonly<Record<string, unknown>>; suspended?: boolean;
  onEnterRegion: (regionId: HomeworldRegionIdV68, exit: OpenWorldExitV225) => boolean; onExit: (exit: OpenWorldExitV225) => void;
  initialState?: OpenWorldStateV225;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [initial] = useState<OpenWorldStateV225>(() => initialState ?? createOpenWorldV225(modelId, { isMount, energy, condition, companions, convoy, expeditions }));
  const stateRef = useRef<OpenWorldStateV225>(initial);
  const controls = useRef(new MobilityHeldControls());
  const [hud, setHud] = useState(initial);
  const [feed, setFeed] = useState<string[]>([]);
  const def = mobilityDefinition(modelId);
  const summary = (s: OpenWorldStateV225): OpenWorldExitV225 => ({ visited: s.visited, delivered: s.convoy?.delivered ? s.convoy.id : null,
    condition: s.condition, energy: s.energy, distance: s.distance, houndKills: s.hound?.down.length ?? 0 });
  const push = (line: string) => setFeed(f => [line, ...f].slice(0, 5));

  useEffect(() => {
    if (suspended) return;
    const down = (e: KeyboardEvent) => {
      if (HOUND_KEYS[e.code]) { stateRef.current = orderHoundV225(stateRef.current, HOUND_KEYS[e.code]); push(stateRef.current.log); return; }
      const c = KEYMAP[e.code]; if (!c) return; e.preventDefault(); controls.current.press('k:' + e.code, c);
    };
    const up = (e: KeyboardEvent) => controls.current.release('k:' + e.code);
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    let raf = 0, last = performance.now(), acc = 0, frame = 0;
    const loop = (now: number) => {
      acc = Math.min(.25, acc + (now - last) / 1000); last = now;
      const events: OpenEventV225[] = [];
      while (acc >= OPEN_WORLD_V225.step) {
        const r = stepOpenWorldV225(stateRef.current, controls.current.resolve(), levels);
        stateRef.current = r.state; events.push(...r.events); acc -= OPEN_WORLD_V225.step;
      }
      for (const ev of events) {
        if (ev.type === 'gate') { if (onEnterRegion(ev.regionId, summary(stateRef.current))) return; push('Accès refusé à cette région.'); }
        else if (ev.type === 'capital') { onExit(summary(stateRef.current)); return; }
        else if (ev.type === 'region') push('Tu entres dans ' + OPEN_REGIONS_V225.find(r => r.id === ev.regionId)!.name + '.');
        else if (ev.type === 'hazard') push(ev.label);
        else if (ev.type === 'spotted') push(ev.by + ' repère une harde (' + OPEN_HERDS_V225.find(h => h.id === ev.herd)!.name + ').');
        else if (ev.type === 'hound') push(ev.text);
        else push(ev.type === 'convoy-loaded' ? 'Chargement arrimé.' : 'Convoi livré.');
      }
      drawOpenWorldV225(canvasRef.current, stateRef.current);
      if (++frame % 6 === 0) setHud(stateRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const held = controls.current;
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); held.clear(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suspended]);

  const region = regionAtV225(hud);
  const conv = hud.convoy ? OPEN_CONVOYS_V225.find(c => c.id === hud.convoy!.id) : null;
  return <section data-homeworld-open-world-v225={modelId} aria-label="Traversée du monde natal">
    <header><strong>{def?.name ?? modelId}</strong> · {region ? region.name : 'Capitale'} · {Math.round(Math.abs(hud.speed))} u/s ·
      {isMount ? ' endurance ' : ' énergie '}{Math.round(hud.energy)} · état {Math.round(hud.condition)} · chaleur {Math.round(hud.heat)}
      {conv && <> · convoi : {conv.label} ({hud.convoy!.delivered ? 'livré' : hud.convoy!.loaded ? conv.kg + ' kg à bord' : 'à charger'})</>}</header>
    <canvas ref={canvasRef} width={960} height={540} style={{ width: '100%', maxWidth: 960, background: '#11161a' }}
      aria-label="Monde natal : capitale au centre, routes vers les dix régions, sentiers de frontière" />
    <p>Diriger : flèches / ZQSD · frein : Espace · poussée : Maj · porte, chargement, capitale : E{hud.hound ? ' · chien : 1 revenir, 2 pister, 3 rabattre, 4 attaquer' : ''}</p>
    <ul aria-live="polite">{feed.map((l, i) => <li key={i}>{l}</li>)}</ul>
    <button type="button" onClick={() => onExit(summary(stateRef.current))}>Rentrer à la capitale</button>
  </section>;
}

// ——— Rendu Canvas 2D (vue de dessus, caméra centrée) ———
let biomeCache: HTMLCanvasElement | null = null;
function biomeMap(): HTMLCanvasElement {
  if (biomeCache) return biomeCache;
  const W = OPEN_WORLD_V225, k = 40, c = document.createElement('canvas');
  c.width = W.width / k; c.height = W.height / k;
  const g = c.getContext('2d')!;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const r = regionAtV225({ x: x * k, y: y * k });
    g.fillStyle = r ? r.color : '#3b3530'; g.fillRect(x, y, 1, 1);
  }
  return (biomeCache = c);
}
export function drawOpenWorldV225(canvas: HTMLCanvasElement | null, s: OpenWorldStateV225) {
  const g = canvas?.getContext('2d'); if (!canvas || !g) return;
  const W = OPEN_WORLD_V225, cw = canvas.width, ch = canvas.height, ox = s.x - cw / 2, oy = s.y - ch / 2;
  g.imageSmoothingEnabled = false;
  g.drawImage(biomeMap(), ox / 40, oy / 40, cw / 40, ch / 40, 0, 0, cw, ch);
  const region = regionAtV225(s);
  if (hazardActiveV225(region, s.tick)) { g.fillStyle = 'rgba(255,140,60,.12)'; g.fillRect(0, 0, cw, ch); }
  g.lineCap = 'round';
  g.strokeStyle = '#b9a98a'; g.lineWidth = 90; g.globalAlpha = .45;
  for (const [a, b] of openRoadsV225()) { g.beginPath(); g.moveTo(a.x - ox, a.y - oy); g.lineTo(b.x - ox, b.y - oy); g.stroke(); }
  g.globalAlpha = 1; g.lineWidth = 6; g.setLineDash([24, 18]);
  for (const t of FRONTIER_TRAILS_V225) {
    const open = s.openTrails.some(o => o[0] === t[0] && o[1] === t[1]);
    const [a, b] = openTrailV225(t); g.strokeStyle = open ? '#d9c38f' : 'rgba(80,80,80,.6)';
    g.beginPath(); g.moveTo(a.x - ox, a.y - oy); g.lineTo(b.x - ox, b.y - oy); g.stroke();
  }
  g.setLineDash([]);
  g.fillStyle = '#2a2420'; g.beginPath(); g.arc(W.capital.x - ox, W.capital.y - oy, W.capital.radius, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8d7a8'; g.font = '14px sans-serif';
  for (const p of Object.values(CAPITAL_PLACES_V225)) { g.fillRect(p.x - ox - 6, p.y - oy - 6, 12, 12); g.fillText(p.label, p.x - ox + 10, p.y - oy + 4); }
  for (const r of OPEN_REGIONS_V225) { g.strokeStyle = '#f2e3b3'; g.lineWidth = 3; g.strokeRect(r.gate.x - ox - 40, r.gate.y - oy - 40, 80, 80); g.fillText('Porte · ' + r.name, r.gate.x - ox - 40, r.gate.y - oy - 50); }
  const cx0 = Math.floor(ox / W.cell) - 1, cy0 = Math.floor(oy / W.cell) - 1;
  g.fillStyle = '#1c1a18';
  for (let cx = cx0; cx < cx0 + cw / W.cell + 3; cx++) for (let cy = cy0; cy < cy0 + ch / W.cell + 3; cy++)
    for (const o of obstaclesInCellV225(cx, cy)) { g.beginPath(); g.arc(o.x - ox, o.y - oy, o.r, 0, Math.PI * 2); g.fill(); }
  for (const h of OPEN_HERDS_V225) {
    if (s.hound?.down.includes(h.id)) continue;
    const p = herdPositionV225(h, s.tick, s.hound?.driven[h.id] ?? null);
    g.fillStyle = s.hound?.marked === h.id ? '#ffcf4a' : '#d8d1c0';
    for (let i = 0; i < h.count; i++) { g.beginPath(); g.ellipse(p.x - ox + (i % 3) * 22, p.y - oy + Math.floor(i / 3) * 18, 9, 6, 0, 0, Math.PI * 2); g.fill(); }
  }
  for (const c of s.companions) { g.fillStyle = c.kind === 'hound' ? '#c2733e' : '#7fb0a6'; g.beginPath(); g.arc(c.x - ox, c.y - oy, c.kind === 'hound' ? 8 : 11, 0, Math.PI * 2); g.fill(); }
  for (const v of OPEN_CONVOYS_V225) if (s.convoy?.id === v.id) {
    const p = s.convoy.loaded ? v.to : v.from; g.strokeStyle = '#ffcf4a'; g.lineWidth = 4; g.beginPath(); g.arc(p.x - ox, p.y - oy, 60, 0, Math.PI * 2); g.stroke();
  }
  g.save(); g.translate(cw / 2, ch / 2); g.rotate(s.heading);
  g.fillStyle = '#e6e2d6'; g.beginPath(); g.moveTo(26, 0); g.lineTo(-18, 14); g.lineTo(-12, 0); g.lineTo(-18, -14); g.closePath(); g.fill(); g.restore();
  // Mini-carte.
  const mw = 180, mh = 135; g.globalAlpha = .9; g.drawImage(biomeMap(), cw - mw - 10, 10, mw, mh); g.globalAlpha = 1;
  g.strokeStyle = '#000'; g.strokeRect(cw - mw - 10, 10, mw, mh);
  g.fillStyle = '#fff'; g.fillRect(cw - mw - 10 + s.x / W.width * mw - 2, 10 + s.y / W.height * mh - 2, 4, 4);
}
