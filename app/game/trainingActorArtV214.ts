import { NURSERY_ART_MANIFEST } from './nurseryArtManifest';
import { YOUTH_ART_MANIFEST } from './youthArtManifest';
import { trainingSpritePathV214, type TrainingArchetypeKeyV214 } from './trainingArchetypesV214';
import type { NurseryArtManifest } from './nurseryRendering';
import type { YouthArtManifest } from './youthTrainingRendering';

/** These registered variants retain each native frame rectangle, contact pivot and weapon hand. */
function directions<T extends { src: string }>(native: Record<'left' | 'right', T>, stage: 'nursery' | 'youth', key: TrainingArchetypeKeyV214) {
  return {
    left: { ...native.left, src: trainingSpritePathV214(key, stage, 'left') },
    right: { ...native.right, src: trainingSpritePathV214(key, stage, 'right') },
  };
}
export function trainingNurseryArtV214(key?: TrainingArchetypeKeyV214): NurseryArtManifest {
  const base = NURSERY_ART_MANIFEST;
  if (!key) return base;
  return { ...base, actors: { ...base.actors, player: directions(base.actors.player, 'nursery', key) }, cohortPeer: base.actors.player };
}
export function trainingYouthArtV214(key?: TrainingArchetypeKeyV214): YouthArtManifest {
  const base = YOUTH_ART_MANIFEST;
  if (!key) return base;
  return { ...base, actors: { ...base.actors, player: directions(base.actors.player, 'youth', key) } };
}
