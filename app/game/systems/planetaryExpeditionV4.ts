/** Campaign entry point. Preserve historical imports and validate native
 * HuntCanvas checkpoints through the full campaign archive decoder. */
import { planetaryJournalV4 } from './planetaryJournalV4';
import { normalizePlanetaryExpeditionsV3 } from './planetaryExpeditionV3';
import { planetarySceneCheckpointEnvelopeValidV4 } from './planetarySceneCheckpointV4';
import { decodePlanetaryNativeCheckpointV4 } from './huntCaptureCheckpointCodecV2';

export type { PlanetaryRegionProgressV4, PlanetaryExpeditionBodyV4, PlanetaryExpeditionActiveV4,
  PlanetaryExpeditionsV4, PlanetaryReturnReceiptV4, PlanetaryDepartureCommandV4,
  PlanetaryExpeditionChangeV4 } from './planetaryJournalV4';
export { planetaryRegionProgressV4, emptyPlanetaryExpeditionsV4, planetaryLogisticsV4, planetaryRegionAvailableV4,
  planetaryExpeditionIdentityV4, buildPlanetaryExpeditionLevelV4, planetaryExpeditionMissionV4 } from './planetaryJournalV4';

export const { normalizePlanetaryExpeditionsV4, beginPlanetaryExpeditionV4, checkpointPlanetaryExpeditionV4,
    settlePlanetaryExpeditionV4, isPlanetaryExpeditionsSuccessorV4 } = planetaryJournalV4({
  normalizePlanetaryExpeditionsV3, decodePlanetaryNativeCheckpointV4, planetarySceneCheckpointEnvelopeValidV4,
});
