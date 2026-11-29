import type { EarthFieldContract, EarthFieldView } from "./earthFieldContracts";

const advance = [
  { hunter: { x: 8, lane: 0 }, quarry: { x: 11, lane: 1 }, cue: "La proie gagne le bas du glacier." },
  { hunter: { x: 9, lane: 0 }, quarry: { x: 12, lane: 1 }, cue: "Le Bad Blood longe la crête." },
  { hunter: { x: 9, lane: 1 }, quarry: { x: 12, lane: 1 }, cue: "Thar-Kesh descend vers le fjord." },
  { hunter: { x: 10, lane: 1 }, quarry: { x: 11, lane: 1 }, cue: "Le vent rabat la proie vers le chasseur." },
  { hunter: { x: 11, lane: 1 }, quarry: { x: 11, lane: 1 }, cue: "La poursuite rejoint la proie. C’est le moment de consigner la chasse." },
  { hunter: { x: 12, lane: 1 }, quarry: null, cue: "Le Bad Blood se retire avec sa prise." },
] as const;
const tracksId = "seuil-empreintes";
const sightingId = "chasse-observee";

export const THAR_KESH_SIGHTING = {
  id: "T-CT-PAT-01", title: "La veille du fjord", region: "Patagonie", rank: "elder",
  briefing: "Des empreintes mènent à un Bad Blood. Depuis le couvert de l’autre rive, observe sa chasse. Suis sa piste lorsqu’il s’éloigne et rapporte le relevé au dépôt.",
  lanes: ["Crête de basalte", "Lisière du glacier", "Berge du fjord"],
  tiles: ["####....+..+...", "##..+.+...+....", ".......+......."],
  start: { x: 0, lane: 2 }, exits: [{ x: 0, lane: 2 }, { x: 14, lane: 2 }],
  gates: [{ at: { x: 10, lane: 1 }, after: sightingId }],
  hazards: [
    { label: "Les fragments de glace dévalent l’arête.", cells: [{ x: 5, lane: 0 }, { x: 6, lane: 0 }],
      period: 6, active: [1, 2], alert: 2 },
    { label: "Le vent traverse la lisière.", cells: [{ x: 6, lane: 1 }, { x: 7, lane: 1 }, { x: 8, lane: 1 }],
      period: 6, active: [2, 3], alert: 1, cover: true },
  ],
  goals: [
    { id: tracksId, label: "Berge · double piste", at: { x: 3, lane: 2 }, mode: "thermal",
      action: "Distinguer les traces du Bad Blood", report: "Une piste de chasseur suit la proie. Rejoins le couvert de la lisière." },
    { id: sightingId, label: "Lisière · vue sur la chasse", at: { x: 6, lane: 1 }, mode: "movement", crouched: true,
      window: { label: "Suis les deux positions dans la vision Mouvement et attends qu’elles se rejoignent.", period: advance.length, open: [4] },
      action: "Attester la chasse de Thar-Kesh", report: "Le registre conserve l’instant où Thar-Kesh rejoint la proie." },
    { id: "preuve-du-fjord", label: "Glacier · signe du renégat", at: { x: 10, lane: 1 }, mode: "normal",
      action: "Relever le signe abandonné", report: "La marque identifie Thar-Kesh. Ramène la preuve à l’un des dépôts." },
  ],
} satisfies EarthFieldContract;

export function tharKeshWitnessFrame(contractId: string, view: EarthFieldView) {
  if (contractId !== THAR_KESH_SIGHTING.id || view.mode !== "movement" ||
      !view.completed.includes(tracksId) || view.completed.includes(sightingId)) return null;
  return advance[view.turn % advance.length];
}
