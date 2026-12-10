import type { HuntTerrainPrimitiveV1 } from "./systems/huntCustomLevelV1";
import {
  huntTerrainCanopyOffsetV1, huntTerrainCycleActiveV1, huntTerrainOpenProgressV1, huntTerrainTideLevelV1,
  type HuntTerrainStateV1,
} from "./systems/huntCustomRuntimeV1";
import { drawHuntCustomBasaltFaceV1 } from "./huntCustomMaterialsV1";
import { shipElevatorFrameV8 } from "./systems/shipElevatorCabinV8";

/**
 * Canvas drawing of the hosted-level terrain primitives (V1.2). Code-drawn, original shapes; world
 * coordinates (the caller has applied the camera). Two passes: {@link drawHuntTerrainPrimitivesBackV1}
 * before the actors, {@link drawHuntTerrainPrimitivesFrontV1} after them (water, glass, wind, sand over feet).
 * Not thread-affine; allocation-light (no per-frame arrays beyond the canvas API's own).
 *
 * @example
 * drawHuntTerrainPrimitivesBackV1(context, primitives, terrainState, floorY, elapsed, reducedMotion, cameraX, cameraX + 1280);
 */

const visible = (p: { x: number; width: number }, left: number, right: number) => p.x < right + 80 && p.x + p.width > left - 80;

/**
 * Fill a floor strip whose top edge is irregular (deterministic from `seed`; `drift` animates it),
 * tapering to the floor at both ends so the strip blends into the ground instead of reading as a box.
 */
function irregularStrip(context: CanvasRenderingContext2D, x: number, width: number, topY: number, bottomY: number,
  roughness: number, seed: number, drift: number): void {
  context.beginPath();
  context.moveTo(x - 6, bottomY);
  context.lineTo(x - 6, topY + roughness + 2);
  const steps = Math.max(4, Math.round(width / 16));
  for (let i = 0; i <= steps; i += 1) {
    const u = i / steps;
    const taper = Math.min(1, Math.min(u, 1 - u) * 6);
    const bump = Math.sin(seed + i * 1.7 + drift) * 0.6 + Math.sin(seed * 2.3 + i * 0.63) * 0.4;
    context.lineTo(x + width * u, topY + roughness * (1 - taper) + bump * roughness * taper);
  }
  context.lineTo(x + width + 6, topY + roughness + 2);
  context.lineTo(x + width + 6, bottomY);
  context.closePath();
  context.fill();
}

/**
 * Primitives drawn behind the actors: lava, sand, mud, dunes, steam vents, ceilings, plates, doors,
 * gates, pillars, rope bridges and canopy walks. `look` is the level's material theme
 * (`materials.roof ?? materials.ledge`); `cave-basalt` dresses low ceilings with the basalt face.
 *
 * @example
 * drawHuntTerrainPrimitivesBackV1(context, level.terrain.primitives, terrain, 624, state.elapsed, false, 0, 1280);
 */
export function drawHuntTerrainPrimitivesBackV1(
  context: CanvasRenderingContext2D, primitives: readonly HuntTerrainPrimitiveV1[], terrain: HuntTerrainStateV1 | null,
  floorY: number, elapsed: number, reducedMotion: boolean, viewLeft: number, viewRight: number,
  look: string | null = null, ceilingTopY = Number.NEGATIVE_INFINITY,
): void {
  const time = reducedMotion ? 0 : elapsed;
  for (const p of primitives) {
    if (!visible(p, viewLeft, viewRight)) continue;
    context.save();
    switch (p.kind) {
      case "lava-flow": {
        const active = huntTerrainCycleActiveV1(p.cycle, elapsed);
        const crust = context.createLinearGradient(0, floorY - 10, 0, floorY + 30);
        crust.addColorStop(0, active ? "#ffd166" : "#7a3b1d");
        crust.addColorStop(0.35, active ? "#ff6a1a" : "#3d1c12");
        crust.addColorStop(1, "#1a0905");
        context.fillStyle = crust;
        irregularStrip(context, p.x, p.width, floorY - 8, floorY + 32, 7, p.x * 0.013, active ? time * 1.5 : 0);
        // Cooled crust plates drifting on the melt, with glowing seams between them.
        let plateX = p.x + 4;
        for (let n = 0; plateX < p.x + p.width - 14; n += 1) {
          const plateW = 18 + ((n * 37 + Math.round(p.x)) % 23);
          const drift = Math.sin(time * 0.8 + n * 1.9) * 2;
          const w = Math.min(plateW, p.x + p.width - 6 - plateX);
          context.fillStyle = active ? "#3a1a0e" : "#2a140b";
          context.beginPath();
          context.moveTo(plateX + drift, floorY - 4);
          context.lineTo(plateX + w * 0.2 + drift, floorY - 9 - (n % 3));
          context.lineTo(plateX + w * 0.7 + drift, floorY - 8 - ((n + 1) % 3));
          context.lineTo(plateX + w + drift, floorY - 3);
          context.lineTo(plateX + w * 0.6 + drift, floorY + 1);
          context.closePath(); context.fill();
          plateX += w + 5 + (n % 2) * 4;
        }
        // Bubbles rise, swell and pop at deterministic spots.
        for (let b = 0; b < Math.max(2, Math.floor(p.width / 45)); b += 1) {
          const phase = ((time * (active ? 0.9 : 0.35) + b * 0.37) % 1 + 1) % 1;
          const bx = p.x + 12 + ((b * 61 + Math.round(p.x)) % Math.max(1, p.width - 24));
          const r = 2 + phase * (active ? 7 : 4);
          context.globalAlpha = 1 - phase * 0.8;
          context.fillStyle = active ? "#ffe08a" : "#ff8a3a";
          context.beginPath(); context.arc(bx, floorY - 7 - r * 0.6, r, Math.PI, 0); context.fill();
          context.globalAlpha = 1;
        }
        if (active) {
          // Heat haze: a soft glow fading upward, no hard box.
          const haze = context.createLinearGradient(0, floorY - 8, 0, floorY - 80);
          haze.addColorStop(0, `rgba(255, 122, 42, ${0.32 + 0.1 * Math.sin(time * 6)})`);
          haze.addColorStop(1, "rgba(255, 122, 42, 0)");
          context.fillStyle = haze;
          context.beginPath(); context.ellipse(p.x + p.width / 2, floorY - 8, p.width * 0.55, 72, 0, Math.PI, 0); context.fill();
        }
        break;
      }
      case "sinking-sand":
      case "mud-depth-floor": {
        const sand = p.kind === "sinking-sand";
        // Loose fill heaped above the floor line, fading into the ground below it (no hard bottom edge).
        const fill = context.createLinearGradient(0, floorY - 14, 0, floorY + 34);
        fill.addColorStop(0, sand ? "#d9b77c" : "#4a3a29");
        fill.addColorStop(0.45, sand ? "#b8925a" : "#33281c");
        fill.addColorStop(1, sand ? "rgba(184, 146, 90, 0)" : "rgba(51, 40, 28, 0)");
        context.fillStyle = fill;
        irregularStrip(context, p.x, p.width, floorY - 12, floorY + 34, sand ? 10 : 6, p.x * 0.017, 0);
        context.strokeStyle = sand ? "#8d6b3c" : "#22190f";
        context.lineWidth = 2;
        for (let ring = 0; ring < 3; ring += 1) {
          const r = ((time * 14 + ring * 20) % 60) + 6;
          context.globalAlpha = 0.6 * (1 - r / 66);
          context.beginPath(); context.ellipse(p.x + p.width / 2, floorY - 2, r * (p.width / 140), r * 0.18, 0, 0, Math.PI * 2); context.stroke();
        }
        break;
      }
      case "dune-slope": {
        context.fillStyle = "#d8b27a";
        context.beginPath();
        context.moveTo(p.x, floorY + 2);
        const peak = Math.abs(p.rise) * 0.45;
        const left = p.rise > 0 ? 0 : peak; const right = p.rise > 0 ? peak : 0;
        context.lineTo(p.x, floorY - left);
        context.quadraticCurveTo(p.x + p.width / 2, floorY - (left + right) / 2 - 10, p.x + p.width, floorY - right);
        context.lineTo(p.x + p.width, floorY + 2);
        context.closePath(); context.fill();
        context.strokeStyle = "rgba(255, 240, 200, 0.5)";
        for (let x = p.x + 20; x < p.x + p.width - 20; x += 40) {
          context.beginPath(); context.moveTo(x, floorY - 4); context.lineTo(x + 18, floorY - 8); context.stroke();
        }
        break;
      }
      case "steam-updraft": {
        const active = huntTerrainCycleActiveV1(p.cycle, elapsed);
        context.fillStyle = "#2b2a2e";
        context.fillRect(p.x - 6, floorY - 10, p.width + 12, 12);
        context.fillStyle = active ? "#ff9b4a" : "#5a3a28";
        context.fillRect(p.x + 6, floorY - 8, p.width - 12, 4);
        const plume = context.createLinearGradient(0, floorY, 0, floorY - p.height);
        plume.addColorStop(0, active ? "rgba(235, 240, 245, 0.55)" : "rgba(235, 240, 245, 0.08)");
        plume.addColorStop(1, "rgba(235, 240, 245, 0)");
        context.fillStyle = plume;
        context.fillRect(p.x, floorY - p.height, p.width, p.height);
        if (active) {
          context.fillStyle = "rgba(245, 248, 250, 0.45)";
          for (let puff = 0; puff < 5; puff += 1) {
            const rise = ((time * 160 + puff * (p.height / 5)) % p.height);
            context.beginPath(); context.arc(p.x + p.width / 2 + Math.sin(time * 2 + puff) * p.width * 0.25, floorY - rise, 10 + rise * 0.04, 0, Math.PI * 2); context.fill();
          }
        }
        break;
      }
      case "low-ceiling": {
        const y = floorY - p.clearance;
        // The rock mass reaches up to the world's top (or the caller's nearest roof), so it is never a floating slab.
        const massTop = Math.min(y - 140, Number.isFinite(ceilingTopY) ? ceilingTopY : y - 1700);
        context.fillStyle = "#1d1b1f";
        context.beginPath();
        context.moveTo(p.x - 10, massTop);
        context.lineTo(p.x + p.width + 10, massTop);
        context.lineTo(p.x + p.width + 6, y - 30);
        context.lineTo(p.x + p.width, y);
        context.lineTo(p.x, y);
        context.lineTo(p.x - 6, y - 30);
        context.closePath(); context.fill();
        // A cave-basalt level dresses the ceiling mass with the region's basalt face.
        if (look === "cave-basalt") drawHuntCustomBasaltFaceV1(context, { x: p.x, y: massTop, width: p.width, height: y - massTop }, time);
        context.fillStyle = "#2d2a30";
        for (let x = p.x; x < p.x + p.width; x += 28) {
          const drop = 10 + ((x * 7) % 19);
          context.beginPath(); context.moveTo(x, y); context.lineTo(x + 14, y + drop); context.lineTo(x + 28, y); context.closePath(); context.fill();
        }
        context.strokeStyle = "rgba(255, 150, 90, 0.4)";
        context.lineWidth = 2;
        context.beginPath(); context.moveTo(p.x, y); context.lineTo(p.x + p.width, y); context.stroke();
        break;
      }
      case "vacuum-leak": {
        const repaired = terrain?.openedAt[p.id] !== undefined;
        const active = !repaired && huntTerrainCycleActiveV1(p.cycle, elapsed);
        context.fillStyle = repaired ? "#2e6b66" : active ? "#cc6051" : "#605b56";
        context.fillRect(p.x, floorY - p.height, 16, p.height);
        context.strokeStyle = active ? "#f5b6a3" : "#89bcb7";
        context.lineWidth = 3;
        context.strokeRect(p.x + 2, floorY - p.height + 10, Math.min(32, p.width - 2), 40);
        context.fillStyle = "#e7ebdf";
        context.font = "bold 13px monospace";
        context.fillText(repaired ? "PRESSION OK" : "FUITE ATM.", p.x + 22, floorY - p.height + 20);
        break;
      }
      case "ship-cabin-lift": {
        const cabin=shipElevatorFrameV8(p,floorY,elapsed);
        const topStop=floorY-p.rise;
        // Real two-stop shaft (static), with a mobile load-bearing floor deck
        // exactly matching shipElevatorSupportV8 physics coordinates.
        context.fillStyle="rgba(13,30,39,.63)";
        context.fillRect(p.x-9,topStop-28,p.width+18,p.rise+46);
        context.strokeStyle="#728d92";
        context.lineWidth=5;
        context.beginPath();
        context.moveTo(p.x-9,topStop-28);context.lineTo(p.x-9,floorY+17);
        context.moveTo(p.x+p.width+9,topStop-28);context.lineTo(p.x+p.width+9,floorY+17);
        context.stroke();
        context.fillStyle="#adab96";
        context.fillRect(p.x-15,topStop-32,p.width+30,9);
        context.fillRect(p.x-15,floorY+12,p.width+30,9);
        context.strokeStyle="#a1d6c6";context.lineWidth=2;
        for(let i=0;i<5;i++){
          const y=topStop+(p.rise*i/4);
          context.beginPath();context.moveTo(p.x-12,y);context.lineTo(p.x-3,y);context.stroke();
        }
        // A platform, not a rising wind effect: it moves with the player's feet.
        context.fillStyle="#5c7678";
        context.fillRect(p.x-3,cabin.topY,p.width+6,15);
        context.fillStyle="#b6a987";
        context.fillRect(p.x,cabin.topY-2,p.width,4);
        context.strokeStyle="#8db9aa";
        context.strokeRect(p.x,cabin.topY-83,p.width,80);
        context.fillStyle="rgba(38,73,79,.25)";
        context.fillRect(p.x+5,cabin.topY-76,p.width-10,68);
        context.fillStyle=cabin.phase==="lower-stop"||cabin.phase==="upper-stop"?"#9ddfc4":"#e7c68c";
        context.fillRect(p.x+p.width-13,cabin.topY-94,8,7);
        context.fillStyle="#d8e6d9";
        context.font="bold 10px monospace";
        context.fillText(cabin.phase==="upper-stop"?"ÉTAGE 2":cabin.phase==="lower-stop"?"ÉTAGE 1":"CABINE",p.x+3,cabin.topY-92);
        break;
      }
      case "ship-gravlift": {
        const active = huntTerrainCycleActiveV1(p.cycle, elapsed);
        context.fillStyle = active ? "rgba(81,201,193,.14)" : "rgba(53,85,87,.18)";
        context.fillRect(p.x, floorY - p.height, p.width, p.height);
        context.strokeStyle = active ? "#6cddd1" : "#5d8386";
        context.lineWidth = 5;
        context.strokeRect(p.x + 4, floorY - p.height, p.width - 8, p.height);
        context.fillStyle = active ? "#a7f0d9" : "#627e85";
        context.fillRect(p.x + 9, floorY - 12, p.width - 18, 7);
        context.font = "bold 11px monospace";
        context.fillText("LIFT", p.x + 12, floorY - p.height + 22);
        break;
      }
      case "pressure-plate": {
        const down = terrain?.pressedPlateIds.includes(p.id) ?? false;
        context.fillStyle = "#4a4a44";
        context.fillRect(p.x, floorY - (down ? 3 : 8), p.width, down ? 5 : 10);
        context.fillStyle = down ? "#7cf2b0" : "#e8b44a";
        context.fillRect(p.x + 8, floorY - (down ? 3 : 8), p.width - 16, 3);
        break;
      }
      case "sealed-door":
      case "enclosure-gate": {
        const progress = terrain ? huntTerrainOpenProgressV1(terrain, p, elapsed) : 0;
        const lifted = p.height * progress;
        const top = floorY - p.height;
        context.fillStyle = "#1b1d1f";
        context.fillRect(p.x - 10, top - 18, p.width + 20, 18);
        if (p.kind === "sealed-door") {
          // The slab sinks into the floor: only the part still above the floor line is drawn.
          const slabTop = top + lifted;
          const slab = p.height - lifted;
          context.fillStyle = "#2a2722";
          context.fillRect(p.x - 4, top, 4, p.height);
          context.fillRect(p.x + p.width, top, 4, p.height);
          if (slab > 1) {
            context.fillStyle = "#5c5648";
            context.fillRect(p.x, slabTop, p.width, slab);
            context.strokeStyle = progress > 0 ? "#7cf2b0" : "#e8b44a";
            context.lineWidth = 3;
            if (slab > 30) context.strokeRect(p.x + 5, slabTop + 8, p.width - 10, slab - 16);
          }
          context.fillStyle = progress > 0 ? "#7cf2b0" : "#e8b44a";
          context.fillRect(p.x - 2, floorY - 3, p.width + 4, 3);
        } else {
          // The bars retract into the lintel: drawn from the lintel down to the rising bottom rail only.
          const bottom = floorY - lifted;
          context.strokeStyle = "#7d8a86";
          context.lineWidth = 4;
          for (let x = p.x + 4; x < p.x + p.width; x += 12) {
            context.beginPath(); context.moveTo(x, top); context.lineTo(x, bottom); context.stroke();
          }
          context.fillStyle = "#59645f";
          context.fillRect(p.x, bottom - 8, p.width, 8);
          context.fillStyle = progress > 0 ? "#7cf2b0" : "#ff6a5a";
          context.fillRect(p.x - 10, top - 26, 8, 8);
        }
        break;
      }
      case "pillar-column": {
        const top = floorY - p.height;
        const shade = context.createLinearGradient(p.x, 0, p.x + p.width, 0);
        shade.addColorStop(0, "#5f5a52"); shade.addColorStop(0.5, "#8b847a"); shade.addColorStop(1, "#4a463f");
        context.fillStyle = shade;
        context.fillRect(p.x, top, p.width, p.height);
        context.fillStyle = "#a49c90";
        context.fillRect(p.x - 6, top - 6, p.width + 12, 10);
        context.strokeStyle = "rgba(0, 0, 0, 0.25)";
        for (let x = p.x + 10; x < p.x + p.width; x += 14) { context.beginPath(); context.moveTo(x, top + 6); context.lineTo(x, floorY); context.stroke(); }
        break;
      }
      case "rope-bridge": {
        const sway = reducedMotion ? 0 : Math.sin(elapsed * 1.6) * 2;
        const deckY = (u: number) => p.y + 4 * u * (1 - u) * (p.sag + sway);
        const railY = (u: number) => p.y - 44 + 4 * u * (1 - u) * (p.sag * 1.6 + sway);
        // Anchor posts.
        context.fillStyle = "#4b3a26";
        context.fillRect(p.x - 10, p.y - 56, 9, 74);
        context.fillRect(p.x + p.width + 1, p.y - 56, 9, 74);
        // Two deck ropes and one hand rope per side, all sagging.
        context.strokeStyle = "#b39566";
        context.lineWidth = 2;
        for (const curve of [deckY, railY]) {
          context.beginPath();
          for (let i = 0; i <= 24; i += 1) { const u = i / 24; const x = p.x + p.width * u; if (i === 0) context.moveTo(x, curve(u)); else context.lineTo(x, curve(u)); }
          context.stroke();
        }
        // Planks laid across the deck rope with gaps, each tilted along the sag, some missing.
        const pitch = 16;
        const count = Math.max(3, Math.floor(p.width / pitch));
        for (let i = 0; i < count; i += 1) {
          if ((i * 7 + 3) % 11 === 0) continue;
          const u = (i + 0.5) / count;
          const x = p.x + p.width * u;
          const slope = 4 * (1 - 2 * u) * (p.sag + sway) / p.width;
          context.save();
          context.translate(x, deckY(u));
          context.rotate(Math.atan(slope));
          context.fillStyle = i % 3 === 0 ? "#6b4c2c" : "#7e5c37";
          context.fillRect(-5, -2, 10, 7);
          context.restore();
        }
        // Thin suspenders every few planks.
        context.strokeStyle = "rgba(179, 149, 102, 0.7)";
        context.lineWidth = 1;
        for (let i = 2; i < count; i += 4) {
          const u = i / count;
          context.beginPath(); context.moveTo(p.x + p.width * u, deckY(u)); context.lineTo(p.x + p.width * u, railY(u)); context.stroke();
        }
        break;
      }
      case "canopy-sway": {
        const dx = reducedMotion ? 0 : huntTerrainCanopyOffsetV1(p, elapsed);
        context.strokeStyle = "#3e2f1e";
        context.lineWidth = 16;
        context.lineCap = "round";
        context.beginPath(); context.moveTo(p.x + dx, p.y + 7); context.quadraticCurveTo(p.x + p.width / 2 + dx, p.y + 13, p.x + p.width + dx, p.y + 5); context.stroke();
        context.strokeStyle = "#5e8a3a";
        context.lineWidth = 3;
        for (let x = p.x + 12; x < p.x + p.width; x += 22) {
          context.beginPath(); context.moveTo(x + dx, p.y + 2); context.lineTo(x + dx - 6, p.y - 12); context.stroke();
          context.beginPath(); context.moveTo(x + dx, p.y + 12); context.lineTo(x + dx + 4, p.y + 34 + (x % 3) * 6); context.stroke();
        }
        break;
      }
      default:
        break;
    }
    context.restore();
  }
}

/**
 * Primitives drawn in front of the actors: tides, pools, channels, glass, wind streaks, and the sand or mud
 * over the hunter's feet (`footDepth` px at `hunterX`).
 *
 * @example
 * drawHuntTerrainPrimitivesFrontV1(context, primitives, 624, state.elapsed, false, 0, 1280, player.x + 36, frame.footDepth);
 */
export function drawHuntTerrainPrimitivesFrontV1(
  context: CanvasRenderingContext2D, primitives: readonly HuntTerrainPrimitiveV1[], floorY: number, elapsed: number,
  reducedMotion: boolean, viewLeft: number, viewRight: number, hunterX: number, footDepth: number,
  occluders: readonly { x: number; y: number; width: number; height: number }[] = [],
  terrain: HuntTerrainStateV1 | null = null,
): void {
  const time = reducedMotion ? 0 : elapsed;
  for (const p of primitives) {
    if (!visible(p, viewLeft, viewRight)) continue;
    context.save();
    switch (p.kind) {
      case "rising-tide":
      case "tide-pool":
      case "swim-channel": {
        const depth = p.kind === "rising-tide" ? huntTerrainTideLevelV1(p, elapsed) : p.depth;
        const top = floorY - depth;
        // Ledges stay in front of the water: their rectangles are cut out of it (even-odd clip).
        if (occluders.length > 0) {
          context.beginPath();
          context.rect(p.x - 40, top - 20, p.width + 80, depth + 80);
          for (const o of occluders) {
            if (o.x < p.x + p.width + 40 && o.x + o.width > p.x - 40 && o.y < floorY && o.y + o.height > top - 20) context.rect(o.x, o.y, o.width, o.height);
          }
          context.clip("evenodd");
        }
        // Wavy surface; the ends round down to the floor so the body has soft edges, not a box.
        const surface = (x: number) => {
          const u = (x - p.x) / p.width;
          const taper = Math.min(1, Math.min(u, 1 - u) * (p.width / 36));
          return floorY - (floorY - top) * Math.sqrt(Math.max(0, taper)) + Math.sin(time * 2.4 + x * 0.05) * 3 * taper +
            Math.sin(time * 1.3 + x * 0.013) * 2 * taper;
        };
        const water = context.createLinearGradient(0, top, 0, floorY + 30);
        water.addColorStop(0, p.kind === "tide-pool" ? "rgba(90, 170, 180, 0.5)" : "rgba(40, 110, 140, 0.55)");
        water.addColorStop(0.7, p.kind === "tide-pool" ? "rgba(40, 100, 120, 0.7)" : "rgba(14, 50, 70, 0.78)");
        water.addColorStop(1, "rgba(8, 30, 44, 0)");
        context.fillStyle = water;
        context.beginPath();
        context.moveTo(p.x, floorY + 30);
        for (let x = p.x; x <= p.x + p.width; x += 8) context.lineTo(x, surface(x));
        context.lineTo(p.x + p.width, surface(p.x + p.width));
        context.lineTo(p.x + p.width, floorY + 30);
        context.closePath(); context.fill();
        context.strokeStyle = "rgba(220, 250, 255, 0.7)";
        context.lineWidth = 2;
        context.beginPath();
        for (let x = p.x + 6; x <= p.x + p.width - 6; x += 8) { if (x === p.x + 6) context.moveTo(x, surface(x)); else context.lineTo(x, surface(x)); }
        context.stroke();
        context.strokeStyle = "rgba(220, 250, 255, 0.25)";
        context.lineWidth = 1;
        for (let x = p.x + 30; x < p.x + p.width - 30; x += 70) {
          const y = surface(x) + 10 + ((x * 3) % 17);
          context.beginPath(); context.moveTo(x, y); context.lineTo(x + 26, y + Math.sin(time + x) * 1.5); context.stroke();
        }
        if (p.kind === "rising-tide") {
          context.strokeStyle = "rgba(220, 250, 255, 0.35)";
          context.setLineDash([6, 6]);
          context.beginPath(); context.moveTo(p.x, floorY - p.highDepth); context.lineTo(p.x + p.width, floorY - p.highDepth); context.stroke();
        }
        break;
      }
      case "observation-glass": {
        const top = floorY - p.height;
        context.fillStyle = "rgba(170, 220, 235, 0.18)";
        context.fillRect(p.x, top, p.width, p.height);
        context.strokeStyle = "rgba(200, 240, 255, 0.7)";
        context.lineWidth = 2;
        context.strokeRect(p.x, top, p.width, p.height);
        context.beginPath(); context.moveTo(p.x + 8, top + p.height * 0.7); context.lineTo(p.x + p.width * 0.45, top + 8); context.stroke();
        context.fillStyle = "#59645f";
        context.fillRect(p.x - 3, top - 4, p.width + 6, 5);
        break;
      }
      case "vacuum-leak": {
        if (terrain?.openedAt[p.id] !== undefined || !huntTerrainCycleActiveV1(p.cycle, elapsed)) break;
        context.strokeStyle = "rgba(241,204,189,.53)";
        context.lineWidth = 2;
        const dir = Math.sign(p.force);
        for (let i = 0; i < 8; i++) {
          const x = p.x + ((time * Math.abs(p.force) + i * 41) % p.width);
          const y = floorY - ((i * 37) % p.height);
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x + dir * 30, y - 6);
          context.stroke();
        }
        break;
      }
      case "wind-gust-zone": {
        if (!huntTerrainCycleActiveV1(p.cycle, elapsed)) break;
        context.strokeStyle = "rgba(230, 240, 255, 0.4)";
        context.lineWidth = 2;
        const dir = Math.sign(p.force);
        for (let i = 0; i < 10; i += 1) {
          const span = p.width;
          const x = p.x + ((((time * Math.abs(p.force) * 1.4 + i * 97) % span) + span) % span) * (dir > 0 ? 1 : -1) + (dir > 0 ? 0 : span);
          const y = floorY - 60 - ((i * 53) % 360);
          context.beginPath(); context.moveTo(x, y); context.lineTo(x - dir * 46, y + 2); context.stroke();
        }
        break;
      }
      case "sinking-sand":
      case "mud-depth-floor": {
        if (footDepth <= 0 || hunterX < p.x || hunterX > p.x + p.width) break;
        context.fillStyle = p.kind === "sinking-sand" ? "#c9a46a" : "#3b2f22";
        context.beginPath();
        context.ellipse(hunterX, floorY - 2, 52, footDepth + 4, 0, Math.PI, 0);
        context.fill();
        break;
      }
      default:
        break;
    }
    context.restore();
  }
}
