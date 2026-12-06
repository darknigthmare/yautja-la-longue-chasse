import styles from "./IslesModeV1.module.css";

export const ISLES_HUD_ICONS = {
  alert: ["watch", "cordon", "tactical", "garrison", "argos"],
  role: ["tracker", "marksman", "demolition", "medic", "radio", "warden"],
  piece: ["radio", "battery", "flares"],
  exit: ["none", "calling", "inbound", "landed", "gone"],
  altar: ["offered", "accepted", "done", "fragment"],
  map: ["site", "lair", "companion", "alert"],
  den: ["save", "gear", "trophies", "travel"],
  progress: ["standing", "reward", "bounty", "legend", "journal", "recovered", "unread"],
  room: ["create", "join", "invite", "group", "channel"],
  hunt: ["hunter", "human", "humanWin", "hunterWin"],
  season: ["calendar", "challenge", "standings"],
  photo: ["capture", "frame"],
} as const;
type Group = keyof typeof ISLES_HUD_ICONS;
type Icon = {[K in Group]: `${K}-${typeof ISLES_HUD_ICONS[K][number]}`}[Group] | "map-player";
export type IslesMapTone = "player" | "site" | "lair" | "companion" | "alert" | "closed" | "sabotage" | "bounty";
/** Tones that have a HUD glyph; closed, sabotage and bounty marks are labelled by text only. */
export const isGlyphMapTone = (tone: IslesMapTone): tone is Exclude<IslesMapTone, "closed" | "sabotage" | "bounty"> =>
  tone !== "closed" && tone !== "sabotage" && tone !== "bounty";

export function IslesHudGlyph({icon}: {icon: Icon}) {
  const path = icon === "map-player" ? "/game/hud/field/map-hunter.webp" : `/game/hud/isles/${icon}.png`;
  return <span aria-hidden="true" className={styles.hudGlyph} data-isles-glyph={icon} style={{backgroundImage: `url(${path})`}} />;
}

const descriptions = ["Aucune recherche", "Garde locale", "Barrages", "Unité tactique", "Garnison", "ARGOS"] as const;

export function IslesAlertMarks({level, max}: {level: number; max: number}) {
  const tiers = ISLES_HUD_ICONS.alert.slice(0, max);
  const active = Math.max(0, Math.min(tiers.length, Math.floor(level)));
  const label = `Alerte ${active} sur ${tiers.length} · ${descriptions[active]}`;
  return <span className={styles.chip} data-isles-alert={active} role="img" aria-label={label} title={label}>
    Alerte {active}<span className={styles.glyphs}>{tiers.map((id, index) =>
      <span key={id} data-on={index < active}><IslesHudGlyph icon={`alert-${id}`}/></span>)}</span>
  </span>;
}
