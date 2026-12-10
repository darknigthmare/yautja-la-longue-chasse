/** The Isles V1 · names above the heads: they must not cover each other nor slide under the top bar.
 * Pure layout, in screen pixels; a label is drawn centred on `x` with its bottom on `y` (translate(-50%, -100%)). */

export interface IslesLabelBoxV1 { text: string; x: number; y: number }

/** `top`: the highest bottom allowed (bottom of the top bar plus a label height); `height`, `charWidth` and `padding` size a
 * label from its text; `gap` is kept between two labels; a label moves at most `maxShift` pixels. */
export interface IslesLabelLayoutOptionsV1 { top: number; height: number; charWidth: number; padding: number; gap: number; maxShift: number }

/** Moves overlapping labels apart, the lowest on screen keeping its place; a label goes up first, down when the top bar is in
 * the way, and stays where it is when no free place is found within `maxShift`. Never above `top`. Returns new objects, in
 * the order given. */
export function spreadLabelsV1<T extends IslesLabelBoxV1>(labels: T[], options: IslesLabelLayoutOptionsV1): T[] {
  const {top, height, charWidth, padding, gap, maxShift} = options;
  const placed: {x: number; y: number; w: number}[] = [];
  const out = new Map<T, T>();
  const order = [...labels].sort((a, b) => b.y - a.y || a.x - b.x);
  for (const label of order) {
    const w = label.text.length * charWidth + padding;
    const free = (y: number) => !placed.some(p => Math.abs(p.x - label.x) < (p.w + w) / 2 + gap && Math.abs(p.y - y) < height + gap);
    const start = Math.max(label.y, top);
    let y = start;
    if (!free(y)) {
      for (let shift = 2; shift <= maxShift; shift += 2) {
        if (start - shift >= top && free(start - shift)) { y = start - shift; break; }
        if (free(start + shift)) { y = start + shift; break; }
      }
    }
    placed.push({x: label.x, y, w});
    out.set(label, {...label, y});
  }
  return labels.map(label => out.get(label)!);
}
