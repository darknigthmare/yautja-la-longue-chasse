'use client';

import { ShipBoardingV1, type ShipBoardingV1Props } from './ShipBoardingV1';
import { shipBoardingToEncounterOutcomeV1, spaceBattleBoardingToShipBoardingV1 } from './systems/shipBoardingV1';
import type { SpaceBattleBoardingResultV1 } from './systems/clanShipSpaceBattleV1';

/** The hunter and settings the on-foot boarding needs, taken from the campaign save by the owner. */
export type ClanShipBoardingHunterV1 = Pick<ShipBoardingV1Props, 'loadout' | 'inventory' | 'appearance' | 'difficulty'
  | 'controlBindings' | 'huntAccessibility' | 'reducedGore' | 'screenShake' | 'highContrastVision'>;

/**
 * Hand-off from the piloted space battle to the on-foot boarding: boarding an
 * enemy hull, or defending one's own ship. Covers the viewport and reports the
 * boarding's issue as a space-encounter outcome, exactly once per boarding.
 */
export default function ClanShipBoardingHandoffV1({ battle, hunter, suspended, onConclude }: {
  battle: SpaceBattleBoardingResultV1;
  suspended?: boolean;
  hunter: ClanShipBoardingHunterV1;
  onConclude(outcome: 'victory' | 'defeat' | 'retreat', dishonour: number): void;
}) {
  const launch = spaceBattleBoardingToShipBoardingV1(battle);
  return <div data-clan-space-boarding={launch.direction}
    style={{ position: 'fixed', inset: 0, zIndex: 2147483000, overflow: 'auto', background: '#05080a' }}>
    <ShipBoardingV1 {...launch} {...hunter} suspended={suspended}
      onComplete={result => onConclude(shipBoardingToEncounterOutcomeV1(result), result.dishonour)}
      onExit={() => onConclude('retreat', 0)} />
  </div>;
}
