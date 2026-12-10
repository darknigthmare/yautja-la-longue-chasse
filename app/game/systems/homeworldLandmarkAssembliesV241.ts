/**
 * V241 · Places of the existing Homeworld lore, assembled from independent art.
 * No source image represents an entire village or city. Ground, masonry,
 * gate leaves, canopy and furnishing keep independent anchors and depth.
 * This catalogue does not grant a service, discovery or campaign entitlement.
 */
import art from '../data/homeworldInstanceArtV241.json';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { instanceEntrancesV241 } from './homeworldInstancesV241';
import { landmarkGateFeetV241 } from './homeworldLandmarkLayoutV241';
import { OPEN_WORLD_V231, terrainRegionV231, terrainCollisionV231, type TerrainBoundsV231, type TerrainPointV231 } from './homeworldTerrainV231';
import { roadNetworkAtV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';

export type LandmarkAssetIdV241 = keyof typeof art.assets;
export type LandmarkLayerV241 = 'ground' | 'solid' | 'canopy';
export interface LandmarkPieceV241 extends TerrainPointV231 {
  readonly id: string;
  readonly assetId: LandmarkAssetIdV241;
  readonly src: string;
  /** Image rectangle in world units; pivot is normalized within the full image. */
  readonly width: number;
  readonly height: number;
  readonly pivot: { readonly x: number; readonly y: number };
  readonly layer: LandmarkLayerV241;
  /** Shared rigid group, preserving the reference piece offsets. */
  readonly groupId: string;
  /** Physical height above the sampled foot; the world renderer projects z. */
  readonly elevationOffset: number;
  /** Rectangle centred on x, extending north of its ground foot y. */
  readonly footprint: { readonly width: number; readonly depth: number } | null;
  readonly artisticStatus: string;
}
export interface LandmarkAssemblyV241 {
  readonly id: string;
  readonly entranceId: string | null;
  readonly sourceId: string;
  readonly zoneId: string | null;
  readonly label: string;
  readonly clan: string;
  readonly region: HomeworldRegionIdV68 | null;
  readonly kind: 'clan-hall' | 'cave' | 'capital' | 'service';
  readonly anchor: TerrainPointV231;
  readonly entrance: TerrainPointV231;
  readonly approach: TerrainPointV231;
  readonly bounds: TerrainBoundsV231;
  readonly pieces: readonly LandmarkPieceV241[];
  readonly loreStatus: 'game-original-yautja-inspired';
}
interface PieceSpec {
  assetId: LandmarkAssetIdV241; x: number; y: number; scale?: number;
  layer?: LandmarkLayerV241; footprint?: { width: number; depth: number }; group?: string;
}
interface AssemblySource {
  id: string; sourceId: string; zoneId: string | null; label: string; clan: string;
  region: HomeworldRegionIdV68 | null; x: number; y: number;
  approach?: TerrainPointV231;
  kind: LandmarkAssemblyV241['kind']; entranceId: string | null;
}
const ground = (assetId: LandmarkAssetIdV241, x: number, y: number, scale = 1): PieceSpec => ({ assetId, x, y, scale, layer: 'ground' });
const solid = (assetId: LandmarkAssetIdV241, x: number, y: number, width: number, depth: number, scale = 1): PieceSpec =>
  ({ assetId, x, y, scale, layer: 'solid', footprint: { width, depth } });
const canopy = (assetId: LandmarkAssetIdV241, x: number, y: number, scale = 1): PieceSpec => ({ assetId, x, y, scale, layer: 'canopy' });
const distance = (a: TerrainPointV231, b: TerrainPointV231) => Math.hypot(a.x - b.x, a.y - b.y);

/** These compact structural pieces leave a broad forecourt at the real portal.
 * Their separate physical feet may move along that court's perimeter to keep
 * a previously authored road open. Images are never mirrored or rotated. */
function villageRecipe(region: HomeworldRegionIdV68 | null, capital = false): PieceSpec[] {
  const scale = capital ? 1.15 : 1;
  const pieces: PieceSpec[] = [
    ground('basalt-plinth', 0, -180, 1.6), ground('basalt-plinth', 0, 170, 1.1),
    solid('gate-left', -210, -120, 90, 75), solid('gate-right', 210, -120, 90, 75),
    canopy('gate-lintel', 0, -135, 1.12),
    solid('rear-wall', -215, -430, 270, 70), solid('rear-wall', 215, -430, 270, 70),
    solid('side-wall', -390, -235, 90, 155), solid('side-wall', 390, -235, 90, 155),
    solid('watchtower', -560, -280, 135, 120),
    canopy('roof-canopy', 0, -290, 1.3),
    solid('brazier', -140, 180, 30, 30), solid('brazier', 140, 180, 30, 30),
    solid('workbench', -365, 110, 82, 50), solid('memory-stele', 365, 110, 45, 50),
  ];
  // The regional identity changes the actual arrangement and functional props,
  // rather than recolouring one complete village sprite.
  if (region === 'glass-desert' || region === 'leviathan-coast' || region === 'luminous-marshes') {
    pieces.push(solid('cistern', 550, -240, 100, 95), solid('cistern', 550, 80, 100, 95));
  } else if (region === 'thermal-caves' || region === 'ash-marches') {
    pieces.push(solid('workbench', 540, -240, 82, 50), solid('thermal-vent', 560, 80, 55, 55));
  } else if (region === 'first-city-ruins') {
    pieces.push(solid('memory-stele', 540, -240, 45, 50), solid('memory-stele', 540, 80, 45, 50));
  } else {
    pieces.push(solid('watchtower', 560, -280, 135, 120), solid('cistern', 550, 80, 100, 95));
  }
  if (capital) pieces.push(solid('watchtower', -780, -540, 135, 120), solid('watchtower', 780, -540, 135, 120),
    solid('memory-stele', -720, 180, 45, 50), solid('memory-stele', 720, 180, 45, 50));
  return pieces.map((piece, index) => ({ ...piece,
    group: index === 0 || index >= 5 && index <= 8 || index === 10 ? 'hall'
      : index >= 2 && index <= 4 ? 'gate' : undefined,
    x: piece.x * scale, y: piece.y * scale,
    scale: (piece.scale ?? 1) * scale,
    footprint: piece.footprint ? { width: piece.footprint.width * scale, depth: piece.footprint.depth * scale } : undefined }));
}
function caveRecipe(region: HomeworldRegionIdV68 | null): PieceSpec[] {
  const mineral: LandmarkAssetIdV241 = region === 'thermal-caves' || region === 'ash-marches' ? 'thermal-vent'
    : region === 'glass-desert' || region === 'cold-crown' || region === 'luminous-marshes' ? 'crystal-cluster' : 'stalagmites';
  const pieces = [ground('cavern-floor', 0, -180, 1.3), ground('cavern-floor', 0, 165, .7),
    solid('entrance-left', -225, -125, 130, 120), solid('entrance-right', 225, -125, 130, 120),
    canopy('entrance-lintel', 0, -165, .84),
    solid('cavern-corner', -420, -330, 170, 130), solid('cavern-corner', 420, -330, 170, 130),
    solid('cavern-wall', -220, -490, 260, 100), solid('cavern-wall', 220, -490, 260, 100),
    solid('stalagmites', -340, 140, 60, 55), solid(mineral, 340, 140, 48, 48),
    solid(mineral, -590, -160, 48, 48), solid('stalagmites', 590, -160, 60, 55)];
  return pieces.map((piece, index) => ({ ...piece, group: index === 0 || index >= 2 && index <= 4 ? 'gate' : undefined }));
}
function serviceRecipe(id: string): PieceSpec[] {
  const pieces = [ground('basalt-plinth', 0, -150, .85),
    solid('side-wall', -170, -150, 65, 110, .7), solid('side-wall', 170, -150, 65, 110, .7),
    canopy('roof-canopy', 0, -240, .7), solid('brazier', -170, 130, 30, 30), solid('brazier', 170, 130, 30, 30)];
  if (id === 'forges') pieces.push(solid('workbench', -260, -40, 82, 50), solid('thermal-vent', 260, -40, 55, 55));
  else if (id === 'trophies') pieces.push(solid('memory-stele', -260, -40, 45, 50), solid('memory-stele', 260, -40, 45, 50));
  else pieces.push(solid('cistern', -260, -40, 85, 75, .85), solid('side-wall', 260, -40, 65, 110, .7));
  return pieces.map((piece, index) => ({ ...piece, group: index < 4 ? 'hall' : undefined }));
}

type FootRect = { left: number; top: number; right: number; bottom: number };
type Approach = { a: TerrainPointV231; b: TerrainPointV231 };
export function landmarkPieceFootprintV241(piece: Pick<LandmarkPieceV241, 'x' | 'y' | 'footprint'>): FootRect | null {
  const f = piece.footprint;
  return f ? { left: piece.x - f.width / 2, right: piece.x + f.width / 2, top: piece.y - f.depth, bottom: piece.y } : null;
}
const overlaps = (a: FootRect, b: FootRect, gap = 0) => a.left < b.right + gap && a.right > b.left - gap && a.top < b.bottom + gap && a.bottom > b.top - gap;
function sourceRecords(): AssemblySource[] {
  const entrances = instanceEntrancesV241().map(entrance => ({ ...entrance,
    entranceId: entrance.id, sourceId: entrance.sourceId ?? entrance.id,
    region: entrance.region ?? null, clan: entrance.clan ?? 'Clans alliés',
  })) as AssemblySource[];
  // Existing V225/V231 service positions, exactly translated by the capital.
  // They keep their IDs and meanings; these structures create no new action.
  const c = OPEN_WORLD_V231.capital;
  const services = [
    { id: 'forges', label: 'Forges (sortie des convois)', dx: -350, dy: 350 },
    { id: 'trophies', label: 'Salle des trophées', dx: 350, dy: -350 },
    { id: 'kennel', label: 'Chenil des Pisteurs (CITY-28)', dx: -300, dy: -350 },
  ];
  return [...entrances, ...services.map(service => ({ id: 'capital-service-' + service.id,
    sourceId: service.id, entranceId: null, zoneId: null, label: service.label, clan: 'Clans alliés',
    region: null, x: c.x + service.dx, y: c.y + service.dy, kind: 'service' as const }))];
}

/** Keep every legacy road and each real interaction disc free. This search is
 * deterministic and bounded; it never creates walkable terrain below an image. */
function safeFoot(point: TerrainPointV231, spec: PieceSpec, source: AssemblySource, protectedPoints: readonly TerrainPointV231[], occupied: readonly FootRect[], approaches: readonly Approach[]): boolean {
  if (!spec.footprint) return true;
  const f = spec.footprint, radius = Math.hypot(f.width / 2, f.depth / 2);
  const center = { x: point.x, y: point.y - f.depth / 2 };
  if (center.x - radius < 0 || center.y - radius < 0 || center.x + radius > OPEN_WORLD_V231.width || center.y + radius > OPEN_WORLD_V231.height) return false;
  if (source.region && terrainRegionV231(center) !== source.region) return false;
  if (protectedPoints.some(p => distance(p, center) < radius + 140)) return false;
  if (roadNetworkAtV237(center, radius + 36)) return false;
  const ground = sampleRoadTerrainV237(center);
  // The foundation must have real support. A dressing rock already inside a
  // solid wall is not an approach obstruction; using its enlarged circle here
  // would reject otherwise supported native walls in densely dressed regions.
  if (ground.blocked || ground.damage > 0 || terrainCollisionV231(center, radius + 8)) return false;
  const rect = landmarkPieceFootprintV241({ ...point, footprint: f })!;
  return !occupied.some(other => overlaps(rect, other, 30)) && !approaches.some(approach => segmentIntersects(approach.a, approach.b, rect, 35));
}
function groupPlacement(specs: readonly PieceSpec[], source: AssemblySource, protectedPoints: readonly TerrainPointV231[], occupied: readonly FootRect[], approaches: readonly Approach[]): TerrainPointV231 {
  // The actual threshold was selected with these rigid sockets before the
  // instance metadata was frozen. Never move a gate away from its portal.
  if (specs[0].group === 'gate') return { x: 0, y: 0 };
  if (!specs.some(spec => spec.footprint)) return { x: 0, y: 0 };
  const offsets: TerrainPointV231[] = [{ x: 0, y: 0 }];
  for (const ring of [90, 180, 300, 450, 650, 900, 1200]) for (let i = 0; i < 16; i++) {
    const angle = -Math.PI / 2 + i * Math.PI / 8;
    offsets.push({ x: Math.cos(angle) * ring, y: Math.sin(angle) * ring });
  }
  for (const offset of offsets) if (specs.every(spec => safeFoot({ x: source.x + spec.x + offset.x,
    y: source.y + spec.y + offset.y }, spec, source, protectedPoints, occupied, approaches))) return offset;
  throw new Error('No safe landmark footing: ' + source.id + '/' + (specs[0].group ?? specs[0].assetId));
}
function buildAssemblies(): readonly LandmarkAssemblyV241[] {
  const sources = sourceRecords(), protectedPoints = sources.flatMap(source => [{ x: source.x, y: source.y }, ...(source.approach ? [source.approach] : [])]);
  const approaches = sources.map(source => ({ a: source.approach ?? source, b: source }));
  const occupied: FootRect[] = sources.flatMap(source => source.kind === 'service' ? [] : landmarkGateFeetV241(source.kind)
    .map(foot => landmarkPieceFootprintV241({ x: source.x + foot.x, y: source.y + foot.y,
      footprint: { width: foot.width, depth: foot.depth } })!));
  return Object.freeze(sources.map(source => {
    const recipe = source.kind === 'cave' ? caveRecipe(source.region)
      : source.kind === 'service' ? serviceRecipe(source.sourceId) : villageRecipe(source.region, source.kind === 'capital');
    // Structural groups are rigid: gate leaves keep their lintel; the floor,
    // rear/side walls and canopy move together. Only standalone furnishings
    // may choose an independent footing along the forecourt.
    const groups = new Map<string, { offset: TerrainPointV231; members: readonly PieceSpec[] }>();
    for (const [index, spec] of recipe.entries()) {
      const key = spec.group ?? 'piece-' + index; if (groups.has(key)) continue;
      const members = spec.group ? recipe.filter(member => member.group === spec.group) : [spec];
      const offset = groupPlacement(members, source, protectedPoints, occupied, approaches);
      groups.set(key, { offset, members });
      for (const member of members) {
        const rect = landmarkPieceFootprintV241({ x: source.x + member.x + offset.x,
          y: source.y + member.y + offset.y, footprint: member.footprint ?? null });
        if (rect && spec.group !== 'gate') occupied.push(rect);
      }
    }
    const pieces = recipe.map((spec, index): LandmarkPieceV241 => {
      const asset = art.assets[spec.assetId], scale = spec.scale ?? 1;
      const offset = groups.get(spec.group ?? 'piece-' + index)!.offset;
      const point = { x: source.x + spec.x + offset.x, y: source.y + spec.y + offset.y }, width = asset.drawWidthWorld * scale;
      const footprint = spec.footprint ? Object.freeze({ ...spec.footprint }) : null;
      const elevationOffset = spec.assetId === 'gate-lintel' ? 260 * scale
        : spec.assetId === 'entrance-lintel' ? 240 * scale : spec.assetId === 'roof-canopy' ? 200 * scale : 0;
      const piece = Object.freeze({ id: source.id + ':piece-' + index, assetId: spec.assetId, src: asset.src, ...point,
        width, height: width * asset.sourceHeight / asset.sourceWidth,
        pivot: Object.freeze({ x: asset.pivotX, y: asset.pivotY }), layer: spec.layer ?? 'solid', footprint,
        groupId: source.id + ':' + (spec.group ?? 'piece-' + index), elevationOffset,
        artisticStatus: asset.artisticStatus });
      return piece;
    });
    // Conservative full image bounds also include vertical pieces for culling.
    const minX = Math.min(source.x - 100, ...pieces.map(p => p.x - p.width * p.pivot.x));
    const maxX = Math.max(source.x + 100, ...pieces.map(p => p.x + p.width * (1 - p.pivot.x)));
    const minY = Math.min(source.y - 100, ...pieces.map(p => p.y - p.height * p.pivot.y - p.elevationOffset));
    const maxY = Math.max(source.y + 100, ...pieces.map(p => p.y + p.height * (1 - p.pivot.y)));
    const anchor = Object.freeze({ x: source.x, y: source.y });
    return Object.freeze({ id: 'assembly-' + source.id, entranceId: source.entranceId, sourceId: source.sourceId,
      zoneId: source.zoneId, label: source.label, clan: source.clan, region: source.region, kind: source.kind,
      anchor, entrance: anchor, approach: Object.freeze({ ...(source.approach ?? anchor) }), bounds: Object.freeze({ x: minX, y: minY, width: maxX - minX, height: maxY - minY }),
      pieces: Object.freeze(pieces), loreStatus: 'game-original-yautja-inspired' as const });
  }));
}
let cached: readonly LandmarkAssemblyV241[] | null = null;
export function homeworldLandmarkAssembliesV241(): readonly LandmarkAssemblyV241[] {
  return cached ??= buildAssemblies();
}
export function homeworldLandmarkAssembliesInBoundsV241(bounds: TerrainBoundsV231): readonly LandmarkAssemblyV241[] {
  if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isFinite) || bounds.width < 0 || bounds.height < 0) return [];
  const rect = { left: bounds.x, top: bounds.y, right: bounds.x + bounds.width, bottom: bounds.y + bounds.height };
  return homeworldLandmarkAssembliesV241().filter(assembly => overlaps(rect, { left: assembly.bounds.x, top: assembly.bounds.y,
    right: assembly.bounds.x + assembly.bounds.width, bottom: assembly.bounds.y + assembly.bounds.height }));
}
function segmentIntersects(a: TerrainPointV231, b: TerrainPointV231, rect: FootRect, radius: number): boolean {
  let low = 0, high = 1;
  for (const [origin, delta, min, max] of [[a.x, b.x - a.x, rect.left - radius, rect.right + radius],
    [a.y, b.y - a.y, rect.top - radius, rect.bottom + radius]]) {
    if (Math.abs(delta) < 1e-10) { if (origin < min || origin > max) return false; continue; }
    const entry = (min - origin) / delta, exit = (max - origin) / delta;
    low = Math.max(low, Math.min(entry, exit)); high = Math.min(high, Math.max(entry, exit));
    if (low > high) return false;
  }
  return true;
}
/** Physical footprints match the same assembled solid pieces shown by the
 * renderer. Call only for the V241 surface; interiors own their own walls. */
export function homeworldLandmarkCollisionV241(point: TerrainPointV231, radius = 20, from: TerrainPointV231 = point): boolean {
  if (![point.x, point.y, from.x, from.y, radius].every(Number.isFinite) || radius < 0) return true;
  const bounds = { x: Math.min(point.x, from.x) - radius, y: Math.min(point.y, from.y) - radius,
    width: Math.abs(point.x - from.x) + 2 * radius, height: Math.abs(point.y - from.y) + 2 * radius };
  return homeworldLandmarkAssembliesInBoundsV241(bounds).some(assembly => assembly.pieces.some(piece => {
    const rect = landmarkPieceFootprintV241(piece); return rect !== null && segmentIntersects(from, point, rect, radius);
  }));
}
