/**
 * Exile finale V1 · the saved record of the three endings of a hunter who stayed Bad Blood
 * (docs/campagne/BIBLE_DE_CAMPAGNE.md, BB-E1 « Le chef des exilés », BB-E2 « La dernière traque »,
 * BB-E3 « La rédemption tardive »). Leaf module without game imports, so the inheritance, slot and save
 * layers can read a closed chronicle without a dependency cycle. The rules live in `exileFinaleV1.ts`.
 */
export const EXILE_FINALE_VERSION_V1 = 1 as const;
/** Two verdicts named by the bible: accepted exile, or a repair function. */
export type ExileVerdictV1 = "exil" | "reparation";
export const EXILE_VERDICTS_V1: readonly ExileVerdictV1[] = ["exil", "reparation"];

export interface ExileFinaleStateV1 {
  version: typeof EXILE_FINALE_VERSION_V1;
  ownerCreatedAt: string;
  /** One step per accepted command; a stale panel cannot write twice. */
  revision: number;
  /** The rendezvous aboard the prototype was attended. */
  metAt: string;
  /** Duel against the leader who betrays the player. */
  chief: { losses: number; defeatedAt: string | null };
  /** Terminal duel against the leader of the Enforcers, won. */
  enforcerDefeatedAt: string | null;
  /** The prototype was returned and the hunter judged. */
  surrender: { at: string; verdict: ExileVerdictV1 } | null;
  /** The terminal duel was lost: the chronicle is closed. */
  lastHunt: { diedAt: string } | null;
}
export type ExileFinaleStatusV1 = "none" | "open" | "leader" | "judged" | "closed" | "future" | "invalid";

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const iso = (v: unknown): v is string => typeof v === "string" && v.length <= 64 && /^\d{4}-\d{2}-\d{2}T/.test(v) && Number.isFinite(Date.parse(v));
const keys = (v: Record<string, unknown>, names: readonly string[]) =>
  Object.keys(v).length === names.length && names.every(name => Object.hasOwn(v, name));

export const isFutureExileFinaleV1 = (value: unknown): boolean =>
  record(value) && typeof value.version === "number" && value.version > EXILE_FINALE_VERSION_V1;

/** null = unreadable, future or copied from another campaign. Incompatible endings never coexist. */
export function normalizeExileFinaleV1(value: unknown, ownerCreatedAt: string): ExileFinaleStateV1 | null {
  if (!record(value) || value.version !== EXILE_FINALE_VERSION_V1 || value.ownerCreatedAt !== ownerCreatedAt || !iso(ownerCreatedAt) ||
    !keys(value, ["version", "ownerCreatedAt", "revision", "metAt", "chief", "enforcerDefeatedAt", "surrender", "lastHunt"])) return null;
  const { revision, metAt, chief, enforcerDefeatedAt, surrender, lastHunt } = value;
  if (!Number.isSafeInteger(revision) || (revision as number) < 1 || !iso(metAt)) return null;
  const after = (at: unknown): at is string => iso(at) && Date.parse(at) >= Date.parse(metAt);
  if (!record(chief) || !keys(chief, ["losses", "defeatedAt"]) || !Number.isSafeInteger(chief.losses) || (chief.losses as number) < 0 ||
    !(chief.defeatedAt === null || after(chief.defeatedAt))) return null;
  if (!(enforcerDefeatedAt === null || after(enforcerDefeatedAt))) return null;
  if (surrender !== null && (!record(surrender) || !keys(surrender, ["at", "verdict"]) || !after(surrender.at) ||
    !EXILE_VERDICTS_V1.includes(surrender.verdict as ExileVerdictV1))) return null;
  if (lastHunt !== null && (!record(lastHunt) || !keys(lastHunt, ["diedAt"]) || !after(lastHunt.diedAt))) return null;
  // Leading the exiles, falling to the Enforcers after beating them, or surrendering after either: not one life.
  if (surrender !== null && (chief.defeatedAt !== null || enforcerDefeatedAt !== null || lastHunt !== null)) return null;
  if (lastHunt !== null && enforcerDefeatedAt !== null) return null;
  const steps = 1 + (chief.losses as number) + Number(chief.defeatedAt !== null) + Number(enforcerDefeatedAt !== null) +
    Number(surrender !== null) + Number(lastHunt !== null);
  if (revision !== steps) return null;
  return { version: EXILE_FINALE_VERSION_V1, ownerCreatedAt, revision: revision as number, metAt,
    chief: { losses: chief.losses as number, defeatedAt: chief.defeatedAt as string | null },
    enforcerDefeatedAt: enforcerDefeatedAt as string | null,
    surrender: surrender ? { at: surrender.at as string, verdict: surrender.verdict as ExileVerdictV1 } : null,
    lastHunt: lastHunt ? { diedAt: lastHunt.diedAt as string } : null };
}

export function exileFinaleStatusV1(campaign: unknown): ExileFinaleStatusV1 {
  if (!record(campaign) || campaign.exileFinaleV1 === undefined || campaign.exileFinaleV1 === null) return "none";
  if (isFutureExileFinaleV1(campaign.exileFinaleV1)) return "future";
  const state = typeof campaign.createdAt === "string" ? normalizeExileFinaleV1(campaign.exileFinaleV1, campaign.createdAt) : null;
  if (!state) return "invalid";
  return state.lastHunt ? "closed" : state.surrender ? "judged" : state.chief.defeatedAt ? "leader" : "open";
}
/** BB-E2: the hunter died in the terminal duel. The chronicle is read-only from then on. */
export const exileChronicleClosedV1 = (campaign: unknown): boolean => exileFinaleStatusV1(campaign) === "closed";

/** Save boundary: a recorded fact is never removed or rewritten, and a closed chronicle accepts only its settings. */
export function exileFinaleWriteAllowedV1(previous: unknown, requested: unknown): boolean {
  if (!record(previous) || !record(requested)) return false;
  const before = previous.exileFinaleV1 ?? null, after = requested.exileFinaleV1 ?? null;
  if (exileChronicleClosedV1(previous)) {
    const facts = (save: Record<string, unknown>) => { const { settings: _s, updatedAt: _u, ...rest } = save; void _s; void _u; return JSON.stringify(rest); };
    return facts(previous) === facts(requested);
  }
  if (JSON.stringify(before) === JSON.stringify(after)) return true;
  const next = normalizeExileFinaleV1(after, String(previous.createdAt));
  if (!next) return false;
  if (before === null) return next.revision === 1;
  const last = normalizeExileFinaleV1(before, String(previous.createdAt));
  return !!last && next.revision === last.revision + 1 && next.metAt === last.metAt && next.chief.losses >= last.chief.losses &&
    (last.chief.defeatedAt === null || last.chief.defeatedAt === next.chief.defeatedAt) &&
    (last.enforcerDefeatedAt === null || last.enforcerDefeatedAt === next.enforcerDefeatedAt) &&
    (last.surrender === null || JSON.stringify(last.surrender) === JSON.stringify(next.surrender));
}
