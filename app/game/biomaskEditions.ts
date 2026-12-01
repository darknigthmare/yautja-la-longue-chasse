import records from "./data/biomaskEditions.json" with { type: "json" };

import reusableArchiveEditions from "./data/biomaskEditionsArchives.json" with { type: "json" };

export type EquippedBiomaskEditionId = `mask-edition-${string}`;
export const BIOMASK_VIEW_LABELS: Record<string, string> = {
  F: "Face", SL: "Vue vers la gauche", SR: "Vue vers la droite", interieur: "Intérieur",
  "angle-reference": "Angle de la référence",
  "apercu-2019": "Aperçu de 2019",
};

interface EditionRecord {
  id: string;
  label: string;
  edition: string;
  editionLabel: string;
  work: string;
  source: string;
  views: { view: string; file: string; source?: string; notes: string }[];
  rig?: string;
  officialIds?: string[];
  openMandibles?: boolean;
  placement: { x: number; y: number; width: number; height: number } | null;
}

export const BIOMASK_EDITIONS = ([...records, ...reusableArchiveEditions] as EditionRecord[]).map(record => ({
  ...record,
  key: `mask-edition-${record.id}-${record.edition}` as EquippedBiomaskEditionId,
  face: record.rig ?? record.views.find(view => view.view === "F")?.file,
}));

export const EQUIPPABLE_BIOMASK_EDITIONS = BIOMASK_EDITIONS.filter(
  (edition): edition is typeof edition & {face: string} => Boolean(edition.face && edition.placement),
);

const wearableByKey = new Map<unknown, (typeof EQUIPPABLE_BIOMASK_EDITIONS)[number]>(
  EQUIPPABLE_BIOMASK_EDITIONS.map(edition => [edition.key, edition]),
);

export function findBiomaskEdition(key: unknown) {
  return wearableByKey.get(key);
}
