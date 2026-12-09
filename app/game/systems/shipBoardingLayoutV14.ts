import { createShipBoardingV1, type ShipBoardingRequestV1, type ShipBoardingV1 } from './shipBoardingV1';
import { createDeepShipBoardingV5 } from './shipBoardingInteriorsV5';
import { huntCustomLevelResumeIssueV1 } from './huntCustomLevelV1';
import type { ShipInteriorPlanV5 } from './shipInteriorPlanV5';

/** New sorties use the authored multi-level interior. Existing native archives
 * retain exactly the layout whose fingerprint they saved; neither generator
 * can silently rewrite doors, platforms, crew or pressure during a return. */
export function createIntegratedShipBoardingV14(
  request: ShipBoardingRequestV1, checkpoint?: unknown, legacyEscape = false,
): ShipBoardingV1 & { interior: ShipInteriorPlanV5 | null } {
  if (legacyEscape) return { ...createShipBoardingV1(request), interior: null };
  const deep = createDeepShipBoardingV5(request);
  if (checkpoint && typeof checkpoint === 'object' && !Array.isArray(checkpoint)) {
    const binding = (checkpoint as Record<string, unknown>).customLevelV1;
    if (huntCustomLevelResumeIssueV1(binding, deep.level)) {
      const historical = createShipBoardingV1(request);
      if (!huntCustomLevelResumeIssueV1(binding, historical.level))
        return { ...historical, interior: null };
    }
  }
  // An unknown binding deliberately remains mismatched for the native validator.
  return deep;
}
