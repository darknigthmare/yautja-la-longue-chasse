import { MISSION_BY_ID } from '../data';
import { BADLANDS_FAUNA_V1 } from '../badlandsFaunaV1';
import type { MissionDefinition } from '../types';
import { validateHuntCustomLevelV1, type HuntCustomLevelV1 } from './huntCustomLevelV1';
import type { WorldBlueprint, WorldPlatform } from './worldBlueprints';

export const BADLANDS_NATIVE_LEVEL_ID_V1 = 'badlands-prime-coast-native-v1';
export const BADLANDS_NATIVE_BACKDROP_V1 = '/game/badlands-expansion-20261209/prime-coast-layered.png';

/** An authored lateral interpretation of the supplied coastline, not a film
 * geometry certification. Runs the normal hunter, weapons, AI and extraction. */
export function createBadlandsNativeHuntV1(): { mission: MissionDefinition; level: HuntCustomLevelV1; encounterRun: number; errors: string[] } {
  const { presentation: _presentation, ...template } = MISSION_BY_ID['desert-sandmaw'];
  void _presentation;
  const objectiveText = {
    scan: ['Relever la côte', 'Scanner trois traces sur le littoral de Yautja Prime.', 3],
    hunt: ['Traverser le territoire', 'Repousser six créatures hostiles rencontrées sur le parcours.', 6],
    boss: ['Affronter le serpent imaginé', 'Éviter ses charges annoncées et vaincre la grande proie originale du jeu.', 1],
    extract: ['Rappeler le vaisseau', 'Rejoindre le point d’extraction après le combat.', 1],
  } as const;
  const mission: MissionDefinition = {
    ...template, title: 'Badlands · La côte de Yautja Prime', subtitle: 'Chasse native · parcours côtier',
    planetName: 'Yautja Prime', prerequisiteMissionId: null,
    briefing: 'Un sentier longe la mer entre les strates rocheuses. Lis trois traces, repousse les créatures territoriales puis rejoins la grande proie. Le serpent vivant est une reconstruction originale pour cette chasse.',
    debrief: { success: 'Le retour consigne les observations et la traversée de la côte.', failureHint: 'Utilise les hauteurs pour observer, les abris pour préparer ton approche et les signes au sol pour anticiper la charge.', nextLead: null },
    targetName: 'Serpent côtier · reconstruction originale', baseRewards: { honor: 0, clanMarks: 0 }, codexUnlockIds: [],
    trophy: { ...template.trophy, name: 'Crâne du serpent côtier imaginé', targetName: 'Serpent côtier · reconstruction originale', description: 'Relevé de la proie originale de cette sortie ; conservé dans son journal dédié.' },
    palette: { sky: '#2d302b', haze: '#9e8e62', ground: '#35352e', platform: '#625b42', accent: '#e5b05c', danger: '#ff6850' },
    objectives: template.objectives.filter(objective => objective.kind in objectiveText).map(objective => {
      const [label, description, targetCount] = objectiveText[objective.kind as keyof typeof objectiveText];
      return { ...objective, label, description, targetCount, honorBonus: 0 };
    }),
    honorRules: template.honorRules.map(rule => ({ ...rule, bonus: 0, violationPenalty: 0 })),
    enemyWaves: [
      { ...template.enemyWaves[0], id: 'prime-beetles', count: 2, health: 65, damage: 8, moveSpeed: 82, threatLevel: 1, spawnDelaySeconds: .9, trigger: 'start', triggerId: null },
      { ...template.enemyWaves[0], id: 'prime-scorpions', count: 2, health: 115, damage: 17, moveSpeed: 115, threatLevel: 2, spawnDelaySeconds: 1.4, trigger: 'start', triggerId: null },
      { ...template.enemyWaves[1], id: 'prime-lizards', count: 2, health: 170, damage: 22, moveSpeed: 158, threatLevel: 3, spawnDelaySeconds: 1.1, trigger: 'objective', triggerId: 'desert-sandmaw-scan' },
    ],
    boss: { ...template.boss, name: 'Serpent côtier', title: 'Reconstruction originale', maxHealth: 680, moveSpeed: 150,
      attacks: template.boss.attacks.slice(0, 2).map((attack, i) => ({ ...attack, label: i ? 'Morsure latérale' : 'Charge du serpent', damage: i ? 22 : 27, telegraphMs: i ? 650 : 1100 })),
      phases: template.boss.phases.map((phase, i) => ({ ...phase, label: ['Approche', 'Territoire contesté', 'Dernière charge'][i],
        behavior: 'Le serpent protège sa zone puis charge après une préparation visible.', hazard: 'Quitter l’axe de sa tête pendant la préparation de la charge.' })),
    },
  };
  const platforms: WorldPlatform[] = [
    [760, 500, 300], [1180, 416, 330], [1780, 498, 340], [2460, 452, 300], [2920, 374, 400],
    [3500, 494, 320], [4180, 442, 280], [4800, 490, 260], [5550, 470, 300],
  ].map(([x, y, width], i) => ({ id: `prime-ledge-${i}`, x, y, width, height: 22, material: 'stone', routeId: 'ground', collision: 'one-way', noiseMultiplier: 1, trackPersistence: .6 }));
  const world: WorldBlueprint = {
    missionId: mission.id, biome: 'desert', width: 6500, height: 720, floorY: 624,
    spawn: { x: 180, y: 624 }, extraction: { x: 6170, y: 624 }, bossArena: { x: 4700, y: 260, width: 1400, height: 364 },
    wind: { seed: 20261209, baseX: 9, baseY: 0, gustStrength: 7, gustPeriodSeconds: 11, verticalTurbulence: .1 },
    platforms,
    climbables: [1180, 2920, 4180].map((x, i) => ({ id: `prime-cliff-${i}`, x, y: [416, 374, 442][i], width: 44,
      height: 624 - [416, 374, 442][i], kind: 'rock-face', routeId: 'ground', climbSpeedMultiplier: .9, staminaPerSecond: 5,
      dismounts: [{ x: x + 64, y: [416, 374, 442][i] }] })),
    covers: [630, 1610, 2680, 3900].map((x, i) => ({ id: `prime-cover-${i}`, x, y: 536, width: 138, height: 88,
      routeId: 'ground', protection: .75, approach: 'either', destructible: true })),
    hazards: [],
    surfaces: [{ id: 'prime-coast-ground', x: 0, y: 600, width: 6500, height: 120, material: 'stone', footprintPersistenceSeconds: 18,
      scentRetention: .45, movementMultiplier: 1, baseNoise: .16, mudDepth: 0 }],
    routes: [{ id: 'ground', label: 'Corniches du littoral', startX: 0, endX: 6500, waypointIds: platforms.map(p => p.id),
      requirements: ['none'], advantages: ['high-ground', 'tracking'], risk: 2 }],
    trapSockets: [980, 2050, 3700, 5030].map((x, i) => ({ id: `prime-trap-${i}`, x, y: 624, routeId: 'ground', allowed: ['snare', 'audio-decoy', 'netgun'], facing: 1, concealment: .65 })),
  };
  const level: HuntCustomLevelV1 = { id: BADLANDS_NATIVE_LEVEL_ID_V1, world,
    backdrop: { variant: 'shore-cliffs', image: BADLANDS_NATIVE_BACKDROP_V1, imageParallax: .1 },
    materials: { ledge: 'wet-rock', roof: 'cave-basalt', cover: 'wet-rock', ground: 'wet-rock' },
    terrain: { waters: [{ id: 'prime-tidal-inlet', x: 2160, width: 300, depth: 34, movementMultiplier: .7 }] },
    roster: { waveSpecies: { 'prime-beetles': 'badlands--prime-beetle', 'prime-scorpions': 'badlands--prime-scorpion', 'prime-lizards': 'badlands--prime-lizard' },
      bossSpecies: 'badlands--prime-serpent', speciesLabels: Object.fromEntries(BADLANDS_FAUNA_V1.map(enemy => [enemy.id, enemy.name])) },
  };
  const errors = validateHuntCustomLevelV1(level, {
    missionId: mission.id, recoverCount: 0, checkpointCount: 3, waveIds: mission.enemyWaves.map(w => w.id),
  });
  return { mission, level, encounterRun: 2, errors: [...errors] };
}
