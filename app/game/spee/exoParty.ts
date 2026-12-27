import data from './data/exoParty.json' with {type: 'json'};
import type {HoundPresence} from './exoHounds';

/** The two hunters who may walk beside this one: they lead, close a way out, break a charge. The first wound, the life and the honour stay with their hunter. */
export const partyTuning = data;
export const PARTY_KEY = 'spee.exo.party';
export type PartnerId = keyof typeof data.partners;
export const PARTNER_IDS = Object.keys(data.partners) as PartnerId[];
/** Follow, cover, hold, regroup and leave are the field orders of the campaign; tracking and going around are the posts that these two already have in it. */
export type PartyOrder = 'follow' | 'guard' | 'hold' | 'track' | 'flank' | 'regroup' | 'extract';
export type PartyPresence = HoundPresence & {by: PartnerId};
/** `along` is null until a first outing was made with them, or a choice was made. */
export type PartyRegister = {version: 1; along: PartnerId[] | null};
export const newParty = (): PartyRegister => ({version: 1, along: null});
/** Null when these bytes come from another version: they are then left alone. */
export function readParty(raw: string | null): PartyRegister | null {
  if (raw === null) return newParty();
  try {
    const r = JSON.parse(raw) as PartyRegister;
    if (!r || typeof r !== 'object' || Array.isArray(r) || Object.keys(r).length !== 2 || r.version !== 1 || !Object.hasOwn(r, 'along')) return null;
    return r.along === null || Array.isArray(r.along) && r.along.every(id => PARTNER_IDS.includes(id)) && new Set(r.along).size === r.along.length ? r : null;
  } catch { return null; }
}
/** Asked to come, or left aboard. */
export function askPartner(r: PartyRegister, id: PartnerId, comes: boolean): PartyRegister {
  const along = r.along ?? [];
  return !PARTNER_IDS.includes(id) || r.along && along.includes(id) === comes ? r : {...r, along: PARTNER_IDS.filter(v => v === id ? comes : along.includes(v))};
}
