'use client';

import { ShipBoardingV1 } from './ShipBoardingV1';
import type { ClanShipBoardingHunterV1 } from './ClanShipBoardingHandoffV1';
import type { DirectBoardingV1 } from './systems/clanShipDirectBoardingV1';
import { createSpaceBattleStateV1 } from './systems/clanShipSpaceBattleV1';
import { spaceBattleBoardingToShipBoardingV1, type ShipBoardingResultV1 } from './systems/shipBoardingV1';

/** Direct boarding uses the same seeded contact and ship interior as piloting. */
export default function SpaceBoardingV216({ mission, hunter, suspended, onComplete, onExit }: {
  mission: DirectBoardingV1;
  hunter: ClanShipBoardingHunterV1;
  suspended: boolean;
  onComplete(result: ShipBoardingResultV1): void;
  onExit(): void;
}) {
  const { kind, seed } = mission;
  const contact = createSpaceBattleStateV1(seed);
  const launch = spaceBattleBoardingToShipBoardingV1({
    outcome: 'boarding-attack', targetShipClassId: contact.enemy.classId, seed: contact.seed,
  });
  const contractBrief = kind === 'recovery'
    ? 'Récupération · Revendique la coque et regagne le sas. De retour au poste, donne le signal d’extraction de la capsule.'
    : 'Interception · Revendique le bâtiment et regagne ton sas pour remettre les relevés au clan.';
  return <div data-clan-space-boarding="attack" data-direct-boarding={kind}
    style={{ position: 'fixed', inset: 0, zIndex: 2147483000, overflow: 'auto', background: '#05080a' }}>
    <ShipBoardingV1 {...launch} {...hunter} suspended={suspended} contractBrief={contractBrief}
      onComplete={onComplete} onExit={onExit} />
  </div>;
}
