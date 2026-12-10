"use client";

import Image from "next/image";
import { useId } from "react";
import { reserveHuntWorldV2, reserveSceneRouteV2, type ReserveSceneModeV2 } from "./systems/reserveHuntWorldsV2";
import styles from "./ReserveHuntTerrainMapV2.module.css";

const MODES: Record<ReserveSceneModeV2, { short: string; label: string; color: string }> = {
  isometric: { short: "ISO", label: "Traque isométrique", color: "#b6efaf" },
  side: { short: "2D", label: "Traversée latérale", color: "#8fd4da" },
  belt: { short: "PROF.", label: "Combat en profondeur", color: "#e9aa81" },
};

/** Planning shows the same connected sectors and mount clearances as gameplay.
 * These coordinates are a strategic diagram; they never move a field actor. */
export default function ReserveHuntTerrainMapV2({ worldId, dropZoneId, mounted, wild }: {
  worldId: string; dropZoneId: string; mounted: boolean; wild: boolean;
}) {
  const titleId = useId(), descriptionId = useId();
  const world = reserveHuntWorldV2(worldId);
  if (!world) return null;
  const selected = world.dropZones.find(zone => zone.id === dropZoneId) ?? world.dropZones[0];
  const selectedScene = world.scenes.find(scene => scene.id === selected.sceneId)!;
  const route = reserveSceneRouteV2(world, world.entrySceneId, selected.sceneId, mounted);
  const minX = Math.min(...world.scenes.map(scene => scene.map.x)), maxX = Math.max(...world.scenes.map(scene => scene.map.x));
  const minY = Math.min(...world.scenes.map(scene => scene.map.y)), maxY = Math.max(...world.scenes.map(scene => scene.map.y));
  const points = Object.fromEntries(world.scenes.map(scene => [scene.id, {
    x: 100 + (scene.map.x - minX) / Math.max(1, maxX - minX) * 560,
    y: 80 + (scene.map.y - minY) / Math.max(1, maxY - minY) * 235,
  }]));
  const edges = world.scenes.flatMap(scene => scene.portals.filter(portal => scene.id < portal.targetSceneId).map(portal => ({
    from: scene.id, to: portal.targetSceneId, foot: portal.clearance === 'footOnly',
    active: !!route?.some((id, i) => i > 0 && (id === scene.id && route[i - 1] === portal.targetSceneId || id === portal.targetSceneId && route[i - 1] === scene.id)),
  })));
  return <section className={styles.terrain} aria-label={`Territoire de ${world.name}`} data-reserve-terrain-v2={world.id}>
    <header className={styles.heading}><div><p>RECONNAISSANCE ORBITALE</p><h3>Un territoire, plusieurs approches.</h3></div><span>{world.scenes.length} secteurs reliés</span></header>
    <div className={styles.map}>
      <Image unoptimized src={world.scenes[0].background} alt="" fill sizes="(max-width: 700px) 100vw, 760px" className={styles.backdrop} />
      <svg viewBox="0 0 760 395" role="img" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <title id={titleId}>{world.name} : réseau des passages et secteur de {wild ? 'prospection' : 'largage'}.</title>
        <desc id={descriptionId}>Départ et retour dans {world.scenes.find(scene => scene.id === world.entrySceneId)?.name}. {selected.label} : {selectedScene.name}. Les lignes pointillées indiquent les passages à pied. {mounted ? 'L’itinéraire surligné emprunte les accès larges pour ta monture.' : 'L’itinéraire surligné rejoint le secteur choisi.'} Chaque entrée se franchit sur le terrain.</desc>
        {[80, 155, 230, 305].map(y => <path key={y} d={`M35 ${y}H725`} stroke="#b6efaf0b" />)}
        {[100, 240, 380, 520, 660].map(x => <path key={x} d={`M${x} 30V365`} stroke="#b6efaf0b" />)}
        {edges.map(edge => <g key={`${edge.from}:${edge.to}`}>
          {edge.active && <path d={`M${points[edge.from].x} ${points[edge.from].y}L${points[edge.to].x} ${points[edge.to].y}`} stroke="#e8ba7212" strokeWidth="11" fill="none" />}
          <path d={`M${points[edge.from].x} ${points[edge.from].y}L${points[edge.to].x} ${points[edge.to].y}`} stroke={edge.active ? '#e8ba72' : '#9eb6a35c'} strokeWidth={edge.active ? 2 : 1.4} strokeDasharray={edge.foot ? '5 7' : undefined} fill="none" />
        </g>)}
        {world.scenes.map((scene, index) => {
          const point = points[scene.id], mode = MODES[scene.mode];
          const isDrop = selected.sceneId === scene.id, isEntry = world.entrySceneId === scene.id, isEscape = world.escape.sceneId === scene.id;
          return <g key={scene.id} data-reserve-map-scene={scene.id}>
            <title>{scene.name} — {mode.label}. {scene.subtitle} {scene.landmark}</title>
            {isDrop && <circle cx={point.x} cy={point.y} r="27" fill="#e8ba7211" stroke="#e8ba7270" strokeDasharray="3 4" />}
            <path d={`M${point.x} ${point.y - 16}l18 16-18 16-18-16Z`} fill="#0a1815" stroke={isDrop ? '#e8ba72' : mode.color} strokeWidth="1.7" />
            <text x={point.x} y={point.y + 4} textAnchor="middle" fill={isDrop ? '#e8ba72' : mode.color} fontSize="10" fontFamily="monospace">0{index + 1}</text>
            <text x={point.x} y={point.y - 31} textAnchor="middle" fill={isDrop ? '#e8ba72' : isEscape ? '#ef8b79' : '#a6c2af'} fontSize="9" letterSpacing="1.3">{isDrop ? wild ? 'PISTE LOCALE' : 'LARGAGE' : isEntry ? 'DÉPART / RETOUR' : isEscape ? 'ISSUE D’ÉVASION' : mode.short}</text>
            <text x={point.x} y={point.y + 37} textAnchor="middle" fill="#dfebdc" fontSize="11">{scene.name.length > 27 ? scene.name.slice(0, 25) + '…' : scene.name}</text>
          </g>;
        })}
        <text x="33" y="378" fill="#8da590" fontSize="9" letterSpacing="1.4">CARTE DES PASSAGES</text>
        <text x="725" y="378" textAnchor="end" fill="#8da590" fontSize="9">{mounted ? 'ITINÉRAIRE MONTABLE' : 'ITINÉRAIRE À PIED'}</text>
      </svg>
    </div>
    <div className={styles.legend}>
      {Object.entries(MODES).map(([id, mode]) => <span key={id}><i style={{ backgroundColor: mode.color }} />{mode.label}</span>)}
      <span><i className={styles.footLine} />Passage à pied</span>
    </div>
    <div className={styles.brief}>
      <div><p>{wild ? 'PISTE CHOISIE' : 'PROIES LARGUÉES DANS'}</p><strong>{selectedScene.name}</strong><span>{selectedScene.landmark}</span></div>
      <div><p>{mounted ? 'APPROCHE AVEC MONTURE' : 'APPROCHE CONSEILLÉE'}</p><strong>{route ? `${Math.max(0, route.length - 1)} passage${route.length === 2 ? '' : 's'} depuis la navette` : 'Dernière approche à pied'}</strong><span>{mounted ? 'Les accès larges permettent le contournement des corniches.' : 'Les corniches offrent des raccourcis ; les voies basses laissent plus d’espace.'}</span></div>
    </div>
    <details className={styles.details}><summary>Reconnaître les secteurs et leurs repères</summary><ol>
      {world.scenes.map(scene => <li key={scene.id}><div><strong>{scene.name}</strong><span>{MODES[scene.mode].label}</span></div><p>{scene.subtitle}</p><small>{scene.landmark}</small></li>)}
    </ol></details>
  </section>;
}
