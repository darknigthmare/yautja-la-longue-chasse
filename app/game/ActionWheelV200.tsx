"use client";
import { Children, useEffect, useId, useState, type ReactNode } from "react";
import styles from "./ActionWheelV200.module.css";

/**
 * V201 — roue d'action diégétique (anneau du bracelet). Les actions restent de vrais boutons
 * présents dans le DOM (accessibilité, tests, clavier) ; fermée, la roue n'affiche qu'un
 * disque gravé. Ouverture : bouton, touche Q (hors saisie) ; fermeture : Échap ou clic extérieur.
 */
export default function ActionWheelV200({ label, children, hotkey = "q" }: { label: string; children: ReactNode; hotkey?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const items = Children.toArray(children).filter(Boolean);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key.toLowerCase() === hotkey && !e.ctrlKey && !e.metaKey && !e.altKey) setOpen(v => !v);
      else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [hotkey]);
  return <div className={styles.wheel} data-action-wheel-v201={open ? "open" : "closed"}
    onClick={e => { if ((e.target as HTMLElement).closest("button[data-wheel-item]")) setOpen(false); }}>
    <button type="button" className={styles.hub} aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}
      title={`${label} (${hotkey.toUpperCase()})`}><span aria-hidden="true">◈</span><span className={styles.hubLabel}>{label}</span></button>
    <div id={id} className={styles.ring} role="menu" aria-label={label}>
      {items.map((child, i) => <div key={i} className={styles.slot} role="none" style={{ ["--i" as string]: i, ["--n" as string]: items.length }}>{child}</div>)}
    </div>
  </div>;
}
