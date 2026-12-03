import type { EarthFieldContract, EarthFieldView } from "./earthFieldContracts";

export const PATIENT_MINE = "T-CT-09C";

export const PATIENT_PAGES = [
  {
    id: PATIENT_MINE, region: "Nouvelle-Guinée", title: "Le feuillet de la mine", source: "Station d’écoute",
    text: "Copie rapportée de la station d’écoute ARGOS, dans la mine abandonnée.",
    image: "/game/interface/v211/terre/patient-feuillet.webp", alt: "Le feuillet monochrome sur l’écran du terminal de la mine.",
  },
  {
    id: "T-AN-32-02", region: "Congo", title: "Le dossier de couverture", source: "Opérations · Ilse Varga",
    text: "Le dossier porte le cachet du service anti-braconnage. À l’intérieur, Varga a réuni les signalements de plusieurs pays. La première enquête tient dans cette chemise.",
    image: "/game/interface/patient-argos/couverture.webp", alt: "Une chemise de terrain fermée par son sceau et un petit appareil de prise de vue.",
  },
  {
    id: "T-AN-32-03", region: "Altiplano", title: "Le premier prélèvement", source: "Science · Echeverría",
    text: "Le sang vert a pu être isolé. La lame est conservée sous scellés. À cette date, le laboratoire détient une preuve matérielle du passage du sujet, mais aucune photographie exploitable.",
    image: "/game/interface/patient-argos/prelevement.webp", alt: "Une trace luminescente sur une lame de verre dans un étui de laboratoire.",
  },
  {
    id: "T-AN-32-04", region: "Bornéo", title: "La piste de Mensah", source: "Terrain · Mensah",
    text: "Une empreinte et son échelle figurent au rapport de la première équipe de contact. Mensah a fait conserver la photographie avec ses relevés de terrain.",
    image: "/game/interface/patient-argos/piste.webp", alt: "Un réglet donne l’échelle d’une empreinte profonde dans la boue.",
  },
  {
    id: "T-AN-32-05", region: "Pantanal", title: "L’image gardée par Varga", source: "Terrain · Aiguille",
    text: "Aiguille a obtenu la première image nette du sujet. Varga conserve l’original. La liste de diffusion est vide.",
    image: "/game/interface/patient-argos/image.webp", alt: "Une loupe posée sur le tirage du chasseur à la lisière des arbres.",
  },
  {
    id: "T-AN-32-06", region: "Everglades", title: "Le scellé rompu", source: "Archives · dossier OWLF",
    text: "L’étui est vide. Les agents chargés du constat ont retrouvé le sceau déchiré. Le nom de l’OWLF apparaît en marge du relevé, avec les disparitions de preuves publiques.",
    image: "/game/interface/patient-argos/scelle.webp", alt: "Un étui de transport évidé et son scellé déchiré.",
  },
  {
    id: "T-AN-32-07", region: "Alang", title: "L’offre de rachat", source: "Direction · Mira Varga-Echeverría",
    text: "Weyland-Yutani propose d’acquérir les pièces recueillies sur le sujet. Une copie de l’offre a rejoint les archives transmises à Mira. Aucun reçu de vente n’y est joint.",
    image: "/game/interface/patient-argos/offre.webp", alt: "Une enveloppe commerciale cachetée et une puce mémoire.",
  },
  {
    id: "T-AN-32-08", region: "Norilsk", title: "Cent trente ans", source: "Archives centrales · Okonjo",
    text: "Des rayonnages entiers d’observations portent sur le même individu. Le directeur Okonjo donne la raison du nom retenu dans les archives. Le chasseur revient toujours.",
    image: "/game/interface/patient-argos/archives.webp", alt: "Un épais dossier dépasse des rayonnages des archives centrales.",
  },
] as const;

// The bible locates the first copy. The seven additional collection points use
// the walkable terrain, entrances and exits of the corresponding Earth missions.
const depots = [
  { terrain: "T-CT-07C", receiver: "Passerelle d’entretien", station: "Tour de contrôle", briefing: "La tour de la mine conserve la chemise de couverture de Varga." },
  { terrain: "T-CT-16C", receiver: "Relais de collecte", station: "Casier de la galerie", briefing: "Le casier de la galerie contient une copie du relevé de laboratoire." },
  { terrain: "T-CT-08C", receiver: "Fossé de drainage", station: "Poste de surveillance", briefing: "Au bord des plantations, le poste de surveillance conserve le relevé d’empreinte de Mensah." },
  { terrain: "T-CT-03C", receiver: "Piste des drones", station: "Cache à la lisière", briefing: "Un tirage de l’image prise par Aiguille se trouve dans une cache au-delà de la piste." },
  { terrain: "T-CT-05C", receiver: "Toiture dissimulée", station: "Relais sur le toit", briefing: "Dans les rues noyées, la ronde des toits protège un constat de disparition de preuve." },
  { terrain: "T-CT-14A", receiver: "Passerelle au-dessus des ateliers", station: "Cale du pétrolier", briefing: "Une copie de l’offre de Weyland-Yutani est conservée à bord du pétrolier en démantèlement." },
  { terrain: "T-CT-19A", receiver: "Relais des toits", station: "Archives des tunnels de service", briefing: "Le centre de Norilsk conserve la cote du Patient dans ses archives souterraines." },
];

export function patientFieldContracts(terrain: readonly EarthFieldContract[]): EarthFieldContract[] {
  return depots.map((depot, index) => {
    const route = terrain.find(entry => entry.id === depot.terrain)!;
    const page = PATIENT_PAGES[index + 1];
    const first = route.goals[0].at;
    const last = route.goals[route.goals.length - 1].at;
    return {
      id: page.id, title: page.title, region: page.region, rank: route.rank, era: route.era ?? "E3", prerequisite: PATIENT_MINE,
      briefing: depot.briefing + " Relève la veille, copie le feuillet et rapporte-le au dépôt.",
      lanes: route.lanes, tiles: route.tiles, start: route.start, exits: route.exits,
      hazards: [{ label: "La veille ARGOS signale une présence", cells: [first], period: 5, active: [1, 2], alert: 1, cover: true, discretionEvidence: true, until: "veille" }],
      goals: [
        { id: "veille", label: depot.receiver, at: first, mode: "movement", crouched: true, action: "Repérer la relève",
          report: "Le récepteur donne la prochaine relève du poste d’archives." },
        { id: "patient", label: depot.station, at: last, mode: "normal", action: "Copier le feuillet",
          window: { label: "Attends le passage entre les deux rondes.", period: 5, open: [3, 4] },
          report: "Le feuillet « " + page.title + " » a été copié pour le registre." },
      ],
    };
  });
}

export function patientPageRecovered(archives: Readonly<Record<string, EarthFieldView>>, id: string) {
  const report = archives[id];
  return report?.stage === "archived" && report.completed.includes("patient");
}
