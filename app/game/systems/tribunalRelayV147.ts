import type { InfractionRecordV147, TribunalJudgeV147, TribunalTraceV147 } from "./honorTribunalV147";
import { readTribunalSourceV147, type TribunalSourceV147 } from "./tribunalEvidenceV147";

export type TribunalRelayActionV147 =
  | { type: "transmit-trace"; infractionId: string; traceId: string; judge: TribunalJudgeV147; revision: number }
  | { type: "destroy-relay"; infractionId: string; revision: number };

type Receipt = {
  type: "received"; infractionId: string; at: string; judge: TribunalJudgeV147;
  source: TribunalSourceV147; recordedAt: string; trace: TribunalTraceV147;
};
type RelayEvent = Receipt | { type: "destroyed"; infractionId: string; at: string };
export interface TribunalRelayV147 { ownerCreatedAt: string; events: RelayEvent[] }

const date = (v: unknown): v is string => typeof v === "string" && v.length <= 64 && Number.isFinite(Date.parse(v));
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const authority = (v: unknown): v is TribunalJudgeV147 => v === "clan-elder" || v === "adjudicator";

/** Only observations issued by the four mask producers may leave the local dossier.
 * The pack can record the act and its context separately. No witness is copied. */
export function relayOriginalsV147(i: InfractionRecordV147) {
  return i.source ? i.traces.slice(0, i.source.owner === "earth-pack" ? 2 : 1) : [];
}

export function relayDocketV147(relay: TribunalRelayV147 | undefined, id: string, judge: TribunalJudgeV147) {
  const events = relay?.events ?? [];
  const destroyed = events.find(e => e.infractionId === id && e.type === "destroyed");
  const receipts = events.flatMap((e, index) =>
    e.type === "received" && e.infractionId === id && e.judge === judge ? [{ ...e, number: index + 1 }] : []);
  return { destroyed, receipts, revision: events.length };
}

export function competentReceiptV147(relay: TribunalRelayV147 | undefined, number: unknown,
    id: string, judge: TribunalJudgeV147, openedAt: unknown): boolean {
  if (typeof number !== "number" || !Number.isSafeInteger(number) || number < 1 || !date(openedAt)) return false;
  const event = relay?.events[number - 1];
  return event?.type === "received" && event.infractionId === id && event.judge === judge &&
    event.trace.shows === "act" && Date.parse(event.at) <= Date.parse(openedAt);
}

/** The order of events supplies stable receipt numbers even when dates coincide.
 * Import checks the frozen facts against their immutable source, never an ambient flag. */
export function readTribunalRelayV147(raw: unknown, cases: InfractionRecordV147[]): TribunalRelayV147 | null {
  if (!object(raw) || !date(raw.ownerCreatedAt) || !Array.isArray(raw.events) || !raw.events.length ||
      raw.events.length > cases.length * 5) return null; // Two originals × two recipients and one destruction.
  const relay: TribunalRelayV147 = { ownerCreatedAt: raw.ownerCreatedAt, events: [] };
  let previous = Date.parse(raw.ownerCreatedAt);
  const closed = new Set<string>(), delivered = new Set<string>();
  for (const event of raw.events) {
    if (!object(event) || !date(event.at) || Date.parse(event.at) < previous) return null;
    const i = cases.find(item => item.id === event.infractionId);
    if (!i?.source || !i.traces.length || closed.has(i.id) || Date.parse(event.at) < Date.parse(i.recordedAt)) return null;
    previous = Date.parse(event.at);
    if (event.type === "destroyed") {
      closed.add(i.id);
      relay.events.push({ type: event.type, infractionId: i.id, at: event.at });
      continue;
    }
    const trace = event.trace;
    if (event.type !== "received" || !authority(event.judge) || !object(trace) || event.recordedAt !== i.recordedAt ||
        JSON.stringify(readTribunalSourceV147(event.source, i)) !== JSON.stringify(i.source)) return null;
    const original = relayOriginalsV147(i).find(item => item.id === trace.id);
    if (!original || original.kind !== trace.kind || original.shows !== trace.shows || original.label !== trace.label ||
        trace.copyOf !== undefined || trace.refutes !== undefined) return null;
    const key = JSON.stringify([i.id, original.id, event.judge]);
    if (delivered.has(key)) return null;
    delivered.add(key);
    relay.events.push({ type: event.type, infractionId: i.id, at: event.at, judge: event.judge,
      source: { ...i.source }, recordedAt: i.recordedAt, trace: { ...original } });
  }
  return relay;
}

/** Called on the reducer's private copy. Nothing reaches the UI until the
 * campaign has acknowledged the whole write. A retry never issues a new copy. */
export function relayStepV147(relay: TribunalRelayV147, i: InfractionRecordV147 | undefined,
    action: TribunalRelayActionV147, at: string): string | null {
  if (!i) return "Affaire introuvable. Retourne au registre.";
  if (!i.source) return "L’origine de cette archive reste inconnue. Présente-la sur place.";
  if (!i.traces.length) return "Aucun relevé du masque. La parole du témoin reste disponible sur place.";
  const judge = action.type === "transmit-trace" ? action.judge : "clan-elder";
  if (!authority(judge)) return "Aucune autorité reconnue pour cette remise.";
  const docket = relayDocketV147(relay, i.id, judge);
  const selected = action.type === "transmit-trace" ? i.traces.find(item => item.id === action.traceId) : undefined;
  const original = relayOriginalsV147(i).find(item => item.id === (selected?.copyOf ?? selected?.id));
  if (action.type === "transmit-trace") {
    if (!original) return "Cette pièce ne provient pas du relevé du masque.";
    if (docket.receipts.some(e => e.trace.id === original.id)) return null;
    if (docket.destroyed) return "Relais détruit. Les accusés antérieurs restent consultables.";
  } else if (docket.destroyed) return null;
  if (i.verdictId) return "Affaire jugée. Les accusés restent consultables.";
  if (action.revision !== docket.revision) return "Le registre a changé. Vérifie les accusés avant de confirmer.";
  const last = relay.events[relay.events.length - 1];
  if (!date(at) || !date(relay.ownerCreatedAt) || Date.parse(at) < Date.parse(last?.at ?? relay.ownerCreatedAt) ||
      Date.parse(at) < Date.parse(i.recordedAt)) return "La date est antérieure au constat ou au dernier accusé.";
  if (original) {
    relay.events.push({ type: "received", infractionId: i.id, at, judge,
      source: { ...i.source }, recordedAt: i.recordedAt, trace: { ...original } });
  } else {
    relay.events.push({ type: "destroyed", infractionId: i.id, at });
  }
  return null;
}
