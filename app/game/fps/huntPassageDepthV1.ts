/** Eye-level backdrop parallax. The per-hunt bank owns all bitmaps. These
 * two margins are outside the traversable axis and are painted BEFORE
 * every native platform, creature, pickup, trace and route annotation. */
import type {EnvironmentDecorPropPlacement} from "../environmentPropRegistry";
import type {HuntFpsFrameV1} from "./huntFirstPersonV1.ts";
import {drawHuntFpsMarginStoneV1} from "./huntPassageReliefV1.ts";

export interface HuntFpsSceneryV1 {
  backdropBand?: {y: number; height: number; sourceHeight: number};
  placements: readonly (readonly EnvironmentDecorPropPlacement[])[];
  images: Partial<Record<string, HTMLImageElement | null>>;
  pits?: readonly {x: number; width: number}[];
  ferns?: HTMLImageElement | null;
  trunks?: HTMLImageElement | null;
  platformImage?: (id: string) => HTMLImageElement | null;
  root?: HTMLImageElement | null;
  stone?: HTMLImageElement | null;
  metal?: HTMLImageElement | null;
}

type Site = {
  source: HTMLImageElement; x: number; y: number; width: number; height: number;
  depth: number; worldX: number; opacity: number; flip: boolean; hanging: boolean; rock: boolean; trim: boolean;
};

function variation(i: number) {
  let n = Math.imul(i ^ 0x54f73c, 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function huntMarginSitesV1(frame: HuntFpsFrameV1): Site[] {
  const {camera: c, scenery, floorY, relief} = frame;
  const sites: Site[] = [];
  if (!scenery) return sites;
  function site(source: HTMLImageElement | null | undefined, worldX: number, anchor: number, edge: number,
    span: number, opacity: number, mirrored: boolean, hanging = false, rock = false, trim = false) {
    if (!source?.naturalHeight || !source.naturalWidth || !(span > 0) || worldX < 0 || worldX > (frame.passageWidth ?? Infinity)) return;
    const depth = (worldX - c.x) * c.facing;
    if (depth < c.near || depth >= c.far || !Number.isFinite(depth)) return;
    if (!hanging && scenery?.pits?.some(pit => worldX >= pit.x && worldX <= pit.x + pit.width)) return;
    const scale = c.focal / depth, width = span * scale, height = rock || trim
      ? width * (source.naturalHeight - 48) / (source.naturalWidth - 48) : width * source.naturalHeight / source.naturalWidth;
    const x = c.width * 0.5 + (edge + Math.sign(edge) * span * 0.5) * scale * c.facing;
    const y = c.horizon + (anchor - c.eyeY) * scale - (hanging ? 0 : height);
    if (!(height > 0) || !Number.isFinite(height) || x + width * 0.5 < 0 || x - width * 0.5 > c.width || y + height < 0 || y > c.height) return;
    // Keep an open horizon even at low resolution, without clipping any
    // sprite through the middle as the observer changes optics or turns.
    const clearance = (Math.abs(x - c.width * 0.5) - width * 0.5) / Math.min(c.width, c.height * 4 / 3);
    const fade = Math.min(1, (clearance - .047) * 13, (c.far - depth) / 550);
    if (fade <= 0) return;
    sites.push({source, x, y, width, height, depth, worldX, opacity: opacity * fade / (1 + depth / 1700),
      flip: mirrored !== (c.facing < 0), hanging, rock, trim});
  }
  for (const layer of scenery.placements) for (const prop of layer) {
    const hanging = prop.anchor === "ceiling";
    // Both authored passes become scenery, never actor occluders in FPS.
    const edge = (prop.renderPass === "world-back" ? 280 : 161) * (variation(Math.round(prop.x)) < .5 ? 1 : -1);
    site(scenery.images[prop.asset.runtimeUrl], prop.x, hanging ? prop.anchorY : floorY, edge,
      prop.estimatedWidth, prop.opacity, prop.mirrored, hanging);
  }
  // Pair the banks in world space. A crown, gantry or fractured lintel can
  // cross the sight line only well above eye level. When climbing up to its
  // elevation, the side supports remain, the crosspiece gradually disappears.
  const habitat = relief?.habitat, column = relief?.column;
  if (habitat && column && column.naturalWidth > 48 && column.naturalHeight > 48) {
    const canopy = habitat === "canopy", foundry = habitat === "foundry", gallery = habitat === "gallery";
    const stride = foundry ? 402 : canopy ? 371 : 332;
    const extent = Math.min(1960, c.far);
    const first = Math.floor((c.x + Math.min(0, c.facing * extent)) / stride);
    const last = Math.floor((c.x + Math.max(0, c.facing * extent)) / stride);
    for (let i = first; i <= last; i++) {
      const a = variation(i + 349), b = variation(i + 718);
      const wx = (i + (foundry ? .5 : .16 + .58 * a)) * stride;
      const depth = (wx - c.x) * c.facing;
      if (wx < 0 || wx > (frame.passageWidth ?? Infinity) || depth < c.near || depth >= extent ||
        scenery.pits?.some(pit => wx >= pit.x && wx <= pit.x + pit.width)) continue;
      const rise = foundry ? 366 : canopy ? 320 + b * 132 : 310 + a * 113;
      const edge = foundry ? 158 : 125 + b * 79;
      const span = rise * (column.naturalWidth - 48) / (column.naturalHeight - 48);
      const top = floorY - rise;
      const cap = gallery ? relief.basaltLip : relief.crossing;
      const opacity = Math.min(1, (extent - depth) / 420);
      for (const sign of [-1, 1]) {
        const strong = sign === (i % 2 ? 1 : -1);
        const rooted = strong || foundry || a > (canopy ? .71 : .38);
        if (!rooted) continue;
        const lip = edge + (strong || foundry ? 0 : b * 48);
        site(column, wx, floorY, sign * lip, span, opacity, sign < 0, false, false, true);
        if (!cap?.naturalWidth || !cap.naturalHeight || cap.naturalWidth <= 48 || cap.naturalHeight <= 48) continue;
        if (canopy) {
          site(cap, wx, top + 81, sign * (lip * .58), 303, opacity, sign < 0, false, false, true);
        }
        // Keep the chains/vines and mineral breaks on the side they were
        // generated on, including after a half turn in the mobile view.
        if (gallery || habitat === "frost") {
          site(relief.detail, wx, floorY, sign * (lip * .71), 80 + 130 * (strong ? b : a), opacity, sign > 0, false, false, true);
        } else if (strong || b > .62) {
          const width = foundry ? 44 : 216;
          site(relief.detail, wx, top + (canopy ? 49 : 8), sign * (lip * .71), width, opacity, b < .5, true, false, true);
        }
      }
      if (canopy || !cap || cap.naturalWidth <= 48 || cap.naturalHeight <= 48 || (!foundry && a < .38)) continue;
      const scale = c.focal / depth, width = (edge * 2 + span * 1.65) * scale;
      const height = width * (cap.naturalHeight - 48) / (cap.naturalWidth - 48);
      const y = c.horizon + (top - c.eyeY) * scale - height * .63;
      const air = (c.horizon - y - height) / c.height;
      const fade = Math.min(1, (air - .09) * 10);
      if (fade > 0 && y + height > 0) sites.push({source: cap, x: c.width * .5, y, width, height,
        depth, worldX: wx, opacity: fade * opacity / (1 + depth / 1700), flip: (i % 2 === 0) !== (c.facing < 0),
        hanging: true, rock: false, trim: true});
    }
  }
  // Procedural banks use the existing material families only. The same
  // integer cell comes back into view from the opposite side on retreat.
  if (scenery.ferns || scenery.trunks || relief?.rubble || relief?.cover || relief?.verge) {
    const stride = 319, extent = Math.min(c.far, 2300);
    const first = Math.floor((c.x + Math.min(0, c.facing * extent)) / stride);
    const last = Math.floor((c.x + Math.max(0, c.facing * extent)) / stride);
    for (let i = first; i <= last; i++) {
      const a = variation(i), b = variation(i + 734), sign = i % 2 ? -1 : 1;
      const x = (i + .16 + .57 * a) * stride;
      const far = scenery.trunks ?? (habitat && column?.naturalWidth ? undefined : relief?.cover);
      site(far, x, floorY, sign * (238 + b * 90), far === scenery.trunks ? 390 + b * 130 : 330 + b * 175,
        .91, b < .5, false, !!far && far === relief?.cover);
      const near = scenery.ferns ?? (habitat && column?.naturalWidth ? undefined : relief?.rubble);
      site(relief?.verge, x + stride * .17, floorY, sign * (95 + 29 * b), 120 + 103 * a, .99, a < .5, false, false, true);
      site(near, x - stride * .3, floorY, -sign * (133 + a * 38), 157 + b * 165, .99, a < .5, false, !!near && near === relief?.rubble);
    }
  }
  return sites.sort((a, b) => b.depth - a.depth);
}

function drawPits(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1) {
  const {camera: c, floorY, palette} = frame;
  if (floorY <= c.eyeY) return;
  for (const pit of frame.scenery?.pits ?? []) {
    const center = (pit.x + pit.width * .5 - c.x) * c.facing;
    const near = Math.max(c.near, center - pit.width * .5), far = Math.min(c.far, center + pit.width * .5);
    if (!(near < far)) continue;
    const top = c.horizon + (floorY - c.eyeY) * c.focal / far;
    const bottom = c.horizon + (floorY - c.eyeY) * c.focal / near;
    if (top >= c.height) continue;
    // A native pit crosses the whole passage. A side strip here would
    // incorrectly suggest that the hunter can walk around its edge.
    const drop = ctx.createLinearGradient(0, top, 0, bottom);
    drop.addColorStop(0, palette.ground); drop.addColorStop(.38, "#151817"); drop.addColorStop(1, "#060707");
    ctx.fillStyle = drop; ctx.fillRect(0, top, c.width, bottom - top);
    ctx.fillStyle = palette.haze;
    const farEdge = center + pit.width * .5;
    if (farEdge <= c.far) ctx.fillRect(0, top, c.width, Math.min(2, 1.5 * c.focal / far));
    if (near > c.near) ctx.fillRect(0, bottom, c.width, Math.min(3, 1.5 * c.focal / near));
  }
}

/** One pair of buttresses in the two outer strips of a real ledge. Never
 * attach to a near-plane cut, a pit, a suspended mechanism or the aim axis. */
function drawAbutments(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1) {
  const {camera: c, floorY, palette, scenery} = frame;
  if (!scenery) return;
  for (const p of frame.platforms) {
    if (p.collision !== "one-way" || p.width < 102 || p.height < 12 || p.id?.includes("--")) continue;
    const rise = floorY - p.y - p.height;
    if (rise < 26 || rise > 290) continue;
    for (const worldX of [p.x + 19, p.x + p.width - 19]) {
      const depth = (worldX - c.x) * c.facing;
      if (depth < c.near || depth >= 1020 || scenery.pits?.some(pit => worldX >= pit.x && worldX <= pit.x + pit.width)) continue;
      const scale = c.focal / depth, joint = Math.min(12, p.height * .45);
      const top = c.horizon + (p.y + p.height - joint - c.eyeY) * scale, height = (rise + joint) * scale;
      if (top >= c.height || top + height <= 0 || 54 * scale > c.width / 2) continue;
      const width = Math.min(37, rise * .29 + 10) * scale;
      for (const sign of [-1, 1]) {
        ctx.save();
        ctx.translate(c.width * .5 + sign * 72 * scale, top); ctx.scale(sign, 1);
        ctx.globalAlpha = Math.min(.94, (1020 - depth) / 600);
        ctx.save(); ctx.translate(0, height); ctx.scale(width * 1.22, width * .29);
        const contact = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        contact.addColorStop(0, "#020303"); contact.addColorStop(1, "rgba(3,3,2,0)");
        ctx.fillStyle = contact; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
        const basalt = frame.relief?.basaltPier ?? (frame.relief?.habitat === "frost" ? frame.relief.column : null);
        if (basalt?.naturalWidth && basalt.naturalHeight) {
          ctx.drawImage(basalt, 24, 24, basalt.naturalWidth - 48, basalt.naturalHeight - 48,
            -width * .75, 0, width * 1.5, height);
          ctx.restore();
          continue;
        }
        const shade = ctx.createLinearGradient(-width * .5, 0, width * .5, 0);
        shade.addColorStop(0, palette.ground); shade.addColorStop(.21, palette.platform ?? palette.ground);
        shade.addColorStop(.23, palette.ground); shade.addColorStop(1, "#100e0d");
        ctx.fillStyle = shade; ctx.beginPath();
        ctx.moveTo(-width * .6, 0); ctx.lineTo(width * .32, 0); ctx.lineTo(width * .39, height * .8);
        ctx.lineTo(width * .65, height); ctx.lineTo(-width * .43, height); ctx.lineTo(-width * .23, height * .33);
        ctx.closePath(); ctx.fill(); ctx.clip();
        const art = p.material === "root" ? scenery.trunks : p.material === "metal" ? scenery.metal : scenery.stone;
        if (art?.naturalWidth) {
          ctx.globalAlpha *= .88;
          ctx.drawImage(art, art.naturalWidth * .4, 0, art.naturalWidth * .24, art.naturalHeight, -width * .61, 0, width * 1.24, height);
        }
        const wash = ctx.createLinearGradient(0, 0, 0, height);
        wash.addColorStop(0, "#070808"); wash.addColorStop(.31, "rgba(20,21,17,.19)");
        wash.addColorStop(.82, "rgba(3,2,1,.21)"); wash.addColorStop(1, "#100d09");
        ctx.fillStyle = wash; ctx.fillRect(-width, 0, width * 2, height);
        ctx.restore();
      }
    }
  }
}

export function drawHuntPassageDepthV1(ctx: CanvasRenderingContext2D, frame: HuntFpsFrameV1) {
  if (!frame.scenery) return;
  ctx.save();
  drawPits(ctx, frame);
  for (const prop of huntMarginSitesV1(frame)) {
    const {x, y, width, height, opacity, source} = prop;
    ctx.save(); ctx.translate(x, y);
    if (prop.flip) ctx.scale(-1, 1);
    if (!prop.hanging && source !== frame.relief?.crossing) {
      ctx.save();
      ctx.translate(0, height);
      ctx.scale(width * .71, width * .15 * Math.min(1, Math.abs(frame.floorY - frame.camera.eyeY) / prop.depth * 3));
      const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, "#050905"); shadow.addColorStop(1, "rgba(5,9,5,0)");
      ctx.fillStyle = shadow; ctx.globalAlpha = opacity * .92; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
    ctx.globalAlpha = opacity;
    if (prop.rock) drawHuntFpsMarginStoneV1(ctx, source, frame.palette, width, height);
    else if (prop.trim) {
      ctx.drawImage(source, 24, 24, source.naturalWidth - 48, source.naturalHeight - 48, -width * .5, 0, width, height);
      if (source === frame.relief?.crossing && frame.relief.habitat === "foundry") {
        // Recessed paired work lights beneath each real span.
        for (const sign of [-1, 1]) {
          ctx.save(); ctx.translate(sign * width * .295, height * .61);
          const light = ctx.createRadialGradient(0, 0, 0, 0, 0, height * .48);
          light.addColorStop(0, "#ffcb81"); light.addColorStop(.14, "rgba(255,111,34,.5)");
          light.addColorStop(1, "rgba(255,80,10,0)");
          ctx.fillStyle = light; ctx.fillRect(-height, -height, height * 2, height * 2);
          ctx.fillStyle = "#ffebae"; ctx.fillRect(-height * .13, 0, height * .26, height * .047);
          ctx.restore();
        }
      }
    } else {
      ctx.drawImage(source, -width * .5, 0, width, height);
      // A trunk plate is open at its top. Continue its central bark into
      // the canopy, leaving its roots at the measured ground contact.
      if (source === frame.scenery.trunks && y > 0) {
        ctx.drawImage(source, 0, 8, source.naturalWidth, source.naturalHeight * .42, -width * .5, -y, width, y + height * .08);
      }
    }
    ctx.restore();
  }
  drawAbutments(ctx, frame);
  ctx.restore();
}
