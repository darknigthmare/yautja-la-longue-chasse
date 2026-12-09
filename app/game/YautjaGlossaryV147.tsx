"use client";

import { useState } from "react";
import {
  plainBibleTextV147, searchYautjaWordsV147, visibleYautjaWordsV147,
} from "./yautjaLanguageV147";
import { searchYautjaLexiconV67, YAUTJA_EVIDENCE_LABELS_V67 } from "./systems/yautjaTranslationV67";
import styles from "./YautjaGlossaryV147.module.css";

/** In-codex Yautja glossary (campaign bible, "Langue yautja"). Every entry is
 * visible: the bible plans no progressive unlock for the glossary. */
export default function YautjaGlossaryV147() {
  const [query, setQuery] = useState("");
  const entries = searchYautjaLexiconV67(query);
  const archive = searchYautjaWordsV147(query, visibleYautjaWordsV147());
  return (
    <section className={styles.glossary} aria-labelledby="yautja-glossary-title">
      <h2 id="yautja-glossary-title">Glossaire yautja</h2>
      <p>Le lexique des romans et la langue de <cite>Badlands</cite> suivent leurs propres sources. Les formes s’affichent en caractères latins à côté du français.</p>
      <label className={styles.search}>
        Rechercher un mot ou un sens
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <p className={styles.count} role="status" aria-live="polite">
        {entries.length} entrée{entries.length === 1 ? "" : "s"} du lexique · {archive.length} dans les archives de la Bible
      </p>
      <ul className={styles.list}>
        {entries.map(([id, entry]) => (
          <li key={id} data-yautja-evidence={entry.source.evidence}>
            <strong lang="x-yautja">{entry.form}</strong>
            <span>{entry.french}</span>
            <em className={styles.badge}>{YAUTJA_EVIDENCE_LABELS_V67[entry.source.evidence]}</em>
            <a href={entry.source.url} target="_blank" rel="noreferrer">{entry.source.label}</a>
          </li>
        ))}
      </ul>
      {archive.length > 0 && <details className={styles.rules} open={query.trim() ? true : undefined}>
        <summary>Archive de la Bible de campagne</summary>
        <p>Ces fiches conservent les sens attribués dans l’ancien registre V147. Les notes historiques gardent la formulation de cette archive ; elles ne constituent pas une confirmation de chacune de ses attributions.</p>
        <p>
          <a href="https://www.oafe.net/blog/wp-content/uploads/2020/12/necapredalpha9.jpg" target="_blank" rel="noreferrer">Feuillet NECA de Kaail</a>
          {" · "}
          <a href="https://www.kaburi.es/predator-partida-de-caza.html" target="_blank" rel="noreferrer">Présentation espagnole de Partida de Caza</a>
        </p>
        <ul className={styles.list}>
          {archive.map(entry => (
            <li key={entry.id} data-yautja-archive-entry={entry.id}>
              <strong lang="x-yautja">{entry.word}</strong>
              <span>Sens attribué dans l’archive : {plainBibleTextV147(entry.meaning)}</span>
              {entry.id === "cetanu" && <small><strong>Attribution à vérifier.</strong> L’équivalence avec le Guerrier noir figure dans une présentation commerciale espagnole de <cite>Partida de Caza</cite>. Le sens « Destructeur » et les passages précis des romans cités par l’ancienne note restent à établir. Dans La Longue Chasse, le sacrifice final relève de la tradition du clan jouable.</small>}
              {entry.id === "kaail" && <small>Le feuillet de l’Alpha Predator publié par NECA donne au nom Kaail le sens de « rage ». Le système stellaire de la campagne en reprend le nom ; cette notice ne fournit pas une traduction dans la langue de <cite>Badlands</cite>.</small>}
              {entry.usage && <small>Usage proposé dans la Bible · {entry.usage}</small>}
              {entry.bibleNotes.length > 0 && <details>
                <summary>Note historique du registre V147</summary>
                {entry.bibleNotes.map(note => <p key={note.section}>{plainBibleTextV147(note.quote)}</p>)}
              </details>}
              {entry.source.url && <a href={entry.source.url} target="_blank" rel="noreferrer">Recension citée par l’ancien registre · {entry.source.label}</a>}
            </li>
          ))}
        </ul>
      </details>}
    </section>
  );
}
