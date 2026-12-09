"use client";

import type { ReserveHuntFieldV1 } from "./systems/reserveHuntSimulationV1";
import { reserveSceneRouteV2, type ReserveHuntWorldV2, type ReserveHuntSceneV2 } from "./systems/reserveHuntWorldsV2";
import { reserveHuntSupportEvacuatingV1 } from "./systems/reserveHuntRescueV1";
import styles from "./ReserveHuntTacticalMapV2.module.css";

const MODE = { isometric: "Traque et orientation", side: "Passage vertical · à pied", belt: "Combat en profondeur" } as const;
interface Props {
  field: ReserveHuntFieldV1;
  world: ReserveHuntWorldV2;
  destinationSceneId: string | null;
  onDestination(sceneId: string | null): void;
}
function twoLines(name: string): string[] {
  const words = name.split(" "), lines = [""];
  for (const word of words) {
    if (lines[lines.length - 1].length + word.length > 18 && lines.length === 1) lines.push(word);
    else lines[lines.length - 1] += `${lines[lines.length - 1] ? " " : ""}${word}`;
  }
  return lines;
}

/** Strategic navigation only. A chosen cap identifies a physical next entrance;
 * neither an actor location nor a campaign command is changed by this map. */
export default function ReserveHuntTacticalMapV2({ field, world, destinationSceneId, onDestination }: Props) {
  const h = field.hybrid!, allResolved = field.prey.every(prey => ["captured", "dead", "escaped"].includes(prey.status));
  const destination = destinationSceneId ?? (allResolved ? world.extraction.sceneId : null);
  const path = destination ? reserveSceneRouteV2(world, h.sceneId, destination, field.player.mounted) : null;
  const minX = Math.min(...world.scenes.map(scene => scene.map.x)), maxX = Math.max(...world.scenes.map(scene => scene.map.x));
  const minY = Math.min(...world.scenes.map(scene => scene.map.y)), maxY = Math.max(...world.scenes.map(scene => scene.map.y));
  const at = (scene: ReserveHuntSceneV2) => ({ x: 82 + (scene.map.x - minX) / Math.max(1, maxX - minX) * 476,
    y: 42 + (scene.map.y - minY) / Math.max(1, maxY - minY) * 175 });
  const onPath = (a: string, b: string) => !!path?.some((id, index) => id === a && path[index + 1] === b || id === b && path[index + 1] === a);
  const selected = world.scenes.find(scene => scene.id === destination);
  return <section className={styles.map} aria-label={`Carte tactique de ${world.name}`} data-reserve-tactical-map data-map-destination={destination ?? "explore"}>
    <div className={styles.summary}><div><span>RELEVÉ DU TERRITOIRE</span><h4>{world.name}</h4></div><p>{h.visitedSceneIds.length}/{world.scenes.length} secteurs reconnus · {field.player.mounted ? "Itinéraire de monture" : "Déplacement à pied"}</p></div>
    <svg className={styles.graph} viewBox="0 0 640 270" role="img" aria-label="Secteurs nommés, position actuelle, passages à pied, voies larges et route choisie">
      {world.scenes.flatMap(scene => scene.portals.filter(portal => scene.id < portal.targetSceneId).map(portal => {
        const a = at(scene), b = at(world.scenes.find(candidate => candidate.id === portal.targetSceneId)!);
        return <path key={portal.id} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} fill="none" stroke={onPath(scene.id, portal.targetSceneId) ? "#e2cb94" : "#4e6b5b"}
          strokeWidth={onPath(scene.id, portal.targetSceneId) ? 3 : 1.5} strokeDasharray={portal.clearance === "footOnly" ? "5 6" : undefined} />;
      }))}
      {world.scenes.map((scene, index) => {
        const point = at(scene), current = scene.id === h.sceneId, visited = h.visitedSceneIds.includes(scene.id), goal = scene.id === destination;
        return <g key={scene.id} transform={`translate(${point.x},${point.y})`} data-map-scene={scene.id} data-map-current={current}>
          <title>{`${scene.name} · ${MODE[scene.mode]}${current ? " · Vous êtes ici" : ""}`}</title>
          <circle r={current ? 13 : 10} fill={current ? "#d2c68e" : goal ? "#5c5032" : visited ? "#304c38" : "#11261c"} stroke={goal || current ? "#efdba0" : "#8ba08a"} strokeWidth={current ? 2 : 1} />
          <text y="3.5" textAnchor="middle" fill={current ? "#101d14" : "#d4ddc4"} fontSize="10" fontWeight="600">{index + 1}</text>
          {twoLines(scene.name).map((line, n) => <text key={line} y={28 + n * 13} textAnchor="middle" fill={current ? "#eadbb2" : "#c2d0ba"} fontSize="11">{line}</text>)}
          {scene.id === world.entrySceneId && <text y="-21" textAnchor="middle" fill="#9fd3c2" fontSize="9">VAISSEAU</text>}
          {current && <path d="M-18 0h-5m41 0h5M0-18v-5" stroke="#e8d9a8" strokeWidth="1.5" />}
        </g>;
      })}
    </svg>
    <div className={styles.legend}><span><i />Voie large</span><span><i className={styles.foot} />Passage à pied</span><span><i className={styles.route} />Cap choisi</span></div>
    <div className={styles.cap} role="status" data-reserve-route-status={destination && !path ? "unreachable-mounted" : destination === h.sceneId ? "reached" : destination ? "route" : "explore"}>
      <span>{selected ? `Cap · ${selected.name}` : "Cap · Poursuivre la reconnaissance"}</span>
      <p>{destination && !path ? "Ce secteur exige un passage à pied. Descends de ta monture pour emprunter cette route."
        : destination === h.sceneId ? destination === world.entrySceneId ? "Tu es dans le secteur du vaisseau. Rejoins son point de retour pour rappeler le groupe." : "Tu as atteint ce secteur. Choisis la suite du trajet quand tu es prêt."
        : selected ? `${Math.max(0, (path?.length ?? 1) - 1)} liaison${(path?.length ?? 1) > 2 ? "s" : ""} physique${(path?.length ?? 1) > 2 ? "s" : ""} à franchir. Le cap mène à la prochaine entrée du terrain.`
        : "Les traces perçues restent dans le terrain. Choisir un cap ne révèle pas les positions des proies."}</p>
    </div>
    <div className={styles.quick}><button type="button" onClick={() => onDestination(world.entrySceneId)} data-map-return>Cap sur le vaisseau</button><button type="button" onClick={() => onDestination(null)} data-map-explore>Reprendre la reconnaissance</button></div>
    <ol className={styles.sectors}>
      {world.scenes.map((scene, index) => <li key={scene.id}><button type="button" aria-pressed={destination === scene.id} onClick={() => onDestination(scene.id)} data-map-cap={scene.id}>
        <b>{String(index + 1).padStart(2, "0")}</b><span><strong>{scene.name}</strong><small>{MODE[scene.mode]}{scene.id === h.sceneId ? " · Position actuelle" : h.visitedSceneIds.includes(scene.id) ? " · Reconnu" : " · À reconnaître"}</small></span><i aria-hidden="true">{destination === scene.id ? "◆" : "›"}</i>
      </button></li>)}
    </ol>
    {field.supports.length > 0 && <div className={styles.squad} aria-label="Position du groupe de chasse"><h4>Signaux du groupe</h4>{field.supports.map(actor => {
      const actorScene = world.scenes.find(scene => scene.id === h.actors[actor.id]?.sceneId);
      const evacuating = reserveHuntSupportEvacuatingV1(field, actor.id);
      return <div key={actor.id} data-map-support={actor.id} data-support-rescue={actor.status === "down" && h.rescue ? "needed" : evacuating ? "evacuating" : "none"}>
        <strong>{actor.name}</strong><span>{actor.status === "extracted" ? "À bord" : actor.status === "down" ? h.rescue ? "Secours nécessaire" : "À terre" : evacuating ? "Rejoint la navette" : actor.status === "descending" ? "En descente" : h.order === "hold" && field.phase !== "extraction" ? "Tient sa position" : "Sur le terrain"}</span><small>{actorScene?.name}</small><meter min={0} max={actor.maxHealth} value={actor.hp} aria-label={`Intégrité de ${actor.name}`} />
        {actor.status === "down" && h.rescue && actorScene && <button type="button" className={styles.rescueCap} onClick={() => onDestination(actorScene.id)} data-map-rescue={actor.id}>Rejoindre {actor.name}<span>{actorScene.id === h.sceneId ? "Dans ce secteur" : "Cap sur son secteur"}</span></button>}
      </div>;
    })}</div>}
  </section>;
}
