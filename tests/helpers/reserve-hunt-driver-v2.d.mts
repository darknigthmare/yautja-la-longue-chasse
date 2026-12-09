import type { ReserveHuntFieldV1, ReserveHuntInputV1 } from '../../app/game/systems/reserveHuntSimulationV1';
import type { ReservePointV2 } from '../../app/game/systems/reserveHuntWorldsV2';

/** Types for the ordinary-controls pilot; callers supply a live hybrid field. */
export interface ReserveHuntDriverV2 {
  toward(field: ReserveHuntFieldV1, target: ReservePointV2): ReserveHuntInputV1;
  travel(field: ReserveHuntFieldV1, targetSceneId: string): ReserveHuntInputV1;
  distance(a: ReservePointV2, b: ReservePointV2): number;
}

export declare function reserveHuntDriverV2(
  worlds: Pick<typeof import('../../app/game/systems/reserveHuntWorldsV2'),
    'reserveScenePointClearV2' | 'reserveHuntSceneV2' | 'reserveHuntWorldV2' | 'reserveSceneRouteV2' | 'RESERVE_TERRAIN_METRICS_V2'>,
): ReserveHuntDriverV2;
