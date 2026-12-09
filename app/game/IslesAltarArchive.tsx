import {IslesHudGlyph} from "./IslesHudGlyph";
import {altarChapters, altarFragmentArt, altarFragments, recoveredAltarCount} from "./isles/islesAltarFragmentsV211";
import styles from "./IslesAltarArchive.module.css";

export function IslesAltarArchive({ids}: {ids: readonly string[]}) {
  const count = recoveredAltarCount(ids);
  return <details data-isles-altar-archive>
    <summary><IslesHudGlyph icon="altar-fragment"/> Fragments de l’autel · {count} sur {altarFragments.length}</summary>
    {count === altarFragments.length && <p>La chasse ancienne est reconstituée.</p>}
    {altarChapters.map((chapter, index) => {
      const pages = altarFragments.slice(index * 10, (index + 1) * 10);
      return <details key={chapter} className={styles.chapter}>
        <summary>{pages[0].id}–{pages[pages.length - 1].id} · {chapter} · {pages.filter(f => ids.includes(f.id)).length}/10</summary>
        <ol className={styles.gallery}>{pages.map(f => {
          const known = ids.includes(f.id);
          return <li key={f.id} className={styles.tile} data-isles-fragment={f.id} data-found={known}>
            {known ? <figure>
              <img src={altarFragmentArt(f.id)} width={320} height={320} loading="lazy" alt=""/>
              <figcaption><strong><IslesHudGlyph icon="progress-recovered"/> {f.id} · {f.title}</strong><small>{f.island === f.place ? f.island : f.island + " · " + f.place}</small>{f.text}</figcaption>
            </figure> : <span><IslesHudGlyph icon="progress-unread"/> {f.id} · Gravure inconnue</span>}
          </li>;
        })}</ol>
      </details>;
    })}
  </details>;
}
