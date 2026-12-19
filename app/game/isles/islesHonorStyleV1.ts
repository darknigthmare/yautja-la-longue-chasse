/**
 * The Isles V1 · the style of a kill and the honour it is worth (lot I, decision GD10 of docs/ISLES_DECISIONS_DESIGN_20261215.md:
 * « la traque furtive rapporte plus d'honneur, et le duel ouvert face à une proie armée et digne est valorisé aussi. Le massacre
 * n'est pas récompensé »). Data: app/game/data/islesHonorStyleV1.json.
 *
 * The honour given here is the honour of the kill as the people or the fauna already computed it (blade, unseen), multiplied by
 * the style: a stalk nobody saw (`traque`), an open duel against an armed human who fought the uncloaked hunter (`duel`), or
 * nothing at all when the kills follow one another without distinction (`massacre`) or when the prey is unworthy (`indigne`).
 * A fault keeps its loss whole. Pure and deterministic: the session clock is given; the memory is session-only, never saved.
 */

/** The data file. */
export interface IslesHonorStyleRulesV1 {
  stealthFactor: number;
  duelFactor: number;
  massacre: {windowSeconds: number; chainAt: number};
  texts: Record<IslesHonorStyleIdV1, string>;
}

/** The style a kill is judged to have. `faute` is a kill the code forbids (judged by islesHunterBadBloodStatusV1). */
export type IslesHonorStyleIdV1 = "traque" | "duel" | "massacre" | "indigne" | "ordinaire" | "faute";

/** The recent kills of the session (seconds of the session clock), to tell a chain of killings. */
export interface IslesHonorStyleMemoryV1 { kills: number[] }

/** What the world tells of a kill. `honor`: what the kill is worth before its style (negative for a fault). `armed`: a human
 * who carried and used a weapon. `unseen`: nobody living saw the hunter. `duel`: the victim was fighting the hunter, who was not
 * cloaked. `fault`: the code forbids it. */
export interface IslesHonorKillV1 { honor: number; atSeconds: number; armed: boolean; unseen: boolean; duel: boolean; fault: boolean }

/** The judgement of the style: the honour to grant, the style, and the words to add to the note (empty for an ordinary kill). */
export interface IslesHonorStyleVerdictV1 { honor: number; style: IslesHonorStyleIdV1; label: string }

/** A session with no kill yet. */
export function createIslesHonorStyleMemoryV1(): IslesHonorStyleMemoryV1 { return {kills: []}; }

const finite = (value: unknown, fallback: number) => typeof value === "number" && Number.isFinite(value) ? value : fallback;

/**
 * Judges one kill and remembers it. Order: a fault keeps its honour (never softened); a chain of `chainAt` kills within
 * `windowSeconds` (this one included, any kind) is a massacre and gives nothing; an unworthy prey (no honour) gives nothing;
 * a kill nobody saw is a stalk (× `stealthFactor`); an open duel against an armed human (× `duelFactor`); else ordinary.
 */
export function judgeIslesHonorStyleV1(memory: IslesHonorStyleMemoryV1, rules: IslesHonorStyleRulesV1, kill: IslesHonorKillV1):
  {memory: IslesHonorStyleMemoryV1; verdict: IslesHonorStyleVerdictV1} {
  const at = finite(kill.atSeconds, 0), window = Math.max(0, finite(rules.massacre.windowSeconds, 90));
  const kills = [...memory.kills.filter(time => at - time < window && time <= at), at];
  // Only the kills of the window are kept: the memory stays bounded by the cadence.
  const next = {kills};
  const honor = finite(kill.honor, 0);
  const say = (style: IslesHonorStyleIdV1, value: number) => ({memory: next, verdict: {honor: value, style, label: rules.texts[style] ?? ""}});
  if (kill.fault) return say("faute", Math.min(0, honor));
  if (kills.length >= Math.max(2, Math.floor(finite(rules.massacre.chainAt, 4)))) return say("massacre", 0);
  if (honor <= 0) return say("indigne", 0);
  if (kill.unseen) return say("traque", Math.round(honor * Math.max(1, finite(rules.stealthFactor, 1))));
  if (kill.duel && kill.armed) return say("duel", Math.round(honor * Math.max(1, finite(rules.duelFactor, 1))));
  return say("ordinaire", honor);
}

/** Note text for a verdict: « · traque furtive », or nothing for an ordinary kill or a fault. */
export function islesHonorStyleNoteV1(verdict: IslesHonorStyleVerdictV1): string {
  return verdict.label && verdict.style !== "faute" ? " · " + verdict.label : "";
}
