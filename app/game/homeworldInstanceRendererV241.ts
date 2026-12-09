import { paintQuestWorldMarkersV244, paintQuestMapMarkersV244 } from './homeworldQuestRendererV244';
import { paintQuestWorldMarkersV245, paintQuestMapMarkersV245, enqueueQuestContactsV245 } from './homeworldQuestRendererV245';
/** V241 · Local maps and cutaway rooms use the simulation's floor union and obstacles. */
import type { OpenWorldStateV225, Vec } from './systems/homeworldOpenWorldV225';
import {
  activeInstanceZoneV241, instanceCollisionV241, instanceInteractionV241,
  type InstanceFloorV241, type InstancePortalV241, type InstanceZoneV241,
} from './systems/homeworldInstancesV241';
import { INSTANCE_ART_ROOT_V241, INSTANCE_GROUND_TEXTURES_V241, instanceAssetImageV241, instanceAssetsStateV241 } from './homeworldInstanceAssetsV241';
import instanceArt from './data/homeworldInstanceArtV241.json';
import { enqueueHuntsV242, paintHuntMapMarkersV242 } from './homeworldHuntRendererV242';
import { traversalEliteWaypointAtMapV242 } from './homeworldEliteRendererV242';

export interface TraversalInstanceWaypointV241 extends Vec {
  label: string; zoneId: string; portalId?: string; featureId?: string;
}
export interface TraversalInstanceViewV241 {
  zoneId: string;
  waypoint?: (Vec & { label: string }) | null;
  route?: readonly Vec[];
}
type Bounds = Vec & { width: number; height: number };
type Segment = { a: Vec; b: Vec; normal: Vec };
const finite = (p: Vec) => Number.isFinite(p.x) && Number.isFinite(p.y);
const inside = (p: Vec, b: Bounds, margin = 0) => p.x >= b.x - margin && p.x <= b.x + b.width + margin && p.y >= b.y - margin && p.y <= b.y + b.height + margin;
const segmentBounds = (s: Segment): Bounds => ({ x: Math.min(s.a.x, s.b.x), y: Math.min(s.a.y, s.b.y), width: Math.abs(s.b.x - s.a.x), height: Math.abs(s.b.y - s.a.y) });
const overlaps = (a: Bounds, b: Bounds, margin = 0) => a.x <= b.x + b.width + margin && a.x + a.width >= b.x - margin && a.y <= b.y + b.height + margin && a.y + a.height >= b.y - margin;
const boundaries = new WeakMap<readonly InstanceFloorV241[], readonly Segment[]>();
/** Remove internal room/corridor edges. The visual wall cannot close an open collision seam. */
export function instanceBoundarySegmentsV241(floors: readonly InstanceFloorV241[]): readonly Segment[] {
  const cached = boundaries.get(floors); if (cached) return cached;
  const xs = [...new Set(floors.flatMap(f => [f.x, f.x + f.width]))].sort((a, b) => a - b);
  const ys = [...new Set(floors.flatMap(f => [f.y, f.y + f.height]))].sort((a, b) => a - b);
  const occupied = (x: number, y: number) => x >= 0 && x < xs.length - 1 && y >= 0 && y < ys.length - 1 && floors.some(f =>
    (xs[x] + xs[x + 1]) / 2 > f.x && (xs[x] + xs[x + 1]) / 2 < f.x + f.width &&
    (ys[y] + ys[y + 1]) / 2 > f.y && (ys[y] + ys[y + 1]) / 2 < f.y + f.height);
  const raw: Segment[] = [];
  for (let x = 0; x < xs.length - 1; x++) for (let y = 0; y < ys.length - 1; y++) {
    if (!occupied(x, y)) continue;
    if (!occupied(x, y - 1)) raw.push({ a: { x: xs[x], y: ys[y] }, b: { x: xs[x + 1], y: ys[y] }, normal: { x: 0, y: -1 } });
    if (!occupied(x, y + 1)) raw.push({ a: { x: xs[x], y: ys[y + 1] }, b: { x: xs[x + 1], y: ys[y + 1] }, normal: { x: 0, y: 1 } });
    if (!occupied(x - 1, y)) raw.push({ a: { x: xs[x], y: ys[y] }, b: { x: xs[x], y: ys[y + 1] }, normal: { x: -1, y: 0 } });
    if (!occupied(x + 1, y)) raw.push({ a: { x: xs[x + 1], y: ys[y] }, b: { x: xs[x + 1], y: ys[y + 1] }, normal: { x: 1, y: 0 } });
  }
  const groups = new Map<string, Segment[]>();
  for (const edge of raw) {
    const key = `${edge.normal.x}:${edge.normal.y}:${edge.normal.x ? edge.a.x : edge.a.y}`;
    const list = groups.get(key) ?? []; list.push(edge); groups.set(key, list);
  }
  const merged: Segment[] = [];
  for (const group of groups.values()) {
    group.sort((a, b) => a.normal.x ? a.a.y - b.a.y : a.a.x - b.a.x);
    let current: Segment | null = null;
    for (const edge of group) {
      if (current && current.b.x === edge.a.x && current.b.y === edge.a.y) current.b = edge.b;
      else { current = { ...edge }; merged.push(current); }
    }
  }
  const result = Object.freeze(merged.map(s => Object.freeze(s))); boundaries.set(floors, result); return result;
}
function path(g: CanvasRenderingContext2D, points: readonly Vec[], project: (p: Vec) => Vec, close = true) {
  if (!points.length) return;
  g.beginPath(); points.forEach((point, index) => { const p = project(point); if (index) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); });
  if (close) g.closePath();
}
const corners = (f: Bounds): readonly Vec[] => [f, { x: f.x + f.width, y: f.y }, { x: f.x + f.width, y: f.y + f.height }, { x: f.x, y: f.y + f.height }];
function text(g: CanvasRenderingContext2D, value: string, p: Vec, size = 14, color = '#eadab6') {
  g.save(); g.font = `500 ${Math.max(12, size)}px sans-serif`; g.textAlign = 'center'; g.lineWidth = 4;
  g.strokeStyle = '#091210ed'; g.strokeText(value, p.x, p.y); g.fillStyle = color; g.fillText(value, p.x, p.y); g.restore();
}
function asset(g: CanvasRenderingContext2D, id: string, point: Vec, width: number, alpha = 1): boolean {
  const definition = instanceArt.assets[id as keyof typeof instanceArt.assets];
  const image = instanceAssetImageV241(definition?.src ?? INSTANCE_ART_ROOT_V241 + id + '.webp');
  if (!image) return false;
  const height = width * image.naturalHeight / image.naturalWidth;
  g.save(); g.globalAlpha = alpha;
  g.drawImage(image, point.x - width * (definition?.pivotX ?? .5), point.y - height * (definition?.pivotY ?? .86), width, height);
  g.restore(); return true;
}
function light(g: CanvasRenderingContext2D, p: Vec, radius: number, color: string) {
  const glow = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
  glow.addColorStop(0, color + '42'); glow.addColorStop(1, color + '00');
  g.save(); g.fillStyle = glow; g.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2); g.restore();
}
export function instanceMapTransformV241(zone: InstanceZoneV241, width: number, height: number, compact = false) {
  const padding = compact ? 7 : 28;
  const scale = Math.max(.001, Math.min(Math.max(1, width - 2 * padding) / zone.width, Math.max(1, height - 2 * padding - (compact ? 0 : 28)) / zone.height));
  return { scale, x: (width - zone.width * scale) / 2, y: (height - (compact ? 0 : 28) - zone.height * scale) / 2 };
}
export function traversalInstanceWaypointAtMapV241(s: OpenWorldStateV225, nx: number, ny: number, width = 960, height = 720): TraversalInstanceWaypointV241 | null {
  const zone = activeInstanceZoneV241(s);
  if (!zone || ![nx, ny, width, height].every(Number.isFinite) || nx < 0 || nx > 1 || ny < 0 || ny > 1 || width <= 0 || height <= 0) return null;
  if (zone.kind === 'elite-wilds') return traversalEliteWaypointAtMapV242(s, nx, ny, width, height);
  const transform = instanceMapTransformV241(zone, width, height);
  const point = { x: (nx * width - transform.x) / transform.scale, y: (ny * height - transform.y) / transform.scale };
  const markers = [...zone.portals.map(portal => ({ ...portal, portalId: portal.id, featureId: undefined })),
    ...zone.features.map(feature => ({ ...feature, featureId: feature.id, portalId: undefined }))]
    .map(marker => ({ marker, distance: Math.hypot(marker.x - point.x, marker.y - point.y) * transform.scale }))
    .filter(item => item.distance <= 18).sort((a, b) => a.distance - b.distance);
  if (markers.length) { const marker = markers[0].marker; return { x: marker.x, y: marker.y, label: marker.label, zoneId: zone.id,
    ...(marker.portalId ? { portalId: marker.portalId } : {}), ...(marker.featureId ? { featureId: marker.featureId } : {}) }; }
  return instanceCollisionV241(zone, point, 10) ? null : { ...point, zoneId: zone.id, label: 'Repère dans ' + zone.label };
}
function validView(zone: InstanceZoneV241, view?: TraversalInstanceViewV241 | null): TraversalInstanceViewV241 | null {
  return view?.zoneId === zone.id ? view : null;
}
function portalSymbol(g: CanvasRenderingContext2D, portal: InstancePortalV241, p: Vec, radius: number) {
  g.save(); g.lineWidth = 1.5; g.strokeStyle = portal.kind === 'exit' ? '#bde3c4' : '#ddc69b';
  g.fillStyle = '#14231ff0';
  if (portal.kind === 'stairs-up' || portal.kind === 'stairs-down') {
    g.beginPath(); g.moveTo(p.x - radius, p.y + radius); g.lineTo(p.x - radius, p.y + radius / 3);
    g.lineTo(p.x - radius / 3, p.y + radius / 3); g.lineTo(p.x - radius / 3, p.y - radius / 3);
    g.lineTo(p.x + radius / 3, p.y - radius / 3); g.lineTo(p.x + radius / 3, p.y - radius); g.lineTo(p.x + radius, p.y - radius); g.stroke();
  } else { g.beginPath(); g.rect(p.x - radius * .7, p.y - radius, radius * 1.4, radius * 2); g.fill(); g.stroke(); }
  g.restore();
}
/** Same local projection serves the full atlas and minimap; no exterior atlas bitmap is requested. */
export function paintInstanceMapV241(g: CanvasRenderingContext2D, bounds: Bounds, s: OpenWorldStateV225, zone: InstanceZoneV241,
  compact: boolean, requested?: TraversalInstanceViewV241 | null): void {
  const view = validView(zone, requested), transform = instanceMapTransformV241(zone, bounds.width, bounds.height, compact);
  const project = (point: Vec) => ({ x: bounds.x + transform.x + point.x * transform.scale, y: bounds.y + transform.y + point.y * transform.scale });
  g.save(); g.fillStyle = '#09130fef'; g.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  g.strokeStyle = '#b8a67d'; g.lineWidth = 1; g.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
  g.beginPath(); g.rect(bounds.x, bounds.y, bounds.width, bounds.height); g.clip();
  for (const floor of zone.floors) { path(g, corners(floor), project); g.fillStyle = floor.kind === 'bridge' ? '#9c8b69' : '#4a5d50'; g.fill(); }
  g.strokeStyle = '#c9bea0'; g.lineWidth = compact ? 1 : 2;
  for (const edge of instanceBoundarySegmentsV241(zone.floors)) { path(g, [edge.a, edge.b], project, false); g.stroke(); }
  for (const obstacle of zone.obstacles) { const p = project(obstacle); g.fillStyle = '#1b2921'; g.beginPath(); g.arc(p.x, p.y, Math.max(2, obstacle.radius * transform.scale), 0, Math.PI * 2); g.fill(); }
  const route = view?.route?.filter(finite) ?? [];
  if (route.length > 1) { path(g, route, project, false); g.strokeStyle = '#13261e'; g.lineWidth = compact ? 4 : 7; g.lineJoin = 'round'; g.stroke(); g.strokeStyle = '#eed6a0'; g.lineWidth = compact ? 2 : 3; g.stroke(); }
  for (const portal of zone.portals) {
    const p = project(portal); portalSymbol(g, portal, p, compact ? 4 : 7);
    if (!compact) text(g, portal.kind === 'stairs-down' ? 'Niveau inférieur' : portal.kind === 'stairs-up' ? 'Niveau supérieur' : portal.kind === 'exit' ? 'Sortie' : 'Accueil du clan', { x: p.x, y: p.y - 14 }, 12);
  }
  for (const feature of zone.features) {
    const p = project(feature), used = feature.kind === 'rest' ? s.instancesV241?.restedZones.includes(zone.id) : s.instancesV241?.recordedFeatures.includes(feature.id);
    g.strokeStyle = used ? '#d9c086' : '#b5c3b0'; g.fillStyle = used ? '#d9c086' : '#162a21';
    g.beginPath(); g.arc(p.x, p.y, compact ? 2.8 : 5, 0, Math.PI * 2); g.fill(); g.stroke();
    if (!compact) text(g, feature.kind === 'rest' ? 'Halte abritée' : 'Mémoire', { x: p.x, y: p.y + 21 }, 12);
  }
  if (view?.waypoint && finite(view.waypoint)) {
    const p = project(view.waypoint); g.strokeStyle = '#f1d59a'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, compact ? 6 : 11, 0, Math.PI * 2); g.stroke();
  }
  paintQuestMapMarkersV244(g, s, project, compact);
  paintQuestMapMarkersV245(g, s, project, compact);
  if (s.huntsVersion === 242 && s.huntsV242) paintHuntMapMarkersV242(g, { hunts: s.huntsV242, zoneId: zone.id, project }, compact);
  const player = project(s); g.translate(player.x, player.y); g.rotate(s.heading); g.fillStyle = '#f6e8bb';
  g.beginPath(); g.moveTo(compact ? 6 : 10, 0); g.lineTo(compact ? -4 : -7, compact ? 3 : 6); g.lineTo(compact ? -4 : -7, compact ? -3 : -6); g.closePath(); g.fill(); g.restore();
  if (!compact) text(g, zone.label, { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height - 15 }, 14);
}
export function drawInstanceWorldV241(canvas: HTMLCanvasElement, s: OpenWorldStateV225, zone: InstanceZoneV241,
  requested: TraversalInstanceViewV241 | null | undefined, options: { zoom?: number; reducedMotion?: boolean },
  drawPlayer: (g: CanvasRenderingContext2D, p: Vec, zoom: number) => void): void {
  const g = canvas.getContext('2d'); if (!g) return;
  const cw = canvas.width, ch = canvas.height, view = validView(zone, requested);
  const zoom = Math.max(.4, Math.min(1.7, options.zoom ?? 1)) * cw / Math.max(760, Math.min(1440, cw * 1.15));
  const project = (p: Vec, elevation = 0) => ({ x: (p.x - s.x) * zoom + cw * .5, y: (p.y - s.y) * zoom * .8 - elevation * zoom + ch * .56 });
  const bounds = { x: s.x - cw / zoom * .55, y: s.y - ch / zoom, width: cw / zoom * 1.1, height: ch / zoom * 2 };
  g.clearRect(0, 0, cw, ch); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.fillStyle = '#0c1211'; g.fillRect(0, 0, cw, ch);
  const cave = zone.kind === 'cave', floorId = cave ? 'cavern-floor' : 'basalt-plinth';
  const floorImage = instanceAssetImageV241(cave ? INSTANCE_GROUND_TEXTURES_V241.cave : INSTANCE_GROUND_TEXTURES_V241.clan);
  const floorPattern = floorImage ? g.createPattern(floorImage, 'repeat') : null;
  if (floorPattern && floorImage) {
    const origin = project({ x: 0, y: 0 }), unit = cave ? 310 : 360;
    floorPattern.setTransform(new DOMMatrix([unit * zoom / floorImage.naturalWidth, 0, 0, unit * zoom * .8 / floorImage.naturalHeight, origin.x, origin.y]));
  }
  for (const floor of zone.floors) {
    if (!overlaps(floor, bounds)) continue;
    path(g, corners(floor), p => project(p)); g.fillStyle = zone.palette.ground; g.fill();
    if (floorPattern) { g.fillStyle = floorPattern; g.fill(); }
    if (floor.kind === 'bridge') {
      const step = 160;
      for (let x = floor.x + step / 2; x < floor.x + floor.width; x += step) {
        const p = { x, y: floor.y + floor.height / 2 }; if (inside(p, bounds, 180)) asset(g, 'stone-bridge', project(p), step * 1.3 * zoom);
      }
    }
  }
  // Isolated slabs belong at thresholds and resting places; they never tile the whole room.
  for (const marker of [...zone.portals, ...zone.features.filter(feature => feature.kind === 'rest')])
    if (inside(marker, bounds, 300)) asset(g, floorId, project(marker), (cave ? 350 : 320) * zoom);
  const queue: { depth: number; draw: () => void }[] = [];
  let visiblePieces = 0, renderedPieces = 0;
  const piece = (id: string, p: Vec, width: number, alpha = 1, depth = p.y, elevationOffset = 0) => {
    if (!inside(p, bounds, width)) return;
    visiblePieces++; queue.push({ depth, draw: () => { if (asset(g, id, project(p, elevationOffset * .6), width * zoom, alpha)) renderedPieces++; } });
  };
  for (const edge of instanceBoundarySegmentsV241(zone.floors)) {
    if (!overlaps(segmentBounds(edge), bounds, 150)) continue;
    const low = project(edge.a), high = project(edge.b), height = cave ? 105 : 142;
    // A wall running north/south has one screen X at its foot. Give its crest
    // thickness towards the void; lifting that same line alone has zero area.
    const crestA = project({ x: edge.a.x + edge.normal.x * 65, y: edge.a.y }, height);
    const crestB = project({ x: edge.b.x + edge.normal.x * 65, y: edge.b.y }, height);
    const foreground = edge.normal.y > 0 && edge.a.y > s.y && edge.a.y - s.y < 240 && s.x > edge.a.x - 100 && s.x < edge.b.x + 100;
    queue.push({ depth: Math.max(edge.a.y, edge.b.y), draw: () => {
      g.save(); g.globalAlpha = foreground ? .34 : 1;
      path(g, [low, high, crestB, crestA], p => p);
      g.fillStyle = zone.palette.wall; g.fill(); g.strokeStyle = zone.palette.accent + '54'; g.lineWidth = 2; g.stroke(); g.restore();
    } });
    const length = Math.hypot(edge.b.x - edge.a.x, edge.b.y - edge.a.y);
    // Keep source scale fixed while overlapping its opaque rock coverage. In
    // particular, a wide cave module is shorter vertically than it is wide.
    const width = cave ? 250 : 276, spacing = cave ? edge.normal.x ? 125 : 185 : 210;
    const pieces = Math.max(1, Math.ceil(length / spacing));
    for (let i = 0; i < pieces; i++) {
      const f = (i + .5) / pieces;
      const p = { x: edge.a.x + (edge.b.x - edge.a.x) * f, y: edge.a.y + (edge.b.y - edge.a.y) * f };
      // Stone strips stand outside the walkable union and never replace its collision shape.
      const offset = { x: p.x + edge.normal.x * 32, y: p.y + edge.normal.y * 30 };
      const fade = offset.y > s.y && offset.y - s.y < 230 && Math.abs(offset.x - s.x) < 140 ? .34 : 1;
      piece(cave ? 'cavern-wall' : edge.normal.x ? 'side-wall' : 'rear-wall', offset, width, fade);
    }
  }
  for (const [index, obstacle] of zone.obstacles.entries()) {
    const fade = obstacle.y > s.y && obstacle.y - s.y < 200 && Math.abs(obstacle.x - s.x) < obstacle.radius * 1.5 ? .4 : 1;
    piece(cave ? index % 2 ? 'stalagmites' : 'cavern-corner' : index % 2 ? 'gate-left' : 'gate-right', obstacle, obstacle.radius * 2.65, fade);
  }
  const interaction = instanceInteractionV241(s);
  for (const portal of zone.portals) {
    if (!inside(portal, bounds, 300)) continue;
    const stair = portal.kind === 'stairs-up' || portal.kind === 'stairs-down';
    if (stair) piece('stone-stair', portal, 235);
    else {
      piece(cave ? 'entrance-left' : 'gate-left', { x: portal.x - 94, y: portal.y }, 115);
      piece(cave ? 'entrance-right' : 'gate-right', { x: portal.x + 94, y: portal.y }, 115);
      piece(cave ? 'entrance-lintel' : 'gate-lintel', { x: portal.x, y: portal.y }, 274, 1, portal.y + 2, cave ? 90 : 140);
    }
    light(g, project(portal), 150 * zoom, portal.kind === 'exit' ? '#a9d8bd' : zone.palette.accent);
  }
  for (const feature of zone.features) {
    if (!inside(feature, bounds, 300)) continue;
    const used = feature.kind === 'rest' ? s.instancesV241?.restedZones.includes(zone.id) : s.instancesV241?.recordedFeatures.includes(feature.id);
    piece(feature.kind === 'rest' ? cave ? 'thermal-vent' : 'brazier' : cave ? 'ancient-door' : 'memory-stele', feature, feature.kind === 'rest' ? 100 : 150);
    light(g, project(feature), (feature.kind === 'rest' ? 140 : 100) * zoom, used ? '#b4c294' : zone.palette.accent);
    if (feature.kind === 'rest') {
      piece(cave ? 'crystal-cluster' : 'cistern', { x: feature.x - 118, y: feature.y - 18 }, 85);
      if (!cave) piece('workbench', { x: feature.x + 160, y: feature.y - 75 }, 160);
    }
  }
  queue.push({ depth: s.y, draw: () => drawPlayer(g, project(s), zoom) });
  const huntStats = s.huntsVersion === 242 && s.huntsV242 && zone.region ? enqueueHuntsV242(g, {
    hunts: s.huntsV242, zoneId: zone.id, region: zone.region, project, zoom,
    viewport: { width: cw, height: ch }, reducedMotion: options.reducedMotion,
  }, queue) : null;
  const contacts = enqueueQuestContactsV245(g, s, project, zoom, { width: cw, height: ch }, queue);
  queue.sort((a, b) => a.depth - b.depth); for (const item of queue) item.draw();
  canvas.dataset.questContactsVisibleV245 = String(contacts.visible);
  canvas.dataset.questContactsRenderedV245 = String(contacts.rendered);
  canvas.dataset.questContactSourcesV245 = contacts.sources.join(',');
  if (interaction && (interaction.portal || interaction.feature)) {
    const at = interaction.portal ?? interaction.feature!, p = project(at);
    if (inside(at, bounds, 100)) {
      g.strokeStyle = interaction.ready ? '#e7cc8e' : '#9da99d'; g.lineWidth = 2 * zoom;
      g.beginPath(); g.ellipse(p.x, p.y + 7 * zoom, 40 * zoom, 16 * zoom, 0, 0, Math.PI * 2); g.stroke();
      text(g, 'E · ' + interaction.label, { x: p.x, y: p.y + 48 * zoom }, 14);
    }
  }
  const route = view?.route?.filter(finite) ?? [];
  if (route.length > 1) {
    path(g, route, p => project(p), false); g.save(); g.strokeStyle = '#e8d7a3a8'; g.lineWidth = 2 * zoom; g.setLineDash([6 * zoom, 9 * zoom]); g.stroke(); g.restore();
  }
  const target = view?.waypoint;
  if (target && finite(target)) {
    const p = project(target), onScreen = inside(p, { x: 48, y: 110, width: cw - 96, height: ch - 300 });
    const at = { x: Math.max(48, Math.min(cw - 48, p.x)), y: Math.max(110, Math.min(ch - 190, p.y)) };
    g.strokeStyle = '#efd49a'; g.lineWidth = 2; g.beginPath(); g.arc(at.x, at.y, onScreen ? 12 : 9, 0, Math.PI * 2); g.stroke();
    text(g, `${Math.round(Math.hypot(target.x - s.x, target.y - s.y))} u`, { x: at.x, y: at.y - 20 }, 13);
  }
  if (s.questVersion === 244) canvas.dataset.questVisibleV244 = String(paintQuestWorldMarkersV244(g, s, point => project(point), zoom, { width: cw, height: ch }));
  else delete canvas.dataset.questVisibleV244;
  if (s.questVersion === 245) canvas.dataset.questVisibleV245 = String(paintQuestWorldMarkersV245(g, s, point => project(point), zoom, { width: cw, height: ch }));
  else delete canvas.dataset.questVisibleV245;
  const dark = g.createRadialGradient(cw * .5, ch * .56, ch * .18, cw * .5, ch * .56, cw * .72);
  dark.addColorStop(0, '#00000000'); dark.addColorStop(1, '#020a08bd'); g.fillStyle = dark; g.fillRect(0, 0, cw, ch);
  const mw = Math.min(220, Math.max(130, cw * .19)), mh = mw * .65;
  paintInstanceMapV241(g, { x: cw - mw - 24, y: ch - mh - 155, width: mw, height: mh }, s, zone, true, view);
  canvas.dataset.instanceZoneV241 = zone.id;
  canvas.dataset.instanceLevelV241 = String(zone.level);
  canvas.dataset.instanceLayoutV241 = zone.layout;
  canvas.dataset.visibleInstancePiecesV241 = String(visiblePieces);
  canvas.dataset.loadedInstancePiecesV241 = String(renderedPieces);
  canvas.dataset.instanceAssetStatusV241 = instanceAssetsStateV241().status;
  canvas.dataset.instanceRoutePointsV241 = String(route.length);
  canvas.dataset.visibleWorldObjects = String(queue.length);
  canvas.dataset.visibleExplorationSites = '0';
  canvas.dataset.weatherKind = 'interior'; canvas.dataset.weatherParticles = '0';
  canvas.dataset.terrainElevation = String(zone.level);
  canvas.dataset.parkedTransportVisible = 'false'; canvas.dataset.parkedTransportArt = 'none';
  canvas.dataset.explorationFeedbackVisibleV240 = 'false'; canvas.dataset.transferWorldVisibleV239 = 'false';
  canvas.dataset.traversalRoutePoints = '0'; canvas.dataset.visibleRoadNetworkRoutes = '0';
  canvas.dataset.visibleLandmarkAssembliesV241 = '0'; canvas.dataset.visibleLandmarkPiecesV241 = '0';
  if (huntStats) {
    canvas.dataset.huntVisibleEnemiesV242 = String(huntStats.visibleEnemies);
    canvas.dataset.huntRenderedEnemiesV242 = String(huntStats.nativeSprites);
    canvas.dataset.huntTelegraphsV242 = String(huntStats.telegraphs);
    canvas.dataset.huntEffectsV242 = String(huntStats.effects);
  } else {
    delete canvas.dataset.huntVisibleEnemiesV242; delete canvas.dataset.huntRenderedEnemiesV242;
    delete canvas.dataset.huntTelegraphsV242; delete canvas.dataset.huntEffectsV242;
  }
  if (huntStats?.regionalHazardsV243 !== undefined) {
    canvas.dataset.huntRegionalGuardsV243 = String(huntStats.regionalGuardsV243 ?? 0);
    canvas.dataset.huntRegionalHazardsV243 = String(huntStats.regionalHazardsV243);
  } else {
    delete canvas.dataset.huntRegionalGuardsV243; delete canvas.dataset.huntRegionalHazardsV243;
  }
  delete canvas.dataset.huntDiscoveryVisibleV243; delete canvas.dataset.huntDiscoveryPartsV243; delete canvas.dataset.huntDiscoveryExaminingV243;
}
