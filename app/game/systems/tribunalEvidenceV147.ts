import type { InfractionRecordV147, TribunalTraceV147 } from "./honorTribunalV147";
import { PACK_SITES } from "./earthPackOuting";

/** Local evidence only. No transmission, identity or universal clan rule is inferred. */
export type TribunalSourceV147 =
  | { owner: "hunt-v1"; missionId: string; target: string }
  | { owner: "earth-duel-v171" }
  | { owner: "reserve-v213" }
  | { owner: "earth-pack"; contractId: string; orderNumber: number; member: number; turn: number };

const positive = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;
const identifier = (v: unknown): v is string =>
  typeof v === "string" && v.length <= 256 && !!v.trim() && !Array.from(v).some(c => c.charCodeAt(0) < 32);

/** Only the emitter can supply these fields. Old cases keep their original, unknown origin. */
export function readTribunalSourceV147(raw: unknown, i: InfractionRecordV147): TribunalSourceV147 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || i.jurisdiction !== "internal") return null;
  const source = raw as Record<string, unknown>;
  if (source.owner === "earth-pack") {
    const site = PACK_SITES.find(s => s.id === source.contractId);
    if (!site || !positive(source.member) || source.member > site.size || !positive(source.orderNumber) ||
        !positive(source.turn) || i.kind !== "unblooded-hunts-humans" ||
        i.witnesses.length !== 1 || i.witnesses[0].role !== "pack" || i.witnesses[0].id !== "eleve-" + source.member ||
        i.witnesses[0].account !== "confirms-player") return null;
    if (i.traces.length && (i.traces.length !== 2 || i.traces[0].id !== "prise" || i.traces[0].shows !== "act" ||
        i.traces[1].id !== "attaque" || i.traces[1].shows !== "constraint" ||
        i.traces.some(t => t.kind !== "mask-recording" || t.copyOf))) return null;
    return { owner: source.owner, contractId: site.id, orderNumber: source.orderNumber, member: source.member, turn: source.turn };
  }
  const act = i.traces[0];
  if (i.kind !== "kill-defenseless-or-unworthy" || !act || act.kind !== "mask-recording" || act.shows !== "act" || act.copyOf) return null;
  if (source.owner === "hunt-v1" && identifier(source.missionId) && identifier(source.target) &&
      act.id === `mask-${source.missionId}-${source.target}`.slice(0, 64)) {
    return { owner: source.owner, missionId: source.missionId, target: source.target };
  }
  if (source.owner === "earth-duel-v171" && /^earth-disarmed:[^:]+:[1-9]\d*$/.test(act.id)) return { owner: source.owner };
  if (source.owner === "reserve-v213" && /^reserve-unarmed:[1-9]\d*$/.test(act.id)) return { owner: source.owner };
  return null;
}

export function sameTribunalEventV147(a: InfractionRecordV147, b: InfractionRecordV147): boolean {
  const x = a.source, y = b.source;
  if (!x || !y || x.owner !== y.owner) return false;
  if (x.owner === "hunt-v1") return y.owner === "hunt-v1" && x.missionId === y.missionId &&
    x.target === y.target && Date.parse(a.recordedAt) === Date.parse(b.recordedAt);
  if (x.owner === "earth-pack") return y.owner === "earth-pack" && x.orderNumber === y.orderNumber;
  return a.traces[0].id === b.traces[0].id;
}

/** The reference points directly to an original in this case. No chains or rebasing. */
export function validTribunalLinksV147(traces: TribunalTraceV147[]): boolean {
  const originals = new Map(traces.filter(t => !t.copyOf).map(t => [t.id, t]));
  return traces.every(t => {
    if (t.refutes && (t.shows !== "contrary" || originals.get(t.refutes)?.shows !== "act")) return false;
    if (!t.copyOf) return true;
    const source = originals.get(t.copyOf);
    return source?.kind === t.kind && source.shows === t.shows && source.refutes === t.refutes;
  });
}

/** A denial without a target retains V147's historical whole-allegation scope. */
export function tribunalEvidenceBalanceV147(i: InfractionRecordV147, presented: TribunalTraceV147[]) {
  const denials = presented.filter(t => t.shows === "contrary");
  const whole = denials.some(t => !t.refutes);
  const refuted = new Set(denials.map(t => t.refutes));
  const originals = i.traces.filter(t => t.shows === "act" && !t.copyOf);
  const remaining = originals.filter(t => !whole && !refuted.has(t.id));
  return { whole, remaining, dismissed: originals.length - remaining.length };
}

export function tribunalOriginLabelV147(i: InfractionRecordV147 | undefined): string {
  const source = i?.source;
  switch (source?.owner) {
    case "earth-pack": {
      const region = PACK_SITES.find(s => s.id === source.contractId)?.region ?? source.contractId;
      return `${region} · tour ${source.turn} · Unblooded ${source.member} a désobéi. Aucun ordre de frapper n’est établi contre l’Adjutant.`;
    }
    case "hunt-v1": return "Chasse de campagne · relevé du masque";
    case "earth-duel-v171": return "Duel terrestre · relevé du masque après le désarmement";
    case "reserve-v213": return "Arène de la réserve · relevé du masque";
    default: return "Origine non précisée au registre";
  }
}

/** A receipt for the context alone cannot disclose the separate accusation. */
export function tribunalReceiptOriginV147(source: TribunalSourceV147): string {
  switch (source.owner) {
    case "earth-pack": {
      const region = PACK_SITES.find(site => site.id === source.contractId)?.region ?? source.contractId;
      return `${region} · ordre ${source.orderNumber}, tour ${source.turn} · Unblooded ${source.member}`;
    }
    case "hunt-v1": return "Chasse de campagne · relevé du masque";
    case "earth-duel-v171": return "Duel terrestre · relevé du masque";
    case "reserve-v213": return "Arène de la réserve · relevé du masque";
  }
}
