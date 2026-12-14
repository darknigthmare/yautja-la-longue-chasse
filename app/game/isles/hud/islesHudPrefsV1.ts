/**
 * Per-viewer preferences of The Isles HUD (ISLES-HUD-AAA): contextual fading,
 * scale of the readouts and the biomask lens effects. Kept in browser storage
 * as a convenience only; an unreadable or refused storage keeps the defaults.
 */
import {useSyncExternalStore} from "react";
import {ISLES_HUD_PREFS_KEY_V1} from "./islesHudTokensV1";
import type {IslesHudVisibilityModeV1} from "./islesHudContextV1";
import type {IslesHudLayoutV2} from "./islesHudLayoutV2";

/** The HUD preferences. */
export interface IslesHudPrefsV1 {
  visibility: IslesHudVisibilityModeV1;
  /** Multiplier of every HUD text and gauge, 0.9..1.4. */
  scale: number;
  /** Lens vignette, scan sweep and thermal tint of the biomask. */
  lens: boolean;
  /** Bio-mask screen (contextual cards and drawers) or the full detailed HUD (ISLES-HUD-BIOMASK-V2). */
  layout: IslesHudLayoutV2;
}

/** Defaults: contextual fading, normal size, lens on, Bio-mask screen. */
export const DEFAULT_ISLES_HUD_PREFS_V1: Readonly<IslesHudPrefsV1> = Object.freeze({visibility: "contextual", scale: 1, lens: true, layout: "biomask"});
/** Scales offered in the settings. */
export const ISLES_HUD_SCALES_V1 = [0.9, 1, 1.15, 1.3, 1.4] as const;

/** Normalises any stored value into valid preferences. */
export function normalizeIslesHudPrefsV1(value: unknown): IslesHudPrefsV1 {
  const v = (value && typeof value === "object" ? value : {}) as Partial<Record<keyof IslesHudPrefsV1, unknown>>;
  const scale = typeof v.scale === "number" && Number.isFinite(v.scale) ? Math.min(1.4, Math.max(0.9, v.scale)) : 1;
  return {visibility: v.visibility === "always" ? "always" : "contextual", scale, lens: v.lens !== false, layout: v.layout === "full" ? "full" : "biomask"};
}

let current: IslesHudPrefsV1 | null = null;
const listeners = new Set<() => void>();

function read(): IslesHudPrefsV1 {
  if (current) return current;
  try { current = normalizeIslesHudPrefsV1(JSON.parse(window.localStorage.getItem(ISLES_HUD_PREFS_KEY_V1) ?? "null")); }
  catch { current = {...DEFAULT_ISLES_HUD_PREFS_V1}; }
  return current;
}

/** Replaces some preferences, notifies every HUD view and tries to remember them. */
export function setIslesHudPrefsV1(change: Partial<IslesHudPrefsV1>): void {
  current = normalizeIslesHudPrefsV1({...read(), ...change});
  try { window.localStorage.setItem(ISLES_HUD_PREFS_KEY_V1, JSON.stringify(current)); } catch { /* storage refused: the session keeps the choice */ }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const serverPrefs = () => DEFAULT_ISLES_HUD_PREFS_V1 as IslesHudPrefsV1;

/** The current preferences, shared by the HUD and its settings. */
export function useIslesHudPrefsV1(): IslesHudPrefsV1 {
  return useSyncExternalStore(subscribe, read, serverPrefs);
}
