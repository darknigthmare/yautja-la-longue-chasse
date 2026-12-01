/* eslint-disable @next/next/no-img-element -- small native alpha plates from the PIT's own fighter art */
import type { PitContentAccessV1 } from "./systems/pitContentAccessV1";
import { PIT_FIRST_EDITION_FIGHTER_IDS } from "./systems/pitFirstEdition";
import styles from "./PitHonorsPanel.module.css";

const ILLUSTRATED_HONORS = new Set([
  ...PIT_FIRST_EDITION_FIGHTER_IDS.map(id => `pit-palette-${id}-judgment`),
  "pit-emblem-circle-call", "pit-banner-three-paths", "pit-title-trophy-keeper",
  "pit-palette-ashen-circle", "pit-intro-elder-verdict", "pit-banner-descent-survivor",
]);

/** Revealing a distinction reads the campaign's entitlement and discovery projection. */
export default function PitHonorStamp({ access }: { access: PitContentAccessV1 }) {
  const identified = access.discovery === "identified" && ILLUSTRATED_HONORS.has(access.id);
  const display = identified ? access.visual : "neutral-emblem";
  const sealed = access.mark === "sealed-clasp";
  return <span className={styles.stamp} data-display={display} aria-hidden="true">
    {display !== "neutral-emblem" && <img src={`/game/interface/distinctions/${access.id}.webp`}
      width={248} height={164} loading="lazy" decoding="async" alt="" />}
    {(access.mark !== "none" || display === "neutral-emblem") &&
      <svg className={styles.clasp} viewBox="0 0 32 32" focusable="false" data-pit-honor-seal={sealed ? "sealed" : "open"}>
        <path d="m16 1 13 7v15l-13 8L3 23V8Z" fill="#17221b" stroke="currentColor" strokeWidth="1.5" />
        {sealed ? <>
          <path d="M11.5 14V11a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M9.5 14h13v9l-6.5 3-6.5-3z" fill="currentColor" />
          <path d="M16 17.5v4" fill="none" stroke="#253026" strokeWidth="2" />
        </> : <path d="m9 16 5 5 9-11" fill="none" stroke="currentColor" strokeWidth="2.6" />}
      </svg>}
  </span>;
}
