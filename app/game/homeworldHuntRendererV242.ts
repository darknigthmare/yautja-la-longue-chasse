/** V242 · Combat presentation projects the exact hit-test shapes into the scene.
 * It reads simulation state only. Reduced motion keeps every warning and removes pulses.
 */
import { huntAttackShapeV242, HUNT_ROLE_STATS_V242, type HuntAttackShapeV242,
  type HuntEnemyV242, type HuntEffectV242, type HuntPointV242, type HuntsStateV242 } from './systems/homeworldHuntsV242';
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import { huntAssetImageV242, huntCreatureArtV242 } from './homeworldHuntAssetsV242';
import { cloneRegionalShapeV243, regionalCombatProfileV243, regionalGuardShapeV243, regionalHazardsV243,
  type RegionalHazardV243 } from './systems/homeworldRegionalCombatV243';

export interface HuntDrawCommandV242 { depth: number; draw: () => void }
export interface HuntRenderContextV242 {
  hunts: HuntsStateV242; zoneId: string; region: HomeworldRegionIdV68;
  project: (point: HuntPointV242) => HuntPointV242; zoom: number;
  viewport?: { width: number; height: number }; reducedMotion?: boolean;
}
export interface HuntRenderStatsV242 { visibleEnemies: number; nativeSprites: number; telegraphs: number; effects: number; regionalGuardsV243?: number; regionalHazardsV243?: number }
const TAU = Math.PI * 2;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const roleLabel = (enemy: HuntEnemyV242) => enemy.role === 'world-boss' ? 'Boss mondial' : enemy.role === 'giant' ? 'Géant' : enemy.role === 'boss' ? 'Dominant' : 'Prédateur';
const ellipse = (g: CanvasRenderingContext2D, p: HuntPointV242, rx: number, ry: number) => { g.beginPath(); g.ellipse(p.x, p.y, rx, ry, 0, 0, TAU); };
function polygon(g: CanvasRenderingContext2D, points: readonly HuntPointV242[], project: HuntRenderContextV242['project']) {
  points.forEach((value, index) => { const p = project(value); if (index) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.closePath();
}
const circle = (center: HuntPointV242, radius: number, steps = 48): HuntPointV242[] => Array.from({ length: steps }, (_, index) => ({
  x: center.x + Math.cos(index / steps * TAU) * radius, y: center.y + Math.sin(index / steps * TAU) * radius,
}));
/** Polygons have the same world coordinates as huntAttackShapeV242, including the safe ring centre. */
export function huntTelegraphPolygonsV242(shape: HuntAttackShapeV242): readonly (readonly HuntPointV242[])[] {
  if (shape.kind === 'disc') return [circle(shape.center, shape.radius)];
  if (shape.kind === 'ring') return [circle(shape.center, shape.outerRadius), circle(shape.center, shape.innerRadius).reverse()];
  if (shape.kind === 'cone') return [[shape.origin, ...Array.from({ length: 33 }, (_, index) => {
    const angle = shape.heading - shape.halfAngle + 2 * shape.halfAngle * index / 32;
    return { x: shape.origin.x + Math.cos(angle) * shape.radius, y: shape.origin.y + Math.sin(angle) * shape.radius };
  })]];
  const heading = Math.atan2(shape.to.y - shape.from.y, shape.to.x - shape.from.x);
  return [[...Array.from({ length: 25 }, (_, index) => {
    const angle = heading - Math.PI / 2 + index / 24 * Math.PI;
    return { x: shape.to.x + Math.cos(angle) * shape.radius, y: shape.to.y + Math.sin(angle) * shape.radius };
  }), ...Array.from({ length: 25 }, (_, index) => {
    const angle = heading + Math.PI / 2 + index / 24 * Math.PI;
    return { x: shape.from.x + Math.cos(angle) * shape.radius, y: shape.from.y + Math.sin(angle) * shape.radius };
  })]];
}
/** Shape bounds are presentation metadata only; hit testing stays in the runtime. */
export function huntShapeBoundsV243(shape: HuntAttackShapeV242) {
  const points = huntTelegraphPolygonsV242(shape).flat();
  const left = Math.min(...points.map(p => p.x)), right = Math.max(...points.map(p => p.x));
  const top = Math.min(...points.map(p => p.y)), bottom = Math.max(...points.map(p => p.y));
  return { x: left, y: top, width: right - left, height: bottom - top,
    center: { x: (left + right) / 2, y: (top + bottom) / 2 }, radius: Math.hypot(right - left, bottom - top) / 2 };
}
/** Pure, detached capture of the cues a V243 scene presents. Legacy scenes return null. */
export function huntRegionalPresentationV243(hunts: HuntsStateV242, zoneId: string) {
  const zone = hunts.zones[zoneId]; if (!zone?.regionalCombatV243) return null;
  return {
    zoneId, attackCommitTicks: hunts.regionalCombatV243?.attackCommitTicks ?? 0,
    guards: zone.enemies.flatMap(enemy => {
      const shape = regionalGuardShapeV243(enemy);
      return shape ? [{ enemyId: enemy.id, shape: cloneRegionalShapeV243(shape) }] : [];
    }),
    hazards: regionalHazardsV243(hunts, zoneId).filter(hazard => hazard.zoneId === zoneId).map(hazard => ({ ...hazard,
      origin: { ...hazard.origin }, shape: cloneRegionalShapeV243(hazard.shape) })),
  };
}
function caption(g: CanvasRenderingContext2D, value: string, p: HuntPointV242, color = '#ecd6ac', size = 12) {
  g.save(); g.font = `600 ${size}px sans-serif`; g.textAlign = 'center'; g.lineWidth = 3;
  g.strokeStyle = '#08110fee'; g.strokeText(value, p.x, p.y); g.fillStyle = color; g.fillText(value, p.x, p.y); g.restore();
}
function visible(point: HuntPointV242, radius: number, context: HuntRenderContextV242): boolean {
  if (!context.viewport) return true;
  const p = context.project(point), margin = Math.max(120, radius * context.zoom * 3);
  return p.x >= -margin && p.x <= context.viewport.width + margin && p.y >= -margin && p.y <= context.viewport.height + margin;
}
export function huntCreatureFrameV242(enemy: HuntEnemyV242, tick: number, effects: readonly HuntEffectV242[], reducedMotion = false): number {
  if (enemy.hp <= 0 || enemy.phase === 'down') return 5;
  if (effects.some(effect => effect.kind === 'hit' && effect.enemyId === enemy.id && Math.hypot(effect.x - enemy.x, effect.y - enemy.y) < 8)) return 4;
  if (enemy.phase === 'strike') return 3;
  if (enemy.phase === 'pursuit' || enemy.phase === 'returning') return reducedMotion ? 1 : 1 + Math.floor(tick / 13) % 2;
  return 0;
}
function drawTelegraph(g: CanvasRenderingContext2D, enemy: HuntEnemyV242, context: HuntRenderContextV242) {
  const active = enemy.phase === 'strike', polygons = huntTelegraphPolygonsV242(huntAttackShapeV242(enemy));
  g.save(); g.beginPath(); for (const shape of polygons) polygon(g, shape, context.project);
  g.fillStyle = active ? '#f26b4e56' : '#dc8c4830'; g.fill('evenodd');
  g.strokeStyle = active ? '#ffd09a' : '#f6ac6c'; g.lineWidth = active ? 3 : 2;
  if (!active) g.setLineDash([9, 5]); g.stroke();
  const anchor = context.project(enemy.attackOrigin), remaining = enemy.phaseTicks / (enemy.regionalCombatV243?.windupTotal ?? HUNT_ROLE_STATS_V242[enemy.role].windup);
  if (!active) {
    g.setLineDash([]); g.beginPath();
    g.ellipse(anchor.x, anchor.y, (enemy.radius + 14) * context.zoom, (enemy.radius + 14) * context.zoom * .8,
      0, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - remaining, 0, 1));
    g.strokeStyle = '#ffe4ad'; g.lineWidth = 3; g.stroke();
  }
  g.restore();
}
function drawRegionalGuard(g: CanvasRenderingContext2D, enemy: HuntEnemyV242, shape: HuntAttackShapeV242, context: HuntRenderContextV242) {
  if (shape.kind !== 'cone') return;
  const color = regionalCombatProfileV243(enemy.region).accent;
  g.save(); g.beginPath(); for (const outline of huntTelegraphPolygonsV242(shape)) polygon(g, outline, context.project);
  g.fillStyle = color + '21'; g.fill(); g.strokeStyle = color; g.lineWidth = 2.2; g.stroke();
  // Short radial ribs identify a defensive sector, distinct from an attack's dashed outline.
  for (let index = 0; index <= 5; index++) {
    const angle = shape.heading - shape.halfAngle + shape.halfAngle * 2 * index / 5;
    const from = context.project({ x: shape.origin.x + Math.cos(angle) * shape.radius * .82, y: shape.origin.y + Math.sin(angle) * shape.radius * .82 });
    const to = context.project({ x: shape.origin.x + Math.cos(angle) * shape.radius, y: shape.origin.y + Math.sin(angle) * shape.radius });
    g.beginPath(); g.moveTo(from.x, from.y); g.lineTo(to.x, to.y); g.stroke();
  }
  g.restore();
  if (enemy.role !== 'guard' && enemy.phase !== 'idle') {
    const p = context.project({ x: shape.origin.x + Math.cos(shape.heading) * (shape.radius + 22), y: shape.origin.y + Math.sin(shape.heading) * (shape.radius + 22) });
    caption(g, 'Garde frontale', { x: p.x, y: p.y + 16 }, color, 11);
  }
}
function drawRegionalHazard(g: CanvasRenderingContext2D, hazard: RegionalHazardV243, context: HuntRenderContextV242) {
  const outlines = huntTelegraphPolygonsV242(hazard.shape), bounds = huntShapeBoundsV243(hazard.shape);
  const active = hazard.phase === 'active', accent = regionalCombatProfileV243(context.region).accent;
  g.save(); g.beginPath(); for (const outline of outlines) polygon(g, outline, context.project);
  g.fillStyle = active ? accent + '45' : '#e5c7741e'; g.fill('evenodd');
  g.strokeStyle = active ? '#ffc095' : '#f4d38b'; g.lineWidth = active ? 2.8 : 2;
  if (!active) g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]);
  // The hatch is clipped against the same ring/disc/cone/capsule. Its centre cannot suggest false damage.
  g.clip('evenodd');
  const screenPoints = outlines.flatMap(outline => outline.map(context.project));
  const left = Math.max(-40, Math.min(...screenPoints.map(p => p.x))), top = Math.max(-40, Math.min(...screenPoints.map(p => p.y)));
  const right = Math.min(context.viewport?.width ?? Infinity, Math.max(...screenPoints.map(p => p.x)));
  const bottom = Math.min(context.viewport?.height ?? Infinity, Math.max(...screenPoints.map(p => p.y)));
  g.strokeStyle = active ? accent + '6b' : '#f4d38b49'; g.lineWidth = active ? 1.8 : 1;
  const span = Math.max(0, bottom - top), step = Math.max(19, 28 * context.zoom);
  for (let x = left - span, count = 0; x <= right && count < 180; x += step, count++) {
    g.beginPath(); g.moveTo(x, bottom); g.lineTo(x + span, top); g.stroke();
  }
  g.restore();
  const p = context.project(bounds.center), seconds = Math.max(0, Math.ceil(hazard.remaining / 6) / 10).toFixed(1);
  const label = active ? `${hazard.label} · danger actif · ${seconds} s` : `${hazard.label} · dans ${seconds} s`;
  caption(g, label, { x: p.x, y: p.y - Math.max(16, 20 * context.zoom) }, active ? '#ffd4ad' : '#f3db9c', 11);
  const width = Math.min(110, Math.max(52, bounds.width * context.zoom * .22));
  g.save(); g.fillStyle = '#08110fcf'; g.fillRect(p.x - width / 2, p.y - 7, width, 3);
  g.fillStyle = active ? accent : '#f3db9c';
  const fraction = clamp(hazard.remaining / Math.max(1, hazard.total), 0, 1);
  g.fillRect(p.x - width / 2, p.y - 7, width * (active ? fraction : 1 - fraction), 3); g.restore();
}
function drawCreature(g: CanvasRenderingContext2D, enemy: HuntEnemyV242, context: HuntRenderContextV242): boolean {
  const art = huntCreatureArtV242(context.region, enemy.role), image = huntAssetImageV242(art.src), p = context.project(enemy);
  if (!image) return false;
  const down = enemy.hp <= 0, sealed = enemy.phase === 'sealed';
  const width = Math.max(94, enemy.radius * 2.85) * context.zoom, scale = width / art.frameWidth;
  const frame = huntCreatureFrameV242(enemy, context.hunts.tick, context.hunts.effects, context.reducedMotion);
  g.save(); g.globalAlpha = down ? .46 : sealed ? .58 : 1;
  ellipse(g, { x: p.x, y: p.y + 3 * context.zoom }, enemy.radius * context.zoom, enemy.radius * context.zoom * .5);
  g.fillStyle = '#02070577'; g.fill();
  g.translate(p.x, p.y);
  if (Math.cos(enemy.heading) < 0) g.scale(-1, 1);
  g.drawImage(image, frame * art.frameWidth, 0, art.frameWidth, art.frameHeight,
    -art.pivotX * scale, -art.pivotY * scale, art.frameWidth * scale, art.frameHeight * scale);
  g.restore();
  if (down) return true;
  if (sealed) {
    g.save(); g.strokeStyle = '#c9ba99'; g.setLineDash([6, 8]); g.lineWidth = 2;
    ellipse(g, p, (enemy.radius + 26) * context.zoom, (enemy.radius + 26) * context.zoom * .8); g.stroke(); g.restore();
    caption(g, 'Dormant · vaincre les deux dominants', { x: p.x, y: p.y + 30 }, '#d0c3a6'); return true;
  }
  const barWidth = clamp(width * .68, 46, 210), barY = p.y - art.frameHeight * scale - 9;
  if (enemy.role !== 'guard' || enemy.phase !== 'idle' || enemy.hp < enemy.maxHp) {
    g.save(); g.fillStyle = '#07100fe8'; g.fillRect(p.x - barWidth / 2 - 1, barY - 1, barWidth + 2, 7);
    g.fillStyle = enemy.phase === 'recovery' ? '#b9d8a0' : enemy.role === 'world-boss' ? '#d38cce' : '#e5a464';
    g.fillRect(p.x - barWidth / 2, barY, barWidth * clamp(enemy.hp / enemy.maxHp, 0, 1), 5); g.restore();
    if (enemy.role !== 'guard') caption(g, `${roleLabel(enemy)} · ${enemy.label}`, { x: p.x, y: barY - 8 }, '#f0d7b4');
  }
  if (enemy.phase === 'recovery') {
    g.save(); g.strokeStyle = '#c2e0a9'; g.lineWidth = 2;
    ellipse(g, p, (enemy.radius + 8) * context.zoom, (enemy.radius + 8) * context.zoom * .8); g.stroke(); g.restore();
    caption(g, enemy.regionalCombatV243 ? `Ouverture · ${(Math.max(0, enemy.phaseTicks) / 60).toFixed(1)} s` : 'Ouverture', { x: p.x, y: p.y + 25 }, '#d6edbd');
  }
  return true;
}
function drawEffect(g: CanvasRenderingContext2D, effect: HuntEffectV242, context: HuntRenderContextV242) {
  const p = context.project(effect), target = effect.target ? context.project(effect.target) : p;
  const fraction = clamp(effect.ttl / Math.max(1, effect.total), 0, 1), age = 1 - fraction;
  g.save(); g.globalAlpha = Math.min(1, fraction * 1.5); g.lineCap = 'round';
  if (effect.kind === 'plasma') {
    g.strokeStyle = '#7ce5ff44'; g.lineWidth = 10 * context.zoom;
    g.beginPath(); g.moveTo(p.x, p.y - 26 * context.zoom); g.lineTo(target.x, target.y - 22 * context.zoom); g.stroke();
    g.strokeStyle = '#c4f4ff'; g.lineWidth = 2.6 * context.zoom; g.stroke();
  } else if (effect.kind === 'melee') {
    const angle = Math.atan2(effect.target!.y - effect.y, effect.target!.x - effect.x);
    const ring = Array.from({ length: 19 }, (_, i) => { const a = angle - .9 + i / 18 * 1.8;
      return context.project({ x: effect.x + Math.cos(a) * 90, y: effect.y + Math.sin(a) * 90 }); });
    g.beginPath(); ring.forEach((value, i) => i ? g.lineTo(value.x, value.y) : g.moveTo(value.x, value.y));
    g.strokeStyle = '#eef1ce'; g.lineWidth = 3 * context.zoom; g.stroke();
  } else if (effect.kind === 'dodge') {
    g.strokeStyle = '#b7dec16b'; g.lineWidth = 15 * context.zoom;
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(target.x, target.y); g.stroke();
    g.strokeStyle = '#d1ebd2'; g.lineWidth = 1.5 * context.zoom; g.stroke();
  } else if (effect.kind === 'hit') {
    g.strokeStyle = '#ffe0a6'; g.lineWidth = 2 * context.zoom;
    const spread = context.reducedMotion ? 15 : 10 + age * 32;
    for (let i = 0; i < 6; i++) {
      const angle = i / 6 * TAU + .4;
      g.beginPath(); g.moveTo(p.x + Math.cos(angle) * spread * .4, p.y - 20 * context.zoom + Math.sin(angle) * spread * .4);
      g.lineTo(p.x + Math.cos(angle) * spread, p.y - 20 * context.zoom + Math.sin(angle) * spread); g.stroke();
    }
  } else {
    const radius = (context.reducedMotion ? 75 : 40 + age * (effect.kind === 'phase' ? 160 : 90)) * context.zoom;
    ellipse(g, p, radius, radius * .8); g.strokeStyle = effect.kind === 'phase' ? '#e5b3e1' : '#cad4a5'; g.lineWidth = 2; g.stroke();
  }
  g.restore();
}
/** Insert after the ground and before the scene's single depth sort. */
export function enqueueHuntsV242(g: CanvasRenderingContext2D, context: HuntRenderContextV242, queue: HuntDrawCommandV242[]): HuntRenderStatsV242 {
  const stats: HuntRenderStatsV242 = { visibleEnemies: 0, nativeSprites: 0, telegraphs: 0, effects: 0 };
  if (context.hunts.version !== 242 || !Number.isFinite(context.zoom) || context.zoom <= 0) return stats;
  const zone = context.hunts.zones[context.zoneId]; if (!zone) return stats;
  if (zone.regionalCombatV243) {
    stats.regionalGuardsV243 = 0; stats.regionalHazardsV243 = 0;
    for (const hazard of regionalHazardsV243(context.hunts, context.zoneId)) {
      if (hazard.zoneId !== context.zoneId) continue;
      const bounds = huntShapeBoundsV243(hazard.shape); if (!visible(bounds.center, bounds.radius, context)) continue;
      drawRegionalHazard(g, hazard, context); stats.regionalHazardsV243++;
    }
  }
  for (const enemy of zone.enemies) {
    if (enemy.region !== context.region || !visible(enemy, Math.max(enemy.radius, enemy.attackRadius), context)) continue;
    stats.visibleEnemies++;
    const guard = zone.regionalCombatV243 ? regionalGuardShapeV243(enemy) : null;
    if (guard) { drawRegionalGuard(g, enemy, guard, context); stats.regionalGuardsV243 = (stats.regionalGuardsV243 ?? 0) + 1; }
    if (enemy.phase === 'windup' || enemy.phase === 'strike') { drawTelegraph(g, enemy, context); stats.telegraphs++; }
    queue.push({ depth: enemy.y, draw: () => { if (drawCreature(g, enemy, context)) stats.nativeSprites++; } });
  }
  for (const effect of context.hunts.effects) {
    if (effect.zoneId !== context.zoneId) continue;
    if (!visible(effect, 150, context)) continue;
    stats.effects++; queue.push({ depth: effect.y + 1, draw: () => drawEffect(g, effect, context) });
  }
  return stats;
}
/** Standalone callback for renderers whose decor has no foreground queue. */
export function drawHuntsV242(g: CanvasRenderingContext2D, context: HuntRenderContextV242): HuntRenderStatsV242 {
  const queue: HuntDrawCommandV242[] = [], stats = enqueueHuntsV242(g, context, queue);
  queue.sort((a, b) => a.depth - b.depth); for (const command of queue) command.draw(); return stats;
}
/** Map markers use scene coordinates, never the main world's coordinates. */
export function paintHuntMapMarkersV242(g: CanvasRenderingContext2D, context: Pick<HuntRenderContextV242, 'hunts' | 'zoneId' | 'project'>, compact = false): void {
  const zone = context.hunts.zones[context.zoneId]; if (!zone) return;
  g.save();
  for (const enemy of zone.enemies) {
    if (enemy.hp <= 0 || compact && enemy.role === 'guard') continue;
    const p = context.project(enemy), radius = compact ? 3 : enemy.role === 'guard' ? 3 : enemy.role === 'world-boss' ? 8 : 6;
    g.fillStyle = enemy.phase === 'sealed' ? '#898e93' : enemy.role === 'world-boss' ? '#d49ad7' : enemy.role === 'giant' ? '#f2b169' : '#d87f62';
    g.strokeStyle = '#131919'; g.lineWidth = 1.5; g.beginPath();
    g.moveTo(p.x, p.y - radius); g.lineTo(p.x + radius, p.y); g.lineTo(p.x, p.y + radius); g.lineTo(p.x - radius, p.y); g.closePath(); g.fill(); g.stroke();
    if (!compact && enemy.role !== 'guard') caption(g, `${roleLabel(enemy)}${enemy.phase === 'sealed' ? ' · dormant' : ''}`, { x: p.x, y: p.y + 20 }, '#ecd4b4');
  }
  g.restore();
}
