/**
 * Bio-mask layout of The Isles HUD (ISLES-HUD-BIOMASK-V2).
 *
 * The default in-play screen reads like the view through a biomask: a few
 * readouts always on, cards that appear while they serve, and drawers opened
 * on demand. Nothing is removed from the game: every element listed here keeps
 * its place in the DOM and is reachable from a drawer or the "HUD complet"
 * preference. Pure data and rules; the components only apply them.
 */
import {ISLES_HUD_BIOMASK_V2, ISLES_HUD_KEYS_V2} from "./islesHudTokensV1";

/** Presentation chosen by the viewer: the Bio-mask screen or the full detailed HUD. */
export type IslesHudLayoutV2 = "biomask" | "full";
/** How an element reaches the player in the Bio-mask layout. */
export type IslesHudTierV2 = "always" | "contextual" | "demand";
/** Drawers of the Bio-mask layout. */
export type IslesHudDrawerV2 = "etat" | "contrats" | "clan" | "fil" | "aide";
/** Last input family used, which decides whether the ability bar shows. */
export type IslesHudDeviceV2 = "keyboard" | "touch" | "gamepad";

/** One element of the in-play screen, its classification and where it lives. */
export interface IslesHudElementV2 { id: string; label: string; source: string; tier: IslesHudTierV2; drawer: IslesHudDrawerV2 | null; why: string }

/** Inventory of the in-play screen (doc: docs/isles/hud-biomask-v2.md). */
export const ISLES_HUD_ELEMENTS_V2: readonly IslesHudElementV2[] = Object.freeze([
  {id: "vitals", label: "Santé, énergie, endurance, médicomps", source: "IslesBiomaskHudV1 .vitals", tier: "always", drawer: null, why: "Survie : lecture permanente, atténuée au calme."},
  {id: "weapon", label: "Arme active, chargeur, réserve, chaleur", source: "IslesBiomaskHudV1 .weapon", tier: "always", drawer: null, why: "Décision de tir immédiate."},
  {id: "compass", label: "Boussole, cap, repère d’objectif", source: "IslesBiomaskHudV1 .nav", tier: "always", drawer: null, why: "Orientation dans l’île."},
  {id: "situation", label: "Situation (calme, alerte, engagé)", source: "IslesBiomaskHudV1 .situation", tier: "always", drawer: null, why: "Lecture de la menace en un mot."},
  {id: "alert", label: "Niveau d’alerte de l’île", source: "IslesModeV1 header IslesAlertMarks", tier: "always", drawer: null, why: "Pression humaine, toujours utile."},
  {id: "place", label: "Île, biome, zone", source: "IslesModeV1 header [data-isles-place]", tier: "always", drawer: null, why: "Repère court ; les détails vont dans État."},
  {id: "clock", label: "Jour et heure (chasse libre), chrono (chasse inversée)", source: "IslesModeV1 header [data-isles-clock] [data-isles-timer]", tier: "always", drawer: null, why: "Contrainte de temps de la partie."},
  {id: "menu", label: "Pause, Quitter, mode photo", source: "IslesModeV1 header", tier: "always", drawer: null, why: "Contrôles tactiles indispensables."},
  {id: "prompt", label: "Invites d’interaction (G, T, monter, entrer, fragment, lire les contrats)", source: "IslesModeV1 contexte [data-isles-riding|doorway|boardable|altar-pickup|hunt-read], footer .prompts", tier: "contextual", drawer: null, why: "N’existe que quand l’action est possible."},
  {id: "target", label: "Cible : acquisition plasma, bond, garde, visée stabilisée", source: "[data-isles-plasma-lock|leap|shield|stabilizer]", tier: "contextual", drawer: null, why: "Pendant le geste seulement."},
  {id: "threat", label: "Menace : boss, sabotage, Cordon fermé, chaleur de traque", source: "[data-isles-boss|sabotage], cartes cordon et chaleur", tier: "contextual", drawer: null, why: "Quand le danger est présent."},
  {id: "mission", label: "Mission en cours, événements de l’archipel", source: "[data-isles-mission] [data-isles-events]", tier: "contextual", drawer: null, why: "Tant qu’ils sont actifs."},
  {id: "stop", label: "Arrêt de transport proche", source: "carte d’après [data-isles-stop]", tier: "contextual", drawer: "etat", why: "Sous la distance réglée ; détail permanent dans État."},
  {id: "bounty", label: "Prime à portée", source: "carte d’après [data-isles-bounty]", tier: "contextual", drawer: "contrats", why: "Sous la distance réglée ; détail dans Contrats."},
  {id: "dive", label: "Plongée (profondeur, lumière, fond)", source: "[data-isles-dive]", tier: "contextual", drawer: null, why: "Sous l’eau seulement."},
  {id: "notice", label: "Notifications (journal, avis du masque)", source: "fil du HUD (islesHudFeedV1 + islesHudStateV1), fondu", tier: "contextual", drawer: null, why: "Fondent après quelques secondes."},
  {id: "caption", label: "Sous-titres, bannières, arcs de dégâts, marqueur d’impact", source: "IslesBiomaskHudV1", tier: "contextual", drawer: null, why: "Événements de combat et de dialogue."},
  {id: "scene", label: "Scènes, choix de Grayhaven, bandeau de la suite (radio, objectif, chrono)", source: "IslesBiblePanel .caption/.grayChoice, IslesBibleSuiteStrip", tier: "contextual", drawer: null, why: "Récit en cours ; déjà affichés à la demande du récit."},
  {id: "abilities", label: "Aptitudes (Saut … Escouade, équipements, voix et optiques)", source: "IslesModeV1 .fieldControls [data-isles-action]", tier: "contextual", drawer: null, why: "Tactile et manette : visibles ; clavier : maintenir ²."},
  {id: "status", label: "État détaillé : minicarte, jauges, déplacement, hauteur, heure et météo, Cordon d’ARGOS, chaleur, vie/honneur/réputation, citation de l’île, arrêt, trophées, salle, zones en mémoire", source: "IslesModeV1 aside.status", tier: "demand", drawer: "etat", why: "Lecture longue, sur demande (F2)."},
  {id: "biomask", label: "Panneau du biomask (porter, ranger, déposer)", source: "[data-isles-biomask-panel]", tier: "demand", drawer: "etat", why: "Action rare, dans État."},
  {id: "coords", label: "Coordonnées, vue et vision, réputation (chasse libre)", source: "header [data-isles-position] [data-isles-camera]", tier: "demand", drawer: "etat", why: "Télémétrie de détail."},
  {id: "contracts", label: "Contrats du jour, prime, épreuves, équipe et sortie (chasse inversée)", source: "IslesModeV1 aside.team", tier: "demand", drawer: "contrats", why: "Consultés entre deux actions (F3)."},
  {id: "clan", label: "Saison, clan, missions annexes, vaisseau", source: "IslesBiblePanel aside[data-isles-bible]", tier: "demand", drawer: "clan", why: "Méta-progression (F4)."},
  {id: "fil", label: "Fil de chasse : boucle active, chapitre de la campagne, arcs ouverts, durée de la chasse", source: "IslesFilDeChassePanelV1 [data-isles-fil]", tier: "demand", drawer: "fil", why: "Récit et rythme, consultés entre deux chasses (F5)."},
  {id: "help", label: "Aide des touches", source: "IslesModeV1 footer .keys", tier: "demand", drawer: "aide", why: "Apprentissage, sur demande (F1)."},
  {id: "log", label: "Journal complet de la chasse", source: "footer .log", tier: "demand", drawer: "etat", why: "Remplacé à l’écran par les notifications ; le HUD complet le montre."},
]);

/** The classification of an element id, or null when unknown. */
export const islesHudTierV2 = (id: string): IslesHudTierV2 | null => ISLES_HUD_ELEMENTS_V2.find(item => item.id === id)?.tier ?? null;

/** Drawers in rail order, with their French label and key. */
export const ISLES_HUD_DRAWERS_V2: readonly {id: IslesHudDrawerV2; label: string; short: string; code: string}[] = Object.freeze([
  {id: "etat", label: "État", short: "État", code: ISLES_HUD_KEYS_V2.etat},
  {id: "contrats", label: "Contrats", short: "Contrats", code: ISLES_HUD_KEYS_V2.contrats},
  {id: "clan", label: "Saison et clan", short: "Clan", code: ISLES_HUD_KEYS_V2.clan},
  {id: "fil", label: "Fil de chasse", short: "Fil", code: ISLES_HUD_KEYS_V2.fil},
  {id: "aide", label: "Aide", short: "Aide", code: ISLES_HUD_KEYS_V2.help},
]);

/** The drawer a key opens, or null. */
export const islesHudDrawerForCodeV2 = (code: string): IslesHudDrawerV2 | null => ISLES_HUD_DRAWERS_V2.find(item => item.code === code)?.id ?? null;

/** One drawer at a time: opening another replaces it, opening the same closes it. */
export const toggleIslesHudDrawerV2 = (current: IslesHudDrawerV2 | null, next: IslesHudDrawerV2 | null): IslesHudDrawerV2 | null =>
  next === null || current === next ? null : next;

/** Whether an on-demand element is shown: always in the full HUD, else only with its drawer open. */
export function islesHudDemandShownV2(drawer: IslesHudDrawerV2, state: {layout: IslesHudLayoutV2; open: IslesHudDrawerV2 | null}): boolean {
  return state.layout === "full" || state.open === drawer;
}

/** Whether the ability bar shows: full HUD, touch or gamepad, or the hold key on keyboard. Never during pause. */
export function islesHudAbilitiesShownV2(state: {layout: IslesHudLayoutV2; device: IslesHudDeviceV2; held: boolean; paused: boolean}): boolean {
  if (state.paused) return false;
  return state.layout === "full" || state.device !== "keyboard" || state.held;
}

/** Facts a contextual card reads. Distances in metres, null when the thing does not exist. */
export interface IslesHudContextFactsV2 {
  prompt: boolean; target: boolean; boss: boolean; sabotage: boolean; cordonClosed: boolean;
  heat: number | null; mission: boolean; events: boolean; stopMeters: number | null; bountyMeters: number | null; dive: boolean;
}

/** Contextual cards in priority order. */
export type IslesHudCardV2 = "prompt" | "target" | "boss" | "sabotage" | "cordon" | "heat" | "dive" | "mission" | "events" | "bounty" | "stop";

/** Cards to show, most pressing first; interaction prompts are always kept, the rest is capped. */
export function islesHudContextCardsV2(facts: IslesHudContextFactsV2, tuning: {stopMeters: number; bountyMeters: number; heatRatio: number; maxCards: number} = ISLES_HUD_BIOMASK_V2): IslesHudCardV2[] {
  const near = (value: number | null, limit: number) => value !== null && Number.isFinite(value) && value >= 0 && value <= limit;
  const wanted: [IslesHudCardV2, boolean][] = [
    ["prompt", facts.prompt], ["target", facts.target], ["boss", facts.boss], ["sabotage", facts.sabotage], ["cordon", facts.cordonClosed],
    ["heat", facts.heat !== null && Number.isFinite(facts.heat) && facts.heat >= tuning.heatRatio], ["dive", facts.dive],
    ["mission", facts.mission], ["events", facts.events], ["bounty", near(facts.bountyMeters, tuning.bountyMeters)], ["stop", near(facts.stopMeters, tuning.stopMeters)],
  ];
  const on = wanted.filter(([, shown]) => shown).map(([id]) => id);
  const kept = on.filter(id => id === "prompt"), rest = on.filter(id => id !== "prompt");
  return [...kept, ...rest.slice(0, Math.max(0, tuning.maxCards - kept.length))];
}

/** Share of the viewport left clear by the HUD: 1 − Σ(visible rectangles ∩ viewport) / viewport. Clamped to 0..1. */
export function islesHudClearRatioV2(rects: readonly {left: number; top: number; width: number; height: number}[], viewport: {width: number; height: number}): number {
  const area = viewport.width * viewport.height;
  if (!(area > 0)) return 0;
  let used = 0;
  for (const r of rects) {
    const w = Math.min(r.left + r.width, viewport.width) - Math.max(r.left, 0), h = Math.min(r.top + r.height, viewport.height) - Math.max(r.top, 0);
    if (w > 0 && h > 0) used += w * h;
  }
  return Math.max(0, Math.min(1, 1 - used / area));
}

/** Pairs of rectangles that overlap by more than `tolerance` pixels on both axes. */
export function islesHudOverlapsV2<T extends {left: number; top: number; width: number; height: number}>(rects: readonly T[], tolerance = 1): [T, T][] {
  const out: [T, T][] = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (a.left < b.left + b.width - tolerance && b.left < a.left + a.width - tolerance && a.top < b.top + b.height - tolerance && b.top < a.top + a.height - tolerance) out.push([a, b]);
  }
  return out;
}

const VISION_TINT_V2: Readonly<Record<string, string>> = Object.freeze({thermal: "thermal", infrared: "thermal", heat: "thermal", em: "em", electromagnetic: "em", tech: "em", ultraviolet: "uv", prey: "uv", neuro: "uv"});

/** Tint of the HUD for the active vision mode: "thermal", "em", "uv" or "normal". */
export const islesHudTintV2 = (vision: string | undefined, thermal: boolean | undefined): string => thermal ? "thermal" : VISION_TINT_V2[vision ?? ""] ?? "normal";

/** The radio toast on screen (ISLES-FINITIONS-IA-HUD): its line, and whether it is fading out because the line is over. */
export interface IslesHudRadioToastV2 { text: string; leaving: boolean }

/** The toast for the radio line of this frame: a new line shows at once; a line that ended stays, `leaving`, until the HUD drops
 * it after `radioFadeSeconds`; nothing stays nothing. Returns `shown` itself when nothing changes. Pure. */
export function stepIslesHudRadioToastV2(shown: IslesHudRadioToastV2 | null, text: string | null | undefined): IslesHudRadioToastV2 | null {
  if (text) return shown && !shown.leaving && shown.text === text ? shown : {text, leaving: false};
  return shown && !shown.leaving ? {text: shown.text, leaving: true} : shown;
}
