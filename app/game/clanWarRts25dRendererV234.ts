import { createWarRts25dV234, elevationWarRts25dV234, visibleWarRts25dEnemiesV234, visionWarRts25dV234, WAR_RTS_FOG_SIZE_V234, warRtsEnvironmentalWindowV234 } from "./systems/clanWarRts25dV234";
import { clanWarFieldArt } from "./systems/clanWarFieldArt";
import { resolveCombatArtV235, combatFrameV235, getClanWarEffectV235, getClanWarTerrainV235, CLAN_WAR_COMBAT_ART_V235, resolveClanWarFaunaV239, clanWarFaunaFrameV239, resolveClanWarTravelerV242, clanWarTravelerFrameV242, resolveClanWarCasualtyArtV243 } from "./systems/clanWarCombatArtV235";
import { rtsPlaneOpacityV239, rtsOccludingPropOpacityV239, rtsSpriteBoundsV239 } from "./systems/clanWarRtsTraversalPresentationV239";
import { resolveDirectionalArtV236, resolveDirectionalMotionV244, directionalTravelFrameV244, updateDirectionalTravelV244, type DirectionalTravelV244 } from "./systems/clanWarDirectionalArtV236";
import { updateCombatPresentationV237, combatShotSemanticV237, combatEffectVisibleV237, type CombatPresentationV237, type CombatShotReceiptV237 } from "./systems/clanWarCombatPresentationV237";
import { previewWarRtsBuildV236, warRtsStructureActiveV236, WAR_RTS_TACTICAL_BALANCE_V236, type WarRtsTacticsV236, type WarRtsStateV236 } from "./systems/clanWarRtsTacticsV236";
import type { RtsPlanningV236 } from "./ClanWarRtsTacticsPanelV236";
import type { WarRtsLogisticsV235 } from "./systems/clanWarRtsLogisticsV235";
import { warRtsMissionContractV244, warRtsMissionTargetsV244, warRtsMissionExitV244, warRtsPointElevationV244, warRtsUnitLevelV243, warRtsUnitStateV243, warRtsUnitAvailableV243, warRtsVisiblePointV243, type WarRtsStateV244, type WarRtsMissionTargetV243, type WarRtsLevelIdV239 } from "./systems/clanWarRtsFieldMissionsV244";
import { updateWarRtsCarePresentationV238, type WarRtsCarePresentationV238, type WarRtsCareReceiptV238 } from "./systems/clanWarSupportPresentationV238";
import terrainArt from "./data/clanWarTerrainArtV234.json";
import { cargoWorkJobsV241, beaconWorkJobsV241, updateRtsWorkPresentationV241, type RtsWorkPresentationV241, type RtsWorkReceiptV241 } from "./systems/clanWarRtsWorkPresentationV241";
import { passageWorkJobsV242, rtsTravelerPoseV242, rtsCarriedPropPlacementV242 } from "./systems/clanWarRtsPassagePresentationV242";
import { iceWorkJobsV243, rtsIceTowLineV243, rtsIcePatientPlacementV243, rtsIcePatientPoseV243, RTS_ICE_SLED_HEIGHT_V243 } from "./systems/clanWarRtsIcePresentationV243";
import type { CombatFrameV235 } from "./systems/clanWarCombatArtV235";

export type RtsFieldV234 = ReturnType<typeof createWarRts25dV234> & { logisticsV235?: WarRtsLogisticsV235; tacticsV236?: WarRtsTacticsV236; missionV237?: WarRtsStateV244["missionV237"]; missionV238?: WarRtsStateV244["missionV238"]; missionV239?: WarRtsStateV244["missionV239"]; missionV240?: WarRtsStateV244["missionV240"]; missionV241?: WarRtsStateV244["missionV241"]; missionV242?: WarRtsStateV244["missionV242"]; missionV243?: WarRtsStateV244["missionV243"]; missionV244?: WarRtsStateV244["missionV244"] };
export type RtsActorV234 = RtsFieldV234["units"][number];
export interface FieldPointV234 { x: number; y: number; id?: string; level?: number; elevation?: number; renderHeight?: number }
export interface RtsCameraV234 extends FieldPointV234 { zoom: number; level?: WarRtsLevelIdV239 }
export interface RtsViewportV234 { width: number; height: number }
export interface RtsDragV234 { start: FieldPointV234; end: FieldPointV234 }
export interface RtsRenderV234 {
  camera: RtsCameraV234; viewport: RtsViewportV234; selected: ReadonlySet<string>;
  drag: RtsDragV234 | null; pointer: FieldPointV234 | null; attackMove: boolean;
  reducedMotion: boolean; planning?: RtsPlanningV236 | null; formation?: "line" | "wedge" | "column";
}
const SX = .74, SY = .38;
const loadedImages = new Map<string, HTMLImageElement>();
const failedImages = new Set<string>();
let effectsPrimed = false;
const groundCaches = new WeakMap<object, { canvas: HTMLCanvasElement; x: number; y: number; scale: number; textured: boolean }>();
const placementChecks = new WeakMap<HTMLCanvasElement, { checkedAt: number; mission: string; key: string; result: ReturnType<typeof previewWarRtsBuildV236> }>();
const workReceipts = new WeakMap<HTMLCanvasElement, { mission: string; time: number; progress: Map<string, number>; working: Map<string, number>; destroyed: Set<string>; breaks: { x: number; y: number; at: number }[] }>();
const fogCanvases = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
const medicalReceipts = new WeakMap<HTMLCanvasElement, { mission: string; time: number; seen: Set<string>; pulses: { at: number; x: number; y: number }[] }>();
const combatReceipts = new WeakMap<HTMLCanvasElement, CombatPresentationV237>();
const carePresentations = new WeakMap<HTMLCanvasElement, WarRtsCarePresentationV238>();
const craftPresentations = new WeakMap<HTMLCanvasElement, RtsWorkPresentationV241>();
const directionalTravel = new WeakMap<HTMLCanvasElement, { mission: string; units: Map<string, DirectionalTravelV244> }>();
const missionViews = new WeakMap<object, ReturnType<typeof warRtsMissionContractV244>>();
const missionTargetViews = new WeakMap<object, WarRtsMissionTargetV243[]>();
function missionViewV239(state: RtsFieldV234) {
  if (!state.missionV237 && !state.missionV239 && !state.missionV240 && !state.missionV241 && !state.missionV242 && !state.missionV243) return null;
  let view = missionViews.get(state);
  if (!view) { view = warRtsMissionContractV244(state as WarRtsStateV244); missionViews.set(state, view); }
  return view;
}
function missionTargetsV239(state: RtsFieldV234) {
  if (!state.missionV237 && !state.missionV239 && !state.missionV240 && !state.missionV241 && !state.missionV242 && !state.missionV243) return [];
  let targets = missionTargetViews.get(state);
  if (!targets) { targets = warRtsMissionTargetsV244(state as WarRtsStateV244).filter(target => target.known); missionTargetViews.set(state, targets); }
  return targets;
}
export function resetRtsPresentationV237(canvas: HTMLCanvasElement | null) {
  if (!canvas) return;
  combatReceipts.delete(canvas); medicalReceipts.delete(canvas); workReceipts.delete(canvas); carePresentations.delete(canvas); craftPresentations.delete(canvas); directionalTravel.delete(canvas);
}
const noise = (x: number, y: number, seed = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * .013) * 43758.5453;
  return n - Math.floor(n);
};
const bound = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
export function projectRtsGroundV234(point: FieldPointV234, elevation = 0): FieldPointV234 {
  return { x: (point.x - point.y) * SX, y: (point.x + point.y) * SY - elevation };
}
function displayElevationV239(state: RtsFieldV234, point: FieldPointV234) {
  // Obstacle.elevation is its own height, not a world-space ground height.
  // The simulation is the sole source of plane and transition elevation.
  if (typeof point.renderHeight === "number" && Number.isFinite(point.renderHeight)) return point.renderHeight;
  return warRtsPointElevationV244(state as WarRtsStateV244, point, { unitId: point.id, level: point.level });
}
function visibleRtsPointV239(state: RtsFieldV234, point: { x: number; y: number; level?: number }) {
  return warRtsVisiblePointV243(state as WarRtsStateV244, point, point.level ?? 0);
}
export function rtsWorldToScreenV234(point: FieldPointV234, state: RtsFieldV234, camera: RtsCameraV234, viewport: RtsViewportV234): FieldPointV234 {
  const p = projectRtsGroundV234(point, displayElevationV239(state, point));
  const c = projectRtsGroundV234(camera, displayElevationV239(state, camera));
  return { x: (p.x - c.x) * camera.zoom + viewport.width * .5, y: (p.y - c.y) * camera.zoom + viewport.height * .5 };
}
export function rtsScreenToWorldV234(point: FieldPointV234, state: RtsFieldV234, camera: RtsCameraV234, viewport: RtsViewportV234): FieldPointV234 {
  const c = projectRtsGroundV234(camera, displayElevationV239(state, camera));
  const px = (point.x - viewport.width * .5) / camera.zoom + c.x;
  const py = (point.y - viewport.height * .5) / camera.zoom + c.y;
  let result = { x: px / (2 * SX) + py / (2 * SY), y: py / (2 * SY) - px / (2 * SX) };
  for (let i = 0; i < 10; i++) {
    const h = warRtsPointElevationV244(state as WarRtsStateV244, result, { level: camera.level ?? 0 });
    result = { x: px / (2 * SX) + (py + h) / (2 * SY), y: (py + h) / (2 * SY) - px / (2 * SX) };
  }
  return (state.missionV239 || state.missionV240 || state.missionV241 || state.missionV242 || state.missionV243 || state.missionV244) ? { ...result, level: camera.level ?? 0 } : result;
}
export function panRtsCameraV234(camera: RtsCameraV234, dx: number, dy: number, state: RtsFieldV234): RtsCameraV234 {
  return { ...camera, x: bound(camera.x + dx / (2 * SX) + dy / (2 * SY), 0, state.terrain.width), y: bound(camera.y + dy / (2 * SY) - dx / (2 * SX), 0, state.terrain.height) };
}
export function rtsHitUnitV234(point: FieldPointV234, state: RtsFieldV234, camera: RtsCameraV234, viewport: RtsViewportV234, side: "ally" | "enemy"): RtsActorV234 | null {
  const visible = new Set(visibleWarRts25dEnemiesV234(state).map(u => u.id));
  let found: RtsActorV234 | null = null, best = Infinity;
  for (const unit of state.units) {
    if (unit.side !== side || unit.status !== "active" || unit.hp <= 0 || (side === "enemy" && !visible.has(unit.id))) continue;
    if (warRtsUnitStateV243(state as WarRtsStateV244, unit) === "boarded") continue;
    if (side === "ally" && (!warRtsUnitAvailableV243(state as WarRtsStateV244, unit) || warRtsUnitLevelV243(state as WarRtsStateV244, unit) !== (camera.level ?? 0))) continue;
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
  if (id === "W3-MAP08") return { hue: 46, saturation: 17, light: 32, grass: "#747965", rock: ["#77786b", "#3f4b47", "#a4a08b"], water: "#285767" };
  if (state.missionV242) return { hue: 92, saturation: 18, light: 24, grass: "#718366", rock: ["#657168", "#344b40", "#99a28b"], water: "#315e60" };
  if (id === "W3-MAP03" || id === "W3-MAP04") return { hue: 24, saturation: 17, light: 23, grass: "#64563d", rock: ["#50443b", "#2c2928", "#6e5c4a"], water: "#294649" };
  if (id === "W3-MAP09") return { hue: 177, saturation: 11, light: 40, grass: "#8eaca4", rock: ["#65736f", "#333d3e", "#a4b8af"], water: "#315c66" };
  if (state.map.worldStratum === "orbital-vessel" || state.map.worldStratum === "subsurface") return { hue: 165, saturation: 9, light: 23, grass: "#62716a", rock: ["#414e4b", "#202c2b", "#68736a"], water: "#234d4e" };
  return { hue: 74, saturation: 15, light: 24, grass: "#6c7950", rock: ["#57594b", "#303b34", "#828169"], water: "#294e49" };
}
function terrainGround(state: RtsFieldV234) {
  const id = state.map.id;
  const material = state.map.worldStratum === "orbital-vessel" ? "vessel" : state.map.worldStratum === "subsurface" || id === "W3-MAP03" || id === "W3-MAP04" ? "volcanic" : id === "W3-MAP09" ? "ice" : id === "W3-MAP01" || id === "W3-MAP02" || id === "W3-MAP08" ? "ridge" : null;
  const texture = spriteImage(material ? getClanWarTerrainV235(material)!.src : "/game/clan-war/v234/terrain/ground-jungle.png");
  const groundIdentity = state.tacticsV236?.baseTerrain ?? state.terrain;
  const cached = groundCaches.get(groundIdentity);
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
    if (obstacle.id.startsWith("W236-") || obstacle.id.includes("-plane-") || obstacle.id.includes("-swim-")) continue;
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
  for (const route of (state.missionV239 || state.missionV240 || state.missionV241 || state.missionV242 || state.missionV243 || state.missionV244) ? [] : state.map.mandatoryPaths) {
    ctx.beginPath();
    route.forEach((point, i) => { const p = project({ x: (point.x + .5) * state.terrain.cellSize, y: (point.y + .5) * state.terrain.cellSize }); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = "rgba(180,157,101,.1)"; ctx.lineWidth = 31; ctx.lineJoin = "round"; ctx.lineCap = "round"; ctx.stroke();
    ctx.strokeStyle = "rgba(205,186,128,.08)"; ctx.lineWidth = 15; ctx.stroke();
  }
  ctx.restore();
  const result = { canvas, x, y, scale, textured: !!texture }; groundCaches.set(groundIdentity, result); return result;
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
  if (terrainSprite(ctx, id, x, y, bodyHeight)) return true;
  const art = clanWarFieldArt(id, "props"); if (!art) return false;
  const img = spriteImage(art.src); if (!img) return false;
  const [sx, sy, sw, sh] = art.sourceRect, scale = bodyHeight / Math.max(1, art.visibleBounds[3] - art.visibleBounds[1]);
  ctx.drawImage(img, sx, sy, sw, sh, x - art.pivot[0] * scale, y - art.pivot[1] * scale, sw * scale, sh * scale); return true;
}
function terrainSprite(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, height: number): boolean {
  const independent = getClanWarTerrainV235(id);
  const art = independent ?? terrainArt.entries.find(entry => entry.id === id); if (!art) return false;
  const img = spriteImage(art.src); if (!img) return false;
  const bounds = independent?.visibleBounds;
  const scale = height / Math.max(1, independent?.referenceHeight ?? (bounds ? bounds[3] - bounds[1] : art.height));
  ctx.drawImage(img, x - art.pivot[0] * scale, y - art.pivot[1] * scale, art.width * scale, art.height * scale); return true;
}
function combatEffect(ctx: CanvasRenderingContext2D, id: string, age: number, x: number, y: number, height: number, angle = 0): boolean {
  const frame = getClanWarEffectV235(id, age); if (!frame) return false;
  const img = spriteImage(frame.src); if (!img) return false;
  const scale = height / frame.height;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  ctx.drawImage(img, -frame.pivot[0] * scale, -frame.pivot[1] * scale, frame.width * scale, frame.height * scale); ctx.restore(); return true;
}
function missionPropV239(state: RtsFieldV234, target: WarRtsMissionTargetV243): string {
  if (target.visualId) return target.visualId;
  const object = missionViewV239(state)?.objects.find(item => item.id === target.id);
  if (object) return object.kind === "regulator" ? "mission-regulator" : object.kind === "beacon" || object.kind === "decoy" ? "mission-portable-beacon" : "supply-sealed";
  const device = missionViewV239(state)?.devices.find(item => item.id === target.id);
  if (device?.kind === "valve") return device.phase === "ready" ? "mission-valve-open" : "mission-valve-closed";
  if (device?.kind === "circuit") return device.integrity <= 0 ? "mission-circuit-destroyed" : "mission-circuit-intact";
  if (device?.kind === "antenna") return device.integrity > 0 ? "relay-active" : "relay-disabled";
  if (device?.kind === "marker") return device.phase === "ready" ? "beacon-active" : "beacon-disabled";
  if (device?.kind === "filter") return "core-active";
  if (device?.kind === "guard-post") return "W3-S07";
  return "beacon-active";
}
function drawActor(ctx: CanvasRenderingContext2D, unit: RtsActorV234, state: RtsFieldV234, p: FieldPointV234, zoom: number, selected: boolean, reduced: boolean, receipt?: CombatShotReceiptV237, care?: WarRtsCareReceiptV238, work?: RtsWorkReceiptV241) {
  const ice = missionViewV239(state)?.ice;
  const icePatient = ice?.survivorVisible && ice.survivor?.phase === "carried" && ice.survivor.carrierId === unit.id ? ice.survivor : null;
  const iceTow = ice?.sledVisible && ice.sled?.phase === "hauling" && ice.sled.operatorIds.includes(unit.id) ? ice.sled : null;
  const ally = unit.side === "ally", moving = unit.path.length > 0 || !!icePatient?.moving || !!iceTow?.moving;
  const captive = state.missionV238?.relay?.operatorId === unit.id && state.missionV238.relay.phase === "captured";
  const color = captive ? "#d8cbb0" : ally ? "#b3d48b" : "#ef785d";
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(zoom, zoom);
  ctx.fillStyle = "rgba(0,7,4,.5)"; ctx.beginPath(); ctx.ellipse(4, 2, 19, 7, .07, 0, Math.PI * 2); ctx.fill();
  if (selected) { ctx.strokeStyle = "#d8ed9c"; ctx.lineWidth = 1.8; ctx.fillStyle = "rgba(182,217,110,.13)"; ctx.beginPath(); ctx.ellipse(0, 1, 23, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  const attackAge = receipt ? state.time - receipt.at : Infinity;
  const shotFacing = receipt && attackAge < 1.2 ? receipt.facing : unit.facing;
  const attackFacing = Math.cos(shotFacing) - Math.sin(shotFacing) < 0 ? "left" : "right";
  const attackArt = receipt && !reduced ? resolveCombatArtV235(unit.unitId, attackFacing, "attack", combatShotSemanticV237(unit.unitId)) : null;
  const attacking = !icePatient && !iceTow && attackArt?.motion === "attack" && attackAge >= 0 && attackAge < attackArt.frames.length / attackArt.fps;
  const facing = Math.cos(unit.facing) - Math.sin(unit.facing) < 0 ? "left" : "right";
  const patient = care ? state.units.find(other => other.id === care.patientId) : null;
  const careFacing = patient ? patient.x - unit.x - (patient.y - unit.y) < 0 ? "left" : "right" : facing;
  const careArt = care && unit.unitId === "W3-U18" ? resolveCombatArtV235(unit.unitId, careFacing, "stabilize", "field-stabilize") : null;
  const stabilizing = careArt?.motion === "stabilize" && !moving;
  const missionCargo = missionViewV239(state)?.objects.find(object => object.id !== ice?.sled?.id && object.status === "carried" && object.carrierId === unit.id);
  const workTarget = work?.target ?? iceTow;
  const workFacing = workTarget ? workTarget.x - unit.x - (workTarget.y - unit.y) < 0 ? "left" : "right" : facing;
  const workArt = (work && (!moving || iceTow)) || iceTow ? resolveCombatArtV235(unit.unitId, workFacing, "work", work?.semantic ?? "cargo-haul") : null;
  const working = workArt?.motion === "work";
  const cargoArt = missionCargo && (unit.unitId === "W3-U19" || unit.unitId === "W3-U16" && !!state.missionV242) ? resolveCombatArtV235(unit.unitId, facing, "carry", unit.unitId === "W3-U16" ? "carry-trap" : "carry-cargo") : null;
  const carrying = cargoArt?.motion === "carry";
  const patientPose = icePatient ? rtsIcePatientPoseV243(icePatient, reduced) : null;
  const patientCarrierArt = icePatient && unit.unitId === "W3-U17" ? resolveCombatArtV235(unit.unitId, patientPose!.facing, "carry", "carry-patient") : null;
  const motion = patientCarrierArt?.actionSemantic === "carry-patient" ? patientCarrierArt : attacking ? attackArt : stabilizing ? careArt : working ? workArt : carrying ? cargoArt : resolveCombatArtV235(unit.unitId, facing, moving && !reduced ? "walk" : "idle");
  let drawn = false, carriedFrame: CombatFrameV235 | null = null;
  // Use the separately drawn walk for the real screen-space heading. Action
  // and cargo poses retain priority; missing angles keep the existing fallback.
  const canUseDirectional = !attacking && !stabilizing && !working && !carrying && !icePatient && unit.unitId !== "W3-U24" && !(state.missionV242 && unit.unitId === "W3-U16");
  const walkCandidate = canUseDirectional ? resolveDirectionalMotionV244(unit.unitId, unit.facing) : null;
  const travel = directionalTravel.get(ctx.canvas)?.units.get(unit.id);
  const directionalWalk = walkCandidate && travel?.moving ? walkCandidate : null;
  const directional = directionalWalk ?? (canUseDirectional && (!moving || walkCandidate && !travel?.moving) ? resolveDirectionalArtV236(unit.unitId, unit.facing) : null);
  if (directional) {
    for (const candidate of directional.frames) spriteImage(candidate.src);
    const frame = directionalWalk ? directionalTravelFrameV244(directionalWalk, travel?.distance ?? 0, reduced) : directional.frames[0];
    const requested = spriteImage(frame.src), chosen = requested ? frame : directional.frames[0];
    const img = requested ?? spriteImage(chosen.src);
    if (img) { const scale = 68 / (chosen.referenceBodyHeight ?? directional.referenceBodyHeight); ctx.drawImage(img, 0, 0, chosen.width, chosen.height, -chosen.pivot[0] * scale, -chosen.pivot[1] * scale, chosen.width * scale, chosen.height * scale); drawn = true; }
  }
  if (!drawn && motion && motion.frames.length) {
    // Prime the whole independent sequence once; never flash another identity while it loads.
    for (const candidate of motion.frames) spriteImage(candidate.src);
    const frame = combatFrameV235(motion, reduced ? 0 : icePatient && motion === patientCarrierArt ? patientPose!.seconds : attacking ? attackAge : stabilizing ? care!.progress : working ? work?.progress ?? 0 : carrying && !moving ? 0 : state.time);
    const requested = spriteImage(frame.src), chosen = requested ? frame : motion.frames[0];
    const img = requested ?? spriteImage(chosen.src);
    if (img) {
      const [x, y, w, h] = chosen.rect, scale = 68 / motion.referenceBodyHeight;
      if (icePatient && motion === patientCarrierArt) {
        const casualty = resolveClanWarCasualtyArtV243(icePatient.visualRoleId, patientPose!.facing, "carried");
        const placement = casualty ? rtsIcePatientPlacementV243(chosen, motion.referenceBodyHeight, casualty) : null;
        const passenger = casualty ? spriteImage(casualty.frame.src) : null;
        if (casualty && placement && passenger) {
          const [sx, sy, sw, sh] = casualty.frame.rect;
          ctx.drawImage(passenger, sx, sy, sw, sh, placement.x, placement.y, placement.width, placement.height);
        }
      }
      if (iceTow && motion === workArt) {
        const sledFacing = Math.cos(iceTow.facing) - Math.sin(iceTow.facing) < 0 ? "left" : "right";
        const prop = getClanWarTerrainV235(`mission-convoy-sled-${sledFacing}`);
        const sledGround = projectRtsGroundV234(iceTow, displayElevationV239(state, iceTow));
        const actorGround = projectRtsGroundV234(unit, displayElevationV239(state, unit));
        const line = prop ? rtsIceTowLineV243(chosen, motion.referenceBodyHeight, prop, { x: sledGround.x - actorGround.x, y: sledGround.y - actorGround.y }) : null;
        if (line) { ctx.strokeStyle = "#d8c6a0"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(line.from.x, line.from.y); ctx.lineTo(line.to.x, line.to.y); ctx.stroke(); }
      }
      ctx.drawImage(img, x, y, w, h, -chosen.pivot[0] * scale, -chosen.pivot[1] * scale, w * scale, h * scale);
      drawn = true;
      if (motion === cargoArt && carrying) carriedFrame = chosen;
    }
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
  const cargo = state.logisticsV235?.carriedRav[unit.id] ?? 0;
  if (cargo > 0) { ctx.fillStyle = "#d2be7e"; ctx.fillRect(22, -27, 8, 8); ctx.fillStyle = "#efe1b5"; ctx.font = "10px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(cargo), 26, -32); }
  if (state.tacticsV236?.structures.some(work => work.kit.carrierId === unit.id && work.kit.state === "carried")) {
    ctx.strokeStyle = "#d2ba77"; ctx.lineWidth = 1.5; ctx.strokeRect(21, -28, 12, 12); ctx.beginPath(); ctx.moveTo(24, -23); ctx.lineTo(30, -23); ctx.moveTo(27, -26); ctx.lineTo(27, -19); ctx.stroke();
  }
  if (missionCargo) {
    const target = missionTargetsV239(state).find(item => item.id === missionCargo.id);
    const art = target ? missionPropV239(state, target) : "supply-sealed";
    const prop = getClanWarTerrainV235(art);
    const placement = prop && carriedFrame && cargoArt ? rtsCarriedPropPlacementV242(carriedFrame, cargoArt.referenceBodyHeight, prop) : null;
    const img = placement && prop ? spriteImage(prop.src) : null;
    if (img && placement) ctx.drawImage(img, placement.x, placement.y, placement.width, placement.height);
    else fieldProp(ctx, art, -25, -13, art === "mission-trap-folded" ? 10 : 23);
  }
  if (captive) { ctx.fillStyle = "#e2d5b9"; ctx.font = "11px system-ui"; ctx.textAlign = "center"; ctx.fillText("SOUS ESCORTE", 0, -89); }
  if (selected && missionViewV239(state)?.extraction.requestedUnitIds.includes(unit.id)) { ctx.fillStyle = "#bfdcc7"; ctx.font = "10px system-ui"; ctx.textAlign = "center"; ctx.fillText("EN RETOUR", 0, -100); }
  if (selected && state.tacticsV236?.stances[unit.id] === "hold-fire") { ctx.fillStyle = "#c2b992"; ctx.font = "11px system-ui"; ctx.textAlign = "center"; ctx.fillText("CESSEZ-LE-FEU", 0, -89); }
  if (moving && !reduced && !state.paused) { ctx.globalAlpha = .4; combatEffect(ctx, "dust-step", state.time % .4, -4, 8, 35); }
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
  for (const cell of state.explored) {
    const [x, y] = cell.split(",").map(Number), size = WAR_RTS_FOG_SIZE_V234;
    const p = rtsWorldToScreenV234({ x: (x + .5) * size, y: (y + .5) * size }, state, render.camera, render.viewport);
    if (p.x < -160 || p.x > width + 160 || p.y < -100 || p.y > height + 100) continue;
    // Soft overlaps hide the explored-mask resolution rather than outlining its cells.
    fog.save(); fog.translate(p.x, p.y); fog.scale(1, .54);
    const radius = size * 1.45 * render.camera.zoom;
    const edge = fog.createRadialGradient(0, 0, 0, 0, 0, radius);
    edge.addColorStop(0, "rgba(0,0,0,.5)"); edge.addColorStop(.4, "rgba(0,0,0,.38)"); edge.addColorStop(1, "transparent");
    fog.fillStyle = edge; fog.fillRect(-radius, -radius, radius * 2, radius * 2); fog.restore();
  }
  for (const unit of state.units.filter(u => u.side === "ally" && u.status === "active" && u.hp > 0)) {
    const activity = warRtsUnitStateV243(state as WarRtsStateV244, unit);
    if (activity === "boarded" || activity === "transiting" || activity === "isolated") continue;
    const p = rtsWorldToScreenV234(unit, state, render.camera, render.viewport), r = visionWarRts25dV234(state, unit) * render.camera.zoom * .95;
    fog.save(); fog.translate(p.x, p.y); fog.scale(1, .53);
    const gradient = fog.createRadialGradient(0, 0, r * .32, 0, 0, r); gradient.addColorStop(0, "rgba(0,0,0,1)"); gradient.addColorStop(.7, "rgba(0,0,0,.96)"); gradient.addColorStop(1, "rgba(0,0,0,0)"); fog.fillStyle = gradient; fog.beginPath(); fog.arc(0, 0, r, 0, Math.PI * 2); fog.fill(); fog.restore();
  }
  ctx.drawImage(canvas, 0, 0, width, height);
}
function drawMedicalPulses(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234) {
  const completed = state.logisticsV235?.posts.flatMap(p => p.medical.treatments).filter(r => r.status === "completed") ?? [];
  let memory = medicalReceipts.get(ctx.canvas);
  if (!memory || memory.mission !== state.mission.id || state.time < memory.time) {
    memory = { mission: state.mission.id, time: state.time, seen: new Set(completed.map(r => r.id)), pulses: [] };
    medicalReceipts.set(ctx.canvas, memory);
  }
  for (const receipt of completed) {
    if (memory.seen.has(receipt.id)) continue;
    memory.seen.add(receipt.id);
    const patient = state.units.find(u => u.id === receipt.patientId);
    if (patient && receipt.healed > 0) memory.pulses.push({ at: state.time, x: patient.x, y: patient.y });
  }
  memory.time = state.time; memory.pulses = memory.pulses.filter(p => state.time - p.at < .5);
  if (!render.reducedMotion) for (const pulse of memory.pulses) {
    const p = rtsWorldToScreenV234(pulse, state, render.camera, render.viewport);
    combatEffect(ctx, "heal-pulse", state.time - pulse.at, p.x, p.y - 20 * render.camera.zoom, 90 * render.camera.zoom);
  }
}
function updateWorkReceipts(ctx: CanvasRenderingContext2D, state: RtsFieldV234) {
  if (!state.tacticsV236) return null;
  const sites = state.tacticsV236.structures;
  let memory = workReceipts.get(ctx.canvas);
  if (!memory || memory.mission !== state.mission.id || state.time < memory.time) {
    memory = { mission: state.mission.id, time: state.time, progress: new Map(sites.map(site => [site.id, site.progress])), working: new Map(), destroyed: new Set(sites.filter(site => site.phase === "destroyed").map(site => site.id)), breaks: [] };
    workReceipts.set(ctx.canvas, memory);
  }
  for (const site of sites) {
    const previous = memory.progress.get(site.id) ?? 0;
    if (site.progress > previous) memory.working.set(site.id, state.time);
    memory.progress.set(site.id, site.progress);
    if (site.phase === "destroyed" && !memory.destroyed.has(site.id)) { memory.destroyed.add(site.id); memory.breaks.push({ x: site.x, y: site.y, at: state.time }); }
  }
  memory.time = state.time; memory.breaks = memory.breaks.filter(burst => state.time - burst.at < .5);
  return memory;
}
function groundRing(ctx: CanvasRenderingContext2D, project: (point: FieldPointV234) => FieldPointV234, at: FieldPointV234, radius: number, color: string, opacity: number) {
  const points = Array.from({ length: 40 }, (_, i) => project({ x: at.x + Math.cos(i * Math.PI / 20) * radius, y: at.y + Math.sin(i * Math.PI / 20) * radius, level: at.level }));
  ctx.save(); ctx.globalAlpha = opacity; polygon(ctx, points, color); ctx.globalAlpha = .7; ctx.lineWidth = 1; polygon(ctx, points, "transparent", color); ctx.restore();
}
function groundRectangleV238(ctx: CanvasRenderingContext2D, project: (point: FieldPointV234) => FieldPointV234, rect: FieldPointV234 & { width: number; height: number }, color: string, alpha: number) {
  const corners = [{ x: rect.x, y: rect.y }, { x: rect.x + rect.width, y: rect.y }, { x: rect.x + rect.width, y: rect.y + rect.height }, { x: rect.x, y: rect.y + rect.height }].map(point => project({ ...point, level: rect.level }));
  ctx.save(); ctx.globalAlpha = alpha; polygon(ctx, corners, color); ctx.globalAlpha = .8; ctx.lineWidth = 1.3; polygon(ctx, corners, "transparent", color); ctx.restore();
}
function groundArc(ctx: CanvasRenderingContext2D, project: (point: FieldPointV234) => FieldPointV234, at: FieldPointV234, radius: number, facing: number, arc: number, color: string, opacity: number) {
  const points = [project(at), ...Array.from({ length: 29 }, (_, i) => { const angle = facing - arc / 2 + arc * i / 28; return project({ x: at.x + Math.cos(angle) * radius, y: at.y + Math.sin(angle) * radius, level: at.level }); })];
  ctx.save(); ctx.globalAlpha = opacity; polygon(ctx, points, color); ctx.globalAlpha = .65; ctx.lineWidth = 1; polygon(ctx, points, "transparent", color); ctx.restore();
}
function groundArrow(ctx: CanvasRenderingContext2D, project: (point: FieldPointV234) => FieldPointV234, at: FieldPointV234, facing: number, color: string) {
  const start = project(at), end = project({ x: at.x + Math.cos(facing) * 70, y: at.y + Math.sin(facing) * 70, level: at.level });
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
  polygon(ctx, [end, { x: end.x - Math.cos(angle - .45) * 10, y: end.y - Math.sin(angle - .45) * 10 }, { x: end.x - Math.cos(angle + .45) * 10, y: end.y - Math.sin(angle + .45) * 10 }], color); ctx.restore();
}
function drawTacticalOrders(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234) {
  const tactics = state.tacticsV236; if (!tactics) return;
  const project = (point: FieldPointV234) => rtsWorldToScreenV234(point, state, render.camera, render.viewport);
  ctx.save();
  for (const order of tactics.orders) {
    if (!order.unitIds.some(id => render.selected.has(id))) continue;
    const level = warRtsUnitLevelV243(state as WarRtsStateV244, order.unitIds[0]);
    const orderProject = (point: FieldPointV234) => project({ ...point, level });
    const color = order.kind === "patrol" ? "#9ad2bd" : "#d2d794";
    if (order.kind === "patrol") {
      ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.setLineDash([6, 6]); ctx.beginPath();
      order.points.forEach((point, index) => { const p = orderProject(point); if (!index) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      order.points.forEach((point, index) => { const p = orderProject(point); ctx.fillStyle = "#10271f"; ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = color; ctx.font = "600 11px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(index + 1), p.x, p.y + 4); });
    }
    for (const [id, point] of Object.entries(order.slots)) {
      if (!render.selected.has(id)) continue;
      const p = orderProject(point); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(p.x - 4, p.y - 3, 8, 6);
    }
    if (order.kind === "guard") {
      const id = order.unitIds.find(id => render.selected.has(id)), zone = id ? state.combatModifiers?.guardZones[id] : undefined;
      if (zone) groundArc(ctx, orderProject, zone.anchor, zone.radius, zone.facing, zone.arc, color, .035);
      groundArrow(ctx, orderProject, order.points[0], order.facing, color);
    }
  }
  ctx.restore();
}
function drawTacticalPlacement(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234) {
  const plan = render.planning; if (!plan || !render.pointer || !state.tacticsV236 || !state.logisticsV235) return;
  const project = (point: FieldPointV234) => rtsWorldToScreenV234(point, state, render.camera, render.viewport);
  const point = plan.anchor ?? rtsScreenToWorldV234(render.pointer, state, render.camera, render.viewport), p = project(point);
  ctx.save();
  if (plan.kind === "build-structure" && plan.structureId) {
    // Path and clearance validation is throttled only for the ghost. The real
    // command always validates the exact point again before spending any RAV.
    const now = performance.now(), selected = [...render.selected];
    // Paused cancellation may change an occupied footprint without changing
    // time or RAV (a kit that left the depot is not refunded).
    const works = state.tacticsV236.structures.map(site => `${site.id}:${site.phase}`).join(',');
    const key = `${state.mission.id}:${plan.structureId}:${point.x.toFixed(1)}:${point.y.toFixed(1)}:${plan.facing.toFixed(3)}:${selected.join(',')}:${Math.floor(state.time * 4)}:${state.ravRemaining}:${state.power}:${works}`;
    let cached = placementChecks.get(ctx.canvas);
    if (!cached || cached.mission !== state.mission.id || cached.key !== key && now - cached.checkedAt >= 125) {
      cached = { checkedAt: now, mission: state.mission.id, key, result: previewWarRtsBuildV236(state as WarRtsStateV236, plan.structureId, point, plan.facing, selected) }; placementChecks.set(ctx.canvas, cached);
    }
    const pending = cached.key !== key, valid = !pending && cached.result.valid, color = pending ? "#a9b5b0" : valid ? "#c1df99" : "#e3947b";
    ctx.globalAlpha = .45; terrainSprite(ctx, `${plan.structureId}-ready`, p.x, p.y, (plan.structureId === "W3-S01" ? 106 : plan.structureId === "W3-S06" ? 66 : 83) * render.camera.zoom); ctx.globalAlpha = 1;
    groundRing(ctx, project, point, cached.result.radius + 4, color, .15); groundArrow(ctx, project, point, plan.facing, color);
    const access = project({ x: point.x - Math.cos(plan.facing) * (cached.result.radius + 28), y: point.y - Math.sin(plan.facing) * (cached.result.radius + 28) });
    ctx.strokeStyle = color; ctx.strokeRect(access.x - 5, access.y - 4, 10, 8);
    const text = pending ? "Vérification de l’accès…" : valid ? `${cached.result.costRav} RAV · kit à acheminer · cliquer pour placer` : cached.result.reason;
    ctx.font = "12px system-ui"; ctx.textAlign = "center"; const textWidth = ctx.measureText(text).width;
    const tx = bound(p.x, textWidth / 2 + 12, Math.max(textWidth / 2 + 12, render.viewport.width - textWidth / 2 - 12));
    ctx.fillStyle = "#12261fee"; ctx.fillRect(tx - textWidth / 2 - 9, p.y + 24, textWidth + 18, 26); ctx.fillStyle = color; ctx.fillText(text, tx, p.y + 41);
  } else if (plan.kind === "patrol") {
    const points = [...plan.points, point]; ctx.strokeStyle = "#a6d9c3"; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.beginPath();
    points.forEach((at, index) => { const q = project(at); if (index) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }); ctx.stroke(); ctx.setLineDash([]);
    for (const [index, at] of points.entries()) { groundRing(ctx, project, at, 17, "#c0dfb1", .15); const q = project(at); ctx.fillStyle = "#e0e9c6"; ctx.font = "600 12px system-ui"; ctx.textAlign = "center"; ctx.fillText(String(index + 1), q.x, q.y - 14); }
  } else {
    groundRing(ctx, project, point, 22, "#d4dfa1", .14);
    if (plan.kind === "guard-position") groundArc(ctx, project, point, WAR_RTS_TACTICAL_BALANCE_V236.guardRadius, plan.facing, Math.PI * 2 / 3, "#cad997", .045);
    groundArrow(ctx, project, point, plan.facing, "#e0e2b0");
  }
  ctx.restore();
}
interface RtsDrawableV239 { depth: number; level?: number; opacity?: number; aboveFog?: boolean; draw: () => void }
function drawIceTerrainV243(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234, drawables: RtsDrawableV239[]) {
  const ice = missionViewV239(state)?.ice; if (!ice) return;
  const z = render.camera.zoom, project = (point: FieldPointV234) => rtsWorldToScreenV234(point, state, render.camera, render.viewport);
  for (const plate of ice.plates.filter(item => item.known)) {
    const points = [{ x: plate.x, y: plate.y }, { x: plate.x + plate.width, y: plate.y }, { x: plate.x + plate.width, y: plate.y + plate.height }, { x: plate.x, y: plate.y + plate.height }].map(project);
    const center = project({ x: plate.x + plate.width / 2, y: plate.y + plate.height / 2 });
    ctx.save(); polygon(ctx, points, plate.phase === "broken" ? "#152e3b" : "#8eacb4", "#c2d5d5"); ctx.clip();
    const material = plate.phase === "broken" ? "mission-ice-broken" : plate.phase === "cracked" ? "mission-ice-cracked" : "mission-ice-sound";
    const span = (plate.width + plate.height) * SY * z;
    fieldProp(ctx, material, center.x, center.y + span / 2, span);
    ctx.restore();
  }
  const known = new Set(missionTargetsV239(state).map(target => target.id));
  if (known.has(ice.support.id)) {
    const p = project(ice.support);
    groundRing(ctx, project, ice.support, 31, "#c8d2ae", .05);
    if (ice.support.phase === "ready" && visibleRtsPointV239(state, ice.support)) drawables.push({ depth: ice.support.x + ice.support.y, level: 0, draw: () => fieldProp(ctx, "mission-ice-support-braced", p.x, p.y, 37 * z) });
  }
  if (ice.sledVisible && ice.sled && !["returned", "lost"].includes(ice.sled.phase)) {
    const sled = ice.sled, p = project(sled), facing = Math.cos(sled.facing) - Math.sin(sled.facing) < 0 ? "left" : "right";
    drawables.push({ depth: sled.x + sled.y + 2, level: 0, draw: () => fieldProp(ctx, `mission-convoy-sled-${facing}`, p.x, p.y, RTS_ICE_SLED_HEIGHT_V243 * z) });
  }
  if (ice.survivorVisible && ice.survivor) {
    const patient = ice.survivor, pose = rtsIcePatientPoseV243(patient, render.reducedMotion);
    const art = pose.visibleGroundBody ? resolveClanWarCasualtyArtV243(patient.visualRoleId, pose.facing, "ground") : null;
    const img = art ? spriteImage(art.frame.src) : null;
    if (art && img) {
      const p = project(patient), scale = 68 * z / art.referenceBodyHeight, frame = art.frame;
      drawables.push({ depth: patient.x + patient.y + 4, level: 0, draw: () => {
        const [sx, sy, sw, sh] = frame.rect;
        ctx.drawImage(img, sx, sy, sw, sh, p.x - frame.pivot[0] * scale, p.y - frame.pivot[1] * scale, sw * scale, sh * scale);
        ctx.strokeStyle = "#d8bf95"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(p.x, p.y, 22 * z, 9 * z, 0, 0, Math.PI * 2); ctx.stroke();
      } });
    }
  }
}
function drawTraversalTerrainV239(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234, drawables: RtsDrawableV239[]) {
  const contract = missionViewV239(state); if ((!state.missionV239 && !state.missionV240 && !state.missionV241 && !state.missionV242 && !state.missionV243) || !contract) return;
  const z = render.camera.zoom, project = (point: FieldPointV234) => rtsWorldToScreenV234(point, state, render.camera, render.viewport);
  const corners = (rect: { x: number; y: number; width: number; height: number }, level: WarRtsLevelIdV239) => [
    { x: rect.x, y: rect.y, level }, { x: rect.x + rect.width, y: rect.y, level },
    { x: rect.x + rect.width, y: rect.y + rect.height, level }, { x: rect.x, y: rect.y + rect.height, level },
  ].map(project);
  drawIceTerrainV243(ctx, state, render, drawables);
  if (contract.boarding) {
    // The complement of the authored land is water. Its rectangles are joined
    // without strokes; they are collision geometry, never visible game cells.
    ctx.save();
    for (const obstacle of state.terrain.obstacles) if ((obstacle.id.includes("-plane-0-") || state.missionV240 && obstacle.id.startsWith("W240-") && obstacle.kind === "water") && obstacle.shape === "rect") polygon(ctx, corners(obstacle, 0), "#244e57");
    for (const berth of contract.boarding.berths) {
      const start = project(berth), end = project(berth.land);
      ctx.strokeStyle = "#b3c2a780"; ctx.lineWidth = 2 * z; ctx.setLineDash([5 * z, 5 * z]); ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke(); ctx.setLineDash([]);
      groundRing(ctx, project, berth.land, 30, "#c2d2ae", .08);
    }
    const boat = contract.boarding, path = [boat, ...boat.path.slice(boat.waypointIndex)];
    ctx.strokeStyle = "#a4d5ce99"; ctx.lineWidth = 1.5; ctx.setLineDash([7, 6]); ctx.beginPath();
    path.forEach((point, index) => { const p = project(point); if (index) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
    const p = project(boat);
    drawables.push({ depth: boat.x + boat.y + 6, level: 0, aboveFog: true, draw: () => {
      ctx.save();
      if (boat.phase === "destroyed") ctx.globalAlpha *= .48;
      fieldProp(ctx, "mission-coastal-transport", p.x, p.y + 10 * z, 96 * z);
      for (const [index] of (contract.cargo?.lots.filter(lot => lot.status === "delivered") ?? []).entries()) {
        fieldProp(ctx, "mission-cargo-crate-secured", p.x + (index - 1) * 18 * z, p.y - (21 - Math.abs(index - 1) * 4) * z, 20 * z);
      }
      if (boat.phase === "sailing" && !render.reducedMotion) {
        ctx.strokeStyle = "rgba(175,223,215,.36)"; ctx.lineWidth = 2 * z;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(p.x, p.y + (14 + i * 7) * z, (40 + i * 8 + Math.sin(state.time * 2) * 2) * z, (8 + i * 3) * z, 0, 0, Math.PI); ctx.stroke(); }
      }
      ctx.fillStyle = "#11261f"; ctx.fillRect(p.x - 35 * z, p.y - 108 * z, 70 * z, 5 * z);
      ctx.fillStyle = boat.integrity < boat.maxIntegrity * .35 ? "#e8956e" : "#b7d6a5"; ctx.fillRect(p.x - 35 * z, p.y - 108 * z, 70 * z * Math.max(0, boat.integrity / boat.maxIntegrity), 5 * z);
      ctx.font = "600 12px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#e1e9c6"; ctx.fillText(`${boat.load}/${boat.capacity} places · ${boat.passengerIds.length} à bord`, p.x, p.y - 118 * z); ctx.restore();
    } });
  }
  if (contract.tide) {
    const tide = contract.tide, p = project({ x: tide.cave.x + tide.cave.width / 2, y: tide.cave.y + tide.cave.height / 2 });
    groundRectangleV238(ctx, project, tide.cave, tide.phase === "high" ? "#2c5e70" : tide.phase === "warning" ? "#d2ac70" : "#a0b2a1", tide.phase === "high" ? .5 : .25);
    ctx.save(); ctx.textAlign = "center"; ctx.font = "600 12px system-ui"; ctx.fillStyle = tide.phase === "high" ? "#c2e0e9" : "#e5d7a3";
    ctx.fillText(`${tide.phase === "high" ? contract.cargo ? "TREUIL SUSPENDU" : "SUBMERGÉ" : tide.phase === "warning" ? "MARÉE MONTANTE" : contract.cargo ? "FENÊTRE DE CHARGEMENT" : "PASSAGE DES NAGEURS"} · ${Math.ceil(tide.remaining)} s`, p.x, p.y - 12 * z); ctx.restore();
  }
  if (contract.cargo) {
    const cargo = contract.cargo;
    const color = cargo.highRoute.active ? "#bdd397" : "#d2b778";
    groundRing(ctx, project, cargo.highRoute, cargo.highRoute.radius, color, .09);
    const guard = project(cargo.highRoute);
    ctx.save(); ctx.font = "600 12px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = color;
    ctx.fillText(cargo.highRoute.active ? "VOIE HAUTE TENUE" : "GARDE DE LA VOIE HAUTE", guard.x, guard.y - 20 * z); ctx.restore();
    for (const lot of cargo.lots.filter(lot => lot.status === "ground" && lot.hauled > 0)) {
      const start = project(cargo.winch), end = project(lot);
      ctx.save(); ctx.strokeStyle = "#d3c7a2"; ctx.lineWidth = 2 * z;
      ctx.beginPath(); ctx.moveTo(start.x, start.y - 32 * z); ctx.lineTo(end.x, end.y - 15 * z); ctx.stroke(); ctx.restore();
    }
  }
  for (const plane of contract.levels.filter(level => level.id > 0)) {
    drawables.push({ depth: -Infinity, level: plane.id, draw: () => {
      for (const rect of plane.walkableRects) {
        const deck = corners(rect, plane.id), drop = 11 * z;
        if (contract.ice) {
          // The two ramps and ledge use their actual collision/elevation
          // coordinates. No wooden canopy or automatic ladder is invented.
          for (const [fromY, toY] of [[rect.y, rect.y + 100], [rect.y + 100, rect.y + rect.height - 100], [rect.y + rect.height - 100, rect.y + rect.height]]) {
            const segment = { x: rect.x, y: fromY, width: rect.width, height: toY - fromY };
            const top = corners(segment, plane.id);
            const base = [{ x: rect.x, y: fromY }, { x: rect.x + rect.width, y: fromY }, { x: rect.x + rect.width, y: toY }, { x: rect.x, y: toY }].map(point => project({ ...point, renderHeight: 0 }));
            polygon(ctx, [top[1], top[2], base[2], base[1]], "#405f6a");
            polygon(ctx, [top[2], top[3], base[3], base[2]], "#64828c");
            polygon(ctx, top, "#9eb1b0", "#d4dfd8");
            ctx.save(); ctx.clip();
            const center = project({ x: rect.x + rect.width / 2, y: (fromY + toY) / 2, level: plane.id });
            fieldProp(ctx, "ridge", center.x, center.y + 20 * z, 70 * z); ctx.restore();
          }
          continue;
        }
        if (contract.beacon && rect.height > 100) {
          // A piton uses the collision footprint and the same elevation as its
          // occupants. It is not a canopy prop placed over an unrelated rock.
          const ground = corners(rect, 0), texture = getClanWarTerrainV235("ridge");
          polygon(ctx, [deck[1], deck[2], ground[2], ground[1]], "#394b46");
          polygon(ctx, [deck[2], deck[3], ground[3], ground[2]], "#596155");
          polygon(ctx, deck, "#96937b", "#b3b39b");
          ctx.save(); ctx.clip();
          const img = texture ? spriteImage(texture.src) : null;
          if (img) {
            const pattern = ctx.createPattern(img, "repeat");
            if (pattern) { pattern.setTransform(new DOMMatrix().scale(.45 * z)); ctx.fillStyle = pattern; ctx.globalAlpha *= .75; ctx.fill(); }
          }
          ctx.restore();
          continue;
        }
        polygon(ctx, [deck[1], deck[2], { x: deck[2].x, y: deck[2].y + drop }, { x: deck[1].x, y: deck[1].y + drop }], "#252b1f");
        polygon(ctx, [deck[2], deck[3], { x: deck[3].x, y: deck[3].y + drop }, { x: deck[2].x, y: deck[2].y + drop }], "#333727");
        polygon(ctx, deck, plane.id === 2 ? "#6e7351" : "#736d4d", "#b4ac7d");
        ctx.save(); ctx.clip(); ctx.strokeStyle = "rgba(34,39,25,.45)"; ctx.lineWidth = 1.3 * z;
        const alongX = rect.width > rect.height, length = alongX ? rect.width : rect.height;
        for (let step = 18; step < length; step += 32) {
          const a = project({ x: rect.x + (alongX ? step : 0), y: rect.y + (alongX ? 0 : step), level: plane.id });
          const b = project({ x: rect.x + (alongX ? step : rect.width), y: rect.y + (alongX ? rect.height : step), level: plane.id });
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
        // Independent source art adds the material detail; the footprint and
        // elevation are still the exact walkable surface used by simulation.
        const p = project({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, level: plane.id });
        if (!contract.beacon) fieldProp(ctx, "mission-canopy-platform", p.x, p.y + 18 * z, 58 * z); ctx.restore();
      }
    } });
  }
  for (const volume of contract.beacon || contract.ice ? [] : state.scenarioControl?.sightVolumes?.filter(volume => volume.minHeight > 0) ?? []) {
    const at = { x: volume.x + volume.width / 2, y: volume.y + volume.height / 2 };
    const p = project({ ...at, renderHeight: (volume.minHeight + volume.maxHeight) / 2 });
    drawables.push({ depth: at.x + at.y, level: volume.minHeight > 110 ? 2 : 1, draw: () => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, .53);
      const radius = (volume.width + volume.height) * .32 * z, foliage = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
      foliage.addColorStop(0, "rgba(74,103,49,.55)"); foliage.addColorStop(.7, "rgba(62,88,44,.3)"); foliage.addColorStop(1, "transparent");
      ctx.fillStyle = foliage; ctx.fillRect(-radius, -radius, radius * 2, radius * 2); ctx.restore();
      fieldProp(ctx, "fern-dense", p.x - 26 * z, p.y + 15 * z, 72 * z); fieldProp(ctx, "fern-dense", p.x + 32 * z, p.y + 5 * z, 65 * z);
    } });
  }
  if (state.missionV241) for (const obstacle of state.missionV241.planeTerrains[1].obstacles.filter(item => item.opaque && !item.id.endsWith("tower-base"))) {
    const at = { x: obstacle.x + obstacle.width / 2, y: obstacle.y + obstacle.height / 2, level: 1 }, p = project(at);
    drawables.push({ depth: at.x + at.y, level: 1, draw: () => fieldProp(ctx, "ruined-arch", p.x, p.y, 100 * z) });
  }
  for (const connection of contract.connections) {
    if (contract.ice) { for (const endpoint of [connection.from, connection.to]) groundRing(ctx, project, endpoint, 14, "#d0ddd1", .04); continue; }
    const color = connection.phase === "cut" ? "#cb8669" : connection.phase === "secured" ? "#c8d597" : "#e0bd79";
    const lower = project(connection.from), upper = project(connection.to);
    drawables.push({ depth: connection.from.x + connection.from.y - 2, level: Math.min(connection.from.level, connection.to.level), draw: () => {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = (connection.kind === "anchor" ? 2 : 5) * z;
      if (connection.phase !== "secured") ctx.setLineDash([7 * z, 6 * z]);
      ctx.beginPath(); ctx.moveTo(lower.x, lower.y); ctx.lineTo(upper.x, upper.y); ctx.stroke();
      if (connection.kind === "stairs") {
        const length = Math.hypot(upper.x - lower.x, upper.y - lower.y), nx = -(upper.y - lower.y) / Math.max(1, length), ny = (upper.x - lower.x) / Math.max(1, length);
        ctx.strokeStyle = "#d2ceb1"; ctx.lineWidth = 2 * z; ctx.setLineDash([]);
        for (let step = 1; step < 12; step++) { const x = lower.x + (upper.x - lower.x) * step / 12, y = lower.y + (upper.y - lower.y) * step / 12; ctx.beginPath(); ctx.moveTo(x - nx * 8 * z, y - ny * 8 * z); ctx.lineTo(x + nx * 8 * z, y + ny * 8 * z); ctx.stroke(); }
      }
      ctx.restore();
    } });
    for (const endpoint of [connection.from, connection.to]) {
      const p = project(endpoint);
      drawables.push({ depth: endpoint.x + endpoint.y + 2, level: endpoint.level, draw: () => {
        if (connection.kind === "anchor") fieldProp(ctx, connection.phase === "cut" ? "mission-canopy-anchor-cut" : "mission-canopy-anchor-intact", p.x, p.y + 5 * z, 42 * z);
        ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.5 * z; ctx.beginPath(); ctx.ellipse(p.x, p.y, 19 * z, 9 * z, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      } });
    }
  }
  const prey = contract.prey;
  if (prey?.phase === "crossing") {
    const p = project(prey), art = resolveClanWarFaunaV239("understory-prey", "right");
    drawables.push({ depth: prey.x + prey.y + 4, level: 0, draw: () => {
      if (!art) return;
      for (const frame of art.frames) spriteImage(frame.src);
      const frame = clanWarFaunaFrameV239(art, render.reducedMotion ? 0 : state.time), img = spriteImage(frame.src); if (!img) return;
      const scale = 55 * z / art.referenceBodyHeight, [x, y, w, h] = frame.rect;
      ctx.drawImage(img, x, y, w, h, p.x - frame.pivot[0] * scale, p.y - frame.pivot[1] * scale, w * scale, h * scale);
    } });
  }
  if (prey?.phase === "warning") {
    ctx.save(); ctx.fillStyle = "#392c1fe8"; ctx.fillRect(render.viewport.width / 2 - 190, 118, 380, 32);
    ctx.fillStyle = "#ebcd92"; ctx.font = "600 13px system-ui"; ctx.textAlign = "center"; ctx.fillText(`Proie attirée au sol · traversée dans ${Math.ceil(prey.remaining)} s`, render.viewport.width / 2, 139); ctx.restore();
  }
}
export function drawRts25dV234(ctx: CanvasRenderingContext2D, state: RtsFieldV234, render: RtsRenderV234) {
  const previousTravel = directionalTravel.get(ctx.canvas);
  const sameMission = previousTravel?.mission === state.mission.id;
  directionalTravel.set(ctx.canvas, { mission: state.mission.id, units: new Map(state.units.map(unit => [unit.id,
    updateDirectionalTravelV244(sameMission ? previousTravel!.units.get(unit.id) : undefined,
      { time: state.time, x: unit.x, y: unit.y, level: warRtsUnitLevelV243(state as WarRtsStateV244, unit) })])) });
  if (!effectsPrimed) { for (const effect of CLAN_WAR_COMBAT_ART_V235.effects) for (const frame of effect.frames) spriteImage(frame.src); effectsPrimed = true; }
  const { camera, viewport, selected } = render, { width, height } = viewport, z = camera.zoom;
  ctx.clearRect(0, 0, width, height); ctx.fillStyle = "#101b16"; ctx.fillRect(0, 0, width, height);
  const center = projectRtsGroundV234(camera, displayElevationV239(state, camera));
  const ground = terrainGround(state);
  ctx.drawImage(ground.canvas, (ground.x - center.x) * z + width / 2, (ground.y - center.y) * z + height / 2, ground.canvas.width / ground.scale * z, ground.canvas.height / ground.scale * z);
  const project = (p: FieldPointV234) => rtsWorldToScreenV234(p, state, camera, viewport), palette = groundPalette(state);
  const drawables: RtsDrawableV239[] = [];
  const contract = missionViewV239(state);
  const physicalMission = contract?.mode === "physical";
  const missionTargets = physicalMission ? missionTargetsV239(state) : [];
  drawTraversalTerrainV239(ctx, state, render, drawables);
  const visibleEnemies = new Set(visibleWarRts25dEnemiesV234(state).map(u => u.id));
  const observedEffects = state.effects.filter(effect => {
    const target = effect.targetId ? state.units.find(unit => unit.id === effect.targetId) : null;
    const point = { x: effect.x, y: effect.y, level: target ? warRtsUnitLevelV243(state as WarRtsStateV244, target) : effect.level ?? 0 };
    return combatEffectVisibleV237(effect, visibleEnemies, effect.kind === "impact" || effect.side === "enemy" && effect.kind !== "shot" ? visibleRtsPointV239(state, point) : true);
  });
  const combatMemory = updateCombatPresentationV237(combatReceipts.get(ctx.canvas), { mission: state.mission, time: state.time, nextEffect: state.nextEffect, effects: observedEffects });
  combatReceipts.set(ctx.canvas, combatMemory);
  const workMemory = updateWorkReceipts(ctx, state);
  const careMemory = updateWarRtsCarePresentationV238(carePresentations.get(ctx.canvas), { mission: state.mission, time: state.time, jobs: state.logisticsV235?.jobs ?? [] });
  carePresentations.set(ctx.canvas, careMemory);
  const craftMemory = updateRtsWorkPresentationV241(craftPresentations.get(ctx.canvas), {
    missionId: state.mission.id, time: state.time, jobs: [...cargoWorkJobsV241({ units: state.units, missionV240: state.missionV240 ?? null }), ...beaconWorkJobsV241({ units: state.units, missionV241: state.missionV241 ?? null }), ...passageWorkJobsV242({ units: state.units, missionV242: state.missionV242 ?? null }, missionTargets), ...iceWorkJobsV243({ units: state.units, missionV243: state.missionV243 ?? null })],
  });
  craftPresentations.set(ctx.canvas, craftMemory);
  const knownMissionIds = new Set(missionTargets.map(target => target.id));
  const selectedBodies = state.units.filter(unit => selected.has(unit.id) && unit.hp > 0 && unit.status === "active" && warRtsUnitStateV243(state as WarRtsStateV244, unit) !== "boarded" && warRtsUnitLevelV243(state as WarRtsStateV244, unit) === 0).map(unit => {
    const p = project(unit); return { x: p.x - 19 * z, y: p.y - 72 * z, width: 38 * z, height: 65 * z, depth: unit.x + unit.y + 4 };
  });
  const representedObstacles = new Set([
    ...(contract?.devices ?? []).filter(device => device.kind === "panel" && knownMissionIds.has(device.id)).map(device => device.id),
    ...(contract?.hazards ?? []).filter(hazard => hazard.phase === "collapsed" && knownMissionIds.has(hazard.id)).map(hazard => hazard.id),
  ]);
  for (const route of contract?.routes ?? []) {
    if (!knownMissionIds.has(route.id)) continue;
    if (contract?.ice) {
      if (route.id.endsWith("moraine")) groundRectangleV238(ctx, project, route, "#a4a797", .48);
      continue;
    }
    if (contract?.ford && route.kind === "ford") {
      groundRectangleV238(ctx, project, route, route.id.endsWith("deep-ford") ? "#316e75" : "#6eaaa4", .42);
      ctx.save(); ctx.strokeStyle = "#b3d2c075"; ctx.lineWidth = 1.1 * z;
      for (let n = 1; n <= 5; n++) {
        const x = route.x + route.width * n / 6, y = route.y + route.height * (.2 + n % 3 * .22);
        const a = project({ x, y }), b = project({ x: x + 17, y: y + 22 });
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.restore();
    }
    groundRectangleV238(ctx, project, route, route.kind === "bridge" ? "#d6bd89" : "#8abfba", .1);
    const entry = project(route.entry), end = project(route.exit);
    ctx.save(); ctx.strokeStyle = route.kind === "bridge" ? "#cfbb86" : "#86b8b2"; ctx.lineWidth = 1.5; ctx.setLineDash([6 * z, 5 * z]); ctx.beginPath(); ctx.moveTo(entry.x, entry.y); ctx.lineTo(end.x, end.y); ctx.stroke(); ctx.restore();
    if (route.kind === "bridge") {
      const at = { x: route.x + route.width / 2, y: route.y + route.height / 2 }, p = project(at), target = missionTargets.find(target => target.id === route.id);
      drawables.push({ depth: at.x + at.y - 20, draw: () => fieldProp(ctx, contract?.ford ? "mission-root-bridge" : target?.visualId ?? "bridge", p.x, p.y + 10 * z, 62 * z) });
    }
  }
  for (const hazard of contract?.hazards ?? []) {
    if (!knownMissionIds.has(hazard.id)) continue;
    const color = hazard.phase === "collapsed" ? "#bb8d6a" : hazard.phase === "warning" ? "#e0b15f" : "#a4a88a";
    const opacity = hazard.phase === "warning" && !render.reducedMotion ? .10 + .05 * Math.sin(state.time * 5) : .08;
    groundRectangleV238(ctx, project, hazard, color, opacity);
    const at = { x: hazard.x + hazard.width / 2, y: hazard.y + hazard.height / 2 }, p = project(at);
    if (hazard.phase === "collapsed") {
      const target = missionTargets.find(target => target.id === hazard.id);
      drawables.push({ depth: at.x + at.y + 4, draw: () => fieldProp(ctx, target?.visualId ?? "rock", p.x, p.y + 12 * z, Math.min(115, Math.max(50, (hazard.width + hazard.height) * .3)) * z) });
    }
    if (hazard.phase === "warning") {
      ctx.save(); ctx.font = "600 13px system-ui"; ctx.textAlign = "center"; const label = `EFFONDREMENT · ${Math.max(0, Math.ceil(hazard.collapseAt - state.time))} s`;
      const size = ctx.measureText(label).width; ctx.fillStyle = "#352717ef"; ctx.fillRect(p.x - size / 2 - 9, p.y - 38 * z, size + 18, 26); ctx.fillStyle = "#efca84"; ctx.fillText(label, p.x, p.y - 38 * z + 18); ctx.restore();
    }
  }
  for (const transport of contract?.transports ?? []) {
    if (!knownMissionIds.has(transport.id) || transport.phase === "missed") continue;
    const points = [transport, ...transport.path.slice(transport.waypointIndex)];
    ctx.save(); ctx.strokeStyle = "rgba(148,200,190,.35)"; ctx.lineWidth = 1; ctx.setLineDash([4, 7]); ctx.beginPath(); points.forEach((point, index) => { const p = project(point); if (index) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.stroke(); ctx.restore();
  }
  for (const obstacle of state.terrain.obstacles) {
    if (representedObstacles.has(obstacle.id)) continue;
    if (state.missionV244 && obstacle.id.startsWith("W244-")) {
      // Draw the real contact rectangle. A sprite scaled to the longest side
      // would hide narrow gates and incorrectly cover both approaches.
      const corners = [
        { x: obstacle.x, y: obstacle.y }, { x: obstacle.x + obstacle.width, y: obstacle.y },
        { x: obstacle.x + obstacle.width, y: obstacle.y + obstacle.height }, { x: obstacle.x, y: obstacle.y + obstacle.height },
      ].map(project);
      const top = corners.map(p => ({ x: p.x, y: p.y - 13 * z }));
      polygon(ctx, corners, "#152324");
      for (let side = 1; side <= 2; side++) polygon(ctx, [corners[side], corners[side + 1], top[side + 1], top[side]], "#263439");
      polygon(ctx, top, "#46504c", "#828d7b");
      continue;
    }
    if (obstacle.id.startsWith("W236-") || obstacle.id.includes("-plane-") || obstacle.id.includes("-swim-")) continue;
    if (state.missionV240 && obstacle.id.startsWith("W240-") && obstacle.kind === "water") continue;
    if (state.missionV241 && obstacle.id.startsWith("W241-") && obstacle.id.endsWith("-cliff")) continue;
    if (contract?.ice && obstacle.kind === "water") {
      // Broken plates are painted from the public observation above, never
      // from hidden current collision state. Permanent crevasses are terrain.
      if (!obstacle.id.includes("-chasm-")) continue;
      const corners = [{ x: obstacle.x, y: obstacle.y }, { x: obstacle.x + obstacle.width, y: obstacle.y }, { x: obstacle.x + obstacle.width, y: obstacle.y + obstacle.height }, { x: obstacle.x, y: obstacle.y + obstacle.height }].map(project);
      ctx.save(); polygon(ctx, corners, "#183442", "#a4c1c8"); ctx.clip();
      polygon(ctx, [corners[0], corners[1], { x: corners[1].x, y: corners[1].y + 27 * z }, { x: corners[0].x, y: corners[0].y + 27 * z }], "#5c8596");
      ctx.strokeStyle = "#7ca4b378"; ctx.lineWidth = 1.2 * z;
      for (let x = obstacle.x + 23; x < obstacle.x + obstacle.width; x += 53) {
        const a = project({ x, y: obstacle.y }), b = project({ x: x + 7, y: obstacle.y + 28 });
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y + 19 * z); ctx.stroke();
      }
      ctx.restore(); continue;
    }
    // River banks use their actual collision footprint. An ellipse based on
    // the longest side would visually cover the bridge and ford openings.
    if (obstacle.shape === "rect" && (obstacle.kind === "water" || obstacle.kind === "lava")) {
      const corners = [{ x: obstacle.x, y: obstacle.y }, { x: obstacle.x + obstacle.width, y: obstacle.y }, { x: obstacle.x + obstacle.width, y: obstacle.y + obstacle.height }, { x: obstacle.x, y: obstacle.y + obstacle.height }].map(project);
      const lava = obstacle.kind === "lava";
      ctx.save(); polygon(ctx, corners, lava ? "#9b4a2d" : palette.water, lava ? "#dc9562" : "#648277"); ctx.clip();
      const flow = render.reducedMotion ? 0 : state.time * 7;
      ctx.strokeStyle = lava ? "rgba(241,175,101,.3)" : "rgba(153,195,181,.24)"; ctx.lineWidth = 1;
      for (let offset = -36; offset < obstacle.height + 36; offset += 36) {
        const y = obstacle.y + offset + flow % 36;
        const start = project({ x: obstacle.x + 12, y }), mid = project({ x: obstacle.x + obstacle.width * .55, y: y + 11 }), end = project({ x: obstacle.x + obstacle.width - 12, y: y + 3 });
        ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.quadraticCurveTo(mid.x, mid.y, end.x, end.y); ctx.stroke();
      }
      ctx.restore(); continue;
    }
    const at = obstacle.shape === "rect" ? { x: obstacle.x + obstacle.width / 2, y: obstacle.y + obstacle.height / 2 } : obstacle;
    const p = project(at), radius = obstacle.radius || Math.max(obstacle.width, obstacle.height) * .5;
    if (p.x < -150 * z || p.x > width + 150 * z || p.y < -180 * z || p.y > height + 180 * z) continue;
    if (obstacle.kind === "water" || obstacle.kind === "lava") {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z);
      const lava = obstacle.kind === "lava";
      ctx.fillStyle = lava ? "#a75126" : palette.water; ctx.strokeStyle = lava ? "#e8a24d" : "#648277"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.1, radius * .57, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = lava ? "rgba(255,192,87,.4)" : "rgba(159,190,166,.2)"; ctx.beginPath(); ctx.ellipse(i * 6 - 5, i * 5 - 8, radius * .6, 3, -.12, .2, Math.PI * .9); ctx.stroke(); }
      terrainSprite(ctx, lava ? "lava-fissure" : "water-pool", 0, radius * .45, radius * 1.15);
      ctx.restore(); continue;
    }
    drawables.push({ depth: at.x + at.y, draw: () => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z);
      if (obstacle.kind === "door") { if (!state.power) fieldProp(ctx, "barrier-intact", 0, 0, 78); }
      else {
        const n = noise(obstacle.x, obstacle.y), forest = state.map.id === "W3-MAP05" || state.map.id === "W3-MAP06";
        const volcanic = state.map.id === "W3-MAP03" || state.map.id === "W3-MAP04", ice = state.map.id === "W3-MAP09";
        const id = obstacle.id.includes("-trunk-") ? "jungle-tree" : volcanic ? "volcanic-rock" : ice ? "ice-rock" : forest && n > .7 ? "jungle-tree" : n > .84 ? "ruined-arch" : n > .76 ? "spire" : "boulder";
        const high = id === "jungle-tree" ? 155 : id === "ruined-arch" || id === "spire" ? 95 : 61;
        const propArt = getClanWarTerrainV235(id) ?? terrainArt.entries.find(entry => entry.id === id);
        const bounds = propArt ? rtsSpriteBoundsV239(propArt, p.x, p.y, (high + radius * .4) * z) : { x: p.x - radius * z, y: p.y - (high + radius * .4) * z, width: radius * 2 * z, height: (high + radius * .4) * z };
        ctx.globalAlpha *= rtsOccludingPropOpacityV239(bounds, at.x + at.y, selectedBodies);
        if (!terrainSprite(ctx, id, 0, 0, high + radius * .4)) drawRock(ctx, 0, 0, radius * 1.1, Math.max(22, obstacle.elevation || 38), n * 800, palette);
      }
      ctx.restore();
    } });
  }
  for (const cover of state.terrain.covers) {
    if (contract?.levels.length && !contract.levels[0].walkableRects.some(rect => cover.x >= rect.x && cover.x <= rect.x + rect.width && cover.y >= rect.y && cover.y <= rect.y + rect.height)) continue;
    const p = project(cover); if (p.x < -70 || p.x > width + 70 || p.y < -70 || p.y > height + 70) continue;
    drawables.push({ depth: cover.x + cover.y, draw: () => { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z); if (!terrainSprite(ctx, contract?.ice ? "ice-rock" : state.map.worldStratum === "subsurface" ? "glow-mushrooms" : "fern-dense", 0, 0, 42)) drawCover(ctx, { x: 0, y: 0 }, cover.radius * .9, palette, cover.x + cover.y); ctx.restore(); } });
  }
  const environment = warRtsEnvironmentalWindowV234(state);
  for (const hazard of physicalMission ? [] : state.terrain.hazards) {
    const p = project(hazard); ctx.strokeStyle = environment.active ? "#ef8f52" : "#d8c27688"; ctx.fillStyle = environment.active ? "#a84f3438" : "#b59e4420"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, hazard.radius * z, hazard.radius * z * .5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = environment.active ? "#f2b879" : "#b9af7d"; ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; ctx.fillText("!", p.x, p.y + 4);
  }
  for (const unit of state.units) {
    if (unit.status !== "active" || unit.hp <= 0 || (unit.side === "enemy" && !visibleEnemies.has(unit.id))) continue;
    if (warRtsUnitStateV243(state as WarRtsStateV244, unit) === "boarded") continue;
    const unitLevel = warRtsUnitLevelV243(state as WarRtsStateV244, unit);
    const p = project(unit); if (p.x < -90 || p.x > width + 90 || p.y < -100 || p.y > height + 90) continue;
    if (selected.has(unit.id) && unit.path.length) {
      ctx.beginPath(); ctx.moveTo(p.x, p.y); for (const point of unit.path) { const q = project({ ...point, level: unitLevel }); ctx.lineTo(q.x, q.y); }
      ctx.strokeStyle = "rgba(205,229,151,.37)"; ctx.lineWidth = 1; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
    }
    const transit = contract?.transits.find(item => item.unitId === unit.id);
    drawables.push({ depth: unit.x + unit.y + 4, level: transit ? Math.max(transit.from.level, transit.to.level) : unitLevel, opacity: transit && selected.has(unit.id) ? 1 : undefined, draw: () => drawActor(ctx, unit, state, p, z, selected.has(unit.id), render.reducedMotion, combatMemory.shots.get(unit.id), careMemory.active.get(unit.id), craftMemory.workers.get(unit.id)) });
  }
  const extractionPoint = physicalMission ? contract!.extraction : state.terrain.extraction;
  const extraction = project(extractionPoint);
  ctx.setLineDash([12, 8]);
  if (physicalMission) {
    const exits = new Map<string, FieldPointV234 & { radius: number }>();
    for (const target of missionTargets.filter(target => target.kind === "extraction")) exits.set(`${target.x},${target.y}`, { ...target, radius: target.radius ?? contract!.extraction.radius });
    for (const marker of contract!.devices.filter(device => device.kind === "marker" && device.phase === "ready" && knownMissionIds.has(device.id))) exits.set(`${marker.x},${marker.y}`, { ...marker, radius: contract!.extraction.radius });
    for (const exit of exits.values()) groundRing(ctx, project, exit, exit.radius, "#a2caca", .05);
  }
  else { ctx.strokeStyle = "#a2caca"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(extraction.x, extraction.y, 50 * z, 24 * z, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.setLineDash([]);
  if (!state.logisticsV235) drawables.push({ depth: state.terrain.extraction.x + state.terrain.extraction.y - 30, draw: () => fieldProp(ctx, "relay-active", extraction.x - 25 * z, extraction.y - 10 * z, 78 * z) });
  if (!render.reducedMotion) {
    if (physicalMission) {
      const requestedExits = new Map<string, FieldPointV234>();
      for (const uid of contract!.extraction.requestedUnitIds) { const exit = warRtsMissionExitV244(state as WarRtsStateV244, uid); if (exit) requestedExits.set(`${exit.x},${exit.y}`, exit); }
      for (const exit of requestedExits.values()) { const p = project(exit); combatEffect(ctx, "extraction-ring", state.time, p.x, p.y + 15 * z, 128 * z); }
    } else if (state.extractionRequested) combatEffect(ctx, "extraction-ring", state.time, extraction.x, extraction.y + 15 * z, 128 * z);
  }
  for (const post of state.logisticsV235?.posts ?? []) {
    if (post.owner !== "ally" && !visibleRtsPointV239(state, post)) continue;
    const p = project(post), color = post.owner === "ally" ? "#b3d48b" : post.owner === "enemy" ? "#ec9878" : "#d2be86";
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color + "10"; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, post.radius * .82 * z, post.radius * .42 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    drawables.push({ depth: post.x + post.y - 8, draw: () => {
      fieldProp(ctx, post.kind === "cache" ? "W3-S03" : post.medical.phase === "ready" ? "W3-S11" : "relay-active", p.x, p.y, (post.kind === "depot" ? 86 : 56) * z);
      if (post.owner !== "ally" && post.captureProgress > 0 || post.medical.phase === "building") {
        const fraction = post.medical.phase === "building" ? post.medical.progress / post.medical.required : post.captureProgress / post.captureRequired;
        ctx.fillStyle = "#102019"; ctx.fillRect(p.x - 27 * z, p.y - 95 * z, 54 * z, 4 * z);
        ctx.fillStyle = color; ctx.fillRect(p.x - 27 * z, p.y - 95 * z, 54 * z * fraction, 4 * z);
      }
    } });
  }
  for (const drop of state.logisticsV235?.drops ?? []) {
    if (!visibleRtsPointV239(state, drop)) continue;
    const p = project(drop);
    drawables.push({ depth: drop.x + drop.y, draw: () => fieldProp(ctx, "supply-open", p.x, p.y, 23 * z) });
  }
  for (const site of state.tacticsV236?.structures ?? []) {
    if (site.phase === "cancelled") continue;
    const p = project(site), ready = site.phase === "ready", ruined = site.phase === "destroyed", building = site.phase === "building";
    if (p.x < -160 || p.x > width + 160 || p.y < -160 || p.y > height + 160) continue;
    const active = !!state.logisticsV235 && warRtsStructureActiveV236(state as WarRtsStateV236, site);
    const color = ruined ? "#9e7a63" : active ? "#c9dda0" : "#d0b779";
    if (!ruined) {
      groundRing(ctx, project, site, site.radius + 3, color, .09);
      if (active && site.structureId !== "W3-S01") groundArc(ctx, project, site, site.radius + 52, site.facing, Math.PI * .9, color, .09);
      const approach = project(site.approach); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(approach.x - 3 * z, approach.y - 3 * z, 6 * z, 6 * z);
    }
    drawables.push({ depth: site.x + site.y, draw: () => {
      ctx.save();
      ctx.fillStyle = "rgba(2,8,5,.36)"; ctx.beginPath(); ctx.ellipse(p.x + 5 * z, p.y + 3 * z, (site.radius + 12) * z, (site.radius + 12) * .45 * z, 0, 0, Math.PI * 2); ctx.fill();
      if (!ready && !ruined) ctx.globalAlpha = building ? .3 + .7 * site.progress / site.requiredSeconds : .22;
      const size = ruined ? site.structureId === "W3-S01" ? 60 : 48 : site.structureId === "W3-S01" ? 106 : site.structureId === "W3-S06" ? 66 : 83;
      terrainSprite(ctx, `${site.structureId}-${ruined ? "destroyed" : "ready"}`, p.x, p.y, size * z);
      ctx.restore();
      if (building && !render.reducedMotion && !state.paused && state.time - (workMemory?.working.get(site.id) ?? -Infinity) < .15) combatEffect(ctx, "construction-dust", state.time, p.x, p.y + 5 * z, 58 * z);
      if (building || ready) {
        ctx.fillStyle = "#12261b"; ctx.fillRect(p.x - 25 * z, p.y - (size + 8) * z, 50 * z, 4 * z);
        ctx.fillStyle = color; ctx.fillRect(p.x - 25 * z, p.y - (size + 8) * z, 50 * z * (ready ? site.hp / site.maxHp : site.progress / site.requiredSeconds), 4 * z);
      }
    } });
    if (site.kit.state === "ground") { const kit = project(site.kit); drawables.push({ depth: site.kit.x + site.kit.y, draw: () => fieldProp(ctx, "supply-open", kit.x, kit.y, 26 * z) }); }
  }
  const currentObjective = physicalMission ? null : state.objectives.find(o => !o.completed);
  for (const objective of physicalMission ? [] : state.objectives) {
    const p = project(objective); if (p.x < -100 || p.x > width + 100 || p.y < -100 || p.y > height + 100) continue;
    drawables.push({ depth: objective.x + objective.y, draw: () => {
      fieldProp(ctx, objective.completed ? "beacon-disabled" : objective.kind === "repair" || objective.kind === "install" ? "core-active" : "beacon-active", p.x, p.y, 70 * z);
    } });
  }
  if (!physicalMission && state.escort && !state.escort.extracted) {
    const escort = state.escort, p = project(escort);
    const known = escort.secured || visibleRtsPointV239(state, escort);
    if (known) drawables.push({ depth: escort.x + escort.y, draw: () => fieldProp(ctx, "supply-sealed", p.x, p.y, 34 * z) });
  }
  for (const target of missionTargets) {
    if (target.kind === "unit" || target.kind === "extraction" || target.kind === "route" || target.kind === "hazard" || target.kind === "connection" || target.id === contract?.boarding?.id || target.carrierId) continue;
    const object = missionViewV239(state)?.objects.find(item => item.id === target.id);
    if (object && ["extracted", "lost", "delivered", "destroyed"].includes(object.status)) continue;
    if (contract?.ford?.trap?.id === target.id && !contract.ford.trapVisible) continue;
    if (contract?.ice && (target.id === contract.ice.sled?.id || target.id === contract.ice.support.id || contract.ice.plates.some(plate => plate.id === target.id))) continue;
    const towerBase = target.id === contract?.beacon?.tower.id ? state.missionV241?.planeTerrains[1].obstacles.find(item => item.id.endsWith("tower-base")) : undefined;
    const visualPoint = towerBase ? { x: towerBase.x + towerBase.width / 2, y: towerBase.y + towerBase.height / 2, level: 1 } : target;
    const p = project(visualPoint);
    if (p.x < -90 || p.x > width + 90 || p.y < -100 || p.y > height + 80) continue;
    const device = missionViewV239(state)?.devices.find(item => item.id === target.id);
    const hostileBoat = contract?.cargo?.enemyBoat?.id === target.id ? contract.cargo.enemyBoat : null;
    const groundTrace = target.visualId === "mission-human-tracks" || target.visualId === "mission-prey-tracks";
    if (contract?.ice && target.kind === "device") { groundRing(ctx, project, target, 32, "#bfcdc6", .05); continue; }
    if (contract?.ford && target.kind === "device" && !groundTrace) {
      // Guard lines and observation places are orders on known ground. They
      // do not conjure a beacon, tower or extra reusable device into the world.
      groundRing(ctx, project, target, target.id === contract.ford.observation.id ? 38 : 28, "#c5cfa5", .08);
      continue;
    }
    const size = groundTrace ? 22 : target.visualId?.startsWith("mission-trap-") ? 10 : towerBase ? 132 : target.kind === "transport" ? 88 : target.kind === "object" ? 32 : device?.kind === "valve" ? 44 : 64;
    groundRing(ctx, project, target, target.kind === "object" ? 22 : device?.radius ?? 38, hostileBoat ? "#e68d70" : "#d8c384", .06);
    drawables.push({ depth: visualPoint.x + visualPoint.y, level: target.level ?? 0, draw: () => {
      fieldProp(ctx, missionPropV239(state, target), p.x, p.y, size * z);
      if (device && device.integrity < device.maxIntegrity) {
        ctx.fillStyle = "#17271e"; ctx.fillRect(p.x - 22 * z, p.y - (size + 8) * z, 44 * z, 4 * z);
        ctx.fillStyle = device.integrity > device.maxIntegrity * .35 ? "#b3c58a" : "#e29a76";
        ctx.fillRect(p.x - 22 * z, p.y - (size + 8) * z, 44 * z * device.integrity / Math.max(1, device.maxIntegrity), 4 * z);
      }
      if (hostileBoat) {
        ctx.fillStyle = "#30221e"; ctx.fillRect(p.x - 30 * z, p.y - (size + 8) * z, 60 * z, 4 * z);
        ctx.fillStyle = "#e4a181"; ctx.fillRect(p.x - 30 * z, p.y - (size + 8) * z, 60 * z * Math.max(0, hostileBoat.integrity / hostileBoat.maxIntegrity), 4 * z);
      }
    } });
  }
  // Only current sightings contain a moving body. Last contacts are drawn as
  // dated map annotations after the fog, never as ghosts that track the actor.
  for (const traveler of contract?.ford?.travelers ?? []) {
    const pose = rtsTravelerPoseV242(traveler, render.reducedMotion);
    if (!pose.visibleBody) continue;
    const p = project(traveler);
    if (p.x < -70 || p.x > width + 70 || p.y < -100 || p.y > height + 70) continue;
    const art = resolveClanWarTravelerV242(traveler.visualId, pose.facing);
    if (!art) continue;
    for (const frame of art.frames) spriteImage(frame.src);
    const frame = clanWarTravelerFrameV242(art, pose.seconds), requested = spriteImage(frame.src);
    const shown = requested ? frame : art.frames[0], img = requested ?? spriteImage(shown.src);
    if (!img) continue;
    drawables.push({ depth: traveler.x + traveler.y + 4, level: 0, draw: () => {
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(z, z);
      ctx.fillStyle = "#00120f55"; ctx.beginPath(); ctx.ellipse(2, 1, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
      const [x, y, w, h] = shown.rect, scale = pose.bodyHeight / art.referenceBodyHeight;
      ctx.drawImage(img, x, y, w, h, -shown.pivot[0] * scale, -shown.pivot[1] * scale, w * scale, h * scale);
      ctx.strokeStyle = "#a4d5d0"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, 2, 15, 6, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#cce8df"; ctx.textAlign = "center"; ctx.font = "11px system-ui"; ctx.fillText("VOYAGEUR", 0, -64); ctx.restore();
    } });
  }
  for (const screen of contract?.weather.phase === "active" ? contract.weather.screens : []) {
    const at = { x: screen.x + screen.width / 2, y: screen.y + screen.height / 2 }, p = project(at);
    drawables.push({ depth: at.x + at.y + 40, draw: () => {
      ctx.save(); ctx.translate(p.x, p.y - 20 * z); ctx.scale(1, .6);
      const radius = Math.max(45, (screen.width + screen.height) * .5) * z;
      const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, radius); cloud.addColorStop(0, "rgba(190,205,186,.46)"); cloud.addColorStop(1, "rgba(176,197,173,0)");
      ctx.fillStyle = cloud; ctx.fillRect(-radius, -radius, radius * 2, radius * 2); ctx.restore();
    } });
  }
  drawables.sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.depth - b.depth).filter(item => !item.aboveFog).forEach(item => {
    ctx.save(); ctx.globalAlpha *= item.opacity ?? rtsPlaneOpacityV239(item.level ?? 0, camera.level ?? 0); item.draw(); ctx.restore();
  });
  for (const effect of observedEffects) {
    const source = state.units.find(u => u.id === effect.sourceId), plasma = source?.unitId === "W3-U14";
    const target = state.units.find(u => u.id === effect.targetId);
    const originLevel = effect.kind === "impact" ? target ? warRtsUnitLevelV243(state as WarRtsStateV244, target) : effect.level ?? 0 : source ? warRtsUnitLevelV243(state as WarRtsStateV244, source) : effect.level ?? 0;
    const p = project({ ...effect, id: undefined, level: originLevel }), to = effect.toX === undefined ? p : project({ x: effect.toX, y: effect.toY ?? effect.y, level: target ? warRtsUnitLevelV243(state as WarRtsStateV244, target) : originLevel });
    const age = Math.max(0, .22 - effect.life);
    ctx.save(); ctx.globalAlpha = Math.min(1, effect.life * 4);
    if (effect.kind === "shot") {
      const start = { x: p.x, y: p.y - 42 * z }, end = { x: to.x, y: to.y - 33 * z };
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      if (plasma && !render.reducedMotion) {
        combatEffect(ctx, "plasma-muzzle", age, start.x, start.y, 52 * z, angle);
        const progress = bound(age / .16, 0, 1);
        if (!combatEffect(ctx, "plasma-shot", age, start.x + (end.x - start.x) * progress, start.y + (end.y - start.y) * progress, 48 * z, angle)) {
          ctx.strokeStyle = "#9adcf0"; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
        }
      } else {
        ctx.strokeStyle = plasma ? "#99dcf1" : "#dfc281"; ctx.lineWidth = source && source.range <= 70 ? 2.8 * z : 1.5 * z;
        ctx.beginPath(); ctx.moveTo(start.x, start.y);
        if (source && source.range <= 70) ctx.quadraticCurveTo((start.x + end.x) / 2, Math.min(start.y, end.y) - 18 * z, end.x, end.y);
        else ctx.lineTo(end.x, end.y); ctx.stroke();
      }
    } else if (effect.kind === "impact" && !render.reducedMotion) {
      combatEffect(ctx, plasma ? "plasma-impact" : "sparks-impact", age, p.x, p.y - 32 * z, 66 * z);
    } else { ctx.strokeStyle = effect.kind === "order" ? "#e2df98" : "#ffd991"; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y, (12 + effect.life * 13) * z, (5 + effect.life * 6) * z, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  if (!render.reducedMotion) for (const burst of workMemory?.breaks ?? []) { const p = project(burst); combatEffect(ctx, "cover-break", state.time - burst.at, p.x, p.y, 95 * z); }
  drawMedicalPulses(ctx, state, render);
  drawFog(ctx, state, render);
  // The player's own vessel is known through its manifest; this does not
  // reveal any enemy or create a visibility radius around its passengers.
  for (const item of drawables.filter(item => item.aboveFog)) { ctx.save(); item.draw(); ctx.restore(); }
  for (const sighting of contract?.ford?.lastSeen ?? []) {
    if (sighting.phase === "arrived") continue;
    const p = project(sighting);
    if (p.x < 45 || p.x > width - 45 || p.y < 115 || p.y > height - 20) continue;
    ctx.save(); ctx.strokeStyle = "#94b9b399"; ctx.lineWidth = 1.2; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, 16 * z, 7 * z, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#afc9bf"; ctx.font = "11px system-ui"; ctx.textAlign = "center";
    ctx.fillText(`DERNIER CONTACT · ${Math.max(0, Math.floor(state.time - sighting.observedAt))} s`, p.x, p.y - 19 * z); ctx.restore();
  }
  if (contract?.ice) {
    const ice = contract.ice;
    const lastContacts = [
      !ice.survivorVisible && ice.survivor && ice.survivorObservedAt !== null ? { ...ice.survivor, at: ice.survivorObservedAt, label: "BLESSÉ · DERNIER CONTACT" } : null,
      !ice.sledVisible && ice.sled && ice.sledObservedAt !== null ? { ...ice.sled, at: ice.sledObservedAt, label: "CHARGE · DERNIER CONSTAT" } : null,
    ];
    for (const contact of lastContacts) {
      if (!contact) continue;
      const p = project(contact);
      if (p.x < 45 || p.x > width - 45 || p.y < 115 || p.y > height - 20) continue;
      ctx.save(); ctx.strokeStyle = "#b3c9ce88"; ctx.lineWidth = 1.2; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 20 * z, 9 * z, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#b7cdcf"; ctx.font = "10px system-ui"; ctx.textAlign = "center";
      ctx.fillText(`${contact.label} · ${Math.max(0, Math.floor(state.time - contact.at))} s`, p.x, p.y - 21 * z); ctx.restore();
    }
  }
  for (const target of missionTargets) {
    if (state.missionV244 && target.kind === "unit") {
      const field = state.missionV244;
      const load = field.loads.find(o => o.id === target.id), party = field.parties.find(o => o.id === target.id);
      if (load?.arrivedAt != null || party?.arrivedAt != null || party && !visibleRtsPointV239(state, party)) continue;
      const p = project(target);
      ctx.save();
      ctx.strokeStyle = "#b9e8d4"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 18 * z, 8 * z, 0, 0, 2 * Math.PI); ctx.stroke();
      ctx.fillStyle = "#c8f4e1"; ctx.textAlign = "center"; ctx.font = "600 11px system-ui";
      ctx.fillText(target.label, p.x, p.y - (target.carrierId ? 85 : 24) * z);
      ctx.restore();
    }
    if (target.carrierId || target.kind === "unit") continue;
    if (contract?.ice?.sled?.id === target.id && !contract.ice.sledVisible) continue;
    const object = missionViewV239(state)?.objects.find(item => item.id === target.id);
    if (object && ["extracted", "lost", "delivered"].includes(object.status)) continue;
    const connection = target.kind === "connection" ? contract?.connections.find(item => item.id === target.id) : null;
    const endpoint = connection ? [connection.from, connection.to].find(point => point.level === (camera.level ?? 0)) : null;
    if (connection && !endpoint || !connection && (target.level ?? 0) !== (camera.level ?? 0)) continue;
    const p = project(endpoint ?? target);
    if (p.x < 40 || p.x > width - 40 || p.y < 115 || p.y > height - 20) continue;
    ctx.fillStyle = target.kind === "extraction" ? "#b8d5c3" : "#ecdbab"; ctx.font = "600 11px system-ui"; ctx.textAlign = "center";
    const plate = contract?.ice?.plates.find(item => item.id === target.id);
    const targetLabel = plate && !plate.visible ? `${target.label} · ${plate.observedAt === null ? "à reconnaître" : "dernier constat"}` : contract?.ford?.trap?.id === target.id && !contract.ford.trapVisible ? "Piège · dernier constat" : target.label;
    ctx.fillText(targetLabel, p.x, p.y - ((contract?.ford || contract?.ice) && target.kind === "device" ? 32 : target.kind === "object" ? 45 : target.kind === "extraction" || target.kind === "route" || target.kind === "hazard" ? 34 : target.kind === "transport" ? 106 : 80) * z);
    if (target.progress !== undefined && target.required && target.progress > 0 && target.progress < target.required) {
      ctx.fillStyle = "#192c20"; ctx.fillRect(p.x - 24 * z, p.y + 10 * z, 48 * z, 3 * z);
      ctx.fillStyle = "#d9c88c"; ctx.fillRect(p.x - 24 * z, p.y + 10 * z, 48 * z * target.progress / target.required, 3 * z);
    }
  }
  if (contract?.weather.kind === "wind" && contract.weather.phase === "active" && !render.reducedMotion) {
    ctx.save(); ctx.strokeStyle = "rgba(202,213,181,.16)"; ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const x = ((i * 193 + state.time * 260) % (width + 170)) - 85, y = (i * 101) % height;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 75, y + 9); ctx.stroke();
    }
    ctx.restore();
  }
  for (const post of state.logisticsV235?.posts ?? []) {
    if (post.owner !== "ally" && !visibleRtsPointV239(state, post)) continue;
    const p = project(post); if (p.x < 40 || p.x > width - 40 || p.y < 115 || p.y > height - 20) continue;
    ctx.fillStyle = post.owner === "ally" ? "#ccdba4" : "#dfc58e"; ctx.font = "600 11px system-ui"; ctx.textAlign = "center";
    ctx.fillText(post.kind === "depot" ? post.medical.phase === "ready" ? "DÉPÔT · SOINS" : "DÉPÔT LOGISTIQUE" : `${post.owner === "ally" ? "RÉSERVE" : "POSTE À SÉCURISER"} · ${post.reserve} RAV`, p.x, p.y - (post.kind === "depot" ? 104 : 75) * z);
  }
  if (currentObjective) {
    const p = project(currentObjective);
    if (p.x > 25 && p.x < width - 25 && p.y > 55 && p.y < height - 20) {
      ctx.strokeStyle = "#e7cc88"; ctx.lineWidth = 1.6; ctx.fillStyle = "rgba(223,191,107,.1)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 33 * z, 15 * z, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f6df9e"; ctx.font = "600 12px system-ui"; ctx.textAlign = "center"; ctx.fillText("OBJECTIF " + (state.objectives.indexOf(currentObjective) + 1), p.x, p.y - 85 * z);
    }
  }
  drawTacticalOrders(ctx, state, render);
  drawTacticalPlacement(ctx, state, render);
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
  const contract = missionViewV239(state);
  if (state.missionV239 || state.missionV240 || state.missionV241 || state.missionV242 || state.missionV243 || state.missionV244) {
    if (state.missionV244) {
      ctx.fillStyle = "#52625a";
      for (const o of state.terrain.obstacles) if (o.id.startsWith("W244-")) {
        ctx.fillRect(o.x * sx, o.y * sy, o.width * sx, o.height * sy);
      }
    }
    if (contract?.boarding || contract?.beacon || contract?.ford || contract?.ice) { ctx.fillStyle = contract.ice ? "#1c3442" : "#244e57"; ctx.fillRect(0, 0, w, h); }
    for (const plane of contract?.levels ?? []) for (const rect of plane.walkableRects) {
      ctx.save(); ctx.globalAlpha = rtsPlaneOpacityV239(plane.id, camera.level ?? 0);
      ctx.fillStyle = contract?.ice ? plane.id === 0 ? "#708d96" : "#b1c4c6" : plane.id === 0 ? "#33422e" : plane.id === 1 ? "#a69b64" : "#bfd08a";
      ctx.fillRect(rect.x * sx, rect.y * sy, rect.width * sx, rect.height * sy); ctx.restore();
    }
    for (const connection of contract?.connections ?? []) {
      ctx.strokeStyle = connection.phase === "cut" ? "#d1846a" : "#e0db9c"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(connection.from.x * sx, connection.from.y * sy); ctx.lineTo(connection.to.x * sx, connection.to.y * sy); ctx.stroke();
    }
  }
  for (const tile of (state.missionV239 || state.missionV240 || state.missionV241 || state.missionV242 || state.missionV243 || state.missionV244) ? [] : state.map.tiles) {
    if (!explored.has(Math.floor((tile.x + .5) * state.terrain.cellSize / WAR_RTS_FOG_SIZE_V234) + "," + Math.floor((tile.y + .5) * state.terrain.cellSize / WAR_RTS_FOG_SIZE_V234))) continue;
    ctx.fillStyle = tile.kind === "water" ? "#356b68" : tile.kind === "lava" ? "#bb6533" : tile.solid ? "#56604c" : "#303f2d";
    ctx.fillRect(tile.x * state.terrain.cellSize * sx, tile.y * state.terrain.cellSize * sy, state.terrain.cellSize * sx + 1, state.terrain.cellSize * sy + 1);
  }
  for (const unit of [...state.units.filter(u => u.side === "ally"), ...visibleWarRts25dEnemiesV234(state)]) {
    if (unit.hp <= 0 || unit.status !== "active") continue;
    if (warRtsUnitStateV243(state as WarRtsStateV244, unit) === "boarded") continue;
    ctx.save(); ctx.globalAlpha = warRtsUnitLevelV243(state as WarRtsStateV244, unit) === (camera.level ?? 0) ? 1 : .35;
    ctx.fillStyle = unit.side === "ally" ? "#cfdf91" : "#ff8b67"; ctx.fillRect(unit.x * sx - 1.5, unit.y * sy - 1.5, 3, 3); ctx.restore();
  }
  if (contract?.boarding) { const boat = contract.boarding; ctx.fillStyle = boat.phase === "destroyed" ? "#da8c6b" : "#a1e2dd"; ctx.fillRect(boat.x * sx - 4, boat.y * sy - 2, 8, 4); }
  for (const traveler of contract?.ford?.travelers ?? []) {
    if (traveler.phase === "arrived") continue;
    ctx.fillStyle = "#a8ddd9"; ctx.beginPath(); ctx.arc(traveler.x * sx, traveler.y * sy, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const sighting of contract?.ford?.lastSeen ?? []) {
    if (sighting.phase === "arrived") continue;
    ctx.strokeStyle = "#9bbab280"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sighting.x * sx, sighting.y * sy, 3.5, 0, Math.PI * 2); ctx.stroke();
  }
  if (contract?.ice) {
    const ice = contract.ice;
    for (const plate of ice.plates.filter(item => item.known && item.phase === "broken")) { ctx.fillStyle = "#162a37"; ctx.fillRect(plate.x * sx, plate.y * sy, plate.width * sx, plate.height * sy); }
    for (const [person, visible] of [[ice.survivor, ice.survivorVisible], [ice.sled, ice.sledVisible]] as const) {
      if (!person || ["safe", "returned", "lost"].includes(person.phase)) continue;
      ctx.save(); ctx.strokeStyle = visible ? "#e1cf9e" : "#c2cbb680"; ctx.fillStyle = "#e1cf9e"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(person.x * sx, person.y * sy, 3, 0, Math.PI * 2); if (visible) ctx.fill(); else ctx.stroke(); ctx.restore();
    }
  }
  const knownMissionIds = new Set(missionTargetsV239(state).map(target => target.id));
  for (const route of contract?.routes ?? []) if (knownMissionIds.has(route.id)) { ctx.strokeStyle = route.kind === "bridge" ? "#d6bd89" : "#8abfba"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(route.entry.x * sx, route.entry.y * sy); ctx.lineTo(route.exit.x * sx, route.exit.y * sy); ctx.stroke(); }
  for (const hazard of contract?.hazards ?? []) if (knownMissionIds.has(hazard.id) && hazard.phase !== "stable") { ctx.fillStyle = hazard.phase === "collapsed" ? "#a47b62" : "#e2b15d"; ctx.fillRect(hazard.x * sx, hazard.y * sy, Math.max(2, hazard.width * sx), Math.max(2, hazard.height * sy)); }
  for (const objective of contract?.mode === "physical" ? [] : state.objectives) {
    ctx.strokeStyle = objective.completed ? "#77a183" : "#ebca72"; ctx.lineWidth = 1; ctx.strokeRect(objective.x * sx - 3, objective.y * sy - 3, 6, 6);
  }
  if (contract?.mode === "physical") for (const target of missionTargetsV239(state)) {
    if (state.missionV244 && target.kind === "unit" && visibleRtsPointV239(state, target)) {
      ctx.fillStyle = "#a8ddd9"; ctx.beginPath(); ctx.arc(target.x * sx, target.y * sy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    if (!target.known || target.kind === "unit" || target.id === contract.ice?.sled?.id) continue;
    ctx.strokeStyle = target.kind === "extraction" ? "#aed7c4" : "#e4cb87"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(target.x * sx, target.y * sy, target.kind === "extraction" ? 4 : 3, 0, Math.PI * 2); ctx.stroke();
  }
  for (const post of state.logisticsV235?.posts ?? []) {
    if (post.owner !== "ally" && !visibleRtsPointV239(state, post)) continue;
    ctx.fillStyle = post.owner === "ally" ? "#9dc795" : post.owner === "enemy" ? "#e69b74" : "#d2bd84";
    const x = post.x * sx, y = post.y * sy;
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
  }
  for (const site of state.tacticsV236?.structures ?? []) {
    if (site.phase === "cancelled" || site.phase === "destroyed") continue;
    ctx.strokeStyle = site.phase === "ready" ? "#c5d98d" : "#d5af6d"; ctx.lineWidth = 1.2;
    ctx.strokeRect(site.x * sx - 3, site.y * sy - 3, 6, 6);
  }
  ctx.strokeStyle = "rgba(225,234,201,.7)"; ctx.lineWidth = 1; ctx.beginPath();
  [{ x: 0, y: 0 }, { x: viewport.width, y: 0 }, { x: viewport.width, y: viewport.height }, { x: 0, y: viewport.height }].forEach((p, i) => { const q = rtsScreenToWorldV234(p, state, camera, viewport); if (i) ctx.lineTo(q.x * sx, q.y * sy); else ctx.moveTo(q.x * sx, q.y * sy); });
  ctx.closePath(); ctx.stroke();
}
