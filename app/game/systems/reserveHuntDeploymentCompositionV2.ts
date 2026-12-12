/** Presentation geometry only. The inputs are already projected simulation
 * positions; this module neither advances the clock nor moves an actor. */
export type DeploymentPointV2 = { x: number; y: number };
export type DeploymentRectV2 = DeploymentPointV2 & { width: number; height: number };
export interface DeploymentBodyV2 {
  id: string;
  x: number;
  feetY: number;
  width: number;
  height: number;
  sway: number;
  depth: number;
  order: number;
}
export interface DeploymentTransportV2 extends DeploymentBodyV2 {
  transport: "parachute" | "pod" | "heavy";
  bottom: number;
  opening: number;
  drift: number;
}
export interface DeploymentCalloutActorV2 {
  id: string;
  body: DeploymentRectV2;
  anchor: DeploymentPointV2;
  priority: number;
  focal: boolean;
}
export interface DeploymentCalloutV2 extends DeploymentRectV2 {
  id: string;
  anchor: DeploymentPointV2;
  end: DeploymentPointV2;
  focal: boolean;
  compact: boolean;
}
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const corners = (rect: DeploymentRectV2): DeploymentPointV2[] => [
  { x: rect.x, y: rect.y }, { x: rect.x + rect.width, y: rect.y },
  { x: rect.x + rect.width, y: rect.y + rect.height }, { x: rect.x, y: rect.y + rect.height },
];
const rotate = (point: DeploymentPointV2, pivot: DeploymentPointV2, degrees: number): DeploymentPointV2 => {
  const radians = degrees * Math.PI / 180, c = Math.cos(radians), s = Math.sin(radians);
  const x = point.x - pivot.x, y = point.y - pivot.y;
  return { x: pivot.x + x * c - y * s, y: pivot.y + x * s + y * c };
};
const envelope = (points: DeploymentPointV2[]): DeploymentRectV2 => {
  const xs = points.map(point => point.x), ys = points.map(point => point.y);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};
const expand = (rect: DeploymentRectV2, margin: number): DeploymentRectV2 => ({
  x: rect.x - margin, y: rect.y - margin, width: rect.width + margin * 2, height: rect.height + margin * 2,
});
export const reserveDeploymentOverlapAreaV2 = (a: DeploymentRectV2, b: DeploymentRectV2) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
  * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

const bodyPivot = (body: DeploymentBodyV2) => ({ x: body.x, y: body.feetY - body.height * .1 });
const bodyCorners = (body: DeploymentBodyV2, padding = 0) => corners({
  x: body.x - body.width / 2 - padding, y: body.feetY - body.height - padding,
  width: body.width + padding * 2, height: body.height + padding * 2,
}).map(point => rotate(point, bodyPivot(body), body.sway));

/** Matches .body's centre / 90% transform origin, without changing that body. */
export function reserveDeploymentBodyBoundsV2(body: DeploymentBodyV2): DeploymentRectV2 {
  return envelope(bodyCorners(body));
}

export function reserveDeploymentScreenRectV2(rect: DeploymentRectV2, camera: {
  x: number; y: number; scale: number; shake: number;
}): DeploymentRectV2 {
  return { x: (rect.x - camera.x) * camera.scale + camera.shake, y: (rect.y - camera.y) * camera.scale,
    width: rect.width * camera.scale, height: rect.height * camera.scale };
}

/** A foreground canopy yields only inside the focal passenger's frame. The
 * rest of that transport remains opaque and attached to its own passenger.
 * Returned points are in the *foreign transport's* SVG viewBox, undoing both
 * its body sway and its grounded drift. Own canopies are never cut out. */
export function reserveDeploymentFocusCutoutV2(source: DeploymentTransportV2, focus?: DeploymentBodyV2): {
  points: DeploymentPointV2[]; overlap: number; focusId: string;
} | null {
  if (!focus || source.id === focus.id || source.depth < focus.depth
    || (source.depth === focus.depth && source.order < focus.order)) return null;
  const origin = { x: source.x - 110, y: source.feetY - source.bottom - 220 };
  const transportPivot = { x: source.x, y: source.feetY - source.bottom - 22 };
  // The fabric, rather than its mostly empty suspension-line envelope, is
  // what can hide a face or torso. Capsules use their actual shell envelope.
  const sx = .12 + source.opening * .88, sy = .08 + source.opening * .92;
  const fabric = source.transport === "parachute"
    ? { x: 110 * (1 - sx) + 8 * sx, y: 190 * (1 - sy) + 8 * sy, width: 204 * sx, height: 64 * sy }
    : source.transport === "heavy" ? { x: 21, y: 49, width: 178, height: 150 }
      : { x: 45, y: 17, width: 130, height: 192 };
  const surface = envelope(corners(fabric).map(point => rotate(rotate({ x: origin.x + point.x, y: origin.y + point.y },
    transportPivot, source.drift), bodyPivot(source), source.sway)));
  const protectedBody = envelope(bodyCorners(focus, 4));
  const overlap = reserveDeploymentOverlapAreaV2(surface, protectedBody);
  if (overlap <= 0) return null;
  return { focusId: focus.id, overlap, points: bodyCorners(focus, 4).map(point => {
    const local = rotate(rotate(point, bodyPivot(source), -source.sway), transportPivot, -source.drift);
    return { x: local.x - origin.x, y: local.y - origin.y };
  }) };
}

const makeCallout = (actor: DeploymentCalloutActorV2, rect: DeploymentRectV2): DeploymentCalloutV2 => ({
  id: actor.id, x: rect.x, y: rect.y, width: rect.width, height: rect.height,
  anchor: actor.anchor, focal: actor.focal, compact: rect.height === 26,
  end: { x: clamp(actor.anchor.x, rect.x, rect.x + rect.width), y: clamp(actor.anchor.y, rect.y, rect.y + rect.height) },
});

/** Screen-sized names stay outside silhouettes and measured HUD rectangles.
 * Stable ids resolve ties; no wall-clock, random or mutable layout history is
 * involved. When space is exhausted the persistent focal readout and accessible
 * roster retain the names, instead of drawing one label over another. */
export function reserveDeploymentCalloutsV2({ viewport, actors, blocked = [] }: {
  viewport: { width: number; height: number };
  actors: readonly DeploymentCalloutActorV2[];
  blocked?: readonly DeploymentRectV2[];
}): { callouts: DeploymentCalloutV2[]; omittedIds: string[] } {
  const inset = 12, width = viewport.width <= 720 ? 138 : 172;
  const preferredWidth = Math.min(width, Math.max(0, viewport.width - inset * 2));
  const visible = actors.filter(actor => reserveDeploymentOverlapAreaV2(actor.body,
    { x: 0, y: 0, width: viewport.width, height: viewport.height }) > 0);
  const reserved = [...blocked.map(rect => expand(rect, 7)), ...visible.map(actor => expand(actor.body, 8))];
  const callouts: DeploymentCalloutV2[] = [], omittedIds: string[] = [];
  const ordered = [...visible].sort((a, b) => Number(b.focal) - Number(a.focal) || a.priority - b.priority
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const [index, actor] of ordered.entries()) {
    let placed: DeploymentCalloutV2 | undefined;
    // A large native creature can leave a narrow edge beside the hunter. Keep
    // a readable focal name there before falling back to the persistent HUD.
    const sizes = [{ width: preferredWidth, height: 42 }, { width: preferredWidth, height: 26 },
      ...(actor.focal && viewport.width <= 720 && preferredWidth > 110 ? [{ width: 110, height: 26 }] : [])];
    for (const { width: labelWidth, height } of sizes) {
      if (labelWidth <= 0 || viewport.height < height + inset * 2) continue;
      const ys = [0, -1, 1, -2, 2, -3, 3].map(step => actor.anchor.y - height / 2 + step * (height + 8));
      const sides = [actor.body.x + actor.body.width + 14, actor.body.x - labelWidth - 14];
      if (index % 2) sides.reverse();
      const candidates = sides.flatMap((x, side) => ys.map(y => ({ x, y, penalty: side * 4 })));
      // Edge slots are the last resort for a closely packed group. Their leader
      // still terminates on the actual projected passenger, never on a proxy.
      for (let y = inset; y <= viewport.height - height - inset; y += height + 8) {
        candidates.push({ x: inset, y, penalty: 20 }, { x: viewport.width - labelWidth - inset, y, penalty: 20 });
      }
      const options = candidates.map(candidate => ({
        ...candidate, x: Math.round(clamp(candidate.x, inset, viewport.width - labelWidth - inset)),
        y: Math.round(clamp(candidate.y, inset, viewport.height - height - inset)),
        width: labelWidth, height,
      })).filter(rect => !reserved.some(obstacle => reserveDeploymentOverlapAreaV2(rect, obstacle) > 0)
        && !callouts.some(label => reserveDeploymentOverlapAreaV2(rect, expand(label, 6)) > 0));
      options.sort((a, b) => {
        const score = (rect: typeof a) => Math.hypot(rect.x + rect.width / 2 - actor.anchor.x,
          (rect.y + rect.height / 2 - actor.anchor.y) * 1.4) + rect.penalty;
        return score(a) - score(b) || a.y - b.y || a.x - b.x;
      });
      const rect = options[0];
      if (!rect) continue;
      placed = makeCallout(actor, rect);
      break;
    }
    if (placed) callouts.push(placed);
    else omittedIds.push(actor.id);
  }
  // A full-size focal name can occupy the only strip left for the group.
  // On a phone, retry that strip as a group before omitting every companion.
  // Snap to both sides of each measured exclusion: a grid can skip a gap
  // only one line high. Keep the same font, margins and projected anchors.
  if (viewport.width <= 720 && ordered.length > 1 && callouts.length <= 1) {
    const height = 26;
    let best = callouts;
    for (const labelWidth of [110, 88, 72]) {
      const maxX = Math.floor(viewport.width - inset - labelWidth), maxY = Math.floor(viewport.height - inset - height);
      const xs = new Set([inset, maxX]), ys = new Set([inset, maxY]);
      for (const rect of reserved) {
        xs.add(Math.floor(rect.x - labelWidth)).add(Math.ceil(rect.x + rect.width));
        ys.add(Math.floor(rect.y - height)).add(Math.ceil(rect.y + rect.height));
      }
      // Also try the closest row or column, so an open flank does not send
      // both leader lines all the way to opposite corners.
      for (const { anchor } of ordered) {
        xs.add(Math.round(anchor.x - labelWidth / 2));
        ys.add(Math.round(anchor.y - height / 2));
      }
      let slots: DeploymentRectV2[] = [];
      for (const x of xs) for (const y of ys) {
        if (x < inset || x > maxX || y < inset || y > maxY) continue;
        const rect = { x, y, width: labelWidth, height };
        if (!reserved.some(obstacle => reserveDeploymentOverlapAreaV2(rect, obstacle) > 0)) slots.push(rect);
      }
      const packed: DeploymentCalloutV2[] = [];
      for (const actor of ordered) {
        if (!slots.length) break;
        const distance = (rect: DeploymentRectV2) => Math.hypot(rect.x + labelWidth / 2 - actor.anchor.x,
          (rect.y + height / 2 - actor.anchor.y) * 1.4);
        slots.sort((a, b) => distance(a) - distance(b) || a.y - b.y || a.x - b.x);
        // Prefer a focal slot that leaves a second name legible.
        const chosen = packed.length ? slots[0] : slots.find(slot => {
          const margin = expand(slot, 6);
          return slots.some(other => reserveDeploymentOverlapAreaV2(margin, other) === 0);
        }) ?? slots[0];
        packed.push(makeCallout(actor, chosen));
        const margin = expand(chosen, 6);
        slots = slots.filter(slot => reserveDeploymentOverlapAreaV2(slot, margin) === 0);
      }
      if (packed.length > best.length || (packed.length === 1 && best[0]?.id !== ordered[0].id)) best = packed;
      if (best.length > 1) break;
    }
    if (best !== callouts) return { callouts: best, omittedIds: ordered.slice(best.length).map(actor => actor.id) };
  }
  return { callouts, omittedIds };
}
