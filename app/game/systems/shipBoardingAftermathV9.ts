import {
  validateShipEscapeResultV9, type ShipBoardingAftermathV9,
} from "./shipBoardingEscapeV9";

/**
 * Additive read-only route journal: ONE closing decision per *actual* trip.
 * All entries originate from an authenticated pending V1 space contact and
 * are written only after the owner's route and currency snapshot succeeds.
 * No trophies, vessel ownership or credits can be minted from this journal.
 */
export interface ShipBoardingClosureRecordV9 {
  tripId: string;
  contactId: string;
  shipClassId: string;
  aftermath: ShipBoardingAftermathV9;
}
export type ShipBoardingClosureJournalV9 = ShipBoardingClosureRecordV9[];
export const SHIP_BOARDING_CLOSURE_LIMIT_V9=32;
const record=(raw:unknown):raw is Record<string,unknown>=>raw!==null&&
  typeof raw==="object"&&!Array.isArray(raw)&&
  [Object.prototype,null].includes(Object.getPrototypeOf(raw));
const exact=(raw:Record<string,unknown>,expected:readonly string[])=>Object.keys(raw).length===expected.length&&
  expected.every(key=>Object.hasOwn(raw,key));
export function readShipBoardingClosuresV9(raw:unknown,tripSequence:number):ShipBoardingClosureJournalV9|null {
  if(!Array.isArray(raw)||raw.length<1||raw.length>SHIP_BOARDING_CLOSURE_LIMIT_V9||
     !Number.isSafeInteger(tripSequence)||tripSequence<1||tripSequence>10_000)return null;
  const entries:ShipBoardingClosureJournalV9=[];
  let previousTrip=0;
  for(const item of raw){
    if(!record(item)||!exact(item,["tripId","contactId","shipClassId","aftermath"])||
        typeof item.tripId!=="string"||!/^voyage-v159-[1-9][0-9]*$/.test(item.tripId)||
        typeof item.contactId!=="string"||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.contactId)||
        item.contactId.length>80||typeof item.shipClassId!=="string"||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.shipClassId)||
        item.shipClassId.length>64||
        !validateShipEscapeResultV9(item.aftermath))return null;
    const seq=Number(item.tripId.slice("voyage-v159-".length));
    if(!Number.isSafeInteger(seq)||seq<=previousTrip||seq>tripSequence)return null;
    previousTrip=seq;
    entries.push({
      tripId:item.tripId,contactId:item.contactId,shipClassId:item.shipClassId,
      aftermath:{...(item.aftermath as ShipBoardingAftermathV9)},
    });
  }
  return entries;
}
export function appendShipBoardingClosureV9(
  previous:readonly ShipBoardingClosureRecordV9[],
  entry:ShipBoardingClosureRecordV9,
  tripSequence:number,
):ShipBoardingClosureJournalV9|null {
  if(previous.some(x=>x.tripId===entry.tripId))return null;
  const next=[...previous,entry].slice(-SHIP_BOARDING_CLOSURE_LIMIT_V9);
  return readShipBoardingClosuresV9(next,tripSequence);
}
