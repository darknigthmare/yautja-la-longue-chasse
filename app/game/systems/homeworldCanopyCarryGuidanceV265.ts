/** Advisory only: this does not certify a route for the carried footprint. */
import type { OpenWorldStateV225 } from './homeworldOpenWorldV225';
import { canopyIsCarriedV262 } from './homeworldCanopyCarryModelV262';

export interface CanopyCarryGuidanceV265 {
  readonly carried: true;
  readonly restricted: true;
  readonly message: string;
}

export function canopyCarryGuidanceV265(state: OpenWorldStateV225,
  canopyEquipmentVersionV265?: 265): CanopyCarryGuidanceV265 | null {
  if (canopyEquipmentVersionV265 !== 265 || !canopyIsCarriedV262(state)) return null;
  return { carried: true, restricted: true,
    message: 'Avec le Canopy porté, certains passages piétons restent trop étroits. Le tracé ne garantit pas le passage du paquet. Pose-le à l’extérieur avant de franchir un seuil.' };
}
