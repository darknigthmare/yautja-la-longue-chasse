import type { EarthDuelNetPresentationV7 } from './earthDuelNetGestureV7';
import { hunterNetFlightV7, projectHunterNetPointV7, type solveHunterNetThrowV7 } from './hunterNetThrowV7';

type NetRig = ReturnType<typeof solveHunterNetThrowV7>;
type Geometry = Parameters<typeof projectHunterNetPointV7>[1];

/** The existing capture mesh visual is articulated from the real hand socket.
 * This is a read-only campaign cue, not another weapon or a gameplay projectile. */
function Mesh({ x, y, width, height, angle = 0, opacity = 1 }: {
  x: number; y: number; width: number; height: number; angle?: number; opacity?: number;
}) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${width / 100} ${height / 100})`} opacity={opacity}
    fill="none" stroke="#d2b988" strokeWidth="1.15" strokeLinejoin="round" strokeLinecap="round">
    <path vectorEffect="non-scaling-stroke" d="M-48 -48 Q0 -53 48 -46 L44 48 Q0 43 -46 49 Z M-47 -25 L25 47 M-48 -46 L44 44 M-23 -50 L46 19 M3 -50 L47 -5 M28 -48 L48 -29 M-45 26 L-23 48 M-47 1 L0 46 M-45 48 L47 -44 M-46 22 L24 -49 M-47 -3 L-1 -51 M-48 -29 L-26 -50 M-22 47 L46 -20 M3 46 L45 6 M27 47 L44 31" />
    {[[-48, -48], [48, -46], [44, 48], [-46, 49]].map(([cx, cy], index) =>
      <circle key={index} cx={cx} cy={cy} r="2.3" fill="#b9aa89" stroke="#4d4738" vectorEffect="non-scaling-stroke" />)}
  </g>;
}

export default function EarthDuelCaptureNetV7({ presentation, rig, geometry, target }: {
  presentation: EarthDuelNetPresentationV7; rig: NetRig; geometry: Geometry;
  target: { x: number; bottom: number; width: number; height: number };
}) {
  if (!presentation.enabled) return null;
  const grip = projectHunterNetPointV7(rig.handGrip, geometry), rear = projectHunterNetPointV7(rig.rearGrip, geometry);
  const release = projectHunterNetPointV7(rig.releaseGrip, geometry);
  const flight = hunterNetFlightV7(release, target, rig.flightProgress);
  const scale = geometry.size / 256 * geometry.morphology.heightScale;
  return <g pointerEvents="none" aria-hidden="true" data-earth-duel-net-gesture="v7"
    data-earth-duel-net-phase={presentation.phase} data-earth-duel-net-event={presentation.event ?? 'none'}
    data-earth-duel-net-token={presentation.token} data-earth-duel-net-progress={presentation.progress}
    data-earth-duel-net-active={presentation.active} data-earth-duel-net-suspended={presentation.suspended}
    data-earth-duel-net-reduced-motion={presentation.reducedMotion}
    data-net-hand-grip={`${grip.x}:${grip.y}`} data-net-rear-grip={`${rear.x}:${rear.y}`}
    data-net-flight-progress={rig.flightProgress} data-net-held={rig.heldMesh}
    data-net-origin="campaign-capture-mesh">
    {rig.heldMesh && <g data-net-held-mesh="" transform={`translate(${grip.x} ${grip.y}) rotate(${rig.handAngle * 180 / Math.PI})`}>
      <path d={`M0 0 l${-7 * scale} ${7 * scale} l${8 * scale} ${8 * scale} l${9 * scale} ${-8 * scale} Z`}
        fill="#8c86623b" stroke="#d2b988" strokeWidth=".9" />
      <path d={`M0 0 l${1 * scale} ${15 * scale} m${-8 * scale} ${-8 * scale} l${17 * scale} 0`}
        fill="none" stroke="#d2b988" strokeWidth=".7" />
    </g>}
    {rig.heldMesh && <path data-net-retaining-line="" d={`M${rear.x} ${rear.y} Q${(rear.x + grip.x) / 2} ${Math.max(rear.y, grip.y) + 5} ${grip.x} ${grip.y}`}
      fill="none" stroke="#b6a879" strokeWidth=".8" />}
    {rig.flightVisible && <g data-net-in-flight="">
      <path d={`M${rear.x} ${rear.y} Q${(rear.x + flight.x) / 2} ${Math.min(149, flight.y + 32)} ${flight.x - flight.width * .42} ${flight.y + flight.height * .44}`}
        fill="none" stroke="#c5b88b" strokeWidth=".8" opacity={rig.flightOpacity * .7} />
      <Mesh {...flight} opacity={rig.flightOpacity} />
    </g>}
    {presentation.secured && rig.showTargetNet && !rig.flightVisible && <path data-net-secured-line=""
      d={`M${grip.x} ${grip.y} Q${(grip.x + target.x) / 2} 147 ${target.x - target.width * .46} ${target.bottom - 8}`}
      fill="none" stroke="#b6a879" strokeWidth=".8" />}
  </g>;
}
