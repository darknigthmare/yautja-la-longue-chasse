/** V243 · Read-only presentation of regional investigations.
 * Every marker and examination pad uses the site's runtime position. Existing
 * sprites form small, non-blocking assemblies behind that clear approach.
 */
import { huntDiscoverySitesV243, huntDiscoverySiteViewV243, type HuntContentStateV243,
  type HuntDiscoverySiteV243 } from './systems/homeworldHuntDiscoveryV243';
import { eliteZoneV242 } from './systems/homeworldEliteZonesV242';
import { instanceAssetImageV241 } from './homeworldInstanceAssetsV241';
import type { HuntDrawCommandV242 } from './homeworldHuntRendererV242';
import type { HuntPointV242 } from './systems/homeworldHuntsV242';

export interface HuntDiscoveryArtPartV243 extends HuntPointV242 {
  id: string; src: string; width: number; pivotX: number; pivotY: number;
}
export interface HuntDiscoveryRenderContextV243 {
  content: HuntContentStateV243; zoneId: string;
  project: (point: HuntPointV242) => HuntPointV242; zoom: number;
  player?: HuntPointV242; viewport?: { width: number; height: number };
  image?: (src: string) => HTMLImageElement | null; reducedMotion?: boolean;
}
export interface HuntDiscoveryRenderStatsV243 { visibleSites: number; nativeParts: number; examining: number }
const ROOT = '/game/homeworld/traversal-v231/';
const STELE = '/game/homeworld/instances-v241/memory-stele.webp';
const BRAZIER = '/game/homeworld/instances-v241/brazier.webp';
const TAU = Math.PI * 2;
const colors = { available: '#b7e5df', examining: '#f5db9d', completed: '#b9daa6', locked: '#a8adb1' } as const;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** These are placements of existing whole sprites, not new or recolored art. */
export function huntDiscoveryAssemblyV243(site: HuntDiscoverySiteV243): readonly HuntDiscoveryArtPartV243[] {
  const zone = eliteZoneV242(site.zoneId); if (!zone) return [];
  const part = (id: string, src: string, dx: number, dy: number, width: number, pivotY = .9): HuntDiscoveryArtPartV243 =>
    ({ id: site.id + '-' + id, src, x: site.x + dx, y: site.y + dy, width, pivotX: .5, pivotY });
  if (site.propRole === 'cache') return [
    part('shelter', zone.waystationAsset, -74, -98, 210, .9),
    part('lamp', BRAZIER, 68, -34, 43),
    part('sign', ROOT + 'ceremonial-waystone.webp', 112, -94, 66),
    part('regional', zone.detailAsset, -158, -65, 75),
  ];
  if (site.propRole === 'mechanism') return [
    part('memory', STELE, 0, -72, 112, .93),
    part('left', ROOT + 'ceremonial-waystone.webp', -82, -42, 63),
    part('right', ROOT + 'ceremonial-waystone.webp', 83, -45, 59),
    part('regional', zone.detailAsset, 140, -112, 90),
  ];
  if (site.propRole === 'survey') return [
    part('marker', STELE, 40, -62, 96, .93),
    part('lamp', BRAZIER, -55, -36, 44),
    part('regional', zone.detailAsset, -121, -96, 123),
  ];
  return [
    part('regional-back', zone.detailAsset, -78, -90, 126),
    part('regional-side', zone.detailAsset, 112, -38, 73),
    part('marker', ROOT + 'ceremonial-waystone.webp', 49, -77, 62),
  ];
}

/** A pure inspection API for QA: it neither starts a load nor changes progress. */
export function huntDiscoveryPresentationV243(content: HuntContentStateV243, zoneId: string) {
  return huntDiscoverySitesV243(zoneId).map(site => {
    const view = huntDiscoverySiteViewV243(content, site);
    return { id: site.id, zoneId: site.zoneId, x: site.x, y: site.y, label: site.label, stageId: site.stageId,
      propRole: site.propRole, status: view.status, reported: view.reported,
      ticks: view.ticks, totalTicks: view.totalTicks, parts: huntDiscoveryAssemblyV243(site) };
  });
}

function glyph(g: CanvasRenderingContext2D, kind: HuntDiscoverySiteV243['propRole'], p: HuntPointV242, size: number) {
  g.beginPath();
  if (kind === 'tracks') {
    for (const dx of [-.5, 0, .5]) { g.moveTo(p.x + dx * size, p.y + size * .5); g.lineTo(p.x + dx * size + size * .22, p.y - size * .5); }
  } else if (kind === 'cache') {
    g.rect(p.x - size * .6, p.y - size * .45, size * 1.2, size * .9);
    g.moveTo(p.x - size * .6, p.y - size * .1); g.lineTo(p.x + size * .6, p.y - size * .1);
  } else if (kind === 'mechanism') {
    g.arc(p.x, p.y, size * .4, 0, TAU);
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      g.moveTo(p.x + Math.cos(angle) * size * .45, p.y + Math.sin(angle) * size * .45);
      g.lineTo(p.x + Math.cos(angle) * size * .8, p.y + Math.sin(angle) * size * .8);
    }
  } else {
    g.moveTo(p.x - size * .55, p.y + size * .65); g.lineTo(p.x - size * .55, p.y - size * .65);
    for (const y of [-.5, 0, .5]) { g.moveTo(p.x - size * .2, p.y + size * y); g.lineTo(p.x + size * .6, p.y + size * y); }
  }
  g.stroke();
}
function caption(g: CanvasRenderingContext2D, value: string, p: HuntPointV242, color: string) {
  g.save(); g.font = '600 12px sans-serif'; g.textAlign = 'center'; g.lineWidth = 3;
  g.strokeStyle = '#07120fee'; g.strokeText(value, p.x, p.y); g.fillStyle = color; g.fillText(value, p.x, p.y); g.restore();
}
function inView(p: HuntPointV242, context: HuntDiscoveryRenderContextV243): boolean {
  if (!context.viewport) return true;
  const screen = context.project(p), margin = 310 * context.zoom;
  return screen.x >= -margin && screen.x <= context.viewport.width + margin && screen.y >= -margin && screen.y <= context.viewport.height + margin;
}

/** Call after the ground and before the shared scene depth sort. */
export function enqueueHuntDiscoveryV243(g: CanvasRenderingContext2D, context: HuntDiscoveryRenderContextV243,
  queue: HuntDrawCommandV242[]): HuntDiscoveryRenderStatsV243 {
  const stats: HuntDiscoveryRenderStatsV243 = { visibleSites: 0, nativeParts: 0, examining: 0 };
  if (context.content.version !== 243 || !Number.isFinite(context.zoom) || context.zoom <= 0) return stats;
  const image = context.image ?? instanceAssetImageV241;
  for (const view of huntDiscoveryPresentationV243(context.content, context.zoneId)) {
    if (!inView(view, context)) continue;
    stats.visibleSites++;
    const p = context.project(view), color = colors[view.status];
    g.save(); g.strokeStyle = color; g.lineWidth = 1.6; g.globalAlpha = view.status === 'locked' ? .55 : .8;
    if (view.status === 'locked') g.setLineDash([3, 5]);
    g.beginPath(); g.ellipse(p.x, p.y, 29 * context.zoom, 23.2 * context.zoom, 0, 0, TAU); g.stroke();
    g.setLineDash([]); glyph(g, view.propRole, p, 11 * context.zoom);
    if (view.status === 'examining') {
      stats.examining++;
      g.lineWidth = 3; g.globalAlpha = 1; g.beginPath();
      g.ellipse(p.x, p.y, 35 * context.zoom, 28 * context.zoom, 0, -Math.PI / 2,
        -Math.PI / 2 + TAU * clamp(view.ticks / Math.max(1, view.totalTicks), 0, 1)); g.stroke();
    }
    g.restore();
    for (const part of view.parts) queue.push({ depth: part.y, draw: () => {
      const picture = image(part.src); if (!picture || picture.naturalWidth <= 0 || picture.naturalHeight <= 0) return;
      const at = context.project(part), width = part.width * context.zoom, height = width * picture.naturalHeight / picture.naturalWidth;
      g.save(); g.drawImage(picture, at.x - width * part.pivotX, at.y - height * part.pivotY, width, height); g.restore(); stats.nativeParts++;
    } });
    if (context.player && Math.hypot(context.player.x - view.x, context.player.y - view.y) <= 460) queue.push({ depth: view.y + 2, draw: () => {
      caption(g, view.label, { x: p.x, y: p.y + 48 * context.zoom }, color);
      if (view.status === 'completed') caption(g, view.reported ? 'Fragment consigné' : 'Fragment relevé · à rapporter', { x: p.x, y: p.y + 66 * context.zoom }, color);
    } });
  }
  return stats;
}

/** Round evidence marks differ from the diamond-shaped combat encounters. */
export function paintHuntDiscoveryMapMarkersV243(g: CanvasRenderingContext2D,
  context: Pick<HuntDiscoveryRenderContextV243, 'content' | 'zoneId' | 'project'>, compact = false): void {
  if (context.content.version !== 243) return;
  g.save();
  for (const view of huntDiscoveryPresentationV243(context.content, context.zoneId)) {
    const p = context.project(view), radius = compact ? 4 : 9;
    g.setLineDash(view.status === 'locked' ? [2, 2] : []); g.lineWidth = view.status === 'examining' ? 2.5 : 1.7;
    g.beginPath(); g.arc(p.x, p.y, radius, 0, TAU); g.fillStyle = '#0c211f'; g.fill(); g.strokeStyle = colors[view.status]; g.stroke(); g.setLineDash([]);
    if (!compact) { glyph(g, view.propRole, p, 7); caption(g, view.label, { x: p.x, y: p.y + 23 }, colors[view.status]); }
    if (view.reported) { g.beginPath(); g.arc(p.x + radius, p.y - radius, compact ? 1.7 : 3, 0, TAU); g.fillStyle = '#d7e5bc'; g.fill(); }
  }
  g.restore();
}
