"use client";

/* eslint-disable @next/next/no-img-element -- original modular station plates use native alpha */
import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import HunterRigPreview from "./HunterRigPreview";
import type { HunterAppearance, Loadout } from "./types";
import { SHIP_INTERIOR_25D_ART, SHIP_INTERIOR_25D_FLOOR } from "./shipInterior25dArt";
import { SHIP_LEVEL_ART } from "./shipInteriorKit";
import { SHIP_LEVEL_ART_V22 } from "./shipInteriorV22";
import {
  ANCHORAGE_POSTS, type AnchorageAction, type PlayerAnchorage as AnchorageLedger,
} from "./systems/playerAnchorage";
import styles from "./PlayerAnchorage.module.css";

const POSTS = {
  dock: {
    title: "Quai de l’Ancrage",
    purpose: "Le pupitre du quai reçoit les trois relevés avant la mise en service de l’Ancrage.",
    station: SHIP_INTERIOR_25D_ART.navigationConsole.src,
  },
  forge: {
    title: "Atelier",
    purpose: "Vérifie l’alimentation et la purge de la conduite de forge.",
    station: SHIP_INTERIOR_25D_ART.forgeStation.src,
    action: "Tester la conduite de forge",
  },
  gallery: {
    title: "Salle des trophées",
    purpose: "Contrôle les points d’accroche et le circuit de l’éclairage de la galerie.",
    station: SHIP_INTERIOR_25D_ART.trophyPlinth.src,
    action: "Vérifier les supports et l’éclairage",
  },
  kennel: {
    title: "Chenil",
    purpose: "Vérifie la réserve d’air et la fermeture des alcôves avant d’y recevoir une meute.",
    station: SHIP_LEVEL_ART_V22.archiveTerminal.src,
    action: "Vérifier les alcôves et leur réserve d’air",
  },
} as const;

/** V210 — services de l'Ancrage mis en service (bible : salle des trophées, atelier, chenil, quai ; port d'attache du navire de clan). */
export type AnchorageServiceV210 = "forge" | "gallery" | "dock";
const SERVICE_LABELS_V210: Record<AnchorageServiceV210, string> = {
  forge: "Ouvrir l’atelier de l’Ancrage", gallery: "Exposer les trophées dans la galerie", dock: "Rejoindre le navire de clan à son port d’attache",
};

export default function PlayerAnchorage({ state, appearance, loadout, suspended, onAction, onBack, onService }: {
  state: AnchorageLedger;
  appearance: HunterAppearance;
  loadout: Loadout;
  suspended?: boolean;
  onAction: (action: AnchorageAction) => void;
  onBack: () => void;
  onService?: (service: AnchorageServiceV210) => void;
}) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => { if (!suspended) root.current?.focus(); }, [suspended]);
  const index = ANCHORAGE_POSTS.indexOf(state.position);
  const current = POSTS[state.position];
  const complete = state.tested.length === ANCHORAGE_POSTS.length - 1;
  const move = (direction: -1 | 1) => onAction({ type: "walk", direction });
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (suspended || event.defaultPrevented || event.repeat) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  };
  return (
    <section ref={root} tabIndex={-1} className={styles.panel} data-player-anchorage={state.commissioned ? "commissioned" : "survey"}
      data-anchorage-position={state.position} inert={suspended} aria-labelledby="player-anchorage-title" onKeyDown={onKeyDown}>
      <header className={styles.header}>
        <div>
          <p>Quai privé · SPACE-BASE-10</p>
          <h1 id="player-anchorage-title">Ancrage du joueur</h1>
        </div>
        <button type="button" className="ghost-button" disabled={state.position !== "dock"} onClick={onBack}>Retour au pont</button>
      </header>
      <div className={styles.deck} role="img" aria-label={"Poste actuel : " + current.title}>
        <div className={styles.wall} style={{ backgroundImage: "url(" + SHIP_LEVEL_ART.wallMachinery.src + ")" }} />
        <div className={styles.floor} style={{ backgroundImage: "url(" + SHIP_INTERIOR_25D_FLOOR.src + ")" }} />
        {ANCHORAGE_POSTS.map((post, position) => (
          <div key={post} className={styles.station} style={{ "--station-index": position } as CSSProperties}>
            <img src={POSTS[post].station} alt="" draggable={false} />
            <span>{POSTS[post].title}</span>
          </div>
        ))}
        <div className={styles.walker} style={{ "--station-index": index } as CSSProperties}>
          <span className={styles.footMarker} />
          <HunterRigPreview appearance={appearance} armorId={loadout.armorId} weaponIds={loadout.weaponIds}
            gearIds={loadout.gearIds} pose="idle" size={108} label="Chasseur à bord de l’Ancrage" />
        </div>
      </div>
      <div className={styles.controls}>
        <button type="button" className="ghost-button" disabled={index === 0} onClick={() => move(-1)}>← Poste précédent</button>
        <button type="button" className="ghost-button" disabled={index === ANCHORAGE_POSTS.length - 1} onClick={() => move(1)}>Poste suivant →</button>
      </div>
      <div className={styles.instructions}>
        <h2>{current.title}</h2>
        <p>{current.purpose}</p>
        {state.position === "dock" ? (
          <button type="button" className="alien-button" disabled={!complete || state.commissioned}
            onClick={() => onAction({ type: "commission" })}>Consigner la mise en service</button>
        ) : "action" in current && (
          <button type="button" className="alien-button" disabled={state.tested.includes(state.position)}
            onClick={() => onAction({ type: "test" })}>{current.action}</button>
        )}
        {state.commissioned && onService && state.position !== "kennel" &&
          <button type="button" className="alien-button" data-anchorage-service={state.position}
            onClick={() => onService(state.position as AnchorageServiceV210)}>{SERVICE_LABELS_V210[state.position as AnchorageServiceV210]}</button>}
        {state.commissioned && state.position === "kennel" && <p data-anchorage-service="kennel">Le chenil accueille les compagnons affectés à l’Ancrage ; leur soin reste celui du chenil du clan.</p>}
        <p role="status">{state.commissioned ? "Ancrage mis en service · relevé conservé." :
          state.tested.length + "/3 postes vérifiés" + (complete ? " · retourne au quai." : ".")}</p>
      </div>
    </section>
  );
}
