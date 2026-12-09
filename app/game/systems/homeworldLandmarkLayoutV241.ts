/** Shared physical sockets for surface entrances. No art, renderer or instance
 * dependency: the portal and its separate gate pieces use the same geometry. */
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { OPEN_WORLD_V231, terrainRegionV231, terrainCollisionV231, type TerrainPointV231 } from './homeworldTerrainV231';
import { roadNetworkAtV237, roadNetworkCollisionV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';

type Kind = 'cave' | 'clan-hall' | 'capital';
export interface LandmarkGateFootV241 extends TerrainPointV231 { width: number; depth: number }
export function landmarkGateFeetV241(kind: Kind): readonly LandmarkGateFootV241[] {
  const scale = kind === 'capital' ? 1.15 : 1;
  const cave = kind === 'cave';
  return [-1, 1].map(side => ({ x: side * (cave ? 225 : 210) * scale,
    y: (cave ? -125 : -120) * scale, width: (cave ? 130 : 90) * scale, depth: (cave ? 120 : 75) * scale }));
}
const distance = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);

/** A short unmarked approach joins an existing safe route point to the true
 * threshold. Moving the threshold also moves its gate, label and return socket;
 * an image is never moved away while its old interaction stays behind. */
export function landmarkEntrancePlacementV241(base: TerrainPointV231, kind: Kind, region: HomeworldRegionIdV68 | null): TerrainPointV231 & { approach: TerrainPointV231 } {
  const feet = landmarkGateFeetV241(kind);
  for (const ring of [0, 100, 180, 280, 400, 560, 760, 960, 1200, 1500]) {
    for (let i = 0; i < (ring ? 64 : 1); i++) {
      const angle = -Math.PI / 2 + i * Math.PI / 32;
      const point = { x: base.x + Math.cos(angle) * ring, y: base.y + Math.sin(angle) * ring };
      if (point.x < 700 || point.y < 700 || point.x > OPEN_WORLD_V231.width - 700 || point.y > OPEN_WORLD_V231.height - 700) continue;
      if (region && terrainRegionV231(point) !== region) continue;
      if (roadNetworkCollisionV237(point, 20, 'foot', base)) continue;
      const samples = Math.max(1, Math.ceil(distance(base, point) / 20));
      let safe = true;
      for (let step = 0; step <= samples && safe; step++) {
        const p = { x: base.x + (point.x - base.x) * step / samples, y: base.y + (point.y - base.y) * step / samples };
        const sample = sampleRoadTerrainV237(p); if (sample.damage > 0 || sample.blocked) safe = false;
      }
      if (!safe) continue;
      for (const foot of feet) {
        const center = { x: point.x + foot.x, y: point.y + foot.y - foot.depth / 2 };
        const radius = Math.hypot(foot.width / 2, foot.depth / 2);
        if (region && terrainRegionV231(center) !== region || roadNetworkAtV237(center, radius + 36)
          || terrainCollisionV231(center, radius + 8) || sampleRoadTerrainV237(center).damage > 0) { safe = false; break; }
        // The entire approach passes through the opening, never through a jamb.
        const dx = point.x - base.x, dy = point.y - base.y;
        const t = Math.max(0, Math.min(1, ((center.x - base.x) * dx + (center.y - base.y) * dy) / (dx * dx + dy * dy || 1)));
        if (distance(center, { x: base.x + dx * t, y: base.y + dy * t }) < radius + 35) { safe = false; break; }
      }
      if (safe) return Object.freeze({ ...point, approach: Object.freeze({ x: base.x, y: base.y }) });
    }
  }
  throw new Error('No supported landmark threshold near ' + base.x + ',' + base.y);
}
