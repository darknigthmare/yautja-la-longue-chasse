/** Authored habitat for newly launched reserve hunts. Ground depth (y) and
 * branch elevation (z) are independent. These are original level layouts, not
 * locations or numerical rules claimed to be canonical Predator material.
 * Kept outside the V2 world catalogue so historical sorties retain their rules. */
import type { ReservePointV2, ReserveRectV2 } from './reserveHuntWorldsV2';

export interface ReserveHabitatTreeV1 extends ReservePointV2 {
  id: string; label: string; entryPerchId: string;
  art?: string; width?: number; height?: number;
}
export interface ReserveHabitatPerchV1 extends ReservePointV2 {
  id: string; treeId: string; z: number; width: number;
}
export interface ReserveHabitatLinkV1 {
  id: string; fromPerchId: string; toPerchId: string;
}
export interface ReserveHabitatCoverV1 extends ReserveRectV2 {
  id: string; label: string; minZ: number; maxZ: number;
  kind: 'grass' | 'reeds' | 'fern' | 'brush' | 'canopy' | 'wreckage' | 'rocks';
  density: number; art?: string;
}
export interface ReserveHabitatSceneV1 {
  sceneId: string;
  trees: readonly ReserveHabitatTreeV1[];
  perches: readonly ReserveHabitatPerchV1[];
  links: readonly ReserveHabitatLinkV1[];
  covers: readonly ReserveHabitatCoverV1[];
}

const jungle = '/game/assets/v19/biome-decor/jungle/';
export const RESERVE_HABITAT_ART_V1 = {
  trunk: jungle + 'clm/clm-buttress-trunk-01-straight.webp',
  branch: jungle + 'plt/plt-root-bridge-01-low-wide.webp',
  crown: jungle + 'plt/plt-canopy-crown-01-low-wide.webp',
  reeds: jungle + 'orn/orn-lake-reeds-02-pair.webp',
  fern: '/game/assets/v2/environments/jungle/foreground/ferns.webp',
  foliage: '/game/assets/v2/environments/jungle/foreground/hanging-vines.webp',
  rock: '/game/assets/v19/biome-decor/desert/plt/plt-sandstone-ledge-01-low-wide.webp',
  wreckage: '/game/assets/v19/biome-decor/ice/plt/plt-frozen-wreck-deck-01-low-wide.webp',
} as const;

type CoverDraft = [id: string, label: string, x: number, y: number, width: number, height: number,
  kind?: ReserveHabitatCoverV1['kind']];
type TreeDraft = [id: string, label: string, x: number, y: number, z: number, width?: number];

function habitat(sceneId: string, coverDrafts: CoverDraft[], treeDrafts: TreeDraft[] = [],
  connections: readonly [string, string][] = []): ReserveHabitatSceneV1 {
  const trees = treeDrafts.map(([id, label, x, y, z]) => ({
    id: `${sceneId}:${id}`, label, x, y, entryPerchId: `${sceneId}:${id}:perch`,
    art: RESERVE_HABITAT_ART_V1.trunk, width: 124, height: z + 112,
  }));
  const perches = treeDrafts.map(([id, , x, y, z, width = 168]) => ({
    id: `${sceneId}:${id}:perch`, treeId: `${sceneId}:${id}`, x, y, z, width,
  }));
  const covers: ReserveHabitatCoverV1[] = coverDrafts.map(([id, label, x, y, width, height, kind = 'grass']) => ({
    id: `${sceneId}:${id}`, label, x, y, width, height, kind, minZ: 0,
    maxZ: kind === 'rocks' || kind === 'wreckage' ? 52 : 64,
    density: kind === 'rocks' || kind === 'wreckage' ? .82 : .9,
    art: kind === 'rocks' ? RESERVE_HABITAT_ART_V1.rock : kind === 'wreckage' ? RESERVE_HABITAT_ART_V1.wreckage
      : kind === 'reeds' ? RESERVE_HABITAT_ART_V1.reeds : RESERVE_HABITAT_ART_V1.fern,
  }));
  for (const perch of perches) covers.push({
    id: `${perch.id}:foliage`, label: 'Feuillage de la ramure', kind: 'canopy',
    x: perch.x - perch.width / 2, y: perch.y - 24, width: perch.width, height: 48,
    minZ: perch.z - 10, maxZ: perch.z + 60, density: .84,
    art: RESERVE_HABITAT_ART_V1.foliage,
  });
  return { sceneId, trees, perches, covers,
    links: connections.map(([a, b]) => ({ id: `${sceneId}:${a}-${b}`,
      fromPerchId: `${sceneId}:${a}:perch`, toPerchId: `${sceneId}:${b}:perch` })) };
}

/** Every approach, branch span, transfer segment and descent is clear for an
 * 18-unit actor. Optional canopy routes never replace a required ground route.
 * Foliage is deliberately broken into islands, with visible gaps between them. */
export const RESERVE_HABITAT_SCENES_V1: readonly ReserveHabitatSceneV1[] = [
  habitat('vharuun-floodplain', [
    ['reed-back-west', 'Roseaux de la rive lointaine', 260, 70, 180, 90, 'reeds'],
    ['grass-back-east', 'Herbes de la berge orientale', 1190, 65, 200, 105],
    ['grass-center-west', 'Fougères du gué', 280, 250, 190, 105, 'fern'],
    ['brush-center-east', 'Fourré sous l’idole', 1250, 270, 165, 115, 'brush'],
    ['reed-front', 'Roseaux de la rive proche', 700, 425, 190, 105, 'reeds'],
    ['grass-front-east', 'Herbes du chemin bas', 1240, 430, 200, 100],
  ], [
    ['back-west', 'Figuier de la rive lointaine', 345, 115, 132],
    ['back-middle', 'Ramure au-dessus du gué', 665, 115, 164],
    ['back-east', 'Figuier de la berge orientale', 990, 115, 146],
    ['front-west', 'Figuier du chemin bas', 785, 510, 126],
    ['front-middle', 'Ramure de la rive proche', 1085, 510, 158],
    ['front-east', 'Figuier de la sortie', 1385, 510, 138],
  ], [['back-west', 'back-middle'], ['back-middle', 'back-east'],
    ['front-west', 'front-middle'], ['front-middle', 'front-east']]),
  habitat('vharuun-ring', [
    ['brush-back-west', 'Fourré de l’entrée haute', 230, 65, 150, 125, 'brush'],
    ['grass-back-east', 'Herbes derrière la palissade', 760, 55, 190, 105],
    ['grass-middle', 'Herbes du cercle', 600, 285, 200, 105],
    ['brush-middle-east', 'Fourré de la piste est', 1320, 300, 180, 105, 'brush'],
    ['reed-front-west', 'Roseaux de l’approche basse', 315, 475, 185, 120, 'reeds'],
    ['grass-front-east', 'Herbes sous la relique', 1270, 500, 180, 105],
  ], [
    ['back-west', 'Figuier derrière les palissades', 455, 62, 138],
    ['back-middle', 'Ramure de veille', 765, 62, 172],
    ['back-east', 'Figuier au-dessus du cercle', 1075, 62, 150],
    ['front-west', 'Figuier de la berge basse', 925, 600, 134],
    ['front-middle', 'Ramure des chasseurs', 1215, 600, 168],
    ['front-east', 'Figuier de la relique', 1505, 600, 144],
  ], [['back-west', 'back-middle'], ['back-middle', 'back-east'],
    ['front-west', 'front-middle'], ['front-middle', 'front-east']]),
  habitat('avar-underwood', [
    ['brush-back-west', 'Fourré des contreforts', 260, 55, 190, 110, 'brush'],
    ['grass-back-east', 'Herbes du sentier haut', 1150, 55, 180, 105],
    ['fern-middle', 'Fougères du passage transverse', 570, 260, 175, 140, 'fern'],
    ['brush-middle-east', 'Fourré derrière le colosse', 1390, 265, 150, 105, 'brush'],
    ['reed-front', 'Roseaux du ruisseau', 670, 550, 185, 100, 'reeds'],
    ['grass-front-east', 'Herbes de la voie large', 1090, 560, 190, 95],
  ], [
    ['back-west', 'Colosse de la rive haute', 360, 95, 148],
    ['back-middle', 'Ramure du sous-bois', 675, 95, 180],
    ['back-east', 'Colosse de la couronne', 990, 95, 158],
    ['front-west', 'Colosse du ruisseau', 675, 615, 142],
    ['front-middle', 'Ramure de la voie large', 995, 615, 176],
    ['front-east', 'Colosse du sentier du nid', 1315, 615, 154],
  ], [['back-west', 'back-middle'], ['back-middle', 'back-east'],
    ['front-west', 'front-middle'], ['front-middle', 'front-east']]),
  habitat('avar-court', [
    ['brush-back', 'Fourré de l’idole', 280, 70, 180, 115, 'brush'],
    ['grass-back-east', 'Herbes de la couronne', 985, 75, 190, 120],
    ['grass-middle', 'Herbes du parvis', 520, 285, 185, 110],
    ['brush-middle-east', 'Fourré du chemin du nid', 1180, 440, 150, 105, 'brush'],
    ['reed-front-west', 'Roseaux de la cache basse', 380, 565, 190, 105, 'reeds'],
    ['grass-front-east', 'Herbes à l’écart des épines', 1130, 590, 190, 105],
  ], [
    ['back-west', 'Figuier du parvis', 345, 65, 138],
    ['back-middle', 'Ramure au-dessus de l’idole', 650, 65, 172],
    ['back-east', 'Figuier de la couronne orientale', 955, 65, 150],
    ['front-west', 'Figuier de la cache basse', 480, 710, 134],
    ['front-middle', 'Ramure du charnier', 790, 710, 168],
    ['front-east', 'Figuier du chemin du nid', 1100, 710, 146],
  ], [['back-west', 'back-middle'], ['back-middle', 'back-east'],
    ['front-west', 'front-middle'], ['front-middle', 'front-east']]),
  habitat('khar-wash', [
    ['scree-back', 'Éboulis à l’ombre de l’éperon', 600, 60, 200, 100, 'rocks'],
    ['scree-middle', 'Éboulis du couloir central', 1160, 190, 175, 105, 'rocks'],
    ['scree-front', 'Creux de la dalle basse', 680, 330, 195, 115, 'rocks'],
  ]),
  habitat('khar-quarry', [
    ['scree-back', 'Éboulis derrière les caissons', 685, 60, 165, 115, 'rocks'],
    ['scree-middle', 'Creux de la carrière', 470, 285, 190, 125, 'rocks'],
    ['scree-front', 'Éboulis sous la rampe', 925, 445, 200, 115, 'rocks'],
  ]),
  habitat('iskhel-wreck', [
    ['debris-back', 'Débris de la coursive haute', 520, 90, 185, 105, 'wreckage'],
    ['debris-middle', 'Creux de la coque brisée', 1020, 265, 170, 115, 'wreckage'],
    ['debris-front', 'Débris de la rive gelée', 665, 545, 210, 115, 'wreckage'],
  ]),
  habitat('iskhel-drill', [
    ['debris-back', 'Débris derrière la foreuse', 705, 70, 190, 110, 'wreckage'],
    ['debris-middle', 'Coque sous la galerie', 1190, 285, 180, 110, 'wreckage'],
    ['debris-front', 'Débris de la piste basse', 615, 455, 195, 125, 'wreckage'],
  ]),
];

export function reserveHuntHabitatSceneV1(sceneId: string): ReserveHabitatSceneV1 | undefined {
  return RESERVE_HABITAT_SCENES_V1.find(scene => scene.sceneId === sceneId);
}
