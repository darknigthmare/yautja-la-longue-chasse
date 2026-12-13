/**
 * The Isles · mode « Infestation » · the bodies in simple volumes: the form born of each host (islesInfestationDnaV1.ts), the standard
 * forms of the cycle (egg, parasite, larva, worker, warrior, queen), the seeding engine of the clan and its drop capsule, and the skull
 * kept as a trophy. This module only lists volumes (`IslesInfestationPartV1`): no three.js here, so the shapes and their triangle
 * count are tested without a browser; islesInfestationDnaMeshV1.ts turns a list into a mesh.
 *
 * Original creation of the project, after its own visual canon (docs/campagne/xeno-prime/README.md, section 2): black chitin, wet
 * copper, discreet cyan nerves, amber bulbs; chalices, membranes, an open crown of spikes. A form has no eyes: an amber bulb on the brow.
 * It keeps the build of its host: legs, tail, horns, antlers, tusks, fins, wings, shell, claws.
 *
 * Every body faces +z, stands on y = 0, sizes in metres. Proportions and sizes come from app/game/data/islesInfestationDnaV1.json.
 */
import type {IslesInfestationDnaFormV1, IslesInfestationDnaRulesV1} from "./islesInfestationDnaV1";

/** Unit volumes: box, six-sided cone, four-sided spike, eight-sided cylinder, twenty-faced orb, eight-faced gem. */
export type IslesInfestationPartShapeV1 = "box" | "cone" | "spike" | "cylinder" | "orb" | "gem";

/** Colour of a volume: a slot of the palette of the form, or of the shared palette of the data. */
export type IslesInfestationPartSlotV1 = "chitin" | "copper" | "cyan" | "amber" | "bone" | "acid" | "resin" | "metal" | "dark" | "glow";

/** One volume: size (width, height, length), centre, rotation (radians, order XYZ). `tag` groups the volumes of a limb that swings
 * round `pivot`; a `detail` is dropped first when a body is over its triangle budget. */
export interface IslesInfestationPartV1 {
  shape: IslesInfestationPartShapeV1; slot: IslesInfestationPartSlotV1;
  size: [number, number, number]; at: [number, number, number]; rot?: [number, number, number];
  tag: string; pivot?: [number, number, number]; detail?: true;
}

/** Triangles of each unit volume (checked against the real geometries by the tests). */
export const ISLES_INFESTATION_PART_TRIANGLES_V1: Record<IslesInfestationPartShapeV1, number> = {box: 12, cone: 12, spike: 8, cylinder: 32, orb: 20, gem: 8};

/** The standard bodies of the mode. */
export type IslesInfestationStandardKindV1 = "oeuf" | "parasite" | "larve" | "ouvrier" | "guerrier" | "reine" | "semeur" | "capsule";

/** What the shape of a skull needs (see islesInfestationBestiaryV1.ts). */
export interface IslesInfestationSkullShapeV1 { shape: string; lengthMeters: number; crown: number; features: string[] }

type Vec = [number, number, number];
const TAU = Math.PI * 2, HALF = Math.PI / 2;

/** A pen that lists volumes; `limb` tags what is drawn inside it, `details` marks it as droppable. */
function pen() {
  const parts: IslesInfestationPartV1[] = [];
  let tag = "body", pivot: Vec | undefined, detail = false;
  const add = (shape: IslesInfestationPartShapeV1, slot: IslesInfestationPartSlotV1, w: number, h: number, l: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const part: IslesInfestationPartV1 = {shape, slot, size: [Math.abs(w), Math.abs(h), Math.abs(l)], at: [x, y, z], tag};
    if (rx || ry || rz) part.rot = [rx, ry, rz];
    if (pivot) part.pivot = pivot;
    if (detail) part.detail = true;
    parts.push(part);
  };
  /** A spike whose base is at (x, y, z): `turn` leans it sideways (0 = up, π/2 = towards +x), `lean` backwards (towards −z). */
  const spike = (slot: IslesInfestationPartSlotV1, thick: number, long: number, x: number, y: number, z: number, turn = 0, lean = 0, shape: IslesInfestationPartShapeV1 = "spike") => {
    const dx = Math.sin(turn), dy = Math.cos(turn) * Math.cos(lean), dz = -Math.cos(turn) * Math.sin(lean);
    add(shape, slot, thick, long, thick, x + dx * long / 2, y + dy * long / 2, z + dz * long / 2, -lean, 0, -turn);
  };
  const limb = (name: string, at: Vec, draw: () => void) => { const before = tag, old = pivot; tag = name; pivot = at; draw(); tag = before; pivot = old; };
  const details = (draw: () => void) => { const before = detail; detail = true; draw(); detail = before; };
  /** The open crown of the creature: `count` copper spikes in a fan behind the brow, on a thin hoop. */
  const crown = (count: number, x: number, y: number, z: number, radius: number, long: number, lean = 0.55, slot: IslesInfestationPartSlotV1 = "copper") => {
    const spread = Math.min(2.7, 0.9 + count * 0.22);
    for (let i = 0; i < count; i++) {
      const turn = count > 1 ? (i / (count - 1) - 0.5) * spread : 0, tall = long * (1 - 0.35 * Math.abs(turn) / (spread / 2 + 1e-6));
      spike(slot, radius * 0.22, tall, x + Math.sin(turn) * radius, y + Math.cos(turn) * radius * 0.6, z, turn, lean);
    }
    details(() => add("box", slot, radius * 2.1, radius * 0.12, radius * 0.14, x, y + radius * 0.25, z - radius * 0.1));
  };
  /** The amber bulb that stands for eyes. */
  const bulb = (size: number, x: number, y: number, z: number) => add("orb", "amber", size, size * 0.8, size, x, y, z);
  /** A cyan nerve along the back with `count` copper plates. */
  const spine = (count: number, wide: number, y: number, from: number, to: number) => {
    add("box", "cyan", wide * 0.1, wide * 0.05, Math.abs(to - from) * 0.92, 0, y, (from + to) / 2);
    details(() => { for (let i = 0; i < count; i++) add("gem", "copper", wide * 0.42, wide * 0.3, Math.abs(to - from) / count * 0.7, 0, y + wide * 0.08, from + (to - from) * (i + 0.5) / count); });
  };
  /** A tail of tapering links from (0, y, z) towards −z, ended by a small copper chalice. */
  const tail = (long: number, thick: number, y: number, z: number, droop = 0.25, links = 4) => limb("tail", [0, y, z], () => {
    const step = long / links;
    for (let i = 0; i < links; i++) { const w = thick * (1 - 0.7 * i / links); add("box", "chitin", w, w, step * 1.05, 0, Math.max(w / 2, y - droop * step * i), z - (i + 0.5) * step); }
    add("cone", "copper", thick * 0.7, thick * 0.9, thick * 0.7, 0, Math.max(thick * 0.3, y - droop * step * links), z - long - thick * 0.3, -HALF);
  });
  return {parts, add, spike, limb, details, crown, bulb, spine, tail};
}
type Pen = ReturnType<typeof pen>;

const featuresOf = (form: Pick<IslesInfestationDnaFormV1, "features">) => { const set = new Set(form.features); return (name: string) => set.has(name); };

/** Horns, antlers, a nose horn and tusks on a head whose centre is (0, y, z). */
function headgear(p: Pen, has: (name: string) => boolean, L: number, wide: number, y: number, z: number, snout: number) {
  for (const side of [-1, 1]) {
    if (has("cornes")) p.spike("bone", L * 0.045, L * 0.17, side * wide * 0.3, y + wide * 0.2, z, side * 0.75, 0.25, "cone");
    if (has("bois")) {
      p.spike("bone", L * 0.03, L * 0.3, side * wide * 0.25, y + wide * 0.2, z, side * 0.5, 0.3, "cone");
      p.details(() => {
        p.spike("bone", L * 0.02, L * 0.13, side * (wide * 0.25 + L * 0.07), y + wide * 0.2 + L * 0.12, z - L * 0.04, side * 1.1, -0.2);
        p.spike("bone", L * 0.02, L * 0.11, side * (wide * 0.25 + L * 0.11), y + wide * 0.2 + L * 0.19, z - L * 0.06, side * 0.2, -0.3);
      });
    }
    if (has("defenses")) p.spike("bone", L * 0.03, L * 0.13, side * wide * 0.28, y - wide * 0.25, z + snout * 0.6, side * 0.35, -1.1, "cone");
  }
  if (has("corne-nasale")) p.spike("bone", L * 0.06, L * 0.16, 0, y + wide * 0.12, z + snout * 0.85, 0, -0.5, "cone");
}

/** Four-legged bodies: canine, feline, hoofed, heavy, small, saurian. */
function quadruped(p: Pen, form: IslesInfestationDnaFormV1) {
  const L = form.length, b = form.body, has = featuresOf(form);
  const trunk = b.trunk * L, wide = b.girth * L, deep = b.depth * L, leg = b.leg * L, thick = b.legThick * L, neck = (b.neck ?? 0.1) * L, pitch = b.neckPitch ?? 0.4;
  const head = b.head * L, tailLong = (b.tail ?? 0.3) * L, hump = b.hump ?? 0, splay = b.splay ?? 0, top = leg + deep;
  p.add("box", "chitin", wide, deep, trunk, 0, leg + deep / 2, 0);
  p.add("box", "copper", wide * 0.72, deep * 0.14, trunk * 0.8, 0, leg + deep * 0.02, 0);
  if (hump) p.add("box", "chitin", wide * 0.9, deep * hump * 1.6, trunk * 0.42, 0, top + deep * hump * 0.5, trunk * 0.22);
  if (has("carapace")) p.add("orb", "copper", wide * 1.3, deep * 1.15, trunk * 1.05, 0, top - deep * 0.25, 0);
  if (has("pelage-epais")) for (const side of [-1, 1]) p.add("gem", "copper", wide * 0.5, deep * 0.5, trunk * 0.4, side * wide * 0.45, top - deep * 0.15, trunk * 0.25);
  if (has("rayures")) p.details(() => { for (let i = 0; i < 5; i++) p.add("box", "cyan", wide * 1.04, deep * 1.04, trunk * 0.05, 0, leg + deep / 2, (i - 2) * trunk * 0.19); });
  const claw = has("griffes-longues") ? 1.8 : 1;
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([side, end], i) => {
    const x = side * (wide / 2 - thick / 2 + splay * thick * 1.4), z = end * trunk * 0.38;
    p.limb("leg" + i, [x, leg, z], () => {
      p.add("box", "chitin", thick * 1.3, leg * 0.55, thick * 1.3, x, leg * 0.73, z);
      p.add("box", "chitin", thick, leg * 0.5, thick, x, leg * 0.25, z + thick * 0.15);
      p.spike("bone", thick * 0.8, thick * 1.6 * claw, x, thick * 0.35, z + thick * 0.4, 0, -HALF);
    });
  });
  const nx = 0, ny = top - deep * 0.3, nz = trunk / 2, hy = ny + Math.sin(pitch) * neck, hz = nz + Math.cos(pitch) * neck, headDeep = Math.max(deep * 0.55, wide * 0.5);
  p.add("box", "chitin", wide * 0.55, deep * 0.5, neck + wide * 0.3, nx, (ny + hy) / 2, (nz + hz) / 2, -pitch);
  if (has("criniere")) p.details(() => { for (let i = 0; i < 5; i++) p.spike("copper", wide * 0.14, L * 0.09, 0, top + (hy - ny) * i / 5, trunk * 0.3 + (hz - nz + trunk * 0.2) * i / 5, 0, 0.5); });
  p.limb("head", [0, hy, hz], () => {
    const jaws = has("machoires"), snout = head * (jaws ? 1.1 : 0.55);
    p.add("box", "chitin", wide * 0.62, headDeep, head, 0, hy, hz + head / 2);
    p.add("box", "chitin", wide * 0.4, headDeep * 0.42, snout, 0, hy - headDeep * 0.05, hz + head + snout / 2);
    if (jaws) {
      p.add("box", "copper", wide * 0.36, headDeep * 0.22, snout * 0.95, 0, hy - headDeep * 0.42, hz + head + snout * 0.45, 0.12);
      p.details(() => { for (let i = 0; i < 4; i++) for (const side of [-1, 1]) p.spike("bone", L * 0.012, L * 0.03, side * wide * 0.17, hy - headDeep * 0.25, hz + head + snout * (0.2 + i * 0.22), Math.PI); });
    }
    p.bulb(wide * 0.3, 0, hy + headDeep * 0.5, hz + head * 0.6);
    if (has("second-bulbe")) p.bulb(wide * 0.2, 0, hy + headDeep * 0.45, hz + head * 0.95);
    p.crown(form.crown, 0, hy + headDeep * 0.3, hz + head * 0.12, wide * 0.42, L * 0.16);
    headgear(p, has, L, wide, hy + headDeep * 0.3, hz + head * 0.45, head + snout);
  });
  p.tail(tailLong, splay ? wide * 0.8 : wide * 0.34, top - deep * 0.3, -trunk / 2, splay ? 0.1 : 0.3, splay ? 5 : 4);
  p.spine(form.ridges, wide, top + (has("carapace") ? deep * 0.36 : 0.01), -trunk * 0.46, trunk * 0.46);
}

/** Winged bodies: `length` is the body, each wing `wing` × the length. */
function avian(p: Pen, form: IslesInfestationDnaFormV1) {
  const L = form.length, b = form.body, has = featuresOf(form);
  const trunk = b.trunk * L, wide = b.girth * L, deep = b.depth * L, leg = b.leg * L, thick = b.legThick * L, head = b.head * L, span = (b.wing ?? 1.1) * L, top = leg + deep;
  p.add("box", "chitin", wide, deep, trunk, 0, leg + deep / 2, 0, -0.15);
  p.add("box", "copper", wide * 0.7, deep * 0.15, trunk * 0.7, 0, leg + deep * 0.05, 0, -0.15);
  for (const side of [-1, 1]) {
    p.limb(side < 0 ? "wingL" : "wingR", [side * wide / 2, top, trunk * 0.15], () => {
      const lift = side * 0.2;
      p.add("box", "chitin", span * 0.5, L * 0.02, trunk * 0.62, side * (wide / 2 + span * 0.25), top + span * 0.05, trunk * 0.05, 0, 0, lift);
      p.add("box", "chitin", span * 0.5, L * 0.016, trunk * 0.42, side * (wide / 2 + span * 0.73), top + span * 0.13, 0, 0, -side * 0.18, lift * 0.6);
      p.add("box", "copper", span * 0.98, L * 0.035, L * 0.04, side * (wide / 2 + span * 0.49), top + span * 0.1, trunk * 0.34, 0, 0, lift * 0.85);
      p.details(() => {
        for (let i = 0; i < 3; i++) p.add("box", has("membranes") ? "cyan" : "copper", L * 0.015, L * 0.022, trunk * 0.5, side * (wide / 2 + span * (0.22 + i * 0.26)), top + span * (0.05 + i * 0.03), 0, 0, 0, lift);
        p.spike("bone", L * 0.03, L * 0.1, side * (wide / 2 + span * 0.97), top + span * 0.17, trunk * 0.3, side * HALF, -0.6);
      });
    });
    p.limb(side < 0 ? "leg0" : "leg1", [side * wide * 0.25, leg, -trunk * 0.05], () => {
      p.add("box", "chitin", thick, leg, thick, side * wide * 0.25, leg / 2, -trunk * 0.05);
      const talon = has("serres") ? 2 : 1;
      for (let i = -1; i <= 1; i++) p.spike("bone", thick * 0.6, thick * 1.8 * talon, side * wide * 0.25 + i * thick * 0.7, thick * 0.3, -trunk * 0.05 + thick * 0.4, i * 0.25, -HALF);
    });
  }
  for (let i = -1; i <= 1; i++) p.add("box", i ? "chitin" : "copper", wide * 0.5, L * 0.015, (b.tail ?? 0.3) * L, i * wide * 0.3, top - deep * 0.35, -trunk / 2 - (b.tail ?? 0.3) * L * 0.4, 0, i * 0.3);
  const hy = top + deep * 0.3, hz = trunk / 2 + head * 0.2;
  p.limb("head", [0, hy, hz], () => {
    p.add("box", "chitin", wide * 0.7, deep * 0.75, head, 0, hy, hz + head / 2);
    p.spike("bone", wide * 0.32, head * (has("bec-long") ? 2.4 : 0.9), 0, hy - deep * 0.1, hz + head, 0, -HALF + 0.12, "cone");
    p.bulb(wide * 0.34, 0, hy + deep * 0.36, hz + head * 0.6);
    p.crown(form.crown, 0, hy + deep * 0.2, hz + head * 0.15, wide * 0.42, L * 0.24, 0.9);
  });
  p.spine(form.ridges, wide, top + 0.005, -trunk * 0.45, trunk * 0.45);
}

/** Legless bodies: links along a gentle S, a wider head, a hood of spikes. */
function serpent(p: Pen, form: IslesInfestationDnaFormV1, rules: IslesInfestationDnaRulesV1) {
  const L = form.length, has = featuresOf(form), thick = Math.min(0.34, Math.max(0.06, L * form.body.girth));
  const links = Math.max(7, Math.min(rules.mesh.maxLinks, Math.round(L / rules.mesh.serpentLinkMeters))), step = L / links;
  const sway = (along: number) => Math.sin(along * TAU * 1.1) * thick * 1.7;
  for (let i = 0; i < links - 1; i++) {
    const along = i / (links - 1), girth = thick * (0.4 + 0.6 * Math.sin(Math.min(1, along * 1.6) * HALF)), z = (i - (links - 1) / 2) * step;
    p.add("box", "chitin", girth, girth * 0.78, step * 1.1, sway(along), girth * 0.39, z);
    if (i % 2 === 1) p.details(() => p.add("gem", i % 4 === 1 ? "cyan" : "copper", girth * 0.5, girth * 0.3, step * 0.6, sway(along), girth * 0.8, z));
  }
  if (has("sonnette")) for (let i = 0; i < 3; i++) p.add("gem", "amber", thick * 0.5, thick * 0.5, thick * 0.6, sway(0), thick * 0.3 + i * thick * 0.25, -L / 2 - i * thick * 0.45);
  const hx = sway(1), hz = L / 2 - step / 2, hy = thick * 0.7, wide = thick * 1.5, head = Math.max(step, L * form.body.head);
  p.limb("head", [hx, hy, hz - step / 2], () => {
    p.add("box", "chitin", wide, thick * 0.9, head, hx, hy, hz, -0.25);
    p.add("box", "copper", wide * 0.8, thick * 0.25, head * 0.8, hx, hy - thick * 0.4, hz + head * 0.08, -0.1);
    p.bulb(wide * 0.45, hx, hy + thick * 0.55, hz + head * 0.25);
    if (has("crochets")) for (const side of [-1, 1]) p.spike("bone", thick * 0.16, thick * 0.7, hx + side * wide * 0.25, hy + thick * 0.05, hz + head * 0.5, Math.PI, 0.2);
    p.crown(form.crown, hx, hy + thick * 0.2, hz - head * 0.3, wide * 0.6, Math.max(thick * 1.6, L * 0.05), 0.8);
  });
}

/** Bodies of the open sea: a tapering trunk, a fin on the back, a tail fin, and four stumps to drag itself ashore. */
function fish(p: Pen, form: IslesInfestationDnaFormV1) {
  const L = form.length, b = form.body, has = featuresOf(form), wide = b.girth * L, deep = b.depth * L, head = b.head * L, y = deep * 0.75;
  const girths = [0.8, 1, 0.82, 0.5], seg = (L - head) / girths.length;
  girths.forEach((g, i) => p.add("box", "chitin", wide * g, deep * g, seg * 1.04, 0, y, L / 2 - head - (i + 0.5) * seg));
  p.add("box", "copper", wide * 0.7, deep * 0.14, (L - head) * 0.7, 0, y - deep * 0.47, L * 0.1 - head / 2);
  if (has("aileron")) p.spike("chitin", L * 0.16, L * 0.2, 0, y + deep * 0.45, L * 0.08, 0, 0.5);
  if (has("aileron")) p.details(() => p.spike("copper", L * 0.05, L * 0.16, 0, y + deep * 0.5, L * 0.12, 0, 0.5));
  const tz = -L / 2 + L * 0.02;
  p.limb("tail", [0, y, tz], () => {
    p.add("box", "chitin", L * 0.025, (b.tail ?? 0.2) * L, L * 0.09, 0, y + (b.tail ?? 0.2) * L * 0.4, tz - L * 0.06, 0.6);
    p.add("box", "chitin", L * 0.025, (b.tail ?? 0.2) * L * 0.7, L * 0.08, 0, y - (b.tail ?? 0.2) * L * 0.28, tz - L * 0.05, -0.6);
  });
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([side, end], i) => {
    const x = side * wide * 0.5, z = end > 0 ? L * 0.18 : -L * 0.16;
    p.limb("leg" + i, [x, y - deep * 0.3, z], () => {
      p.add("box", "chitin", L * (end > 0 ? 0.16 : 0.1), L * 0.02, L * 0.09, x + side * L * 0.07, y - deep * 0.35, z, 0, 0, -side * 0.5);
      p.spike("bone", L * 0.03, L * 0.07, x + side * L * 0.13, L * 0.07, z, Math.PI);
    });
  });
  const hz = L / 2 - head, jaws = has("machoires");
  p.limb("head", [0, y, hz], () => {
    p.add("cone", "chitin", wide * 0.85, head, deep * 0.85, 0, y, hz + head / 2, HALF);
    if (jaws) {
      p.add("box", "copper", wide * 0.5, deep * 0.16, head * 0.8, 0, y - deep * 0.34, hz + head * 0.4, 0.2);
      p.details(() => { for (let i = 0; i < 3; i++) for (const side of [-1, 1]) p.spike("bone", L * 0.014, L * 0.035, side * wide * (0.26 - i * 0.06), y - deep * 0.2, hz + head * (0.25 + i * 0.2), Math.PI); });
    }
    p.bulb(wide * 0.3, 0, y + deep * 0.32, hz + head * 0.3);
    p.crown(form.crown, 0, y + deep * 0.25, hz - head * 0.05, wide * 0.5, L * 0.1, 1);
  });
  p.spine(form.ridges, wide, y + deep * 0.5, -L * 0.3, L * 0.02);
}

/** Seals and walruses: a trunk raised on two fore flippers, a rear flipper. */
function pinniped(p: Pen, form: IslesInfestationDnaFormV1) {
  const L = form.length, b = form.body, has = featuresOf(form), wide = b.girth * L, deep = b.depth * L, head = b.head * L;
  p.add("box", "chitin", wide, deep, L * 0.42, 0, deep * 0.62, L * 0.1, -0.22);
  p.add("box", "chitin", wide * 0.8, deep * 0.78, L * 0.3, 0, deep * 0.45, -L * 0.2);
  p.add("box", "copper", wide * 0.7, deep * 0.14, L * 0.5, 0, deep * 0.14, 0, -0.1);
  if (has("pelage-epais")) for (const side of [-1, 1]) p.add("gem", "copper", wide * 0.5, deep * 0.5, L * 0.22, side * wide * 0.42, deep * 0.9, L * 0.14);
  for (const side of [-1, 1]) {
    p.limb(side < 0 ? "leg0" : "leg1", [side * wide * 0.5, deep * 0.5, L * 0.2], () => {
      p.add("box", "chitin", L * 0.2, L * 0.03, L * 0.12, side * (wide * 0.5 + L * 0.08), deep * 0.22, L * 0.22, 0, 0, -side * 0.5);
      p.spike("bone", L * 0.03, L * 0.06, side * (wide * 0.5 + L * 0.17), L * 0.03, L * 0.26, 0, -HALF);
    });
  }
  p.limb("tail", [0, deep * 0.4, -L * 0.35], () => { for (const side of [-1, 1]) p.add("box", "chitin", L * 0.12, L * 0.03, (b.tail ?? 0.2) * L, side * L * 0.06, deep * 0.25, -L * 0.35 - (b.tail ?? 0.2) * L * 0.45, 0, side * 0.25); });
  const hy = deep * 1.05, hz = L * 0.32;
  p.limb("head", [0, hy, hz], () => {
    p.add("box", "chitin", wide * 0.6, deep * 0.62, head, 0, hy, hz + head / 2);
    p.add("box", "chitin", wide * 0.42, deep * 0.36, head * 0.4, 0, hy - deep * 0.1, hz + head * 1.15);
    if (has("defenses")) for (const side of [-1, 1]) p.spike("bone", L * 0.028, L * 0.16, side * wide * 0.16, hy - deep * 0.2, hz + head * 1.2, Math.PI, 0.25, "cone");
    p.bulb(wide * 0.26, 0, hy + deep * 0.33, hz + head * 0.6);
    p.crown(form.crown, 0, hy + deep * 0.2, hz + head * 0.1, wide * 0.36, L * 0.13);
  });
  p.spine(form.ridges, wide * 0.8, deep * 1.02, -L * 0.3, L * 0.22);
}

/** Flat bodies: a turtle, a ray, a crab. */
function flat(p: Pen, form: IslesInfestationDnaFormV1) {
  const L = form.length, b = form.body, has = featuresOf(form), wide = b.girth * L, deep = b.depth * L, head = b.head * L, y = deep * 0.75;
  p.add("cylinder", "chitin", wide, deep, L * 0.8, 0, y, 0);
  if (has("carapace")) {
    p.add("orb", "copper", wide * 0.92, deep * 1.5, L * 0.74, 0, y + deep * 0.35, 0);
    p.details(() => { for (let i = 0; i < 5; i++) p.add("gem", "chitin", wide * 0.2, deep * 0.5, L * 0.18, Math.sin(i * TAU / 5) * wide * 0.24, y + deep * 0.95, Math.cos(i * TAU / 5) * L * 0.2); });
  } else p.add("box", "copper", wide * 0.3, deep * 0.3, L * 0.6, 0, y + deep * 0.4, 0);
  const swims = has("nageoires");
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([side, end], i) => p.limb("leg" + i, [side * wide * 0.45, y, end * L * 0.25], () => {
    if (swims) p.add("box", "chitin", L * 0.3, L * 0.025, L * 0.16, side * (wide * 0.5 + L * 0.1), y - deep * 0.2, end * L * 0.25, 0, -side * end * 0.4, -side * 0.25);
    else { p.spike("chitin", L * 0.05, L * 0.2, side * wide * 0.48, y, end * L * 0.25, side * 2.2); p.spike("chitin", L * 0.05, L * 0.18, side * wide * 0.48, y, end * L * 0.08, side * 2.2); }
  }));
  if (has("pinces")) for (const side of [-1, 1]) p.limb(side < 0 ? "armL" : "armR", [side * wide * 0.35, y, L * 0.36], () => {
    p.add("box", "chitin", L * 0.07, L * 0.06, L * 0.22, side * wide * 0.42, y, L * 0.48, 0, side * 0.35);
    p.spike("copper", L * 0.09, L * 0.16, side * wide * 0.5, y + L * 0.02, L * 0.58, side * 0.2, -HALF, "cone");
    p.spike("copper", L * 0.05, L * 0.13, side * wide * 0.44, y - L * 0.02, L * 0.58, -side * 0.2, -HALF);
  });
  if (has("dard")) p.limb("tail", [0, y, -L * 0.4], () => {
    p.add("box", "chitin", L * 0.035, L * 0.035, (b.tail ?? 0.3) * L * 2, 0, y, -L * 0.4 - (b.tail ?? 0.3) * L);
    p.spike("bone", L * 0.03, L * 0.14, 0, y, -L * 0.4 - (b.tail ?? 0.3) * L * 2, 0, HALF, "cone");
  });
  const hz = L * 0.4;
  p.limb("head", [0, y, hz], () => {
    p.add("box", "chitin", wide * 0.24, deep * 0.8, head, 0, y, hz + head / 2);
    p.bulb(wide * 0.13, 0, y + deep * 0.5, hz + head * 0.5);
    p.crown(form.crown, 0, y + deep * 0.3, hz - head * 0.1, wide * 0.2, L * 0.12, 1.1);
  });
}

/** Upright bodies: born of a person, or of a Yautja (mandibles, tresses, bone blades, a shoulder organ). */
function biped(p: Pen, form: IslesInfestationDnaFormV1) {
  const H = form.length, b = form.body, has = featuresOf(form), wide = b.girth * H, deep = b.depth * H, leg = b.leg * H, thick = b.legThick * H, head = b.head * H, arm = (b.arm ?? 0.44) * H;
  const hip = leg, chest = H * 0.3, lean = 0.28, shoulderY = hip + chest * Math.cos(lean), shoulderZ = chest * Math.sin(lean), yautja = has("mandibules");
  p.add("box", "chitin", wide * 0.8, H * 0.09, deep * 1.1, 0, hip, 0);
  p.add("box", "chitin", wide, chest, deep, 0, hip + chest * 0.5 * Math.cos(lean), shoulderZ / 2, lean);
  p.add("box", "copper", wide * 0.6, chest * 0.75, deep * 0.3, 0, hip + chest * 0.45, shoulderZ / 2 + deep * 0.45, lean);
  for (const side of [-1, 1]) {
    const x = side * wide * 0.3;
    p.limb(side < 0 ? "leg0" : "leg1", [x, hip, 0], () => {
      p.add("box", "chitin", thick * 1.25, leg * 0.5, thick * 1.35, x, leg * 0.76, thick * 0.4, -0.3);
      p.add("box", "chitin", thick, leg * 0.42, thick, x, leg * 0.36, thick * 0.1, 0.35);
      p.add("box", "chitin", thick * 0.9, leg * 0.2, thick * 0.9, x, leg * 0.1, thick * 0.5, -0.5);
      p.spike("bone", thick * 0.7, thick * 1.6, x, thick * 0.3, thick * 1.1, 0, -HALF);
    });
    const ax = side * (wide / 2 + thick * 0.5), elbowY = shoulderY - arm * 0.45, handZ = shoulderZ + arm * 0.42, handY = elbowY - arm * 0.2;
    p.limb(side < 0 ? "armL" : "armR", [ax, shoulderY, shoulderZ], () => {
      p.add("box", "chitin", thick * 0.95, arm * 0.5, thick * 0.95, ax, shoulderY - arm * 0.23, shoulderZ + thick * 0.2, 0.15);
      p.add("box", "chitin", thick * 0.8, thick * 0.8, arm * 0.5, ax, (elbowY + handY) / 2, (shoulderZ + handZ) / 2 + thick * 0.3, 0.45);
      const scythe = has("bras-faux") || (has("bras-lame") && side > 0);
      if (scythe) p.add("box", "bone", thick * 0.22, thick * 0.9, arm * 0.8, ax, handY + arm * 0.12, handZ + arm * 0.3, -0.5);
      else for (let i = -1; i <= 1; i++) p.spike("bone", thick * 0.3, thick * 1.5, ax + i * thick * 0.3, handY, handZ + thick * 0.4, i * 0.2, -HALF);
      if (has("lance-epines")) {
        p.add("cylinder", "copper", thick * 1.1, arm * 0.3, thick * 1.1, ax + side * thick * 0.5, (elbowY + handY) / 2 + thick * 0.4, (shoulderZ + handZ) / 2 + thick * 0.3, HALF - 0.45);
        p.details(() => { for (let i = 0; i < 3; i++) p.spike("bone", thick * 0.2, arm * 0.16, ax + side * thick * (0.3 + i * 0.25), handY + thick * 0.8, handZ + thick * 0.2, 0, -HALF + 0.45); });
      }
      if (has("lames-os")) for (const dx of [-0.25, 0.25]) p.add("box", "bone", thick * 0.14, thick * 0.5, arm * 0.75, ax + dx * thick, handY + arm * 0.1, handZ + arm * 0.32, -0.4);
      if (has("plaques")) p.add("gem", "copper", thick * 2.4, thick * 1.1, thick * 2.4, ax, shoulderY + thick * 0.5, shoulderZ);
    });
  }
  if (has("organe-acide")) {
    p.add("orb", "amber", thick * 1.8, thick * 1.6, thick * 1.8, -wide * 0.42, shoulderY + thick * 1.6, shoulderZ - thick * 0.3);
    p.add("cone", "copper", thick * 1.1, thick * 2.4, thick * 1.1, -wide * 0.42, shoulderY + thick * 1.7, shoulderZ + thick * 1.2, HALF);
    p.add("gem", "acid", thick * 0.6, thick * 0.6, thick * 0.6, -wide * 0.42, shoulderY + thick * 1.7, shoulderZ + thick * 2.5);
  }
  const hy = shoulderY + head * 0.75, hz = shoulderZ + head * 0.35;
  p.add("box", "chitin", wide * 0.3, head * 0.6, deep * 0.5, 0, shoulderY + head * 0.2, shoulderZ + head * 0.15, lean);
  p.limb("head", [0, shoulderY + head * 0.3, shoulderZ + head * 0.2], () => {
    p.add("box", "chitin", wide * 0.5, head, head * 1.25, 0, hy, hz + head * 0.25, 0.15);
    p.add("box", "copper", wide * 0.36, head * 0.3, head * 0.7, 0, hy - head * 0.45, hz + head * 0.5, 0.25);
    p.bulb(wide * 0.26, 0, hy + head * 0.42, hz + head * 0.6);
    if (has("second-bulbe")) p.bulb(wide * 0.17, 0, hy + head * 0.2, hz + head * 0.95);
    if (yautja) for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) p.spike("bone", head * 0.14, head * 0.5, sx * wide * 0.16, hy - head * 0.35 + sy * head * 0.14, hz + head * 0.85, sx * 0.5, -HALF + sy * 0.35);
    if (has("tresses")) {
      const count = form.crown + 4;
      for (let i = 0; i < count; i++) {
        const turn = (i / (count - 1) - 0.5) * 2.6, x = Math.sin(turn) * wide * 0.27, y = hy + Math.cos(turn) * head * 0.4;
        p.add("cylinder", "chitin", head * 0.16, H * 0.2, head * 0.16, x * 1.25, y - H * 0.05, hz - head * 0.55, 1);
        p.details(() => p.add("gem", i % 2 ? "copper" : "cyan", head * 0.22, head * 0.22, head * 0.22, x * 1.4, y - H * 0.11, hz - head * 1.1));
      }
      p.crown(Math.max(3, form.crown - 2), 0, hy + head * 0.3, hz + head * 0.05, wide * 0.24, H * 0.1, 0.4, "bone");
    } else p.crown(form.crown, 0, hy + head * 0.25, hz - head * 0.05, wide * 0.3, H * 0.13, 0.6);
  });
  p.tail((b.tail ?? 0.5) * H, wide * 0.36, hip, -deep * 0.5, 0.35, 5);
  p.details(() => { for (let i = 0; i < form.ridges; i++) p.add("gem", "copper", wide * 0.3, H * 0.05, H * 0.07, 0, hip + chest * (0.15 + 0.8 * i / form.ridges) * Math.cos(lean), shoulderZ * (i / form.ridges) - deep * 0.6, lean); });
  p.add("box", "cyan", wide * 0.07, chest * 0.9, H * 0.012, 0, hip + chest * 0.5 * Math.cos(lean), shoulderZ / 2 - deep * 0.52, lean);
}

const BUILDERS: Record<string, (p: Pen, form: IslesInfestationDnaFormV1, rules: IslesInfestationDnaRulesV1) => void> = {quadruped, avian, serpent, fish, pinniped, flat, biped};

/** Triangles of a list of volumes. */
export function islesInfestationPartsTrianglesV1(parts: readonly IslesInfestationPartV1[]): number {
  let total = 0;
  for (const part of parts) total += ISLES_INFESTATION_PART_TRIANGLES_V1[part.shape];
  return total;
}

/** The same list within `maxTriangles`: details go first, the last ones first; then the last volumes. */
export function fitIslesInfestationPartsV1(parts: readonly IslesInfestationPartV1[], maxTriangles: number): IslesInfestationPartV1[] {
  const kept = [...parts];
  let total = islesInfestationPartsTrianglesV1(kept);
  for (let i = kept.length - 1; i >= 0 && total > maxTriangles; i--) if (kept[i].detail) { total -= ISLES_INFESTATION_PART_TRIANGLES_V1[kept[i].shape]; kept.splice(i, 1); }
  while (kept.length > 1 && total > maxTriangles) total -= ISLES_INFESTATION_PART_TRIANGLES_V1[kept.pop()!.shape];
  return kept;
}

/** Width, height and length of the box that holds a list of volumes (rotations ignored: an upper bound for the thin ones). */
export function islesInfestationPartsBoundsV1(parts: readonly IslesInfestationPartV1[]): {min: [number, number, number]; max: [number, number, number]} {
  const min: Vec = [Infinity, Infinity, Infinity], max: Vec = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) {
    const reach = part.rot ? Math.hypot(...part.size) / 2 : 0;
    for (let k = 0; k < 3; k++) { const half = part.rot ? reach : part.size[k] / 2; min[k] = Math.min(min[k], part.at[k] - half); max[k] = Math.max(max[k], part.at[k] + half); }
  }
  return {min, max};
}

/** The body of a form born of a host, in simple volumes, within the triangle budget of the data. An unknown builder draws a quadruped. */
export function islesInfestationDnaPartsV1(form: IslesInfestationDnaFormV1, rules: IslesInfestationDnaRulesV1): IslesInfestationPartV1[] {
  const p = pen();
  (BUILDERS[form.builder] ?? quadruped)(p, form, rules);
  return fitIslesInfestationPartsV1(p.parts, rules.mesh.maxTriangles);
}

/** A stand-in form for the standard bodies drawn by a builder of the hosts. */
function standIn(rules: IslesInfestationDnaRulesV1, plan: string, length: number, features: string[], crown: number, ridges: number): IslesInfestationDnaFormV1 {
  return {length, body: rules.plans[plan].body, features, crown, ridges, builder: rules.plans[plan].builder} as IslesInfestationDnaFormV1;
}

/** A standard body of the mode, `meters` of the data in size: `oeuf` (a closed chalice), `parasite` (a veil with eight filaments),
 * `larve`, `ouvrier` (six legs, a resin sac), `guerrier` (upright, scythe arms), `reine` (a great crown, an egg sac, tentacles),
 * `semeur` (the automatic engine of the clan on six rollers, its rack of chalices) and `capsule` (its drop capsule). */
export function islesInfestationStandardPartsV1(kind: IslesInfestationStandardKindV1, rules: IslesInfestationDnaRulesV1): IslesInfestationPartV1[] {
  const p = pen(), S = rules.standard[kind]?.meters ?? 1;
  if (kind === "oeuf") {
    p.add("cylinder", "resin", S * 0.62, S * 0.1, S * 0.62, 0, S * 0.05, 0);
    p.add("cylinder", "chitin", S * 0.3, S * 0.2, S * 0.3, 0, S * 0.18, 0);
    p.add("cylinder", "chitin", S * 0.56, S * 0.42, S * 0.56, 0, S * 0.46, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * HALF + HALF / 2, x = Math.sin(a), z = Math.cos(a);
      p.limb("petal" + i, [x * S * 0.2, S * 0.66, z * S * 0.2], () => p.add("spike", i % 2 ? "chitin" : "copper", S * 0.3, S * 0.36, S * 0.3, x * S * 0.1, S * 0.82, z * S * 0.1, -z * 0.3, 0, x * 0.3));
      p.add("gem", "cyan", S * 0.05, S * 0.26, S * 0.05, x * S * 0.29, S * 0.46, z * S * 0.29);
      p.details(() => p.add("box", "resin", S * 0.06, S * 0.04, S * 0.5, x * S * 0.45, S * 0.02, z * S * 0.45, 0, a));
    }
    p.add("gem", "glow", S * 0.1, S * 0.1, S * 0.1, 0, S * 0.7, 0);
  } else if (kind === "parasite") {
    p.add("cylinder", "chitin", S * 0.42, S * 0.07, S * 0.42, 0, S * 0.2, 0);
    p.add("orb", "amber", S * 0.2, S * 0.16, S * 0.2, 0, S * 0.25, 0);
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8, x = Math.sin(a), z = Math.cos(a);
      p.limb("leg" + i, [x * S * 0.2, S * 0.2, z * S * 0.2], () => {
        p.add("box", "chitin", S * 0.035, S * 0.03, S * 0.24, x * S * 0.3, S * 0.2, z * S * 0.3, 0.15, a);
        p.add("box", "copper", S * 0.025, S * 0.2, S * 0.025, x * S * 0.42, S * 0.1, z * S * 0.42);
      });
      if (i % 2 === 0) p.details(() => p.add("gem", "cyan", S * 0.04, S * 0.03, S * 0.04, x * S * 0.13, S * 0.245, z * S * 0.13));
    }
  } else if (kind === "larve") {
    for (let i = 0; i < 6; i++) {
      const g = S * (0.22 - i * 0.026), z = S * (0.38 - i * 0.16), x = Math.sin(i * 1.1) * S * 0.05;
      p.add("box", i % 2 ? "chitin" : "resin", g, g * 0.85, S * 0.17, x, g * 0.43, z);
      if (i % 2) p.details(() => p.add("gem", "cyan", g * 0.4, g * 0.25, g * 0.4, x, g * 0.9, z));
    }
    p.add("cone", "copper", S * 0.18, S * 0.14, S * 0.18, 0, S * 0.1, S * 0.52, HALF);
    p.add("orb", "amber", S * 0.1, S * 0.08, S * 0.1, 0, S * 0.2, S * 0.42);
  } else if (kind === "ouvrier") {
    const y = S * 0.36;
    p.add("box", "chitin", S * 0.26, S * 0.2, S * 0.46, 0, y, S * 0.05);
    p.add("orb", "resin", S * 0.34, S * 0.3, S * 0.44, 0, y + S * 0.04, -S * 0.36);
    p.details(() => p.add("orb", "glow", S * 0.16, S * 0.14, S * 0.2, 0, y + S * 0.14, -S * 0.4));
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, z = S * (0.2 - Math.floor(i / 2) * 0.16);
      p.limb("leg" + i, [side * S * 0.13, y, z], () => {
        p.add("box", "chitin", S * 0.22, S * 0.035, S * 0.035, side * S * 0.23, y + S * 0.05, z, 0, 0, side * 0.45);
        p.spike("chitin", S * 0.035, S * 0.42, side * S * 0.33, y + S * 0.1, z, Math.PI - side * 0.12);
      });
    }
    for (const side of [-1, 1]) p.limb(side < 0 ? "armL" : "armR", [side * S * 0.08, y, S * 0.28], () => p.add("cylinder", "copper", S * 0.04, S * 0.26, S * 0.04, side * S * 0.1, y - S * 0.06, S * 0.4, 1.1));
    p.limb("head", [0, y + S * 0.05, S * 0.28], () => {
      p.add("box", "chitin", S * 0.2, S * 0.16, S * 0.2, 0, y + S * 0.08, S * 0.38);
      p.bulb(S * 0.09, 0, y + S * 0.18, S * 0.42);
      p.crown(4, 0, y + S * 0.14, S * 0.3, S * 0.1, S * 0.12);
    });
    p.spine(4, S * 0.24, y + S * 0.105, -S * 0.16, S * 0.26);
  } else if (kind === "guerrier") {
    biped(p, standIn(rules, "biped", S, ["bras-faux", "plaques"], 9, 6));
  } else if (kind === "reine") {
    const y = S * 0.36, wide = S * 0.2;
    p.add("box", "chitin", wide, S * 0.2, S * 0.34, 0, y, S * 0.1);
    p.add("box", "copper", wide * 0.7, S * 0.04, S * 0.3, 0, y - S * 0.11, S * 0.1);
    [0.3, 0.26, 0.2].forEach((g, i) => p.add("orb", i === 1 ? "amber" : "resin", S * g, S * g * 0.8, S * 0.24, 0, y - S * 0.06 - i * S * 0.04, -S * (0.16 + i * 0.19)));
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([side, end], i) => {
      const x = side * wide * 0.7, z = S * 0.1 + end * S * 0.13;
      p.limb("leg" + i, [x, y, z], () => {
        p.add("box", "chitin", S * 0.045, S * 0.26, S * 0.045, x + side * S * 0.05, y + S * 0.06, z, 0, 0, -side * 0.7);
        p.spike("chitin", S * 0.045, S * 0.48, x + side * S * 0.14, y + S * 0.14, z, Math.PI - side * 0.1);
      });
    });
    for (const side of [-1, 1]) {
      p.limb(side < 0 ? "armL" : "armR", [side * wide * 0.4, y + S * 0.02, S * 0.27], () => {
        p.add("box", "chitin", S * 0.025, S * 0.025, S * 0.16, side * wide * 0.5, y, S * 0.34, 0.5);
        p.spike("bone", S * 0.02, S * 0.07, side * wide * 0.5, y - S * 0.04, S * 0.41, 0, -HALF);
      });
      for (let t = 0; t < 2; t++) p.limb("tentacle" + (side < 0 ? t : t + 2), [side * wide * 0.4, y + S * 0.1, -S * 0.02 - t * S * 0.1], () => {
        for (let i = 0; i < 3; i++) p.add("box", i === 2 ? "copper" : "chitin", S * (0.035 - i * 0.008), S * 0.17, S * (0.035 - i * 0.008),
          side * (wide * 0.5 + S * (0.05 + i * 0.09)), y + S * (0.17 + i * 0.1) - t * S * 0.03, -S * 0.02 - t * S * 0.1, 0, 0, -side * (0.5 + i * 0.25));
      });
    }
    const hy = y + S * 0.16, hz = S * 0.3;
    p.add("box", "chitin", wide * 0.5, S * 0.14, S * 0.1, 0, y + S * 0.1, S * 0.26, -0.7);
    p.limb("head", [0, hy, hz], () => {
      p.add("box", "chitin", wide * 0.7, S * 0.1, S * 0.2, 0, hy, hz + S * 0.08);
      p.add("box", "copper", wide * 0.5, S * 0.03, S * 0.16, 0, hy - S * 0.06, hz + S * 0.09, 0.15);
      for (let i = -1; i <= 1; i++) p.bulb(S * (i ? 0.035 : 0.05), i * wide * 0.2, hy + S * 0.055, hz + S * 0.13);
      p.crown(13, 0, hy + S * 0.03, hz, wide * 0.6, S * 0.34, 0.5);
      p.details(() => { for (let i = 0; i < 6; i++) { const turn = (i / 5 - 0.5) * 2.2; p.add("gem", "cyan", S * 0.02, S * 0.05, S * 0.02, Math.sin(turn) * wide * 0.85, hy + S * 0.06 + Math.cos(turn) * wide * 0.6, hz - S * 0.05); } });
    });
    p.tail(S * 0.3, wide * 0.3, y - S * 0.12, -S * 0.62, 0.2, 4);
    p.spine(7, wide, y + S * 0.105, -S * 0.06, S * 0.26);
  } else if (kind === "semeur") {
    const wide = S * 0.44, y = S * 0.2;
    p.add("box", "metal", wide, S * 0.14, S * 0.72, 0, y + S * 0.02, -S * 0.04);
    p.add("box", "metal", wide * 0.86, S * 0.1, S * 0.3, 0, y + S * 0.03, S * 0.4, 0.28);
    p.add("box", "dark", wide * 0.7, S * 0.08, S * 0.3, 0, y + S * 0.13, S * 0.14);
    p.add("box", "copper", wide * 0.5, S * 0.012, S * 0.2, 0, y + S * 0.175, S * 0.14);
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1, z = S * (0.3 - Math.floor(i / 2) * 0.3);
      p.limb("wheel" + i, [side * wide * 0.56, S * 0.1, z], () => p.add("cylinder", "dark", S * 0.2, S * 0.09, S * 0.2, side * wide * 0.56, S * 0.1, z, 0, 0, HALF));
    }
    for (const side of [-1, 1]) p.add("box", "metal", S * 0.02, S * 0.1, S * 0.34, side * wide * 0.42, y + S * 0.14, -S * 0.22);
    p.details(() => { for (let i = 0; i < 3; i++) {
      p.add("cylinder", "chitin", S * 0.11, S * 0.1, S * 0.11, 0, y + S * 0.14, -S * (0.1 + i * 0.12));
      p.add("spike", "copper", S * 0.07, S * 0.06, S * 0.07, 0, y + S * 0.22, -S * (0.1 + i * 0.12));
    } });
    p.limb("arm", [0, y + S * 0.06, -S * 0.4], () => {
      p.add("box", "metal", S * 0.05, S * 0.04, S * 0.2, 0, y, -S * 0.47, 0.5);
      p.add("cone", "dark", S * 0.09, S * 0.09, S * 0.09, 0, S * 0.09, -S * 0.54, Math.PI);
    });
    p.limb("mast", [0, y + S * 0.17, S * 0.24], () => {
      p.add("cylinder", "metal", S * 0.018, S * 0.16, S * 0.018, 0, y + S * 0.25, S * 0.24);
      p.add("gem", "glow", S * 0.05, S * 0.05, S * 0.05, 0, y + S * 0.35, S * 0.24);
    });
    for (const side of [-1, 1]) p.add("gem", "glow", S * 0.035, S * 0.025, S * 0.035, side * wide * 0.3, y + S * 0.06, S * 0.535);
  } else {
    const wide = S * 0.4;
    p.add("cylinder", "dark", wide * 1.1, S * 0.05, wide * 1.1, 0, S * 0.14, 0);
    p.add("cylinder", "metal", wide, S * 0.5, wide, 0, S * 0.41, 0);
    p.add("cone", "metal", wide, S * 0.3, wide, 0, S * 0.81, 0);
    p.add("gem", "glow", S * 0.04, S * 0.06, S * 0.04, 0, S * 0.97, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * HALF, x = Math.sin(a), z = Math.cos(a);
      p.limb("petal" + i, [x * wide * 0.5, S * 0.16, z * wide * 0.5], () => {
        p.add("box", "metal", S * 0.2, S * 0.34, S * 0.02, x * wide * 0.56, S * 0.33, z * wide * 0.56, 0, a);
        p.add("box", "copper", S * 0.03, S * 0.3, S * 0.025, x * wide * 0.6, S * 0.33, z * wide * 0.6, 0, a);
      });
      p.spike("dark", S * 0.03, S * 0.2, x * wide * 0.45, S * 0.14, z * wide * 0.45, Math.PI - x * 0.5, -z * 0.5);
      p.details(() => p.add("gem", "glow", S * 0.03, S * 0.03, S * 0.03, Math.sin(a + HALF / 2) * wide * 0.5, S * 0.6, Math.cos(a + HALF / 2) * wide * 0.5));
    }
  }
  return fitIslesInfestationPartsV1(p.parts, rules.mesh.maxTriangles);
}

/** The skull of a form, for the trophy room: a cranium of bone, the stumps of its crown, what the host left on it (horns, antlers,
 * tusks, a long beak or long jaws, mandibles). It lies on y = 0, facing +z. */
export function islesInfestationSkullPartsV1(skull: IslesInfestationSkullShapeV1): IslesInfestationPartV1[] {
  const p = pen(), L = Math.max(0.05, skull.lengthMeters), has = featuresOf(skull);
  const long = skull.shape === "long" || skull.shape === "bec" || skull.shape === "serpentin", massive = skull.shape === "massif" || skull.shape === "mandibules";
  const wide = L * (skull.shape === "plat" ? 0.9 : massive ? 0.62 : long ? 0.36 : 0.5), deep = L * (skull.shape === "plat" ? 0.22 : massive ? 0.5 : 0.4), y = deep / 2;
  p.add("box", "bone", wide, deep, L * 0.55, 0, y, -L * 0.1);
  if (skull.shape === "bec" || has("bec-long")) p.spike("bone", wide * 0.5, L * (has("bec-long") ? 1.1 : 0.5), 0, y - deep * 0.1, L * 0.17, 0, -HALF, "cone");
  else {
    p.add("box", "bone", wide * 0.6, deep * 0.5, L * (has("machoires") ? 0.75 : 0.4), 0, y - deep * 0.1, L * (has("machoires") ? 0.5 : 0.33));
    p.add("box", "bone", wide * 0.5, deep * 0.18, L * (has("machoires") ? 0.7 : 0.36), 0, deep * 0.1, L * (has("machoires") ? 0.47 : 0.3), 0.1);
  }
  p.add("orb", "amber", wide * 0.3, deep * 0.3, wide * 0.3, 0, y + deep * 0.45, L * 0.05);
  p.crown(skull.crown, 0, y + deep * 0.25, -L * 0.3, wide * 0.42, L * 0.2, 0.6, "bone");
  headgear(p, has, L * 1.6, wide, y + deep * 0.2, 0, L * 0.5);
  if (has("crochets")) for (const side of [-1, 1]) p.spike("bone", L * 0.04, L * 0.2, side * wide * 0.2, y - deep * 0.1, L * 0.45, Math.PI);
  if (has("mandibules")) for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) p.spike("bone", L * 0.07, L * 0.3, sx * wide * 0.3, y + sy * deep * 0.2, L * 0.5, sx * 0.5, -HALF + sy * 0.3);
  if (has("tresses")) p.details(() => { for (let i = 0; i < 6; i++) p.add("gem", "copper", L * 0.06, L * 0.06, L * 0.06, (i - 2.5) * wide * 0.2, y + deep * 0.4, -L * 0.4); });
  return p.parts;
}
