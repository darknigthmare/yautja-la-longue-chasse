/** Expanded layouts have their own world/scene identities. The V2 catalogue and
 * old deployment coordinates remain immutable. Distances grow, bodies and props
 * keep their physical dimensions; jump gaps never grow with the territory. */
import type { ReserveHuntWorldV2, ReserveHuntSceneV2, ReservePointV2, ReservePropV2, ReservePlatformV2 } from './reserveHuntWorldsV2';
import type { ReserveHabitatSceneV2 } from './reserveHuntHabitatWorldsV2';
import type { ReserveHabitatCoverV1 } from './reserveHuntHabitatWorldsV1';

export const RESERVE_EXPANSE_SUFFIX_V3 = '-expanse-v3';
export const reserveExpanseIdV3 = (id: string) => id.endsWith(RESERVE_EXPANSE_SUFFIX_V3) ? id : id + RESERVE_EXPANSE_SUFFIX_V3;
export const reserveOriginalIdV3 = (id: string) => id.endsWith(RESERVE_EXPANSE_SUFFIX_V3) ? id.slice(0, -RESERVE_EXPANSE_SUFFIX_V3.length) : id;
export function reserveExpanseScaleV3(scene: Pick<ReserveHuntSceneV2, 'mode'>) {
  return { x: 2.4, y: scene.mode === 'side' ? 1 : scene.mode === 'belt' ? 1.8 : 2.2 };
}
const distance = (a: ReservePointV2, b: ReservePointV2) => Math.hypot(a.x - b.x, a.y - b.y);
const clear = (scene: ReserveHuntSceneV2, point: ReservePointV2, radius = 44) =>
  point.x >= radius && point.y >= radius && point.x <= scene.width - radius && point.y <= scene.height - radius
  && !scene.obstacles.some(rect => point.x + radius > rect.x && point.x - radius < rect.x + rect.width
    && point.y + radius > rect.y && point.y - radius < rect.y + rect.height);

export function buildReserveExpanseWorldV3(source: ReserveHuntWorldV2): ReserveHuntWorldV2 {
  const worldId = reserveExpanseIdV3(source.id);
  const point = <T extends ReservePointV2>(value: T, mode: ReserveHuntSceneV2['mode']): T => {
    const scale = reserveExpanseScaleV3({ mode });
    return { ...value, x: value.x * scale.x, y: value.y * scale.y };
  };
  const located = <T extends ReservePointV2 & { sceneId: string }>(value: T): T => ({
    ...point(value, source.scenes.find(scene => scene.id === value.sceneId)!.mode), sceneId: reserveExpanseIdV3(value.sceneId),
  });
  const scenes = source.scenes.map(original => {
    const scale = reserveExpanseScaleV3(original);
    const props: ReservePropV2[] = original.props.map(prop => point(prop, original.mode));
    const platforms: ReservePlatformV2[] = original.platforms.map(platform => ({ ...platform, x: platform.x * scale.x }));
    for (const obstacle of original.obstacles) {
      const prop = props.find(prop => prop.id === obstacle.id), reference = original.props.find(prop => prop.id === obstacle.id);
      if (prop && reference) {
        prop.x = obstacle.x * scale.x + reference.x - obstacle.x;
        prop.y = obstacle.y * scale.y + reference.y - obstacle.y;
      }
    }
    // Keep each platform's visual top on its real collision surface. Wider
    // stretches receive additional supports rather than stretched artwork.
    for (const platform of platforms) {
      const prop = props.find(prop => prop.id === platform.id);
      if (prop) { prop.x = platform.x + platform.width / 2; prop.width = platform.width; }
    }
    const authored = [...platforms].sort((a, b) => a.x - b.x);
    for (let i = 1; i < authored.length; i++) {
      const left = authored[i - 1], right = authored[i], space = right.x - left.x - left.width;
      const width = 195, count = Math.max(0, Math.ceil((space - 110) / (width + 110)));
      const gap = (space - count * width) / (count + 1);
      for (let n = 0; n < count; n++) {
        const t = (n + 1) / (count + 1);
        const x = left.x + left.width + gap + n * (width + gap);
        const z = Math.round(left.z + (right.z - left.z) * t);
        const id = `approach-${i}-${n}`, art = original.props.find(prop => prop.id === left.id)!;
        platforms.push({ id, x, width, z, kind: left.kind, oneWay: true });
        props.push({ ...art, id, x: x + width / 2, y: original.height / 2, width, z: z - art.height });
      }
    }
    const scene: ReserveHuntSceneV2 = {
      ...original, id: reserveExpanseIdV3(original.id), worldId,
      width: original.width * scale.x, height: original.height * scale.y,
      spawn: point(original.spawn, original.mode),
      portals: original.portals.map(portal => {
        const at = point(portal, original.mode), dx = portal.spawn.x - portal.x, dy = portal.spawn.y - portal.y;
        return { ...at, id: reserveExpanseIdV3(portal.id), targetSceneId: reserveExpanseIdV3(portal.targetSceneId),
          targetPortalId: reserveExpanseIdV3(portal.targetPortalId), spawn: { x: at.x + dx, y: at.y + dy } };
      }),
      obstacles: original.obstacles.map(rect => point(rect, original.mode)),
      gaps: original.gaps.map(gap => ({ ...gap, x: gap.x * scale.x })),
      platforms: platforms.sort((a, b) => a.x - b.x),
      surfaces: original.surfaces.map(rect => ({ ...point(rect, original.mode), width: rect.width * scale.x, height: rect.height * scale.y })),
      hazards: original.hazards.map(rect => point(rect, original.mode)), props,
    };
    if (scene.mode === 'side') {
      // A succession of landmarks gives the longer route a readable cadence.
      const support = original.props.find(prop => prop.layer === 'back');
      if (support) for (let x = 560; x < scene.width - 300; x += 560)
        props.push({ ...support, id: `distant-support-${x}`, x, height: Math.min(540, support.height * 1.3), layer: 'back' });
    } else {
      const protectedPoints = [scene.spawn, ...scene.portals.flatMap(portal => [portal, portal.spawn]),
        ...[source.extraction, source.escape, ...source.dropZones].filter(p => p.sceneId === original.id).map(p => point(p, original.mode))];
      const families = original.obstacles.flatMap(obstacle => {
        const art = original.props.find(prop => prop.id === obstacle.id);
        return art ? [{ obstacle, art }] : [];
      });
      const obstacles = [...scene.obstacles];
      // Staggered cover islands leave continuous lanes on both sides. Obstacle
      // dimensions remain near one body, with at least a mount-width margin.
      if (families.length) for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
        const { obstacle: archetype, art } = families[(col + row * 2) % families.length];
        const at = { x: scene.width * (.16 + col * .165) + (row % 2) * 90, y: scene.height * (.2 + row * .29) };
        if (protectedPoints.some(p => distance(p, at) < 215) || !clear({ ...scene, obstacles }, at, 145)) continue;
        const id = `cover-island-${row}-${col}`, width = 96 + col % 2 * 24, height = 72 + row * 8;
        obstacles.push({ id, kind: archetype.kind, x: at.x - width / 2, y: at.y - height / 2, width, height });
        props.push({ ...art, id, x: at.x, y: at.y + height / 2, width: Math.min(art.width, 220), height: Math.min(art.height, 290) });
      }
      scene.obstacles = obstacles;
    }
    return scene;
  });
  return { ...source, id: worldId, entrySceneId: reserveExpanseIdV3(source.entrySceneId), scenes,
    description: source.description + ' Les grands secteurs prolongent les approches, avec des couverts espacés, des voies montables et des paliers de traverse.',
    extraction: located(source.extraction), escape: located(source.escape), dropZones: source.dropZones.map(located) };
}

/** Habitat is authored on the expanded geometry. Each little branch network
 * stays within a safe span; distance scaling never stretches a jump arc. */
export function buildReserveExpanseHabitatV3(scene: ReserveHuntSceneV2, template: ReserveHabitatSceneV2): ReserveHabitatSceneV2 {
  const scale = reserveExpanseScaleV3(scene), baseId = template.sceneId;
  const rename = (id: string) => id.replace(baseId, scene.id);
  const nonCanopy: ReserveHabitatCoverV1[] = template.covers.filter(cover => cover.kind !== 'canopy').map(cover => {
    const platform = scene.mode === 'side' && cover.minZ > 0 ? scene.platforms.find(p => p.z === cover.minZ && Math.abs(p.x - cover.x * scale.x) < 400) : null;
    return { ...cover, id: rename(cover.id), x: platform ? platform.x + 24 : cover.x * scale.x,
      y: cover.y * scale.y, width: platform ? Math.min(cover.width, platform.width - 48) : cover.width };
  }).filter(cover => clear(scene, { x: cover.x + cover.width / 2, y: cover.y + cover.height / 2 }, 24));
  const perches: ReserveHabitatSceneV2['perches'][number][] = [];
  const trees: ReserveHabitatSceneV2['trees'][number][] = [];
  const links: ReserveHabitatSceneV2['links'][number][] = [];
  const foliage = template.covers.find(cover => cover.kind === 'canopy');
  for (const [index, original] of template.trees.entries()) {
    const base = template.perches.find(perch => perch.id === original.entryPerchId)!;
    let at = { x: original.x * scale.x, y: original.y * scale.y }, z = base.z;
    if (scene.mode === 'side') {
      // Re-anchor a trunk onto the actual new support. Scaling its old centre
      // independently would move it into the gap beside that support.
      const platform = [...scene.platforms].sort((a, b) => Math.abs(a.x + a.width / 2 - at.x) - Math.abs(b.x + b.width / 2 - at.x))[0];
      if (!platform || Math.abs(platform.x + platform.width / 2 - at.x) > 340) continue;
      at = { x: platform.x + platform.width / 2, y: scene.height / 2 };
      z = Math.max(base.z, platform.z + 66);
    } else {
      const candidates = [at, { x: at.x - 170, y: at.y }, { x: at.x + 170, y: at.y },
        { x: at.x, y: at.y - 170 }, { x: at.x, y: at.y + 170 }, { x: at.x + 170, y: at.y - 170 }];
      const site = candidates.find(point => clear(scene, point, 105) && trees.every(tree => distance(tree, point) > 150));
      if (!site) continue;
      at = site;
    }
    if (!clear(scene, at, 105)) continue;
    const id = rename(original.id), perchId = `${id}:perch`;
    trees.push({ ...original, ...at, id, entryPerchId: perchId, height: z + 112 });
    perches.push({ ...base, ...at, id: perchId, treeId: id, z });
    let other = { x: at.x + 230, y: scene.mode === 'isometric' ? at.y - 110 : at.y };
    let nextZ = z + (index % 2 ? -16 : 18);
    if (scene.mode === 'side') {
      const platform = [...scene.platforms].filter(p => p.x + p.width / 2 > at.x + 150 && p.x + p.width / 2 < at.x + 300)
        .sort((a, b) => Math.abs(a.x + a.width / 2 - other.x) - Math.abs(b.x + b.width / 2 - other.x))[0];
      if (!platform) continue;
      other = { x: platform.x + platform.width / 2, y: at.y };
      nextZ = Math.max(nextZ, platform.z + 58);
    }
    if (!clear(scene, other, 105) || trees.some(tree => distance(tree, other) < 150)) continue;
    const nextId = `${id}:relay`, nextPerch = `${nextId}:perch`;
    trees.push({ ...original, ...other, id: nextId, entryPerchId: nextPerch, height: nextZ + 112, label: `${original.label} · ramure voisine` });
    perches.push({ ...base, ...other, id: nextPerch, treeId: nextId, z: nextZ });
    links.push({ id: `${id}:link`, fromPerchId: perchId, toPerchId: nextPerch });
  }
  const covers = [...nonCanopy];
  if (foliage) for (const perch of perches) {
    const axis = perch.axis ?? { x: 1, y: 0 }, width = Math.abs(axis.x) * perch.width + 24, height = Math.max(48, Math.abs(axis.y) * perch.width + 24);
    covers.push({ ...foliage, id: `${perch.id}:foliage`, x: perch.x - width / 2, y: perch.y - height / 2,
      width, height, minZ: perch.z - 10, maxZ: perch.z + 60 });
  }
  // Additional concealment follows the same physical footprint as rendering.
  const floorCover = template.covers.find(cover => cover.minZ === 0);
  if (floorCover) for (let i = 0; i < (scene.mode === 'side' ? 3 : 9); i++) {
    const at = { x: scene.width * (.12 + (i % 3) * .34), y: scene.mode === 'side' ? scene.height / 2 : scene.height * (.14 + Math.floor(i / 3) * .34) };
    if (!clear(scene, at, 110) || scene.portals.some(portal => distance(portal, at) < 200)
      || scene.mode === 'side' && scene.gaps.some(gap => at.x > gap.x - 120 && at.x < gap.x + gap.width + 120)) continue;
    covers.push({ ...floorCover, id: `${scene.id}:shelter-${i}`, label: `${floorCover.label} · abri de traverse`,
      x: at.x - floorCover.width / 2, y: at.y - floorCover.height / 2 });
  }
  return { sceneId: scene.id, trees, perches, links, covers };
}
