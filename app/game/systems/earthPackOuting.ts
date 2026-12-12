import type { RecordInfractionInputV147 } from "./honorTribunalV147";
import type { EarthFieldCommand, EarthFieldContract, EarthFieldView } from "./earthFieldContracts";

export const EARTH_PACK_ORDERS = [
  { id: "suivre", label: "Suivre" }, { id: "attendre", label: "Attendre" },
  { id: "encercler", label: "Encercler" }, { id: "cacher", label: "Se cacher" },
] as const;
export type EarthPackOrder = typeof EARTH_PACK_ORDERS[number]["id"];
export const PACK_SITES = [
  { id: "T-CT-P1", region: "Okavango", quarry: "Buffles", danger: "Braconniers au camp", cover: "Papyrus", ground: "Plaine inondée", size: 4 },
  { id: "T-CT-P2", region: "Sundarbans", quarry: "Crocodiles", danger: "Trafiquants en bateau", cover: "Palétuviers", ground: "Banc de vase", size: 5 },
  { id: "T-CT-P3", region: "Pantanal", quarry: "Caïmans et anaconda", danger: "Incendiaires", cover: "Roseaux", ground: "Bras de rivière", size: 6 },
  { id: "T-CT-P4", region: "Kimberley", quarry: "Crocodile marin", danger: "Trafiquants", cover: "Gorge de grès", ground: "Crique", size: 4 },
  { id: "T-CT-P5", region: "Everglades", quarry: "Alligators", danger: "Chasseurs de python", cover: "Cyprès", ground: "Canal", size: 5 },
  { id: "T-CT-P6", region: "Carpates", quarry: "Loups", danger: "Gardes de la scierie", cover: "Sapinière", ground: "Clairière", size: 6 },
] as const;
export type PackSite = typeof PACK_SITES[number];
export type EarthPackView = {
  order: EarthPackOrder;
  members: { station: number; trophy: boolean }[];
  safePassage: boolean;
  disobedient: number | null;
  warning: number;
};
export const PACK_CONTRACTS: EarthFieldContract[] = PACK_SITES.map(site => ({
  id: site.id, region: site.region, title: "Sortie du pack · " + site.quarry, rank: "adjutant", pack: site,
  briefing: "Ramène les " + site.size + " Unblooded avec chacun un trophée de faune. Toi seul peux intervenir auprès des humains.",
  lanes: [site.cover, site.ground, site.danger], tiles: ["#####", "+.++.", "#####"],
  start: { x: 0, lane: 1 }, exits: [{ x: 0, lane: 1 }],
  goals: [
    { id: "proteger", label: site.danger, at: { x: 2, lane: 1 }, action: "Intervenir seul", report: "L’Adjutant a écarté le danger humain." },
    { id: "trophees", label: site.quarry, at: { x: 4, lane: 1 }, action: "Conduire la prise", report: "Chaque Unblooded a rapporté un trophée de faune." },
  ],
}));
export const createEarthPack = (site: PackSite): EarthPackView => ({
  order: "suivre", members: Array.from({length: site.size}, () => ({station: 0, trophy: false})),
  safePassage: false, disobedient: null, warning: 0,
});
const flank = (index: number) => index % 2 === 0 ? 3 : 4;
export const earthPackAtHome = (view: EarthFieldView) =>
  view.x === 0 && !!view.pack && view.pack.members.every(member => member.station === 0 && member.trophy);
export const packStations = (site: PackSite) => ["Dépôt", site.cover, site.danger, site.ground, site.quarry];

export function earthPackInteraction(site: PackSite, view: EarthFieldView) {
  const pack = view.pack;
  if (!pack) return null;
  if (!pack.safePassage && view.x === 2) return "Écarter les humains et rappeler les jeunes";
  if (pack.safePassage && view.x === 4 && pack.order === "encercler" &&
    pack.members.every((member, index) => member.station === flank(index)) && pack.members.some(member => !member.trophy)) {
    return "Guider la prise · " + site.quarry;
  }
  return null;
}

/** A signal covers at most one station. One full turn is needed to leave the passage. */
export function earthPackRecall(view: EarthFieldView): string | null {
  const pack = view.pack;
  if (view.stage !== "field" || !pack || pack.safePassage || pack.disobedient === null || pack.warning !== 2 ||
      pack.members[pack.disobedient]?.station !== 2 || Math.abs(view.x - 2) > 1) return null;
  return `rappeler-${pack.disobedient + 1}-${view.turn}`;
}

export function advanceEarthPack(site: PackSite, view: EarthFieldView, command: EarthFieldCommand): EarthFieldView | null {
  const prior = view.pack;
  if (!prior || (view.stage !== "field" && view.stage !== "ready")) return null;
  if (command.kind === "withdraw") return {...view, stage: "withdrawn", lastEvent: "Sortie interrompue. Aucun retour de pack scellé."};
  if (command.kind === "extract") return earthPackAtHome(view)
    ? {...view, stage: "archived", lastEvent: "Le pack entier est rentré. Chaque trophée de faune est identifié."} : null;

  let x = view.x;
  let order = prior.order;
  let event = "";
  let safePassage = prior.safePassage;
  let disobedient = prior.disobedient;
  let warning = prior.warning;
  let members = prior.members.map(member => ({...member}));
  const completed = [...view.completed];
  switch (command.kind) {
    case "move":
      if (command.direction !== "left" && command.direction !== "right") return null;
      x += command.direction === "right" ? 1 : -1;
      if (x < 0 || x > 4 || (!safePassage && x > 2)) return null;
      break;
    case "pack-order":
      if (order === command.order || (command.order === "encercler" && (!safePassage || x !== 4))) return null;
      order = command.order;
      event = EARTH_PACK_ORDERS.find(entry => entry.id === order)!.label + " · ordre reçu.";
      break;
    case "wait": break;
    case "interact":
      if (command.choice !== undefined) {
        if (typeof command.choice !== "string" || command.choice !== earthPackRecall(view) || disobedient === null) return null;
        // The pack moves a single station towards shelter. The Adjutant must still clear the passage.
        const recalled = members.map(member => ({ ...member, station: member.station + Math.sign(1 - member.station) }));
        return { ...view, turn: view.turn + 1,
          pack: { ...prior, order: "cacher", members: recalled, disobedient: null, warning: 0 },
          lastEvent: `Unblooded ${disobedient + 1} reçoit ton rappel et rejoint le couvert. À toi de dégager le passage.` };
      }
      if (!earthPackInteraction(site, view)) return null;
      if (!safePassage) {
        safePassage = true; disobedient = null; warning = 0;
        completed.push("proteger");
        event = "Tu interviens seul. Les jeunes restent hors de portée et les humains quittent le passage.";
      } else {
        const index = members.findIndex(member => !member.trophy);
        members[index].trophy = true;
        event = "Unblooded " + (index + 1) + " rapporte sa part de la prise de faune.";
        if (members.every(member => member.trophy)) completed.push("trophees");
      }
      break;
    default: return null;
  }

  const turn = view.turn + 1;
  members = members.map((member, index) => {
    const target = order === "suivre" ? x : order === "encercler" ? flank(index)
      : order === "cacher" ? (member.station < 3 ? 1 : 3) : member.station;
    const advances = order === "cacher" || (turn + index) % 3 !== 0;
    return {...member, station: member.station + (advances ? Math.sign(target - member.station) : 0)};
  });
  if (!safePassage && disobedient !== null) {
    warning -= 1;
    if (!warning) return {...view, x, turn, stage: "withdrawn", pack: {...prior, members, order, disobedient, warning},
      lastEvent: "Infraction au code. Unblooded " + (disobedient + 1) + " a tué un humain. Lui et son Adjutant doivent répondre de cette sortie."};
  } else if (!safePassage && order !== "cacher") {
    const offender = members.findIndex((member, index) => member.station === 2 && (turn + index + site.size) % 3 === 0);
    if (offender >= 0) {
      disobedient = offender; warning = 2;
      event = "Unblooded " + (offender + 1) + " rompt la discipline sous l’attaque. Interviens au passage humain.";
    }
  }
  return {...view, x, turn, completed, stage: completed.includes("trophees") ? "ready" : "field",
    pack: {order, members, safePassage, disobedient, warning}, lastEvent: event || null};
}

export function earthPackInfraction(
  visit: { contractId: string; view: EarthFieldView } | null, recordedAt: string, orderNumber: number, masked: boolean,
): RecordInfractionInputV147 | null {
  const pack = visit?.view.pack;
  const site = PACK_SITES.find(entry => entry.id === visit?.contractId);
  if (!visit || !site || visit.view.stage !== "withdrawn" || pack?.disobedient == null || pack.warning !== 0) return null;
  const member = pack.disobedient + 1;
  return { kind: "unblooded-hunts-humans", jurisdiction: "internal", recordedAt,
    source: { owner: "earth-pack", contractId: site.id, orderNumber, member, turn: visit.view.turn },
    traces: masked ? [
      {id: "prise", kind: "mask-recording", shows: "act", label: site.region + " · Unblooded " + member + " frappe de sa propre initiative."},
      {id: "attaque", kind: "mask-recording", shows: "constraint", label: "Une attaque humaine précède la rupture de discipline."},
    ] : [],
    witnesses: [{id: "eleve-" + member, role: "pack", name: "Unblooded " + member, account: "confirms-player"}],
  };
}
