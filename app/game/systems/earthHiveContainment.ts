import type { EarthFieldContract, EarthFieldView } from "./earthFieldContracts";

export const EARTH_HIVE_CONTRACT: EarthFieldContract = {
  id: "T-CT-C5", title: "Ruche naissante", region: "Iakoutie", rank: "elite",
  briefing: "Un premier cocon a été signalé sur la voie de la mine. Élimine la jeune reine, détruis la ponte et les cocons, puis efface les traces d’acide et de corps.",
  lanes: ["Lisière des mélèzes", "Baraques de la taïga", "Galerie de la mine"],
  tiles: ["++..+##..++", ".+..++...+.", "##.+...+..."],
  start: { x: 0, lane: 1 }, exits: [{ x: 10, lane: 1 }, { x: 0, lane: 1 }],
  goals: [
    { id: "resine", label: "Bâche de la baraque", at: { x: 2, lane: 1 }, action: "Localiser le premier cocon",
      report: "Le premier cocon a révélé la voie de résine jusqu’au nid.", mode: "thermal" },
    { id: "reine", label: "Nid sous la galerie", at: { x: 5, lane: 2 }, action: "Abattre la jeune reine",
      report: "La jeune reine a été abattue. Les œufs et les cocons restent actifs.",
      window: { label: "Attends que la garde du nid s’écarte.", period: 3, open: [1, 2] } },
    { id: "oeufs", label: "Chambre de ponte", at: { x: 6, lane: 2 }, action: "Détruire les œufs",
      report: "La ponte a été détruite." },
    { id: "cocons", label: "Baraque envahie", at: { x: 7, lane: 1 }, action: "Brûler les cocons",
      report: "Les derniers cocons ont brûlé. La propagation s’est arrêtée." },
    { id: "nettoyage", label: "Entrée de mine", at: { x: 9, lane: 1 }, action: "Nettoyer la galerie et emporter le relevé",
      report: "Le Cleaner a effacé les traces et préservé la mine." },
  ],
};

export function earthHiveGrowth(completed: readonly string[]) {
  if (completed.includes("cocons")) return 0;
  if (completed.includes("oeufs")) return 1;
  if (completed.includes("reine")) return 2;
  return 4;
}

export const EARTH_HIVE_SPREAD_COST = 30;
export const EARTH_HIVE_FAILURE = "La ruche a atteint la mine voisine. L’opération de confinement a échoué.";

export function advanceEarthHive(view: EarthFieldView): EarthFieldView {
  if (view.hivePressure === undefined) return view;
  const hivePressure = Math.min(100, view.hivePressure + earthHiveGrowth(view.completed));
  return hivePressure === 100
    ? { ...view, hivePressure, stage: "withdrawn", lastEvent: EARTH_HIVE_FAILURE }
    : { ...view, hivePressure };
}
