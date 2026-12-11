import manifest from '../data/reserveLiveCapturePosesV5.json';
import type { ReserveArtPoseOverridesV5, ReserveLivingPoseFrameV5 } from './reserveHuntArtPresentationV5';

/** New restrained and stasis poses keep an exact source-sprite identity.
 * They are generated adaptations awaiting human art review, never a new
 * species permission, a canonical certification or a replacement death. */
export const RESERVE_LIVE_CAPTURE_POSE_RECORDS_V5 = manifest.entries;
export const RESERVE_LIVE_CAPTURE_POSE_OVERRIDES_V5: ReserveArtPoseOverridesV5 = Object.freeze(
  Object.fromEntries(manifest.entries.flatMap(entry => {
    const poses = Object.freeze(Object.fromEntries(Object.entries(entry.poses).map(([pose, frame]) => [pose,
      (Object.freeze({ ...frame, rect: Object.freeze([...frame.rect]), pivot: Object.freeze([...frame.pivot]) }) as unknown as ReserveLivingPoseFrameV5),
    ])));
    return entry.sourceSprites.map(src => [src, Object.freeze({ poses,
      origin: 'generated-native-reference' as const, artisticStatus: entry.artisticStatus })]);
  })),
);
