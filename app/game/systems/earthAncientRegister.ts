import sites from "../earthArchiveSitesV211.json" with { type: "json" };
import type { EarthFieldContract, EarthFieldGoal, EarthFieldLane, EarthFieldView } from "./earthFieldContracts";

export const ANCIENT_SITES = sites;
export const ANCIENT_MARK_COUNT = sites.filter(site => site.kind !== "no-record").length;

export function ancientContractId(site: number) {
  return site === 15 ? "T-CT-15B" : "T-AN-30-" + String(site).padStart(2, "0");
}

export function ancientMarkRecovered(archives: Readonly<Record<string, EarthFieldView>>, site: number) {
  if (!sites.some(entry => entry.site === site && entry.kind !== "no-record")) return false;
  const report = archives[ancientContractId(site)];
  return report?.stage === "archived" && report.completed.includes(site === 15 ? "gravures" : "marque");
}

// These coordinates place the landmarks named in §3 of Terre · Monde et level design
// on the walkable ground of each site's field map. The Mustang already has its own sortie.
type Approach = [site: number, terrain: string, approach: string, x: number, lane: EarthFieldLane, landmark: string, markX: number, markLane: EarthFieldLane];
const approaches: Approach[] = [
  [1, "T-CT-01C", "Chenaux du delta", 3, 1, "Sous le baobab", 8, 0],
  [2, "T-CT-02B", "Ponton de la mangrove", 3, 1, "Racines de palétuviers", 10, 0],
  [3, "T-CT-03B", "Rive de la plaine", 4, 1, "Termitière à la lisière", 9, 0],
  [4, "T-CT-04A", "Entrée de la gorge", 3, 1, "Abri sous roche", 8, 0],
  [5, "T-CT-05A", "Rive de carex", 3, 0, "Épave de la barque", 8, 1],
  [6, "T-CT-06A", "Passage dans la gorge", 3, 1, "Grotte du loup", 9, 0],
  [7, "T-CT-07A", "Rive du fleuve", 2, 1, "Lit de la rivière", 9, 2],
  [8, "T-CT-08A", "Passerelle de branche", 4, 1, "Cime de l’arbre géant", 10, 0],
  [9, "T-CT-09A", "Entrée de la galerie", 5, 1, "Fond de la mine", 11, 2],
  [10, "T-CT-10A", "Rive des sources", 4, 1, "Bord des geysers", 9, 1],
  [11, "T-CT-11A", "Passerelle de l’épave", 6, 0, "Cale du cargo", 9, 2],
  [12, "T-CT-12A", "Piste des caravanes", 4, 1, "Grotte de l’escarpement", 10, 0],
  [13, "T-CT-13A", "Piste de la steppe", 4, 1, "Cairn de pierres", 8, 0],
  [14, "T-CT-14A", "Passerelle du chantier", 3, 0, "Cimetière de navires", 9, 2],
  [16, "T-CT-16A", "Bord du salar", 3, 1, "Croûte de sel", 8, 1],
  [17, "T-CT-17A", "Col du lodge", 3, 0, "Salle des trophées du lodge", 9, 0],
  [18, "T-CT-18A", "Accès au pergélisol", 4, 2, "Masque pris dans la glace", 9, 2],
  [20, "T-CT-20E", "Champ de glace", 7, 1, "Sommet du glacier", 13, 0],
];

const fieldChoices: Record<number, EarthFieldGoal["choices"]> = {
  5: [
    { id: "relever", label: "Relever le sabre et le laisser", report: "Le relevé est consigné. Le sabre est resté dans la barque." },
    { id: "emporter", label: "Rapporter le sabre de la barque", report: "Le sabre de la barque et son relevé ont rejoint le dépôt." },
  ],
  11: [
    { id: "relever", label: "Consigner le trophée et laisser la montre", report: "Le relevé du trophée est consigné. La montre est restée dans la cale." },
    { id: "emporter", label: "Consigner le trophée et emporter la montre", report: "Le trophée est consigné. La montre à gousset trouvée à côté a rejoint le dépôt." },
  ],
};

export function ancientFieldContracts(terrain: readonly EarthFieldContract[]): EarthFieldContract[] {
  return approaches.map(([number, terrainId, approach, x, lane, landmark, markX, markLane]) => {
    const site = sites.find(entry => entry.site === number)!;
    const route = terrain.find(entry => entry.id === terrainId)!;
    const first = site.kind === "first-mark";
    const mark = site.mark.split(" (")[0];
    return {
      id: ancientContractId(number), title: site.title!, region: site.region, rank: route.rank,
      ...(number === 18 ? { era: "E4" as const } : {}),
      briefing: first ? "Alang attend sa première marque. Rejoins le chantier, laisse ton signe et rapporte le relevé."
        : "Le Registre situe ici la trace d’une chasse ancienne. Rejoins « " + approach + " », puis « " + landmark + " ».",
      tiles: route.tiles, lanes: route.lanes, start: route.start, exits: route.exits,
      goals: [
        { id: "approche", label: approach, at: { x, lane }, action: "Reconnaître le passage", report: "Passage reconnu · " + approach + "." },
        { id: "marque", label: landmark, at: { x: markX, lane: markLane }, mode: "normal",
          action: first ? "Déposer la première marque" : "Consigner la marque",
          report: first ? "Ta marque est la première laissée à Alang." : "Relevé du Registre · " + mark + ".",
          choices: fieldChoices[number] },
      ],
    };
  });
}
