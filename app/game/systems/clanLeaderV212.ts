/**
 * V212 — Rang Clan Leader (Bible : échelle des rangs niveau 7, L-08 « Les trois voies du clan »).
 *
 * Bible : 12 000 d'honneur ; « 3 nettoyages de ruche avec crâne de reine ; puis une des trois voies
 * (défi, succession, fondation) » ; validation « clan.playerLeads=true + voie enregistrée ».
 * Les ruches écrites des étapes de rang sont distinctes du mode Queen Hunt (seules elles comptent).
 * Elles reprennent le moteur jouable de la Descente (une reine au 5e palier) ; la crête de la reine
 * n'est consignée qu'à la remontée. Les voies :
 *  - Défi (Tichinde, *Prey*) : duel rituel contre le chef du clan d'origine ;
 *  - Succession (*Hunter's Planet*) : le chef nomme le joueur, deux Élites le défient avant la passation ;
 *  - Fondation (Dek, *Badlands*) : rupture, au moins deux fidèles recrutés, déclaration du clan.
 * Clan Leader est consigné comme titre de clan, à côté des rangs de chronique (comme la fonction Adjutant).
 */
import { advanceQueenDescent, emptyQueenDescent, parseQueenDescent, QUEEN_DESCENT_QUEEN_INTERVAL, type QueenDescentAction, type QueenDescentState } from "./queenDescent";
import { advanceEarthHunt, createEarthHunt, type EarthFieldHunt, type EarthFieldHuntView, type EarthHuntAction } from "./earthFieldHunts";

export const CLAN_LEADER_HONOR_V212 = 12_000;
export const WRITTEN_HIVES_V212 = Object.freeze([
  { id: "xp-z05-faille", name: "Ruche de la Faille", zone: "XP-Z05", brief: "Une ruche s’est logée dans la faille de Xeno Prime. La reine garde le cinquième palier." },
  { id: "xp-z08-puits", name: "Ruche du Puits", zone: "XP-Z08", brief: "Le puits de résine descend vers une reine plus ancienne. Les gardes vont par trois." },
  { id: "xp-z10-colonnes", name: "Ruche des Colonnes", zone: "XP-Z10", brief: "Entre les colonnes, la troisième ruche écrite. Sa crête achève l’étape de rang." },
] as const);
export type WrittenHiveIdV212 = (typeof WRITTEN_HIVES_V212)[number]["id"];
export const CLAN_PATHS_V212 = ["defi", "succession", "fondation"] as const;
export type ClanPathIdV212 = (typeof CLAN_PATHS_V212)[number];
export const CLAN_PATH_LABELS_V212: Record<ClanPathIdV212, { title: string; canon: string; outcome: string }> = {
  defi: { title: "Défi", canon: "Tichinde, Prey", outcome: "Clan et navire pris tels quels ; les fidèles de l’ancien chef partent ou complotent." },
  succession: { title: "Succession", canon: "Hunter’s Planet", outcome: "Clan intact ; transition lente, respect des Anciens." },
  fondation: { title: "Fondation", canon: "Dek, Predator: Badlands", outcome: "Petit clan, navire à acquérir ; clan d’origine hostile, première guerre possible." },
};
export const FOUNDATION_FOLLOWERS_V212 = Object.freeze([
  { id: "saar", name: "Saar", note: "pisteur de la triade" }, { id: "vek", name: "Vek", note: "garde de la triade" },
  { id: "dharsek", name: "Dhar’sek « Balafre de Cendre »", note: "recrue du navire de clan" },
  { id: "thar-zek", name: "Thar’zek « Garde du Seuil »", note: "recrue du navire de clan" },
] as const);

const cue = (kind: "charge" | "guard" | "danger" | "escape", line: string) => ({ kind, line });
const duel = (target: string, lines: [string, string, string]): EarthFieldHunt => ({
  sourceId: "L-08", target, rule: "Duel rituel sanctionné par les Anciens, à la lame.", vitality: 4,
  cues: [cue("charge", lines[0]), cue("guard", lines[1]), cue("danger", lines[2])],
  duel: { yield: target + " met un genou à terre. Tu peux l’épargner ou conclure le duel.", spare: target + " cède et quitte l’arène vivant.",
    defeat: target + " te met à terre. Le défi est perdu ; il pourra être relancé." },
});
export const CLAN_DUELS_V212: Record<"defi" | "succession-1" | "succession-2", EarthFieldHunt> = {
  defi: duel("Le chef du clan d’origine", ["Le chef ferme la distance, lames du poignet en avant.", "Il croise le combistick et protège sa gorge.", "Il pousse le combat vers le bord de l’arène."]),
  "succession-1": duel("Élite rivale de la succession", ["L’Élite charge au disque, puis à la lame.", "Elle garde la ligne, masque baissé.", "Un tir de caster annoncé au laser balaie l’arène."]),
  "succession-2": duel("Second Élite rival", ["Il bondit depuis les gradins.", "Il pare derrière son bouclier de trophées.", "Il lance un filet : quitte sa ligne."]),
};

export interface ClanLeaderV212 {
  version: 1;
  owner: string;
  hives: Partial<Record<WrittenHiveIdV212, { descent: QueenDescentState; crest: boolean }>>;
  path: ClanPathIdV212 | null;
  duels: EarthFieldHuntView[];
  followers: string[];
  clanName: string | null;
  leads: boolean;
  /** Bible : la planète réserve (Roche-Voilée) est cédée au Clan Leader après la prise de possession (prospection archivée). */
  reserveCeded?: true;
}

export type ClanLeaderCommandV212 =
  | { type: "hive"; hiveId: WrittenHiveIdV212; action: QueenDescentAction; revision: number }
  | { type: "choose-path"; path: ClanPathIdV212 }
  | { type: "duel"; action: EarthHuntAction }
  | { type: "recruit"; followerId: string }
  | { type: "declare"; name: string }
  | { type: "claim-reserve" };

export interface ClanLeaderContextV212 { owner: string; rank: string | null; honor: number; reserveSurveyArchived?: boolean }

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
export const writtenHivesClearedV212 = (s: ClanLeaderV212 | null | undefined) => WRITTEN_HIVES_V212.filter(h => s?.hives[h.id]?.crest).length;
export const emptyClanLeaderV212 = (owner: string): ClanLeaderV212 => ({ version: 1, owner, hives: {}, path: null, duels: [], followers: [], clanName: null, leads: false });
export const sanitizeClanNameV212 = (name: string) => name.normalize("NFC").replace(/[^\p{L}\p{N}’' -]/gu, "").replace(/\s+/g, " ").trim().slice(0, 32);

/** Accès : ruches écrites dès Elder (étape vers Clan Leader) ; voies après les trois crêtes et 12 000 d'honneur. */
export function clanLeaderAccessV212(state: ClanLeaderV212 | null | undefined, ctx: ClanLeaderContextV212) {
  const elder = ctx.rank === "elder" || ctx.rank === "ancient";
  const hives = writtenHivesClearedV212(state);
  return { hives: elder, paths: elder && hives === WRITTEN_HIVES_V212.length && ctx.honor >= CLAN_LEADER_HONOR_V212, cleared: hives,
    reasons: [!elder && "Rang Elder requis.", hives < 3 && `Crêtes de reine des ruches écrites : ${hives}/3.`,
      ctx.honor < CLAN_LEADER_HONOR_V212 && `Honneur : ${ctx.honor} / ${CLAN_LEADER_HONOR_V212}.`].filter(Boolean) as string[] };
}

const duelsFor = (path: ClanPathIdV212) => path === "defi" ? ["defi"] as const : path === "succession" ? ["succession-1", "succession-2"] as const : [] as const;
const duelWon = (v: EarthFieldHuntView) => v.phase === "honored" || v.phase === "down" || v.phase === "identified" || v.phase === "secured";

export function actClanLeaderV212(raw: ClanLeaderV212 | null | undefined, cmd: ClanLeaderCommandV212, ctx: ClanLeaderContextV212):
  { ok: true; state: ClanLeaderV212; message: string } | { ok: false; message: string } {
  const s = raw ?? emptyClanLeaderV212(ctx.owner);
  const access = clanLeaderAccessV212(s, ctx);
  const no = (message: string) => ({ ok: false as const, message });
  if (cmd.type === "claim-reserve") {
    if (!s.leads) return no("La réserve est cédée au Clan Leader.");
    if (s.reserveCeded) return no("La Roche-Voilée est déjà ta réserve.");
    if (!ctx.reserveSurveyArchived) return no("Archive d’abord la prospection de la Roche-Voilée (balises de réserve posées).");
    return { ok: true, state: { ...s, reserveCeded: true }, message: "Les Anciens te cèdent la Roche-Voilée : elle devient la réserve de ton clan." };
  }
  if (s.leads) return no("Tu mènes déjà ton clan. La voie est consignée.");
  if (cmd.type === "hive") {
    if (!access.hives) return no("Les ruches écrites s’ouvrent au rang Elder.");
    const index = WRITTEN_HIVES_V212.findIndex(h => h.id === cmd.hiveId);
    if (index < 0) return no("Ruche inconnue.");
    if (WRITTEN_HIVES_V212.slice(0, index).some(h => !s.hives[h.id]?.crest)) return no("Nettoie d’abord la ruche précédente.");
    const current = s.hives[cmd.hiveId] ?? { descent: emptyQueenDescent(), crest: false };
    if (current.crest) return no("La crête de cette reine est déjà consignée.");
    const run = current.descent.run;
    if (cmd.action === "advance" && run && run.enemyHealth === 0 && run.floor >= QUEEN_DESCENT_QUEEN_INTERVAL)
      return no("La reine est tombée. Remonte avec sa crête.");
    const out = advanceQueenDescent(current.descent, cmd.action, cmd.revision);
    if (!out.changed) return no(out.message);
    const crest = cmd.action === "extract" && !!out.state.last && out.state.last.outcome === "extracted" && out.state.last.cleared >= QUEEN_DESCENT_QUEEN_INTERVAL;
    const message = crest ? "Crête de la reine rapportée : ruche écrite nettoyée." : out.message;
    return { ok: true, state: { ...s, hives: { ...s.hives, [cmd.hiveId]: { descent: out.state, crest } } }, message };
  }
  if (cmd.type === "choose-path") {
    if (!access.paths) return no(access.reasons.join(" "));
    if (s.path) return no("La voie est déjà engagée.");
    const first = duelsFor(cmd.path)[0];
    return { ok: true, state: { ...s, path: cmd.path, duels: first ? [createEarthHunt(CLAN_DUELS_V212[first])] : [] },
      message: cmd.path === "fondation" ? "Rupture déclarée. Recrute ceux qui te suivent." : "Les Anciens sanctionnent le duel." };
  }
  if (!s.path) return no("Choisis d’abord une voie.");
  // The clan's threshold also suspends a path already begun. Keep its recorded
  // gestures for resumption; an acquired title is handled above and remains held.
  if (!access.paths) return no(access.reasons.join(" "));
  if (cmd.type === "duel") {
    const ids = duelsFor(s.path);
    const i = s.duels.length - 1;
    if (i < 0 || duelWon(s.duels[i])) return no("Aucun duel en cours.");
    let view = advanceEarthHunt(CLAN_DUELS_V212[ids[i]], s.duels[i], cmd.action);
    if (!view) return no("Ce geste n’est pas possible maintenant.");
    if (view.phase === "defeated") view = createEarthHunt(CLAN_DUELS_V212[ids[i]]);
    const duels = [...s.duels.slice(0, i), view];
    let leads = false, message = view.lastEvent;
    if (duelWon(view)) {
      if (i + 1 < ids.length) { duels.push(createEarthHunt(CLAN_DUELS_V212[ids[i + 1]])); message += " Un second Élite entre dans l’arène."; }
      else { leads = true; message += s.path === "defi" ? " Le clan te suit : tu en prends la tête." : " Le chef te transmet le clan devant les Anciens."; }
    }
    return { ok: true, state: { ...s, duels, leads }, message };
  }
  if (s.path !== "fondation") return no("Ce geste appartient à la fondation.");
  if (cmd.type === "recruit") {
    if (!FOUNDATION_FOLLOWERS_V212.some(f => f.id === cmd.followerId) || s.followers.includes(cmd.followerId)) return no("Ce chasseur ne peut pas être recruté.");
    return { ok: true, state: { ...s, followers: [...s.followers, cmd.followerId] }, message: "Un chasseur te suit." };
  }
  const name = sanitizeClanNameV212(cmd.name);
  if (s.followers.length < 2) return no("Recrute au moins deux fidèles avant de déclarer le clan.");
  if (name.length < 3) return no("Donne au clan un nom d’au moins trois lettres.");
  return { ok: true, state: { ...s, clanName: name, leads: true }, message: "Le clan « " + name + " » est déclaré. Le clan d’origine te tient pour rival." };
}

/** Lecture stricte : un état incohérent est écarté (jamais de titre fabriqué). */
export function normalizeClanLeaderV212(value: unknown, owner: string): ClanLeaderV212 | undefined {
  if (!record(value) || value.version !== 1 || value.owner !== owner || !record(value.hives)) return undefined;
  const hives: ClanLeaderV212["hives"] = {};
  for (const h of WRITTEN_HIVES_V212) {
    const e = (value.hives as Record<string, unknown>)[h.id];
    if (e === undefined) continue;
    if (!record(e)) return undefined;
    const descent = parseQueenDescent(e.descent);
    if (!descent || typeof e.crest !== "boolean") return undefined;
    if (e.crest && !(descent.last?.outcome === "extracted" && descent.bestExtracted >= QUEEN_DESCENT_QUEEN_INTERVAL)) return undefined;
    hives[h.id] = { descent, crest: e.crest };
  }
  const path = value.path === null ? null : CLAN_PATHS_V212.find(p => p === value.path);
  if (path === undefined || !Array.isArray(value.duels) || !Array.isArray(value.followers) || typeof value.leads !== "boolean") return undefined;
  if (path && writtenHivesClearedV212({ ...emptyClanLeaderV212(owner), hives }) < 3) return undefined;
  const followers = value.followers.filter((f): f is string => FOUNDATION_FOLLOWERS_V212.some(x => x.id === f));
  const clanName = typeof value.clanName === "string" ? sanitizeClanNameV212(value.clanName) || null : null;
  if (value.leads && (!path || (path === "fondation" ? !clanName || followers.length < 2 : value.duels.length !== duelsFor(path).length))) return undefined;
  if (value.reserveCeded !== undefined && (value.reserveCeded !== true || !value.leads)) return undefined;
  return { version: 1, owner, hives, path, duels: value.duels as EarthFieldHuntView[], followers, clanName: path === "fondation" ? clanName : null, leads: value.leads,
    ...(value.reserveCeded === true ? { reserveCeded: true as const } : {}) };
}

/** Titre affiché : « Clan Leader » quand la voie est consignée (bible L-08). */
export const clanLeaderTitleV212 = (s: ClanLeaderV212 | null | undefined) =>
  s?.leads ? "Clan Leader · " + (s.path ? CLAN_PATH_LABELS_V212[s.path].title : "") + (s.clanName ? " · " + s.clanName : "") : null;
