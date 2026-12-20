import { resolveDevDestination } from "./destinations";
import styles from "./guided-routes.module.css";

// Each stop opens an existing isolated exercise. Findings only live in DevTravelClient.
const routes = [
  ["rites", "Du groupe au rite", [
    ["dev-m015", "Distingue la reconnaissance Young Blood de la marque Blooded."],
    ["dev-temple-triad", "Après la Vanne, termine le rite et lis le rapport du vétéran. Reviens à la triade, vérifie le poste d’observation et l’honneur attribué une seule fois."],
    ["dev-trophy-hall", "Observe quelles prises l’essai expose dans la salle des trophées."],
  ]],
  ["retour", "De la carte au sas", [
    ["dev-orbital-signals", "Choisis une rencontre et compare la progression du système à celle de la galaxie."],
    ["dev-space-boarding", "Sur la Barge écorcheuse, vérifie la présence du captif, le trajet chargé et le retour au sas."],
    ["dev-war-operations", "Ouvre le registre des mandats et retrouve les sorties sans victoire."],
  ]],
  ["marques", "Visage et atelier", [
    ["dev-hunter-appearance", "Compare les anneaux, les pigments, le masque et la lumière de visée dans les vues de l’atelier."],
    ["dev-forge-lots", "Vérifie la répartition des matériaux à l’établi."],
    ["dev-reference-parts", "Examine les silhouettes et les points de raccord dans les vues disponibles."],
  ]],
  ["clan", "Sur les terres du clan", [
    ["dev-homeworld-open", "Suis une piste de surface, puis retrouve une entrée et vérifie les deux sens du passage."],
    ["dev-regional-watch", "Observe la relève au village et l’occupation réelle de son poste."],
    ["dev-origin-companions", "Retrouve les membres du groupe et compare leurs attributions."],
    ["dev-kennel", "Vérifie la présence au chenil avant de donner un ordre."],
  ]],
  ["mobilite", "Du hangar aux galeries", [
    ["dev-vehicles", "Essaie l’engin d’apprentissage et rends-le au sas avant de changer de véhicule."],
    ["dev-mounts", "Compare la préparation et la sortie d’une monture."],
    ["dev-mount-terrain", "Vérifie les changements de terrain et les passages praticables."],
    ["dev-mounts-expeditions", "Contrôle le bilan d’une expédition et le retour de la monture."],
  ]],
  ["territoire", "Sur les traces du vivant", [
    ["dev-isles-world", "Sur un îlot, ouvre le plan avec M et repère les perchoirs. Projette la lance avec F, vérifie la frappe aux lames avec E puis récupère la lance."],
    ["dev-mycora-canopy", "Essaie les changements d’appui en hauteur et le retour au sol."],
    ["dev-reserve-hunt", "Compare les terrains et le retour de chaque créature."],
  ]],
] as const;

export type RouteNotes = {
  route: string;
  visited: string[];
  marks: Record<string, "ok" | "retry">;
  open: boolean;
};

export function newRouteNotes(route: string): RouteNotes {
  return { route, visited: [], marks: {}, open: true };
}

export default function GuidedRoutes({ notes, change, launch, disabled }: {
  notes: RouteNotes;
  change: (next: RouteNotes) => void;
  launch: (id: string, origin: string) => void;
  disabled: boolean;
}) {
  const [key, , stops] = routes.find(([id]) => id === notes.route) ?? routes[0];
  const pending = stops.find(([id]) => notes.marks[id] === undefined && resolveDevDestination(id));
  const retry = stops.filter(([id]) => notes.marks[id] === "retry");
  const count = stops.filter(([id]) => notes.marks[id] === "ok").length;
  function start(id: string) {
    if (!resolveDevDestination(id)) return;
    if (!notes.visited.includes(id)) change({ ...notes, visited: [...notes.visited, id] });
    launch(id, "guided-route");
  }
  function mark(id: string, result: RouteNotes["marks"][string]) {
    const marks = { ...notes.marks };
    if (marks[id] === result) delete marks[id];
    else marks[id] = result;
    change({ ...notes, marks });
  }
  return <details className={styles.routes} open={notes.open} data-dev-guided
    onToggle={e => { if (notes.open !== e.currentTarget.open) change({ ...notes, open: e.currentTarget.open }); }}>
    <summary>Parcours guidés · {routes.length} séries d’essais</summary>
    <p>Chaque étape ouvre une scène temporaire indépendante. Reviens avec F8 ou Lieux et note ce que tu as observé. Ces notes sont effacées au rechargement et ne modifient ni la campagne ni le bilan de production.</p>
    <div className={styles.bar}>
      <label>Série
        <select value={key} disabled={disabled} data-route-select
          onChange={e => change({ ...notes, route: e.target.value })}>
          {routes.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
      <button type="button" className={styles.go} disabled={disabled || (!pending && !retry.length)}
        data-route-next onClick={() => { const next = pending ?? retry[0]; if (next) start(next[0]); }}>
        {pending ? stops.some(([id]) => notes.visited.includes(id)) ? "Poursuivre les essais" : "Tester le parcours complet"
          : retry.length ? "Revoir la première anomalie" : "Série terminée"}
      </button>
      <button type="button" disabled={disabled || !stops.some(([id]) => notes.visited.includes(id))}
        onClick={() => {
          const marks = { ...notes.marks };
          stops.forEach(([id]) => { delete marks[id]; });
          change({ ...notes, marks, visited: notes.visited.filter(id => !stops.some(([k]) => k === id)) });
        }} data-route-reset>Effacer cette série</button>
    </div>
    <div className={styles.count} role="status" data-route-count>
      <progress aria-label="Étapes jugées conformes" max={stops.length} value={count} />
      {count} / {stops.length} conformes · {retry.length} à revoir
    </div>
    <ol className={styles.list}>
      {stops.map(([id, goal], index) => {
        const destination = resolveDevDestination(id);
        const visited = notes.visited.includes(id);
        return <li key={id} data-route-stop={id}>
          <div><small>Étape {index + 1}</small><strong>{destination?.label ?? "Scène indisponible"}</strong>
            <p>{goal}</p></div>
          <div className={styles.actions}>
            <button type="button" data-route-open={id} disabled={disabled || !destination}
              onClick={() => start(id)}>{visited ? "Rejouer" : "Entrer"}</button>
            {visited && <>
              <button type="button" aria-pressed={notes.marks[id] === "ok"} onClick={() => mark(id, "ok")}>Conforme</button>
              <button type="button" className={styles.retry} aria-pressed={notes.marks[id] === "retry"} onClick={() => mark(id, "retry")}>À revoir</button>
            </>}
          </div>
        </li>;
      })}
    </ol>
  </details>;
}
