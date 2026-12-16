/**
 * The Isles V1 · layout of the world markers of the labels layer (ISLES-LOT-U).
 * Pure, in screen pixels. A label is drawn centred on `x` with its bottom on `y` (translate(-50%, -100%)); an edge chevron is
 * drawn centred on `x`, `y`. Rules:
 * - every marker stays whole inside the safe frame (`margin` from each edge, under `top`) and off the fixed HUD panels;
 * - a mark allowed at the edge (a biomask state) whose point is outside the safe frame becomes a chevron on the frame,
 *   pointing from the screen centre toward its point, never a cut word;
 * - marks of the same kind (same `group`) close to each other merge into one, with a count;
 * - ISLES-LOT-Y: an edge chevron keeps `edgeSpacing` from the labels and from the other chevrons by sliding along its side
 *   (the labels keep their places); one that finds no free place on its side joins a chevron of the same kind it touches
 *   (its count grows), or else is hidden, never drawn over another marker nor mixed with another kind.
 */

/** A rectangle in screen pixels (a fixed HUD panel). */
export interface IslesHudRectV1 { left: number; top: number; right: number; bottom: number }

/** A marker wanted this frame, in the order of priority (nearest first). */
export interface IslesWorldMarkV1 {
  id: string; text: string; tone: string;
  /** Projected point (pixels); may lie outside the screen. */
  x: number; y: number;
  /** The projection is valid and the point in front of the view. */
  visible: boolean;
  /** May become an edge chevron when its point is outside the safe frame; without it, such a mark is dropped. */
  edge?: boolean;
  /** Marks sharing a group merge when close; without it, the mark never merges. */
  group?: string;
}

/** A label drawn in the frame. `count` > 1 when several marks merged into it (its text then ends with « ×N »). */
export interface IslesPlacedLabelV1 { kind: "label"; id: string; text: string; tone: string; x: number; y: number; count: number }

/** An edge chevron: `angle` in degrees, screen axes (0 = right, 90 = down), from the screen centre toward the marks. */
export interface IslesPlacedEdgeV1 { kind: "edge"; id: string; text: string; tone: string; x: number; y: number; angle: number; count: number }

/** Sizes of the layout; see ISLES_HUD_MARKERS_V1 for their meaning. `top` is the highest label top allowed (bottom of the top bar). */
export interface IslesMarkerLayoutOptionsV1 {
  width: number; height: number; top: number; margin: number; panelGap: number;
  labelHeight: number; gap: number; maxShift: number; collapsePixels: number; collapseEdgePixels: number; edgeSize: number;
  /** ISLES-LOT-Y: pixels kept between an edge chevron and the labels or the other chevrons (0 when absent). */
  edgeSpacing?: number;
  /** Fixed HUD panels, in the same pixels. */
  panels: readonly IslesHudRectV1[];
  /** Width of a label box (measured or estimated). */
  widthOf: (text: string, tone: string) => number;
}

/** What the layer draws: labels and chevrons, plus the ids hidden because no free place was found off the panels. */
export interface IslesMarkerLayoutV1 { labels: IslesPlacedLabelV1[]; edges: IslesPlacedEdgeV1[]; hidden: string[] }

const overlaps = (a: IslesHudRectV1, b: IslesHudRectV1) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const inflate = (r: IslesHudRectV1, d: number): IslesHudRectV1 => ({left: r.left - d, top: r.top - d, right: r.right + d, bottom: r.bottom + d});
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const counted = (text: string, count: number) => count > 1 ? text + " ×" + count : text;

/** Merges marks of the same group within `radius` pixels into the first (highest priority) one, with a count. */
export function collapseIslesMarksV1<T extends {group?: string; x: number; y: number}>(marks: readonly T[], radius: number): {mark: T; count: number}[] {
  const out: {mark: T; count: number}[] = [];
  for (const mark of marks) {
    const host = mark.group === undefined ? undefined
      : out.find(item => item.mark.group === mark.group && Math.hypot(item.mark.x - mark.x, item.mark.y - mark.y) <= radius);
    if (host) host.count++; else out.push({mark, count: 1});
  }
  return out;
}

/**
 * Where a chevron sits on the safe frame for a point outside it: on the ray from the screen centre toward the point, at the
 * frame inset by half a chevron, then slid along its side off the panels. Returns the centre and the angle (degrees).
 */
export function islesEdgePointV1(x: number, y: number, options: Pick<IslesMarkerLayoutOptionsV1, "width" | "height" | "top" | "margin" | "edgeSize" | "panels" | "panelGap">):
  {x: number; y: number; angle: number} {
  const {width, height, top, margin, edgeSize, panels, panelGap} = options, half = edgeSize / 2;
  const left = margin + half, right = width - margin - half, upper = Math.max(top, margin) + half, lower = height - margin - half;
  const cx = width / 2, cy = (upper + lower) / 2;
  let dx = x - cx, dy = y - cy;
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || (dx === 0 && dy === 0)) { dx = 0; dy = -1; }
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const sx = dx === 0 ? Infinity : (dx > 0 ? right - cx : left - cx) / dx, sy = dy === 0 ? Infinity : (dy > 0 ? lower - cy : upper - cy) / dy;
  const s = Math.max(0, Math.min(sx, sy));
  const px = clamp(cx + dx * s, left, right), py = clamp(cy + dy * s, upper, lower);
  // On a side (vertical when the ray met a left/right side first), a chevron slides along it, off the panels: first toward
  // the nearer free side of the panel it falls on, past the touching panels; when that way ends against the frame, the other way.
  const vertical = sx <= sy, solid = panels.map(p => inflate(p, panelGap));
  const hitAt = (x0: number, y0: number) => solid.find(p => overlaps({left: x0 - half, top: y0 - half, right: x0 + half, bottom: y0 + half}, p));
  const slide = (way: number): number[] | null => {
    let [qx, qy] = [px, py];
    for (let pass = 0; pass <= solid.length; pass++) {
      const hit = hitAt(qx, qy);
      if (!hit) return [qx, qy];
      const v = vertical ? (way < 0 ? hit.top - half : hit.bottom + half) : (way < 0 ? hit.left - half : hit.right + half);
      if (vertical ? v < upper || v > lower : v < left || v > right) return null;
      if (vertical) qy = v; else qx = v;
    }
    return null;
  };
  const first = hitAt(px, py);
  if (!first) return {x: px, y: py, angle};
  const nearer = vertical ? (py - first.top < first.bottom - py ? -1 : 1) : (px - first.left < first.right - px ? -1 : 1);
  const [fx, fy] = slide(nearer) ?? slide(-nearer) ?? [px, py];
  return {x: fx, y: fy, angle};
}

/**
 * Lays the world markers out for one frame. Labels keep their x clamped in the frame and slide up first, then down, to a place
 * free of other labels and of the panels; one that finds none within `maxShift` is hidden. Edge marks (outside the frame)
 * become chevrons, merged by group along the frame. Pure: same input, same output.
 */
export function layoutIslesWorldMarkersV1(marks: readonly IslesWorldMarkV1[], options: IslesMarkerLayoutOptionsV1): IslesMarkerLayoutV1 {
  const {width, height, top, margin, panelGap, labelHeight, gap, maxShift, collapsePixels, collapseEdgePixels, panels, widthOf} = options;
  const frameTop = Math.max(top, margin), inFrame = (m: IslesWorldMarkV1) =>
    m.visible && m.x >= margin && m.x <= width - margin && m.y >= frameTop && m.y <= height - margin;
  const labelMarks: IslesWorldMarkV1[] = [], edgeMarks: IslesWorldMarkV1[] = [];
  for (const mark of marks) {
    if (!Number.isFinite(mark.x) || !Number.isFinite(mark.y)) continue;
    if (inFrame(mark)) labelMarks.push(mark);
    else if (mark.edge) edgeMarks.push(mark);
    else if (mark.visible) labelMarks.push(mark);
  }
  // Labels: merge, then place, the lowest on screen first (it keeps its place).
  const solid = panels.map(p => inflate(p, panelGap));
  const placed: IslesHudRectV1[] = [], labels: IslesPlacedLabelV1[] = [], hidden: string[] = [];
  const merged = collapseIslesMarksV1(labelMarks, collapsePixels);
  const order = [...merged].sort((a, b) => b.mark.y - a.mark.y || a.mark.x - b.mark.x);
  const lowest = height - margin, highest = frameTop + labelHeight;
  for (const {mark, count} of order) {
    const text = counted(mark.text, count), w = widthOf(text, mark.tone);
    const x = clamp(mark.x, margin + w / 2, width - margin - w / 2);
    const box = (y: number): IslesHudRectV1 => ({left: x - w / 2, top: y - labelHeight, right: x + w / 2, bottom: y});
    const free = (y: number) => { const b = box(y); return !solid.some(p => overlaps(b, p)) && !placed.some(p => overlaps(inflate(b, gap), p)); };
    const start = clamp(mark.y, highest, lowest);
    let y: number | null = free(start) ? start : null;
    for (let shift = 2; y === null && shift <= maxShift; shift += 2) {
      if (start - shift >= highest && free(start - shift)) y = start - shift;
      else if (start + shift <= lowest && free(start + shift)) y = start + shift;
    }
    if (y === null) { hidden.push(mark.id); continue; }
    placed.push(box(y));
    labels.push({kind: "label", id: mark.id, text, tone: mark.tone, x, y, count});
  }
  // Edge chevrons: placed on the frame, then merged by group along it.
  const atEdge = edgeMarks.map(mark => ({...mark, ...islesEdgePointV1(mark.x, mark.y, options)}));
  // ISLES-LOT-Y: then each chevron, in priority order, slides along its side to the nearest place free of the panels, of the
  // labels and of the chevrons already placed (with `edgeSpacing`); without one it joins a touching chevron of its group, or is hidden.
  const spacing = options.edgeSpacing ?? 0, half = options.edgeSize / 2, edges: IslesPlacedEdgeV1[] = [], taken: IslesHudRectV1[] = [], groups: (string | undefined)[] = [];
  const left = margin + half, right = width - margin - half, upper = frameTop + half, lower = height - margin - half;
  const square = (x: number, y: number): IslesHudRectV1 => ({left: x - half, top: y - half, right: x + half, bottom: y + half});
  const near = placed.map(p => inflate(p, spacing));
  const clear = (x: number, y: number) => { const b = square(x, y);
    return !solid.some(p => overlaps(b, p)) && !near.some(p => overlaps(b, p)) && !taken.some(p => overlaps(b, p)); };
  for (const {mark, count} of collapseIslesMarksV1(atEdge, collapseEdgePixels)) {
    const vertical = Math.abs(mark.x - left) < 0.5 || Math.abs(mark.x - right) < 0.5, lo = vertical ? upper : left, hi = vertical ? lower : right;
    const start = vertical ? mark.y : mark.x, at = (v: number): [number, number] => vertical ? [mark.x, v] : [v, mark.y];
    let spot: [number, number] | null = clear(...at(start)) ? at(start) : null;
    for (let d = 2; spot === null && (start - d >= lo || start + d <= hi); d += 2) {
      if (start - d >= lo && clear(...at(start - d))) spot = at(start - d);
      else if (start + d <= hi && clear(...at(start + d))) spot = at(start + d);
    }
    if (spot === null) {
      const host = mark.group === undefined ? -1 : taken.findIndex((t, i) => groups[i] === mark.group && overlaps(square(mark.x, mark.y), t));
      if (host < 0) { hidden.push(mark.id); continue; }
      const joined = edges[host].count + count;
      edges[host] = {...edges[host], count: joined, text: "×" + joined};
      continue;
    }
    taken.push(inflate(square(...spot), spacing)); groups.push(mark.group);
    edges.push({kind: "edge", id: mark.id, text: count > 1 ? "×" + count : "", tone: mark.tone, x: spot[0], y: spot[1], angle: mark.angle, count});
  }
  return {labels, edges, hidden};
}

/** Selector of the fixed HUD panels the world markers keep off (inside the play root): top bar, drawer rail and open drawers,
 * Bible toggle, contextual mission cards, prompts, the Bio-mask groups (compass and objective, vitals, weapon), its banner and notices,
 * and (ISLES-LOT-Y) the decorative glyph rows of the visor. */
export const ISLES_HUD_MARKER_PANELS_V1 = [
  "header", "[data-isles-hud-rail] button", "details[open]", "[data-isles-suite-toggle]", "[data-isles-hud-context-stack] > *",
  "footer [role=status] > *", "[data-isles-hud-v1] [data-group]", "[data-isles-hud-banner]", "[data-isles-hud-notices] > *",
  // ISLES-LOT-Y: the decorative glyph rows of the visor, on the left and right sides of the frame.
  "[data-isles-hud-glyphs]",
].join(",");
