import type { LookQuest } from "./lastLooks";
import { lastLooksEarthMarker, lastLooksFieldSite } from "./lastLooksFieldSites.ts";
import { BLOODED_FIELD_CONTRACTS } from "./earthFieldBlooded.ts";
import { ELITE_FIELD_CONTRACTS } from "./earthFieldElite.ts";
import { W01_FJORD_ART } from "./warpFjordW01.ts";
import { W04_PLAINS_LIMIT, W04_PLAINS_STOPS } from "./warpPlainsW04.ts";

/** Only these six discoveries have three authored, first-person optical stills.
 * A field landmark is an aid to reading, never an image of the event itself. */
const recordings = new Set(["regard-01", "regard-06", "regard-15", "regard-23", "regard-26", "regard-37"]);

export type LastLookPlate =
  | { kind: "recording"; src: string }
  | { kind: "landmark"; src: string; legend: string }
  | { kind: "lanes"; legend: string; tiles: readonly string[]; lane: number; x: number }
  | { kind: "path"; legend: string; length: number; stops: readonly { position: number; landmark: string }[] }
  | { kind: "territory"; legend: string; src: string; links: readonly string[] };

const landmark = (src: string, legend: string): LastLookPlate => ({ kind: "landmark", src, legend });
const room = (id: string, name: string) => landmark(`/game/clan-ship/interiors/${id}-v1.webp`, name);
const fitting = (id: string, name: string) => landmark(`/game/clan-ship/props/${id}-v1.webp`, name);
const temple = (id: string, name: string) => landmark(`/game/temple/v205/decor/${id}.webp`, name);
const reserve = (src: string, area: string) => landmark(src, "Grande traque · " + area);

// Small projection of the neighboring territories in clanWarV85Source.json.
// Keep the full workbook out of the reader bundle. Tests compare every link.
function territory(legend: string, links: string[]): LastLookPlate {
  return { kind: "territory", src: "/game/planets/v101/planets/korthas/globe.png", legend, links };
}

const sites: Readonly<Record<string, LastLookPlate>> = {
  "Jungle des Parachutes": reserve("/game/assets/v2/environments/jungle/layers/far-lake.webp", "Vharuun"),
  "Écluses Envahies": reserve("/game/backgrounds/jungle-depth-v4.webp", "Avar’Kesh"),
  "Chantier des Arches": reserve("/game/backgrounds/desert-depth-v8.png", "Khar-Duun"),
  "Lac de Verre Noir": reserve("/game/backgrounds/ice-depth-v4.webp", "Iskhel"),
  "temple-0": temple("levier", "Commande de la descente"),
  "temple-1": temple("passage", "Passage de la galerie"),
  "temple-2": temple("levier", "Commande du puits"),
  "temple-5": temple("sas", "Seuil du sas de purge"),
  trophees: room("trophees", "Galerie des trophées"),
  soins: room("soins", "Baie médicale"),
  hangar: room("hangar", "Hangar du vaisseau de clan"),
  conseil: room("conseil", "Salle du conseil"),
  "W-01": landmark(W01_FJORD_ART.winch, "Treuil d’amarrage des quais gelés"),
  "W-04": {
    kind: "path", legend: "Sentier des Grandes Plaines", length: W04_PLAINS_LIMIT,
    stops: [W04_PLAINS_STOPS.returned, W04_PLAINS_STOPS.observed, W04_PLAINS_STOPS.tracked],
  },
  "W-05": landmark("/game/warp-universe/20261109-p1/185_1942_hangar_fond.png", "Hangar de l’aérodrome de 1942"),
  "CON-T09": territory("Passage des Lames Plates", ["Terrasse des Arrimeurs", "Atelier des Aiguilles", "Dépôt du Vent Bas", "Fonderie du Col", "Relais des Deux Vents"]),
  "CON-T20": territory("Jardin des Citernes", ["Nœud des Deux Treuils", "Assemblée des Bassins", "Passage des Nacelles", "Cour des Forges Fermées", "Pont du Basalte Rouge"]),
  "CON-T12": territory("Marché de la Poussière", ["Redoute des Retours", "Corniches des Balises", "Porte des Échos"]),
  "CON-T18": territory("Porte des Échos", ["Marché de la Poussière", "Atelier des Câbles Longs", "Carrière des Assemblages"]),
};

export function lastLookPlate(quest: LookQuest, frame: number): LastLookPlate | undefined {
  if (!Number.isInteger(frame) || frame < 0 || frame > 2 || !quest.memory[frame]) return;
  const site = lastLooksFieldSite(quest.id);
  if (!site) return;
  if (recordings.has(quest.id)) return { kind: "recording", src: `/game/last-looks/${quest.id}-${frame + 1}.webp` };
  if (quest.sector === "earth") {
    const id = site.split(":")[0];
    const contract = BLOODED_FIELD_CONTRACTS.find(c => c.id === id) ?? ELITE_FIELD_CONTRACTS.find(c => c.id === id);
    if (!contract) return;
    const mark = lastLooksEarthMarker(contract);
    if (!mark || mark.site !== site) return;
    return { kind: "lanes", legend: contract.lanes[mark.lane], tiles: contract.tiles, lane: mark.lane, x: mark.x };
  }
  if (quest.sector === "homeworld") {
    return landmark(`/game/homeworld/regions/${site.split(":")[0]}-backdrop.png`, quest.site.split(" · ")[0]);
  }
  if (quest.sector === "pit") {
    const version = site.startsWith("arena-0") ? "v65" : "v55";
    return landmark(`/game/sprites/${version}/pit-arenas/${site}/p0-depth.png`, quest.site.split(" · ")[1]);
  }
  // Match a closer view only to a fitting named by this fragment or its room.
  if (quest.id === "regard-20" && frame === 2) return fitting("medical-bed", "Couchette de la baie médicale");
  if (quest.id === "regard-24" && frame !== 1) return fitting("council-table", "Table du conseil");
  if (quest.id === "regard-21" && frame === 2) return fitting("berth-console", "Console d’amarrage du hangar");
  if (quest.id === "regard-17" && frame === 2) return temple("cloison", "Cloison du passage");
  return sites[site];
}

// The optical filter may only single out words already on the opened page.
const cues: Readonly<Record<string, readonly [string, string, string]>> = {
  "regard-02": ["deux reflets du même disque", "une rigole blanche de sel", "Une dernière lueur"],
  "regard-03": ["un sifflet retentit", "Une rafale tend son cordon", "Le bois casse avant"],
  "regard-04": ["Deux traits blancs", "vers la grotte basse", "Deux coups se répondent"],
  "regard-05": ["Quatre griffes", "Trois sillons", "le joint blanc"],
  "regard-07": ["Neuf gouttes", "les neuf frappes et le cri", "Ses deux doigts"],
  "regard-08": ["Une dent d’acier", "boucle de menton fendue", "Une écaille manque"],
  "regard-09": ["un autre suit le visage", "le jour traverse déjà", "La traverse bascule"],
  "regard-10": ["sans laisser de trace", "un outil étroit", "l’éclat dans la niche"],
  "regard-11": ["Les bottes", "sa main libre à plat", "les trois trous"],
  "regard-12": ["la main basse de Zéren", "Les dalles se découvrent", "La corne fendue"],
  "regard-13": ["une corde sombre", "Les deux montent ensemble", "Le contrepoids se fend"],
  "regard-14": ["trois épaules", "Une seule trace de crampon", "au ras de l’eau"],
  "regard-16": ["Sa sangle pend", "Une écaille sombre", "à l’envers entre deux traverses"],
  "regard-17": ["tinte comme de la poterie", "l’ouverture du moule", "Un filament se tend"],
  "regard-18": ["paume vers le haut", "Sira répète le geste", "dans l’encoche"],
  "regard-19": ["un vieux crâne fendu", "la marque du premier porteur", "une caisse cerclée de laiton"],
  "regard-20": ["dix-neuf brancards", "L’humain ouvre les doigts", "la couche sans anneau"],
  "regard-21": ["Les turbines s’arrêtent", "la lune fendue", "la mâchoire bâbord"],
  "regard-22": ["Le filtre audio sature", "la lamelle striée", "presse deux fois"],
  "regard-24": ["un point orangé", "Les étoiles projetées glissent", "la balise du milieu"],
  "regard-25": ["Cinq avirons", "dans la poche d’air", "les deux volets de la lanterne"],
  "regard-27": ["une petite ombre", "le brin rouge", "Derrière le saule"],
  "regard-28": ["s’écarte de ses roues", "Une manche en toile", "Des doigts nus"],
  "regard-29": ["un éclat jaune", "Huit battements après le salut", "une épaule à broche jaune"],
  "regard-30": ["Deux silhouettes", "dégrafent sa cape", "le verrou intérieur"],
  "regard-31": ["un genou au sol", "Leurs ombres se rejoignent", "la corde claire"],
  "regard-32": ["« reprenez »", "des bandes humides", "« souffle »"],
  "regard-33": ["Trois petites griffes", "le quatrième bracelet", "un arc de lueur sur le timon"],
  "regard-34": ["L’eau clapote à ses genoux", "des pétales pâles", "le volet au poisson sans queue"],
  "regard-35": ["au bras gauche", "le V tourné vers l’extérieur", "une longe tendue"],
  "regard-36": ["le reflet de Sorr", "le pavillon du milieu", "vers les coureurs"],
  "regard-38": ["Deux ombres oscillent", "reste plaqué au mur", "quatre doigts sombres"],
  "regard-39": ["entre la corde et la paroi", "sa main ouverte", "l’entaille en V"],
  "regard-40": ["Un bras blessé", "raye un nom", "Les pieds nus reviennent"],
};

export function lastLookDetail(quest: LookQuest, frame: number) {
  const cue = cues[quest.id]?.[frame];
  const memory = quest.memory[frame];
  if (!cue || !memory) return;
  const at = memory.indexOf(cue);
  if (at >= 0) return { before: memory.slice(0, at), cue, after: memory.slice(at + cue.length) };
}
