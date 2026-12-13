"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./StellarAtlasHudV1.module.css";
import { stellarDrawerDefinitionV1, type StellarDrawerIdV1 } from "./systems/stellarAtlasHudV1";

/** Props of {@link StellarAtlasDrawerV1}. */
export interface StellarAtlasDrawerV1Props {
  id: StellarDrawerIdV1;
  open: boolean;
  /** Closes this drawer (close button). Escape is handled by the map root. */
  onClose: (id: StellarDrawerIdV1) => void;
  /** Optional title replacing the drawer's rail label. */
  title?: string;
  /** Wider drawer, for archive-sized content. */
  wide?: boolean;
  children: ReactNode;
}

/**
 * Non-modal HUD drawer of the in-game star chart. It slides from its edge,
 * stays mounted while closed (so the panels inside keep their local state)
 * and is `inert` while closed. On opening, focus moves to its title.
 */
export default function StellarAtlasDrawerV1({ id, open, onClose, title, wide = false, children }: StellarAtlasDrawerV1Props) {
  const definition = stellarDrawerDefinitionV1(id);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const wasOpenRef = useRef(open);
  useEffect(() => {
    if (open && !wasOpenRef.current) headingRef.current?.focus({ preventScroll: true });
    wasOpenRef.current = open;
  }, [open]);
  const headingId = "stellar-drawer-" + id + "-title";
  return (
    <aside className={styles.drawer} data-stellar-drawer={id} data-edge={definition.edge}
      data-open={open} data-wide={wide || undefined} aria-labelledby={headingId}
      inert={!open} aria-hidden={!open || undefined}>
      <header className={styles.drawerHeader}>
        <span className={styles.glyph} aria-hidden="true">{definition.glyph}</span>
        <div>
          <h2 id={headingId} ref={headingRef} tabIndex={-1}>{title ?? definition.label}</h2>
          <p>{definition.purpose}</p>
        </div>
        <button type="button" className={styles.close} data-stellar-drawer-close={id}
          aria-label={"Fermer le tiroir " + definition.label} onClick={() => onClose(id)}>
          <span aria-hidden="true">✕</span>
        </button>
      </header>
      <div className={styles.drawerBody}>{children}</div>
    </aside>
  );
}
