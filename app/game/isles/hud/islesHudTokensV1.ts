/**
 * Timing tokens of The Isles HUD (ISLES-HUD-AAA). The visual tokens (colours,
 * type scale, spacing, CSS motion durations) live in one block at the top of
 * IslesModeV1.module.css (`--ih-*`); these are the gameplay-facing windows the
 * TypeScript rules use. Seconds unless named otherwise.
 */
export const ISLES_HUD_TIMING_V1 = Object.freeze({
  /** A hit received or dealt keeps the HUD in combat this long. */
  combatSeconds: 6,
  /** Calm seconds before a group dims. */
  calmDelaySeconds: 4,
  /** Health ratio under which vitals never dim and the edge warning shows. */
  criticalHealth: 0.3,
  /** Life of a hit marker on screen. */
  hitMarkerSeconds: 0.45,
  /** Life of a directional damage arc. */
  damageSeconds: 2.4,
  /** Life of a transition banner (mission, trial, medal). */
  bannerSeconds: 5,
  /** Life of a subtitle of a spoken room line. */
  captionSeconds: 6,
});

/** Storage key of the per-viewer HUD preferences. */
export const ISLES_HUD_PREFS_KEY_V1 = "yautja.isles.hud.v1";
