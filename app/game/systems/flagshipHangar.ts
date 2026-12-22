import {
  SHIP_CATALOGUE,
  SHIP_CATALOGUE_PAGE_SIZE,
  shipForId,
  type ShipCatalogueEntry,
  type ShipId,
  type ShipMedia,
} from "../shipCatalogue.ts";
import {
  FLAGSHIP_HULL_IDS,
  NEUTRAL_FLIGHT,
  flagshipHull,
  isFlagshipHullId,
  type FlagshipFlight,
} from "./flagshipHulls.ts";

/** Filtres de présentation du hangar, indépendants des règles de déblocage. */
export type HangarFilter = "flagship" | "all" | ShipMedia;

const FLAGSHIPS = Object.freeze(FLAGSHIP_HULL_IDS.map(shipForId));
const ALL_SHIPS = Object.freeze([
  ...FLAGSHIPS,
  ...SHIP_CATALOGUE.filter(({ id }) => !isFlagshipHullId(id)),
]);

/** Liste les coques dans l’ordre affiché. Les filtres par média gardent l’ordre du catalogue. */
export function hangarShips(media: HangarFilter): readonly ShipCatalogueEntry[] {
  if (media === "flagship") return FLAGSHIPS;
  if (media === "all") return ALL_SHIPS;
  return SHIP_CATALOGUE.filter(ship => ship.media === media);
}

/** À l’ouverture ou au changement de vaisseau actif, inspecte celui-ci dans son groupe. */
export function hangarSelection(inspectedShipId: ShipId): { media: HangarFilter; inspectedShipId: ShipId } {
  return { media: isFlagshipHullId(inspectedShipId) ? "flagship" : "all", inspectedShipId };
}

/** Page à partir de zéro dans la liste affichée, ou première page si la coque est absente. */
export function hangarPageForShip(ships: readonly ShipCatalogueEntry[], shipId: ShipId): number {
  const index = ships.findIndex(ship => ship.id === shipId);
  return Math.floor(Math.max(0, index) / SHIP_CATALOGUE_PAGE_SIZE);
}

/** Libellés français des caractéristiques visibles, y compris les teintes des écrans et de l’éclairage. */
export const FLAGSHIP_HANGAR_LABELS: Readonly<Record<string, string>> = Object.freeze({
  // Silhouette
  "tapered-fuselage": "fuselage effilé",
  "segmented-plates": "plaques segmentées",
  "ribbed-spine": "crête dorsale nervurée",
  "downturned-blade-wings": "ailes en lame inclinées vers le bas",
  "twin-aft-thrusters": "deux propulseurs arrière",
  "amber-lights": "feux ambrés",
  "compact-interceptor": "intercepteur compact",
  "curved-nose-petals": "pétales incurvés à la proue",
  "single-large-aft-thruster": "grand propulseur arrière unique",
  "ventral-drop-pod-cradle": "berceau ventral de capsule de largage",
  "flat-scarab": "profil de scarabée aplati",
  "ventral-carapace": "carapace ventrale",
  "rotating-side-thrusters": "propulseurs latéraux pivotants",
  wingless: "absence d’ailes",
  "aft-airlock": "sas arrière",
  "bone-trim": "ornements en os",
  "open-u": "coque en U ouvert",
  "forward-prong-wings": "ailes en pointe vers l’avant",
  "ventral-lift-rings": "anneaux de sustentation ventraux",

  // Poste de pilotage
  "single-tall": "siège individuel à dossier haut",
  "command-chair": "fauteuil de commandement",
  "holographic-consoles": "consoles holographiques",
  "triangular-aim-projector": "projecteur de visée triangulaire",
  "yautja-glyphs": "glyphes du clan",
  "close-set-military-panels": "panneaux militaires rapprochés",
  "bone-inlaid-controls": "commandes incrustées d’os",
  "rotor-levers": "leviers des rotors",
  "wide-angular-viewport": "large baie vitrée anguleuse",
  "holographic-screens": "écrans holographiques",
  "#fa3024": "rouge vif",
  "#ffb134": "ambre",
  "#88d8ff": "bleu ciel",
  "#e3f8ff": "blanc bleuté",
  "#ff6e12": "orange vif",
  "#ffac46": "orange doré",
  "#ff3638": "rouge écarlate",
  "#419cff": "bleu azur",

  // Ambiance intérieure
  classic: "style classique",
  wolf: "style militaire",
  feral: "décor rituel",
  kwei: "architecture monumentale",
  "#ffae52": "ambré",
  "#92cfff": "bleu glacier",
  "#ff5f08": "orange intense",
  "#ff791b": "orange chaud",
  "curved-bronze-bulkheads": "cloisons courbes en bronze",
  "gunmetal-grating": "sol en caillebotis gris acier",
  "aft-trophy-skulls": "crânes exposés à l’arrière",
  "bronze-console-frames": "consoles encadrées de bronze",
  "dark-armour-plates": "parois en plaques de blindage sombre",
  "blackened-steel": "sol en acier noirci",
  "weapon-racks": "râteliers d’armes",
  "drop-pod-floor-hatch": "trappe au sol vers la capsule de largage",
  "engraved-dark-bronze": "parois en bronze sombre gravé",
  "overlapping-bronze-plates": "sol en plaques de bronze superposées",
  "engraved-wall-yautja-glyphs": "glyphes gravés sur les murs",
  "engraved-ceiling-yautja-glyphs": "glyphes gravés au plafond",
  "bone-inlays": "incrustations d’os",
  "bronze-trim": "garnitures en bronze",
  "dark-ribbed-metal": "parois en métal sombre nervuré",
  "bronze-edged-slab": "dalle de sol bordée de bronze",
  "high-ceiling-arches": "hautes arches au plafond",
  "orange-control-nodes": "points de commande orange",
});

const FLIGHT_LABELS: Record<keyof FlagshipFlight, string> = {
  thrust: "Poussée",
  turn: "Virage",
  drag: "Traînée",
  hover: "Vol stationnaire",
  mass: "Masse",
};
const list = new Intl.ListFormat("fr-FR");
const metres = new Intl.NumberFormat("fr-FR");

function label(term: string): string {
  return FLAGSHIP_HANGAR_LABELS[term] ?? "élément non décrit";
}

function flightDelta(flight: FlagshipFlight, key: keyof FlagshipFlight): string {
  const delta = Math.round((flight[key] / NEUTRAL_FLIGHT[key] - 1) * 100);
  return delta === 0 ? "référence" : `${delta > 0 ? "+" : ""}${delta} %`;
}

/** Prépare la fiche de la coque inspectée, même verrouillée. Les autres entrées n’ont pas de fiche. */
export function flagshipHangarCard(shipId: string) {
  const hull = flagshipHull(shipId);
  if (!hull) return null;

  const { dimensions, cockpit, interior, flight } = hull;
  const flightKeys = Object.keys(FLIGHT_LABELS) as (keyof FlagshipFlight)[];
  return {
    label: hull.label,
    dimensions: `longueur ${metres.format(dimensions.length)} m · largeur ${metres.format(dimensions.beam)} m · hauteur ${metres.format(dimensions.height)} m`,
    silhouette: list.format(hull.silhouette.features.map(label)),
    cockpit: `${list.format([cockpit.seat, ...cockpit.props].map(label))}. Écrans : ${list.format(cockpit.displays.map(label))}.`,
    interior: `${label(interior.theme)}, éclairage ${label(interior.light)}, ${list.format([interior.wall, interior.floor, ...interior.props].map(label))}.`,
    flight: flightKeys.map(key => [FLIGHT_LABELS[key], flightDelta(flight, key)] as const),
    flightNote: hull.flightNote,
  };
}
