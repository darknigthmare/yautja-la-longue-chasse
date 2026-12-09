import { paintQuestWorldMarkersV244, paintQuestMapMarkersV244 } from './homeworldQuestRendererV244';
import { paintQuestWorldMarkersV245, paintQuestMapMarkersV245 } from './homeworldQuestRendererV245';
/** V242 · Outdoor extensions: bounded visible cells, existing regional art and
 * the same ground coordinates as movement, collision and encounter telegraphs. */
import type { OpenWorldStateV225, Vec } from './systems/homeworldOpenWorldV225';
import { eliteDetailsInBoundsV242, eliteTerrainAtV242, eliteEntrancesV242, eliteZoneV242, eliteCollisionV242, type EliteZoneV242 } from './systems/homeworldEliteZonesV242';
import { instanceAssetImageV241 } from './homeworldInstanceAssetsV241';
import type { TraversalInstanceViewV241, TraversalInstanceWaypointV241 } from './homeworldInstanceRendererV241';
import { paintHuntMapMarkersV242 } from './homeworldHuntRendererV242';
import { huntDiscoverySitesV243 } from './systems/homeworldHuntDiscoveryV243';
import { enqueueHuntDiscoveryV243, paintHuntDiscoveryMapMarkersV243 } from './homeworldHuntDiscoveryRendererV243';

type Bounds = Vec & { width: number; height: number };
export type EliteDepthQueueV242 = { depth: number; draw: () => void }[];
export type EliteCombatPainterV242 = (g: CanvasRenderingContext2D, project: (point: Vec) => Vec, zoom: number, queue: EliteDepthQueueV242) => void;
const ROOT = '/game/homeworld/traversal-v231/';
const inside = (p: Vec, b: Bounds, margin = 0) => p.x >= b.x - margin && p.x <= b.x + b.width + margin && p.y >= b.y - margin && p.y <= b.y + b.height + margin;
const finite = (point: Vec) => Number.isFinite(point.x) && Number.isFinite(point.y);
const corners = (b: Bounds): readonly Vec[] => [b, { x: b.x + b.width, y: b.y }, { x: b.x + b.width, y: b.y + b.height }, { x: b.x, y: b.y + b.height }];
function path(g: CanvasRenderingContext2D, points: readonly Vec[], project: (p: Vec) => Vec, close = false) {
  g.beginPath(); points.forEach((point, index) => { const p = project(point); if (index) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); if (close) g.closePath();
}
function label(g: CanvasRenderingContext2D, value: string, p: Vec, size = 14, color = '#eadab6') {
  g.save(); g.font = `500 ${size}px sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#091210eb';
  g.strokeText(value, p.x, p.y); g.fillStyle = color; g.fillText(value, p.x, p.y); g.restore();
}
function asset(g: CanvasRenderingContext2D, src: string, at: Vec, width: number, image: (src: string) => HTMLImageElement | null, alpha = 1) {
  const picture = image(src); if (!picture) return false;
  const height = width * picture.naturalHeight / picture.naturalWidth;
  g.save(); g.globalAlpha = alpha; g.drawImage(picture, at.x - width * .5, at.y - height * .84, width, height); g.restore(); return true;
}
export function createEliteProjectionV242(state: Vec, width: number, height: number, requestedZoom = 1) {
  const zoom = Math.max(.4, Math.min(1.7, requestedZoom)) * width / Math.max(760, Math.min(1440, width * 1.15));
  const project = (point: Vec) => ({ x: (point.x - state.x) * zoom + width * .5, y: (point.y - state.y) * zoom * .8 + height * .56 });
  return { zoom, project, bounds: { x: state.x - width / zoom * .56, y: state.y - height / zoom, width: width / zoom * 1.12, height: height / zoom * 2 } };
}
export function eliteMapTransformV242(zone: EliteZoneV242, width: number, height: number, compact = false) {
  const pad = compact ? 7 : 28, scale = Math.min((width - pad * 2) / zone.width, (height - pad * 2 - (compact ? 0 : 28)) / zone.height);
  return { scale, x: (width - zone.width * scale) / 2, y: (height - (compact ? 0 : 28) - zone.height * scale) / 2 };
}
export function traversalEliteWaypointAtMapV242(state: OpenWorldStateV225, nx: number, ny: number, width = 960, height = 720): TraversalInstanceWaypointV241 | null {
  const zone = state.huntsVersion === 242 && state.instancesV241?.activeZoneId ? eliteZoneV242(state.instancesV241.activeZoneId) : null;
  if (!zone || ![nx, ny, width, height].every(Number.isFinite) || nx < 0 || nx > 1 || ny < 0 || ny > 1 || width <= 0 || height <= 0) return null;
  const transform = eliteMapTransformV242(zone, width, height), point = { x: (nx * width - transform.x) / transform.scale, y: (ny * height - transform.y) / transform.scale };
  const parked = state.mode === 'foot' && state.instancesV241?.returnPoint?.transportEntered ? state.mobilityV238?.parked : null;
  const markers = [...zone.portals.map(portal => ({ x: portal.x, y: portal.y, label: portal.label, portalId: portal.id })),
    ...zone.features.map(feature => ({ x: feature.x, y: feature.y, label: feature.label, featureId: feature.id })),
    ...zone.districts.map(district => ({ x: district.x, y: district.y, label: district.label })),
    ...zone.encounters.map(site => ({ x: site.x, y: site.y, label: site.kind === 'patrol' ? site.label : state.huntsV242?.zones[zone.id]?.enemies.find(enemy => enemy.id === site.id)?.label ?? site.label })),
    ...(state.huntContentVersion === 243 && state.huntContentV243 ? huntDiscoverySitesV243(zone.id).map(site => ({ x: site.x, y: site.y, label: site.label })) : []),
    ...(parked ? [{ ...parked.approach, label: state.isMount ? 'Reprendre la monture' : 'Reprendre le véhicule' }] : [])];
  const nearby = markers.map(marker => ({ marker, gap: Math.hypot(marker.x - point.x, marker.y - point.y) * transform.scale }))
    .filter(candidate => candidate.gap <= 18).sort((a, b) => a.gap - b.gap);
  if (nearby[0]) return { ...nearby[0].marker, zoneId: zone.id };
  return eliteCollisionV242(zone, point, state.mode === 'foot' ? 12 : 20) ? null : { ...point, zoneId: zone.id, label: 'Repère dans ' + zone.label };
}
export function paintEliteMapV242(g: CanvasRenderingContext2D, bounds: Bounds, state: OpenWorldStateV225, zone: EliteZoneV242, compact: boolean,
  requested?: TraversalInstanceViewV241 | null): void {
  const transform = eliteMapTransformV242(zone, bounds.width, bounds.height, compact), view = requested?.zoneId === zone.id ? requested : null;
  const project = (p: Vec) => ({ x: bounds.x + transform.x + p.x * transform.scale, y: bounds.y + transform.y + p.y * transform.scale });
  g.save(); g.fillStyle = '#08110fee'; g.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
  g.strokeStyle = '#b8a67d'; g.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
  g.beginPath(); g.rect(bounds.x, bounds.y, bounds.width, bounds.height); g.clip();
  path(g, corners({ x: 64, y: 64, width: zone.width - 128, height: zone.height - 128 }), project, true); g.fillStyle = zone.palette.ground; g.fill();
  for (const hazard of zone.hazards) { path(g, corners(hazard), project, true); g.fillStyle = hazard.kind === 'lava' ? '#9a4c29' : hazard.kind === 'water' ? '#325969' : hazard.kind === 'crevasse' ? '#151e23' : '#718053'; g.fill(); }
  for (const route of zone.routes) {
    path(g, route.points, project); g.lineWidth = compact ? 1 : route.kind === 'vehicle-road' ? 3 : 1.8;
    g.strokeStyle = route.kind === 'mount-trail' ? '#dbb1e3' : route.kind === 'foot-trail' ? '#bce8bd' : '#cbb98e';
    g.setLineDash(route.constructed ? [] : [3, 5]); g.stroke();
  }
  g.setLineDash([]);
  for (const district of zone.districts) {
    const p = project(district), radius = compact ? 3 : district.tier === 'world-boss' ? 9 : 6;
    g.beginPath(); g.arc(p.x, p.y, radius, 0, Math.PI * 2); g.fillStyle = district.tier === 'world-boss' ? '#bc76da' : district.tier === 'giant' ? '#e48857' : district.tier === 'boss' ? '#e0b266' : '#9fa87c'; g.fill();
    if (!compact) label(g, district.label, { x: p.x, y: p.y - 14 }, 12);
  }
  for (const feature of [...zone.portals, ...zone.features]) {
    const p = project(feature), rest = 'kind' in feature && feature.kind === 'rest';
    g.fillStyle = rest ? '#a9dbbc' : '#d8d1a4'; g.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  if (view?.route && view.route.length > 1) { path(g, view.route.filter(finite), project); g.strokeStyle = '#fff0b0'; g.lineWidth = compact ? 1.7 : 3; g.stroke(); }
  if (view?.waypoint) { const p = project(view.waypoint); g.strokeStyle = '#ffe4a0'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, compact ? 4 : 9, 0, Math.PI * 2); g.stroke(); }
  paintQuestMapMarkersV244(g, state, project, compact);
  paintQuestMapMarkersV245(g, state, project, compact);
  if (state.huntsVersion === 242 && state.huntsV242) paintHuntMapMarkersV242(g, { hunts: state.huntsV242, zoneId: zone.id, project }, compact);
  if (state.huntContentVersion === 243 && state.huntContentV243) paintHuntDiscoveryMapMarkersV243(g, { content: state.huntContentV243, zoneId: zone.id, project }, compact);
  const parked = state.mode === 'foot' && state.instancesV241?.returnPoint?.transportEntered ? state.mobilityV238?.parked : null;
  if (parked) {
    const p = project(parked), radius = compact ? 4 : 7; g.fillStyle = '#7ce4d0'; g.strokeStyle = '#091d19'; g.lineWidth = 2;
    g.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2); g.strokeRect(p.x - radius, p.y - radius, radius * 2, radius * 2);
    if (!compact) label(g, state.isMount ? 'Monture garée' : 'Véhicule garé', { x: p.x, y: p.y - 16 }, 12, '#a7f3df');
  }
  const player = project(state); g.save(); g.translate(player.x, player.y); g.rotate(state.heading); g.fillStyle = '#ecf7d8';
  g.beginPath(); g.moveTo(compact ? 6 : 10, 0); g.lineTo(-5, 5); g.lineTo(-5, -5); g.closePath(); g.fill(); g.restore();
  if (!compact) label(g, zone.label + ' · Territoire élite', { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height - 14 }, 14);
  g.restore();
}

export function drawEliteWorldV242(canvas: HTMLCanvasElement, state: OpenWorldStateV225, zone: EliteZoneV242,
  requested: TraversalInstanceViewV241 | null | undefined, options: { zoom?: number; reducedMotion?: boolean; image?: (src: string) => HTMLImageElement | null },
  drawPlayer: (g: CanvasRenderingContext2D, point: Vec, zoom: number) => void, drawCombat?: EliteCombatPainterV242): void {
  const g = canvas.getContext('2d'); if (!g) return;
  const cw = canvas.width, ch = canvas.height, { zoom, project, bounds } = createEliteProjectionV242(state, cw, ch, options.zoom);
  const view = requested?.zoneId === zone.id ? requested : null, image = options.image ?? instanceAssetImageV241;
  g.clearRect(0, 0, cw, ch); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = zone.palette.ground; g.fillRect(0, 0, cw, ch);
  const ground = image(zone.groundAsset), pattern = ground ? g.createPattern(ground, 'repeat') : null;
  if (ground && pattern) { const origin = project({ x: 0, y: 0 }); pattern.setTransform(new DOMMatrix([360 * zoom / ground.naturalWidth, 0, 0, 360 * zoom * .8 / ground.naturalHeight, origin.x, origin.y])); g.fillStyle = pattern; g.fillRect(0, 0, cw, ch); }
  for (const hazard of zone.hazards) {
    if (hazard.x > bounds.x + bounds.width || hazard.y > bounds.y + bounds.height || hazard.x + hazard.width < bounds.x || hazard.y + hazard.height < bounds.y) continue;
    path(g, corners(hazard), project, true);
    const sample = eliteTerrainAtV242(zone, { x: hazard.x + 5, y: hazard.y + 5 }, state.tick);
    g.fillStyle = hazard.kind === 'water' ? '#244851e8' : hazard.kind === 'lava' ? '#c75820d9' : hazard.kind === 'crevasse' ? '#0c171cf5' : sample.hazardActive ? '#83a14788' : '#6a815d36'; g.fill();
    g.strokeStyle = hazard.kind === 'lava' ? '#fbb365' : '#98b3aa7a'; g.lineWidth = 3 * zoom; g.stroke();
    if (hazard.kind === 'water' || hazard.kind === 'lava') {
      const picture = image(ROOT + (hazard.kind === 'water' ? 'surface-water.webp' : 'surface-lava.webp'));
      const material = picture ? g.createPattern(picture, 'repeat') : null;
      if (picture && material) { const origin = project({ x: 0, y: 0 }); material.setTransform(new DOMMatrix([220 * zoom / picture.naturalWidth, 0, 0, 220 * zoom * .8 / picture.naturalHeight, origin.x, origin.y])); g.save(); g.globalAlpha = .65; g.fillStyle = material; g.fill(); g.restore(); }
    }
  }
  for (const road of zone.routes) {
    if (!road.constructed) continue;
    g.save(); g.scale(1, .8);
    const groundProject = (point: Vec) => { const p = project(point); return { x: p.x, y: p.y / .8 }; };
    path(g, road.points, groundProject); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = road.width * zoom;
    g.strokeStyle = road.kind === 'vehicle-road' ? '#86785f9c' : road.kind === 'foot-trail' ? '#c6bb927a' : '#1a2023'; g.stroke();
    // Narrow foot steps and separated mount landings communicate their actual access restrictions.
    if (road.kind !== 'vehicle-road') { g.setLineDash(road.kind === 'mount-trail' ? [85 * zoom, 35 * zoom] : [12 * zoom, 17 * zoom]);
      g.lineWidth = road.width * zoom * .76; g.strokeStyle = road.kind === 'mount-trail' ? '#958d75' : '#c6bda1'; g.stroke(); }
    else { g.setLineDash([25 * zoom, 45 * zoom]); g.lineWidth = 2 * zoom; g.strokeStyle = '#322f2860'; g.stroke(); }
    g.restore();
  }
  const queue: EliteDepthQueueV242 = [], visibleDetails = eliteDetailsInBoundsV242(zone, bounds);
  for (const detail of visibleDetails) {
    if (!inside(detail, bounds, 250)) continue;
    const fade = detail.y > state.y && detail.y - state.y < 240 && Math.abs(detail.x - state.x) < detail.radius * 1.5 ? .4 : 1;
    queue.push({ depth: detail.y, draw: () => asset(g, detail.sprite, project(detail), detail.width * zoom, image, fade) });
  }
  for (const feature of zone.features) {
    if (!inside(feature, bounds, 380)) continue;
    if (feature.kind === 'rest') {
      const shelter = { x: feature.x + 120, y: feature.y - 110 };
      queue.push({ depth: shelter.y, draw: () => asset(g, zone.waystationAsset, project(shelter), 270 * zoom, image) });
      queue.push({ depth: feature.y, draw: () => asset(g, '/game/homeworld/instances-v241/brazier.webp', project(feature), 70 * zoom, image) });
    } else queue.push({ depth: feature.y, draw: () => asset(g, '/game/homeworld/instances-v241/memory-stele.webp', project(feature), 115 * zoom, image) });
  }
  for (const portal of zone.portals) {
    if (!inside(portal, bounds, 250)) continue;
    for (const side of [-1, 1]) { const p = { x: portal.x + side * 115, y: portal.y - 35 }; queue.push({ depth: p.y, draw: () => asset(g, ROOT + 'ceremonial-waystone.webp', project(p), 118 * zoom, image) }); }
  }
  const discoveryStats = state.huntContentVersion === 243 && state.huntContentV243
    ? enqueueHuntDiscoveryV243(g, { content: state.huntContentV243, zoneId: zone.id, project, zoom, player: state,
      viewport: { width: cw, height: ch }, image, reducedMotion: options.reducedMotion }, queue) : null;
  queue.push({ depth: state.y, draw: () => drawPlayer(g, project(state), zoom) });
  drawCombat?.(g, project, zoom, queue);
  queue.sort((a, b) => a.depth - b.depth); for (const item of queue) item.draw();
  const targets = [...zone.portals, ...zone.features].filter(point => Math.hypot(point.x - state.x, point.y - state.y) <= 300)
    .sort((a, b) => Math.hypot(a.x - state.x, a.y - state.y) - Math.hypot(b.x - state.x, b.y - state.y));
  if (targets[0]) { const target = targets[0], p = project(target); g.strokeStyle = '#dfcc95'; g.lineWidth = 2; g.beginPath(); g.ellipse(p.x, p.y + 6, 32 * zoom, 14 * zoom, 0, 0, Math.PI * 2); g.stroke(); label(g, 'E · ' + target.label, { x: p.x, y: p.y + 45 * zoom }); }
  if (view?.route && view.route.length > 1) { path(g, view.route.filter(finite), project); g.save(); g.setLineDash([7, 10]); g.lineWidth = 2; g.strokeStyle = '#e5d7a6bb'; g.stroke(); g.restore(); }
  if (view?.waypoint && finite(view.waypoint)) { const p = project(view.waypoint), at = { x: Math.max(45, Math.min(cw - 45, p.x)), y: Math.max(100, Math.min(ch - 190, p.y)) };
    g.strokeStyle = '#f2d89d'; g.lineWidth = 2; g.beginPath(); g.arc(at.x, at.y, 9, 0, Math.PI * 2); g.stroke(); label(g, `${Math.round(Math.hypot(view.waypoint.x - state.x, view.waypoint.y - state.y))} u`, { x: at.x, y: at.y - 20 }, 13); }
  if (state.questVersion === 244) canvas.dataset.questVisibleV244 = String(paintQuestWorldMarkersV244(g, state, project, zoom, { width: cw, height: ch }));
  else delete canvas.dataset.questVisibleV244;
  if (state.questVersion === 245) canvas.dataset.questVisibleV245 = String(paintQuestWorldMarkersV245(g, state, project, zoom, { width: cw, height: ch }));
  else delete canvas.dataset.questVisibleV245;
  const district = zone.districts.find(d => Math.hypot(d.x - state.x, d.y - state.y) < d.radius);
  if (district) label(g, district.label, { x: cw / 2, y: 112 }, 16, zone.palette.accent);
  const mapWidth = Math.min(220, cw * .23), mapHeight = mapWidth * zone.height / zone.width + 14;
  paintEliteMapV242(g, { x: cw - mapWidth - 18, y: ch - mapHeight - 22, width: mapWidth, height: mapHeight }, state, zone, true, view);
  canvas.dataset.eliteZoneV242 = zone.id; canvas.dataset.eliteVisibleDetailsV242 = String(visibleDetails.length);
  canvas.dataset.eliteWorldWidthV242 = String(zone.width); canvas.dataset.eliteWorldHeightV242 = String(zone.height);
  if (discoveryStats) {
    canvas.dataset.huntDiscoveryVisibleV243 = String(discoveryStats.visibleSites);
    canvas.dataset.huntDiscoveryPartsV243 = String(discoveryStats.nativeParts);
    canvas.dataset.huntDiscoveryExaminingV243 = String(discoveryStats.examining);
  } else {
    delete canvas.dataset.huntDiscoveryVisibleV243; delete canvas.dataset.huntDiscoveryPartsV243; delete canvas.dataset.huntDiscoveryExaminingV243;
  }
}

/** Base-world thresholds reuse modular waystones and a brazier; their middle
 * is the real unobstructed interaction position, never a new invisible wall. */
export function enqueueEliteEntrancesV242(g: CanvasRenderingContext2D, bounds: Bounds, project: (point: Vec) => Vec, zoom: number,
  queue: EliteDepthQueueV242, image: (src: string) => HTMLImageElement | null, unlocked?: (id: string) => boolean): void {
  for (const entrance of eliteEntrancesV242()) {
    if (!inside(entrance, bounds, 300)) continue;
    for (const side of [-1, 1]) { const p = { x: entrance.x + side * 145, y: entrance.y - 40 };
      queue.push({ depth: p.y, draw: () => asset(g, ROOT + 'ceremonial-waystone.webp', project(p), 135 * zoom, image) }); }
    const p = { x: entrance.x, y: entrance.y - 190 };
    queue.push({ depth: p.y, draw: () => asset(g, '/game/homeworld/instances-v241/brazier.webp', project(p), 92 * zoom, image) });
    queue.push({ depth: entrance.y + 1, draw: () => label(g, (unlocked?.(entrance.id) ? 'Territoire élite · ' : 'Accès élite · ') + entrance.label,
      { x: project(entrance).x, y: project(entrance).y + 40 * zoom }, 13, unlocked?.(entrance.id) ? '#c8e0b0' : '#d8b178') });
  }
}
