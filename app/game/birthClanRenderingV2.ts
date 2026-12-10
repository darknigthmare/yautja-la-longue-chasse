import { nurseryClipFrame, type NurseryArtBank } from './nurseryRendering';
import { getSpriteContact, drawActorContactShadow } from './spriteContact';
import type { BirthOriginProfileV1, BirthPreludeViewV1 } from './systems/birthOriginsV1';

function drawChildhoodLamp(ctx: CanvasRenderingContext2D, x: number, y: number, lit: boolean): void {
  ctx.save(); ctx.fillStyle = '#302b21'; ctx.strokeStyle = '#c9aa69'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 7, y + 22); ctx.lineTo(x - 9, y); ctx.lineTo(x + 9, y); ctx.lineTo(x + 7, y + 22); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = lit ? '#ffdb7b' : '#6a644f'; ctx.beginPath(); ctx.ellipse(x, y + 11, 4, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}

/** The generated plate is scenery. Traversable supports, gates, signals and
 * collision cues are drawn from the same data used by the childhood reducer. */
export function drawBirthClanV2(ctx: CanvasRenderingContext2D, profile: BirthOriginProfileV1,
  run: BirthPreludeViewV1, bank: NurseryArtBank | null, backdrop: HTMLImageElement | null,
  visualX: number, walking: boolean, tick: number, reducedMotion: boolean): void {
  const clan = profile.clan;
  if (!clan) return;
  const x = (station: number) => 112 + station * 92;
  const height = (station: number) => clan.heights[Math.max(0, Math.min(8, station))];
  ctx.save(); ctx.clearRect(0, 0, 960, 540);
  const gradient = ctx.createLinearGradient(0, 0, 0, 540);
  gradient.addColorStop(0, clan.palette[0]); gradient.addColorStop(1, '#080d10');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 960, 540);
  if (backdrop) {
    const scale = Math.max(960 / backdrop.width, 540 / backdrop.height);
    ctx.drawImage(backdrop, (960 - backdrop.width * scale) / 2, (540 - backdrop.height * scale) / 2, backdrop.width * scale, backdrop.height * scale);
    ctx.fillStyle = '#050a0d44'; ctx.fillRect(0, 0, 960, 540);
  }
  // Stable backdrop silhouettes keep the scene playable if its plate cannot load.
  if (!backdrop) {
    ctx.fillStyle = clan.palette[1]; ctx.globalAlpha = .3;
    for (let i = 0; i < 7; i++) {
      const left = i * 165 - 80;
      if (clan.id === 'canopy' || clan.id === 'marsh') {
        ctx.fillRect(left + 54, 100 + i % 2 * 40, 20, 380);
        ctx.beginPath(); ctx.ellipse(left + 66, 145 + i % 2 * 40, 90, 100, -.15, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.moveTo(left, 480); ctx.lineTo(left + 90, 130 + i % 3 * 60); ctx.lineTo(left + 220, 480); ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  if (clan.id === 'marsh') {
    ctx.fillStyle = (run.weatherPhase ?? 0) > 1 ? '#3d8e9288' : '#2b747779';
    ctx.fillRect(0, (run.weatherPhase ?? 0) > 1 ? 432 : 459, 960, 108);
    ctx.strokeStyle = '#add8c788'; ctx.lineWidth = 2;
    for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(i * 103, 468 + i % 3 * 12); ctx.lineTo(i * 103 + 48, 468 + i % 3 * 12); ctx.stroke(); }
  }
  const open = !!run.prepared && (!clan.timed || (run.weatherPhase ?? 0) <= 1);
  for (let station = 0; station < 9; station++) {
    const y = height(station);
    const left = x(station) - (station === clan.gateX + 1 ? 26 : 46), right = x(station) + (station === clan.gateX ? 26 : 46);
    const wood = clan.id === 'canopy' || clan.id === 'marsh' || clan.id === 'crags';
    const material = ctx.createLinearGradient(0, y, 0, y + 32);
    material.addColorStop(0, wood ? '#65513a' : clan.palette[1]); material.addColorStop(1, wood ? '#241b13' : '#27221c');
    ctx.fillStyle = material;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.lineTo(right - 6, y + (wood ? 14 : 27)); ctx.lineTo(left + 8, y + (wood ? 17 : 30)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = clan.palette[2] + '99'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
    if (wood) {
      ctx.fillStyle = '#483c29'; ctx.fillRect(x(station) - 8, y + 13, 9, 82);
      ctx.strokeStyle = '#84724c'; ctx.lineWidth = 1;
      for (let plank = left + 10; plank < right; plank += 16) { ctx.beginPath(); ctx.moveTo(plank, y + 2); ctx.lineTo(plank - 2, y + 13); ctx.stroke(); }
    }
    if (!wood) { ctx.strokeStyle = '#17191877'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(left + 18, y + 3); ctx.lineTo(left + 25, y + 14); ctx.lineTo(left + 20, y + 23);
      ctx.moveTo(right - 23, y + 11); ctx.lineTo(right - 10, y + 18); ctx.stroke();
    }
    ctx.textAlign = 'center';
  }
  const gateLeft = x(clan.gateX) + 26, gateRight = x(clan.gateX + 1) - 26;
  ctx.fillStyle = open ? '#a8c797' : '#c16e4b';
  ctx.fillRect(gateLeft - 7, height(clan.gateX) - 30, 7, 30);
  ctx.fillRect(gateRight, height(clan.gateX + 1) - 30, 7, 30);
  if (run.prepared) {
    ctx.strokeStyle = clan.palette[2]; ctx.lineWidth = clan.id === 'canopy' || clan.id === 'crags' ? 4 : 9;
    ctx.beginPath(); ctx.moveTo(x(clan.gateX) - 15, height(clan.gateX) - 4); ctx.lineTo(x(clan.gateX + 1) + 15, height(clan.gateX + 1) - 4); ctx.stroke();
  }
  // The actual tool changes with the environment; no universal cross/box icon
  // stands in for a rope, cloth sail, valve, piton, lamp or mooring post.
  const fx = x(clan.featureX), fy = height(clan.featureX);
  ctx.lineWidth = 3; ctx.strokeStyle = run.prepared ? '#aaca9e' : '#d8b779';
  ctx.fillStyle = '#55442c';
  if (clan.id === 'canopy') {
    ctx.fillRect(fx - 8, fy - 58, 16, 58);
    ctx.strokeStyle = '#b7a179'; ctx.lineWidth = 3;
    for (let coil = 0; coil < 4; coil++) { ctx.beginPath(); ctx.ellipse(fx + 8, fy - 21 - coil * 4, 17, 8, -.3, 0, Math.PI * 2); ctx.stroke(); }
    ctx.strokeStyle = '#281c12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx - 3, fy - 50); ctx.lineTo(fx + 3, fy - 6); ctx.stroke();
  } else if (clan.id === 'arid') {
    ctx.fillRect(fx - 4, fy - 73, 8, 73); ctx.fillRect(fx + 35, fy - 53, 6, 53);
    ctx.fillStyle = run.prepared ? '#ad8561' : '#71533b';
    ctx.beginPath(); ctx.moveTo(fx, fy - 68); ctx.lineTo(fx + (run.prepared ? 39 : 12), fy - 52);
    ctx.lineTo(fx + (run.prepared ? 39 : 10), fy - 18); ctx.lineTo(fx, fy - 33); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d8b88b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(fx + 4, fy - 61); ctx.lineTo(fx + 31, fy - 48); ctx.stroke();
  } else if (clan.id === 'basalt') {
    ctx.strokeStyle = '#757a75'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(fx - 20, fy); ctx.lineTo(fx - 20, fy - 32); ctx.lineTo(fx + 21, fy - 32); ctx.lineTo(fx + 21, fy); ctx.stroke();
    ctx.strokeStyle = run.prepared ? '#a8c99a' : '#cda36c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(fx, fy - 33, 13, 0, Math.PI * 2); ctx.moveTo(fx - 12, fy - 33); ctx.lineTo(fx + 12, fy - 33); ctx.moveTo(fx, fy - 45); ctx.lineTo(fx, fy - 21); ctx.stroke();
    if (!run.prepared) { ctx.fillStyle = '#bccbd366'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x(4) + (i % 2 ? 10 : -10), 393 - i * 28, 17 + i * 5, 28, .2, 0, Math.PI * 2); ctx.fill(); } }
  } else if (clan.id === 'crags') {
    ctx.fillStyle = '#7b8885'; ctx.beginPath(); ctx.moveTo(fx - 9, fy); ctx.lineTo(fx - 4, fy - 36); ctx.lineTo(fx + 7, fy - 36); ctx.lineTo(fx + 9, fy); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c9c4a5'; ctx.beginPath(); ctx.ellipse(fx + 2, fy - 36, 10, 14, .2, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#9b8565'; ctx.beginPath(); ctx.moveTo(fx + 11, fy - 35); ctx.quadraticCurveTo(fx + 33, fy - 5, fx + 22, fy + 4); ctx.stroke();
  } else if (clan.id === 'cavern') {
    ctx.fillStyle = '#745637'; ctx.fillRect(fx - 17, fy - 13, 34, 13);
    if (!run.prepared) drawChildhoodLamp(ctx, fx, fy - 36, false);
    if (run.prepared) { const glow = ctx.createRadialGradient(x(visualX), 360, 12, x(visualX), 360, 160); glow.addColorStop(0, '#ffdc6b38'); glow.addColorStop(1, '#ffdc6b00'); ctx.fillStyle = glow; ctx.fillRect(0, 250, 960, 240); }
  } else {
    ctx.fillRect(fx - 7, fy - 46, 14, 46); ctx.fillStyle = '#8b7854'; ctx.fillRect(fx - 14, fy - 48, 28, 8);
    ctx.strokeStyle = '#b2a57a'; ctx.lineWidth = 2;
    for (let coil = 0; coil < 3; coil++) { ctx.beginPath(); ctx.ellipse(fx, fy - 18 - coil * 4, 12, 5, 0, 0, Math.PI * 2); ctx.stroke(); }
    if (run.prepared) { ctx.beginPath(); ctx.moveTo(fx + 8, fy - 18); ctx.lineTo(x(4) - 25, height(4)); ctx.stroke(); }
  }
  // The preparation point has a small signal, separate from the represented tool.
  ctx.fillStyle = run.prepared ? '#a8c99a' : '#f6cd7b'; ctx.beginPath(); ctx.arc(fx, fy - 82, 3, 0, Math.PI * 2); ctx.fill();
  if (clan.timed && (run.weatherPhase ?? 0) > 1 && clan.id !== 'marsh') {
    ctx.strokeStyle = clan.id === 'arid' ? '#e5b97788' : '#d0e6ea88'; ctx.lineWidth = 2;
    const shift = reducedMotion ? 0 : (tick * .9) % 70;
    for (let i = 0; i < 12; i++) { const y = 290 + i * 10; ctx.beginPath(); ctx.moveTo(320 + i % 4 * 90 + shift, y); ctx.lineTo(360 + i % 4 * 90 + shift, y - 4); ctx.stroke(); }
  }
  const approach = run.choice === null ? null : profile.approaches[run.choice];
  approach?.stations.forEach((station, index) => {
    const y = height(station);
    ctx.fillStyle = index < run.step ? '#7ea78d' : index === run.step ? '#ffcf7e' : '#9d8c76';
    ctx.fillRect(x(station) - 25, y + 39, 50, 4); ctx.font = 'bold 16px sans-serif'; ctx.fillText(String(index + 1), x(station), y + 62);
  });
  const actor = bank?.manifest.actors.player[run.facing === 1 ? 'right' : 'left'];
  const image = actor && bank?.images.get(actor.src);
  if (actor && image) {
    const clip = actor.clips[walking && !reducedMotion ? 'walk' : 'idle'];
    const frame = nurseryClipFrame(clip, reducedMotion ? 0 : Math.floor(tick));
    const scale = 116 / actor.bodyHeight, base = Math.floor(visualX), fraction = visualX - base;
    const floor = height(base) * (1 - fraction) + height(Math.min(8, base + 1)) * fraction;
    const contact = getSpriteContact(image, frame.rect, frame.pivot[1]);
    drawActorContactShadow(ctx, x(visualX), floor, 18, 0);
    const actorLeft = x(visualX) - frame.pivot[0] * scale, actorTop = floor - (frame.pivot[1] - (contact?.offsetY ?? 0)) * scale;
    ctx.drawImage(image, ...frame.rect, actorLeft, actorTop, frame.rect[2] * scale, frame.rect[3] * scale);
    if (clan.id === 'cavern' && run.prepared) drawChildhoodLamp(ctx, actorLeft + frame.handAnchor[0] * scale, actorTop + frame.handAnchor[1] * scale, true);
  }
  ctx.fillStyle = '#06100edc'; ctx.fillRect(18, 18, 924, 44);
  ctx.textAlign = 'left'; ctx.font = 'bold 18px sans-serif'; ctx.fillStyle = clan.palette[2]; ctx.fillText(clan.name + ' · ' + clan.place, 32, 46);
  ctx.fillStyle = '#06100edc'; ctx.fillRect(18, 490, 924, 36);
  ctx.font = '15px sans-serif'; ctx.fillStyle = open ? '#cce4bd' : '#ffd5b0';
  ctx.fillText(run.prepared ? clan.timed ? clan.cycle[run.weatherPhase ?? 0] : clan.prepared : `Appui marqué : ${clan.preparation}`, 32, 513);
  ctx.restore();
}
