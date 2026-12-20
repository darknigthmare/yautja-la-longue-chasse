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

/**
 * Tuning of the Bio-mask layout (ISLES-HUD-BIOMASK-V2): when a contextual card
 * appears, how many stay on screen, and how long a notification lives. Metres,
 * ratios 0..1 and seconds. The CSS reads the notification life through
 * `--ih-toast-life`, set from `toastSeconds` by the HUD layer.
 */
export const ISLES_HUD_BIOMASK_V2 = Object.freeze({
  /** A transport stop is announced under this distance. */
  stopMeters: 150,
  /** A bounty target is announced under this distance. */
  bountyMeters: 300,
  /** The heat of the hunter (pursuit) is announced from this ratio. */
  heatRatio: 0.5,
  /** Contextual cards shown at once; interaction prompts are never dropped. */
  maxCards: 4,
  /** Life of a notification of the feed. */
  toastSeconds: 5,
  /** Notifications shown at once (the oldest leave first). */
  toastMax: 3,
  /** The radio toast stays this long once its line is over, fading out (ISLES-FINITIONS-IA-HUD); 0 under reduced motion. */
  radioFadeSeconds: 0.9,
});

/** Gamepad map of the drawers (ISLES-FINITIONS-IA-HUD), standard layout. The drawers sit on the LB layer of the pad, next to its
 * own chords (LB + ↑ zoom, LB + → rotate the view): LB + ↓ opens the next drawer (État, Contrats, Saison et clan, Aide, then
 * closed), LB + ← closes it; Start closes an open drawer before it pauses, as Échap does. While LB is held, ↓ and ← are kept
 * from their own actions (vision, mask); after a drawer chord LB stays held for `guardSeconds` at least, so its release is not
 * read as a tap (Scan). */
export const ISLES_HUD_PAD_V2 = Object.freeze({
  modifier: 4,
  next: 13,
  close: 14,
  guardSeconds: 0.3,
  /** Labels of the help line. */
  labels: Object.freeze({modifier: "LB", next: "↓", close: "←", pause: "Start"}),
});

/** Storage-free keyboard map of the Bio-mask HUD: physical codes (KeyboardEvent.code). */
export const ISLES_HUD_KEYS_V2 = Object.freeze({
  /** Held: shows the ability bar on keyboard (² on AZERTY, ` on QWERTY; free in every Isles binding). */
  abilities: "Backquote",
  help: "F1",
  etat: "F2",
  contrats: "F3",
  clan: "F4",
  /** ISLES-LOT-N : tiroir « Fil de chasse » (boucle active, chapitre, arcs ouverts). */
  fil: "F5",
});

/**
 * World markers of the labels layer (ISLES-LOT-U): names and biomask states drawn above bodies. Screen pixels, CSS size.
 * A marker never leaves the safe frame (`margin` from each edge, under the top bar), never covers a fixed HUD panel, and a
 * biomask state whose body is off screen becomes a small chevron on the frame pointing toward it, never a cut word.
 */
export const ISLES_HUD_MARKERS_V1 = Object.freeze({
  /** Safe frame: pixels kept free from each screen edge. */
  margin: 10,
  /** Pixels kept between a marker and a fixed HUD panel. */
  panelGap: 4,
  /** Height of a label box. */
  labelHeight: 22,
  /** Pixels kept between two labels. */
  gap: 2,
  /** A label slides at most this far up or down to find a free place; beyond, it is hidden rather than drawn over a panel. */
  maxShift: 140,
  /** Two states of the same kind closer than this on screen merge into one label with a count (« ×3 »). */
  collapsePixels: 64,
  /** Two edge chevrons of the same kind closer than this along the frame merge into one with a count. */
  collapseEdgePixels: 72,
  /** Size (square) of an edge chevron box: the chip (its mark and a count « ×N ») and its chevron fit inside. */
  edgeSize: 46,
  /** ISLES-LOT-Y: pixels kept between an edge chevron and the labels or the other chevrons; it slides along its side to keep them. */
  edgeSpacing: 6,
  /** Width estimate of a character before the label is measured: names, then the upper-case spaced biomask states. */
  charWidth: 6.4,
  stateCharWidth: 8.4,
  /** Width added to the estimate (padding, the leading glyph of a state). */
  padding: 16,
  statePadding: 30,
  /** Fixed HUD panels are measured again at most this often (milliseconds). */
  panelRefreshMs: 250,
});
