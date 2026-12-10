/** Biomask/navigation glyphs share the simulation's exact interaction points.
 * These are interface markers, not new creature or environment illustrations. */
import type { OpenWorldStateV225, Vec } from './systems/homeworldOpenWorldV225';
import { questSitesForWorldV245, questContactsForWorldV245 } from './systems/homeworldQuestsV245';
import { homeworldNpcVariantV115 } from './systems/homeworldNpcCastingV115';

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
  else if (kind === 'return' || kind === 'talk') { g.moveTo(-radius * .4, 0); g.lineTo(-radius * .05, radius * .3); g.lineTo(radius * .4, -radius * .35); }
  else { g.moveTo(0, -radius * .37); g.lineTo(0, radius * .1); g.moveTo(0, radius * .32); g.lineTo(0, radius * .4); }
  g.stroke(); g.restore();
}

export function paintQuestWorldMarkersV245(g: CanvasRenderingContext2D, state: OpenWorldStateV225,
  project: (point: Vec) => Vec, zoom: number, viewport: { width: number; height: number }): number {
  if (state.questVersion !== 245) return 0;
  let visible = 0;
  for (const site of questSitesForWorldV245(state)) {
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

export function paintQuestMapMarkersV245(g: CanvasRenderingContext2D, state: OpenWorldStateV225,
  project: (point: Vec) => Vec, compact: boolean): void {
  if (state.questVersion !== 245) return;
  for (const site of questSitesForWorldV245(state)) {
    if (!site.discovered && Math.hypot(site.x - state.x, site.y - state.y) > 720) continue;
    glyph(g, project(site), compact ? 3.2 : 6, site.activity, site.discovered);
  }
}


const contactImages = new Map<string, HTMLImageElement>();
/** The existing adult NPC art keeps its authored pixels, alpha bounds and foot
 * pivot. These are explicitly static poses, not newly authored animation. */
function contactImage(src: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let image = contactImages.get(src);
  if (!image) {
    if (contactImages.size >= 16) contactImages.delete(contactImages.keys().next().value!);
    image = new Image(); image.decoding = 'async'; image.src = src; contactImages.set(src, image);
  } else { contactImages.delete(src); contactImages.set(src, image); }
  return image.complete && image.naturalWidth > 0 ? image : null;
}
export function releaseQuestContactAssetsV245(): void { contactImages.clear(); }
export function enqueueQuestContactsV245(g: CanvasRenderingContext2D, state: OpenWorldStateV225,
  project: (point: Vec) => Vec, zoom: number, viewport: { width: number; height: number },
  queue: { depth: number; draw: () => void }[]): { visible: number; rendered: number; sources: string[] } {
  const stats = { visible: 0, rendered: 0, sources: [] as string[] };
  for (const contact of questContactsForWorldV245(state)) {
    const p = project(contact);
    if (p.x < -90 || p.x > viewport.width + 90 || p.y < -100 || p.y > viewport.height + 160) continue;
    stats.visible++;
    const variant = homeworldNpcVariantV115('quest-v245:' + contact.id, contact.visualRole);
    if (!variant) continue;
    const image = contactImage(variant.src);
    if (!image) continue;
    queue.push({ depth: contact.y, draw: () => {
      const scale = variant.heightWorld * zoom / variant.alphaBounds.height;
      g.save(); g.globalAlpha = .28; g.fillStyle = '#010705';
      g.beginPath(); g.ellipse(p.x, p.y + 2 * zoom, 19 * zoom, 8 * zoom, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.drawImage(image, p.x - variant.pivot.x * scale, p.y - variant.pivot.y * scale,
        variant.sourceWidth * scale, variant.sourceHeight * scale); g.restore();
      stats.rendered++; stats.sources.push(variant.src);
    } });
  }
  return stats;
}
