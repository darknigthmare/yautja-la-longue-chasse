import { type NurseryArtBank, type NurseryActorAtlas } from './nurseryRendering';
import { drawActorContactShadow, getSpriteContact } from './spriteContact';
import { homeworldCivilianArtV72 } from './systems/homeworldIdentityV72';
import { birthClanV2, type BirthClanIdentityV2 } from './systems/birthClansV2';
import { childhoodSceneV3, type ChildhoodSceneV3, type ChildhoodViewV3 } from './systems/childhoodChaptersV3';
import { childhoodActorFrameV4, childhoodCargoPositionV4, type ChildhoodGestureV4 } from './systems/childhoodGestureV4';
import { childhoodRouteHeightV5, childhoodRouteX_V5, childhoodRouteV5 } from './systems/childhoodRoutesV5';
import { childhoodFieldCanObserveV5 } from './systems/childhoodFieldV5';
import { drawChildhoodRouteSupportsV5 } from './childhoodRouteRenderingV5';

/** Original exercise objects, never counted as canonical item sprites. They
 * remain separate from the existing Youngling atlas and use its hand anchor. */
function prop(ctx: CanvasRenderingContext2D, kind: ChildhoodSceneV3['prop'], x: number, y: number, secured: boolean, active = false) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#d9bc85'; ctx.lineWidth = 2; ctx.fillStyle = '#69543d';
  if (kind === 'water') {
    ctx.beginPath(); ctx.moveTo(-10, -28); ctx.quadraticCurveTo(-22, -9, -11, 0); ctx.lineTo(11, 0); ctx.quadraticCurveTo(22, -9, 10, -28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#a59b79'; ctx.fillRect(-10, -31, 20, 6);
  } else if (kind === 'frame') {
    ctx.fillStyle = '#574733'; ctx.fillRect(-20, -32, 7, 32); ctx.fillRect(13, -32, 7, 32); ctx.fillRect(-20, -29, 40, 6); ctx.fillRect(-20, -7, 40, 6);
    ctx.beginPath(); ctx.moveTo(-15, -29); ctx.lineTo(16, -5); ctx.stroke();
  } else if (kind === 'rubbing') {
    ctx.fillStyle = '#c39354'; ctx.fillRect(-17, -29, 34, 29); ctx.strokeRect(-17, -29, 34, 29);
    ctx.strokeStyle = '#4d3e2e'; ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(4, -18); ctx.lineTo(-5, -12); ctx.lineTo(10, -6); ctx.stroke();
  } else if (kind === 'float') {
    ctx.fillStyle = '#88704c'; ctx.beginPath(); ctx.ellipse(0, -13, 24, 12, -.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#3d3829'; ctx.beginPath(); ctx.moveTo(-20, -9); ctx.lineTo(20, -15); ctx.stroke();
  } else if (kind === 'beacon') {
    ctx.strokeStyle = '#9b9679'; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(0, -44); ctx.lineTo(15, 0); ctx.stroke();
    ctx.fillStyle = active ? '#e5f7bc' : '#987b4e'; ctx.beginPath(); ctx.ellipse(0, -42, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (active) { ctx.strokeStyle = '#d9f4b589'; ctx.beginPath(); ctx.arc(0, -42, 16, -.9, .9); ctx.stroke(); }
  } else {
    ctx.strokeStyle = '#ead3a2'; ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(i * 8 - 13, -15); ctx.lineTo(i * 8 - 6, -4); ctx.stroke(); }
  }
  if (secured && kind !== 'track' && kind !== 'beacon') {
    ctx.strokeStyle = '#b7c598'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-14, -25); ctx.lineTo(13, -2); ctx.moveTo(14, -25); ctx.lineTo(-13, -2); ctx.stroke();
  }
  ctx.restore();
}
/** Traces belong to the authored substrate: the overturned leaf is a leaf,
 * while dust, a scuffed ledge and clay stay fixed to their observation appui. */
function trace(ctx: CanvasRenderingContext2D, clan: BirthClanIdentityV2['clanId'], index: number, x: number, y: number, dimmed: boolean) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = dimmed ? .4 : 1; ctx.lineWidth = 2;
  if (clan === 'canopy' && index === 1) {
    ctx.fillStyle = '#b9b66f'; ctx.strokeStyle = '#596741';
    ctx.beginPath(); ctx.moveTo(-26, -6); ctx.quadraticCurveTo(-3, -34, 24, -23); ctx.quadraticCurveTo(21, 0, -26, -6); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, -6); ctx.lineTo(22, -22); ctx.moveTo(-7, -13); ctx.lineTo(-8, -24); ctx.moveTo(6, -17); ctx.lineTo(14, -8); ctx.stroke();
  } else if (clan === 'canopy' && index === 2) {
    ctx.strokeStyle = '#8e7c51'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-29, -1); ctx.quadraticCurveTo(-19, -36, 16, -24); ctx.quadraticCurveTo(27, -16, 29, -1); ctx.stroke();
    ctx.strokeStyle = '#cab982'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(-5, -12); ctx.moveTo(1, -11); ctx.lineTo(11, -7); ctx.stroke();
  } else if (clan === 'canopy') {
    ctx.fillStyle = '#665038'; ctx.fillRect(-21, -32, 42, 30); prop(ctx, 'track', 0, -7, false);
  } else {
    const clay = clan === 'cavern' && index === 2;
    ctx.fillStyle = clay ? '#a37653' : clan === 'cavern' ? '#888778' : '#c9ae76';
    ctx.beginPath(); ctx.ellipse(0, -9, 29, 11, -.13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = clay ? '#674a36' : '#5c5948'; ctx.lineWidth = 2;
    if (clan === 'cavern' && index < 2) {
      ctx.fillStyle = '#5b625b'; ctx.fillRect(-26, -25, 52, index === 1 ? 12 : 7);
      ctx.strokeStyle = '#b8baa3'; ctx.beginPath(); ctx.moveTo(-15, -20); ctx.lineTo(12, -15); ctx.stroke();
      ctx.fillStyle = '#cbc5a1'; for (let grain = 0; grain < 6; grain++) if (grain !== 3) ctx.fillRect(-20 + grain * 7, -8 + grain % 2, 2, 2);
    } else if (clan === 'arid' && index === 2) {
      ctx.fillStyle = '#aa8c59'; ctx.beginPath(); ctx.moveTo(-24, -7); ctx.lineTo(2, -24); ctx.lineTo(25, -5); ctx.fill();
      ctx.strokeStyle = '#ead3a2'; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(0, -16); ctx.lineTo(6, -7); ctx.stroke();
    } else {
      if (clan === 'arid' && index === 1) { ctx.globalAlpha *= .7; ctx.setLineDash([3, 3]); }
      ctx.beginPath(); ctx.ellipse(1, -10, 12, 6, -.2, 0, Math.PI * 2); ctx.stroke();
      for (let mark = 0; mark < 3; mark++) { ctx.beginPath(); ctx.moveTo(-6 + mark * 7, -14); ctx.lineTo(-8 + mark * 7, -20); ctx.stroke(); }
      if (clan === 'arid' && index === 0) { ctx.fillStyle = '#7c7964'; ctx.fillRect(-31, -23, 12, 22); }
    }
  }
  ctx.restore();
}
function youngling(ctx: CanvasRenderingContext2D, bank: NurseryArtBank, atlas: NurseryActorAtlas, x: number, floor: number,
  walk: boolean, tick: number, reduced: boolean, gesture: ChildhoodGestureV4 | null,
  cargo?: { kind: ChildhoodSceneV3['prop']; secured: boolean; carrying: boolean }, recipient = false) {
  const image = bank.images.get(atlas.src); if (!image) return null;
  const frame = childhoodActorFrameV4(atlas, gesture, walk, Math.floor(tick), reduced, cargo?.carrying ?? false, recipient);
  const scale = 116 / atlas.bodyHeight, contact = getSpriteContact(image, frame.rect, frame.pivot[1]);
  const left = x - frame.pivot[0] * scale, top = floor - (frame.pivot[1] - (contact?.offsetY ?? 0)) * scale;
  drawActorContactShadow(ctx, x, floor, 18, 0);
  ctx.drawImage(image, ...frame.rect, left, top, frame.rect[2] * scale, frame.rect[3] * scale);
  const hand = { x: left + frame.handAnchor[0] * scale, y: top + frame.handAnchor[1] * scale + 18 };
  if (cargo) {
    const position = childhoodCargoPositionV4(gesture, cargo.carrying, hand, { x, y: floor - 4 }, reduced);
    if (position) prop(ctx, cargo.kind, position.x, position.y, cargo.secured);
  }
  return hand;
}
export function drawChildhoodChapterV3(ctx: CanvasRenderingContext2D, identity: BirthClanIdentityV2, run: ChildhoodViewV3,
  bank: NurseryArtBank | null, backdrop: HTMLImageElement | null, visualX: number, visualAllyX: number | null,
  walking: boolean, allyWalking: boolean, tick: number, reducedMotion: boolean, gesture: ChildhoodGestureV4 | null = null,
  visualLane = 0, visualAllyLane = 0): void {
  const clan = birthClanV2(identity.clanId), scene = childhoodSceneV3(identity, run);
  const x = (station: number, lane = 0) => run.fieldV5 ? childhoodRouteX_V5(station, lane) : 112 + station * 92;
  const height = (station: number, lane = 0) => { if (run.fieldV5) return childhoodRouteHeightV5(scene, station, lane);
    const base = Math.max(0, Math.min(8, Math.floor(station))), fraction = station - base;
    return scene.heights[base] * (1 - fraction) + scene.heights[Math.min(8, base + 1)] * fraction; };
  ctx.save(); ctx.clearRect(0, 0, 960, 540);
  const sky = ctx.createLinearGradient(0, 0, 0, 540); sky.addColorStop(0, clan.palette[0]); sky.addColorStop(1, '#080d10');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 960, 540);
  if (backdrop) {
    const scale = Math.max(960 / backdrop.width, 540 / backdrop.height) * 1.15;
    ctx.drawImage(backdrop, (960 - backdrop.width * scale) * (run.chapter ? .75 : .25), (540 - backdrop.height * scale) * .55, backdrop.width * scale, backdrop.height * scale);
    ctx.fillStyle = '#08100e66'; ctx.fillRect(0, 0, 960, 540);
  }
  if (identity.clanId === 'marsh') { ctx.fillStyle = run.weather > 1 ? '#35898b9c' : '#2c666e86'; ctx.fillRect(0, run.weather > 1 ? 444 : 464, 960, 95); }
  for (let station = 0; station < 9; station++) {
    const y = height(station), timber = ['canopy', 'marsh'].includes(identity.clanId);
    ctx.fillStyle = timber ? '#685036' : clan.palette[1]; ctx.strokeStyle = clan.palette[2] + 'aa'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x(station) - 43, y); ctx.lineTo(x(station) + 43, y); ctx.lineTo(x(station) + 37, y + 22); ctx.lineTo(x(station) - 40, y + 27); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#2c2d2499'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x(station) - 22, y + 3); ctx.lineTo(x(station) - 11, y + 17); ctx.stroke();
  }
  if (run.fieldV5) drawChildhoodRouteSupportsV5(ctx, scene, run.fieldV5);
  const sx = x(scene.shelterX), sy = height(scene.shelterX);
  ctx.strokeStyle = '#b6a17a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(sx - 30, sy); ctx.lineTo(sx - 30, sy - 77); ctx.lineTo(sx + 29, sy - 84); ctx.lineTo(sx + 29, sy); ctx.stroke();
  ctx.fillStyle = '#6e6551bb'; ctx.beginPath(); ctx.moveTo(sx - 39, sy - 77); ctx.lineTo(sx + 31, sy - 89); ctx.lineTo(sx + 39, sy - 73); ctx.lineTo(sx - 34, sy - 63); ctx.closePath(); ctx.fill();
  ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#d6d5b9'; ctx.fillText('Halte', sx, sy + 43);
  const gate = run.fieldV5 ? childhoodRouteV5(scene.clanId).mainGate : scene.gateX;
  if (gate !== null) {
    const gx = x(gate) + 46, passable = run.weather <= 1 && (!run.fieldV5 || scene.clanId !== 'marsh' || run.fieldV5.surveyedWeather === run.weather);
    ctx.strokeStyle = passable ? '#9db77c' : '#d39967'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(gx - 10, height(gate) - 10); ctx.lineTo(gx + 10, height(gate + 1) - 10); ctx.stroke();
    if (run.weather > 1) { ctx.strokeStyle = '#d6b99177'; for (let line = 0; line < 5; line++) { ctx.beginPath(); ctx.moveTo(gx - 24, height(gate) - 23 - line * 10); ctx.lineTo(gx + 31, height(gate) - 30 - line * 10); ctx.stroke(); } }
  }
  scene.tasks.forEach((objective, index) => {
    const done = run.task > index, lane = objective.lane ?? 0, y = height(objective.x, lane), ox = x(objective.x, lane);
    if (objective.kind === 'join' || objective.kind === 'escort') {
      ctx.strokeStyle = done ? '#99b48a' : '#baa070'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ox, y - 2, 29, 7, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (objective.kind === 'inspect' && scene.mode === 'trail') {
      trace(ctx, identity.clanId, index, ox, y - 4, run.fieldV5 ? !childhoodFieldCanObserveV5(scene, { ...run, task: index }) : scene.obscured && run.weather > 1);
    } else if (objective.kind === 'deliver' && !done) {
      // The destination is an empty rack until the carried item is actually
      // deposited. Drawing the item here earlier would invent a second copy.
      ctx.fillStyle = '#665341'; ctx.strokeStyle = '#c1ad82'; ctx.lineWidth = 2;
      ctx.fillRect(ox - 25, y - 7, 50, 7);
      ctx.beginPath(); ctx.moveTo(ox - 25, y - 23); ctx.lineTo(ox - 25, y - 7);
      ctx.lineTo(ox + 25, y - 7); ctx.lineTo(ox + 25, y - 23); ctx.stroke();
    } else if (objective.kind === 'secure') {
      ctx.fillStyle = '#665341'; ctx.fillRect(ox - 20, y - 23, 40, 7); ctx.fillRect(ox - 17, y - 16, 5, 16); ctx.fillRect(ox + 12, y - 16, 5, 16);
    } else if (!(objective.kind === 'take' && done) && !(objective.kind === 'deliver' && gesture?.kind === 'deliver' && gesture.task === index))
      prop(ctx, objective.kind === 'relay' ? 'beacon' : scene.mode === 'relay' ? 'rubbing' : scene.prop, ox, y - 4, objective.kind === 'deliver' && done, run.signalReceived);
    ctx.fillStyle = done ? '#a9bd92' : run.task === index ? '#ffd48c' : '#a9a092';
    ctx.beginPath(); ctx.arc(ox, y + 37, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18221b'; ctx.font = 'bold 13px sans-serif'; ctx.fillText(String(index + 1), ox, y + 42);
  });
  if (bank) {
    // Two youngsters share the width of one support when they have actually
    // gathered there. Spread their feet within it so both bodies remain legible.
    const shared = run.fieldV5 && visualAllyX !== null ? Math.max(0, 1 - Math.abs(visualAllyX - visualX) / .7) * Math.max(0, 1 - Math.abs(visualAllyLane - visualLane)) : 0;
    const playerOffset = -16 * shared, allyOffset = 22 + 10 * shared;
    const art = homeworldCivilianArtV72('instructor'), image = bank.continuityImagesV72?.get(art.src);
    if (image) { const scale = 128 / art.alphaBounds.height, rect = art.sourceRect; const px = x(0) - 45, py = height(0);
      drawActorContactShadow(ctx, px, py, 18, 0); ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height, px - art.pivot.x * scale, py - art.pivot.y * scale, rect.width * scale, rect.height * scale); }
    if (visualAllyX !== null && run.allyX !== null) {
      const direction = shared > .5 ? 'left' : run.x >= run.allyX ? 'right' : 'left';
      youngling(ctx, bank, bank.manifest.actors.rival[direction], x(visualAllyX, visualAllyLane) + allyOffset, height(visualAllyX, visualAllyLane), allyWalking, tick, reducedMotion, gesture, undefined, true);
      const received = gesture?.kind === 'signal' && gesture.partnerReceived && (reducedMotion || gesture.age >= 20);
      ctx.fillStyle = '#ccd9b6'; ctx.font = '13px sans-serif';
      ctx.fillText(`${scene.ally ?? ''}${received ? ' · reçu' : ''}`, x(visualAllyX, visualAllyLane) + allyOffset, height(visualAllyX, visualAllyLane) - 124);
    }
    const hand = youngling(ctx, bank, bank.manifest.actors.player[run.facing === 1 ? 'right' : 'left'], x(visualX, visualLane) + playerOffset, height(visualX, visualLane), walking, tick, reducedMotion, gesture,
      run.carrying || gesture?.kind === 'deliver' ? { kind: scene.mode === 'relay' ? 'rubbing' : scene.prop, secured: run.secured, carrying: run.carrying } : undefined);
    if (gesture?.kind === 'signal' && hand) {
      const target = gesture.partnerReceived && visualAllyX !== null
        ? { x: x(visualAllyX, visualAllyLane) + allyOffset, y: height(visualAllyX, visualAllyLane) - 103 }
        : { x: x(7), y: height(7) - 47 };
      const t = reducedMotion ? 1 : Math.min(1, gesture.age / 20);
      ctx.strokeStyle = '#d9ecc2'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(hand.x, hand.y - 18, 8, -.8, .8); ctx.stroke();
      if (!reducedMotion && t < 1) {
        ctx.fillStyle = '#d9ecc2'; ctx.beginPath(); ctx.arc(hand.x + (target.x - hand.x) * t,
          hand.y - 18 + (target.y - hand.y + 18) * t, 3, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(target.x, target.y, 11, 0, Math.PI * 2); ctx.stroke();
        if (!gesture.partnerReceived) {
          ctx.fillStyle = '#edf4d8'; ctx.font = '12px sans-serif'; ctx.fillText('Reçu', target.x, target.y - 17);
        }
      }
    }
  }
  if (scene.mode === 'relay' && run.signalReceived) {
    const relay = scene.tasks.find(objective => objective.kind === 'relay');
    ctx.strokeStyle = '#ddf7b5'; ctx.lineWidth = 2; ctx.setLineDash([6, 9]); ctx.beginPath(); ctx.moveTo(x(relay?.x ?? 4, relay?.lane ?? 0), height(relay?.x ?? 4, relay?.lane ?? 0) - 45); ctx.lineTo(x(7), height(7) - 45); ctx.stroke(); ctx.setLineDash([]);
    prop(ctx, 'beacon', x(7), height(7) - 10, false, true);
  }
  ctx.fillStyle = '#07100eea'; ctx.fillRect(18, 18, 924, 61); ctx.textAlign = 'left'; ctx.fillStyle = clan.palette[2]; ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`${run.chapter + 1}/2 · ${scene.title}`, 32, 43, 885); ctx.fillStyle = '#d3ddc5'; ctx.font = '14px sans-serif'; ctx.fillText(scene.place, 32, 66, 885);
  ctx.fillStyle = '#07100eea'; ctx.fillRect(18, 492, 924, 34); ctx.fillStyle = '#d4dfc5'; ctx.font = '14px sans-serif';
  ctx.fillText(`${scene.weather[run.weather]} · ${run.carrying ? `${gesture?.kind === 'rest' ? 'Halte avec la charge' : 'Charge portée'} · souffle ${run.stamina}/5` : scene.ally ? `${scene.ally} : appui ${run.allyX}` : 'Guide au retour'}`, 32, 514, 885);
  ctx.restore();
}
