import {IslesHudGlyph} from "./IslesHudGlyph";
import free from "./data/islesFreeHuntV1.json";
import missions from "./data/islesMissionsV1.json";
import {islesReputationV1, type IslesProfileV1} from "./isles/islesSaveV1";
import styles from "./IslesModeV1.module.css";

const chapters = [{id: "I-MP-01", title: "L’appât"}, ...missions.list];

export default function IslesProfileAtlas({profile}: {profile: IslesProfileV1}) {
  const rank = islesReputationV1(profile, free.reputation);
  const next = free.reputation[rank + profile.reputationPenalty];
  const found = free.fragments.filter(fragment => profile.fragments.includes(fragment.id));
  return <details className={styles.profileAtlas} data-isles-profile-atlas>
    <summary><IslesHudGlyph icon="den-save"/> Registre de la chasse</summary>
    <p><IslesHudGlyph icon="progress-standing"/> Réputation {rank} sur {free.reputation.length} · {Math.round(profile.honor)} d’honneur.
      {next !== undefined && <> Prochain seuil à {next.toLocaleString("fr-FR")}.</>}</p>
    <details><summary><IslesHudGlyph icon="progress-journal"/> Journal de Hale · {chapters.filter(ch => profile.missions[ch.id] === "done").length} sur {chapters.length}</summary>
      <ol>{chapters.map(ch => <li key={ch.id} data-isles-chapter={ch.id}>{ch.title} · {profile.missions[ch.id] === "done" ? "consigné" : "à accomplir"}</li>)}</ol>
    </details>
    <details><summary><IslesHudGlyph icon="altar-fragment"/> Fragments de Verdant · {found.length} sur {free.fragments.length}</summary>
      <ol>{free.fragments.map(fragment => <li key={fragment.id}><IslesHudGlyph icon={profile.fragments.includes(fragment.id) ? "progress-recovered" : "progress-unread"}/> {fragment.id} · {profile.fragments.includes(fragment.id) ? fragment.text : "Gravure inconnue"}</li>)}</ol>
    </details>
    <details><summary><IslesHudGlyph icon="den-trophies"/> Repaire · {profile.trophies.length} trophée(s) rapporté(s)</summary>
      <p>{profile.lairs.includes("verdant-chutes") ? "Le repaire derrière les chutes est découvert." : "Le repaire de Verdant reste à découvrir."}</p>
      {profile.trophies.length > 0 && <ul>{profile.trophies.map((item, index) => <li key={item.id + "-" + index}>{item.label} · {item.place} · {item.honor} d’honneur</li>)}</ul>}
    </details>
    <details><summary><IslesHudGlyph icon="progress-reward"/> Prises de l’autel</summary>
      <p><IslesHudGlyph icon="progress-bounty"/> {free.bounty.name} · {profile.bountiesClaimed.includes(free.bounty.id) ? "prime réclamée" : "prime à réclamer"}</p>
      <p><IslesHudGlyph icon="progress-legend"/> {free.legendary.name} · {profile.legendariesTaken.includes(free.legendary.id) ? "légendaire abattu" : "légendaire recherché"}</p>
    </details>
  </details>;
}
