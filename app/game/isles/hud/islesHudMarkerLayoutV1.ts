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
 *   (its count grows), or else goes to the « +N » overflow chip of that side, never drawn over another marker.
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
export interface IslesPlacedEdgeV1 {
  kind: "edge"; id: string; text: string; tone: string; x: number; y: number; angle: number; count: number;
  /** ISLES-LOT-Y: the « +N » overflow chip of a side (its `angle` is the outward normal of the side). */
  overflow?: true;
}

/** ISLES-LOT-Y: a side of the safe frame. */
export type IslesHudSideV1 = "top" | "right" | "bottom" | "left";
/** ISLES-LOT-Y: the sides in the order their overflow chips are placed. */
export const ISLES_HUD_SIDES_V1: readonly IslesHudSideV1[] = Object.freeze(["top", "right", "bottom", "left"]);

/**
 * ISLES-LOT-Y: the chevrons of a side that found no free place, gathered into one « +N » chip at its far end (also drawn in
 * `edges`), with the overflow of a wholly covered side passed on clockwise. `count` is the number of marks; `tone` and `group`
 * are those of the most severe of them (first in priority order).
 */
export interface IslesEdgeOverflowV1 { side: IslesHudSideV1; count: number; tone: string; group?: string; ids: string[]; x: number; y: number }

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

/**
 * What the layer draws: labels and chevrons (with the overflow chips), plus the ids hidden: labels that found no free place
 * within `maxShift`, and, a degenerate case, the chevrons that no overflow chip could take because every side of the frame is
 * wholly covered (panels and labels) so that not even a chip fits on any of them.
 */
export interface IslesMarkerLayoutV1 { labels: IslesPlacedLabelV1[]; edges: IslesPlacedEdgeV1[]; hidden: string[]; overflow: IslesEdgeOverflowV1[] }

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
  // labels and of the chevrons already placed (with `edgeSpacing`); without one it joins a touching chevron of its group, or
  // goes to the overflow chip of its side.
  const spacing = options.edgeSpacing ?? 0, half = options.edgeSize / 2;
  const left = margin + half, right = width - margin - half, upper = frameTop + half, lower = height - margin - half;
  const square = (x: number, y: number): IslesHudRectV1 => ({left: x - half, top: y - half, right: x + half, bottom: y + half});
  const near = placed.map(p => inflate(p, spacing));
  interface Seat { id: string; tone: string; group?: string; rank: number; count: number; side: IslesHudSideV1; x: number; y: number; angle: number }
  const seats: Seat[] = [], spill = new Map<IslesHudSideV1, Seat[]>();
  const clear = (x: number, y: number) => { const b = square(x, y);
    return !solid.some(p => overlaps(b, p)) && !near.some(p => overlaps(b, p)) && !seats.some(t => overlaps(b, inflate(square(t.x, t.y), spacing))); };
  const sideOf = (x: number, y: number): IslesHudSideV1 => Math.abs(x - left) < 0.5 ? "left" : Math.abs(x - right) < 0.5 ? "right" : Math.abs(y - upper) < 0.5 ? "top" : "bottom";
  const along = (side: IslesHudSideV1) => side === "left" || side === "right"
    ? {lo: upper, hi: lower, at: (v: number, fixed: number): [number, number] => [fixed, v]}
    : {lo: left, hi: right, at: (v: number, fixed: number): [number, number] => [v, fixed]};
  islesCollapsed: for (const [rank, {mark, count}] of collapseIslesMarksV1(atEdge, collapseEdgePixels).entries()) {
    const side = sideOf(mark.x, mark.y), {lo, hi, at} = along(side), vertical = side === "left" || side === "right";
    const start = vertical ? mark.y : mark.x, fixed = vertical ? mark.x : mark.y;
    const seat = (spot: [number, number]) => { seats.push({id: mark.id, tone: mark.tone, group: mark.group, rank, count, side, x: spot[0], y: spot[1], angle: mark.angle}); };
    if (clear(...at(start, fixed))) { seat(at(start, fixed)); continue; }
    for (let d = 2; start - d >= lo || start + d <= hi; d += 2) {
      if (start - d >= lo && clear(...at(start - d, fixed))) { seat(at(start - d, fixed)); continue islesCollapsed; }
      if (start + d <= hi && clear(...at(start + d, fixed))) { seat(at(start + d, fixed)); continue islesCollapsed; }
    }
    const host = mark.group === undefined ? undefined : seats.find(t => t.group === mark.group && overlaps(square(mark.x, mark.y), inflate(square(t.x, t.y), spacing)));
    if (host) { host.count += count; continue; }
    const list = spill.get(side) ?? []; list.push({id: mark.id, tone: mark.tone, group: mark.group, rank, count, side, x: mark.x, y: mark.y, angle: mark.angle}); spill.set(side, list);
  }
  // Overflow: the chevrons of a side without a place gather into one « +N » chip at the far end of that side (bottom or right
  // first), placed by the same rules; when the side has no place for it, its lowest-priority chevron joins the overflow. A side
  // wholly covered (no chip fits even without chevrons) passes its overflow on to the next side clockwise, around the frame twice.
  const overflow: IslesEdgeOverflowV1[] = [];
  const NORMAL: Record<IslesHudSideV1, number> = {top: -90, right: 0, bottom: 90, left: 180};
  const bySide = new Map<IslesHudSideV1, {chip: IslesEdgeOverflowV1; list: Seat[]}>();
  let carry: Seat[] = [];
  for (let turn = 0; turn < 2 * ISLES_HUD_SIDES_V1.length; turn++) {
    const side = ISLES_HUD_SIDES_V1[turn % ISLES_HUD_SIDES_V1.length], own = bySide.get(side);
    if (own) { own.list.push(...carry); carry = []; continue; }
    const list = [...(turn < ISLES_HUD_SIDES_V1.length ? spill.get(side) ?? [] : []), ...carry];
    if (!list.length) continue;
    const {lo, hi, at} = along(side), fixed = side === "left" ? left : side === "right" ? right : side === "top" ? upper : lower;
    let spot: [number, number] | null = null;
    for (;;) {
      for (let v = hi; spot === null && v >= lo; v -= 2) if (clear(...at(v, fixed))) spot = at(v, fixed);
      if (spot) break;
      let worst = -1;
      seats.forEach((t, i) => { if (t.side === side && t.rank !== Infinity && (worst < 0 || t.rank > seats[worst].rank)) worst = i; });
      if (worst < 0) break;
      list.push(...seats.splice(worst, 1));
    }
    if (spot === null) { carry = list; continue; }
    carry = [];
    const chip: IslesEdgeOverflowV1 = {side, count: 0, tone: "", ids: [], x: spot[0], y: spot[1]};
    bySide.set(side, {chip, list}); overflow.push(chip);
    // The overflow chip takes a seat, so the chips of the next sides keep off it.
    seats.push({id: "overflow:" + side, tone: "", group: undefined, rank: Infinity, count: 0, side, x: spot[0], y: spot[1], angle: NORMAL[side]});
  }
  hidden.push(...carry.map(t => t.id));
  const chips: IslesPlacedEdgeV1[] = [];
  for (const {chip, list} of [...bySide.values()]) {
    list.sort((a, b) => a.rank - b.rank);
    const lead = list[0];
    Object.assign(chip, {count: list.reduce((n, t) => n + t.count, 0), tone: lead.tone, group: lead.group, ids: list.map(t => t.id)});
    if (chip.group === undefined) delete chip.group;
    chips.push({kind: "edge", id: "overflow:" + chip.side, text: "+" + chip.count, tone: chip.tone, x: chip.x, y: chip.y, angle: NORMAL[chip.side], count: chip.count, overflow: true});
  }
  const edges: IslesPlacedEdgeV1[] = [...seats.filter(t => t.rank !== Infinity).sort((a, b) => a.rank - b.rank).map((t): IslesPlacedEdgeV1 =>
    ({kind: "edge", id: t.id, text: t.count > 1 ? "×" + t.count : "", tone: t.tone, x: t.x, y: t.y, angle: t.angle, count: t.count})), ...chips];
  return {labels, edges, hidden, overflow};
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
