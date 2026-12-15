import type {SaveGame} from '../types';
import type {RescueSortieRecordR1EB} from './spaceRescueSortieR1EB';
import {currentSpaceRescueMissionR1EF, rescueRankChangeRefusalR1EF} from './spaceRescuePresenceR1EF';
import {RESCUE_TRANSPORT_PRICE_R1EG} from './spaceRescueTransportR1EG';

type TransportCampaign = Pick<SaveGame,
  'createdAt' | 'profile' | 'spaceRoutesV159' | 'shipAcquisitionV89' | 'clanShipDocking'>;
const same = (left:unknown, right:unknown) => JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
const contracted = (entry:RescueSortieRecordR1EB) => entry.orders.some(order => order.kind === 'transport-confirm');
const isPrefix = (before:RescueSortieRecordR1EB, after:RescueSortieRecordR1EB) => {
  const {orders:oldOrders, ...oldIdentity} = before;
  const {orders:newOrders, ...newIdentity} = after;
  return same(oldIdentity,newIdentity) && newOrders.length >= oldOrders.length &&
    oldOrders.every((order,index) => same(order,newOrders[index]));
};

/** A transport write changes one journal command, not the abandoned hull.
 * Imported campaigns are inspected separately: a standalone archive has no
 * trustworthy previous wallet. This guard applies to ordinary durable writes
 * and preserves the existing explicit archive-replacement workflow. */
export function spaceRescueTransportSuccessorR1EG(
  previous:TransportCampaign, next:TransportCampaign,
):boolean {
  if (previous.createdAt !== next.createdAt ||
      rescueRankChangeRefusalR1EF(previous, previous.profile.rankId, next.profile.rankId)) return false;
  const before = previous.spaceRoutesV159?.rescueSortieLogR1EB ?? [];
  const after = next.spaceRoutesV159?.rescueSortieLogR1EB ?? [];
  let newContracts = 0;
  for (const entry of after) {
    if (!contracted(entry)) continue;
    const old = before.find(candidate => candidate.tripId === entry.tripId);
    if (old && contracted(old)) continue;
    // The paid confirmation is its own action. It cannot be smuggled into an
    // unrelated autosave or combined with a fabricated initial reservation.
    if (!old || !isPrefix(old,entry) || entry.orders.length !== old.orders.length + 1 ||
        entry.orders.at(-1)?.kind !== 'transport-confirm') return false;
    newContracts++;
  }
  if (newContracts > 1 || newContracts === 1 &&
      (!Number.isSafeInteger(previous.profile.clanMarks) ||
       previous.profile.clanMarks < RESCUE_TRANSPORT_PRICE_R1EG ||
       next.profile.clanMarks !== previous.profile.clanMarks - RESCUE_TRANSPORT_PRICE_R1EG)) return false;

  const mission = currentSpaceRescueMissionR1EF(previous);
  if ((!mission?.readout.transport || mission.readout.transport.phase === 'closed') && newContracts === 0) return true;
  if (!mission) return false;
  if (newContracts === 0 && next.profile.clanMarks !== previous.profile.clanMarks) return false;
  const nextRecord = after.find(entry => entry.tripId === mission.record.tripId);
  if (!nextRecord || !isPrefix(mission.record,nextRecord) ||
      nextRecord.orders.length > mission.record.orders.length + 1) return false;

  // Every source-route field, including damage, SOS, receipts and the trip's
  // position, is frozen until the promised rotation is actually complete.
  const {rescueSortieLogR1EB:beforeSorties, ...beforeRoute} = previous.spaceRoutesV159!;
  const {rescueSortieLogR1EB:afterSorties, ...afterRoute} = next.spaceRoutesV159 ?? {};
  if (!same(beforeRoute,afterRoute) ||
      !same(previous.shipAcquisitionV89,next.shipAcquisitionV89) ||
      !same(previous.clanShipDocking,next.clanShipDocking)) return false;
  // Another historical sortie cannot be replaced while this passenger moves.
  return same(beforeSorties?.filter(entry => entry.tripId !== mission.record.tripId),
    afterSorties?.filter(entry => entry.tripId !== mission.record.tripId));
}
