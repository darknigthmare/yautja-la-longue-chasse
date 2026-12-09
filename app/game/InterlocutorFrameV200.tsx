"use client";
import { useState } from "react";
import styles from "./InterlocutorFrameV200.module.css";

/**
 * V200 — cadre d'interlocuteur diégétique (projection du masque de communication).
 * Affiche le portrait de l'interlocuteur s'il existe dans `public/game/portraits/v200/<id>.webp`
 * (sprites produits par Codex, voir docs/art/v200-prompts-codex.md), sinon une silhouette
 * de biomask vectorielle teintée selon le rôle. Aucun chemin d'image n'est inventé : le repli
 * vectoriel s'affiche dès que le fichier manque.
 */
export interface InterlocutorFrameV200Props {
  /** Identifiant stable du PNJ (clé du portrait). */
  readonly id?: string;
  readonly name: string;
  readonly role?: string;
  /** Signal de transmission : animation coupée si `reducedMotion`. */
  readonly reducedMotion?: boolean;
}

const hue = (value: string) => { let h = 0; for (let i = 0; i < value.length; i++) h = (h * 31 + value.charCodeAt(i)) >>> 0; return h % 360; };

export function portraitPathV200(id: string) { return `/game/portraits/v200/${id.replace(/[^a-z0-9-]/gi, "")}.webp`; }

export default function InterlocutorFrameV200({ id, name, role, reducedMotion = false }: InterlocutorFrameV200Props) {
  const [failedPortrait, setFailedPortrait] = useState<string>();
  const tint = `hsl(${hue(id ?? name)} 38% 46%)`;
  return <figure className={styles.frame} data-interlocutor-v200={id ?? "none"} data-reduced-motion={reducedMotion ? "true" : "false"} style={{ ["--tint" as string]: tint }}>
    <div className={styles.window} aria-hidden="true">
      {id && id !== failedPortrait ? <img key={id} src={portraitPathV200(id)} alt="" draggable={false} onError={() => setFailedPortrait(id)} />
        : <svg viewBox="0 0 100 120" className={styles.mask} data-portrait-pending="true">
          <path d="M50 8 C26 8 14 26 14 50 C14 76 30 96 50 112 C70 96 86 76 86 50 C86 26 74 8 50 8 Z" className={styles.shell} />
          <path d="M24 52 L44 46 L44 58 L26 62 Z M76 52 L56 46 L56 58 L74 62 Z" className={styles.lens} />
          <path d="M50 16 L50 40 M36 22 L44 34 M64 22 L56 34" className={styles.glyph} />
          <path d="M30 84 L40 100 M70 84 L60 100 M50 70 L50 104" className={styles.glyph} />
        </svg>}
      <span className={styles.scan} />
    </div>
    <figcaption className={styles.plate}><strong>{name}</strong>{role && <small>{role}</small>}</figcaption>
  </figure>;
}
