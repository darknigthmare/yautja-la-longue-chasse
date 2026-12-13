import type { TrainingArchetypeKeyV214 } from "../trainingArchetypesV214";
import type { OriginIdV151 } from "./originsV151";
import type { NurseryState } from "./nurseryPrologue";
import type { HunterAppearance } from '../types';
import { birthClanIdentityV2, birthClanV2, normalizeBirthClanIdentityV2, sameBirthClanIdentityV2,
  type BirthClanIdentityV2, type BirthClanV2 } from './birthClansV2';
import { createChildhoodChaptersV3, createChildhoodChaptersV5, keepsChildhoodChaptersV3, normalizeChildhoodChaptersV3, replayChildhoodChaptersV3,
  type ChildhoodChaptersV3 } from './childhoodChaptersV3';

/** Original childhood scenes of the playable clan. A body preset is not a
 * canonical subspecies, age at birth, morality or biological life expectancy.
 * V1 identity remains derived from the campaign; V2 locks the childhood identity
 * together with its played commands, independently of later cosmetic changes. */
export const BIRTH_ORIGIN_IDS_V1 = ["O1", "O2", "O3", "O4", "O5", "O6"] as const;
export const BIRTH_COMMANDS_V1 = ["choose-a", "choose-b", "left", "right", "act", "continue", "prepare", "wait"] as const;
export type BirthCommandV1 = typeof BIRTH_COMMANDS_V1[number];
export type BirthPreludeV1 = { version: 1; journal: BirthCommandV1[] } |
  { version: 2; identity: BirthClanIdentityV2; journal: BirthCommandV1[]; chaptersV3?: ChildhoodChaptersV3 };
type Body = "classic" | "elder" | "feral" | "huntress" | "super" | "young";
type BirthApproach = { label: string; stations: readonly [number, number, number]; gestures: readonly [string, string, string]; reply: string };
type OriginBirth = { title: string; birth: string; childhood: string; guide: string; approaches: readonly [BirthApproach, BirthApproach] };

const ORIGINS: Record<OriginIdV151, OriginBirth> = {
  O1: { title: "Le passage à ta hauteur", guide: "Dhera",
    birth: "Tu nais dans la maison de Varek. Les attentes de ton père précèdent tes premières chasses ; Dhera refuse qu’elles décident de ta valeur.",
    childhood: "Des saisons plus tard, Dhera te propose deux passages dans la cour. Tu peux examiner l’appui bas ou demander qu’un relais soit ajusté. Le geste t’appartient.",
    approaches: [
      { label: "Examiner l’appui bas", stations: [1, 4, 7], gestures: ["Éprouver l’appui", "Franchir le seuil choisi", "Rejoindre Dhera"], reply: "Dhera reconnaît ton passage : tu as choisi l’appui qui te convenait." },
      { label: "Demander le relais", stations: [5, 2, 7], gestures: ["Signaler la prise trop haute", "Tester le relais ajusté", "Rejoindre Dhera"], reply: "Dhera ajuste la prise à ton signal. Recevoir cette aide ne retire rien à ton geste." },
    ] },
  O2: { title: "Les marques du foyer", guide: "Sael",
    birth: "Tu nais dans une maison qui conserve le masque d’un ancêtre. Sa chasse a du mérite ; tu apprendras plus tard que sa trace a croisé celles d’autres chasseurs.",
    childhood: "Sael dépose deux marques d’exercice dans la cour. Suis leur succession ou rapproche leurs empreintes, puis rapporte ce que tu as réellement vu.",
    approaches: [
      { label: "Suivre la succession", stations: [2, 5, 7], gestures: ["Lire la première marque", "Comparer la seconde", "Montrer les deux traces à Sael"], reply: "Sael conserve les deux marques. Tu n’as attribué aucun geste à un absent." },
      { label: "Rapprocher les empreintes", stations: [5, 1, 7], gestures: ["Repérer le retour de piste", "Relever la marque oubliée", "Montrer les deux traces à Sael"], reply: "Deux pistes restent visibles côte à côte ; le récit du foyer commence par ces gestes distincts." },
    ] },
  O3: { title: "Un abri pour deux", guide: "Tava",
    birth: "Tu nais au sein d’une communauté qui connaît ses passages et ses haltes. Cette première mémoire précède la catastrophe qui dispersera les tiens.",
    childhood: "Pendant un exercice surveillé, Tava t’apprend à ouvrir un passage pour Orem. Prépare la halte d’abord ou vérifie la corde avant de l’appeler.",
    approaches: [
      { label: "Préparer la halte", stations: [1, 5, 7], gestures: ["Vérifier l’abri", "Appeler Orem au passage", "Compter les deux retours"], reply: "Tava attend que vous soyez deux à la halte. Le retour fait partie de l’exercice." },
      { label: "Vérifier la corde", stations: [4, 2, 7], gestures: ["Éprouver la corde", "Guider Orem vers l’appui", "Compter les deux retours"], reply: "La corde tient et Orem choisit son appui. Tu l’as guidé sans faire le trajet à sa place." },
    ] },
  O4: { title: "Ton premier geste", guide: "Evar",
    birth: "Tu nais avec un nom dont les anciens discutent déjà. Une faute d’ancêtre appartient à celui qui l’a commise ; elle ne fait pas du nouveau-né un Bad Blood.",
    childhood: "Un jour, Evar te confie une marque d’exercice à rapporter intacte. Tu peux annoncer ton nom ou employer un signe personnel. Dans les deux cas, ton propre geste sera observé.",
    approaches: [
      { label: "Annoncer ton nom", stations: [2, 4, 7], gestures: ["Présenter ton nom au repère", "Examiner la marque confiée", "Rendre la marque intacte"], reply: "Evar consigne ce que tu as fait aujourd’hui. Le dossier de l’ancêtre n’est ni effacé ni transféré à l’enfant." },
      { label: "Employer ton signe", stations: [5, 2, 7], gestures: ["Montrer ton signe personnel", "Examiner la marque confiée", "Rendre la marque intacte"], reply: "Ton signe accompagne ton geste. Il ne falsifie pas l’histoire de la maison." },
    ] },
  O5: { title: "Le signal reçu", guide: "Saar",
    birth: "Tu nais dans une communauté de Yautja. La rencontre avec Mara appartient à ta vie de Blooded, après l’acquisition du vaisseau et le voyage ; elle n’est pas présente dans ton enfance.",
    childhood: "Dans la cour, Saar organise un échange de signaux entre jeunes. Essaie un appel bref ou un geste visible ; ne pars qu’après avoir constaté la réponse.",
    approaches: [
      { label: "Essayer l’appel bref", stations: [1, 4, 7], gestures: ["Émettre l’appel d’exercice", "Repérer la réponse", "Rejoindre le partenaire"], reply: "Tu as attendu une réponse reçue, sans supposer que le premier appel était compris." },
      { label: "Montrer le geste", stations: [5, 3, 7], gestures: ["Te placer dans la ligne de vue", "Reproduire le geste répondu", "Rejoindre le partenaire"], reply: "Le partenaire répond à ton geste puis avance de lui-même. Une coopération commence sans dette imposée." },
    ] },
  O6: { title: "La place dans la cohorte", guide: "Saar",
    birth: "Tu nais auprès du clan qui t’accueillera dans la cohorte de Saar. Aucune disgrâce familiale ni catastrophe n’est imposée à cette origine.",
    childhood: "Des saisons plus tard, Yena et Tov attendent ton signal dans la cour. Lis les appuis de tête ou prépare le retour du groupe avant de rejoindre les autres.",
    approaches: [
      { label: "Lire les appuis de tête", stations: [2, 5, 7], gestures: ["Repérer l’appui de Yena", "Transmettre le signal à Tov", "Rassembler la cohorte"], reply: "Saar compte les trois jeunes réunis. Ta manière de guider commence par leur présence." },
      { label: "Préparer le retour", stations: [4, 1, 7], gestures: ["Vérifier le dernier appui", "Ouvrir le passage de retour", "Rassembler la cohorte"], reply: "Le chemin du retour reste ouvert. Yena et Tov rejoignent le point convenu avec toi." },
    ] },
};

const BODIES: Record<Body, { label: string; start: number; offset: number; upbringing: string }> = {
  classic: { label: "Classique", start: 3, offset: 0, upbringing: "Les prises de la cour sont réglées sur ta portée actuelle." },
  elder: { label: "Traits de lignée ancienne", start: 2, offset: 1, upbringing: "Ces traits annoncent ton apparence future ; tu es un enfant, sans âge d’Elder ni rang hérité." },
  feral: { label: "Morphotype Feral", start: 4, offset: -1, upbringing: "L’instructeur te donne un départ latéral et rapproche les premières prises. C’est l’aménagement de cette cour, pas une règle de toute ta lignée." },
  huntress: { label: "Chasseuse", start: 1, offset: 0, upbringing: "Tu apprends avec la même cohorte et gardes le choix de tes gestes. Aucun métier ni alignement ne t’est imposé." },
  super: { label: "Morphotype Super", start: 5, offset: 1, upbringing: "Les prises sont plus espacées sur ton parcours. Ton gabarit ne te confère ni autorité ni condamnation." },
  young: { label: "Gabarit fin", start: 2, offset: -1, upbringing: "Les prises basses sont rapprochées pour l’exercice. Ce gabarit ne fixe ni ton courage ni ta vie future." },
};

export type BirthOriginProfileV1 = OriginBirth & { originId: OriginIdV151; body: Body; bodyLabel: string; start: number; upbringing: string; provenance: "original-game-childhood"; clan?: BirthClanV2; identity?: BirthClanIdentityV2 };
export function birthOriginProfileV1(origin: unknown, trainingKey?: TrainingArchetypeKeyV214): BirthOriginProfileV1 | null {
  if (!(BIRTH_ORIGIN_IDS_V1 as readonly unknown[]).includes(origin)) return null;
  const rawBody = trainingKey?.split("-")[0] ?? "classic";
  const body: Body = Object.hasOwn(BODIES, rawBody) ? rawBody as Body : "classic";
  const form = BODIES[body], source = ORIGINS[origin as OriginIdV151];
  return { ...source, originId: origin as OriginIdV151, body, bodyLabel: form.label, start: form.start,
    upbringing: form.upbringing, provenance: "original-game-childhood",
    approaches: source.approaches.map(approach => ({ ...approach,
      stations: [Math.max(0, Math.min(8, approach.stations[0] + form.offset)),
        Math.max(0, Math.min(8, approach.stations[1] + form.offset)), approach.stations[2]],
    })) as unknown as readonly [BirthApproach, BirthApproach] };
}

export const createBirthPreludeV1 = (): BirthPreludeV1 => ({ version: 1, journal: [] });
/** Only a new loading checkpoint enters this scene. Mid-prologue and legacy
 * adult saves are never rewound to manufacture a childhood. */
export function enableBirthPreludeV1(state: NurseryState, origin: unknown, appearance?: Partial<HunterAppearance>, extendedChildhood: boolean | 'routes-v5' = false): NurseryState {
  if (!birthOriginProfileV1(origin) || !state.opening || state.opening.birthPreludeV1 ||
      state.phase !== "loading" || state.tick !== 0 || state.attempt !== 1) return state;
  return { ...state, opening: { ...state.opening, birthPreludeV1: appearance ? {
    version: 2, identity: birthClanIdentityV2(origin as OriginIdV151, appearance), journal: [],
    ...(extendedChildhood ? { chaptersV3: extendedChildhood === 'routes-v5' ? createChildhoodChaptersV5() : createChildhoodChaptersV3() } : {}),
  } : createBirthPreludeV1() } };
}
export function normalizeBirthPreludeV1(raw: unknown): BirthPreludeV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if ((value.version !== 1 && value.version !== 2) || !Array.isArray(value.journal) || value.journal.length > 256 ||
      !value.journal.every(action => (BIRTH_COMMANDS_V1 as readonly unknown[]).includes(action)) ||
      value.version === 1 && value.journal.some(action => action === 'prepare' || action === 'wait')) return null;
  if (value.version === 1) return value.chaptersV3 === undefined ? { version: 1, journal: [...value.journal] as BirthCommandV1[] } : null;
  const identity = normalizeBirthClanIdentityV2(value.identity);
  const chaptersV3 = value.chaptersV3 === undefined ? undefined : normalizeChildhoodChaptersV3(value.chaptersV3);
  if (!identity || chaptersV3 === null || chaptersV3 && !replayChildhoodChaptersV3(identity, chaptersV3) ||
    chaptersV3?.journal.length && !value.journal.includes('continue')) return null;
  return { version: 2, identity, journal: [...value.journal] as BirthCommandV1[], ...(chaptersV3 ? { chaptersV3 } : {}) };
}

/** V1 replays its historical courtyard. V2 replays the locked birthplace even
 * when the adult's equipment or visual preset changes later in the campaign. */
export function birthProfileForPreludeV1(origin: unknown, trainingKey: TrainingArchetypeKeyV214 | undefined,
  raw: unknown): BirthOriginProfileV1 | null {
  const state = normalizeBirthPreludeV1(raw);
  if (!state || state.version === 1) return birthOriginProfileV1(origin, trainingKey);
  if (state.identity.originId !== origin) return null;
  const source = birthOriginProfileV1(origin, `${state.identity.body}-${state.identity.build}` as TrainingArchetypeKeyV214);
  if (!source) return null;
  const clan = birthClanV2(state.identity.clanId), index = Number(state.identity.originId.slice(1)) - 1;
  return { ...source, identity: state.identity, clan, start: index % 2,
    title: `${source.title} · ${clan.place}`,
    childhood: `${source.childhood.replaceAll('dans la cour', 'sur le parcours du foyer').replaceAll('Dans la cour', 'Au foyer')} ${clan.atmosphere}`,
    upbringing: `${clan.name} — ${clan.lineage}. Les supports d’exercice sont adaptés à ton enfance.${source.body === 'elder' ? ' Les traits de lignée ancienne ne donnent ici ni âge d’Elder ni rang hérité.' : ''}`,
    approaches: source.approaches.map((approach, choice) => ({ ...approach,
      stations: [1 + (index + choice) % 2, 5 + (index + choice) % 2, 7 + (index % 2)] as const,
      gestures: approach.gestures.map((gesture, step) => `${clan.gestures[step]} · ${gesture.toLocaleLowerCase('fr')}`) as unknown as readonly [string, string, string],
      reply: `${approach.reply} Tu quittes ${clan.place.toLocaleLowerCase('fr')} avec ${source.guide}. La cohorte interclans t’accueille ensuite pour la suite de l’apprentissage.`,
    })) as unknown as readonly [BirthApproach, BirthApproach] };
}
export type BirthPreludeViewV1 = { x: number; facing: -1 | 1; choice: 0 | 1 | null; step: number; complete: boolean; continued: boolean; message: string; prepared?: boolean; weatherPhase?: number };
const begin = (profile: BirthOriginProfileV1): BirthPreludeViewV1 => ({ x: profile.start, facing: 1, choice: null, step: 0, complete: false, continued: false, message: profile.childhood,
  ...(profile.clan ? { prepared: false, weatherPhase: (Number(profile.originId.slice(1)) + 1) % 4 } : {}) });
function advance(profile: BirthOriginProfileV1, run: BirthPreludeViewV1, command: BirthCommandV1): BirthPreludeViewV1 | null {
  if (run.continued) return null;
  if (run.complete) return command === "continue" ? { ...run, continued: true } : null;
  if (run.choice === null) return command === "choose-a" || command === "choose-b"
    ? { ...run, choice: command === "choose-a" ? 0 : 1, message: "Rejoins le premier repère, puis accomplis le geste choisi." } : null;
  if (profile.clan && command === 'prepare') {
    if (run.prepared || run.x !== profile.clan.featureX) return null;
    return { ...run, prepared: true, message: profile.clan.prepared };
  }
  if (profile.clan && command === 'wait') {
    return { ...run, weatherPhase: ((run.weatherPhase ?? 0) + 1) % 4,
      message: profile.clan.cycle[((run.weatherPhase ?? 0) + 1) % 4] + '. Le guide reste à portée.' };
  }
  if (command === "left" || command === "right") {
    if (birthMovementBlockV2(profile, run, command)) return null;
    const x = run.x + (command === "left" ? -1 : 1);
    return x < 0 || x > 8 ? null : { ...run, x, facing: command === "left" ? -1 : 1 };
  }
  const approach = profile.approaches[run.choice];
  if (command !== "act" || run.x !== approach.stations[run.step]) return null;
  const step = run.step + 1;
  return { ...run, step, complete: step === 3,
    message: step === 3 ? approach.reply : approach.gestures[run.step] + " : accompli. Rejoins le repère suivant." };
}
/** Scene and controls share the exact same crossing condition. Waiting never
 * injures a child; the supervised route refuses an unsafe step in place. */
export function birthMovementBlockV2(profile: BirthOriginProfileV1, run: BirthPreludeViewV1, direction: 'left' | 'right'): string | null {
  if (!profile.clan) return null;
  const next = run.x + (direction === 'left' ? -1 : 1), clan = profile.clan;
  if (Math.min(run.x, next) !== clan.gateX || Math.max(run.x, next) !== clan.gateX + 1) return null;
  if (!run.prepared) return clan.barrier;
  if (clan.timed && (run.weatherPhase ?? 0) > 1) return `${clan.cycle[run.weatherPhase!]} : attends au dernier appui.`;
  return null;
}
/** A completion is reconstructed from spatial commands, never accepted as a flag. */
export function replayBirthPreludeV1(profile: BirthOriginProfileV1, raw: unknown): BirthPreludeViewV1 | null {
  const state = normalizeBirthPreludeV1(raw);
  if (!state || state.version === 2 && (!profile.identity || !sameBirthClanIdentityV2(state.identity, profile.identity)) ||
    state.version === 1 && profile.identity) return null;
  let run = begin(profile);
  for (const command of state.journal) { const next = advance(profile, run, command); if (!next) return null; run = next; }
  return run;
}
export function actBirthPreludeV1(profile: BirthOriginProfileV1, raw: unknown, command: BirthCommandV1): BirthPreludeV1 | null {
  const state = normalizeBirthPreludeV1(raw), run = replayBirthPreludeV1(profile, raw);
  if (!state || !run || !advance(profile, run, command)) return null;
  if (state.version === 2) {
    const nextRun = advance(profile, run, command)!;
    const journal = [...state.journal, command];
    // Remove only loops since the latest permanent gesture. Position + weather
    // must match: waiting can never change a crossing by deleting its history.
    if (command === 'left' || command === 'right' || command === 'wait') {
      const milestone = Math.max(-1, ...state.journal.map((entry, index) =>
        ['choose-a', 'choose-b', 'act', 'prepare', 'continue'].includes(entry) ? index : -1));
      for (let length = milestone + 1; length <= state.journal.length; length++) {
        const candidate = replayBirthPreludeV1(profile, { ...state, journal: state.journal.slice(0, length) });
        if (candidate && candidate.x === nextRun.x && candidate.weatherPhase === nextRun.weatherPhase &&
          candidate.prepared === nextRun.prepared && candidate.step === nextRun.step) {
          return { ...state, journal: state.journal.slice(0, length) };
        }
      }
    }
    return journal.length <= 256 ? { ...state, journal } : null;
  }
  // Only unfinished movement can cancel out. This keeps exploration unbounded
  // without growing the save or ever erasing a choice or a completed gesture.
  const last = state.journal.at(-1);
  if (command === "left" && last === "right" || command === "right" && last === "left")
    return { version: 1, journal: state.journal.slice(0, -1) };
  if (state.journal.length >= 256) return null;
  return { version: 1, journal: [...state.journal, command] };
}
export function keepsBirthPreludeV1(previous: BirthPreludeV1 | undefined, next: BirthPreludeV1 | undefined): boolean {
  if (!previous) return true;
  if (!next || next.version !== previous.version || previous.version === 2 &&
    (next.version !== 2 || !sameBirthClanIdentityV2(previous.identity, next.identity))) return false;
  if (previous.version === 2 && next.version === 2 && !keepsChildhoodChaptersV3(previous.chaptersV3, next.chaptersV3)) return false;
  // The chosen approach and every completed spatial gesture are immutable.
  // A return step may compact the pending segment before the next gesture.
  const milestone = Math.max(previous.journal.lastIndexOf("act"), previous.journal.lastIndexOf("continue"),
    previous.journal.lastIndexOf("choose-a"), previous.journal.lastIndexOf("choose-b"), previous.journal.lastIndexOf("prepare"));
  return !!next && next.journal.length > milestone && previous.journal.slice(0, milestone + 1)
    .every((command, i) => command === next.journal[i]);
}
