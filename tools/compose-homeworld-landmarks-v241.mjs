/** Reassemble the actual V241 exterior pieces as inspectable references.
 * This is deterministic composition of existing sprites, not image generation.
 * The native world keeps the same projection, pivots, elevation and depth order.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { homeworldSceneSsrV78 } from '../tests/helpers/homeworld-scene-ssr-v78.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'art-source/homeworld-instances-v241/assemblies');
const loader = homeworldSceneSsrV78(root);
const catalogue = loader.load('app/game/systems/homeworldLandmarkAssembliesV241.ts').homeworldLandmarkAssembliesV241();
const { sampleRoadTerrainV237 } = loader.load('app/game/systems/homeworldRoadNetworkV237.ts');
const digest = value => createHash('sha256').update(value).digest('hex');
const groups = [
  { id: 'grotte-couronne-froide', label: 'Grottes du Dernier Givre · assemblage extérieur',
    assemblies: catalogue.filter(a => a.entranceId === 'cave-cold-crown') },
  { id: 'clan-citernes', label: 'Village des Citernes · assemblage extérieur',
    assemblies: catalogue.filter(a => a.entranceId === 'clan-verre-citernes') },
  { id: 'capitale-clan-et-services', label: 'Capitale · maison du clan, forges, trophées et chenil',
    assemblies: catalogue.filter(a => a.kind === 'capital' || a.kind === 'service') },
];
await fs.mkdir(output, { recursive: true });
const references = [];
for (const group of groups) {
  if (!group.assemblies.length) throw Error('Missing production composition: ' + group.id);
  const anchor = group.assemblies[0].anchor, altitude = sampleRoadTerrainV237(anchor).elevation;
  const pieces = group.assemblies.flatMap(a => a.pieces);
  // The world paints all ground pieces first; non-ground pieces enter the actor
  // queue sorted by the physical y foot (stable when equal).
  const ordered = [...pieces.filter(p => p.layer === 'ground'), ...pieces.filter(p => p.layer !== 'ground').sort((a, b) => a.y - b.y)];
  const placements = ordered.map(piece => {
    const terrainElevation = sampleRoadTerrainV237(piece).elevation;
    const projected = { x: piece.x - anchor.x,
      y: (piece.y - anchor.y) * .8 - (terrainElevation + piece.elevationOffset - altitude) * .6 };
    return { piece, terrainElevation, projected,
      left: projected.x - piece.width * piece.pivot.x, top: projected.y - piece.height * piece.pivot.y };
  });
  const left = Math.min(...placements.map(p => p.left)), top = Math.min(...placements.map(p => p.top));
  const right = Math.max(...placements.map(p => p.left + p.piece.width)), bottom = Math.max(...placements.map(p => p.top + p.piece.height));
  const zoom = Math.min(1, 2000 / (right - left), 2000 / (bottom - top)), margin = 64;
  const width = Math.ceil((right - left) * zoom) + 2 * margin, height = Math.ceil((bottom - top) * zoom) + 2 * margin;
  const composites = [], records = [];
  for (const [order, placement] of placements.entries()) {
    const { piece } = placement, source = await fs.readFile(path.join(root, 'public', piece.src));
    const imageWidth = Math.max(1, Math.round(piece.width * zoom)), imageHeight = Math.max(1, Math.round(piece.height * zoom));
    const x = Math.round((placement.left - left) * zoom) + margin, y = Math.round((placement.top - top) * zoom) + margin;
    const input = await sharp(source).resize(imageWidth, imageHeight, { fit: 'fill', kernel: 'cubic' }).png().toBuffer();
    composites.push({ input, left: x, top: y });
    records.push({ order, id: piece.id, groupId: piece.groupId, assetId: piece.assetId, src: piece.src, sha256: digest(source),
      layer: piece.layer, world: { x: piece.x, y: piece.y, terrainElevation: placement.terrainElevation, elevationOffset: piece.elevationOffset },
      imageWorld: { width: piece.width, height: piece.height, pivot: piece.pivot }, footprint: piece.footprint,
      projectedAtZoomOne: { ...placement.projected, left: placement.left, top: placement.top },
      raster: { x, y, width: imageWidth, height: imageHeight }, artisticStatus: piece.artisticStatus });
  }
  const image = await sharp({ create: { width, height, channels: 4, background: { r: 14, g: 21, b: 18, alpha: 1 } } })
    .composite(composites).png().toBuffer();
  const imagePath = path.join(output, group.id + '.png'); await fs.writeFile(imagePath, image);
  const reference = { id: group.id, label: group.label, image: path.relative(root, imagePath).split(path.sep).join('/'),
    sha256: digest(image), width, height, zoom, margin, anchor, altitude, projection: { groundY: .8, elevationY: .6 },
    cropAtZoomOne: { left, top, right, bottom },
    assemblies: group.assemblies.map(a => ({ id: a.id, entranceId: a.entranceId, label: a.label, clan: a.clan,
      region: a.region, sourceId: a.sourceId, entrance: a.entrance, approach: a.approach, bounds: a.bounds })), pieces: records };
  references.push(reference);
  await fs.writeFile(path.join(output, group.id + '.json'), JSON.stringify(reference, null, 2) + '\n');
}
const manifest = { version: 241, purpose: 'deterministic-production-piece-composition-reference',
  generator: 'tools/compose-homeworld-landmarks-v241.mjs',
  renderer: 'app/game/homeworldTraversalRendererV231.ts#drawLandmarkPieceV241',
  constraints: { originalPixelsRetained: true, newImageGeneration: false, wholeVillageRuntimeSprite: false,
    sourceProjectionAndPivots: true, pieceDepthOrder: 'ground first; other pieces stable physical y order',
    actorOcclusion: 'No actor in reference; all pieces at opacity 1.',
    background: '#0e1512', rasterization: 'Sharp cubic resize; final image positions and dimensions rounded to nearest pixel.',
    screenshot: false, canonOneToOneValidated: false, humanArtisticValidation: false },
  sources: await Promise.all(['app/game/systems/homeworldLandmarkAssembliesV241.ts', 'app/game/systems/homeworldLandmarkLayoutV241.ts',
    'app/game/systems/homeworldInstancesV241.ts', 'app/game/data/homeworldInstanceArtV241.json'].map(async file => ({ file, sha256: digest(await fs.readFile(path.join(root, file))) }))),
  references: references.map(({ pieces, ...rest }) => ({ ...rest, pieceCount: pieces.length, positions: rest.id + '.json' })) };
await fs.writeFile(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify({ references: references.map(r => ({ id: r.id, pieces: r.pieces.length, width: r.width, height: r.height, sha256: r.sha256 })) }, null, 2));
