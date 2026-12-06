import { NURSERY_ART_MANIFEST } from './nurseryArtManifest';
import { YOUTH_ART_MANIFEST } from './youthArtManifest';
import { trainingSpritePathV214, type TrainingArchetypeKeyV214 } from './trainingArchetypesV214';
import registeredGrips from './data/trainingHandAnchorsV214.json';
import type { NurseryActorAtlas, NurseryArtManifest } from './nurseryRendering';
import type { YouthArtManifest } from './youthTrainingRendering';

type MotionStage = 'nursery' | 'youth';
type Facing = 'left' | 'right';
type ActorAtlas<Pose extends string> = Pick<NurseryActorAtlas, 'src' | 'bodyHeight'> & {
  clips: Record<Pose, NurseryActorAtlas['clips']['idle']>;
};

function directions<Pose extends string>(native: Record<Facing, ActorAtlas<Pose>>, stage: MotionStage, key: TrainingArchetypeKeyV214) {
  function registered(side: Facing): ActorAtlas<Pose> {
    const atlas = native[side], clips = { ...atlas.clips };
    const grips: Record<string, number[][]> = registeredGrips[key][stage][side];
    for (const pose of Object.keys(clips) as Pose[]) {
      const clip = atlas.clips[pose];
      clips[pose] = { ...clip, frames: clip.frames.map((frame, index) => {
        const [x, y] = grips[pose][index];
        return { ...frame, handAnchor: [x, y] as const };
      }) };
    }
    return { ...atlas, src: trainingSpritePathV214(key, stage, side), clips };
  }
  return { left: registered('left'), right: registered('right') };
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
