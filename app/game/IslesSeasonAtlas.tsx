import {useState} from "react";
import {IslesHudGlyph} from "./IslesHudGlyph";
import styles from "./IslesSeasonAtlas.module.css";

const seasons = [
  {id: "ouragan", title: "L’ouragan", place: "Saltmarsh", event: "Le marais déborde. Les ponts coupés isolent les villages et les ferries restent à quai."},
  {id: "eruption", title: "L’éruption", place: "Ember", event: "Les coulées imposent l’évacuation des villages. La cendre brouille la vision thermique."},
  {id: "marche-noir", title: "Le marché noir", place: "Dustwater", event: "Une grande vente d’armes attire les trafiquants du monde entier dans le canyon."},
  {id: "ete-polaire", title: "L’été polaire", place: "Frost Isle", event: "La glace cède et ouvre de nouveaux passages. Les ours polaires affamés arpentent les berges."},
  {id: "mutinerie", title: "La mutinerie", place: "Blackrock et Calder", event: "Blackrock se soulève. Les prisonniers armés gagnent les rues de Calder."},
  {id: "invasion", title: "L’invasion", place: "Ironhook", event: "Une ruche xénomorphe échappée d’un laboratoire s’étend sur l’île. Sa purge est prévue en coopération."},
] as const;

export default function IslesSeasonAtlas() {
  const [index, setIndex] = useState(0);
  const season = seasons[index];
  return <details className={styles.atlas} data-isles-season-atlas>
    <summary><IslesHudGlyph icon="season-calendar"/> Almanach des saisons</summary>
    <p>Six scénarios prévus pour des saisons de huit semaines.</p>
    <label>Consulter un événement <select value={index} onChange={e => setIndex(Number(e.target.value))}>
      {seasons.map((it, i) => <option key={it.id} value={i}>{it.title} · {it.place}</option>)}
    </select></label>
    <figure className={styles.view}>
      <img src={"/game/interface/v211/saisons/" + season.id + ".webp"} width="480" height="480" alt="" loading="lazy" />
      <figcaption><h3>{season.title}</h3><p>{season.place}</p><p>{season.event}</p></figcaption>
    </figure>
    <p><IslesHudGlyph icon="season-challenge"/> Dix contrats de l’autel prévus par saison.</p>
    <p><IslesHudGlyph icon="season-standings"/> Classement prévu sur l’honneur de saison et les victoires en Chasse inversée.</p>
  </details>;
}
