/** Read-only admission for old capture hosts. This module is imported only by
 * the wrapper: historical data is never rewritten into a healthier object. */
import type { HunterAppearance, SaveGame } from '../types';
import type { ReserveCaptureExpeditionSessionV2 } from './reserveCaptureExpeditionV2';
import { hunterBiomaskIdentityV2 } from './biomaskIdentityV2';
import { initializeBiomaskCampaignV2 } from './biomaskCampaignV2';
import { normalizeBiomaskLifecycleV1 } from './biomaskLifecycleV1';

const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
export function reserveCaptureBiomaskEntryIssueV3(save: Pick<SaveGame, 'createdAt' | 'biomaskCampaignV2'>,
  session: ReserveCaptureExpeditionSessionV2, appearance: HunterAppearance): string | null {
  if (session.biomaskV3 !== undefined || save.biomaskCampaignV2 === undefined) return null;
  const initialized = initializeBiomaskCampaignV2(save.biomaskCampaignV2, save.createdAt);
  if (!initialized.ok || !initialized.state) return 'Le registre du biomask est illisible. Cette ancienne expédition reste conservée.';
  if (initialized.state.activeSortie) return 'Une autre sortie possède déjà le biomask. Cette ancienne expédition ne peut pas le recréer.';
  const point = session.snapshot?.checkpoint;
  const raw = object(point) && object(point.player) ? point.player.biomaskV1 : undefined;
  const runtime = raw === undefined || raw === null ? null : normalizeBiomaskLifecycleV1(raw);
  if (raw !== undefined && raw !== null && !runtime) return 'Le relevé historique du biomask est illisible. Aucune nouvelle scène n’a été ouverte.';
  const maskId = hunterBiomaskIdentityV2(appearance);
  if (runtime && runtime.maskId !== maskId) return 'Le masque de cette archive et celui de la tenue ne sont pas la même pièce. La reprise reste conservée.';
  const piece = initialized.state.pieces.find(item => item.maskId === maskId);
  if (!piece) return null;
  // Without an old physical observation, the V1 constructor would make a
  // pristine mask. Refuse that apparent repair before mounting the engine.
  const incomingCondition = raw === undefined ? 100 : runtime?.condition;
  if (piece.disposition === 'lost' || incomingCondition === undefined || incomingCondition > piece.condition)
    return `Cette ancienne expédition et le registre du biomask sont contradictoires : le registre conserve ${piece.condition} % d’intégrité${piece.disposition === 'lost' ? ' et une pièce perdue' : ''}. La reprise est bloquée avant le jeu pour éviter une réparation ou une duplication. Les données restent intactes.`;
  return null;
}
