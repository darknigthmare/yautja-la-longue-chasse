/**
 * Transition banners of The Isles (ISLES-HUD-AAA): mission engaged, mission
 * accomplished or abandoned, canopy trial times and medals, legendary prey.
 *
 * Banners are read from the lines the scene already writes in its log (and the
 * mission text it already shows); they repeat a fact the game consigned and add
 * none. Medal names are the ones of islesFreeHuntV1.json (or, argent, bronze).
 */

/** Kinds of banner, each with its own frame and shape (never colour alone). */
export type IslesHudBannerKindV1 = "mission-start" | "mission-step" | "mission-end" | "mission-failed" | "trial" | "legend";

/** One banner to show for a few seconds. */
export interface IslesHudBannerV1 {
  kind: IslesHudBannerKindV1;
  /** Short heading, e.g. "Mission accomplie". */
  title: string;
  /** The object of the banner: a mission, a prey, a time. */
  detail: string;
  /** Reward or consequence the scene stated, if any. */
  reward: string | null;
  /** Medal of a trial: "or", "argent", "bronze", or null. */
  medal: string | null;
}

const banner = (kind: IslesHudBannerKindV1, title: string, detail: string, reward: string | null = null, medal: string | null = null): IslesHudBannerV1 =>
  ({kind, title, detail: detail.trim(), reward, medal});

/** Classifies one log line, or returns null when it is not a transition. */
export function islesHudBannerFromLineV1(line: string): IslesHudBannerV1 | null {
  const text = line.trim();
  let m = /^Mission (?:de la salle )?accomplie : (.+?) · honneur \+ (\d+)(.*)$/u.exec(text);
  if (m) return banner("mission-end", "Mission accomplie", m[1], "Honneur + " + m[2] + m[3].replace(/[.\s]+$/u, ""));
  m = /^Mission (?:de la salle )?accomplie : (.+?)\.?$/u.exec(text);
  if (m) return banner("mission-end", "Mission accomplie", m[1]);
  if (/^Mission (?:de la salle )?abandonnée/u.test(text)) return banner("mission-failed", "Mission abandonnée", "La chasse continue sans cet objectif.");
  m = /^Mission de la salle : (.+), étape (\d+)\.?$/u.exec(text);
  if (m) return banner("mission-step", "Étape " + m[2], m[1]);
  m = /^Épreuve de la canopée : ([\d.,]+) s(?: · (.+?))?\.?$/u.exec(text);
  if (m) {
    const rest = m[2] ?? "", medal = /médaille d’(\p{L}+)/u.exec(rest)?.[1] ?? null, honor = /honneur \+ (\d+)/u.exec(rest)?.[1];
    return banner("trial", medal ? "Médaille d’" + medal : "Épreuve terminée", "Canopée · " + m[1].replace(".", ",") + " s",
      honor ? "Honneur + " + honor : medal ? "Médaille déjà acquise" : "Trop lent pour une médaille", medal);
  }
  m = /^Légendaire abattu : (.+?)\.?$/u.exec(text);
  if (m) return banner("legend", "Prise légendaire", m[1]);
  return null;
}

/** The mission title of the archipelago HUD line ("id Titre · étape · 120 m"), without its distance. */
const missionCore = (text: string) => text.replace(/ · \d+(?:[.,]\d+)? (?:k?m)$/u, "");

/** A banner when the mission under way changes from none (or another) to a new one. */
export function islesHudMissionChangeBannerV1(previous: string | null, next: string | null): IslesHudBannerV1 | null {
  if (!next) return null;
  const before = previous ? missionCore(previous).split(" · ")[0] : null, now = missionCore(next).split(" · ");
  if (before === now[0]) return null;
  return banner("mission-start", "Mission engagée", now[0].replace(/^[\w-]+ /u, ""), now.slice(1).join(" · ") || null);
}

/**
 * New banners from a log that only keeps its last lines: the lines after the
 * longest overlap with the previously seen tail are new.
 */
export function islesHudNewLinesV1(previous: readonly string[], next: readonly string[]): string[] {
  for (let overlap = Math.min(previous.length, next.length); overlap > 0; overlap--) {
    let same = true;
    for (let i = 0; i < overlap && same; i++) same = previous[previous.length - overlap + i] === next[i];
    if (same) return next.slice(overlap);
  }
  return [...next];
}
