/** Additional authored habitat for terrainRules habitat-v4 only. The original
 * eight arenas and their exported V1 catalogue remain byte-for-byte unchanged. */
import { RESERVE_HABITAT_ART_V1 as ART, RESERVE_HABITAT_SCENES_V1, reserveHuntHabitatSceneV1,
  type ReserveHabitatCoverV1, type ReserveHabitatSceneV1 } from './reserveHuntHabitatWorldsV1';
import type { ReserveHabitatPerchV2 } from './reserveHuntHabitatGeometryV2';
import { RESERVE_HUNT_WORLDS_V3 } from './reserveHuntWorldsV2';
import { buildReserveExpanseHabitatV3, reserveOriginalIdV3 } from './reserveHuntExpanseV3';

export interface ReserveHabitatSceneV2 extends Omit<ReserveHabitatSceneV1, 'perches'> {
  perches: readonly ReserveHabitatPerchV2[];
}
type CoverDraft = [id: string, label: string, x: number, y: number, width: number, height: number,
  kind?: ReserveHabitatCoverV1['kind'], z?: number];
type TreeDraft = [id: string, label: string, x: number, y: number, z: number];
function habitat(sceneId: string, mode: 'isometric' | 'side', drafts: CoverDraft[], trees: TreeDraft[] = [],
  connections: readonly [string, string][] = []): ReserveHabitatSceneV2 {
  const axis = mode === 'isometric' ? { x: Math.SQRT1_2, y: -Math.SQRT1_2 } : { x: 1, y: 0 };
  const perches: ReserveHabitatPerchV2[] = trees.map(([id, , x, y, z]) => ({
    id: `${sceneId}:${id}:perch`, treeId: `${sceneId}:${id}`, x, y, z, width: 168, axis,
  }));
  const covers: ReserveHabitatCoverV1[] = drafts.map(([id, label, x, y, width, height, kind = 'fern', z = 0]) => ({
    id: `${sceneId}:${id}`, label, x, y, width, height, kind, minZ: z,
    maxZ: z + (kind === 'rocks' || kind === 'wreckage' ? 52 : 64),
    density: kind === 'rocks' || kind === 'wreckage' ? .82 : .9,
    art: kind === 'rocks' ? sceneId.startsWith('iskhel-') ? '/game/assets/v19/biome-decor/ice/plt/plt-glacier-shelf-01-low-wide.webp' : ART.rock
      : kind === 'wreckage' ? ART.wreckage : kind === 'reeds' ? ART.reeds : ART.fern,
  }));
  for (const perch of perches) {
    const width = Math.abs(axis.x) * perch.width + 24, height = Math.max(48, Math.abs(axis.y) * perch.width + 24);
    covers.push({ id: `${perch.id}:foliage`, label: 'Feuillage de la ramure', kind: 'canopy',
      x: perch.x - width / 2, y: perch.y - height / 2, width, height,
      minZ: perch.z - 10, maxZ: perch.z + 60, density: .84, art: ART.foliage });
  }
  return { sceneId, perches, covers,
    trees: trees.map(([id, label, x, y, z]) => ({ id: `${sceneId}:${id}`, label, x, y,
      entryPerchId: `${sceneId}:${id}:perch`, art: ART.trunk, width: 124, height: z + 112 })),
    links: connections.map(([a, b]) => ({ id: `${sceneId}:${a}-${b}`, fromPerchId: `${sceneId}:${a}:perch`, toPerchId: `${sceneId}:${b}:perch` })) };
}
const pairs: readonly [string, string][] = [['west', 'east'], ['low-west', 'low-east']];
const iso = 'isometric', side = 'side';
export const RESERVE_HABITAT_ADDITIONAL_SCENES_V2: readonly ReserveHabitatSceneV2[] = [
  habitat('vharuun-landing', iso, [
    ['north-fern', 'Fougères de la rive haute', 260, 45, 150, 90],
    ['idol-brush', 'Fourré à l’est de l’idole', 650, 330, 155, 95, 'brush'],
    ['return-fern', 'Fougères du retour', 330, 565, 175, 90],
  ], [['west', 'Figuier de l’aiguade', 300, 390, 158], ['east', 'Ramure de la rive haute', 510, 180, 178],
    ['low-west', 'Figuier de la berge basse', 560, 610, 158], ['low-east', 'Ramure du gué', 770, 400, 178]], pairs),
  habitat('vharuun-roots', side, [
    ['floor-west', 'Fougères sous les racines', 290, 80, 160, 80],
    ['floor-east', 'Fourré après la faille', 1140, 80, 150, 80, 'brush'],
    ['upper-root', 'Fougères du palier haut', 565, 80, 140, 80, 'fern', 116],
  ], [['west', 'Figuier de l’entrée des racines', 235, 120, 190], ['east', 'Ramure de la traverse', 565, 120, 210],
    ['low-west', 'Figuier de la rive opposée', 970, 120, 210], ['low-east', 'Ramure de la sortie', 1270, 120, 190]], pairs),
  habitat('vharuun-confluence', iso, [
    ['north-brush', 'Fourré des pierres hautes', 60, 70, 130, 110, 'brush'],
    ['middle-fern', 'Fougères du passage des pierres', 650, 280, 100, 100],
    ['south-reeds', 'Roseaux de la confluence basse', 350, 645, 180, 105, 'reeds'],
  ], [['west', 'Figuier du passage ouest', 230, 440, 158], ['east', 'Ramure des pierres hautes', 430, 240, 178],
    ['low-west', 'Figuier du chemin montable', 520, 730, 158], ['low-east', 'Ramure de la berge orientale', 735, 515, 178]], pairs),
  habitat('vharuun-canopy', side, [
    ['floor-entry', 'Fougères de l’approche des figuiers', 315, 80, 160, 80],
    ['floor-return', 'Fourré après la seconde faille', 1360, 80, 130, 80, 'brush'],
    ['branch-shelter', 'Feuillage du palier central', 635, 80, 150, 80, 'fern', 116],
  ], [['west', 'Figuier de la première terrasse', 400, 120, 190], ['east', 'Ramure de la première faille', 710, 120, 210],
    ['low-west', 'Figuier de la couronne haute', 1040, 120, 210], ['low-east', 'Ramure de la rive de sortie', 1345, 120, 194]], pairs),
  habitat('vharuun-deep', iso, [
    ['north-reeds', 'Roseaux en amont du relais', 545, 45, 180, 105, 'reeds'],
    ['east-brush', 'Fourré de la piste orientale', 900, 355, 150, 100, 'brush'],
    ['low-fern', 'Fougères au-dessus du bassin bas', 470, 735, 180, 115],
  ], [['west', 'Figuier du relais', 550, 400, 158], ['east', 'Ramure de l’idole haute', 760, 190, 178],
    ['low-west', 'Figuier du bassin inférieur', 380, 805, 158], ['low-east', 'Ramure du passage du relais', 585, 600, 178]], pairs),
  habitat('avar-landing', iso, [
    ['upper-fern', 'Fougères du perchoir haut', 300, 45, 155, 105],
    ['middle-brush', 'Fourré derrière le tronc fendu', 435, 355, 130, 105, 'brush'],
    ['low-fern', 'Fougères de la trouée basse', 440, 755, 160, 110],
  ], [['west', 'Figuier du perchoir de retour', 160, 450, 158], ['east', 'Ramure du tronc fendu', 360, 250, 178],
    ['low-west', 'Figuier de la trouée', 330, 830, 158], ['low-east', 'Ramure de la terrasse basse', 545, 615, 178]], pairs),
  habitat('avar-split-bough', side, [
    ['floor-west', 'Fourré de la première couronne', 310, 80, 155, 80, 'brush'],
    ['floor-east', 'Fougères après la ramure fendue', 1310, 80, 160, 80],
    ['upper-bough', 'Feuillage du palier de veille', 630, 80, 155, 80, 'fern', 116],
  ], [['west', 'Figuier de la couronne basse', 385, 120, 190], ['east', 'Ramure de la faille', 707.5, 120, 210],
    ['low-west', 'Figuier de la couronne haute', 1057.5, 120, 210], ['low-east', 'Ramure du sous-bois', 1380, 120, 194]], pairs),
  habitat('avar-crowns', iso, [
    ['north-brush', 'Fourré de la voûte haute', 420, 65, 170, 100, 'brush'],
    ['east-fern', 'Fougères au-delà du contrefort', 675, 350, 180, 105],
    ['low-reeds', 'Roseaux de la halte basse', 470, 765, 175, 105, 'reeds'],
  ], [['west', 'Figuier de la halte ouest', 170, 470, 158], ['east', 'Ramure des couronnes jointes', 370, 270, 178],
    ['low-west', 'Figuier de la couronne basse', 590, 775, 158], ['low-east', 'Ramure au-delà du contrefort', 800, 565, 178]], pairs),
  habitat('avar-vines', side, [
    ['floor-west', 'Fougères sous le premier ponton', 325, 80, 160, 80],
    ['floor-east', 'Fourré de la seconde rive', 1350, 80, 140, 80, 'brush'],
    ['root-shelter', 'Feuillage du palier entre les ponts', 655, 80, 150, 80, 'fern', 116],
  ], [['west', 'Figuier du ponton d’entrée', 410, 120, 190], ['east', 'Ramure du premier pont', 730, 120, 210],
    ['low-west', 'Figuier du ponton haut', 1075, 120, 210], ['low-east', 'Ramure de la seconde rive', 1390, 120, 194]], pairs),
  habitat('avar-nest', iso, [
    ['north-brush', 'Fourré en amont du nid', 370, 65, 160, 110, 'brush'],
    ['east-fern', 'Fougères de la piste du grand arbre', 575, 430, 155, 125],
    ['low-fern', 'Fougères de la piste basse', 315, 810, 165, 110],
  ], [['west', 'Figuier de la rive du nid', 150, 520, 158], ['east', 'Ramure du grand arbre', 350, 320, 178],
    ['low-west', 'Figuier du bassin du nid', 535, 970, 158], ['low-east', 'Ramure de la piste orientale', 745, 760, 178]], pairs),
  habitat('khar-landing', iso, [
    ['north-scree', 'Éboulis du départ haut', 650, 45, 165, 90, 'rocks'],
    ['middle-scree', 'Creux derrière les cargaisons', 770, 275, 145, 95, 'rocks'],
    ['south-scree', 'Éboulis de la piste basse', 330, 500, 155, 100, 'rocks'],
  ]),
  habitat('khar-scarp', side, [
    ['floor-west', 'Éboulis avant la faille du vent', 315, 80, 140, 80, 'rocks'],
    ['floor-east', 'Éboulis de la corniche basse', 1260, 80, 140, 80, 'rocks'],
    ['shelf-cover', 'Creux du palier de grès', 620, 80, 145, 80, 'rocks', 116],
  ]),
  habitat('khar-monolith', iso, [
    ['north-scree', 'Éboulis de l’ombre haute', 785, 70, 175, 110, 'rocks'],
    ['west-scree', 'Creux à l’ouest du monolithe', 245, 350, 175, 110, 'rocks'],
    ['south-scree', 'Éboulis du retour des nacelles', 610, 595, 180, 110, 'rocks'],
  ]),
  habitat('khar-mine', side, [
    ['floor-west', 'Éboulis sous le premier portique', 285, 80, 150, 80, 'rocks'],
    ['floor-east', 'Creux au-delà des scories', 1270, 80, 115, 80, 'rocks'],
    ['shelf-cover', 'Éboulis du palier de verre', 595, 80, 135, 80, 'rocks', 116],
  ]),
  habitat('khar-cirque', iso, [
    ['north-scree', 'Éboulis du haut cirque', 435, 50, 165, 105, 'rocks'],
    ['east-scree', 'Creux de la piste de l’antenne', 825, 330, 165, 110, 'rocks'],
    ['south-scree', 'Éboulis de la cuvette basse', 445, 675, 165, 105, 'rocks'],
  ]),
  habitat('iskhel-landing', iso, [
    ['north-debris', 'Débris de la glace haute', 430, 80, 165, 105, 'wreckage'],
    ['east-debris', 'Débris de la moraine orientale', 675, 440, 155, 105, 'wreckage'],
    ['low-debris', 'Débris en retrait des balises', 365, 735, 170, 105, 'wreckage'],
  ]),
  habitat('iskhel-crevasse', side, [
    ['floor-west', 'Débris avant la crevasse', 285, 80, 150, 80, 'wreckage'],
    ['floor-east', 'Débris de la rive opposée', 1235, 80, 155, 80, 'wreckage'],
    ['shelf-cover', 'Creux de la banquette haute', 605, 80, 140, 80, 'rocks', 116],
  ]),
  habitat('iskhel-lake', iso, [
    ['north-debris', 'Débris du bord septentrional', 440, 70, 165, 105, 'wreckage'],
    ['east-debris', 'Débris sur la moraine stable', 700, 410, 165, 110, 'wreckage'],
    ['low-debris', 'Débris de la piste de retour', 710, 755, 170, 105, 'wreckage'],
  ]),
  habitat('iskhel-conduit', side, [
    ['floor-west', 'Débris sous les premiers étais', 280, 80, 140, 80, 'wreckage'],
    ['floor-east', 'Débris après les évents', 1165, 80, 125, 80, 'wreckage'],
    ['deck-cover', 'Débris du ponton de veille', 580, 80, 145, 80, 'wreckage', 116],
  ]),
  habitat('iskhel-pass', iso, [
    ['north-debris', 'Débris en amont du dernier feu', 345, 90, 160, 105, 'wreckage'],
    ['east-debris', 'Débris de la crête stable', 605, 425, 155, 110, 'wreckage'],
    ['low-debris', 'Débris du vallon inférieur', 260, 825, 170, 105, 'wreckage'],
  ]),
];
export const RESERVE_HABITAT_SCENES_V2: readonly ReserveHabitatSceneV2[] = [...RESERVE_HABITAT_SCENES_V1, ...RESERVE_HABITAT_ADDITIONAL_SCENES_V2];
export const RESERVE_HABITAT_SCENES_V3: readonly ReserveHabitatSceneV2[] = RESERVE_HUNT_WORLDS_V3.flatMap(world =>
  world.scenes.map(scene => buildReserveExpanseHabitatV3(scene, RESERVE_HABITAT_SCENES_V2.find(habitat => habitat.sceneId === reserveOriginalIdV3(scene.id))!)));
export function reserveHuntHabitatSceneForRulesV1(sceneId: string, version: 1 | 2 | 3 = 1): ReserveHabitatSceneV2 | undefined {
  return version === 3 ? RESERVE_HABITAT_SCENES_V2.find(scene => scene.sceneId === sceneId)
    ?? RESERVE_HABITAT_SCENES_V3.find(scene => scene.sceneId === sceneId) : reserveHuntHabitatSceneV1(sceneId);
}
