import ReserveHuntActorArtV5 from './ReserveHuntActorArtV5';
import { earthDuelFaunaPoseV7, type EarthDuelFaunaLayoutV7, type EarthDuelFaunaStateV7 } from './earthDuelFaunaPresentationV7';
import type { ReserveArtV1 } from './systems/reserveHuntCatalogueV1';

/** Exact original target, using the same decoded cells and pivots as Field.
 * Parent supplies the existing ground translation; this component owns no clock. */
export default function EarthDuelFaunaV7({ art, layout, state }: {
  art: ReserveArtV1; layout: EarthDuelFaunaLayoutV7; state: EarthDuelFaunaStateV7;
}) {
  const pose = earthDuelFaunaPoseV7(state);
  return <g data-earth-duel-fauna-v7={layout.id} data-earth-duel-fauna-renderer="ReserveHuntActorArtV5"
    data-earth-duel-native-target={art.src} data-earth-duel-art-origin={art.origin ?? 'native'}
    data-earth-duel-art-review={art.artisticStatus} data-earth-duel-art-flip={-1}
    data-earth-duel-fauna-pose={pose.pose} data-earth-duel-fauna-attack-phase={pose.attackPhase}
    data-earth-duel-fauna-impact-age={pose.impactAgeTicks} data-earth-duel-fauna-foot="420:150"
    data-earth-duel-fauna-fit={layout.fit} data-earth-duel-fauna-bounds={JSON.stringify(layout.bounds)}>
    <foreignObject x={-layout.width / 2} y={-layout.height} width={layout.width} height={layout.height} overflow="visible">
      <div style={{ width: layout.width, height: layout.height, lineHeight: 0, pointerEvents: 'none' }}>
        <ReserveHuntActorArtV5 art={art} {...pose} facing={-1} tick={0}
          width={layout.actorWidth} maxHeight={layout.actorMaxHeight}
          reducedMotion={state.reducedMotion || state.net?.reducedMotion} />
      </div>
    </foreignObject>
  </g>;
}
