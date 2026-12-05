/** Biomask/navigation glyphs share the simulation's exact interaction points.
 * These are interface markers, not new creature or environment illustrations. */
import type { OpenWorldStateV225, Vec } from './systems/homeworldOpenWorldV225';
import { questSitesForWorldV244 } from './systems/homeworldQuestsV244';

function glyph(g: CanvasRenderingContext2D, point: Vec, radius: number, kind: string, known: boolean) {
  g.save(); g.translate(point.x, point.y); g.lineWidth = Math.max(1.2, radius * .14);
  g.strokeStyle = kind === 'hunt' ? '#e5a292' : kind === 'choose' ? '#e4c283' : known ? '#c1e0c3' : '#9eb6ab';
  g.fillStyle = '#0c1b18d9'; g.beginPath();
  if (kind === 'choose') {
    for (let i = 0; i < 6; i++) { const angle = Math.PI / 3 * i - Math.PI / 2; const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
      if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath();
  } else { g.moveTo(0, -radius); g.lineTo(radius, 0); g.lineTo(0, radius); g.lineTo(-radius, 0); g.closePath(); }
  g.fill(); g.stroke();
  g.beginPath();
  if (kind === 'hunt') { g.moveTo(-radius * .35, -radius * .4); g.lineTo(radius * .35, radius * .4); g.moveTo(radius * .35, -radius * .4); g.lineTo(-radius * .35, radius * .4); }
  else if (kind === 'return') { g.moveTo(-radius * .4, 0); g.lineTo(-radius * .05, radius * .3); g.lineTo(radius * .4, -radius * .35); }
  else { g.moveTo(0, -radius * .37); g.lineTo(0, radius * .1); g.moveTo(0, radius * .32); g.lineTo(0, radius * .4); }
  g.stroke(); g.restore();
}

export function paintQuestWorldMarkersV244(g: CanvasRenderingContext2D, state: OpenWorldStateV225,
  project: (point: Vec) => Vec, zoom: number, viewport: { width: number; height: number }): number {
  if (state.questVersion !== 244) return 0;
  let visible = 0;
  for (const site of questSitesForWorldV244(state)) {
    const distance = Math.hypot(site.x - state.x, site.y - state.y);
    if (!site.discovered && distance > 720) continue;
    const p = project(site);
    if (p.x < -70 || p.y < -70 || p.x > viewport.width + 70 || p.y > viewport.height + 70) continue;
    visible++;
    g.save();
    g.strokeStyle = site.activity === 'hunt' ? '#e4a393a0' : '#b9ceb38c'; g.lineWidth = Math.max(1, zoom * 1.4);
    g.setLineDash(site.discovered ? [] : [5 * zoom, 6 * zoom]);
    g.beginPath(); g.ellipse(p.x, p.y, 37 * zoom, 19 * zoom, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    glyph(g, { x: p.x, y: p.y - 35 * zoom }, Math.max(8, 11 * zoom), site.activity, site.discovered);
    if (distance < 330) {
      g.font = `500 ${Math.max(11, 12 * zoom)}px system-ui`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#06120fee'; g.fillStyle = '#e5dfc2';
      const label = site.label.length > 48 ? site.label.slice(0, 46) + '…' : site.label;
      g.strokeText(label, p.x, p.y + 42 * zoom); g.fillText(label, p.x, p.y + 42 * zoom);
    }
    g.restore();
  }
  return visible;
}

export function paintQuestMapMarkersV244(g: CanvasRenderingContext2D, state: OpenWorldStateV225,
  project: (point: Vec) => Vec, compact: boolean): void {
  if (state.questVersion !== 244) return;
  for (const site of questSitesForWorldV244(state)) {
    if (!site.discovered && Math.hypot(site.x - state.x, site.y - state.y) > 720) continue;
    glyph(g, project(site), compact ? 3.2 : 6, site.activity, site.discovered);
  }
}
