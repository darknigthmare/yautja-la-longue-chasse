import source from "../data/flagshipHullsV1.json" with { type: "json" };
import type { ShipId } from "../shipCatalogue";

/** Ordre du catalogue de coques, indépendant du déblocage des vaisseaux. */
export const FLAGSHIP_HULL_IDS = Object.freeze([
  "classic-predator-spaceship", "wolf-ship", "feral-spaceship", "kwei-ship",
] as const satisfies readonly ShipId[]);

/** Sous-ensemble des identifiants persistés doté d'une coque de chasse. */
export type FlagshipHullId = (typeof FLAGSHIP_HULL_IDS)[number];

/** Multiplicateurs de la coque de référence : le vol manuel de SPEE reste celui d’origine. */
export const NEUTRAL_FLIGHT = Object.freeze({ thrust: 1, turn: 1, drag: 1, hover: 1, mass: 1 });

/** Coefficients sans unité, limités à ±20 % du skiff. */
export type FlagshipFlight = Readonly<Record<keyof typeof NEUTRAL_FLIGHT, number>>;

// Vocabulaire fermé : les sections seules ne décrivent ni les ouvertures ni les parties mobiles.
const DESIGNS = {
  "classic-predator-spaceship": {
    theme: "classic", thrusters: 2,
    features: ["tapered-fuselage", "segmented-plates", "ribbed-spine", "downturned-blade-wings", "twin-aft-thrusters", "amber-lights"],
  },
  "wolf-ship": {
    theme: "wolf", thrusters: 1,
    features: ["compact-interceptor", "curved-nose-petals", "single-large-aft-thruster", "ventral-drop-pod-cradle"],
  },
  "feral-spaceship": {
    theme: "feral", thrusters: 2,
    features: ["flat-scarab", "ventral-carapace", "rotating-side-thrusters", "wingless", "aft-airlock", "bone-trim"],
  },
  "kwei-ship": {
    theme: "kwei", thrusters: 4,
    features: ["open-u", "forward-prong-wings", "twin-aft-thrusters", "ventral-lift-rings"],
  },
} as const;

const PALETTE_KEYS = ["hull", "plate", "trim", "glow", "thruster"] as const;
const FIXED_ANCHORS = ["aftHatch", "ramp", "pilotSeat", "pilotEye", "cockpitViewport"] as const;
type Design = (typeof DESIGNS)[FlagshipHullId];
type Point = Readonly<{ x: number; y: number; z: number }>;
type Section = Readonly<{ z: number; halfWidth: number; top: number; bottom: number }>;

/**
 * Coque en mètres, centrée en X et Y, nez vers −Z, haut vers +Y. Les sections
 * donnent l'enveloppe extérieure : le U de Kwei reste ouvert jusqu'à la baie.
 * Pour Kwei, les deux moteurs arrière précèdent les deux anneaux ventraux.
 */
export type FlagshipHullSpec = Readonly<{
  id: FlagshipHullId;
  label: string;
  dimensions: Readonly<{ length: number; beam: number; height: number }>;
  silhouette: Readonly<{ sections: readonly Section[]; features: readonly Design["features"][number][] }>;
  palette: Readonly<Record<(typeof PALETTE_KEYS)[number], string>>;
  anchors: Readonly<Record<(typeof FIXED_ANCHORS)[number], Point> & {
    thrusters: readonly Point[];
    landingPads: readonly Point[];
    dropPodCradle?: Point;
  }>;
  cockpit: Readonly<{ seat: "single-tall" | "command-chair"; displays: readonly string[]; props: readonly string[] }>;
  interior: Readonly<{ theme: Design["theme"]; light: string; wall: string; floor: string; props: readonly string[] }>;
  flight: FlagshipFlight;
  flightNote: string;
}>;

/** Reconnaît uniquement les quatre identifiants de coque, sans normalisation. */
export function isFlagshipHullId(id: string): id is FlagshipHullId {
  return FLAGSHIP_HULL_IDS.some(candidate => candidate === id);
}

/** Borne un coefficient à [0,8 ; 1,2] ; une valeur non finie reste neutre. */
export function clampFlightCoefficient(v: number): number {
  return Number.isFinite(v) ? Math.max(0.8, Math.min(1.2, v)) : 1;
}

type Fields = Record<string, unknown>;
type Report = (field: string, reason: string) => void;

function fields(value: unknown): Fields {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Fields : {};
}

function list(value: unknown): readonly unknown[] {
  // Une case vide doit être contrôlée, pas sautée par every ou forEach.
  return Array.isArray(value) ? Array.from(value) : [];
}

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function text(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function color(value: unknown): boolean {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function validateGeometry(hull: Fields, id: FlagshipHullId, report: Report) {
  const { length, beam, height } = fields(hull.dimensions);
  if (!finite(length) || !finite(beam) || !finite(height) || length <= 0 || beam <= 0 || height <= 0) {
    report("dimensions", "length, beam et height doivent être finis et strictement positifs");
    return;
  }
  const sections = list(fields(hull.silhouette).sections);
  if (sections.length < 5 || sections.length > 9) {
    report("silhouette.sections", "5 à 9 sections requises");
    return;
  }

  // L'origine n'est pas à mi-longueur : le skiff va de −7 à +5 m.
  let nose = 0;
  let aft = -Infinity;
  for (const [i, section] of sections.entries()) {
    const { z, halfWidth, top, bottom } = fields(section);
    if (!finite(z) || z <= aft) {
      report(`silhouette.sections[${i}].z`, "coordonnées Z finies et strictement croissantes requises");
      return;
    }
    if (i === 0) nose = z;
    aft = z;
    if (!finite(halfWidth) || halfWidth < 0 || halfWidth > beam / 2 || !finite(top) || !finite(bottom)
        || top < bottom || top > height / 2 || bottom < -height / 2) {
      report(`silhouette.sections[${i}]`, "profil incohérent avec la largeur ou la hauteur");
    }
  }
  if (nose >= 0 || aft <= 0 || aft - nose > length) {
    report("silhouette.sections", "les sections doivent encadrer l'origine sans dépasser la longueur");
  }

  const anchors = fields(hull.anchors);
  const tolerance = 0.5;
  const checkPoint = (key: string, value: unknown) => {
    const { x, y, z } = fields(value);
    if (!finite(x) || Math.abs(x) > beam / 2 + tolerance
        || !finite(y) || Math.abs(y) > height / 2 + tolerance
        || !finite(z) || z < nose - tolerance || z > aft + tolerance) {
      report(`anchors.${key}`, "ancre absente, invalide ou hors enveloppe (tolérance 0,5 m)");
    }
  };
  for (const key of FIXED_ANCHORS) checkPoint(key, anchors[key]);
  if (id === "wolf-ship") checkPoint("dropPodCradle", anchors.dropPodCradle);
  else if ("dropPodCradle" in anchors) report("anchors.dropPodCradle", "réservé à Wolf");

  const thrusters = list(anchors.thrusters);
  const pads = list(anchors.landingPads);
  if (thrusters.length !== DESIGNS[id].thrusters) report("anchors.thrusters", "nombre de propulseurs incorrect");
  if (pads.length < 3) report("anchors.landingPads", "au moins trois patins requis");
  thrusters.forEach((point, i) => checkPoint(`thrusters[${i}]`, point));
  pads.forEach((point, i) => checkPoint(`landingPads[${i}]`, point));
}

function validateDesign(hull: Fields, design: Design, report: Report) {
  const features = list(fields(hull.silhouette).features);
  if (features.length !== design.features.length || !design.features.every(key => features.includes(key))) {
    report("silhouette.features", "mots-clés incompatibles avec cette coque");
  }
  const palette = fields(hull.palette);
  for (const key of PALETTE_KEYS) {
    if (!color(palette[key])) report(`palette.${key}`, "couleur #rrggbb requise");
  }
  const cockpit = fields(hull.cockpit);
  const displays = list(cockpit.displays);
  if (!displays.length || !displays.every(color)) report("cockpit.displays", "couleurs #rrggbb requises");
  if (cockpit.seat !== (design.theme === "kwei" ? "command-chair" : "single-tall")) {
    report("cockpit.seat", "siège incompatible avec cette coque");
  }
  const interior = fields(hull.interior);
  if (interior.theme !== design.theme) report("interior.theme", "thème incompatible avec cette coque");
  if (!color(interior.light)) report("interior.light", "couleur #rrggbb requise");
  if (!text(interior.wall) || !text(interior.floor)) report("interior", "matériaux des murs et du sol requis");
  for (const area of ["cockpit", "interior"]) {
    const props = list(fields(hull[area]).props);
    if (!props.length || !props.every(text)) report(`${area}.props`, "mots-clés requis");
  }
}

/** Contrôle un catalogue V1 sans le corriger. Chaque erreur indique le chemin du champ concerné. */
export function validateFlagshipHulls(data: unknown): string[] {
  const errors: string[] = [];
  const root = fields(data);
  if (root.version !== 1) errors.push("version : version 1 requise");
  const hulls = list(root.hulls);
  if (hulls.length !== FLAGSHIP_HULL_IDS.length) errors.push("hulls : quatre coques requises");
  FLAGSHIP_HULL_IDS.forEach((id, i) => {
    const hull = fields(hulls[i]);
    const report: Report = (field, reason) => errors.push(`hulls[${i}].${field} : ${reason}`);
    if (hull.id !== id) {
      report("id", "identifiant inconnu ou hors ordre");
      return;
    }
    if (!text(hull.label)) report("label", "libellé requis");
    if (!text(hull.flightNote)) report("flightNote", "justification du vol requise");
    validateGeometry(hull, id, report);
    validateDesign(hull, DESIGNS[id], report);
    const flight = fields(hull.flight);
    for (const key of Object.keys(NEUTRAL_FLIGHT)) {
      const v = flight[key];
      if (!finite(v) || clampFlightCoefficient(v) !== v) report(`flight.${key}`, "hors de [0,8 ; 1,2]");
      else if (id === FLAGSHIP_HULL_IDS[0] && v !== 1) report(`flight.${key}`, "la classique doit rester neutre");
    }
  });
  return errors;
}

// Ne pas geler l'objet JSON partagé avec d'autres importateurs.
function frozenCopy(value: unknown): unknown {
  if (Array.isArray(value)) return Object.freeze(value.map(frozenCopy));
  if (value === null || typeof value !== "object") return value;
  return Object.freeze(Object.fromEntries(Object.entries(value).map(([k, v]) => [k, frozenCopy(v)])));
}

const HULLS = frozenCopy(source.hulls) as readonly FlagshipHullSpec[];

/** Renvoie la fiche gelée ou null, même pour un autre ShipId valide du catalogue. */
export function flagshipHull(id: string): FlagshipHullSpec | null {
  return HULLS.find(hull => hull.id === id) ?? null;
}

/** Renvoie les quatre fiches gelées dans l'ordre de FLAGSHIP_HULL_IDS. */
export function flagshipHulls(): readonly FlagshipHullSpec[] {
  return HULLS;
}
