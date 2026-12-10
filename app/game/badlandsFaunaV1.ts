import type { EcologyV8EnemyDefinition } from './ecologyV8';

/** Local Badlands roster only. These species never enter the historical planet
 * decks. Their supplied single poses are not represented as a six-frame sheet. */
export const BADLANDS_FAUNA_V1: readonly EcologyV8EnemyDefinition[] = [
  { id: 'badlands--prime-beetle', name: 'Scarabée de Yautja Prime', role: 'Petite faune territoriale',
    behavior: 'Se défend à courte portée près des rochers.', trophy: 'Carapace de scarabée', threat: 1,
    sheetPath: '/game/badlands-codex-20261209/prime-beetle.png', singleSpriteV1: { width: 76, height: 66, facing: -1 } },
  { id: 'badlands--prime-scorpion', name: 'Scorpion de Yautja Prime', role: 'Prédateur des fissures',
    behavior: 'Chasse à courte portée puis frappe avec ses appendices relevés.', trophy: 'Appendice de scorpion', threat: 2,
    sheetPath: '/game/badlands-screen-20261209/prime-scorpion.png', singleSpriteV1: { width: 144, height: 132, facing: -1 } },
  { id: 'badlands--prime-lizard', name: 'Reptile à longues queues', role: 'Prédateur de la côte',
    behavior: 'Approche sa proie puis bondit pour mordre à courte portée.', trophy: 'Crâne du reptile côtier', threat: 3,
    sheetPath: '/game/badlands-screen-20261209/prime-lizard-screen.png', singleSpriteV1: { width: 230, height: 77, facing: -1 } },
  { id: 'badlands--prime-serpent', name: 'Serpent côtier · reconstruction originale', role: 'Grande proie imaginée pour le jeu',
    behavior: 'Prédateur original qui charge au sol et frappe de la tête après une annonce visible.', trophy: 'Crâne du serpent imaginé', threat: 4,
    sheetPath: '/game/badlands-codex-20261209/prime-serpent.png', singleSpriteV1: { width: 324, height: 108, facing: -1 } },
].map(item => ({ ...item, category: 'fauna', distribution: 'badlands', homePlanetId: null, planetIds: [], spriteId: item.id })) as EcologyV8EnemyDefinition[];

export const BADLANDS_FAUNA_BY_ID_V1: Readonly<Record<string, EcologyV8EnemyDefinition>> = Object.fromEntries(BADLANDS_FAUNA_V1.map(entry => [entry.id, entry]));
