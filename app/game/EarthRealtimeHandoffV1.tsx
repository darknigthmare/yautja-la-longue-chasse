'use client';

import { EarthRealtimeV1, type EarthRealtimeRequestV1, type EarthRealtimeV1Props } from './EarthRealtimeV1';
import type { EarthRealtimeResultV1 } from './systems/earthRealtimeV1';

/** The hunter and settings the real-time Earth missions need, taken from the campaign save by the owner. */
export type EarthRealtimeHunterV1 = Pick<EarthRealtimeV1Props, 'loadout' | 'inventory' | 'appearance' | 'difficulty'
  | 'ownerSaveCreatedAt' | 'settlementContextV1' | 'prostheticsVisualV1' | 'playerRecoverySpeedV1' | 'playerInjuryModeV1' | 'controlBindings' | 'huntAccessibility' | 'reducedGore' | 'screenShake' | 'highContrastVision' | 'onSound' | 'onMusicContext'>;

/**
 * Hand-off from the Earth register to a mission played in real time. Covers
 * the viewport (fixed layer, no portal) and reports the receipt exactly once,
 * or nothing when the player turns back at the briefing.
 */
export default function EarthRealtimeHandoffV1({ request, hunter, onConclude, onExit }: {
  request: EarthRealtimeRequestV1;
  hunter: EarthRealtimeHunterV1;
  onConclude(receipt: EarthRealtimeResultV1): boolean;
  onExit(): void;
}) {
  return <div data-earth-realtime-handoff
    style={{ position: 'fixed', inset: 0, zIndex: 2147483000, overflow: 'auto', background: '#07100c' }}>
    <EarthRealtimeV1 request={request} {...hunter} onComplete={onConclude} onExit={onExit} />
  </div>;
}
