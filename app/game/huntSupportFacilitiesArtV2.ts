import manifest from './data/huntSupportFacilitiesArtV2.json';

export type HuntSupportFacilityArtIdV2 = 'aviary-room' | 'drone-bay-room' | 'aviary-perch' |
  'aviary-care-station' | 'drone-workbench' | 'drone-charge-cradle';
export interface HuntSupportFacilityArtAssetV2 {
  id: HuntSupportFacilityArtIdV2;
  src: string;
  kind: 'background' | 'prop';
  sourceWidth: number;
  sourceHeight: number;
  alphaBounds: { x: number; y: number; width: number; height: number };
  pivot: { x: number; y: number };
  sha256: string;
  status: 'generated-unvalidated';
  provenance: 'original-clan-adaptation';
}
/** Original clan fittings. A successful load never upgrades artistic status. */
export const HUNT_SUPPORT_FACILITIES_ART_V2 = manifest.assets as HuntSupportFacilityArtAssetV2[];
export function huntSupportFacilityArtV2(id: HuntSupportFacilityArtIdV2): HuntSupportFacilityArtAssetV2 {
  const asset = HUNT_SUPPORT_FACILITIES_ART_V2.find(item => item.id === id);
  if (!asset) throw new Error(`Unknown facility art: ${id}`);
  return asset;
}
