"use client";
import LifeMemoryV2 from './LifeMemoryV2';

import { useId } from "react";
import type { SaveGame } from "./types";
import { getLifePathViewV1, lifePathMissionV1 } from "./systems/lifePathsV1";
import { heritageMaskLabelV152, heritageWeaponLabelV152, normalizeHeritageV152 } from "./systems/heritageV152";
import styles from "./LifePathsPanelV1.module.css";

export interface LifeChronicleClosedV1Props {
  save: SaveGame;
  onMainMenu: () => void;
  onExport: () => void;
  exportMessage?: string | null;
}

const historicalRole = (role: string) => role.startsWith("Enforcer") ? "Enforcer"
  : role.startsWith("Fédération") ? "Chef de fédération"
    : role.startsWith("Mentor") ? "Mentor" : role;

/** Read-only transmission record. The save boundary owns retirement; this
 * view never repairs, creates or advances an archive on the reader's behalf. */
export default function LifeChronicleClosedV1({ save, onMainMenu, onExport, exportMessage }: LifeChronicleClosedV1Props) {
  const uid = useId();
  const view = getLifePathViewV1(save);
  const testament = normalizeHeritageV152(save.heritageV152, save.createdAt)?.testament;
  const retirement = view.state?.retirement;
  const valid = !view.lockedReason && !!retirement && !!testament &&
    testament.trigger === "elder-retirement" && testament.id === retirement.testamentId &&
    Date.parse(retirement.at) >= Date.parse(testament.sealedAt);
  const roles = [...new Set(view.identity.roles.map(historicalRole))];
  const operations = valid ? view.state!.completed.slice(-5).reverse().map(receipt => lifePathMissionV1(receipt.missionId)!) : [];

  return <section className={styles.panel} aria-labelledby={`${uid}-title`} data-life-retired-v1 data-archive-state={valid ? "sealed" : "protected"}>
    <header className={styles.header}>
      <div className={styles.headerIdentity}>
        <span className={styles.insignia} aria-hidden="true"><i /><i /><i /></span>
        <div>
          <p className={styles.eyebrow}>Mémoire de la lignée</p>
          <h2 id={`${uid}-title`}>{valid ? `La chronique de ${view.identity.name} est transmise` : "Archive de transmission à vérifier"}</h2>
          <p className={styles.subtitle}>{valid ? "La vie active est close. Les traces du chasseur demeurent." : "Le dossier reste conservé dans son état reçu."}</p>
        </div>
      </div>
    </header>

    {valid && testament ? <>
      <dl className={styles.identity}>
        <div><dt>Origine</dt><dd>{view.identity.origin}{view.identity.birthClan && <small className={styles.birthClan}>{view.identity.birthClan}</small>}</dd></div>
        <div><dt>Rang reconnu</dt><dd>{view.identity.rank}</dd></div>
        <div><dt>Statut à la transmission</dt><dd>{view.identity.status}</dd></div>
        <div><dt>Chronique</dt><dd>Retraite définitive</dd></div>
      </dl>
      <div className={styles.roles} data-life-retired-roles>
        <span>Fonctions exercées</span>
        {roles.length ? roles.map(role => <strong key={role}>{role}</strong>) : <strong>Aucune fonction attribuée dans cette chronique</strong>}
      </div>

      <section className={styles.archiveSection} aria-labelledby={`${uid}-legacy`}>
        <div className={styles.sectionHeading}><h3 id={`${uid}-legacy`}>La légende scellée</h3><span>Au moment du scellement du legs</span></div>
        <dl className={styles.archiveMetrics} data-life-retired-metrics>
          <div><dt>Chasses accomplies</dt><dd>{testament.legend.missionsCompleted}</dd></div>
          <div><dt>Trophées conservés</dt><dd>{testament.legend.trophyCount}</dd></div>
          <div><dt>Honneur</dt><dd>{testament.legend.honor}</dd></div>
        </dl>
        <div className={styles.facets}>
          <article className={styles.facet}><h4>Masque au mausolée</h4><p className={styles.archiveItem}>{heritageMaskLabelV152(testament.maskId)}</p></article>
          <article className={styles.facet}><h4>Arme aux Archives des Lignées</h4><p className={styles.archiveItem}>{heritageWeaponLabelV152(testament.weaponId)}</p></article>
        </div>
        {view.state?.federationName && <p className={styles.archiveNote}>Fédération inscrite dans la mémoire : <strong>{view.state.federationName}</strong>. Le mandat actif s’achève avec cette retraite.</p>}
      </section>

      <section className={styles.archiveSection} aria-labelledby={`${uid}-operations`}>
        <div className={styles.sectionHeading}><h3 id={`${uid}-operations`}>Dernières opérations consignées</h3><span>{view.state!.completed.length} au total</span></div>
        {operations.length ? <ol className={styles.archiveOperations} data-life-retired-operations>
          {operations.map(mission => <li key={mission.id}><strong>{mission.title}</strong><p>{mission.completionText}</p></li>)}
        </ol> : <p className={styles.muted}>Aucune opération du dossier de vie n’a été consignée. Les chasses et les rites antérieurs restent dans la chronique.</p>}
      </section>
      <LifeMemoryV2 save={save} />
      <p className={styles.archiveNote}>Cette vie reste consultable. Le choix des lignées permet de commencer une nouvelle campagne et de recevoir le legs disponible.</p>
    </> : <p className={styles.notice} role="alert">{view.lockedReason ?? "Le testament et la clôture ne concordent pas avec cette lignée. Leur contenu reste protégé ; aucune transmission n’est annoncée."}</p>}

    <footer className={styles.archiveFooter}>
      <div className={styles.actions}>
        <button type="button" className={styles.primary} onClick={onMainMenu}>Retour aux lignées</button>
        <button type="button" className={styles.quiet} onClick={onExport}>Exporter cette chronique</button>
      </div>
      {exportMessage && <p className={styles.archiveNote} role="status">{exportMessage}</p>}
    </footer>
  </section>;
}
