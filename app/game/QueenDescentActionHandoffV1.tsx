'use client';

import { useState } from 'react';
import { QueenDescentActionV1, type QueenDescentActionV1Props } from './QueenDescentActionV1';
import { queenDescentActionSeedV1, type QueenDescentActionResultV1 } from './systems/queenDescentActionV1';

/** The hunter and settings the on-foot descent needs, taken from the campaign save by the owner. */
export type QueenDescentActionHunterV1 = Pick<QueenDescentActionV1Props, 'loadout' | 'inventory' | 'appearance' | 'difficulty'
  | 'controlBindings' | 'huntAccessibility' | 'reducedGore' | 'screenShake' | 'highContrastVision' | 'onSound' | 'onMusicContext'>;

/**
 * Hand-off from the Queen Hunt panel to the Descent played on foot. Covers the
 * viewport (no portal: a fixed layer) and reports the receipt exactly once, or
 * nothing when the player turns back at the plan. The hive is seeded from the
 * campaign identity and the Descent register revision, frozen at mount.
 */
export default function QueenDescentActionHandoffV1({ seedKey, revision, hunter, onConclude, onExit }: {
  /** Campaign identity (save creation date). */
  seedKey: string;
  /** `QueenDescentState.revision` when the descent was launched. */
  revision: number;
  hunter: QueenDescentActionHunterV1;
  onConclude(receipt: QueenDescentActionResultV1): void;
  onExit(): void;
}) {
  const [seed] = useState(() => queenDescentActionSeedV1(seedKey, revision));
  return <div data-queen-descent-action-handoff
    style={{ position: 'fixed', inset: 0, zIndex: 2147483000, overflow: 'auto', background: '#050b0a' }}>
    <QueenDescentActionV1 seed={seed} {...hunter} onComplete={onConclude} onExit={onExit} />
  </div>;
}
