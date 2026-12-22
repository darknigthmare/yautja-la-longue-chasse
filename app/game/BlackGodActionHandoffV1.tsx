'use client';
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

import { useMemo, useState } from 'react';
import { BlackGodActionV1 } from './BlackGodActionV1';
import { blackGodActionSeedV1, type BlackGodActionOutcomeV1 } from './systems/blackGodActionV1';
import type { SaveGame } from './types';

/**
 * Hand-off from the Black God panel to the trial played in person. Covers the viewport (a fixed layer,
 * no portal) and reports the outcome exactly once, or nothing when the player turns back at the briefing.
 * The level is seeded from the campaign identity and the attempt number, frozen at mount.
 */
export default function BlackGodActionHandoffV1({ save, attempt, onConclude, onExit }: {
  save: SaveGame;
  /** `BlackGodTrialRunV162.attempt` of the attempt being played. */
  attempt: number;
  onConclude(outcome: BlackGodActionOutcomeV1): void;
  onExit(): void;
}) {
  const [seed] = useState(() => blackGodActionSeedV1(save.createdAt, attempt));
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
  return <div data-black-god-action-handoff
    style={{ position: 'fixed', inset: 0, zIndex: 2147483000, overflow: 'auto', background: '#08060c' }}>
    <BlackGodActionV1 seed={seed} loadout={save.loadout} inventory={save.inventory} appearance={wornAppearance}
      difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
      huntAccessibility={save.settings.huntAccessibility} reducedGore={save.settings.reducedGore}
      screenShake={save.settings.screenShake} highContrastVision={save.settings.highContrastVision}
      onComplete={onConclude} onExit={onExit} />
  </div>;
}
