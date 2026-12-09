/** Film setting supplied by The Yard; the lateral combat layout is original.
 * One generated panorama supplies P0 and a cropped contact floor. This is not
 * a six-layer production kit and does not inherit the historic kit approvals. */
export const PIT_BADLANDS_AMBER_CAVE_V1 = {
  id: 'arena-badlands-amber-cave',
  catalogueNumber: 188,
  name: 'Caverne ambrée · Yautja Prime',
  setting: 'Un passage de pierre au cœur des formations cristallines ambrées du monde natal.',
  width: 960, height: 540, groundY: 430,
  leftWall: 54, rightWall: 906, spawnX: [300, 660], competitiveHazards: false,
  palette: { sky: '#1e120c', ground: '#3a2415', accent: '#e5b05c' },
  layers: [], gameplayProfile: 'neutral-duel-v1', implementedSectors: 1,
  interactivePropsImplemented: true, transitionsImplemented: false,
  trainingProps: 'three-destructible-amber-crystals-v1',
  sourceInterpretation: 'screen-reference-2d-adaptation',
} as const;

export const PIT_BADLANDS_AMBER_CAVE_ART_V1 = {
  path: '/game/badlands-codex-20261209/amber-cave.png',
  status: 'generated-review-pending',
  representation: 'panorama-with-cropped-floor',
  exactGeometryCertified: false,
  sourceUrls: ['https://theyard-vfx.com/2026/04/15/designing-environments-predator-badlands/'],
} as const;

export const PIT_BADLANDS_AMBER_CAVE_REFERENCE_V1 = {
  id: PIT_BADLANDS_AMBER_CAVE_V1.id,
  catalogueNumber: PIT_BADLANDS_AMBER_CAVE_V1.catalogueNumber,
  name: PIT_BADLANDS_AMBER_CAVE_V1.name,
  setting: PIT_BADLANDS_AMBER_CAVE_V1.setting,
  palette: PIT_BADLANDS_AMBER_CAVE_V1.palette,
  kind: 'film', workId: 'badlands-2025', workTitle: 'Predator: Badlands',
  referenceStatus: 'work-setting',
  sourceUrl: PIT_BADLANDS_AMBER_CAVE_ART_V1.sourceUrls[0],
  sourceUrls: PIT_BADLANDS_AMBER_CAVE_ART_V1.sourceUrls,
  sourceClaim: 'The Yard décrit la grotte d’entraînement, ses piliers et ses cristaux ambrés translucides. Le parcours de duel est une adaptation latérale originale.',
  dedicatedFighters: ['user-dek', 'user-kwei'],
} as const;
