import { TRIAD_SIGNALS } from "./triadRoleSignals";
import { trainingYouthArtV214 } from './trainingActorArtV214';
import type { TrainingArchetypeKeyV214 } from './trainingArchetypesV214';
import { TEMPLE_MODULAR_ATLAS_V70, drawTempleModuleV70 } from './templeModularArtV70';
import { loadYouthArt, youthClipFrame, type YouthArtBank, type YouthArtPose, type YouthPropSprite } from './youthTrainingRendering';
import { getSpriteContact, drawActorContactShadow } from './spriteContact';
import { SOLO_V90_POSTS, SOLO_V90_WORLD_WIDTH, SOLO_V92_EVASION, soloV90Objective, soloV90ObservationPostReady, soloV90CompanionTarget, soloV90AcceptedPlan, soloV90PartnerActivity, soloV90PartnerActivities, soloV90SupportIndex, soloV90RehearsalPending, SOLO_V90_ACTIVITY_TICKS, SOLO_V90_REHEARSAL, type SoloV90State } from './systems/firstHuntSoloV90';
export const TRAINING_DRONE_V90 = '/game/sprites/v7/enemies/flora-other/xeno-drone-sheet.png';
export async function loadTrainingArtV90(trainingKey?: TrainingArchetypeKeyV214): Promise<YouthArtBank> {
  const bank = await loadYouthArt(trainingYouthArtV214(trainingKey)), images = new Map(bank.images);
  await Promise.all([TEMPLE_MODULAR_ATLAS_V70.src, TRAINING_DRONE_V90].map(src => new Promise<void>((resolve, reject) => {
    const image = new Image(); image.onload = () => { images.set(src, image); resolve(); };
    image.onerror = () => reject(new Error('Image native de l’entraînement indisponible : ' + src)); image.src = src;
  })));
  await Promise.all(TRIAD_SIGNALS.map(({ src }) => new Promise<void>(resolve => {
    const image = new Image();
    image.onload = () => { images.set(src, image); resolve(); };
    image.onerror = () => resolve();
    image.src = src;
  })));
  return { ...bank, images };
}
/** Portrait keeps native scale and shows the distant demonstration directly.
 * This changes framing only: no actor, physics, receipt or progress is moved. */
export function soloV90CameraFrame(s: SoloV90State, width: number) {
  const remote = soloV90ObservationPostReady(s);
  return { remote, x: Math.max(0, Math.min(SOLO_V90_WORLD_WIDTH - width, remote ? s.drone.x - width / 2 : s.player.x - width * .45)) };
}
/** HUD waypoint projected from the actual objective and camera, not a new
 * teleport/extraction target. Portrait routes keep a visible direction. */
export function soloV92RouteMarker(s: SoloV90State, width: number) {
  const camera = soloV90CameraFrame(s, width), goal = soloV90Objective(s), nativeX = goal.targetX - camera.x;
  return { x: Math.max(28, Math.min(width - 28, nativeX)), direction: nativeX < 28 ? -1 as const : nativeX > width - 28 ? 1 as const : 0 as const,
    distance: Math.round(Math.abs(goal.targetX - s.player.x)), title: goal.title, visible: !camera.remote && s.phase !== 'combat' && s.phase !== 'complete' };
}
/** Sources remain untouched. Player/partners use the independently authored
 * left/right cells; the drone keeps its native left-facing guard, never flips. */
export function drawFirstHuntSoloV90(ctx: CanvasRenderingContext2D, s: SoloV90State, bank: YouthArtBank | null, reducedMotion: boolean) {
  const width = ctx.canvas.width;
  ctx.save(); ctx.clearRect(0, 0, width, 540); ctx.fillStyle = '#101416'; ctx.fillRect(0, 0, width, 540);
  if (!bank) { ctx.restore(); return; }
  const { images, manifest } = bank, frame = soloV90CameraFrame(s, width), camera = frame.x;
  const backdrop = images.get(manifest.scenes.dojo.src)!, ground = 733, scale = 430 / ground;
  ctx.drawImage(backdrop, -Math.min(camera * .065, Math.max(0, backdrop.width * scale - width)), 0, backdrop.width * scale, backdrop.height * scale);
  ctx.drawImage(backdrop, 0, ground, backdrop.width, backdrop.height - ground, 0, 430, width, 110);
  ctx.fillStyle = '#0710198c'; ctx.fillRect(0, 0, width, 430);
  const native = images.get(TEMPLE_MODULAR_ATLAS_V70.src)!;
  ctx.save(); ctx.translate(-camera * .35, 0);
  for (let x = 30; x < 2100; x += 370) drawTempleModuleV70(ctx, native, 'pillar', x, 430, 420);
  ctx.restore(); ctx.translate(-camera, 0);
  const drawSignal = (index: number, x: number, y: number) => {
    const image = images.get(TRIAD_SIGNALS[index].src);
    if (image) ctx.drawImage(image, x - 14, y - 14, 28, 28);
  };
  const prop = (p: YouthPropSprite, x: number, y: number, h: number) => { const k = h / p.rect[3]; ctx.drawImage(images.get(p.src)!, ...p.rect, x - p.pivot[0] * k, y - p.pivot[1] * k, p.rect[2] * k, h); };
  const text = (label: string, x: number, y: number, color = '#eed4a7', size = 12) => { ctx.fillStyle = color; ctx.font = `bold ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(label, x, y); };
  for (const x of [35, 1150, 1470, 1830, 2120, 3400]) drawTempleModuleV70(ctx, native, 'pillar', x, 430, 350);
  for (const x of [400, 1500, 1950]) { ctx.save(); ctx.globalAlpha = .7; drawTempleModuleV70(ctx, native, 'arch', x, 430, 310); ctx.restore(); }
  prop(manifest.props.brazier, 270, 430, 60); prop(manifest.props.brazier, 1050, 430, 60);
  prop(manifest.props.bladeRack, 780, 430, 110); text('RÂTELIER DE PRÊT · OUTILS MÉCANIQUES', 780, 280, '#c5b18c', 11);
  text('GALERIE DE PRÉPARATION', 1690, 185, '#b7c6c3', 15);
  const activity = soloV90PartnerActivity(s), partners = soloV90PartnerActivities(s);
  if (s.phase === 'assemble' && s.partnerObservations) {
    for (const station of partners) {
      const x = station.x - 24, progress = station.id === activity?.id ? s.scan : 0;
      const completed = s.partnerObservations[station.id] !== undefined;
      const color = completed ? '#9bd8a7' : '#e7bc6c';
      text(station.title, station.x, 275, color);
      prop(manifest.props.marker, x, 430, 28);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      if (station.id === 'saar' || station.id === 'tov') {
        ctx.strokeRect(x - 26, 377, 41, 29);
        const lift = Math.min(14, 14 * progress / SOLO_V90_ACTIVITY_TICKS);
        ctx.fillStyle = color;
        ctx.fillRect(x - 21, 390 - lift, 30, 7);
      } else {
        for (let index = 0; index < 3; index++) {
          ctx.fillStyle = completed || progress > index * 20 ? color : '#77786a';
          ctx.fillRect(x - 24 + index * 10, 423 - index * 2, 7, 3);
        }
      }
    }
  }
  if (soloV90RehearsalPending(s) || s.phase === 'assemble' && s.formationRehearsedAt !== undefined) {
    const { x, ticks, partners } = SOLO_V90_REHEARSAL;
    const progress = s.formationRehearsedAt !== undefined ? ticks : s.scan;
    prop(manifest.props.marker, x, 430, 28);
    text('RÉPÉTITION DES TROIS SIGNAUX', x, 314, '#d4b777', 11);
    const plan = s.formationPlan ?? (soloV90AcceptedPlan(s) === 'preference' ? 'complementary' : 'preference');
    const points = plan === 'preference' ? [partners[0], partners[1], x] : [partners[1], partners[0], x];
    const complete = Math.floor(progress * 3 / ticks);
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      ctx.save();
      ctx.globalAlpha = complete > i ? 1 : .55;
      drawSignal(i, point, 392);
      ctx.restore();
      ctx.fillStyle = complete > i ? TRIAD_SIGNALS[i].color : '#65726d';
      ctx.fillRect(point - 9, 411, 18, 4);
    }
    if (complete === 3) {
      ctx.strokeStyle = '#e5cb95'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(partners[0], 419); ctx.lineTo(partners[1], 419); ctx.stroke();
    }
  }
  [2220, ...SOLO_V90_POSTS, 2590].forEach(x => { prop(manifest.props.marker, x, 430, 28); ctx.strokeStyle = '#cead69'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 25, 432); ctx.lineTo(x + 25, 432); ctx.stroke(); });
  const swapsRoles = s.formationPlan === 'complementary';
  for (const [index, station] of [SOLO_V90_POSTS[0], SOLO_V90_POSTS[1], 2590].entries()) drawSignal(index, station, 251);
  text('REPLI', 2220, 320, '#c5b18c', 11);
  text(partners[swapsRoles ? 1 : 0].name.toUpperCase() + ' · APPROCHE', 2360, 276, '#e7bc6c', 11);
  text('FRAPPE', 2590, 276, '#f2a092', 11);
  text(partners[swapsRoles ? 0 : 1].name.toUpperCase() + ' · OUVERTURE', 2800, 276, '#a1e8ed', 11);
  text('COMBAT DE SEUIL · ENTRAÎNEMENT AVANT LE RITE', 2890, 80, '#f0d9a9', 14);
  if (s.acid.ttl > 0) { ctx.fillStyle = '#cce06d55'; ctx.beginPath(); ctx.ellipse(s.acid.x, 428, 42, 8, 0, 0, Math.PI * 2); ctx.fill(); text('ACIDE', s.acid.x, 405, '#dbea95', 10); }
  const d = s.drone, image = images.get(TRAINING_DRONE_V90)!, cell = image.width / 6;
  const index = d.mode === 'dead' ? 5 : d.mode === 'recover' ? 4 : d.mode === 'lunge' ? 2 + Math.floor(d.age / 6) % 2 : d.mode === 'telegraph' ? 1 : 0;
  const rect = [cell * index, 0, cell, image.height] as const, k = 130 / (image.height - 8), pivot = image.height - 3, contact = getSpriteContact(image, rect, pivot);
  drawActorContactShadow(ctx, d.x, 430, 25, 0); ctx.drawImage(image, ...rect, d.x - cell * k / 2, 430 - (pivot - (contact?.offsetY ?? 0)) * k, cell * k, image.height * k);
  text(d.mode === 'telegraph' ? 'CHARGE ANNONCÉE' : d.mode === 'dead' ? 'DRONE NEUTRALISÉ' : `DRONE ${d.hp}/8`, d.x, 250, d.mode === 'telegraph' ? '#ffa37a' : '#cfd6c5');
  const actor = (kind: 'player' | 'rival', x: number, y: number, facing: -1 | 1, h: number, pose: YouthArtPose, label?: string, poseTick = s.tick) => {
    const atlas = manifest.actors[kind][facing === 1 ? 'right' : 'left'], frame = youthClipFrame(atlas.clips[pose], reducedMotion && pose === 'idle' ? 0 : poseTick);
    const source = images.get(atlas.src)!, scale = h / atlas.bodyHeight, contact = getSpriteContact(source, frame.rect, frame.pivot[1]);
    drawActorContactShadow(ctx, x, 430, 15, 430 - y); ctx.drawImage(source, ...frame.rect, x - frame.pivot[0] * scale, y - (frame.pivot[1] - (contact?.offsetY ?? 0)) * scale, frame.rect[2] * scale, frame.rect[3] * scale);
    if (label) text(label, x, y - h - 12, '#d0c9b1', 11);
  };
  actor('rival', 160, 430, 1, 145, 'idle', 'VÉTÉRAN');
  s.companions.forEach((c, i) => {
    const target = soloV90CompanionTarget(s, i), station = partners[i];
    const mechanism = station.id === 'saar' || station.id === 'tov';
    const pose = Math.abs(c.x - target) > 3 ? 'walk' : activity?.id === station.id && s.scan > 0 && mechanism ? 'blade' : 'idle';
    actor(station.id === 'tov' ? 'player' : 'rival', c.x, 430, target < c.x ? -1 : 1,
      station.id === 'tov' ? 118 : station.id === 'yena' ? 103 : 110, pose, station.name.toUpperCase());
  });
  const a = s.player, carried = s.health === 0 && Math.abs(s.companions[soloV90SupportIndex(s)].x - a.x) <= 38;
  actor('player', a.x, carried ? 370 : a.y, a.facing, 112, s.health === 0 ? 'ko' : s.hurtTimer > 65 ? 'hurt' : s.evasion?.ticks ? 'dodge' : s.attackTimer ? 'blade' : a.vy ? 'jump' : a.vx ? 'walk' : 'idle', carried ? 'EXTRACTION AIDÉE' : undefined, s.evasion?.ticks ? SOLO_V92_EVASION.duration - s.evasion.ticks : s.tick);
  const goal = soloV90Objective(s); ctx.strokeStyle = '#e4cf96'; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(goal.targetX - 25, 442); ctx.lineTo(goal.targetX + 25, 442); ctx.stroke(); ctx.setLineDash([]);
  if (s.scan) { ctx.fillStyle = '#e4cf96'; ctx.fillRect(goal.targetX - 25, 450, 50 * s.scan / 60, 4); }
  if (frame.remote) {
    ctx.save(); ctx.translate(camera, 0); ctx.fillStyle = '#101820ed'; ctx.fillRect(0, 0, width, 49);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ebd7ac'; ctx.font = 'bold 13px sans-serif'; ctx.fillText('OBSERVATION À DISTANCE', width / 2, 19);
    ctx.font = '11px sans-serif'; ctx.fillText('Joueur au repère · marche pour retrouver sa vue', width / 2, 37, width - 20); ctx.restore();
  }
  const marker = soloV92RouteMarker(s, width);
  if (marker.visible && marker.direction) {
    // Edge compass stays above the actors and clear of the dialogue/notice
    // overlays. The existing native ground marker still identifies arrival.
    ctx.save(); ctx.translate(camera, 0); ctx.fillStyle = '#101820e8'; ctx.beginPath(); ctx.arc(marker.x, 235, 19, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#e4cf96'; ctx.font = 'bold 23px sans-serif'; ctx.fillText(marker.direction < 0 ? '←' : '→', marker.x, 243);
    ctx.font = '10px sans-serif'; ctx.fillText('REPÈRE', marker.x, 269); ctx.restore();
  }
  if (s.phase === 'combat' && s.evasion) {
    ctx.save(); ctx.translate(camera, 0); ctx.textAlign = 'left'; ctx.fillStyle = '#101820ed'; ctx.fillRect(10, 63, 160, 35);
    ctx.font = 'bold 12px sans-serif'; ctx.fillStyle = '#ebd7ac'; ctx.fillText(s.evasion.ticks ? 'ESQUIVE' : s.evasion.cooldown ? 'ESQUIVE · RÉCUPÉRATION' : 'ESQUIVE · PRÊTE', 18, 82);
    ctx.fillStyle = '#e4cf96'; ctx.fillRect(18, 88, 140 * (1 - s.evasion.cooldown / SOLO_V92_EVASION.recovery), 3); ctx.restore();
  }
  ctx.restore();
}
