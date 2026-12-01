/* eslint-disable @next/next/no-img-element */

import styles from "./EarthFieldManualV211.module.css";

const art = "/game/interface/v211/terre-protocoles/";
const signs = "/game/interface/v210/earth-interface/";

const gestures = [
  { id: "suivre", name: "Suivre", alt: "Griffes ramenées vers la paume." },
  { id: "attendre", name: "Attendre", alt: "Paume ouverte et levée." },
  { id: "encercler", name: "Encercler", alt: "Griffes arquées en cercle ouvert." },
  { id: "cacher", name: "Se cacher", alt: "Main abaissée, griffes à plat." },
] as const;

const hive = [
  { id: "cocon", name: "Premier cocon", description: "Sous une bâche, un humain est pris dans la résine." },
  { id: "reine", name: "Nid de la jeune reine", description: "La résine couvre les structures humaines. Les œufs entourent la reine." },
  { id: "propagation", name: "Site voisin atteint", description: "Quand la jauge est pleine, la ruche gagne le site voisin et l’Indice augmente de 30." },
] as const;

export default function EarthFieldManualV211() {
  return <details className={styles.manual} data-earth-field-manual>
    <summary>Manuel de l’Adjutant · Ordres au pack et ruche terrestre</summary>
    <section>
      <h3>Ordres au pack</h3>
      <p>L’Adjutant mène quatre à six Unblooded sur un site du premier palier. Les jeunes chassent la faune et doivent tous rentrer avec un trophée.</p>
      <ul className={styles.gestures}>{gestures.map(gesture =>
        <li key={gesture.id}>
          <img className={styles.hand} src={art + gesture.id + ".webp"} width={256} height={256}
            alt={gesture.alt} loading="lazy" decoding="async" />
          <span className={styles.name}>
            <img src={signs + gesture.id + ".webp"} width={26} height={26} alt="" loading="lazy" />
            {gesture.name}
          </span>
        </li>
      )}</ul>
    </section>
    <section>
      <h3>Ruche terrestre</h3>
      <div className={styles.hive}>{hive.map(scene =>
        <figure key={scene.id}>
          <img className={styles.scene} src={art + scene.id + ".webp"} width={320} height={572}
            alt="" loading="lazy" decoding="async" />
          <figcaption>
            <strong>{scene.name}</strong>
            <span>{scene.description}</span>
            {scene.id === "propagation" && <span className={styles.threshold} aria-hidden="true">
              <img src={signs + "jauge-remplissage.webp"} alt="" loading="lazy" />
            </span>}
          </figcaption>
        </figure>
      )}</div>
    </section>
  </details>;
}
