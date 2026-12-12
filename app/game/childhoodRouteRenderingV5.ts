import type { ChildhoodSceneV3 } from './systems/childhoodChaptersV3';
import type { ChildhoodFieldStateV5 } from './systems/childhoodFieldV5';
import { CHILDHOOD_FORKS_V5, childhoodForkBitV5, childhoodRouteHeightV5, childhoodRouteV5, childhoodRouteX_V5 } from './systems/childhoodRoutesV5';

/** Original exercise supports, drawn from the same route coordinates as the
 * movement rules. Actor drawings still come from the existing Youngling atlas. */
export function drawChildhoodRouteSupportsV5(ctx: CanvasRenderingContext2D, scene: ChildhoodSceneV3, field: ChildhoodFieldStateV5): void {
  const route = childhoodRouteV5(scene.clanId);
  const x = (station: number, lane = 1) => childhoodRouteX_V5(station, lane);
  const y = (station: number, lane = 1) => childhoodRouteHeightV5(scene, station, lane);
  ctx.save();
  for (const fork of CHILDHOOD_FORKS_V5) {
    const ready = Boolean(field.prepared & childhoodForkBitV5(fork));
    ctx.fillStyle = '#584b35'; ctx.strokeStyle = ready || !route.alternateNeedsPreparation ? '#a8bd87' : '#9d8b63'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x(fork, 0) - 12, y(fork, 0)); ctx.lineTo(x(fork) - 12, y(fork));
    ctx.lineTo(x(fork) + 12, y(fork) + 6); ctx.lineTo(x(fork, 0) + 12, y(fork, 0) + 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let step = 1; step < 5; step++) {
      const t = step / 5, px = x(fork, 0) + (x(fork) - x(fork, 0)) * t, py = y(fork, 0) + (y(fork) - y(fork, 0)) * t;
      ctx.beginPath(); ctx.moveTo(px - 10, py); ctx.lineTo(px + 10, py + 4); ctx.stroke();
    }
    const px = x(fork, 0) - (fork === 2 ? 31 : -31), py = y(fork, 0) - 10;
    ctx.fillStyle = ready ? '#d3e2ac' : '#b59668'; ctx.fillRect(px - 4, py - 21, 8, 21);
    ctx.strokeStyle = ready ? '#e4efbc' : '#a99068'; ctx.beginPath(); ctx.arc(px, py - 25, 8, 0, Math.PI * 2); ctx.stroke();
    if (route.material === 'lamp' && ready) {
      const light = ctx.createRadialGradient(px, py - 25, 1, px, py - 25, 96);
      light.addColorStop(0, '#f2d59477'); light.addColorStop(1, '#e6d19300'); ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(px, py - 25, 96, 0, Math.PI * 2); ctx.fill();
    }
    if (route.material === 'roots' && ready) {
      ctx.strokeStyle = '#c9cf91'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px + 10, py - 31); ctx.lineTo(px + 23, py + 10); ctx.stroke();
    }
  }
  ctx.lineWidth = route.material === 'roots' ? 13 : 7;
  ctx.strokeStyle = route.material === 'stone' || route.material === 'lamp' ? '#6d7165' : '#746342';
  ctx.beginPath(); ctx.moveTo(x(2), y(2) + 8);
  for (let station = 3; station <= 6; station++) ctx.lineTo(x(station), y(station) + 8);
  ctx.stroke();
  for (let station = 2; station <= 6; station++) {
    const px = x(station), py = y(station);
    ctx.fillStyle = route.material === 'stone' || route.material === 'lamp' ? '#656c62' : '#66573b';
    ctx.strokeStyle = '#afb88d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px - 36, py); ctx.lineTo(px + 36, py); ctx.lineTo(px + 31, py + 15); ctx.lineTo(px - 32, py + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (route.material === 'rope') {
      ctx.strokeStyle = '#a99b73'; ctx.beginPath(); ctx.moveTo(px - 31, py); ctx.lineTo(px - 31, py - 26); ctx.lineTo(px + 31, py - 26); ctx.lineTo(px + 31, py); ctx.stroke();
    }
  }
  if (route.material === 'shade' && field.prepared) {
    ctx.fillStyle = '#625847bb'; ctx.strokeStyle = '#b7a277'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x(3) - 24, y(3) - 131); ctx.lineTo(x(5) + 27, y(5) - 131);
    ctx.lineTo(x(5) + 13, y(5) - 112); ctx.lineTo(x(3) - 14, y(3) - 112); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const station of [3, 5]) { ctx.beginPath(); ctx.moveTo(x(station), y(station)); ctx.lineTo(x(station), y(station) - 130); ctx.stroke(); }
  }
  ctx.fillStyle = '#0c1715de'; ctx.fillRect(22, 87, 510, 34); ctx.fillStyle = '#d5dfbe'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${field.lane ? 'Voie haute' : 'Voie basse'} : ${field.lane ? route.alternate : route.main}`, 32, 109, 486);
  ctx.restore();
}
