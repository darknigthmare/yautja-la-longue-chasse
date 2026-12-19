/**
 * The Isles · Bible suite, interiors (decisions, section D): one layout for every lair of islesHunterTravelV1.json
 * (plus the lair of Nihon), every place below left `todo` in islesBibleWorldInfraV1.json, and the four places it
 * describes as `new` (not yet in the underground registry). Each one gives its entry, rooms and size, props, lights,
 * encounters and the missions it serves. Design numbers: docs/campagne/ISLES_SUITE_WORLD_20261213.md, section 2.
 *
 * Coordinates are tiles of the place (u east, v south, from its north-west corner), heights metres from the entry
 * floor, exactly as islesUndergroundInteriorsV1.ts paints them: `islesSuiteInteriorPlaceV1` turns a layout into a
 * place of kind "interior" ready for the underground registry. A record with `place` reuses a place that already
 * exists (or is described in the infra file) and only adds its lights, props, encounters and missions.
 * Rules checked by `islesSuiteInteriorsValidateV1`: every room reachable from the entry (steps of at most 1 m, stairs
 * of at most 1 m per tile), a room `repaire` in every lair, encounters in a lair only before it is claimed, and no
 * child ever present: a young Yautja captive or a civilian is never a target. Pure data and pure functions.
 */
import type {IslesTileKindV1} from "./islesMapV1";
import type {IslesUndergroundPlaceV1} from "./islesUndergroundV1";

type Rect = [number, number, number, number];

/** A room: a floor rectangle (a stair when `to` is given: height from `h` to `to` along `dir`). */
export interface IslesSuiteRoomV1 { id: string; name: string; r: Rect; h: number; to?: number; dir?: "n" | "s" | "e" | "w"; ground?: "road" | "ford" | "grass" | "bush" }
/** A prop: furniture (`crate`) or bars and columns (`pillar`); `every` keeps one tile in n (rows). `r` is omitted on a
 * record that reuses an existing place (the prop is then a note for the integrator). */
export interface IslesSuitePropV1 { name: string; k: "crate" | "pillar"; r?: Rect; h?: number; every?: [number, number] }
/** Kinds of interior light and their colour. */
export const ISLES_SUITE_INTERIOR_LIGHTS_V1: Readonly<Record<string, string>> = {
  fluo: "#e8f4ff", ampoule: "#ffd9a0", lanterne: "#ffb060", feu: "#ff8a30", secours: "#ff3030", neon: "#ff4fa0",
  sodium: "#ffb347", glace: "#7fd8ff", jour: "#fff6e0", projecteur: "#fff0d0", mousse: "#7aff9a", lave: "#ff5a20",
};
/** A light: kind, room, tile (absent on a reused place), radius in tiles. The first light is the entry light. */
export interface IslesSuiteLightV1 { kind: string; room: string; at?: [number, number]; radius: number }
/** Who is met there. `when`: always, day, night, during an `event`, or `unclaimed` (a lair before it is taken). */
export interface IslesSuiteEncounterV1 {
  id: string; room: string; who: string; faction: string; count: number; hostile: boolean; targetable: boolean;
  when: "always" | "day" | "night" | "event" | "unclaimed"; event?: string; note?: string;
}
/** One interior. */
export interface IslesSuiteInteriorV1 {
  id: string; label: string; island: string; zone: string;
  /** Why it exists: a lair, a `todo` of the infra file, or a `new` place of the infra file. */
  source: "lair" | "todo" | "new";
  /** Lair id of islesHunterTravelV1.json (or the new lair of Nihon). */
  lair?: string;
  /** The `bible` text of the infra alignment it answers. */
  bible?: string;
  /** Existing place reused (underground registry, or `places` of the infra file). */
  place?: string;
  /** Generator the Bible asked for; the layout is painted by the interior generator in every case. */
  kind: "cave" | "lava" | "metro" | "interior";
  size?: [number, number]; spawn?: [number, number];
  entrances: {zone: string; offset: [number, number]; label: string}[];
  rooms: IslesSuiteRoomV1[]; props: IslesSuitePropV1[]; lights: IslesSuiteLightV1[]; encounters: IslesSuiteEncounterV1[];
  /** Missions or events the place serves: `lair:<id>`, `bible:<zone> <what>`, `event:<id>`, annex ids. */
  missions: string[];
}

const R = (id: string, name: string, r: Rect, h: number, more: Partial<IslesSuiteRoomV1> = {}): IslesSuiteRoomV1 => ({id, name, r, h, ...more});
const P = (name: string, k: "crate" | "pillar", r: Rect, h: number, every?: [number, number]): IslesSuitePropV1 => ({name, k, r, h, ...(every ? {every} : {})});
const L = (kind: string, room: string, at: [number, number] | undefined, radius: number): IslesSuiteLightV1 => ({kind, room, ...(at ? {at} : {}), radius});
/** The standard way down: a landing at the surface, then a stair of 7 tiles to −4 m. The hall below ends at v = H − 13. */
function descent(w: number, h: number, landing = "palier d’entrée", stair = "escalier"): IslesSuiteRoomV1[] {
  const c = Math.floor(w / 2);
  return [R("entree", landing, [c - 2, h - 5, c + 2, h - 2], 0), R("escalier", stair, [c - 2, h - 12, c + 2, h - 6], -3.5, {to: -0.5, dir: "s"})];
}
const unclaimed = (id: string, room: string, who: string, faction: string, count: number, note?: string): IslesSuiteEncounterV1 =>
  ({id, room, who, faction, count, hostile: true, targetable: true, when: "unclaimed", ...(note ? {note} : {})});

/** Every interior of the suite. */
export const ISLES_SUITE_INTERIORS_V1: readonly IslesSuiteInteriorV1[] = [
  // ---------------------------------------------------------------- lairs (one per lair of islesHunterTravelV1.json)
  {id: "verdant-chutes", label: "La grotte derrière les chutes", island: "verdant", zone: "9.2", source: "lair", lair: "verdant-chutes",
    bible: "grotte du repaire derrière les chutes", kind: "cave", size: [56, 40], spawn: [27, 35],
    entrances: [{zone: "9.2", offset: [0, -30], label: "Derrière le rideau d’eau"}],
    rooms: [R("entree", "rideau d’eau", [22, 32, 33, 37], 0), R("chute", "bassin de la chute", [4, 32, 21, 37], -0.35, {ground: "ford"}),
      R("galerie", "galerie humide", [24, 20, 31, 31], 0.5), R("repaire", "salle des trophées", [14, 6, 41, 19], 1),
      R("etabli", "niche de l’établi", [42, 6, 51, 14], 1), R("vaisseau", "aire du vaisseau", [32, 20, 51, 31], 0.5)],
    props: [P("râtelier des trophées", "crate", [16, 6, 39, 6], 2.5, [3, 1]), P("établi", "crate", [44, 8, 49, 8], 2),
      P("bassin de soin", "pillar", [26, 12, 29, 13], 1.2), P("colonnes de calcaire", "pillar", [18, 10, 38, 16], 4, [10, 6])],
    lights: [L("jour", "entree", [27, 34], 6), L("feu", "repaire", [27, 12], 8), L("lanterne", "etabli", [46, 10], 4), L("mousse", "galerie", [27, 25], 3)],
    encounters: [], missions: ["lair:verdant-chutes", "F : première chasse guidée par Sœur-de-Pierre (retour au repaire)"]},
  {id: "shallows-meridian", label: "La cabine du commandant, épave du Meridian", island: "shallows", zone: "10.3", source: "lair", lair: "shallows-meridian",
    bible: "cabine du commandant dans l’épave, repaire de The Shallows", kind: "interior", size: [60, 28], spawn: [8, 23],
    entrances: [{zone: "10.3", offset: [-20, 15], label: "Brèche de la coque"}],
    rooms: [R("entree", "brèche de la coque", [4, 20, 12, 25], 0), R("pont", "pont incliné", [13, 20, 40, 25], 0.5, {to: 3.5, dir: "e"}),
      R("repaire", "cabine du commandant", [41, 18, 55, 25], 3.5), R("echelle", "échelle de cale", [14, 13, 17, 19], -1.5, {to: 0.5, dir: "s"}),
      R("cales", "cales", [13, 4, 40, 12], -2), R("machines", "salle des machines", [41, 4, 55, 12], -2)],
    props: [P("bureau du commandant et râtelier des trophées", "crate", [43, 19, 53, 19], 5, [2, 1]), P("caisses éventrées", "crate", [15, 5, 38, 11], -1, [4, 3]),
      P("chaudières", "pillar", [43, 6, 53, 10], 0, [5, 4])],
    lights: [L("jour", "entree", [8, 22], 5), L("lanterne", "repaire", [48, 21], 6), L("secours", "machines", [48, 8], 4)],
    encounters: [unclaimed("pilleurs", "cales", "pilleur d’épave", "pillards", 3, "adultes ; partent ou se battent quand le chasseur prend l’épave")],
    missions: ["lair:shallows-meridian"]},
  {id: "tallgrass-lodge-cave", label: "La cave du lodge", island: "tallgrass", zone: "14.2", source: "lair", lair: "tallgrass-lodge",
    bible: "lodge Halcyon ; repaire dans la cave", kind: "interior", size: [36, 30], spawn: [18, 27],
    entrances: [{zone: "14.2", offset: [8, 12], label: "Escalier de la cuisine du lodge"}],
    rooms: [...descent(36, 30, "office de la cuisine", "escalier de la cave"), R("cave", "cave voûtée", [4, 10, 31, 17], -4),
      R("repaire", "repaire", [4, 2, 18, 9], -4), R("caveau", "caveau à vin", [20, 2, 31, 9], -4)],
    props: [P("râtelier des trophées", "crate", [5, 2, 17, 2], -2.5, [3, 1]), P("casiers à bouteilles", "crate", [21, 3, 30, 8], -2.5, [3, 5])],
    lights: [L("ampoule", "entree", [18, 26], 4), L("ampoule", "cave", [18, 13], 6), L("lanterne", "repaire", [11, 5], 5)],
    encounters: [], missions: ["lair:tallgrass-lodge", "comble le palier à −4 m manquant de halcyon-lodge (infra, `gap`)"]},
  {id: "saltmarsh-cabane", label: "La cabane de chasse sur pilotis", island: "saltmarsh", zone: "12.1", source: "lair", lair: "saltmarsh-cabane",
    bible: "cabane de chasse sur pilotis, repaire de Saltmarsh", kind: "interior", size: [24, 20], spawn: [12, 15],
    entrances: [{zone: "12.1", offset: [0, 10], label: "Ponton"}],
    rooms: [R("entree", "ponton", [4, 13, 19, 17], 0), R("marais", "eau du marais", [1, 13, 3, 17], -0.35, {ground: "ford"}), R("repaire", "la pièce unique", [6, 3, 17, 12], 0.5)],
    props: [P("peaux tendues", "crate", [7, 3, 16, 3], 2.5, [3, 1]), P("établi", "crate", [16, 6, 16, 9], 1.5)],
    lights: [L("lanterne", "entree", [12, 15], 4), L("lanterne", "repaire", [11, 7], 5)],
    encounters: [unclaimed("alligator", "marais", "alligator", "faune", 1)], missions: ["lair:saltmarsh-cabane"]},
  {id: "redmesa-grotte", label: "La grotte cachée du canyon", island: "redmesa", zone: "1S.6", source: "lair", lair: "redmesa-grotte",
    bible: "grotte cachée, repaire de Redmesa", place: "redmesa-underground", kind: "cave", entrances: [],
    rooms: [], props: [{name: "râtelier des trophées et établi dans la salle « grotte »", k: "crate"}],
    lights: [L("lanterne", "puits", undefined, 5), L("feu", "grotte", undefined, 8)], encounters: [], missions: ["lair:redmesa-grotte"]},
  {id: "hollowpine-mine", label: "La galerie de la vieille mine", island: "hollowpine", zone: "2.1", source: "lair", lair: "hollowpine-mine",
    bible: "vieille mine, repaire de Hollowpine", kind: "cave", size: [80, 48], spawn: [40, 43],
    entrances: [{zone: "2.1", offset: [-60, 40], label: "Bouche de la mine"}],
    rooms: [R("entree", "bouche de la mine", [36, 40, 43, 45], 0), R("haute", "galerie haute", [8, 30, 71, 39], -0.5),
      R("puits", "puits incliné", [64, 20, 71, 29], -4.5, {to: -1, dir: "s"}), R("basse", "galerie basse", [8, 12, 71, 19], -5),
      R("repaire", "chambre du repaire", [8, 2, 30, 11], -5), R("wagonnets", "salle des wagonnets", [40, 2, 71, 11], -5)],
    props: [P("wagonnets", "crate", [12, 34, 60, 34], 0.8, [8, 1]), P("étais", "pillar", [8, 12, 71, 19], -2, [6, 7]),
      P("râtelier des trophées", "crate", [10, 2, 28, 2], -3, [3, 1]), P("wagonnets renversés", "crate", [44, 4, 68, 8], -4, [6, 4])],
    lights: [L("jour", "entree", [40, 42], 5), L("lanterne", "haute", [40, 34], 5), L("lanterne", "repaire", [19, 6], 6), L("lanterne", "wagonnets", [55, 6], 4)],
    encounters: [unclaimed("ours", "repaire", "ours brun", "faune", 1, "hiverne dans la chambre du repaire")],
    missions: ["lair:hollowpine-mine"]},
  {id: "ember-tunnel", label: "Le tunnel de lave fermé", island: "ember", zone: "3.1", source: "lair", lair: "ember-tunnel",
    bible: "grottes et tunnels de lave, repaire", place: "ember-lava-tubes", kind: "lava", entrances: [],
    rooms: [], props: [{name: "râtelier des trophées dans la salle « repaire »", k: "crate"}],
    lights: [L("lave", "accueil", undefined, 8), L("lave", "repaire", undefined, 10)], encounters: [], missions: ["lair:ember-tunnel"]},
  {id: "calder-toit", label: "Le toit-refuge de The Heights", island: "calder", zone: "4.6", source: "lair", lair: "calder-toit",
    kind: "interior", size: [40, 32], spawn: [20, 27],
    entrances: [{zone: "4.6", offset: [30, -25], label: "Cage d’escalier du toit"}],
    rooms: [R("entree", "cage d’escalier", [16, 24, 23, 29], 0), R("toit", "toit-terrasse", [4, 6, 35, 23], 0.5), R("repaire", "abri du château d’eau", [4, 2, 16, 5], 0.5)],
    props: [P("château d’eau", "pillar", [26, 8, 31, 12], 6), P("climatiseurs", "crate", [8, 16, 32, 20], 1.5, [6, 4]), P("râtelier des trophées", "crate", [5, 2, 15, 2], 2.5, [3, 1])],
    lights: [L("ampoule", "entree", [20, 26], 3), L("neon", "toit", [20, 14], 8), L("ampoule", "repaire", [10, 3], 3)],
    encounters: [], missions: ["lair:calder-toit (pas d’aire pour le vaisseau)"]},
  {id: "steelwater-cale", label: "La cale sèche désaffectée", island: "steelwater", zone: "5.2", source: "lair", lair: "steelwater-cale",
    kind: "interior", size: [64, 40], spawn: [32, 36],
    entrances: [{zone: "5.2", offset: [40, 20], label: "Quai de la cale"}],
    rooms: [R("entree", "quai", [26, 34, 37, 38], 0), R("escalier", "escalier de cale", [28, 26, 35, 33], -3.5, {to: -0.5, dir: "s"}),
      R("fond", "fond de la cale sèche", [8, 10, 55, 25], -4), R("repaire", "atelier du repaire", [8, 2, 26, 9], -4),
      R("caisson", "caisson noyé", [40, 2, 55, 9], -4.35, {ground: "ford"})],
    props: [P("tins de quille", "crate", [14, 16, 50, 18], -3, [6, 1]), P("établi et râtelier des trophées", "crate", [10, 2, 24, 2], -2.5, [2, 1])],
    lights: [L("sodium", "entree", [32, 36], 6), L("sodium", "fond", [32, 17], 10), L("lanterne", "repaire", [17, 5], 5)],
    encounters: [unclaimed("voleurs", "fond", "voleur de cuivre", "pillards", 2)], missions: ["lair:steelwater-cale"]},
  {id: "eastbank-roue", label: "Le local technique de la grande roue", island: "eastbank", zone: "6.4", source: "lair", lair: "eastbank-roue",
    kind: "interior", size: [40, 30], spawn: [20, 26],
    entrances: [{zone: "6.4", offset: [0, 18], label: "Porte de service sous la roue"}],
    rooms: [R("entree", "porte de service", [16, 24, 23, 27], 0), R("moteurs", "salle des moteurs", [4, 10, 35, 23], 0),
      R("repaire", "réserve du repaire", [4, 2, 18, 9], 0), R("tableau", "tableau électrique", [20, 2, 35, 9], 0)],
    props: [P("moteur de la roue", "crate", [10, 14, 28, 18], 2), P("armoires électriques", "crate", [21, 2, 34, 2], 2.2, [3, 1]), P("râtelier des trophées", "crate", [5, 2, 17, 2], 2.5, [3, 1])],
    lights: [L("ampoule", "entree", [20, 25], 3), L("fluo", "moteurs", [19, 12], 8), L("neon", "tableau", [27, 5], 4), L("lanterne", "repaire", [11, 5], 4)],
    encounters: [], missions: ["lair:eastbank-roue"]},
  {id: "highland-crypte", label: "La crypte de la vieille église", island: "highland", zone: "7.3", source: "lair", lair: "highland-crypte",
    bible: "crypte de la vieille église, repaire de Highland Isle", place: "highland-crypt", kind: "interior", entrances: [],
    rooms: [], props: [], lights: [L("lanterne", "palier de l’escalier", [20, 26], 4), L("feu", "niche du repaire", [30, 21], 6)],
    encounters: [], missions: ["lair:highland-crypte", "fragment de l’autel (dalle de la nef)"]},
  {id: "solana-citerne", label: "La citerne antique sous les ruines", island: "solana", zone: "11.4", source: "lair", lair: "solana-citerne",
    bible: "citerne antique, repaire de Solana", place: "solana-cistern", kind: "interior", entrances: [],
    rooms: [], props: [], lights: [L("jour", "margelle", [24, 30], 4), L("lanterne", "repaire", [37, 26], 6)],
    encounters: [], missions: ["lair:solana-citerne"]},
  {id: "frost-baleiniere", label: "La baleinière échouée", island: "frost-isle", zone: "13.1", source: "lair", lair: "frost-baleiniere",
    bible: "baleinière échouée, repaire de Frost Isle", kind: "interior", size: [48, 24], spawn: [24, 20],
    entrances: [{zone: "13.1", offset: [-15, 30], label: "Brèche de la coque couchée"}],
    rooms: [R("entree", "brèche", [20, 18, 27, 21], 0), R("pont", "pont couché", [4, 10, 43, 17], 0.5), R("repaire", "cale", [8, 2, 39, 9], -0.5)],
    props: [P("membrures", "pillar", [6, 10, 42, 10], 3, [6, 1]), P("tonneaux d’huile vides", "crate", [10, 3, 20, 8], 0.5, [3, 5]), P("râtelier des trophées", "crate", [28, 2, 38, 2], 1.5, [2, 1])],
    lights: [L("jour", "entree", [24, 19], 4), L("feu", "repaire", [24, 6], 7)],
    encounters: [unclaimed("loups", "pont", "loup", "faune", 2)], missions: ["lair:frost-baleiniere"]},
  {id: "grayhaven-station", label: "La cave de la station-service", island: "grayhaven", zone: "1N.5", source: "lair", lair: "grayhaven-station",
    bible: "cave de la station-service, repaire de Grayhaven", place: "grayhaven-cellar", kind: "interior", entrances: [],
    rooms: [], props: [], lights: [L("ampoule", "arrière-boutique", [15, 22], 3), L("lanterne", "repaire", [22, 17], 5)],
    encounters: [], missions: ["lair:grayhaven-station"]},
  {id: "nihon-poudriere", label: "La poudrière de Kurojō", island: "nihon", zone: "15.5", source: "lair", lair: "nihon-poudriere",
    bible: "poudrière de Kurojō, repaire de Nihon", kind: "interior", size: [36, 32], spawn: [18, 28],
    entrances: [{zone: "15.5", offset: [12, -20], label: "Porte de la poudrière"}],
    rooms: [R("entree", "porte", [14, 26, 21, 29], 0), R("escalier", "descente", [14, 18, 21, 25], -2.5, {to: -0.5, dir: "s"}), R("repaire", "salle voûtée", [4, 4, 31, 17], -3)],
    props: [P("barils vides", "crate", [6, 6, 12, 15], -2, [2, 3]), P("râtelier des trophées", "crate", [26, 5, 30, 5], -1.5), P("piliers de la voûte", "pillar", [10, 8, 26, 14], 2, [8, 6])],
    lights: [L("lanterne", "entree", [18, 27], 3), L("lanterne", "repaire", [18, 10], 7)],
    encounters: [], missions: ["lair:nihon-poudriere", "G : repaire de Nihon"]},
  // Petite Ember : l’abri sous roche du cratère (islesBibleWorldV1.json, PE.1-abri, [-80, 40]), ouvert par SU-PEM-01.
  {id: "petite-ember-cratere", label: "L’abri sous roche du cratère", island: "little-ember", zone: "PE.1", source: "lair", lair: "petite-ember-cratere",
    bible: "abri sous roche du cratère, repaire possible de Petite Ember", kind: "cave", size: [32, 24], spawn: [16, 21],
    entrances: [{zone: "PE.1", offset: [-80, 40], label: "Éboulis de l’abri sous roche"}],
    rooms: [R("entree", "éboulis", [13, 19, 18, 22], 0), R("abri", "abri sous roche", [4, 10, 27, 18], -0.5), R("repaire", "fond de l’abri", [6, 2, 25, 9], -1)],
    props: [P("blocs de basalte", "pillar", [6, 12, 25, 16], 1.5, [6, 4]), P("fougères", "crate", [20, 11, 26, 17], 0, [3, 3]), P("râtelier des trophées", "crate", [8, 2, 14, 2], 0)],
    lights: [L("jour", "entree", [15, 20], 4), L("mousse", "abri", [15, 14], 5), L("feu", "repaire", [15, 5], 6)],
    encounters: [unclaimed("sanglier", "abri", "sanglier", "faune", 1, "s’abrite sous la roche avant la prise du repaire")],
    missions: ["lair:petite-ember-cratere", "SU-PEM-01 : dégager l’entrée du vieux repaire"]},
  // Lot AC (19 December 2026): Halcyon Cay had no lair. A karst shaft under a strangler fig of the private jungle, out of
  // sight of Hale's cameras; the ship never lands on the island (`ship: false`): one still leaves by boat or by swimming.
  {id: "halcyon-aven", label: "L’aven sous le figuier", island: "halcyon-cay", zone: "8.3", source: "lair", lair: "halcyon-aven",
    bible: "aven de la jungle privée, repaire de Halcyon Cay", kind: "cave", size: [36, 30], spawn: [18, 27],
    entrances: [{zone: "8.3", offset: [-30, 40], label: "Racines du figuier étrangleur (8.3-aven)"}],
    rooms: [...descent(36, 30, "racines du figuier", "puits de l’aven"), R("salle", "salle de calcaire", [4, 10, 31, 17], -4),
      R("repaire", "niche du repaire", [4, 2, 18, 9], -4), R("vasque", "vasque d’eau douce", [20, 2, 31, 9], -4.35, {ground: "ford"})],
    props: [P("râtelier des trophées", "crate", [5, 2, 17, 2], -2.5, [3, 1]), P("colonnes de calcaire", "pillar", [8, 12, 28, 15], -1, [10, 3])],
    lights: [L("jour", "entree", [18, 26], 4), L("mousse", "salle", [18, 13], 5), L("feu", "repaire", [11, 5], 5)],
    encounters: [unclaimed("chien", "salle", "chien de garde échappé du chenil", "faune", 1, "adulte ; s’est réfugié dans l’aven avant la prise du repaire")],
    missions: ["lair:halcyon-aven (pas d’aire pour le vaisseau)"]},

  // ---------------------------------------------------------------- places below left `todo`
  {id: "redmesa-argos", label: "Installation souterraine d’ARGOS", island: "redmesa", zone: "1S.6", source: "todo",
    bible: "installation souterraine d’ARGOS", kind: "interior", size: [60, 40], spawn: [30, 36],
    entrances: [{zone: "1S.6", offset: [-120, 60], label: "Grille d’aération (1S.6-aeration)"}],
    rooms: [...descent(60, 40, "grille d’aération", "gaine"), R("couloir", "couloir", [4, 22, 55, 27], -4), R("ascenseur", "ascenseur", [52, 28, 56, 33], -4),
      R("froide", "salle froide", [4, 4, 20, 21], -4), R("labo", "laboratoire", [22, 4, 44, 21], -4), R("liaison", "liaison vers 1S.5 (fermée)", [46, 4, 55, 21], -4)],
    props: [P("armoires froides", "crate", [6, 6, 18, 6], -2.5, [3, 1]), P("paillasses", "crate", [25, 8, 41, 14], -3, [4, 6]), P("cuves à spécimen", "pillar", [30, 18, 36, 18], -1, [3, 1])],
    lights: [L("secours", "entree", [30, 36], 3), L("secours", "couloir", [30, 24], 8), L("glace", "froide", [12, 12], 6), L("fluo", "labo", [33, 12], 10)],
    encounters: [{id: "gardes", room: "couloir", who: "garde d’ARGOS", faction: "ARGOS", count: 3, hostile: true, targetable: true, when: "always"},
      {id: "synthetiques", room: "labo", who: "synthétique", faction: "ARGOS", count: 2, hostile: true, targetable: true, when: "always"},
      {id: "chercheurs", room: "labo", who: "chercheur", faction: "civil", count: 2, hostile: false, targetable: false, when: "day", note: "désarmés : les épargner"}],
    missions: ["bible:1S.6 installation d’ARGOS reliée au laboratoire de 1S.5"]},
  {id: "calder-egouts", label: "Égouts, parkings et trémie de Calder", island: "calder", zone: "4.10", source: "todo",
    bible: "égouts, parkings, tunnels de contrebande, tunnels routiers, dépôt", kind: "metro", size: [120, 48], spawn: [60, 44],
    entrances: [{zone: "4.10", offset: [0, 40], label: "Bouche d’égout (4.10-egout)"}, {zone: "4.10", offset: [-80, 10], label: "Rampe du parking (4.10-parking)"},
      {zone: "4.10", offset: [60, -30], label: "Trémie routière (4.10-tremie)"}, {zone: "4.2", offset: [20, 20], label: "Cave de contrebande (4.2-cave)"}],
    rooms: [...descent(120, 48, "bouche d’égout", "échelons"), R("collecteur", "collecteur", [4, 30, 115, 35], -4), R("cunette", "cunette", [4, 32, 115, 33], -4.35, {ground: "ford"}),
      R("contrebande", "cave de contrebande (4.2)", [100, 4, 115, 29], -4), R("parking1", "parking, niveau −1", [4, 4, 40, 29], -4),
      R("rampe", "rampe", [41, 4, 48, 12], -4.5, {to: -7.5, dir: "e"}), R("parking2", "parking, niveau −2", [49, 4, 70, 12], -8),
      R("tremie", "trémie routière", [72, 14, 98, 29], -4), R("depot", "dépôt", [72, 4, 98, 13], -4)],
    props: [P("voitures garées", "crate", [6, 6, 38, 26], -3, [5, 20]), P("voitures du niveau −2", "crate", [51, 6, 68, 6], -7, [5, 1]),
      P("caisses de contrebande", "crate", [102, 6, 113, 10], -3, [2, 2]), P("voiture abandonnée", "crate", [80, 20, 82, 22], -3), P("piliers du dépôt", "pillar", [74, 6, 96, 6], -1, [6, 1])],
    lights: [L("secours", "entree", [60, 44], 3), L("sodium", "parking1", [22, 16], 10), L("sodium", "parking2", [60, 8], 8), L("lanterne", "contrebande", [107, 16], 6), L("sodium", "tremie", [85, 21], 10)],
    encounters: [{id: "contrebandiers", room: "contrebande", who: "contrebandier armé", faction: "contrebande", count: 4, hostile: true, targetable: true, when: "night"},
      {id: "rats", room: "collecteur", who: "rat", faction: "faune", count: 6, hostile: false, targetable: true, when: "always"}],
    missions: ["bible:4.10 réseau sous la ville (contrebande vers Old Harbor)"]},
  {id: "calder-banque", label: "Banque et chambre forte", island: "calder", zone: "4.1", source: "todo",
    bible: "banque, salle des coffres au sous-sol", kind: "interior", size: [44, 36], spawn: [22, 31],
    entrances: [{zone: "4.1", offset: [-35, 20], label: "Porte de la banque (4.1-banque)"}],
    rooms: [R("entree", "hall", [4, 24, 39, 33], 0), R("guichets", "guichets", [4, 18, 39, 23], 0), R("bureau", "bureau du directeur", [4, 11, 20, 17], 0),
      R("escalier", "escalier de service", [30, 10, 34, 17], -3.5, {to: -0.5, dir: "s"}), R("coffres", "salle des coffres", [4, 4, 39, 9], -4)],
    props: [P("comptoir", "crate", [6, 20, 37, 20], 1.1), P("coffres individuels", "crate", [6, 4, 37, 4], -2, [1, 1]), P("porte blindée", "pillar", [26, 9, 28, 9], -1), P("bureau", "crate", [8, 13, 14, 14], 0.8)],
    lights: [L("ampoule", "entree", [22, 28], 10), L("fluo", "guichets", [22, 20], 8), L("fluo", "coffres", [22, 6], 8), L("secours", "escalier", [32, 13], 3)],
    encounters: [{id: "gardes", room: "entree", who: "agent de sécurité", faction: "sécurité", count: 2, hostile: false, targetable: true, when: "always", note: "hostile seulement en alerte"},
      {id: "braqueurs", room: "coffres", who: "braqueur", faction: "braqueurs", count: 4, hostile: true, targetable: true, when: "event", event: "braquage-en-cours"},
      {id: "clients", room: "entree", who: "client", faction: "civil", count: 5, hostile: false, targetable: false, when: "day"}],
    missions: ["event:braquage-en-cours (bible 4.1)"]},
  {id: "calder-ring", label: "Ring de boxe en sous-sol", island: "calder", zone: "4.6", source: "todo",
    bible: "ring de boxe en sous-sol", kind: "interior", size: [48, 40], spawn: [24, 36],
    entrances: [{zone: "4.6", offset: [-20, 30], label: "Porte de cave (4.6-ring)"}],
    rooms: [...descent(48, 40, "porte de cave"), R("salle", "salle des paris", [4, 16, 43, 27], -4), R("ring", "ring", [18, 6, 30, 15], -3),
      R("vestiaires", "vestiaires", [4, 4, 16, 15], -4), R("cage", "cage du jeune Yautja", [32, 4, 43, 15], -4)],
    props: [P("poteaux du ring", "pillar", [18, 6, 30, 15], -1.5, [12, 9]), P("bancs", "crate", [6, 20, 41, 24], -3.5, [2, 4]), P("barreaux de la cage", "pillar", [32, 12, 43, 12], -1, [2, 1]), P("casiers", "crate", [5, 4, 15, 4], -2.5, [2, 1])],
    lights: [L("ampoule", "entree", [24, 36], 3), L("projecteur", "ring", [24, 10], 8), L("ampoule", "salle", [24, 21], 8), L("ampoule", "cage", [37, 8], 3)],
    encounters: [{id: "organisateurs", room: "salle", who: "organisateur armé", faction: "organisateurs", count: 4, hostile: true, targetable: true, when: "night"},
      {id: "public", room: "salle", who: "spectateur adulte", faction: "civil", count: 12, hostile: false, targetable: false, when: "night", note: "le public est interdit (Bible)"},
      {id: "captif", room: "cage", who: "jeune Yautja captif", faction: "captif", count: 1, hostile: false, targetable: false, when: "always", note: "le libérer rapporte de l’honneur ; jamais blessé par le jeu"}],
    missions: ["bible:4.6 sauver le jeune Yautja forcé de combattre (honneur ; public interdit)"]},
  {id: "ashgrove-metro", label: "Métro noyé d’Ashgrove", island: "grayhaven", zone: "1N.4", source: "todo",
    bible: "métro noyé d’Ashgrove (ruine de 2003, pas un transport)", kind: "metro", size: [160, 40], spawn: [80, 36],
    entrances: [{zone: "1N.4", offset: [0, 25], label: "Bouche de métro (1N.4-metro)"}],
    rooms: [...descent(160, 40, "bouche de métro", "escalier fixe"), R("billets", "salle des billets", [60, 20, 100, 27], -4),
      R("descente", "escalier du quai", [76, 12, 84, 19], -7.5, {to: -4.5, dir: "s"}), R("quai", "quai", [8, 6, 152, 11], -8),
      R("voies", "voies en eau profonde", [8, 1, 152, 5], -8.35, {ground: "ford"})],
    props: [P("tourniquets", "pillar", [64, 24, 96, 24], -3, [4, 1]), P("rame à demi noyée (ouest)", "crate", [20, 2, 60, 4], -6.5), P("rame à demi noyée (est)", "crate", [100, 2, 140, 4], -6.5),
      P("bancs du quai", "crate", [12, 9, 148, 9], -7.5, [12, 1])],
    lights: [L("jour", "entree", [80, 36], 3), L("mousse", "quai", [40, 8], 4), L("mousse", "quai", [120, 8], 4)],
    encounters: [{id: "bete", room: "quai", who: "bête de la quarantaine", faction: "quarantaine", count: 1, hostile: true, targetable: true, when: "night"},
      {id: "chiens", room: "billets", who: "chien errant", faction: "faune", count: 3, hostile: true, targetable: true, when: "always"}],
    missions: ["bible:1N.4 ruine de 2003 (pas un transport)"]},
  {id: "grayhaven-argos-parking", label: "Base de recherche d’ARGOS", island: "grayhaven", zone: "1N.3", source: "todo",
    bible: "base de recherche d’ARGOS dans un parking souterrain", kind: "interior", size: [64, 56], spawn: [32, 50],
    entrances: [{zone: "1N.3", offset: [0, 30], label: "Rampe du parking"}],
    rooms: [R("entree", "niveau 0, tentes", [4, 42, 59, 53], 0), R("rampe1", "rampe vers −4", [50, 30, 59, 41], -3.5, {to: -0.5, dir: "s"}),
      R("niveau1", "niveau −4, capteurs", [4, 20, 59, 29], -4), R("rampe2", "rampe vers −8", [4, 10, 13, 19], -7.5, {to: -4.5, dir: "s"}), R("niveau2", "niveau −8, laboratoire", [4, 2, 59, 9], -8)],
    props: [P("tentes de décontamination", "crate", [8, 44, 40, 48], 2, [8, 4]), P("capteurs", "pillar", [16, 22, 56, 28], -2.5, [8, 3]), P("paillasses", "crate", [18, 4, 56, 4], -7, [4, 1])],
    lights: [L("projecteur", "entree", [32, 47], 12), L("fluo", "niveau1", [32, 24], 10), L("fluo", "niveau2", [32, 5], 10)],
    encounters: [{id: "soldats", room: "entree", who: "soldat d’ARGOS", faction: "ARGOS", count: 4, hostile: true, targetable: true, when: "day"},
      {id: "synthetiques", room: "niveau2", who: "synthétique", faction: "ARGOS", count: 2, hostile: true, targetable: true, when: "always"},
      {id: "chercheurs", room: "niveau2", who: "chercheur", faction: "civil", count: 2, hostile: false, targetable: false, when: "day"}],
    missions: ["bible:1N.3 infiltration ; relevés à voler"]},
  {id: "hollowpine-egouts", label: "Égouts cachés jusqu’à Maple Hollow", island: "hollowpine", zone: "2.1", source: "todo",
    bible: "égouts cachés jusqu’à Maple Hollow", kind: "metro", size: [200, 24], spawn: [6, 18],
    entrances: [{zone: "2.1", offset: [40, 40], label: "Regard de la mine"}, {zone: "2.4", offset: [-30, 10], label: "Regard de Maple Hollow"}],
    rooms: [R("entree", "regard ouest", [4, 16, 8, 19], 0), R("echelons", "échelons ouest", [4, 9, 8, 15], -3.5, {to: -0.5, dir: "s"}),
      R("collecteur", "collecteur", [4, 3, 195, 8], -4), R("cunette", "cunette", [4, 5, 195, 6], -4.35, {ground: "ford"}),
      R("echelons-est", "échelons est", [191, 9, 195, 15], -3.5, {to: -0.5, dir: "s"}), R("sortie", "regard est (2.4)", [191, 16, 195, 19], 0)],
    props: [P("grilles", "pillar", [40, 3, 160, 3], -3, [40, 1])],
    lights: [L("jour", "entree", [6, 18], 3), L("lanterne", "collecteur", [100, 4], 4)],
    encounters: [{id: "rats", room: "collecteur", who: "rat", faction: "faune", count: 6, hostile: false, targetable: true, when: "always"}],
    missions: ["bible:2.1 passage discret vers Maple Hollow (2.4)"]},
  {id: "hollowpine-commissariat", label: "Commissariat de Maple Hollow", island: "hollowpine", zone: "2.4", source: "todo",
    bible: "cellules du commissariat au sous-sol", kind: "interior", size: [48, 40], spawn: [24, 35],
    entrances: [{zone: "2.4", offset: [15, -10], label: "Porte du commissariat (2.4-commissariat)"}],
    rooms: [R("entree", "accueil", [16, 30, 31, 37], 0), R("bureaux", "bureaux", [4, 18, 43, 29], 0), R("armurerie", "armurerie", [36, 10, 43, 17], 0),
      R("escalier", "escalier des cellules", [4, 10, 8, 17], -3.5, {to: -0.5, dir: "s"}), R("cellules", "cellules", [4, 2, 34, 9], -4)],
    props: [P("bureaux", "crate", [8, 20, 40, 26], 0.8, [4, 3]), P("râteliers d’armes", "crate", [38, 10, 42, 10], 1.8), P("barreaux des cellules", "pillar", [10, 2, 34, 7], -1, [6, 1])],
    lights: [L("fluo", "entree", [24, 33], 6), L("fluo", "bureaux", [24, 23], 10), L("ampoule", "cellules", [19, 8], 6)],
    encounters: [{id: "policiers", room: "bureaux", who: "policier", faction: "police", count: 3, hostile: false, targetable: true, when: "always", note: "hostiles en alerte"},
      {id: "detenu", room: "cellules", who: "détenu adulte", faction: "civil", count: 2, hostile: false, targetable: false, when: "always"}],
    missions: ["bible:2.4 cellules du commissariat"]},
  {id: "eastbank-egouts", label: "Égouts d’Eastbank", island: "eastbank", zone: "6.9", source: "todo",
    bible: "égouts d’Eastbank", kind: "metro", size: [160, 30], spawn: [78, 26],
    entrances: [{zone: "6.9", offset: [0, 0], label: "Bouche d’égout (6.9-bouche)"}],
    rooms: [R("entree", "bouche", [76, 24, 80, 27], 0), R("echelons", "échelons", [76, 17, 80, 23], -3.5, {to: -0.5, dir: "s"}),
      R("collecteur", "collecteur central", [8, 11, 151, 16], -4), R("cunette", "cunette", [8, 13, 151, 14], -4.35, {ground: "ford"}),
      R("ouest", "sortie ouest vers la mer", [2, 11, 7, 16], -4.35, {ground: "ford"}), R("est", "sortie est vers la mer", [152, 11, 157, 16], -4.35, {ground: "ford"}),
      R("dessablement", "chambre de dessablement", [70, 2, 90, 10], -4)],
    props: [P("grilles des sorties", "pillar", [7, 11, 7, 16], -2, [1, 2]), P("vannes", "crate", [72, 3, 88, 3], -3, [4, 1])],
    lights: [L("jour", "entree", [78, 26], 3), L("ampoule", "dessablement", [80, 6], 5)],
    encounters: [{id: "rats", room: "collecteur", who: "rat", faction: "faune", count: 8, hostile: false, targetable: true, when: "always"},
      {id: "tagueurs", room: "dessablement", who: "tagueur adulte", faction: "civil", count: 2, hostile: false, targetable: false, when: "night"}],
    missions: ["bible:6.9 égouts sous la boucle"]},
  {id: "highland-grotte-marine", label: "Grotte marine des falaises", island: "highland", zone: "7.2", source: "todo",
    bible: "grotte marine des falaises", kind: "cave", size: [60, 44], spawn: [30, 39],
    entrances: [{zone: "7.2", offset: [-50, 80], label: "Porche sur la mer (7.2-grotte)"}],
    rooms: [R("entree", "porche", [20, 34, 40, 41], 0), R("mer", "mer", [20, 42, 40, 42], -0.35, {ground: "ford"}), R("plage", "plage de galets", [8, 22, 51, 33], 0.5),
      R("cache", "cache", [8, 6, 22, 21], 1), R("haute", "salle haute", [30, 4, 51, 21], 1.5)],
    props: [P("coffre de la cache", "crate", [12, 8, 14, 9], 2), P("rochers", "pillar", [12, 24, 48, 30], 2, [9, 6])],
    lights: [L("jour", "entree", [30, 38], 8), L("jour", "plage", [30, 28], 5)],
    encounters: [{id: "phoques", room: "plage", who: "phoque", faction: "faune", count: 3, hostile: false, targetable: false, when: "day", note: "pas une proie digne"}],
    missions: ["bible:7.2 cache des falaises"]},
  {id: "solana-calanques", label: "Grottes marines des calanques", island: "solana", zone: "11.5", source: "todo",
    bible: "grottes marines des calanques", kind: "cave", size: [64, 40], spawn: [32, 35],
    entrances: [{zone: "11.5", offset: [30, 60], label: "Entrée par la mer (11.5-grotte)"}],
    rooms: [R("entree", "seuil", [24, 32, 39, 37], 0), R("eau1", "première salle en eau", [4, 18, 30, 31], -0.35, {ground: "ford"}),
      R("eau2", "seconde salle en eau", [34, 18, 59, 31], -0.35, {ground: "ford"}), R("quai", "quai de pierre des contrebandiers", [4, 4, 59, 17], 0.5)],
    props: [P("caisses des contrebandiers", "crate", [8, 5, 30, 8], 1.5, [3, 3]), P("barque", "crate", [40, 24, 46, 26], 0.2)],
    lights: [L("jour", "entree", [32, 35], 6), L("lanterne", "quai", [30, 10], 6)],
    encounters: [{id: "contrebandiers", room: "quai", who: "contrebandier", faction: "contrebande", count: 3, hostile: true, targetable: true, when: "night"}],
    missions: ["bible:11.5 quai des contrebandiers"]},
  {id: "frost-grotte-bleue", label: "Grotte bleue du glacier", island: "frost-isle", zone: "13.3", source: "todo",
    bible: "grotte bleue du glacier", kind: "cave", size: [72, 40], spawn: [36, 35],
    entrances: [{zone: "13.3", offset: [0, 50], label: "Front du glacier (13.3-grotte)"}],
    rooms: [R("entree", "front du glacier", [32, 33, 39, 37], 0), R("galerie", "galerie de glace", [8, 22, 63, 32], -0.5),
      R("riviere", "rivière sous-glaciaire", [8, 14, 63, 21], -1.35, {ground: "ford"}), R("bleue", "salle bleue", [20, 3, 51, 13], -1)],
    props: [P("piliers de glace", "pillar", [12, 24, 60, 30], 2, [8, 6])],
    lights: [L("jour", "entree", [36, 35], 5), L("glace", "galerie", [36, 27], 8), L("glace", "bleue", [36, 8], 10)],
    encounters: [{id: "ours", room: "bleue", who: "ours blanc", faction: "faune", count: 1, hostile: true, targetable: true, when: "always"}],
    missions: ["bible:13.3 grotte bleue"]},

  // ---------------------------------------------------------------- `new` place that is not a lair
  {id: "redmesa-bunker", label: "Vieux bunker souterrain", island: "redmesa", zone: "1S.6", source: "new",
    bible: "vieux bunker souterrain", place: "redmesa-bunker", kind: "interior", entrances: [], rooms: [],
    props: [], lights: [L("secours", "sas", [25, 28], 3), L("ampoule", "salle des cartes", [34, 9], 6), L("lanterne", "poste de l’ermite", [38, 26], 4)],
    encounters: [{id: "ermite", room: "poste de l’ermite", who: "ermite", faction: "civil", count: 1, hostile: false, targetable: false, when: "always", note: "garde la grille de l’armurerie"}],
    missions: ["bible:1S.6 fragment de l’autel (salle des cartes)"]},
];

/** Words that name a child: never allowed in an encounter (children are never present, hurt or hosts). */
export const ISLES_SUITE_CHILD_WORDS_V1: readonly string[] = ["enfant", "lycéen", "lyceen", "élève", "eleve", "bébé", "child", "kid", "teen"];

const norm = (text: string) => text.normalize("NFC").replace(/'/g, "’").trim().toLowerCase();

function heights(room: IslesSuiteRoomV1): [number, number] { return [Math.min(room.h, room.to ?? room.h), Math.max(room.h, room.to ?? room.h)]; }
function inside(r: Rect, u: number, v: number): boolean { return u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3]; }

/** True when two rooms are walkable from one to the other: they touch along an edge (or overlap) and their heights
 * meet within 1 m. */
export function islesSuiteRoomsLinkedV1(a: IslesSuiteRoomV1, b: IslesSuiteRoomV1): boolean {
  const gapU = Math.max(a.r[0], b.r[0]) - Math.min(a.r[2], b.r[2]), gapV = Math.max(a.r[1], b.r[1]) - Math.min(a.r[3], b.r[3]);
  if (!((gapU <= 0 && gapV <= 1) || (gapV <= 0 && gapU <= 1))) return false;
  const [al, ah] = heights(a), [bl, bh] = heights(b);
  return Math.max(0, al - bh, bl - ah) <= 1 + 1e-9;
}

/** Rooms reachable from the room holding the spawn. */
export function islesSuiteReachableRoomsV1(interior: IslesSuiteInteriorV1): string[] {
  const spawn = interior.spawn, start = spawn ? interior.rooms.find(room => inside(room.r, spawn[0], spawn[1])) : undefined;
  if (!start) return [];
  const seen = new Set([start.id]), queue = [start];
  while (queue.length) {
    const room = queue.shift() as IslesSuiteRoomV1;
    for (const other of interior.rooms) if (!seen.has(other.id) && islesSuiteRoomsLinkedV1(room, other)) { seen.add(other.id); queue.push(other); }
  }
  return interior.rooms.filter(room => seen.has(room.id)).map(room => room.id);
}

/** What the validator compares the interiors with (injected: the lair registry, the infra alignment, known places). */
export interface IslesSuiteInteriorsContextV1 {
  lairs: {id: string; zone: string}[];
  align: {zone: string; bible: string; status: string; place?: string}[];
  /** Ids of every existing place (underground registry and `places` of the infra file). */
  places: string[];
}

/** Every problem of the interiors, as French sentences for the integrator; empty when all is well. */
export function islesSuiteInteriorsValidateV1(list: readonly IslesSuiteInteriorV1[], context: IslesSuiteInteriorsContextV1): string[] {
  const errors: string[] = [], ids = new Set<string>();
  for (const lair of context.lairs) if (!list.some(item => item.lair === lair.id)) errors.push(`repaire sans intérieur : ${lair.id}`);
  for (const entry of context.align) {
    if (entry.status === "todo" && !list.some(item => item.zone === entry.zone && item.bible !== undefined && norm(item.bible) === norm(entry.bible)))
      errors.push(`souterrain todo sans intérieur : ${entry.zone} ${entry.bible}`);
    if (entry.status === "new" && !list.some(item => item.place === entry.place)) errors.push(`lieu new sans intérieur : ${entry.place}`);
  }
  for (const item of list) {
    const at = (text: string) => errors.push(`${item.id} : ${text}`);
    if (ids.has(item.id)) at("identifiant en double");
    ids.add(item.id);
    if (!item.missions.length) at("aucune mission liée");
    if (!item.lights.length) at("aucune lumière (la première est celle de l’entrée)");
    if (item.lair && item.source !== "lair") at("un repaire doit avoir la source lair");
    for (const encounter of item.encounters) {
      const who = norm(encounter.who);
      if (ISLES_SUITE_CHILD_WORDS_V1.some(word => who.includes(word))) at(`rencontre interdite (enfant) : ${encounter.who}`);
      if ((encounter.faction === "civil" || encounter.faction === "captif") && encounter.targetable) at(`${encounter.id} : un civil ou un captif n’est jamais une cible`);
      if (item.lair && encounter.when !== "unclaimed") at(`${encounter.id} : dans un repaire, une rencontre n’a lieu qu’avant sa prise`);
      if (encounter.when === "event" && !encounter.event) at(`${encounter.id} : événement manquant`);
      if (!(encounter.count >= 1 && encounter.count <= 12)) at(`${encounter.id} : effectif hors de 1 à 12`);
    }
    if (item.place) {
      if (!context.places.includes(item.place)) at(`lieu inconnu : ${item.place}`);
      continue;
    }
    const size = item.size, spawn = item.spawn;
    if (!size || !spawn || !item.rooms.length) { at("taille, point d’apparition ou pièces manquants"); continue; }
    if (!item.entrances.length) at("aucune entrée");
    const box: Rect = [0, 0, size[0] - 1, size[1] - 1], within = (r: Rect) => r[0] >= box[0] && r[1] >= box[1] && r[2] <= box[2] && r[3] <= box[3] && r[0] <= r[2] && r[1] <= r[3];
    const roomIds = new Set(item.rooms.map(room => room.id));
    if (roomIds.size !== item.rooms.length) at("pièce en double");
    if (item.lair && !roomIds.has("repaire")) at("pas de pièce « repaire »");
    for (const room of item.rooms) {
      if (!within(room.r)) at(`pièce hors du plan : ${room.id}`);
      if (room.to !== undefined) {
        const length = room.dir === "e" || room.dir === "w" ? room.r[2] - room.r[0] : room.r[3] - room.r[1];
        if (!room.dir || Math.abs(room.to - room.h) > length + 1e-9) at(`escalier trop raide : ${room.id}`);
      }
    }
    const reach = new Set(islesSuiteReachableRoomsV1(item));
    if (!reach.size) at("le point d’apparition n’est dans aucune pièce");
    else for (const room of item.rooms) if (!reach.has(room.id)) at(`pièce inaccessible depuis l’entrée : ${room.id}`);
    for (const prop of item.props) if (!prop.r || !within(prop.r) || prop.h === undefined) at(`objet hors du plan ou sans hauteur : ${prop.name}`);
    item.lights.forEach((light, i) => {
      const room = item.rooms.find(r => r.id === light.room);
      if (!room || !light.at || !inside(room.r, light.at[0], light.at[1])) at(`lumière hors de sa pièce : ${light.room}`);
      if (!ISLES_SUITE_INTERIOR_LIGHTS_V1[light.kind]) at(`lumière de type inconnu : ${light.kind}`);
      if (i === 0 && room && !inside(room.r, spawn[0], spawn[1])) at("la première lumière doit éclairer l’entrée");
    });
    for (const encounter of item.encounters) if (!roomIds.has(encounter.room)) at(`rencontre dans une pièce inconnue : ${encounter.room}`);
  }
  return errors;
}

/** The interior as a place of the underground registry (kind "interior", painted by islesUndergroundInteriorsV1.ts):
 * rooms first, props over them. Null for a record that reuses an existing place. */
export function islesSuiteInteriorPlaceV1(interior: IslesSuiteInteriorV1, wall = 8): IslesUndergroundPlaceV1 | null {
  if (interior.place || !interior.size || !interior.spawn) return null;
  const ops = [
    ...interior.rooms.map(room => ({n: room.name, k: (room.ground ?? "road") as IslesTileKindV1, r: room.r, h: room.h, ...(room.to !== undefined ? {to: room.to, dir: room.dir} : {})})),
    ...interior.props.filter(prop => prop.r && prop.h !== undefined).map(prop => ({n: prop.name, k: prop.k as IslesTileKindV1, r: prop.r as Rect, h: prop.h as number, ...(prop.every ? {every: prop.every} : {})})),
  ];
  const levels = [...new Set(interior.rooms.map(room => room.h))].sort((a, b) => b - a);
  return {id: interior.id, kind: "interior", label: interior.label, island: interior.island, zone: interior.zone, size: interior.size, spawn: interior.spawn,
    entrances: interior.entrances.map(entry => ({zone: entry.zone, offset: entry.offset, label: entry.label})),
    layout: {wall, levels, rooms: interior.rooms.map(room => room.name), ops}};
}

/** Lights to draw inside, at most `max` (the budget of the quality); the entry light is always kept. */
export function islesSuiteInteriorLightsV1(interior: IslesSuiteInteriorV1, max: number): IslesSuiteLightV1[] {
  return interior.lights.slice(0, Math.max(1, Math.floor(max)));
}

/** Encounters present now: by day or night, during an event, and the `unclaimed` ones only while the lair is not taken. */
export function islesSuiteInteriorEncountersV1(interior: IslesSuiteInteriorV1, now: {night: boolean; claimed?: boolean; events?: string[]}): IslesSuiteEncounterV1[] {
  return interior.encounters.filter(encounter => encounter.when === "always" || (encounter.when === "day" && !now.night) || (encounter.when === "night" && now.night)
    || (encounter.when === "event" && !!encounter.event && (now.events ?? []).includes(encounter.event)) || (encounter.when === "unclaimed" && !now.claimed));
}
