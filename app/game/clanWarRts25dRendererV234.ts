import { createWarRts25dV234, elevationWarRts25dV234, visibleWarRts25dEnemiesV234, visiblePointWarRts25dV234, WAR_RTS_FOG_SIZE_V234, warRtsEnvironmentalWindowV234 } from "./systems/clanWarRts25dV234";
import { clanWarUnitSpriteSource, CLAN_WAR_UNIT_SPRITES } from "./systems/clanWarUnitSprites";
import { clanWarFieldArt } from "./systems/clanWarFieldArt";
import assaultArt from "./data/clanWarAssaultArtV234.json";
import terrainArt from "./data/clanWarTerrainArtV234.json";

export type RtsFieldV234 = ReturnType<typeof createWarRts25dV234>;
export type RtsActorV234 = RtsFieldV234["units"][number];
export interface FieldPointV234 { x: number; y: number }
export interface RtsCameraV234 extends FieldPointV234 { zoom: number }
export interface RtsViewportV234 { width: number; height: number }
export interface RtsDragV234 { start: FieldPointV234; end: FieldPointV234 }
export interface RtsRenderV234 {
  camera: RtsCameraV234; viewport: RtsViewportV234; selected: ReadonlySet<string>;
  drag: RtsDragV234 | null; pointer: FieldPointV234 | null; attackMove: boolean;
  reducedMotion: boolean;
}
interface MotionFrame { rect: number[]; pivot: number[] }
interface MotionArt { unitId: string; facing: string; motion: string; src: string; width: number; height: number; fps: number; frames: MotionFrame[] }
const motionArt = assaultArt as { referenceBodyHeight: number; entries: MotionArt[] };
const SX = .74, SY = .38;
const loadedImages = new Map<string, HTMLImageElement>();
const failedImages = new Set<string>();
const groundCaches = new WeakMap<object, { canvas: HTMLCanvasElement; x: number; y: number; scale: number; textured: boolean }>();
const fogCanvases = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const noise = (x: number, y: number, seed = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * .013) * 43758.5453;
  return n - Math.floor(n);
};
const bound = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
export function projectRtsGroundV234(point: FieldPointV234, elevation = 0): FieldPointV234 {
  return { x: (point.x - point.y) * SX, y: (point.x + point.y) * SY - elevation };
}
export function rtsWorldToScreenV234(point: FieldPointV234, state: RtsFieldV234, camera: RtsCameraV234, viewport: RtsViewportV234): FieldPointV234 {
  const p = projectRtsGroundV234(point, elevationWarRts25dV234(state.terrain, point));
  const c = projectRtsGroundV234(camera, elevationWarRts25dV234(state.terrain, camera));
  return { x: (p.x - c.x) * camera.zoom + viewport.width * .5, y: (p.y - c.y) * camera.zoom + viewport.height * .5 };
}
export function rtsScreenToWorldV234(point: FieldPointV234, state: RtsFieldV234, camera: RtsCameraV234, viewport: RtsViewportV234): FieldPointV234 {
  const c = projectRtsGroundV234(camera, elevationWarRts25dV234(state.terrain, camera));
  const px = (point.x - viewport.width * .5) / camera.zoom + c.x;
  const py = (point.y - viewport.height * .5) / camera.zoom + c.y;
  let result = { x: px / (2 * SX) + py / (2 * SY), y: py / (2 * SY) - px / (2 * SX) };
  for (let i = 0; i < 10; i++) {
    const h = elevationWarRts25dV234(state.terrain, result);
    result = { x: px / (2 * SX) + (py + h) / (2 * SY), y: (py + h) / (2 * SY) - px / (2 * SX) };
  }
  return result;
}
export function panRtsCameraV234(camera: RtsCameraV234, dx: number, dy: number, state: RtsFieldV234): RtsCameraV234 {
  return { ...camera, x: bound(camera.x + dx / (2 * SX) + dy / (2 * SY), 0, state.terrain.width), y: bound(camera.y + dy / (2 * SY) - dx / (2 * SX), 0, state.terrain.height) };
}
export function rtsHitUnitV234(point: FieldPointV234, state: RtsFieldV234, camera: RtsCameraV234, viewport: RtsViewportV234, side: "ally" | "enemy"): RtsActorV234 | null {
  const visible = new Set(visibleWarRts25dEnemiesV234(state).map(u => u.id));
  let found: RtsActorV234 | null = null, best = Infinity;
  for (const unit of state.units) {
    if (unit.side !== side || unit.status !== "active" || unit.hp <= 0 || (side === "enemy" && !visible.has(unit.id))) continue;
    const p = rtsWorldToScreenV234(unit, state, camera, viewport);
    const distance = Math.hypot((point.x - p.x) / .8, point.y - (p.y - 24 * camera.zoom));
    if (distance < Math.max(23, 38 * camera.zoom) && distance < best) { found = unit; best = distance; }
  }
  return found;
}
function spriteImage(src: string): HTMLImageElement | null {
  if (typeof Image === "undefined" || failedImages.has(src)) return null;
  let img = loadedImages.get(src);
  if (!img) {
    img = new Image(); img.decoding = "async";
    img.onerror = () => { failedImages.add(src); };
    img.src = src; loadedImages.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
function polygon(ctx: CanvasRenderingContext2D, points: FieldPointV234[], fill: string, stroke?: string) {
  if (!points.length) return;
  ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
function groundPalette(state: RtsFieldV234) {
  const id = state.map.id;
  if (id === "W3-MAP03" || id === "W3-MAP04") return { hue: 24, saturation: 17, light: 23, grass: "#64563d", rock: ["#50443b", "#2c2928", "#6e5c4a"], water: "#294649" };
  if (id === "W3-MAP09") return { hue: 177, saturation: 11, light: 40, grass: "#8eaca4", rock: ["#65736f", "#333d3e", "#a4b8af"], water: "#315c66" };
  if (state.map.worldStratum === "orbital-vessel" || state.map.worldStratum === "subsurface") return { hue: 165, saturation: 9, light: 23, grass: "#62716a", rock: ["#414e4b", "#202c2b", "#68736a"], water: "#234d4e" };
  return { hue: 74, saturation: 15, light: 24, grass: "#6c7950", rock: ["#57594b", "#303b34", "#828169"], water: "#294e49" };
}
function terrainGround(state: RtsFieldV234) {
  const organic = state.map.worldStratum !== "orbital-vessel" && state.map.worldStratum !== "subsurface";
  const texture = organic ? spriteImage("/game/clan-war/v234/terrain/ground-jungle.png") : null;
  const cached = groundCaches.get(state.terrain);
  if (cached && cached.textured === !!texture) return cached;
  const scale = .7, margin = 180, width = state.terrain.width, height = state.terrain.height;
  const x = -height * SX - margin, y = -margin;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(((width + height) * SX + margin * 2) * scale);
  canvas.height = Math.ceil(((width + height) * SY + margin * 2) * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale); ctx.translate(-x, -y);
  const palette = groundPalette(state), seed = state.map.generatorSeed;
  const project = (p: FieldPointV234) => projectRtsGroundV234(p, elevationWarRts25dV234(state.terrain, p));
  // One uninterrupted ground surface: sampled edges follow the same elevation
  // as actors, without visible cells, triangulation or antialiasing seams.
  const border: FieldPointV234[] = [];
  for (let i = 0; i <= 32; i++) border.push(project({ x: width * i / 32, y: 0 }));
  for (let i = 1; i <= 32; i++) border.push(project({ x: width, y: height * i / 32 }));
  for (let i = 31; i >= 0; i--) border.push(project({ x: width * i / 32, y: height }));
  for (let i = 31; i > 0; i--) border.push(project({ x: 0, y: height * i / 32 }));
  polygon(ctx, border, `hsl(${palette.hue} ${palette.saturation}% ${palette.light + 2}%)`);
  ctx.save(); ctx.clip();
  if (texture) {
    const pattern = ctx.createPattern(texture, "repeat");
    if (pattern) {
      pattern.setTransform(new DOMMatrix().scale(760 / texture.naturalWidth, 760 / texture.naturalHeight));
      ctx.save(); ctx.transform(SX, SY, -SX, SY, 0, -18);
      ctx.globalAlpha = .68; ctx.fillStyle = pattern;
      ctx.fillRect(-120, -120, width + 240, height + 240); ctx.restore();
    }
  }
  // Broad, soft variations read as soil and vegetation, rather than a mesh.
  for (let i = 0; i < 150; i++) {
    const p = project({ x: noise(i, 41, seed) * width, y: noise(i, 47, seed) * height });
    const r = 95 + noise(i, 53, seed) * 240;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, .52);
    const patch = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    const shade = i % 3 === 0 ? `hsla(${palette.hue + 10},28%,14%,.26)` : `hsla(${palette.hue - 20},24%,48%,.13)`;
    patch.addColorStop(0, shade); patch.addColorStop(1, "transparent");
    ctx.fillStyle = patch; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  }
  // Contact shadows integrate the raised obstacles into the ground.
  for (const obstacle of state.terrain.obstacles) {
    const at = obstacle.shape === "rect" ? { x: obstacle.x + obstacle.width / 2, y: obstacle.y + obstacle.height / 2 } : obstacle;
    const p = project(at), radius = Math.max(34, obstacle.radius || obstacle.width * .7);
    ctx.save(); ctx.translate(p.x + 9, p.y + 8); ctx.scale(1, .44);
    const shadow = ctx.createRadialGradient(0, 0, 3, 0, 0, radius * 1.65);
    shadow.addColorStop(0, "rgba(4,13,7,.38)"); shadow.addColorStop(1, "transparent");
    ctx.fillStyle = shadow; ctx.fillRect(-radius * 1.7, -radius * 1.7, radius * 3.4, radius * 3.4); ctx.restore();
  }
  // Fine litter is baked once per map, not drawn again on every frame.
  for (let i = 0; i < 28000; i++) {
    const p = { x: noise(i, 2, seed) * width, y: noise(i, 9, seed) * height };
    const q = project(p), n = noise(i, 8, seed);
    ctx.fillStyle = n > .55 ? "rgba(181,174,113,.14)" : "rgba(5,16,12,.2)";
    ctx.beginPath(); ctx.ellipse(q.x, q.y, .6 + n * 3.2, .4 + n * 1.2, n * 3, 0, Math.PI * 2); ctx.fill();
  }
  // The paths trace the real authored openings and remain clear of the obstacle footprints.
  for (const route of state.map.mandatoryPaths) {
    ctx.beginPath();
    route.forEach((point, i) => { const p = project({ x: (point.x + .5) * state.terrain.cellSize, y: (point.y + .5) * state.terrain.cellSize }); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = "rgba(180,157,101,.1)"; ctx.lineWidth = 31; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
    ctx.strokeStyle = "rgba(205,186,128,.08)"; ctx.lineWidth = 15; ctx.stroke();
  }
  ctx.restore();
  const result = { canvas, x, y, scale, textured: !!texture }; groundCaches.set(state.terrain, result); return result;
}
function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, height: number, seed: number, palette: ReturnType<typeof groundPalette>) {
  const points: FieldPointV234[] = [];
  for (let i = 0; i < 7; i++) { const angle = i / 7 * Math.PI * 2, r = radius * (.8 + noise(i, seed) * .3); points.push({ x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r * .48 }); }
  ctx.fillStyle = "rgba(0,7,5,.3)"; ctx.beginPath(); ctx.ellipse(x + radius * .4, y + 5, radius * 1.3, radius * .47, 0, 0, Math.PI * 2); ctx.fill();
  const top = points.map(p => ({ x: p.x - height * .16, y: p.y - height * (.7 + noise(seed, p.x) * .3) }));
  for (let i = 0; i < 7; i++) { const j = (i + 1) % 7; polygon(ctx, [points[i], points[j], top[j], top[i]], palette.rock[i % 3]); }
  polygon(ctx, top, palette.rock[0]);
  polygon(ctx, [top[0], top[2], top[4], { x: x - height * .1, y: y - height * 1.05 }], palette.rock[2]);
  ctx.strokeStyle = "rgba(184,180,131,.2)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(top[1].x, top[1].y); ctx.lineTo(x, y - height * .75); ctx.lineTo(top[4].x, top[4].y); ctx.stroke();
}
function drawCover(ctx: CanvasRenderingContext2D, p: FieldPointV234, radius: number, palette: ReturnType<typeof groundPalette>, seed: number) {
  ctx.fillStyle = "rgba(1,8,4,.28)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 3, radius, radius * .37, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * Math.PI * 2, length = radius * (.6 + noise(i, seed));
    const tip = { x: p.x + Math.cos(angle) * length, y: p.y - 10 + Math.sin(angle) * length * .5 - 8 };
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(p.x + Math.cos(angle) * length * .3, p.y - length, tip.x, tip.y); ctx.quadraticCurveTo(p.x + Math.cos(angle) * length * .7, p.y - 3, p.x, p.y);
    ctx.fillStyle = i % 2 ? palette.grass : "#354a32"; ctx.fill();
  }
}
function fieldProp(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, bodyHeight: number): boolean {
  const art = clanWarFieldArt(id, "props"); if (!art) return false;
  const img = spriteImage(art.src); if (!img) return false;
  const [sx, sy, sw, sh] = art.sourceRect, scale = bodyHeight / Math.max(1, art.visibleBounds[3] - art.visibleBounds[1]);
  ctx.drawImage(img, sx, sy, sw, sh, x - art.pivot[0] * scale, y - art.pivot[1] * scale, sw * scale, sh * scale); return true;
}
function terrainSprite(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, height: number): boolean {
  const art = terrainArt.entries.find(entry => entry.id === id); if (!art) return false;
  const img = spriteImage(art.src); if (!img) return false;
  const scale = height / art.height;
  ctx.drawImage(img, x - art.pivot[0] * scale, y - art.pivot[1] * scale, art.width * scale, art.height * scale); return true;
}
function drawActor(ctx: CanvasRenderingContext2D, unit: RtsActorV234, state: RtsFieldV234, p: FieldPointV234, zoom: number, selected: boolean, reduced: boolean) {
  const ally = unit.side === "ally", moving = unit.path.length > 0;
  const color = ally ? "#b3d48b" : "#ef785d";
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(zoom, zoom);
  ctx.fillStyle = "rgba(0,7,4,.5)"; ctx.beginPath(); ctx.ellipse(4, 2, 19, 7, .07, 0, Math.PI * 2); ctx.fill();
  if (selected) { ctx.strokeStyle = "#d8ed9c"; ctx.lineWidth = 1.8; ctx.fillStyle = "rgba(182,217,110,.13)"; ctx.beginPath(); ctx.ellipse(0, 1, 23, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  const facing = Math.cos(unit.facing) - Math.sin(unit.facing) < 0 ? "left" : "right";
  const desiredMotion = moving && !reduced ? "walk" : "idle";
  const matches = (art: MotionArt, motion: string) => art.unitId === unit.unitId && art.facing === facing && art.motion === motion;
  const motion = motionArt.entries.find(art => matches(art, desiredMotion))
    ?? motionArt.entries.find(art => matches(art, "idle"))
    ?? motionArt.entries.find(art => matches(art, "walk"));
  let drawn = false;
  if (motion && motion.frames.length) {
    const img = spriteImage(motion.src), frame = motion.frames[reduced ? 0 : Math.floor(state.time * motion.fps) % motion.frames.length];
    if (img) { const [x, y, w, h] = frame.rect, scale = 68 / motionArt.referenceBodyHeight; ctx.drawImage(img, x, y, w, h, -frame.pivot[0] * scale, -frame.pivot[1] * scale, w * scale, h * scale); drawn = true; }
  }
  if (!drawn) {
    const art = clanWarUnitSpriteSource(unit.unitId, facing);
    const img = art && spriteImage(art.src);
    if (art && img) { const [x, y, w, h] = art.sourceRect, scale = 68 / CLAN_WAR_UNIT_SPRITES.referenceBodyHeight; ctx.drawImage(img, x, y, w, h, -art.groundPivot[0] * scale, -art.groundPivot[1] * scale, w * scale, h * scale); drawn = true; }
  }
  if (!drawn) {
    ctx.fillStyle = ally ? "#9ba782" : "#a97361"; ctx.beginPath(); ctx.ellipse(0, -36, 10, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, -60, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#65705b"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-5, -20); ctx.lineTo(-8, -2); ctx.moveTo(5, -20); ctx.lineTo(9, -2); ctx.stroke();
  }
  if (selected || !ally || unit.hp < unit.maxHp) {
    ctx.fillStyle = "rgba(4,12,8,.95)"; ctx.fillRect(-18, -78, 36, 5);
    ctx.fillStyle = unit.hp / unit.maxHp < .3 ? "#ee7856" : color; ctx.fillRect(-17, -77, 34 * bound(unit.hp / unit.maxHp, 0, 1), 3);
  }
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 12, selected ? 2.5 : 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawFog(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234) {
  let canvas = fogCanvases.get(ctx.canvas);
  if (!canvas) { canvas = document.createElement("canvas"); fogCanvases.set(ctx.canvas, canvas); }
  const { width, height } = render.viewport;
  if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) { canvas.width = Math.round(width); canvas.height = Math.round(height); }
  const fog = canvas.getContext("2d")!; fog.globalCompositeOperation = "source-over"; fog.clearRect(0, 0, width, height);
  fog.fillStyle = "rgba(3,10,8,.87)"; fog.fillRect(0, 0, width, height);
  fog.globalCompositeOperation = "destination-out";
  // A low-resolution explored mask is only visual; enemy visibility comes from the simulation's LOS.
  fog.fillStyle = "rgba(0,0,0,.54)";
  for (const cell of state.explored) {
    const [x, y] = cell.split(",").map(Number), size = WAR_RTS_FOG_SIZE_V234;
    const p = rtsWorldToScreenV234({ x: (x + .5) * size, y: (y + .5) * size }, state, render.camera, render.viewport);
    if (p.x < -160 || p.x > width + 160 || p.y < -100 || p.y > height + 100) continue;
    fog.beginPath(); fog.ellipse(p.x, p.y, size * 1.1 * render.camera.zoom, size * .65 * render.camera.zoom, 0, 0, Math.PI * 2); fog.fill();
  }
  for (const unit of state.units.filter(u => u.side === "ally" && u.status === "active" && u.hp > 0)) {
    const p = rtsWorldToScreenV234(unit, state, render.camera, render.viewport), r = unit.vision * render.camera.zoom * .95;
    fog.save(); fog.translate(p.x, p.y); fog.scale(1, .53);
    const gradient = fog.createRadialGradient(0, 0, r * .32, 0, 0, r); gradient.addColorStop(0, "rgba(0,0,0,1)"); gradient.addColorStop(.7, "rgba(0,0,0,.96)"); gradient.addColorStop(1, "rgba(0,0,0,0)"); fog.fillStyle = gradient; fog.beginPath(); fog.arc(0, 0, r, 0, Math.PI * 2); fog.fill(); fog.restore();
  }
  ctx.drawImage(canvas, 0, 0, width, height);
}
export function drawRts25dV234(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234) {
  const { camera, viewport, selected } = render, { width, height } = viewport, z = camera.zoom;
  ctx.clearRect(0, 0, width, height); ctx.fillStyle = "#101b16"; ctx.fillRect(0, 0, width, height);
  const center = projectRtsGroundV234(camera, elevationWarRts25dV234(state.terrain, camera));
  const ground = terrainGround(state);
  ctx.drawImage(ground.canvas, (ground.x - center.x) * z + width / 2, (ground.y - center.y) * z + height / 2, ground.canvas.width / ground.scale * z, ground.canvas.height / ground.scale * z);
  const project = (p: FieldPointV234) => rtsWorldToScreenV234(p, state, camera, viewport), palette = groundPalette(state);
  const drawables: { depth: number; draw: () => void }[] = [];
  for (const obstacle of state.terrain.obstacles) {
    const at = obstacle.shape === "rect" ? { x: obstacle.x + obstacle.width / 2, y: obstacle.y + obstacle.height / 2 } : obstacle;
    const p = project(at), radius = obstacle.radius || Math.max(obstacle.width, obstacle.height) * .5;
    if (p.x < -150 * z || p.x > width + 150 * z || p.y < -180 * z || p.y > height + 180 * z) continue;
    if (obstacle.kind === "water" || obstacle.kind === "lava") {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z);
      const lava = obstacle.kind === "lava";
      ctx.fillStyle = lava ? "#a75126" : palette.water; ctx.strokeStyle = lava ? "#e8a24d" : "#648277"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.1, radius * .57, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = lava ? "rgba(255,192,87,.4)" : "rgba(159,190,166,.2)"; ctx.beginPath(); ctx.ellipse(i * 6 - 5, i * 5 - 8, radius * .6, 3, -.12, .2, Math.PI * .9); ctx.stroke(); }
      ctx.restore(); continue;
    }
    drawables.push({ depth: at.x + at.y, draw: () => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z);
      if (obstacle.kind === "door") { if (!state.power) fieldProp(ctx, "barrier-intact", 0, 0, 78); }
      else {
        const n = noise(obstacle.x, obstacle.y), forest = state.map.id === "W3-MAP05" || state.map.id === "W3-MAP06";
        const id = forest && n > .7 ? "stump" : n > .76 ? "spire" : "boulder";
        if (!terrainSprite(ctx, id, 0, 0, (id === "spire" ? 90 : 61) + radius * .4)) drawRock(ctx, 0, 0, radius * 1.1, Math.max(22, obstacle.elevation || 38), n * 800, palette);
      }
      ctx.restore();
    } });
  }
  for (const cover of state.terrain.covers) {
    const p = project(cover); if (p.x < -70 || p.x > width + 70 || p.y < -70 || p.y > height + 70) continue;
    drawables.push({ depth: cover.x + cover.y, draw: () => { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z); if (!terrainSprite(ctx, state.map.worldStratum === "subsurface" ? "bioluminescent" : "fern", 0, 0, 42)) drawCover(ctx, { x: 0, y: 0 }, cover.radius * .9, palette, cover.x + cover.y); ctx.restore(); } });
  }
  const environment = warRtsEnvironmentalWindowV234(state);
  for (const hazard of state.terrain.hazards) {
    const p = project(hazard); ctx.strokeStyle = environment.active ? "#ef8f52" : "#d8c27688"; ctx.fillStyle = environment.active ? "#a84f3438" : "#b59e4420"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, hazard.radius * z, hazard.radius * z * .5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = environment.active ? "#f2b879" : "#b9af7d"; ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; ctx.fillText("!", p.x, p.y + 4);
  }
  const visibleEnemies = new Set(visibleWarRts25dEnemiesV234(state).map(u => u.id));
  for (const unit of state.units) {
    if (unit.status !== "active" || unit.hp <= 0 || (unit.side === "enemy" && !visibleEnemies.has(unit.id))) continue;
    const p = project(unit); if (p.x < -90 || p.x > width + 90 || p.y < -100 || p.y > height + 90) continue;
    if (selected.has(unit.id) && unit.path.length) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y); for (const point of unit.path) { const q = project(point); ctx.lineTo(q.x, q.y); }
      ctx.strokeStyle = "rgba(205,229,151,.37)"; ctx.lineWidth = 1; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
    }
    drawables.push({ depth: unit.x + unit.y + 4, draw: () => drawActor(ctx, unit, state, p, z, selected.has(unit.id), render.reducedMotion) });
  }
  const extraction = project(state.terrain.extraction);
  ctx.strokeStyle = "#a2caca"; ctx.lineWidth = 1.3; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.ellipse(extraction.x, extraction.y, 50 * z, 24 * z, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  drawables.push({ depth: state.terrain.extraction.x + state.terrain.extraction.y - 30, draw: () => fieldProp(ctx, "relay-active", extraction.x - 25 * z, extraction.y - 10 * z, 78 * z) });
  const currentObjective = state.objectives.find(o => !o.completed);
  for (const objective of state.objectives) {
    const p = project(objective); if (p.x < -100 || p.x > width + 100 || p.y < -100 || p.y > height + 100) continue;
    drawables.push({ depth: objective.x + objective.y, draw: () => {
      fieldProp(ctx, objective.completed ? "beacon-disabled" : objective.kind === "repair" || objective.kind === "install" ? "core-active" : "beacon-active", p.x, p.y, 70 * z);
    } });
  }
  if (state.escort && !state.escort.extracted) {
    const escort = state.escort, p = project(escort);
    const known = escort.secured || visiblePointWarRts25dV234(state, escort);
    if (known) drawables.push({ depth: escort.x + escort.y, draw: () => fieldProp(ctx, "supply-sealed", p.x, p.y, 34 * z) });
  }
  drawables.sort((a, b) => a.depth - b.depth).forEach(item => item.draw());
  for (const effect of state.effects) {
    const p = project(effect), to = effect.toX === undefined ? p : project({ x: effect.toX, y: effect.toY ?? effect.y });
    ctx.save(); ctx.globalAlpha = Math.min(1, effect.life * 4);
    if (effect.kind === "shot") { ctx.strokeStyle = effect.side === "ally" ? "#99dcf1" : "#ffbd73"; ctx.lineWidth = 2.4 * z; ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = render.reducedMotion ? 0 : 7; ctx.beginPath(); ctx.moveTo(p.x, p.y - 42 * z); ctx.lineTo(to.x, to.y - 33 * z); ctx.stroke(); }
    else { ctx.strokeStyle = effect.kind === "order" ? "#e2df98" : "#ffd991"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, (12 + effect.life * 13) * z, (5 + effect.life * 6) * z, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  drawFog(ctx, state, render);
  if (currentObjective) {
    const p = project(currentObjective);
    if (p.x > 25 && p.x < width - 25 && p.y > 55 && p.y < height - 20) {
      ctx.strokeStyle = "#e7cc88"; ctx.lineWidth = 1.6; ctx.fillStyle = "rgba(223,191,107,.1)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 33 * z, 15 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f6df9e"; ctx.font = "600 12px system-ui"; ctx.textAlign = "center"; ctx.fillText("OBJECTIF " + (state.objectives.indexOf(currentObjective) + 1), p.x, p.y - 85 * z);
    }
  }
  if (render.drag) {
    const { start, end } = render.drag; ctx.fillStyle = "rgba(170,211,124,.12)"; ctx.strokeStyle = "#d2e8a0"; ctx.lineWidth = 1;
    ctx.fillRect(start.x, start.y, end.x - start.x, end.y - start.y); ctx.strokeRect(start.x, start.y, end.x - start.x, end.y - start.y);
  }
  if (render.pointer && render.attackMove) {
    const p = render.pointer; ctx.strokeStyle = "#ef9b6b"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.moveTo(p.x - 18, p.y); ctx.lineTo(p.x + 18, p.y); ctx.moveTo(p.x, p.y - 18); ctx.lineTo(p.x, p.y + 18); ctx.stroke();
  }
  const vignette = ctx.createRadialGradient(width * .5, height * .45, height * .2, width * .5, height * .5, Math.max(width, height) * .6);
  vignette.addColorStop(0, "transparent"); vignette.addColorStop(1, "rgba(0,5,4,.53)"); ctx.fillStyle = vignette; ctx.fillRect(0, 0, width, height);
}
export function drawRtsMinimapV234(ctx: CanvasRenderingContext2D, state: RtsFieldV234, camera: RtsCameraV234, viewport: RtsViewportV234) {
  const w = ctx.canvas.width, h = ctx.canvas.height, sx = w / state.terrain.width, sy = h / state.terrain.height;
  ctx.clearRect(0, 0, w, h); ctx.fillStyle = "#101e18"; ctx.fillRect(0, 0, w, h);
  const explored = new Set(state.explored);
  for (const tile of state.map.tiles) {
    if (!explored.has(Math.floor((tile.x + .5) * state.terrain.cellSize / WAR_RTS_FOG_SIZE_V234) + "," + Math.floor((tile.y + .5) * state.terrain.cellSize / WAR_RTS_FOG_SIZE_V234))) continue;
    ctx.fillStyle = tile.kind === "water" ? "#356b68" : tile.kind === "lava" ? "#bb6533" : tile.solid ? "#56604c" : "#303f2d";
    ctx.fillRect(tile.x * state.terrain.cellSize * sx, tile.y * state.terrain.cellSize * sy, state.terrain.cellSize * sx + 1, state.terrain.cellSize * sy + 1);
  }
  for (const unit of [...state.units.filter(u => u.side === "ally"), ...visibleWarRts25dEnemiesV234(state)]) {
    if (unit.hp <= 0 || unit.status !== "active") continue;
    ctx.fillStyle = unit.side === "ally" ? "#cfdf91" : "#ff8b67"; ctx.fillRect(unit.x * sx - 1.5, unit.y * sy - 1.5, 3, 3);
  }
  for (const objective of state.objectives) {
    ctx.strokeStyle = objective.completed ? "#77a183" : "#ebca72"; ctx.lineWidth = 1; ctx.strokeRect(objective.x * sx - 3, objective.y * sy - 3, 6, 6);
  }
  ctx.strokeStyle = "rgba(225,234,201,.7)"; ctx.lineWidth = 1; ctx.beginPath();
  [{ x: 0, y: 0 }, { x: viewport.width, y: 0 }, { x: viewport.width, y: viewport.height }, { x: 0, y: viewport.height }].forEach((p, i) => { const q = rtsScreenToWorldV234(p, state, camera, viewport); if (i) ctx.lineTo(q.x * sx, q.y * sy); else ctx.moveTo(q.x * sx, q.y * sy); });
  ctx.closePath(); ctx.stroke();
}
