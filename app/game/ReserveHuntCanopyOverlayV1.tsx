import type { ReserveHuntDiveReadoutV1, ReserveHuntDiveFeedbackV1 } from "./systems/reserveHuntCanopyV1";
import { reserveSceneProjectV2, reserveSceneBoundsV2, type ReserveHuntSceneV2, type ReservePointV2 } from "./systems/reserveHuntWorldsV2";
import styles from "./ReserveHuntCanopyOverlayV1.module.css";

function projectedFootprint(scene: ReserveHuntSceneV2, center: ReservePointV2 & { z: number }, radius: number): string {
  if (scene.mode === "side") {
    const a = reserveSceneProjectV2(scene, { x: center.x - radius, y: center.y }, center.z);
    const b = reserveSceneProjectV2(scene, { x: center.x + radius, y: center.y }, center.z);
    return `M${a.x} ${a.y}L${b.x} ${b.y}`;
  }
  return Array.from({ length: 24 }, (_, index) => {
    const angle = index / 24 * Math.PI * 2 - Math.PI / 2;
    const point = reserveSceneProjectV2(scene, { x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius }, center.z);
    return `${index ? "L" : "M"}${point.x} ${point.y}`;
  }).join("") + "Z";
}

/** Player intent and its recorded impact only. The overlay never looks up an
 * enemy's live position: a locked landing point stays where it was committed. */
export default function ReserveHuntCanopyOverlayV1({ scene, player, z, readout, preview, feedback, tick, reducedMotion, expandedHabitat = false, viewScale = 1 }: {
  scene: ReserveHuntSceneV2; player: ReservePointV2; z: number;
  readout: ReserveHuntDiveReadoutV1; feedback: ReserveHuntDiveFeedbackV1 | null;
  tick: number; reducedMotion: boolean; preview: boolean; expandedHabitat?: boolean; viewScale?: number;
}) {
  if (!readout.enabled) return null;
  const bounds = reserveSceneBoundsV2(scene);
  const point = (preview || readout.locked) && readout.targetPoint?.sceneId === scene.id ? readout.targetPoint : null;
  const landing = point ? reserveSceneProjectV2(scene, point, point.z) : null;
  const origin = reserveSceneProjectV2(scene, player, z);
  const impact = feedback?.sceneId === scene.id && tick - feedback.tick >= 0 && tick - feedback.tick < 26 ? feedback : null;
  const impactPoint = impact ? reserveSceneProjectV2(scene, impact.point, impact.point.z) : null;
  const progress = Math.max(0, Math.min(1, readout.progress));
  return <svg className={styles.overlay} width={bounds.width} height={bounds.height} viewBox={`0 0 ${bounds.width} ${bounds.height}`} aria-hidden="true">
    {landing && <g data-reserve-dive-marker data-dive-locked={readout.locked} data-dive-point-x={point!.x} data-dive-point-y={point!.y}
      data-dive-point-z={point!.z} data-dive-ready={readout.canStart} data-dive-kind={readout.kind} data-dive-phase={readout.phase}
      className={readout.canStart || readout.locked ? styles.ready : styles.blocked}>
      {readout.phase !== "recover" && <path d={`M${origin.x} ${origin.y - 12}Q${(origin.x + landing.x) / 2} ${Math.min(origin.y, landing.y) - 30} ${landing.x} ${landing.y}`}
        className={styles.trajectory} strokeDasharray={readout.locked ? "4 6" : "3 11"} />}
      {expandedHabitat ? <path d={projectedFootprint(scene, point!, 39)} className={styles.footprint} data-footprint-mode={scene.mode} vectorEffect="non-scaling-stroke" />
        : <ellipse cx={landing.x} cy={landing.y} rx="39" ry="16" className={styles.footprint} />}
      <path d={`M${landing.x - 55} ${landing.y}h9m92 0h9m-55-26v7m0 38v7`} className={styles.reticle} />
      {readout.phase === "windup" && (expandedHabitat ? <path d={projectedFootprint(scene, point!, 48)} className={`${styles.preparation} ${styles.projectedPreparation}`}
        pathLength="100" strokeDasharray={`${reducedMotion ? 100 : Math.max(4, progress * 100)} 100`} vectorEffect="non-scaling-stroke" />
        : <ellipse cx={landing.x} cy={landing.y} rx="48" ry="21" className={styles.preparation}
          pathLength="100" strokeDasharray={`${reducedMotion ? 100 : Math.max(4, progress * 100)} 100`} />)}
      {!readout.locked && <text x={landing.x} y={landing.y + 38} textAnchor="middle" style={expandedHabitat ? { fontSize: 10 / Math.max(.25, viewScale) } : undefined}>{readout.canStart ? "RÉCEPTION POSSIBLE" : "RÉCEPTION IMPOSSIBLE"}</text>}
    </g>}
    {impact && impactPoint && <g className={`${styles.impact} ${impact.hit ? styles.connected : styles.missed}`} data-reserve-dive-impact={impact.kind}
      data-dive-hit={impact.hit} data-dive-outcome={impact.reason} opacity={reducedMotion ? .9 : 1 - (tick - impact.tick) / 28}>
      {expandedHabitat ? <path d={projectedFootprint(scene, impact.point, reducedMotion ? 48 : 25 + (tick - impact.tick) * 2.1)} data-impact-plane={scene.mode} vectorEffect="non-scaling-stroke" />
        : <ellipse cx={impactPoint.x} cy={impactPoint.y} rx={reducedMotion ? 48 : 25 + (tick - impact.tick) * 2.1}
          ry={reducedMotion ? 20 : 10 + (tick - impact.tick) * .8} />}
      {impact.hit ? <path d={`M${impactPoint.x - 17} ${impactPoint.y - 14}l9 5m16-5-7 6m-2-29v10m-29 17h9m30 0h9`} />
        : <path d={`m${impactPoint.x - 9} ${impactPoint.y - 6} 18 12m0-12-18 12`} />}
    </g>}
  </svg>;
}
