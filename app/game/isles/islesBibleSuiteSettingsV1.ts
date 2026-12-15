/**
 * The Isles V1 · Bible suite, section F — difficulty, accessibility and rebindable controls.
 *
 * Pure data and pure functions; nothing here touches the DOM, the save or the game loop. Phase 2 stores the
 * result of {@link serializeIslesSuiteSettingsV1} and reads it back through {@link normalizeIslesSuiteSettingsV1}.
 *
 * Sources: docs/campagne/ISLES_ACCUEIL_ECONOMIE_SUCCES_20261122.md §5 (difficulty table) and §6 (accessibility);
 * default keys mirror app/game/isles/islesInputV268.ts and the key reads of app/game/IslesModeV1.tsx (read only).
 * Design numbers chosen here are recorded in docs/campagne/ISLES_SUITE_ONBOARDING_20261213.md.
 */

import {defaultIslesAiDifficultyV1, normalizeIslesAiDifficultyV1, type IslesAiDifficultyV1} from "./islesAiDifficultyV1";

// ---------------------------------------------------------------------------------------------------------------
// Difficulty
// ---------------------------------------------------------------------------------------------------------------

/** The three difficulty settings of the Bible table. */
export type IslesDifficultyIdV1 = "normal" | "realisme" | "hardcore";

/** One column of the Bible difficulty table, as numbers the game loop can apply. */
export interface IslesDifficultyV1 {
  readonly id: IslesDifficultyIdV1;
  readonly label: string;
  /** Multiplier on the sight distance of humans (Bible: standard / + 25 % / + 25 %). */
  readonly humanSightMultiplier: number;
  /** Multiplier on how fast the alert rises (Bible: × 1 / × 1,25 / × 1,5). */
  readonly alertRiseMultiplier: number;
  /** Seconds out of the search zone before the alert is lost (Bible: 30 / 60 / 90). */
  readonly alertLoseSeconds: number;
  /** What a death costs. Respawn is always at the lair. */
  readonly death: {
    readonly carriedTrophiesLost: boolean;
    /** Hardcore only: every trophy not displayed at a lair is lost. */
    readonly unexposedTrophiesLost: boolean;
    /** Reputation levels lost (Hardcore: 1). Never below level 1. */
    readonly reputationLevelsLost: number;
  };
  /** Grayhaven contamination speed (Bible: lente / moyenne / rapide) and the multiplier chosen for it. */
  readonly contamination: {readonly label: "lente" | "moyenne" | "rapide"; readonly rateMultiplier: number};
  /** Marks (Bible: automatiques / scan plus long / sans « incertain »). */
  readonly marks: {
    /** Normal: a seen target is marked without a scan. */
    readonly automatic: boolean;
    /** Multiplier on the scan time needed to mark. */
    readonly scanSecondsMultiplier: number;
    /** When false, a target that is not yet confirmed shows nothing instead of an « incertain » mark. */
    readonly showUncertain: boolean;
  };
  /** Honour of an altar contract (Bible: 50 to 200 depending on difficulty); [min, max]. */
  readonly altarContractHonour: readonly [number, number];
  /** Normal and Réalisme can be changed at any time; Hardcore is fixed at creation. */
  readonly changeableAnytime: boolean;
}

/** The Bible difficulty table (§5) as data. */
export const ISLES_DIFFICULTIES_V1: Readonly<Record<IslesDifficultyIdV1, IslesDifficultyV1>> = Object.freeze({
  normal: {
    id: "normal", label: "Normal", humanSightMultiplier: 1, alertRiseMultiplier: 1, alertLoseSeconds: 30,
    death: {carriedTrophiesLost: true, unexposedTrophiesLost: false, reputationLevelsLost: 0},
    contamination: {label: "lente", rateMultiplier: 0.75},
    marks: {automatic: true, scanSecondsMultiplier: 1, showUncertain: true},
    altarContractHonour: [50, 120], changeableAnytime: true,
  },
  realisme: {
    id: "realisme", label: "Réalisme", humanSightMultiplier: 1.25, alertRiseMultiplier: 1.25, alertLoseSeconds: 60,
    death: {carriedTrophiesLost: true, unexposedTrophiesLost: false, reputationLevelsLost: 0},
    contamination: {label: "moyenne", rateMultiplier: 1},
    marks: {automatic: false, scanSecondsMultiplier: 1.5, showUncertain: true},
    altarContractHonour: [80, 160], changeableAnytime: true,
  },
  hardcore: {
    id: "hardcore", label: "Hardcore", humanSightMultiplier: 1.25, alertRiseMultiplier: 1.5, alertLoseSeconds: 90,
    death: {carriedTrophiesLost: true, unexposedTrophiesLost: true, reputationLevelsLost: 1},
    contamination: {label: "rapide", rateMultiplier: 1.5},
    marks: {automatic: false, scanSecondsMultiplier: 1.5, showUncertain: false},
    altarContractHonour: [120, 200], changeableAnytime: false,
  },
});

/** Difficulty used online by competitive modes and Chasse inversée (Bible: « fixe »). A tuning knob. */
export const ISLES_FIXED_ONLINE_DIFFICULTY_V1: IslesDifficultyIdV1 = "normal";

/** The difficulty stored with one hunter's Isles save. */
export interface IslesDifficultyChoiceV1 {
  readonly id: IslesDifficultyIdV1;
  /** True when Hardcore was picked at creation; such a save can never change difficulty. */
  readonly lockedAtCreation: boolean;
}

/** Whether `raw` names one of the three difficulties. */
export function isIslesDifficultyIdV1(raw: unknown): raw is IslesDifficultyIdV1 {
  return raw === "normal" || raw === "realisme" || raw === "hardcore";
}

/** The choice made on the creation screen. Hardcore locks itself; the other two stay changeable. */
export function createIslesDifficultyChoiceV1(id: IslesDifficultyIdV1 = "normal"): IslesDifficultyChoiceV1 {
  return {id, lockedAtCreation: id === "hardcore"};
}

/** Result of a change request from the settings screen. */
export interface IslesDifficultyChangeV1 {
  readonly ok: boolean;
  readonly choice: IslesDifficultyChoiceV1;
  /** French reason to show when refused. */
  readonly reason?: string;
}

/**
 * Applies the Bible rule: Normal ↔ Réalisme at any time; Hardcore cannot be left, and cannot be entered after
 * creation (it is only offered by {@link createIslesDifficultyChoiceV1}).
 */
export function changeIslesDifficultyV1(current: IslesDifficultyChoiceV1, next: IslesDifficultyIdV1): IslesDifficultyChangeV1 {
  if (current.lockedAtCreation || current.id === "hardcore")
    return {ok: false, choice: current, reason: "La difficulté Hardcore est fixée à la création de la partie."};
  if (next === "hardcore")
    return {ok: false, choice: current, reason: "Hardcore se choisit seulement en créant une nouvelle partie."};
  return {ok: true, choice: {id: next, lockedAtCreation: false}};
}

/** How the current session is played. */
export interface IslesSessionV1 {
  readonly online: boolean;
  /** "free" = chasse libre; "competitive" and "reverse" (Chasse inversée) use a fixed difficulty. */
  readonly mode: "free" | "competitive" | "reverse";
  readonly isHost: boolean;
  /** Difficulty announced by the host (online free hunt only). */
  readonly hostDifficulty?: IslesDifficultyIdV1;
}

/**
 * The difficulty whose numbers apply right now. Solo: the hunter's own. Online free hunt: the host's (a guest
 * whose host is unknown yet falls back to Normal). Competitive and Chasse inversée: {@link ISLES_FIXED_ONLINE_DIFFICULTY_V1}.
 */
export function islesEffectiveDifficultyV1(own: IslesDifficultyChoiceV1, session: IslesSessionV1): IslesDifficultyV1 {
  if (!session.online) return ISLES_DIFFICULTIES_V1[own.id];
  if (session.mode !== "free") return ISLES_DIFFICULTIES_V1[ISLES_FIXED_ONLINE_DIFFICULTY_V1];
  if (session.isHost) return ISLES_DIFFICULTIES_V1[own.id];
  return ISLES_DIFFICULTIES_V1[isIslesDifficultyIdV1(session.hostDifficulty) ? session.hostDifficulty : "normal"];
}

/**
 * Whether the hunter's own Hardcore save is at stake in this session (decision of 13 December 2026, 2nd series).
 * A Hardcore player who joins a non-Hardcore host plays under the host's rules, death included (the host's death
 * penalty applies inside the session); their own Hardcore world is not touched by anything that happens there.
 * True only when the hunter's own difficulty is Hardcore and it is the one that applies (solo, or hosting).
 */
export function islesHardcoreSaveAtStakeV1(own: IslesDifficultyChoiceV1, session: IslesSessionV1): boolean {
  if (own.id !== "hardcore") return false;
  if (!session.online) return true;
  return session.mode === "free" && session.isHost;
}

/** Picks the altar contract honour inside the difficulty range; `tier` in [0, 1] (contract weight), clamped. */
export function islesAltarContractHonourV1(difficulty: IslesDifficultyV1, tier: number): number {
  const t = Number.isFinite(tier) ? Math.min(1, Math.max(0, tier)) : 0;
  const [min, max] = difficulty.altarContractHonour;
  return Math.round((min + (max - min) * t) / 5) * 5;
}

// ---------------------------------------------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------------------------------------------

/** Text sizes offered; the scale multiplies every HUD, subtitle and glyph font size. */
export const ISLES_TEXT_SIZES_V1 = Object.freeze({petit: 0.85, normal: 1, grand: 1.25, "tres-grand": 1.5});
/** One of the keys of {@link ISLES_TEXT_SIZES_V1}. */
export type IslesTextSizeV1 = keyof typeof ISLES_TEXT_SIZES_V1;

/** Colour-vision modes. `monochrome` also helps achromatopsia and very low contrast screens. */
export type IslesColorModeV1 = "standard" | "protanopie" | "deuteranopie" | "tritanopie" | "monochrome";
const COLOR_MODES: readonly IslesColorModeV1[] = ["standard", "protanopie", "deuteranopie", "tritanopie", "monochrome"];

/** Thermal-vision ramp, cold to hot, 5 stops. Every ramp rises monotonically in lightness so heat reads without hue. */
export const ISLES_THERMAL_PALETTES_V1: Readonly<Record<IslesColorModeV1, readonly string[]>> = Object.freeze({
  standard: ["#0b0b3b", "#5a189a", "#d62828", "#f77f00", "#fff3b0"],
  // Cividis-like: blue to yellow, no red/green opposition.
  protanopie: ["#00204c", "#414d6b", "#7c7b78", "#bcaf6f", "#ffe945"],
  deuteranopie: ["#00204c", "#414d6b", "#7c7b78", "#bcaf6f", "#ffe945"],
  // Magma-like: black, violet, rose, peach, cream — avoids the blue/yellow axis tritanopes confuse.
  tritanopie: ["#000004", "#51127c", "#b73779", "#fc8961", "#fcfdbf"],
  monochrome: ["#000000", "#404040", "#808080", "#c0c0c0", "#ffffff"],
});

/** Kinds of world marker the HUD draws. `non-combattant` covers everyone who is never a target, children included. */
export type IslesMarkerKindV1 = "proie" | "arme" | "non-combattant" | "alerte" | "allie" | "objectif" | "incertain";
/** Shape drawn with every marker so that no marker relies on colour alone (Bible §6, « formes en plus des couleurs »). */
export type IslesMarkerShapeV1 = "losange" | "triangle" | "cercle-barre" | "eclair" | "chevron" | "etoile" | "anneau-pointille";

/** One marker style: fill colour, outline colour (contrast against any ground) and shape. */
export interface IslesMarkerStyleV1 {readonly color: string; readonly outline: string; readonly shape: IslesMarkerShapeV1; readonly label: string}

const MARKER_SHAPES: Readonly<Record<IslesMarkerKindV1, readonly [IslesMarkerShapeV1, string]>> = {
  proie: ["losange", "Proie"], arme: ["triangle", "Armé"], "non-combattant": ["cercle-barre", "Jamais une proie"],
  alerte: ["eclair", "Alerte"], allie: ["chevron", "Chasseur allié"], objectif: ["etoile", "Objectif"],
  incertain: ["anneau-pointille", "Incertain"],
};
// Colour per mode, in the order proie, arme, non-combattant, alerte, allie, objectif, incertain.
// Protanopie/deutéranopie use the Okabe-Ito set; tritanopie keeps red/cyan/magenta contrasts.
const MARKER_COLORS: Readonly<Record<IslesColorModeV1, readonly string[]>> = {
  standard: ["#e53935", "#fb8c00", "#4fc3f7", "#fdd835", "#43a047", "#ab47bc", "#9e9e9e"],
  protanopie: ["#d55e00", "#e69f00", "#56b4e9", "#f0e442", "#009e73", "#cc79a7", "#999999"],
  deuteranopie: ["#d55e00", "#e69f00", "#56b4e9", "#f0e442", "#009e73", "#cc79a7", "#999999"],
  tritanopie: ["#e8000b", "#ff7f7f", "#00c2c2", "#ffffff", "#2e8b57", "#d4005e", "#8c8c8c"],
  monochrome: ["#ffffff", "#d0d0d0", "#a0a0a0", "#ffffff", "#c0c0c0", "#ffffff", "#808080"],
};
const MARKER_ORDER: readonly IslesMarkerKindV1[] = ["proie", "arme", "non-combattant", "alerte", "allie", "objectif", "incertain"];

/** Marker style for a kind in a colour mode. The shape never changes between modes. */
export function islesMarkerStyleV1(kind: IslesMarkerKindV1, mode: IslesColorModeV1): IslesMarkerStyleV1 {
  const index = MARKER_ORDER.indexOf(kind);
  const [shape, label] = MARKER_SHAPES[kind];
  const color = MARKER_COLORS[mode][index];
  return {color, outline: islesRelativeLuminanceV1(color) > 0.35 ? "#000000" : "#ffffff", shape, label};
}

/** WCAG relative luminance of a `#rrggbb` colour (0 black … 1 white). */
export function islesRelativeLuminanceV1(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

/** Every marker style of a mode, for a legend screen. */
export function islesMarkerPaletteV1(mode: IslesColorModeV1): Readonly<Record<IslesMarkerKindV1, IslesMarkerStyleV1>> {
  return Object.fromEntries(MARKER_ORDER.map(kind => [kind, islesMarkerStyleV1(kind, mode)])) as Record<IslesMarkerKindV1, IslesMarkerStyleV1>;
}

/** Multipliers in [0, 1] on screen effects; 0 removes the effect entirely. */
export interface IslesEffectScalesV1 {readonly shake: number; readonly flashes: number; readonly blur: number}

/** Accessibility and comfort settings (global to the hunter, not to one world). */
export interface IslesAccessibilityV1 {
  readonly subtitles: boolean;
  readonly textSize: IslesTextSizeV1;
  readonly colorMode: IslesColorModeV1;
  readonly effects: IslesEffectScalesV1;
  /** Bible §6: reinforced outline of the player, armed humans and non-combatants. */
  readonly strongOutlines: boolean;
  /** Bible §6: optional automatic camera rotation. */
  readonly autoRotateCamera: boolean;
  /** Bible §6: longer timing windows in solo. */
  readonly longWindowsSolo: boolean;
}

/** Defaults: subtitles on, normal text, standard colours, full effects (the player lowers them). */
export const DEFAULT_ISLES_ACCESSIBILITY_V1: IslesAccessibilityV1 = Object.freeze({
  subtitles: true, textSize: "normal", colorMode: "standard", effects: Object.freeze({shake: 1, flashes: 1, blur: 1}),
  strongOutlines: false, autoRotateCamera: false, longWindowsSolo: false,
});

/** The « moins d'effets » preset: no shake, flashes at a quarter, no blur. */
export const ISLES_REDUCED_EFFECTS_V1: IslesEffectScalesV1 = Object.freeze({shake: 0, flashes: 0.25, blur: 0});

/** Multiplier on timing windows (parry, rites, QTE-like holds) when long windows apply. Solo only. */
export const ISLES_LONG_WINDOW_MULTIPLIER_V1 = 1.5;

/** Font scale for the current text size. */
export function islesTextScaleV1(settings: Pick<IslesAccessibilityV1, "textSize">): number {
  return ISLES_TEXT_SIZES_V1[settings.textSize] ?? 1;
}

/** Scales one effect amplitude (shake offset, flash alpha, blur radius) by the player's setting. */
export function islesEffectAmountV1(settings: Pick<IslesAccessibilityV1, "effects">, effect: keyof IslesEffectScalesV1, amount: number): number {
  return amount * settings.effects[effect];
}

/** Multiplier on timing windows for this session (1 online: other players must not wait). */
export function islesTimingWindowMultiplierV1(settings: Pick<IslesAccessibilityV1, "longWindowsSolo">, online: boolean): number {
  return settings.longWindowsSolo && !online ? ISLES_LONG_WINDOW_MULTIPLIER_V1 : 1;
}

/** Seconds a subtitle or glyph line stays on screen: 3 s minimum, 15 characters per second. */
export function islesLineSecondsV1(text: string): number {
  return Math.max(3, Math.round(text.length / 15 * 10) / 10);
}

// ---------------------------------------------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------------------------------------------

/** Where an action is read. Actions of `libre` and `inversee` never run at the same time and may share a key. */
export type IslesActionContextV1 = "commun" | "libre" | "inversee";

/** One rebindable action. `logical` is the code IslesModeV1.tsx reads today (`held("KeyF")`). */
export interface IslesActionDefV1 {
  readonly id: string;
  readonly label: string;
  readonly context: IslesActionContextV1;
  readonly logical: string;
  /** Default keyboard codes (KeyboardEvent.code); up to two. */
  readonly keys: readonly string[];
  /** Default standard-gamepad button (0–15) or null when the pad has no default for it. */
  readonly pad: number | null;
  /** Default chord (modifier held + button) when `pad` is null: the combat layer of the pad. */
  readonly padChord?: IslesPadChordV1;
  /** True when the action is reached through the pad's radial menu (menu actions). */
  readonly radial?: boolean;
}

/** A modifier chord on the gamepad: hold `modifier`, then press `button` (two different standard buttons, 0–15). */
export interface IslesPadChordV1 {readonly modifier: number; readonly button: number}

/** One entry of the radial menu: the action it fires when chosen. Entries are laid clockwise from the top. */
export interface IslesPadRadialEntryV1 {readonly action: IslesActionIdV1}

/**
 * The gamepad radial menu, as data: hold `open` (a chord or a single button), point the right stick (axes 2/3) at an
 * entry, release `open` to fire it. Entries whose action does not belong to the current context are hidden.
 */
export interface IslesPadRadialV1 {readonly open: IslesPadChordV1 | number; readonly entries: readonly IslesPadRadialEntryV1[]}

/**
 * The held modifier of the combat layer: LB. A short tap of LB (released within {@link ISLES_PAD_TAP_SECONDS_V1},
 * no chord used) still fires LB's own action (Scan) through {@link stepIslesGamepadV1}.
 */
export const ISLES_PAD_MODIFIER_V1 = 4;
/** Longest press of the modifier that still counts as a tap of its own action. */
export const ISLES_PAD_TAP_SECONDS_V1 = 0.25;

/**
 * Every Isles action with its defaults, taken from islesInputV268.ts and IslesModeV1.tsx.
 * Movement on the gamepad stays on the left stick (axes 0/1) and is not a button. The 16 buttons are all taken by
 * one action each; the other actions get a default too (decision of 13 December 2026, 2nd series): the combat ones
 * on the LB layer (`padChord`, LB held + a button) and the menu ones on the radial menu (`radial`, LB + Select).
 */
export const ISLES_ACTIONS_V1: readonly IslesActionDefV1[] = Object.freeze([
  {id: "moveUp", label: "Avancer", context: "commun", logical: "KeyW", keys: ["KeyW"], pad: null},
  {id: "moveDown", label: "Reculer", context: "commun", logical: "KeyS", keys: ["KeyS"], pad: null},
  {id: "moveLeft", label: "Gauche", context: "commun", logical: "KeyA", keys: ["KeyA"], pad: null},
  {id: "moveRight", label: "Droite", context: "commun", logical: "KeyD", keys: ["KeyD"], pad: null},
  {id: "run", label: "Courir", context: "commun", logical: "ShiftLeft", keys: ["ShiftLeft", "ShiftRight"], pad: null, padChord: {modifier: 4, button: 0}},
  {id: "jump", label: "Saut", context: "commun", logical: "Space", keys: ["Space"], pad: 0},
  {id: "leap", label: "Bond", context: "commun", logical: "KeyB", keys: ["KeyB"], pad: 12},
  {id: "melee", label: "Frappe", context: "commun", logical: "KeyE", keys: ["KeyE", "KeyJ"], pad: 2},
  {id: "weapon", label: "Arme", context: "commun", logical: "KeyF", keys: ["KeyF"], pad: 7},
  {id: "aim", label: "Viser", context: "commun", logical: "KeyK", keys: ["KeyK"], pad: 6},
  {id: "nextWeapon", label: "Changer d’arme", context: "commun", logical: "KeyU", keys: ["KeyU"], pad: 8},
  {id: "cloak", label: "Camouflage", context: "commun", logical: "KeyC", keys: ["KeyC"], pad: 3},
  {id: "vision", label: "Vision", context: "commun", logical: "KeyX", keys: ["KeyX"], pad: 13},
  {id: "mask", label: "Masque", context: "commun", logical: "KeyO", keys: ["KeyO"], pad: 14},
  {id: "lens", label: "Éclair des lentilles", context: "commun", logical: "KeyL", keys: ["KeyL"], pad: 15},
  {id: "scan", label: "Scan", context: "commun", logical: "KeyN", keys: ["KeyN"], pad: 4},
  {id: "heal", label: "Soin", context: "commun", logical: "KeyH", keys: ["KeyH"], pad: 5},
  {id: "parry", label: "Parade", context: "commun", logical: "KeyP", keys: ["KeyP"], pad: null, padChord: {modifier: 4, button: 2}},
  {id: "dodge", label: "Esquive", context: "commun", logical: "AltLeft", keys: ["AltLeft"], pad: null, padChord: {modifier: 4, button: 1}},
  {id: "interact", label: "Interagir", context: "commun", logical: "KeyG", keys: ["KeyG"], pad: 1},
  {id: "trophy", label: "Trophée", context: "commun", logical: "KeyT", keys: ["KeyT"], pad: null, padChord: {modifier: 4, button: 5}},
  {id: "gearOne", label: "Équipement 1", context: "commun", logical: "Digit9", keys: ["Digit9"], pad: 10},
  {id: "gearTwo", label: "Équipement 2", context: "commun", logical: "Digit0", keys: ["Digit0"], pad: 11},
  {id: "technique", label: "Technique lourde", context: "commun", logical: "KeyZ", keys: ["KeyZ"], pad: null, padChord: {modifier: 4, button: 3}},
  {id: "rotateCamera", label: "Tourner la vue", context: "commun", logical: "KeyR", keys: ["KeyR"], pad: null, padChord: {modifier: 4, button: 15}},
  {id: "zoom", label: "Zoom", context: "commun", logical: "KeyV", keys: ["KeyV"], pad: null, padChord: {modifier: 4, button: 12}},
  {id: "map", label: "Carte", context: "commun", logical: "KeyM", keys: ["KeyM"], pad: null, radial: true},
  {id: "field", label: "Terrain", context: "commun", logical: "KeyI", keys: ["KeyI"], pad: null, radial: true},
  {id: "squad", label: "Escouade", context: "commun", logical: "KeyQ", keys: ["KeyQ"], pad: null, radial: true},
  {id: "callShip", label: "Appeler le vaisseau", context: "libre", logical: "KeyY", keys: ["KeyY"], pad: null, radial: true},
  {id: "acceptDuel", label: "Accepter le duel", context: "inversee", logical: "KeyY", keys: ["KeyY"], pad: null, radial: true},
  {id: "selfDestruct", label: "Autodestruction", context: "inversee", logical: "Enter", keys: ["Enter"], pad: null, radial: true},
  {id: "pause", label: "Pause", context: "commun", logical: "Escape", keys: ["Escape"], pad: 9},
]);

/** Identifier of a rebindable action. */
export type IslesActionIdV1 = string;
const ACTION_BY_ID: ReadonlyMap<string, IslesActionDefV1> = new Map(ISLES_ACTIONS_V1.map(action => [action.id, action]));

/** Keys that cannot be assigned: Escape always pauses, arrows look/move natively, Tab moves focus, OS keys. */
export const ISLES_RESERVED_KEYS_V1: readonly string[] = Object.freeze(["Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "MetaLeft", "MetaRight", "ContextMenu"]);
/** Actions that must keep at least one keyboard key. */
const REQUIRED_KEYBOARD: readonly string[] = ["moveUp", "moveDown", "moveLeft", "moveRight", "pause", "interact"];
/** Highest assignable standard-gamepad button (16 = Home is left to the system). */
export const ISLES_MAX_PAD_BUTTON_V1 = 15;

/**
 * The player's bindings. Keyboard: up to two codes per action. Gamepad: one button or null, plus (optional, absent in
 * bindings written before the 2nd series) one modifier chord or null per action and the radial menu.
 */
export interface IslesBindingsV1 {
  readonly keyboard: Readonly<Record<IslesActionIdV1, readonly string[]>>;
  readonly gamepad: Readonly<Record<IslesActionIdV1, number | null>>;
  readonly gamepadChords?: Readonly<Record<IslesActionIdV1, IslesPadChordV1 | null>>;
  readonly radial?: IslesPadRadialV1;
}

/** The default radial menu: LB + Select opens it; map, field, squad, call ship, then the two Chasse inversée actions. */
export function defaultIslesPadRadialV1(): IslesPadRadialV1 {
  return {open: {modifier: ISLES_PAD_MODIFIER_V1, button: 8}, entries: ISLES_ACTIONS_V1.filter(action => action.radial).map(action => ({action: action.id}))};
}

/** Fresh copy of the default bindings. */
export function defaultIslesBindingsV1(): IslesBindingsV1 {
  return {
    keyboard: Object.fromEntries(ISLES_ACTIONS_V1.map(action => [action.id, [...action.keys]])),
    gamepad: Object.fromEntries(ISLES_ACTIONS_V1.map(action => [action.id, action.pad])),
    gamepadChords: Object.fromEntries(ISLES_ACTIONS_V1.map(action => [action.id, action.padChord ? {...action.padChord} : null])),
    radial: defaultIslesPadRadialV1(),
  };
}

const isButton = (raw: unknown): raw is number => Number.isInteger(raw) && (raw as number) >= 0 && (raw as number) <= ISLES_MAX_PAD_BUTTON_V1;
/** True for a well-formed chord: two different buttons in 0–15. */
export function isIslesPadChordV1(raw: unknown): raw is IslesPadChordV1 {
  if (!raw || typeof raw !== "object") return false;
  const chord = raw as Record<string, unknown>;
  return isButton(chord.modifier) && isButton(chord.button) && chord.modifier !== chord.button;
}
const chordKey = (chord: IslesPadChordV1) => `${chord.modifier}+${chord.button}`;

const contextsOverlap = (a: IslesActionContextV1, b: IslesActionContextV1) => a === "commun" || b === "commun" || a === b;

/** One binding problem found by {@link validateIslesBindingsV1}. */
export interface IslesBindingIssueV1 {
  readonly kind: "conflict" | "missing" | "reserved" | "invalid";
  readonly device: "keyboard" | "gamepad";
  readonly actions: readonly IslesActionIdV1[];
  /** The key code or button index involved, when there is one. */
  readonly input?: string | number;
  /** French text for the settings screen. */
  readonly message: string;
}


/**
 * Lists every conflict (same key/button on two actions that can run at the same time), every required action
 * left without a key, every reserved key used by another action than pause, and every malformed entry.
 */
export function validateIslesBindingsV1(bindings: IslesBindingsV1): IslesBindingIssueV1[] {
  const issues: IslesBindingIssueV1[] = [];
  const keyOwners = new Map<string, string[]>();
  for (const action of ISLES_ACTIONS_V1) {
    const keys = bindings.keyboard[action.id] ?? [];
    for (const code of keys) {
      if (typeof code !== "string" || !code) { issues.push({kind: "invalid", device: "keyboard", actions: [action.id], message: `Touche illisible pour « ${action.label} ».`}); continue; }
      if (ISLES_RESERVED_KEYS_V1.includes(code) && !(action.id === "pause" && code === "Escape"))
        issues.push({kind: "reserved", device: "keyboard", actions: [action.id], input: code, message: `${code} est réservée et ne peut pas servir à « ${action.label} ».`});
      keyOwners.set(code, [...(keyOwners.get(code) ?? []), action.id]);
    }
    if (action.id === "pause" && keys[0] !== "Escape")
      issues.push({kind: "missing", device: "keyboard", actions: ["pause"], input: "Escape", message: "Échap doit toujours mettre en pause."});
    else if (REQUIRED_KEYBOARD.includes(action.id) && keys.length === 0)
      issues.push({kind: "missing", device: "keyboard", actions: [action.id], message: `« ${action.label} » doit garder une touche.`});
  }
  const padOwners = new Map<number, string[]>();
  for (const action of ISLES_ACTIONS_V1) {
    const button = bindings.gamepad[action.id];
    if (button === null || button === undefined) continue;
    if (!Number.isInteger(button) || button < 0 || button > ISLES_MAX_PAD_BUTTON_V1) {
      issues.push({kind: "invalid", device: "gamepad", actions: [action.id], input: button, message: `Bouton ${button} indisponible pour « ${action.label} ».`});
      continue;
    }
    padOwners.set(button, [...(padOwners.get(button) ?? []), action.id]);
  }
  if (bindings.gamepad.pause === null || bindings.gamepad.pause === undefined)
    issues.push({kind: "missing", device: "gamepad", actions: ["pause"], message: "« Pause » doit garder un bouton de manette."});
  const conflicts = <T extends string | number>(owners: Map<T, string[]>, device: "keyboard" | "gamepad") => {
    for (const [input, ids] of owners) for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = ACTION_BY_ID.get(ids[i]), b = ACTION_BY_ID.get(ids[j]);
      if (a && b && contextsOverlap(a.context, b.context))
        issues.push({kind: "conflict", device, actions: [a.id, b.id], input, message: `« ${a.label} » et « ${b.label} » utilisent la même ${device === "keyboard" ? "touche" : "commande"} (${input}).`});
    }
  };
  // Modifier chords: well formed, and one chord per action among overlapping contexts.
  const chordOwners = new Map<string, string[]>();
  for (const action of ISLES_ACTIONS_V1) {
    const chord = bindings.gamepadChords?.[action.id];
    if (chord === null || chord === undefined) continue;
    if (!isIslesPadChordV1(chord)) {
      issues.push({kind: "invalid", device: "gamepad", actions: [action.id], message: `Combinaison illisible pour « ${action.label} ».`});
      continue;
    }
    chordOwners.set(chordKey(chord), [...(chordOwners.get(chordKey(chord)) ?? []), action.id]);
  }
  conflicts(keyOwners, "keyboard");
  conflicts(padOwners, "gamepad");
  conflicts(chordOwners, "gamepad");
  // The radial menu: a readable opener that no chord uses, entries of known actions, each once.
  const radial = bindings.radial;
  if (radial !== undefined) {
    const open = radial?.open;
    if (!(isButton(open) || isIslesPadChordV1(open)))
      issues.push({kind: "invalid", device: "gamepad", actions: [], message: "Le menu radial n'a pas de commande d'ouverture lisible."});
    else if (typeof open !== "number" && chordOwners.has(chordKey(open)))
      issues.push({kind: "conflict", device: "gamepad", actions: chordOwners.get(chordKey(open)) ?? [], input: chordKey(open),
        message: `Le menu radial et « ${(chordOwners.get(chordKey(open)) ?? []).map(id => ACTION_BY_ID.get(id)?.label ?? id).join(", ")} » utilisent la même combinaison.`});
    else if (typeof open === "number" && padOwners.has(open))
      issues.push({kind: "conflict", device: "gamepad", actions: padOwners.get(open) ?? [], input: open, message: `Le menu radial et une action utilisent le bouton ${open}.`});
    const entries = Array.isArray(radial?.entries) ? radial.entries : null;
    const seen = new Set<string>();
    if (!entries || entries.some(entry => !entry || !ACTION_BY_ID.has(entry.action) || seen.has(entry.action) || !seen.add(entry.action)))
      issues.push({kind: "invalid", device: "gamepad", actions: [], message: "Le menu radial contient une entrée inconnue ou en double."});
  }
  return issues;
}

/**
 * Actions the gamepad cannot reach at all: no button, no chord and no radial entry. Movement (left stick) is never
 * listed. Empty for the defaults: the game is playable with the gamepad alone.
 */
export function islesPadUnreachableActionsV1(bindings: IslesBindingsV1): IslesActionIdV1[] {
  const radial = new Set((bindings.radial?.entries ?? []).map(entry => entry.action));
  return ISLES_ACTIONS_V1.filter(action => !action.id.startsWith("move")).filter(action => {
    const button = bindings.gamepad[action.id], chord = bindings.gamepadChords?.[action.id];
    return (button === null || button === undefined) && !isIslesPadChordV1(chord) && !radial.has(action.id);
  }).map(action => action.id);
}

/**
 * Assigns a modifier chord (or null to remove it) to an action. An overlapping action holding the same chord swaps
 * with this one; the radial menu's opener cannot be taken.
 */
export function rebindIslesPadChordV1(bindings: IslesBindingsV1, actionId: IslesActionIdV1, chord: IslesPadChordV1 | null): IslesRebindResultV1 {
  const action = ACTION_BY_ID.get(actionId);
  if (!action) return {ok: false, bindings, message: "Action inconnue."};
  if (chord !== null && !isIslesPadChordV1(chord)) return {ok: false, bindings, message: "Combinaison indisponible."};
  const open = bindings.radial?.open;
  if (chord && open !== undefined && typeof open !== "number" && chordKey(open) === chordKey(chord))
    return {ok: false, bindings, message: "Cette combinaison ouvre le menu radial."};
  const chords: Record<string, IslesPadChordV1 | null> = {...(bindings.gamepadChords ?? {})};
  const previous = chords[actionId] ?? null;
  let swappedWith: string | undefined;
  if (chord) for (const other of ISLES_ACTIONS_V1) {
    const theirs = chords[other.id];
    if (other.id === actionId || !theirs || chordKey(theirs) !== chordKey(chord) || !contextsOverlap(action.context, other.context)) continue;
    chords[other.id] = previous;
    swappedWith = other.id;
  }
  chords[actionId] = chord ? {modifier: chord.modifier, button: chord.button} : null;
  return {ok: true, bindings: {...bindings, gamepadChords: chords}, swappedWith};
}

/** The radial entries shown in a context (free hunt or Chasse inversée): actions of that context or common ones. */
export function islesPadRadialEntriesV1(bindings: IslesBindingsV1, context: Exclude<IslesActionContextV1, "commun"> = "libre"): IslesPadRadialEntryV1[] {
  return (bindings.radial?.entries ?? []).filter(entry => {
    const action = ACTION_BY_ID.get(entry.action);
    return !!action && contextsOverlap(action.context, context);
  });
}

/** Result of a rebind: the new bindings, and the action whose input was swapped to keep everything bound. */
export interface IslesRebindResultV1 {readonly ok: boolean; readonly bindings: IslesBindingsV1; readonly swappedWith?: IslesActionIdV1; readonly message?: string}

/**
 * Assigns `code` to `slot` (0 primary, 1 secondary) of `action`. If an overlapping action already uses the code,
 * the two swap (that action receives the code `action` had in that slot, or loses it when the slot was empty),
 * so no action is silently left without a key. Reserved keys are refused.
 */
export function rebindIslesKeyV1(bindings: IslesBindingsV1, actionId: IslesActionIdV1, code: string, slot: 0 | 1 = 0): IslesRebindResultV1 {
  const action = ACTION_BY_ID.get(actionId);
  if (!action) return {ok: false, bindings, message: "Action inconnue."};
  if (typeof code !== "string" || !code) return {ok: false, bindings, message: "Touche illisible."};
  if (ISLES_RESERVED_KEYS_V1.includes(code)) return {ok: false, bindings, message: `${keyName(code)} est réservée.`};
  // Escape always pauses: the pause action only ever rebinds its second slot.
  const target: 0 | 1 = actionId === "pause" ? 1 : slot;
  const keyboard: Record<string, string[]> = Object.fromEntries(Object.entries(bindings.keyboard).map(([id, keys]) => [id, [...keys]]));
  const own = [...(keyboard[actionId] ?? [])];
  const previous: string | undefined = own[target];
  if (previous === code) return {ok: true, bindings};
  let swappedWith: string | undefined;
  for (const other of ISLES_ACTIONS_V1) {
    if (other.id === actionId || !contextsOverlap(action.context, other.context)) continue;
    const keys = keyboard[other.id] ?? [];
    const at = keys.indexOf(code);
    if (at < 0) continue;
    swappedWith = other.id;
    if (previous && !keys.includes(previous)) keys[at] = previous; else keys.splice(at, 1);
    keyboard[other.id] = keys;
  }
  const existing = own.indexOf(code);
  if (existing >= 0) { own[existing] = previous as string; own[target] = code; }
  else if (target < own.length) own[target] = code;
  else own.push(code);
  keyboard[actionId] = own.filter(key => typeof key === "string" && key.length > 0).slice(0, 2);
  return {ok: true, bindings: {...bindings, keyboard, gamepad: bindings.gamepad}, swappedWith};
}

/** Removes the secondary key of an action (the primary is changed with {@link rebindIslesKeyV1}). */
export function clearIslesSecondaryKeyV1(bindings: IslesBindingsV1, actionId: IslesActionIdV1): IslesBindingsV1 {
  const keys = bindings.keyboard[actionId] ?? [];
  return {...bindings, keyboard: {...bindings.keyboard, [actionId]: keys.slice(0, 1)}, gamepad: bindings.gamepad};
}

/** Assigns a gamepad button (or null to unbind); an overlapping action holding the button swaps with this one. */
export function rebindIslesPadV1(bindings: IslesBindingsV1, actionId: IslesActionIdV1, button: number | null): IslesRebindResultV1 {
  const action = ACTION_BY_ID.get(actionId);
  if (!action) return {ok: false, bindings, message: "Action inconnue."};
  if (button !== null && (!Number.isInteger(button) || button < 0 || button > ISLES_MAX_PAD_BUTTON_V1)) return {ok: false, bindings, message: `Bouton ${button} indisponible.`};
  if (button === null && actionId === "pause") return {ok: false, bindings, message: "« Pause » doit garder un bouton de manette."};
  const gamepad: Record<string, number | null> = {...bindings.gamepad};
  const previous = gamepad[actionId] ?? null;
  let swappedWith: string | undefined;
  if (button !== null) for (const other of ISLES_ACTIONS_V1) {
    if (other.id === actionId || gamepad[other.id] !== button || !contextsOverlap(action.context, other.context)) continue;
    if (other.id === "pause" && previous === null) return {ok: false, bindings, message: "Ce bouton sert à « Pause »."};
    gamepad[other.id] = previous;
    swappedWith = other.id;
  }
  gamepad[actionId] = button;
  return {ok: true, bindings: {...bindings, keyboard: bindings.keyboard, gamepad}, swappedWith};
}

/** Short label of the keys bound to an action, for tips and HUD (« G », « Maj », « Bouton 1 »). */
export function islesActionKeyLabelV1(bindings: IslesBindingsV1, actionId: IslesActionIdV1, device: "keyboard" | "gamepad" = "keyboard"): string {
  if (device === "gamepad") {
    const button = bindings.gamepad[actionId];
    if (button !== null && button !== undefined) return padName(button);
    const chord = bindings.gamepadChords?.[actionId];
    if (isIslesPadChordV1(chord)) return `${padName(chord.modifier)} + ${padName(chord.button)}`;
    const radial = bindings.radial;
    if (radial && radial.entries.some(entry => entry.action === actionId))
      return `Menu radial (${typeof radial.open === "number" ? padName(radial.open) : `${padName(radial.open.modifier)} + ${padName(radial.open.button)}`})`;
    return "non assigné";
  }
  const keys = bindings.keyboard[actionId] ?? [];
  return keys.length ? keys.map(keyName).join(" / ") : "non assigné";
}
const PAD_NAMES: Readonly<Record<number, string>> = {0: "A", 1: "B", 2: "X", 3: "Y", 4: "LB", 5: "RB", 6: "LT", 7: "RT", 8: "Select", 9: "Start",
  10: "L3", 11: "R3", 12: "Croix haut", 13: "Croix bas", 14: "Croix gauche", 15: "Croix droite"};
const padName = (button: number) => PAD_NAMES[button] ?? `Bouton ${button}`;
function keyName(code: string): string {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  return ({Space: "Espace", ShiftLeft: "Maj", ShiftRight: "Maj droite", AltLeft: "Alt", Enter: "Entrée", Escape: "Échap",
    ControlLeft: "Ctrl", ControlRight: "Ctrl droite"} as Record<string, string>)[code] ?? code;
}

/**
 * Translates a physical keyboard code into the logical codes the Isles loop reads (same role as
 * islesKeyboardCodesV268). A bound key gives the logical code of each action using it; a default key moved away
 * gives nothing; any other key (arrows, unrelated keys) passes through unchanged.
 */
export function islesKeyboardLogicalCodesV1(code: string, bindings: IslesBindingsV1): readonly string[] {
  const out: string[] = [];
  for (const action of ISLES_ACTIONS_V1) if ((bindings.keyboard[action.id] ?? []).includes(code) && !out.includes(action.logical)) out.push(action.logical);
  if (out.length) return out;
  if (ISLES_ACTIONS_V1.some(action => action.keys.includes(code))) return [];
  return [code];
}

/** Minimal standard-gamepad snapshot (Gamepad API shape). */
export interface IslesPadSnapshotV1 {readonly axes: readonly number[]; readonly buttons: readonly {readonly pressed: boolean; readonly value: number}[]}

const padDown = (pad: IslesPadSnapshotV1, button: number) => { const state = pad.buttons[button]; return !!state && (state.pressed || state.value > 0.5); };

/**
 * Logical codes held on the gamepad: left stick to W/A/S/D, then every bound button and every chord. While a chord's
 * modifier is held and its button pressed, the chord's action replaces the button's own action, and the modifier's
 * own action is not sent. The radial opener held swallows its buttons. Stateless: the tap of the modifier and the
 * radial choice need {@link stepIslesGamepadV1}; without chords in `bindings`, this is the single-button behaviour.
 */
export function islesGamepadLogicalCodesV1(pad: IslesPadSnapshotV1 | null, bindings: IslesBindingsV1, deadZone = 0.25): Set<string> {
  return padCodes(pad, bindings, deadZone, false).codes;
}

function padCodes(pad: IslesPadSnapshotV1 | null, bindings: IslesBindingsV1, deadZone: number, layerOwnsModifiers: boolean):
  {codes: Set<string>; chordUsed: Set<number>; radialHeld: boolean; modifiers: Set<number>} {
  const codes = new Set<string>(), chordUsed = new Set<number>(), modifiers = new Set<number>();
  if (!pad) return {codes, chordUsed, radialHeld: false, modifiers};
  const axis = (i: number) => Number.isFinite(pad.axes[i]) ? pad.axes[i] : 0;
  if (axis(0) < -deadZone) codes.add("KeyA");
  if (axis(0) > deadZone) codes.add("KeyD");
  if (axis(1) < -deadZone) codes.add("KeyW");
  if (axis(1) > deadZone) codes.add("KeyS");
  const consumed = new Set<number>();
  const open = bindings.radial?.open;
  const openChord = open !== undefined && typeof open !== "number" && isIslesPadChordV1(open) ? open : null;
  const radialHeld = open !== undefined && (typeof open === "number" ? isButton(open) && padDown(pad, open) : !!openChord && padDown(pad, openChord.modifier) && padDown(pad, openChord.button));
  if (radialHeld) { if (typeof open === "number") consumed.add(open); else if (openChord) { consumed.add(openChord.modifier); consumed.add(openChord.button); } }
  for (const action of ISLES_ACTIONS_V1) {
    const chord = bindings.gamepadChords?.[action.id];
    if (!isIslesPadChordV1(chord)) continue;
    modifiers.add(chord.modifier);
    if (radialHeld || !padDown(pad, chord.modifier) || !padDown(pad, chord.button)) continue;
    codes.add(action.logical);
    consumed.add(chord.button);
    chordUsed.add(chord.modifier);
  }
  for (const action of ISLES_ACTIONS_V1) {
    const button = bindings.gamepad[action.id];
    if (button === null || button === undefined || consumed.has(button) || chordUsed.has(button)) continue;
    if (layerOwnsModifiers && modifiers.has(button)) continue;
    if (padDown(pad, button)) codes.add(action.logical);
  }
  return {codes, chordUsed, radialHeld, modifiers};
}

/** What {@link stepIslesGamepadV1} remembers between frames. */
export interface IslesPadLayerStateV1 {
  /** Seconds each modifier has been held, and whether a chord used it during this press. */
  readonly held: Readonly<Record<string, {readonly seconds: number; readonly chord: boolean}>>;
  /** The radial menu is open; `pick` is the highlighted entry index (in the context's entries) or null. */
  readonly radialOpen: boolean;
  readonly pick: number | null;
}

/** Nothing held, menu closed. */
export function createIslesPadLayerStateV1(): IslesPadLayerStateV1 {
  return {held: {}, radialOpen: false, pick: null};
}

/** One frame of the gamepad with its layer and radial menu. */
export interface IslesPadStepV1 {
  readonly state: IslesPadLayerStateV1;
  /** Logical codes held this frame (one-frame pulses included: a modifier tap, a radial choice). */
  readonly codes: Set<string>;
  /** The radial menu to draw (entries of the context, highlighted index), or null when closed. */
  readonly radial: {readonly entries: readonly IslesPadRadialEntryV1[]; readonly pick: number | null} | null;
}

/**
 * The full gamepad: {@link islesGamepadLogicalCodesV1} plus the tap of a modifier (released within
 * {@link ISLES_PAD_TAP_SECONDS_V1} with no chord: its own action fires for one frame) and the radial menu (held
 * opener, right stick past 0.5 picks an entry clockwise from the top, release fires it for one frame).
 */
export function stepIslesGamepadV1(state: IslesPadLayerStateV1, pad: IslesPadSnapshotV1 | null, bindings: IslesBindingsV1, dt: number,
  context: Exclude<IslesActionContextV1, "commun"> = "libre", deadZone = 0.25): IslesPadStepV1 {
  const out = padCodes(pad, bindings, deadZone, true), codes = out.codes;
  const held: Record<string, {seconds: number; chord: boolean}> = {};
  for (const modifier of out.modifiers) {
    const key = String(modifier), before = state.held[key];
    if (pad && padDown(pad, modifier)) {
      held[key] = {seconds: (before?.seconds ?? 0) + dt, chord: (before?.chord ?? false) || out.chordUsed.has(modifier) || out.radialHeld};
    } else if (before && !before.chord && before.seconds <= ISLES_PAD_TAP_SECONDS_V1) {
      for (const action of ISLES_ACTIONS_V1) if (bindings.gamepad[action.id] === modifier) codes.add(action.logical);
    }
  }
  const entries = islesPadRadialEntriesV1(bindings, context);
  if (out.radialHeld) {
    const x = pad && Number.isFinite(pad.axes[2]) ? pad.axes[2] : 0, y = pad && Number.isFinite(pad.axes[3]) ? pad.axes[3] : 0;
    let pick = state.radialOpen ? state.pick : null;
    if (entries.length && Math.hypot(x, y) > 0.5) {
      const angle = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
      pick = Math.round(angle / (Math.PI * 2 / entries.length)) % entries.length;
    }
    return {state: {held, radialOpen: true, pick}, codes, radial: {entries, pick}};
  }
  if (state.radialOpen && state.pick !== null) {
    const chosen = entries[state.pick], action = chosen && ACTION_BY_ID.get(chosen.action);
    if (action) codes.add(action.logical);
  }
  return {state: {held, radialOpen: false, pick: null}, codes, radial: null};
}

// ---------------------------------------------------------------------------------------------------------------
// Whole settings document: normalize / serialize
// ---------------------------------------------------------------------------------------------------------------

/** Onboarding switches (section F: « tout désactivable »). */
export interface IslesOnboardingSwitchesV1 {readonly guidedHunt: boolean; readonly tips: boolean}

/** Everything section F stores. `difficulty` belongs to one world; the rest to the hunter. */
export interface IslesSuiteSettingsV1 {
  readonly version: 1;
  readonly difficulty: IslesDifficultyChoiceV1;
  readonly accessibility: IslesAccessibilityV1;
  readonly onboarding: IslesOnboardingSwitchesV1;
  readonly bindings: IslesBindingsV1;
  /** Difficulty of the AI (lot J, IA9): preset and sliders (islesAiDifficultyV1). A profile written before has none: the default. */
  readonly ai: IslesAiDifficultyV1;
}

/** Defaults for a new hunter: Normal, subtitles on, guide and tips on, default keys. */
export function createIslesSuiteSettingsV1(difficulty: IslesDifficultyIdV1 = "normal"): IslesSuiteSettingsV1 {
  return {version: 1, difficulty: createIslesDifficultyChoiceV1(difficulty),
    accessibility: {...DEFAULT_ISLES_ACCESSIBILITY_V1, effects: {...DEFAULT_ISLES_ACCESSIBILITY_V1.effects}},
    onboarding: {guidedHunt: true, tips: true}, bindings: defaultIslesBindingsV1(), ai: defaultIslesAiDifficultyV1()};
}

const isObject = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === "object" && !Array.isArray(raw);
const bool = (raw: unknown, fallback: boolean) => typeof raw === "boolean" ? raw : fallback;
const unit = (raw: unknown, fallback: number) => typeof raw === "number" && Number.isFinite(raw) ? Math.min(1, Math.max(0, Math.round(raw * 100) / 100)) : fallback;

/** Keeps each valid binding of `raw`, defaults the rest, and falls back to defaults if the result has conflicts. */
export function normalizeIslesBindingsV1(raw: unknown): IslesBindingsV1 {
  const base = defaultIslesBindingsV1();
  if (!isObject(raw)) return base;
  const keyboardRaw = isObject(raw.keyboard) ? raw.keyboard : {};
  const gamepadRaw = isObject(raw.gamepad) ? raw.gamepad : {};
  const keyboard: Record<string, string[]> = {}, gamepad: Record<string, number | null> = {};
  for (const action of ISLES_ACTIONS_V1) {
    const keys = keyboardRaw[action.id];
    keyboard[action.id] = Array.isArray(keys) && keys.every(key => typeof key === "string" && key.length > 0 && key.length < 32)
      ? [...new Set(keys as string[])].slice(0, 2) : [...base.keyboard[action.id]];
    const button = gamepadRaw[action.id];
    const validButton = button === null || (Number.isInteger(button) && (button as number) >= 0 && (button as number) <= ISLES_MAX_PAD_BUTTON_V1);
    gamepad[action.id] = validButton ? button as number | null : base.gamepad[action.id];
  }
  // Chords and radial: absent in older bindings (they take the defaults); a malformed entry takes its default.
  const chordsRaw = isObject(raw.gamepadChords) ? raw.gamepadChords : null;
  const gamepadChords: Record<string, IslesPadChordV1 | null> = {};
  for (const action of ISLES_ACTIONS_V1) {
    const chord = chordsRaw ? chordsRaw[action.id] : undefined;
    gamepadChords[action.id] = chord === null ? null : isIslesPadChordV1(chord) ? {modifier: chord.modifier, button: chord.button} : base.gamepadChords?.[action.id] ?? null;
  }
  const radialRaw = isObject(raw.radial) ? raw.radial : null;
  const radialOpen = radialRaw && (isButton(radialRaw.open) || isIslesPadChordV1(radialRaw.open)) ? radialRaw.open : null;
  const radial: IslesPadRadialV1 = radialRaw && radialOpen !== null && Array.isArray(radialRaw.entries)
    ? {open: typeof radialOpen === "number" ? radialOpen : {modifier: radialOpen.modifier, button: radialOpen.button},
      entries: radialRaw.entries.filter(isObject).map(entry => ({action: String(entry.action)}))}
    : defaultIslesPadRadialV1();
  const candidate = {keyboard, gamepad, gamepadChords, radial};
  const issues = validateIslesBindingsV1(candidate);
  const padBroken = issues.some(issue => issue.device === "gamepad");
  return {
    keyboard: issues.some(issue => issue.device === "keyboard") ? base.keyboard : keyboard,
    gamepad: padBroken ? base.gamepad : gamepad,
    gamepadChords: padBroken ? base.gamepadChords : gamepadChords,
    radial: padBroken ? base.radial : radial,
  };
}

/** Reads any stored value back into valid settings; unknown or broken fields take their defaults. */
export function normalizeIslesSuiteSettingsV1(raw: unknown): IslesSuiteSettingsV1 {
  const base = createIslesSuiteSettingsV1();
  if (!isObject(raw) || raw.version !== 1) return base;
  const d = isObject(raw.difficulty) ? raw.difficulty : {};
  const id = isIslesDifficultyIdV1(d.id) ? d.id : "normal";
  // Hardcore can only exist as created: a stored Hardcore is always locked, and nothing else can be locked.
  const difficulty: IslesDifficultyChoiceV1 = {id, lockedAtCreation: id === "hardcore"};
  const a = isObject(raw.accessibility) ? raw.accessibility : {};
  const e = isObject(a.effects) ? a.effects : {};
  const fallback = base.accessibility;
  const accessibility: IslesAccessibilityV1 = {
    subtitles: bool(a.subtitles, fallback.subtitles),
    textSize: typeof a.textSize === "string" && a.textSize in ISLES_TEXT_SIZES_V1 ? a.textSize as IslesTextSizeV1 : fallback.textSize,
    colorMode: COLOR_MODES.includes(a.colorMode as IslesColorModeV1) ? a.colorMode as IslesColorModeV1 : fallback.colorMode,
    effects: {shake: unit(e.shake, 1), flashes: unit(e.flashes, 1), blur: unit(e.blur, 1)},
    strongOutlines: bool(a.strongOutlines, fallback.strongOutlines),
    autoRotateCamera: bool(a.autoRotateCamera, fallback.autoRotateCamera),
    longWindowsSolo: bool(a.longWindowsSolo, fallback.longWindowsSolo),
  };
  const o = isObject(raw.onboarding) ? raw.onboarding : {};
  return {version: 1, difficulty, accessibility, onboarding: {guidedHunt: bool(o.guidedHunt, true), tips: bool(o.tips, true)},
    bindings: normalizeIslesBindingsV1(raw.bindings), ai: normalizeIslesAiDifficultyV1(raw.ai)};
}

/** Plain JSON-safe copy for storage (round-trips through {@link normalizeIslesSuiteSettingsV1}). */
export function serializeIslesSuiteSettingsV1(settings: IslesSuiteSettingsV1): Record<string, unknown> {
  const s = normalizeIslesSuiteSettingsV1(JSON.parse(JSON.stringify(settings)));
  return JSON.parse(JSON.stringify(s)) as Record<string, unknown>;
}
