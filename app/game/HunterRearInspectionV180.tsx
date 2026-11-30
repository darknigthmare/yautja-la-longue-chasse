"use client";

/**
 * Technical REAR inspection, not a flipped side sprite or canon 1:1 rear asset.
 * It exposes kit conflicts and attachment choices while separate rear-facing
 * sprite sheets are queued for the art pipeline.
 */
import type { HunterAppearance, HunterOfficialSlotV181, WeaponId } from "./types";
import { hunterMorphologyProfileV185 } from "./hunterMorphologyProfilesV185";
import { HUNTER_OFFICIAL_SLOTS_V181, officialVariantByIdV181, type HunterOfficialVariantV181 } from "./hunterOfficialVariantsV181";
import { HUNTER_BACKPACKS_V180, HUNTER_BACK_ARMORS_V180,
  HUNTER_DREAD_ADORNMENTS_V180 } from "./hunterCustomizationV180";
import styles from "./HunterRearInspectionV180.module.css";

interface Props {
  appearance: HunterAppearance;
  weaponIds: readonly WeaponId[];
  size?: string | number;
}

const labelOf = (items: readonly { id: string; label: string }[], id: string) =>
  items.find(item => item.id === id)?.label ?? id;

/** Location markers are TECHNICAL anchors, not drawn reproductions of licensed parts. */
export const HUNTER_REAR_REFERENCE_ANCHORS_V182: Partial<
  Record<HunterOfficialSlotV181, { readonly x: number; readonly y: number }>
> = {
  dos: { x: 139, y: 207 },
  "dos-ornement": { x: 126, y: 243 },
  "armure-dos": { x: 144, y: 158 },
  "bras-gauche": { x: 72, y: 180 },
  "bras-droit": { x: 208, y: 180 },
  "epaule-gauche": { x: 83, y: 123 },
  "epaule-droite": { x: 195, y: 123 },
  gauntlet: { x: 212, y: 193 },
  "lames-poignet": { x: 75, y: 208 },
  plastron: { x: 141, y: 142 },
  plasmacaster: { x: 220, y: 84 },
  "main-alternative": { x: 72, y: 215 },
  gadget: { x: 141, y: 254 },
};

/**
 * A generic shield has no confirmed wearing side. The IllFonic PHG 3.00 Feral
 * shield DOES: left forearm. Never pin Kwei's shield to an invented right arm.
 * Rear view is back-facing: character's anatomical left is screen-left.
 */
export function rearAnchorForReferenceV184(
  part: Pick<HunterOfficialVariantV181, "id" | "slot">,
): { readonly x: number; readonly y: number } | undefined {
  if (part.slot === "bouclier") {
    return part.id.startsWith("v184-feral-bouclier-")
      ? { x: 54, y: 204 }
      : undefined;
  }
  return HUNTER_REAR_REFERENCE_ANCHORS_V182[part.slot];
}

export default function HunterRearInspectionV180({ appearance, weaponIds, size = "min(88%, 440px)" }: Props) {
  const backpack = appearance.backpackIdV180 ?? "none";
  const backArmor = appearance.backArmorIdV180 ?? "none";
  const dreads = appearance.dreadAdornmentIdV180 ?? "none";
  const caster = weaponIds.includes("plasma-caster");
  const cyber = appearance.cyberneticsV180 ?? {};
  const morphologyReferenceV185 = hunterMorphologyProfileV185(appearance.morphologyProfileIdV185);
  const limbs = (["leftArm", "rightArm", "leftLeg", "rightLeg"] as const)
    .filter(slot => cyber[slot] && cyber[slot] !== "none");
  const officialReferences = HUNTER_OFFICIAL_SLOTS_V181.flatMap(slot => {
    const source = officialVariantByIdV181(appearance.officialSelectionsV181?.[slot]);
    return source?.slot === slot ? [source] : [];
  });
  const anchoredReferences = officialReferences.filter(item =>
    rearAnchorForReferenceV184(item) !== undefined).slice(0, 12);
  return <section className={styles.root} style={{ width: size }} data-hunter-rear-inspection-v180
    aria-label="Inspection de l'équipement dorsal du Yautja">
    <div className={styles.stage} role="img" aria-label={
      "Schéma de la vue de dos, paquetage " + labelOf(HUNTER_BACKPACKS_V180, backpack) +
      ", protection " + labelOf(HUNTER_BACK_ARMORS_V180, backArmor) +
      (caster ? ", plasmacaster fixé à l'épaule." : ", sans plasmacaster.")}>
      <svg viewBox="0 0 280 420" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="rear-v180-body" x1="0" x2="1">
            <stop offset="0" stopColor="#263e38" />
            <stop offset=".48" stopColor="#577368" />
            <stop offset="1" stopColor="#1e3532" />
          </linearGradient>
          <linearGradient id="rear-v180-metal" x1="0" x2="1">
            <stop offset="0" stopColor="#68716a" />
            <stop offset="1" stopColor="#a2a38b" />
          </linearGradient>
        </defs>
        <path d="M115 91 L94 103 L65 117 L54 155 L72 200 L88 192 L90 255 L96 265
          L85 348 L99 398 L117 401 L137 287 L144 287 L163 401 L180 398 L194 345
          L183 262 L190 190 L208 201 L225 155 L213 116 L178 102 L165 91 Z"
          fill="url(#rear-v180-body)" stroke="#a1a58a" strokeWidth="3" />
        <ellipse cx="139" cy="66" rx="39" ry="40" fill="#4b6458" stroke="#a1a58a" strokeWidth="3" />
        <path d="M117 48 Q101 90 92 149 M128 49 Q119 100 108 175
          M144 48 Q151 105 149 191 M159 48 Q181 115 186 168
          M169 57 Q200 98 208 154" fill="none" stroke="#161e1c"
          strokeWidth="9" strokeLinecap="round" />
        <path d="M117 48 Q101 90 92 149 M128 49 Q119 100 108 175
          M144 48 Q151 105 149 191 M159 48 Q181 115 186 168
          M169 57 Q200 98 208 154" fill="none" stroke={dreads === "none" ? "#3c342b" : "#98826a"}
          strokeWidth="2.5" strokeDasharray={dreads === "none" ? "0" : "4 12"} />
        <path d="M138 102 V291" stroke="#c1b893" strokeWidth="2" strokeDasharray="9 8" opacity=".6" />
        {backArmor !== "none" && <g data-rear-backplate={backArmor} fill="url(#rear-v180-metal)"
          stroke="#252b2a" strokeWidth="3">
          <path d="M102 125 L137 111 L174 125 L165 163 L113 163 Z" />
          <path d="M117 175 L161 175 L155 218 L123 218 Z" />
          <path d="M125 231 L151 231 L146 251 L131 251 Z" />
        </g>}
        {backpack !== "none" && <g data-rear-pack={backpack}>
          <path d="M96 134 L180 133 L191 214 L175 249 L108 249 L90 216 Z"
            fill="#39463b" stroke="#dfb978" strokeWidth="4" />
          <path d="M108 143 H171 V211 H108 Z" fill="#243331" stroke="#8b9687" strokeWidth="2" />
          <path d="M101 161 L78 144 M181 161 L203 144" stroke="#ba9871" strokeWidth="7" />
          <rect x="120" y="221" width="37" height="17" rx="3" fill="#866d4d" />
          {backpack === "trophy-frame" && <g fill="#d6c4a0" stroke="#1c2827" strokeWidth="3">
            <ellipse cx="140" cy="170" rx="24" ry="18" />
            <path d="M126 183 L132 216 M154 183 L149 216" fill="none" stroke="#d6c4a0" strokeWidth="8" />
          </g>}
        </g>}
        {caster && <g data-rear-caster-mount>
          <path d="M190 132 L220 116 L226 85" stroke="#adb1a5" strokeWidth="11"
            strokeLinecap="round" fill="none" />
          <rect x="207" y="41" width="27" height="78" rx="6" fill="#737c71" stroke="#1b2726" strokeWidth="3" />
          <rect x="224" y="43" width="17" height="43" rx="4" fill="#8e9284" stroke="#272c2a" strokeWidth="2" />
          <circle cx="223" cy="116" r="6" fill="#b4c8a0" />
        </g>}
        {limbs.includes("leftArm") && <path d="M61 162 L83 183 L72 199 L56 174 Z"
          fill="#93a6a2" stroke="#e0d4a0" strokeWidth="2" />}
        {limbs.includes("rightArm") && <path d="M195 183 L219 162 L223 174 L208 201 Z"
          fill="#93a6a2" stroke="#e0d4a0" strokeWidth="2" />}
        {limbs.includes("leftLeg") && <path d="M94 327 L116 328 L106 393 L97 390 Z"
          fill="#93a6a2" stroke="#e0d4a0" strokeWidth="2" />}
        {limbs.includes("rightLeg") && <path d="M164 328 L184 327 L180 392 L171 394 Z"
          fill="#93a6a2" stroke="#e0d4a0" strokeWidth="2" />}
        {/* Numbered anchors show WHERE planned items would attach, never their missing geometry. */}
        {anchoredReferences.map((part, index) => {
          const marker = rearAnchorForReferenceV184(part)!;
          return <g key={part.id} data-rear-reference-anchor={part.slot}>
            <circle cx={marker.x} cy={marker.y} r={11} fill="#172724" stroke="#e0c792" strokeWidth={2} />
            <text x={marker.x} y={marker.y + 3.5} fill="#f4e8c8"
              fontSize={10} fontWeight="bold" textAnchor="middle">{index + 1}</text>
          </g>;
        })}
        <g stroke="#d8c99d" strokeWidth="1.5" opacity=".9">
          <path d="M178 208 L248 228" /><path d="M193 128 L247 145" />
          <path d="M138 290 L44 310" />
        </g>
        <g fill="#d8c99d" fontSize="9" fontFamily="sans-serif">
          <text x="248" y="224" textAnchor="end">HARNAIS</text>
          <text x="246" y="140" textAnchor="end">ANCRAGE</text>
          <text x="8" y="307">DOS</text>
        </g>
      </svg>
    </div>
    <div className={styles.labels} aria-live="polite">
      <strong>Inspection dorsale — plan technique</strong>
      <span>Backpack : {labelOf(HUNTER_BACKPACKS_V180, backpack)}</span>
      <span>Armure arrière : {labelOf(HUNTER_BACK_ARMORS_V180, backArmor)}</span>
      <span>Plasmacaster : {caster ? "support dorsal et épaule" : "non équipé"}</span>
      <span>Parure des mèches : {labelOf(HUNTER_DREAD_ADORNMENTS_V180, dreads)}</span>
      <span>Prothèses de membres : {limbs.length ? limbs.length : "aucune"}</span>
      {morphologyReferenceV185 && <span>
        Référence morphologique : {morphologyReferenceV185.label}
        {" · "}Gabarit arrière actuel : {morphologyReferenceV185.bodyMorphId}
      </span>}
      {morphologyReferenceV185 && <span>
        Éléments arrière en attente de vrais sprites :
        {" "}{morphologyReferenceV185.missingParts.filter(part =>
          /dread|braid|back|dorsal|sheath|armor|mask/.test(part)).join(" · ") || "vue arrière spécifique à relever"}
      </span>}
    </div>
    {officialReferences.length > 0 && <section className={styles.references}
      aria-label="Références officielles portées ou étudiées sur cette tenue">
      <strong>{officialReferences.length} référence(s) de pièces sélectionnée(s)</strong>
      <p>Les numéros dans le schéma indiquent uniquement une position de fixation
        approximative. Aucun nouveau sprite 1:1 n&apos;est dessiné par ces repères.</p>
      <ol>
        {officialReferences.map(item => {
          const index = anchoredReferences.findIndex(part => part.id === item.id);
          return <li key={item.id}>
            <span>{index < 0 ? "•" : "#" + (index + 1)} · {item.label}</span>
            <small>{item.integration === "reference-a-illustrer"
              ? "À illustrer · position indicative" : "Étude ou module local"}</small>
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Source</a>
          </li>;
        })}
      </ol>
    </section>}
    <p className={styles.warning}>Schéma d&apos;implantation, pas un sprite de dos 1:1.
      Les sprites arrière complets doivent encore être dessinés et contrôlés,
      notamment les attaches du plasmacaster, le filet, les dreadlocks et les occultations d&apos;armure.</p>
  </section>;
}
