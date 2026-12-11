import { earthPowerStatusesV1, earthPowerVisibilityV1, nearestEarthPowerControlV1,
  type EarthPowerBodyV1, type EarthPowerGridV1, type EarthPowerStateV1 } from './systems/earthPowerGridV1';

const images = new Map<string, HTMLImageElement>();
function spriteFor(path: string | undefined): HTMLImageElement | null {
  if (!path || typeof Image === 'undefined') return null;
  let image = images.get(path);
  if (!image) { image = new Image(); image.src = path; images.set(path, image); }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

/** World-coordinate fixtures. Light, screen and warning colors read the same graph as gameplay. */
export function drawEarthPowerGridV1(ctx: CanvasRenderingContext2D, grid: EarthPowerGridV1, state: EarthPowerStateV1,
  options: { cameraX: number; viewWidth: number; floorY: number; elapsed: number; reducedMotion: boolean; player: EarthPowerBodyV1;
    visionMode: string; layer: 'back' | 'front'; alarmActive?: boolean; activeHazardIds?: ReadonlySet<string> }): void {
  const statuses = earthPowerStatusesV1(grid, state);
  const left = options.cameraX - 240, right = options.cameraX + options.viewWidth + 240;
  ctx.save();
  if (options.layer === 'front') {
    // Keep silhouettes legible; thermal/EM filters do not inherit an optical blackout.
    if (options.visionMode === 'normal') for (const sector of grid.sectors) {
      const visibility = earthPowerVisibilityV1(grid, state, sector.x + sector.width / 2);
      if (visibility >= 1 || sector.x > right || sector.x + sector.width < left) continue;
      ctx.fillStyle = `rgba(2,5,14,${visibility === .7 ? .16 : .26})`;
      ctx.fillRect(sector.x, 0, sector.width, options.floorY + 28);
    }
    const near = nearestEarthPowerControlV1(grid, state, options.player);
    if (near) {
      const action = near.kind === 'door' ? 'OUVRIR MANUELLEMENT' : state.disabledIds.includes(near.id) ? 'RÉTABLIR' : 'COUPER';
      ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center';
      const label = `${action} [E]`, x = near.x + near.width / 2, y = near.y - 20;
      const width = ctx.measureText(label).width + 20;
      ctx.fillStyle = 'rgba(5,12,16,.9)'; ctx.fillRect(x - width / 2, y - 15, width, 23);
      ctx.fillStyle = '#e8e8d0'; ctx.fillText(label, x, y);
    }
    ctx.restore(); return;
  }
  for (const node of grid.nodes) {
    if (node.x > right || node.x + node.width < left) continue;
    const status = statuses.get(node.id)!;
    const color = status.supplied ? '#a7e8d1' : status.mode === 'emergency' ? '#ddb85c' : '#6e5d58';
    const { x, y, width: w, height: h } = node;
    const sprite = spriteFor(node.sprite);
    if (sprite) {
      const ratio = Math.min(w / sprite.naturalWidth, h / sprite.naturalHeight);
      const drawnWidth = sprite.naturalWidth * ratio, drawnHeight = sprite.naturalHeight * ratio;
      ctx.drawImage(sprite, x + (w - drawnWidth) / 2, y + h - drawnHeight, drawnWidth, drawnHeight);
      ctx.fillStyle = color; ctx.fillRect(x + w * .72, y + h * .22, 7, 7);
      continue;
    }
    ctx.strokeStyle = '#545f61'; ctx.lineWidth = 3;
    if (node.kind === 'light') {
      ctx.fillStyle = '#343b40'; ctx.fillRect(x + w / 2 - 3, y + 12, 6, h - 12);
      ctx.fillStyle = color; ctx.fillRect(x, y, w, 12);
      if (status.operational) {
        const glow = ctx.createRadialGradient(x + w / 2, y + 14, 6, x + w / 2, y + 70, 165);
        glow.addColorStop(0, status.supplied ? 'rgba(164,222,210,.16)' : 'rgba(222,177,70,.06)');
        glow.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = glow;
        ctx.fillRect(x - 165, y - 10, 330, 330);
      }
    } else if (node.kind === 'camera') {
      ctx.fillStyle = '#303d44'; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = color; ctx.fillRect(x + w - 9, y + 6, 6, h - 12);
      if (status.supplied && node.sensor && (!node.hazardIds?.length ||
          node.hazardIds.some(id => options.activeHazardIds?.has(id) ?? true))) {
        const sensor = node.sensor;
        ctx.fillStyle = 'rgba(126,193,204,.07)'; ctx.beginPath();
        ctx.moveTo(x + w / 2, y + h); ctx.lineTo(sensor.x + sensor.width, sensor.y + sensor.height);
        ctx.lineTo(sensor.x, sensor.y + sensor.height); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(126,193,204,.16)'; ctx.lineWidth = 1;
        ctx.strokeRect(sensor.x, sensor.y, sensor.width, sensor.height);
      }
    } else if (node.kind === 'alarm') {
      ctx.fillStyle = '#293038'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = status.supplied ? options.alarmActive ? '#dd7559' : '#719688' : '#48484b';
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    } else if (node.kind === 'door') {
      if (status.mode === 'manual') { ctx.fillStyle = '#e1b45e'; ctx.fillRect(x + w / 2 - 3, y + h / 2, 6, 22); }
    } else {
      ctx.fillStyle = '#263239'; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#111c23'; ctx.fillRect(x + 8, y + 11, w - 16, Math.min(32, h * .28));
      ctx.fillStyle = color; ctx.fillRect(x + 14, y + 17, Math.max(6, w - 28), 5);
      ctx.strokeStyle = '#596166';
      for (let n = 0; n < 4; n += 1) { ctx.beginPath(); ctx.moveTo(x + 10, y + h - 15 - n * 7); ctx.lineTo(x + w - 10, y + h - 15 - n * 7); ctx.stroke(); }
    }
  }
  ctx.restore();
}
